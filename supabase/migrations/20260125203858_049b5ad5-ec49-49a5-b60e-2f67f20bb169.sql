-- Add grupo_50_30_20 column to categorias table
ALTER TABLE public.categorias 
ADD COLUMN grupo_50_30_20 TEXT CHECK (grupo_50_30_20 IN ('necessidade', 'desejo', 'poupanca'));

-- Create configuracoes_usuario table for fixed income settings
CREATE TABLE public.configuracoes_usuario (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  usuario_id UUID NOT NULL UNIQUE,
  renda_mensal_fixa NUMERIC DEFAULT 0,
  usar_renda_fixa BOOLEAN DEFAULT false,
  criado_em TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.configuracoes_usuario ENABLE ROW LEVEL SECURITY;

-- Create RLS policies for configuracoes_usuario
CREATE POLICY "Users can view own config" 
ON public.configuracoes_usuario 
FOR SELECT 
USING (auth.uid() = usuario_id);

CREATE POLICY "Users can insert own config" 
ON public.configuracoes_usuario 
FOR INSERT 
WITH CHECK (auth.uid() = usuario_id);

CREATE POLICY "Users can update own config" 
ON public.configuracoes_usuario 
FOR UPDATE 
USING (auth.uid() = usuario_id);

-- Create trigger for automatic timestamp updates
CREATE TRIGGER update_configuracoes_usuario_updated_at
BEFORE UPDATE ON public.configuracoes_usuario
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();