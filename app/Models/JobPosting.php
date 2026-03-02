<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class JobPosting extends Model
{
    protected $fillable = [
        'title',
        'company_name',
        'description',
        'salary_range',
        'experience_level',
        'required_skills',
        'source_url',
        'contact_info',
        'is_suspicious',
        'fraud_analysis',
        'embedding',
    ];

    protected $casts = [
        'required_skills' => 'array',
        'is_suspicious' => 'boolean',
    ];

    protected $hidden = ['embedding'];
}
