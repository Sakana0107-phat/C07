const $ = selector => document.querySelector(selector);
const direction = $('#direction');
const sample = $('#sample');
const sizeControl = $('#chunk-size');
const conversation = $('#conversation');
const metrics = [];
let fixtures = {};
let socket = null;
let sessionId = null;
let startedAt = new Map();
let counts = { done: 0, total: 0 };

function send(type, payload) {
  if (socket?.readyState === WebSocket.OPEN) socket.send(JSON.stringify({ protocolVersion: '1.0', type, messageId: crypto.randomUUID(), sessionId, sentAt: new Date().toISOString(), payload }));
}
function setStatus(text, connected) {
  const node = $('#status'); node.className = `status ${connected ? 'connected' : 'disconnected'}`; node.innerHTML = `<i></i> ${text}`;
  $('#start').disabled = connected; $('#stop').disabled = !connected;
}
function fillSamples() {
  const list = fixtures[direction.value] || [];
  sample.innerHTML = list.map(item => `<option value="${item.id}">${item.title}</option>`).join('');
}
direction.addEventListener('change', fillSamples);
sizeControl.addEventListener('input', () => { $('#chunk-output').value = `${sizeControl.value} KiB`; $('#payload').textContent = `${sizeControl.value} KiB`; });

function makeBase64(byteCount) {
  const bytes = new Uint8Array(byteCount);
  let binary = '';
  for (let start = 0; start < bytes.length; start += 8192) binary += String.fromCharCode(...bytes.subarray(start, start + 8192));
  return btoa(binary);
}
function addChunkCard(index, total, directionLabel) {
  conversation.classList.remove('empty');
  const card = document.createElement('article'); card.className = 'chunk'; card.id = `chunk-${index}`;
  card.innerHTML = `<div class="chunk-top"><span>CHUNK ${String(index + 1).padStart(2, '0')} / ${total} · ${directionLabel}</span><span class="chunk-state">Đang gửi…</span></div><div class="chunk-text"><div><small>Nhận dạng giọng nói</small><p class="source">Đang chờ dữ liệu…</p></div><div><small>Bản dịch</small><p class="translated">Đang chờ dữ liệu…</p></div></div><div class="mock-wave" aria-label="Dữ liệu âm thanh giả lập">${Array.from({length:30},(_,i)=>`<i style="--h:${4+(i*7+index*3)%12}px"></i>`).join('')}</div>`;
  conversation.append(card); conversation.scrollTop = conversation.scrollHeight;
}
function receive(message) {
  const p = message.payload || {};
  if (message.type === 'session.ready') {
    sessionId = message.sessionId; setStatus('Đã kết nối', true); streamFixture();
  } else if (message.type === 'chunk.accepted') {
    const node = document.querySelector(`[data-chunk="${p.chunkId}"]`); if (node) node.querySelector('.chunk-state').textContent = 'Đang xử lý';
  } else if (message.type === 'asr.result') {
    const node = document.querySelector(`[data-chunk="${p.chunkId}"]`); if (node) node.querySelector('.source').textContent = p.text;
    $('#asr-latency').textContent = `${p.stageMs} ms`;
  } else if (message.type === 'translation.result') {
    const node = document.querySelector(`[data-chunk="${p.chunkId}"]`); if (node) node.querySelector('.translated').textContent = p.text;
    $('#translation-latency').textContent = `${p.stageMs} ms`;
  } else if (message.type === 'tts.chunk') {
    $('#tts-latency').textContent = `${p.stageMs} ms`;
  } else if (message.type === 'metrics.chunk') {
    const node = document.querySelector(`[data-chunk="${p.chunkId}"]`); if (node) node.querySelector('.chunk-state').textContent = 'Hoàn tất · TTS giả';
    const e2e = performance.now() - (startedAt.get(p.chunkId) || performance.now());
    $('#e2e').textContent = `${Math.round(e2e)} ms`; $('#processed').innerHTML = `${++counts.done} <small>/ ${counts.total}</small>`;
    metrics.push({ timestamp: new Date().toISOString(), sessionId, chunkId: p.chunkId, bytes: p.bytes, asrMs: p.asrMs, translationMs: p.translationMs, ttsMs: p.ttsMs, serverPipelineMs: p.serverPipelineMs, clientE2eMs: Math.round(e2e), status: 'ok' });
    $('#export').disabled = false;
  } else if (message.type === 'error') {
    const node = document.createElement('div'); node.className = 'chunk'; node.textContent = `Lỗi ${p.code}: ${p.message}`; conversation.append(node);
  } else if (message.type === 'session.closed') setStatus('Đã đóng phiên', false);
}
async function streamFixture() {
  const selected = (fixtures[direction.value] || []).find(item => item.id === sample.value);
  if (!selected) return;
  counts = { done: 0, total: selected.chunks.length };
  $('#processed').innerHTML = `0 <small>/ ${counts.total}</small>`;
  $('#payload').textContent = `${sizeControl.value} KiB`;
  $('#export').disabled = true;
  const label = direction.value === 'vi-en' ? 'VI → EN' : 'EN → VI';
  for (let i = 0; i < selected.chunks.length; i++) {
    if (socket?.readyState !== WebSocket.OPEN) break;
    const chunkId = `${direction.value}:${selected.id}:${i}`;
    addChunkCard(i, selected.chunks.length, label);
    const node = $(`#chunk-${i}`); node.dataset.chunk = chunkId;
    startedAt.set(chunkId, performance.now());
    send('audio.chunk', { chunkId, direction: direction.value, sampleId: selected.id, chunkIndex: i, durationMs: 400, codec: 'mock-pcm16', dataB64: makeBase64(Number(sizeControl.value) * 1024) });
    await new Promise(resolve => setTimeout(resolve, 60));
  }
}
$('#start').addEventListener('click', () => {
  conversation.innerHTML = ''; conversation.classList.remove('empty'); metrics.length = 0; startedAt.clear(); sessionId = null;
  setStatus('Đang kết nối…', false);
  socket = new WebSocket(`ws://${location.host}/ws`);
  socket.addEventListener('open', () => send('session.start', { protocolVersion: '1.0', sourceLang: direction.value === 'vi-en' ? 'vi-VN' : 'en-US', targetLang: direction.value === 'vi-en' ? 'en-US' : 'vi-VN', mock: true, config: { chunkBytes: Number(sizeControl.value) * 1024 } }));
  socket.addEventListener('message', event => { try { receive(JSON.parse(event.data)); } catch { /* Ignore malformed server frames in the demo UI. */ } });
  socket.addEventListener('close', () => setStatus('Đã ngắt kết nối', false));
  socket.addEventListener('error', () => setStatus('Lỗi kết nối', false));
});
$('#stop').addEventListener('click', () => send('session.stop', { reason: 'user_stop' }));
$('#clear').addEventListener('click', () => { conversation.innerHTML = '<div class="empty-state"><div class="empty-orb">✧</div><strong>Hội thoại đã xóa</strong><span>Bắt đầu phiên mới để gửi dữ liệu mô phỏng.</span></div>'; conversation.classList.add('empty'); metrics.length = 0; });
$('#export').addEventListener('click', () => {
  if (!metrics.length) return;
  const columns = ['timestamp','sessionId','chunkId','bytes','asrMs','translationMs','ttsMs','serverPipelineMs','clientE2eMs','status'];
  const csv = [columns.join(','), ...metrics.map(row => columns.map(key => JSON.stringify(row[key] ?? '')).join(','))].join('\r\n');
  const url = URL.createObjectURL(new Blob([csv], {type:'text/csv;charset=utf-8'}));
  const anchor = document.createElement('a'); anchor.href = url; anchor.download = 'bridge-metrics.csv'; anchor.click(); URL.revokeObjectURL(url);
});

fetch('/fixtures.json').then(response => response.json()).then(data => { fixtures = data; fillSamples(); }).catch(() => { setStatus('Không tải được fixture', false); });

