-- Adicionar coluna metodo_pagamento na tabela lancamentos
ALTER TABLE public.lancamentos 
ADD COLUMN metodo_pagamento text DEFAULT NULL;

-- Comentário: valores esperados são 'pix', 'debito', 'credito', ou NULL para não especificado