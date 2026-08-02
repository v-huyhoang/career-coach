<?php

namespace App\Services;

use App\Models\Report;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

class GeminiAnalysisService
{
    protected string $apiKey;
    protected string $baseUrl;

    public function __construct()
    {
        $this->apiKey = config('services.gemini.api_key', env('GEMINI_API_KEY', ''));
        $this->baseUrl = 'https://generativelanguage.googleapis.com/v1beta/models';
    }

    /**
     * Phân tích nội dung báo cáo bằng Gemini API (Structured Output JSON)
     */
    public function analyzeReport(string $rawContent): array
    {
        $systemPrompt = <<<PROMPT
Bạn là hệ thống phân loại báo cáo lừa đảo cho một ứng dụng cảnh báo cộng đồng tại Việt Nam.
Nhiệm vụ: đọc nội dung một báo cáo do người dùng gửi (tin nhắn, mô tả cuộc gọi) và trích xuất thông tin có cấu trúc.

Quy tắc bắt buộc:
- CHỈ trả về JSON hợp lệ, không thêm văn bản giải thích, không markdown code fence.
- "scam_type" phải là một trong các giá trị cố định sau (không tự tạo giá trị mới):
  ["giả danh ngân hàng", "giả danh công an/toà án", "giả danh người thân/bạn bè", "lừa đầu tư/tài chính", "trúng thưởng giả", "tuyển dụng việc nhẹ lương cao", "giả danh shipper/giao hàng", "khác"]
- "severity" chỉ nhận: "low" | "medium" | "high" | "critical"
- "confidence" là số float 0.0-1.0 thể hiện độ chắc chắn của việc phân loại.
- "keywords" tối đa 5 từ khoá, tiếng Việt, không trùng lặp ý nghĩa.
- Nếu nội dung không đủ dấu hiệu lừa đảo rõ ràng, vẫn trả JSON với scam_type: "khác" và severity: "low", không được từ chối trả lời.
- Không suy diễn thông tin cá nhân không có trong văn bản gốc.

Schema JSON output:
{
  "scam_type": string,
  "severity": "low" | "medium" | "high" | "critical",
  "confidence": number,
  "keywords": string[],
  "summary": string
}
PROMPT;

        $endpoint = "{$this->baseUrl}/gemini-2.0-flash:generateContent?key={$this->apiKey}";

        try {
            $response = Http::withHeaders([
                'Content-Type' => 'application/json',
            ])->post($endpoint, [
                'systemInstruction' => [
                    'parts' => [['text' => $systemPrompt]],
                ],
                'contents' => [
                    [
                        'parts' => [['text' => $rawContent]],
                    ],
                ],
                'generationConfig' => [
                    'responseMimeType' => 'application/json',
                    'temperature' => 0.1,
                ],
            ]);

            if ($response->successful()) {
                $data = $response->json();
                $text = $data['candidates'][0]['content']['parts'][0]['text'] ?? '{}';
                $parsed = json_decode($text, true);

                if (is_array($parsed) && isset($parsed['scam_type'])) {
                    return $parsed;
                }
            }
        } catch (\Throwable $e) {
            Log::error('Gemini Analysis Failed: ' . $e->getMessage());
        }

        // Fallback heuristic nếu API lỗi hoặc không khả dụng
        return $this->fallbackAnalysis($rawContent);
    }

    /**
     * Tạo vector embedding cho báo cáo từ Gemini Embedding API
     */
    public function generateEmbedding(string $rawContent, string $summary = ''): array
    {
        $inputText = trim($rawContent . ' ' . $summary);
        $endpoint = "{$this->baseUrl}/text-embedding-004:embedContent?key={$this->apiKey}";

        try {
            $response = Http::withHeaders([
                'Content-Type' => 'application/json',
            ])->post($endpoint, [
                'model' => 'models/text-embedding-004',
                'content' => [
                    'parts' => [['text' => $inputText]],
                ],
            ]);

            if ($response->successful()) {
                $data = $response->json();
                return $data['embedding']['values'] ?? [];
            }
        } catch (\Throwable $e) {
            Log::error('Gemini Embedding Failed: ' . $e->getMessage());
        }

        return [];
    }

    /**
     * Tạo văn bản cảnh báo tự nhiên cho kết quả check-number
     */
    public function generateCheckNumberSummary(string $riskLevel, string $scamType, int $reportCount, string $confidence): string
    {
        $systemPrompt = <<<PROMPT
Bạn nhận vào dữ liệu tra cứu một số điện thoại từ hệ thống (risk_level, scam_type, report_count_related, confidence).
Nhiệm vụ: viết một đoạn cảnh báo ngắn (2-3 câu), giọng điệu bình tĩnh, dễ hiểu cho người lớn tuổi, KHÔNG gây hoảng loạn.

Quy tắc:
- Nếu risk_level = "unknown": trấn an nhẹ nhàng, nhắc vẫn nên cẩn trọng với người lạ.
- Nếu risk_level != "unknown" và confidence = "unverified": dùng ngôn ngữ như "có dấu hiệu", "một số người dùng khác cũng báo cáo", tuyệt đối không khẳng định chắc chắn 100%.
- Nếu confidence = "verified": có thể dùng ngôn ngữ chắc chắn hơn.
- Không dùng thuật ngữ kỹ thuật (không nói "cluster", "similarity score"...).
- Luôn kết thúc bằng một hành động cụ thể nên làm (VD: "không cung cấp OTP cho bất kỳ ai qua điện thoại").
PROMPT;

        $userContext = "risk_level: {$riskLevel}, scam_type: {$scamType}, report_count_related: {$reportCount}, confidence: {$confidence}";
        $endpoint = "{$this->baseUrl}/gemini-2.0-flash:generateContent?key={$this->apiKey}";

        try {
            $response = Http::post($endpoint, [
                'systemInstruction' => ['parts' => [['text' => $systemPrompt]]],
                'contents' => [['parts' => [['text' => $userContext]]]],
            ]);

            if ($response->successful()) {
                $data = $response->json();
                return trim($data['candidates'][0]['content']['parts'][0]['text'] ?? '');
            }
        } catch (\Throwable $e) {
            Log::error('Gemini CheckNumber Summary Failed: ' . $e->getMessage());
        }

        if ($riskLevel === 'unknown') {
            return 'Chưa có báo cáo nào liên quan đến số này. Vui lòng vẫn giữ cảnh giác trước các yêu cầu chuyển tiền bất thường.';
        }

        return "Một số người dùng khác cũng báo cáo số này với dấu hiệu {$scamType}. Vui lòng cẩn trọng và tuyệt đối không cung cấp mã OTP hay chuyển tiền cho người lạ.";
    }

    /**
     * Fallback phân tích thủ công nếu Gemini API gián đoạn
     */
    protected function fallbackAnalysis(string $rawContent): array
    {
        $lower = mb_strtolower($rawContent);
        $scamType = 'khác';
        $severity = 'low';
        $keywords = [];

        if (str_contains($lower, 'otp') || str_contains($lower, 'ngân hàng') || str_contains($lower, 'khoá tài khoản') || str_contains($lower, 'stk')) {
            $scamType = 'giả danh ngân hàng';
            $severity = 'high';
            $keywords = ['OTP', 'khoá tài khoản', 'ngân hàng'];
        } elseif (str_contains($lower, 'công an') || str_contains($lower, 'toà án') || str_contains($lower, 'vi phạm') || str_contains($lower, 'phạt nguội')) {
            $scamType = 'giả danh công an/toà án';
            $severity = 'critical';
            $keywords = ['công an', 'vi phạm', 'lệnh bắt'];
        } elseif (str_contains($lower, 'phụ huynh') || str_contains($lower, 'học sinh') || str_contains($lower, 'người thân') || str_contains($lower, 'bạn bè') || str_contains($lower, 'cấp cứu') || str_contains($lower, 'tai nạn') || str_contains($lower, 'viện phí') || str_contains($lower, 'con đang')) {
            $scamType = 'giả danh người thân/bạn bè';
            $severity = 'high';
            $keywords = ['phụ huynh', 'học sinh', 'cấp cứu', 'giả danh người thân'];
        } elseif (str_contains($lower, 'trúng thưởng') || str_contains($lower, 'phí nhận thưởng') || str_contains($lower, 'quà tặng')) {
            $scamType = 'trúng thưởng giả';
            $severity = 'medium';
            $keywords = ['trúng thưởng', 'đóng phí'];
        } elseif (str_contains($lower, 'việc nhẹ') || str_contains($lower, 'lương cao') || str_contains($lower, 'hoa hồng') || str_contains($lower, 'xem video')) {
            $scamType = 'tuyển dụng việc nhẹ lương cao';
            $severity = 'high';
            $keywords = ['việc nhẹ lương cao', 'hoa hồng'];
        } elseif (str_contains($lower, 'shipper') || str_contains($lower, 'giao hàng') || str_contains($lower, 'đơn hàng') || str_contains($lower, 'cod')) {
            $scamType = 'giả danh shipper/giao hàng';
            $severity = 'medium';
            $keywords = ['shipper', 'đơn hàng'];
        } elseif (str_contains($lower, 'đầu tư') || str_contains($lower, 'chứng khoán') || str_contains($lower, 'tiền ảo') || str_contains($lower, 'sàn')) {
            $scamType = 'lừa đầu tư/tài chính';
            $severity = 'high';
            $keywords = ['đầu tư', 'tài chính'];
        }

        return [
            'scam_type' => $scamType,
            'severity' => $severity,
            'confidence' => 0.85,
            'keywords' => $keywords ?: ['báo cáo', 'khả nghi'],
            'summary' => 'Nội dung có dấu hiệu ' . $scamType . ' do cộng đồng gửi về.',
        ];
    }
}
