# Plan — Création de compte enrichie

Spec : `docs/superpowers/specs/2026-12-02-inscription-enrichie-design.md`. Branche `inscription-enrichie`. TDD : test en échec d'abord, puis code, puis commit « Création de compte enrichie : … ».

## Constats sur le code actuel

- Aucun code de secteur n'existe (`sector_templates` n'a pas encore de données de départ, `labels.ts` n'a que quadrants et statuts) : on prend les codes de la spec.
- `/api/me` **ne crée pas** de profil aujourd'hui (`getProfile` ne fait que lire). Plus petit changement fidèle à la spec : si le profil n'existe pas, `getProfile` appelle `claim_pending_signup()` dans la même transaction ; s'il y a une ligne, il crée le profil (`full_name`, `phone`, `sector`) ; sinon il renvoie `null` comme aujourd'hui.
- `ALTER DEFAULT PRIVILEGES` (0001) donne SELECT/INSERT/UPDATE/DELETE à `iwadu_app` sur toute nouvelle table : la migration doit faire `REVOKE ALL ON public.pending_signups FROM iwadu_app`.
- Les tests `schema.test.ts` et `tests/rls` vérifient « 18 tables, `team_id` et `id` uuid partout, au moins une politique » : `pending_signups` y devient une exception assumée (table technique, pas une table métier, aucune politique voulue).
- Téléphone : la spec dit « on retire un éventuel 0 de tête » mais donne l'exemple `+24106123456` (Gabon, où le 0 fait partie du numéro international). On garde le 0 pour les pays où il est conservé à l'international (GA, CI, CG, BJ, IT, SM, VA), drapeau `keepLeadingZero` dans `countries.ts`.

## Tâches

### 1. Secteurs — `src/lib/sectors.ts` (+ test)
- `SECTOR_CODES` (tuple des 16 codes), `type SectorCode`, `SECTOR_LABELS: Record<SectorCode, string>`, `isSectorCode(v)`, `sortedSectors(): { code, label }[]` (ordre alphabétique français, « Autre » en dernier), `sectorLabel(code | null)`.
- Tests : tri, « Autre » dernier, 16 codes, libellés exacts.

### 2. Pays, téléphone, drapeaux — `src/lib/countries.ts`, `src/lib/phone.ts` (+ tests), `public/flags/`
- `COUNTRIES: { iso, dial, keepLeadingZero? }[]`, `countryName(iso)` (`Intl.DisplayNames('fr', { type: 'region' })`), `findCountry(iso)`, `sortedCountries()`, `foldText(s)`, `searchCountries(list, query)` (nom sans accents ni casse, indicatif avec ou sans « + »), `defaultCountryIso(languages)` (région explicite de la première langue connue, sinon `FR`).
- `normalizePhone(iso, raw): { ok: true, e164 } | { ok: false, reason: 'missing' | 'invalid' }` ; `formatPhone(e164)` → `+241 06 12 34 56`.
- Drapeaux : `npm install --no-save flag-icons`, copie des SVG 4x3 des pays de la liste vers `public/flags/<iso>.svg`, `public/flags/LICENSE.txt`, puis désinstallation.
- Tests : Gabon / France / Côte d'Ivoire / États-Unis, 0 de tête, séparateurs, 4 et 14 chiffres, total E.164 > 15, recherche « cote d'ivoire » → CI, « +241 » → GA, langue `fr-GA` → GA, `en` → FR.

### 3. Validation du formulaire — `src/lib/signup.ts`, `src/lib/messages.ts` (+ test)
- `SignupRequestSchema` (Zod, chaînes bornées), `type SignupInput = { firstName, lastName, email, country, phone, sector }`, `type PendingSignup = { email, firstName, lastName, phone (E.164), sector }`.
- `validateSignup(input): { ok: true, data: PendingSignup } | { ok: false, errors: Partial<Record<SignupField, string>> }` avec les messages exacts de la spec ; prénom et nom 1–60 caractères après `trim`.
- Tests : chaque erreur, nettoyage (e-mail en minuscules, E.164), limites 60/61.

### 4. Base — `src/db/schema.ts`, `drizzle/0002_pending_signups.sql` (+ tests)
- Table `pending_signups` (`email` PK, `first_name`, `last_name`, `phone`, `sector`, `created_at`) avec contrôles (`email = lower(email)`, longueurs 1–60, téléphone `^\+[1-9][0-9]{4,14}$`, secteur dans la liste).
- Ajout manuel dans la migration générée : RLS activée sans politique, `REVOKE ALL … FROM iwadu_app`, fonctions `save_pending_signup(text×5)` et `claim_pending_signup()` en `SECURITY DEFINER` avec `search_path` figé, `REVOKE EXECUTE … FROM PUBLIC`, `GRANT EXECUTE … TO iwadu_app`.
- Tests : `schema.test.ts` (19 tables, exception `pending_signups`), `security-migration.test.ts` (nouvelle migration : search_path, aucune politique, droits retirés).
- `npm run db:migrate -- dev`, puis `tests/rls` : pas d'accès direct, `claim` ne rend que la ligne de l'e-mail du jeton, ligne de plus de 24 h ignorée, `save` remplace la ligne, `getProfile` crée le profil depuis la ligne en attente.

### 5. API — `src/server/db.ts`, `src/server/app.ts`, `src/server/index.ts`, `src/lib/api-schemas.ts` (+ tests)
- `SavePendingSignup = (signup: PendingSignup) => Promise<void>` ; `Profile` gagne `phone`, `sector` ; `profileFromPending(row)` pur.
- `POST /api/signup/pending` : `no-store`, limiteur `signupLimiter` (10 essais / 10 min / IP, même schéma que `/account/exists`), Zod + `validateSignup` → 400 (premier message), compte existant → 409 `MESSAGES.accountExists`, sinon enregistre → `{ ok: true }`.
- `MeSchema.profile` gagne `phone`, `sector`.
- Tests : succès (valeurs nettoyées transmises), champ invalide, corps illisible, compte existant, limite d'essais, `profileFromPending`.

### 6. Écran « Créer un compte » — `src/features/auth/`
- `auth-actions.ts` : `savePendingSignup(input)`.
- `MailSentNotice.tsx` (écran « Regarde ta boîte mail » extrait, partagé) ; `MagicLinkForm.tsx` ne garde que la connexion (comportement inchangé) ; `LoginPage.tsx` adapté.
- `CountryPicker.tsx` : bouton drapeau + indicatif → `<dialog>` en verre, case « Rechercher un pays » (`role="combobox"`, `aria-activedescendant`), liste `role="listbox"`, flèches / Entrée / Échap, focus rendu au bouton.
- `SignupForm.tsx` : Prénom · Nom · E-mail · Téléphone · Secteur (`<select>`) · « Créer mon compte » ; erreurs sous chaque champ (`aria-invalid`, `aria-describedby`) ; appelle `/api/signup/pending` puis le lien magique avec le prénom.

### 7. Profil — `src/features/profile/ProfilePage.tsx`
- Nom complet, e-mail, téléphone lisible, secteur (libellé), « Non renseigné » si vide.

### 8. Vérification finale
- `npm run build`, `npm run lint`, `npm run test`, `npm run test:rls` ; relecture du diff contre la spec ; rapport `.superpowers/sdd/inscription-report.md`.
