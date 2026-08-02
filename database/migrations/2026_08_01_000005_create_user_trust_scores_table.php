<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('user_trust_scores', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->string('reporter_identifier', 100)->unique();
            $table->float('trust_score', 8, 2)->default(1.0);
            $table->unsignedInteger('total_reports')->default(0);
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('user_trust_scores');
    }
};
