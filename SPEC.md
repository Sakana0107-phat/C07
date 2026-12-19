# SPEC — Phiên dịch giọng nói hai chiều thời gian thực

## 1. Mục tiêu và phạm vi

Xây dựng demo web cho một người dùng luyện trao đổi Việt ↔ Anh qua một server Node.js. Trình duyệt gửi các đoạn âm thanh mô phỏng qua WebSocket; server mô phỏng lần lượt nhận dạng giọng nói (ASR), dịch văn bản và tạo phản hồi âm thanh (TTS). Giao diện hiển thị từng bước và số đo thời gian.

Demo chỉ dùng fixture/dữ liệu giả, không thu âm micro, không gửi dữ liệu ra dịch vụ ngoài và không phát âm thanh tổng hợp thật. “Âm thanh” là payload giả có metadata và kích thước được kiểm soát để mô phỏng luồng truyền. Không lưu hội thoại sau khi đóng phiên.

## 2. Người dùng và nhu cầu

- Người dùng chính: du khách hoặc người làm việc với người nước ngoài, cần hiểu câu nói và câu trả lời bằng ngôn ngữ còn lại.
- Trong demo một trình duyệt, người dùng đổi vai Việt/Anh bằng nút chọn hướng để giả lập hai phía hội thoại.
- Giá trị cần minh họa: truyền dữ liệu từng đoạn hai chiều và quan sát độ trễ theo từng công đoạn.

## 3. Năm chức năng chính và tiêu chí chấp nhận

### F1. Tạo phiên và chọn hướng hội thoại

Người dùng mở kết nối, chọn Việt → Anh hoặc Anh → Việt và bắt đầu/kết thúc phiên.

**Tiêu chí chấp nhận**

- 9/10 lần kết nối trong điều kiện cục bộ hoàn tất WebSocket handshake trong không quá 1 giây.
- Giao diện hiển thị trạng thái `đang kết nối`, `đã kết nối`, `mất kết nối` hoặc `đã đóng` trong vòng 500 ms kể từ sự kiện tương ứng.
- Mỗi phiên có `sessionId` duy nhất; sự kiện từ phiên cũ không được đưa vào phiên mới.

### F2. Truyền audio chunk giả hai chiều

Người dùng gửi fixture câu nói theo từng chunk; mỗi chunk có chỉ số thứ tự, kích thước và hướng ngôn ngữ. Giao diện cho phép chọn fixture và mức chunk size.

**Tiêu chí chấp nhận**

- Hỗ trợ 2 hướng Việt → Anh và Anh → Việt trong cùng ứng dụng.
- Với fixture chuẩn gồm 10 chunk, server nhận đúng 10/10 chunk, đúng thứ tự và không trộn giữa hai hướng.
- Mỗi chunk có kích thước giả lập 8–64 KiB, chỉ số tăng liên tiếp từ 0 và `durationMs` từ 100–1000 ms.
- Dữ liệu gửi mang nhãn `mock` và không chứa dữ liệu thu từ thiết bị micro.

### F3. Mô phỏng pipeline ASR → dịch → TTS theo chunk

Server tra fixture theo `sampleId`/`chunkIndex`, trả transcript chuẩn, bản dịch chuẩn và payload âm thanh phản hồi giả. Có thể cấu hình độ trễ giả lập cho từng bước.

**Tiêu chí chấp nhận**

- Với bộ fixture chuẩn, 100% chunk hợp lệ tạo đủ các sự kiện `asr.result`, `translation.result`, `tts.chunk` theo đúng `chunkId`.
- Văn bản trả về khớp chính xác fixture chuẩn ở 100% lượt chạy chế độ deterministic.
- Thời gian giả lập từng công đoạn nằm trong cấu hình; mặc định ASR 150 ms, dịch 100 ms, TTS 200 ms.
- Không có lời gọi mạng ra ngoài để xử lý AI; adapter ngoài (nếu được thêm trong tương lai) mặc định tắt.

### F4. Hiển thị hội thoại và tiến độ từng chunk

Giao diện hiển thị câu gốc, bản dịch, trạng thái xử lý và phản hồi âm thanh giả theo dòng thời gian.

**Tiêu chí chấp nhận**

- Mỗi chunk hiển thị ngôn ngữ nguồn/đích, số thứ tự, transcript, bản dịch và trạng thái pipeline.
- Bản dịch hiển thị không quá 250 ms sau khi nhận `translation.result`.
- Chunk lỗi hiển thị trạng thái lỗi riêng; các chunk trước đó vẫn đọc được.
- Có nút xóa hội thoại trong bộ nhớ trình duyệt và kết thúc phiên.

### F5. Đo hiệu năng và xuất kết quả phiên

Ghi mốc thời gian ở client/server cho truyền chunk, ASR, dịch, TTS và đầu-cuối; hiển thị thống kê và cho phép tải CSV.

**Tiêu chí chấp nhận**

- Đo ít nhất 30 chunk cho mỗi cấu hình trong mỗi lần chạy.
- Báo cáo p50, p95, trung bình, min/max và tỷ lệ lỗi cho từng công đoạn, cùng độ trễ đầu-cuối.
- Đạt mục tiêu demo: p95 đầu-cuối ≤ 2.000 ms trong cấu hình cục bộ chuẩn đã ghi rõ.
- CSV chứa timestamp, sessionId rút gọn, chunkIndex, hướng, kích thước chunk, từng độ trễ và trạng thái; không chứa khóa hoặc dữ liệu cá nhân.
- Sai lệch giữa đồng hồ client và server không được dùng để tính một duration đơn lẻ; duration từng bước được đo bằng đồng hồ đơn điệu tại cùng một tiến trình, còn round-trip đo tại client.

## 4. Ngoài phạm vi

- Thu âm hoặc phát âm thanh thật, nhận dạng người nói thật, dịch AI thật.
- Đăng nhập, nhiều người dùng đồng thời, lưu lịch sử bền vững, triển khai cloud.
- Đánh giá chất lượng ngôn ngữ bằng WER/BLEU: demo dùng transcript/bản dịch chuẩn giả lập và tỷ lệ khớp chính xác.

## 5. Giả định kỹ thuật và cấu hình

- Trình duyệt hiện đại trên cùng máy với server Node.js; WebSocket qua `ws://localhost`.
- JSON UTF-8 cho control/event; payload âm thanh mô phỏng là chuỗi Base64 giả hoặc fixture tham chiếu, không phải âm thanh nghe được.
- Mặc định chunk 16 KiB, tối đa 64 KiB; giới hạn hàng đợi gửi là 20 chunk.
- Các biến cấu hình đọc từ môi trường: `PORT`, `WS_PATH`, `MOCK_MODE`, `MOCK_ASR_DELAY_MS`, `MOCK_TRANSLATION_DELAY_MS`, `MOCK_TTS_DELAY_MS`, `AI_API_KEY`.
- `MOCK_MODE=true` là bắt buộc cho bản nộp này. Không cần `AI_API_KEY` trong chế độ giả lập. Nếu bổ sung adapter AI sau này, khóa chỉ được đọc ở server từ biến môi trường và tuyệt đối không đưa xuống trình duyệt hoặc commit vào kho mã.


