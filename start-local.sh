#!/usr/bin/env bash
# Start Santa Picasso in OFFLINE mode (Firebase Emulator) on macOS / Linux.
# Usage: ./start-local.sh          serve the downloaded offline build (stop: Ctrl+C, room data is saved to emulator-data/)
#        ./start-local.sh update   while online: download the latest build into offline/
set -euo pipefail
cd "$(dirname "$0")"

PORT_WEB=5000
PROJECT=santa-picasso
PKG_URL="${SANTA_PKG_URL:-https://github.com/anhquande/santa-picasso/releases/download/offline-latest/santa-picasso-offline.zip}"

say() { printf '%s\n' "$*"; }
fail() { say "❌ $*"; exit 1; }
info_of() { node -e 'const i=require(process.argv[1]);console.log(i.version+" (commit "+i.commit+", "+i.date+")")' "$PWD/$1"; }
unpack() { if command -v unzip >/dev/null 2>&1; then unzip -q "$1" -d "$2"; else python3 -m zipfile -e "$1" "$2"; fi; }

# --- update: download the latest offline build (needs internet) ---
if [ "${1:-}" = "update" ]; then
  command -v node >/dev/null 2>&1 || fail "Node.js not found (version 20 or newer required): https://nodejs.org"
  say "⬇️  Downloading the latest offline build…"
  rm -rf offline.tmp; mkdir -p offline.tmp
  curl -fL --retry 3 -o offline.tmp/package.zip "$PKG_URL" || { rm -rf offline.tmp; fail "Download failed. The offline build in offline/ (if any) was kept."; }
  mkdir -p offline.tmp/pkg && unpack offline.tmp/package.zip offline.tmp/pkg || { rm -rf offline.tmp; fail "The download is damaged. The offline build in offline/ (if any) was kept."; }
  [ -f offline.tmp/pkg/build-info.json ] || { rm -rf offline.tmp; fail "The download is not an offline build. The offline build in offline/ (if any) was kept."; }
  rm -rf offline && mv offline.tmp/pkg offline && rm -rf offline.tmp
  say "✅ Offline build $(info_of offline/build-info.json) is ready. Start the game with: ./start-local.sh"
  exit 0
fi
[ -z "${1:-}" ] || fail "Unknown option: $1 (use no option, or: update)"

# --- Check required tools ---
command -v node >/dev/null 2>&1 || fail "Node.js not found (version 20 or newer required): https://nodejs.org"
command -v java >/dev/null 2>&1 || fail "Java not found (JDK 21 or newer required): https://adoptium.net"
if command -v firebase >/dev/null 2>&1; then FB=(firebase)
else say "⚠️  firebase-tools is not installed globally, using npx (needs internet the first time)."; FB=(npx --yes firebase-tools@15); fi

# --- The offline build (downloaded with "update") ---
if [ ! -f offline/build-info.json ] || [ ! -f offline/firebase.json ]; then
  say "❌ No offline build found. While online, run \"./start-local.sh update\" once, then start again."
  exit 1
fi
# Custom pictures stay in the game folder's assets/custom/; the build serves them through a link.
mkdir -p assets/custom offline/site/assets
if [ ! -e offline/site/assets/custom ]; then
  ln -s "$PWD/assets/custom" offline/site/assets/custom 2>/dev/null || cp -R assets/custom offline/site/assets/custom
fi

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
say "   Serving offline build $(info_of offline/build-info.json)"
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

ARGS=(emulators:start --config offline/firebase.json --project "$PROJECT" --export-on-exit "$PWD/emulator-data")
[ -d emulator-data ] && ARGS+=(--import "$PWD/emulator-data")
exec "${FB[@]}" "${ARGS[@]}"
