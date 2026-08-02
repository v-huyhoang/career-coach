<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ReportDispute extends Model
{
    use HasFactory, HasUuids;

    protected $fillable = [
        'scam_cluster_id',
        'reported_phone',
        'reason',
        'status',
    ];

    public function scamCluster(): BelongsTo
    {
        return $this->belongsTo(ScamCluster::class);
    }
}
