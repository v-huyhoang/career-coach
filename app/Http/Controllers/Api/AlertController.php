<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Services\AlertService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AlertController extends Controller
{
    protected AlertService $alertService;

    public function __construct(AlertService $alertService)
    {
        $this->alertService = $alertService;
    }

    /**
     * GET /api/alerts
     * Lấy danh sách cảnh báo công khai
     */
    public function index(Request $request): JsonResponse
    {
        $limit = (int) $request->query('limit', 20);
        $limit = min(max(1, $limit), 100);
        $region = $request->query('region');

        $alerts = $this->alertService->getPublicAlerts($region, $limit);

        $formattedAlerts = $alerts->map(function ($alert) {
            return [
                'id' => $alert->id,
                'title' => $alert->title,
                'scam_type' => $alert->scam_type,
                'region' => $alert->region,
                'report_count' => $alert->report_count,
                'severity' => $alert->severity,
                'broadcasted_at' => $alert->broadcasted_at?->toIso8601String(),
            ];
        });

        return response()->json([
            'alerts' => $formattedAlerts,
        ], 200);
    }

    /**
     * GET /api/alerts/{id}
     * Chi tiết một cảnh báo
     */
    public function show(string $id): JsonResponse
    {
        $alert = $this->alertService->getAlertById($id);

        if (!$alert) {
            return response()->json([
                'error' => [
                    'code' => 'NOT_FOUND',
                    'message' => 'Không tìm thấy cảnh báo này.',
                ],
            ], 404);
        }

        return response()->json([
            'id' => $alert->id,
            'title' => $alert->title,
            'scam_type' => $alert->scam_type,
            'region' => $alert->region,
            'report_count' => $alert->report_count,
            'severity' => $alert->severity,
            'description' => $alert->description,
            'advice' => $alert->advice,
            'broadcasted_at' => $alert->broadcasted_at?->toIso8601String(),
        ], 200);
    }
}
