<?php

namespace App\Repositories;

use App\Models\ScamCluster;
use App\Models\ClusterReport;
use Illuminate\Database\Eloquent\Collection;

class ClusterRepository
{
    public function findMatchingCluster(string $scamType, ?string $region): ?ScamCluster
    {
        $query = ScamCluster::where('scam_type', $scamType)
            ->whereIn('status', ['new', 'pending_review']);

        if ($region) {
            $query->where('region', $region);
        }

        return $query->latest('last_reported_at')->first();
    }

    public function createCluster(array $data): ScamCluster
    {
        return ScamCluster::create($data);
    }

    public function attachReport(ScamCluster $cluster, string $reportId, float $similarityScore): ClusterReport
    {
        return ClusterReport::firstOrCreate([
            'scam_cluster_id' => $cluster->id,
            'report_id' => $reportId,
        ], [
            'similarity_score' => $similarityScore,
        ]);
    }

    public function incrementCountAndDiversity(ScamCluster $cluster, float $diversityIncrement = 0.05): bool
    {
        $newCount = $cluster->report_count + 1;
        $newDiversity = min(1.0, $cluster->reporter_diversity_score + $diversityIncrement);

        return $cluster->update([
            'report_count' => $newCount,
            'reporter_diversity_score' => $newDiversity,
            'last_reported_at' => now(),
        ]);
    }

    public function updateStatus(ScamCluster $cluster, string $status): bool
    {
        return $cluster->update(['status' => $status]);
    }
}
