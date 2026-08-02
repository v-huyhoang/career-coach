<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;

class ScamCluster extends Model
{
    use HasFactory, HasUuids;

    protected $fillable = [
        'scam_type',
        'region',
        'similarity_threshold',
        'report_count',
        'reporter_diversity_score',
        'first_reported_at',
        'last_reported_at',
        'severity',
        'status',
    ];

    protected $casts = [
        'similarity_threshold' => 'float',
        'report_count' => 'integer',
        'reporter_diversity_score' => 'float',
        'first_reported_at' => 'datetime',
        'last_reported_at' => 'datetime',
    ];

    public function clusterReports(): HasMany
    {
        return $this->hasMany(ClusterReport::class);
    }

    public function reports(): BelongsToMany
    {
        return $this->belongsToMany(Report::class, 'cluster_reports')
                    ->withPivot('similarity_score')
                    ->withTimestamps();
    }

    public function alerts(): HasMany
    {
        return $this->hasMany(Alert::class);
    }

    public function disputes(): HasMany
    {
        return $this->hasMany(ReportDispute::class);
    }
}
