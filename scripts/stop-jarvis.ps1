# ============================================================
# JARVIS AI Companion - Graceful Shutdown
# scripts/stop-jarvis.ps1
# ============================================================

$ErrorActionPreference = 'Continue'
$PROJECT = "C:\Users\User\Projects\jarvis-ai-companion"

Write-Host ""
Write-Host "  [JARVIS] Initiating shutdown sequence..." -ForegroundColor Yellow
Write-Host ""

# ── 1. Stop PM2 processes ──────────────────────────────────
Write-Host "  [1/3] Stopping PM2 processes..." -ForegroundColor Yellow
try {
    pm2 stop all
    pm2 save
    Write-Host "       ✅  PM2 stopped and state saved" -ForegroundColor Green
} catch {
    Write-Host "       ⚠️   PM2 not running or not installed" -ForegroundColor DarkYellow
}

# ── 2. Stop Docker Compose (Postgres) ─────────────────────
Write-Host "  [2/3] Stopping PostgreSQL container..." -ForegroundColor Yellow
try {
    Set-Location $PROJECT
    docker-compose down
    Write-Host "       ✅  PostgreSQL stopped" -ForegroundColor Green
} catch {
    Write-Host "       ⚠️   docker-compose not available or already stopped" -ForegroundColor DarkYellow
}

# ── 3. Stop Ollama ────────────────────────────────────────
Write-Host "  [3/3] Stopping Ollama process..." -ForegroundColor Yellow
try {
    $procs = Get-Process -Name "ollama" -ErrorAction SilentlyContinue
    if ($procs) {
        $procs | Stop-Process -Force
        Write-Host "       ✅  Ollama stopped (killed $($procs.Count) process(es))" -ForegroundColor Green
    } else {
        Write-Host "       ✅  Ollama was not running" -ForegroundColor Green
    }
} catch {
    Write-Host "       ⚠️   Could not stop Ollama: $_" -ForegroundColor DarkYellow
}

Write-Host ""
Write-Host "  ✅  JARVIS is offline. Goodbye." -ForegroundColor Cyan
Write-Host ""
