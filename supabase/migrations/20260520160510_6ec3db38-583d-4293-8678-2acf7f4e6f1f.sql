
-- 1) Backfill user_roles from existing profiles
INSERT INTO public.user_roles (user_id, role)
SELECT p.id, p.tipo::app_role
FROM public.profiles p
WHERE p.tipo IN ('admin','user')
ON CONFLICT DO NOTHING;

-- 2) Harden is_admin() to also check user_roles
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $function$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = auth.uid() AND role = 'admin'
  )
$function$;

-- 3) Restrict self-update on profiles: block changes to sensitive columns
DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;

CREATE POLICY "Users can update own profile non-sensitive"
ON public.profiles
FOR UPDATE
USING (auth.uid() = id)
WITH CHECK (
  auth.uid() = id
  AND tipo = (SELECT tipo FROM public.profiles WHERE id = auth.uid())
  AND status = (SELECT status FROM public.profiles WHERE id = auth.uid())
  AND data_vencimento IS NOT DISTINCT FROM (SELECT data_vencimento FROM public.profiles WHERE id = auth.uid())
);

-- 4) Allow admins to update any profile (server-validated via is_admin / user_roles)
CREATE POLICY "Admins can update any profile"
ON public.profiles
FOR UPDATE
USING (public.is_admin())
WITH CHECK (public.is_admin());
