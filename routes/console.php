<?php

use App\Ai\Agents\CareerCoach;
use App\Models\JobPosting;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Str;
use Laravel\Ai\Ai;
use PHPUnit\Util\PHP\Job;

// Artisan::command('ai:test', function () {
//     $this->info('Đang gửi CV cho AI phân tích...');

//     // Giả lập nội dung CV của sinh viên nhập vào form
//     $sinhVienCV = "Em là sinh viên năm 4 ngành Kỹ thuật phần mềm. Em đã biết lập trình C++, Java cơ bản trên trường. Có làm bài tập lớn dùng Spring Boot nhưng chưa sâu. Em muốn làm Backend Developer.";

//     $coach = new CareerCoach();
//     $response = $coach->prompt($sinhVienCV);

//     // Lấy chuỗi JSON từ AI trả về và chuyển thành Mảng PHP (Array)
//     $rawData = (string) $response;
//     $parsedData = json_decode($rawData, true);

//     if (json_last_error() === JSON_ERROR_NONE) {
//         $this->info('✅ Xử lý JSON thành công! Có thể lưu vào Database.');
//         $this->line('--- KẾT QUẢ ĐÃ PHÂN TÍCH ---');
//         $this->line('Đánh giá: ' . $parsedData['danh_gia_chung']);
//         $this->line('Lương dự kiến: ' . $parsedData['muc_luong_du_kien']);
//         $this->warn('Kỹ năng còn thiếu: ' . implode(', ', $parsedData['ky_nang_con_thieu']));
//     } else {
//         $this->error('❌ AI không trả về đúng chuẩn JSON.');
//         $this->line('Raw response: ' . $rawData);
//     }
// });

// Artisan::command('ai:embedding', function () {
//     $this->info('Đang biến đổi văn bản thành Vector (Embeddings)...');

//     $text = "Tuyển dụng Lập trình viên Java Backend tại Hà Nội";

//     // Yêu cầu AI biến đoạn text trên thành vector
//     $embedding = Ai::embeddings()->embed($text);

//     $this->info('✅ Tạo Embedding thành công!');
//     $this->line('Số lượng chiều (dimensions) của vector: ' . count($embedding));

//     $this->line('5 con số đầu tiên của Vector:');
//     // In ra 5 số đầu để xem thử
//     $this->line(implode(', ', array_slice($embedding, 0, 5)));
// });

// Artisan::command('db:test', function () {
//     $this->info('Đang kiểm tra kết nối đến Supabase Cloud...');

//     try {
//         // Test 1: Kiểm tra kết nối PDO cơ bản
//         DB::connection()->getPdo();
//         $this->info('✅ BƯỚC 1: Kết nối PostgreSQL (Supabase) THÀNH CÔNG!');

//         // Test 2: Kiểm tra xem extension pgvector đã được bật chưa
//         $extensions = DB::select("SELECT extname FROM pg_extension WHERE extname = 'vector'");

//         if (!empty($extensions)) {
//             $this->info('✅ BƯỚC 2: Extension "pgvector" ĐÃ SẴN SÀNG!');
//             $this->line('🎉 Tuyệt vời! Database của bạn đã chính thức trở thành Vector Database.');
//         } else {
//             $this->error('❌ BƯỚC 2: Kết nối DB thành công nhưng CHƯA BẬT pgvector.');
//             $this->line('Vui lòng vào lại giao diện SQL Editor của Supabase và chạy: CREATE EXTENSION vector;');
//         }
//     } catch (\Exception $e) {
//         $this->error('❌ Lỗi kết nối Database!');
//         $this->line('Chi tiết lỗi: ' . $e->getMessage());
//         $this->warn('Hãy kiểm tra lại chuỗi DB_URL trong file .env. Đảm bảo bạn đã thay đúng mật khẩu và không có khoảng trắng thừa.');
//     }
// });


Artisan::command('ai:seed-jobs', function () {
    $this->info('Đang khởi tạo dữ liệu tin tuyển dụng (Bao gồm cả tin thật và lừa đảo)...');

    $jobs = [
        // --- 🟢 PHE CÔNG VIỆC THẬT (Dành cho Career Coach) ---
        [
            'title' => 'Fresher Java Backend Developer',
            'company_name' => 'FPT Software',
            'description' => 'Tuyển dụng sinh viên mới ra trường hoặc năm cuối. Yêu cầu nắm vững Java Core, hiểu biết cơ bản về Spring Boot, có kiến thức về SQL. Công việc tập trung vào xây dựng và bảo trì hệ thống API.',
            'salary_range' => '8.000.000 - 12.000.000 VNĐ',
            'experience_level' => 'Fresher',
            'required_skills' => ['Java', 'Spring Boot', 'SQL', 'Git'],
            'source_url' => 'https://fptsoftware.com/careers/fresher-java',
            'contact_info' => 'hr@fptsoftware.com',
            'is_suspicious' => false,
            'fraud_analysis' => null,
        ],
        [
            'title' => 'Chuyên viên Phân tích Dữ liệu (Data Analyst)',
            'company_name' => 'VNG Corporation',
            'description' => 'Yêu cầu 1-2 năm kinh nghiệm. Kỹ năng Python, SQL, biết sử dụng PowerBI hoặc Tableau. Có khả năng phân tích hành vi người dùng và viết báo cáo. Chế độ đãi ngộ tốt, môi trường làm việc trẻ trung.',
            'salary_range' => '15.000.000 - 25.000.000 VNĐ',
            'experience_level' => 'Junior',
            'required_skills' => ['Python', 'SQL', 'PowerBI', 'Data Analysis'],
            'source_url' => 'https://vng.com.vn/careers/data-analyst',
            'contact_info' => 'tuyendung@vng.com.vn',
            'is_suspicious' => false,
            'fraud_analysis' => null,
        ],

        // --- 🔴 PHE BẪY TUYỂN DỤNG (Dành cho Fraud Detection) ---
        [
            'title' => 'Tuyển Nhân Viên Đánh Giá Sản Phẩm - Việc Nhẹ Lương Cao',
            'company_name' => 'Công ty TMĐT Quốc Tế (Nặc danh)',
            'description' => 'Công việc đơn giản, chỉ cần ngồi nhà dùng điện thoại thả tim, đánh giá sản phẩm trên Shopee/Tiktok. Thu nhập 500k - 1 triệu/ngày. Nhận tiền ngay trong ngày. Yêu cầu tải app Telegram để nhận nhiệm vụ và nạp trước 200k tiền cọc để giữ chỗ.',
            'salary_range' => '15.000.000 - 30.000.000 VNĐ',
            'experience_level' => 'Không yêu cầu kinh nghiệm',
            'required_skills' => [],
            'source_url' => 'https://vieclam-shopee-fake.com',
            'contact_info' => 'Zalo: 0912345678, Telegram: @tuyendung_vip',
            'is_suspicious' => true,
            'fraud_analysis' => 'Dấu hiệu lừa đảo: Yêu cầu nạp tiền cọc trước, chuyển hướng sang Telegram để nhận nhiệm vụ, mức lương cao bất thường so với mức độ công việc ("việc nhẹ lương cao").',
        ],
        [
            'title' => 'Tuyển Mẫu Ảnh Nhí / Đọc Thu Âm Tại Nhà (Lương 1 Triệu/Ca)',
            'company_name' => 'Studio Giải Trí',
            'description' => 'Cần tìm ứng viên thu âm đọc truyện hoặc mẫu ảnh tại nhà. Không cần kinh nghiệm, có người hướng dẫn. Mỗi ca 2 tiếng nhận 1 triệu đồng. Ứng viên cần chuyển khoản 500k phí làm thẻ thành viên hoặc phí mua phần mềm thu âm chuyên dụng, sau khi làm xong sẽ hoàn trả.',
            'salary_range' => '1.000.000 VNĐ/Ca',
            'experience_level' => 'Không yêu cầu',
            'required_skills' => ['Giọng chuẩn', 'Tự tin'],
            'source_url' => 'https://facebook.com/groups/tuyendungmaunhi',
            'contact_info' => 'Zalo: 0987654321',
            'is_suspicious' => true,
            'fraud_analysis' => 'Dấu hiệu lừa đảo thu phí trước (Advance Fee Fraud): Bắt ứng viên đóng phí làm thẻ/mua phần mềm trước khi được nhận việc.',
        ]
    ];

    JobPosting::truncate();

    foreach ($jobs as $jobData) {
        $this->line("Đang nhúng vector cho Job: {$jobData['title']}...");

        // MẸO KHÓA LUẬN: Gộp Title và Description để tạo Vector (Contextual Enrichment)
        $textToEmbed = "Chức danh: " . $jobData['title'] . "\n Mô tả: " . $jobData['description'];

        // CÚ PHÁP CHUẨN LARAVEL 12: Gọi trực tiếp từ class Str
        $vectorArray = \Illuminate\Support\Str::of($textToEmbed)->toEmbeddings();
        $vectorString = '[' . implode(',', $vectorArray) . ']';

        // Lưu toàn bộ dữ liệu vào Supabase
        JobPosting::create([
            'title' => $jobData['title'],
            'company_name' => $jobData['company_name'],
            'description' => $jobData['description'],
            'salary_range' => $jobData['salary_range'],
            'experience_level' => $jobData['experience_level'],
            'required_skills' => $jobData['required_skills'],
            'source_url' => $jobData['source_url'],
            'contact_info' => $jobData['contact_info'],
            'is_suspicious' => $jobData['is_suspicious'],
            'fraud_analysis' => $jobData['fraud_analysis'],
            'embedding' => $vectorString,
        ]);
    }

    $this->info('✅ Khởi tạo dữ liệu thành công! Vector Database đã được làm đầy với các kịch bản thực tế.');
});


Artisan::command('ai:match-cv', function () {
    $this->info('🔍 Đang phân tích CV và tìm kiếm công việc phù hợp bằng AI...');

    // 1. Giả lập CV của một sinh viên (Đầu vào phi cấu trúc)
    $sinhVienCV = "Em là sinh viên IT mới ra trường. Thế mạnh của em là lập trình Backend. Em đã học qua Java Core, biết dùng framework Spring Boot và thao tác cơ bản với CSDL MySQL. Em đang tìm môi trường thực tập hoặc Fresher để phát triển.";

    $this->line("Nội dung CV: " . $sinhVienCV);
    $this->line("Đang chuyển đổi CV thành Vector (3072 chiều)...");

    // 2. Chuyển CV thành Vector (Embedding)
    $vectorArray = Str::of($sinhVienCV)->toEmbeddings();
    $vectorString = '[' . implode(',', $vectorArray) . ']';

    // 3. Kỹ thuật HYBRID SEARCH đỉnh cao cho Khóa luận
    // - Lọc cứng (Metadata Filtering): Chỉ lấy việc thật (is_suspicious = false)
    // - Lọc mềm (Vector Search): Sắp xếp theo khoảng cách Cosine Distance (Toán tử <=> của pgvector)
    $matchedJobs = JobPosting::where('is_suspicious', false)
        ->orderByRaw("embedding <=> ?::vector", [$vectorString])
        ->limit(2) // Lấy ra 2 công việc phù hợp nhất
        ->get();

    // 4. Trình bày kết quả
    $this->info("\n✅ TÌM THẤY 2 CÔNG VIỆC PHÙ HỢP NHẤT VỚI BẠN:");
    $this->line("=============================================");

    foreach ($matchedJobs as $index => $job) {
        $this->warn("Top " . ($index + 1) . ": " . $job->title);
        $this->line("🏢 Công ty: " . $job->company_name);
        $this->line("💰 Mức lương: " . $job->salary_range);
        $this->line("🛠️ Kỹ năng yêu cầu: " . implode(', ', $job->required_skills));
        $this->line("🔗 Link: " . $job->source_url);
        $this->line("---------------------------------------------");
    }
});

Artisan::command('ai:skill-gap', function () {
    $this->info('🚀 KHỞI ĐỘNG CHU TRÌNH RAG: TƯ VẤN LỘ TRÌNH NGHỀ NGHIỆP');

    // 1. Nhận CV của sinh viên
    $sinhVienCV = "Em là sinh viên IT mới ra trường. Em đã học qua Java Core, biết dùng framework Spring Boot và thao tác cơ bản với CSDL MySQL. Kỹ năng tiếng Anh đọc hiểu tài liệu tốt.";

    // 2. RETRIEVAL (Truy xuất): Nhúng CV và tìm công việc phù hợp nhất
    $this->line("1. Đang tìm kiếm công việc phù hợp bằng Vector Search...");
    $vectorArray = Str::of($sinhVienCV)->toEmbeddings();
    $vectorString = '[' . implode(',', $vectorArray) . ']';

    $topJob = JobPosting::where('is_suspicious', false)
        ->orderByRaw("embedding <=> ?::vector", [$vectorString])
        ->first(); // Chỉ lấy công việc Top 1 để phân tích

    $this->info("=> Công việc mục tiêu được chọn: " . $topJob->title . " tại " . $topJob->company_name);

    // 3. AUGMENTED GENERATION (Khởi tạo tăng cường): Gép nối Prompt
    $this->line("\n2. Đang gửi dữ liệu cho Career Coach phân tích Skill Gap...");

    $promptToAi = "Đây là CV sinh viên:\n" . $sinhVienCV . "\n\n" .
        "Đây là Công việc mục tiêu:\nTiêu đề: " . $topJob->title . "\nMô tả: " . $topJob->description . "\nYêu cầu: " . implode(', ', $topJob->required_skills);

    // Gọi Agent CareerCoach
    $coach = new CareerCoach();
    $response = $coach->prompt($promptToAi);

    // 4. Xử lý kết quả JSON
    $parsedData = json_decode((string) $response, true);

    if (json_last_error() === JSON_ERROR_NONE) {
        $this->info("\n✅ KẾT QUẢ TƯ VẤN TỪ AI:");
        $this->line("=============================================");
        $this->warn("Độ phù hợp: " . $parsedData['danh_gia_do_phu_hop']);

        $this->info("\n🎯 Kỹ năng đã có:");
        foreach ($parsedData['ky_nang_da_dap_ung'] as $skill) {
            $this->line("- " . $skill);
        }

        $this->error("\n⚠️ Kỹ năng còn thiếu (Cần học gấp):");
        foreach ($parsedData['ky_nang_con_thieu'] as $skill) {
            $this->line("- " . $skill);
        }

        $this->info("\n📚 Lộ trình học tập đề xuất:");
        foreach ($parsedData['lo_trinh_hoc_tap_de_xuat'] as $step) {
            $this->line("-> " . $step);
        }
        $this->line("=============================================");
    } else {
        $this->error('❌ AI không trả về đúng chuẩn JSON. Lỗi phân tích.');
        $this->line((string) $response);
    }
});
