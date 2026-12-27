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
    $url = "http://${ip}:8765/"
    function Test-YuquanGame {
        $req = [Net.HttpWebRequest]::Create($url)
        $req.Method = 'HEAD'
        $req.Proxy = $null
        $req.Timeout = 1200
        $req.AllowAutoRedirect = $false
        try {
            $response = $req.GetResponse()
            return $response.StatusCode -eq 200 -and $response.Server.Trim() -eq 'Yuquan'
        } catch { return $false }
        finally { if ($response) { $response.Close() } }
    }
    if (Test-YuquanGame) {
        Write-Host '后台服务已经在运行。'
    } else {
        if (!(Test-Path -LiteralPath '.\game\tools\campus_preview.py') -or !(Test-Path -LiteralPath '.\求是之城-双击游玩.html')) {
            throw '未找到游戏或分享脚本，请把启动文件放回游戏根目录。'
        }
        $python = (Get-Command python.exe -CommandType Application | Select-Object -First 1).Source
        $server = Start-Process -FilePath $python -ArgumentList '-I','game/tools/campus_preview.py',$ip -WorkingDirectory (Get-Location).Path -WindowStyle Hidden -PassThru
        for ($i = 0; $i -lt 24; $i++) {
            Start-Sleep -Milliseconds 300
            if ((Test-YuquanGame) -or $server.HasExited) { break }
        }
        if (!(Test-YuquanGame)) { throw '启动失败。请检查 Python、游戏文件，以及 8765 端口是否被其他程序占用。' }
        Write-Host '后台服务已启动。'
    }
    Write-Host '把下面的链接发给校内同学即可游玩'
    Write-Host $url -ForegroundColor Green
    Write-Host '可以关闭本窗口。请保持电脑开机和校园网连接，换网后请重新双击查看地址。'
} catch {
    Write-Host $_.Exception.Message -ForegroundColor Red
    exit 1
}
