#!/usr/bin/env python3
"""Executa a migração de homologação pela API de gerenciamento do Supabase (sem conexão direta ao banco).

Uso: python3 executar_api.py <ref_homologacao> <etapa> [backup]
Etapas: estrutura | dados | verificar | migracoes-novas
O token vai no cabeçalho Authorization; aqui ele é injetado pelo proxy do ambiente.
Recusa o projeto de produção do Lovable Cloud.
"""
import glob, json, os, subprocess, sys, tempfile

PROD_REF = 'fmpzsehswnodnedohmvz'
RAIZ = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
AQUI = os.path.join(RAIZ, 'scripts', 'homologacao')
NOVAS = '202612'


def sql(ref, query, read_only=False):
    body = json.dumps({'query': query, 'read_only': True} if read_only else {'query': query})
    with tempfile.NamedTemporaryFile('w', suffix='.json', delete=False) as f:
        f.write(body)
    out = subprocess.run(['curl', '-sS', '-X', 'POST', f'https://api.supabase.com/v1/projects/{ref}/database/query',
                          '-H', 'Content-Type: application/json', '-H', f"Authorization: Bearer {os.environ.get('SUPABASE_ACCESS_TOKEN', 'proxy-injected')}",
                          '--data-binary', '@' + f.name, '-w', '\n%{http_code}'], capture_output=True, text=True)
    os.unlink(f.name)
    txt, code = out.stdout.rsplit('\n', 1)
    if not code.startswith('2'):
        raise SystemExit(f'ERRO HTTP {code}: {txt[:2000]}')
    return json.loads(txt) if txt.strip() else []


def lit(v):
    if v == '\\N':
        return 'NULL'
    out, i = [], 0
    while i < len(v):
        c = v[i]
        if c == '\\' and i + 1 < len(v):
            n = v[i + 1]
            out.append({'t': '\t', 'n': '\n', 'r': '\r', 'b': '\b', 'f': '\f', 'v': '\v', '\\': '\\'}.get(n, n))
            i += 2
            continue
        out.append(c)
        i += 1
    return "'" + ''.join(out).replace("'", "''") + "'"


def aplicar(ref, arquivo, versao, nome):
    ja = sql(ref, f"select 1 from supabase_migrations.schema_migrations where version = '{versao}'")
    if ja:
        print('  já aplicada:', versao)
        return
    corpo = open(arquivo, encoding='utf-8').read()
    sql(ref, corpo + f"\n;INSERT INTO supabase_migrations.schema_migrations(version, name, statements) VALUES ('{versao}', '{nome}', ARRAY[]::text[]);")
    print('  aplicada:', versao, nome)


def estrutura(ref):
    n = sql(ref, "select count(*) n from pg_tables where schemaname='public'")[0]['n']
    if n:
        raise SystemExit(f'RECUSADO: public já tem {n} tabela(s).')
    sql(ref, 'CREATE SCHEMA IF NOT EXISTS supabase_migrations; CREATE TABLE IF NOT EXISTS supabase_migrations.schema_migrations(version text PRIMARY KEY, statements text[], name text);')
    for f in sorted(glob.glob(os.path.join(RAIZ, 'supabase', 'migrations', '*.sql'))):
        b = os.path.basename(f)[:-4]
        v, nome = b.split('_', 1)
        if not v.startswith(NOVAS):
            aplicar(ref, f, v, nome)
    sql(ref, 'CREATE SCHEMA IF NOT EXISTS drizzle; CREATE TABLE IF NOT EXISTS drizzle.__drizzle_migrations(id serial PRIMARY KEY, hash text NOT NULL, created_at bigint);\n'
        + open(os.path.join(RAIZ, 'drizzle', 'migrations', '0000_create_pagamentos_cartao.sql'), encoding='utf-8').read())
    print('  aplicada: drizzle 0000_create_pagamentos_cartao')


def extrair(backup):
    tmp = tempfile.mkdtemp()
    subprocess.run([sys.executable, '-I', os.path.join(AQUI, 'pgdump_reader.py'), backup, tmp + '/x'], check=True, capture_output=True)
    subprocess.run([sys.executable, '-I', os.path.join(AQUI, 'gerar_carga.py'), tmp + '/x', tmp + '/c'], check=True, capture_output=True)
    return tmp


def dados(ref, backup):
    n = sql(ref, 'select (select count(*) from auth.users) + (select count(*) from public.lancamentos) n')[0]['n']
    if n:
        raise SystemExit(f'RECUSADO: destino já tem {n} linha(s).')
    tmp = extrair(backup)
    linhas = open(tmp + '/c/carga_dados.sql', encoding='utf-8').read().split('\n')
    i, lotes = 0, []
    while i < len(linhas):
        ln = linhas[i]
        if ln.startswith('COPY '):
            tabela = ln.split(' ')[1]
            cols = ln.split('(', 1)[1].split(')', 1)[0]
            i += 1
            vals = []
            while linhas[i] != '\\.':
                vals.append('(' + ', '.join(lit(x) for x in linhas[i].split('\t')) + ')')
                i += 1
            for k in range(0, len(vals), 200):
                lotes.append((tabela, f'INSERT INTO {tabela} ({cols}) VALUES\n' + ',\n'.join(vals[k:k + 200]) + ';'))
        i += 1
    # Uma única chamada = uma transação: tudo ou nada
    corpo = 'SET LOCAL session_replication_role = replica;\n' + '\n'.join(q for _, q in lotes) + \
        "\nSELECT setval('drizzle.__drizzle_migrations_id_seq', coalesce((SELECT max(id) FROM drizzle.__drizzle_migrations), 1));"
    sql(ref, 'BEGIN;\n' + corpo + '\nCOMMIT;')
    print(f'  dados carregados ({len(lotes)} lotes)')


def verificar(ref, backup):
    tmp = extrair(backup)
    esperado = open(tmp + '/c/esperado.sql', encoding='utf-8').read().replace('CREATE TEMP TABLE', 'CREATE TEMP TABLE IF NOT EXISTS')
    v = open(os.path.join(AQUI, 'verificar.sql'), encoding='utf-8').read()
    blocos = [b.strip() for b in v.split('\\echo') if b.strip()]
    for b in blocos:
        titulo, q = b.split('\n', 1)
        for consulta in [c for c in q.split(';') if c.strip()]:
            print('\n' + titulo.strip(" '"))
            for r in sql(ref, esperado + '\n' + consulta + ';'):
                print('  ', ' | '.join(str(x) for x in r.values()))


def novas(ref):
    for f in sorted(glob.glob(os.path.join(RAIZ, 'supabase', 'migrations', NOVAS + '*.sql'))):
        b = os.path.basename(f)[:-4]
        v, nome = b.split('_', 1)
        aplicar(ref, f, v, nome)


if __name__ == '__main__':
    if len(sys.argv) < 3:
        sys.exit(__doc__)
    ref, etapa = sys.argv[1], sys.argv[2]
    if ref == PROD_REF:
        sys.exit('RECUSADO: este é o projeto de produção.')
    backup = sys.argv[3] if len(sys.argv) > 3 else None
    {'estrutura': lambda: estrutura(ref), 'dados': lambda: dados(ref, backup), 'verificar': lambda: verificar(ref, backup),
     'migracoes-novas': lambda: novas(ref)}[etapa]()
