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

## Lộ trình 4 tuần

- Tuần 1 — `v0.1`: ứng dụng cục bộ chạy end-to-end với mock WebSocket, hai hướng và fixture.
- Tuần 2 — `v0.2`: hoàn thiện kiểm tra giao thức, timeout, lỗi và chạy lại phiên; kiểm thử thủ công theo checklist.
- Tuần 3 — `v0.3`: thu CSV theo 4 kích thước chunk, tổng hợp số liệu và biểu đồ.
- Tuần 4 — `v1.0`: hoàn thiện trải nghiệm demo, tài liệu, nghiệm thu và báo cáo; tạo tag phát hành.

## Nhịp GitHub hàng tuần

Sau khi tạo GitHub repository và cấu hình `origin`, cuối mỗi tuần:

```bash
git remote add origin <github-repository-url>    # chỉ chạy lần đầu
git status
git add .
git commit -m "week-1: runnable websocket mock"  # đổi message theo tuần
git push -u origin main                         # tuần sau chỉ cần git push
git tag v0.1                                    # đổi tag thành v0.2, v0.3, v1.0
git push origin v0.1                            # push tag của tuần đó
```

Không đưa `.env`, khóa API hoặc dữ liệu cá nhân lên repository. Ghi kết quả kiểm thử và số đo của tuần trong `TASKS.md`/báo cáo để tiến độ commit có bằng chứng tương ứng.

