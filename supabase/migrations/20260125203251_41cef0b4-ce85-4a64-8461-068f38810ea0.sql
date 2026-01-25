-- Add natureza column to categorias table
ALTER TABLE public.categorias 
ADD COLUMN natureza TEXT NOT NULL DEFAULT 'variavel';

-- Add check constraint for valid values
ALTER TABLE public.categorias 
ADD CONSTRAINT categorias_natureza_check CHECK (natureza IN ('fixa', 'variavel'));