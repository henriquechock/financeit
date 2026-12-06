# Auditoria FinanceIT — branch de revisão

## Alterações
- Acesso ativo exigido em políticas restritivas RLS; perfis vencidos/bloqueados não podem ler ou gravar dados financeiros após aplicar a migração. Administradores ativos não expiram. Cadastro livre continua como antes (validação de pagamento não solicitada).
- user_roles é a fonte administrativa; a migração sincroniza tipo do perfil com ela, e a RPC mantém ambos. Conferir administradores existentes antes de aplicar. Renovações somam um ano ao vencimento vigente ou à data atual, o que for posterior.
- Edge Function valida token com Supabase Auth e situação do perfil; limita tamanho da categoria. Não há rate limit por usuário ainda.
- Cartões: saldo inicial separado, fechamento limitado ao último dia do mês, cálculo por lançamentos e pagamentos históricos sem gravar totais derivados; parcelas futuras identificadas pelo sufixo existente. Recorrências futuras não são compras já realizadas fora do ciclo. Pagamentos futuros e acima do saldo exibido são rejeitados na interface.
- Removidas escritas paralelas de saldo em lançamentos normais, rápidos e em massa; edição de recorrências passa a refletir no cálculo derivado. Não há transação de pagamento com validação de saldo no servidor ainda.
- Paginação de lançamentos do dashboard, relatórios, orçamento e cartões; datas locais; atualização de telas por evento em vez de recarregar a página inteira. A paginação não cobre todas as consultas administrativas ou de categorias.
- Método 50-30-20: gastos não classificados deixam de ser atribuídos a desejos; aviso com valor não classificado.
- Obrigado: acesso anual, texto condicional à aprovação, link local. Nenhuma integração com webhook de pagamento criada.

## Preservação de dados / bloqueios para publicação
Não executar migrações em produção antes de backup e homologação. Saldo inicial antigo não é recuperável com precisão a partir do campo agregado: a migração mantém os dados antigos intactos e deixa saldo_inicial NULL; reconciliar cada cartão antigo com o extrato e informar somente valores não lançados. Até isso acontecer, o saldo exibido é provisório. O histórico pode conter pagamentos faltantes; não assumir que todos os saldos históricos são confiáveis. A classificação de parcelas antigas por descrição é heurística; confirmar dados antigos e compras parceladas com data inicial futura.
A migração de pagamentos_cartao existente está em drizzle/migrations; confirmar que foi aplicada antes da homologação e que a RLS restritiva foi criada para essa tabela. Verificar dependências de edição de perfil e papéis fora do código consultado.
## Testes pendentes
- npm ci, npm run build, npx tsc --noEmit e lint; testar em banco de homologação (não executados nesta sessão).
- Testar admin ativo, bloqueado, vencido, promoção/rebaixamento, login restaurado, RLS de leitura/escrita e chamada de IA sem token/com token vencido.
- Conferir saldo inicial 100, compras 1000, pagamento 200, parcelas futuras 500: aberto 900 e comprometido 1400 se as compras estão no ciclo. Conferir fechamento 31 em fevereiro, virada do mês, compras futuras, estornos, pagamentos parciais, edição/exclusão de recorrências e 1200 lançamentos.
- Revisão ainda necessária: consistência concorrente de pagamentos, paginação das demais tabelas e validação visual/fluxos de renovação.
