// ============================================================
// JARVIS Ollama Keep-Alive Watchdog
// Morgan (Backend) — Agent Battalion
//
// Responsibilities:
//   1. Ping Ollama every 30s — restart if dead
//   2. Send a warm-up generate request every 5 min
//      so the model stays loaded in VRAM/RAM
//   3. Set OLLAMA_KEEP_ALIVE = -1 on startup
// ============================================================

'use strict';

const { execSync, spawn } = require('child_process');
const http = require('http');

// ── Config (from env or defaults) ──────────────────────────
const OLLAMA_HOST      = process.env.OLLAMA_HOST        || 'http://localhost:11434';
const MODEL            = process.env.OLLAMA_MODEL       || 'llama3.2';
const PING_INTERVAL    = parseInt(process.env.PING_INTERVAL_MS)  || 30_000;
const WARM_INTERVAL    = parseInt(process.env.WARM_INTERVAL_MS)  || 300_000;

// ── Ensure keep-alive is infinite ──────────────────────────
process.env.OLLAMA_KEEP_ALIVE = '-1';

// ── Helpers ────────────────────────────────────────────────
function ts() {
  return new Date().toISOString().replace('T', ' ').slice(0, 19);
}

function log(level, msg) {
  console.log(`[${ts()}] [${level}] ${msg}`);
}

function httpGet(url) {
  return new Promise((resolve, reject) => {
    const req = http.get(url, (res) => {
      let body = '';
      res.on('data', chunk => body += chunk);
      res.on('end', () => resolve({ status: res.statusCode, body }));
    });
    req.on('error', reject);
    req.setTimeout(8000, () => { req.destroy(); reject(new Error('timeout')); });
  });
}

function httpPost(url, payload) {
  return new Promise((resolve, reject) => {
    const data = JSON.stringify(payload);
    const urlObj = new URL(url);
    const options = {
      hostname: urlObj.hostname,
      port: urlObj.port || 80,
      path: urlObj.pathname,
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(data) },
    };
    const req = http.request(options, (res) => {
      let body = '';
      res.on('data', chunk => body += chunk);
      res.on('end', () => resolve({ status: res.statusCode, body }));
    });
    req.on('error', reject);
    req.setTimeout(30000, () => { req.destroy(); reject(new Error('timeout')); });
    req.write(data);
    req.end();
  });
}

// ── Ollama restart logic ────────────────────────────────────
let ollamaProc = null;
let isRestarting = false;

function startOllama() {
  if (isRestarting) return;
  isRestarting = true;
  log('WARN', 'Attempting to restart Ollama...');

  try {
    // Kill any zombie ollama processes first
    try { execSync('taskkill /F /IM ollama.exe', { stdio: 'ignore' }); } catch (_) {}

    ollamaProc = spawn('ollama', ['serve'], {
      detached: true,
      stdio: 'ignore',
      env: { ...process.env, OLLAMA_KEEP_ALIVE: '-1' },
    });
    ollamaProc.unref();

    log('INFO', `Ollama restarted (pid ${ollamaProc.pid})`);

    // Give it 5 seconds to come up
    setTimeout(() => { isRestarting = false; }, 5000);
  } catch (err) {
    log('ERROR', `Failed to restart Ollama: ${err.message}`);
    isRestarting = false;
  }
}

// ── Ping task (every 30s) ───────────────────────────────────
async function ping() {
  try {
    const res = await httpGet(`${OLLAMA_HOST}/`);
    if (res.status === 200) {
      log('INFO', `Ollama ✅  alive (HTTP ${res.status})`);
    } else {
      log('WARN', `Ollama responded with HTTP ${res.status} — watching...`);
    }
  } catch (err) {
    log('ERROR', `Ollama ❌  unreachable: ${err.message}`);
    startOllama();
  }
}

// ── Warm-up task (every 5 min) ──────────────────────────────
async function warmUp() {
  try {
    log('INFO', `Sending warm-up prompt to model [${MODEL}]...`);
    const res = await httpPost(`${OLLAMA_HOST}/api/generate`, {
      model: MODEL,
      prompt: 'Hello',
      stream: false,
      keep_alive: -1,
      options: { num_predict: 1 },   // Minimal generation — just loads the model
    });
    const parsed = JSON.parse(res.body);
    if (parsed.done) {
      log('INFO', `Model [${MODEL}] ✅  warm — eval_duration: ${((parsed.eval_duration || 0) / 1e6).toFixed(0)}ms`);
    } else {
      log('WARN', `Warm-up response unexpected: ${res.body.slice(0, 200)}`);
    }
  } catch (err) {
    log('WARN', `Warm-up skipped (Ollama may be starting): ${err.message}`);
  }
}

// ── Boot ────────────────────────────────────────────────────
log('INFO', `JARVIS Ollama watchdog started`);
log('INFO', `  Host:          ${OLLAMA_HOST}`);
log('INFO', `  Model:         ${MODEL}`);
log('INFO', `  Keep-alive:    ${process.env.OLLAMA_KEEP_ALIVE}`);
log('INFO', `  Ping interval: ${PING_INTERVAL / 1000}s`);
log('INFO', `  Warm interval: ${WARM_INTERVAL / 1000}s`);

// Initial checks
ping();
setTimeout(warmUp, 10_000);  // First warm-up 10s after boot

// Recurring intervals
setInterval(ping,   PING_INTERVAL);
setInterval(warmUp, WARM_INTERVAL);

// ── Graceful shutdown ────────────────────────────────────────
process.on('SIGINT',  () => { log('INFO', 'Watchdog shutting down (SIGINT)');  process.exit(0); });
process.on('SIGTERM', () => { log('INFO', 'Watchdog shutting down (SIGTERM)'); process.exit(0); });
