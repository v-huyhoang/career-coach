<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Report extends Model
{
    use HasFactory, HasUuids;

    protected $fillable = [
        'raw_content',
        'channel',
        'reported_phone',
        'region',
        'gemini_analysis',
        'qdrant_point_id',
        'status',
    ];

    protected $casts = [
        'gemini_analysis' => 'array',
    ];

    public function clusterReports(): HasMany
    {
        return $this->hasMany(ClusterReport::class);
    }

    public function scamClusters(): BelongsToMany
    {
        return $this->belongsToMany(ScamCluster::class, 'cluster_reports')
                    ->withPivot('similarity_score')
                    ->withTimestamps();
    }
}
