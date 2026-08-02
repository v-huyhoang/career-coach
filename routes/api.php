<?php

use App\Http\Controllers\Api\AlertController;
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
Route::post('/reports/seed-demo', [ReportController::class, 'seedDemo']);

Route::post('/check-number', [CheckNumberController::class, 'check']);

Route::get('/alerts', [AlertController::class, 'index']);
Route::get('/alerts/{id}', [AlertController::class, 'show']);
