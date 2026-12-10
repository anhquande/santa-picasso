#!/usr/bin/env bash
# Chạy Santa Picasso ở chế độ OFFLINE (Firebase Emulator) trên macOS / Linux.
# Dùng: ./start-local.sh        (dừng: Ctrl+C, dữ liệu phòng được lưu vào emulator-data/)
set -euo pipefail
cd "$(dirname "$0")"

PORT_WEB=5000
PROJECT=santa-picasso

say() { printf '%s\n' "$*"; }
fail() { say "❌ $*"; exit 1; }

# --- Kiểm tra công cụ ---
command -v node >/dev/null 2>&1 || fail "Chưa có Node.js (cần bản 20 trở lên): https://nodejs.org"
command -v java >/dev/null 2>&1 || fail "Chưa có Java (cần JDK 21 trở lên): https://adoptium.net"
if command -v firebase >/dev/null 2>&1; then FB=(firebase)
else say "⚠️  Chưa cài firebase-tools toàn cục, dùng npx (lần đầu cần internet)."; FB=(npx --yes firebase-tools); fi

# --- Tìm IP LAN của laptop ---
LAN_IP=""
if command -v ipconfig >/dev/null 2>&1 && [ "$(uname)" = "Darwin" ]; then
  for i in en0 en1 en2 en3 en4; do LAN_IP=$(ipconfig getifaddr "$i" 2>/dev/null || true); [ -n "$LAN_IP" ] && break; done
fi
if [ -z "$LAN_IP" ] && command -v ip >/dev/null 2>&1; then
  LAN_IP=$(ip -4 route get 1.1.1.1 2>/dev/null | awk '{for(i=1;i<=NF;i++) if($i=="src"){print $(i+1); exit}}' || true)
fi
if [ -z "$LAN_IP" ] && command -v hostname >/dev/null 2>&1; then
  LAN_IP=$(hostname -I 2>/dev/null | awk '{print $1}' || true)
fi

HOST_URL="http://localhost:$PORT_WEB/"
[ -n "$LAN_IP" ] && HOST_URL="http://localhost:$PORT_WEB/?lan=$LAN_IP"

say ""
say "🎅 Santa Picasso: chế độ OFFLINE"
say "   Máy C (laptop này):  $HOST_URL"
if [ -n "$LAN_IP" ]; then say "   iPad (cùng WLAN):    http://$LAN_IP:$PORT_WEB/   (hoặc quét QR trên máy C)"
else say "   ⚠️  Không tìm được IP LAN. Kiểm tra kết nối WLAN; QR sẽ dùng EMULATOR.lanHost trong js/config.js."; fi
say "   Xem dữ liệu:         http://localhost:4000/"
say "   Nhớ mở cổng $PORT_WEB và 9000 trên tường lửa. Dừng: Ctrl+C"
say ""

# --- Mở trình duyệt khi web sẵn sàng ---
(
  for _ in $(seq 1 120); do
    if (exec 3<>"/dev/tcp/127.0.0.1/$PORT_WEB") 2>/dev/null; then
      if command -v open >/dev/null 2>&1 && [ "$(uname)" = "Darwin" ]; then open "$HOST_URL"
      elif command -v xdg-open >/dev/null 2>&1; then xdg-open "$HOST_URL" >/dev/null 2>&1 || true; fi
      exit 0
    fi
    sleep 1
  done
) &

ARGS=(emulators:start --project "$PROJECT" --export-on-exit ./emulator-data)
[ -d emulator-data ] && ARGS+=(--import ./emulator-data)
exec "${FB[@]}" "${ARGS[@]}"
