<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('alerts', function (Blueprint $table): void {
            $table->unsignedInteger('encountered_count')->default(0);
            $table->unsignedInteger('near_miss_count')->default(0);
            $table->unsignedTinyInteger('validation_score')->default(82);
        });
    }

    public function down(): void
    {
        Schema::table('alerts', function (Blueprint $table): void {
            $table->dropColumn(['encountered_count', 'near_miss_count', 'validation_score']);
        });
    }
};
