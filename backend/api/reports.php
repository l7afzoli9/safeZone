<?php
declare(strict_types=1);

require_once __DIR__ . '/_bootstrap.php';

applyCors('GET, POST');

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
$action = isset($_GET['action']) ? trim((string)$_GET['action']) : '';

if ($method === 'GET') {
    $zoneId = isset($_GET['zone_id']) ? trim((string)$_GET['zone_id']) : '';
    $actorHash = getAnonymousActorHash();

    try {
        $pdo = getPdo();
        $sql = "SELECT r.id, r.zone_id, r.area_type, r.area_id, r.exact_lat, r.exact_lng,
                       r.exact_location_label, r.incident_type, r.time_bucket,
                       r.status, r.confirm_count, r.dispute_count, r.created_at, r.expires_at,
                       v.choice AS user_vote
                FROM reports r
                LEFT JOIN report_votes v
                  ON v.report_id = r.id AND v.voter_hash = :actor
                WHERE r.status <> 'hidden'
                  AND r.expires_at > UTC_TIMESTAMP()";

        $params = [':actor' => $actorHash];
        if ($zoneId !== '') {
            $sql .= ' AND r.zone_id = :zone_id';
            $params[':zone_id'] = $zoneId;
        }
        $sql .= ' ORDER BY r.created_at DESC LIMIT 200';

        $stmt = $pdo->prepare($sql);
        $stmt->execute($params);
        $rows = $stmt->fetchAll();

        $reports = array_map(static function (array $row): array {
            return [
                'id' => $row['id'],
                'zone_id' => $row['zone_id'],
                'area_type' => $row['area_type'],
                'area_id' => $row['area_id'],
                'exact_lat' => $row['exact_lat'] !== null ? (float)$row['exact_lat'] : null,
                'exact_lng' => $row['exact_lng'] !== null ? (float)$row['exact_lng'] : null,
                'exact_location_label' => $row['exact_location_label'],
                'incident_type' => $row['incident_type'],
                'time_bucket' => $row['time_bucket'],
                'is_anonymous' => true,
                'created_at' => gmdate('c', strtotime($row['created_at'] . ' UTC')),
                'expires_at' => gmdate('c', strtotime($row['expires_at'] . ' UTC')),
                'status' => $row['status'],
                'confirm_count' => (int)$row['confirm_count'],
                'dispute_count' => (int)$row['dispute_count'],
                'user_vote' => $row['user_vote'] ?? null,
            ];
        }, $rows);

        sendJson(['reports' => $reports]);
    } catch (Throwable $e) {
        sendJson(['error' => 'Database query failed'], 500);
    }
}

if ($method !== 'POST') {
    sendJson(['error' => 'Method not allowed'], 405);
}

$raw = file_get_contents('php://input');
$data = json_decode($raw ?: '', true);
if (!is_array($data)) {
    sendJson(['error' => 'Invalid JSON payload'], 400);
}

if ($action === 'vote') {
    $reportId = isset($data['report_id']) && is_string($data['report_id']) ? trim($data['report_id']) : '';
    $choice = $data['choice'] ?? '';
    if ($reportId === '' || !in_array($choice, ['confirm', 'dispute'], true)) {
        sendJson(['error' => 'Invalid report_id or choice'], 422);
    }
    $voterHash = getAnonymousActorHash();

    try {
        $pdo = getPdo();
        $pdo->beginTransaction();

        $check = $pdo->prepare('SELECT id FROM reports WHERE id = :id LIMIT 1');
        $check->execute([':id' => $reportId]);
        if ($check->fetch() === false) {
            $pdo->rollBack();
            sendJson(['error' => 'Report not found'], 404);
        }

        $prevStmt = $pdo->prepare('SELECT choice FROM report_votes WHERE report_id = :rid AND voter_hash = :vh LIMIT 1');
        $prevStmt->execute([':rid' => $reportId, ':vh' => $voterHash]);
        $prev = $prevStmt->fetch();

        $nextVote = $choice;
        if ($prev && $prev['choice'] === $choice) {
            $del = $pdo->prepare('DELETE FROM report_votes WHERE report_id = :rid AND voter_hash = :vh');
            $del->execute([':rid' => $reportId, ':vh' => $voterHash]);
            $nextVote = null;
        } elseif ($prev) {
            $upd = $pdo->prepare('UPDATE report_votes SET choice = :c WHERE report_id = :rid AND voter_hash = :vh');
            $upd->execute([':c' => $choice, ':rid' => $reportId, ':vh' => $voterHash]);
        } else {
            $ins = $pdo->prepare('INSERT INTO report_votes (report_id, voter_hash, choice) VALUES (:rid, :vh, :c)');
            $ins->execute([':rid' => $reportId, ':vh' => $voterHash, ':c' => $choice]);
        }

        $countsStmt = $pdo->prepare(
            "SELECT
               SUM(CASE WHEN choice = 'confirm' THEN 1 ELSE 0 END) AS confirms,
               SUM(CASE WHEN choice = 'dispute' THEN 1 ELSE 0 END) AS disputes
             FROM report_votes WHERE report_id = :rid"
        );
        $countsStmt->execute([':rid' => $reportId]);
        $counts = $countsStmt->fetch() ?: ['confirms' => 0, 'disputes' => 0];
        $confirmCount = 1 + (int)($counts['confirms'] ?? 0);
        $disputeCount = (int)($counts['disputes'] ?? 0);

        $updReport = $pdo->prepare('UPDATE reports SET confirm_count = :cc, dispute_count = :dc WHERE id = :rid');
        $updReport->execute([':cc' => $confirmCount, ':dc' => $disputeCount, ':rid' => $reportId]);

        $pdo->commit();
        sendJson([
            'ok' => true,
            'confirm_count' => $confirmCount,
            'dispute_count' => $disputeCount,
            'user_vote' => $nextVote,
        ]);
    } catch (Throwable $e) {
        if (isset($pdo) && $pdo->inTransaction()) {
            $pdo->rollBack();
        }
        sendJson(['error' => 'Failed to save vote'], 500);
    }
}

enforceWriteRateLimit(5);

$zoneId = isset($data['zone_id']) && is_string($data['zone_id']) ? mb_substr(trim($data['zone_id']), 0, 64) : '';
$areaType = ($data['area_type'] ?? 'neighborhood') === 'street' ? 'street' : 'neighborhood';
$areaId = isset($data['area_id']) && is_string($data['area_id']) && trim($data['area_id']) !== ''
    ? mb_substr(trim($data['area_id']), 0, 96)
    : $zoneId;
$incidentType = $data['incident_type'] ?? '';
$timeBucket = $data['time_bucket'] ?? '';

$allowedIncidents = ['theft', 'harassment', 'suspicious_activity', 'other'];
$allowedTimes = ['morning', 'afternoon', 'evening', 'night'];

if ($zoneId === '' || !in_array($incidentType, $allowedIncidents, true) || !in_array($timeBucket, $allowedTimes, true)) {
    sendJson(['error' => 'Invalid zone_id, incident_type, or time_bucket'], 422);
}

$exactLat = null;
$exactLng = null;
if (isset($data['exact_lat'], $data['exact_lng']) && is_numeric($data['exact_lat']) && is_numeric($data['exact_lng'])) {
    $lat = (float)$data['exact_lat'];
    $lng = (float)$data['exact_lng'];
    if ($lat < -90 || $lat > 90 || $lng < -180 || $lng > 180) {
        sendJson(['error' => 'Invalid coordinates'], 422);
    }
    $exactLat = round($lat, 6);
    $exactLng = round($lng, 6);
}

$exactLabel = isset($data['exact_location_label']) && is_string($data['exact_location_label'])
    ? mb_substr(trim(strip_tags($data['exact_location_label'])), 0, 180)
    : null;
if ($exactLabel === '') {
    $exactLabel = null;
}

try {
    $pdo = getPdo();
    $id = 'rep_' . bin2hex(random_bytes(5));
    $createdAt = gmdate('Y-m-d H:i:s');
    $expiresAt = gmdate('Y-m-d H:i:s', time() + 14 * 86400);
    $reporterHash = getAnonymousActorHash();

    $stmt = $pdo->prepare(
        'INSERT INTO reports (id, zone_id, area_type, area_id, exact_lat, exact_lng, exact_location_label, incident_type, time_bucket, reporter_hash, status, confirm_count, dispute_count, created_at, expires_at)
         VALUES (:id, :zone_id, :area_type, :area_id, :exact_lat, :exact_lng, :exact_label, :incident_type, :time_bucket, :reporter_hash, "active", 1, 0, :created_at, :expires_at)'
    );
    $stmt->execute([
        ':id' => $id,
        ':zone_id' => $zoneId,
        ':area_type' => $areaType,
        ':area_id' => $areaId,
        ':exact_lat' => $exactLat,
        ':exact_lng' => $exactLng,
        ':exact_label' => $exactLabel,
        ':incident_type' => $incidentType,
        ':time_bucket' => $timeBucket,
        ':reporter_hash' => $reporterHash,
        ':created_at' => $createdAt,
        ':expires_at' => $expiresAt,
    ]);

    sendJson([
        'id' => $id,
        'zone_id' => $zoneId,
        'area_type' => $areaType,
        'area_id' => $areaId,
        'exact_lat' => $exactLat,
        'exact_lng' => $exactLng,
        'exact_location_label' => $exactLabel,
        'incident_type' => $incidentType,
        'time_bucket' => $timeBucket,
        'is_anonymous' => true,
        'created_at' => gmdate('c', strtotime($createdAt . ' UTC')),
        'expires_at' => gmdate('c', strtotime($expiresAt . ' UTC')),
        'status' => 'active',
        'confirm_count' => 1,
        'dispute_count' => 0,
        'user_vote' => null,
    ], 201);
} catch (Throwable $e) {
    sendJson(['error' => 'Failed to save report'], 500);
}
