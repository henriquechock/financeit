-- Do not overwrite historical cached values or guess opening balances.
ALTER TABLE public.cartoes_credito ADD COLUMN IF NOT EXISTS saldo_inicial numeric CHECK (saldo_inicial >= 0);
-- NULL means legacy account requires reconciliation; new cards explicitly set opening balance.
CREATE INDEX IF NOT EXISTS idx_lancamentos_card_date ON public.lancamentos(cartao_id,data) WHERE metodo_pagamento='credito';
