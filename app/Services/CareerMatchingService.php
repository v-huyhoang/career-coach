<?php

namespace App\Services;

use App\Repositories\JobPostingRepository;
use App\Ai\Agents\CareerCoach;
use App\DTOs\SkillGapDTO;
use Illuminate\Support\Str;
use Exception;

class CareerMatchingService
{
    // Kỹ thuật Dependency Injection (Tiêm phụ thuộc)
    // Giúp class này tự động nhận được Repository và Agent từ Laravel
    public function __construct(
        protected JobPostingRepository $jobRepository,
        protected CareerCoach $careerCoach
    ) {}

    /**
     * Hàm lõi xử lý luồng RAG: Nhận CV -> Tìm Việc -> Phân tích Skill Gap
     */
    public function analyzeCvAndMatchJob(string $cvText): array
    {
        // 1. Nhúng CV thành Vector
        $vectorArray = Str::of($cvText)->toEmbeddings();
        $vectorString = '[' . implode(',', $vectorArray) . ']';

        // 2. Tìm công việc qua Repository (Ẩn đi độ phức tạp của SQL)
        $topJobs = $this->jobRepository->findNearestJobs($vectorString, 1);

        if ($topJobs->isEmpty()) {
            throw new Exception("Không tìm thấy công việc phù hợp trong hệ thống.");
        }

        $topJob = $topJobs->first();
        $requiredSkills = is_array($topJob->required_skills) ? implode(', ', $topJob->required_skills) : '';

        // 3. Chuẩn bị Prompt cho Agent
        $prompt = "Đây là CV ứng viên:\n" . $cvText . "\n\n" .
            "Đây là Công việc mục tiêu:\nTiêu đề: " . $topJob->title .
            "\nMô tả: " . $topJob->description .
            "\nYêu cầu: " . $requiredSkills;

        // 4. Gọi Agent phân tích (Giao tiếp với Gemini)
        $response = $this->careerCoach->prompt($prompt);

        // 5. Đóng gói kết quả an toàn vào DTO
        $skillGapDto = SkillGapDTO::fromJson((string) $response);

        // Trả về một mảng chuẩn chỉnh chứa cả thông tin việc làm và kết quả phân tích AI
        return [
            'job' => $topJob,
            'analysis' => $skillGapDto->toArray()
        ];
    }
}
