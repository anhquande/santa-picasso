# Start Santa Picasso in OFFLINE mode (Firebase Emulator) on Windows.
# Usage: double-click start-local.bat   (stop: Ctrl+C, room data is saved to emulator-data\)
$ErrorActionPreference = 'Stop'
Set-Location -Path $PSScriptRoot
$PortWeb = 5000
$Project = 'santa-picasso'

function Fail($msg) { Write-Host "X $msg" -ForegroundColor Red; Read-Host 'Press Enter to close'; exit 1 }

# --- Check required tools ---
if (-not (Get-Command node -ErrorAction SilentlyContinue)) { Fail 'Node.js not found (version 20 or newer required): https://nodejs.org' }
if (-not (Get-Command java -ErrorAction SilentlyContinue)) { Fail 'Java not found (JDK 21 or newer required): https://adoptium.net' }
$fb = Get-Command firebase -ErrorAction SilentlyContinue
if ($fb) { $fbCmd = 'firebase'; $fbPre = @() }
else { Write-Host '! firebase-tools is not installed globally, using npx (needs internet the first time).' -ForegroundColor Yellow; $fbCmd = 'npx'; $fbPre = @('--yes', 'firebase-tools') }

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

$fbArgs = $fbPre + @('emulators:start', '--project', $Project, '--export-on-exit', './emulator-data')
if (Test-Path 'emulator-data') { $fbArgs += @('--import', './emulator-data') }
& $fbCmd @fbArgs
