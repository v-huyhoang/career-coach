<?php

namespace App\Events;

use App\Models\Alert;
use Illuminate\Broadcasting\Channel;
use Illuminate\Broadcasting\InteractsWithSockets;
use Illuminate\Contracts\Broadcasting\ShouldBroadcastNow;
use Illuminate\Foundation\Events\Dispatchable;
use Illuminate\Queue\SerializesModels;

class ScamAlertBroadcast implements ShouldBroadcastNow
{
    use Dispatchable, InteractsWithSockets, SerializesModels;

    public Alert $alert;

    public function __construct(Alert $alert)
    {
        $this->alert = $alert;
    }

    public function broadcastOn(): array
    {
        return [
            new Channel('scam-alerts'),
        ];
    }

    public function broadcastWith(): array
    {
        return [
            'id' => $this->alert->id,
            'title' => $this->alert->title,
            'scam_type' => $this->alert->scam_type,
            'region' => $this->alert->region,
            'report_count' => $this->alert->report_count,
            'severity' => $this->alert->severity,
            'broadcasted_at' => $this->alert->broadcasted_at?->toIso8601String(),
        ];
    }
}
