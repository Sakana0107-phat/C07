import http from 'node:http';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { randomUUID } from 'node:crypto';
import { performance } from 'node:perf_hooks';
import { WebSocketServer, WebSocket } from 'ws';

try { process.loadEnvFile(); } catch (error) { if (error.code !== 'ENOENT') throw error; }
const root = path.dirname(fileURLToPath(import.meta.url));
const port = Number(process.env.PORT || 3000);
const host = process.env.HOST || '127.0.0.1';
const mockMode = process.env.MOCK_MODE ?? 'true';
const delays = {
  asr: Number(process.env.MOCK_ASR_DELAY_MS || 150),
  translation: Number(process.env.MOCK_TRANSLATION_DELAY_MS || 100),
  tts: Number(process.env.MOCK_TTS_DELAY_MS || 200)
};
const maxMessageBytes = 96 * 1024;
const maxChunkBytes = 64 * 1024;
const maxInFlight = 20;
const fixtures = JSON.parse(await readFile(path.join(root, 'fixtures.json'), 'utf8'));
const mime = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8' };

if (mockMode !== 'true') {
  throw new Error('Bản demo chỉ chạy với MOCK_MODE=true.');
}

const server = http.createServer(async (req, res) => {
  const pathname = new URL(req.url, 'http://localhost').pathname;
  const publicRoot = path.resolve(root, 'public');
  let target;
  if (pathname === '/fixtures.json') target = path.join(root, 'fixtures.json');
  else {
    let decoded;
    try { decoded = decodeURIComponent(pathname); } catch { res.writeHead(400).end('Bad request'); return; }
    target = path.resolve(publicRoot, decoded === '/' ? 'index.html' : decoded.replace(/^\/+/, ''));
    if (target !== publicRoot && !target.startsWith(publicRoot + path.sep)) { res.writeHead(403).end('Forbidden'); return; }
  }
  try {
    const body = target === path.join(root, 'fixtures.json') ? await readFile(target) : await readFile(target);
    res.writeHead(200, { 'Content-Type': mime[path.extname(target)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
    res.end(body);
  } catch {
    res.writeHead(404).end('Not found');
  }
});

const wss = new WebSocketServer({ noServer: true, maxPayload: maxMessageBytes, perMessageDeflate: false });
server.on('upgrade', (req, socket, head) => {
  if (new URL(req.url, 'http://localhost').pathname !== '/ws') { socket.destroy(); return; }
  wss.handleUpgrade(req, socket, head, ws => wss.emit('connection', ws, req));
});

function send(ws, type, sessionId, payload = {}) {
  if (ws.readyState !== WebSocket.OPEN) return;
  ws.send(JSON.stringify({ protocolVersion: '1.0', type, messageId: randomUUID(), ...(sessionId ? { sessionId } : {}), sentAt: new Date().toISOString(), payload }));
}
function error(ws, sessionId, code, message, retryable = false, extra = {}) {
  send(ws, 'error', sessionId, { code, message, retryable, ...extra });
}
function delay(ms) { return new Promise(resolve => setTimeout(resolve, ms)); }
function elapsed(start) { return Math.round((performance.now() - start) * 100) / 100; }

wss.on('connection', ws => {
  let sessionId = null;
  let direction = null;
  let queue = Promise.resolve();
  let inFlight = 0;
  const received = new Map();
  const closed = new Set();

  ws.on('message', raw => {
    let message;
    try { message = JSON.parse(raw.toString()); }
    catch { error(ws, sessionId, 'INVALID_MESSAGE', 'Message phải là JSON hợp lệ.'); return; }
    if (!message || typeof message.type !== 'string' || !message.payload || typeof message.payload !== 'object') {
      error(ws, sessionId, 'INVALID_MESSAGE', 'Thiếu type hoặc payload.'); return;
    }

    if (message.type === 'session.start') {
      const { protocolVersion, sourceLang, targetLang, mock } = message.payload;
      if (protocolVersion !== '1.0') { error(ws, null, 'UNSUPPORTED_VERSION', 'Chỉ hỗ trợ protocol 1.0.'); ws.close(1002); return; }
      if (mock !== true || ![['vi-VN', 'en-US'], ['en-US', 'vi-VN']].some(pair => pair[0] === sourceLang && pair[1] === targetLang)) {
        error(ws, null, 'INVALID_LANGUAGE_PAIR', 'Chỉ hỗ trợ mô phỏng Việt ↔ Anh.'); return;
      }
      sessionId = randomUUID();
      direction = sourceLang === 'vi-VN' ? 'vi-en' : 'en-vi';
      send(ws, 'session.ready', sessionId, { mock: true, direction, limits: { maxChunkBytes, maxInFlight } });
      return;
    }
    if (message.type === 'session.ping') { send(ws, 'session.pong', sessionId, { nonce: message.payload.nonce }); return; }
    if (message.type === 'session.stop') {
      if (sessionId) { closed.add(sessionId); send(ws, 'session.closed', sessionId, { reason: 'user_stop' }); }
      ws.close(1000, 'session stopped'); return;
    }
    if (message.type !== 'audio.chunk' || !sessionId) { error(ws, sessionId, 'INVALID_MESSAGE', 'Cần mở phiên trước khi gửi chunk.'); return; }

    const p = message.payload;
    if (p.direction !== direction || typeof p.sampleId !== 'string' || !Number.isInteger(p.chunkIndex) || p.chunkIndex < 0 || typeof p.dataB64 !== 'string') {
      error(ws, sessionId, 'INVALID_MESSAGE', 'Metadata chunk không hợp lệ.', false, { relatedMessageId: message.messageId }); return;
    }
    const key = `${p.sampleId}:${p.chunkIndex}`;
    const bytes = Buffer.from(p.dataB64, 'base64').byteLength;
    if (bytes > maxChunkBytes || bytes === 0) { error(ws, sessionId, 'CHUNK_TOO_LARGE', 'Payload chunk phải từ 1 đến 65536 byte.'); return; }
    const sample = fixtures[direction]?.find(item => item.id === p.sampleId);
    const fixtureChunk = sample?.chunks[p.chunkIndex];
    if (!fixtureChunk) { error(ws, sessionId, 'FIXTURE_NOT_FOUND', 'Không tìm thấy chunk trong fixture.'); return; }
    if (received.has(key)) {
      if (received.get(key) === p.dataB64) send(ws, 'chunk.accepted', sessionId, { chunkId: p.chunkId, chunkIndex: p.chunkIndex, duplicate: true });
      else error(ws, sessionId, 'DUPLICATE_CONFLICT', 'Chunk ID đã được nhận với payload khác.');
      return;
    }
    if (inFlight >= maxInFlight) { error(ws, sessionId, 'RATE_LIMITED', 'Hàng đợi đang đầy.', true, { retryAfterMs: 250 }); return; }
    received.set(key, p.dataB64);
    inFlight++;
    const sid = sessionId;
    queue = queue.then(async () => {
      try {
        if (closed.has(sid)) return;
        send(ws, 'chunk.accepted', sid, { chunkId: p.chunkId, chunkIndex: p.chunkIndex, receivedAt: new Date().toISOString(), bytes });
        const pipelineStart = performance.now();
        const asrStart = performance.now(); await delay(delays.asr);
        send(ws, 'asr.result', sid, { chunkId: p.chunkId, text: fixtureChunk.sourceText, stageMs: elapsed(asrStart), final: true });
        const translationStart = performance.now(); await delay(delays.translation);
        send(ws, 'translation.result', sid, { chunkId: p.chunkId, text: fixtureChunk.translatedText, stageMs: elapsed(translationStart), final: true });
        const ttsStart = performance.now(); await delay(delays.tts);
        send(ws, 'tts.chunk', sid, { chunkId: p.chunkId, audioChunkIndex: 0, codec: 'mock-pcm16', durationMs: 400, dataB64: Buffer.alloc(1024).toString('base64'), stageMs: elapsed(ttsStart), final: true });
        send(ws, 'metrics.chunk', sid, { chunkId: p.chunkId, bytes, asrMs: delays.asr, translationMs: delays.translation, ttsMs: delays.tts, serverPipelineMs: elapsed(pipelineStart) });
      } catch {
        error(ws, sid, 'INTERNAL_ERROR', 'Pipeline mô phỏng gặp lỗi.');
      } finally { inFlight--; }
    });
  });
});

server.listen(port, host, () => console.log(`Mock speech translator ready at http://localhost:${port}`));


