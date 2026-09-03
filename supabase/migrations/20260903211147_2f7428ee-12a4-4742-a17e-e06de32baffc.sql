ALTER TABLE public.profiles ALTER COLUMN data_vencimento SET DEFAULT (now() + interval '1 year');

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
    now() + interval '1 year'
  );
  RETURN new;
END;
$function$;

CREATE OR REPLACE FUNCTION public.admin_update_profile(target_user_id uuid, new_nome text DEFAULT NULL::text, new_tipo app_role DEFAULT NULL::app_role, new_status text DEFAULT NULL::text, renovar_acesso boolean DEFAULT false)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  caller_is_admin boolean;
BEGIN
  SELECT public.is_admin() INTO caller_is_admin;

  IF NOT caller_is_admin THEN
    RAISE EXCEPTION 'Only administrators can update user profiles';
  END IF;

  UPDATE public.profiles
  SET
    nome = COALESCE(new_nome, nome),
    tipo = COALESCE(new_tipo, tipo),
    status = COALESCE(new_status, status),
    data_vencimento = CASE WHEN renovar_acesso THEN now() + interval '1 year' ELSE data_vencimento END,
    updated_at = now()
  WHERE id = target_user_id;

  RETURN true;
END;
$function$;