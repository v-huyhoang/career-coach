# Hướng Dẫn Cấu Trúc Source Code & Triển Khai Repository Pattern Trong Laravel (Firestore & Supabase Switchable)

Tài liệu này hướng dẫn chi tiết cách áp dụng **Repository Design Pattern** chuẩn mực trong **Laravel Framework** để làm việc với **Firebase Firestore**, đồng thời chuẩn bị sẵn khả năng chuyển đổi dữ liệu qua **Supabase / PostgreSQL / Cloud SQL** bất kỳ lúc nào chỉ bằng việc thay đổi **1 dòng Service Binding** duy nhất.

---

## 🏗️ 1. Kiến Trúc Repository Pattern Trong Laravel

```
app/
├── Contracts/
│   └── Repositories/
│       └── ScamAlertRepositoryInterface.php   <-- Interface trừu tượng hoá tất cả thao tác DB
├── Repositories/
│   ├── FirestoreScamAlertRepository.php       <-- Driver kết nối Firebase Firestore
│   ├── SupabaseScamAlertRepository.php        <-- Driver kết nối Supabase / PostgreSQL (Chuẩn bị sẵn)
│   └── EloquentScamAlertRepository.php        <-- Driver kết nối Mysql / Cloud SQL (Chuẩn bị sẵn)
├── Services/
│   └── ScamAlertService.php                   <-- Business Logic Layer (không phụ thuộc vào loại DB)
├── Http/
│   └── Controllers/
│       └── ScamAlertController.php            <-- Controller xử lý HTTP Request
└── Providers/
    └── RepositoryServiceProvider.php          <-- Nơi bind Interface -> Implementation
```

---

## 💻 2. Chi Tiết Source Code Chuẩn Laravel

### Step 1: Tạo Interface `app/Contracts/Repositories/ScamAlertRepositoryInterface.php`

```php
<?php

namespace App\Contracts\Repositories;

interface ScamAlertRepositoryInterface
{
    /**
     * Tên của Database Provider đang hoạt động
     */
    public function getProviderName(): string;

    /**
     * Lấy danh sách cảnh báo lừa đảo (hỗ trợ lọc theo region & limit)
     */
    public function getAlerts(?string $region = null, int $limit = 20): array;

    /**
     * Lấy chi tiết 1 cảnh báo
     */
    public function findAlertById(string $id): ?array;

    /**
     * Ghi nhận tương tác cộng đồng (tăng số lượt chạm mặt / thoát nạn)
     */
    public function recordFeedback(string $alertId, string $feedbackType): ?array;

    /**
     * Lấy danh sách đen quốc gia (Số ĐT, STK Ngân hàng, Link Phishing)
     */
    public function getBlacklist(?string $type = null, ?string $search = null): array;

    /**
     * Tra cứu độ tin cậy và mức độ rủi ro của số ĐT / STK
     */
    public function checkIdentifier(string $identifier): array;

    /**
     * Thêm mới một cảnh báo lừa đảo
     */
    public function createAlert(array $data): array;
}
```

---

### Step 2: Cài Đặt Firestore Repository Driver `app/Repositories/FirestoreScamAlertRepository.php`

> **Yêu cầu gói npm/composer**: `google/cloud-firestore` hoặc `kreait/laravel-firebase`
> `composer require kreait/laravel-firebase`

```php
<?php

namespace App\Repositories;

use App\Contracts\Repositories\ScamAlertRepositoryInterface;
use Kreait\Firebase\Contract\Firestore;

class FirestoreScamAlertRepository implements ScamAlertRepositoryInterface
{
    protected $db;

    public function __construct(Firestore $firestore)
    {
        // Kết nối tới Firestore database instance
        $this->db = $firestore->database();
    }

    public function getProviderName(): string
    {
        return 'Firebase Firestore (Laravel Driver)';
    }

    public function getAlerts(?string $region = null, int $limit = 20): array
    {
        $collection = $this->db->collection('alerts');
        $query = $collection->orderBy('broadcasted_at', 'DESC');

        if (!empty($region) && $region !== 'Toàn quốc') {
            $query = $query->where('region', '=', $region);
        }

        $documents = $query->limit($limit)->documents();
        $results = [];

        foreach ($documents as $doc) {
            if ($doc->exists()) {
                $results[] = array_merge(['id' => $doc->id()], $doc->data());
            }
        }

        return $results;
    }

    public function findAlertById(string $id): ?array
    {
        $doc = $this->db->collection('alerts')->document($id)->snapshot();
        if ($doc->exists()) {
            return array_merge(['id' => $doc->id()], $doc->data());
        }
        return null;
    }

    public function recordFeedback(string $alertId, string $feedbackType): ?array
    {
        $docRef = $this->db->collection('alerts')->document($alertId);
        $snapshot = $docRef->snapshot();

        if (!$snapshot->exists()) {
            return null;
        }

        $data = $snapshot->data();
        $encountered = ($data['encountered_count'] ?? 0) + ($feedbackType === 'encountered' ? 1 : 0);
        $nearMiss = ($data['near_miss_count'] ?? 0) + ($feedbackType === 'near_miss' ? 1 : 0);
        
        $totalWeight = ($data['report_count'] ?? 1) + ($encountered * 1.5) + ($nearMiss * 2);
        $validationScore = min(99, max(82, (int)(86 + min(13, $totalWeight * 0.25))));

        $updateData = [
            'encountered_count' => $encountered,
            'near_miss_count' => $nearMiss,
            'validation_score' => $validationScore,
        ];

        $docRef->update($updateData);

        return array_merge($data, ['id' => $alertId], $updateData);
    }

    public function getBlacklist(?string $type = null, ?string $search = null): array
    {
        $documents = $this->db->collection('blacklist')->documents();
        $items = [];

        foreach ($documents as $doc) {
            if ($doc->exists()) {
                $data = array_merge(['id' => $doc->id()], $doc->data());
                
                // Lọc theo loại (phone, bank_account, phishing_link)
                if ($type && $type !== 'all' && ($data['type'] ?? '') !== $type) {
                    continue;
                }

                // Lọc theo từ khoá tìm kiếm
                if ($search) {
                    $searchLower = mb_strtolower($search);
                    $idMatch = str_contains(mb_strtolower($data['identifier'] ?? ''), $searchLower);
                    $titleMatch = str_contains(mb_strtolower($data['title'] ?? ''), $searchLower);
                    if (!$idMatch && !$titleMatch) {
                        continue;
                    }
                }

                $items[] = $data;
            }
        }

        return $items;
    }

    public function checkIdentifier(string $identifier): array
    {
        $clean = preg_replace('/[^0-9+]/', '', $identifier);
        $blacklist = $this->getBlacklist(null, $clean);

        if (!empty($blacklist)) {
            $item = $blacklist[0];
            return [
                'risk_level' => $item['risk_level'] ?? 'critical',
                'matched_cluster' => true,
                'scam_type' => $item['scam_type'] ?? 'Lừa đảo',
                'trust_score' => 8,
                'scam_probability' => 98,
                'message' => "Cảnh báo: Số/Tài khoản {$clean} nằm trong Danh sách đen Quốc gia."
            ];
        }

        return [
            'risk_level' => 'unknown',
            'matched_cluster' => false,
            'trust_score' => 95,
            'scam_probability' => 5,
            'message' => 'Chưa phát hiện dấu hiệu vi phạm trong CSDL.'
        ];
    }

    public function createAlert(array $data): array
    {
        $id = 'a-' . time();
        $this->db->collection('alerts')->document($id)->set($data);
        return array_merge(['id' => $id], $data);
    }
}
```

---

### Step 3: Chuẩn Bị Sẵn Supabase / PostgreSQL Driver `app/Repositories/SupabaseScamAlertRepository.php`

Dưới đây là file ví dụ khi bạn muốn switch sang **Supabase** hoặc **PostgreSQL** trong tương lai:

```php
<?php

namespace App\Repositories;

use App\Contracts\Repositories\ScamAlertRepositoryInterface;
use Illuminate\Support\Facades\Http;

class SupabaseScamAlertRepository implements ScamAlertRepositoryInterface
{
    protected string $supabaseUrl;
    protected string $supabaseKey;

    public function __construct()
    {
        $this->supabaseUrl = config('services.supabase.url');
        $this->supabaseKey = config('services.supabase.key');
    }

    public function getProviderName(): string
    {
        return 'Supabase PostgreSQL (Laravel Driver)';
    }

    public function getAlerts(?string $region = null, int $limit = 20): array
    {
        $response = Http::withHeaders([
            'apikey' => $this->supabaseKey,
            'Authorization' => 'Bearer ' . $this->supabaseKey,
        ])->get("{$this->supabaseUrl}/rest/v1/alerts", [
            'select' => '*',
            'order' => 'broadcasted_at.desc',
            'limit' => $limit,
            'region' => $region ? "eq.{$region}" : null,
        ]);

        return $response->json() ?? [];
    }

    public function findAlertById(string $id): ?array
    {
        $response = Http::withHeaders([
            'apikey' => $this->supabaseKey,
            'Authorization' => 'Bearer ' . $this->supabaseKey,
        ])->get("{$this->supabaseUrl}/rest/v1/alerts?id=eq.{$id}");

        $data = $response->json();
        return $data[0] ?? null;
    }

    public function recordFeedback(string $alertId, string $feedbackType): ?array
    {
        // Gọi Supabase RPC function hoặc SQL UPDATE
        return [];
    }

    public function getBlacklist(?string $type = null, ?string $search = null): array
    {
        return [];
    }

    public function checkIdentifier(string $identifier): array
    {
        return [];
    }

    public function createAlert(array $data): array
    {
        return [];
    }
}
```

---

### Step 4: Đăng Ký Service Provider `app/Providers/RepositoryServiceProvider.php`

Nơi diễn ra phép thuật chuyển đổi Database **chỉ với 1 dòng code**:

```php
<?php

namespace App\Providers;

use Illuminate\Support\ServiceProvider;
use App\Contracts\Repositories\ScamAlertRepositoryInterface;
use App\Repositories\FirestoreScamAlertRepository;
use App\Repositories\SupabaseScamAlertRepository;

class RepositoryServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        // -----------------------------------------------------------------------
        // CHUYỂN ĐỔI DATABASE TẠI ĐÂY:
        // -----------------------------------------------------------------------
        // 1. Dùng Firebase Firestore:
        $this->app->bind(ScamAlertRepositoryInterface::class, FirestoreScamAlertRepository::class);

        // 2. Khi muốn switch qua Supabase PostgreSQL, chỉ cần mở comment dòng dưới:
        // $this->app->bind(ScamAlertRepositoryInterface::class, SupabaseScamAlertRepository::class);
        // -----------------------------------------------------------------------
    }
}
```

> **Lưu ý**: Nhớ khai báo `App\Providers\RepositoryServiceProvider::class` trong `config/app.php` (hoặc `bootstrap/providers.php` đối với Laravel 11).

---

### Step 5: Laravel Controller `app/Http/Controllers/ScamAlertController.php`

Controller hoàn toàn sạch sẽ, không biết và không quan tâm đằng sau là Firestore hay Supabase:

```php
<?php

namespace App\Http\Controllers;

use App\Contracts\Repositories\ScamAlertRepositoryInterface;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;

class ScamAlertController extends Controller
{
    protected ScamAlertRepositoryInterface $repository;

    // Dependency Injection thông qua Interface
    public function __construct(ScamAlertRepositoryInterface $repository)
    {
        $this->repository = $repository;
    }

    public function index(Request $request): JsonResponse
    {
        $region = $request->query('region');
        $limit = (int) $request->query('limit', 20);

        $alerts = $this->repository->getAlerts($region, $limit);

        return response()->json([
            'provider' => $this->repository->getProviderName(),
            'alerts' => $alerts,
        ]);
    }

    public function feedback(Request $request, string $id): JsonResponse
    {
        $type = $request->input('feedback_type');
        $updatedAlert = $this->repository->recordFeedback($id, $type);

        if (!$updatedAlert) {
            return response()->json(['error' => 'Not Found'], 404);
        }

        return response()->json([
            'success' => true,
            'alert' => $updatedAlert
        ]);
    }

    public function blacklist(Request $request): JsonResponse
    {
        $type = $request->query('type');
        $search = $request->query('search');

        $items = $this->repository->getBlacklist($type, $search);

        return response()->json([
            'blacklist' => $items,
            'total' => count($items)
        ]);
    }

    public function checkNumber(Request $request): JsonResponse
    {
        $phone = $request->input('phone', '');
        $result = $this->repository->checkIdentifier($phone);

        return response()->json($result);
    }
}
```

---

## 🚀 3. Hướng Dẫn Chạy Dự Án Trong Thực Tế

### 1. Khởi tạo dự án Laravel
```bash
composer create-project laravel/laravel scam-alert-backend
cd scam-alert-backend
```

### 2. Cài đặt SDK Firebase cho Laravel
```bash
composer require kreait/laravel-firebase
```

### 3. Cấu hình file `.env` Laravel
Thêm đường dẫn file chứng thực Firebase JSON (`firebase-credentials.json`) vào file `.env`:
```env
FIREBASE_CREDENTIALS=storage/app/firebase-credentials.json
```

### 4. Đăng ký RepositoryServiceProvider trong Laravel
Đối với **Laravel 11**, thêm vào `bootstrap/providers.php`:
```php
return [
    App\Providers\AppServiceProvider::class,
    App\Providers\RepositoryServiceProvider::class,
];
```

### 5. Chạy Laravel Server
```bash
php artisan serve --port=8000
```
API của bạn hiện đã sẵn sàng tại `http://localhost:8000/api/alerts`.

---

## 🎯 Tổng Kết Ưu Điểm Architecture Này

1. **Hoàn toàn độc lập DB**: Controller và Business Service trong Laravel không dính líu bất kỳ cú pháp Firestore hay SQL nào.
2. **Switch DB trong 3 giây**: Khi muốn đổi sang Supabase hoặc PostgreSQL/Cloud SQL, bạn chỉ cần tạo 1 Repository class mới và thay đổi binding duy nhất trong `RepositoryServiceProvider`.
3. **Bảo mật tuyệt đối**: Client/Frontend không giữ các API Key quản trị của DB, tất cả giao tiếp đi qua cổng kiểm soát của Laravel backend.
