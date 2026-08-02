# Google Cloud Run Operations

Runbook triển khai và vận hành ScamGuard Vietnam trên Google Cloud Run bằng PowerShell.

## 1. Biến dùng chung

Chạy khối này khi mở terminal mới:

```powershell
$projectId = "scamguard-504316"
$projectNumber = "820344059339"
$region = "asia-northeast3"
$service = "scamguard-web"
$buildServiceAccount = "$projectNumber-compute@developer.gserviceaccount.com"

gcloud config set project $projectId
gcloud config set run/region $region
```

Kiểm tra tài khoản và cấu hình hiện tại:

```powershell
gcloud auth list
gcloud config list
gcloud version
```

## 2. Đăng nhập và khởi tạo

```powershell
gcloud auth login
gcloud init
```

Bật các API cần thiết:

```powershell
gcloud services enable run.googleapis.com `
  cloudbuild.googleapis.com `
  artifactregistry.googleapis.com `
  secretmanager.googleapis.com `
  --project $projectId
```

## 3. IAM cho Cloud Build

Project mới dùng Compute Engine default service account để build source.

```powershell
gcloud projects add-iam-policy-binding $projectId `
  --member="serviceAccount:$buildServiceAccount" `
  --role="roles/run.builder"

gcloud iam service-accounts add-iam-policy-binding $buildServiceAccount `
  --project=$projectId `
  --member="user:YOUR_GOOGLE_ACCOUNT@gmail.com" `
  --role="roles/iam.serviceAccountUser"
```

Xác nhận build service account:

```powershell
gcloud builds get-default-service-account --project $projectId
```

## 4. Secret Manager

Các secret production:

```text
scamguard-app-key
scamguard-db-url
scamguard-gemini-key
```

Tạo và nhập giá trị trong Google Cloud Console tại **Security → Secret Manager**. Không đặt giá trị secret trực tiếp trong tài liệu, Git hoặc lịch sử terminal.

Liệt kê secret và version:

```powershell
gcloud secrets list --project $projectId

gcloud secrets versions list scamguard-app-key --project $projectId
gcloud secrets versions list scamguard-db-url --project $projectId
gcloud secrets versions list scamguard-gemini-key --project $projectId
```

Cấp quyền đọc secret cho runtime service account:

```powershell
$runtimeMember = "serviceAccount:$buildServiceAccount"

gcloud secrets add-iam-policy-binding scamguard-app-key `
  --project=$projectId `
  --member=$runtimeMember `
  --role="roles/secretmanager.secretAccessor"

gcloud secrets add-iam-policy-binding scamguard-db-url `
  --project=$projectId `
  --member=$runtimeMember `
  --role="roles/secretmanager.secretAccessor"

gcloud secrets add-iam-policy-binding scamguard-gemini-key `
  --project=$projectId `
  --member=$runtimeMember `
  --role="roles/secretmanager.secretAccessor"
```

Gắn secret vào Cloud Run:

```powershell
gcloud run services update $service `
  --project $projectId `
  --region $region `
  --set-secrets "APP_KEY=scamguard-app-key:latest,DB_URL=scamguard-db-url:latest,GEMINI_API_KEY=scamguard-gemini-key:latest"
```

Khi tạo version secret mới, tạo revision để nạp giá trị `latest`:

```powershell
gcloud run services update $service `
  --project $projectId `
  --region $region `
  --update-secrets "APP_KEY=scamguard-app-key:latest,DB_URL=scamguard-db-url:latest,GEMINI_API_KEY=scamguard-gemini-key:latest"
```

## 5. Deploy source

Chạy tại thư mục gốc source:

```powershell
gcloud run deploy $service `
  --source . `
  --project $projectId `
  --region $region `
  --build-service-account "projects/$projectId/serviceAccounts/$buildServiceAccount" `
  --allow-unauthenticated `
  --port 8080 `
  --cpu 1 `
  --memory 512Mi `
  --min-instances 0 `
  --max-instances 3
```

Lấy URL service:

```powershell
$serviceUrl = gcloud run services describe $service `
  --project $projectId `
  --region $region `
  --format="value(status.url)"

$serviceUrl
```

## 6. Cấu hình production

```powershell
gcloud run services update $service `
  --project $projectId `
  --region $region `
  --update-env-vars "APP_URL=$serviceUrl,APP_ENV=production,APP_DEBUG=false,LOG_CHANNEL=stderr,LOG_LEVEL=info,DB_CONNECTION=pgsql,DB_SSLMODE=require,SESSION_DRIVER=file,CACHE_STORE=file,QUEUE_CONNECTION=sync,BROADCAST_CONNECTION=log"
```

Không đặt `APP_KEY`, `DB_URL`, `GEMINI_API_KEY` bằng `--update-env-vars`; các giá trị này phải đến từ Secret Manager.

Xem cấu hình service nhưng không in giá trị secret:

```powershell
gcloud run services describe $service `
  --project $projectId `
  --region $region
```

## 7. Smoke test

```powershell
$serviceUrl = gcloud run services describe $service `
  --project $projectId `
  --region $region `
  --format="value(status.url)"

Invoke-WebRequest "$serviceUrl/" -UseBasicParsing |
  Select-Object StatusCode

Invoke-RestMethod "$serviceUrl/api/alerts?limit=5" |
  ConvertTo-Json -Depth 5

Invoke-RestMethod "$serviceUrl/api/alerts/trends" |
  ConvertTo-Json -Depth 5

Invoke-RestMethod "$serviceUrl/api/blacklist" |
  ConvertTo-Json -Depth 5
```

Kiểm tra production HTML không trỏ về HTTP hoặc Vite dev server:

```powershell
$html = (Invoke-WebRequest "$serviceUrl/" -UseBasicParsing).Content
$html | Select-String -Pattern 'http://|localhost:5173|/build/assets/' -AllMatches
```

Asset production phải bắt đầu bằng `https://` và nằm dưới `/build/assets/`.

## 8. Logs và chẩn đoán

Đọc log gần nhất:

```powershell
gcloud run services logs read $service `
  --project $projectId `
  --region $region `
  --limit 100
```

Chỉ đọc lỗi:

```powershell
$logFilter = "resource.type=`"cloud_run_revision`" AND resource.labels.service_name=`"$service`" AND severity>=ERROR"

gcloud logging read `
  $logFilter `
  --project $projectId `
  --limit 50 `
  --format="value(timestamp,severity,textPayload,jsonPayload.message)"
```

Xem build gần nhất:

```powershell
gcloud builds list `
  --project $projectId `
  --region $region `
  --limit 10
```

## 9. Revisions và traffic

Liệt kê revisions:

```powershell
gcloud run revisions list `
  --service $service `
  --project $projectId `
  --region $region
```

Xem revision đang nhận traffic:

```powershell
gcloud run services describe $service `
  --project $projectId `
  --region $region `
  --format="yaml(status.traffic,status.latestReadyRevisionName,status.url)"
```

Rollback toàn bộ traffic về revision ổn định:

```powershell
$stableRevision = "scamguard-web-REVISION_NAME"

gcloud run services update-traffic $service `
  --project $projectId `
  --region $region `
  --to-revisions "$stableRevision=100"
```

Đưa traffic trở lại revision mới nhất:

```powershell
gcloud run services update-traffic $service `
  --project $projectId `
  --region $region `
  --to-latest
```

## 10. Scaling và chi phí demo

Giữ cấu hình tiết kiệm khi chưa trình diễn:

```powershell
gcloud run services update $service `
  --project $projectId `
  --region $region `
  --min-instances 0 `
  --max-instances 3 `
  --cpu 1 `
  --memory 512Mi
```

Giảm cold start trong thời gian ban giám khảo kiểm tra:

```powershell
gcloud run services update $service `
  --project $projectId `
  --region $region `
  --min-instances 1
```

Sau thời gian trình diễn, đưa về `0` để giảm chi phí:

```powershell
gcloud run services update $service `
  --project $projectId `
  --region $region `
  --min-instances 0
```

## 11. Checklist trước khi nộp

- Trang `/` trả HTTP 200 và React render bình thường.
- Asset dùng HTTPS, không còn `public/hot` hoặc `localhost:5173`.
- `/api/alerts`, `/api/alerts/trends`, `/api/blacklist` trả JSON.
- Supabase secret không chứa `DB_URL=` hoặc dấu nháy bao ngoài.
- `APP_DEBUG=false` và logs đi tới `stderr`.
- Gemini hoạt động; khi Gemini lỗi, heuristic fallback vẫn trả kết quả.
- Endpoint demo bị chặn trong production.
- URL Cloud Run công khai đã được thêm vào hồ sơ dự thi.
