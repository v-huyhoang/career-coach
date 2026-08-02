<?php

namespace Tests\Feature;

use App\Events\ScamAlertBroadcast;
use App\Jobs\AnalyzeReportJob;
use App\Models\Alert;
use App\Models\BlacklistItem;
use App\Models\ScamCluster;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\Facades\Queue;
use Tests\TestCase;

class ScamGuardApiTest extends TestCase
{
    use RefreshDatabase;

    public function test_report_is_validated_saved_and_queued(): void
    {
        Queue::fake();

        $this->postJson('/api/reports', [
            'raw_content' => 'Yêu cầu cung cấp OTP để mở khóa tài khoản.',
            'channel' => 'sms',
            'reported_phone' => '0909000001',
            'region' => 'TP.HCM',
        ])->assertAccepted()->assertJsonPath('status', 'pending');

        $this->assertDatabaseHas('reports', ['reported_phone' => '0909000001', 'status' => 'pending']);
        Queue::assertPushed(AnalyzeReportJob::class);
    }

    public function test_alert_feedback_is_atomic_and_returns_the_api_shape(): void
    {
        $alert = $this->createAlert();

        $this->postJson("/api/alerts/{$alert->id}/feedback", ['feedback_type' => 'near_miss'])
            ->assertOk()
            ->assertJsonPath('alert.near_miss_count', 1)
            ->assertJsonStructure(['alert' => ['id', 'title', 'broadcasted_at', 'validation_score']]);

        $this->assertDatabaseHas('alerts', ['id' => $alert->id, 'near_miss_count' => 1]);
    }

    public function test_feedback_rejects_invalid_input_and_missing_alerts(): void
    {
        $this->postJson('/api/alerts/missing/feedback', ['feedback_type' => 'invalid'])->assertUnprocessable();
        $this->postJson('/api/alerts/missing/feedback', ['feedback_type' => 'encountered'])->assertNotFound();
    }

    public function test_blacklist_can_be_filtered_and_searched(): void
    {
        BlacklistItem::create([
            'type' => 'phone',
            'identifier' => '0909000001',
            'title' => 'Giả danh ngân hàng',
            'scam_type' => 'giả danh ngân hàng',
            'report_count' => 4,
            'risk_level' => 'critical',
            'first_seen' => now()->subDay(),
            'last_seen' => now(),
        ]);

        $this->getJson('/api/blacklist?type=phone&search=0909')
            ->assertOk()
            ->assertJsonPath('total', 1)
            ->assertJsonPath('blacklist.0.identifier', '0909000001');

        $this->getJson('/api/blacklist?type=invalid')->assertUnprocessable();
    }

    public function test_screenshot_validation_and_fallback_are_stable_without_gemini(): void
    {
        config()->set('services.gemini.api_key', '');

        $this->postJson('/api/reports/analyze-screenshot', [
            'image_data' => 'data:image/png;base64,'.base64_encode('fake-image'),
            'mime_type' => 'image/png',
        ])->assertOk()->assertJsonStructure(['analysis' => [
            'reported_phone', 'scam_type', 'description', 'evidence_text',
        ]]);

        $this->postJson('/api/reports/analyze-screenshot', [
            'image_data' => 'invalid',
            'mime_type' => 'image/gif',
        ])->assertUnprocessable();
    }

    public function test_demo_seed_creates_an_alert_and_blacklist_item_in_testing(): void
    {
        Event::fake([ScamAlertBroadcast::class]);

        $this->postJson('/api/reports/seed-demo', [
            'scenario' => 'bank_impersonation',
            'count' => 2,
            'region' => 'TP.HCM',
        ])->assertOk()->assertJsonStructure(['inserted', 'cluster_id', 'alert' => ['id']]);

        $this->assertDatabaseHas('blacklist', ['type' => 'phone', 'identifier' => '0909000001']);
    }

    public function test_demo_seed_is_forbidden_in_production(): void
    {
        $this->app->detectEnvironment(fn (): string => 'production');

        $this->postJson('/api/reports/seed-demo')->assertForbidden();
    }

    private function createAlert(): Alert
    {
        $cluster = ScamCluster::create([
            'scam_type' => 'giả danh ngân hàng',
            'region' => 'TP.HCM',
            'similarity_threshold' => 0.82,
            'report_count' => 5,
            'reporter_diversity_score' => 0.8,
            'first_reported_at' => now()->subHour(),
            'last_reported_at' => now(),
            'severity' => 'high',
            'status' => 'pending_review',
        ]);

        return Alert::create([
            'scam_cluster_id' => $cluster->id,
            'title' => 'Cảnh báo giả danh ngân hàng',
            'message' => 'Không cung cấp OTP.',
            'scam_type' => 'giả danh ngân hàng',
            'region' => 'TP.HCM',
            'report_count' => 5,
            'severity' => 'high',
            'broadcasted_at' => now(),
        ]);
    }
}
