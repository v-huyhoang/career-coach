<?php

namespace App\Ai\Agents;

use Laravel\Ai\Contracts\Agent;
use Laravel\Ai\Contracts\Conversational;
use Laravel\Ai\Contracts\HasTools;
use Laravel\Ai\Contracts\Tool;
use Laravel\Ai\Promptable;

class CareerCoach implements Agent, Conversational, HasTools
{
    use Promptable;

    /**
     * Get the instructions that the agent should follow.
     */
    public function instructions(): string
    {
        return 'Bạn là một Cố vấn Nghề nghiệp IT (Career Coach) xuất sắc.
                Tôi sẽ cung cấp cho bạn 2 thông tin:
                1. CV/Năng lực hiện tại của sinh viên.
                2. Yêu cầu của một Công việc mục tiêu (Target Job).

                Nhiệm vụ của bạn là phân tích "Khoảng cách kỹ năng" (Skill Gap) giữa ứng viên và công việc đó.

                BẮT BUỘC chỉ trả về một chuỗi JSON hợp lệ (không dùng markdown ```json, không giải thích thêm), với cấu trúc sau:
                {
                    "danh_gia_do_phu_hop": "Đánh giá tỷ lệ % phù hợp và nhận xét ngắn",
                    "ky_nang_da_dap_ung": ["kỹ năng 1", "kỹ năng 2"],
                    "ky_nang_con_thieu": ["kỹ năng A", "kỹ năng B"],
                    "lo_trinh_hoc_tap_de_xuat": [
                        "Bước 1: Học cái gì, tài liệu nào",
                        "Bước 2: Làm project gì để bù đắp kỹ năng"
                    ]
                }';
    }

    /**
     * Get the list of messages comprising the conversation so far.
     */
    public function messages(): iterable
    {
        return [];
    }

    /**
     * Get the tools available to the agent.
     *
     * @return Tool[]
     */
    public function tools(): iterable
    {
        return [];
    }
}
