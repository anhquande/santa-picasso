# Start Santa Picasso in OFFLINE mode (Firebase Emulator) on Windows.
# Usage: double-click start-local.bat           serve the downloaded offline build (stop: Ctrl+C, room data is saved to emulator-data\)
#        start-local.bat update (in a terminal)  while online: download the latest build into offline\
param([string]$Action = '')
$ErrorActionPreference = 'Stop'
Set-Location -Path $PSScriptRoot
$PortWeb = 5000
$Project = 'santa-picasso'
$PkgUrl = 'https://github.com/anhquande/santa-picasso/releases/download/offline-latest/santa-picasso-offline.zip'
if ($env:SANTA_PKG_URL) { $PkgUrl = $env:SANTA_PKG_URL }

function Fail($msg) { Write-Host "X $msg" -ForegroundColor Red; Read-Host 'Press Enter to close'; exit 1 }
function BuildInfo($dir) { $i = Get-Content -Raw -Path (Join-Path $dir 'build-info.json') | ConvertFrom-Json; "$($i.version) (commit $($i.commit), $($i.date))" }

# --- update: download the latest offline build (needs internet) ---
if ($Action -eq 'update') {
  Write-Host 'Downloading the latest offline build...'
  $tmp = Join-Path $PSScriptRoot 'offline.tmp'
  if (Test-Path $tmp) { Remove-Item -Recurse -Force $tmp }
  New-Item -ItemType Directory -Path $tmp | Out-Null
  $zip = Join-Path $tmp 'package.zip'; $pkg = Join-Path $tmp 'pkg'
  try {
    [Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
    $ProgressPreference = 'SilentlyContinue'
    Invoke-WebRequest -Uri $PkgUrl -OutFile $zip -UseBasicParsing
  } catch { Remove-Item -Recurse -Force $tmp; Fail 'Download failed. The offline build in offline\ (if any) was kept.' }
  try { Expand-Archive -Path $zip -DestinationPath $pkg -Force }
  catch { Remove-Item -Recurse -Force $tmp; Fail 'The download is damaged. The offline build in offline\ (if any) was kept.' }
  if (-not (Test-Path (Join-Path $pkg 'build-info.json'))) { Remove-Item -Recurse -Force $tmp; Fail 'The download is not an offline build. The offline build in offline\ (if any) was kept.' }
  if (Test-Path 'offline') { Remove-Item -Recurse -Force 'offline' }
  Move-Item -Path $pkg -Destination 'offline'
  Remove-Item -Recurse -Force $tmp
  Write-Host "Offline build $(BuildInfo 'offline') is ready. Start the game with: start-local.bat" -ForegroundColor Green
  exit 0
}
if ($Action) { Fail "Unknown option: $Action (use no option, or: update)" }

# --- Check required tools ---
if (-not (Get-Command node -ErrorAction SilentlyContinue)) { Fail 'Node.js not found (version 20 or newer required): https://nodejs.org' }
if (-not (Get-Command java -ErrorAction SilentlyContinue)) { Fail 'Java not found (JDK 21 or newer required): https://adoptium.net' }
$fb = Get-Command firebase -ErrorAction SilentlyContinue
if ($fb) { $fbCmd = 'firebase'; $fbPre = @() }
else { Write-Host '! firebase-tools is not installed globally, using npx (needs internet the first time).' -ForegroundColor Yellow; $fbCmd = 'npx'; $fbPre = @('--yes', 'firebase-tools@15') }

# --- The offline build (downloaded with "update") ---
if (-not (Test-Path 'offline\build-info.json') -or -not (Test-Path 'offline\firebase.json')) {
  Fail 'No offline build found. While online, run "start-local.bat update" once, then start again.'
}
# Custom pictures stay in the game folder's assets\custom\; the build serves them through a junction.
New-Item -ItemType Directory -Force -Path 'assets\custom', 'offline\site\assets' | Out-Null
$link = Join-Path $PSScriptRoot 'offline\site\assets\custom'
if (-not (Test-Path $link)) {
  try { New-Item -ItemType Junction -Path $link -Target (Join-Path $PSScriptRoot 'assets\custom') | Out-Null }
  catch { Copy-Item -Recurse -Path 'assets\custom' -Destination $link }
}

# --- Find the LAN IP: prefer the adapter with a gateway, private addresses only ---
$isPrivate = { param($ip) $ip -match '^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)' }
$lanIp = $null
try {
  $lanIp = Get-NetIPConfiguration | Where-Object { $_.IPv4DefaultGateway -and $_.NetAdapter.Status -eq 'Up' } |
    ForEach-Object { $_.IPv4Address.IPAddress } | Where-Object { & $isPrivate $_ } | Select-Object -First 1
  if (-not $lanIp) {
    $lanIp = Get-NetIPAddress -AddressFamily IPv4 | Where-Object { & $isPrivate $_.IPAddress } |
      Select-Object -ExpandProperty IPAddress -First 1
  }
} catch { }

$hostUrl = "http://localhost:$PortWeb/"
if ($lanIp) { $hostUrl = "http://localhost:$PortWeb/?lan=$lanIp" }

Write-Host ''
Write-Host 'Santa Picasso: OFFLINE mode' -ForegroundColor Green
Write-Host "  Serving offline build $(BuildInfo 'offline')"
Write-Host "  Host screen (this laptop): $hostUrl"
if ($lanIp) { Write-Host "  iPads (same Wi-Fi):        http://${lanIp}:$PortWeb/   (or scan the QR code on the host screen)" }
else { Write-Host '  ! Could not find the LAN IP. QR codes will use EMULATOR.lanHost from js\config.js.' -ForegroundColor Yellow }
Write-Host '  Emulator data:             http://localhost:4000/'
Write-Host "  Make sure ports $PortWeb and 9000 are open in the firewall (see README). Stop: Ctrl+C"
Write-Host ''

# --- Open the browser once the web server is up (in the background) ---
$opener = @"
for (`$i = 0; `$i -lt 120; `$i++) {
  try { `$c = New-Object Net.Sockets.TcpClient('127.0.0.1', $PortWeb); `$c.Close(); Start-Process '$hostUrl'; break } catch { Start-Sleep -Seconds 1 }
}
"@
Start-Process powershell -WindowStyle Hidden -ArgumentList @('-NoProfile', '-Command', $opener)

$data = Join-Path $PSScriptRoot 'emulator-data'
$fbArgs = $fbPre + @('emulators:start', '--config', 'offline\firebase.json', '--project', $Project, '--export-on-exit', $data)
if (Test-Path $data) { $fbArgs += @('--import', $data) }
& $fbCmd @fbArgs
