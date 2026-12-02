# Tableau de bord super-administrateur (F03) — plan de mise en œuvre

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Un écran `/admin`, réservé au super-admin, qui affiche les statistiques agrégées (inscrits, actifs sur 7 jours, tâches créées, coût de l'IA du mois en USD et en FCFA au taux du jour), les avis et les invitations, et permet d'inviter un testeur.

**Architecture:** Une migration ajoute `profiles.last_seen_at`, complète la vue `admin_stats`, ajoute la vue `admin_invitations` et la fonction `admin_invite_tester`. L'API Hono expose `GET /api/admin/overview` (une seule lecture, assemblée par une fonction pure `buildOverview`) et `POST /api/admin/invitations`. L'écran React lit tout en un appel et suit le système visuel existant (verre, trois couleurs).

**Tech Stack:** React 18, TypeScript strict, Vite, Tailwind v4, React Router 7, Hono, Drizzle ORM + `@neondatabase/serverless`, Zod 4, Vitest.

Conception : `docs/superpowers/specs/2026-12-02-tableau-de-bord-super-admin-design.md`.

## Global Constraints

- Interface et messages en français ; code, variables et tables en anglais.
- Le super-admin ne voit jamais le contenu des tâches (ni `title`, ni `description`) : aucune requête de ce plan ne lit ces colonnes.
- Aucune clé secrète côté navigateur ; le navigateur ne parle qu'à `/api/*`.
- RLS : `iwadu_app` n'obtient que `SELECT` sur les vues admin ; toute fonction `SECURITY DEFINER` porte `SET search_path = pg_catalog, pg_temp`.
- Migrations Drizzle versionnées dans `drizzle/`, appliquées d'abord sur la branche Neon `dev`.
- Montants FCFA entiers avec une espace insécable pour les milliers (`formatFcfa`). Dates affichées dans `Africa/Libreville`.
- `EUR_TO_XAF = 655.957` ; taux de secours `600`, marqué `approximate: true`.
- Taux euro / dollar : `https://api.frankfurter.app/latest?from=USD&to=EUR`, cache 12 h, délai 3 s, nouvel essai au plus toutes les 10 minutes après un échec.
- Mobile first (360 px), zones tactiles de 44 px (`min-h-11`), champs en 16 px (`text-base`), 3 tailles de texte au plus par écran (`text-2xl`, base, `text-sm`).
- Couleurs de sens seulement : jaune « Inactif » (`Badge tone="attention"`), vert « Acceptée » (`Badge tone="success"`), rouge pour les erreurs (`bg-danger`), bouton principal vert (`Button` par défaut).
- Pas de nouvelle dépendance.
- Travail dans la copie `D:\APPLICATION\Projet perso\iwadu-focus\.claude\worktrees\admin-dashboard`, branche `worktree-admin-dashboard`. Commits en français, préfixés `Étape 1C : `, terminés par `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
- Avant de dire qu'une tâche est finie : `npm run build`, `npm run lint`, `npm run test`.

## Écarts mineurs avec la conception (à reporter dans le document de conception à la tâche 1)

- `npm run admin:grant -- dev|main <e-mail>` prend la branche, comme `db:migrate`.
- `POST /api/admin/invitations` renvoie `{ invitation }`, le lien étant dans `invitation.link`.
- Le nom de l'espace de chaque invitation vient d'une vue `admin_invitations` (le super-admin n'est pas membre de ces espaces, la RLS de `teams` les lui cache).

## Carte des fichiers

| Fichier | Rôle |
|---|---|
| `.gitignore` | ignorer `.claude/worktrees/` |
| `src/db/schema.ts` | colonne `lastSeenAt` |
| `drizzle/0002_last_seen.sql` (généré) | `ALTER TABLE profiles ADD COLUMN last_seen_at` |
| `drizzle/0003_admin_dashboard.sql` (écrit à la main) | droit de colonne, vues `admin_stats` et `admin_invitations`, fonction `admin_invite_tester` |
| `src/db/admin-migration.test.ts` | contrôles statiques de `0003` |
| `tests/rls/isolation.test.ts` | contrôles RLS sur la branche dev |
| `scripts/admin-grant-args.ts` + test | lecture des arguments du script |
| `scripts/admin-grant.ts` | donne le droit super-admin |
| `src/lib/exchange-rate.ts` + test | taux USD → FCFA (pur) |
| `src/lib/admin-stats.ts` + test | assemblage de la réponse `overview` (pur) |
| `src/lib/format.ts` + test | `formatUsd`, `formatDateTime`, `formatDay` |
| `src/lib/api-schemas.ts` | schémas Zod de `overview`, de l'invitation et de `/me` |
| `src/lib/messages.ts` | nouveaux messages |
| `src/server/exchange-rate.ts` + test | lecture de Frankfurter avec cache |
| `src/server/errors.ts` + test | `ForbiddenError`, `ConflictError`, `pgErrorCode` |
| `src/server/admin-rows.ts` + test | conversion des lignes Postgres |
| `src/server/db.ts` | `isSuperAdmin`, `last_seen_at`, `readAdminData`, `inviteTester` |
| `src/server/app.ts` + test | routes admin, `/me` |
| `src/server/index.ts` | branchement des nouvelles dépendances |
| `src/components/ui/field.ts` | classe partagée des champs |
| `src/components/ui/icons.tsx` | `IconShield` |
| `src/features/auth/current-user.ts` | `useOptionalCurrentUser` |
| `src/features/admin/admin-api.ts` | appels de l'API admin |
| `src/features/admin/use-admin-overview.ts` | état de chargement de l'écran |
| `src/features/admin/StatTiles.tsx`, `BreakdownBars.tsx`, `UsersList.tsx`, `FeedbackList.tsx`, `InvitationsList.tsx`, `InviteSheet.tsx`, `AdminPage.tsx` | écran |
| `src/app/router.tsx`, `src/app/AppShell.tsx`, `src/features/profile/ProfilePage.tsx` | route et accès |

---

### Task 1 : Migration de la base

**Files:**
- Modify: `.gitignore`
- Modify: `src/db/schema.ts` (table `profiles`, après `onboardedAt`)
- Create (généré) : `drizzle/0002_last_seen.sql`, `drizzle/meta/0002_snapshot.json`, entrée dans `drizzle/meta/_journal.json`
- Create (généré puis rempli) : `drizzle/0003_admin_dashboard.sql`
- Test: `src/db/admin-migration.test.ts`
- Modify: `docs/superpowers/specs/2026-12-02-tableau-de-bord-super-admin-design.md` (écarts mineurs ci-dessus)

**Interfaces:**
- Produces : colonne `profiles.last_seen_at` ; vue `admin_stats` (colonnes `profile_id, team_id, full_name, job_title, sector, created_at, last_seen_at, tasks_created, tasks_todo, tasks_in_progress, tasks_in_review, tasks_done, ai_calls, ai_cost_usd, ai_calls_month, ai_cost_usd_month`) ; vue `admin_invitations` (`id, email, team_name, created_at, accepted_at`) ; fonction `public.admin_invite_tester(p_email text, p_name text) RETURNS uuid` qui lève `42501` si l'appelant n'est pas super-admin et `23505` si une invitation non acceptée existe pour cet e-mail.

- [ ] **Step 1 : Ignorer les copies de travail**

Ajouter à la fin de `.gitignore` :

```
.claude/worktrees/
```

- [ ] **Step 2 : Écrire le test statique (il échoue, le fichier n'existe pas)**

`src/db/admin-migration.test.ts` :

```ts
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const sqlText = readFileSync('drizzle/0003_admin_dashboard.sql', 'utf8');
const between = (start: string, end: string) => sqlText.slice(sqlText.indexOf(start), sqlText.indexOf(end, sqlText.indexOf(start)));

describe('migration du tableau de bord super-admin', () => {
  it("fixe le search_path de chaque fonction SECURITY DEFINER", () => {
    const definers = sqlText.split('CREATE FUNCTION').slice(1).filter((block) => block.includes('SECURITY DEFINER'));
    expect(definers.length).toBe(1);
    for (const block of definers) expect(block).toContain('SET search_path = pg_catalog, pg_temp');
  });
  it('ne montre jamais le contenu des tâches dans admin_stats', () => {
    const view = between('CREATE VIEW public.admin_stats', '--> statement-breakpoint');
    expect(view.length).toBeGreaterThan(0);
    expect(view).not.toMatch(/\btitle\b|\bdescription\b/);
    expect(view).toContain('WHERE public.is_super_admin()');
  });
  it('réserve admin_invitations au super-admin', () => {
    expect(between('CREATE VIEW public.admin_invitations', '--> statement-breakpoint')).toContain('WHERE public.is_super_admin()');
  });
  it("ne laisse que la lecture des vues à iwadu_app", () => {
    for (const view of ['admin_stats', 'admin_invitations']) {
      expect(sqlText).toContain(`REVOKE ALL ON public.${view} FROM iwadu_app;`);
      expect(sqlText).toContain(`GRANT SELECT ON public.${view} TO iwadu_app;`);
    }
  });
  it("retire l'exécution publique de la fonction d'invitation", () => {
    expect(sqlText).toContain('REVOKE EXECUTE ON FUNCTION public.admin_invite_tester(text, text) FROM PUBLIC;');
    expect(sqlText).toContain('GRANT EXECUTE ON FUNCTION public.admin_invite_tester(text, text) TO iwadu_app;');
  });
});
```

Run: `npx vitest run src/db/admin-migration.test.ts`
Expected: FAIL avec `ENOENT: no such file or directory, open 'drizzle/0003_admin_dashboard.sql'`.

- [ ] **Step 3 : Ajouter la colonne au schéma**

Dans `src/db/schema.ts`, table `profiles`, juste après `onboardedAt: timestampTz('onboarded_at'),` :

```ts
    // Dernière ouverture de l'app (mise à jour par /api/me au plus une fois par heure), pour « actifs sur 7 jours ».
    lastSeenAt: timestampTz('last_seen_at'),
```

- [ ] **Step 4 : Générer les deux migrations**

```
npx drizzle-kit generate --name last_seen
npx drizzle-kit generate --custom --name admin_dashboard
```

Expected : `drizzle/0002_last_seen.sql` contient `ALTER TABLE "profiles" ADD COLUMN "last_seen_at" timestamp with time zone;` et `drizzle/0003_admin_dashboard.sql` existe (vide ou avec un commentaire).

- [ ] **Step 5 : Écrire `drizzle/0003_admin_dashboard.sql`**

Remplacer tout le contenu par :

```sql
-- Étape 1C : tableau de bord super-admin. Le propriétaire (neondb_owner) applique ce fichier.
GRANT UPDATE (last_seen_at) ON public.profiles TO iwadu_app;
--> statement-breakpoint
DROP VIEW public.admin_stats;
--> statement-breakpoint
-- Vue possédée par le propriétaire : elle lit toutes les lignes, mais ne renvoie rien sans super-admin.
-- Le mois commence le 1er à minuit, heure de Libreville.
CREATE VIEW public.admin_stats AS
SELECT
  p.id AS profile_id,
  p.team_id,
  p.full_name,
  p.job_title,
  p.sector,
  p.created_at,
  p.last_seen_at,
  (SELECT count(*) FROM public.tasks t WHERE t.created_by = p.id) AS tasks_created,
  (SELECT count(*) FROM public.tasks t WHERE coalesce(t.assignee_id, t.created_by) = p.id AND t.status = 'todo') AS tasks_todo,
  (SELECT count(*) FROM public.tasks t WHERE coalesce(t.assignee_id, t.created_by) = p.id AND t.status = 'in_progress') AS tasks_in_progress,
  (SELECT count(*) FROM public.tasks t WHERE coalesce(t.assignee_id, t.created_by) = p.id AND t.status = 'in_review') AS tasks_in_review,
  (SELECT count(*) FROM public.tasks t WHERE coalesce(t.assignee_id, t.created_by) = p.id AND t.status = 'done') AS tasks_done,
  (SELECT count(*) FROM public.ai_usage a WHERE a.profile_id = p.id) AS ai_calls,
  (SELECT coalesce(sum(a.cost_usd), 0) FROM public.ai_usage a WHERE a.profile_id = p.id) AS ai_cost_usd,
  (SELECT count(*) FROM public.ai_usage a WHERE a.profile_id = p.id
     AND a.created_at >= date_trunc('month', now() AT TIME ZONE 'Africa/Libreville') AT TIME ZONE 'Africa/Libreville') AS ai_calls_month,
  (SELECT coalesce(sum(a.cost_usd), 0) FROM public.ai_usage a WHERE a.profile_id = p.id
     AND a.created_at >= date_trunc('month', now() AT TIME ZONE 'Africa/Libreville') AT TIME ZONE 'Africa/Libreville') AS ai_cost_usd_month
FROM public.profiles p
WHERE public.is_super_admin();
--> statement-breakpoint
REVOKE ALL ON public.admin_stats FROM iwadu_app;
--> statement-breakpoint
GRANT SELECT ON public.admin_stats TO iwadu_app;
--> statement-breakpoint
-- Le super-admin n'est pas membre des espaces des testeurs : cette vue lui donne leur nom.
CREATE VIEW public.admin_invitations AS
SELECT i.id, i.email, t.name AS team_name, i.created_at, i.accepted_at
FROM public.invitations i
LEFT JOIN public.teams t ON t.id = i.team_id
WHERE public.is_super_admin();
--> statement-breakpoint
REVOKE ALL ON public.admin_invitations FROM iwadu_app;
--> statement-breakpoint
GRANT SELECT ON public.admin_invitations TO iwadu_app;
--> statement-breakpoint
-- Crée en une fois l'espace du testeur et son invitation (rôle manager).
-- 42501 : appelant non super-admin. 23505 : invitation déjà en attente pour cet e-mail.
CREATE FUNCTION public.admin_invite_tester(p_email text, p_name text) RETURNS uuid
LANGUAGE plpgsql VOLATILE SECURITY DEFINER
SET search_path = pg_catalog, pg_temp
AS $$
DECLARE
  v_email text := lower(btrim(p_email));
  v_team uuid;
  v_invitation uuid;
BEGIN
  IF NOT public.is_super_admin() THEN
    RAISE EXCEPTION 'réservé au super-administrateur' USING ERRCODE = '42501';
  END IF;
  IF EXISTS (SELECT 1 FROM public.invitations i WHERE lower(i.email) = v_email AND i.accepted_at IS NULL) THEN
    RAISE EXCEPTION 'invitation déjà en attente' USING ERRCODE = '23505';
  END IF;
  INSERT INTO public.teams (name) VALUES ('Espace de ' || btrim(p_name)) RETURNING id INTO v_team;
  INSERT INTO public.invitations (email, team_id, role, invited_by)
    VALUES (v_email, v_team, 'manager', public.current_profile_id())
    RETURNING id INTO v_invitation;
  RETURN v_invitation;
END
$$;
--> statement-breakpoint
REVOKE EXECUTE ON FUNCTION public.admin_invite_tester(text, text) FROM PUBLIC;
--> statement-breakpoint
GRANT EXECUTE ON FUNCTION public.admin_invite_tester(text, text) TO iwadu_app;
```

- [ ] **Step 6 : Lancer les tests**

Run: `npx vitest run src/db`
Expected: PASS (les tests existants de `schema.test.ts` et `security-migration.test.ts` passent toujours ; les 5 nouveaux passent).

- [ ] **Step 7 : Reporter les écarts mineurs dans la conception**

Dans `docs/superpowers/specs/2026-12-02-tableau-de-bord-super-admin-design.md` :
- section 2, remplacer `npm run admin:grant -- <e-mail>` par `npm run admin:grant -- dev|main <e-mail>` ;
- section 3, remplacer `appelle \`admin_invite_tester\` et renvoie \`{ invitation, link }\`` par `appelle \`admin_invite_tester\` et renvoie \`{ invitation }\` (le lien est dans \`invitation.link\`)` ;
- section 1, ajouter un point : `- **Vue \`admin_invitations\`** (\`id, email, team_name, created_at, accepted_at\`), filtrée par \`is_super_admin()\`, \`SELECT\` seulement pour \`iwadu_app\` : le super-admin n'est pas membre des espaces des testeurs et ne pourrait pas lire leur nom.`

- [ ] **Step 8 : Commit**

```bash
git add .gitignore src/db/schema.ts src/db/admin-migration.test.ts drizzle docs/superpowers/specs/2026-12-02-tableau-de-bord-super-admin-design.md
git commit -m "Étape 1C : migration du tableau de bord super-admin (dernière activité, vues, invitation)

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 2 : Appliquer sur la branche dev et contrôler la RLS

**Files:**
- Modify: `tests/rls/isolation.test.ts`

**Interfaces:**
- Consumes : la migration de la tâche 1.

- [ ] **Step 1 : Récupérer les secrets locaux dans la copie de travail**

`.dev.vars` est ignoré par Git, il n'existe pas dans la copie de travail. Le copier depuis le dossier principal (sans afficher son contenu) :

```bash
cp "D:/APPLICATION/Projet perso/iwadu-focus/.dev.vars" .dev.vars
```

Expected : aucune sortie. Si le fichier n'existe pas, s'arrêter et demander à Steph.

- [ ] **Step 2 : Ajouter les contrôles RLS (ils échouent tant que la migration n'est pas appliquée)**

Dans `tests/rls/isolation.test.ts` :

1. Ajouter dans `ids` : `invitationEmail: \`rls-invite-${run}@example.invalid\`,` (après `taskB`).
2. Dans `afterAll`, avant `delete from teams`, ajouter :

```ts
      await owner.query('delete from invitations where email = $1', [ids.invitationEmail]);
      await owner.query("delete from teams where name = 'Espace de Testeur RLS'");
```

3. Remplacer le test `'remplit admin_stats pour le super-admin seulement, sans contenu de tâche'` par :

```ts
  it('remplit admin_stats pour le super-admin seulement, sans contenu de tâche', async () => {
    await asUser(users.a, async (client) => {
      expect(await count(client, 'select count(*) from admin_stats')).toBe(0);
      expect(await count(client, 'select count(*) from admin_invitations')).toBe(0);
    });
    await asUser(users.admin, async (client) => {
      const { rows } = await client.query('select * from admin_stats where profile_id = $1', [ids.profileB]);
      expect(rows).toHaveLength(1);
      expect(Number(rows[0].tasks_todo)).toBe(1);
      expect(Number(rows[0].tasks_created)).toBe(1);
      expect(Number(rows[0].ai_calls_month)).toBe(0);
      expect(Object.keys(rows[0])).not.toContain('title');
      expect(Object.keys(rows[0])).not.toContain('description');
    });
  });

  it("réserve admin_invite_tester au super-admin et refuse un doublon en attente", async () => {
    await expect(
      asUser(users.a, (client) => client.query("select public.admin_invite_tester($1, 'Intrus')", [ids.invitationEmail])),
    ).rejects.toThrow(/réservé au super-administrateur/);
    // Hors annulation, comme l'API : la première invitation doit exister pour le contrôle du doublon ; afterAll l'efface.
    const client = await app.connect();
    try {
      await client.query('begin');
      await client.query("select set_config('app.user_id', $1, true)", [users.admin]);
      const first = await client.query("select public.admin_invite_tester($1, 'Testeur RLS') as id", [ids.invitationEmail.toUpperCase()]);
      expect(first.rows[0].id).toMatch(/^[0-9a-f-]{36}$/);
      await client.query('commit');
      await client.query('begin');
      await client.query("select set_config('app.user_id', $1, true)", [users.admin]);
      await expect(client.query("select public.admin_invite_tester($1, 'Testeur RLS')", [ids.invitationEmail])).rejects.toThrow(/déjà en attente/);
      await client.query('rollback');
    } finally {
      await client.query('rollback').catch(() => undefined);
      client.release();
    }
    await asUser(users.admin, async (client) => {
      const { rows } = await client.query('select email, team_name from admin_invitations where email = $1', [ids.invitationEmail]);
      expect(rows).toEqual([{ email: ids.invitationEmail, team_name: 'Espace de Testeur RLS' }]);
    });
  });

  it("laisse chacun mettre à jour sa dernière activité, jamais celle d'un autre", async () => {
    await asUser(users.a, async (client) => {
      expect((await client.query('update profiles set last_seen_at = now() where id = $1', [ids.profileA])).rowCount).toBe(1);
      expect((await client.query('update profiles set last_seen_at = now() where id = $1', [ids.profileB])).rowCount).toBe(0);
    });
  });
```

- [ ] **Step 3 : Lancer le test RLS avant la migration**

Run: `npm run test:rls`
Expected: FAIL (`relation "admin_invitations" does not exist` ou `column "tasks_created" does not exist`).

- [ ] **Step 4 : Appliquer la migration sur dev**

Run: `npm run db:migrate -- dev`
Expected: `Migrations appliquées sur dev. Mot de passe d'iwadu_app mis à jour.`

- [ ] **Step 5 : Relancer le test RLS**

Run: `npm run test:rls`
Expected: PASS, tous les tests, dont les 2 nouveaux.

- [ ] **Step 6 : Commit**

```bash
git add tests/rls/isolation.test.ts
git commit -m "Étape 1C : contrôles RLS des vues admin et de l'invitation

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 3 : Script `admin:grant`

**Files:**
- Create: `scripts/admin-grant-args.ts`
- Test: `scripts/admin-grant-args.test.ts`
- Create: `scripts/admin-grant.ts`
- Modify: `package.json` (scripts)

**Interfaces:**
- Consumes : `parseTarget`, `ownerUrlName`, `readDevVars`, `requireVar` de `scripts/env-file.ts` ; `normalizeEmail` de `src/lib/email.ts`.
- Produces : `parseGrantArgs(argv: string[]): { target: Target; email: string }`.

- [ ] **Step 1 : Écrire le test**

`scripts/admin-grant-args.test.ts` :

```ts
import { describe, expect, it } from 'vitest';
import { parseGrantArgs } from './admin-grant-args';

describe('parseGrantArgs', () => {
  it("lit la branche et nettoie l'e-mail", () => {
    expect(parseGrantArgs(['dev', '  Steph@Gmail.COM '])).toEqual({ target: 'dev', email: 'steph@gmail.com' });
    expect(parseGrantArgs(['main', 'a@b.ga'])).toEqual({ target: 'main', email: 'a@b.ga' });
  });
  it('refuse une branche inconnue', () => {
    expect(() => parseGrantArgs(['prod', 'a@b.ga'])).toThrow('Indique la branche : dev ou main.');
  });
  it('refuse un e-mail absent ou mal écrit', () => {
    expect(() => parseGrantArgs(['dev'])).toThrow("Indique l'e-mail du compte : npm run admin:grant -- dev ton@email.com");
    expect(() => parseGrantArgs(['dev', 'pas-un-email'])).toThrow("Indique l'e-mail du compte : npm run admin:grant -- dev ton@email.com");
  });
});
```

Run: `npx vitest run scripts/admin-grant-args.test.ts`
Expected: FAIL (module introuvable).

- [ ] **Step 2 : Écrire `scripts/admin-grant-args.ts`**

```ts
import { normalizeEmail } from '../src/lib/email';
import { parseTarget, type Target } from './env-file';

export function parseGrantArgs(argv: string[]): { target: Target; email: string } {
  const target = parseTarget(argv[0]);
  const email = normalizeEmail(argv[1] ?? '');
  if (!email) throw new Error("Indique l'e-mail du compte : npm run admin:grant -- dev ton@email.com");
  return { target, email };
}
```

Run: `npx vitest run scripts/admin-grant-args.test.ts`
Expected: PASS.

- [ ] **Step 3 : Écrire `scripts/admin-grant.ts`**

```ts
import { Pool } from '@neondatabase/serverless';
import { parseGrantArgs } from './admin-grant-args';
import { ownerUrlName, readDevVars, requireVar } from './env-file';

// npm run admin:grant -- dev|main <e-mail> : donne le droit super-admin au compte Neon Auth de cet e-mail.
// Lancé avec le propriétaire de la base : l'API ne peut jamais donner ce droit.
async function main(): Promise<void> {
  const { target, email } = parseGrantArgs(process.argv.slice(2));
  const { vars } = readDevVars();
  const pool = new Pool({ connectionString: requireVar(vars, ownerUrlName(target)) });
  try {
    const { rows } = await pool.query<{ id: string; name: string | null }>(
      'select id::text as id, name from neon_auth."user" where lower(email) = $1 limit 1',
      [email],
    );
    const account = rows[0];
    if (!account) {
      throw new Error("Aucun compte avec cet e-mail. Connecte-toi d'abord une fois dans l'app avec cette adresse, puis relance la commande.");
    }
    await pool.query(
      `insert into public.profiles (user_id, full_name, is_super_admin) values ($1, $2, true)
       on conflict (user_id) do update set is_super_admin = true`,
      [account.id, account.name?.trim() || null],
    );
    console.log(`Droit super-admin donné sur ${target}.`);
  } finally {
    await pool.end();
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : 'Erreur inconnue.');
  process.exit(1);
});
```

- [ ] **Step 4 : Ajouter la commande**

Dans `package.json`, section `scripts`, après `"db:migrate": "tsx scripts/db.ts",` :

```json
    "admin:grant": "tsx scripts/admin-grant.ts",
```

- [ ] **Step 5 : Essayer sur dev**

Run: `npm run admin:grant -- dev pas-un-email`
Expected: `Indique l'e-mail du compte : npm run admin:grant -- dev ton@email.com`, code de sortie 1.

(L'essai avec le vrai e-mail de Steph se fait avec lui, à la tâche 9.)

- [ ] **Step 6 : Commit**

```bash
git add scripts/admin-grant.ts scripts/admin-grant-args.ts scripts/admin-grant-args.test.ts package.json
git commit -m "Étape 1C : commande admin:grant pour le droit super-admin

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 4 : Logique pure (taux, assemblage, formats, schémas)

**Files:**
- Create: `src/lib/exchange-rate.ts`, test `src/lib/exchange-rate.test.ts`
- Modify: `src/lib/api-schemas.ts`
- Create: `src/lib/admin-stats.ts`, test `src/lib/admin-stats.test.ts`
- Modify: `src/lib/format.ts`, test `src/lib/format.test.ts`

**Interfaces:**
- Produces :
  - `EUR_TO_XAF`, `FALLBACK_USD_TO_XAF`, `FALLBACK_RATE: ExchangeRate`, `type ExchangeRate = { usdToXaf: number; date: string | null; approximate: boolean }`, `rateFromFrankfurter(data: unknown): ExchangeRate | null`, `usdToFcfa(usd: number, rate: ExchangeRate): number`.
  - `AdminOverviewSchema`, `AdminInvitationSchema`, `CreateInvitationResponseSchema`, `type AdminOverview`, `type AdminInvitation`, `type AdminUser`.
  - `type AdminStatRow`, `type AdminFeedbackRow`, `type AdminInvitationRow`, `type AdminData`, `isActiveSince`, `breakdown`, `invitationLink`, `toAdminInvitation`, `whatsappShareUrl`, `buildOverview`.
  - `formatUsd(amount: number): string`, `formatDateTime(iso: string, timeZone?: string): string`, `formatDay(isoDate: string): string`, `DEFAULT_TIME_ZONE`.

- [ ] **Step 1 : Tests du taux**

`src/lib/exchange-rate.test.ts` :

```ts
import { describe, expect, it } from 'vitest';
import { EUR_TO_XAF, FALLBACK_RATE, rateFromFrankfurter, usdToFcfa } from './exchange-rate';

describe('rateFromFrankfurter', () => {
  it("calcule le taux USD → FCFA à partir de l'euro", () => {
    expect(rateFromFrankfurter({ amount: 1, base: 'USD', date: '2026-12-01', rates: { EUR: 0.92 } })).toEqual({
      usdToXaf: 603.48,
      date: '2026-12-01',
      approximate: false,
    });
  });
  it('utilise la parité fixe officielle', () => {
    expect(EUR_TO_XAF).toBe(655.957);
  });
  it('rejette une réponse invalide', () => {
    for (const data of [null, {}, { date: '2026-12-01', rates: {} }, { date: 'hier', rates: { EUR: 0.9 } }, { date: '2026-12-01', rates: { EUR: -1 } }]) {
      expect(rateFromFrankfurter(data)).toBeNull();
    }
  });
});

describe('usdToFcfa', () => {
  it('arrondit au franc', () => {
    expect(usdToFcfa(1.5, { usdToXaf: 603.48, date: '2026-12-01', approximate: false })).toBe(905);
    expect(usdToFcfa(0, FALLBACK_RATE)).toBe(0);
  });
  it('a un taux de secours marqué approximatif', () => {
    expect(FALLBACK_RATE).toEqual({ usdToXaf: 600, date: null, approximate: true });
  });
});
```

Run: `npx vitest run src/lib/exchange-rate.test.ts` — Expected: FAIL (module introuvable).

- [ ] **Step 2 : `src/lib/exchange-rate.ts`**

```ts
import { z } from 'zod';

// Le franc CFA (XAF) est arrimé à l'euro : 1 EUR = 655,957 FCFA, taux officiel fixe.
export const EUR_TO_XAF = 655.957;
// Utilisé seulement si le taux du jour est injoignable ; l'écran l'affiche comme approximatif.
export const FALLBACK_USD_TO_XAF = 600;

export type ExchangeRate = { usdToXaf: number; date: string | null; approximate: boolean };

export const FALLBACK_RATE: ExchangeRate = { usdToXaf: FALLBACK_USD_TO_XAF, date: null, approximate: true };

const FrankfurterSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  rates: z.object({ EUR: z.number().positive() }),
});

// Réponse de https://api.frankfurter.app/latest?from=USD&to=EUR (taux de la Banque centrale européenne).
export function rateFromFrankfurter(data: unknown): ExchangeRate | null {
  const parsed = FrankfurterSchema.safeParse(data);
  if (!parsed.success) return null;
  return { usdToXaf: Math.round(parsed.data.rates.EUR * EUR_TO_XAF * 100) / 100, date: parsed.data.date, approximate: false };
}

export function usdToFcfa(usd: number, rate: ExchangeRate): number {
  return Math.round(usd * rate.usdToXaf);
}
```

Run: `npx vitest run src/lib/exchange-rate.test.ts` — Expected: PASS.

- [ ] **Step 3 : Schémas Zod**

À la fin de `src/lib/api-schemas.ts` :

```ts
const BreakdownSchema = z.array(z.object({ label: z.string(), count: z.number().int() }));

export const ExchangeRateSchema = z.object({ usdToXaf: z.number().positive(), date: z.string().nullable(), approximate: z.boolean() });

export const AdminInvitationSchema = z.object({
  id: z.string(),
  email: z.string(),
  teamName: z.string().nullable(),
  createdAt: z.string(),
  acceptedAt: z.string().nullable(),
  link: z.string(),
});
export type AdminInvitation = z.infer<typeof AdminInvitationSchema>;

const AdminUserSchema = z.object({
  id: z.string(),
  name: z.string(),
  jobTitle: z.string().nullable(),
  sector: z.string().nullable(),
  lastSeenAt: z.string().nullable(),
  active: z.boolean(),
  tasksCreated: z.number().int(),
  tasksDone: z.number().int(),
  aiCallsMonth: z.number().int(),
  aiCostUsdMonth: z.number(),
});
export type AdminUser = z.infer<typeof AdminUserSchema>;

export const AdminOverviewSchema = z.object({
  totals: z.object({
    users: z.number().int(),
    activeLast7Days: z.number().int(),
    tasksCreated: z.number().int(),
    aiCallsMonth: z.number().int(),
    aiCostUsdMonth: z.number(),
  }),
  bySector: BreakdownSchema,
  byJobTitle: BreakdownSchema,
  users: z.array(AdminUserSchema),
  feedback: z.array(z.object({ id: z.string(), authorName: z.string(), route: z.string(), message: z.string(), createdAt: z.string() })),
  invitations: z.array(AdminInvitationSchema),
  exchangeRate: ExchangeRateSchema,
});
export type AdminOverview = z.infer<typeof AdminOverviewSchema>;

export const CreateInvitationResponseSchema = z.object({ invitation: AdminInvitationSchema });
```

- [ ] **Step 4 : Tests de l'assemblage**

`src/lib/admin-stats.test.ts` :

```ts
import { describe, expect, it } from 'vitest';
import { AdminOverviewSchema } from './api-schemas';
import { breakdown, buildOverview, invitationLink, isActiveSince, whatsappShareUrl, type AdminStatRow } from './admin-stats';

const NOW = new Date('2026-12-02T12:00:00Z');
const RATE = { usdToXaf: 603.48, date: '2026-12-01', approximate: false };

const row = (overrides: Partial<AdminStatRow>): AdminStatRow => ({
  profileId: 'p1',
  fullName: 'Awa',
  jobTitle: 'Comptable',
  sector: 'Cabinet comptable',
  createdAt: '2026-11-01T08:00:00.000Z',
  lastSeenAt: '2026-12-01T08:00:00.000Z',
  tasksCreated: 3,
  tasksDone: 1,
  aiCallsMonth: 4,
  aiCostUsdMonth: 0.012,
  ...overrides,
});

describe('isActiveSince', () => {
  it('compte une personne vue il y a exactement 7 jours', () => {
    expect(isActiveSince('2026-11-25T12:00:00.000Z', NOW)).toBe(true);
  });
  it("ne compte pas une personne vue il y a 7 jours et une minute", () => {
    expect(isActiveSince('2026-11-25T11:59:00.000Z', NOW)).toBe(false);
  });
  it('ne compte pas une personne jamais vue', () => {
    expect(isActiveSince(null, NOW)).toBe(false);
  });
});

describe('breakdown', () => {
  it('compte, regroupe les valeurs vides et trie', () => {
    expect(breakdown(['Santé', null, 'BTP', 'Santé', '  ', 'BTP', 'Commerce'])).toEqual([
      { label: 'BTP', count: 2 },
      { label: 'Non renseigné', count: 2 },
      { label: 'Santé', count: 2 },
      { label: 'Commerce', count: 1 },
    ]);
  });
});

describe('liens', () => {
  it("construit le lien d'invitation sans double barre", () => {
    expect(invitationLink('https://iwadu-focus.vercel.app/', 'abc')).toBe('https://iwadu-focus.vercel.app/inscription?invitation=abc');
  });
  it('prépare le message WhatsApp', () => {
    expect(whatsappShareUrl('https://x.ga/inscription?invitation=abc')).toBe(
      'https://wa.me/?text=Bonjour%2C%20voici%20ton%20invitation%20pour%20tester%20Iwadu%20Focus%20%3A%20https%3A%2F%2Fx.ga%2Finscription%3Finvitation%3Dabc',
    );
  });
});

describe('buildOverview', () => {
  const overview = buildOverview({
    data: {
      stats: [
        row({}),
        row({ profileId: 'p2', fullName: null, jobTitle: null, sector: 'Santé', lastSeenAt: null, tasksCreated: 2, tasksDone: 0, aiCallsMonth: 1, aiCostUsdMonth: 0.003 }),
      ],
      feedback: [
        { id: 'f1', profileId: 'p1', route: '/matrice', message: 'Top', createdAt: '2026-12-02T09:00:00.000Z' },
        { id: 'f2', profileId: 'inconnu', route: '/', message: 'Bug', createdAt: '2026-12-01T09:00:00.000Z' },
      ],
      invitations: [{ id: 'i1', email: 'kofi@ga.ga', teamName: 'Espace de Kofi', createdAt: '2026-12-01T10:00:00.000Z', acceptedAt: null }],
    },
    exchangeRate: RATE,
    origin: 'https://app.test',
    now: NOW,
  });

  it('calcule les totaux', () => {
    expect(overview.totals).toEqual({ users: 2, activeLast7Days: 1, tasksCreated: 5, aiCallsMonth: 5, aiCostUsdMonth: 0.015 });
  });
  it('remplace le nom absent et trie les utilisateurs par nom', () => {
    expect(overview.users.map((user) => [user.name, user.active])).toEqual([
      ['Awa', true],
      ['Sans nom', false],
    ]);
  });
  it("met le nom de l'auteur sur chaque avis", () => {
    expect(overview.feedback.map((item) => item.authorName)).toEqual(['Awa', 'Sans nom']);
  });
  it('ajoute le lien à chaque invitation', () => {
    expect(overview.invitations[0]?.link).toBe('https://app.test/inscription?invitation=i1');
  });
  it('respecte le schéma lu par le navigateur', () => {
    expect(AdminOverviewSchema.safeParse(overview).success).toBe(true);
  });
});
```

Run: `npx vitest run src/lib/admin-stats.test.ts` — Expected: FAIL (module introuvable).

- [ ] **Step 5 : `src/lib/admin-stats.ts`**

```ts
import type { AdminInvitation, AdminOverview, AdminUser } from './api-schemas';
import type { ExchangeRate } from './exchange-rate';

// Lignes lues dans les vues admin, déjà converties (nombres, dates ISO). Jamais de contenu de tâche.
export type AdminStatRow = {
  profileId: string;
  fullName: string | null;
  jobTitle: string | null;
  sector: string | null;
  createdAt: string;
  lastSeenAt: string | null;
  tasksCreated: number;
  tasksDone: number;
  aiCallsMonth: number;
  aiCostUsdMonth: number;
};
export type AdminFeedbackRow = { id: string; profileId: string; route: string; message: string; createdAt: string };
export type AdminInvitationRow = { id: string; email: string; teamName: string | null; createdAt: string; acceptedAt: string | null };
export type AdminData = { stats: AdminStatRow[]; feedback: AdminFeedbackRow[]; invitations: AdminInvitationRow[] };

const DAY_MS = 86_400_000;
export const UNKNOWN_LABEL = 'Non renseigné';
export const NO_NAME = 'Sans nom';

export function isActiveSince(lastSeenAt: string | null, now: Date, days = 7): boolean {
  if (!lastSeenAt) return false;
  return now.getTime() - new Date(lastSeenAt).getTime() <= days * DAY_MS;
}

export function breakdown(values: (string | null)[]): { label: string; count: number }[] {
  const counts = new Map<string, number>();
  for (const value of values) {
    const label = value?.trim() || UNKNOWN_LABEL;
    counts.set(label, (counts.get(label) ?? 0) + 1);
  }
  return [...counts]
    .map(([label, count]) => ({ label, count }))
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label, 'fr'));
}

export function invitationLink(origin: string, id: string): string {
  return `${origin.replace(/\/+$/, '')}/inscription?invitation=${encodeURIComponent(id)}`;
}

export function toAdminInvitation(row: AdminInvitationRow, origin: string): AdminInvitation {
  return { ...row, link: invitationLink(origin, row.id) };
}

export function whatsappShareUrl(link: string): string {
  return `https://wa.me/?text=${encodeURIComponent(`Bonjour, voici ton invitation pour tester Iwadu Focus : ${link}`)}`;
}

const roundUsd = (value: number) => Math.round(value * 1e6) / 1e6;

export function buildOverview(input: { data: AdminData; exchangeRate: ExchangeRate; origin: string; now: Date }): AdminOverview {
  const { data, exchangeRate, origin, now } = input;
  const users: AdminUser[] = data.stats.map((row) => ({
    id: row.profileId,
    name: row.fullName?.trim() || NO_NAME,
    jobTitle: row.jobTitle,
    sector: row.sector,
    lastSeenAt: row.lastSeenAt,
    active: isActiveSince(row.lastSeenAt, now),
    tasksCreated: row.tasksCreated,
    tasksDone: row.tasksDone,
    aiCallsMonth: row.aiCallsMonth,
    aiCostUsdMonth: row.aiCostUsdMonth,
  }));
  const names = new Map(users.map((user) => [user.id, user.name]));
  const sum = (pick: (user: AdminUser) => number) => users.reduce((total, user) => total + pick(user), 0);

  return {
    totals: {
      users: users.length,
      activeLast7Days: users.filter((user) => user.active).length,
      tasksCreated: sum((user) => user.tasksCreated),
      aiCallsMonth: sum((user) => user.aiCallsMonth),
      aiCostUsdMonth: roundUsd(sum((user) => user.aiCostUsdMonth)),
    },
    bySector: breakdown(data.stats.map((row) => row.sector)),
    byJobTitle: breakdown(data.stats.map((row) => row.jobTitle)),
    users: [...users].sort((a, b) => a.name.localeCompare(b.name, 'fr')),
    feedback: data.feedback.map((item) => ({
      id: item.id,
      authorName: names.get(item.profileId) ?? NO_NAME,
      route: item.route,
      message: item.message,
      createdAt: item.createdAt,
    })),
    invitations: data.invitations.map((row) => toAdminInvitation(row, origin)),
    exchangeRate,
  };
}
```

Run: `npx vitest run src/lib/admin-stats.test.ts` — Expected: PASS.

- [ ] **Step 6 : Tests des formats**

Dans `src/lib/format.test.ts`, remplacer la ligne d'import par :

```ts
import { formatDateTime, formatDay, formatDuration, formatFcfa, formatUsd } from './format';
```

et ajouter à la fin :

```ts
describe('formatUsd', () => {
  it('affiche deux décimales avec une virgule', () => {
    expect(formatUsd(1.234)).toBe(`1,23${NB}USD`);
    expect(formatUsd(0)).toBe(`0,00${NB}USD`);
  });
});

describe('formatDateTime', () => {
  it("affiche l'heure de Libreville par défaut", () => {
    const text = formatDateTime('2026-12-02T13:05:00Z');
    expect(text).toContain('2 déc.');
    expect(text).toContain('14:05');
  });
});

describe('formatDay', () => {
  it('affiche une date sans décalage de fuseau', () => {
    expect(formatDay('2026-12-01')).toBe('1 décembre 2026');
  });
});
```

Run: `npx vitest run src/lib/format.test.ts` — Expected: FAIL (`formatUsd` non exporté).

- [ ] **Step 7 : Fonctions de format**

À la fin de `src/lib/format.ts` :

```ts
export const DEFAULT_TIME_ZONE = 'Africa/Libreville';

export function formatUsd(amount: number): string {
  return `${amount.toFixed(2).replace('.', ',')}${NB}USD`;
}

export function formatDateTime(iso: string, timeZone = DEFAULT_TIME_ZONE): string {
  return new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone }).format(
    new Date(iso),
  );
}

// Date seule (AAAA-MM-JJ), lue en UTC pour ne jamais changer de jour.
export function formatDay(isoDate: string): string {
  return new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${isoDate}T00:00:00Z`));
}
```

Run: `npx vitest run src/lib` — Expected: PASS.

- [ ] **Step 8 : Commit**

```bash
git add src/lib
git commit -m "Étape 1C : taux du jour, assemblage des statistiques admin et formats

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 5 : Lecture du taux côté serveur

**Files:**
- Create: `src/server/exchange-rate.ts`
- Test: `src/server/exchange-rate.test.ts`

**Interfaces:**
- Consumes : `FALLBACK_RATE`, `rateFromFrankfurter`, `type ExchangeRate` (tâche 4).
- Produces : `FRANKFURTER_URL`, `type GetExchangeRate = () => Promise<ExchangeRate>`, `createExchangeRateSource(options?: { fetchImpl?: typeof fetch; now?: () => number; ttlMs?: number; timeoutMs?: number; retryMs?: number }): GetExchangeRate`.

- [ ] **Step 1 : Tests**

`src/server/exchange-rate.test.ts` :

```ts
import { describe, expect, it, vi } from 'vitest';
import { FALLBACK_RATE } from '../lib/exchange-rate';
import { createExchangeRateSource, FRANKFURTER_URL } from './exchange-rate';

const HOUR = 3_600_000;
const ok = (eur: number, date = '2026-12-01') => Response.json({ amount: 1, base: 'USD', date, rates: { EUR: eur } });

function setup(responses: (() => Promise<Response>)[]) {
  let clock = 0;
  const fetchImpl = vi.fn(async () => {
    const next = responses.shift();
    if (!next) throw new Error('aucune réponse prévue');
    return next();
  });
  const source = createExchangeRateSource({ fetchImpl: fetchImpl as unknown as typeof fetch, now: () => clock });
  return { source, fetchImpl, advance: (ms: number) => (clock += ms) };
}

describe('createExchangeRateSource', () => {
  it('lit le taux du jour chez Frankfurter', async () => {
    const { source, fetchImpl } = setup([async () => ok(0.92)]);
    expect(await source()).toEqual({ usdToXaf: 603.48, date: '2026-12-01', approximate: false });
    expect(fetchImpl).toHaveBeenCalledWith(FRANKFURTER_URL, expect.objectContaining({ signal: expect.any(AbortSignal) }));
  });
  it('garde le taux 12 heures', async () => {
    const { source, fetchImpl, advance } = setup([async () => ok(0.92), async () => ok(0.95, '2026-12-02')]);
    await source();
    advance(11 * HOUR);
    expect((await source()).date).toBe('2026-12-01');
    expect(fetchImpl).toHaveBeenCalledTimes(1);
    advance(2 * HOUR);
    expect((await source()).date).toBe('2026-12-02');
  });
  it('garde le dernier taux connu si Frankfurter échoue', async () => {
    const { source, advance } = setup([async () => ok(0.92), async () => new Response('panne', { status: 503 })]);
    await source();
    advance(13 * HOUR);
    expect(await source()).toEqual({ usdToXaf: 603.48, date: '2026-12-01', approximate: false });
  });
  it('prend le taux de secours sans aucun taux connu, puis attend 10 minutes avant de réessayer', async () => {
    const { source, fetchImpl, advance } = setup([
      async () => {
        throw new TypeError('fetch failed');
      },
      async () => ok(0.92),
    ]);
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    expect(await source()).toEqual(FALLBACK_RATE);
    advance(5 * 60_000);
    expect(await source()).toEqual(FALLBACK_RATE);
    expect(fetchImpl).toHaveBeenCalledTimes(1);
    advance(6 * 60_000);
    expect((await source()).approximate).toBe(false);
  });
  it('rejette une réponse illisible', async () => {
    const { source } = setup([async () => Response.json({ rates: {} })]);
    expect(await source()).toEqual(FALLBACK_RATE);
  });
});
```

Run: `npx vitest run src/server/exchange-rate.test.ts` — Expected: FAIL (module introuvable).

- [ ] **Step 2 : `src/server/exchange-rate.ts`**

```ts
import { FALLBACK_RATE, rateFromFrankfurter, type ExchangeRate } from '../lib/exchange-rate.js';

// Taux de la Banque centrale européenne, gratuit et sans clé. Aucune donnée personnelle n'est envoyée.
export const FRANKFURTER_URL = 'https://api.frankfurter.app/latest?from=USD&to=EUR';

export type GetExchangeRate = () => Promise<ExchangeRate>;

type Options = { fetchImpl?: typeof fetch; now?: () => number; ttlMs?: number; timeoutMs?: number; retryMs?: number };

// Garde le taux 12 h en mémoire. En cas d'échec : dernier taux connu, sinon taux de secours approximatif,
// et pas de nouvel essai avant 10 minutes pour ne pas ralentir chaque ouverture de l'écran.
export function createExchangeRateSource(options: Options = {}): GetExchangeRate {
  const fetchImpl = options.fetchImpl ?? ((input, init) => fetch(input, init));
  const now = options.now ?? Date.now;
  const ttlMs = options.ttlMs ?? 12 * 60 * 60 * 1000;
  const timeoutMs = options.timeoutMs ?? 3000;
  const retryMs = options.retryMs ?? 10 * 60 * 1000;
  let cached: { rate: ExchangeRate; fetchedAt: number } | null = null;
  let retryAfter = 0;

  return async () => {
    if (cached && now() - cached.fetchedAt < ttlMs) return cached.rate;
    if (now() < retryAfter) return cached?.rate ?? FALLBACK_RATE;
    try {
      const response = await fetchImpl(FRANKFURTER_URL, { signal: AbortSignal.timeout(timeoutMs) });
      const rate = response.ok ? rateFromFrankfurter(await response.json().catch(() => null)) : null;
      if (rate) {
        cached = { rate, fetchedAt: now() };
        return rate;
      }
    } catch (error) {
      console.error('[api] taux de change indisponible :', error instanceof Error ? error.name : 'inconnue');
    }
    retryAfter = now() + retryMs;
    return cached?.rate ?? FALLBACK_RATE;
  };
}
```

Run: `npx vitest run src/server/exchange-rate.test.ts` — Expected: PASS.

- [ ] **Step 3 : Commit**

```bash
git add src/server/exchange-rate.ts src/server/exchange-rate.test.ts
git commit -m "Étape 1C : lecture du taux euro/dollar avec cache et repli

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 6 : Accès à la base (profil, données admin, invitation)

**Files:**
- Modify: `src/server/errors.ts`, test `src/server/errors.test.ts` (nouveau)
- Create: `src/server/admin-rows.ts`, test `src/server/admin-rows.test.ts`
- Modify: `src/server/db.ts`

**Interfaces:**
- Consumes : types `AdminData`, `AdminStatRow`, `AdminFeedbackRow`, `AdminInvitationRow` (tâche 4).
- Produces :
  - `class ForbiddenError`, `class ConflictError`, `pgErrorCode(error: unknown): string | undefined` dans `errors.ts`.
  - `toStatRow(row: Record<string, unknown>): AdminStatRow`, `toFeedbackRow(...)`, `toInvitationRow(...)`, `toIso(value: unknown): string | null` dans `admin-rows.ts`.
  - Dans `db.ts` : `Profile` gagne `isSuperAdmin: boolean` ; `type ReadAdminData = (user: AuthUser) => Promise<AdminData>` ; `type InviteTester = (user: AuthUser, input: { email: string; name: string }) => Promise<string>` ; `createDatabase` renvoie `{ withUser, getProfile, accountExists, readAdminData, inviteTester }`. `getProfile` met à jour `last_seen_at` (au plus une fois par heure).

- [ ] **Step 1 : Tests des erreurs**

`src/server/errors.test.ts` :

```ts
import { describe, expect, it } from 'vitest';
import { pgErrorCode } from './errors';

describe('pgErrorCode', () => {
  it("lit le code Postgres sur l'erreur ou sa cause", () => {
    expect(pgErrorCode(Object.assign(new Error('x'), { code: '23505' }))).toBe('23505');
    expect(pgErrorCode(new Error('requête', { cause: Object.assign(new Error('pg'), { code: '42501' }) }))).toBe('42501');
  });
  it('ne trouve rien sur une erreur ordinaire', () => {
    expect(pgErrorCode(new Error('x'))).toBeUndefined();
    expect(pgErrorCode('texte')).toBeUndefined();
  });
});
```

Run: `npx vitest run src/server/errors.test.ts` — Expected: FAIL (`pgErrorCode` non exporté).

- [ ] **Step 2 : Compléter `src/server/errors.ts`**

Ajouter à la fin :

```ts
// Appelant sans droit super-admin : l'API répond 403.
export class ForbiddenError extends Error {
  constructor() {
    super('Accès refusé');
    this.name = 'ForbiddenError';
  }
}

// Invitation déjà en attente pour cet e-mail : l'API répond 409.
export class ConflictError extends Error {
  constructor() {
    super('Conflit');
    this.name = 'ConflictError';
  }
}

// Code SQLSTATE de Postgres, posé sur l'erreur du driver ou sur sa cause (Drizzle enveloppe les erreurs).
export function pgErrorCode(error: unknown): string | undefined {
  let current: unknown = error;
  for (let depth = 0; depth < 3 && current && typeof current === 'object'; depth += 1) {
    const code = (current as { code?: unknown }).code;
    if (typeof code === 'string') return code;
    current = (current as { cause?: unknown }).cause;
  }
  return undefined;
}
```

Run: `npx vitest run src/server/errors.test.ts` — Expected: PASS.

- [ ] **Step 3 : Tests des conversions de lignes**

`src/server/admin-rows.test.ts` :

```ts
import { describe, expect, it } from 'vitest';
import { toFeedbackRow, toInvitationRow, toIso, toStatRow } from './admin-rows';

describe('conversion des lignes admin', () => {
  it('convertit les compteurs (bigint en texte) et les montants (numeric en texte)', () => {
    expect(
      toStatRow({
        profile_id: 'p1',
        full_name: 'Awa',
        job_title: null,
        sector: 'Santé',
        created_at: new Date('2026-11-01T08:00:00Z'),
        last_seen_at: null,
        tasks_created: '3',
        tasks_done: '1',
        ai_calls_month: '4',
        ai_cost_usd_month: '0.012000',
      }),
    ).toEqual({
      profileId: 'p1',
      fullName: 'Awa',
      jobTitle: null,
      sector: 'Santé',
      createdAt: '2026-11-01T08:00:00.000Z',
      lastSeenAt: null,
      tasksCreated: 3,
      tasksDone: 1,
      aiCallsMonth: 4,
      aiCostUsdMonth: 0.012,
    });
  });
  it('convertit les avis et les invitations', () => {
    expect(toFeedbackRow({ id: 'f1', profile_id: 'p1', route: '/', message: 'Top', created_at: '2026-12-02 09:00:00+00' })).toEqual({
      id: 'f1',
      profileId: 'p1',
      route: '/',
      message: 'Top',
      createdAt: '2026-12-02T09:00:00.000Z',
    });
    expect(toInvitationRow({ id: 'i1', email: 'k@ga.ga', team_name: null, created_at: new Date('2026-12-01T10:00:00Z'), accepted_at: null })).toEqual({
      id: 'i1',
      email: 'k@ga.ga',
      teamName: null,
      createdAt: '2026-12-01T10:00:00.000Z',
      acceptedAt: null,
    });
  });
  it('laisse vide une date absente', () => {
    expect(toIso(null)).toBeNull();
    expect(toIso(undefined)).toBeNull();
  });
});
```

Run: `npx vitest run src/server/admin-rows.test.ts` — Expected: FAIL (module introuvable).

- [ ] **Step 4 : `src/server/admin-rows.ts`**

```ts
import type { AdminFeedbackRow, AdminInvitationRow, AdminStatRow } from '../lib/admin-stats.js';

type Row = Record<string, unknown>;

export function toIso(value: unknown): string | null {
  if (value === null || value === undefined) return null;
  const date = value instanceof Date ? value : new Date(String(value));
  return date.toISOString();
}

const text = (value: unknown): string => String(value);
const optionalText = (value: unknown): string | null => (value === null || value === undefined ? null : String(value));
const toNumber = (value: unknown): number => Number(value ?? 0);

export function toStatRow(row: Row): AdminStatRow {
  return {
    profileId: text(row.profile_id),
    fullName: optionalText(row.full_name),
    jobTitle: optionalText(row.job_title),
    sector: optionalText(row.sector),
    createdAt: toIso(row.created_at) ?? new Date(0).toISOString(),
    lastSeenAt: toIso(row.last_seen_at),
    tasksCreated: toNumber(row.tasks_created),
    tasksDone: toNumber(row.tasks_done),
    aiCallsMonth: toNumber(row.ai_calls_month),
    aiCostUsdMonth: toNumber(row.ai_cost_usd_month),
  };
}

export function toFeedbackRow(row: Row): AdminFeedbackRow {
  return {
    id: text(row.id),
    profileId: text(row.profile_id),
    route: text(row.route),
    message: text(row.message),
    createdAt: toIso(row.created_at) ?? new Date(0).toISOString(),
  };
}

export function toInvitationRow(row: Row): AdminInvitationRow {
  return {
    id: text(row.id),
    email: text(row.email),
    teamName: optionalText(row.team_name),
    createdAt: toIso(row.created_at) ?? new Date(0).toISOString(),
    acceptedAt: toIso(row.accepted_at),
  };
}
```

Run: `npx vitest run src/server/admin-rows.test.ts` — Expected: PASS.

- [ ] **Step 5 : Compléter `src/server/db.ts`**

1. Imports — remplacer les lignes d'import par :

```ts
import { Pool } from '@neondatabase/serverless';
import { eq, sql } from 'drizzle-orm';
import { drizzle, type NeonDatabase } from 'drizzle-orm/neon-serverless';
import * as schema from '../db/schema.js';
import type { AdminData } from '../lib/admin-stats.js';
import { toFeedbackRow, toInvitationRow, toStatRow } from './admin-rows.js';
import type { AuthUser } from './auth.js';
import { ConflictError, ForbiddenError, pgErrorCode, ServiceUnavailableError } from './errors.js';
```

2. Types — remplacer la ligne `export type Profile = …` par :

```ts
export type Profile = { id: string; teamId: string | null; role: string; fullName: string | null; onboardedAt: string | null; isSuperAdmin: boolean };
export type ReadAdminData = (user: AuthUser) => Promise<AdminData>;
export type InviteTester = (user: AuthUser, input: { email: string; name: string }) => Promise<string>;
```

3. Dans `withPool`, remplacer le `catch` par :

```ts
  } catch (error) {
    // Refus et conflit sont des réponses attendues, pas une panne.
    if (error instanceof ForbiddenError || error instanceof ConflictError) throw error;
    throw new ServiceUnavailableError({ cause: error });
```

4. Remplacer `getProfile` par :

```ts
  // Lit le profil et note la dernière activité, au plus une fois par heure (pour « actifs sur 7 jours »).
  const getProfile: GetProfile = (user) =>
    withUser(user, async (tx) => {
      const rows = await tx
        .select({
          id: schema.profiles.id,
          teamId: schema.profiles.teamId,
          role: schema.profiles.role,
          fullName: schema.profiles.fullName,
          onboardedAt: schema.profiles.onboardedAt,
          isSuperAdmin: schema.profiles.isSuperAdmin,
        })
        .from(schema.profiles)
        .where(eq(schema.profiles.userId, user.id))
        .limit(1);
      const row = rows[0];
      if (!row) return null;
      await tx.execute(
        sql`update profiles set last_seen_at = now() where id = ${row.id} and (last_seen_at is null or last_seen_at < now() - interval '1 hour')`,
      );
      return { ...row, onboardedAt: row.onboardedAt?.toISOString() ?? null };
    });
```

5. Après `accountExists`, ajouter :

```ts
  // Les vues admin ne renvoient rien sans super-admin ; la RLS de feedback ne montre que ses propres avis aux autres.
  const readAdminData: ReadAdminData = (user) =>
    withUser(user, async (tx) => {
      const stats = await tx.execute(
        sql`select profile_id, full_name, job_title, sector, created_at, last_seen_at, tasks_created, tasks_done, ai_calls_month, ai_cost_usd_month from admin_stats`,
      );
      const feedback = await tx.execute(sql`select id, profile_id, route, message, created_at from feedback order by created_at desc limit 100`);
      const invitations = await tx.execute(sql`select id, email, team_name, created_at, accepted_at from admin_invitations order by created_at desc`);
      return {
        stats: stats.rows.map(toStatRow),
        feedback: feedback.rows.map(toFeedbackRow),
        invitations: invitations.rows.map(toInvitationRow),
      };
    });

  const inviteTester: InviteTester = (user, input) =>
    withUser(user, async (tx) => {
      try {
        const result = await tx.execute(sql`select public.admin_invite_tester(${input.email}, ${input.name}) as id`);
        return String(result.rows[0]?.id);
      } catch (error) {
        const code = pgErrorCode(error);
        if (code === '42501') throw new ForbiddenError();
        if (code === '23505') throw new ConflictError();
        throw error;
      }
    });
```

6. Remplacer `return { withUser, getProfile, accountExists };` par :

```ts
  return { withUser, getProfile, accountExists, readAdminData, inviteTester };
```

- [ ] **Step 6 : Vérifier les types**

Run: `npx tsc --noEmit`
Expected : erreurs seulement dans `src/server/app.test.ts` ou `src/lib/api-schemas.ts` si un objet `Profile` y manque `isSuperAdmin` — aucune dans `db.ts`. (Elles sont corrigées à la tâche 7.) Si `tx.execute(...).rows` n'est pas typé, l'erreur doit être corrigée ici : le résultat de `execute` en `neon-serverless` est un `QueryResult` dont `rows` est `Record<string, unknown>[]`.

- [ ] **Step 7 : Commit**

```bash
git add src/server/errors.ts src/server/errors.test.ts src/server/admin-rows.ts src/server/admin-rows.test.ts src/server/db.ts
git commit -m "Étape 1C : lecture des données admin, invitation et dernière activité

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 7 : Routes de l'API

**Files:**
- Modify: `src/lib/messages.ts`
- Modify: `src/lib/api-schemas.ts` (`MeSchema`)
- Modify: `src/server/app.ts`
- Modify: `src/server/index.ts`
- Test: `src/server/app.test.ts`

**Interfaces:**
- Consumes : `buildOverview`, `toAdminInvitation` (tâche 4), `GetExchangeRate` (tâche 5), `ReadAdminData`, `InviteTester`, `Profile`, `ForbiddenError`, `ConflictError` (tâche 6).
- Produces : `GET /api/admin/overview` → `AdminOverview` ; `POST /api/admin/invitations` `{ email, name }` → 201 `{ invitation: AdminInvitation }` ; `GET /api/me` → `profile.isSuperAdmin`. `AppDeps` gagne `readAdminData`, `inviteTester`, `getExchangeRate`, `now?: () => Date`.

- [ ] **Step 1 : Messages**

Dans `src/lib/messages.ts`, avant `} as const;` :

```ts
  adminOnly: "Cette page est réservée à l'administrateur.",
  invitationPending: 'Une invitation est déjà en attente pour cette adresse.',
  invalidTesterName: 'Indique un nom de 2 à 80 caractères.',
```

- [ ] **Step 2 : `MeSchema`**

Dans `src/lib/api-schemas.ts`, dans l'objet `profile` de `MeSchema`, après `onboardedAt: z.string().nullable(),` :

```ts
      isSuperAdmin: z.boolean(),
```

- [ ] **Step 3 : Tests de l'API**

Dans `src/server/app.test.ts` :

1. Remplacer les imports par :

```ts
import { describe, expect, it, vi } from 'vitest';
import { MESSAGES } from '../lib/messages';
import { createApp, type AppDeps } from './app';
import { InvalidTokenError, type AuthUser } from './auth';
import type { Profile } from './db';
import { ConflictError, ServiceUnavailableError } from './errors';
```

2. Après `const USER…`, ajouter :

```ts
const MEMBER: Profile = { id: 'p-1', teamId: 't-1', role: 'manager', fullName: 'Awa', onboardedAt: null, isSuperAdmin: false };
const ADMIN: Profile = { ...MEMBER, id: 'p-admin', isSuperAdmin: true };
const RATE = { usdToXaf: 603.48, date: '2026-12-01', approximate: false };
const AUTH = { authorization: 'Bearer bon-jeton' };
```

3. Dans `setup`, dans l'objet `deps`, après `accountLimiter: vi.fn(() => true),` :

```ts
    readAdminData: vi.fn(async () => ({
      stats: [
        {
          profileId: 'p-admin',
          fullName: 'Steph',
          jobTitle: 'Manager',
          sector: 'Agence de communication',
          createdAt: '2026-11-01T08:00:00.000Z',
          lastSeenAt: '2026-12-02T08:00:00.000Z',
          tasksCreated: 2,
          tasksDone: 1,
          aiCallsMonth: 3,
          aiCostUsdMonth: 0.01,
        },
      ],
      feedback: [],
      invitations: [],
    })),
    inviteTester: vi.fn(async () => 'inv-1'),
    getExchangeRate: vi.fn(async () => RATE),
    now: () => new Date('2026-12-02T12:00:00Z'),
```

4. Dans `describe('GET /api/me')`, ajouter :

```ts
  it('indique si le profil est super-admin', async () => {
    const { app } = setup({ getProfile: vi.fn(async () => ADMIN) });
    const response = await app.request('/api/me', { headers: AUTH });
    expect((await response.json()).profile.isSuperAdmin).toBe(true);
  });
```

5. À la fin du fichier :

```ts
describe('GET /api/admin/overview', () => {
  it('refuse une requête sans jeton', async () => {
    expect((await setup().app.request('/api/admin/overview')).status).toBe(401);
  });
  it("refuse une personne qui n'est pas super-admin, avec ou sans profil", async () => {
    for (const profile of [null, MEMBER]) {
      const { app, deps } = setup({ getProfile: vi.fn(async () => profile) });
      const response = await app.request('/api/admin/overview', { headers: AUTH });
      expect(response.status).toBe(403);
      expect(await response.json()).toEqual({ error: MESSAGES.adminOnly });
      expect(deps.readAdminData).not.toHaveBeenCalled();
    }
  });
  it('renvoie les statistiques et le taux du jour au super-admin', async () => {
    const { app, deps } = setup({ getProfile: vi.fn(async () => ADMIN) });
    const response = await app.request('/api/admin/overview', { headers: AUTH });
    expect(response.status).toBe(200);
    expect(response.headers.get('cache-control')).toBe('no-store');
    const body = await response.json();
    expect(body.totals).toEqual({ users: 1, activeLast7Days: 1, tasksCreated: 2, aiCallsMonth: 3, aiCostUsdMonth: 0.01 });
    expect(body.exchangeRate).toEqual(RATE);
    expect(deps.readAdminData).toHaveBeenCalledWith(USER);
  });
});

describe('POST /api/admin/invitations', () => {
  const invite = (body: unknown) => ({ ...postJson(body, AUTH) });

  it("refuse une personne qui n'est pas super-admin", async () => {
    const { app, deps } = setup({ getProfile: vi.fn(async () => MEMBER) });
    const response = await app.request('/api/admin/invitations', invite({ email: 'kofi@ga.ga', name: 'Kofi' }));
    expect(response.status).toBe(403);
    expect(deps.inviteTester).not.toHaveBeenCalled();
  });
  it('refuse un e-mail ou un nom invalide', async () => {
    const { app, deps } = setup({ getProfile: vi.fn(async () => ADMIN) });
    const cases: [unknown, string][] = [
      [{ email: 'kofi@', name: 'Kofi' }, MESSAGES.invalidEmail],
      ['pas du json', MESSAGES.invalidEmail],
      [{ email: 'kofi@ga.ga', name: ' K ' }, MESSAGES.invalidTesterName],
      [{ email: 'kofi@ga.ga', name: 'K'.repeat(81) }, MESSAGES.invalidTesterName],
    ];
    for (const [body, message] of cases) {
      const response = await app.request('/api/admin/invitations', invite(body));
      expect(response.status).toBe(400);
      expect(await response.json()).toEqual({ error: message });
    }
    expect(deps.inviteTester).not.toHaveBeenCalled();
  });
  it("crée l'invitation et renvoie le lien", async () => {
    const { app, deps } = setup({ getProfile: vi.fn(async () => ADMIN) });
    const response = await app.request('/api/admin/invitations', invite({ email: '  Kofi@GA.ga ', name: '  Kofi Mensah ' }));
    expect(response.status).toBe(201);
    expect(await response.json()).toEqual({
      invitation: {
        id: 'inv-1',
        email: 'kofi@ga.ga',
        teamName: 'Espace de Kofi Mensah',
        createdAt: '2026-12-02T12:00:00.000Z',
        acceptedAt: null,
        link: 'http://localhost/inscription?invitation=inv-1',
      },
    });
    expect(deps.inviteTester).toHaveBeenCalledWith(USER, { email: 'kofi@ga.ga', name: 'Kofi Mensah' });
  });
  it('répond 409 si une invitation est déjà en attente', async () => {
    const inviteTester = vi.fn(async () => {
      throw new ConflictError();
    });
    const { app } = setup({ getProfile: vi.fn(async () => ADMIN), inviteTester });
    const response = await app.request('/api/admin/invitations', invite({ email: 'kofi@ga.ga', name: 'Kofi' }));
    expect(response.status).toBe(409);
    expect(await response.json()).toEqual({ error: MESSAGES.invitationPending });
  });
});
```

Run: `npx vitest run src/server/app.test.ts` — Expected: FAIL (routes absentes : 404 au lieu de 403/200/201 ; erreurs de type sur `AppDeps`).

- [ ] **Step 4 : Compléter `src/server/app.ts`**

1. Imports — remplacer par :

```ts
import { Hono } from 'hono';
import { createMiddleware } from 'hono/factory';
import { z } from 'zod';
import { buildOverview, toAdminInvitation } from '../lib/admin-stats.js';
import { normalizeEmail } from '../lib/email.js';
import { MESSAGES } from '../lib/messages.js';
import { InvalidTokenError, readBearerToken, type AuthUser, type VerifyToken } from './auth.js';
import type { AuthProxy } from './auth-proxy.js';
import type { AccountExists, GetProfile, InviteTester, ReadAdminData } from './db.js';
import { ConflictError, ForbiddenError, ServiceUnavailableError } from './errors.js';
import type { GetExchangeRate } from './exchange-rate.js';
import type { RateLimiter } from './rate-limit.js';
```

2. Remplacer `AppDeps` par :

```ts
export type AppDeps = {
  verifyToken: VerifyToken;
  getProfile: GetProfile;
  accountExists: AccountExists;
  authProxy: AuthProxy;
  accountLimiter: RateLimiter;
  readAdminData: ReadAdminData;
  inviteTester: InviteTester;
  getExchangeRate: GetExchangeRate;
  now?: () => Date;
};
```

3. Après `const AccountCheckSchema = …;` :

```ts
const InvitationSchema = z.object({ email: z.string(), name: z.string() });
```

4. Dans `createApp`, après le middleware `requireUser` :

```ts
  const now = deps.now ?? (() => new Date());

  // Seconde vérification après la RLS : la route admin répond 403 à toute personne qui n'est pas super-admin.
  const requireSuperAdmin = createMiddleware<AppEnv>(async (c, next) => {
    const profile = await deps.getProfile(c.get('user'));
    if (!profile?.isSuperAdmin) return c.json({ error: MESSAGES.adminOnly }, 403);
    await next();
  });
```

5. Après la route `/me` :

```ts
  app.get('/admin/overview', requireUser, requireSuperAdmin, async (c) => {
    c.header('Cache-Control', 'no-store');
    const [data, exchangeRate] = await Promise.all([deps.readAdminData(c.get('user')), deps.getExchangeRate()]);
    return c.json(buildOverview({ data, exchangeRate, origin: new URL(c.req.url).origin, now: now() }));
  });

  app.post('/admin/invitations', requireUser, requireSuperAdmin, async (c) => {
    c.header('Cache-Control', 'no-store');
    const body = InvitationSchema.safeParse(await c.req.json().catch(() => null));
    if (!body.success) return c.json({ error: MESSAGES.invalidEmail }, 400);
    const email = normalizeEmail(body.data.email);
    if (!email) return c.json({ error: MESSAGES.invalidEmail }, 400);
    const name = body.data.name.trim();
    if (name.length < 2 || name.length > 80) return c.json({ error: MESSAGES.invalidTesterName }, 400);
    const id = await deps.inviteTester(c.get('user'), { email, name });
    const invitation = toAdminInvitation(
      { id, email, teamName: `Espace de ${name}`, createdAt: now().toISOString(), acceptedAt: null },
      new URL(c.req.url).origin,
    );
    return c.json({ invitation }, 201);
  });
```

6. Dans `app.onError`, au début :

```ts
    if (error instanceof ForbiddenError) return c.json({ error: MESSAGES.adminOnly }, 403);
    if (error instanceof ConflictError) return c.json({ error: MESSAGES.invitationPending }, 409);
```

- [ ] **Step 5 : Brancher dans `src/server/index.ts`**

Ajouter l'import `import { createExchangeRateSource } from './exchange-rate.js';` puis, dans l'objet passé à `createApp`, après `accountLimiter: …,` :

```ts
    readAdminData: database.readAdminData,
    inviteTester: database.inviteTester,
    getExchangeRate: createExchangeRateSource(),
```

- [ ] **Step 6 : Lancer tous les tests et le contrôle des types**

Run: `npx tsc --noEmit && npm run test`
Expected: PASS. Si `src/server/index.test.ts` construit des `AppDeps` à la main, y ajouter les trois dépendances avec les mêmes valeurs simulées qu'au Step 3.

- [ ] **Step 7 : Commit**

```bash
git add src/lib/messages.ts src/lib/api-schemas.ts src/server/app.ts src/server/app.test.ts src/server/index.ts
git commit -m "Étape 1C : routes admin (statistiques et invitation) et droit super-admin dans /me

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 8 : Écran `/admin`

**Files:**
- Create: `src/components/ui/field.ts`
- Modify: `src/features/auth/MagicLinkForm.tsx` (utiliser `INPUT_CLASS` partagé)
- Modify: `src/components/ui/icons.tsx` (`IconShield`)
- Modify: `src/features/auth/current-user.ts` (`useOptionalCurrentUser`)
- Create: `src/features/admin/admin-api.ts`, `use-admin-overview.ts`, `StatTiles.tsx`, `BreakdownBars.tsx`, `UsersList.tsx`, `FeedbackList.tsx`, `InvitationsList.tsx`, `InviteSheet.tsx`, `AdminPage.tsx`
- Modify: `src/app/router.tsx`, `src/app/AppShell.tsx`, `src/features/profile/ProfilePage.tsx`

**Interfaces:**
- Consumes : `AdminOverviewSchema`, `CreateInvitationResponseSchema`, `AdminOverview`, `AdminInvitation`, `AdminUser` ; `usdToFcfa` ; `whatsappShareUrl` ; `formatUsd`, `formatFcfa`, `formatDateTime`, `formatDay` ; `apiFetch`, `ApiError` ; `getAccessToken` ; `MESSAGES`.
- Produces : route `/admin` ; `fetchAdminOverview(): Promise<AdminOverview>` ; `createInvitation(input: { email: string; name: string }): Promise<{ invitation: AdminInvitation }>` ; `useAdminOverview(): { state: OverviewState; reload: () => void; refresh: () => void }`.

Cette tâche n'a pas de test Vitest (le projet ne teste pas les composants React) : la vérification est `npm run build`, `npm run lint` et l'essai dans le navigateur au Step 12.

- [ ] **Step 1 : Classe partagée des champs**

`src/components/ui/field.ts` :

```ts
// Champ de saisie en verre : 44 px de haut, texte en 16 px (pas de zoom sur iPhone).
export const INPUT_CLASS = 'glass-tile min-h-11 w-full rounded-2xl px-4 text-base font-normal text-fg';
```

Dans `src/features/auth/MagicLinkForm.tsx`, supprimer la ligne `const INPUT_CLASS = 'glass-tile min-h-11 w-full rounded-2xl px-4 text-base font-normal text-fg';` et ajouter l'import `import { INPUT_CLASS } from '../../components/ui/field';`.

- [ ] **Step 2 : Icône**

À la fin de `src/components/ui/icons.tsx` :

```tsx
export function IconShield(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6l7-3z" />
    </Svg>
  );
}
```

- [ ] **Step 3 : Utilisateur courant facultatif**

À la fin de `src/features/auth/current-user.ts` :

```ts
// Pour les écrans qui existent aussi sans connexion (la page /design utilise AppShell).
export function useOptionalCurrentUser(): Me | null {
  return useContext(CurrentUserContext);
}
```

- [ ] **Step 4 : Appels de l'API**

`src/features/admin/admin-api.ts` :

```ts
import { ApiError, apiFetch } from '../../lib/api';
import { AdminOverviewSchema, CreateInvitationResponseSchema, type AdminInvitation, type AdminOverview } from '../../lib/api-schemas';
import { MESSAGES } from '../../lib/messages';
import { getAccessToken } from '../auth/auth-actions';

async function requireToken(): Promise<string> {
  const token = await getAccessToken();
  if (!token) throw new ApiError(MESSAGES.sessionExpired, 401);
  return token;
}

export async function fetchAdminOverview(): Promise<AdminOverview> {
  return apiFetch('/api/admin/overview', AdminOverviewSchema, { token: await requireToken() });
}

export async function createInvitation(input: { email: string; name: string }): Promise<{ invitation: AdminInvitation }> {
  return apiFetch('/api/admin/invitations', CreateInvitationResponseSchema, { method: 'POST', body: input, token: await requireToken() });
}
```

- [ ] **Step 5 : État de l'écran**

`src/features/admin/use-admin-overview.ts` :

```ts
import { useCallback, useEffect, useState } from 'react';
import { ApiError } from '../../lib/api';
import type { AdminOverview } from '../../lib/api-schemas';
import { MESSAGES } from '../../lib/messages';
import { fetchAdminOverview } from './admin-api';

export type OverviewState =
  | { status: 'loading' }
  | { status: 'ready'; data: AdminOverview }
  | { status: 'forbidden' }
  | { status: 'error'; message: string };

// reload : affiche le chargement (bouton Réessayer). refresh : recharge sans effacer l'écran (après une invitation).
export function useAdminOverview(): { state: OverviewState; reload: () => void; refresh: () => void } {
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<OverviewState>({ status: 'loading' });

  useEffect(() => {
    let active = true;
    fetchAdminOverview().then(
      (data) => {
        if (active) setState({ status: 'ready', data });
      },
      (error: unknown) => {
        if (!active) return;
        if (error instanceof ApiError && error.status === 403) setState({ status: 'forbidden' });
        else setState({ status: 'error', message: error instanceof ApiError ? error.message : MESSAGES.unexpected });
      },
    );
    return () => {
      active = false;
    };
  }, [attempt]);

  const reload = useCallback(() => {
    setState({ status: 'loading' });
    setAttempt((value) => value + 1);
  }, []);
  const refresh = useCallback(() => setAttempt((value) => value + 1), []);

  return { state, reload, refresh };
}
```

- [ ] **Step 6 : Chiffres clés**

`src/features/admin/StatTiles.tsx` :

```tsx
import { GlassCard } from '../../components/ui/GlassCard';
import type { AdminOverview } from '../../lib/api-schemas';
import { usdToFcfa } from '../../lib/exchange-rate';
import { formatDay, formatFcfa, formatUsd } from '../../lib/format';

function Tile({ label, value, detail }: { label: string; value: string; detail?: string }) {
  return (
    <GlassCard className="flex flex-col gap-1">
      <p className="text-sm text-fg-muted">{label}</p>
      <p className="text-2xl font-semibold tabular-nums">{value}</p>
      {detail && <p className="text-sm text-fg-muted">{detail}</p>}
    </GlassCard>
  );
}

export function StatTiles({ totals, exchangeRate }: Pick<AdminOverview, 'totals' | 'exchangeRate'>) {
  const rate = formatFcfa(exchangeRate.usdToXaf);
  const rateText = exchangeRate.approximate || !exchangeRate.date ? `Taux approximatif : 1 USD = ${rate}` : `Taux du ${formatDay(exchangeRate.date)} : 1 USD = ${rate}`;
  return (
    <section aria-label="Chiffres clés" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <Tile label="Inscrits" value={String(totals.users)} />
      <Tile label="Actifs sur 7 jours" value={String(totals.activeLast7Days)} />
      <Tile label="Tâches créées" value={String(totals.tasksCreated)} />
      <Tile
        label="Coût de l'IA ce mois-ci"
        value={formatUsd(totals.aiCostUsdMonth)}
        detail={`≈ ${formatFcfa(usdToFcfa(totals.aiCostUsdMonth, exchangeRate))} · ${rateText}`}
      />
    </section>
  );
}
```

- [ ] **Step 7 : Barres de répartition**

`src/features/admin/BreakdownBars.tsx` :

```tsx
import { GlassCard } from '../../components/ui/GlassCard';

// Barres en SVG fait maison, couleur du texte (encre en clair, blanc en sombre) : aucune couleur de sens.
export function BreakdownBars({ title, items }: { title: string; items: { label: string; count: number }[] }) {
  const max = Math.max(1, ...items.map((item) => item.count));
  return (
    <GlassCard className="flex flex-col gap-3">
      <h2 className="font-semibold">{title}</h2>
      {items.length === 0 ? (
        <p className="text-fg-muted">Aucun inscrit pour l'instant.</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {items.map((item) => (
            <li key={item.label} className="flex flex-col gap-1">
              <div className="flex justify-between gap-3">
                <span className="min-w-0 break-words">{item.label}</span>
                <span className="tabular-nums">{item.count}</span>
              </div>
              <svg
                viewBox="0 0 100 6"
                preserveAspectRatio="none"
                className="h-1.5 w-full text-fg"
                role="img"
                aria-label={`${item.label} : ${item.count} inscrit${item.count > 1 ? 's' : ''}`}
              >
                <rect width="100" height="6" rx="3" fill="currentColor" opacity="0.12" />
                <rect width={(item.count / max) * 100} height="6" rx="3" fill="currentColor" />
              </svg>
            </li>
          ))}
        </ul>
      )}
    </GlassCard>
  );
}
```

- [ ] **Step 8 : Utilisateurs**

`src/features/admin/UsersList.tsx` :

```tsx
import { Badge } from '../../components/ui/Badge';
import { GlassCard } from '../../components/ui/GlassCard';
import type { AdminUser } from '../../lib/api-schemas';
import { formatDateTime, formatUsd } from '../../lib/format';

const profileText = (user: AdminUser) => `${user.jobTitle ?? 'Poste non renseigné'} · ${user.sector ?? 'Domaine non renseigné'}`;
const lastSeenText = (iso: string | null) => (iso ? formatDateTime(iso) : 'Jamais');

// Cartes sur téléphone, tableau à partir de 768 px. Seulement des chiffres : jamais le contenu des tâches.
export function UsersList({ users }: { users: AdminUser[] }) {
  return (
    <GlassCard className="flex flex-col gap-3">
      <h2 className="font-semibold">Utilisateurs</h2>
      {users.length === 0 ? (
        <p className="text-fg-muted">Aucun inscrit pour l'instant.</p>
      ) : (
        <>
          <ul className="flex flex-col gap-3 md:hidden">
            {users.map((user) => (
              <li key={user.id} className="flex flex-col gap-1 border-t border-fg/10 pt-3 first:border-t-0 first:pt-0">
                <div className="flex items-center justify-between gap-2">
                  <span className="min-w-0 break-words font-semibold">{user.name}</span>
                  {!user.active && <Badge tone="attention">Inactif</Badge>}
                </div>
                <p className="text-sm text-fg-muted">{profileText(user)}</p>
                <p className="text-sm">
                  {user.tasksCreated} tâches créées · {user.tasksDone} terminées · {formatUsd(user.aiCostUsdMonth)} d'IA ce mois-ci
                </p>
                <p className="text-sm text-fg-muted">Dernière activité : {lastSeenText(user.lastSeenAt)}</p>
              </li>
            ))}
          </ul>
          <table className="hidden w-full text-left md:table">
            <thead className="text-sm text-fg-muted">
              <tr>
                <th scope="col" className="py-2 font-normal">Nom</th>
                <th scope="col" className="py-2 font-normal">Poste et domaine</th>
                <th scope="col" className="py-2 text-right font-normal">Tâches créées</th>
                <th scope="col" className="py-2 text-right font-normal">Terminées</th>
                <th scope="col" className="py-2 text-right font-normal">IA ce mois-ci</th>
                <th scope="col" className="py-2 pl-4 font-normal">Dernière activité</th>
              </tr>
            </thead>
            <tbody>
              {users.map((user) => (
                <tr key={user.id} className="border-t border-fg/10">
                  <th scope="row" className="py-2 font-semibold">{user.name}</th>
                  <td className="py-2">{profileText(user)}</td>
                  <td className="py-2 text-right tabular-nums">{user.tasksCreated}</td>
                  <td className="py-2 text-right tabular-nums">{user.tasksDone}</td>
                  <td className="py-2 text-right tabular-nums">{formatUsd(user.aiCostUsdMonth)}</td>
                  <td className="py-2 pl-4">
                    <span className="flex flex-wrap items-center gap-2">
                      {lastSeenText(user.lastSeenAt)}
                      {!user.active && <Badge tone="attention">Inactif</Badge>}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}
    </GlassCard>
  );
}
```

- [ ] **Step 9 : Avis et invitations**

`src/features/admin/FeedbackList.tsx` :

```tsx
import { GlassCard } from '../../components/ui/GlassCard';
import type { AdminOverview } from '../../lib/api-schemas';
import { formatDateTime } from '../../lib/format';

export function FeedbackList({ feedback }: { feedback: AdminOverview['feedback'] }) {
  return (
    <GlassCard className="flex flex-col gap-3">
      <h2 className="font-semibold">Avis des testeurs</h2>
      {feedback.length === 0 ? (
        <p className="text-fg-muted">Aucun avis pour l'instant.</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {feedback.map((item) => (
            <li key={item.id} className="flex flex-col gap-1 border-t border-fg/10 pt-3 first:border-t-0 first:pt-0">
              <p className="text-sm text-fg-muted">
                {item.authorName} · écran {item.route} · {formatDateTime(item.createdAt)}
              </p>
              <p className="whitespace-pre-wrap break-words">{item.message}</p>
            </li>
          ))}
        </ul>
      )}
    </GlassCard>
  );
}
```

`src/features/admin/InvitationsList.tsx` :

```tsx
import { useState } from 'react';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { GlassCard } from '../../components/ui/GlassCard';
import type { AdminInvitation } from '../../lib/api-schemas';
import { formatDateTime } from '../../lib/format';

export function CopyLinkButton({ link }: { link: string }) {
  const [state, setState] = useState<'idle' | 'copied' | 'failed'>('idle');
  async function copy() {
    try {
      await navigator.clipboard.writeText(link);
      setState('copied');
    } catch {
      setState('failed');
    }
  }
  return (
    <div className="flex flex-col gap-1">
      <Button variant="secondary" onClick={copy}>
        {state === 'copied' ? 'Lien copié' : 'Copier le lien'}
      </Button>
      {state === 'failed' && (
        <p role="alert" className="text-sm">
          Copie impossible. Sélectionne le lien et copie-le à la main.
        </p>
      )}
    </div>
  );
}

export function InvitationsList({ invitations }: { invitations: AdminInvitation[] }) {
  return (
    <GlassCard className="flex flex-col gap-3">
      <h2 className="font-semibold">Invitations</h2>
      {invitations.length === 0 ? (
        <p className="text-fg-muted">Aucun testeur pour l'instant. Utilise « Inviter un testeur » en haut de la page.</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {invitations.map((invitation) => (
            <li
              key={invitation.id}
              className="flex flex-col gap-2 border-t border-fg/10 pt-3 first:border-t-0 first:pt-0 md:flex-row md:items-center md:justify-between"
            >
              <div className="min-w-0">
                <p className="break-words font-semibold">{invitation.email}</p>
                <p className="text-sm text-fg-muted">
                  {invitation.teamName ?? 'Espace sans nom'} · invité le {formatDateTime(invitation.createdAt)}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {invitation.acceptedAt ? (
                  <Badge tone="success">Acceptée</Badge>
                ) : (
                  <>
                    <span className="text-sm text-fg-muted">En attente</span>
                    <CopyLinkButton link={invitation.link} />
                  </>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </GlassCard>
  );
}
```

- [ ] **Step 10 : Feuille d'invitation**

`src/features/admin/InviteSheet.tsx` :

```tsx
import { useState, type FormEvent } from 'react';
import { Button } from '../../components/ui/Button';
import { INPUT_CLASS } from '../../components/ui/field';
import { GlassSheet } from '../../components/ui/GlassSheet';
import { whatsappShareUrl } from '../../lib/admin-stats';
import { ApiError } from '../../lib/api';
import type { AdminInvitation } from '../../lib/api-schemas';
import { MESSAGES } from '../../lib/messages';
import { createInvitation } from './admin-api';
import { CopyLinkButton } from './InvitationsList';

type InviteSheetProps = { open: boolean; onClose: () => void; onCreated: () => void };

export function InviteSheet({ open, onClose, onCreated }: InviteSheetProps) {
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [created, setCreated] = useState<AdminInvitation | null>(null);

  function close() {
    setEmail('');
    setName('');
    setError(null);
    setCreated(null);
    onClose();
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError(null);
    try {
      const { invitation } = await createInvitation({ email, name });
      setCreated(invitation);
      onCreated();
    } catch (problem) {
      setError(problem instanceof ApiError ? problem.message : MESSAGES.unexpected);
    } finally {
      setPending(false);
    }
  }

  return (
    <GlassSheet open={open} onClose={close} title="Inviter un testeur">
      {created ? (
        <div role="status" className="flex flex-col gap-3">
          <p>
            Invitation créée pour <strong className="break-words">{created.email}</strong>. Envoie-lui ce lien :
          </p>
          <p className="break-all rounded-2xl bg-fg/5 px-3 py-2 text-sm">{created.link}</p>
          <CopyLinkButton link={created.link} />
          <a
            href={whatsappShareUrl(created.link)}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-11 items-center justify-center rounded-2xl px-4 font-semibold underline"
          >
            Envoyer par WhatsApp
          </a>
        </div>
      ) : (
        <form noValidate onSubmit={submit} className="flex flex-col gap-4">
          <label className="flex flex-col gap-1.5 font-medium">
            E-mail du testeur
            <input
              type="email"
              inputMode="email"
              autoComplete="off"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className={INPUT_CLASS}
            />
          </label>
          <label className="flex flex-col gap-1.5 font-medium">
            Nom du testeur
            <input
              type="text"
              autoComplete="off"
              required
              maxLength={80}
              value={name}
              onChange={(event) => setName(event.target.value)}
              className={INPUT_CLASS}
            />
          </label>
          {error && (
            <p role="alert" className="rounded-2xl bg-danger px-4 py-3 text-white">
              {error}
            </p>
          )}
          <Button type="submit" disabled={pending}>
            {pending ? 'Création…' : "Créer l'invitation"}
          </Button>
        </form>
      )}
    </GlassSheet>
  );
}
```

- [ ] **Step 11 : Page, route et accès**

`src/features/admin/AdminPage.tsx` :

```tsx
import { useState } from 'react';
import { NotFoundPage } from '../../app/NotFoundPage';
import { Button } from '../../components/ui/Button';
import { EmptyState } from '../../components/ui/EmptyState';
import { Panel } from '../../components/ui/Panel';
import { Skeleton } from '../../components/ui/Skeleton';
import { useCurrentUser } from '../auth/current-user';
import { BreakdownBars } from './BreakdownBars';
import { FeedbackList } from './FeedbackList';
import { InvitationsList } from './InvitationsList';
import { InviteSheet } from './InviteSheet';
import { StatTiles } from './StatTiles';
import { UsersList } from './UsersList';
import { useAdminOverview } from './use-admin-overview';

// Une personne qui n'est pas super-admin voit la page introuvable : l'écran ne révèle pas son existence.
export function AdminPage() {
  const { profile } = useCurrentUser();
  if (!profile?.isSuperAdmin) return <NotFoundPage />;
  return <AdminDashboard />;
}

function AdminDashboard() {
  const { state, reload, refresh } = useAdminOverview();
  const [inviteOpen, setInviteOpen] = useState(false);

  if (state.status === 'forbidden') return <NotFoundPage />;

  return (
    <>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold">Administration</h1>
        <Button onClick={() => setInviteOpen(true)}>Inviter un testeur</Button>
      </div>

      {state.status === 'loading' && (
        <Panel aria-busy="true">
          <span className="sr-only">Chargement…</span>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {[0, 1, 2, 3].map((key) => (
              <Skeleton key={key} className="h-24" />
            ))}
          </div>
          <Skeleton className="mt-3 h-48" />
        </Panel>
      )}

      {state.status === 'error' && (
        <Panel>
          <EmptyState title="Chargement impossible" message={state.message} action={<Button variant="secondary" onClick={reload}>Réessayer</Button>} />
        </Panel>
      )}

      {state.status === 'ready' && (
        <div className="flex flex-col gap-4">
          <Panel>
            <StatTiles totals={state.data.totals} exchangeRate={state.data.exchangeRate} />
          </Panel>
          <Panel className="grid gap-3 md:grid-cols-2">
            <BreakdownBars title="Inscrits par domaine" items={state.data.bySector} />
            <BreakdownBars title="Inscrits par poste" items={state.data.byJobTitle} />
          </Panel>
          <Panel>
            <UsersList users={state.data.users} />
          </Panel>
          <Panel>
            <FeedbackList feedback={state.data.feedback} />
          </Panel>
          <Panel>
            <InvitationsList invitations={state.data.invitations} />
          </Panel>
        </div>
      )}

      <InviteSheet open={inviteOpen} onClose={() => setInviteOpen(false)} onCreated={refresh} />
    </>
  );
}
```

Dans `src/app/router.tsx` : ajouter l'import `import { AdminPage } from '../features/admin/AdminPage';` et, dans les enfants de `/`, après `{ path: 'profil', element: <ProfilePage /> },` :

```tsx
          { path: 'admin', element: <AdminPage /> },
```

Dans `src/app/AppShell.tsx` :
- ajouter les imports `import { IconMic, IconShield } from '../components/ui/icons';` (remplace l'import d'`IconMic` seul) et `import { useOptionalCurrentUser } from '../features/auth/current-user';` ;
- au début du composant : `const isSuperAdmin = useOptionalCurrentUser()?.profile?.isSuperAdmin === true;` ;
- dans le `<nav aria-label="Menu principal">`, après le `.map(...)` :

```tsx
          {isSuperAdmin && (
            <NavLink to="/admin" className={({ isActive }) => cx('flex min-h-11 items-center gap-3 rounded-2xl px-3', isActive && 'nav-pill font-semibold')}>
              <IconShield className="size-5" />
              Administration
            </NavLink>
          )}
```

Dans `src/features/profile/ProfilePage.tsx` :
- ajouter l'import `import { Link } from 'react-router';` ;
- remplacer `const { user } = useCurrentUser();` par `const { user, profile } = useCurrentUser();` ;
- juste avant le bouton `Se déconnecter`, ajouter :

```tsx
          {profile?.isSuperAdmin && (
            <Link to="/admin" className="glass-tile inline-flex min-h-11 items-center justify-center rounded-2xl px-5 font-semibold text-fg">
              Administration
            </Link>
          )}
```

- [ ] **Step 12 : Vérifier**

Run: `npm run build && npm run lint && npm run test`
Expected: les trois passent sans erreur.

Puis lancer `npm run dev`, se connecter avec un compte **sans** droit super-admin et ouvrir `/admin` : la page « Page introuvable » s'affiche, et l'entrée « Administration » n'apparaît ni dans le menu latéral ni dans Profil.

- [ ] **Step 13 : Commit**

```bash
git add src
git commit -m "Étape 1C : écran Administration (chiffres, répartitions, utilisateurs, avis, invitations)

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 9 : Essai avec Steph et livraison

**Files:** aucun nouveau fichier.

- [ ] **Step 1 : Vérification complète**

Run: `npm run build && npm run lint && npm run test && npm run test:rls`
Expected: tout passe.

- [ ] **Step 2 : Donner le droit à Steph sur dev (avec lui)**

Steph se connecte une fois dans l'app locale (`npm run dev`) avec son e-mail, puis lance :

```
npm run admin:grant -- dev <son e-mail>
```

Expected : `Droit super-admin donné sur dev.` Après rechargement, l'entrée « Administration » apparaît.

- [ ] **Step 3 : Liste de tests manuels pour Steph** (à lui donner en français simple)

Sur téléphone (360 px) et sur ordinateur (1280 px) :
1. Profil → « Administration » (téléphone) ; menu latéral → « Administration » (ordinateur) : l'écran s'ouvre.
2. Les 4 chiffres s'affichent ; le coût de l'IA montre l'USD, l'équivalent en FCFA et « Taux du <date> : 1 USD = … FCFA ».
3. « Inviter un testeur » → e-mail et nom → « Créer l'invitation » : le lien apparaît, « Copier le lien » affiche « Lien copié », « Envoyer par WhatsApp » ouvre WhatsApp avec le message.
4. La même adresse une seconde fois : message « Une invitation est déjà en attente pour cette adresse. »
5. L'invitation apparaît dans la liste « Invitations » avec « En attente ».
6. Avec un autre compte : `/admin` affiche « Page introuvable ».

- [ ] **Step 4 : Pousser la branche**

```bash
git push -u origin worktree-admin-dashboard
```

Puis proposer à Steph de fusionner dans `main` après ses essais (superpowers:finishing-a-development-branch). La migration n'est appliquée sur `main` (production) qu'avec son accord explicite : `npm run db:migrate -- main`, puis `npm run admin:grant -- main <son e-mail>`.
