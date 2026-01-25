-- Criar tabela para cartões de crédito
CREATE TABLE public.cartoes_credito (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  usuario_id UUID NOT NULL,
  nome TEXT NOT NULL,
  limite_total NUMERIC NOT NULL DEFAULT 0,
  dia_fechamento INTEGER NOT NULL CHECK (dia_fechamento >= 1 AND dia_fechamento <= 31),
  valor_gasto_fatura NUMERIC NOT NULL DEFAULT 0,
  cor TEXT DEFAULT '#8B5CF6',
  ativo BOOLEAN NOT NULL DEFAULT true,
  criado_em TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Habilitar RLS
ALTER TABLE public.cartoes_credito ENABLE ROW LEVEL SECURITY;

-- Políticas RLS
CREATE POLICY "Users can view own cartoes"
ON public.cartoes_credito
FOR SELECT
USING (auth.uid() = usuario_id);

CREATE POLICY "Users can create own cartoes"
ON public.cartoes_credito
FOR INSERT
WITH CHECK (auth.uid() = usuario_id);

CREATE POLICY "Users can update own cartoes"
ON public.cartoes_credito
FOR UPDATE
USING (auth.uid() = usuario_id);

CREATE POLICY "Users can delete own cartoes"
ON public.cartoes_credito
FOR DELETE
USING (auth.uid() = usuario_id);

-- Trigger para atualizar updated_at
CREATE TRIGGER update_cartoes_credito_updated_at
BEFORE UPDATE ON public.cartoes_credito
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();