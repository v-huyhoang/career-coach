<?php

namespace App\Repositories;

use App\Models\Alert;
use Illuminate\Database\Eloquent\Collection;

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

    public function create(array $data): Alert
    {
        return Alert::create($data);
    }
}
