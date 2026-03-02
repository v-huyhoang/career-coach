<?php

namespace App\DTOs;

class SkillGapDTO
{
    // Sử dụng tính năng Readonly Properties (Chỉ đọc) của PHP 8
    // Giúp đảm bảo dữ liệu AI phân tích xong không bị ai đó vô tình sửa đổi giữa chừng
    public function __construct(
        public readonly string $matchPercentage,
        public readonly array $matchedSkills,
        public readonly array $missingSkills,
        public readonly array $learningPath
    ) {}

    /**
     * Hàm Factory: Biến chuỗi JSON của AI thành Đối tượng DTO
     */
    public static function fromJson(string $jsonString): self
    {
        $data = json_decode($jsonString, true);

        // Kỹ thuật "Phòng thủ" (Defensive Programming):
        // Nếu AI lỡ trả về thiếu trường nào, ta gán giá trị mặc định để hệ thống không bị crash
        return new self(
            matchPercentage: $data['danh_gia_do_phu_hop'] ?? 'Chưa đánh giá',
            matchedSkills: $data['ky_nang_da_dap_ung'] ?? [],
            missingSkills: $data['ky_nang_con_thieu'] ?? [],
            learningPath: $data['lo_trinh_hoc_tap_de_xuat'] ?? []
        );
    }

    // Hàm hỗ trợ để Controller dễ dàng trả về API cho Frontend
    public function toArray(): array
    {
        return [
            'match_percentage' => $this->matchPercentage,
            'matched_skills' => $this->matchedSkills,
            'missing_skills' => $this->missingSkills,
            'learning_path' => $this->learningPath,
        ];
    }
}
