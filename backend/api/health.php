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
    $warnings = [];
    if (!hasConfiguredRateLimitSalt()) {
        $warnings[] = 'FLAG_RATE_LIMIT_SALT is unset or still the placeholder value';
    }
    if ((getenv('ALLOWED_ORIGIN') ?: '') === '') {
        $warnings[] = 'ALLOWED_ORIGIN is unset; browser and native clients will be rejected by CORS';
    }
    if (empty($_SERVER['HTTPS']) || $_SERVER['HTTPS'] === 'off') {
        $warnings[] = 'Request is not served over HTTPS';
    }
    sendJson([
        'ok' => true,
        'db' => 'connected',
        'warnings' => $warnings,
        'timestamp' => gmdate('c'),
    ]);
} catch (Throwable $e) {
    sendJson([
        'ok' => false,
        'error' => 'Database connection failed',
    ], 500);
}
