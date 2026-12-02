# Étape 1B — Base et connexion : document de conception

Date : 2026-12-02 · Validé à l'oral par Steph.
Références : `CLAUDE.md` (Stack, Règles absolues 1, 2 et 6), `docs/PRD-MVP.md` (sections 4 et 6), `docs/superpowers/specs/2026-12-02-etape-1a-systeme-visuel-design.md` (découpage 1A / 1B / 1C).

## 1. Objectif et validation

À la fin de la 1B, Steph ouvre l'adresse Vercel de l'app sur son téléphone et **crée d'abord son compte** (prénom et e-mail, une adresse Gmail ou une adresse d'entreprise). Steph reçoit le lien magique, le touche et arrive connecté sur « Ma journée ». Ensuite, Steph se déconnecte, puis se reconnecte avec « Se connecter » (e-mail seul). Profil affiche le prénom, l'e-mail et un bouton « Se déconnecter ». Un appareil sans session est renvoyé vers la page de connexion.

## 2. Décisions prises pendant la conception

1. **Hébergement de test : Vercel, relié au dépôt GitHub.** Chaque envoi sur `main` publie la version de production. Chaque autre branche publie une version d'essai. **La cible finale reste Cloudflare Pages** : `CLAUDE.md` n'est pas modifié.
2. **Code indépendant de l'hébergeur.** Toute l'API vit dans `src/server/` (application Hono, sans rien de propre à Vercel). Seul `api/index.ts` (environ 10 lignes, qui passe chaque requête à `app.fetch`) dépend de Vercel. Le passage à Cloudflare ajoutera `functions/api/[[route]].ts`, sans toucher au reste.
3. **Accès à la base : une vraie transaction par appel.** On utilise le driver `@neondatabase/serverless` en WebSocket (`Pool`) avec Drizzle. Chaque requête de l'API ouvre une transaction, pose `set_config('app.user_id', …, true)` et `set_config('app.user_email', …, true)`, puis exécute ses requêtes. Le Data API de Neon (navigateur relié directement à la base) est écarté, car `CLAUDE.md` l'interdit.
4. **Deux comptes Postgres.**
   - `neondb_owner` (propriétaire) sert uniquement aux migrations, depuis l'ordinateur. Il n'est jamais mis dans Vercel.
   - `iwadu_app` (créé en SQL, donc hors `neon_superuser`, sans `BYPASSRLS`) est le seul compte utilisé par l'API. Il n'a que les droits `SELECT/INSERT/UPDATE/DELETE` nécessaires, et la RLS s'applique toujours à lui.
5. **Connexion : Neon Auth (Better Auth géré) avec le plugin lien magique.** Les e-mails partent du serveur d'e-mails de Neon (décision 1A n° 1) ; Resend viendra plus tard. Le navigateur ne parle jamais à la base.
   - **Passage par notre propre adresse.** Le navigateur ne parle pas directement au domaine de Neon Auth : il appelle `/api/auth/*` sur l'adresse de l'app, et l'API relaie vers Neon Auth avec `handleAuthProxyRequest` du paquet officiel `@neon/auth/server`. Raison : Safari (iPhone) bloque les cookies d'un autre domaine, et la session serait perdue. Par ce relais, les cookies de session appartiennent à l'adresse de l'app.
   - Le relais signe un petit cookie de cache avec un secret, `NEON_AUTH_COOKIE_SECRET` (au moins 32 caractères).
   - Le paquet `@neon/auth` est en version bêta : sa version est fixée exactement (`0.8.2`), sans `^`.
   - Le lien magique s'ouvre dans le **même navigateur** que celui où il a été demandé. Sur iPhone, si Gmail ouvre le lien dans son propre navigateur, il faut choisir « Ouvrir dans Safari ». Ce point est vérifié pendant le test de Steph.
6. **Branches Neon et environnements.**

   | Où | Branche Neon |
   |---|---|
   | Ordinateur (`npm run dev`) et versions d'essai Vercel | `dev` |
   | Production Vercel (`main`) | `main` |

   Chaque branche Neon a sa propre adresse Neon Auth et ses propres utilisateurs. Neon Auth est activé sur `main` **avant** de créer `dev`, pour que `dev` en hérite. En 1B, la connexion n'est testée que sur l'ordinateur (`dev`) et sur la production Vercel (`main`). Les versions d'essai Vercel ne servent pas aux tests de connexion.

7. **Créer un compte avant de se connecter.** Deux parcours séparés :
   - « Créer un compte » : prénom et e-mail ;
   - « Se connecter » : e-mail seul.

   Toute adresse e-mail valide est acceptée (Gmail, adresse personnelle ou adresse d'entreprise), sans restriction de domaine. L'adresse est nettoyée (espaces retirés, minuscules) avant l'envoi.
8. **Message clair quand il n'y a pas de compte** (choix de Steph). Si « Se connecter » est utilisé avec une adresse sans compte, l'app répond « Aucun compte avec cette adresse. Crée d'abord ton compte. » et aucun lien n'est envoyé. Inversement, « Créer un compte » avec une adresse déjà utilisée répond « Un compte existe déjà avec cette adresse. Connecte-toi. » Ce choix permet de savoir si une adresse a un compte : le nombre de vérifications est donc limité (point 8 de la section 6).

## 3. Périmètre

**Inclus** :
- les branches Neon `main` et `dev` ;
- Neon Auth et le lien magique ;
- la création de compte (prénom et e-mail) et la connexion, en deux parcours séparés ;
- le schéma Drizzle complet de la section 6 du PRD, avec les 6 tables vides pour la suite ;
- les migrations ;
- le rôle `iwadu_app` ;
- les fonctions d'aide RLS, les politiques RLS et la vue `admin_stats` ;
- l'API Hono avec `/api/health`, `/api/me` et `/api/account/exists` ;
- la page de connexion, la protection des onglets et la déconnexion ;
- le projet Vercel relié à GitHub ;
- les tests.

**Exclus (1C)** :
- les 3 questions du profil métier (F01), posées juste après la première connexion, et la création de l'espace ;
- les modèles par domaine et `src/db/seed.ts` ;
- « Donner un avis » ;
- le super-admin et les invitations.

**Exclus (étape 2 et plus tard)** : les routes d'IA, la limite d'appels, l'écriture dans `ai_usage`, Resend et Cloudflare.

## 4. Fichiers

| Fichier | Rôle |
|---|---|
| `src/db/schema.ts` | Tables Drizzle (section 6 du PRD), en anglais, avec `team_id` sur chaque table métier |
| `drizzle/` | Migrations générées par Drizzle Kit et une migration SQL écrite à la main pour le rôle, les fonctions, la RLS et `admin_stats` |
| `drizzle.config.ts` | Configuration Drizzle Kit, qui lit l'URL propriétaire de la branche visée |
| `scripts/db.ts` | `npm run db:migrate -- dev` ou `-- main`. Ce script applique les migrations, puis pose le mot de passe d'`iwadu_app` à partir de `.dev.vars`, sans jamais l'afficher |
| `scripts/secrets.ts` | `npm run secrets:init` : crée dans `.dev.vars` le mot de passe d'`iwadu_app` et `NEON_AUTH_COOKIE_SECRET` s'ils manquent, puis écrit `DATABASE_URL_APP` (branche `dev`). `npm run secret:copy -- <NOM> [main]` copie une valeur dans le presse-papiers, pour que Steph la colle dans Vercel. Aucune valeur n'est affichée |
| `src/server/app.ts` | Application Hono : routes, gestion des erreurs, réponses JSON en français |
| `src/server/auth.ts` | Middleware : lit `Authorization: Bearer`, vérifie le jeton avec `jose` (JWKS de Neon Auth, EdDSA, émetteur et audience égaux à l'origine de Neon Auth), puis met `userId` et `email` dans le contexte |
| `src/server/db.ts` | `withUser(user, fn)` : ouvre une transaction avec le compte `iwadu_app`, pose `app.user_id` et `app.user_email`, puis appelle `fn(tx)` |
| `src/server/env.ts` | Lecture et validation (Zod) des variables. Les noms sont identiques sur Vercel et sur Cloudflare |
| `api/index.ts` | Branchement Vercel, en Node.js : exporte `GET`, `POST`… qui appellent `app.fetch(request)` (`hono/vercel` est déprécié et ne fait rien de plus). Les imports relatifs du code serveur (`api/`, `src/server/`, `src/db/`) portent l'extension `.js`, car Vercel exécute ces fichiers en modules ES sans les regrouper |
| `src/server/auth-proxy.ts` | Relais `/api/auth/*` vers Neon Auth (`handleAuthProxyRequest` de `@neon/auth/server`) |
| `vite.config.ts` | En développement, `/api/*` est servi par la même application Hono, à l'intérieur du serveur Vite (variables lues dans `.dev.vars`). `npm run dev` reste la seule commande |
| `vercel.json` | `/api/*` est réécrit vers la fonction `/api` (l’adresse d’origine reste visible pour Hono) ; toute autre adresse renvoie `index.html` (équivalent de `public/_redirects`, qui reste pour Cloudflare) |
| `src/lib/auth-client.ts` | Client Neon Auth du navigateur (`createAuthClient` de `@neon/auth`), branché sur `<origine>/api/auth` : demande de lien magique, session, jeton, déconnexion |
| `src/lib/api.ts` | `apiFetch(path)` : ajoute le jeton, transforme les erreurs en messages français |
| `src/server/rate-limit.ts` | Limite de 10 vérifications par adresse IP toutes les 10 minutes pour `POST /api/account/exists` (route déclarée dans `app.ts`). La route reçoit `{ email }`, valide l’adresse (Zod), appelle la fonction SQL `account_exists(email)` et renvoie `{ exists: boolean }` ; au-delà de la limite : code 429 |
| `src/features/auth/LoginPage.tsx` | Route `/connexion` : « Se connecter » (e-mail). Lien vers « Créer un compte » |
| `src/features/auth/SignupPage.tsx` | Route `/inscription` : « Créer un compte » (prénom et e-mail). Lien vers « Se connecter » |
| `src/app/RequireAuth.tsx` | Protège les onglets (`/connexion` et `/inscription` restent publiques). Sans session, renvoie vers `/connexion`. Pendant la vérification, affiche un `Skeleton` |
| `src/features/profile/ProfilePage.tsx` | Affiche le prénom, l'e-mail et le bouton « Se déconnecter » |

**Nouvelles dépendances**, à installer dans leur dernière version stable au moment du plan :
- `drizzle-orm` et `drizzle-kit` ;
- `@neondatabase/serverless` ;
- `hono` ;
- `jose` ;
- `zod` ;
- `@neon/auth` (version exacte `0.8.2`), le kit officiel de Neon Auth, pour le client du navigateur et le relais ;
- `tsx`, pour les scripts ;
- `@hono/node-server` (développement seulement), pour servir l’API dans le serveur Vite.

## 5. Base de données

- **Tables** : toutes celles de la section 6 du PRD, avec les valeurs par défaut indiquées. S'y ajoutent les 6 tables vides pour la suite : `calendar_connections`, `calendar_events`, `meeting_reports`, `arbitrations`, `daily_briefs`, `monthly_reports`. Chacune porte `id`, `team_id` et `created_at`, sans autres champs.
- **Clés et types** :
  - Les identifiants sont des `uuid` générés par `gen_random_uuid()`.
  - `profiles.user_id` est un `text` unique : c'est l'identifiant de Neon Auth (`sub` du jeton), sans clé étrangère vers le schéma géré `neon_auth`.
  - Les montants sont en entiers (FCFA).
  - `quadrant`, `status`, `role` et `source` sont des `text` avec une contrainte `CHECK` qui reprend les valeurs de `src/lib/types.ts`.
- **Fonctions d'aide**, en `SECURITY DEFINER` avec `search_path` fixé :
  - `current_user_id()` lit `current_setting('app.user_id', true)` ;
  - `is_team_member(team_id)` ;
  - `is_team_manager(team_id)` ;
  - `is_super_admin()` ;
  - `account_exists(email)` : renvoie seulement `true` ou `false`, selon qu'un utilisateur Neon Auth a cette adresse (comparaison en minuscules). Elle lit la table des utilisateurs du schéma géré par Neon Auth ; son nom exact est vérifié dans la base au moment du plan. `iwadu_app` n'a que le droit `EXECUTE` sur cette fonction, et aucun droit sur le schéma de Neon Auth.
- **RLS** : activée sur chaque table. Politiques de départ :

  | Table | Lecture | Écriture |
  |---|---|---|
  | `profiles` | sa ligne, et les profils de son espace | création et modification de sa propre ligne seulement ; `is_super_admin` et `role` ne sont pas modifiables par l'utilisateur |
  | `teams` | les espaces dont on est membre | création par tout utilisateur connecté (pour la 1C) ; modification par le manager |
  | Tables métier (`categories`, `tasks`, `clients`…) | membres de l'espace | membres de l'espace. `categories` et `services` : manager seulement |
  | `sector_templates` | tout utilisateur connecté | personne (le script de départ passe par le propriétaire) |
  | `feedback` | ses avis, et tous les avis pour le super-admin | création de ses propres avis |
  | `ai_usage` | ses lignes | création de ses propres lignes |
  | `invitations` | le super-admin, et l'invité dont l'e-mail correspond (`app.user_email`) | le super-admin |

- **`admin_stats`** : vue possédée par `neondb_owner` (la RLS n'est pas forcée pour le propriétaire). Elle filtre avec `WHERE is_super_admin()` et donne, par poste, domaine et utilisateur, le nombre de tâches par statut, le nombre d'appels d'IA et le coût. Elle ne contient ni titre ni description de tâche. `iwadu_app` n'a que `SELECT` sur cette vue.
- **Ordre de travail** : chaque migration est d'abord appliquée et testée sur `dev`, puis sur `main`. Aucune modification manuelle.

## 6. Connexion et flux de données

1. **Créer un compte** (`/inscription`). Steph saisit son prénom et son e-mail (champs de 16 px, bouton principal « Créer mon compte »). L'app appelle `/api/account/exists` :
   - si l'adresse a déjà un compte, elle affiche « Un compte existe déjà avec cette adresse. Connecte-toi. », avec un lien vers `/connexion` ;
   - sinon, elle demande le lien magique à Neon Auth avec l'e-mail et le prénom, et l'adresse de retour (origine actuelle suivie de `/`). Neon Auth crée le compte quand le lien est touché.
2. **Se connecter** (`/connexion`). Steph saisit son e-mail (bouton principal « Recevoir mon lien »). L'app appelle `/api/account/exists` :
   - sans compte, elle affiche « Aucun compte avec cette adresse. Crée d'abord ton compte. », avec un lien vers `/inscription`, et n'envoie aucun lien ;
   - sinon, elle demande le lien magique à Neon Auth.
3. Dans les deux cas, l'app affiche ensuite « Regarde ta boîte mail », avec l'adresse utilisée.
4. Steph touche le lien. Neon Auth ouvre la session dans le navigateur et renvoie sur `/`.
5. `RequireAuth` lit la session. L'app appelle `/api/me` avec le jeton (valable 15 minutes, renouvelé par le client).
6. L'API vérifie le jeton, puis, dans `withUser`, lit le profil. Elle renvoie `{ user: { id, email, name }, profile: null | {...} }`. En 1B, `profile` est `null` ; la 1C ajoutera les 3 questions du profil métier.
7. « Se déconnecter » ferme la session Neon Auth et renvoie sur `/connexion`.
8. **Limite de vérifications.** `/api/account/exists` accepte 10 vérifications par adresse IP toutes les 10 minutes. Le compteur vit en mémoire dans l'API : c'est un frein simple, pas une protection complète, puisque chaque instance du serveur a son propre compteur. Une limite partagée (dans la base) pourra venir avec la limite d'appels de l'IA à l'étape 2.

Neon Auth n'accepte que les domaines déclarés. `localhost` est accepté d'office ; il reste à déclarer l'adresse de production Vercel sur la branche `main`. Le test sur téléphone se fait avec l'adresse Vercel (en `https`), pas avec l'adresse réseau locale de l'ordinateur, car les cookies de session exigent `https` hors de `localhost`.

Lien expiré ou déjà utilisé : Neon Auth renvoie vers `errorCallbackURL`, fixé à `<origine>/connexion?erreur=lien`.

## 7. Erreurs

- Les erreurs de l'API ont toutes la forme `{ error: "<message en français>" }`, avec le bon code HTTP. Ni la pile d'appels ni le texte SQL n'apparaissent dans la réponse.
- Jeton absent, invalide ou expiré : code 401, « Ta session a expiré. Reconnecte-toi. » Le navigateur renvoie alors vers `/connexion`.
- Base injoignable : code 503, « Le service est momentanément indisponible. Réessaie dans un instant. »
- Lien magique expiré ou déjà utilisé : la page de connexion affiche « Ce lien n'est plus valable. Demande un nouveau lien. »
- Pas de réseau : « Pas de connexion internet. Vérifie ton réseau puis réessaie. »
- Adresse e-mail mal écrite : « Cette adresse e-mail n'est pas valide. » Prénom vide : « Indique ton prénom. »
- Trop de vérifications : code 429, « Trop d'essais. Réessaie dans quelques minutes. »

## 8. Secrets et variables

| Variable | Où | Secret |
|---|---|---|
| `DATABASE_URL_DEV_OWNER`, `DATABASE_URL_MAIN_OWNER` | `.dev.vars` seulement (migrations) | oui |
| `DATABASE_URL_APP` | `.dev.vars` (branche `dev`) et Vercel (production : `main` ; versions d'essai : `dev`) | oui |
| `IWADU_APP_PASSWORD` | `.dev.vars` seulement | oui |
| `NEON_AUTH_COOKIE_SECRET` | `.dev.vars` et Vercel (une valeur par environnement) | oui |
| `NEON_AUTH_URL` | `.dev.vars` et Vercel (serveur seulement : le navigateur passe par `/api/auth`) | non |

- C'est Steph qui saisit les valeurs secrètes dans les réglages Vercel. Elles ne passent pas par Claude.
- `.dev.vars` n'est jamais commité ni affiché.
- Avant de commencer, Steph change le mot de passe de `neondb_owner`, car l'ancien a été partagé dans la conversation.

## 9. Ce que Steph fait (guidé pas à pas, environ 15 minutes)

1. Console Neon, sur la branche `main` :
   - changer le mot de passe de `neondb_owner` ;
   - activer Neon Auth, puis le lien magique (« Allow New User Registration » reste activé : c'est ainsi que « Créer un compte » fonctionne) ;
   - noter l'adresse Neon Auth de `main`.
2. Console Neon : créer la branche `dev` à partir de `main` (elle hérite de Neon Auth), puis noter son adresse Neon Auth.
3. Ordinateur : copier dans `.dev.vars` les deux adresses de connexion propriétaire et les deux adresses Neon Auth, puis lancer `npm run secrets:init` et `npm run db:migrate -- dev`.
4. Vercel :
   - importer le dépôt GitHub `StephBouss/iwadu_focus` ;
   - saisir les variables. Pour chaque valeur secrète, lancer `npm run secret:copy -- <NOM> main`, puis coller dans Vercel ;
   - après la première publication, ajouter l'adresse Vercel dans les domaines de Neon Auth de `main`.
5. Ordinateur : `npm run db:migrate -- main`, une fois les tests sur `dev` réussis.

## 10. Vérifications et tests

- `npm run build`, `npm run lint` et `npm run test` passent.
- **Tests unitaires** (Vitest) :
  - middleware d'authentification avec une clé EdDSA générée pour le test : jeton valide, expiré, mauvaise signature, mauvais émetteur, en-tête absent ;
  - validation des variables ;
  - `apiFetch` et ses messages d'erreur ;
  - `/api/account/exists` : adresse valide ou non, nettoyage (espaces, majuscules), limite de 10 vérifications puis code 429.
- **Test d'isolation RLS** (`npm run test:rls`), sur la branche `dev` uniquement :
  - le propriétaire crée deux espaces et deux profils fictifs ;
  - avec `iwadu_app`, l'utilisateur A ne voit ni les tâches, ni les catégories, ni les profils de B ;
  - A ne peut pas écrire dans l'espace de B, ni se donner `is_super_admin` ;
  - `admin_stats` est vide pour A et remplie pour un super-admin ;
  - tout est supprimé à la fin.

  Le test est ignoré si les variables de `dev` sont absentes.
- **Navigateur** (Playwright, 360 et 1280 px) :
  - les pages `/connexion` et `/inscription`, en clair et en sombre ;
  - le renvoi vers `/connexion` sans session ;
  - « Se connecter » avec une adresse sans compte : le message et le lien vers `/inscription` ;
  - le message après la demande de lien.
- **Steph** : le test de la section 1, sur son téléphone, avec l'adresse Vercel. Créer le compte avec une adresse (Gmail ou adresse d'entreprise), se déconnecter, puis se reconnecter. Essayer aussi « Se connecter » avec une adresse sans compte.
