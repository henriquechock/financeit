-- Adicionar campo para agrupar lançamentos recorrentes (despesas fixas)
ALTER TABLE public.lancamentos 
ADD COLUMN grupo_recorrente_id uuid DEFAULT NULL;

-- Criar índice para melhorar performance de consultas por grupo
CREATE INDEX idx_lancamentos_grupo_recorrente ON public.lancamentos(grupo_recorrente_id) WHERE grupo_recorrente_id IS NOT NULL;