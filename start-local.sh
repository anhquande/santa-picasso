#!/usr/bin/env bash
# Start Santa Picasso in OFFLINE mode (Firebase Emulator) on macOS / Linux.
# Usage: ./start-local.sh        (stop: Ctrl+C, room data is saved to emulator-data/)
set -euo pipefail
cd "$(dirname "$0")"

PORT_WEB=5000
PROJECT=santa-picasso

say() { printf '%s\n' "$*"; }
fail() { say "❌ $*"; exit 1; }

# --- Check required tools ---
command -v node >/dev/null 2>&1 || fail "Node.js not found (version 20 or newer required): https://nodejs.org"
command -v java >/dev/null 2>&1 || fail "Java not found (JDK 21 or newer required): https://adoptium.net"
if command -v firebase >/dev/null 2>&1; then FB=(firebase)
else say "⚠️  firebase-tools is not installed globally, using npx (needs internet the first time)."; FB=(npx --yes firebase-tools); fi

# --- Find the laptop's LAN IP ---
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
say "🎅 Santa Picasso: OFFLINE mode"
say "   Host screen (this laptop): $HOST_URL"
if [ -n "$LAN_IP" ]; then say "   iPads (same Wi-Fi):        http://$LAN_IP:$PORT_WEB/   (or scan the QR code on the host screen)"
else say "   ⚠️  Could not find the LAN IP. Check the Wi-Fi connection; QR codes will use EMULATOR.lanHost from js/config.js."; fi
say "   Emulator data:             http://localhost:4000/"
say "   Make sure ports $PORT_WEB and 9000 are open in the firewall (see README). Stop: Ctrl+C"
say ""

# --- Open the browser once the web server is up ---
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
