<?php
declare(strict_types=1);

require_once __DIR__ . '/_bootstrap.php';

applyCors('GET');

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'GET') {
    sendJson(['error' => 'Method not allowed'], 405);
}

$city = isset($_GET['city']) ? trim((string)$_GET['city']) : '';
$bboxRaw = isset($_GET['bbox']) ? trim((string)$_GET['bbox']) : '';

if ($city === '' && $bboxRaw === '') {
    sendJson(['error' => 'Provide either city or bbox query parameter'], 400);
}

try {
    $pdo = getPdo();
    $columns = 'id, osm_type, osm_id, name, name_ar, name_fr, type, operator, phone, opening_hours, city, latitude, longitude, last_verified';

    if ($bboxRaw !== '') {
        $parts = array_map('trim', explode(',', $bboxRaw));
        if (count($parts) !== 4) {
            sendJson(['error' => 'bbox must be minLng,minLat,maxLng,maxLat'], 400);
        }
        [$minLng, $minLat, $maxLng, $maxLat] = array_map('floatval', $parts);

        if ($minLat >= $maxLat || $minLng >= $maxLng || $minLat < -90 || $maxLat > 90 || $minLng < -180 || $maxLng > 180) {
            sendJson(['error' => 'Invalid bbox coordinates'], 400);
        }
        // Cap bounding box span to 0.5 degrees to prevent full-country scraping
        if (($maxLat - $minLat) > 0.5 || ($maxLng - $minLng) > 0.5) {
            sendJson(['error' => 'bbox size exceeds maximum allowed span (0.5 degrees)'], 400);
        }

        $stmt = $pdo->prepare(
            "SELECT $columns FROM stations
             WHERE is_active = 1
               AND latitude BETWEEN :minLat AND :maxLat
               AND longitude BETWEEN :minLng AND :maxLng
             ORDER BY id ASC
             LIMIT 200"
        );
        $stmt->execute([
            ':minLat' => $minLat,
            ':maxLat' => $maxLat,
            ':minLng' => $minLng,
            ':maxLng' => $maxLng,
        ]);
    } else {
        $stmt = $pdo->prepare(
            "SELECT $columns FROM stations
             WHERE is_active = 1
               AND LOWER(city) = LOWER(:city)
             ORDER BY id ASC
             LIMIT 200"
        );
        $stmt->execute([':city' => $city]);
    }

    $rows = $stmt->fetchAll();
    foreach ($rows as &$row) {
        $row['id'] = (int)$row['id'];
        $row['osm_id'] = (int)$row['osm_id'];
        $row['latitude'] = (float)$row['latitude'];
        $row['longitude'] = (float)$row['longitude'];
    }
    unset($row);

    sendJson([
        'stations' => $rows,
        'count' => count($rows),
    ]);
} catch (Throwable $e) {
    sendJson(['error' => 'Database query failed'], 500);
}
