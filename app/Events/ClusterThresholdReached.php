<?php

namespace App\Events;

use App\Models\ScamCluster;
use Illuminate\Foundation\Events\Dispatchable;
use Illuminate\Queue\SerializesModels;

class ClusterThresholdReached
{
    use Dispatchable, SerializesModels;

    public ScamCluster $cluster;

    public function __construct(ScamCluster $cluster)
    {
        $this->cluster = $cluster;
    }
}
