#requires -Version 7.2
[CmdletBinding(SupportsShouldProcess)]
param(
    [Parameter(Mandatory)][ValidatePattern('^[A-Za-z0-9][A-Za-z0-9_.-]*\z')][string]$Target,
    [Parameter(Mandatory)][ValidatePattern('^[A-Za-z0-9][A-Za-z0-9_.-]*\z')][string]$ExpectedHost,
    [ValidatePattern('^/(opt|srv)(/[A-Za-z0-9_-]+)*/qiushi-city\z', Options='None')][string]$InstallRoot = '/opt/qiushi-city',
    [Parameter(Mandatory)][ValidatePattern('^[A-Za-z0-9][A-Za-z0-9_.-]{0,126}\z')][string]$ReleaseId
)
$ErrorActionPreference = 'Stop'
$dir = "$InstallRoot/releases/$ReleaseId"
if (!$PSCmdlet.ShouldProcess("$Target ($ExpectedHost)", "Restore verified release $ReleaseId")) { return }
$opts = @('-o','BatchMode=yes','-o','StrictHostKeyChecking=yes','-o','ForwardAgent=no')
$restore = "set -eu; cd $dir; test `$(stat -c %u .) = 0; sha256sum -c SHA256SUMS; bash ./activate.sh rollback"
$command = "set -eu; test x`$(hostname) = x$ExpectedHost; sudo /bin/bash -c '$restore'"
ssh -tt @opts $Target $command
if ($LASTEXITCODE) { throw 'Inspect the active release and health checks before retrying' }
Write-Output 'Check the public hostname, assets and browser storage after switching.'
