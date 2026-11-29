<?php
declare(strict_types=1);

require_once __DIR__ . '/_bootstrap.php';

applyCors('GET');

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'GET') {
    sendJson(['error' => 'Method not allowed'], 405);
}

try {
    $pdo = getPdo();
    $stmt = $pdo->query(
        "SELECT city, COUNT(*) AS station_count
         FROM stations
         WHERE is_active = 1 AND city <> ''
         GROUP BY city
         ORDER BY station_count DESC, city ASC"
    );
    $rows = $stmt->fetchAll();
    foreach ($rows as &$row) {
        $row['station_count'] = (int)$row['station_count'];
    }
    unset($row);

    sendJson(['cities' => $rows]);
} catch (Throwable $e) {
    sendJson(['error' => 'Database query failed'], 500);
}
