# Étape 1B — Base et connexion : plan de mise en œuvre

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Créer un compte (prénom et e-mail) ou se connecter par lien magique, arriver sur « Ma journée », se déconnecter, avec une base Neon protégée par RLS et une API Hono indépendante de l'hébergeur.

**Architecture:** Toute l'API est une application Hono dans `src/server/` (sans rien de propre à Vercel). `api/index.ts` la branche sur Vercel, et un petit plugin Vite la sert dans `npm run dev`. Le navigateur passe par `/api/auth/*` (relais officiel `@neon/auth/server`) pour que les cookies de session appartiennent à l'adresse de l'app (Safari). L'API vérifie le jeton EdDSA avec `jose` et lit la base avec le rôle limité `iwadu_app`, dans une transaction qui pose `app.user_id` et `app.user_email`.

**Tech Stack:** React 18, TypeScript 6 strict, Vite 8, Hono 4, Drizzle ORM et Drizzle Kit, `@neondatabase/serverless` (Pool en WebSocket), `@neon/auth` 0.8.2, `jose`, Zod 4, Vitest 5, `tsx`.

**Spec :** `docs/superpowers/specs/2026-12-02-etape-1b-base-et-connexion-design.md`.

## Global Constraints

- Lire `CLAUDE.md` avant de commencer : ses règles s'appliquent à toutes les tâches. Racine du projet : `d:\APPLICATION\Projet perso\iwadu-focus`. Shell : Git Bash sous Windows. Python n'est pas installé : utiliser Node pour les petits scripts.
- Node ≥ 22 (`"engines": { "node": ">=22" }`). Le Pool Neon utilise le `WebSocket` intégré à Node 22.
- Interface, messages et textes en français. Code, noms de variables et de tables en anglais.
- **Secrets.** Aucune valeur de `.dev.vars` n'est jamais affichée, commitée, copiée dans un document ou dans un message d'erreur. `.dev.vars` est ignoré par git. Le code serveur n'utilise jamais l'adresse `neondb_owner` : seul `scripts/` et `tests/rls/` la lisent. Le navigateur ne parle jamais à la base.
- **Imports du code serveur.** Tout fichier exécuté par Vercel (`api/`, `src/server/`, `src/db/`, et les fichiers de `src/lib/` qu'ils importent) écrit ses imports relatifs avec l'extension `.js` (exemple : `import { MESSAGES } from '../lib/messages.js'`). Les fichiers du navigateur gardent les imports sans extension.
- `@neon/auth` est installé en version exacte `0.8.2` (bêta), sans `^`.
- Nouvelles dépendances autorisées, et seulement celles-ci : `drizzle-orm`, `@neondatabase/serverless`, `hono`, `jose`, `zod`, `@neon/auth` ; en développement : `drizzle-kit`, `tsx`, `@hono/node-server` (pour le serveur Vite uniquement).
- Messages français exacts : ceux de `src/lib/messages.ts` (tâche 1). Aucune autre formulation pour ces cas.
- Erreurs de l'API : toujours `{ "error": "<message français>" }` avec le bon code HTTP, jamais de pile d'appels ni de texte SQL.
- Interface : zones tactiles ≥ 44 px (`min-h-11`), champs en 16 px (`text-base`), `:focus-visible` visible (ne jamais retirer l'`outline`), une seule action principale par écran (bouton vert fort), 3 tailles de texte au plus par écran. Erreurs : boîte `bg-danger text-white`. Jamais de texte jaune `#FFC21A` sur fond clair. Pas de nouvelle couleur en dur : utiliser les classes existantes (`text-fg`, `text-fg-muted`, `bg-success-strong`, `bg-danger`, `glass`, `glass-flat`).
- Tests : Vitest en environnement `node` pour la logique. `npm run build`, `npm run lint` et `npm run test` passent à la fin de chaque tâche.
- Commits : message en français `Étape 1B : <résumé>`, terminé par une ligne vide puis `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`. Travailler sur la branche `etape-1b`. **Ne pas pousser** sur GitHub.

---

## Carte des fichiers

| Fichier | Rôle | Tâche |
|---|---|---|
| `package.json`, `tsconfig.json`, `eslint.config.js`, `vitest.config.ts`, `.dev.vars.example` | Dépendances, scripts, configuration | 1 |
| `src/lib/messages.ts` | Tous les messages français partagés par l'API et le navigateur | 1 |
| `src/lib/email.ts` (+ test) | `normalizeEmail`, `normalizeName` | 1 |
| `src/lib/types.ts` | Ajout de `ROLES` et `TASK_SOURCES` | 1 |
| `src/db/schema.ts` (+ test), `drizzle.config.ts`, `drizzle/0000_schema.sql` | Tables Drizzle et première migration | 2 |
| `drizzle/0001_security.sql` (+ test statique) | Rôle `iwadu_app`, droits, fonctions, RLS, `admin_stats`, `account_exists` | 3 |
| `scripts/env-file.ts` (+ test), `scripts/secrets.ts`, `scripts/db.ts` | Secrets locaux, presse-papiers, migrations | 4 |
| `src/server/errors.ts`, `src/server/env.ts`, `src/server/auth.ts`, `src/server/rate-limit.ts` (+ tests) | Briques serveur pures | 5 |
| `src/server/db.ts`, `src/server/auth-proxy.ts`, `src/server/app.ts`, `src/server/index.ts` (+ tests) | Application Hono et branchements | 6 |
| `vite.config.ts`, `api/index.ts`, `vercel.json` | Service de l'API en local et sur Vercel | 7 |
| `src/lib/api.ts` (+ test), `src/lib/api-schemas.ts`, `src/lib/auth-client.ts`, `src/features/auth/auth-actions.ts` | Appels réseau du navigateur | 8 |
| `src/features/auth/*.tsx`, `src/app/RequireAuth.tsx`, `src/app/router.tsx`, `src/features/profile/ProfilePage.tsx` | Pages, protection, déconnexion | 9 |
| `vitest.rls.config.ts`, `tests/rls/isolation.test.ts` | Test d'isolation sur la branche `dev` | 10 |

Les tâches 1 à 9 ne demandent aucune base de données. La tâche 10 attend le point d'étape Steph (Neon configuré).

---

### Task 1: Fondations (dépendances, configuration, messages, e-mail)

**Files:**
- Modify: `package.json`, `tsconfig.json`, `eslint.config.js`, `vitest.config.ts`, `src/lib/types.ts`
- Create: `.dev.vars.example`, `src/lib/messages.ts`, `src/lib/email.ts`, `src/lib/email.test.ts`

**Interfaces:**
- Produces: `MESSAGES` (objet de chaînes, clés ci-dessous) ; `normalizeEmail(raw: string): string | null` ; `normalizeName(raw: string): string | null` ; `ROLES = ['manager', 'member'] as const` ; `TASK_SOURCES = ['manual', 'voice', 'meeting_report', 'email'] as const`.

- [ ] **Step 1: Installer les dépendances**

```bash
npm install drizzle-orm @neondatabase/serverless hono jose zod
npm install --save-exact @neon/auth@0.8.2
npm install -D drizzle-kit tsx @hono/node-server
```

Vérifier dans `package.json` que `@neon/auth` vaut exactement `"0.8.2"`.

- [ ] **Step 2: Scripts et moteur Node dans `package.json`**

Remplacer `"engines"` et `"scripts"` par :

```json
  "engines": {
    "node": ">=22"
  },
  "scripts": {
    "dev": "vite --host",
    "build": "tsc --noEmit && vite build",
    "preview": "vite preview --host",
    "lint": "eslint .",
    "test": "vitest run",
    "test:rls": "vitest run --config vitest.rls.config.ts",
    "db:generate": "drizzle-kit generate",
    "db:migrate": "tsx scripts/db.ts",
    "secrets:init": "tsx scripts/secrets.ts init",
    "secret:copy": "tsx scripts/secrets.ts copy"
  },
```

- [ ] **Step 3: `tsconfig.json`, ESLint, Vitest**

Dans `tsconfig.json`, remplacer la ligne `"include"` par :

```json
  "include": ["src", "api", "scripts", "tests", "vite.config.ts", "vitest.config.ts", "vitest.rls.config.ts", "drizzle.config.ts"]
```

Dans `eslint.config.js`, ajouter ce bloc à la fin de `tseslint.config(...)`, après le bloc existant :

```js
  {
    files: ['api/**/*.ts', 'scripts/**/*.ts', 'src/server/**/*.ts', 'src/db/**/*.ts', 'tests/**/*.ts', '*.config.ts'],
    languageOptions: { globals: globals.node },
  },
```

Remplacer `vitest.config.ts` par :

```ts
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['src/**/*.test.ts', 'scripts/**/*.test.ts'],
    environment: 'node',
  },
});
```

- [ ] **Step 4: Créer `.dev.vars.example`**

```
# Copie ce fichier en .dev.vars (jamais commité), puis remplis les 3 premières valeurs.
# Adresse de connexion de la branche dev, rôle neondb_owner (console Neon > Connect)
DATABASE_URL_DEV_OWNER=
# Adresse de connexion de la branche main, rôle neondb_owner
DATABASE_URL_MAIN_OWNER=
# Adresse Neon Auth de la branche dev (console Neon > Auth > Configuration)
NEON_AUTH_URL=
# Les 3 valeurs suivantes sont créées par « npm run secrets:init ».
IWADU_APP_PASSWORD=
NEON_AUTH_COOKIE_SECRET=
DATABASE_URL_APP=
```

- [ ] **Step 5: Créer `src/lib/messages.ts`**

```ts
// Messages affichés à l'utilisateur, partagés par l'API et le navigateur.
export const MESSAGES = {
  sessionExpired: 'Ta session a expiré. Reconnecte-toi.',
  unavailable: 'Le service est momentanément indisponible. Réessaie dans un instant.',
  offline: 'Pas de connexion internet. Vérifie ton réseau puis réessaie.',
  unexpected: 'Une erreur est survenue. Réessaie.',
  notFound: 'Adresse inconnue.',
  linkInvalid: "Ce lien n'est plus valable. Demande un nouveau lien.",
  invalidEmail: "Cette adresse e-mail n'est pas valide.",
  missingName: 'Indique ton prénom.',
  tooManyAttempts: "Trop d'essais. Réessaie dans quelques minutes.",
  noAccount: "Aucun compte avec cette adresse. Crée d'abord ton compte.",
  accountExists: 'Un compte existe déjà avec cette adresse. Connecte-toi.',
  sendFailed: "Le lien n'a pas pu être envoyé. Réessaie.",
} as const;
```

- [ ] **Step 6: Ajouter les listes dans `src/lib/types.ts`**

Ajouter à la fin du fichier :

```ts
export const ROLES = ['manager', 'member'] as const;
export type Role = (typeof ROLES)[number];

export const TASK_SOURCES = ['manual', 'voice', 'meeting_report', 'email'] as const;
export type TaskSource = (typeof TASK_SOURCES)[number];
```

- [ ] **Step 7: Écrire le test qui échoue, `src/lib/email.test.ts`**

```ts
import { describe, expect, it } from 'vitest';
import { normalizeEmail, normalizeName } from './email';

describe('normalizeEmail', () => {
  it('accepte une adresse Gmail', () => {
    expect(normalizeEmail('awa.ndong@gmail.com')).toBe('awa.ndong@gmail.com');
  });
  it("accepte une adresse d'entreprise et la nettoie", () => {
    expect(normalizeEmail('  Awa.Ndong@Iwadu-Groupe.GA ')).toBe('awa.ndong@iwadu-groupe.ga');
  });
  it('accepte une adresse avec un +', () => {
    expect(normalizeEmail('awa+focus@gmail.com')).toBe('awa+focus@gmail.com');
  });
  it('refuse les adresses mal écrites', () => {
    expect(normalizeEmail('')).toBeNull();
    expect(normalizeEmail('awa@')).toBeNull();
    expect(normalizeEmail('awa ndong@gmail.com')).toBeNull();
    expect(normalizeEmail('awa.gmail.com')).toBeNull();
  });
});

describe('normalizeName', () => {
  it('retire les espaces en trop', () => {
    expect(normalizeName('  Awa   Marie ')).toBe('Awa Marie');
  });
  it('refuse un prénom vide', () => {
    expect(normalizeName('   ')).toBeNull();
  });
  it('refuse un prénom de plus de 80 caractères', () => {
    expect(normalizeName('a'.repeat(81))).toBeNull();
    expect(normalizeName('a'.repeat(80))).toBe('a'.repeat(80));
  });
});
```

- [ ] **Step 8: Lancer le test pour le voir échouer**

Run: `npx vitest run src/lib/email.test.ts`
Expected: FAIL (`Failed to resolve import "./email"`).

- [ ] **Step 9: Écrire `src/lib/email.ts`**

```ts
import { z } from 'zod';

const EmailSchema = z.email();

// Nettoie une adresse saisie (espaces, majuscules). Renvoie null si elle n'est pas valide.
export function normalizeEmail(raw: string): string | null {
  const email = raw.trim().toLowerCase();
  return EmailSchema.safeParse(email).success ? email : null;
}

// Nettoie un prénom saisi. Renvoie null s'il est vide ou trop long.
export function normalizeName(raw: string): string | null {
  const name = raw.trim().replace(/\s+/g, ' ');
  return name.length > 0 && name.length <= 80 ? name : null;
}
```

- [ ] **Step 10: Vérifier**

Run: `npx vitest run src/lib/email.test.ts` → PASS (7 tests).
Run: `npm run build && npm run lint && npm run test` → tout passe.

- [ ] **Step 11: Commit**

```bash
git add package.json package-lock.json tsconfig.json eslint.config.js vitest.config.ts .dev.vars.example src/lib/messages.ts src/lib/email.ts src/lib/email.test.ts src/lib/types.ts
git commit -m "Étape 1B : dépendances, messages et validation des e-mails

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 2: Schéma Drizzle et première migration

**Files:**
- Create: `src/db/schema.ts`, `src/db/schema.test.ts`, `drizzle.config.ts`, `drizzle/0000_schema.sql` (généré), `drizzle/meta/*` (généré)

**Interfaces:**
- Consumes: `QUADRANTS`, `TASK_STATUSES`, `ROLES`, `TASK_SOURCES` de `src/lib/types.ts`.
- Produces: tables Drizzle exportées `teams`, `profiles`, `sectorTemplates`, `categories`, `memberSkills`, `clients`, `services`, `tasks`, `taskEvents`, `aiUsage`, `feedback`, `invitations`, `calendarConnections`, `calendarEvents`, `meetingReports`, `arbitrations`, `dailyBriefs`, `monthlyReports`. Colonnes utilisées plus tard : `profiles.id`, `profiles.userId`, `profiles.teamId`, `profiles.role`, `profiles.fullName`, `profiles.onboardedAt`.

- [ ] **Step 1: Écrire le test qui échoue, `src/db/schema.test.ts`**

```ts
import { is } from 'drizzle-orm';
import { PgTable, getTableConfig } from 'drizzle-orm/pg-core';
import { describe, expect, it } from 'vitest';
import * as schema from './schema';

const tables = Object.values(schema).filter((value): value is PgTable => is(value, PgTable));
const configs = tables.map((table) => getTableConfig(table));
const byName = new Map(configs.map((config) => [config.name, config]));

const EXPECTED_TABLES = [
  'teams', 'profiles', 'sector_templates', 'categories', 'member_skills', 'clients', 'services',
  'tasks', 'task_events', 'ai_usage', 'feedback', 'invitations',
  'calendar_connections', 'calendar_events', 'meeting_reports', 'arbitrations', 'daily_briefs', 'monthly_reports',
];

describe('schéma de la base', () => {
  it('contient exactement les 18 tables prévues', () => {
    expect([...byName.keys()].sort()).toEqual([...EXPECTED_TABLES].sort());
  });

  it('met team_id sur chaque table métier', () => {
    for (const config of configs) {
      if (config.name === 'teams' || config.name === 'sector_templates') continue;
      expect(config.columns.map((column) => column.name), config.name).toContain('team_id');
    }
  });

  it('identifie les lignes par un uuid généré', () => {
    for (const config of configs) {
      if (config.name === 'member_skills') continue;
      const id = config.columns.find((column) => column.name === 'id');
      expect(id?.getSQLType(), config.name).toBe('uuid');
      expect(id?.hasDefault, config.name).toBe(true);
    }
  });

  it('limite quadrant, statut, source et rôle aux valeurs connues', () => {
    expect(byName.get('tasks')?.checks.map((check) => check.name).sort()).toEqual(
      ['tasks_price_fcfa_check', 'tasks_quadrant_check', 'tasks_source_check', 'tasks_status_check'],
    );
    expect(byName.get('profiles')?.checks.map((check) => check.name)).toEqual(['profiles_role_check']);
    expect(byName.get('invitations')?.checks.map((check) => check.name)).toEqual(['invitations_role_check']);
  });

  it('garde les valeurs par défaut du cahier des charges', () => {
    const teams = byName.get('teams');
    const profiles = byName.get('profiles');
    const defaultOf = (columns: { name: string; default: unknown }[] | undefined, name: string) =>
      columns?.find((column) => column.name === name)?.default;
    expect(defaultOf(teams?.columns, 'timezone')).toBe('Africa/Libreville');
    expect(defaultOf(teams?.columns, 'currency')).toBe('XAF');
    expect(defaultOf(profiles?.columns, 'work_minutes_per_day')).toBe(480);
    expect(defaultOf(profiles?.columns, 'buffer_minutes_per_day')).toBe(120);
    expect(defaultOf(profiles?.columns, 'is_super_admin')).toBe(false);
  });
});
```

- [ ] **Step 2: Lancer le test pour le voir échouer**

Run: `npx vitest run src/db/schema.test.ts`
Expected: FAIL (`Failed to resolve import "./schema"`).

- [ ] **Step 3: Écrire `src/db/schema.ts`**

```ts
import { sql, type SQL } from 'drizzle-orm';
import {
  boolean,
  check,
  index,
  integer,
  jsonb,
  numeric,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uuid,
  type AnyPgColumn,
  type PgColumn,
} from 'drizzle-orm/pg-core';
import { QUADRANTS, ROLES, TASK_SOURCES, TASK_STATUSES } from '../lib/types.js';

// Tables de la section 6 du PRD. Les droits et la RLS sont dans drizzle/0001_security.sql.

const id = () => uuid('id').primaryKey().defaultRandom();
const timestampTz = (name: string) => timestamp(name, { withTimezone: true });
const createdAt = () => timestampTz('created_at').notNull().defaultNow();
const teamRef = () => uuid('team_id').notNull().references(() => teams.id, { onDelete: 'cascade' });

function oneOf(column: PgColumn, values: readonly string[]): SQL {
  return sql`${column} in (${sql.raw(values.map((value) => `'${value}'`).join(', '))})`;
}

export const teams = pgTable('teams', {
  id: id(),
  name: text('name').notNull(),
  timezone: text('timezone').notNull().default('Africa/Libreville'),
  currency: text('currency').notNull().default('XAF'),
  valueModuleOn: boolean('value_module_on').notNull().default(false),
  createdAt: createdAt(),
});

export const profiles = pgTable(
  'profiles',
  {
    id: id(),
    // Identifiant Neon Auth (claim `sub` du jeton). Pas de clé étrangère vers le schéma géré neon_auth.
    userId: text('user_id').notNull().unique(),
    teamId: uuid('team_id').references(() => teams.id, { onDelete: 'set null' }),
    role: text('role').notNull().default('member'),
    fullName: text('full_name'),
    phone: text('phone'),
    jobTitle: text('job_title'),
    sector: text('sector'),
    worksWithTeam: boolean('works_with_team').notNull().default(false),
    workMinutesPerDay: integer('work_minutes_per_day').notNull().default(480),
    bufferMinutesPerDay: integer('buffer_minutes_per_day').notNull().default(120),
    quickMode: boolean('quick_mode').notNull().default(false),
    isSuperAdmin: boolean('is_super_admin').notNull().default(false),
    onboardedAt: timestampTz('onboarded_at'),
    createdAt: createdAt(),
  },
  (table) => [check('profiles_role_check', oneOf(table.role, ROLES)), index('profiles_team_id_idx').on(table.teamId)],
);

export const sectorTemplates = pgTable('sector_templates', {
  id: id(),
  sector: text('sector').notNull(),
  jobTitle: text('job_title'),
  categories: jsonb('categories').notNull().default(sql`'[]'::jsonb`),
  vocabulary: jsonb('vocabulary').notNull().default(sql`'{}'::jsonb`),
  valueModuleOn: boolean('value_module_on').notNull().default(false),
});

export const categories = pgTable(
  'categories',
  {
    id: id(),
    teamId: teamRef(),
    name: text('name').notNull(),
    color: text('color').notNull(),
    archived: boolean('archived').notNull().default(false),
    createdAt: createdAt(),
  },
  (table) => [index('categories_team_id_idx').on(table.teamId)],
);

export const memberSkills = pgTable(
  'member_skills',
  {
    profileId: uuid('profile_id').notNull().references(() => profiles.id, { onDelete: 'cascade' }),
    categoryId: uuid('category_id').notNull().references(() => categories.id, { onDelete: 'cascade' }),
    teamId: teamRef(),
  },
  (table) => [primaryKey({ columns: [table.profileId, table.categoryId] })],
);

export const clients = pgTable(
  'clients',
  {
    id: id(),
    teamId: teamRef(),
    name: text('name').notNull(),
    contact: text('contact'),
    createdAt: createdAt(),
  },
  (table) => [index('clients_team_id_idx').on(table.teamId)],
);

export const services = pgTable(
  'services',
  {
    id: id(),
    teamId: teamRef(),
    name: text('name').notNull(),
    categoryId: uuid('category_id').references(() => categories.id, { onDelete: 'set null' }),
    defaultPriceFcfa: integer('default_price_fcfa'),
    defaultMinutes: integer('default_minutes'),
    createdAt: createdAt(),
  },
  (table) => [index('services_team_id_idx').on(table.teamId)],
);

export const tasks = pgTable(
  'tasks',
  {
    id: id(),
    teamId: teamRef(),
    parentTaskId: uuid('parent_task_id').references((): AnyPgColumn => tasks.id, { onDelete: 'cascade' }),
    title: text('title').notNull(),
    description: text('description'),
    categoryId: uuid('category_id').references(() => categories.id, { onDelete: 'set null' }),
    clientId: uuid('client_id').references(() => clients.id, { onDelete: 'set null' }),
    serviceId: uuid('service_id').references(() => services.id, { onDelete: 'set null' }),
    priceFcfa: integer('price_fcfa'),
    urgent: boolean('urgent').notNull().default(false),
    important: boolean('important').notNull().default(false),
    quadrant: text('quadrant').notNull(),
    priorityAnswers: jsonb('priority_answers'),
    priorityReason: text('priority_reason'),
    priorityOverridden: boolean('priority_overridden').notNull().default(false),
    status: text('status').notNull().default('todo'),
    createdBy: uuid('created_by').notNull().references(() => profiles.id),
    assigneeId: uuid('assignee_id').references(() => profiles.id, { onDelete: 'set null' }),
    delegateSuggested: boolean('delegate_suggested').notNull().default(false),
    dueAt: timestampTz('due_at'),
    proposedDeliveryAt: timestampTz('proposed_delivery_at'),
    estimatedMinutes: integer('estimated_minutes'),
    startedAt: timestampTz('started_at'),
    completedAt: timestampTz('completed_at'),
    validatedAt: timestampTz('validated_at'),
    validatedBy: uuid('validated_by').references(() => profiles.id, { onDelete: 'set null' }),
    source: text('source').notNull().default('manual'),
    createdAt: createdAt(),
    updatedAt: timestampTz('updated_at').notNull().defaultNow().$onUpdate(() => new Date()),
  },
  (table) => [
    check('tasks_quadrant_check', oneOf(table.quadrant, QUADRANTS)),
    check('tasks_status_check', oneOf(table.status, TASK_STATUSES)),
    check('tasks_source_check', oneOf(table.source, TASK_SOURCES)),
    check('tasks_price_fcfa_check', sql`${table.priceFcfa} is null or ${table.priceFcfa} >= 0`),
    index('tasks_team_id_idx').on(table.teamId),
    index('tasks_assignee_id_idx').on(table.assigneeId),
  ],
);

export const taskEvents = pgTable(
  'task_events',
  {
    id: id(),
    taskId: uuid('task_id').notNull().references(() => tasks.id, { onDelete: 'cascade' }),
    teamId: teamRef(),
    type: text('type').notNull(),
    payload: jsonb('payload').notNull().default(sql`'{}'::jsonb`),
    actorId: uuid('actor_id').references(() => profiles.id, { onDelete: 'set null' }),
    createdAt: createdAt(),
  },
  (table) => [index('task_events_task_id_idx').on(table.taskId)],
);

export const aiUsage = pgTable(
  'ai_usage',
  {
    id: id(),
    profileId: uuid('profile_id').notNull().references(() => profiles.id, { onDelete: 'cascade' }),
    teamId: uuid('team_id').references(() => teams.id, { onDelete: 'set null' }),
    feature: text('feature').notNull(),
    model: text('model').notNull(),
    inputTokens: integer('input_tokens').notNull().default(0),
    outputTokens: integer('output_tokens').notNull().default(0),
    audioSeconds: integer('audio_seconds').notNull().default(0),
    costUsd: numeric('cost_usd', { precision: 10, scale: 6 }).notNull().default('0'),
    createdAt: createdAt(),
  },
  (table) => [index('ai_usage_profile_id_created_at_idx').on(table.profileId, table.createdAt)],
);

export const feedback = pgTable('feedback', {
  id: id(),
  profileId: uuid('profile_id').notNull().references(() => profiles.id, { onDelete: 'cascade' }),
  teamId: uuid('team_id').references(() => teams.id, { onDelete: 'set null' }),
  route: text('route').notNull(),
  message: text('message').notNull(),
  createdAt: createdAt(),
});

export const invitations = pgTable(
  'invitations',
  {
    id: id(),
    email: text('email').notNull(),
    teamId: teamRef(),
    role: text('role').notNull().default('member'),
    invitedBy: uuid('invited_by').references(() => profiles.id, { onDelete: 'set null' }),
    acceptedAt: timestampTz('accepted_at'),
    createdAt: createdAt(),
  },
  (table) => [check('invitations_role_check', oneOf(table.role, ROLES))],
);

// Tables créées vides pour la suite (structure seulement).
const futureTable = (name: string) => pgTable(name, { id: id(), teamId: teamRef(), createdAt: createdAt() });

export const calendarConnections = futureTable('calendar_connections');
export const calendarEvents = futureTable('calendar_events');
export const meetingReports = futureTable('meeting_reports');
export const arbitrations = futureTable('arbitrations');
export const dailyBriefs = futureTable('daily_briefs');
export const monthlyReports = futureTable('monthly_reports');
```

- [ ] **Step 4: Vérifier le test**

Run: `npx vitest run src/db/schema.test.ts` → PASS (5 tests).

- [ ] **Step 5: Créer `drizzle.config.ts`**

```ts
import { defineConfig } from 'drizzle-kit';

// Drizzle Kit ne fait que générer les fichiers SQL : il n'a pas besoin d'adresse de base.
// Les migrations sont appliquées par scripts/db.ts.
export default defineConfig({
  dialect: 'postgresql',
  schema: './src/db/schema.ts',
  out: './drizzle',
});
```

- [ ] **Step 6: Générer la migration**

Run: `npx drizzle-kit generate --name=schema`
Expected: création de `drizzle/0000_schema.sql`, `drizzle/meta/_journal.json`, `drizzle/meta/0000_snapshot.json`. Ouvrir `drizzle/0000_schema.sql` et vérifier : 18 `CREATE TABLE`, les 6 contraintes `CHECK`, `DEFAULT 'Africa/Libreville'`, `DEFAULT gen_random_uuid()`.

Si Drizzle Kit ne trouve pas `../lib/types.js` (import avec `.js`), lancer à la place : `npx tsx node_modules/drizzle-kit/bin.cjs generate --name=schema`, et noter ce changement dans le rapport (le script `db:generate` du `package.json` doit alors utiliser cette commande).

- [ ] **Step 7: Vérifier et commit**

Run: `npm run build && npm run lint && npm run test` → tout passe.

```bash
git add src/db/schema.ts src/db/schema.test.ts drizzle.config.ts drizzle
git commit -m "Étape 1B : schéma Drizzle et première migration

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 3: Migration de sécurité (rôle, fonctions, RLS, admin_stats)

**Files:**
- Create: `drizzle/0001_security.sql` (créé vide par Drizzle Kit, puis rempli), `src/db/security-migration.test.ts`

**Interfaces:**
- Consumes: les 18 tables de la tâche 2.
- Produces (SQL) : rôle `iwadu_app` ; fonctions `public.current_user_id()`, `public.current_user_email()`, `public.current_profile_id()`, `public.is_team_member(uuid)`, `public.is_team_manager(uuid)`, `public.is_super_admin()`, `public.account_exists(text)` ; vue `public.admin_stats` (colonnes `profile_id`, `team_id`, `job_title`, `sector`, `tasks_todo`, `tasks_in_progress`, `tasks_in_review`, `tasks_done`, `ai_calls`, `ai_cost_usd`).

- [ ] **Step 1: Écrire le test statique qui échoue, `src/db/security-migration.test.ts`**

```ts
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const sqlText = readFileSync('drizzle/0001_security.sql', 'utf8');
const viewText = sqlText.slice(sqlText.indexOf('CREATE VIEW public.admin_stats'));

describe('migration de sécurité', () => {
  it("crée iwadu_app sans droit de contourner la RLS", () => {
    expect(sqlText).toContain('CREATE ROLE iwadu_app LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOBYPASSRLS');
  });
  it("ne force pas la RLS (la vue admin_stats en a besoin)", () => {
    expect(sqlText).not.toMatch(/FORCE ROW LEVEL SECURITY/i);
  });
  it('fixe le search_path de chaque fonction SECURITY DEFINER', () => {
    const definers = sqlText.split('CREATE FUNCTION').slice(1).filter((block) => block.includes('SECURITY DEFINER'));
    expect(definers.length).toBe(5);
    for (const block of definers) expect(block).toContain('SET search_path = pg_catalog, pg_temp');
  });
  it('ne montre jamais le contenu des tâches dans admin_stats', () => {
    expect(viewText.length).toBeGreaterThan(0);
    expect(viewText).not.toMatch(/\btitle\b|\bdescription\b/);
    expect(viewText).toContain('WHERE public.is_super_admin()');
  });
});
```

- [ ] **Step 2: Créer le fichier de migration vide**

Run: `npx drizzle-kit generate --custom --name=security` (ou la commande `tsx` de la tâche 2 si elle a été nécessaire).
Expected: `drizzle/0001_security.sql` vide, et une entrée `0001_security` dans `drizzle/meta/_journal.json`.

Run: `npx vitest run src/db/security-migration.test.ts` → FAIL (le texte attendu manque).

- [ ] **Step 3: Remplir `drizzle/0001_security.sql`**

```sql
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
```

- [ ] **Step 4: Vérifier et commit**

Run: `npx vitest run src/db/security-migration.test.ts` → PASS (4 tests).
Run: `npm run build && npm run lint && npm run test` → tout passe.

```bash
git add drizzle src/db/security-migration.test.ts
git commit -m "Étape 1B : rôle iwadu_app, fonctions d'aide, RLS et vue admin_stats

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 4: Scripts des secrets locaux et des migrations

**Files:**
- Create: `scripts/env-file.ts`, `scripts/env-file.test.ts`, `scripts/secrets.ts`, `scripts/db.ts`

**Interfaces:**
- Produces: `upsertEnvVar(text, name, value): string`, `generateSecret(): string`, `buildAppUrl(ownerUrl, password): string`, `parseTarget(arg): 'dev' | 'main'`, `ownerUrlName(target)`, `requireVar(vars, name): string`, `readDevVars(): { text: string; vars: Record<string, string> }`, `DEV_VARS_FILE = '.dev.vars'`. Commandes : `npm run secrets:init`, `npm run secret:copy -- <NOM> [dev|main]`, `npm run db:migrate -- dev|main`.

- [ ] **Step 1: Écrire le test qui échoue, `scripts/env-file.test.ts`**

```ts
import { describe, expect, it } from 'vitest';
import { buildAppUrl, generateSecret, ownerUrlName, parseTarget, requireVar, upsertEnvVar } from './env-file';

describe('upsertEnvVar', () => {
  it('ajoute une variable absente en fin de fichier', () => {
    expect(upsertEnvVar('A=1\n', 'B', '2')).toBe('A=1\nB=2\n');
    expect(upsertEnvVar('A=1', 'B', '2')).toBe('A=1\nB=2\n');
    expect(upsertEnvVar('', 'B', '2')).toBe('B=2\n');
  });
  it('remplace une variable existante sans la dupliquer', () => {
    expect(upsertEnvVar('A=1\nB=\nC=3\n', 'B', '2')).toBe('A=1\nB=2\nC=3\n');
  });
  it('garde les caractères spéciaux de la valeur tels quels', () => {
    expect(upsertEnvVar('B=old\n', 'B', 'x$&y')).toBe('B=x$&y\n');
  });
});

describe('generateSecret', () => {
  it('produit 40 caractères sûrs pour une URL', () => {
    const secret = generateSecret();
    expect(secret).toMatch(/^[A-Za-z0-9_-]{40}$/);
    expect(generateSecret()).not.toBe(secret);
  });
});

describe('buildAppUrl', () => {
  it("remplace l'utilisateur et le mot de passe et garde le reste", () => {
    const owner = 'postgresql://neondb_owner:ancien@ep-test-pooler.eu-central-1.aws.neon.tech/neondb?sslmode=require&channel_binding=require';
    expect(buildAppUrl(owner, 'nouveau_mot-de-passe')).toBe(
      'postgresql://iwadu_app:nouveau_mot-de-passe@ep-test-pooler.eu-central-1.aws.neon.tech/neondb?sslmode=require&channel_binding=require',
    );
  });
  it("refuse une adresse invalide sans l'afficher", () => {
    expect(() => buildAppUrl('pas-une-adresse-secrete', 'x')).toThrow("L'adresse de connexion n'est pas valide.");
  });
});

describe('parseTarget et requireVar', () => {
  it('accepte dev ou main', () => {
    expect(parseTarget('dev')).toBe('dev');
    expect(parseTarget('main')).toBe('main');
    expect(() => parseTarget('prod')).toThrow('Indique la branche : dev ou main.');
    expect(() => parseTarget(undefined)).toThrow('Indique la branche : dev ou main.');
  });
  it("donne le nom de l'adresse propriétaire", () => {
    expect(ownerUrlName('dev')).toBe('DATABASE_URL_DEV_OWNER');
    expect(ownerUrlName('main')).toBe('DATABASE_URL_MAIN_OWNER');
  });
  it('signale une variable vide par son nom seulement', () => {
    expect(requireVar({ A: 'valeur' }, 'A')).toBe('valeur');
    expect(() => requireVar({ A: '' }, 'A')).toThrow('A manque dans .dev.vars.');
  });
});
```

- [ ] **Step 2: Lancer le test pour le voir échouer**

Run: `npx vitest run scripts/env-file.test.ts` → FAIL (module introuvable).

- [ ] **Step 3: Écrire `scripts/env-file.ts`**

```ts
import { randomBytes } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { parseEnv } from 'node:util';

export const DEV_VARS_FILE = '.dev.vars';

export type Target = 'dev' | 'main';

export function parseTarget(arg: string | undefined): Target {
  if (arg === 'dev' || arg === 'main') return arg;
  throw new Error('Indique la branche : dev ou main.');
}

export function ownerUrlName(target: Target): string {
  return target === 'dev' ? 'DATABASE_URL_DEV_OWNER' : 'DATABASE_URL_MAIN_OWNER';
}

export function requireVar(vars: Record<string, string | undefined>, name: string): string {
  const value = vars[name];
  if (!value) throw new Error(`${name} manque dans .dev.vars.`);
  return value;
}

// Lit .dev.vars sans jamais afficher son contenu.
export function readDevVars(): { text: string; vars: Record<string, string> } {
  if (!existsSync(DEV_VARS_FILE)) {
    throw new Error('.dev.vars est introuvable. Copie .dev.vars.example en .dev.vars, puis remplis les adresses.');
  }
  const text = readFileSync(DEV_VARS_FILE, 'utf8');
  return { text, vars: parseEnv(text) as Record<string, string> };
}

export function upsertEnvVar(text: string, name: string, value: string): string {
  const line = `${name}=${value}`;
  const pattern = new RegExp(`^${name}=.*$`, 'm');
  if (pattern.test(text)) return text.replace(pattern, () => line);
  const separator = text === '' || text.endsWith('\n') ? '' : '\n';
  return `${text}${separator}${line}\n`;
}

export function generateSecret(): string {
  return randomBytes(30).toString('base64url');
}

export function buildAppUrl(ownerUrl: string, password: string): string {
  let url: URL;
  try {
    url = new URL(ownerUrl);
  } catch {
    throw new Error("L'adresse de connexion n'est pas valide.");
  }
  url.username = 'iwadu_app';
  url.password = password;
  return url.toString();
}
```

- [ ] **Step 4: Vérifier le test**

Run: `npx vitest run scripts/env-file.test.ts` → PASS (9 tests).

- [ ] **Step 5: Écrire `scripts/secrets.ts`**

```ts
import { spawnSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { buildAppUrl, DEV_VARS_FILE, generateSecret, ownerUrlName, parseTarget, readDevVars, requireVar, upsertEnvVar } from './env-file';

// npm run secrets:init : crée les secrets locaux manquants, sans rien afficher.
function init(): void {
  let { text, vars } = readDevVars();
  requireVar(vars, 'DATABASE_URL_DEV_OWNER');
  for (const name of ['IWADU_APP_PASSWORD', 'NEON_AUTH_COOKIE_SECRET']) {
    if (!vars[name]) text = upsertEnvVar(text, name, generateSecret());
  }
  const password = /^IWADU_APP_PASSWORD=(.*)$/m.exec(text)?.[1] ?? '';
  text = upsertEnvVar(text, 'DATABASE_URL_APP', buildAppUrl(requireVar(vars, 'DATABASE_URL_DEV_OWNER'), password));
  writeFileSync(DEV_VARS_FILE, text);
  console.log('.dev.vars est prêt (aucune valeur affichée).');
}

function copyToClipboard(value: string): void {
  const [command, args] =
    process.platform === 'win32' ? ['clip', []] : process.platform === 'darwin' ? ['pbcopy', []] : ['xclip', ['-selection', 'clipboard']];
  const result = spawnSync(command as string, args as string[], { input: value });
  if (result.status !== 0) throw new Error('Impossible de copier dans le presse-papiers.');
}

// npm run secret:copy -- <NOM> [dev|main] : copie une valeur pour la coller dans Vercel.
function copy(name: string | undefined, targetArg: string | undefined): void {
  const target = parseTarget(targetArg ?? 'dev');
  const { vars } = readDevVars();
  let value: string;
  if (name === 'DATABASE_URL_APP') {
    value = buildAppUrl(requireVar(vars, ownerUrlName(target)), requireVar(vars, 'IWADU_APP_PASSWORD'));
  } else if (name === 'NEON_AUTH_COOKIE_SECRET') {
    value = target === 'main' ? generateSecret() : requireVar(vars, 'NEON_AUTH_COOKIE_SECRET');
  } else {
    throw new Error('Valeurs possibles : DATABASE_URL_APP, NEON_AUTH_COOKIE_SECRET.');
  }
  copyToClipboard(value);
  console.log(`${name} (${target}) est copié dans le presse-papiers. Colle-le dans Vercel.`);
}

const [command, name, target] = process.argv.slice(2);
try {
  if (command === 'init') init();
  else if (command === 'copy') copy(name, target);
  else throw new Error('Commandes possibles : init, copy.');
} catch (error) {
  console.error(error instanceof Error ? error.message : 'Erreur inconnue.');
  process.exit(1);
}
```

- [ ] **Step 6: Écrire `scripts/db.ts`**

```ts
import { Pool } from '@neondatabase/serverless';
import { drizzle } from 'drizzle-orm/neon-serverless';
import { migrate } from 'drizzle-orm/neon-serverless/migrator';
import { ownerUrlName, parseTarget, readDevVars, requireVar } from './env-file';

// npm run db:migrate -- dev|main : applique les migrations avec le propriétaire,
// puis pose le mot de passe d'iwadu_app. Aucune valeur n'est affichée.
async function main(): Promise<void> {
  const target = parseTarget(process.argv[2]);
  const { vars } = readDevVars();
  const ownerUrl = requireVar(vars, ownerUrlName(target));
  const password = requireVar(vars, 'IWADU_APP_PASSWORD');
  if (!/^[A-Za-z0-9_-]{32,}$/.test(password)) {
    throw new Error("IWADU_APP_PASSWORD doit faire au moins 32 caractères (lettres, chiffres, - et _). Relance npm run secrets:init.");
  }
  const pool = new Pool({ connectionString: ownerUrl });
  try {
    await migrate(drizzle({ client: pool }), { migrationsFolder: 'drizzle' });
    // Le mot de passe ne contient que [A-Za-z0-9_-] (vérifié plus haut) : pas d'échappement nécessaire.
    await pool.query(`ALTER ROLE iwadu_app WITH PASSWORD '${password}'`);
    console.log(`Migrations appliquées sur ${target}. Mot de passe d'iwadu_app mis à jour.`);
  } finally {
    await pool.end();
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : 'Erreur inconnue.');
  process.exit(1);
});
```

- [ ] **Step 7: Vérifier sans base**

Run: `npm run db:migrate -- prod`
Expected: `Indique la branche : dev ou main.` et code de sortie 1.

Run: `npm run secret:copy -- AUTRE`
Expected: si `.dev.vars` existe : `Valeurs possibles : DATABASE_URL_APP, NEON_AUTH_COOKIE_SECRET.` ; sinon le message `.dev.vars est introuvable…`. Dans les deux cas, aucune valeur affichée. Ne jamais lancer `secrets:init` ni `db:migrate -- dev|main` dans cette tâche : c'est fait avec Steph.

Run: `npm run build && npm run lint && npm run test` → tout passe.

- [ ] **Step 8: Commit**

```bash
git add scripts
git commit -m "Étape 1B : scripts des secrets locaux et des migrations

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 5: Briques serveur (erreurs, variables, jeton, limite d'essais)

**Files:**
- Create: `src/server/errors.ts`, `src/server/env.ts`, `src/server/env.test.ts`, `src/server/auth.ts`, `src/server/auth.test.ts`, `src/server/rate-limit.ts`, `src/server/rate-limit.test.ts`

**Interfaces:**
- Produces:
  - `class ServiceUnavailableError extends Error` (constructeur `(options?: ErrorOptions)`) ;
  - `type ServerEnv = { DATABASE_URL_APP: string; NEON_AUTH_URL: string; NEON_AUTH_COOKIE_SECRET: string }`, `readServerEnv(source: Record<string, string | undefined>): ServerEnv`, `class EnvError` ;
  - `type AuthUser = { id: string; email: string; name: string }`, `type VerifyToken = (token: string) => Promise<AuthUser>`, `createTokenVerifier(neonAuthUrl: string, getKey?: JWTVerifyGetKey): VerifyToken`, `class InvalidTokenError`, `readBearerToken(header: string | undefined): string | null` ;
  - `type RateLimiter = (key: string) => boolean`, `createRateLimiter({ limit, windowMs, now? }): RateLimiter`.

- [ ] **Step 1: Écrire `src/server/errors.ts`**

```ts
// Base ou service extérieur injoignable : l'API répond 503 avec un message français.
export class ServiceUnavailableError extends Error {
  constructor(options?: ErrorOptions) {
    super('Service indisponible', options);
    this.name = 'ServiceUnavailableError';
  }
}
```

- [ ] **Step 2: Écrire les tests qui échouent**

`src/server/env.test.ts` :

```ts
import { describe, expect, it } from 'vitest';
import { EnvError, readServerEnv } from './env';

const VALID = {
  DATABASE_URL_APP: 'postgresql://iwadu_app:pw@ep-test.neon.tech/neondb?sslmode=require',
  NEON_AUTH_URL: 'https://ep-test.neonauth.eu-central-1.aws.neon.tech/neondb/auth/',
  NEON_AUTH_COOKIE_SECRET: 'x'.repeat(40),
};

describe('readServerEnv', () => {
  it('accepte des variables valides et retire la barre finale de NEON_AUTH_URL', () => {
    expect(readServerEnv(VALID).NEON_AUTH_URL).toBe('https://ep-test.neonauth.eu-central-1.aws.neon.tech/neondb/auth');
  });
  it('nomme les variables manquantes', () => {
    expect(() => readServerEnv({})).toThrow(EnvError);
    expect(() => readServerEnv({})).toThrow('DATABASE_URL_APP, NEON_AUTH_URL, NEON_AUTH_COOKIE_SECRET');
  });
  it("n'affiche jamais une valeur invalide", () => {
    try {
      readServerEnv({ ...VALID, DATABASE_URL_APP: 'mysql://valeur-secrete', NEON_AUTH_COOKIE_SECRET: 'court-secret' });
      expect.unreachable();
    } catch (error) {
      const message = (error as Error).message;
      expect(message).toContain('DATABASE_URL_APP');
      expect(message).toContain('NEON_AUTH_COOKIE_SECRET');
      expect(message).not.toContain('valeur-secrete');
      expect(message).not.toContain('court-secret');
    }
  });
});
```

`src/server/auth.test.ts` :

```ts
import { createLocalJWKSet, exportJWK, SignJWT, type JWTVerifyGetKey } from 'jose';
import { beforeAll, describe, expect, it } from 'vitest';
import { createTokenVerifier, InvalidTokenError, readBearerToken, type VerifyToken } from './auth';

const AUTH_URL = 'https://ep-test.neonauth.example.com/neondb/auth';
const ORIGIN = 'https://ep-test.neonauth.example.com';

async function newKeyPair() {
  return (await crypto.subtle.generateKey({ name: 'Ed25519' }, true, ['sign', 'verify'])) as CryptoKeyPair;
}

let keys: CryptoKeyPair;
let otherKeys: CryptoKeyPair;
let verify: VerifyToken;

type SignOptions = { key?: CryptoKey; issuer?: string; audience?: string; expiresAt?: number | string; claims?: Record<string, unknown> };

function sign(options: SignOptions = {}) {
  return new SignJWT({ email: 'Awa@Example.com', name: 'Awa', ...options.claims })
    .setProtectedHeader({ alg: 'EdDSA', kid: 'test' })
    .setSubject('user-1')
    .setIssuer(options.issuer ?? ORIGIN)
    .setAudience(options.audience ?? ORIGIN)
    .setIssuedAt()
    .setExpirationTime(options.expiresAt ?? '15m')
    .sign(options.key ?? keys.privateKey);
}

beforeAll(async () => {
  keys = await newKeyPair();
  otherKeys = await newKeyPair();
  const jwk = { ...(await exportJWK(keys.publicKey)), kid: 'test', alg: 'EdDSA' };
  const getKey: JWTVerifyGetKey = createLocalJWKSet({ keys: [jwk] });
  verify = createTokenVerifier(AUTH_URL, getKey);
});

describe('createTokenVerifier', () => {
  it('accepte un jeton valide et renvoie l’utilisateur', async () => {
    await expect(verify(await sign())).resolves.toEqual({ id: 'user-1', email: 'awa@example.com', name: 'Awa' });
  });
  it('accepte un jeton sans prénom', async () => {
    await expect(verify(await sign({ claims: { name: null } }))).resolves.toMatchObject({ name: '' });
  });
  it('refuse un jeton expiré', async () => {
    await expect(verify(await sign({ expiresAt: Math.floor(Date.now() / 1000) - 60 }))).rejects.toBeInstanceOf(InvalidTokenError);
  });
  it('refuse une mauvaise signature', async () => {
    await expect(verify(await sign({ key: otherKeys.privateKey }))).rejects.toBeInstanceOf(InvalidTokenError);
  });
  it('refuse un mauvais émetteur ou une mauvaise audience', async () => {
    await expect(verify(await sign({ issuer: 'https://autre.example.com' }))).rejects.toBeInstanceOf(InvalidTokenError);
    await expect(verify(await sign({ audience: 'https://autre.example.com' }))).rejects.toBeInstanceOf(InvalidTokenError);
  });
  it('refuse un jeton sans e-mail', async () => {
    await expect(verify(await sign({ claims: { email: undefined } }))).rejects.toBeInstanceOf(InvalidTokenError);
  });
  it('refuse un texte qui n’est pas un jeton', async () => {
    await expect(verify('pas-un-jeton')).rejects.toBeInstanceOf(InvalidTokenError);
  });
});

describe('readBearerToken', () => {
  it('lit le jeton de l’en-tête Authorization', () => {
    expect(readBearerToken('Bearer abc.def.ghi')).toBe('abc.def.ghi');
    expect(readBearerToken('bearer abc')).toBe('abc');
  });
  it('renvoie null sans en-tête valide', () => {
    expect(readBearerToken(undefined)).toBeNull();
    expect(readBearerToken('')).toBeNull();
    expect(readBearerToken('Basic abc')).toBeNull();
    expect(readBearerToken('Bearer ')).toBeNull();
  });
});
```

`src/server/rate-limit.test.ts` :

```ts
import { describe, expect, it } from 'vitest';
import { createRateLimiter } from './rate-limit';

describe('createRateLimiter', () => {
  it('accepte 10 essais puis refuse le onzième dans la fenêtre', () => {
    let time = 0;
    const allow = createRateLimiter({ limit: 10, windowMs: 600_000, now: () => time });
    for (let i = 0; i < 10; i += 1) expect(allow('1.2.3.4')).toBe(true);
    expect(allow('1.2.3.4')).toBe(false);
    time = 599_999;
    expect(allow('1.2.3.4')).toBe(false);
  });
  it('accepte de nouveau après la fenêtre', () => {
    let time = 0;
    const allow = createRateLimiter({ limit: 2, windowMs: 1000, now: () => time });
    allow('a');
    allow('a');
    expect(allow('a')).toBe(false);
    time = 1000;
    expect(allow('a')).toBe(true);
  });
  it('compte chaque adresse séparément', () => {
    const allow = createRateLimiter({ limit: 1, windowMs: 1000, now: () => 0 });
    expect(allow('a')).toBe(true);
    expect(allow('b')).toBe(true);
    expect(allow('a')).toBe(false);
  });
});
```

- [ ] **Step 3: Lancer les tests pour les voir échouer**

Run: `npx vitest run src/server` → FAIL (modules introuvables).

- [ ] **Step 4: Écrire `src/server/env.ts`**

```ts
import { z } from 'zod';

// Mêmes noms sur Vercel, sur Cloudflare et dans .dev.vars.
const EnvSchema = z.object({
  DATABASE_URL_APP: z.string().regex(/^postgres(ql)?:\/\//),
  NEON_AUTH_URL: z.url(),
  NEON_AUTH_COOKIE_SECRET: z.string().min(32),
});

export type ServerEnv = z.infer<typeof EnvSchema>;

export class EnvError extends Error {
  constructor(names: string[]) {
    super(`Variables manquantes ou invalides : ${names.join(', ')}`);
    this.name = 'EnvError';
  }
}

export function readServerEnv(source: Record<string, string | undefined>): ServerEnv {
  const result = EnvSchema.safeParse(source);
  if (!result.success) {
    const names = [...new Set(result.error.issues.map((issue) => String(issue.path[0])))];
    throw new EnvError(names);
  }
  return { ...result.data, NEON_AUTH_URL: result.data.NEON_AUTH_URL.replace(/\/+$/, '') };
}
```

- [ ] **Step 5: Écrire `src/server/auth.ts`**

```ts
import { createRemoteJWKSet, errors, jwtVerify, type JWTVerifyGetKey } from 'jose';
import { z } from 'zod';
import { ServiceUnavailableError } from './errors.js';

export type AuthUser = { id: string; email: string; name: string };
export type VerifyToken = (token: string) => Promise<AuthUser>;

export class InvalidTokenError extends Error {
  constructor() {
    super('Jeton invalide');
    this.name = 'InvalidTokenError';
  }
}

const ClaimsSchema = z.object({
  sub: z.string().min(1),
  email: z.email(),
  name: z.string().nullish(),
});

// Jeton Neon Auth : EdDSA, valable 15 minutes, émetteur et audience égaux à l'origine de Neon Auth.
export function createTokenVerifier(
  neonAuthUrl: string,
  getKey: JWTVerifyGetKey = createRemoteJWKSet(new URL(`${neonAuthUrl}/.well-known/jwks.json`)),
): VerifyToken {
  const origin = new URL(neonAuthUrl).origin;
  return async (token) => {
    let payload: unknown;
    try {
      ({ payload } = await jwtVerify(token, getKey, { algorithms: ['EdDSA'], issuer: origin, audience: origin }));
    } catch (error) {
      if (error instanceof errors.JWKSTimeout || !(error instanceof errors.JOSEError)) {
        throw new ServiceUnavailableError({ cause: error });
      }
      throw new InvalidTokenError();
    }
    const claims = ClaimsSchema.safeParse(payload);
    if (!claims.success) throw new InvalidTokenError();
    return { id: claims.data.sub, email: claims.data.email.toLowerCase(), name: claims.data.name ?? '' };
  };
}

export function readBearerToken(header: string | undefined): string | null {
  const match = header?.match(/^Bearer\s+(\S+)$/i);
  return match?.[1] ?? null;
}
```

Note : `jwtVerify` lève une `TypeError` (et non une `JOSEError`) si le texte n'est pas un jeton compact ? Si le test « refuse un texte qui n'est pas un jeton » échoue parce qu'il obtient `ServiceUnavailableError`, vérifier quelle erreur est levée et la traiter comme jeton invalide (seules les erreurs réseau de récupération des clés doivent devenir `ServiceUnavailableError`).

- [ ] **Step 6: Écrire `src/server/rate-limit.ts`**

```ts
export type RateLimiter = (key: string) => boolean;

type RateLimitOptions = { limit: number; windowMs: number; now?: () => number };

const MAX_TRACKED_KEYS = 5000;

// Frein simple en mémoire : chaque instance du serveur a son propre compteur.
export function createRateLimiter({ limit, windowMs, now = Date.now }: RateLimitOptions): RateLimiter {
  const hits = new Map<string, number[]>();
  return (key) => {
    const time = now();
    const recent = (hits.get(key) ?? []).filter((hit) => time - hit < windowMs);
    if (recent.length >= limit) {
      hits.set(key, recent);
      return false;
    }
    recent.push(time);
    hits.set(key, recent);
    if (hits.size > MAX_TRACKED_KEYS) {
      for (const [trackedKey, trackedHits] of hits) {
        if (trackedHits.every((hit) => time - hit >= windowMs)) hits.delete(trackedKey);
      }
    }
    return true;
  };
}
```

- [ ] **Step 7: Vérifier et commit**

Run: `npx vitest run src/server` → PASS (3 + 9 + 3 tests).
Run: `npm run build && npm run lint && npm run test` → tout passe.

```bash
git add src/server
git commit -m "Étape 1B : variables, vérification du jeton et limite d'essais côté serveur

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 6: Application Hono (routes, base, relais Neon Auth)

**Files:**
- Create: `src/server/db.ts`, `src/server/auth-proxy.ts`, `src/server/app.ts`, `src/server/app.test.ts`, `src/server/index.ts`, `src/server/index.test.ts`

**Interfaces:**
- Consumes: `ServiceUnavailableError`, `readServerEnv`, `ServerEnv`, `createTokenVerifier`, `InvalidTokenError`, `readBearerToken`, `AuthUser`, `VerifyToken`, `createRateLimiter`, `RateLimiter` (tâche 5) ; `MESSAGES`, `normalizeEmail` (tâche 1) ; tables `profiles` (tâche 2).
- Produces:
  - `type Profile = { id: string; teamId: string | null; role: string; fullName: string | null; onboardedAt: string | null }` ;
  - `createDatabase(url)` → `{ withUser, getProfile, accountExists }` ;
  - `type AppDeps = { verifyToken; getProfile; accountExists; authProxy; accountLimiter }`, `createApp(deps)` ;
  - `type RequestHandler = (request: Request) => Promise<Response>`, `createRequestHandler(source: Record<string, string | undefined>): RequestHandler` ;
  - Routes : `GET /api/health` → `{ ok: true }` ; `ALL /api/auth/*` → relais ; `POST /api/account/exists` `{ email }` → `{ exists: boolean }` ; `GET /api/me` (Bearer) → `{ user: { id, email, name }, profile: Profile | null }`.

- [ ] **Step 1: Écrire le test qui échoue, `src/server/app.test.ts`**

```ts
import { describe, expect, it, vi } from 'vitest';
import { MESSAGES } from '../lib/messages';
import { createApp, type AppDeps } from './app';
import { InvalidTokenError, type AuthUser } from './auth';
import { ServiceUnavailableError } from './errors';

const USER: AuthUser = { id: 'user-1', email: 'awa@gmail.com', name: 'Awa' };

function setup(overrides: Partial<AppDeps> = {}) {
  const deps: AppDeps = {
    verifyToken: vi.fn(async (token: string) => {
      if (token === 'bon-jeton') return USER;
      throw new InvalidTokenError();
    }),
    getProfile: vi.fn(async () => null),
    accountExists: vi.fn(async () => true),
    authProxy: vi.fn(async (request: Request) => Response.json({ proxied: new URL(request.url).pathname })),
    accountLimiter: vi.fn(() => true),
    ...overrides,
  };
  return { app: createApp(deps), deps };
}

const postJson = (body: unknown, headers: Record<string, string> = {}) => ({
  method: 'POST',
  headers: { 'content-type': 'application/json', ...headers },
  body: typeof body === 'string' ? body : JSON.stringify(body),
});

describe('GET /api/health', () => {
  it('répond ok', async () => {
    const response = await setup().app.request('/api/health');
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ ok: true });
  });
});

describe('GET /api/me', () => {
  it('refuse une requête sans jeton', async () => {
    const response = await setup().app.request('/api/me');
    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ error: MESSAGES.sessionExpired });
  });
  it('refuse un jeton invalide', async () => {
    const response = await setup().app.request('/api/me', { headers: { authorization: 'Bearer mauvais' } });
    expect(response.status).toBe(401);
  });
  it("renvoie l'utilisateur et un profil vide", async () => {
    const { app, deps } = setup();
    const response = await app.request('/api/me', { headers: { authorization: 'Bearer bon-jeton' } });
    expect(response.status).toBe(200);
    expect(response.headers.get('cache-control')).toBe('no-store');
    expect(await response.json()).toEqual({ user: USER, profile: null });
    expect(deps.getProfile).toHaveBeenCalledWith(USER);
  });
  it('répond 503 sans détail si la base est injoignable', async () => {
    const getProfile = vi.fn(async () => {
      throw new ServiceUnavailableError({ cause: new Error('password=secret host=ep-test') });
    });
    const response = await setup({ getProfile }).app.request('/api/me', { headers: { authorization: 'Bearer bon-jeton' } });
    expect(response.status).toBe(503);
    const text = await response.text();
    expect(JSON.parse(text)).toEqual({ error: MESSAGES.unavailable });
    expect(text).not.toContain('secret');
  });
  it('répond 500 avec un message général pour une erreur imprévue', async () => {
    const getProfile = vi.fn(async () => {
      throw new Error('select * from profiles');
    });
    const response = await setup({ getProfile }).app.request('/api/me', { headers: { authorization: 'Bearer bon-jeton' } });
    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({ error: MESSAGES.unexpected });
  });
});

describe('POST /api/account/exists', () => {
  it("nettoie l'adresse puis répond", async () => {
    const { app, deps } = setup();
    const response = await app.request('/api/account/exists', postJson({ email: '  Awa@Gmail.COM ' }));
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ exists: true });
    expect(deps.accountExists).toHaveBeenCalledWith('awa@gmail.com');
  });
  it('répond faux pour une adresse sans compte', async () => {
    const { app } = setup({ accountExists: vi.fn(async () => false) });
    const response = await app.request('/api/account/exists', postJson({ email: 'nouveau@entreprise.ga' }));
    expect(await response.json()).toEqual({ exists: false });
  });
  it('refuse une adresse mal écrite ou un corps illisible', async () => {
    const { app, deps } = setup();
    for (const body of [{ email: 'awa@' }, { autre: 1 }, 'pas du json']) {
      const response = await app.request('/api/account/exists', postJson(body));
      expect(response.status).toBe(400);
      expect(await response.json()).toEqual({ error: MESSAGES.invalidEmail });
    }
    expect(deps.accountExists).not.toHaveBeenCalled();
  });
  it('limite les essais par adresse IP', async () => {
    const accountLimiter = vi.fn(() => false);
    const { app, deps } = setup({ accountLimiter });
    const response = await app.request('/api/account/exists', postJson({ email: 'awa@gmail.com' }, { 'x-forwarded-for': '41.158.1.2, 10.0.0.1' }));
    expect(response.status).toBe(429);
    expect(await response.json()).toEqual({ error: MESSAGES.tooManyAttempts });
    expect(accountLimiter).toHaveBeenCalledWith('41.158.1.2');
    expect(deps.accountExists).not.toHaveBeenCalled();
  });
});

describe('relais Neon Auth et adresses inconnues', () => {
  it('passe /api/auth/* au relais', async () => {
    const response = await setup().app.request('/api/auth/get-session');
    expect(await response.json()).toEqual({ proxied: '/api/auth/get-session' });
  });
  it('répond 404 en français', async () => {
    const response = await setup().app.request('/api/inconnue');
    expect(response.status).toBe(404);
    expect(await response.json()).toEqual({ error: MESSAGES.notFound });
  });
});
```

`src/server/index.test.ts` :

```ts
import { describe, expect, it } from 'vitest';
import { MESSAGES } from '../lib/messages';
import { createRequestHandler } from './index';

describe('createRequestHandler', () => {
  it('répond 503 sans révéler les variables quand la configuration manque', async () => {
    const handler = createRequestHandler({ DATABASE_URL_APP: 'mysql://valeur-secrete' });
    const response = await handler(new Request('http://localhost/api/health'));
    expect(response.status).toBe(503);
    const text = await response.text();
    expect(JSON.parse(text)).toEqual({ error: MESSAGES.unavailable });
    expect(text).not.toContain('valeur-secrete');
  });
  it('sert /api/health avec une configuration valide, sans toucher à la base', async () => {
    const handler = createRequestHandler({
      DATABASE_URL_APP: 'postgresql://iwadu_app:pw@ep-test.neon.tech/neondb',
      NEON_AUTH_URL: 'https://ep-test.neonauth.example.com/neondb/auth',
      NEON_AUTH_COOKIE_SECRET: 'x'.repeat(40),
    });
    const response = await handler(new Request('http://localhost/api/health'));
    expect(response.status).toBe(200);
  });
});
```

- [ ] **Step 2: Lancer les tests pour les voir échouer**

Run: `npx vitest run src/server/app.test.ts src/server/index.test.ts` → FAIL (modules introuvables).

- [ ] **Step 3: Écrire `src/server/db.ts`**

```ts
import { Pool } from '@neondatabase/serverless';
import { eq, sql } from 'drizzle-orm';
import { drizzle, type NeonDatabase } from 'drizzle-orm/neon-serverless';
import * as schema from '../db/schema.js';
import type { AuthUser } from './auth.js';
import { ServiceUnavailableError } from './errors.js';

export type Profile = { id: string; teamId: string | null; role: string; fullName: string | null; onboardedAt: string | null };
export type GetProfile = (user: AuthUser) => Promise<Profile | null>;
export type AccountExists = (email: string) => Promise<boolean>;
export type Transaction = Parameters<Parameters<NeonDatabase<typeof schema>['transaction']>[0]>[0];

// Un Pool par requête, fermé à la fin : c'est la règle de Neon pour les fonctions serverless.
async function withPool<T>(url: string, fn: (pool: Pool) => Promise<T>): Promise<T> {
  const pool = new Pool({ connectionString: url });
  try {
    return await fn(pool);
  } catch (error) {
    throw new ServiceUnavailableError({ cause: error });
  } finally {
    await pool.end().catch(() => undefined);
  }
}

// Le compte iwadu_app est soumis à la RLS : chaque transaction pose l'utilisateur courant.
export function createDatabase(url: string) {
  const withUser = <T>(user: AuthUser, fn: (tx: Transaction) => Promise<T>): Promise<T> =>
    withPool(url, (pool) =>
      drizzle({ client: pool, schema }).transaction(async (tx) => {
        await tx.execute(sql`select set_config('app.user_id', ${user.id}, true), set_config('app.user_email', ${user.email}, true)`);
        return fn(tx);
      }),
    );

  const getProfile: GetProfile = (user) =>
    withUser(user, async (tx) => {
      const rows = await tx
        .select({
          id: schema.profiles.id,
          teamId: schema.profiles.teamId,
          role: schema.profiles.role,
          fullName: schema.profiles.fullName,
          onboardedAt: schema.profiles.onboardedAt,
        })
        .from(schema.profiles)
        .where(eq(schema.profiles.userId, user.id))
        .limit(1);
      const row = rows[0];
      return row ? { ...row, onboardedAt: row.onboardedAt?.toISOString() ?? null } : null;
    });

  const accountExists: AccountExists = (email) =>
    withPool(url, async (pool) => {
      const result = await pool.query('select public.account_exists($1) as exists', [email]);
      return result.rows[0]?.exists === true;
    });

  return { withUser, getProfile, accountExists };
}
```

- [ ] **Step 4: Écrire `src/server/auth-proxy.ts`**

```ts
import { handleAuthProxyRequest } from '@neon/auth/server';
import type { ServerEnv } from './env.js';

export type AuthProxy = (request: Request) => Promise<Response>;

// Relais officiel de Neon : les cookies de session appartiennent à l'adresse de l'app (Safari).
export function createAuthProxy(env: Pick<ServerEnv, 'NEON_AUTH_URL' | 'NEON_AUTH_COOKIE_SECRET'>): AuthProxy {
  return (request) =>
    handleAuthProxyRequest({
      request,
      path: new URL(request.url).pathname.replace(/^\/api\/auth\//, ''),
      baseUrl: env.NEON_AUTH_URL,
      cookieSecret: env.NEON_AUTH_COOKIE_SECRET,
    });
}
```

- [ ] **Step 5: Écrire `src/server/app.ts`**

```ts
import { Hono } from 'hono';
import { createMiddleware } from 'hono/factory';
import { z } from 'zod';
import { normalizeEmail } from '../lib/email.js';
import { MESSAGES } from '../lib/messages.js';
import { InvalidTokenError, readBearerToken, type AuthUser, type VerifyToken } from './auth.js';
import type { AuthProxy } from './auth-proxy.js';
import type { AccountExists, GetProfile } from './db.js';
import { ServiceUnavailableError } from './errors.js';
import type { RateLimiter } from './rate-limit.js';

export type AppDeps = {
  verifyToken: VerifyToken;
  getProfile: GetProfile;
  accountExists: AccountExists;
  authProxy: AuthProxy;
  accountLimiter: RateLimiter;
};

type AppEnv = { Variables: { user: AuthUser } };

const AccountCheckSchema = z.object({ email: z.string() });

function clientIp(header: (name: string) => string | undefined): string {
  return header('x-forwarded-for')?.split(',')[0]?.trim() || header('x-real-ip') || 'inconnue';
}

function describeError(error: unknown): string {
  return error instanceof Error ? `${error.name}: ${error.message}` : 'inconnue';
}

export function createApp(deps: AppDeps) {
  const app = new Hono<AppEnv>().basePath('/api');

  const requireUser = createMiddleware<AppEnv>(async (c, next) => {
    const token = readBearerToken(c.req.header('authorization'));
    if (!token) return c.json({ error: MESSAGES.sessionExpired }, 401);
    try {
      c.set('user', await deps.verifyToken(token));
    } catch (error) {
      if (error instanceof InvalidTokenError) return c.json({ error: MESSAGES.sessionExpired }, 401);
      throw error;
    }
    await next();
  });

  app.get('/health', (c) => c.json({ ok: true }));

  app.all('/auth/*', (c) => deps.authProxy(c.req.raw));

  app.post('/account/exists', async (c) => {
    c.header('Cache-Control', 'no-store');
    if (!deps.accountLimiter(clientIp((name) => c.req.header(name)))) {
      return c.json({ error: MESSAGES.tooManyAttempts }, 429);
    }
    const body = AccountCheckSchema.safeParse(await c.req.json().catch(() => null));
    const email = body.success ? normalizeEmail(body.data.email) : null;
    if (!email) return c.json({ error: MESSAGES.invalidEmail }, 400);
    return c.json({ exists: await deps.accountExists(email) });
  });

  app.get('/me', requireUser, async (c) => {
    c.header('Cache-Control', 'no-store');
    const user = c.get('user');
    return c.json({ user, profile: await deps.getProfile(user) });
  });

  app.notFound((c) => c.json({ error: MESSAGES.notFound }, 404));

  app.onError((error, c) => {
    if (error instanceof ServiceUnavailableError) {
      console.error('[api] service indisponible :', describeError(error.cause));
      return c.json({ error: MESSAGES.unavailable }, 503);
    }
    console.error('[api] erreur imprévue :', describeError(error));
    return c.json({ error: MESSAGES.unexpected }, 500);
  });

  return app;
}
```

- [ ] **Step 6: Écrire `src/server/index.ts`**

```ts
import { MESSAGES } from '../lib/messages.js';
import { createApp } from './app.js';
import { createTokenVerifier } from './auth.js';
import { createAuthProxy } from './auth-proxy.js';
import { createDatabase } from './db.js';
import { readServerEnv, type ServerEnv } from './env.js';
import { createRateLimiter } from './rate-limit.js';

export type RequestHandler = (request: Request) => Promise<Response>;

function buildApp(env: ServerEnv) {
  const database = createDatabase(env.DATABASE_URL_APP);
  return createApp({
    verifyToken: createTokenVerifier(env.NEON_AUTH_URL),
    getProfile: database.getProfile,
    accountExists: database.accountExists,
    authProxy: createAuthProxy(env),
    accountLimiter: createRateLimiter({ limit: 10, windowMs: 10 * 60 * 1000 }),
  });
}

// Point d'entrée commun à Vercel, au serveur Vite et (plus tard) à Cloudflare.
export function createRequestHandler(source: Record<string, string | undefined>): RequestHandler {
  let app: ReturnType<typeof buildApp> | undefined;
  return async (request) => {
    if (!app) {
      try {
        app = buildApp(readServerEnv(source));
      } catch (error) {
        console.error('[api]', error instanceof Error ? error.message : 'configuration invalide');
        return Response.json({ error: MESSAGES.unavailable }, { status: 503 });
      }
    }
    return app.fetch(request);
  };
}
```

- [ ] **Step 7: Vérifier et commit**

Run: `npx vitest run src/server` → PASS (tous les tests du dossier).
Run: `npm run build && npm run lint && npm run test` → tout passe. Si TypeScript signale que `handleAuthProxyRequest` a une autre signature dans `@neon/auth` 0.8.2, lire `node_modules/@neon/auth/dist/server/*.d.ts` (ou le fichier de types exporté par `./server`) et adapter seulement `auth-proxy.ts`, puis le noter dans le rapport.

```bash
git add src/server
git commit -m "Étape 1B : application Hono, accès à la base et relais Neon Auth

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 7: Service de l'API en local et sur Vercel

**Files:**
- Modify: `vite.config.ts`
- Create: `api/index.ts`, `vercel.json`

**Interfaces:**
- Consumes: `createRequestHandler(source)` de `src/server/index.ts`.

- [ ] **Step 1: Remplacer `vite.config.ts`**

```ts
import { existsSync, readFileSync } from 'node:fs';
import { parseEnv } from 'node:util';
import { getRequestListener } from '@hono/node-server';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

type ServerModule = typeof import('./src/server/index');

// En développement, /api/* est servi par la même application Hono que sur Vercel,
// avec les variables de .dev.vars. `npm run dev` reste la seule commande.
function devApi(): Plugin {
  return {
    name: 'iwadu-dev-api',
    apply: 'serve',
    configureServer(server) {
      const vars = existsSync('.dev.vars') ? parseEnv(readFileSync('.dev.vars', 'utf8')) : {};
      let listener: ReturnType<typeof getRequestListener> | undefined;
      server.middlewares.use(async (req, res, next) => {
        if (!req.url?.startsWith('/api/')) return next();
        try {
          if (!listener) {
            const mod = (await server.ssrLoadModule('/src/server/index.ts')) as ServerModule;
            listener = getRequestListener(mod.createRequestHandler({ ...process.env, ...vars }));
          }
          await listener(req, res);
        } catch (error) {
          next(error);
        }
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), devApi()],
});
```

- [ ] **Step 2: Créer `api/index.ts`**

```ts
import { createRequestHandler } from '../src/server/index.js';

// Seul fichier propre à Vercel : chaque méthode passe la requête à l'application Hono.
const handle = createRequestHandler(process.env);

export const GET = handle;
export const POST = handle;
export const PUT = handle;
export const PATCH = handle;
export const DELETE = handle;
export const OPTIONS = handle;
```

- [ ] **Step 3: Créer `vercel.json`**

```json
{
  "$schema": "https://openapi.vercel.sh/vercel.json",
  "rewrites": [
    { "source": "/api/:path*", "destination": "/api" },
    { "source": "/(.*)", "destination": "/index.html" }
  ]
}
```

- [ ] **Step 4: Vérifier le service local**

Run: `npm run build && npm run lint && npm run test` → tout passe.

Lancer le serveur en arrière-plan (`npm run dev`), puis, dans un autre terminal :

```bash
node -e "fetch('http://localhost:5173/api/health').then(async r => console.log(r.status, await r.text()))"
node -e "fetch('http://localhost:5173/api/inconnue').then(async r => console.log(r.status, await r.text()))"
```

Expected :
- si `.dev.vars` est complet : `200 {"ok":true}` puis `404 {"error":"Adresse inconnue."}` ;
- sinon : `503 {"error":"Le service est momentanément indisponible. Réessaie dans un instant."}` pour les deux, et dans la console du serveur une ligne `[api] Variables manquantes ou invalides : …` avec des noms seulement.

Les deux résultats prouvent que `/api/*` atteint Hono. Vérifier aussi que `http://localhost:5173/` affiche toujours l'app. Arrêter le serveur.

- [ ] **Step 5: Commit**

```bash
git add vite.config.ts api/index.ts vercel.json
git commit -m "Étape 1B : API servie par Vite en local et par Vercel

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 8: Appels réseau du navigateur

**Files:**
- Create: `src/lib/api.ts`, `src/lib/api.test.ts`, `src/lib/api-schemas.ts`, `src/lib/auth-client.ts`, `src/features/auth/auth-actions.ts`

**Interfaces:**
- Consumes: `MESSAGES` (tâche 1) ; routes de la tâche 6.
- Produces:
  - `class ApiError extends Error { status: number }`, `apiFetch<T>(path, schema: z.ZodType<T>, request?: { method?: 'GET' | 'POST'; body?: unknown; token?: string | null }, fetchImpl?): Promise<T>` ;
  - `MeSchema`, `type Me`, `AccountExistsSchema` ;
  - `authClient` ;
  - `getAccessToken(): Promise<string | null>`, `accountExists(email): Promise<boolean>`, `sendMagicLink(email, name?): Promise<void>`, `signOut(): Promise<void>`.

- [ ] **Step 1: Écrire le test qui échoue, `src/lib/api.test.ts`**

```ts
import { describe, expect, it, vi } from 'vitest';
import { z } from 'zod';
import { ApiError, apiFetch } from './api';
import { MESSAGES } from './messages';

const Schema = z.object({ ok: z.boolean() });

function fakeFetch(status: number, body: unknown) {
  return vi.fn(async () => new Response(typeof body === 'string' ? body : JSON.stringify(body), { status }));
}

describe('apiFetch', () => {
  it('renvoie la réponse validée', async () => {
    await expect(apiFetch('/api/health', Schema, {}, fakeFetch(200, { ok: true }))).resolves.toEqual({ ok: true });
  });
  it('ajoute le jeton et le corps JSON', async () => {
    const fetchImpl = fakeFetch(200, { ok: true });
    await apiFetch('/api/x', Schema, { method: 'POST', body: { email: 'a@b.ga' }, token: 'jeton' }, fetchImpl);
    expect(fetchImpl).toHaveBeenCalledWith('/api/x', {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: 'Bearer jeton' },
      body: '{"email":"a@b.ga"}',
    });
  });
  it("reprend le message français de l'API", async () => {
    await expect(apiFetch('/api/x', Schema, {}, fakeFetch(429, { error: MESSAGES.tooManyAttempts }))).rejects.toEqual(
      new ApiError(MESSAGES.tooManyAttempts, 429),
    );
  });
  it('choisit un message selon le code si le corps est illisible', async () => {
    await expect(apiFetch('/api/x', Schema, {}, fakeFetch(401, 'x'))).rejects.toMatchObject({ message: MESSAGES.sessionExpired, status: 401 });
    await expect(apiFetch('/api/x', Schema, {}, fakeFetch(503, 'x'))).rejects.toMatchObject({ message: MESSAGES.unavailable, status: 503 });
    await expect(apiFetch('/api/x', Schema, {}, fakeFetch(400, 'x'))).rejects.toMatchObject({ message: MESSAGES.unexpected, status: 400 });
  });
  it('signale une coupure de réseau', async () => {
    const fetchImpl = vi.fn(async () => {
      throw new TypeError('Failed to fetch');
    });
    await expect(apiFetch('/api/x', Schema, {}, fetchImpl)).rejects.toMatchObject({ message: MESSAGES.offline, status: 0 });
  });
  it('refuse une réponse de forme inattendue', async () => {
    await expect(apiFetch('/api/x', Schema, {}, fakeFetch(200, { ok: 'oui' }))).rejects.toMatchObject({ message: MESSAGES.unexpected });
  });
});
```

- [ ] **Step 2: Lancer le test pour le voir échouer**

Run: `npx vitest run src/lib/api.test.ts` → FAIL (module introuvable).

- [ ] **Step 3: Écrire `src/lib/api.ts`**

```ts
import type { z } from 'zod';
import { MESSAGES } from './messages';

export class ApiError extends Error {
  readonly status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

export type ApiRequest = { method?: 'GET' | 'POST'; body?: unknown; token?: string | null };

function fallbackMessage(status: number): string {
  if (status === 401) return MESSAGES.sessionExpired;
  if (status >= 500) return MESSAGES.unavailable;
  return MESSAGES.unexpected;
}

function errorMessage(data: unknown): string | undefined {
  if (data && typeof data === 'object' && 'error' in data && typeof data.error === 'string') return data.error;
  return undefined;
}

// Appelle l'API de l'app, valide la réponse et transforme les erreurs en messages français.
export async function apiFetch<T>(
  path: string,
  schema: z.ZodType<T>,
  request: ApiRequest = {},
  fetchImpl: typeof fetch = (input, init) => fetch(input, init),
): Promise<T> {
  const headers: Record<string, string> = {};
  if (request.body !== undefined) headers['content-type'] = 'application/json';
  if (request.token) headers.authorization = `Bearer ${request.token}`;

  let response: Response;
  try {
    response = await fetchImpl(path, {
      method: request.method ?? 'GET',
      headers,
      body: request.body === undefined ? undefined : JSON.stringify(request.body),
    });
  } catch {
    throw new ApiError(MESSAGES.offline, 0);
  }

  const data: unknown = await response.json().catch(() => undefined);
  if (!response.ok) throw new ApiError(errorMessage(data) ?? fallbackMessage(response.status), response.status);
  const parsed = schema.safeParse(data);
  if (!parsed.success) throw new ApiError(MESSAGES.unexpected, response.status);
  return parsed.data;
}
```

Note : le test « ajoute le jeton et le corps JSON » attend l'objet exact passé à `fetch`. Pour un `GET` sans corps, la clé `body` vaut `undefined` : c'est normal.

- [ ] **Step 4: Vérifier le test**

Run: `npx vitest run src/lib/api.test.ts` → PASS (6 tests).

- [ ] **Step 5: Écrire `src/lib/api-schemas.ts`**

```ts
import { z } from 'zod';

export const MeSchema = z.object({
  user: z.object({ id: z.string(), email: z.string(), name: z.string() }),
  profile: z
    .object({
      id: z.string(),
      teamId: z.string().nullable(),
      role: z.string(),
      fullName: z.string().nullable(),
      onboardedAt: z.string().nullable(),
    })
    .nullable(),
});
export type Me = z.infer<typeof MeSchema>;

export const AccountExistsSchema = z.object({ exists: z.boolean() });
```

- [ ] **Step 6: Écrire `src/lib/auth-client.ts`**

```ts
import { createAuthClient } from '@neon/auth';

// Le navigateur passe par /api/auth (relais sur l'adresse de l'app), jamais directement par Neon.
export const authClient = createAuthClient(`${window.location.origin}/api/auth`);
```

- [ ] **Step 7: Écrire `src/features/auth/auth-actions.ts`**

```ts
import { ApiError, apiFetch } from '../../lib/api';
import { AccountExistsSchema } from '../../lib/api-schemas';
import { authClient } from '../../lib/auth-client';
import { MESSAGES } from '../../lib/messages';

// Jeton Neon Auth (15 minutes, renouvelé par le client) pour appeler /api/*.
export async function getAccessToken(): Promise<string | null> {
  const { data } = await authClient.getSession();
  return data?.session.token ?? null;
}

export async function accountExists(email: string): Promise<boolean> {
  const { exists } = await apiFetch('/api/account/exists', AccountExistsSchema, { method: 'POST', body: { email } });
  return exists;
}

// Le prénom n'est envoyé qu'à la création de compte : Neon Auth crée le compte quand le lien est touché.
export async function sendMagicLink(email: string, name?: string): Promise<void> {
  const origin = window.location.origin;
  let result: Awaited<ReturnType<typeof authClient.signIn.magicLink>>;
  try {
    result = await authClient.signIn.magicLink({
      email,
      ...(name ? { name } : {}),
      callbackURL: `${origin}/`,
      errorCallbackURL: `${origin}/connexion?erreur=lien`,
    });
  } catch {
    throw new ApiError(navigator.onLine ? MESSAGES.sendFailed : MESSAGES.offline, 0);
  }
  if (result.error) throw new ApiError(MESSAGES.sendFailed, result.error.status ?? 0);
}

export async function signOut(): Promise<void> {
  await authClient.signOut();
}
```

Si TypeScript signale une autre forme pour `getSession()` ou `signIn.magicLink()` dans `@neon/auth` 0.8.2, lire ses types (`node_modules/@neon/auth/dist/…d.ts`) et adapter seulement ces lignes, sans changer les signatures exportées. Le noter dans le rapport.

- [ ] **Step 8: Vérifier et commit**

Run: `npm run build && npm run lint && npm run test` → tout passe.

```bash
git add src/lib/api.ts src/lib/api.test.ts src/lib/api-schemas.ts src/lib/auth-client.ts src/features/auth/auth-actions.ts
git commit -m "Étape 1B : appels de l'API et client Neon Auth du navigateur

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 9: Pages de connexion, protection des onglets et déconnexion

**Files:**
- Create: `src/features/auth/current-user.ts`, `src/features/auth/use-session-check.ts`, `src/features/auth/AuthLayout.tsx`, `src/features/auth/MagicLinkForm.tsx`, `src/features/auth/LoginPage.tsx`, `src/features/auth/SignupPage.tsx`, `src/app/RequireAuth.tsx`
- Modify: `src/app/router.tsx`, `src/features/profile/ProfilePage.tsx`

**Interfaces:**
- Consumes: `apiFetch`, `ApiError`, `MeSchema`, `Me`, `getAccessToken`, `accountExists`, `sendMagicLink`, `signOut`, `MESSAGES`, `normalizeEmail`, `normalizeName` ; composants `AppBackground`, `Button`, `EmptyState` (props `title`, `message`, `action`), `GlassCard`, `Logo`, `Skeleton`.
- Produces: routes publiques `/connexion` et `/inscription` ; toutes les autres pages exigent une session ; `useCurrentUser(): Me`.

- [ ] **Step 1: Écrire `src/features/auth/current-user.ts`**

```ts
import { createContext, useContext } from 'react';
import type { Me } from '../../lib/api-schemas';

export const CurrentUserContext = createContext<Me | null>(null);

export function useCurrentUser(): Me {
  const me = useContext(CurrentUserContext);
  if (!me) throw new Error('useCurrentUser doit être utilisé sous RequireAuth');
  return me;
}
```

- [ ] **Step 2: Écrire `src/features/auth/use-session-check.ts`**

```ts
import { useCallback, useEffect, useState } from 'react';
import { ApiError, apiFetch } from '../../lib/api';
import { MeSchema, type Me } from '../../lib/api-schemas';
import { MESSAGES } from '../../lib/messages';
import { getAccessToken } from './auth-actions';

export type SessionState =
  | { status: 'loading' }
  | { status: 'anonymous' }
  | { status: 'ready'; me: Me }
  | { status: 'error'; message: string };

// Lit la session Neon Auth (le kit finalise lui-même le retour du lien magique), puis /api/me.
export function useSessionCheck(): { state: SessionState; retry: () => void } {
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<SessionState>({ status: 'loading' });

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const token = await getAccessToken();
        if (!active) return;
        if (!token) {
          setState({ status: 'anonymous' });
          return;
        }
        const me = await apiFetch('/api/me', MeSchema, { token });
        if (active) setState({ status: 'ready', me });
      } catch (error) {
        if (!active) return;
        if (error instanceof ApiError && error.status === 401) {
          setState({ status: 'anonymous' });
          return;
        }
        const message = error instanceof ApiError ? error.message : navigator.onLine ? MESSAGES.unavailable : MESSAGES.offline;
        setState({ status: 'error', message });
      }
    })();
    return () => {
      active = false;
    };
  }, [attempt]);

  const retry = useCallback(() => {
    setState({ status: 'loading' });
    setAttempt((value) => value + 1);
  }, []);

  return { state, retry };
}
```

- [ ] **Step 3: Écrire `src/app/RequireAuth.tsx`**

```tsx
import { Navigate, Outlet } from 'react-router';
import { AppBackground } from '../components/ui/AppBackground';
import { Button } from '../components/ui/Button';
import { EmptyState } from '../components/ui/EmptyState';
import { Skeleton } from '../components/ui/Skeleton';
import { CurrentUserContext } from '../features/auth/current-user';
import { useSessionCheck } from '../features/auth/use-session-check';

// Protège les onglets. /connexion et /inscription restent publiques (hors de cette route).
export function RequireAuth() {
  const { state, retry } = useSessionCheck();

  if (state.status === 'anonymous') return <Navigate to="/connexion" replace />;

  if (state.status === 'ready') {
    return (
      <CurrentUserContext.Provider value={state.me}>
        <Outlet />
      </CurrentUserContext.Provider>
    );
  }

  return (
    <>
      <AppBackground />
      <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center gap-3 px-5" aria-busy={state.status === 'loading'}>
        {state.status === 'loading' ? (
          <>
            <span className="sr-only">Chargement…</span>
            <Skeleton className="h-10 w-40" />
            <Skeleton className="h-40" />
          </>
        ) : (
          <EmptyState title="Connexion impossible" message={state.message} action={<Button onClick={retry}>Réessayer</Button>} />
        )}
      </main>
    </>
  );
}
```

- [ ] **Step 4: Écrire `src/features/auth/AuthLayout.tsx`**

```tsx
import type { ReactNode } from 'react';
import { AppBackground } from '../../components/ui/AppBackground';
import { GlassCard } from '../../components/ui/GlassCard';
import { Logo } from '../../components/ui/Logo';

export function AuthLayout({ title, children }: { title: string; children: ReactNode }) {
  return (
    <>
      <AppBackground />
      <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center gap-6 px-5 py-10">
        <div className="text-center">
          <Logo />
        </div>
        <GlassCard className="flex flex-col gap-5">
          <h1 className="text-2xl font-semibold">{title}</h1>
          {children}
        </GlassCard>
      </main>
    </>
  );
}
```

- [ ] **Step 5: Écrire `src/features/auth/MagicLinkForm.tsx`**

```tsx
import { useState, type FormEvent } from 'react';
import { Link } from 'react-router';
import { Button } from '../../components/ui/Button';
import { ApiError } from '../../lib/api';
import { normalizeEmail, normalizeName } from '../../lib/email';
import { MESSAGES } from '../../lib/messages';
import { accountExists, sendMagicLink } from './auth-actions';

type Mode = 'signin' | 'signup';
export type Problem = { message: string; link?: { to: string; label: string } };

const INPUT_CLASS = 'glass-flat min-h-11 w-full rounded-2xl px-4 text-base font-normal text-fg';

export function MagicLinkForm({ mode, initialProblem }: { mode: Mode; initialProblem?: Problem }) {
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [sending, setSending] = useState(false);
  const [problem, setProblem] = useState<Problem | undefined>(initialProblem);
  const [sentTo, setSentTo] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setProblem(undefined);
    const cleanName = mode === 'signup' ? normalizeName(name) : null;
    if (mode === 'signup' && !cleanName) {
      setProblem({ message: MESSAGES.missingName });
      return;
    }
    const cleanEmail = normalizeEmail(email);
    if (!cleanEmail) {
      setProblem({ message: MESSAGES.invalidEmail });
      return;
    }
    setSending(true);
    try {
      const exists = await accountExists(cleanEmail);
      if (mode === 'signin' && !exists) {
        setProblem({ message: MESSAGES.noAccount, link: { to: '/inscription', label: 'Créer un compte' } });
        return;
      }
      if (mode === 'signup' && exists) {
        setProblem({ message: MESSAGES.accountExists, link: { to: '/connexion', label: 'Se connecter' } });
        return;
      }
      await sendMagicLink(cleanEmail, cleanName ?? undefined);
      setSentTo(cleanEmail);
    } catch (error) {
      setProblem({ message: error instanceof ApiError ? error.message : MESSAGES.unexpected });
    } finally {
      setSending(false);
    }
  }

  if (sentTo) {
    return (
      <div role="status" className="flex flex-col gap-4">
        <p className="font-semibold">Regarde ta boîte mail</p>
        <p className="text-fg-muted">
          Nous avons envoyé un lien à <strong className="break-words text-fg">{sentTo}</strong>. Ouvre-le sur cet appareil, dans ce
          navigateur. Il est valable quelques minutes.
        </p>
        <Button variant="secondary" onClick={() => setSentTo(null)}>
          Utiliser une autre adresse
        </Button>
      </div>
    );
  }

  return (
    <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-4">
      {mode === 'signup' && (
        <label className="flex flex-col gap-1.5 font-medium">
          Prénom
          <input
            name="name"
            autoComplete="given-name"
            value={name}
            onChange={(event) => setName(event.target.value)}
            className={INPUT_CLASS}
          />
        </label>
      )}
      <label className="flex flex-col gap-1.5 font-medium">
        Adresse e-mail
        <input
          name="email"
          type="email"
          inputMode="email"
          autoComplete="email"
          autoCapitalize="none"
          spellCheck={false}
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          className={INPUT_CLASS}
        />
      </label>
      {problem && (
        <div role="alert" className="flex flex-wrap items-center gap-x-2 rounded-2xl bg-danger px-4 py-3 text-white">
          <span>{problem.message}</span>
          {problem.link && (
            <Link to={problem.link.to} className="inline-flex min-h-11 items-center font-semibold underline">
              {problem.link.label}
            </Link>
          )}
        </div>
      )}
      <Button type="submit" disabled={sending}>
        {sending ? 'Envoi…' : mode === 'signup' ? 'Créer mon compte' : 'Recevoir mon lien'}
      </Button>
    </form>
  );
}
```

- [ ] **Step 6: Écrire `src/features/auth/LoginPage.tsx` et `src/features/auth/SignupPage.tsx`**

```tsx
import { Link, useSearchParams } from 'react-router';
import { MESSAGES } from '../../lib/messages';
import { AuthLayout } from './AuthLayout';
import { MagicLinkForm } from './MagicLinkForm';

export function LoginPage() {
  const [params] = useSearchParams();
  const linkProblem = params.get('erreur') === 'lien' ? { message: MESSAGES.linkInvalid } : undefined;
  return (
    <AuthLayout title="Se connecter">
      <MagicLinkForm mode="signin" initialProblem={linkProblem} />
      <p className="text-fg-muted">
        Pas encore de compte ?{' '}
        <Link to="/inscription" className="inline-flex min-h-11 items-center font-semibold text-fg underline">
          Créer un compte
        </Link>
      </p>
    </AuthLayout>
  );
}
```

```tsx
import { Link } from 'react-router';
import { AuthLayout } from './AuthLayout';
import { MagicLinkForm } from './MagicLinkForm';

export function SignupPage() {
  return (
    <AuthLayout title="Créer un compte">
      <MagicLinkForm mode="signup" />
      <p className="text-fg-muted">
        Déjà un compte ?{' '}
        <Link to="/connexion" className="inline-flex min-h-11 items-center font-semibold text-fg underline">
          Se connecter
        </Link>
      </p>
    </AuthLayout>
  );
}
```

- [ ] **Step 7: Remplacer `src/app/router.tsx`**

```tsx
import { createBrowserRouter, type RouteObject } from 'react-router';
import { LoginPage } from '../features/auth/LoginPage';
import { SignupPage } from '../features/auth/SignupPage';
import { MatrixPage } from '../features/matrix/MatrixPage';
import { ProfilePage } from '../features/profile/ProfilePage';
import { TasksPage } from '../features/tasks/TasksPage';
import { TodayPage } from '../features/today/TodayPage';
import { AppShell } from './AppShell';
import { NotFoundPage } from './NotFoundPage';
import { RequireAuth } from './RequireAuth';

// La page /design n'existe qu'en développement, sans connexion : en production, la branche est supprimée.
const devRoutes: RouteObject[] = import.meta.env.DEV
  ? [
      {
        path: '/design',
        element: <AppShell />,
        hydrateFallbackElement: <div className="min-h-dvh" />,
        children: [{ index: true, lazy: async () => ({ Component: (await import('../features/design/DesignPage')).DesignPage }) }],
      },
    ]
  : [];

export const router = createBrowserRouter([
  { path: '/connexion', element: <LoginPage /> },
  { path: '/inscription', element: <SignupPage /> },
  ...devRoutes,
  {
    element: <RequireAuth />,
    children: [
      {
        path: '/',
        element: <AppShell />,
        children: [
          { index: true, element: <TodayPage /> },
          { path: 'taches', element: <TasksPage /> },
          { path: 'matrice', element: <MatrixPage /> },
          { path: 'profil', element: <ProfilePage /> },
          { path: '*', element: <NotFoundPage /> },
        ],
      },
    ],
  },
]);
```

- [ ] **Step 8: Remplacer `src/features/profile/ProfilePage.tsx`**

```tsx
import { useState } from 'react';
import { useNavigate } from 'react-router';
import { Button } from '../../components/ui/Button';
import { GlassCard } from '../../components/ui/GlassCard';
import { MESSAGES } from '../../lib/messages';
import { signOut } from '../auth/auth-actions';
import { useCurrentUser } from '../auth/current-user';

export function ProfilePage() {
  const { user } = useCurrentUser();
  const navigate = useNavigate();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSignOut() {
    setPending(true);
    setError(null);
    try {
      await signOut();
      navigate('/connexion', { replace: true });
    } catch {
      setError(MESSAGES.unexpected);
      setPending(false);
    }
  }

  return (
    <>
      <h1 className="mb-5 text-2xl font-semibold">Profil</h1>
      <GlassCard className="flex flex-col gap-4">
        <div className="min-w-0">
          <p className="font-semibold">{user.name || 'Prénom non renseigné'}</p>
          <p className="break-words text-fg-muted">{user.email}</p>
        </div>
        <p className="text-fg-muted">Tes 3 questions métier arriveront à l'étape 1C.</p>
        {error && (
          <p role="alert" className="rounded-2xl bg-danger px-4 py-3 text-white">
            {error}
          </p>
        )}
        <Button variant="secondary" onClick={handleSignOut} disabled={pending}>
          {pending ? 'Déconnexion…' : 'Se déconnecter'}
        </Button>
      </GlassCard>
    </>
  );
}
```

- [ ] **Step 9: Vérifier**

Run: `npm run build && npm run lint && npm run test` → tout passe, sans avertissement `react-refresh` nouveau.

Lancer `npm run dev` et vérifier à la main (sans base, `/api/*` peut répondre 503) :
- `http://localhost:5173/connexion` affiche « Se connecter », le champ e-mail, le bouton vert « Recevoir mon lien » et le lien « Créer un compte » ;
- `http://localhost:5173/inscription` affiche « Créer un compte », les champs Prénom et Adresse e-mail, le bouton « Créer mon compte » ;
- envoyer le formulaire vide sur `/inscription` affiche « Indique ton prénom. » ; avec un prénom et `awa@` affiche « Cette adresse e-mail n'est pas valide. » ;
- `http://localhost:5173/connexion?erreur=lien` affiche « Ce lien n'est plus valable. Demande un nouveau lien. » ;
- `http://localhost:5173/` sans session renvoie vers `/connexion`, ou affiche « Connexion impossible » avec « Réessayer » si l'API répond 503 ;
- `http://localhost:5173/design` s'affiche toujours sans connexion.

- [ ] **Step 10: Commit**

```bash
git add src/features/auth src/app/RequireAuth.tsx src/app/router.tsx src/features/profile/ProfilePage.tsx
git commit -m "Étape 1B : création de compte, connexion, protection des onglets et déconnexion

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

## Point d'étape avec Steph (avant la tâche 10)

Le coordinateur guide Steph, pas à pas, dans la section 9 de la spec (étapes 1 à 3) : nouveau mot de passe `neondb_owner`, Neon Auth et lien magique sur `main`, création de `dev`, `.dev.vars` rempli, puis :

```bash
npm run secrets:init
npm run db:migrate -- dev
```

Le coordinateur ne lit jamais `.dev.vars` et n'affiche aucune valeur. Puis :
- `npm run dev`, création d'un compte de test sur `http://localhost:5173/inscription` avec une vraie adresse de Steph, clic sur le lien, arrivée sur « Ma journée », déconnexion, reconnexion ;
- « Se connecter » avec une adresse sans compte : le message s'affiche et aucun e-mail n'arrive.

---

### Task 10: Test d'isolation RLS sur la branche `dev`

**Files:**
- Create: `vitest.rls.config.ts`, `tests/rls/isolation.test.ts`

**Interfaces:**
- Consumes: la base `dev` migrée (tâches 2 et 3), `DATABASE_URL_DEV_OWNER` et `DATABASE_URL_APP` dans `.dev.vars` (jamais affichés).

- [ ] **Step 1: Créer `vitest.rls.config.ts`**

```ts
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['tests/rls/**/*.test.ts'],
    environment: 'node',
    testTimeout: 60_000,
    hookTimeout: 60_000,
    fileParallelism: false,
  },
});
```

- [ ] **Step 2: Écrire `tests/rls/isolation.test.ts`**

```ts
import { randomUUID } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { parseEnv } from 'node:util';
import { Pool, type PoolClient } from '@neondatabase/serverless';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

// Ce test n'utilise que la branche dev. Il est ignoré si ses variables manquent.
const vars = (existsSync('.dev.vars') ? parseEnv(readFileSync('.dev.vars', 'utf8')) : {}) as Record<string, string | undefined>;
const ownerUrl = vars.DATABASE_URL_DEV_OWNER;
const appUrl = vars.DATABASE_URL_APP;

const run = randomUUID().slice(0, 8);
const users = { a: `rls-a-${run}`, b: `rls-b-${run}`, admin: `rls-admin-${run}`, newcomer: `rls-new-${run}` };
const ids = {
  teamA: randomUUID(),
  teamB: randomUUID(),
  profileA: randomUUID(),
  profileB: randomUUID(),
  profileAdmin: randomUUID(),
  categoryB: randomUUID(),
  taskB: randomUUID(),
};

describe.skipIf(!ownerUrl || !appUrl)('isolation RLS (branche dev)', () => {
  let owner: Pool;
  let app: Pool;

  // Exécute fn comme l'API : rôle iwadu_app, utilisateur posé dans la transaction, puis annulation.
  async function asUser<T>(userId: string | null, fn: (client: PoolClient) => Promise<T>): Promise<T> {
    const client = await app.connect();
    try {
      await client.query('begin');
      if (userId) {
        await client.query("select set_config('app.user_id', $1, true), set_config('app.user_email', $2, true)", [userId, `${userId}@example.invalid`]);
      }
      return await fn(client);
    } finally {
      await client.query('rollback').catch(() => undefined);
      client.release();
    }
  }

  const count = async (client: PoolClient, query: string, params: unknown[] = []) =>
    Number((await client.query(query, params)).rows[0]?.count ?? -1);

  beforeAll(async () => {
    owner = new Pool({ connectionString: ownerUrl });
    app = new Pool({ connectionString: appUrl });
    await owner.query("insert into teams (id, name) values ($1, 'RLS A'), ($2, 'RLS B')", [ids.teamA, ids.teamB]);
    await owner.query(
      `insert into profiles (id, user_id, team_id, role, is_super_admin) values
        ($1, $2, $3, 'manager', false), ($4, $5, $6, 'manager', false), ($7, $8, null, 'member', true)`,
      [ids.profileA, users.a, ids.teamA, ids.profileB, users.b, ids.teamB, ids.profileAdmin, users.admin],
    );
    await owner.query("insert into categories (id, team_id, name, color) values ($1, $2, 'Secret B', 'ink')", [ids.categoryB, ids.teamB]);
    await owner.query("insert into tasks (id, team_id, title, quadrant, created_by) values ($1, $2, 'Tâche secrète B', 'do', $3)", [
      ids.taskB,
      ids.teamB,
      ids.profileB,
    ]);
  });

  afterAll(async () => {
    if (owner) {
      await owner.query('delete from tasks where team_id = any($1)', [[ids.teamA, ids.teamB]]);
      await owner.query('delete from teams where id = any($1)', [[ids.teamA, ids.teamB]]);
      await owner.query('delete from profiles where user_id = any($1)', [Object.values(users)]);
      await owner.end();
    }
    await app?.end();
  });

  it('active la RLS, sans la forcer, sur chaque table du schéma public', async () => {
    const { rows } = await owner.query(`
      select c.relname, c.relrowsecurity, c.relforcerowsecurity,
        (select count(*) from pg_policies p where p.schemaname = 'public' and p.tablename = c.relname)::int as policies
      from pg_class c join pg_namespace n on n.oid = c.relnamespace
      where n.nspname = 'public' and c.relkind = 'r'`);
    expect(rows).toHaveLength(18);
    for (const row of rows) {
      expect(row.relrowsecurity, row.relname).toBe(true);
      expect(row.relforcerowsecurity, row.relname).toBe(false);
      expect(row.policies, row.relname).toBeGreaterThan(0);
    }
  });

  it("donne à iwadu_app un rôle sans super-pouvoir", async () => {
    const { rows } = await owner.query(`
      select r.rolsuper, r.rolbypassrls,
        exists (select 1 from pg_roles s where s.rolname = 'neon_superuser' and pg_has_role(r.oid, s.oid, 'member')) as neon_superuser
      from pg_roles r where r.rolname = 'iwadu_app'`);
    expect(rows[0]).toEqual({ rolsuper: false, rolbypassrls: false, neon_superuser: false });
  });

  it("ne montre rien sans utilisateur posé", async () => {
    await asUser(null, async (client) => {
      expect(await count(client, 'select count(*) from tasks where id = $1', [ids.taskB])).toBe(0);
      expect(await count(client, 'select count(*) from profiles')).toBe(0);
    });
  });

  it("empêche A de voir les tâches, catégories et profils de B", async () => {
    await asUser(users.a, async (client) => {
      expect(await count(client, 'select count(*) from tasks where team_id = $1', [ids.teamB])).toBe(0);
      expect(await count(client, 'select count(*) from categories where team_id = $1', [ids.teamB])).toBe(0);
      expect(await count(client, 'select count(*) from profiles where id = $1', [ids.profileB])).toBe(0);
      expect(await count(client, 'select count(*) from teams where id = $1', [ids.teamB])).toBe(0);
      expect(await count(client, 'select count(*) from profiles where id = $1', [ids.profileA])).toBe(1);
    });
    await asUser(users.b, async (client) => {
      expect(await count(client, 'select count(*) from tasks where id = $1', [ids.taskB])).toBe(1);
    });
  });

  it("empêche A d'écrire dans l'espace de B", async () => {
    await expect(
      asUser(users.a, (client) =>
        client.query("insert into tasks (team_id, title, quadrant, created_by) values ($1, 'Intrusion', 'do', $2)", [ids.teamB, ids.profileA]),
      ),
    ).rejects.toThrow(/row-level security/);
    await asUser(users.a, async (client) => {
      const result = await client.query("update tasks set title = 'Modifiée' where id = $1", [ids.taskB]);
      expect(result.rowCount).toBe(0);
    });
  });

  it("empêche de se donner super-admin, un rôle ou un espace", async () => {
    await expect(asUser(users.a, (client) => client.query('update profiles set is_super_admin = true where id = $1', [ids.profileA]))).rejects.toThrow(
      /permission denied/,
    );
    await expect(asUser(users.a, (client) => client.query("update profiles set team_id = $1 where id = $2", [ids.teamB, ids.profileA]))).rejects.toThrow(
      /permission denied/,
    );
    await expect(
      asUser(users.newcomer, (client) => client.query('insert into profiles (user_id, is_super_admin) values ($1, true)', [users.newcomer])),
    ).rejects.toThrow(/row-level security/);
    await expect(
      asUser(users.newcomer, (client) => client.query('insert into profiles (user_id, team_id) values ($1, $2)', [users.newcomer, ids.teamB])),
    ).rejects.toThrow(/row-level security/);
  });

  it('laisse un nouvel utilisateur créer son propre profil simple', async () => {
    await asUser(users.newcomer, async (client) => {
      const result = await client.query("insert into profiles (user_id, full_name) values ($1, 'Nouveau')", [users.newcomer]);
      expect(result.rowCount).toBe(1);
    });
  });

  it('remplit admin_stats pour le super-admin seulement, sans contenu de tâche', async () => {
    await asUser(users.a, async (client) => {
      expect(await count(client, 'select count(*) from admin_stats')).toBe(0);
    });
    await asUser(users.admin, async (client) => {
      const { rows } = await client.query('select * from admin_stats where profile_id = $1', [ids.profileB]);
      expect(rows).toHaveLength(1);
      expect(Number(rows[0].tasks_todo)).toBe(1);
      expect(Object.keys(rows[0])).not.toContain('title');
    });
  });

  it("répond à account_exists sans donner accès aux utilisateurs de Neon Auth", async () => {
    await asUser(null, async (client) => {
      const { rows } = await client.query("select public.account_exists('personne-inconnue@example.invalid') as exists");
      expect(rows[0]?.exists).toBe(false);
    });
    await expect(asUser(null, (client) => client.query('select 1 from neon_auth."user" limit 1'))).rejects.toThrow(/permission denied/);
  });
});
```

- [ ] **Step 3: Lancer le test**

Run: `npm run test:rls`
Expected: 9 tests PASS. Sans `.dev.vars` complet : 9 tests ignorés (skipped), sans erreur.

Si un test échoue, ne pas affaiblir le test : corriger la cause par une **nouvelle** migration (`npx drizzle-kit generate --custom --name=<nom>`), l'appliquer avec `npm run db:migrate -- dev`, et relancer. Ne jamais modifier une migration déjà appliquée. Ne jamais afficher une valeur de `.dev.vars` dans le rapport.

- [ ] **Step 4: Vérifier et commit**

Run: `npm run build && npm run lint && npm run test` → tout passe.

```bash
git add vitest.rls.config.ts tests/rls
git commit -m "Étape 1B : test d'isolation RLS sur la branche dev

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

## Après les tâches (coordinateur)

1. Revue finale de toute la branche (`git merge-base main HEAD`..`HEAD`).
2. Vérification Playwright, à 360 et 1280 px, en clair et en sombre : `/connexion`, `/inscription`, le renvoi vers `/connexion` sans session, « Se connecter » avec une adresse sans compte (message et lien vers `/inscription`), le message « Regarde ta boîte mail ».
3. Avec Steph : `npm run db:migrate -- main`, puis la section 9, étape 4, de la spec (Vercel). L'envoi sur GitHub se fait seulement après accord de Steph, et Vercel publie depuis GitHub.
4. Test final de Steph sur son téléphone (section 10 de la spec).
