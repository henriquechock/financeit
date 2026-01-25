-- Create table for budget projections per category
CREATE TABLE public.projecoes (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  usuario_id UUID NOT NULL,
  categoria_id UUID NOT NULL REFERENCES public.categorias(id) ON DELETE CASCADE,
  mes INTEGER NOT NULL CHECK (mes >= 1 AND mes <= 12),
  ano INTEGER NOT NULL CHECK (ano >= 2020),
  valor_projetado NUMERIC NOT NULL DEFAULT 0,
  criado_em TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(usuario_id, categoria_id, mes, ano)
);

-- Enable Row Level Security
ALTER TABLE public.projecoes ENABLE ROW LEVEL SECURITY;

-- Create policies for user access
CREATE POLICY "Users can view own projecoes" 
ON public.projecoes 
FOR SELECT 
USING ((auth.uid() = usuario_id) OR is_admin());

CREATE POLICY "Users can create own projecoes" 
ON public.projecoes 
FOR INSERT 
WITH CHECK (auth.uid() = usuario_id);

CREATE POLICY "Users can update own projecoes" 
ON public.projecoes 
FOR UPDATE 
USING (auth.uid() = usuario_id);

CREATE POLICY "Users can delete own projecoes" 
ON public.projecoes 
FOR DELETE 
USING (auth.uid() = usuario_id);

-- Create trigger for automatic timestamp updates
CREATE TRIGGER update_projecoes_updated_at
BEFORE UPDATE ON public.projecoes
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();