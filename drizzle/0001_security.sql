-- Étape 1B : rôle de l'API, droits, fonctions d'aide, RLS, vue admin_stats.
-- Le propriétaire (neondb_owner) applique ce fichier. La RLS n'est pas forcée pour lui.
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'iwadu_app') THEN
    CREATE ROLE iwadu_app LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOBYPASSRLS;
  END IF;
END
$$;
--> statement-breakpoint
GRANT USAGE ON SCHEMA public TO iwadu_app;
--> statement-breakpoint
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO iwadu_app;
--> statement-breakpoint
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO iwadu_app;
--> statement-breakpoint
-- Les modèles par domaine ne sont écrits que par le propriétaire (script de départ de la 1C).
REVOKE INSERT, UPDATE, DELETE ON public.sector_templates FROM iwadu_app;
--> statement-breakpoint
-- team_id, role et is_super_admin ne sont jamais modifiables par l'API : la 1C ajoutera des fonctions dédiées.
REVOKE UPDATE, DELETE ON public.profiles FROM iwadu_app;
--> statement-breakpoint
GRANT UPDATE (full_name, phone, job_title, sector, works_with_team, work_minutes_per_day, buffer_minutes_per_day, quick_mode, onboarded_at) ON public.profiles TO iwadu_app;
--> statement-breakpoint
CREATE FUNCTION public.current_user_id() RETURNS text
LANGUAGE sql STABLE
SET search_path = pg_catalog, pg_temp
AS $$ SELECT nullif(current_setting('app.user_id', true), '') $$;
--> statement-breakpoint
CREATE FUNCTION public.current_user_email() RETURNS text
LANGUAGE sql STABLE
SET search_path = pg_catalog, pg_temp
AS $$ SELECT lower(nullif(current_setting('app.user_email', true), '')) $$;
--> statement-breakpoint
CREATE FUNCTION public.current_profile_id() RETURNS uuid
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = pg_catalog, pg_temp
AS $$ SELECT p.id FROM public.profiles p WHERE p.user_id = public.current_user_id() $$;
--> statement-breakpoint
CREATE FUNCTION public.is_team_member(target_team uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = pg_catalog, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles p
    WHERE p.user_id = public.current_user_id() AND p.team_id = target_team
  )
$$;
--> statement-breakpoint
CREATE FUNCTION public.is_team_manager(target_team uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = pg_catalog, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles p
    WHERE p.user_id = public.current_user_id() AND p.team_id = target_team AND p.role = 'manager'
  )
$$;
--> statement-breakpoint
CREATE FUNCTION public.is_super_admin() RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = pg_catalog, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles p
    WHERE p.user_id = public.current_user_id() AND p.is_super_admin
  )
$$;
--> statement-breakpoint
-- Répond seulement vrai ou faux. En plpgsql pour que la migration passe même avant l'activation de Neon Auth.
CREATE FUNCTION public.account_exists(candidate text) RETURNS boolean
LANGUAGE plpgsql STABLE SECURITY DEFINER
SET search_path = pg_catalog, pg_temp
AS $$
BEGIN
  RETURN EXISTS (SELECT 1 FROM neon_auth."user" u WHERE lower(u.email) = lower(btrim(candidate)));
END
$$;
--> statement-breakpoint
REVOKE EXECUTE ON FUNCTION public.current_profile_id(), public.is_team_member(uuid), public.is_team_manager(uuid), public.is_super_admin(), public.account_exists(text) FROM PUBLIC;
--> statement-breakpoint
GRANT EXECUTE ON FUNCTION public.current_user_id(), public.current_user_email(), public.current_profile_id(), public.is_team_member(uuid), public.is_team_manager(uuid), public.is_super_admin(), public.account_exists(text) TO iwadu_app;
--> statement-breakpoint
ALTER TABLE public.teams ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
CREATE POLICY teams_select ON public.teams FOR SELECT TO iwadu_app USING (public.is_team_member(id));
--> statement-breakpoint
CREATE POLICY teams_insert ON public.teams FOR INSERT TO iwadu_app WITH CHECK (public.current_user_id() IS NOT NULL);
--> statement-breakpoint
CREATE POLICY teams_update ON public.teams FOR UPDATE TO iwadu_app USING (public.is_team_manager(id)) WITH CHECK (public.is_team_manager(id));
--> statement-breakpoint
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
CREATE POLICY profiles_select ON public.profiles FOR SELECT TO iwadu_app
  USING (user_id = public.current_user_id() OR (team_id IS NOT NULL AND public.is_team_member(team_id)));
--> statement-breakpoint
CREATE POLICY profiles_insert ON public.profiles FOR INSERT TO iwadu_app
  WITH CHECK (user_id = public.current_user_id() AND team_id IS NULL AND role = 'member' AND is_super_admin = false);
--> statement-breakpoint
CREATE POLICY profiles_update ON public.profiles FOR UPDATE TO iwadu_app
  USING (user_id = public.current_user_id()) WITH CHECK (user_id = public.current_user_id());
--> statement-breakpoint
ALTER TABLE public.sector_templates ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
CREATE POLICY sector_templates_select ON public.sector_templates FOR SELECT TO iwadu_app USING (public.current_user_id() IS NOT NULL);
--> statement-breakpoint
-- categories et services : lecture par les membres, écriture par le manager.
DO $$
DECLARE target text;
BEGIN
  FOREACH target IN ARRAY ARRAY['categories', 'services'] LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', target);
    EXECUTE format('CREATE POLICY %I ON public.%I FOR SELECT TO iwadu_app USING (public.is_team_member(team_id))', target || '_select', target);
    EXECUTE format('CREATE POLICY %I ON public.%I FOR INSERT TO iwadu_app WITH CHECK (public.is_team_manager(team_id))', target || '_insert', target);
    EXECUTE format('CREATE POLICY %I ON public.%I FOR UPDATE TO iwadu_app USING (public.is_team_manager(team_id)) WITH CHECK (public.is_team_manager(team_id))', target || '_update', target);
    EXECUTE format('CREATE POLICY %I ON public.%I FOR DELETE TO iwadu_app USING (public.is_team_manager(team_id))', target || '_delete', target);
  END LOOP;
END
$$;
--> statement-breakpoint
-- Tables métier : lecture et écriture par les membres de l'espace.
DO $$
DECLARE target text;
BEGIN
  FOREACH target IN ARRAY ARRAY['member_skills', 'clients', 'tasks', 'task_events', 'calendar_connections', 'calendar_events', 'meeting_reports', 'arbitrations', 'daily_briefs', 'monthly_reports'] LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', target);
    EXECUTE format('CREATE POLICY %I ON public.%I FOR ALL TO iwadu_app USING (public.is_team_member(team_id)) WITH CHECK (public.is_team_member(team_id))', target || '_team_members', target);
  END LOOP;
END
$$;
--> statement-breakpoint
ALTER TABLE public.feedback ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
CREATE POLICY feedback_select ON public.feedback FOR SELECT TO iwadu_app
  USING (profile_id = public.current_profile_id() OR public.is_super_admin());
--> statement-breakpoint
CREATE POLICY feedback_insert ON public.feedback FOR INSERT TO iwadu_app WITH CHECK (profile_id = public.current_profile_id());
--> statement-breakpoint
ALTER TABLE public.ai_usage ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
CREATE POLICY ai_usage_select ON public.ai_usage FOR SELECT TO iwadu_app USING (profile_id = public.current_profile_id());
--> statement-breakpoint
CREATE POLICY ai_usage_insert ON public.ai_usage FOR INSERT TO iwadu_app WITH CHECK (profile_id = public.current_profile_id());
--> statement-breakpoint
ALTER TABLE public.invitations ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
CREATE POLICY invitations_select ON public.invitations FOR SELECT TO iwadu_app
  USING (public.is_super_admin() OR lower(email) = public.current_user_email());
--> statement-breakpoint
CREATE POLICY invitations_insert ON public.invitations FOR INSERT TO iwadu_app WITH CHECK (public.is_super_admin());
--> statement-breakpoint
CREATE POLICY invitations_update ON public.invitations FOR UPDATE TO iwadu_app USING (public.is_super_admin()) WITH CHECK (public.is_super_admin());
--> statement-breakpoint
CREATE POLICY invitations_delete ON public.invitations FOR DELETE TO iwadu_app USING (public.is_super_admin());
--> statement-breakpoint
-- Vue possédée par le propriétaire : elle lit toutes les lignes, mais ne renvoie rien sans super-admin.
CREATE VIEW public.admin_stats AS
SELECT
  p.id AS profile_id,
  p.team_id,
  p.job_title,
  p.sector,
  (SELECT count(*) FROM public.tasks t WHERE coalesce(t.assignee_id, t.created_by) = p.id AND t.status = 'todo') AS tasks_todo,
  (SELECT count(*) FROM public.tasks t WHERE coalesce(t.assignee_id, t.created_by) = p.id AND t.status = 'in_progress') AS tasks_in_progress,
  (SELECT count(*) FROM public.tasks t WHERE coalesce(t.assignee_id, t.created_by) = p.id AND t.status = 'in_review') AS tasks_in_review,
  (SELECT count(*) FROM public.tasks t WHERE coalesce(t.assignee_id, t.created_by) = p.id AND t.status = 'done') AS tasks_done,
  (SELECT count(*) FROM public.ai_usage a WHERE a.profile_id = p.id) AS ai_calls,
  (SELECT coalesce(sum(a.cost_usd), 0) FROM public.ai_usage a WHERE a.profile_id = p.id) AS ai_cost_usd
FROM public.profiles p
WHERE public.is_super_admin();
--> statement-breakpoint
REVOKE ALL ON public.admin_stats FROM iwadu_app;
--> statement-breakpoint
GRANT SELECT ON public.admin_stats TO iwadu_app;
