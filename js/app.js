/* SendIt â€” peer-to-peer file transfer.
   Files go directly between browsers (WebRTC via PeerJS).
   Nothing is stored on any server. A free PeerJS cloud broker only
   helps the two devices find each other. */

const $ = (sel, el = document) => el.querySelector(sel);
const CHUNK = 64 * 1024; // 64 KB per message

const state = {
  mode: 'home',       // home | send | receive
  files: [],          // File objects (sender)
  peer: null,
  conn: null,
  code: '',
  received: [],       // receiver: {name, size, blob, done}
};

/* ----------------------------- helpers ----------------------------- */

function el(tag, cls, html) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (html != null) e.innerHTML = html;
  return e;
}
function toast(msg, type = '') {
  const wrap = $('#toast-wrap');
  const t = el('div', 'toast ' + type, msg);
  wrap.appendChild(t);
  setTimeout(() => t.remove(), 3500);
}
function fmtSize(bytes) {
  if (bytes < 1024) return bytes + ' B';
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
  if (bytes < 1024 * 1024 * 1024) return (bytes / 1024 / 1024).toFixed(1) + ' MB';
  return (bytes / 1024 / 1024 / 1024).toFixed(2) + ' GB';
}
function randCode() {
  return Math.random().toString(36).slice(2, 6).toUpperCase() +
         Math.random().toString(36).slice(2, 6).toUpperCase();
}
function shareLink(code) {
  return location.origin + location.pathname + '#receive=' + code;
}

/* ----------------------------- render ----------------------------- */

const view = $('#view-home');

function renderHome() {
  view.innerHTML = '';
  view.appendChild(el('div', 'hero', `
    <h1>Send files of <span>any size</span>, instantly.</h1>
    <p>No signup. No size limit. No upload to a server â€” your files go
       straight from your device to the other person's, privately.</p>
    <div class="badges">
      <span class="badge">Free forever</span>
      <span class="badge">No signup</span>
      <span class="badge">No size limit</span>
      <span class="badge">Private Â· P2P</span>
    </div>
  `));

  const card = el('div', 'card');
  card.innerHTML = `
    <div class="drop" id="drop" tabindex="0">
      <span class="big">ðŸ“¤</span>
      <strong>Drop files here</strong> or click to choose
      <div style="font-size:11px;color:var(--dim);margin-top:6px">Works on phones &amp; laptops Â· any file type</div>
    </div>
    <input type="file" id="fileinput" multiple hidden />
    <div class="file-list" id="filelist"></div>
    <div style="margin-top:16px;display:flex;gap:10px;flex-wrap:wrap;align-items:center">
      <button class="btn ghost" id="receive-btn">I'm receiving a file</button>
    </div>
  `;
  view.appendChild(card);

  const how = el('div', 'how');
  how.innerHTML = `
    <div class="step"><div class="n">1</div><h4>Drop your files</h4><p>Add anything â€” photos, videos, documents, even a 5 GB folder's worth.</p></div>
    <div class="step"><div class="n">2</div><h4>Share the link</h4><p>You get a code and link. Send it on WhatsApp, SMS, anywhere.</p></div>
    <div class="step"><div class="n">3</div><h4>They download</h4><p>The other person opens the link and the files arrive directly on their device.</p></div>
  `;
  view.appendChild(how);

  const foot = el('footer');
  foot.innerHTML = `Made by <a href="https://github.com/sadaqahmed" target="_blank">Sadaq Ahmed</a> Â· Files never touch a server Â· <a href="https://github.com/sadaqahmed/sendit" target="_blank">Source on GitHub</a>`;
  view.appendChild(foot);

  const drop = $('#drop');
  const input = $('#fileinput');
  drop.addEventListener('click', () => input.click());
  drop.addEventListener('dragover', e => { e.preventDefault(); drop.classList.add('over'); });
  drop.addEventListener('dragleave', () => drop.classList.remove('over'));
  drop.addEventListener('drop', e => {
    e.preventDefault(); drop.classList.remove('over');
    addFiles(e.dataTransfer.files);
  });
  input.addEventListener('change', () => addFiles(input.files));
  $('#receive-btn').addEventListener('click', () => {
    location.hash = 'receive';
  });
}

function renderFileList() {
  const list = $('#filelist');
  if (!list) return;
  list.innerHTML = '';
  state.files.forEach((f, i) => {
    const row = el('div', 'file-row');
    row.innerHTML = `
      <span style="font-size:22px">ðŸ“„</span>
      <span class="name" title="${f.name}">${f.name}</span>
      <span class="size">${fmtSize(f.size)}</span>
      <button class="x" data-i="${i}" title="Remove">Ã—</button>`;
    list.appendChild(row);
  });
  list.querySelectorAll('.x').forEach(b => {
    b.addEventListener('click', () => {
      state.files.splice(+b.dataset.i, 1);
      renderFileList();
    });
  });
  if (state.files.length) showStartSend();
}

function showStartSend() {
  let btn = $('#start-send');
  if (!btn) {
    btn = el('button', 'btn primary block', 'Create share link');
    btn.id = 'start-send';
    btn.style.marginTop = '14px';
    btn.addEventListener('click', startSending);
    $('#filelist').after(btn);
  }
  btn.textContent = `Create share link (${state.files.length} file${state.files.length > 1 ? 's' : ''})`;
}

function addFiles(fileList) {
  for (const f of fileList) state.files.push(f);
  renderFileList();
}

/* ----------------------------- SENDER ----------------------------- */

function startSending() {
  if (!state.files.length) return;
  state.code = randCode();
  state.mode = 'send';

  view.innerHTML = '';
  const card = el('div', 'card');
  card.innerHTML = `
    <div class="waiting">
      <div class="spinner" id="spin"></div>
      <h3 style="margin:6px 0 0">Share this link</h3>
      <p style="color:var(--muted);margin:4px 0 14px">Send it to the person receiving your files.</p>
      <div class="code" id="code">${state.code}</div>
      <div class="share-box" style="width:100%">
        <label>Or copy this link</label>
        <div class="link-row">
          <input id="link" readonly value="${shareLink(state.code)}" />
          <button class="btn primary" id="copy">Copy</button>
        </div>
      </div>
      <div class="file-list" id="filelist"></div>
      <div id="transfer"></div>
      <button class="btn ghost" id="cancel" style="margin-top:12px">Cancel</button>
    </div>
  `;
  view.appendChild(card);
  renderFileListInline();
  $('#copy').addEventListener('click', () => {
    navigator.clipboard.writeText($('#link').value);
    toast('Link copied', 'ok');
  });
  $('#cancel').addEventListener('click', () => { cleanup(); renderHome(); });

  initPeer(state.code, true);
}

function renderFileListInline() {
  const list = $('#filelist');
  if (!list) return;
  list.innerHTML = '';
  state.files.forEach(f => {
    list.appendChild(el('div', 'file-row', `
      <span style="font-size:18px">ðŸ“„</span>
      <span class="name" title="${f.name}">${f.name}</span>
      <span class="size">${fmtSize(f.size)}</span>`));
  });
}

/* ----------------------------- RECEIVER ----------------------------- */

function renderReceive(prefill = '') {
  state.mode = 'receive';
  view.innerHTML = '';
  view.appendChild(el('div', 'hero', `
    <h1>Receive a file</h1>
    <p>Enter the code the sender gave you, or just open their link.</p>
  `));
  const card = el('div', 'card');
  card.innerHTML = `
    <div class="field">
      <label>6-character code</label>
      <input id="code-in" maxlength="8" placeholder="e.g. AB12CD" value="${prefill}" style="text-transform:uppercase;letter-spacing:4px;font-size:18px;font-weight:700;text-align:center" />
    </div>
    <button class="btn primary block" id="connect" style="margin-top:14px">Connect &amp; download</button>
    <div id="receive-status" style="margin-top:18px"></div>
  `;
  view.appendChild(card);
  const foot = el('footer');
  foot.innerHTML = `<a href="#/">â† Back to send</a>`;
  view.appendChild(foot);

  $('#connect').addEventListener('click', () => {
    const code = $('#code-in').value.trim().toUpperCase();
    if (code.length < 4) { toast('Enter the full code', 'err'); return; }
    state.code = code;
    initPeer(code, false);
  });
  if (prefill) $('#connect').click();
}

function renderReceiveStatus() {
  const box = $('#receive-status');
  if (!box) return;
  box.innerHTML = `<div class="status"><div class="spinner"></div><p>Connectingâ€¦</p></div>`;
}

/* ----------------------------- PEER / TRANSFER ----------------------------- */

function initPeer(code, isSender) {
  try {
    state.peer = new Peer('sendit-' + code, { debug: 1 });
  } catch (e) {
    toast('Could not start connection engine', 'err');
    return;
  }

  state.peer.on('open', () => {
    if (isSender) {
      $('#spin')?.remove();
    } else {
      // receiver: connect to sender
      state.conn = state.peer.connect('sendit-' + code, { reliable: true });
      wireConn(state.conn, false);
    }
  });

  state.peer.on('connection', conn => {
    state.conn = conn;
    wireConn(conn, true);
  });

  state.peer.on('error', err => {
    console.warn(err);
    if (err.type === 'unavailable-id' || err.type === 'peer-unavailable') {
      toast('No sender found with that code. Check it and try again.', 'err');
    } else {
      toast('Connection error: ' + (err.type || err.message), 'err');
    }
  });
}

function wireConn(conn, isSender) {
  conn.on('open', () => {
    if (isSender) {
      showTransferUI();
      sendMeta(conn);
    } else {
      const box = $('#receive-status');
      if (box) box.innerHTML = `<div class="status"><div class="big">âœ…</div><p>Connected â€” receivingâ€¦</p></div>`;
    }
  });

  let fileIndex = 0;
  let offset = 0;
  let receivingBlob = null;

  conn.on('data', data => {
    if (isSender) {
      // acks from receiver
      if (data && data.type === 'ready') sendNextChunk(conn);
      if (data && data.type === 'next') { fileIndex++; offset = 0; sendNextChunk(conn); }
      return;
    }
    // receiver
    if (data.type === 'meta') {
      state.received = data.files.map(f => ({ ...f, chunks: [], done: false }));
      renderReceiveFiles();
      conn.send({ type: 'ready' });
    } else if (data.type === 'chunk') {
      const f = state.received[data.fileIndex];
      if (f) {
        f.chunks.push(data.data);
        f.received = (f.received || 0) + data.data.byteLength;
        updateReceiveProgress(f);
      }
    } else if (data.type === 'fileDone') {
      const f = state.received[data.fileIndex];
      if (f) { f.done = true; triggerDownload(f); }
      conn.send({ type: 'next' });
    } else if (data.type === 'allDone') {
      const box = $('#receive-status');
      if (box) box.innerHTML = `<div class="status"><div class="big">ðŸŽ‰</div><h3>All files received!</h3><p>Check your downloads.</p><button class="btn primary" onclick="location.hash=''">Send your own files</button></div>`;
      cleanup();
    }
  });

  conn.on('close', () => toast('Connection closed', 'err'));
  conn.on('error', err => toast('Transfer error', 'err'));
}

/* ---- sender send logic ---- */
let sendState = null;

function showTransferUI() {
  const t = $('#transfer');
  if (!t) return;
  t.innerHTML = `
    <div class="status"><div class="big">ðŸ”—</div><h3>Connected!</h3><p>Sending filesâ€¦</p></div>
    <div class="progress"><span id="bar"></span></div>
    <div class="percent" id="pct">0%</div>
    <div id="now-sending" style="font-size:12px;color:var(--muted);margin-top:6px"></div>
  `;
}

function sendMeta(conn) {
  sendState = { files: state.files, index: 0, offset: 0, total: 0, sent: 0 };
  sendState.total = state.files.reduce((s, f) => s + f.size, 0);
  conn.send({
    type: 'meta',
    files: state.files.map(f => ({ name: f.name, size: f.size, type: f.type })),
  });
}

function sendNextChunk(conn) {
  if (!sendState) return;
  const { files } = sendState;

  if (sendState.index >= files.length) {
    conn.send({ type: 'allDone' });
    const t = $('#transfer');
    if (t) t.innerHTML = `<div class="status"><div class="big">ðŸŽ‰</div><h3>All files sent!</h3><button class="btn primary" onclick="location.hash=''">Done</button></div>`;
    cleanup();
    return;
  }

  const file = files[sendState.index];
  const start = sendState.offset;
  const end = Math.min(start + CHUNK, file.size);

  if (start >= file.size) {
    conn.send({ type: 'fileDone', fileIndex: sendState.index });
    return; // wait for 'next' ack
  }

  $('#now-sending').textContent = `Sending ${file.name}â€¦`;

  const reader = new FileReader();
  reader.onload = () => {
    try {
      conn.send({ type: 'chunk', fileIndex: sendState.index, data: reader.result });
      sendState.offset = end;
      sendState.sent += (end - start);
      updateSendProgress();
      sendNextChunk(conn);
    } catch (e) {
      toast('Send failed: ' + e.message, 'err');
    }
  };
  reader.onerror = () => toast('Error reading file', 'err');
  reader.readAsArrayBuffer(file.slice(start, end));
}

function updateSendProgress() {
  const pct = sendState ? Math.round((sendState.sent / sendState.total) * 100) : 0;
  const bar = $('#bar'); const p = $('#pct');
  if (bar) bar.style.width = pct + '%';
  if (p) p.textContent = `${fmtSize(sendState.sent)} of ${fmtSize(sendState.total)} Â· ${pct}%`;
}

/* ---- receiver render / download ---- */

function renderReceiveFiles() {
  let box = $('#receive-files');
  if (!box) {
    box = el('div', 'file-list');
    box.id = 'receive-files';
    $('#receive-status').after(box);
  }
  box.innerHTML = '';
  state.received.forEach((f, i) => {
    const row = el('div', 'file-row');
    row.id = 'rf-' + i;
    row.innerHTML = `
      <span style="font-size:18px">ðŸ“„</span>
      <span class="name">${f.name}</span>
      <span class="size" id="rs-${i}">0%</span>`;
    box.appendChild(row);
  });
}

function updateReceiveProgress(f) {
  const idx = state.received.indexOf(f);
  const el2 = document.getElementById('rs-' + idx);
  if (el2) el2.textContent = Math.round((f.received / f.size) * 100) + '%';
}

function triggerDownload(f) {
  const blob = new Blob(f.chunks, { type: f.type || 'application/octet-stream' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = f.name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}

function cleanup() {
  if (state.conn) { try { state.conn.close(); } catch (e) {} }
  if (state.peer) { try { state.peer.destroy(); } catch (e) {} }
  state.conn = null; state.peer = null; sendState = null;
}

/* ----------------------------- router ----------------------------- */

function route() {
  cleanup();
  const hash = location.hash;
  if (hash.startsWith('#receive=')) {
    renderReceive(hash.slice('#receive='.length));
  } else if (hash === '#receive') {
    renderReceive();
  } else {
    state.files = [];
    renderHome();
  }
}

window.addEventListener('hashchange', route);
window.addEventListener('beforeunload', cleanup);
route();