<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Services\CareerMatchingService;
use Illuminate\Http\Request;
use Exception;

class CvController extends Controller
{
    public function __construct(
        protected CareerMatchingService $matchingService
    ) {}

    public function analyze(Request $request)
    {
        // Kiểm tra đầu vào: Bắt buộc phải có đoạn văn bản CV và dài ít nhất 50 ký tự
        $request->validate([
            'cv_text' => 'required|string|min:50'
        ]);

        try {
            // Gọi tầng Service để làm mọi việc nặng nhọc
            $result = $this->matchingService->analyzeCvAndMatchJob($request->input('cv_text'));

            // Trả về JSON cho Frontend
            return response()->json([
                'status' => 'success',
                'data' => $result
            ]);
        } catch (Exception $e) {
            return response()->json([
                'status' => 'error',
                'message' => $e->getMessage()
            ], 500);
        }
    }
}
