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
        Schema::create('alerts', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('scam_cluster_id')->constrained('scam_clusters')->cascadeOnDelete();
            $table->string('title');
            $table->text('message')->nullable();
            $table->text('description')->nullable();
            $table->string('scam_type', 100);
            $table->string('region', 100)->nullable()->index();
            $table->unsignedInteger('report_count')->default(1);
            $table->enum('severity', ['low', 'medium', 'high', 'critical'])->default('medium');
            $table->text('advice')->nullable();
            $table->timestamp('broadcasted_at')->useCurrent();
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('alerts');
    }
};
