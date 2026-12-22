# 打包国赛提交用的源码与文档（不含 node_modules / .env / .git / holo_work / holo_cards / deliverables）
# 用法：pwsh -File deploy/package-submission.ps1   或  powershell -ExecutionPolicy Bypass -File deploy/package-submission.ps1
param([string]$OutDir = '')

$ErrorActionPreference = 'Stop'
$root = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
if ([string]::IsNullOrWhiteSpace($OutDir)) { $OutDir = Join-Path $root 'deliverables' }
New-Item -ItemType Directory -Force -Path $OutDir | Out-Null

$stamp = Get-Date -Format 'yyyyMMdd'
$out = Join-Path $OutDir "mujian-submission-$stamp.zip"
if (Test-Path $out) { Remove-Item $out -Force }

$stage = Join-Path ([System.IO.Path]::GetTempPath()) ("mujian-submission-" + [guid]::NewGuid().ToString('N'))
New-Item -ItemType Directory -Path $stage | Out-Null

$include = @(
  'README.md', 'package.json', 'pnpm-lock.yaml', '.env.example', '.gitignore',
  'index.html', 'vite.config.ts', 'tsconfig.json', 'Dockerfile', '.dockerignore',
  'docs', 'public', 'shared', 'server', 'src', 'scripts', 'tests', 'dev', 'deploy', '.github'
)
foreach ($item in $include) {
  $src = Join-Path $root $item
  if (Test-Path $src) { Copy-Item -Path $src -Destination $stage -Recurse -Force }
}
# 兜底：确保 .env 与 holo 产物不在包里
foreach ($bad in @('.env', 'holo_work', 'holo_cards', 'deliverables')) {
  $p = Join-Path $stage $bad
  if (Test-Path $p) { Remove-Item $p -Recurse -Force }
}

$commit = ''
try { $commit = (git -C $root rev-parse --short HEAD 2>$null) } catch {}
$text = @"
幕间 Interlude · 传智杯 AI 创新应用挑战赛 · 国赛提交源码包
仓库：https://github.com/Bronsan/mujian
当前提交：$commit
在线作品介绍：https://mujian.lokumi.cloud/intro.html
在线试玩（静态演示）：https://mujian.lokumi.cloud
技术文档：docs/19-national-tech-doc.md（可打印为 PDF）
提交指引：docs/17-submission-guide.md
AI 协同记录：docs/18-ai-collaboration.md
说明：本包不包含 .env、真实 API Key 与用户素材；LLM_API_KEY 等请通过环境变量或 .env 自行配置。
"@
Set-Content -Path (Join-Path $stage 'SUBMISSION.txt') -Value $text -Encoding UTF8

Compress-Archive -Path (Join-Path $stage '*') -DestinationPath $out -CompressionLevel Optimal
Remove-Item $stage -Recurse -Force
$size = [math]::Round((Get-Item $out).Length / 1MB, 2)
Write-Host "已生成：$out（$size MB）"
