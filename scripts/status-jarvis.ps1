# ============================================================
# JARVIS AI Companion - Live Status Dashboard
# scripts/status-jarvis.ps1
# ============================================================

$ErrorActionPreference = 'Continue'
$PROJECT = "C:\Users\User\Projects\jarvis-ai-companion"

function Write-Section($title) {
    Write-Host ""
    Write-Host "  ── $title " -ForegroundColor Cyan -NoNewline
    Write-Host ("─" * (42 - $title.Length)) -ForegroundColor DarkGray
}

function Test-Endpoint($url, $label) {
    try {
        $resp = Invoke-RestMethod -Uri $url -TimeoutSec 4 -ErrorAction Stop
        Write-Host "  ✅  $label " -ForegroundColor Green -NoNewline
        Write-Host "($(ConvertTo-Json $resp -Compress))" -ForegroundColor DarkGray
    } catch {
        Write-Host "  ❌  $label unreachable" -ForegroundColor Red
    }
}

Write-Host ""
Write-Host "  ╔══════════════════════════════════════╗" -ForegroundColor Cyan
Write-Host "  ║    JARVIS Status Dashboard           ║" -ForegroundColor Cyan
Write-Host "  ║    $(Get-Date -Format 'yyyy-MM-dd HH:mm:ss')            ║" -ForegroundColor Cyan
Write-Host "  ╚══════════════════════════════════════╝" -ForegroundColor Cyan

# ── PM2 ───────────────────────────────────────────────────
Write-Section "PM2 Processes"
try {
    pm2 status
} catch {
    Write-Host "  ⚠️   PM2 not running" -ForegroundColor Yellow
}

# ── Docker / Postgres ─────────────────────────────────────
Write-Section "Docker Containers"
try {
    docker ps --format "table {{.Names}}\t{{.Status}}\t{{.Ports}}"
} catch {
    Write-Host "  ⚠️   Docker not running" -ForegroundColor Yellow
}

# ── Endpoint Health ───────────────────────────────────────
Write-Section "Service Health"
Test-Endpoint "http://localhost:3000/api/health"   "JARVIS App    "
Test-Endpoint "http://localhost:11434/"            "Ollama        "

# ── Ollama Models ─────────────────────────────────────────
Write-Section "Ollama Loaded Models"
try {
    $tags = Invoke-RestMethod -Uri "http://localhost:11434/api/tags" -TimeoutSec 4 -ErrorAction Stop
    if ($tags.models) {
        $tags.models | ForEach-Object {
            $sizeGB = [math]::Round($_.size / 1GB, 2)
            Write-Host "  📦  $($_.name)  ($sizeGB GB)" -ForegroundColor White
        }
    } else {
        Write-Host "  ⚠️   No models found — run: ollama pull llama3.2" -ForegroundColor Yellow
    }
} catch {
    Write-Host "  ❌  Cannot reach Ollama API" -ForegroundColor Red
}

# ── Log tail ──────────────────────────────────────────────
Write-Section "Recent Logs (last 10 lines)"
$logFiles = @(
    "$PROJECT\logs\jarvis-err.log",
    "$PROJECT\logs\ollama-keepalive-err.log"
)
foreach ($lf in $logFiles) {
    if (Test-Path $lf) {
        $lines = (Get-Content $lf -Tail 10 -ErrorAction SilentlyContinue)
        if ($lines) {
            Write-Host "  [$([System.IO.Path]::GetFileName($lf))]" -ForegroundColor DarkGray
            $lines | ForEach-Object { Write-Host "    $_" -ForegroundColor DarkGray }
        }
    }
}

Write-Host ""
