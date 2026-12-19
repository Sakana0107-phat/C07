# TASKS — Kế hoạch 4 tuần cho một sinh viên

Mỗi mục được thiết kế để hoàn tất trong một buổi làm việc (khoảng 2–4 giờ), có kết quả nhìn thấy được và kiểm tra ngay. Chỉ dùng dữ liệu mô phỏng. Kế hoạch đo tập trung vào kích thước chunk so với độ trễ/độ chính xác và độ trễ đầu-cuối theo từng công đoạn.

## Mốc sản phẩm và GitHub theo tuần

Mỗi tuần phải kết thúc bằng một phiên bản chạy được, hướng dẫn thử, checklist kiểm tra và push/tag tương ứng. Không để đến tuần cuối mới ghép các phần.

| Tuần | Bản bàn giao trên GitHub | Tiêu chí tuần |
|---|---|---|
| 1 | `v0.1` — app chạy cục bộ, mở WebSocket, chọn hướng và fixture, gửi chunk giả, hiện transcript/bản dịch | Người hướng dẫn có thể cài dependency, chạy server và hoàn tất một hội thoại mẫu end-to-end từ README. |
| 2 | `v0.2` — hai hướng hoạt động ổn định, thêm trạng thái phiên, kiểm tra protocol, timeout/lỗi và chạy lại | Checklist kiểm tra phiên hợp lệ và tối thiểu 5 tình huống lỗi đều có kết quả mong đợi. |
| 3 | `v0.3` — đầy đủ metrics/CSV và bộ đo 4 chunk size | Có tối thiểu 360 mẫu, số liệu theo stage và bảng/biểu đồ sơ bộ trong báo cáo. |
| 4 | `v1.0` — bản demo hoàn chỉnh, README, tài liệu giao thức, kết quả báo cáo và tag nộp | Người khác clone repository và làm theo hướng dẫn để demo; có checklist nghiệm thu 5 chức năng và giới hạn mô phỏng. |

### Nhịp làm việc và push cuối tuần

1. Đầu tuần tạo issue/mục tiêu tuần; mỗi buổi tạo commit nhỏ sau khi phần việc chạy được.
2. Cuối tuần chạy checklist tuần, cập nhật README/TASKS và push nhánh `main` lên remote GitHub.
3. Tạo tag `v0.1`, `v0.2`, `v0.3`, `v1.0` sau khi phiên bản tuần đó được kiểm tra.
4. Không commit `.env`, khóa API, log chứa thông tin cá nhân hoặc dữ liệu ngoài bộ fixture.

## Tuần 1 — Chốt giao thức và dựng bộ mô phỏng

### Buổi 1: Khởi tạo project Node.js và cấu hình an toàn

- Tạo cấu trúc `server/`, `public/`, `fixtures/`; thêm script chạy development.
- Tạo `.env.example` cho `PORT`, `MOCK_MODE`, delay từng bước, và `AI_API_KEY` để dành cho tích hợp tương lai. Thêm `.env` vào `.gitignore`.
- **Kiểm thử hoàn tất:** server khởi động ở localhost; nếu `MOCK_MODE` không phải `true`, bản demo từ chối khởi động; không có khóa nào trong client bundle.
- **Đầu ra:** project skeleton và hướng dẫn chạy ngắn.

### Buổi 2: Viết schema message và validator

- Cài WebSocket server `ws`; triển khai kiểm tra envelope, loại message, kích thước frame và ngôn ngữ.
- **Kiểm thử hoàn tất:** message hợp lệ được nhận; JSON hỏng, thiếu trường, sai cặp ngôn ngữ và chunk quá cỡ trả đúng mã lỗi.
- **Đầu ra:** schema/validator tương ứng `PROTOCOL.md`.

### Buổi 3: Tạo fixture hội thoại Việt–Anh

- Tạo tối thiểu 10 câu chuẩn mỗi chiều; mỗi câu có 3–10 chunk giả, transcript chuẩn, bản dịch chuẩn, chunk size metadata.
- **Kiểm thử hoàn tất:** validator fixture xác nhận đủ câu hai chiều, chỉ số liên tiếp, payload 8–64 KiB và mọi tham chiếu đều khớp.
- **Đầu ra:** fixture JSON/metadata, không có audio người thật.

## Tuần 2 — WebSocket và giao diện hội thoại

### Buổi 4: Dựng giao diện một trang

- Tạo chọn chiều Việt → Anh/Anh → Việt, chọn fixture, chọn kích thước chunk, nút bắt đầu/dừng và vùng hội thoại.
- **Kiểm thử hoàn tất:** layout dùng được ở độ rộng 360 px và desktop; ban đầu hiển thị rõ trạng thái chưa kết nối.
- **Đầu ra:** trang demo tĩnh chưa xử lý phiên.

### Buổi 5: Kết nối client/server và quản lý phiên

- Thêm `session.start`, `session.ready`, `session.stop`, ping/pong và hiển thị trạng thái kết nối.
- **Kiểm thử hoàn tất:** bắt đầu/dừng 10 phiên liên tục; mỗi phiên nhận sessionId mới, UI cập nhật trạng thái đúng và không giữ dữ liệu phiên trước.
- **Đầu ra:** luồng phiên WebSocket cơ bản.

### Buổi 6: Gửi fixture thành audio chunk giả

- Chia payload fixture theo lựa chọn chunk size; gửi `audio.chunk` tuần tự với backpressure và giới hạn 20 in-flight.
- **Kiểm thử hoàn tất:** server nhận toàn bộ chunk đúng thứ tự ở cả hai hướng; thử gửi quá nhanh phải kích hoạt `RATE_LIMITED` rồi client tiếp tục sau retryAfter.
- **Đầu ra:** bộ phát chunk mô phỏng và log số byte.

## Tuần 3 — Pipeline mô phỏng và độ bền

### Buổi 7: Mô phỏng ASR theo fixture

- Tra transcript theo sampleId/chunkIndex; phát `asr.result` sau delay cấu hình.
- **Kiểm thử hoàn tất:** 30 chunk có text khớp fixture 100%; chỉnh delay môi trường làm thay đổi `stageMs` tương ứng.
- **Đầu ra:** bước ASR giả và kiểm thử fixture.

### Buổi 8: Bổ sung dịch và TTS giả

- Thêm translation result, payload TTS giả và event metrics; bảo đảm ghép đúng chunkId.
- **Kiểm thử hoàn tất:** 30 chunk hoàn tất đủ 3 bước đúng thứ tự; 100% bản dịch khớp fixture; payload TTS không phát ra âm thanh.
- **Đầu ra:** pipeline đầy đủ, độ trễ đo bằng monotonic clock phía server.

### Buổi 9: Lỗi, timeout và khôi phục

- Thêm lỗi fixture thiếu, chunk sai thứ tự, pipeline timeout, ngắt mạng; UI giữ kết quả chunk đã xong và cho chạy lại fixture bằng phiên mới.
- **Kiểm thử hoàn tất:** mô phỏng 5 loại lỗi; không có chunk bị treo quá 2 giây; kết quả cũ không lẫn vào phiên mới.
- **Đầu ra:** xử lý lỗi và hướng dẫn tái hiện lỗi.

## Tuần 4 — Đo lường, phân tích và hoàn thiện báo cáo

### Buổi 10: Thu số đo theo kích thước chunk

- Chạy 3 lượt, mỗi lượt ít nhất 30 chunk/cấu hình với chunk size 8, 16, 32 và 64 KiB; tổng tối thiểu 360 mẫu. Giữ fixture, delay mô phỏng, máy và trình duyệt cố định.
- **Kiểm thử hoàn tất:** CSV có đủ tối thiểu 360 mẫu, không thiếu metric theo stage; ba lượt cùng cấu hình được lưu riêng để so sánh độ lặp lại.
- **Đầu ra:** raw CSV và mô tả cấu hình chạy.

### Buổi 11: Phân tích latency và độ chính xác

- Tính min/mean/p50/p95/max cho ASR, dịch, TTS, truyền và đầu-cuối; tính tỷ lệ khớp transcript/dịch với câu chuẩn theo từng cấu hình chunk.
- **Kiểm thử hoàn tất:** tính tay đối chiếu 5 dòng CSV; tổng số mẫu khớp báo cáo; p95 đầu-cuối được so với mục tiêu 2.000 ms.
- **Đầu ra:** bảng và biểu đồ kích thước chunk so với latency/độ chính xác.

### Buổi 12: Demo, kiểm tra nghiệm thu và chốt báo cáo

- Chạy checklist 5 chức năng trong `SPEC.md`; ghi cấu hình, kết quả, giới hạn mô phỏng và bài học.
- **Kiểm thử hoàn tất:** có thể chạy demo từ hướng dẫn trên máy cá nhân; 5 chức năng đều có bằng chứng kiểm tra; báo cáo phân biệt rõ delay mô phỏng với latency thực của AI.
- **Đầu ra:** bản demo đóng băng, checklist nghiệm thu và mục kết luận/giới hạn báo cáo.

## Kế hoạch đo cho trọng tâm báo cáo

### Câu hỏi nghiên cứu

Kích thước chunk giả lập ảnh hưởng thế nào đến độ trễ truyền và độ trễ đầu-cuối; với fixture deterministic, tỷ lệ khớp nhận dạng/dịch có thay đổi theo kích thước chunk không?

### Biến và phương pháp

- Biến độc lập: kích thước payload 8, 16, 32, 64 KiB.
- Biến đo: thời gian gửi/nhận chunk, ASR giả, dịch giả, TTS giả, pipeline server, round-trip đầu-cuối; tỷ lệ chunk hoàn tất/lỗi; tỷ lệ khớp chính xác transcript và bản dịch với fixture chuẩn.
- Kiểm soát: cùng máy, trình duyệt, server, bộ fixture, hướng ngôn ngữ, số lượng chunk và delay cấu hình; `MOCK_MODE=true`.
- Tối thiểu 30 chunk mỗi cấu hình; chạy từng cấu hình 3 lần, tổng tối thiểu 360 quan sát.
- Báo p50/p95 và min/max ngoài trung bình để thể hiện biến động. Báo riêng truyền và delay pipeline, không gộp nhầm delay giả thành thời gian AI thực.

### Bảng ghi đề xuất

| Run | Chunk KiB | Hướng | Chunk # | Bytes | Send→ack ms | ASR ms | Dịch ms | TTS ms | Server pipeline ms | E2E ms | Transcript khớp | Dịch khớp | Trạng thái |
|---:|---:|---|---:|---:|---:|---:|---:|---:|---:|---:|---|---|---|

### Cách diễn giải

- Trong mô phỏng, độ chính xác dự kiến không đổi theo chunk size vì kết quả được tra từ fixture; đây là đối chứng để kiểm tra tính đúng đắn, không phải kết luận về chất lượng ASR/dịch thực.
- Chunk lớn có thể giảm số message/overhead nhưng làm tăng thời gian chờ đủ dữ liệu; với payload giả, chỉ kết luận về overhead và latency của demo.
- So sánh p95 E2E với ngưỡng 2.000 ms. Nếu vượt ngưỡng, xác định thành phần chiếm thời gian qua latency theo stage.
- Ghi môi trường và cấu hình delay cùng mọi bảng/biểu đồ để kết quả lặp lại được.



