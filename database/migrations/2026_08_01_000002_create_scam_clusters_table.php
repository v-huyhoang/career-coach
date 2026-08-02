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
        Schema::create('scam_clusters', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->string('scam_type', 100)->index();
            $table->string('region', 100)->nullable()->index();
            $table->float('similarity_threshold', 8, 2)->default(0.82);
            $table->unsignedInteger('report_count')->default(1);
            $table->float('reporter_diversity_score', 8, 2)->default(0.0);
            $table->timestamp('first_reported_at')->nullable();
            $table->timestamp('last_reported_at')->nullable();
            $table->enum('severity', ['low', 'medium', 'high', 'critical'])->default('low');
            $table->enum('status', ['new', 'pending_review', 'verified', 'rejected'])->default('new')->index();
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('scam_clusters');
    }
};
