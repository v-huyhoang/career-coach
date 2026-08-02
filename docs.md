# Tài Liệu Chi Tiết Các Tính Năng Hệ Thống (ScamGuard Vietnam)

---

### 1. Màn hình Tra Cứu SĐT (Check Number & Account Screen)

- **Feature A: Tra cứu nhanh SĐT & Tài khoản**
  - **Mô tả chi tiết**: Cho phép người dùng nhập bất kỳ số điện thoại hoặc tài khoản ngân hàng nào để kiểm tra ngay lập tức xem đối tượng có nằm trong cơ sở dữ liệu cảnh báo hay không.
  - **Luồng xử lý**: 
    - Truy vấn qua API `/api/check-phone` với cơ chế In-Memory LRU Cache giúp thời gian phản hồi đạt dưới 10ms đối với dữ liệu đã lưu đệm.
    - Tự động nhận diện định dạng số điện thoại hoặc tài khoản ngân hàng để đối soát với các cụm lừa đảo (Scam Clusters) và Danh sách đen (Blacklist).
  - **Kết quả hiển thị**: Trả về trạng thái tổng quan (An toàn / Khả nghi / Rủi ro cao / Rất khẩn cấp) kèm thông điệp cảnh báo phù hợp.

- **Feature B: Điểm tin cậy & Xác suất rủi ro**
  - **Mô tả chi tiết**: Phân tích chi tiết mức độ tin cậy của đối tượng thông qua chỉ số Trust Score (thang điểm 0–100) và tỷ lệ phần trăm xác suất lừa đảo.
  - **Luồng xử lý**:
    - Thuật toán tự động tổng hợp các yếu tố cấu thành rủi ro (Risk Factors) như: Số lượng báo cáo độc lập, tần suất xuất hiện gần đây, lịch sử trùng khớp với danh sách đen liên ngân hàng, số lượng bằng chứng ảnh chụp màn hình đã qua thẩm định OCR.
    - Tính toán điểm trừ nghiêm trọng (Scam Severity Penalty) dựa trên loại hình vi phạm (như mạo danh Công an, Ngân hàng, tuyển dụng nạp tiền).
  - **Kết quả hiển thị**: Biểu đồ hình cung trực quan thể hiện Trust Score cùng danh sách các yếu tố cảnh báo cụ thể (ví dụ: "+14 phản ánh trùng khớp kịch bản", "Đã xuất hiện trong cụm lừa đảo").

- **Feature C: Nhãn nguồn xác minh (Verification Source Badge)**
  - **Mô tả chi tiết**: Đánh dấu nguồn gốc và độ uy tín của thông tin tra cứu, giúp người dùng phân biệt giữa dữ liệu do cộng đồng đóng góp và dữ liệu đã được các cơ quan chức năng kiểm chứng.
  - **Các cấp độ xác minh**:
    - **Official Agency Badge (Xác minh bởi Cơ Quan Chức Năng)**: Dữ liệu đã được đối soát với danh sách đen từ Cục An toàn thông tin (NCSC), Bộ Công an (A05) hoặc Hiệp hội Ngân hàng (VNBA).
    - **Evidence Verified Badge (Đã có minh chứng OCR xác minh)**: Dữ liệu được trích xuất và thẩm định dựa trên các minh chứng ảnh chụp màn hình tin nhắn/giao dịch bằng Vision AI.
    - **Community Crowdsourced Badge (Cảnh báo Cộng đồng)**: Thông tin gom cụm từ lượt phản ánh độc lập của người dùng trên hệ thống.
  - **Kết quả hiển thị**: Huy hiệu badge nổi bật ngay trên thẻ kết quả tra cứu với màu sắc và biểu tượng riêng biệt.

- **Feature D: Chuyển tiếp gửi báo cáo**
  - **Mô tả chi tiết**: Hỗ trợ người dùng dễ dàng chuyển đổi từ luồng tra cứu sang luồng báo cáo nếu phát hiện số điện thoại/tài khoản khả nghi chưa có trong hệ thống hoặc muốn đóng góp thêm bằng chứng mới.
  - **Luồng xử lý**: Tự động điền trước (pre-fill) số điện thoại hoặc tài khoản đang tra cứu vào biểu mẫu của Màn hình Gửi Báo Cáo.

---

### 2. Màn hình Cảnh Báo Công Khai (Public Alerts & Heatmap Dashboard)

- **Feature E: Bản đồ nhiệt lừa đảo (Heatmap)**
  - **Mô tả chi tiết**: Trực quan hóa mật độ và tần suất xuất hiện của các hành vi lừa đảo theo từng tỉnh/thành phố trên toàn quốc.
  - **Luồng xử lý**:
    - Tổng hợp địa bàn xảy ra lừa đảo từ tất cả các báo cáo và cụm dữ liệu.
    - Phân chia mức độ rủi ro theo tông màu trực quan (đỏ đậm cho khu vực trọng điểm, cam/vàng cho khu vực có nguy cơ gia tăng).
  - **Kết quả hiển thị**: Bản đồ tương tác cho phép người dùng nhấp vào từng tỉnh/thành để lọc ra các cảnh báo riêng cho khu vực đó.

- **Feature F: Cập nhật cảnh báo thời gian thực**
  - **Mô tả chi tiết**: Phát sóng tức thì các cảnh báo lừa đảo mới hoặc biến động cụm nguy cơ cao đến toàn bộ người dùng đang truy cập hệ thống mà không cần tải lại trang.
  - **Luồng xử lý**: Sử dụng cơ chế phát sóng sự kiện thời gian thực (Server-Sent Events / SSE) hoặc mô phỏng sự kiện tự động kết nối từ backend.
  - **Kết quả hiển thị**: Khung thông báo trực tuyến (Realtime Banner/Toast) xuất hiện ở góc màn hình kèm âm thanh/hiệu ứng thu hút sự chú ý.

- **Feature G: Lọc & Phân tích cảnh báo**
  - **Mô tả chi tiết**: Cung cấp bộ công cụ lọc và thống kê trực quan giúp người dùng và nhà quản lý nắm bắt toàn cảnh tình hình lừa đảo.
  - **Tính năng lọc**: Lọc theo khu vực địa lý, hình thức lừa đảo (mạo danh ngân hàng, khóa SIM, việc nhẹ lương cao...), và mức độ nghiêm trọng (Rất khẩn cấp, Nguy cơ cao, Khả nghi).
  - **Biểu đồ xu hướng**: Tích hợp biểu đồ biến động theo thời gian thể hiện số lượng cuộc gọi lừa đảo/báo cáo theo từng tuần hoặc tháng.

- **Feature H: Chi tiết cảnh báo & Nhãn xác minh**
  - **Mô tả chi tiết**: Cung cấp thông tin chi tiết về từng cụm lừa đảo, thủ đoạn hoạt động và các hướng dẫn phòng tránh cụ thể.
  - **Nội dung hiển thị**:
    - Tiêu đề cảnh báo, kịch bản lừa đảo chi tiết, phương thức kẻ gian tiếp cận.
    - Lời khuyên phòng tránh từ chuyên gia an ninh mạng.
    - Huy hiệu xác minh nguồn tin (Verification Badge).
    - Bộ nút tương tác cộng đồng: Ghi nhận lượt "Đã gặp đối tượng này", "Suýt sập bẫy", và nút chia sẻ cảnh báo lên các nền tảng mạng xã hội.

---

### 3. Màn hình Danh Sách Đen (National Blacklist Directory)

- **Feature I: Quản lý danh sách đen đa đối tượng**
  - **Mô tả chi tiết**: Cơ sở dữ liệu tập trung lưu trữ và hiển thị danh sách các đối tượng lừa đảo đã bị gắn nhãn rủi ro cao.
  - **Phân loại dữ liệu**:
    - **Số điện thoại**: Danh sách các số gọi rác, mạo danh cơ quan chức năng, đe dọa phạt nguội.
    - **Tài khoản ngân hàng**: Số tài khoản, tên chủ tài khoản và tên ngân hàng nhận tiền lừa đảo.
    - **Link Phishing**: Các đường dẫn giả mạo website ngân hàng, trang bình chọn, hoặc tải file ứng dụng APK độc hại.

- **Feature J: Bộ lọc & Tìm kiếm danh sách đen**
  - **Mô tả chi tiết**: Công cụ tìm kiếm tức thì và lọc dữ liệu danh sách đen theo nhiều tiêu chí.
  - **Luồng xử lý**: Tìm kiếm theo từ khóa (SĐT, STK, tên chủ tài khoản, ngân hàng, mô tả) kết hợp lọc theo danh mục đối tượng và mức độ nghiêm trọng.
  - **Hiển thị**: Dạng bảng hoặc dạng thẻ (cards) responsive kèm huy hiệu xác minh nguồn dữ liệu cho từng đối tượng.

- **Feature K: Xuất dữ liệu Danh sách đen**
  - **Mô tả chi tiết**: Cho phép người dùng hoặc đối tác trích xuất danh sách đen ra tập tin định dạng CSV.
  - **Giá trị sử dụng**: Giúp người dùng lưu trữ ngoại tuyến, hoặc hỗ trợ các doanh nghiệp/tổ chức tích hợp danh sách đen vào hệ thống chặn cuộc gọi/giao dịch nội bộ.

---

### 4. Màn hình Gửi Báo Cáo (Submit Fraud Report Screen)

- **Feature L: Khai báo vi phạm lừa đảo**
  - **Mô tả chi tiết**: Biểu mẫu cho phép nạn nhân hoặc người dân phản ánh các hành vi nghi vấn lừa đảo.
  - **Các trường thông tin**: Số điện thoại nghi vấn, Số tài khoản ngân hàng & tên ngân hàng (nếu có), Link phishing, loại hình lừa đảo, khu vực xảy ra, nội dung mô tả chi tiết.

- **Feature M: Phân tích minh chứng Vision AI (OCR)**
  - **Mô tả chi tiết**: Tích hợp trí tuệ nhân tạo Gemini 2.5 Flash / Vision AI để tự động đọc và kiểm tra ảnh chụp màn hình bằng chứng do người dùng tải lên.
  - **Luồng xử lý**:
    - Tự động trích xuất chữ từ ảnh chụp tin nhắn SMS, Zalo, Telegram hoặc hóa đơn chuyển tiền ngân hàng.
    - Nhận diện tự động các thông tin quan trọng (Số tiền, Số tài khoản, Nội dung chuyển khoản, Số điện thoại đối phương).
    - Đánh giá độ tin cậy của ảnh bằng chứng và tự động gắn nhãn "Evidence Verified" cho báo cáo.

- **Feature N: Gom cụm tự động (Scam Clustering)**
  - **Mô tả chi tiết**: Thuật toán tự động liên kết các báo cáo riêng lẻ có chung dấu hiệu nhận biết thành một cụm lừa đảo lớn.
  - **Luồng xử lý**: Khi có báo cáo mới, hệ thống tự động quét các trùng khớp về SĐT, STK hoặc mẫu câu kịch bản. Nếu vượt ngưỡng trùng khớp, hệ thống cập nhật tăng số lượng phản ánh cho cụm tương ứng và đẩy mức độ cảnh báo lên cao hơn.

---

### 5. Màn hình Demo Giám Khảo (Judge Demo & Admin Seeder Panel)

- **Feature O: Giả lập phát sóng thời gian thực (Realtime Simulator)**
  - **Mô tả chi tiết**: Công cụ dành cho ban giám khảo / quản trị viên để tự tay kích hoạt phát sóng một cảnh báo lừa đảo khẩn cấp.
  - **Mục đích**: Kiểm thử ngay lập tức hiệu ứng thông báo phát sóng (Realtime Toast Banner), sự thay đổi của bản đồ nhiệt và biểu đồ xu hướng trên giao diện người dùng mà không cần chờ dữ liệu thật.

- **Feature P: Khởi tạo dữ liệu mẫu (Demo Data Seeder)**
  - **Mô tả chi tiết**: Tính năng nạp nhanh bộ dữ liệu mẫu ban đầu (Mock Data) bao gồm các cuộc gọi lừa đảo phổ biến tại Việt Nam, các tài khoản ngân hàng đen và thông số thống kê địa phương.
  - **Mục đích**: Đảm bảo hệ thống luôn có sẵn dữ liệu phong phú, sinh động để trình diễn và kiểm thử đầy đủ mọi chức năng.
