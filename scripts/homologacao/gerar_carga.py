#!/usr/bin/env python3
"""Gera, a partir do backup extraído por pgdump_reader.py, os arquivos de carga de homologação.

Uso: python3 gerar_carga.py <pasta_extraida> <pasta_saida>
Saída:
  carga_dados.sql   COPY de auth.users, auth.identities e das tabelas public, na ordem das FKs
  esperado.sql      contagem e hash dos IDs originais de cada tabela, para conferência

Ficam de fora de propósito: sessões, refresh tokens, logs de auditoria, MFA e fluxos
temporários do auth (não valem num projeto com outro segredo JWT), storage (o único
bucket é o da própria exportação, sem objetos) e vault (vazio).
ATENÇÃO: os arquivos gerados contêm dados pessoais e hashes de senha. Não versionar.
"""
import hashlib
import json
import os
import sys

TABELAS = [  # ordem compatível com as chaves estrangeiras
    'auth.users', 'auth.identities',
    'public.profiles', 'public.user_roles', 'public.categorias', 'public.cartoes_credito',
    'public.lancamentos', 'public.pagamentos_cartao', 'public.projecoes',
    'public.configuracoes_usuario', 'public.log_acesso',
    'drizzle.__drizzle_migrations',  # histórico do Drizzle (pagamentos_cartao)
]


def linhas(path):
    out = []
    for ln in open(path, encoding='utf-8').read().split('\n'):
        if ln == '\\.':
            break
        out.append(ln)
    return out


def main(src, dst):
    os.makedirs(dst, exist_ok=True)
    toc = {f"{e['ns']}.{e['tag']}": e for e in json.load(open(os.path.join(src, 'toc.json')))['toc']
           if e['desc'] == 'TABLE DATA'}
    carga = ['-- Gerado por scripts/homologacao/gerar_carga.py. Contém dados pessoais: não versionar.',
             "SET session_replication_role = replica;  -- não dispara on_auth_user_created nem updated_at",
             "SET client_encoding = 'UTF8';"]
    esperado = ['CREATE TEMP TABLE esperado(tabela text PRIMARY KEY, linhas bigint, hash_ids text);']
    for t in TABELAS:
        e = toc[t]
        rows = linhas(os.path.join(src, f'data_{t}.copy'))
        cols = e['copy'].split('(', 1)[1].split(')', 1)[0].split(', ')
        if not t.startswith('drizzle.'):
            idx = cols.index('id')
            ids = sorted(r.split('\t')[idx] for r in rows)
            h = hashlib.md5(','.join(ids).encode()).hexdigest()
            esperado.append(f"INSERT INTO esperado VALUES ('{t}', {len(rows)}, '{h}');")
        carga.append(e['copy'].rstrip('\n'))
        carga.extend(rows)
        carga.append('\\.')
    carga.append("DO $$ BEGIN PERFORM setval('drizzle.__drizzle_migrations_id_seq', coalesce((SELECT max(id) FROM drizzle.__drizzle_migrations), 1)); END $$;")
    carga.append('RESET session_replication_role;')
    open(os.path.join(dst, 'carga_dados.sql'), 'w', encoding='utf-8').write('\n'.join(carga) + '\n')
    open(os.path.join(dst, 'esperado.sql'), 'w', encoding='utf-8').write('\n'.join(esperado) + '\n')
    print(f'ok: {len(TABELAS)} tabelas -> {dst}')


if __name__ == '__main__':
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    main(sys.argv[1], sys.argv[2])
