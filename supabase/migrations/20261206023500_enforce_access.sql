-- Access enforcement; does not alter financial records.
-- Existing administrative roles are authoritative, as in the previous is_admin migration.
UPDATE public.profiles p SET tipo = CASE WHEN EXISTS (SELECT 1 FROM public.user_roles r WHERE r.user_id=p.id AND r.role='admin') THEN 'admin'::public.app_role ELSE 'user'::public.app_role END WHERE p.tipo IS DISTINCT FROM CASE WHEN EXISTS (SELECT 1 FROM public.user_roles r WHERE r.user_id=p.id AND r.role='admin') THEN 'admin'::public.app_role ELSE 'user'::public.app_role END;
CREATE OR REPLACE FUNCTION public.is_admin() RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
 SELECT EXISTS (SELECT 1 FROM public.user_roles r JOIN public.profiles p ON p.id=r.user_id WHERE r.user_id=auth.uid() AND r.role='admin' AND p.status='ativo')
$$;
CREATE OR REPLACE FUNCTION public.has_active_access() RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
 SELECT EXISTS (SELECT 1 FROM public.profiles p WHERE p.id=auth.uid() AND p.status='ativo' AND (public.is_admin() OR p.data_vencimento > now()))
$$;
REVOKE ALL ON FUNCTION public.has_active_access() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.has_active_access() TO authenticated;
DROP FUNCTION IF EXISTS public.admin_update_profile(uuid,text,public.app_role,text);
DROP POLICY IF EXISTS "Only admins can manage roles" ON public.user_roles;
DROP POLICY IF EXISTS "Admins can update any profile" ON public.profiles;
DROP POLICY IF EXISTS "Allow insert during signup" ON public.profiles;
DROP POLICY IF EXISTS "Users can update own profile non-sensitive" ON public.profiles;
-- Profiles can be changed through the administrator RPC; signup trigger remains unchanged.
CREATE OR REPLACE FUNCTION public.admin_update_profile(target_user_id uuid,new_nome text DEFAULT NULL,new_tipo public.app_role DEFAULT NULL,new_status text DEFAULT NULL,renovar_acesso boolean DEFAULT false) RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
 IF NOT public.is_admin() THEN RAISE EXCEPTION 'Only administrators can update user profiles'; END IF;
 UPDATE public.profiles SET nome=COALESCE(new_nome,nome),tipo=COALESCE(new_tipo,tipo),status=COALESCE(new_status,status),data_vencimento=CASE WHEN renovar_acesso THEN GREATEST(COALESCE(data_vencimento,now()),now())+interval '1 year' ELSE data_vencimento END,updated_at=now() WHERE id=target_user_id;
 IF NOT FOUND THEN RETURN false; END IF;
 IF new_tipo IS NOT NULL THEN
   DELETE FROM public.user_roles WHERE user_id=target_user_id AND role<>new_tipo;
   INSERT INTO public.user_roles(user_id,role) VALUES(target_user_id,new_tipo) ON CONFLICT DO NOTHING;
 END IF;
 RETURN true;
END $$;
DO $$ DECLARE t text; BEGIN
 FOREACH t IN ARRAY ARRAY['categorias','lancamentos','projecoes','configuracoes_usuario','cartoes_credito','pagamentos_cartao'] LOOP
   IF to_regclass('public.'||t) IS NOT NULL THEN
     EXECUTE format('CREATE POLICY active_access_required ON public.%I AS RESTRICTIVE FOR ALL TO authenticated USING (public.has_active_access()) WITH CHECK (public.has_active_access())',t);
   END IF;
 END LOOP;
END $$;
