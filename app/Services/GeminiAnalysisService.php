<?php

namespace App\Services;

use Illuminate\Http\Client\PendingRequest;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

class GeminiAnalysisService
{
    private readonly string $apiKey;

    private readonly string $baseUrl;

    private readonly string $textModel;

    private readonly string $embeddingModel;

    public function __construct()
    {
        $this->apiKey = (string) config('services.gemini.api_key', '');
        $this->baseUrl = rtrim((string) config('services.gemini.base_url', 'https://generativelanguage.googleapis.com/v1beta/models'), '/');
        $this->textModel = (string) config('services.gemini.text_model', 'gemini-2.0-flash');
        $this->embeddingModel = (string) config('services.gemini.embedding_model', 'text-embedding-004');
    }

    public function analyzeReport(string $rawContent): array
    {
        if ($this->apiKey === '') {
            return $this->fallbackAnalysis($rawContent);
        }

        $prompt = <<<'PROMPT'
Phân loại báo cáo lừa đảo tại Việt Nam. Chỉ trả JSON hợp lệ với schema:
{"scam_type": string, "severity": "low|medium|high|critical", "confidence": number, "keywords": string[], "summary": string}
Không suy diễn dữ liệu cá nhân. Nếu chưa đủ bằng chứng, dùng scam_type "khác" và severity "low".
PROMPT;

        try {
            $response = $this->client()->post($this->modelEndpoint($this->textModel, 'generateContent'), [
                'systemInstruction' => ['parts' => [['text' => $prompt]]],
                'contents' => [['parts' => [['text' => $rawContent]]]],
                'generationConfig' => ['responseMimeType' => 'application/json', 'temperature' => 0.1],
            ]);

            $parsed = json_decode((string) data_get($response->json(), 'candidates.0.content.parts.0.text', '{}'), true);

            if ($response->successful() && $this->validAnalysis($parsed)) {
                return $parsed;
            }
        } catch (\Throwable $exception) {
            Log::warning('Gemini report analysis unavailable.', ['error' => $exception->getMessage()]);
        }

        return $this->fallbackAnalysis($rawContent);
    }

    public function generateEmbedding(string $rawContent, string $summary = ''): array
    {
        if ($this->apiKey === '') {
            return [];
        }

        try {
            $response = $this->client()->post($this->modelEndpoint($this->embeddingModel, 'embedContent'), [
                'model' => 'models/'.$this->embeddingModel,
                'content' => ['parts' => [['text' => trim($rawContent.' '.$summary)]]],
            ]);

            return $response->successful() ? ($response->json('embedding.values') ?? []) : [];
        } catch (\Throwable $exception) {
            Log::warning('Gemini embedding unavailable.', ['error' => $exception->getMessage()]);

            return [];
        }
    }

    public function generateCheckNumberSummary(string $riskLevel, string $scamType, int $reportCount, string $confidence): string
    {
        if ($riskLevel === 'unknown') {
            return 'Chưa có báo cáo liên quan đến số này. Bạn vẫn nên thận trọng với yêu cầu chuyển tiền hoặc cung cấp OTP.';
        }

        return "Đã có {$reportCount} báo cáo cộng đồng về dấu hiệu {$scamType}. Hãy xác minh qua kênh chính thức và không cung cấp OTP hoặc chuyển tiền cho người lạ.";
    }

    public function analyzeScreenshot(string $imageData, string $mimeType): array
    {
        $base64 = preg_replace('#^data:[^;]+;base64,#', '', $imageData) ?? '';

        if ($this->apiKey === '' || base64_decode($base64, true) === false) {
            return $this->fallbackScreenshot();
        }

        try {
            $response = $this->client()->post($this->modelEndpoint($this->textModel, 'generateContent'), [
                'contents' => [['parts' => [
                    ['text' => 'Đọc ảnh và chỉ trả JSON: reported_phone, scam_type, description, evidence_text. Không suy diễn nội dung không nhìn thấy.'],
                    ['inlineData' => ['mimeType' => $mimeType, 'data' => $base64]],
                ]]],
                'generationConfig' => ['responseMimeType' => 'application/json', 'temperature' => 0.1],
            ]);

            $parsed = json_decode((string) data_get($response->json(), 'candidates.0.content.parts.0.text', '{}'), true);

            if ($response->successful() && is_array($parsed)) {
                return [
                    'reported_phone' => $parsed['reported_phone'] ?? null,
                    'scam_type' => $parsed['scam_type'] ?? 'khác',
                    'description' => $parsed['description'] ?? 'Ảnh đã được phân tích.',
                    'evidence_text' => $parsed['evidence_text'] ?? '',
                ];
            }
        } catch (\Throwable $exception) {
            Log::warning('Gemini screenshot analysis unavailable.', ['error' => $exception->getMessage()]);
        }

        return $this->fallbackScreenshot();
    }

    private function client(): PendingRequest
    {
        return Http::acceptJson()->asJson()->timeout(15)->retry(2, 250, throw: false);
    }

    private function modelEndpoint(string $model, string $action): string
    {
        return "{$this->baseUrl}/{$model}:{$action}?key={$this->apiKey}";
    }

    private function validAnalysis(mixed $analysis): bool
    {
        return is_array($analysis)
            && isset($analysis['scam_type'], $analysis['severity'], $analysis['confidence'], $analysis['keywords'], $analysis['summary'])
            && in_array($analysis['severity'], ['low', 'medium', 'high', 'critical'], true);
    }

    private function fallbackAnalysis(string $content): array
    {
        $lower = mb_strtolower($content);
        $rules = [
            ['needles' => ['otp', 'ngân hàng', 'khóa tài khoản'], 'type' => 'giả danh ngân hàng', 'severity' => 'high'],
            ['needles' => ['công an', 'tòa án', 'phạt nguội'], 'type' => 'giả danh công an/tòa án', 'severity' => 'critical'],
            ['needles' => ['trúng thưởng', 'phí nhận thưởng'], 'type' => 'trúng thưởng giả', 'severity' => 'medium'],
            ['needles' => ['việc nhẹ', 'lương cao', 'hoa hồng'], 'type' => 'tuyển dụng việc nhẹ lương cao', 'severity' => 'high'],
            ['needles' => ['shipper', 'giao hàng', 'đơn hàng'], 'type' => 'giả danh shipper/giao hàng', 'severity' => 'medium'],
            ['needles' => ['đầu tư', 'tiền ảo', 'chứng khoán'], 'type' => 'lừa đầu tư/tài chính', 'severity' => 'high'],
        ];

        foreach ($rules as $rule) {
            foreach ($rule['needles'] as $needle) {
                if (str_contains($lower, $needle)) {
                    return [
                        'scam_type' => $rule['type'],
                        'severity' => $rule['severity'],
                        'confidence' => 0.75,
                        'keywords' => $rule['needles'],
                        'summary' => 'Nội dung có dấu hiệu '.$rule['type'].' theo phân tích dự phòng.',
                    ];
                }
            }
        }

        return ['scam_type' => 'khác', 'severity' => 'low', 'confidence' => 0.4, 'keywords' => [], 'summary' => 'Chưa đủ dữ liệu để phân loại.'];
    }

    private function fallbackScreenshot(): array
    {
        return [
            'reported_phone' => null,
            'scam_type' => 'khác',
            'description' => 'Dịch vụ phân tích ảnh đang tạm thời không khả dụng.',
            'evidence_text' => '',
        ];
    }
}
