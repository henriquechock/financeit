# Migração do FinanceIT para Supabase de homologação

**Produção continua no Lovable Cloud** (projeto `fmpzsehswnodnedohmvz`). Nada neste roteiro altera a produção,
o `.env`, o `supabase/config.toml` ou a pasta `supabase/migrations`. A troca de produção depende de aprovação
explícita (ver seção 7).

## 1. Resumo

| Item | Situação no backup `financeit_261206.backup` |
|---|---|
| Formato | `pg_dump` 18.7, formato custom 1.16, compressão zstd. Servidor de origem: PostgreSQL 17.11. Gerado em 06/12/2026 03:28. |
| Dados | Sim: todas as tabelas `public`, `auth`, `storage`, `realtime`, `drizzle` e o histórico de migrações. |
| Tabelas | Sim: as 9 tabelas `public`, incluindo `pagamentos_cartao`. |
| Políticas RLS | Sim: RLS ativo nas 9 tabelas, 32 políticas. |
| Funções | Sim: `admin_update_profile` (2 assinaturas), `handle_new_user`, `has_role`, `is_admin`, `update_updated_at_column`. |
| Gatilhos | Sim: `on_auth_user_created` em `auth.users` e os 4 de `updated_at`. |
| `auth.users` | Sim: 5 usuários com IDs originais, hashes de senha e 5 identidades (todas por e-mail). |

**Estrutura idêntica ao GitHub.** As migrações de `supabase/migrations` até `20260903211147`, mais
`drizzle/migrations/0000_create_pagamentos_cartao.sql`, foram aplicadas num PostgreSQL limpo e comparadas, via
`pg_dump -s`, com o DDL do backup. Tabelas, colunas, defaults, checks, chaves, índices, funções, gatilhos e
políticas são idênticos. As únicas diferenças são GRANTs, que vêm dos privilégios padrão do Supabase (ver 4.5).

**As duas migrações de 06/12/2026 não estão no backup.** `20261206023500_enforce_access` e
`20261206023600_card_opening_balance` existem no GitHub mas não estavam aplicadas na produção no momento do backup.
Elas foram testadas sobre os dados do backup e rodam sem erro.

## 2. Conteúdo do backup (linhas)

| Tabela | Linhas | Vai para homologação |
|---|---:|---|
| `auth.users` | 5 | sim, com IDs originais |
| `auth.identities` | 5 | sim |
| `public.profiles` | 5 | sim |
| `public.user_roles` | 4 | sim |
| `public.categorias` | 89 | sim |
| `public.cartoes_credito` | 7 | sim |
| `public.lancamentos` | 401 | sim |
| `public.pagamentos_cartao` | 1 | sim |
| `public.projecoes` | 30 | sim |
| `public.configuracoes_usuario` | 2 | sim |
| `public.log_acesso` | 979 | sim |
| `drizzle.__drizzle_migrations` | 1 | sim (histórico do Drizzle) |
| `auth.sessions` / `auth.refresh_tokens` / `auth.mfa_amr_claims` | 12 / 98 / 12 | não: sessões não valem em outro projeto, que tem outro segredo JWT |
| `storage.buckets` / `storage.objects` | 1 / 0 | não: o único bucket é o da própria exportação (`database_export_06_12_26`), sem arquivos |
| `vault.secrets` | 0 | não há o que migrar |

## 3. Comparação com as migrações do GitHub

- **`pagamentos_cartao`**: no backup, a tabela tem as mesmas colunas, o check `valor > 0`, a FK para
  `cartoes_credito` com `ON DELETE CASCADE`, o índice `idx_pagamentos_cartao_cartao_data` e as 4 políticas
  "own". Ela foi criada pelo Drizzle (`drizzle.__drizzle_migrations` tem 1 registro), **não** por
  `supabase/migrations`. Por isso, um `supabase db push` sozinho não a cria: o roteiro aplica a migração do Drizzle.
- **Histórico de versões**: a produção registra 15 migrações, mas 8 delas com número de versão diferente do nome
  do arquivo no GitHub (diferença de 1 segundo, por exemplo `20251210191501` no banco e `20251210191502` no
  arquivo). O conteúdo é o mesmo. Em homologação, o histórico é gravado com as versões dos arquivos do GitHub.
- **Migrações de 06/12**: ausentes no backup (ver seção 1). Efeitos medidos sobre os dados reais:
  - `enforce_access`: os 3 usuários bloqueados (`05867ee2`, `7c4b4dee`, `bdcce9e5`, vencidos em jan/2026) perdem
    acesso, pela API, aos próprios dados financeiros. O usuário ativo comum vê apenas os seus 215 lançamentos;
    o admin vê os 401. A migração também remove a política de auto-edição de `profiles`: o app não usa essa
    edição (só as telas de admin alteram perfis, via RPC), então nenhuma tela é afetada.
  - `card_opening_balance`: os 7 cartões ficam com `saldo_inicial` nulo, isto é, "a reconciliar". O cartão
    `24816afb` tem `valor_gasto_fatura = 550` em cache.

## 4. Pontos de atenção

1. **Leitura do backup**: o arquivo exige `pg_restore` 18. Para não depender disso, `scripts/homologacao/pgdump_reader.py`
   lê o formato diretamente; ele precisa apenas de `pip install zstandard`.
2. **Gatilho de cadastro**: a carga roda com `session_replication_role = replica`. Sem isso,
   `on_auth_user_created` criaria perfis duplicados ao inserir `auth.users`.
3. **Usuário sem `user_roles`**: o usuário ativo `6853b8ab` (215 lançamentos) tem perfil `user`, mas nenhuma linha
   em `user_roles`, porque `handle_new_user` não grava papel. Hoje isso não afeta o acesso. Registrado aqui para
   correção futura, sem mudança nesta migração.
4. **Role do Lovable**: o backup concede `SELECT, INSERT` em `pagamentos_cartao` à role `sandbox_exec`, que só
   existe no Lovable Cloud. Essa role não é recriada em homologação.
5. **GRANTs**: na produção, `anon` tem `ALL` em todas as tabelas e funções `public` (privilégio padrão do Supabase).
   A proteção real vem do RLS e da checagem de `is_admin()` nas funções. O mesmo vale em homologação.
6. **Senhas e sessões**: os hashes de senha migram, então cada usuário entra com a mesma senha. As sessões não
   migram: todos precisarão fazer login de novo.
7. **Configuração do Auth** não está no backup. Configure manualmente no projeto de homologação: Site URL, Redirect
   URLs, cadastro aberto ou fechado, templates e SMTP. **Desative ou redirecione o envio de e-mails**, porque os
   endereços são de clientes reais.
8. **Edge Function `classificar-categoria`**: chama `ai.gateway.lovable.dev` com `LOVABLE_API_KEY`. Fora do Lovable,
   é preciso configurar essa chave como secret do projeto de homologação ou trocar o provedor. Enquanto isso não
   for feito, a classificação automática de categorias falha em homologação.
9. **LGPD**: homologação terá dados pessoais e financeiros reais. Restrinja quem acessa o projeto. Os arquivos de
   carga são gerados em pasta temporária e apagados ao fim; nunca versione o `.backup`.

## 5. Roteiro de homologação

Pré-requisitos: `psql` (qualquer versão ≥ 14), Python 3.8+ com `zstandard`, um **projeto Supabase novo e vazio**
e a connection string do usuário `postgres` (Session pooler ou conexão direta).

```bash
export HOMOLOG_PROJECT_REF=<ref-do-projeto-de-homologacao>
export HOMOLOG_DB_URL='postgresql://postgres.<ref>:<senha>@aws-0-<regiao>.pooler.supabase.com:5432/postgres'
export BACKUP=/caminho/financeit_261206.backup
```

```bash
scripts/homologacao/executar.sh estrutura        # migrações do GitHub até 20260903 + Drizzle (pagamentos_cartao)
```

```bash
scripts/homologacao/executar.sh dados            # auth.users/identities com IDs originais + dados public
```

```bash
scripts/homologacao/executar.sh verificar        # contagem e hash dos IDs por tabela, integridade, RLS
```

```bash
scripts/homologacao/executar.sh migracoes-novas  # enforce_access + card_opening_balance (só em homologação)
```

```bash
scripts/homologacao/executar.sh verificar
```

Travas do script:
- recusa qualquer URL que contenha o ref de produção;
- exige que a URL contenha `HOMOLOG_PROJECT_REF`;
- recusa um destino que já tenha tabelas em `public` ou dados em `auth.users` e `lancamentos`.

Cada migração roda em transação própria e é registrada em `supabase_migrations.schema_migrations`. A carga
de dados roda numa transação única.

**Frontend de homologação**: faça o deploy de preview, por exemplo na Vercel, com `VITE_SUPABASE_URL`,
`VITE_SUPABASE_PUBLISHABLE_KEY` e `VITE_SUPABASE_PROJECT_ID` do projeto de homologação, apenas no ambiente de
preview. Não altere o `.env` do repositório nem as variáveis de produção.

**Teste executado aqui**: o roteiro completo foi executado contra um PostgreSQL local limpo, com um esqueleto
mínimo de `auth`. Resultado:
- as 11 tabelas conferem em contagem e hash de IDs;
- todas as checagens de integridade deram zero;
- o RLS foi testado por usuário: admin vê 401 lançamentos, o usuário ativo vê os seus 215 e os bloqueados veem 0.

O teste contra um projeto Supabase real ainda não foi feito.

## 6. O que validar em homologação

- [ ] `verificar` com todas as linhas `OK` e integridade zerada.
- [ ] Login com um usuário real de teste (mesma senha da produção) e com o admin.
- [ ] Dashboard, lançamentos, cartões (incluindo pagamento de fatura, que usa `pagamentos_cartao`), projeções.
- [ ] Usuário bloqueado não acessa dados após `migracoes-novas`.
- [ ] Reconciliação de `saldo_inicial` dos 7 cartões definida.
- [ ] Edge Function `classificar-categoria` com chave configurada, ou falha aceita em homologação.

## 7. Troca de produção (não executar sem aprovação)

Só depois da sua aprovação:
1. Congelar escrita no Lovable Cloud.
2. Fazer um novo backup.
3. Repetir o roteiro num projeto de produção novo. O backup de 06/12 não serve como corte final.
4. Trocar as variáveis de produção do frontend.
5. Manter o Lovable Cloud intacto como plano de volta.

Até lá, o Lovable Cloud segue como produção.

## 8. Homologação criada em 06/12/2026

| Item | Valor |
|---|---|
| Supabase (homologação) | projeto `financeit`, ref `mpvfbiogjkgxqyazgmsw`, PostgreSQL 17, região us-east-1 |
| Site (homologação) | https://financeit-homologacao.vercel.app (projeto Vercel `financeit-homologacao`) |
| Produção | Lovable Cloud `fmpzsehswnodnedohmvz`: sem nenhuma alteração |

O que foi feito, via API de gerenciamento do Supabase (`scripts/homologacao/executar_api.py`):

1. **Estrutura.** Foram aplicadas as 15 migrações do GitHub e a migração do Drizzle. A estrutura foi comparada com o
   backup e é idêntica: 64 colunas, 30 constraints, 14 índices, 32 políticas, 6 funções, 5 gatilhos e RLS ativo nas
   9 tabelas.
2. **Dados.** A carga foi feita numa única transação. As 11 tabelas conferem em contagem e hash de IDs, e a
   integridade deu zero. Também foram conferidos, em relação ao backup:
   - a soma dos lançamentos (R$ 202.286,11);
   - o conteúdo completo de cada lançamento;
   - os hashes de senha;
   - os e-mails.
3. **Migrações de 06/12.** Foram aplicadas só em homologação, porque o código atual da `main` já usa
   `saldo_inicial`.
4. **Auth.** Site URL e Redirect URLs apontam para o domínio da Vercel de homologação. O SMTP é o padrão do
   Supabase, que só entrega e-mails a membros da organização. Por isso, nenhum cliente real recebe e-mail da
   homologação.
5. **Site.** A conta da Vercel está ligada ao GitHub `itsistemasfinanceiro-create`, que não acessa
   `henriquechock/financeit`. Por isso, o site foi montado a partir de `origin/main`, com as variáveis do Supabase
   de homologação, e enviado como arquivos estáticos. Conferido: o ref de produção não aparece no build. Novas
   versões da `main` **não** são publicadas sozinhas: é preciso montar e enviar de novo, ou dar à Vercel acesso ao
   repositório.

Pendente:
- Edge Function `classificar-categoria`, que depende de `LOVABLE_API_KEY`.
- Conferência do `saldo_inicial` dos 7 cartões.
- Teste manual de login e das telas.
