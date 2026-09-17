# Baixar (pagar) a fatura do cartão e liberar limite

Hoje o valor gasto do cartão é sempre recalculado somando os lançamentos no crédito do período da fatura. Por isso não existe como abater um pagamento: qualquer ajuste manual é sobrescrito na próxima abertura da tela. A solução é registrar os pagamentos de fatura em um lugar separado dos lançamentos, para o limite voltar sem duplicar nada no relatório.

## O que você vai poder fazer

- No menu de três pontinhos de cada cartão (e dentro do painel de gastos do cartão), uma opção **Pagar fatura**.
- Ao abrir, o app já sugere o valor total em aberto; você pode pagar tudo ou digitar um valor parcial, com a data do pagamento.
- Assim que confirmar, o limite usado cai, o "Disponível" e o "Gasto/dia permitido" sobem na hora — mesmo antes do fechamento.
- O cartão passa a mostrar uma linha **Pago** com o valor abatido no período, e o painel de gastos lista os pagamentos feitos, com opção de excluir um pagamento lançado por engano.
- Esses pagamentos **não entram** no relatório DRE nem na lista de lançamentos, então nada é contado duas vezes (a despesa original já foi registrada quando você fez a compra no crédito).

## Detalhes técnicos

1. Nova tabela `pagamentos_cartao`: `id`, `usuario_id`, `cartao_id` (FK), `valor` (numeric > 0), `data` (date), `descricao` (opcional), `criado_em`. GRANT para `authenticated`/`service_role`, RLS habilitada com as 4 políticas por `auth.uid() = usuario_id`. Índice em (`cartao_id`, `data`).
2. `src/pages/Cartoes.tsx` e `src/components/CartaoCreditoCard.tsx`: no recálculo, além de somar as despesas no crédito do período da fatura, somar os `pagamentos_cartao` do mesmo período e gravar `valor_gasto_fatura = max(gastos - pagos, 0)`. Guardar `gastos` e `pagos` em estado para exibir a linha "Pago".
3. Novo `src/components/PagarFaturaDialog.tsx`: input de valor (máscara igual à usada nos lançamentos), data padrão hoje, botão "Pagar valor total", insere em `pagamentos_cartao` e chama `onSuccess` para recarregar.
4. `src/components/CartaoGastosDialog.tsx`: nova seção "Pagamentos da fatura" no período selecionado, com total e botão de excluir por item.
5. Nenhuma alteração em `src/pages/Relatorios.tsx` nem em `Lancamentos.tsx` — a nova tabela é ignorada por eles por construção.
