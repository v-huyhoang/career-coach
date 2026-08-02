<?php

namespace App\Repositories;

use App\Models\Alert;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Carbon;

class AlertRepository
{
    public function getPublicAlerts(?string $region = null, int $limit = 20): Collection
    {
        $query = Alert::query()->orderBy('broadcasted_at', 'desc');

        if ($region) {
            $query->where('region', $region);
        }

        return $query->limit($limit)->get();
    }

    public function findById(string $id): ?Alert
    {
        return Alert::find($id);
    }

    public function getSevenDayTrends(?string $region = null): array
    {
        $start = Carbon::today()->subDays(6);
        $alerts = Alert::query()
            ->where('broadcasted_at', '>=', $start)
            ->when($region, fn ($query, string $region) => $query->where('region', $region))
            ->get(['broadcasted_at', 'report_count', 'severity']);

        $grouped = $alerts->groupBy(fn (Alert $alert): string => $alert->broadcasted_at->toDateString());

        return collect(range(0, 6))->map(function (int $offset) use ($start, $grouped): array {
            $date = $start->copy()->addDays($offset)->toDateString();
            $alerts = $grouped->get($date, collect());

            return [
                'date' => $date,
                'count' => (int) $alerts->sum('report_count'),
                'critical_count' => (int) $alerts
                    ->where('severity', 'critical')
                    ->sum('report_count'),
            ];
        })->all();
    }

    public function create(array $data): Alert
    {
        return Alert::create($data);
    }

    public function recordFeedback(string $id, string $type): ?Alert
    {
        return DB::transaction(function () use ($id, $type): ?Alert {
            $alert = Alert::query()->lockForUpdate()->find($id);

            if (! $alert) {
                return null;
            }

            $alert->increment($type === 'encountered' ? 'encountered_count' : 'near_miss_count');
            $alert->refresh();

            $weight = $alert->report_count + ($alert->encountered_count * 1.5) + ($alert->near_miss_count * 2);
            $alert->update(['validation_score' => min(99, max(82, (int) (86 + min(13, $weight * 0.25))))]);

            return $alert->fresh();
        }, 3);
    }
}
