-- Add data_vencimento column to profiles table
ALTER TABLE public.profiles 
ADD COLUMN data_vencimento timestamp with time zone DEFAULT (now() + interval '30 days');

-- Update existing users to have data_vencimento based on criado_em
UPDATE public.profiles 
SET data_vencimento = criado_em + interval '30 days' 
WHERE data_vencimento IS NULL;

-- Update handle_new_user trigger to include data_vencimento
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
BEGIN
  INSERT INTO public.profiles (id, nome, email, tipo, telefone, data_vencimento)
  VALUES (
    new.id,
    COALESCE(new.raw_user_meta_data->>'nome', split_part(new.email, '@', 1)),
    new.email,
    'user',
    new.raw_user_meta_data->>'telefone',
    now() + interval '30 days'
  );
  RETURN new;
END;
$function$;

-- Update admin_update_profile to support renovar_acesso
CREATE OR REPLACE FUNCTION public.admin_update_profile(
  target_user_id uuid,
  new_nome text DEFAULT NULL,
  new_tipo app_role DEFAULT NULL,
  new_status text DEFAULT NULL,
  renovar_acesso boolean DEFAULT false
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  caller_is_admin boolean;
BEGIN
  -- Check if the caller is an admin
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND tipo = 'admin'
  ) INTO caller_is_admin;
  
  IF NOT caller_is_admin THEN
    RAISE EXCEPTION 'Only administrators can update user profiles';
  END IF;
  
  -- Update the profile
  UPDATE public.profiles
  SET
    nome = COALESCE(new_nome, nome),
    tipo = COALESCE(new_tipo, tipo),
    status = COALESCE(new_status, status),
    data_vencimento = CASE WHEN renovar_acesso THEN now() + interval '30 days' ELSE data_vencimento END,
    updated_at = now()
  WHERE id = target_user_id;
  
  RETURN true;
END;
$$;