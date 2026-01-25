-- Adicionar coluna cartao_id na tabela lancamentos para vincular ao cartão de crédito
ALTER TABLE public.lancamentos 
ADD COLUMN cartao_id uuid REFERENCES public.cartoes_credito(id) ON DELETE SET NULL;