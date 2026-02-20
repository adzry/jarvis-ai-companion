// ============================================================
// JARVIS AI Companion - PM2 Ecosystem Config
// Sam (Architect) + Morgan (Backend) — Agent Battalion
// ============================================================

const path = require('path');

const PROJECT_ROOT = path.resolve(__dirname, 'jarvis');
const LOGS_DIR    = path.resolve(__dirname, 'logs');

module.exports = {
  apps: [
    // ──────────────────────────────────────────────────────
    // 1. JARVIS Next.js App
    // ──────────────────────────────────────────────────────
    {
      name: 'jarvis',
      script: 'node_modules/.bin/next',
      args: 'start',
      cwd: PROJECT_ROOT,
      watch: false,
      instances: 1,
      exec_mode: 'fork',

      // Memory guard — restart if over 1 GB
      max_memory_restart: '1G',

      // Restart policy
      autorestart: true,
      restart_delay: 3000,
      max_restarts: 10,
      min_uptime: '10s',

      // Logs
      out_file: path.join(LOGS_DIR, 'jarvis-out.log'),
      error_file: path.join(LOGS_DIR, 'jarvis-err.log'),
      log_date_format: 'YYYY-MM-DD HH:mm:ss Z',
      merge_logs: true,

      // Production env
      env_production: {
        NODE_ENV: 'production',
        PORT: 3000,
        OLLAMA_KEEP_ALIVE: '-1',
      },

      // Development env
      env_development: {
        NODE_ENV: 'development',
        PORT: 3000,
      },
    },

    // ──────────────────────────────────────────────────────
    // 2. Ollama Keep-Alive Watchdog
    // ──────────────────────────────────────────────────────
    {
      name: 'ollama-keepalive',
      script: path.resolve(__dirname, 'ollama-keepalive.js'),
      cwd: __dirname,
      watch: false,
      instances: 1,
      exec_mode: 'fork',

      // Restart immediately if it crashes
      autorestart: true,
      restart_delay: 5000,
      max_restarts: 999,
      min_uptime: '5s',

      max_memory_restart: '128M',

      // Logs
      out_file: path.join(LOGS_DIR, 'ollama-keepalive-out.log'),
      error_file: path.join(LOGS_DIR, 'ollama-keepalive-err.log'),
      log_date_format: 'YYYY-MM-DD HH:mm:ss Z',
      merge_logs: true,

      env_production: {
        NODE_ENV: 'production',
        OLLAMA_HOST: 'http://localhost:11434',
        OLLAMA_KEEP_ALIVE: '-1',
        OLLAMA_MODEL: 'llama3.2',
        PING_INTERVAL_MS: '30000',
        WARM_INTERVAL_MS: '300000',
      },

      env_development: {
        NODE_ENV: 'development',
        OLLAMA_HOST: 'http://localhost:11434',
        OLLAMA_KEEP_ALIVE: '-1',
        OLLAMA_MODEL: 'llama3.2',
        PING_INTERVAL_MS: '30000',
        WARM_INTERVAL_MS: '300000',
      },
    },
  ],
};
