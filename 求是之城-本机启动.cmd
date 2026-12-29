@echo off
setlocal
set "YUQUAN_LAUNCHER=%~f0"
pushd "%~dp0" || exit /b 1
powershell.exe -NoLogo -NoProfile -Command "$code = [IO.File]::ReadAllText($env:YUQUAN_LAUNCHER); & ([scriptblock]::Create(($code -split '#--powershell--',3)[2]))"
set "result=%errorlevel%"
popd
pause
exit /b %result%
#--powershell--
$ErrorActionPreference = 'Stop'
try {
    Write-Host 'GTA：求是之城 · 仅限本机' -ForegroundColor Cyan
    Write-Host '本机地址 http://127.0.0.1:8765/   请保持窗口开启，按 Ctrl+C 停止。'
    $node = Get-Command node.exe -CommandType Application -ErrorAction SilentlyContinue | Select-Object -First 1
    if ($node -and (Test-Path -LiteralPath '.\game\node_modules\vite\package.json')) {
        Write-Host '正在启动当前源码。'
        Set-Location -LiteralPath '.\game'
        $env:VITE_ANALYTICS = '0'
        & $node.Source 'tools/dev.mjs' --host 127.0.0.1 --port 8765 --strictPort --open
    } elseif (Test-Path -LiteralPath '.\release\求是之城-双击游玩.html') {
        Write-Host '未找到源码依赖，改用已打包的玉泉单文件版。'
        & python.exe -I 'game/tools/campus_preview.py'
    } else {
        throw '请安装 Node.js 24，在 game 目录运行 npm ci 后重新启动。'
    }
    if ($LASTEXITCODE -ne 0) { throw '本机启动失败，请检查上方错误及 8765 端口占用。' }
} catch {
    Write-Host $_.Exception.Message -ForegroundColor Red
    exit 1
}
