# Bridge — phiên dịch hội thoại Việt ↔ Anh

Ứng dụng web demo cho đề tài C07. Trình duyệt truyền từng chunk dữ liệu âm thanh giả qua WebSocket; server Node.js trả kết quả nhận dạng, dịch và TTS giả lập từ fixture. Không thu âm, không phát tiếng và không gọi API ngoài.

## Chạy ở máy cá nhân

1. Cài Node.js 20.6 trở lên.
2. Trong thư mục dự án, cài dependency: `npm install`.
3. Sao chép `.env.example` thành `.env` nếu muốn đổi cổng hoặc độ trễ giả lập. Giữ `MOCK_MODE=true`.
4. Chạy `npm start`.
5. Mở `http://localhost:3000`, chọn hướng/ngữ cảnh/kích thước chunk và nhấn **Bắt đầu phiên**.

Ứng dụng dùng `AI_API_KEY` như biến môi trường dành cho adapter AI trong tương lai. Chế độ mô phỏng hiện tại không cần khóa và không sử dụng khóa. Không nhập khóa vào giao diện, không đưa khóa vào GitHub.

## Chức năng hiện có

- Chọn hướng Việt → Anh hoặc Anh → Việt và fixture hội thoại.
- Tạo payload giả theo kích thước chunk 8–64 KiB và gửi qua WebSocket.
- Server mô phỏng tuần tự ASR → dịch → TTS với độ trễ cấu hình.
- Hiển thị transcript, bản dịch, kích thước payload, độ trễ từng bước và round-trip phía client.
- Tải số đo chunk trong phiên thành CSV.

## Giới hạn

Độ chính xác hiện là khớp fixture do kết quả tra cứu xác định; số đo latency gồm độ trễ mô phỏng, không đại diện cho chất lượng hay hiệu năng của một mô hình AI thật. Payload TTS không phải âm thanh nghe được.

## Lộ trình 2 tuần

- Mốc đầu — hôm nay: `v0.1` đã được đưa lên GitHub, gồm app WebSocket mô phỏng chạy end-to-end và tài liệu dự án.
- Tuần 1: ổn định hai chiều, phiên, lỗi/timeout và luồng retry; mỗi phần hoàn tất được commit và đẩy ngay.
- Tuần 2 — hạn bàn giao thứ Bảy tuần sau: hoàn thiện phép đo 4 kích thước chunk, thống kê/biểu đồ, checklist nghiệm thu và báo cáo; phát hành `v1.0`.

## Nhịp GitHub liên tục

Đẩy mỗi thay đổi ngay sau khi hoàn tất một phần việc có thể chạy và xem xét được, không chờ hết tuần. Sau khi remote đã cấu hình:

```bash
git remote add origin <github-repository-url>    # chỉ chạy lần đầu nếu chưa có origin
git status
git add .
git commit -m "feat: <phần việc đã hoàn tất>"
git push -u origin main                         # lần đầu; sau đó dùng git push
```

Tạo tag `v0.1` hôm nay và `v1.0` khi chốt bản nộp. Không đưa `.env`, khóa API hoặc dữ liệu cá nhân lên repository. Ghi kết quả kiểm thử và số đo ngay sau mỗi lần đo để lịch sử GitHub phản ánh tiến độ thực.

