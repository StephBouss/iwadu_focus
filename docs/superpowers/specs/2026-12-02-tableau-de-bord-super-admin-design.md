# Tableau de bord super-administrateur (F03) — conception

Date : 2 décembre 2026. Validée par Steph.
Références : `docs/PRD-MVP.md` (F03, sections 4 et 6), `CLAUDE.md` (Règles absolues 1, 2 et 6), `docs/superpowers/specs/2026-12-02-etape-1a-systeme-visuel-design.md` (invitations par lien à copier), `docs/superpowers/specs/2026-12-02-etape-1b-base-et-connexion-design.md` (RLS, vue `admin_stats`).

## Objectif

Donner à Steph, seul super-administrateur, un écran `/admin` qui affiche les statistiques agrégées des testeurs et lui permet d'inviter un testeur. Le super-admin ne voit jamais le contenu des tâches des autres.

La création des profils (F01) n'est pas encore faite : l'écran est construit maintenant et ses chiffres restent à zéro tant qu'aucun profil n'existe.

## Périmètre

**Inclus**
- Migration : `profiles.last_seen_at`, vue `admin_stats` complétée, fonction `admin_invite_tester`.
- Script `npm run admin:grant -- <e-mail>` pour donner le droit super-admin.
- Routes `GET /api/admin/overview` et `POST /api/admin/invitations`.
- Écran `/admin` et entrée « Administration » visible seulement par le super-admin.

**Exclus**
- Rattachement du testeur à son espace à sa première connexion : arrive avec F01.
- Bouton « Donner un avis » (F04) : l'écran lit déjà la table `feedback`, vide pour l'instant.
- Envoi de l'invitation par e-mail (Resend) : on affiche un lien à copier (décision 1A).

## Approche retenue

Un seul écran, une seule route de lecture : `/admin` fait un appel à `GET /api/admin/overview` et reçoit tout. Plus simple et plus rapide sur téléphone en 4G qu'une route par bloc. Une route d'écriture séparée pour l'invitation.

## 1. Base de données (migration Drizzle `0002`, testée d'abord sur la branche Neon `dev`)

- **`profiles.last_seen_at`** (`timestamptz`, nullable). `iwadu_app` reçoit le droit `UPDATE` sur cette seule colonne en plus des colonnes déjà permises. L'API la met à jour lors de `GET /api/me` si elle est nulle ou date de plus d'une heure (une seule requête `UPDATE … WHERE last_seen_at IS NULL OR last_seen_at < now() - interval '1 hour'`).
- **Vue `admin_stats`** recréée (toujours possédée par `neondb_owner`, toujours filtrée par `WHERE public.is_super_admin()`, `iwadu_app` n'a que `SELECT`). Colonnes :
  - `profile_id`, `team_id`, `full_name`, `job_title`, `sector`, `created_at`, `last_seen_at` ;
  - `tasks_created` : tâches dont `created_by = p.id` ;
  - `tasks_todo`, `tasks_in_progress`, `tasks_in_review`, `tasks_done` (inchangés) ;
  - `ai_calls`, `ai_cost_usd` (tout l'historique) ;
  - `ai_calls_month`, `ai_cost_usd_month` : depuis le début du mois en cours, calculé dans le fuseau `Africa/Libreville`.
  - Aucun titre, aucune description, aucun client.
- **Fonction `public.admin_invite_tester(p_email text, p_name text) RETURNS uuid`** (`SECURITY DEFINER`, `search_path` fixé) :
  - lève une erreur si `public.is_super_admin()` est faux ;
  - normalise l'e-mail en minuscules ;
  - lève une erreur si une invitation non acceptée existe déjà pour cet e-mail ;
  - crée un espace `teams` nommé « Espace de <nom> » ;
  - crée la ligne `invitations` (`email`, `team_id`, `role = 'manager'`, `invited_by = current_profile_id()`) ;
  - renvoie l'identifiant de l'invitation.
  - `EXECUTE` accordé à `iwadu_app`, retiré à `PUBLIC`.

## 2. Droit super-admin

- Script `scripts/admin-grant.ts`, lancé par `npm run admin:grant -- <e-mail>` avec l'URL propriétaire de la base (celle des migrations, jamais celle de l'API).
- Il cherche l'utilisateur dans `neon_auth` par son e-mail. S'il n'existe pas, il s'arrête avec un message clair (« Connecte-toi d'abord une fois avec cet e-mail »).
- Il crée le profil s'il n'existe pas (`user_id`, `full_name` depuis Neon Auth), puis pose `is_super_admin = true`.
- L'API ne peut jamais modifier `is_super_admin` (droit de colonne déjà retiré en 1B).

## 3. API (Hono, `src/server/`)

- **`GET /api/me`** renvoie en plus `profile.isSuperAdmin` (booléen) pour que l'interface affiche ou masque l'entrée « Administration ».
- **`GET /api/admin/overview`** :
  - vérifie la session puis le profil ; 403 « Cette page est réservée à l'administrateur. » si le profil n'est pas super-admin ;
  - lit `admin_stats`, `feedback` (avec le nom de l'auteur, du plus récent au plus ancien, 100 au plus) et `invitations` (avec l'état : en attente ou acceptée) ;
  - renvoie :
    - `totals` : `{ users, activeLast7Days, tasksCreated, aiCostUsdMonth, aiCallsMonth }` ;
    - `bySector` et `byJobTitle` : listes `{ label, count }` triées par nombre décroissant, la valeur nulle devenant « Non renseigné » ;
    - `users` : une ligne par profil (nom, poste, domaine, dernière activité, tâches créées, tâches terminées, appels et coût de l'IA du mois) ;
    - `feedback` : `{ id, authorName, route, message, createdAt }` ;
    - `invitations` : `{ id, email, teamName, createdAt, acceptedAt, link }`.
  - Le calcul des totaux et des répartitions est une fonction pure dans `src/lib/admin-stats.ts`, testée avec Vitest.
- **`POST /api/admin/invitations`** :
  - corps `{ email, name }` validé par Zod (e-mail valide, nom de 2 à 80 caractères) ;
  - même contrôle super-admin ;
  - appelle `admin_invite_tester` et renvoie `{ invitation, link }` ;
  - le lien est `<origine du site>/inscription?invitation=<id>` ; en attendant F01, la page d'inscription ignore ce paramètre et le testeur crée simplement son compte ;
  - erreurs claires : invitation déjà en attente pour cet e-mail (409), données invalides (400).
- **Taux de change** (décision de Steph : « le change actuel ») :
  - le FCFA (XAF) est arrimé à l'euro : `EUR_TO_XAF = 655.957`, taux officiel fixe ;
  - le serveur lit le taux euro / dollar de la Banque centrale européenne via Frankfurter (`https://api.frankfurter.app/latest?from=USD&to=EUR`, gratuit, sans clé, aucune donnée personnelle envoyée), réponse validée par Zod ;
  - `usdToXaf = (EUR pour 1 USD) × 655.957`, calculé dans `src/lib/exchange-rate.ts` (fonction pure, testée) ;
  - le résultat est gardé en mémoire 12 heures (`src/server/exchange-rate.ts`, avec `fetch` standard pour rester neutre vis-à-vis de l'hébergeur) ;
  - délai d'attente de 3 secondes ; en cas d'échec, dernier taux connu, sinon taux de secours `600` marqué `approximate: true` ; l'écran affiche alors « taux approximatif » ;
  - `overview` renvoie `exchangeRate: { usdToXaf, date, approximate }`.
- Les réponses sont décrites par des schémas Zod dans `src/lib/api-schemas.ts` et validées côté navigateur.

## 4. Interface

- **Route** `/admin` dans `src/app/router.tsx`, sous `RequireAuth`. Un garde affiche la page « introuvable » à toute personne qui n'est pas super-admin (on ne révèle pas l'existence de la page).
- **Accès** : l'entrée « Administration » apparaît dans la page Profil sur téléphone et dans le menu latéral sur ordinateur, seulement si `isSuperAdmin`. La barre du bas garde ses 4 onglets.
- **Fichiers** : `src/features/admin/AdminPage.tsx`, `StatTiles.tsx`, `BreakdownBars.tsx`, `UsersList.tsx`, `FeedbackList.tsx`, `InviteSheet.tsx`, `InvitationsList.tsx`.
- **Contenu de l'écran**, de haut en bas :
  1. Titre « Administration » et une seule action principale : bouton vert « Inviter un testeur ».
  2. Quatre chiffres clés en `GlassCard` : Inscrits · Actifs sur 7 jours · Tâches créées · Coût de l'IA ce mois-ci. Le coût affiche l'USD (2 décimales) et l'équivalent en FCFA (`25 000 FCFA`) au taux du jour, avec sous le chiffre « Taux du <date> : 1 USD = <n> FCFA » (voir « Taux de change » ci-dessous).
  3. Inscrits par domaine et par poste : barres horizontales en SVG fait maison, encre sur verre, sans couleur de sens.
  4. Utilisateurs : sur téléphone, une carte par personne ; à partir de 768 px, un tableau. Une personne inactive depuis plus de 7 jours porte une pastille jaune « Inactif ».
  5. Avis des testeurs : auteur, écran (route), message, date dans le fuseau de l'utilisateur.
  6. Invitations : e-mail, espace, état (en attente : neutre ; acceptée : vert), bouton « Copier le lien ».
- **Feuille « Inviter un testeur »** (`GlassSheet`) : champs E-mail et Nom (16 px), bouton vert « Créer l'invitation ». Après succès : le lien affiché, un bouton « Copier le lien » et un lien « Envoyer par WhatsApp » (`https://wa.me/?text=…`).
- **États** : squelettes en verre pendant le chargement ; état vide « Aucun testeur pour l'instant » avec le bouton « Inviter un testeur » ; erreur avec message clair et bouton « Réessayer » ; hors ligne avec le message habituel.
- Respect de la charte : trois tailles de texte au plus, zones tactiles de 44 px, focus visible, libellés sur les boutons-icônes, chaque barre a un texte alternatif.

## 5. Gestion des erreurs

- 401 : renvoi vers la connexion (comportement existant).
- 403 : la route `/admin` affiche la page introuvable.
- 409 et 400 sur l'invitation : message sous le formulaire, la feuille reste ouverte.
- Échec réseau : message d'erreur et bouton Réessayer.

## 6. Tests

- **Vitest** :
  - `src/lib/admin-stats.ts` : totaux, actifs sur 7 jours (cas limites : jamais vu, vu il y a exactement 7 jours, il y a 7 jours et une minute), répartitions avec valeurs nulles, conversion USD → FCFA et format ;
  - `src/lib/exchange-rate.ts` : calcul à partir de la réponse Frankfurter, réponse invalide rejetée ; côté serveur, cache de 12 heures, repli sur le dernier taux puis sur le taux de secours (avec `fetch` simulé) ;
  - API : 403 pour un utilisateur qui n'est pas super-admin sur les deux routes, 400 sur un e-mail invalide, forme de la réponse de `overview`.
- **Test RLS sur la branche `dev`** (`npm run test:rls`) :
  - `admin_stats` vide pour un utilisateur normal, remplie pour le super-admin, sans colonne de contenu de tâche ;
  - `admin_invite_tester` refusée pour un utilisateur normal, acceptée pour le super-admin, refusée pour une deuxième invitation en attente au même e-mail ;
  - un utilisateur ne peut pas modifier `is_super_admin` ni le `last_seen_at` d'un autre.
- **Tests manuels pour Steph** (téléphone et ordinateur) : lancer `admin:grant`, voir l'entrée « Administration », voir les chiffres, créer une invitation et copier le lien ; avec un autre compte, vérifier que `/admin` affiche la page introuvable.
