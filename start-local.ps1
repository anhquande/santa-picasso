# Chạy Santa Picasso ở chế độ OFFLINE (Firebase Emulator) trên Windows.
# Dùng: bấm đúp start-local.bat   (dừng: Ctrl+C, dữ liệu phòng được lưu vào emulator-data\)
$ErrorActionPreference = 'Stop'
Set-Location -Path $PSScriptRoot
$PortWeb = 5000
$Project = 'santa-picasso'

function Fail($msg) { Write-Host "X $msg" -ForegroundColor Red; Read-Host 'Bam Enter de dong'; exit 1 }

# --- Kiểm tra công cụ ---
if (-not (Get-Command node -ErrorAction SilentlyContinue)) { Fail 'Chua co Node.js (can ban 20 tro len): https://nodejs.org' }
if (-not (Get-Command java -ErrorAction SilentlyContinue)) { Fail 'Chua co Java (can JDK 21 tro len): https://adoptium.net' }
$fb = Get-Command firebase -ErrorAction SilentlyContinue
if ($fb) { $fbCmd = 'firebase'; $fbPre = @() }
else { Write-Host '! Chua cai firebase-tools toan cuc, dung npx (lan dau can internet).' -ForegroundColor Yellow; $fbCmd = 'npx'; $fbPre = @('--yes', 'firebase-tools') }

# --- Tìm IP LAN: ưu tiên card mạng có gateway, chỉ lấy IP nội bộ ---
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
Write-Host 'Santa Picasso: che do OFFLINE' -ForegroundColor Green
Write-Host "  May C (laptop nay):  $hostUrl"
if ($lanIp) { Write-Host "  iPad (cung WLAN):    http://${lanIp}:$PortWeb/   (hoac quet QR tren may C)" }
else { Write-Host '  ! Khong tim duoc IP LAN. QR se dung EMULATOR.lanHost trong js\config.js.' -ForegroundColor Yellow }
Write-Host '  Xem du lieu:         http://localhost:4000/'
Write-Host "  Nho mo cong $PortWeb va 9000 tren tuong lua (xem README). Dung: Ctrl+C"
Write-Host ''

# --- Mở trình duyệt khi web sẵn sàng (chạy nền) ---
$opener = @"
for (`$i = 0; `$i -lt 120; `$i++) {
  try { `$c = New-Object Net.Sockets.TcpClient('127.0.0.1', $PortWeb); `$c.Close(); Start-Process '$hostUrl'; break } catch { Start-Sleep -Seconds 1 }
}
"@
Start-Process powershell -WindowStyle Hidden -ArgumentList @('-NoProfile', '-Command', $opener)

$fbArgs = $fbPre + @('emulators:start', '--project', $Project, '--export-on-exit', './emulator-data')
if (Test-Path 'emulator-data') { $fbArgs += @('--import', './emulator-data') }
& $fbCmd @fbArgs
