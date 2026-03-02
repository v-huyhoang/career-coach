<?php

namespace App\Repositories;

use App\Models\JobPosting;

class JobPostingRepository
{
    /**
     * Tìm kiếm công việc phù hợp bằng Vector Cosine Distance
     * * @param string $vectorString Chuỗi vector chuẩn của pgvector "[0.1, 0.2...]"
     * @param int $limit Số lượng công việc muốn lấy
     */
    public function findNearestJobs(string $vectorString, int $limit = 1)
    {
        // Ứng dụng Hybrid Search: Kết hợp lọc Metadata (is_suspicious) và lọc Vector
        return JobPosting::where('is_suspicious', false)
            ->orderByRaw("embedding <=> ?::vector", [$vectorString])
            ->limit($limit)
            ->get();
    }
}
