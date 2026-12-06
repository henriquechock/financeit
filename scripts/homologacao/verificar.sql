-- Conferência pós-carga em homologação. Rode com: psql "$HOMOLOG_DB_URL" -f esperado.sql -f verificar.sql
-- (na mesma sessão: psql -c '\i esperado.sql' -c '\i verificar.sql' ou via executar.sh)
\echo '== 1. Linhas e IDs originais (hash de todos os IDs, ordenados) por tabela'
WITH atual AS (
  SELECT 'auth.users' t, count(*) n, md5(coalesce(string_agg(id::text, ',' ORDER BY id::text), '')) h FROM auth.users
  UNION ALL SELECT 'auth.identities', count(*), md5(coalesce(string_agg(id::text, ',' ORDER BY id::text), '')) FROM auth.identities
  UNION ALL SELECT 'public.profiles', count(*), md5(coalesce(string_agg(id::text, ',' ORDER BY id::text), '')) FROM public.profiles
  UNION ALL SELECT 'public.user_roles', count(*), md5(coalesce(string_agg(id::text, ',' ORDER BY id::text), '')) FROM public.user_roles
  UNION ALL SELECT 'public.categorias', count(*), md5(coalesce(string_agg(id::text, ',' ORDER BY id::text), '')) FROM public.categorias
  UNION ALL SELECT 'public.cartoes_credito', count(*), md5(coalesce(string_agg(id::text, ',' ORDER BY id::text), '')) FROM public.cartoes_credito
  UNION ALL SELECT 'public.lancamentos', count(*), md5(coalesce(string_agg(id::text, ',' ORDER BY id::text), '')) FROM public.lancamentos
  UNION ALL SELECT 'public.pagamentos_cartao', count(*), md5(coalesce(string_agg(id::text, ',' ORDER BY id::text), '')) FROM public.pagamentos_cartao
  UNION ALL SELECT 'public.projecoes', count(*), md5(coalesce(string_agg(id::text, ',' ORDER BY id::text), '')) FROM public.projecoes
  UNION ALL SELECT 'public.configuracoes_usuario', count(*), md5(coalesce(string_agg(id::text, ',' ORDER BY id::text), '')) FROM public.configuracoes_usuario
  UNION ALL SELECT 'public.log_acesso', count(*), md5(coalesce(string_agg(id::text, ',' ORDER BY id::text), '')) FROM public.log_acesso
)
SELECT e.tabela, e.linhas AS esperado, a.n AS atual,
       CASE WHEN e.linhas = a.n AND e.hash_ids = a.h THEN 'OK' ELSE 'DIVERGENTE' END AS resultado
FROM esperado e LEFT JOIN atual a ON a.t = e.tabela ORDER BY 1;

\echo '== 2. Integridade (todas as contagens devem ser 0)'
SELECT 'usuário sem profile' verificacao, count(*) FROM auth.users u WHERE NOT EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = u.id)
UNION ALL SELECT 'identity de usuário inexistente', count(*) FROM auth.identities i WHERE NOT EXISTS (SELECT 1 FROM auth.users u WHERE u.id = i.user_id)
UNION ALL SELECT 'lançamento de usuário inexistente', count(*) FROM public.lancamentos x WHERE NOT EXISTS (SELECT 1 FROM auth.users u WHERE u.id = x.usuario_id)
UNION ALL SELECT 'cartão de usuário inexistente', count(*) FROM public.cartoes_credito x WHERE NOT EXISTS (SELECT 1 FROM auth.users u WHERE u.id = x.usuario_id)
UNION ALL SELECT 'pagamento de usuário inexistente', count(*) FROM public.pagamentos_cartao x WHERE NOT EXISTS (SELECT 1 FROM auth.users u WHERE u.id = x.usuario_id)
UNION ALL SELECT 'pagamento em cartão de outro usuário', count(*) FROM public.pagamentos_cartao p JOIN public.cartoes_credito c ON c.id = p.cartao_id WHERE c.usuario_id <> p.usuario_id
UNION ALL SELECT 'projeção de usuário inexistente', count(*) FROM public.projecoes x WHERE NOT EXISTS (SELECT 1 FROM auth.users u WHERE u.id = x.usuario_id)
UNION ALL SELECT 'config de usuário inexistente', count(*) FROM public.configuracoes_usuario x WHERE NOT EXISTS (SELECT 1 FROM auth.users u WHERE u.id = x.usuario_id)
UNION ALL SELECT 'profile.tipo divergente de user_roles admin', count(*) FROM public.profiles p WHERE (p.tipo = 'admin') <> EXISTS (SELECT 1 FROM public.user_roles r WHERE r.user_id = p.id AND r.role = 'admin');

\echo '== 3. Estrutura de segurança'
SELECT c.relname tabela, c.relrowsecurity rls_ativo, (SELECT count(*) FROM pg_policies p WHERE p.schemaname = 'public' AND p.tablename = c.relname) politicas
FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace WHERE n.nspname = 'public' AND c.relkind = 'r' ORDER BY 1;
SELECT tgname gatilho, tgrelid::regclass tabela FROM pg_trigger WHERE NOT tgisinternal AND tgrelid::regclass::text IN
 ('auth.users','profiles','projecoes','configuracoes_usuario','cartoes_credito','public.profiles','public.projecoes','public.configuracoes_usuario','public.cartoes_credito') ORDER BY 2, 1;
SELECT p.proname funcao, pg_get_function_identity_arguments(p.oid) argumentos FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace WHERE n.nspname = 'public' ORDER BY 1, 2;
