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
        Schema::create('cluster_reports', function (Blueprint $table) {
            $table->id();
            $table->foreignUuid('scam_cluster_id')->constrained('scam_clusters')->cascadeOnDelete();
            $table->foreignUuid('report_id')->constrained('reports')->cascadeOnDelete();
            $table->float('similarity_score', 8, 4)->nullable();
            $table->timestamps();

            $table->unique(['scam_cluster_id', 'report_id']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('cluster_reports');
    }
};
