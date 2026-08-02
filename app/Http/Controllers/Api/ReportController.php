<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Services\ReportService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;

class ReportController extends Controller
{
    protected ReportService $reportService;

    public function __construct(ReportService $reportService)
    {
        $this->reportService = $reportService;
    }

    /**
     * POST /api/reports
     * Gửi một báo cáo lừa đảo mới
     */
    public function store(Request $request): JsonResponse
    {
        $validator = Validator::make($request->all(), [
            'raw_content' => 'required|string|max:2000',
            'channel' => 'required|string|in:sms,call,zalo,email,other',
            'reported_phone' => 'nullable|string|max:20',
            'region' => 'nullable|string|max:100',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'error' => [
                    'code' => 'VALIDATION_ERROR',
                    'message' => $validator->errors()->first(),
                ],
            ], 422);
        }

        $report = $this->reportService->createReport($validator->validated());

        return response()->json([
            'report_id' => $report->id,
            'status' => 'pending',
        ], 202);
    }

    /**
     * POST /api/reports/seed-demo (Chỉ dùng demo, không deploy production)
     */
    public function seedDemo(Request $request): JsonResponse
    {
        $validator = Validator::make($request->all(), [
            'scenario' => 'nullable|string',
            'count' => 'nullable|integer|min:1|max:50',
            'region' => 'nullable|string',
            'spread_minutes' => 'nullable|integer',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'error' => [
                    'code' => 'VALIDATION_ERROR',
                    'message' => $validator->errors()->first(),
                ],
            ], 422);
        }

        $result = $this->reportService->seedDemoScenario($validator->validated());

        return response()->json($result, 200);
    }
}
