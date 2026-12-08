<?php
declare(strict_types=1);

require_once __DIR__ . '/_bootstrap.php';

applyCors('GET');

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'GET') {
    sendJson(['error' => 'Method not allowed'], 405);
}

enforceReadRateLimit();

$type = ($_GET['type'] ?? 'neighborhood') === 'street' ? 'street' : 'neighborhood';
$window = $_GET['window'] ?? '30d';
$days = match ($window) {
    '7d' => 7,
    '90d' => 90,
    default => 30,
};
$windowNormalized = match ($window) {
    '7d' => '7d',
    '90d' => '90d',
    default => '30d',
};
$minReports = 5;

try {
    $pdo = getPdo();
    $since = gmdate('Y-m-d H:i:s', time() - $days * 86400);

    $stmt = $pdo->prepare(
        "SELECT area_type, area_id, time_bucket, incident_type, reporter_hash, created_at
         FROM reports
         WHERE status <> 'hidden'
           AND expires_at > UTC_TIMESTAMP()
           AND created_at >= :since
           AND area_type = :type"
    );
    $stmt->execute([
        ':since' => $since,
        ':type' => $type,
    ]);
    $rows = $stmt->fetchAll();

    $buckets = [];
    foreach ($rows as $row) {
        $key = $row['area_id'] . '|' . $row['time_bucket'];
        if (!isset($buckets[$key])) {
            $buckets[$key] = [
                'area_type' => $type,
                'area_id' => $row['area_id'],
                'time_bucket' => $row['time_bucket'],
                'window' => $windowNormalized,
                'report_count' => 0,
                'reporters' => [],
                'last_report_at' => $row['created_at'],
                'by_type' => [
                    'theft' => 0,
                    'harassment' => 0,
                    'suspicious' => 0,
                    'other' => 0,
                ],
            ];
        }
        $buckets[$key]['report_count']++;
        $buckets[$key]['reporters'][$row['reporter_hash']] = true;
        if ($row['created_at'] > $buckets[$key]['last_report_at']) {
            $buckets[$key]['last_report_at'] = $row['created_at'];
        }
        $typeCol = $row['incident_type'] === 'suspicious_activity' ? 'suspicious' : $row['incident_type'];
        if (isset($buckets[$key]['by_type'][$typeCol])) {
            $buckets[$key]['by_type'][$typeCol]++;
        }
    }

    $areas = [];
    foreach ($buckets as $entry) {
        $distinctReporters = count($entry['reporters']);
        $below = $entry['report_count'] < $minReports || $distinctReporters < $minReports;
        $areas[] = [
            'area_type' => $entry['area_type'],
            'area_id' => $entry['area_id'],
            'time_bucket' => $entry['time_bucket'],
            'window' => $entry['window'],
            'below_threshold' => $below,
            // Below the minimum-report threshold, no counts, no timestamps and no
            // type breakdown are returned: a bucket must never leak that an area
            // has activity (or when it happened) when fewer than 5 people reported.
            'report_count' => $below ? null : $entry['report_count'],
            'distinct_reporters' => $below ? null : $distinctReporters,
            'last_report_at' => $below ? null : gmdate('c', strtotime($entry['last_report_at'] . ' UTC')),
            'by_type' => $below ? null : $entry['by_type'],
            'by_time' => null,
        ];
    }

    sendJson([
        'min_reports' => $minReports,
        'areas' => $areas,
    ]);
} catch (Throwable $e) {
    sendJson(['error' => 'Database query failed'], 500);
}
