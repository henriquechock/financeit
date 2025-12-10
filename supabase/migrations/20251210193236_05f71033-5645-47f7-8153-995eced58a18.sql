-- Create a SECURITY DEFINER function for admin profile updates
CREATE OR REPLACE FUNCTION public.admin_update_profile(
  target_user_id uuid,
  new_nome text DEFAULT NULL,
  new_tipo app_role DEFAULT NULL,
  new_status text DEFAULT NULL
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
    updated_at = now()
  WHERE id = target_user_id;
  
  RETURN true;
END;
$$;