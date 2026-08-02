<?php

namespace App\Jobs;

use App\Models\Report;
use App\Repositories\ReportRepository;
use App\Services\GeminiAnalysisService;
use App\Services\QdrantService;
use App\Services\ClusterDetectionService;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Str;

class AnalyzeReportJob implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    protected Report $report;

    public function __construct(Report $report)
    {
        $this->report = $report;
    }

    public function handle(
        GeminiAnalysisService $geminiService,
        QdrantService $qdrantService,
        ClusterDetectionService $clusterService,
        ReportRepository $reportRepository
    ): void {
        // 1. Phân tích nội dung qua Gemini API
        $analysis = $geminiService->analyzeReport($this->report->raw_content);

        // 2. Tạo vector embedding
        $embedding = $geminiService->generateEmbedding($this->report->raw_content, $analysis['summary'] ?? '');

        // 3. Upsert vào Qdrant Vector DB
        $qdrantPointId = (string) Str::uuid();
        if (!empty($embedding)) {
            $qdrantService->upsertPoint($qdrantPointId, $embedding, [
                'report_id' => $this->report->id,
                'scam_type' => $analysis['scam_type'] ?? 'khác',
                'region' => $this->report->region,
                'created_at' => $this->report->created_at?->toIso8601String(),
            ]);
        }

        // 4. Tìm các báo cáo tương tự
        $similarResults = !empty($embedding)
            ? $qdrantService->searchSimilar($embedding, 20, 0.82)
            : [];

        // 5. Cập nhật trạng thái báo cáo
        $reportRepository->updateAnalysis($this->report, $analysis, $qdrantPointId, 'processed');

        // 6. Phát hiện & gom cụm lừa đảo (Scam Cluster)
        $clusterService->processClusterMatch($this->report, $analysis, $similarResults);
    }
}
