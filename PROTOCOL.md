# PROTOCOL — Giao thức WebSocket

## 1. Kết nối và quy ước chung

- URL cục bộ mặc định: `ws://localhost:3000/ws`.
- Mỗi khung WebSocket chứa một JSON object UTF-8. Một frame tương ứng một message ứng dụng.
- Client gửi `protocolVersion: "1.0"` trong `session.start`; server từ chối phiên nếu phiên bản không hỗ trợ.
- Tất cả message có `type`, `messageId` (UUID), `sessionId` khi đã có phiên và `sentAt` (ISO-8601 UTC).
- `sessionId` do server cấp sau `session.ready`. `chunkId` duy nhất trong một phiên, dạng `${direction}:${sampleId}:${chunkIndex}`.
- Payload chỉ là dữ liệu mô phỏng. Không dùng microphone, không gửi âm thanh thật. Không được gửi `AI_API_KEY` qua WebSocket.
- Kích thước toàn message tối đa 96 KiB; `audio.chunk.dataB64` tối đa 64 KiB sau giải mã.

## 2. Khung message

```json
{
  "protocolVersion": "1.0",
  "type": "audio.chunk",
  "messageId": "uuid",
  "sessionId": "server-session-id",
  "sentAt": "2026-12-15T10:00:00.000Z",
  "payload": {}
}
```

Các trường `sessionId` có thể vắng mặt trước `session.ready`. Các trường không biết phải được bỏ qua nếu không ảnh hưởng an toàn; thiếu trường bắt buộc hoặc sai kiểu dữ liệu thì trả `error` với mã `INVALID_MESSAGE`.

## 3. Các loại message

### Client → server

| type | Payload | Ý nghĩa |
|---|---|---|
| `session.start` | `{ "protocolVersion":"1.0", "sourceLang":"vi-VN", "targetLang":"en-US", "mock":true, "config":{"chunkBytes":16384} }` | Bắt đầu phiên; chỉ cho phép cặp `vi-VN`/`en-US` theo một trong hai hướng. |
| `audio.chunk` | `{ "chunkId":"vi-en:demo-01:0", "direction":"vi-en", "sampleId":"demo-01", "chunkIndex":0, "durationMs":400, "codec":"mock-pcm16", "dataB64":"..." }` | Gửi một chunk giả. `dataB64` có thể được thay bằng `fixtureRef` trong fixture cục bộ. |
| `audio.end` | `{ "sampleId":"demo-01", "lastChunkIndex":9 }` | Báo hết chunk trong một câu/fixture. |
| `session.ping` | `{ "nonce":"..." }` | Ping ứng dụng nếu chưa có ping/pong WebSocket transport. |
| `session.stop` | `{ "reason":"user_stop" }` | Kết thúc phiên có trật tự. |

### Server → client

| type | Payload | Ý nghĩa |
|---|---|---|
| `session.ready` | `{ "sessionId":"...", "mock":true, "limits":{"maxChunkBytes":65536,"maxInFlight":20} }` | Phiên đã sẵn sàng. |
| `chunk.accepted` | `{ "chunkId":"...", "chunkIndex":0, "receivedAt":"..." }` | Chunk đã được kiểm tra và xếp hàng. |
| `asr.result` | `{ "chunkId":"...", "text":"Chào buổi sáng.", "stageMs":150, "final":true }` | Transcript giả chuẩn. |
| `translation.result` | `{ "chunkId":"...", "text":"Good morning.", "stageMs":100, "final":true }` | Bản dịch giả chuẩn. |
| `tts.chunk` | `{ "chunkId":"...", "audioChunkIndex":0, "codec":"mock-pcm16", "durationMs":400, "dataB64":"...", "stageMs":200, "final":true }` | Payload phản hồi giả; client chỉ biểu diễn tiến trình/kích thước, không phát âm thanh. |
| `metrics.chunk` | `{ "chunkId":"...", "bytes":16384, "asrMs":150, "translationMs":100, "ttsMs":200, "serverPipelineMs":450 }` | Thời gian server đo bằng monotonic clock. |
| `session.pong` | `{ "nonce":"..." }` | Phản hồi ping ứng dụng. |
| `session.closed` | `{ "reason":"user_stop" }` | Phiên đã đóng sạch. |
| `error` | `{ "code":"INVALID_MESSAGE", "message":"...", "retryable":false, "relatedMessageId":"..." }` | Lỗi giao thức hoặc pipeline. |

## 4. Thứ tự và tính hai chiều

- Mỗi hướng có `chunkIndex` tăng liên tiếp từ 0 trong một `sampleId`.
- Cho phép các chunk khác hướng cùng tồn tại trong phiên; thứ tự xử lý được bảo toàn trong từng hướng.
- Server trả các event cho một chunk theo thứ tự: `chunk.accepted` → `asr.result` → `translation.result` → `tts.chunk` → `metrics.chunk`.
- Client ghép kết quả bằng `chunkId`, không dựa vào thứ tự đến giữa hai hướng.
- Chunk lặp: nếu cùng `chunkId` và cùng checksum thì trả lại `chunk.accepted` với `duplicate:true`, không chạy pipeline lần nữa. Cùng `chunkId` nhưng khác checksum trả `DUPLICATE_CONFLICT`.

## 5. Lỗi và xử lý

| Mã lỗi | Khi nào | Hành vi client/server |
|---|---|---|
| `INVALID_MESSAGE` | JSON hỏng, thiếu trường, sai schema | Trả lỗi không retry; bỏ message lỗi, giữ phiên nếu vẫn đọc được frame tiếp. |
| `UNSUPPORTED_VERSION` | protocolVersion không hỗ trợ | Trả lỗi rồi đóng mã WebSocket 1002. |
| `INVALID_LANGUAGE_PAIR` | Cặp ngôn ngữ ngoài vi/en | Trả lỗi không retry; không tạo phiên. |
| `CHUNK_TOO_LARGE` | Chunk >64 KiB hoặc message >96 KiB | Trả lỗi không retry cho chunk đó. |
| `CHUNK_OUT_OF_ORDER` | Nhảy chỉ số trong cùng hướng/sample | Trả lỗi có `expectedChunkIndex`; client gửi lại chunk còn thiếu hoặc hủy fixture. |
| `DUPLICATE_CONFLICT` | ID trùng nhưng dữ liệu khác | Không ghi đè chunk đã nhận; client cấp chunkId mới sau khi hủy đoạn hiện tại. |
| `RATE_LIMITED` | Hơn 20 chunk đang chờ | Trả `retryable:true`, `retryAfterMs:250`; client giảm tốc độ gửi. |
| `FIXTURE_NOT_FOUND` | sampleId/chunk không có trong bộ dữ liệu giả | Trả lỗi không retry; UI đánh dấu chunk lỗi và tiếp tục chunk khác. |
| `PIPELINE_TIMEOUT` | Bước giả lập vượt timeout | Đánh dấu chunk lỗi; không chặn các chunk khác. |
| `INTERNAL_ERROR` | Lỗi ngoài dự kiến | Trả lỗi chung, không gửi stack trace; ghi chi tiết ở log server cục bộ. |

## 6. Timeout, ping và đóng kết nối

- WebSocket handshake: client timeout sau 5 giây.
- `session.start` → `session.ready`: 2 giây; quá hạn thì client đóng phiên và báo lỗi kết nối.
- Mỗi bước ASR, dịch, TTS: timeout riêng 1.000 ms, bao gồm độ trễ giả lập.
- Tổng thời gian một chunk từ server nhận đến `metrics.chunk`: timeout 1.500 ms.
- Client gửi ping transport mỗi 10 giây; nếu không có pong sau 5 giây thì đánh dấu mất kết nối. Hai lần thất bại liên tiếp đóng socket.
- Khi mất kết nối, client không tự phát lại chunk đang xử lý. UI cung cấp nút nối lại và gửi lại fixture từ đầu bằng `sessionId` mới.
- `session.stop` kết thúc sau khi xử lý xong hàng đợi hiện tại hoặc tối đa 2 giây; sau đó server phát `session.closed` và đóng socket sạch mã 1000.
- Client không retry tự động quá 3 lần cho handshake, với backoff 250/500/1.000 ms.

## 7. Đo thời gian

- Client ghi `performance.now()` lúc bắt đầu gửi chunk và lúc nhận `metrics.chunk`; hiệu số là round-trip ứng dụng/đầu-cuối quan sát từ trình duyệt.
- Server dùng `process.hrtime.bigint()` để đo từng công đoạn và pipeline tổng.
- `sentAt` phục vụ log/tương quan, không dùng trừ timestamp client với server vì đồng hồ có thể lệch.


