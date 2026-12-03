#!/usr/bin/env bash
# Run on the VPS (piped over ssh). Adds SESSION_SECRET to the website's .env if it
# is missing or too short, then restarts the app. Never prints the secret.
set -euo pipefail

echo "==> Looking for the 5 August Transport project..."
DIR=""
for f in $(find /root /home /var/www /opt /srv -maxdepth 4 -name package.json -not -path "*/node_modules/*" 2>/dev/null); do
  if grep -q '"five-august-app"' "$f"; then DIR="$(dirname "$f")"; break; fi
done
if [ -z "$DIR" ]; then
  echo "!! Project not found under /root /home /var/www /opt /srv. Nothing changed."
  exit 1
fi
echo "    found: $DIR"
cd "$DIR"
touch .env

CUR="$(grep -E '^SESSION_SECRET=' .env | tail -1 | cut -d= -f2- | tr -d '"' || true)"
if [ "${#CUR}" -ge 32 ]; then
  echo "==> SESSION_SECRET already set (${#CUR} chars). Leaving it unchanged so nobody gets logged out."
  CHANGED=0
else
  cp .env ".env.bak.$(date +%Y%m%d%H%M%S)"
  NEW="$(openssl rand -hex 48 2>/dev/null || head -c 48 /dev/urandom | od -An -tx1 | tr -d ' \n')"
  sed -i '/^SESSION_SECRET=/d' .env
  [ -n "$(tail -c1 .env)" ] && echo >> .env
  echo "SESSION_SECRET=\"$NEW\"" >> .env
  chmod 600 .env
  echo "==> SESSION_SECRET written to $DIR/.env (${#NEW} chars). Backup of old .env saved next to it."
  CHANGED=1
fi

if [ "$CHANGED" = 0 ]; then exit 0; fi

echo "==> Restarting the website..."
if command -v pm2 >/dev/null 2>&1 && pm2 jlist 2>/dev/null | grep -q "$DIR"; then
  pm2 jlist | node -e '
    const d=process.argv[1];let s="";process.stdin.on("data",c=>s+=c).on("end",()=>{
    for(const p of JSON.parse(s)) if((p.pm2_env.pm_cwd||"").startsWith(d)) console.log(p.name)})' "$DIR" |
    while read -r name; do pm2 restart "$name" --update-env; done
  pm2 save >/dev/null 2>&1 || true
  echo "    restarted with pm2"
elif SVC="$(grep -lsr "$DIR" /etc/systemd/system/*.service 2>/dev/null | head -1)" && [ -n "$SVC" ]; then
  systemctl restart "$(basename "$SVC")"
  echo "    restarted systemd service $(basename "$SVC")"
else
  echo "!! Could not tell how the site is run (no pm2 process or systemd service for $DIR)."
  echo "   Restart it the way you normally start it, so it reads the new .env."
fi
echo "==> Done."
