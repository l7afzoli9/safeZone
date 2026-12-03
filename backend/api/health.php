<?php
declare(strict_types=1);

require_once __DIR__ . '/_bootstrap.php';

applyCors('GET');

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'GET') {
    sendJson(['error' => 'Method not allowed'], 405);
}

try {
    $pdo = getPdo();
    $pdo->query('SELECT 1');
    sendJson([
        'ok' => true,
        'db' => 'connected',
        'timestamp' => gmdate('c'),
    ]);
} catch (Throwable $e) {
    sendJson([
        'ok' => false,
        'error' => 'Database connection failed',
    ], 500);
}
