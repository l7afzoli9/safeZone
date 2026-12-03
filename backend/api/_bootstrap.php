<?php
declare(strict_types=1);

/**
 * Shared bootstrap: .env loader, strict CORS, PDO handle, JSON helper, and anonymous rate limiter.
 */

function loadEnv(string $envPath): void
{
    if (!is_file($envPath)) {
        return;
    }
    $lines = file($envPath, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES);
    if ($lines === false) {
        return;
    }
    foreach ($lines as $line) {
        $trimmed = trim($line);
        if ($trimmed === '' || str_starts_with($trimmed, '#') || !str_contains($trimmed, '=')) {
            continue;
        }
        [$k, $v] = explode('=', $trimmed, 2);
        $key = trim($k);
        $val = trim($v);
        if ($key !== '' && getenv($key) === false) {
            putenv("$key=$val");
        }
    }
}

loadEnv(dirname(__DIR__) . '/.env');

function applyCors(string $allowedMethods): void
{
    $allowedRaw = getenv('ALLOWED_ORIGIN') ?: '';
    $allowedList = array_values(array_filter(array_map('trim', explode(',', $allowedRaw)), static fn (string $v): bool => $v !== ''));
    $origin = $_SERVER['HTTP_ORIGIN'] ?? '';

    if ($allowedList !== []) {
        $matchedOrigin = null;
        if ($origin !== '') {
            foreach ($allowedList as $candidate) {
                if (strcasecmp($origin, $candidate) === 0) {
                    $matchedOrigin = $candidate;
                    break;
                }
            }
        }
        header('Access-Control-Allow-Origin: ' . ($matchedOrigin ?? $allowedList[0]));
        header('Vary: Origin');
    }

    header('Access-Control-Allow-Methods: ' . $allowedMethods . ', OPTIONS');
    header('Access-Control-Allow-Headers: Content-Type, X-Amin-Client');
    header('Content-Type: application/json; charset=utf-8');

    if (($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'OPTIONS') {
        http_response_code(204);
        exit;
    }
}

function getPdo(): PDO
{
    $host = getenv('DB_HOST') ?: '127.0.0.1';
    $port = getenv('DB_PORT') ?: '3306';
    $name = getenv('DB_NAME') ?: 'amin_safety';
    $user = getenv('DB_USER') ?: 'amin_app';
    $pass = getenv('DB_PASS') ?: '';

    $dsn = sprintf('mysql:host=%s;port=%s;dbname=%s;charset=utf8mb4', $host, $port, $name);
    return new PDO($dsn, $user, $pass, [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES => false,
    ]);
}

function sendJson(array $payload, int $status = 200): never
{
    http_response_code($status);
    echo json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

/**
 * Derives an anonymous SHA-256 actor token from the client pseudonym header or remote IP
 * without storing raw identifiers in MySQL.
 */
function getAnonymousActorHash(): string
{
    $salt = getenv('FLAG_RATE_LIMIT_SALT') ?: 'amin-default-salt';
    $clientHeader = trim((string)($_SERVER['HTTP_X_AMIN_CLIENT'] ?? ''));
    $source = $clientHeader !== '' ? $clientHeader : ($_SERVER['REMOTE_ADDR'] ?? 'unknown');
    return hash('sha256', $salt . '|' . $source);
}

/**
 * Ephemeral one-hour rate limiter stored outside MySQL without retaining IP history.
 */
function enforceWriteRateLimit(?int $overrideMaxPerHour = null): void
{
    $maxPerHour = $overrideMaxPerHour !== null
        ? max(1, $overrideMaxPerHour)
        : max(1, (int)(getenv('FLAG_RATE_LIMIT_PER_HOUR') ?: 10));
    $salt = getenv('FLAG_RATE_LIMIT_SALT') ?: 'amin-default-salt';
    $remoteAddr = $_SERVER['REMOTE_ADDR'] ?? 'unknown';
    $bucketKey = hash('sha256', $salt . '|' . $remoteAddr . '|' . date('YmdH'));

    $rateFile = sys_get_temp_dir() . '/amin_rl_' . $bucketKey . '.cnt';
    $fp = @fopen($rateFile, 'c+');
    if ($fp === false) {
        return;
    }

    if (!flock($fp, LOCK_EX)) {
        fclose($fp);
        return;
    }

    $raw = stream_get_contents($fp);
    $count = $raw !== false ? (int)trim($raw) : 0;

    if ($count >= $maxPerHour) {
        flock($fp, LOCK_UN);
        fclose($fp);
        sendJson(['error' => 'Rate limit exceeded. Please try again later.'], 429);
    }

    rewind($fp);
    ftruncate($fp, 0);
    fwrite($fp, (string)($count + 1));
    fflush($fp);
    flock($fp, LOCK_UN);
    fclose($fp);
}
