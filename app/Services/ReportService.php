<?php

namespace App\Services;

use App\Events\ScamAlertBroadcast;
use App\Jobs\AnalyzeReportJob;
use App\Models\BlacklistItem;
use App\Models\Report;
use App\Repositories\AlertRepository;
use App\Repositories\ClusterRepository;
use App\Repositories\ReportRepository;

class ReportService
{
    protected ReportRepository $reportRepository;

    protected ClusterRepository $clusterRepository;

    protected AlertRepository $alertRepository;

    protected GeminiAnalysisService $geminiService;

    public function __construct(
        ReportRepository $reportRepository,
        ClusterRepository $clusterRepository,
        AlertRepository $alertRepository,
        GeminiAnalysisService $geminiService
    ) {
        $this->reportRepository = $reportRepository;
        $this->clusterRepository = $clusterRepository;
        $this->alertRepository = $alertRepository;
        $this->geminiService = $geminiService;
    }

    /**
     * Tiếp nhận báo cáo mới và đẩy vào Queue xử lý bất đồng bộ
     */
    public function createReport(array $data): Report
    {
        $report = $this->reportRepository->create([
            'raw_content' => $data['raw_content'],
            'channel' => $data['channel'],
            'reported_phone' => $data['reported_phone'] ?? null,
            'region' => $data['region'] ?? null,
            'status' => 'pending',
        ]);

        // Dispatch Job xử lý bất đồng bộ qua Horizon
        AnalyzeReportJob::dispatch($report);

        return $report;
    }

    /**
     * Tra cứu riêng tư rủi ro của một số điện thoại
     */
    public function checkPhoneRisk(string $phone): array
    {
        $cleanPhone = preg_replace('/\s+/', '', trim($phone));
        $relatedReports = $this->reportRepository->getByPhone($cleanPhone);

        if ($relatedReports->isEmpty()) {
            return [
                'risk_level' => 'unknown',
                'matched_cluster' => false,
                'message' => 'Chưa có báo cáo nào liên quan đến số này.',
            ];
        }

        $reportCount = $relatedReports->count();
        $latestReport = $relatedReports->first();
        $scamType = $latestReport->gemini_analysis['scam_type'] ?? 'khả nghi';

        $riskLevel = $reportCount >= 3 ? 'high' : ($reportCount >= 2 ? 'medium' : 'low');
        $confidence = 'unverified';

        $customMessage = $this->geminiService->generateCheckNumberSummary(
            $riskLevel,
            $scamType,
            $reportCount,
            $confidence
        );

        return [
            'risk_level' => $riskLevel,
            'matched_cluster' => true,
            'scam_type' => $scamType,
            'report_count_related' => $reportCount,
            'confidence' => $confidence,
            'message' => $customMessage,
        ];
    }

    /**
     * Seed dữ liệu báo cáo giả lập phục vụ demo
     */
    public function seedDemoScenario(array $params): array
    {
        $scenario = $params['scenario'] ?? 'bank_impersonation';
        $count = (int) ($params['count'] ?? 12);
        $region = $params['region'] ?? 'TP.HCM';

        $scamType = 'giả danh ngân hàng';
        $sampleContent = 'Tài khoản của quý khách đã bị khoá do phát sinh giao dịch bất thường. Vui lòng cung cấp mã OTP để xác minh trong 30 phút.';
        $demoPhone = '0909000001';

        if ($scenario === 'lottery_scam') {
            $scamType = 'trúng thưởng giả';
            $sampleContent = 'Chúc mừng bạn trúng thưởng giải đặc biệt 100 triệu, vui lòng đóng phí 1 triệu để nhận thưởng.';
        } elseif ($scenario === 'police_scam') {
            $scamType = 'giả danh công an/toà án';
            $sampleContent = 'Bạn liên quan đến hồ sơ án phạt vi phạm, vui lòng chuyển khoản tài khoản tạm giữ để xác minh.';
        }

        $cluster = $this->clusterRepository->createCluster([
            'scam_type' => $scamType,
            'region' => $region,
            'similarity_threshold' => 0.82,
            'report_count' => $count,
            'reporter_diversity_score' => 0.85,
            'first_reported_at' => now()->subMinutes(10),
            'last_reported_at' => now(),
            'severity' => 'high',
            'status' => 'pending_review',
        ]);

        for ($i = 0; $i < $count; $i++) {
            $report = $this->reportRepository->create([
                'raw_content' => $sampleContent." (Báo cáo demo #{$i})",
                'channel' => $i % 2 === 0 ? 'sms' : 'call',
                'reported_phone' => $demoPhone,
                'region' => $region,
                'gemini_analysis' => [
                    'scam_type' => $scamType,
                    'severity' => 'high',
                    'confidence' => 0.95,
                    'keywords' => ['OTP', 'xác minh', 'khẩn cấp'],
                    'summary' => "Tin nhắn/cuộc gọi giả lập kịch bản {$scamType}.",
                ],
                'status' => 'processed',
            ]);

            $this->clusterRepository->attachReport($cluster, $report->id, 0.92);
        }

        // Tạo alert tương ứng
        $alert = $this->alertRepository->create([
            'scam_cluster_id' => $cluster->id,
            'title' => "Cảnh báo: {$scamType} lan truyền tại {$region}",
            'message' => "Phát hiện mẫu tin nhắn/cuộc gọi {$scamType}, tăng {$count} báo cáo trong vòng vài phút tại khu vực {$region}.",
            'description' => "Nhiều người dùng tại {$region} báo cáo nhận được thông tin nghi ngờ {$scamType}.",
            'scam_type' => $scamType,
            'region' => $region,
            'report_count' => $count,
            'severity' => 'high',
            'advice' => 'Tuyệt đối không cung cấp mã OTP, chuyển tiền hay làm theo hướng dẫn của đối tượng lạ.',
            'broadcasted_at' => now(),
        ]);

        broadcast(new ScamAlertBroadcast($alert));

        BlacklistItem::updateOrCreate(
            ['type' => 'phone', 'identifier' => $demoPhone],
            [
                'title' => "Số điện thoại liên quan {$scamType}",
                'scam_type' => $scamType,
                'report_count' => $count,
                'risk_level' => 'critical',
                'region' => $region,
                'first_seen' => now()->subMinutes(10),
                'last_seen' => now(),
                'notes' => 'Dữ liệu mô phỏng được tạo từ màn hình demo local.',
            ],
        );

        return [
            'inserted' => $count,
            'cluster_id' => $cluster->id,
            'alert' => $alert->toApiArray(),
        ];
    }
}
