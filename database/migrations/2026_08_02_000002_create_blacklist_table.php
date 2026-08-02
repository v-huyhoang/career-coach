<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('blacklist', function (Blueprint $table): void {
            $table->uuid('id')->primary();
            $table->enum('type', ['phone', 'bank_account', 'phishing_link'])->index();
            $table->string('identifier', 255)->index();
            $table->string('title');
            $table->string('scam_type', 100)->index();
            $table->unsignedInteger('report_count')->default(1);
            $table->enum('risk_level', ['low', 'medium', 'high', 'critical'])->default('high')->index();
            $table->string('region', 100)->nullable()->index();
            $table->timestamp('first_seen');
            $table->timestamp('last_seen');
            $table->text('notes')->nullable();
            $table->string('bank_name')->nullable();
            $table->string('account_owner')->nullable();
            $table->json('verification_badge')->nullable();
            $table->timestamps();

            $table->unique(['type', 'identifier']);
            $table->index(['title', 'identifier']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('blacklist');
    }
};
