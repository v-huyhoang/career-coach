<?php

namespace App\Services;

use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

class QdrantService
{
    protected string $host;
    protected string $collection;

    public function __construct()
    {
        $this->host = env('QDRANT_HOST', 'http://localhost:6333');
        $this->collection = env('QDRANT_COLLECTION', 'scam_reports');
    }

    /**
     * Upsert một point vector vào Qdrant collection
     */
    public function upsertPoint(string $pointId, array $vector, array $payload): bool
    {
        if (empty($vector)) {
            return false;
        }

        $url = "{$this->host}/collections/{$this->collection}/points";

        try {
            $response = Http::put($url, [
                'points' => [
                    [
                        'id' => $pointId,
                        'vector' => $vector,
                        'payload' => $payload,
                    ],
                ],
            ]);

            return $response->successful();
        } catch (\Throwable $e) {
            Log::error("Qdrant Upsert Point Failed: " . $e->getMessage());
            return false;
        }
    }

    /**
     * Tìm kiếm các báo cáo tương tự dựa trên vector cosine similarity
     */
    public function searchSimilar(array $vector, int $limit = 20, float $scoreThreshold = 0.82): array
    {
        if (empty($vector)) {
            return [];
        }

        $url = "{$this->host}/collections/{$this->collection}/points/search";

        try {
            $response = Http::post($url, [
                'vector' => $vector,
                'limit' => $limit,
                'score_threshold' => $scoreThreshold,
                'with_payload' => true,
            ]);

            if ($response->successful()) {
                return $response->json()['result'] ?? [];
            }
        } catch (\Throwable $e) {
            Log::error("Qdrant Search Similar Failed: " . $e->getMessage());
        }

        return [];
    }
}
