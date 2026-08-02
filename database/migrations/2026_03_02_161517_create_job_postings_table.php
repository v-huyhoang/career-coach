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
        Schema::create('job_postings', function (Blueprint $table) {
            $table->id();
            $table->string('title');
            $table->string('company_name')->nullable();
            $table->text('description');

            // --- Metadata cho Career Coach ---
            $table->string('salary_range')->nullable();
            $table->string('experience_level')->nullable();
            $table->json('required_skills')->nullable();

            // --- Metadata cho Fraud Detection ---
            $table->string('source_url')->nullable();
            $table->string('contact_info')->nullable();
            $table->boolean('is_suspicious')->default(false);
            $table->text('fraud_analysis')->nullable();

            // Vector
            $table->vector('embedding', 3072)->nullable();
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('job_postings');
    }
};
