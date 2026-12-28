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
    Write-Host 'GTA：求是之城 · 校园网分享' -ForegroundColor Cyan
    $ip = Get-NetConnectionProfile | Where-Object { $_.Name -match '^ZJUWLAN(-Secure)?( \d+)?$' } |
        ForEach-Object { Get-NetIPAddress -InterfaceIndex $_.InterfaceIndex -AddressFamily IPv4 -AddressState Preferred -ErrorAction SilentlyContinue } |
        Where-Object { $_.IPAddress -like '10.*' -and -not $_.SkipAsSource } |
        Select-Object -First 1 -ExpandProperty IPAddress
    if (!$ip) { throw '请先连接 ZJUWLAN 或 ZJUWLAN-Secure，再双击启动。' }
    if (!(Test-Path -LiteralPath '.\game\tools\campus_preview.py') -or !(Test-Path -LiteralPath '.\release\求是之城-双击游玩.html')) {
        throw '请在 game 目录运行 npm run package:local，并保留根目录的 release 文件夹。'
    }
    $python = (Get-Command python.exe -CommandType Application | Select-Object -First 1).Source
    Write-Host '仅用于临时预览。请保持本窗口开启，按 Ctrl+C 即可停止分享。'
    Write-Host '启动成功后，请把下方地址发给能访问本机的校内同学。'
    & $python -I 'game/tools/campus_preview.py' $ip
    if ($LASTEXITCODE -ne 0) { throw '请检查 Python、单文件版本以及 8765 端口是否已被占用。' }
} catch {
    Write-Host $_.Exception.Message -ForegroundColor Red
    exit 1
}
