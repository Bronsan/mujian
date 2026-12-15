# 启动线上演示实例（Windows）：
#   1) 单进程应用 pnpm start，监听 127.0.0.1:8795（加载项目根目录 .env）
#   2) Cloudflare Tunnel：mujian.lokumi.cloud → 127.0.0.1:8795
# 用法：powershell -NoProfile -ExecutionPolicy Bypass -File deploy\start-online.ps1
# 日志：%LOCALAPPDATA%\mujian\（server.log / tunnel.log / tunnel-err.log）
$ErrorActionPreference = 'Stop'
$project = Split-Path -Parent $PSScriptRoot
$logDir = Join-Path $env:LOCALAPPDATA 'mujian'
New-Item -ItemType Directory -Force -Path $logDir | Out-Null

# 1) 应用服务：端口空闲才启动
$listening = Get-NetTCPConnection -State Listen -LocalPort 8795 -ErrorAction SilentlyContinue
if (-not $listening) {
  $cmd = "cd /d `"$project`" && set PORT=8795&& set HOST=127.0.0.1&& set NODE_ENV=production&& call pnpm start >> `"$logDir\server.log`" 2>&1"
  $p = Start-Process -FilePath 'cmd.exe' -ArgumentList '/c', $cmd -WindowStyle Hidden -PassThru
  Write-Host "[mujian] server starting (launcher pid $($p.Id)), log: $logDir\server.log"
} else {
  Write-Host "[mujian] server already listening on 127.0.0.1:8795"
}

# 2) Cloudflare Tunnel（仅当本配置的 cloudflared 未运行时启动）
$tunnel = Get-CimInstance Win32_Process -Filter "Name = 'cloudflared.exe'" |
  Where-Object { $_.CommandLine -like '*cloudflared.yml*' } |
  Select-Object -First 1
if (-not $tunnel) {
  $exe = (Get-Command cloudflared -ErrorAction SilentlyContinue).Source
  if (-not $exe) { $exe = 'D:\project\lkm-blg\cloudflared\bin\cloudflared.exe' }
  $cfg = Join-Path $project 'deploy\cloudflared.yml'
  $t = Start-Process -FilePath $exe -ArgumentList @('tunnel', '--config', $cfg, 'run') `
    -WindowStyle Hidden -PassThru `
    -RedirectStandardOutput (Join-Path $logDir 'tunnel.log') `
    -RedirectStandardError (Join-Path $logDir 'tunnel-err.log')
  Write-Host "[mujian] tunnel starting (pid $($t.Id)), log: $logDir\tunnel-err.log"
} else {
  Write-Host "[mujian] cloudflared tunnel already running (pid $($tunnel.ProcessId))"
}
