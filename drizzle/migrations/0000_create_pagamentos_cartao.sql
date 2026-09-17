CREATE TABLE public.pagamentos_cartao (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  usuario_id UUID NOT NULL,
  cartao_id UUID NOT NULL REFERENCES public.cartoes_credito(id) ON DELETE CASCADE,
  valor NUMERIC NOT NULL CHECK (valor > 0),
  data DATE NOT NULL DEFAULT CURRENT_DATE,
  descricao TEXT,
  criado_em TIMESTAMPTZ NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.pagamentos_cartao TO authenticated;
GRANT ALL ON public.pagamentos_cartao TO service_role;

ALTER TABLE public.pagamentos_cartao ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own pagamentos_cartao" ON public.pagamentos_cartao FOR SELECT USING (auth.uid() = usuario_id);
CREATE POLICY "Users can create own pagamentos_cartao" ON public.pagamentos_cartao FOR INSERT WITH CHECK (auth.uid() = usuario_id);
CREATE POLICY "Users can update own pagamentos_cartao" ON public.pagamentos_cartao FOR UPDATE USING (auth.uid() = usuario_id);
CREATE POLICY "Users can delete own pagamentos_cartao" ON public.pagamentos_cartao FOR DELETE USING (auth.uid() = usuario_id);

CREATE INDEX idx_pagamentos_cartao_cartao_data ON public.pagamentos_cartao (cartao_id, data);