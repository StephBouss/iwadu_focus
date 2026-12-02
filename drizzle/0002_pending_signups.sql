CREATE TABLE "pending_signups" (
	"email" text PRIMARY KEY NOT NULL,
	"first_name" text NOT NULL,
	"last_name" text NOT NULL,
	"phone" text NOT NULL,
	"sector" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "pending_signups_email_check" CHECK ("pending_signups"."email" = lower("pending_signups"."email") and position('@' in "pending_signups"."email") > 1),
	CONSTRAINT "pending_signups_first_name_check" CHECK (char_length("pending_signups"."first_name") between 1 and 60),
	CONSTRAINT "pending_signups_last_name_check" CHECK (char_length("pending_signups"."last_name") between 1 and 60),
	CONSTRAINT "pending_signups_phone_check" CHECK ("pending_signups"."phone" ~ '^\+[1-9][0-9]{4,14}$'),
	CONSTRAINT "pending_signups_sector_check" CHECK ("pending_signups"."sector" in ('agence_communication', 'banque_finance', 'cabinet_comptable', 'btp', 'sante', 'education', 'commerce', 'tech', 'administration', 'ong', 'agriculture', 'transport', 'immobilier', 'hotellerie', 'industrie', 'autre'))
);
--> statement-breakpoint
-- Partie écrite à la main (comme 0001) : la table n'est lisible que par les deux fonctions ci-dessous.
-- Les droits par défaut de 0001 donnent SELECT, INSERT, UPDATE, DELETE à iwadu_app sur toute nouvelle table : on les retire.
REVOKE ALL ON public.pending_signups FROM iwadu_app;
--> statement-breakpoint
ALTER TABLE public.pending_signups ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
-- Appelée avant l'envoi du lien magique (sans utilisateur connecté). Purge d'abord les lignes de plus de 24 h,
-- puis insère ou remplace la ligne de cet e-mail. Les contrôles de la table refusent toute valeur hors règle.
CREATE FUNCTION public.save_pending_signup(p_email text, p_first_name text, p_last_name text, p_phone text, p_sector text) RETURNS void
LANGUAGE sql VOLATILE SECURITY DEFINER
SET search_path = pg_catalog, pg_temp
AS $$
  DELETE FROM public.pending_signups WHERE created_at < now() - interval '24 hours';
  INSERT INTO public.pending_signups (email, first_name, last_name, phone, sector, created_at)
  VALUES (lower(btrim(p_email)), p_first_name, p_last_name, p_phone, p_sector, now())
  ON CONFLICT (email) DO UPDATE SET
    first_name = excluded.first_name,
    last_name = excluded.last_name,
    phone = excluded.phone,
    sector = excluded.sector,
    created_at = excluded.created_at;
$$;
--> statement-breakpoint
-- Appelée à la création du profil : lit et supprime la ligne de l'e-mail vérifié du jeton (posé par l'API), si elle a moins de 24 h.
CREATE FUNCTION public.claim_pending_signup() RETURNS TABLE (first_name text, last_name text, phone text, sector text)
LANGUAGE sql VOLATILE SECURITY DEFINER
SET search_path = pg_catalog, pg_temp
AS $$
  DELETE FROM public.pending_signups p
  WHERE p.email = public.current_user_email() AND p.created_at > now() - interval '24 hours'
  RETURNING p.first_name, p.last_name, p.phone, p.sector;
$$;
--> statement-breakpoint
REVOKE EXECUTE ON FUNCTION public.save_pending_signup(text, text, text, text, text), public.claim_pending_signup() FROM PUBLIC;
--> statement-breakpoint
GRANT EXECUTE ON FUNCTION public.save_pending_signup(text, text, text, text, text), public.claim_pending_signup() TO iwadu_app;
