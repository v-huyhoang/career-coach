<?php

namespace App\Services;

use App\Models\Alert;
use App\Repositories\AlertRepository;
use Illuminate\Database\Eloquent\Collection;

class AlertService
{
    protected AlertRepository $alertRepository;

    public function __construct(AlertRepository $alertRepository)
    {
        $this->alertRepository = $alertRepository;
    }

    public function getPublicAlerts(?string $region = null, int $limit = 20): Collection
    {
        return $this->alertRepository->getPublicAlerts($region, $limit);
    }

    public function getAlertById(string $id): ?Alert
    {
        return $this->alertRepository->findById($id);
    }

    public function getSevenDayTrends(?string $region = null): array
    {
        return $this->alertRepository->getSevenDayTrends($region);
    }

    public function recordFeedback(string $id, string $type): ?Alert
    {
        return $this->alertRepository->recordFeedback($id, $type);
    }
}
