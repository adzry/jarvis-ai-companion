# ============================================================
# JARVIS AI Companion - Start Script
# scripts/start-jarvis.ps1
# Sam (Architect) + Morgan (Backend) — Agent Battalion
# Run this to bring JARVIS fully online
# ============================================================

$ErrorActionPreference = 'Stop'

$PROJECT  = "C:\Users\User\Projects\jarvis-ai-companion"
$APP_DIR  = "$PROJECT\jarvis"

function Write-Banner {
    Write-Host ""
    Write-Host "  ╔══════════════════════════════════════╗" -ForegroundColor Cyan
    Write-Host "  ║       JARVIS AI Companion            ║" -ForegroundColor Cyan
    Write-Host "  ║       Startup Sequence               ║" -ForegroundColor Cyan
    Write-Host "  ╚══════════════════════════════════════╝" -ForegroundColor Cyan
    Write-Host ""
}

function Write-Step($n, $msg) {
    Write-Host "  [$n] $msg" -ForegroundColor Yellow
}

function Write-Ok($msg) {
    Write-Host "      ✅  $msg" -ForegroundColor Green
}

function Write-Warn($msg) {
    Write-Host "      ⚠️   $msg" -ForegroundColor DarkYellow
}

function Write-Err($msg) {
    Write-Host "      ❌  $msg" -ForegroundColor Red
}

Write-Banner

# ── Step 1: Docker Desktop ─────────────────────────────────
Write-Step "1/6" "Checking Docker Desktop..."
$dockerRunning = $false
try {
    $null = docker ps 2>&1
    $dockerRunning = $true
    Write-Ok "Docker Desktop is running"
} catch {
    Write-Warn "Docker not responding — attempting to start Docker Desktop..."
    $dockerExe = @(
        "$env:ProgramFiles\Docker\Docker\Docker Desktop.exe",
        "$env:LOCALAPPDATA\Programs\Docker\Docker\Docker Desktop.exe"
    ) | Where-Object { Test-Path $_ } | Select-Object -First 1

    if ($dockerExe) {
        Start-Process $dockerExe
        Write-Host "      Waiting 30s for Docker to initialise..." -ForegroundColor DarkGray
        Start-Sleep -Seconds 30
        try {
            $null = docker ps 2>&1
            Write-Ok "Docker Desktop started successfully"
            $dockerRunning = $true
        } catch {
            Write-Err "Docker still not responding. Start Docker Desktop manually and re-run."
            exit 1
        }
    } else {
        Write-Err "Docker Desktop executable not found. Install Docker Desktop first."
        exit 1
    }
}

# ── Step 2: PostgreSQL (Docker Compose) ────────────────────
Write-Step "2/6" "Starting PostgreSQL container..."
Set-Location $PROJECT
try {
    docker-compose up -d 2>&1 | Out-Null
    Start-Sleep -Seconds 3
    $pg = docker ps --filter "name=postgres" --format "{{.Status}}" 2>&1
    if ($pg -match "Up") {
        Write-Ok "PostgreSQL container is Up"
    } else {
        Write-Warn "Container started but may still be initialising — check: docker ps"
    }
} catch {
    Write-Err "docker-compose failed: $_"
    exit 1
}

# ── Step 3: Ollama service ─────────────────────────────────
Write-Step "3/6" "Checking Ollama service..."

# Set keep-alive to infinite for this session
$env:OLLAMA_KEEP_ALIVE = '-1'
[System.Environment]::SetEnvironmentVariable('OLLAMA_KEEP_ALIVE', '-1', 'User')
Write-Ok "OLLAMA_KEEP_ALIVE set to -1 (infinite, persisted to User scope)"

$ollamaRunning = $false
try {
    $resp = Invoke-RestMethod -Uri "http://localhost:11434/" -TimeoutSec 3 -ErrorAction Stop
    $ollamaRunning = $true
    Write-Ok "Ollama is already running"
} catch {
    Write-Warn "Ollama not running — starting ollama serve..."
    $ollamaExe = Get-Command ollama -ErrorAction SilentlyContinue
    if ($ollamaExe) {
        Start-Process -FilePath "ollama" -ArgumentList "serve" `
            -WindowStyle Hidden `
            -Environment @{ OLLAMA_KEEP_ALIVE = '-1' }
        Start-Sleep -Seconds 5
        try {
            $null = Invoke-RestMethod -Uri "http://localhost:11434/" -TimeoutSec 5 -ErrorAction Stop
            Write-Ok "Ollama started successfully"
            $ollamaRunning = $true
        } catch {
            Write-Err "Ollama failed to start. Install from https://ollama.ai and retry."
        }
    } else {
        Write-Err "Ollama not installed. Get it from https://ollama.ai"
    }
}

# ── Step 4: Pull default model ─────────────────────────────
Write-Step "4/6" "Checking for llama3.2 model..."
if ($ollamaRunning) {
    try {
        $tags = Invoke-RestMethod -Uri "http://localhost:11434/api/tags" -TimeoutSec 5 -ErrorAction Stop
        $hasModel = $tags.models | Where-Object { $_.name -match 'llama3.2' }
        if ($hasModel) {
            Write-Ok "llama3.2 already pulled"
        } else {
            Write-Warn "llama3.2 not found — pulling now (this may take a while)..."
            ollama pull llama3.2
            Write-Ok "llama3.2 pulled successfully"
        }
    } catch {
        Write-Warn "Could not verify model list: $_ — skipping pull check"
    }
} else {
    Write-Warn "Ollama not running — skipping model check"
}

# ── Step 5: Build Next.js if needed ────────────────────────
Write-Step "5/6" "Checking Next.js build..."
$buildDir = "$APP_DIR\.next"
if (-not (Test-Path $buildDir)) {
    Write-Warn ".next build not found — running npm run build..."
    Set-Location $APP_DIR
    npm install --prefer-offline 2>&1 | Out-Null
    npm run build
    Write-Ok "Build complete"
    Set-Location $PROJECT
} else {
    Write-Ok ".next build exists — skipping rebuild"
}

# ── Step 6: PM2 ────────────────────────────────────────────
Write-Step "6/6" "Starting PM2 processes..."
Set-Location $PROJECT

# Check if pm2 is installed
$pm2 = Get-Command pm2 -ErrorAction SilentlyContinue
if (-not $pm2) {
    Write-Warn "PM2 not found — installing globally..."
    npm install -g pm2
}

# If already running, reload; else start fresh
$pm2Status = pm2 list 2>&1
if ($pm2Status -match 'jarvis') {
    Write-Warn "PM2 processes exist — reloading..."
    pm2 reload pm2.config.js --env production
} else {
    pm2 start pm2.config.js --env production
}

pm2 save
Write-Ok "PM2 process list saved for resurrection on reboot"

# ── Summary ────────────────────────────────────────────────
Write-Host ""
Write-Host "  ════════════════════════════════════════" -ForegroundColor Cyan
Write-Host "  JARVIS is ONLINE" -ForegroundColor Green
Write-Host "  ════════════════════════════════════════" -ForegroundColor Cyan
Write-Host "  App:      http://localhost:3000" -ForegroundColor White
Write-Host "  Ollama:   http://localhost:11434" -ForegroundColor White
Write-Host "  Postgres: localhost:5432" -ForegroundColor White
Write-Host ""

pm2 status
