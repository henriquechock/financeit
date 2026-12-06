#!/usr/bin/env python3
"""Leitor do formato custom do pg_dump (arquivo .backup), sem depender do pg_restore.

O backup do Lovable Cloud é gerado pelo pg_dump 18 (formato 1.16, compressão zstd),
que versões antigas do pg_restore não leem. Este leitor extrai o catálogo (TOC) e os
blocos de dados para que a carga em homologação possa ser feita com psql.

Uso: python3 pgdump_reader.py <arquivo.backup> <pasta_saida>
Gera <pasta_saida>/toc.json e um arquivo data_<schema>.<tabela>.copy por tabela.
Requer o pacote 'zstandard' quando o dump usa zstd (pip install zstandard).
"""
import json
import os
import sys
import zlib


def main(path, out):
    os.makedirs(out, exist_ok=True)
    f = open(path, 'rb')
    if f.read(5) != b'PGDMP':
        sys.exit('arquivo não é um dump custom do PostgreSQL')
    ver = tuple(f.read(3))
    intsz, offsz, fmt = f.read(1)[0], f.read(1)[0], f.read(1)[0]
    if ver < (1, 15, 0):
        sys.exit('versão de formato %s não suportada por este leitor' % (ver,))

    def rint():
        neg = f.read(1)[0]
        v = int.from_bytes(f.read(intsz), 'little')
        return -v if neg else v

    def rstr():
        n = rint()
        return None if n < 0 else f.read(n).decode('utf-8')

    comp = f.read(1)[0]  # 0 nenhuma, 1 gzip, 2 lz4, 3 zstd
    ts = [rint() for _ in range(7)]
    meta = dict(formato='.'.join(map(str, ver)), compressao=comp,
                gerado_em='%04d-%02d-%02d %02d:%02d:%02d' % (ts[5] + 1900, ts[4] + 1, ts[3], ts[2], ts[1], ts[0]),
                banco=rstr(), versao_servidor=rstr(), versao_pg_dump=rstr())
    toc = []
    for _ in range(rint()):
        e = dict(id=rint(), hasdata=rint(), tableoid=rstr(), oid=rstr(), tag=rstr(), desc=rstr(),
                 section=rint(), defn=rstr(), drop=rstr(), copy=rstr(), ns=rstr(), tblspc=rstr(),
                 tableam=rstr())
        if ver >= (1, 16, 0):
            e['relkind'] = rint()
        e['owner'] = rstr()
        rstr()  # with_oids (obsoleto)
        deps = []
        while (d := rstr()) is not None:
            deps.append(d)
        e['deps'] = deps
        e['offflag'] = f.read(1)[0]
        e['off'] = int.from_bytes(f.read(offsz), 'little')
        toc.append(e)

    def decomp(raw):
        if comp == 0:
            return raw
        if comp == 1:
            return zlib.decompress(raw)
        if comp == 3:
            import zstandard
            return zstandard.ZstdDecompressor().stream_reader(raw).read()
        sys.exit('compressão %d não suportada' % comp)

    byid = {e['id']: e for e in toc}

    # Os blocos de dados seguem o TOC em sequência (dump gerado via stdout).
    while (b := f.read(1)):
        did = rint()
        raw = bytearray()
        while (n := rint()) > 0:
            raw += f.read(n)
        e = byid[did]
        if b[0] == 1 and e['desc'] == 'TABLE DATA':
            with open(os.path.join(out, 'data_%s.%s.copy' % (e['ns'], e['tag'])), 'wb') as o:
                o.write(decomp(bytes(raw)))
    meta['entradas'] = len(toc)
    with open(os.path.join(out, 'toc.json'), 'w') as o:
        json.dump(dict(meta=meta, toc=toc), o, ensure_ascii=False, indent=1)
    print(json.dumps(meta, ensure_ascii=False))


if __name__ == '__main__':
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    main(sys.argv[1], sys.argv[2])
