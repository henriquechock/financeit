#!/usr/bin/env bash
# Migração do FinanceIT para um Supabase de HOMOLOGAÇÃO a partir do backup do Lovable Cloud.
# A produção continua no Lovable Cloud: este script recusa o projeto de produção.
#
# Variáveis:
#   HOMOLOG_DB_URL      conexão do Postgres do projeto de homologação (Session pooler ou direta, usuário postgres)
#   HOMOLOG_PROJECT_REF ref do projeto de homologação (precisa aparecer em HOMOLOG_DB_URL)
#   BACKUP              caminho do arquivo .backup exportado do Lovable Cloud
# Etapas (rode na ordem): estrutura | dados | verificar | migracoes-novas
set -euo pipefail

PROD_REF="fmpzsehswnodnedohmvz"   # Lovable Cloud (produção) — ver supabase/config.toml
RAIZ="$(cd "$(dirname "$0")/../.." && pwd)"
AQUI="$RAIZ/scripts/homologacao"
NOVAS_PREFIXO="202612"            # migrações ainda não aplicadas em produção no backup de 06/12/2026

: "${HOMOLOG_DB_URL:?defina HOMOLOG_DB_URL}"
: "${HOMOLOG_PROJECT_REF:?defina HOMOLOG_PROJECT_REF}"
case "$HOMOLOG_DB_URL" in *"$PROD_REF"*) echo "RECUSADO: a URL aponta para a produção ($PROD_REF)." >&2; exit 1;; esac
[ "$HOMOLOG_PROJECT_REF" != "$PROD_REF" ] || { echo "RECUSADO: ref de produção." >&2; exit 1; }
case "$HOMOLOG_DB_URL" in *"$HOMOLOG_PROJECT_REF"*) ;; *) [ "${PERMITIR_URL_SEM_REF:-}" = 1 ] || { echo "RECUSADO: HOMOLOG_DB_URL não contém $HOMOLOG_PROJECT_REF." >&2; exit 1; };; esac

PSQL=(psql "$HOMOLOG_DB_URL" -X -q -v ON_ERROR_STOP=1)

aplicar_migracao() {  # $1 arquivo, $2 versão, $3 nome
  local ja; ja=$("${PSQL[@]}" -tAc "SELECT 1 FROM supabase_migrations.schema_migrations WHERE version = '$2'")
  if [ "$ja" = 1 ]; then echo "  já aplicada: $2"; return; fi
  { cat "$1"; echo; echo "INSERT INTO supabase_migrations.schema_migrations(version, name, statements) VALUES ('$2', '$3', ARRAY[]::text[]);"; } \
    | "${PSQL[@]}" --single-transaction -f - && echo "  aplicada: $2 $3"
}

estrutura() {
  local n; n=$("${PSQL[@]}" -tAc "SELECT count(*) FROM pg_tables WHERE schemaname = 'public'")
  [ "$n" = 0 ] || { echo "RECUSADO: o schema public do destino já tem $n tabela(s). Use um projeto de homologação limpo." >&2; exit 1; }
  "${PSQL[@]}" -c "CREATE SCHEMA IF NOT EXISTS supabase_migrations; CREATE TABLE IF NOT EXISTS supabase_migrations.schema_migrations(version text PRIMARY KEY, statements text[], name text);"
  for f in "$RAIZ"/supabase/migrations/*.sql; do
    b=$(basename "$f" .sql); v=${b%%_*}
    [[ "$v" == "$NOVAS_PREFIXO"* ]] && continue
    aplicar_migracao "$f" "$v" "${b#*_}"
  done
  # pagamentos_cartao foi criada pelo Drizzle, fora de supabase/migrations
  "${PSQL[@]}" --single-transaction \
    -c "CREATE SCHEMA IF NOT EXISTS drizzle; CREATE TABLE IF NOT EXISTS drizzle.__drizzle_migrations(id serial PRIMARY KEY, hash text NOT NULL, created_at bigint);" \
    -f "$RAIZ/drizzle/migrations/0000_create_pagamentos_cartao.sql" && echo "  aplicada: drizzle 0000_create_pagamentos_cartao"
}

preparar_carga() {
  : "${BACKUP:?defina BACKUP}"
  TMP=$(mktemp -d); trap 'rm -rf "$TMP"' EXIT
  python3 -I "$AQUI/pgdump_reader.py" "$BACKUP" "$TMP/extraido" >/dev/null
  python3 -I "$AQUI/gerar_carga.py" "$TMP/extraido" "$TMP/carga" >/dev/null
}

dados() {
  local n; n=$("${PSQL[@]}" -tAc "SELECT (SELECT count(*) FROM auth.users) + (SELECT count(*) FROM public.lancamentos)")
  [ "$n" = 0 ] || { echo "RECUSADO: destino já tem usuários ou lançamentos ($n linhas)." >&2; exit 1; }
  preparar_carga
  "${PSQL[@]}" --single-transaction -f "$TMP/carga/carga_dados.sql" && echo "  dados carregados"
}

verificar() {
  preparar_carga
  psql "$HOMOLOG_DB_URL" -X -q -v ON_ERROR_STOP=1 -P pager=off -f "$TMP/carga/esperado.sql" -f "$AQUI/verificar.sql"
}

migracoes_novas() {
  for f in "$RAIZ"/supabase/migrations/"$NOVAS_PREFIXO"*.sql; do
    b=$(basename "$f" .sql); aplicar_migracao "$f" "${b%%_*}" "${b#*_}"
  done
}

case "${1:-}" in
  estrutura) estrutura ;;
  dados) dados ;;
  verificar) verificar ;;
  migracoes-novas) migracoes_novas ;;
  *) echo "uso: $0 estrutura|dados|verificar|migracoes-novas" >&2; exit 2 ;;
esac
