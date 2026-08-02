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
        Schema::create('reports', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->text('raw_content');
            $table->enum('channel', ['sms', 'call', 'zalo', 'email', 'other']);
            $table->string('reported_phone', 20)->nullable()->index();
            $table->string('region', 100)->nullable()->index();
            $table->json('gemini_analysis')->nullable();
            $table->string('qdrant_point_id', 64)->nullable();
            $table->enum('status', ['pending', 'processed', 'failed'])->default('pending')->index();
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('reports');
    }
};
