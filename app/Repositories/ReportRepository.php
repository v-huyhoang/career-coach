<?php

namespace App\Repositories;

use App\Models\Report;
use Illuminate\Database\Eloquent\Collection;

class ReportRepository
{
    public function create(array $data): Report
    {
        return Report::create($data);
    }

    public function findById(string $id): ?Report
    {
        return Report::find($id);
    }

    public function updateAnalysis(Report $report, array $analysis, ?string $qdrantPointId, string $status = 'processed'): bool
    {
        return $report->update([
            'gemini_analysis' => $analysis,
            'qdrant_point_id' => $qdrantPointId,
            'status' => $status,
        ]);
    }

    public function getByPhone(string $phone): Collection
    {
        return Report::where('reported_phone', $phone)
            ->orderBy('created_at', 'desc')
            ->get();
    }
}
