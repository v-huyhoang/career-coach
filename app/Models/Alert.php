<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Alert extends Model
{
    use HasFactory, HasUuids;

    protected $fillable = [
        'scam_cluster_id',
        'title',
        'message',
        'description',
        'scam_type',
        'region',
        'report_count',
        'severity',
        'advice',
        'broadcasted_at',
        'encountered_count',
        'near_miss_count',
        'validation_score',
    ];

    protected $casts = [
        'report_count' => 'integer',
        'encountered_count' => 'integer',
        'near_miss_count' => 'integer',
        'validation_score' => 'integer',
        'broadcasted_at' => 'datetime',
    ];

    public function toApiArray(): array
    {
        return [
            'id' => $this->id,
            'scam_cluster_id' => $this->scam_cluster_id,
            'title' => $this->title,
            'message' => $this->message,
            'description' => $this->description,
            'scam_type' => $this->scam_type,
            'region' => $this->region,
            'report_count' => $this->report_count,
            'severity' => $this->severity,
            'advice' => $this->advice,
            'broadcasted_at' => $this->broadcasted_at?->toIso8601String(),
            'encountered_count' => $this->encountered_count,
            'near_miss_count' => $this->near_miss_count,
            'validation_score' => $this->validation_score,
        ];
    }

    public function scamCluster(): BelongsTo
    {
        return $this->belongsTo(ScamCluster::class);
    }
}
