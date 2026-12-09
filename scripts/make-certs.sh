#!/usr/bin/env sh
# Локальный CA и сертификат сервера для доступа с телефона по Wi-Fi.
# Использование: scripts/make-certs.sh 192.168.0.12 [другие IP]
set -eu

if [ "$#" -lt 1 ]; then
  echo "usage: $0 <lan-ip> [more-ips...]" >&2
  exit 1
fi

OUT="$(dirname "$0")/../nginx/certs"
mkdir -p "$OUT"
cd "$OUT"

openssl req -x509 -newkey rsa:2048 -nodes -days 825 \
  -keyout ca.key -out ca.crt -subj "/CN=AI Fitness Local CA"

openssl req -newkey rsa:2048 -nodes \
  -keyout server.key -out server.csr -subj "/CN=ai-fitness.local"

SAN="DNS:localhost,DNS:ai-fitness.local,IP:127.0.0.1"
for ip in "$@"; do
  SAN="$SAN,IP:$ip"
done
printf 'subjectAltName=%s\nbasicConstraints=CA:FALSE\nkeyUsage=digitalSignature,keyEncipherment\nextendedKeyUsage=serverAuth\n' "$SAN" > san.ext

openssl x509 -req -in server.csr -CA ca.crt -CAkey ca.key -CAcreateserial \
  -out server.crt -days 825 -extfile san.ext

rm -f server.csr san.ext ca.srl
chmod 600 ca.key server.key

echo "Готово: $(pwd)"
echo "Установите ca.crt на телефон (см. README, раздел «С телефона»)."
