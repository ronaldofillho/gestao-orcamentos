#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
address=${1:-127.0.0.1}
case "$address" in *[!0-9.]*|'') printf '%s\n' 'Informe um endereço IPv4, por exemplo 10.252.8.115.' >&2; exit 1;; esac
printf '%s\n' "$address" | awk -F. 'NF != 4 { exit 1 } { for (i=1; i<=4; i++) if ($i !~ /^[0-9]+$/ || $i > 255 || ($i ~ /^0[0-9]/)) exit 1; if (!($1 == 10 || ($1 == 172 && $2 >= 16 && $2 <= 31) || ($1 == 192 && $2 == 168) || ($1 == 127 && $2 == 0 && $3 == 0 && $4 == 1))) exit 1 }' || { printf '%s\n' 'Use um IPv4 privado válido ou 127.0.0.1.' >&2; exit 1; }
if [ -f .env ] && grep -Eq '^(POSTGRES_PASSWORD|APP_ORIGIN|APP_BIND_ADDRESS)=' .env; then
  printf '%s\n' 'A configuração Docker já existe em .env e foi preservada. Para mudar o endereço, edite APP_ORIGIN e APP_BIND_ADDRESS nesse arquivo.'
  exit 0
fi
if [ -f .env.local ]; then
  password=$(sed -n 's/^POSTGRES_PASSWORD=//p' .env.local)
  case "$password" in *[!0-9a-fA-F]*|'') printf '%s\n' 'Não foi possível aproveitar a senha de .env.local; verifique o arquivo.' >&2; exit 1;; esac
else
  command -v openssl >/dev/null 2>&1 || { printf '%s\n' 'Instale OpenSSL para gerar a senha do banco.' >&2; exit 1; }
  password=$(openssl rand -hex 24)
fi
umask 077
touch .env
chmod 600 .env
printf '\nPOSTGRES_PASSWORD=%s\nAPP_ORIGIN=http://%s:3000\nAPP_BIND_ADDRESS=%s\n' "$password" "$address" "$address" >> .env
printf '%s\n' 'Configuração criada em .env. Não compartilhe esse arquivo.'
