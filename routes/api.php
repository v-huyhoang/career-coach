<?php

use App\Http\Controllers\Api\AlertController;
use App\Http\Controllers\Api\BlacklistController;
use App\Http\Controllers\Api\CheckNumberController;
use App\Http\Controllers\Api\ReportController;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| API Routes — Mạng lưới Cảnh báo Lừa đảo Thời gian thực
|--------------------------------------------------------------------------
| Base URL: /api
*/

Route::post('/reports', [ReportController::class, 'store']);
Route::post('/reports/analyze-screenshot', [ReportController::class, 'analyzeScreenshot']);
Route::post('/reports/seed-demo', [ReportController::class, 'seedDemo']);

Route::post('/check-number', [CheckNumberController::class, 'check']);

Route::get('/alerts', [AlertController::class, 'index']);
Route::get('/alerts/trends', [AlertController::class, 'trends']);
Route::post('/alerts/{id}/feedback', [AlertController::class, 'feedback']);
Route::get('/alerts/{id}', [AlertController::class, 'show']);

Route::get('/blacklist', BlacklistController::class);
