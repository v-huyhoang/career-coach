<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Services\AlertService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;

class AlertController extends Controller
{
    public function __construct(private readonly AlertService $alertService) {}

    public function index(Request $request): JsonResponse
    {
        $limit = min(max(1, (int) $request->query('limit', 20)), 100);
        $alerts = $this->alertService->getPublicAlerts($request->query('region'), $limit);

        return response()->json(['alerts' => $alerts->map->toApiArray()]);
    }

    public function show(string $id): JsonResponse
    {
        $alert = $this->alertService->getAlertById($id);

        return $alert
            ? response()->json($alert->toApiArray())
            : $this->notFound();
    }

    public function trends(Request $request): JsonResponse
    {
        return response()->json([
            'trends' => $this->alertService->getSevenDayTrends($request->query('region')),
        ]);
    }

    public function feedback(Request $request, string $id): JsonResponse
    {
        $validator = Validator::make($request->all(), [
            'feedback_type' => 'required|string|in:encountered,near_miss',
        ]);

        if ($validator->fails()) {
            return response()->json(['error' => [
                'code' => 'VALIDATION_ERROR',
                'message' => $validator->errors()->first(),
            ]], 422);
        }

        $alert = $this->alertService->recordFeedback($id, $validator->validated()['feedback_type']);

        return $alert
            ? response()->json(['success' => true, 'alert' => $alert->toApiArray()])
            : $this->notFound();
    }

    private function notFound(): JsonResponse
    {
        return response()->json(['error' => [
            'code' => 'NOT_FOUND',
            'message' => 'Không tìm thấy cảnh báo này.',
        ]], 404);
    }
}
