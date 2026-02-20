# ============================================================
# JARVIS AI Companion - Windows Autostart Setup (Run Once)
# scripts/setup-autostart.ps1
# Requires: Run as Administrator
# ============================================================

$ErrorActionPreference = 'Stop'

$TASK_NAME   = "JARVIS-Autostart"
$SCRIPT_PATH = "C:\Users\User\Projects\jarvis-ai-companion\scripts\start-jarvis.ps1"
$PS_EXE      = "C:\Windows\System32\WindowsPowerShell\v1.0\powershell.exe"
$PS_ARGS     = "-NonInteractive -NoProfile -ExecutionPolicy Bypass -File `"$SCRIPT_PATH`""
$LOG_PATH    = "C:\Users\User\Projects\jarvis-ai-companion\logs\autostart.log"

Write-Host ""
Write-Host "  ╔══════════════════════════════════════╗" -ForegroundColor Cyan
Write-Host "  ║    JARVIS Autostart Setup            ║" -ForegroundColor Cyan
Write-Host "  ╚══════════════════════════════════════╝" -ForegroundColor Cyan
Write-Host ""

# ── Verify running as admin ────────────────────────────────
$currentUser  = [Security.Principal.WindowsIdentity]::GetCurrent()
$principal    = New-Object Security.Principal.WindowsPrincipal($currentUser)
$isAdmin      = $principal.IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)

if (-not $isAdmin) {
    Write-Host "  ❌  Must be run as Administrator!" -ForegroundColor Red
    Write-Host "     Right-click PowerShell → 'Run as administrator'" -ForegroundColor Yellow
    exit 1
}

Write-Host "  ✅  Running as Administrator" -ForegroundColor Green

# ── Install PM2 startup (pm2-windows-startup alternative) ──
# Use Task Scheduler for full control on Windows

# ── Remove existing task if present ───────────────────────
$existing = Get-ScheduledTask -TaskName $TASK_NAME -ErrorAction SilentlyContinue
if ($existing) {
    Write-Host "  ⚠️   Removing old '$TASK_NAME' task..." -ForegroundColor Yellow
    Unregister-ScheduledTask -TaskName $TASK_NAME -Confirm:$false
}

# ── Build the action ───────────────────────────────────────
$action = New-ScheduledTaskAction `
    -Execute $PS_EXE `
    -Argument $PS_ARGS `
    -WorkingDirectory "C:\Users\User\Projects\jarvis-ai-companion"

# ── Triggers: at system startup + at logon ─────────────────
$triggerBoot   = New-ScheduledTaskTrigger -AtStartup
$triggerLogon  = New-ScheduledTaskTrigger -AtLogOn

# Delay boot trigger by 60s so Docker/network are ready
$triggerBoot.Delay = 'PT60S'

# ── Principal: highest privileges ─────────────────────────
$principal = New-ScheduledTaskPrincipal `
    -UserId $env:USERNAME `
    -LogonType Interactive `
    -RunLevel Highest

# ── Settings ───────────────────────────────────────────────
$settings = New-ScheduledTaskSettingsSet `
    -AllowStartIfOnBatteries `
    -DontStopIfGoingOnBatteries `
    -ExecutionTimeLimit (New-TimeSpan -Minutes 30) `
    -RestartCount 3 `
    -RestartInterval (New-TimeSpan -Minutes 2) `
    -StartWhenAvailable

# ── Register the task ──────────────────────────────────────
$task = Register-ScheduledTask `
    -TaskName   $TASK_NAME `
    -Action     $action `
    -Trigger    @($triggerBoot, $triggerLogon) `
    -Principal  $principal `
    -Settings   $settings `
    -Description "Starts JARVIS AI Companion (Next.js + Postgres + Ollama) on boot/login" `
    -Force

Write-Host ""
Write-Host "  ✅  Task Scheduler entry created:" -ForegroundColor Green
Write-Host "      Name:     $TASK_NAME" -ForegroundColor White
Write-Host "      Triggers: At startup (60s delay) + At logon" -ForegroundColor White
Write-Host "      Script:   $SCRIPT_PATH" -ForegroundColor White
Write-Host ""
Write-Host "  Also registering PM2 startup (resurrection)..." -ForegroundColor Yellow

# PM2 save so resurrection works after reboot
try {
    pm2 save 2>&1 | Out-Null
    Write-Host "  ✅  PM2 process list saved" -ForegroundColor Green
} catch {
    Write-Host "  ⚠️   PM2 not running yet — run start-jarvis.ps1 first, then pm2 save" -ForegroundColor Yellow
}

Write-Host ""
Write-Host "  🎉  Autostart configured! JARVIS will wake on every reboot." -ForegroundColor Cyan
Write-Host "      Verify in: Task Scheduler → Task Scheduler Library → $TASK_NAME" -ForegroundColor DarkGray
Write-Host ""
