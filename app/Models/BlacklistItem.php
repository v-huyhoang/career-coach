<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class BlacklistItem extends Model
{
    use HasFactory, HasUuids;

    protected $table = 'blacklist';

    protected $fillable = [
        'type', 'identifier', 'title', 'scam_type', 'report_count', 'risk_level',
        'region', 'first_seen', 'last_seen', 'notes', 'bank_name', 'account_owner',
        'verification_badge',
    ];

    protected function casts(): array
    {
        return [
            'report_count' => 'integer',
            'first_seen' => 'datetime',
            'last_seen' => 'datetime',
            'verification_badge' => 'array',
        ];
    }
}
