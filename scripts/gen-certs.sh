#!/bin/sh
# Запускается контейнером `certs` из docker-compose.
# Создаёт локальный CA (один раз) и сертификат сервера под LAN_IPS.
# При смене IP перевыпускает только сертификат сервера, CA остаётся, поэтому
# телефон не нужно переустанавливать.
set -eu

OUT="${OUT:-/out}"
LAN_IPS="${LAN_IPS:-}"
CA_DIR="$OUT/ca"
TLS_DIR="$OUT/tls"
mkdir -p "$CA_DIR" "$TLS_DIR"

if [ ! -f "$CA_DIR/ca.crt" ]; then
  openssl req -x509 -newkey rsa:2048 -nodes -days 3650 \
    -keyout "$CA_DIR/ca.key" -out "$CA_DIR/ca.crt" \
    -subj "/CN=AI Fitness Local CA"
  echo "created local CA"
fi

ID="localhost,127.0.0.1,$LAN_IPS"
if [ -f "$TLS_DIR/server.crt" ] && [ "$(cat "$TLS_DIR/server.id" 2>/dev/null)" = "$ID" ]; then
  echo "server certificate is up to date"
  exit 0
fi

SAN="DNS:localhost,DNS:ai-fitness.local,IP:127.0.0.1"
for ip in $(echo "$LAN_IPS" | tr ',' ' '); do
  [ -n "$ip" ] && SAN="$SAN,IP:$ip"
done

openssl req -newkey rsa:2048 -nodes \
  -keyout "$TLS_DIR/server.key" -out "$TLS_DIR/server.csr" -subj "/CN=ai-fitness.local"
printf 'subjectAltName=%s\nbasicConstraints=CA:FALSE\nkeyUsage=digitalSignature,keyEncipherment\nextendedKeyUsage=serverAuth\n' "$SAN" > "$TLS_DIR/san.ext"
openssl x509 -req -in "$TLS_DIR/server.csr" -CA "$CA_DIR/ca.crt" -CAkey "$CA_DIR/ca.key" \
  -CAcreateserial -out "$TLS_DIR/server.crt" -days 825 -extfile "$TLS_DIR/san.ext"
rm -f "$TLS_DIR/server.csr" "$TLS_DIR/san.ext" "$CA_DIR/ca.srl"
echo "$ID" > "$TLS_DIR/server.id"
chmod 644 "$CA_DIR/ca.crt" "$TLS_DIR/server.crt"
chmod 600 "$CA_DIR/ca.key" "$TLS_DIR/server.key"
echo "server certificate issued for: $ID"
