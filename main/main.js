'use strict';

const { app, BrowserWindow, ipcMain, shell, dialog } = require('electron');
const path = require('path');
const fs = require('fs');
const fsp = fs.promises;
const os = require('os');
const { spawn } = require('child_process');

const WORKSPACE_DIR = path.join(os.homedir(), 'CodleyProjects');

let mainWindow = null;
let previewWindow = null;
let runningProc = null;

// ---------- small JSON stores (settings + progress) ----------

function storePath(name) {
  return path.join(app.getPath('userData'), `${name}.json`);
}

function readStore(name) {
  try {
    return JSON.parse(fs.readFileSync(storePath(name), 'utf8'));
  } catch {
    return {};
  }
}

function writeStore(name, data) {
  fs.mkdirSync(app.getPath('userData'), { recursive: true });
  fs.writeFileSync(storePath(name), JSON.stringify(data, null, 2));
}

// ---------- workspace path safety ----------

function safePath(rel) {
  const abs = path.resolve(WORKSPACE_DIR, rel || '.');
  if (abs !== WORKSPACE_DIR && !abs.startsWith(WORKSPACE_DIR + path.sep)) {
    throw new Error('Path escapes the Codley workspace');
  }
  return abs;
}

async function listTree(dir, depth = 0) {
  if (depth > 8) return [];
  const entries = await fsp.readdir(dir, { withFileTypes: true });
  const out = [];
  for (const e of entries) {
    if (e.name.startsWith('.') || e.name === 'node_modules' || e.name === '__pycache__') continue;
    const abs = path.join(dir, e.name);
    const rel = path.relative(WORKSPACE_DIR, abs);
    if (e.isDirectory()) {
      out.push({ name: e.name, path: rel, type: 'dir', children: await listTree(abs, depth + 1) });
    } else {
      out.push({ name: e.name, path: rel, type: 'file' });
    }
  }
  out.sort((a, b) => (a.type === b.type ? a.name.localeCompare(b.name) : a.type === 'dir' ? -1 : 1));
  return out;
}

// ---------- code runner ----------

const RUN_TIMEOUT_MS = 20000;

function sendRun(channel, payload) {
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send(channel, payload);
  }
}

function killRunning() {
  if (runningProc) {
    try { runningProc.kill('SIGKILL'); } catch { /* already gone */ }
    runningProc = null;
  }
}

function spawnStreamed(cmd, args, opts, stdinText) {
  return new Promise((resolve) => {
    const started = Date.now();
    const proc = spawn(cmd, args, { ...opts, env: { ...process.env, PYTHONIOENCODING: 'utf8', ...(opts.env || {}) } });
    runningProc = proc;
    let killedByTimeout = false;
    const timer = setTimeout(() => {
      killedByTimeout = true;
      try { proc.kill('SIGKILL'); } catch { /* ignore */ }
    }, RUN_TIMEOUT_MS);

    let outBuf = '', errBuf = '';
    proc.stdout.on('data', (d) => { const t = d.toString(); outBuf += t; sendRun('run:output', { stream: 'stdout', text: t }); });
    proc.stderr.on('data', (d) => { const t = d.toString(); errBuf += t; sendRun('run:output', { stream: 'stderr', text: t }); });
    proc.on('error', (err) => {
      clearTimeout(timer);
      runningProc = null;
      resolve({ code: -1, error: err.message, stdout: outBuf, stderr: errBuf, durationMs: Date.now() - started, timedOut: false });
    });
    proc.on('close', (code) => {
      clearTimeout(timer);
      runningProc = null;
      resolve({ code, stdout: outBuf, stderr: errBuf, durationMs: Date.now() - started, timedOut: killedByTimeout });
    });

    if (proc.stdin) {
      if (stdinText) proc.stdin.write(stdinText.endsWith('\n') ? stdinText : stdinText + '\n');
      proc.stdin.end();
    }
  });
}

async function runFile(relFile, stdinText) {
  const abs = safePath(relFile);
  const cwd = path.dirname(abs);
  const ext = path.extname(abs).toLowerCase();
  const tmp = await fsp.mkdtemp(path.join(os.tmpdir(), 'codley-'));

  try {
    switch (ext) {
      case '.py':
        return await spawnStreamed('python3', ['-u', abs], { cwd }, stdinText);
      case '.js':
      case '.mjs':
        return await spawnStreamed(process.execPath, [abs], { cwd, env: { ELECTRON_RUN_AS_NODE: '1' } }, stdinText);
      case '.cpp':
      case '.cc':
      case '.c': {
        const bin = path.join(tmp, 'program');
        const compiler = ext === '.c' ? 'cc' : 'g++';
        const compile = await spawnStreamed(compiler, [abs, '-o', bin, '-std=c++17'], { cwd });
        if (compile.code !== 0) return { ...compile, phase: 'compile' };
        return await spawnStreamed(bin, [], { cwd }, stdinText);
      }
      case '.java': {
        const compile = await spawnStreamed('javac', ['-d', tmp, abs], { cwd });
        if (compile.code !== 0) return { ...compile, phase: 'compile' };
        const cls = path.basename(abs, '.java');
        return await spawnStreamed('java', ['-cp', tmp, cls], { cwd }, stdinText);
      }
      case '.html':
      case '.htm':
        openPreview(abs);
        return { code: 0, durationMs: 0, preview: true };
      default:
        return { code: -1, error: `Codley doesn't know how to run ${ext || 'this'} files yet.`, durationMs: 0 };
    }
  } finally {
    fsp.rm(tmp, { recursive: true, force: true }).catch(() => {});
  }
}

function openPreview(absHtmlFile) {
  if (previewWindow && !previewWindow.isDestroyed()) {
    previewWindow.loadFile(absHtmlFile);
    previewWindow.focus();
    return;
  }
  previewWindow = new BrowserWindow({
    width: 900,
    height: 700,
    title: 'Codley Preview',
    autoHideMenuBar: true,
    webPreferences: { contextIsolation: true, nodeIntegration: false }
  });
  previewWindow.loadFile(absHtmlFile);
  previewWindow.on('closed', () => { previewWindow = null; });
}

// ---------- NVIDIA (build.nvidia.com): daily lessons + TTS ----------

// Set NVIDIA_API_KEY in your shell, or paste a key in Settings — never commit one.
const nvidiaKey = () => readStore('settings').nvidiaKey || process.env.NVIDIA_API_KEY || '';

async function nvidiaChat({ system, messages, maxTokens }) {
  try {
    const res = await fetch('https://integrate.api.nvidia.com/v1/chat/completions', {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${nvidiaKey()}` },
      body: JSON.stringify({
        model: 'meta/llama-3.3-70b-instruct',
        temperature: 0.7,
        max_tokens: maxTokens || 2200,
        messages: [...(system ? [{ role: 'system', content: system }] : []), ...messages]
      })
    });
    if (!res.ok) return { ok: false, reason: 'api', detail: `${res.status}: ${(await res.text()).slice(0, 200)}` };
    const data = await res.json();
    return { ok: true, text: data.choices?.[0]?.message?.content || '' };
  } catch (err) {
    return { ok: false, reason: 'network', detail: err.message };
  }
}

// Magpie TTS rides NVCF's gRPC endpoint. A unary gRPC call is just an
// HTTP/2 POST whose body is [flag 0 | u32-BE length | protobuf] frames —
// no grpc libs needed. (Same approach as Riva's official clients.)
const http2 = require('http2');
const TTS_FUNCTION_ID = '877104f7-e885-42b9-8de8-f6e4c6303969'; // magpie-tts-multilingual
const TTS_SAMPLE_RATE = 22050;

const pb = {
  varint(v, out) { while (v > 0x7F) { out.push((v & 0x7F) | 0x80); v >>>= 7; } out.push(v & 0x7F); },
  tag(field, wire, out) { pb.varint((field << 3) | wire, out); },
  str(field, sVal, out) {
    const bytes = Buffer.from(sVal, 'utf8');
    pb.tag(field, 2, out); pb.varint(bytes.length, out);
    for (const x of bytes) out.push(x);
  },
  num(field, v, out) { pb.tag(field, 0, out); pb.varint(v, out); }
};

function grpcFrame(msgBytes) {
  const head = Buffer.alloc(5);
  head[0] = 0;
  head.writeUInt32BE(msgBytes.length, 1);
  return Buffer.concat([head, msgBytes]);
}

function grpcDecodeFrames(body) {
  const out = [];
  let i = 0;
  while (i + 5 <= body.length) {
    const len = body.readUInt32BE(i + 1);
    if (i + 5 + len > body.length) break;
    out.push(body.subarray(i + 5, i + 5 + len));
    i += 5 + len;
  }
  return out;
}

// pull every `field 1, wire 2` bytes chunk out of a message (the audio)
function extractAudioChunks(msg) {
  const chunks = [];
  let i = 0;
  const readVarint = () => {
    let n = 0n, shift = 0n;
    while (i < msg.length) {
      const byte = msg[i++];
      n |= BigInt(byte & 0x7F) << shift;
      if ((byte & 0x80) === 0) return n;
      shift += 7n;
      if (shift >= 64n) return null;
    }
    return null;
  };
  while (i < msg.length) {
    const key = readVarint();
    if (key === null) break;
    const field = Number(key >> 3n), wire = Number(key & 0x7n);
    if (wire === 2) {
      const len = readVarint();
      if (len === null) break;
      const n = Number(len);
      if (i + n > msg.length) break;
      if (field === 1) chunks.push(msg.subarray(i, i + n));
      i += n;
    } else if (wire === 0) { if (readVarint() === null) break; }
    else if (wire === 1) i += 8;
    else if (wire === 5) i += 4;
    else break;
  }
  return chunks;
}

function wavWrap(pcm16, sampleRate) {
  const header = Buffer.alloc(44);
  header.write('RIFF', 0);
  header.writeUInt32LE(36 + pcm16.length, 4);
  header.write('WAVE', 8);
  header.write('fmt ', 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);            // PCM
  header.writeUInt16LE(1, 22);            // mono
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(sampleRate * 2, 28);
  header.writeUInt16LE(2, 32);
  header.writeUInt16LE(16, 34);
  header.write('data', 36);
  header.writeUInt32LE(pcm16.length, 40);
  return Buffer.concat([header, pcm16]);
}

function nvidiaTTS(text, voice = 'Magpie-Multilingual.EN-US.Ray') {
  return new Promise((resolve) => {
    try {
      // SynthesizeSpeechRequest: 1=text 2=language 3=encoding(PCM=1) 4=rate 5=voice
      const out = [];
      pb.str(1, String(text).slice(0, 2800), out);
      pb.str(2, 'en-US', out);
      pb.num(3, 1, out);
      pb.num(4, TTS_SAMPLE_RATE, out);
      pb.str(5, voice, out);
      const body = grpcFrame(Buffer.from(out));

      const session = http2.connect('https://grpc.nvcf.nvidia.com');
      const finish = (result) => { try { session.close(); } catch { /* closed */ } resolve(result); };
      session.on('error', (err) => finish({ ok: false, detail: err.message }));

      const req = session.request({
        ':method': 'POST',
        ':path': '/nvidia.riva.tts.RivaSpeechSynthesis/Synthesize',
        'content-type': 'application/grpc+proto',
        te: 'trailers',
        'grpc-encoding': 'identity',
        authorization: `Bearer ${nvidiaKey()}`,
        'function-id': TTS_FUNCTION_ID
      });
      const timer = setTimeout(() => { try { req.close(); } catch { /* ok */ } finish({ ok: false, detail: 'timeout' }); }, 20000);

      let grpcStatus = 0, grpcMessage = '';
      req.on('trailers', (trailers) => {
        grpcStatus = parseInt(trailers['grpc-status'] || '0', 10);
        grpcMessage = trailers['grpc-message'] || '';
      });
      const parts = [];
      req.on('data', (d) => parts.push(d));
      req.on('error', (err) => { clearTimeout(timer); finish({ ok: false, detail: err.message }); });
      req.on('end', () => {
        clearTimeout(timer);
        if (grpcStatus !== 0) return finish({ ok: false, detail: `grpc ${grpcStatus}: ${grpcMessage}` });
        const pcm = Buffer.concat(grpcDecodeFrames(Buffer.concat(parts)).flatMap(extractAudioChunks));
        if (!pcm.length) return finish({ ok: false, detail: 'no audio' });
        finish({ ok: true, audio: wavWrap(pcm, TTS_SAMPLE_RATE).toString('base64'), mime: 'audio/wav' });
      });
      req.end(body);
    } catch (err) {
      resolve({ ok: false, detail: err.message });
    }
  });
}

// ---------- AI proxy (Anthropic API, key from settings) ----------

async function askAI({ system, messages, maxTokens }) {
  const settings = readStore('settings');
  const key = settings.anthropicKey || process.env.ANTHROPIC_API_KEY;
  if (!key) return { ok: false, reason: 'no-key' };
  try {
    const res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-api-key': key,
        'anthropic-version': '2023-06-01'
      },
      body: JSON.stringify({
        model: settings.aiModel || 'claude-haiku-4-5-20251001',
        max_tokens: maxTokens || 700,
        system,
        messages
      })
    });
    if (!res.ok) {
      const body = await res.text();
      return { ok: false, reason: 'api-error', detail: `${res.status}: ${body.slice(0, 300)}` };
    }
    const data = await res.json();
    const text = (data.content || []).filter((b) => b.type === 'text').map((b) => b.text).join('\n');
    return { ok: true, text };
  } catch (err) {
    return { ok: false, reason: 'network', detail: err.message };
  }
}

// ---------- IPC wiring ----------

function registerIpc() {
  ipcMain.handle('ws:list', async () => {
    await fsp.mkdir(WORKSPACE_DIR, { recursive: true });
    return listTree(WORKSPACE_DIR);
  });
  ipcMain.handle('ws:read', (_e, rel) => fsp.readFile(safePath(rel), 'utf8'));
  ipcMain.handle('ws:write', async (_e, rel, content) => {
    const abs = safePath(rel);
    await fsp.mkdir(path.dirname(abs), { recursive: true });
    await fsp.writeFile(abs, content, 'utf8');
  });
  ipcMain.handle('ws:create', async (_e, rel, isDir) => {
    const abs = safePath(rel);
    if (isDir) await fsp.mkdir(abs, { recursive: true });
    else {
      await fsp.mkdir(path.dirname(abs), { recursive: true });
      await fsp.writeFile(abs, '', { flag: 'wx' });
    }
  });
  ipcMain.handle('ws:delete', async (_e, rel) => shell.trashItem(safePath(rel)));
  ipcMain.handle('ws:rename', (_e, relOld, relNew) => fsp.rename(safePath(relOld), safePath(relNew)));
  ipcMain.handle('ws:exists', async (_e, rel) => fs.existsSync(safePath(rel)));

  ipcMain.handle('run:file', async (_e, rel, stdinText) => {
    killRunning();
    return runFile(rel, stdinText);
  });
  ipcMain.handle('run:stop', () => killRunning());

  ipcMain.handle('store:get', (_e, name) => readStore(name));
  ipcMain.handle('store:set', (_e, name, data) => writeStore(name, data));

  ipcMain.handle('ai:ask', (_e, payload) => askAI(payload));
  ipcMain.handle('ai:nvidia', (_e, payload) => nvidiaChat(payload));
  ipcMain.handle('ai:tts', (_e, text) => nvidiaTTS(text));

  ipcMain.handle('app:info', () => ({
    workspace: WORKSPACE_DIR,
    platform: process.platform,
    versions: { electron: process.versions.electron, node: process.versions.node }
  }));

  ipcMain.handle('shell:openWorkspace', () => shell.openPath(WORKSPACE_DIR));
}

// ---------- window ----------

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 1000,
    minHeight: 640,
    title: 'Codley',
    backgroundColor: '#ffffff',
    titleBarStyle: process.platform === 'darwin' ? 'hiddenInset' : 'default',
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
      backgroundThrottling: false,
      additionalArguments: process.env.CODLEY_E2E ? ['--codley-e2e'] : []
    }
  });
  mainWindow.loadFile(path.join(__dirname, '..', 'renderer', 'index.html'));
  mainWindow.on('closed', () => { mainWindow = null; });

  if (process.env.CODLEY_E2E) {
    ipcMain.once('e2e:done', async (_e, { pass, log }) => {
      console.log(log);
      console.log(pass ? 'E2E PASS' : 'E2E FAIL');
      try {
        await new Promise((r) => setTimeout(r, 1800)); // let animations settle before capture
        const img = await mainWindow.webContents.capturePage();
        fs.writeFileSync(path.join(os.tmpdir(), 'codley-e2e.png'), img.toPNG());
      } catch { /* screenshot is best-effort */ }
      setTimeout(() => app.exit(pass ? 0 : 1), 200);
    });
    setTimeout(() => { console.error('E2E TIMEOUT'); app.exit(1); }, 60000);
  }

  // CODLEY_SHOTS: tour every screen, save a PNG per view, exit.
  if (process.env.CODLEY_SHOTS) {
    const SHOTS_DIR = path.join(os.tmpdir(), 'codley-shots');
    fs.mkdirSync(SHOTS_DIR, { recursive: true });
    const js = (code) => mainWindow.webContents.executeJavaScript(`(async () => { ${code} })()`, true);
    const settle = (ms) => new Promise((r) => setTimeout(r, ms));
    const shot = async (name) => {
      await settle(700);
      mainWindow.webContents.invalidate();   // force a fresh composite — capturePage can race repaints
      await settle(800);
      const img = await mainWindow.webContents.capturePage();
      fs.writeFileSync(path.join(SHOTS_DIR, name + '.png'), img.toPNG());
      console.log('SHOT', name);
    };
    ipcMain.once('smoke:booted', async () => {
      try {
        mainWindow.show();
        mainWindow.focus();
        await settle(2500);                       // fonts + monaco
        await shot('1-onboarding');
        await js(`Codley.state.profile = { name: 'Ada', learnPath: 'python', onboarded: true };
                  Codley.saveProgress();
                  document.getElementById('onboarding').classList.add('hidden');
                  document.getElementById('app').classList.remove('hidden');
                  Codley.bootCoach();`);
        await js(`await Codley.startLesson(Codley.LESSON_PACKS.python, 0);`);
        await settle(1500);
        await shot('2-lesson');
        await js(`document.querySelector('.coach-card')?.scrollIntoView({ block: 'end' });`);
        await shot('3-lesson-coach');
        await js(`Codley.openDailyLesson();`);
        for (let i = 0; i < 40; i++) {
          await settle(1000);
          const ready = await js(`return !/Writing|scrambled|Couldn/.test(document.querySelector('#lesson-reader h1')?.textContent || 'Writing');`);
          if (ready) break;
        }
        await shot('3b-daily-lesson');
        await js(`Codley.openPractice(Codley.LESSON_PACKS.python);`);
        await shot('4-practice');
        await js(`if (Codley.newFilePicker) Codley.newFilePicker();`);
        await shot('5-new-file');
        await js(`document.querySelector('.nf-cancel')?.click(); Codley.switchView('files');`);
        await shot('6-files');
        await js(`Codley.switchView('build');`);
        await shot('7-build');
        await js(`Codley.switchView('awards');`);
        await shot('8-awards');
        await js(`Codley.switchView('settings');`);
        await shot('9-settings');
        console.log('SHOTS DONE', SHOTS_DIR);
        app.exit(0);
      } catch (err) {
        console.error('SHOTS FAIL', err);
        app.exit(1);
      }
    });
    setTimeout(() => { console.error('SHOTS TIMEOUT'); app.exit(1); }, 90000);
  }

  if (process.env.CODLEY_SMOKE) {
    let booted = false;
    ipcMain.once('smoke:booted', () => {
      booted = true;
      console.log('SMOKE OK');
      setTimeout(() => app.exit(0), 200);
    });
    setTimeout(() => {
      if (!booted) {
        console.error('SMOKE FAIL: renderer never booted');
        app.exit(1);
      }
    }, 20000);
  }
}

if (process.env.CODLEY_E2E || process.env.CODLEY_SHOTS) {
  app.setPath('userData', fs.mkdtempSync(path.join(os.tmpdir(), 'codley-test-')));
}

app.whenReady().then(() => {
  fs.mkdirSync(WORKSPACE_DIR, { recursive: true });
  registerIpc();
  createWindow();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  killRunning();
  if (process.platform !== 'darwin' || process.env.CODLEY_SMOKE) app.quit();
});

process.on('uncaughtException', (err) => {
  console.error('Uncaught:', err);
  if (process.env.CODLEY_SMOKE) app.exit(1);
  else if (mainWindow) dialog.showErrorBox('Codley hit a snag', String(err && err.message || err));
});
