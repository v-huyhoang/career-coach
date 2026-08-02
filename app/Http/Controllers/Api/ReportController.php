<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Services\GeminiAnalysisService;
use App\Services\ReportService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;

class ReportController extends Controller
{
    public function __construct(
        private readonly ReportService $reportService,
        private readonly GeminiAnalysisService $geminiService,
    ) {}

    public function store(Request $request): JsonResponse
    {
        $validator = Validator::make($request->all(), [
            'raw_content' => 'required|string|max:2000',
            'channel' => 'required|string|in:sms,call,zalo,email,other',
            'reported_phone' => 'nullable|string|max:20',
            'region' => 'nullable|string|max:100',
        ]);

        if ($validator->fails()) {
            return $this->validationError($validator->errors()->first());
        }

        $report = $this->reportService->createReport($validator->validated());

        return response()->json(['report_id' => $report->id, 'status' => 'pending'], 202);
    }

    public function analyzeScreenshot(Request $request): JsonResponse
    {
        $validator = Validator::make($request->all(), [
            'image_data' => 'required|string|max:8000000',
            'mime_type' => 'required|string|in:image/jpeg,image/png,image/webp',
        ]);

        if ($validator->fails()) {
            return $this->validationError($validator->errors()->first());
        }

        $data = $validator->validated();
        $analysis = $this->geminiService->analyzeScreenshot($data['image_data'], $data['mime_type']);

        return response()->json(['analysis' => $analysis]);
    }

    public function seedDemo(Request $request): JsonResponse
    {
        if (! app()->environment(['local', 'testing'])) {
            return response()->json(['error' => [
                'code' => 'FORBIDDEN',
                'message' => 'Tính năng demo chỉ khả dụng trong môi trường local.',
            ]], 403);
        }

        $validator = Validator::make($request->all(), [
            'scenario' => 'nullable|string|in:bank_impersonation,lottery_scam,police_scam',
            'count' => 'nullable|integer|min:1|max:50',
            'region' => 'nullable|string|max:100',
            'spread_minutes' => 'nullable|integer|min:1|max:1440',
        ]);

        if ($validator->fails()) {
            return $this->validationError($validator->errors()->first());
        }

        return response()->json($this->reportService->seedDemoScenario($validator->validated()));
    }

    private function validationError(string $message): JsonResponse
    {
        return response()->json(['error' => [
            'code' => 'VALIDATION_ERROR',
            'message' => $message,
        ]], 422);
    }
}
