#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
if [ -e .env.local ]; then
  printf '%s\n' 'O arquivo .env.local já existe e foi preservado.'
  exit 0
fi
if ! command -v openssl >/dev/null 2>&1; then
  printf '%s\n' 'OpenSSL é necessário para gerar a senha de teste.' >&2
  exit 1
fi
umask 077
password=$(openssl rand -hex 24)
(set -C; printf 'POSTGRES_PASSWORD=%s\nAPP_ORIGIN=http://127.0.0.1:3000\n' "$password" > .env.local)
printf '%s\n' 'Arquivo .env.local criado com uma senha aleatória para testes.'
