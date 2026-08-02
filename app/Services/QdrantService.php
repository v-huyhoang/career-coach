<?php

namespace App\Services;

use Illuminate\Http\Client\PendingRequest;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

class QdrantService
{
    private readonly string $host;

    private readonly string $collection;

    private readonly ?string $apiKey;

    public function __construct()
    {
        $this->host = rtrim((string) config('services.qdrant.host'), '/');
        $this->collection = (string) config('services.qdrant.collection');
        $this->apiKey = config('services.qdrant.api_key');
    }

    public function upsertPoint(string $pointId, array $vector, array $payload): bool
    {
        if ($vector === []) {
            return false;
        }

        try {
            return $this->client()->put("{$this->host}/collections/{$this->collection}/points", [
                'points' => [['id' => $pointId, 'vector' => $vector, 'payload' => $payload]],
            ])->successful();
        } catch (\Throwable $exception) {
            Log::warning('Qdrant upsert unavailable.', ['error' => $exception->getMessage()]);

            return false;
        }
    }

    public function searchSimilar(array $vector, int $limit = 20, float $scoreThreshold = 0.82): array
    {
        if ($vector === []) {
            return [];
        }

        try {
            $response = $this->client()->post("{$this->host}/collections/{$this->collection}/points/search", [
                'vector' => $vector,
                'limit' => $limit,
                'score_threshold' => $scoreThreshold,
                'with_payload' => true,
            ]);

            return $response->successful() ? ($response->json('result') ?? []) : [];
        } catch (\Throwable $exception) {
            Log::warning('Qdrant search unavailable.', ['error' => $exception->getMessage()]);

            return [];
        }
    }

    private function client(): PendingRequest
    {
        $request = Http::acceptJson()->asJson()->timeout(5)->retry(2, 200, throw: false);

        return $this->apiKey ? $request->withToken($this->apiKey) : $request;
    }
}
