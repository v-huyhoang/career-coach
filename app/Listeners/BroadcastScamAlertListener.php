<?php

namespace App\Listeners;

use App\Events\ClusterThresholdReached;
use App\Events\ScamAlertBroadcast;
use App\Repositories\AlertRepository;

class BroadcastScamAlertListener
{
    protected AlertRepository $alertRepository;

    public function __construct(AlertRepository $alertRepository)
    {
        $this->alertRepository = $alertRepository;
    }

    public function handle(ClusterThresholdReached $event): void
    {
        $cluster = $event->cluster;

        // 1. Tạo bản ghi Alert trong CSDL
        $alert = $this->alertRepository->create([
            'scam_cluster_id' => $cluster->id,
            'title' => "Cảnh báo: Kịch bản {$cluster->scam_type} bùng phát tại {$cluster->region}",
            'message' => "Hệ thống ghi nhận {$cluster->report_count} báo cáo liên tiếp về kịch bản {$cluster->scam_type} tại {$cluster->region}.",
            'description' => "Đã ghi nhận sự gia tăng báo cáo độc lập mang dấu hiệu {$cluster->scam_type}. Hãy nâng cao cảnh giác và không làm theo hướng dẫn của kẻ gian.",
            'scam_type' => $cluster->scam_type,
            'region' => $cluster->region,
            'report_count' => $cluster->report_count,
            'severity' => $cluster->severity,
            'advice' => 'Tuyệt đối không đọc mã OTP, không chuyển tiền hay truy cập các đường link lạ.',
            'broadcasted_at' => now(),
        ]);

        // 2. Phát Broadcast WebSocket tới tất cả Client đang lắng nghe trên channel 'scam-alerts'
        broadcast(new ScamAlertBroadcast($alert));
    }
}
