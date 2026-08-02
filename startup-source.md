# Khởi động hoàn chỉnh Laravel + React + Supabase

## Goal
Chạy toàn bộ ScamGuard bằng Laravel, React/Vite, Supabase PostgreSQL và Laravel Reverb; Gemini/Qdrant có fallback an toàn.

## Tasks
- [x] Chuẩn hóa npm và Laravel Vite → Verify: `npm.cmd run lint` và `npm.cmd run build`.
- [x] Bổ sung schema feedback/blacklist → Verify: migrate và rollback trên database test.
- [x] Hoàn thiện API feedback, blacklist, screenshot → Verify: Feature tests và `route:list`.
- [x] Thiết lập Reverb/Echo → Verify: Reverb mở WebSocket port thành công.
- [x] Dọn Express/Firestore và sửa UTF-8 → Verify: không còn runtime reference cũ.
- [x] Chạy verification cuối → Verify: PHP tests, TypeScript, build và smoke test pass.

## Done When
- [x] `composer run dev` khởi động Laravel, queue, Reverb và Vite. Trên Windows, xem log riêng bằng `Get-Content storage/logs/laravel.log -Wait` vì Pail cần extension `pcntl`.
- [x] Frontend dùng Laravel API/Reverb; secrets không xuất hiện trong client bundle.
