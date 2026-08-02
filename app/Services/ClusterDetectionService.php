<?php

namespace App\Services;

use App\Events\ClusterThresholdReached;
use App\Models\Report;
use App\Models\ScamCluster;
use App\Repositories\ClusterRepository;

class ClusterDetectionService
{
    protected ClusterRepository $clusterRepository;

    public function __construct(ClusterRepository $clusterRepository)
    {
        $this->clusterRepository = $clusterRepository;
    }

    /**
     * Gắn báo cáo vào cụm hiện có hoặc tạo cụm mới nếu chưa có
     */
    public function processClusterMatch(Report $report, array $geminiAnalysis, array $similarResults): ScamCluster
    {
        $scamType = $geminiAnalysis['scam_type'] ?? 'khác';
        $severity = $geminiAnalysis['severity'] ?? 'low';
        $region = $report->region;

        // 1. Tìm cụm tương thích gần nhất
        $cluster = $this->clusterRepository->findMatchingCluster($scamType, $region);

        if (!$cluster) {
            // Tạo cụm mới nếu chưa có
            $cluster = $this->clusterRepository->createCluster([
                'scam_type' => $scamType,
                'region' => $region ?: 'Toàn quốc',
                'similarity_threshold' => (float) config('app.cluster_similarity_min', 0.82),
                'report_count' => 1,
                'reporter_diversity_score' => 0.20,
                'first_reported_at' => now(),
                'last_reported_at' => now(),
                'severity' => $severity,
                'status' => 'new',
            ]);
        } else {
            // Tăng số lượng báo cáo & điểm đa dạng người dùng
            $this->clusterRepository->incrementCountAndDiversity($cluster, 0.10);
        }

        // 2. Liên kết report vào cluster
        $similarityScore = !empty($similarResults) ? ($similarResults[0]['score'] ?? 0.85) : 0.85;
        $this->clusterRepository->attachReport($cluster, $report->id, $similarityScore);

        // 3. Kiểm tra ngưỡng bùng phát để kích hoạt cảnh báo
        $thresholdCount = (int) env('CLUSTER_THRESHOLD_COUNT', 5);
        if ($cluster->report_count >= $thresholdCount && $cluster->status === 'new') {
            $this->clusterRepository->updateStatus($cluster, 'pending_review');
            ClusterThresholdReached::dispatch($cluster);
        }

        return $cluster;
    }
}
