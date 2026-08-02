<?php

namespace App\Repositories;

use App\Models\BlacklistItem;
use Illuminate\Database\Eloquent\Collection;

class BlacklistRepository
{
    public function search(?string $type, ?string $search, int $limit = 100): Collection
    {
        return BlacklistItem::query()
            ->when($type && $type !== 'all', fn ($query) => $query->where('type', $type))
            ->when($search, function ($query) use ($search): void {
                $needle = '%'.str_replace(['%', '_'], ['\\%', '\\_'], $search).'%';
                $query->where(fn ($nested) => $nested
                    ->where('identifier', 'like', $needle)
                    ->orWhere('title', 'like', $needle));
            })
            ->orderByDesc('last_seen')
            ->limit($limit)
            ->get();
    }
}
