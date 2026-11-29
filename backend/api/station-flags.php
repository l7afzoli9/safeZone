<?php
declare(strict_types=1);

require_once __DIR__ . '/_bootstrap.php';

applyCors('POST');

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'POST') {
    sendJson(['error' => 'Method not allowed'], 405);
}

enforceWriteRateLimit();

$raw = file_get_contents('php://input');
$data = json_decode($raw ?: '', true);
if (!is_array($data)) {
    sendJson(['error' => 'Invalid JSON payload'], 400);
}

$flagType = $data['flag_type'] ?? '';
$allowedTypes = ['wrong_info', 'closed', 'missing'];
if (!in_array($flagType, $allowedTypes, true)) {
    sendJson(['error' => 'Invalid flag_type'], 422);
}

$stationId = $data['station_id'] ?? null;
if ($flagType === 'missing') {
    $stationId = null;
} elseif (!is_int($stationId) || $stationId <= 0) {
    sendJson(['error' => 'Valid station_id is required for wrong_info or closed'], 422);
}

$city = isset($data['city']) && is_string($data['city'])
    ? mb_substr(trim(strip_tags($data['city'])), 0, 120)
    : null;
if ($city === '') {
    $city = null;
}

$note = isset($data['note']) && is_string($data['note'])
    ? mb_substr(trim(strip_tags($data['note'])), 0, 280)
    : null;
if ($note === '') {
    $note = null;
}

$approxLat = null;
$approxLng = null;
if ($flagType === 'missing') {
    if (isset($data['approx_lat'], $data['approx_lng']) && is_numeric($data['approx_lat']) && is_numeric($data['approx_lng'])) {
        $lat = round((float)$data['approx_lat'], 2);
        $lng = round((float)$data['approx_lng'], 2);
        if ($lat < -90 || $lat > 90 || $lng < -180 || $lng > 180) {
            sendJson(['error' => 'Invalid approximate coordinates'], 422);
        }
        $approxLat = $lat;
        $approxLng = $lng;
    }
}

try {
    $pdo = getPdo();

    if ($stationId !== null) {
        $check = $pdo->prepare('SELECT id FROM stations WHERE id = :id AND is_active = 1 LIMIT 1');
        $check->execute([':id' => $stationId]);
        if ($check->fetch() === false) {
            sendJson(['error' => 'Station not found'], 404);
        }
    }

    $stmt = $pdo->prepare(
        'INSERT INTO station_flags (station_id, flag_type, city, note, approx_lat, approx_lng)
         VALUES (:station_id, :flag_type, :city, :note, :approx_lat, :approx_lng)'
    );
    $stmt->execute([
        ':station_id' => $stationId,
        ':flag_type' => $flagType,
        ':city' => $city,
        ':note' => $note,
        ':approx_lat' => $approxLat,
        ':approx_lng' => $approxLng,
    ]);

    $id = (int)$pdo->lastInsertId();
    sendJson([
        'id' => $id,
        'status' => 'new',
        'created_at' => gmdate('c'),
    ], 201);
} catch (Throwable $e) {
    sendJson(['error' => 'Failed to save flag'], 500);
}
