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
    ];

    protected $casts = [
        'report_count' => 'integer',
        'broadcasted_at' => 'datetime',
    ];

    public function scamCluster(): BelongsTo
    {
        return $this->belongsTo(ScamCluster::class);
    }
}
