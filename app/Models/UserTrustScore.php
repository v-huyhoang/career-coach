<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class UserTrustScore extends Model
{
    use HasFactory, HasUuids;

    protected $fillable = [
        'reporter_identifier',
        'trust_score',
        'total_reports',
    ];

    protected $casts = [
        'trust_score' => 'float',
        'total_reports' => 'integer',
    ];
}
