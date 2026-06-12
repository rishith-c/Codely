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
