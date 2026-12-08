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
        // Only echo an allowed origin; never advertise a different origin's policy.
        if ($matchedOrigin !== null) {
            header('Access-Control-Allow-Origin: ' . $matchedOrigin);
            header('Vary: Origin');
        }
    }

    header('X-Content-Type-Options: nosniff');
    if (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') {
        header('Strict-Transport-Security: max-age=31536000; includeSubDomains');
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

function getRateLimitSalt(): string
{
    return getenv('FLAG_RATE_LIMIT_SALT') ?: 'amin-default-salt';
}

/**
 * True when the deployment still uses the public placeholder salt.
 * Reported by health.php so operators can see the instance is not production-ready.
 */
function hasConfiguredRateLimitSalt(): bool
{
    $salt = getenv('FLAG_RATE_LIMIT_SALT');
    return is_string($salt) && $salt !== '' && $salt !== 'change_me_random_salt'
        && $salt !== 'amin-default-salt' && $salt !== 'local-dev-salt-change-in-prod';
}

/**
 * Client identity is a per-install random token ("amin_" + 8-32 alphanumerics).
 * Anything else is rejected so arbitrary strings cannot be injected as identities.
 */
function getValidatedClientId(): ?string
{
    $clientHeader = trim((string)($_SERVER['HTTP_X_AMIN_CLIENT'] ?? ''));
    if ($clientHeader !== '' && preg_match('/^amin_[a-z0-9]{8,32}$/i', $clientHeader) === 1) {
        return $clientHeader;
    }
    return null;
}

/**
 * Derives an anonymous SHA-256 actor token from the validated client token or remote IP
 * without storing raw identifiers in MySQL.
 */
function getAnonymousActorHash(): string
{
    $source = getValidatedClientId() ?? ($_SERVER['REMOTE_ADDR'] ?? 'unknown');
    return hash('sha256', getRateLimitSalt() . '|' . $source);
}

/**
 * Removes rate-limit counter files from previous hours so /tmp does not grow forever.
 */
function pruneRateLimitFiles(): void
{
    $files = glob(sys_get_temp_dir() . '/amin_rl_*.cnt');
    if ($files === false) {
        return;
    }
    $cutoff = time() - 26 * 3600;
    foreach ($files as $file) {
        $mtime = @filemtime($file);
        if ($mtime !== false && $mtime < $cutoff) {
            @unlink($file);
        }
    }
}

/**
 * Ephemeral one-hour rate limiter stored outside MySQL without retaining IP history.
 * Buckets are keyed on the network address, NOT the client token: the token is
 * self-asserted and rotating it must not grant a fresh bucket. On mobile networks
 * sharing an IP via CGNAT this is more restrictive (documented in
 * docs/PRODUCTION_READINESS.md); server-issued tokens would be the durable fix.
 * Fails open on filesystem errors by design: a safety app must not block
 * reporting because a temp file cannot be opened.
 */
function consumeRateLimit(string $scope, int $maxPerHour): void
{
    $maxPerHour = max(1, $maxPerHour);
    // Network address key: an attacker cannot rotate it by changing the header.
    $remoteAddr = $_SERVER['REMOTE_ADDR'] ?? 'unknown';
    $bucketKey = hash('sha256', getRateLimitSalt() . '|' . $scope . '|' . $remoteAddr . '|' . date('YmdH'));

    pruneRateLimitFiles();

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

function enforceWriteRateLimit(?int $overrideMaxPerHour = null): void
{
    $maxPerHour = $overrideMaxPerHour ?? (int)(getenv('FLAG_RATE_LIMIT_PER_HOUR') ?: 10);
    consumeRateLimit('write', $maxPerHour);
}

function enforceReadRateLimit(?int $overrideMaxPerHour = null): void
{
    $maxPerHour = $overrideMaxPerHour ?? (int)(getenv('READ_RATE_LIMIT_PER_HOUR') ?: 600);
    consumeRateLimit('read', $maxPerHour);
}
