# TASKS — Lộ trình sản phẩm 2 tuần

## Nhịp bàn giao

- **Hôm nay — mốc đầu:** `v0.1` đã được đẩy lên GitHub `Sakana0107-phat/C07`. Đây là MVP chạy end-to-end với dữ liệu giả.
- **Từ nay đến thứ Bảy tuần sau — mốc nộp:** hoàn thiện các phần bên dưới và phát hành `v1.0`.
- **Push liên tục:** mỗi buổi, sau khi một phần việc chạy được và qua kiểm tra của buổi đó, tạo commit nhỏ rồi push ngay lên `main`. Không gom thay đổi chờ cuối tuần.
- Mỗi mục dưới đây dự kiến hoàn thành trong một buổi 2–4 giờ. Nếu buổi phát hiện lỗi, sửa và push trước khi chuyển sang mục tiếp theo.

## Tuần 1 — Ổn định sản phẩm và hoàn thiện hội thoại

### Buổi 1 — Chạy lại mốc `v0.1` và sửa lỗi chặn demo

- Chạy theo README bằng Node.js trực tiếp và bằng Docker Compose; xác nhận port mapping, HTTP và WebSocket hoạt động.
- **Kiểm tra hoàn tất:** server mở ở localhost, fixture tải được, hai hướng hiển thị kết quả trong cả hai chế độ chạy; container không chứa `.env`.
- **Push:** cập nhật hướng dẫn Docker và ghi rõ kết quả chạy vào README.

### Buổi 2 — Quản lý vòng đời phiên

- Hoàn thiện trạng thái kết nối, bắt đầu/dừng, xóa hội thoại và làm mới phiên.
- **Kiểm tra hoàn tất:** chạy liên tục 10 phiên; mỗi phiên dùng `sessionId` riêng và không nhận lại kết quả phiên cũ.
- **Push:** commit chức năng phiên ngay sau khi kiểm tra đạt.

### Buổi 3 — Kiểm tra giao thức và tải chunk

- Bổ sung kiểm tra JSON, hướng ngôn ngữ, chunk size, chỉ số, payload Base64 và giới hạn 20 chunk đang chờ.
- **Kiểm tra hoàn tất:** JSON sai, sai hướng, payload quá cỡ và hàng đợi đầy đều trả lỗi có mã; chunk hợp lệ không bị ảnh hưởng.
- **Push:** cập nhật `PROTOCOL.md` đồng thời với xử lý lỗi.

### Buổi 4 — Timeout, ngắt kết nối và chạy lại

- Bổ sung timeout handshake/pipeline, trạng thái lỗi trên UI và nút chạy lại fixture bằng phiên mới.
- **Kiểm tra hoàn tất:** mô phỏng ngắt socket và fixture không tồn tại; UI thoát trạng thái chờ trong 2 giây, kết quả cũ không lẫn vào lượt chạy mới.
- **Push:** commit mã và hướng dẫn tái hiện tình huống lỗi.

### Buổi 5 — Đóng gói mốc ổn định `v0.2`

- Chạy checklist F1–F4 trong `SPEC.md`; rà soát README, `.gitignore` và không để `.env`/khóa API trong Git.
- **Kiểm tra hoàn tất:** người khác có thể chạy theo hướng dẫn và hoàn thành hai chiều với 5 tình huống lỗi đã ghi.
- **Push:** tag `v0.2`; ghi lại các giới hạn còn lại.

## Tuần 2 — Đo lường, báo cáo và phát hành

### Buổi 6 — Tạo bộ chạy benchmark

- Tự động phát fixture với kích thước 8, 16, 32, 64 KiB; tối thiểu 30 chunk/cấu hình mỗi lượt, 3 lượt mỗi cấu hình (ít nhất 360 mẫu).
- **Kiểm tra hoàn tất:** CSV có đủ mẫu và không thiếu kích thước, hướng hoặc trạng thái; mọi lần chạy có mã run riêng.
- **Push:** commit bộ benchmark và cấu hình cố định.

### Buổi 7 — Tính độ trễ và tỷ lệ khớp

- Tính min, mean, p50, p95, max cho gửi→ack, ASR, dịch, TTS, pipeline server và đầu-cuối client.
- So sánh transcript/bản dịch với fixture chuẩn bằng tỷ lệ khớp chính xác.
- **Kiểm tra hoàn tất:** đối chiếu thủ công 5 dòng CSV; kết quả khớp khi tính lại; p95 đầu-cuối được so với mục tiêu 2.000 ms.
- **Push:** commit script/tổng hợp số liệu và CSV đã ẩn dữ liệu nhạy cảm.

### Buổi 8 — Biểu đồ và diễn giải kết quả

- Tạo bảng/biểu đồ kích thước chunk so với độ trễ và tỷ lệ khớp; ghi rõ kết quả đến từ mô phỏng.
- **Kiểm tra hoàn tất:** số liệu biểu đồ khớp CSV; báo cáo phân biệt latency giả lập với hiệu năng AI thật.
- **Push:** commit hình/bảng và phần phân tích vào thư mục báo cáo.

### Buổi 9 — Nghiệm thu giao diện và tài liệu

- Rà soát ở desktop và màn hình hẹp; rà soát lỗi hiển thị, trạng thái tải và hướng dẫn cài đặt.
- **Kiểm tra hoàn tất:** checklist 5 chức năng có bằng chứng; README đủ để clone, cài dependency và chạy demo; không có API key trong lịch sử làm việc mới.
- **Push:** sửa theo checklist và cập nhật tài liệu.

### Buổi 10 — Chốt bản nộp `v1.0`

- Thực hiện một buổi demo từ đầu đến cuối, đóng băng fixture/config, ghi giới hạn và kết luận báo cáo.
- **Kiểm tra hoàn tất:** demo hai chiều, tải CSV, chỉ ra được latency theo từng bước và trình bày được cách đo.
- **Push:** commit cuối, tạo tag `v1.0` vào thứ Bảy tuần sau.

## Kế hoạch đo phục vụ báo cáo

### Câu hỏi

Kích thước chunk giả lập ảnh hưởng thế nào đến độ trễ truyền/đầu-cuối; với fixture deterministic, tỷ lệ khớp nhận dạng và dịch có thay đổi theo kích thước chunk không?

### Thiết kế đo

- Kích thước payload: 8, 16, 32, 64 KiB.
- Mỗi kích thước: 3 lượt, tối thiểu 30 chunk/lượt; tổng tối thiểu 360 quan sát.
- Giữ cố định cùng máy, trình duyệt, server, fixture, hướng, cấu hình delay và số chunk.
- Ghi thời gian gửi→ack phía client; ASR, dịch, TTS và pipeline bằng monotonic clock phía server; đầu-cuối bằng `performance.now()` phía client.
- Báo min/mean/p50/p95/max, tỷ lệ lỗi, tỷ lệ transcript khớp và tỷ lệ bản dịch khớp.

| Run | Chunk KiB | Hướng | Chunk # | Bytes | Send→ack ms | ASR ms | Dịch ms | TTS ms | Server pipeline ms | Client E2E ms | ASR khớp | Dịch khớp | Trạng thái |
|---:|---:|---|---:|---:|---:|---:|---:|---:|---:|---:|---|---|---|

Trong chế độ mock, độ chính xác dự kiến luôn bằng 100% vì kết quả tra fixture. Đây là kiểm tra tính đúng luồng và đối chứng, không phải đánh giá chất lượng mô hình AI. Kích thước chunk chỉ cho phép kết luận về overhead và latency của demo mô phỏng.


