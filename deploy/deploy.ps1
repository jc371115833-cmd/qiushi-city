#requires -Version 7.2
# Transfer a tested Linux/amd64 image without rebuilding it on the origin.
[CmdletBinding(SupportsShouldProcess)]
param(
    [Parameter(Mandatory)][ValidatePattern('^[A-Za-z0-9][A-Za-z0-9_.-]*\z')][string]$Target,
    [Parameter(Mandatory)][ValidatePattern('^[A-Za-z0-9][A-Za-z0-9_.-]*\z')][string]$ExpectedHost,
    [ValidatePattern('^/(opt|srv)(/[A-Za-z0-9_-]+)*/qiushi-city\z', Options='None')][string]$InstallRoot = '/opt/qiushi-city',
    [Parameter(Mandatory)][ValidatePattern('^[a-z0-9][a-z0-9.-]*\.[a-z]+\z', Options='None')][string]$Domain,
    [Parameter(Mandatory)][ValidatePattern('^[A-Za-z0-9][A-Za-z0-9_.-]{0,126}\z')][string]$ReleaseId,
    [Parameter(Mandatory)][ValidatePattern('^[a-f0-9]{40}\z')][string]$Revision,
    [Parameter(Mandatory)][ValidatePattern('^sha256:[a-f0-9]{64}\z')][string]$ImageId,
    [Parameter(Mandatory)][ValidatePattern('^[a-f0-9]{64}\z')][string]$ImageHash,
    [Parameter(Mandatory)][string]$Bundle
)
$ErrorActionPreference = 'Stop'
$Bundle = (Resolve-Path -LiteralPath $Bundle).Path
$repo = Split-Path -Path $PSScriptRoot -Parent
$relative = [IO.Path]::GetRelativePath($repo,$Bundle)
if (![IO.Path]::IsPathRooted($relative) -and $relative -notmatch '^\.\.[\\/]') { throw 'Use a private bundle outside this checkout' }
$utf8 = [Text.UTF8Encoding]::new($false)
function Write-QiushiMetadata([string]$Name,[string]$Value) {
    [IO.File]::WriteAllText((Join-Path $Bundle $Name), $Value + "`n", $utf8)
}
function Get-QiushiDigest([string]$Name) {
    (Get-FileHash -LiteralPath (Join-Path $Bundle $Name) -Algorithm SHA256).Hash.ToLowerInvariant()
}
$required = 'origin.conf','compose.yaml','activate.sh','image.tar'
foreach ($name in $required) {
    if (!(Test-Path -LiteralPath (Join-Path $Bundle $name) -PathType Leaf)) { throw "Missing $name" }
}
if ((Get-QiushiDigest 'image.tar') -ne $ImageHash) { throw 'Image archive mismatch' }
$origin = Get-Content -LiteralPath (Join-Path $Bundle 'origin.conf') -Raw
if (!$origin.Contains("server_name $Domain;") -or $origin -match 'GAME_FQDN|GATEWAY_IPV4|WEB_PORT') {
    throw 'Render origin.conf in the private bundle before deployment'
}
$ports = [regex]::Matches($origin,'(?m)^\s*proxy_pass http://127\.0\.0\.1:([1-9][0-9]{3,4});\s*$')
if ($ports.Count -ne 1) { throw 'Expected exactly one loopback upstream' }
$port = [int]$ports[0].Groups[1].Value
if ($port -lt 1024 -or $port -gt 65535) {
    throw 'Expected one loopback upstream on an unprivileged port'
}
if ($ImageId -cnotmatch '^sha256:[a-f0-9]{64}\z') { throw 'Use a lowercase image ID' }
if ([IO.File]::ReadAllText((Join-Path $Bundle 'activate.sh')).Contains("`r")) { throw 'Use LF line endings for activate.sh' }
if (!$PSCmdlet.ShouldProcess("$Target ($ExpectedHost)", "Install $ReleaseId for $Domain")) { return }
$opts = @('-o','BatchMode=yes','-o','StrictHostKeyChecking=yes','-o','ForwardAgent=no')
$hostName = ssh @opts $Target hostname
if ($LASTEXITCODE -or $hostName -cne $ExpectedHost) { throw 'Wrong SSH target' }
Write-QiushiMetadata DOMAIN $Domain
Write-QiushiMetadata RELEASE $ReleaseId
Write-QiushiMetadata REVISION $Revision
Write-QiushiMetadata IMAGE_ID $ImageId
Write-QiushiMetadata IMAGE_SHA256 "$($ImageHash.ToLowerInvariant())  image.tar"
$names = @('DOMAIN','REVISION','IMAGE_ID','IMAGE_SHA256','compose.yaml','activate.sh','origin.conf','RELEASE')
$records = foreach ($name in $names) { "$(Get-QiushiDigest $name)  $name" }
Write-QiushiMetadata SHA256SUMS ($records -join "`n")
$manifest = Get-QiushiDigest SHA256SUMS
$files = $names + @('SHA256SUMS','image.tar')
$paths = foreach ($name in $files) { Join-Path $Bundle $name }
$incoming = '.cache/qiushi-city/' + [guid]::NewGuid().ToString('N')
$dest = "$InstallRoot/releases/$ReleaseId"
ssh @opts $Target "set -eu; test x`$(hostname) = x$ExpectedHost; umask 077; mkdir -p .cache/qiushi-city; mkdir $incoming"
if ($LASTEXITCODE) { throw 'Unable to stage this release' }
scp @opts @paths "${Target}:$incoming/"
if ($LASTEXITCODE) { throw 'Archive transfer failed' }
# Verify fixed filenames in a fresh root-owned directory before executing anything from the bundle.
$install = @(
    'set -eu'
    'umask 077'
    "mkdir -p $InstallRoot/releases"
    "mkdir $dest"
    "install -m 600 -t $dest $($files -join ' ')"
    "cd $dest"
    "test `$(sha256sum SHA256SUMS | cut -c1-64) = $manifest"
    'sha256sum -c SHA256SUMS'
    'sha256sum -c IMAGE_SHA256'
    'bash ./activate.sh deploy'
) -join '; '
ssh -tt @opts $Target "set -eu; test x`$(hostname) = x$ExpectedHost; cd $incoming; sudo /bin/bash -c '$install'"
if ($LASTEXITCODE) { throw "Check installation, active version and staging directory $incoming" }
Write-Output "Verify https://$Domain/healthz through the gateway. Staging path is $incoming."
