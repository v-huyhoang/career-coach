<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ClusterReport extends Model
{
    use HasFactory;

    protected $fillable = [
        'scam_cluster_id',
        'report_id',
        'similarity_score',
    ];

    protected $casts = [
        'similarity_score' => 'float',
    ];

    public function scamCluster(): BelongsTo
    {
        return $this->belongsTo(ScamCluster::class);
    }

    public function report(): BelongsTo
    {
        return $this->belongsTo(Report::class);
    }
}
