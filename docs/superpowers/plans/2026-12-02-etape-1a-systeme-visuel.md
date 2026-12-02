# Étape 1A — Système visuel : plan d'implémentation

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Construire le projet front d'Iwadu Focus avec tout son système visuel (couleurs, verre, composants, graphiques, animations, mise en page mobile first) et une page `/design` visible uniquement en développement.

**Architecture:** SPA Vite + React 18 + TypeScript strict. Tailwind CSS v4 lit les jetons de couleur via `@theme` dans `src/styles/tokens.css`. Le mode clair et le mode sombre reposent sur des variables CSS sémantiques (`--fg`, `--glass-bg`…). Les calculs (formatage, contraste, géométrie des graphiques) sont des fonctions pures dans `src/lib/`, testées avec Vitest. Les composants React ne contiennent pas de logique de calcul.

**Tech Stack:** React 18, React Router 7, TypeScript 5 (strict), Vite, Tailwind CSS 4 (`@tailwindcss/vite`), Vitest, ESLint 9 (flat config, typescript-eslint), `@fontsource-variable/inter`, `@fontsource/poppins`.

**Spec:** `docs/superpowers/specs/2026-12-02-etape-1a-systeme-visuel-design.md`

## Global Constraints

- Lire `CLAUDE.md` avant de commencer : ses règles s'appliquent à toutes les tâches.
- Node ≥ 20. Shell : Git Bash sous Windows. Racine du projet : `d:\APPLICATION\Projet perso\iwadu-focus`.
- Nom du package npm : `iwadu-focus`.
- Couleurs exactes : attention `#FFC21A`, attention-text `#8A5A00`, danger `#DC2626`, success `#16A34A`, success-strong `#15803D`, ink `#091C18`. Ces valeurs n'apparaissent que dans `src/styles/tokens.css` (exception : le tableau des contrastes de `/design`, qui les affiche).
- Verre clair : `background: rgba(255,255,255,.55)`, `backdrop-filter: blur(18px) saturate(140%)`, bordure `1px rgba(255,255,255,.7)`, `border-radius: 20px`, ombre `0 8px 32px rgba(9,28,24,.08)`. Verre sombre : fond `rgba(255,255,255,.08)`, bordure `rgba(255,255,255,.14)`, fond d'app `#091C18`.
- Fond de l'app : dégradé `#FFF4CC` → `#DDF5E5` → `#FDE2E2`, avec 3 grandes taches floues fixes.
- Jamais de flou imbriqué. Un fond opaque de secours est prévu via `@supports not (backdrop-filter: blur(1px))` et `prefers-reduced-transparency`.
- Jamais de texte jaune `#FFC21A` sur fond clair. Texte sur jaune : toujours encre.
- Animations : 150 à 400 ms, `transform` et `opacity` uniquement. Toutes coupées par `prefers-reduced-motion`. Deux exceptions justifiées :
  - le remplissage de l'anneau anime `stroke-dashoffset` (un seul petit élément SVG) ;
  - l'onde du micro et le reflet du squelette tournent en boucle tant que l'état dure.
- Zones tactiles ≥ 44 px (`min-h-11` / `size-11`), champs de saisie en 16 px, `:focus-visible` visible.
- Interface en français, code en anglais. Montants : `25 000 FCFA` avec des espaces insécables (`\u00A0`).
- Pas de nouvelle dépendance en dehors de celles listées dans la tâche 1. Pas de bibliothèque `motion` ni de bibliothèque de graphiques.
- Commits : message en français `Étape 1A : <résumé>`, terminé par la ligne `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`. **Ne pas pousser** sur GitHub avant que Steph ait validé `/design`.

## Structure des fichiers

```
index.html
package.json, tsconfig.json, vite.config.ts, vitest.config.ts, eslint.config.js
public/_redirects
src/main.tsx                         point d'entrée, polices, routeur
src/styles/index.css                 importe tailwind + jetons + verre + mouvements, couche base
src/styles/tokens.css                @theme Tailwind + variables clair/sombre
src/styles/glass.css                 .glass, .glass-flat, .glass-strong, surfaces, fond, feuille
src/styles/motion.css                @keyframes + classes animate-*, reduced-motion
src/lib/cx.ts                        assemblage de classes
src/lib/format.ts (+ .test.ts)       formatFcfa, formatDuration
src/lib/color.ts (+ .test.ts)        relativeLuminance, contrastRatio
src/lib/types.ts                     Quadrant, TaskStatus, QUADRANTS, TASK_STATUSES
src/lib/labels.ts                    libellés français des quadrants et statuts
src/lib/charts.ts (+ .test.ts)       ringOffset, timeBarLevel, barRatio, donutSegments, sparklineCoords
src/components/ui/icons.tsx          icônes SVG
src/components/ui/AppBackground.tsx  fond dégradé + taches
src/components/ui/Button.tsx, Badge.tsx, StatusChip.tsx, GlassCard.tsx, GlassBar.tsx,
                  Skeleton.tsx, Logo.tsx, EmptyState.tsx, MicButton.tsx, GlassSheet.tsx,
                  TaskCard.tsx, QuadrantCard.tsx
src/components/charts/ProgressRing.tsx, TimeBar.tsx, QuadrantDonut.tsx, Sparkline.tsx
src/app/nav.ts, AppShell.tsx, router.tsx, NotFoundPage.tsx
src/features/today/TodayPage.tsx
src/features/tasks/TasksPage.tsx
src/features/matrix/MatrixPage.tsx
src/features/profile/ProfilePage.tsx
src/features/design/DesignPage.tsx, ThemeSwitch.tsx
```

---

### Task 1: Projet, outils et formatage

**Files:**
- Create: `package.json`, `tsconfig.json`, `vite.config.ts`, `vitest.config.ts`, `eslint.config.js`, `index.html`, `public/_redirects`, `src/main.tsx` (provisoire), `src/lib/cx.ts`, `src/lib/format.ts`
- Test: `src/lib/format.test.ts`

**Interfaces:**
- Produces : `cx(...parts: Array<string | false | null | undefined>): string` ; `formatFcfa(amount: number): string` ; `formatDuration(minutes: number): string` ; les scripts `npm run dev | build | lint | test`.

- [ ] **Step 1 : Créer `package.json`**

```json
{
  "name": "iwadu-focus",
  "private": true,
  "version": "0.1.0",
  "type": "module",
  "engines": { "node": ">=20" },
  "scripts": {
    "dev": "vite --host",
    "build": "tsc --noEmit && vite build",
    "preview": "vite preview --host",
    "lint": "eslint .",
    "test": "vitest run"
  }
}
```

- [ ] **Step 2 : Installer les dépendances**

Run :
```bash
npm install react@18 react-dom@18 react-router@7 @fontsource-variable/inter @fontsource/poppins
npm install -D vite @vitejs/plugin-react typescript @types/react@18 @types/react-dom@18 @types/node tailwindcss @tailwindcss/vite vitest eslint @eslint/js typescript-eslint eslint-plugin-react-hooks eslint-plugin-react-refresh globals
```
Expected : `added N packages`, sans erreur `ERESOLVE`. Si `ERESOLVE` apparaît à cause de React 18, relancer la même commande avec `--legacy-peer-deps` et le noter dans le rapport.

- [ ] **Step 3 : Créer les fichiers de configuration**

`tsconfig.json` :
```json
{
  "compilerOptions": {
    "target": "ES2022",
    "lib": ["ES2022", "DOM", "DOM.Iterable"],
    "module": "ESNext",
    "moduleResolution": "bundler",
    "jsx": "react-jsx",
    "strict": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "noFallthroughCasesInSwitch": true,
    "noUncheckedIndexedAccess": true,
    "isolatedModules": true,
    "verbatimModuleSyntax": true,
    "skipLibCheck": true,
    "noEmit": true,
    "types": ["vite/client", "node"]
  },
  "include": ["src", "vite.config.ts", "vitest.config.ts"]
}
```

`vite.config.ts` :
```ts
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
});
```

`vitest.config.ts` :
```ts
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['src/**/*.test.ts'],
    environment: 'node',
  },
});
```

`eslint.config.js` :
```js
import js from '@eslint/js';
import globals from 'globals';
import reactHooks from 'eslint-plugin-react-hooks';
import reactRefresh from 'eslint-plugin-react-refresh';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  { ignores: ['dist', '.wrangler', 'node_modules'] },
  {
    extends: [js.configs.recommended, ...tseslint.configs.strict],
    files: ['**/*.{ts,tsx}'],
    languageOptions: { ecmaVersion: 2022, globals: globals.browser },
    plugins: { 'react-hooks': reactHooks, 'react-refresh': reactRefresh },
    rules: {
      'react-hooks/rules-of-hooks': 'error',
      'react-hooks/exhaustive-deps': 'warn',
      'react-refresh/only-export-components': ['warn', { allowConstantExport: true }],
    },
  },
);
```

`index.html` :
```html
<!doctype html>
<html lang="fr">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
    <meta name="theme-color" content="#FFF4CC" media="(prefers-color-scheme: light)" />
    <meta name="theme-color" content="#091C18" media="(prefers-color-scheme: dark)" />
    <title>Iwadu Focus</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
```

`public/_redirects` :
```
/* /index.html 200
```

`src/main.tsx` (provisoire, remplacé à la tâche 7) :
```tsx
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

const rootElement = document.getElementById('root');
if (!rootElement) throw new Error('Élément #root introuvable');

createRoot(rootElement).render(
  <StrictMode>
    <p>Iwadu Focus</p>
  </StrictMode>,
);
```

`src/lib/cx.ts` :
```ts
export function cx(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(' ');
}
```

- [ ] **Step 4 : Écrire les tests de formatage (ils doivent échouer)**

`src/lib/format.test.ts` :
```ts
import { describe, expect, it } from 'vitest';
import { formatDuration, formatFcfa } from './format';

const NB = '\u00A0';

describe('formatFcfa', () => {
  it('sépare les milliers avec une espace insécable', () => {
    expect(formatFcfa(25000)).toBe(`25${NB}000${NB}FCFA`);
  });
  it('gère les millions', () => {
    expect(formatFcfa(1250000)).toBe(`1${NB}250${NB}000${NB}FCFA`);
  });
  it('ne sépare pas les petits montants', () => {
    expect(formatFcfa(999)).toBe(`999${NB}FCFA`);
    expect(formatFcfa(0)).toBe(`0${NB}FCFA`);
  });
  it('arrondit au franc entier', () => {
    expect(formatFcfa(1234.6)).toBe(`1${NB}235${NB}FCFA`);
  });
  it('garde le signe des montants négatifs', () => {
    expect(formatFcfa(-5000)).toBe(`-5${NB}000${NB}FCFA`);
  });
});

describe('formatDuration', () => {
  it('affiche les minutes seules sous une heure', () => {
    expect(formatDuration(45)).toBe(`45${NB}min`);
    expect(formatDuration(0)).toBe(`0${NB}min`);
  });
  it('affiche les heures pleines sans minutes', () => {
    expect(formatDuration(60)).toBe(`1${NB}h`);
  });
  it('affiche heures et minutes sur deux chiffres', () => {
    expect(formatDuration(390)).toBe(`6${NB}h${NB}30`);
    expect(formatDuration(125)).toBe(`2${NB}h${NB}05`);
  });
  it('ramène les valeurs négatives à zéro', () => {
    expect(formatDuration(-10)).toBe(`0${NB}min`);
  });
});
```

- [ ] **Step 5 : Vérifier l'échec**

Run : `npm run test`
Expected : FAIL, `Failed to resolve import "./format"` ou une erreur équivalente.

- [ ] **Step 6 : Implémenter `src/lib/format.ts`**

```ts
const NB = '\u00A0';

export function formatFcfa(amount: number): string {
  const rounded = Math.round(amount);
  const grouped = String(rounded).replace(/\B(?=(\d{3})+(?!\d))/g, NB);
  return `${grouped}${NB}FCFA`;
}

export function formatDuration(minutes: number): string {
  const total = Math.max(0, Math.round(minutes));
  const hours = Math.floor(total / 60);
  const rest = total % 60;
  if (hours === 0) return `${rest}${NB}min`;
  if (rest === 0) return `${hours}${NB}h`;
  return `${hours}${NB}h${NB}${String(rest).padStart(2, '0')}`;
}
```

- [ ] **Step 7 : Vérifier**

Run : `npm run test && npm run lint && npm run build`
Expected : 9 tests PASS, lint sans erreur, build qui produit `dist/index.html`.

- [ ] **Step 8 : Commit**

```bash
git add -A
git commit -m "Étape 1A : projet Vite, outils et formatage FCFA

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 2: Jetons, verre, mouvements, types et contraste

**Files:**
- Create: `src/styles/index.css`, `src/styles/tokens.css`, `src/styles/glass.css`, `src/styles/motion.css`, `src/lib/types.ts`, `src/lib/labels.ts`, `src/lib/color.ts`, `src/components/ui/AppBackground.tsx`
- Modify: `src/main.tsx`
- Test: `src/lib/color.test.ts`

**Interfaces:**
- Consumes : rien.
- Produces :
  - classes Tailwind `bg-attention`, `bg-attention-text`, `text-attention-text`, `bg-danger`, `text-danger`, `bg-success`, `border-success`, `bg-success-strong`, `bg-ink`, `text-ink`, `text-fg`, `bg-fg`, `border-fg`, `text-fg-muted`, `text-attention-fg`, `font-sans`, `font-display` ;
  - classes CSS `.glass`, `.glass-flat`, `.glass-strong`, `.surface-light`, `.surface-dark`, `.glass-sheet`, `.app-bg`, `.app-blob*`, `.animate-land`, `.animate-check`, `.animate-sheet-up`, `.animate-fade`, `.animate-wave`, `.animate-shimmer`, `.animate-grow-x`, `.animate-ring` (cette dernière lit la variable `--ring-from`) ;
  - attribut `data-theme="light" | "dark"` sur `<html>` pour forcer le mode ;
  - `type Quadrant = 'do' | 'plan' | 'delegate' | 'later'`, `QUADRANTS: readonly Quadrant[]`, `type TaskStatus = 'todo' | 'in_progress' | 'in_review' | 'done'`, `TASK_STATUSES` ;
  - `QUADRANT_LABELS: Record<Quadrant, string>`, `STATUS_LABELS: Record<TaskStatus, string>` ;
  - `relativeLuminance(hex: string): number`, `contrastRatio(a: string, b: string): number` ;
  - `<AppBackground />`.

- [ ] **Step 1 : Écrire les tests de contraste (ils doivent échouer)**

`src/lib/color.test.ts` :
```ts
import { describe, expect, it } from 'vitest';
import { contrastRatio, relativeLuminance } from './color';

describe('contrastRatio', () => {
  it('donne 21 entre blanc et noir', () => {
    expect(contrastRatio('#FFFFFF', '#000000')).toBeCloseTo(21, 5);
  });
  it('donne 1 pour deux couleurs identiques', () => {
    expect(contrastRatio('#FFC21A', '#FFC21A')).toBeCloseTo(1, 5);
  });
  it("ne dépend pas de l'ordre", () => {
    expect(contrastRatio('#091C18', '#FFC21A')).toBeCloseTo(contrastRatio('#FFC21A', '#091C18'), 10);
  });
  it('confirme les ratios de CLAUDE.md', () => {
    const inkOnYellow = contrastRatio('#091C18', '#FFC21A');
    expect(inkOnYellow).toBeGreaterThan(10.5);
    expect(inkOnYellow).toBeLessThan(11.3);
    const whiteOnRed = contrastRatio('#FFFFFF', '#DC2626');
    expect(whiteOnRed).toBeGreaterThan(4.7);
    expect(whiteOnRed).toBeLessThan(4.9);
    const whiteOnGreen = contrastRatio('#FFFFFF', '#15803D');
    expect(whiteOnGreen).toBeGreaterThan(4.9);
    expect(whiteOnGreen).toBeLessThan(5.1);
    const darkYellowOnWhite = contrastRatio('#8A5A00', '#FFFFFF');
    expect(darkYellowOnWhite).toBeGreaterThan(5.5);
    expect(darkYellowOnWhite).toBeLessThan(6.3);
  });
  it('accepte les codes sans dièse et en minuscules', () => {
    expect(relativeLuminance('ffffff')).toBeCloseTo(1, 5);
  });
  it('refuse une couleur invalide', () => {
    expect(() => relativeLuminance('#FFF')).toThrow('Couleur invalide');
  });
});
```

- [ ] **Step 2 : Vérifier l'échec**

Run : `npm run test`
Expected : FAIL sur `./color` introuvable.

- [ ] **Step 3 : Implémenter `src/lib/color.ts`**

```ts
function channel(value: number): number {
  const s = value / 255;
  return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}

export function relativeLuminance(hex: string): number {
  const match = /^#?([0-9a-f]{6})$/i.exec(hex);
  if (!match || !match[1]) throw new Error(`Couleur invalide : ${hex}`);
  const n = parseInt(match[1], 16);
  const r = (n >> 16) & 255;
  const g = (n >> 8) & 255;
  const b = n & 255;
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

export function contrastRatio(a: string, b: string): number {
  const la = relativeLuminance(a);
  const lb = relativeLuminance(b);
  const [high, low] = la > lb ? [la, lb] : [lb, la];
  return (high + 0.05) / (low + 0.05);
}
```

- [ ] **Step 4 : Vérifier**

Run : `npm run test`
Expected : tous les tests PASS (format + color).

- [ ] **Step 5 : Créer `src/lib/types.ts` et `src/lib/labels.ts`**

`src/lib/types.ts` :
```ts
export const QUADRANTS = ['do', 'plan', 'delegate', 'later'] as const;
export type Quadrant = (typeof QUADRANTS)[number];

export const TASK_STATUSES = ['todo', 'in_progress', 'in_review', 'done'] as const;
export type TaskStatus = (typeof TASK_STATUSES)[number];
```

`src/lib/labels.ts` :
```ts
import type { Quadrant, TaskStatus } from './types';

export const QUADRANT_LABELS: Record<Quadrant, string> = {
  do: "Faire aujourd'hui",
  plan: 'Planifier',
  delegate: 'Déléguer',
  later: 'Reporter',
};

export const STATUS_LABELS: Record<TaskStatus, string> = {
  todo: 'À faire',
  in_progress: 'En cours',
  in_review: 'En validation',
  done: 'Terminée',
};
```

- [ ] **Step 6 : Créer `src/styles/tokens.css`**

```css
@theme {
  --color-attention: #FFC21A;
  --color-attention-text: #8A5A00;
  --color-danger: #DC2626;
  --color-success: #16A34A;
  --color-success-strong: #15803D;
  --color-ink: #091C18;
  --font-sans: "Inter Variable", system-ui, sans-serif;
  --font-display: "Poppins", system-ui, sans-serif;
}

@theme inline {
  --color-fg: var(--fg);
  --color-fg-muted: var(--fg-muted);
  --color-attention-fg: var(--attention-fg);
}

:root {
  color-scheme: light;
  --fg: #091C18;
  --fg-muted: #52615D;
  --attention-fg: #8A5A00;
  --focus-ring: #091C18;
  --glass-bg: rgba(255, 255, 255, 0.55);
  --glass-border: rgba(255, 255, 255, 0.7);
  --glass-shadow: 0 8px 32px rgba(9, 28, 24, 0.08);
  --glass-fallback: #F7F8F4;
  --glass-strong-bg: rgba(9, 28, 24, 0.8);
  --bg-solid: #EEF7EC;
  --app-bg: linear-gradient(135deg, #FFF4CC 0%, #DDF5E5 55%, #FDE2E2 100%);
  --blob-1: #FFE38A;
  --blob-2: #BDEBCB;
  --blob-3: #FBC9C9;
  --blob-opacity: 0.6;
}

@media (prefers-color-scheme: dark) {
  :root:not([data-theme="light"]) {
    color-scheme: dark;
    --fg: #FFFFFF;
    --fg-muted: rgba(255, 255, 255, 0.72);
    --attention-fg: #FFC21A;
    --focus-ring: #FFFFFF;
    --glass-bg: rgba(255, 255, 255, 0.08);
    --glass-border: rgba(255, 255, 255, 0.14);
    --glass-shadow: 0 8px 32px rgba(0, 0, 0, 0.3);
    --glass-fallback: #13302A;
    --glass-strong-bg: rgba(255, 255, 255, 0.18);
    --bg-solid: #091C18;
    --app-bg: #091C18;
    --blob-opacity: 0.12;
  }
}

:root[data-theme="dark"] {
  color-scheme: dark;
  --fg: #FFFFFF;
  --fg-muted: rgba(255, 255, 255, 0.72);
  --attention-fg: #FFC21A;
  --focus-ring: #FFFFFF;
  --glass-bg: rgba(255, 255, 255, 0.08);
  --glass-border: rgba(255, 255, 255, 0.14);
  --glass-shadow: 0 8px 32px rgba(0, 0, 0, 0.3);
  --glass-fallback: #13302A;
  --glass-strong-bg: rgba(255, 255, 255, 0.18);
  --bg-solid: #091C18;
  --app-bg: #091C18;
  --blob-opacity: 0.12;
}
```

- [ ] **Step 7 : Créer `src/styles/glass.css`**

```css
@layer components {
  .glass {
    background: var(--glass-bg);
    -webkit-backdrop-filter: blur(18px) saturate(140%);
    backdrop-filter: blur(18px) saturate(140%);
    border: 1px solid var(--glass-border);
    border-radius: 20px;
    box-shadow: var(--glass-shadow);
  }

  .glass-flat {
    background: var(--glass-bg);
    border: 1px solid var(--glass-border);
  }

  .glass-strong {
    background: var(--glass-strong-bg);
    -webkit-backdrop-filter: blur(18px) saturate(140%);
    backdrop-filter: blur(18px) saturate(140%);
    border: 1px solid rgba(255, 255, 255, 0.14);
    border-radius: 20px;
    box-shadow: var(--glass-shadow);
  }

  /* Jamais de flou imbriqué. */
  :is(.glass, .glass-strong) :is(.glass, .glass-strong) {
    -webkit-backdrop-filter: none;
    backdrop-filter: none;
    box-shadow: none;
  }

  /* Surfaces à couleur fixe : on y force les variables du mode correspondant. */
  .surface-light {
    --fg: #091C18;
    --fg-muted: #3E4C48;
    --attention-fg: #8A5A00;
    --focus-ring: #091C18;
    --glass-bg: rgba(255, 255, 255, 0.55);
    --glass-border: rgba(255, 255, 255, 0.7);
    color: var(--fg);
  }

  .surface-dark {
    --fg: #FFFFFF;
    --fg-muted: rgba(255, 255, 255, 0.72);
    --attention-fg: #FFC21A;
    --focus-ring: #FFFFFF;
    --glass-bg: rgba(255, 255, 255, 0.08);
    --glass-border: rgba(255, 255, 255, 0.14);
    color: var(--fg);
  }

  .app-bg {
    background: var(--app-bg);
  }

  .app-blob {
    position: absolute;
    border-radius: 9999px;
    filter: blur(80px);
    opacity: var(--blob-opacity);
  }
  .app-blob-1 { width: 60vmax; height: 60vmax; top: -20vmax; left: -15vmax; background: var(--blob-1); }
  .app-blob-2 { width: 50vmax; height: 50vmax; bottom: -15vmax; right: -15vmax; background: var(--blob-2); }
  .app-blob-3 { width: 35vmax; height: 35vmax; top: 40%; left: 55%; background: var(--blob-3); }

  .glass-sheet {
    margin: auto auto 0;
    width: 100%;
    max-width: 100%;
    padding: 0;
    color: var(--fg);
    border-radius: 20px 20px 0 0;
    padding-bottom: env(safe-area-inset-bottom);
  }
  .glass-sheet::backdrop {
    background: rgba(9, 28, 24, 0.35);
  }
  @media (min-width: 768px) {
    .glass-sheet {
      margin: auto;
      max-width: 32rem;
      border-radius: 20px;
      padding-bottom: 0;
    }
  }

  @supports not ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px))) {
    .glass { background: var(--glass-fallback); }
    .glass-strong { background: #091C18; }
  }

  @media (prefers-reduced-transparency: reduce) {
    .glass, .glass-strong {
      -webkit-backdrop-filter: none;
      backdrop-filter: none;
    }
    .glass { background: var(--glass-fallback); }
    .glass-strong { background: #091C18; }
  }
}
```

- [ ] **Step 8 : Créer `src/styles/motion.css`**

```css
@keyframes land {
  from { opacity: 0; transform: translateY(-24px) scale(0.96); }
  to { opacity: 1; transform: none; }
}
@keyframes check-pop {
  0% { transform: scale(0.6); opacity: 0; }
  60% { transform: scale(1.15); opacity: 1; }
  100% { transform: scale(1); opacity: 1; }
}
@keyframes sheet-up {
  from { transform: translateY(100%); }
  to { transform: none; }
}
@keyframes pop-in {
  from { opacity: 0; transform: scale(0.96); }
  to { opacity: 1; transform: none; }
}
@keyframes fade {
  from { opacity: 0; }
  to { opacity: 1; }
}
@keyframes wave {
  from { transform: scale(1); opacity: 0.5; }
  to { transform: scale(1.6); opacity: 0; }
}
@keyframes shimmer {
  0%, 100% { opacity: 0.55; }
  50% { opacity: 1; }
}
@keyframes grow-x {
  from { transform: scaleX(0); }
}
@keyframes ring-fill {
  from { stroke-dashoffset: var(--ring-from); }
}

@layer utilities {
  .animate-land { animation: land 360ms cubic-bezier(0.2, 0.8, 0.2, 1) both; }
  .animate-check { animation: check-pop 320ms cubic-bezier(0.3, 1.6, 0.5, 1) both; }
  .animate-sheet-up { animation: sheet-up 300ms cubic-bezier(0.2, 0.8, 0.2, 1) both; }
  @media (min-width: 768px) {
    .animate-sheet-up { animation-name: pop-in; animation-duration: 200ms; }
  }
  .animate-fade { animation: fade 180ms ease-out both; }
  .animate-wave { animation: wave 1200ms ease-out infinite; }
  .animate-shimmer { animation: shimmer 1400ms ease-in-out infinite; }
  .animate-grow-x { transform-origin: left; animation: grow-x 400ms ease-out both; }
  .animate-ring { animation: ring-fill 400ms ease-out both; }
}

@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
  }
}
```

- [ ] **Step 9 : Créer `src/styles/index.css`**

```css
@import "tailwindcss";
@import "./tokens.css";
@import "./glass.css";
@import "./motion.css";

@layer base {
  html {
    background-color: var(--bg-solid);
    -webkit-text-size-adjust: 100%;
  }
  body {
    margin: 0;
    min-height: 100dvh;
    font-family: var(--font-sans);
    color: var(--fg);
    -webkit-font-smoothing: antialiased;
  }
  h1, h2, h3 {
    font-family: var(--font-display);
  }
  input, textarea, select {
    font-size: 16px;
  }
  :focus-visible {
    outline: 2px solid var(--focus-ring);
    outline-offset: 2px;
  }
}
```

- [ ] **Step 10 : Créer `src/components/ui/AppBackground.tsx`**

```tsx
export function AppBackground() {
  return (
    <div aria-hidden="true" className="app-bg pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      <span className="app-blob app-blob-1" />
      <span className="app-blob app-blob-2" />
      <span className="app-blob app-blob-3" />
    </div>
  );
}
```

- [ ] **Step 11 : Brancher styles, polices et fond dans `src/main.tsx` (provisoire)**

```tsx
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/inter';
import '@fontsource/poppins/600.css';
import './styles/index.css';
import { AppBackground } from './components/ui/AppBackground';

const rootElement = document.getElementById('root');
if (!rootElement) throw new Error('Élément #root introuvable');

createRoot(rootElement).render(
  <StrictMode>
    <AppBackground />
    <div className="glass m-6 p-6">
      <h1 className="text-2xl font-semibold">Iwadu Focus</h1>
      <p className="text-fg-muted">Fond et verre</p>
    </div>
  </StrictMode>,
);
```

- [ ] **Step 12 : Vérifier**

Run : `npm run test && npm run lint && npm run build`
Expected : tous les tests PASS, lint sans erreur, build OK. Le CSS de `dist/assets/*.css` contient `backdrop-filter` et `--color-attention`.
Contrôle : `grep -l "color-attention" dist/assets/*.css` affiche un fichier.

- [ ] **Step 13 : Commit**

```bash
git add -A
git commit -m "Étape 1A : jetons de couleur, verre, animations et contrastes

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 3: Composants de base

**Files:**
- Create: `src/components/ui/icons.tsx`, `Button.tsx`, `Badge.tsx`, `StatusChip.tsx`, `GlassCard.tsx`, `GlassBar.tsx`, `Skeleton.tsx`, `Logo.tsx`, `EmptyState.tsx`, `MicButton.tsx` (tous dans `src/components/ui/`)

**Interfaces:**
- Consumes : `cx` (tâche 1) ; `TaskStatus` et `STATUS_LABELS` (tâche 2) ; les classes `.glass` et `.glass-flat` et les classes `animate-*` (tâche 2).
- Produces :
  - `IconToday`, `IconList`, `IconGrid`, `IconUser`, `IconMic`, `IconCheck` : `(props: SVGProps<SVGSVGElement>) => JSX` ;
  - `Button` : props `ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'secondary' | 'danger' }` ;
  - `Badge` : `{ tone: 'attention' | 'danger' | 'success'; children: ReactNode; className?: string }` ;
  - `StatusChip` : `{ status: TaskStatus; onClick?: () => void }` ;
  - `GlassCard` : `HTMLAttributes<HTMLDivElement>` ;
  - `GlassBar` : `{ label: string; children: ReactNode; className?: string }` ;
  - `Skeleton` : `{ className?: string }` ;
  - `Logo` : `{ className?: string }` ;
  - `EmptyState` : `{ title: string; message: string; action?: ReactNode }` ;
  - `MicButton` : `{ recording?: boolean; onClick: () => void; className?: string }`.

- [ ] **Step 1 : `icons.tsx`**

```tsx
import type { SVGProps } from 'react';

type IconProps = SVGProps<SVGSVGElement>;

function Svg({ children, ...props }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      width="24"
      height="24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      {...props}
    >
      {children}
    </svg>
  );
}

export function IconToday(props: IconProps) {
  return (
    <Svg {...props}>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
    </Svg>
  );
}

export function IconList(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01" />
    </Svg>
  );
}

export function IconGrid(props: IconProps) {
  return (
    <Svg {...props}>
      <rect x="3" y="3" width="7" height="7" rx="1.5" />
      <rect x="14" y="3" width="7" height="7" rx="1.5" />
      <rect x="3" y="14" width="7" height="7" rx="1.5" />
      <rect x="14" y="14" width="7" height="7" rx="1.5" />
    </Svg>
  );
}

export function IconUser(props: IconProps) {
  return (
    <Svg {...props}>
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21a8 8 0 0 1 16 0" />
    </Svg>
  );
}

export function IconMic(props: IconProps) {
  return (
    <Svg {...props}>
      <rect x="9" y="2" width="6" height="12" rx="3" />
      <path d="M5 11a7 7 0 0 0 14 0M12 18v4" />
    </Svg>
  );
}

export function IconCheck(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M5 12.5l4.5 4.5L19 7.5" />
    </Svg>
  );
}
```

- [ ] **Step 2 : `Button.tsx`**

```tsx
import type { ButtonHTMLAttributes } from 'react';
import { cx } from '../../lib/cx';

export type ButtonVariant = 'primary' | 'secondary' | 'danger';

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary: 'bg-success-strong text-white',
  secondary: 'glass-flat text-fg',
  danger: 'bg-danger text-white',
};

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: ButtonVariant };

export function Button({ variant = 'primary', className, type = 'button', ...rest }: ButtonProps) {
  return (
    <button
      type={type}
      className={cx(
        'inline-flex min-h-11 items-center justify-center gap-2 rounded-2xl px-5 text-base font-semibold transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50',
        VARIANT_CLASSES[variant],
        className,
      )}
      {...rest}
    />
  );
}
```

- [ ] **Step 3 : `Badge.tsx` et `StatusChip.tsx`**

`Badge.tsx` :
```tsx
import type { ReactNode } from 'react';
import { cx } from '../../lib/cx';

export type BadgeTone = 'attention' | 'danger' | 'success';

const TONE_CLASSES: Record<BadgeTone, string> = {
  attention: 'bg-attention text-ink',
  danger: 'bg-danger text-white',
  success: 'bg-success text-ink',
};

export function Badge({ tone, children, className }: { tone: BadgeTone; children: ReactNode; className?: string }) {
  return (
    <span className={cx('inline-flex min-h-6 items-center rounded-full px-2.5 text-sm font-semibold', TONE_CLASSES[tone], className)}>
      {children}
    </span>
  );
}
```

`StatusChip.tsx` :
```tsx
import { STATUS_LABELS } from '../../lib/labels';
import type { TaskStatus } from '../../lib/types';
import { cx } from '../../lib/cx';

const STATUS_CLASSES: Record<TaskStatus, string> = {
  todo: 'glass-flat text-fg',
  in_progress: 'border-2 border-fg text-fg',
  in_review: 'bg-attention text-ink',
  done: 'bg-success text-ink',
};

export function StatusChip({ status, onClick }: { status: TaskStatus; onClick?: () => void }) {
  const chip = (
    <span className={cx('inline-flex min-h-6 items-center rounded-full px-2.5 text-sm font-semibold', STATUS_CLASSES[status])}>
      {STATUS_LABELS[status]}
    </span>
  );
  if (!onClick) return chip;
  return (
    <button type="button" onClick={onClick} className="inline-flex min-h-11 items-center" aria-label={`Statut : ${STATUS_LABELS[status]}. Changer le statut`}>
      {chip}
    </button>
  );
}
```

- [ ] **Step 4 : `GlassCard.tsx`, `GlassBar.tsx`, `Skeleton.tsx`, `Logo.tsx`**

`GlassCard.tsx` :
```tsx
import type { HTMLAttributes } from 'react';
import { cx } from '../../lib/cx';

export function GlassCard({ className, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cx('glass p-5', className)} {...rest} />;
}
```

`GlassBar.tsx` :
```tsx
import type { ReactNode } from 'react';
import { cx } from '../../lib/cx';

export function GlassBar({ label, children, className }: { label: string; children: ReactNode; className?: string }) {
  return (
    <nav
      aria-label={label}
      className={cx('glass fixed inset-x-3 bottom-[calc(env(safe-area-inset-bottom)+0.75rem)] z-30 px-2 py-1.5', className)}
    >
      {children}
    </nav>
  );
}
```

`Skeleton.tsx` :
```tsx
import { cx } from '../../lib/cx';

export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden="true" className={cx('glass-flat animate-shimmer rounded-[20px]', className)} />;
}
```

`Logo.tsx` :
```tsx
import { cx } from '../../lib/cx';

export function Logo({ className }: { className?: string }) {
  return <span className={cx('font-display text-xl font-semibold tracking-tight text-fg', className)}>Iwadu Focus</span>;
}
```

- [ ] **Step 5 : `EmptyState.tsx` et `MicButton.tsx`**

`EmptyState.tsx` :
```tsx
import type { ReactNode } from 'react';
import { GlassCard } from './GlassCard';

export function EmptyState({ title, message, action }: { title: string; message: string; action?: ReactNode }) {
  return (
    <GlassCard className="flex flex-col items-center gap-3 py-10 text-center">
      <h2 className="text-lg font-semibold">{title}</h2>
      <p className="max-w-sm text-fg-muted">{message}</p>
      {action}
    </GlassCard>
  );
}
```

`MicButton.tsx` :
```tsx
import { cx } from '../../lib/cx';
import { IconMic } from './icons';

export function MicButton({ recording = false, onClick, className }: { recording?: boolean; onClick: () => void; className?: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={recording}
      aria-label={recording ? 'Arrêter la dictée' : 'Dicter une tâche'}
      className={cx(
        'relative z-40 grid size-16 place-items-center rounded-full bg-success-strong text-white shadow-[0_8px_24px_rgba(9,28,24,0.2)]',
        className,
      )}
    >
      {recording && <span aria-hidden="true" className="animate-wave absolute inset-0 rounded-full bg-success" />}
      <IconMic className="relative size-7" />
    </button>
  );
}
```

- [ ] **Step 6 : Vérifier**

Run : `npm run lint && npm run build`
Expected : aucune erreur (des avertissements `react-refresh` sont acceptés).

- [ ] **Step 7 : Commit**

```bash
git add -A
git commit -m "Étape 1A : composants de base (boutons, badges, verre, micro)

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 4: Feuille en verre (GlassSheet)

**Files:**
- Create: `src/components/ui/GlassSheet.tsx`

**Interfaces:**
- Consumes : `Button` (tâche 3) ; les classes `.glass`, `.glass-sheet` et `.animate-sheet-up` (tâche 2).
- Produces : `GlassSheet` : `{ open: boolean; onClose: () => void; title: string; children: ReactNode }`. Le composant utilise un `<dialog>` natif : Échap le ferme, le reste de la page devient inerte et un clic sur le fond le ferme.

- [ ] **Step 1 : Implémenter**

```tsx
import { useEffect, useId, useRef, type ReactNode } from 'react';
import { Button } from './Button';

type GlassSheetProps = { open: boolean; onClose: () => void; title: string; children: ReactNode };

export function GlassSheet({ open, onClose, title, children }: GlassSheetProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      className="glass glass-sheet animate-sheet-up"
      onClose={onClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="flex flex-col gap-4 p-6">
        <h2 id={titleId} className="text-xl font-semibold">
          {title}
        </h2>
        <div className="text-base">{children}</div>
        <Button variant="secondary" onClick={onClose} className="self-end">
          Fermer
        </Button>
      </div>
    </dialog>
  );
}
```

- [ ] **Step 2 : Vérifier**

Run : `npm run lint && npm run build`
Expected : aucune erreur. Le comportement sera vérifié à la tâche 9, sur `/design`.

- [ ] **Step 3 : Commit**

```bash
git add -A
git commit -m "Étape 1A : feuille en verre GlassSheet

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 5: Carte de tâche et carte de quadrant

**Files:**
- Create: `src/components/ui/TaskCard.tsx`, `src/components/ui/QuadrantCard.tsx`

**Interfaces:**
- Consumes : `Badge`, `StatusChip`, `IconCheck`, `IconUser` (tâche 3) ; `QUADRANT_LABELS`, `Quadrant` et `TaskStatus` (tâche 2) ; les classes `.surface-light`, `.surface-dark` et `.glass-strong` (tâche 2).
- Produces :
  - `TaskCard` : `{ title: string; dueLabel?: string; status: TaskStatus; overdue?: boolean; blocked?: boolean; details?: ReactNode; onComplete?: () => void; className?: string }` ;
  - `QuadrantCard` : `{ quadrant: Quadrant; count?: number; children?: ReactNode; className?: string }`.

- [ ] **Step 1 : `TaskCard.tsx`**

```tsx
import type { ReactNode } from 'react';
import { cx } from '../../lib/cx';
import type { TaskStatus } from '../../lib/types';
import { Badge } from './Badge';
import { IconCheck } from './icons';
import { StatusChip } from './StatusChip';

export type TaskCardProps = {
  title: string;
  dueLabel?: string;
  status: TaskStatus;
  overdue?: boolean;
  blocked?: boolean;
  details?: ReactNode;
  onComplete?: () => void;
  className?: string;
};

export function TaskCard({ title, dueLabel, status, overdue = false, blocked = false, details, onComplete, className }: TaskCardProps) {
  const done = status === 'done';
  return (
    <article className={cx('glass flex flex-col gap-2 p-4', className)}>
      <div className="flex items-start gap-3">
        <button
          type="button"
          onClick={onComplete}
          disabled={!onComplete || done}
          aria-label={done ? 'Tâche terminée' : 'Marquer comme terminée'}
          className={cx(
            'grid size-11 shrink-0 place-items-center rounded-full border-2',
            done ? 'border-success bg-success text-ink' : 'border-fg/40 text-transparent',
          )}
        >
          {done ? <IconCheck key="done" className="animate-check size-6" /> : <IconCheck className="size-5" />}
        </button>
        <div className="min-w-0 flex-1">
          <h3 className={cx('font-sans text-base font-semibold leading-snug', done && 'text-fg-muted line-through')}>{title}</h3>
          <div className="mt-1.5 flex flex-wrap items-center gap-2 text-sm">
            {dueLabel && <span className="tabular-nums text-fg-muted">{dueLabel}</span>}
            <StatusChip status={status} />
            {overdue && !done && <Badge tone="danger">En retard</Badge>}
            {blocked && !done && <Badge tone="danger">Bloquée</Badge>}
          </div>
        </div>
      </div>
      {details && (
        <details className="pl-14">
          <summary className="flex min-h-11 cursor-pointer items-center text-sm font-semibold">Plus de détails</summary>
          <div className="pb-2 text-sm text-fg-muted">{details}</div>
        </details>
      )}
    </article>
  );
}
```

- [ ] **Step 2 : `QuadrantCard.tsx`**

```tsx
import type { ReactNode } from 'react';
import { cx } from '../../lib/cx';
import { QUADRANT_LABELS } from '../../lib/labels';
import type { Quadrant } from '../../lib/types';
import { IconUser } from './icons';

const QUADRANT_CLASSES: Record<Quadrant, string> = {
  do: 'surface-light rounded-[20px] bg-attention',
  plan: 'glass border-2 border-attention',
  delegate: 'glass-strong surface-dark',
  later: 'glass text-fg-muted',
};

type QuadrantCardProps = { quadrant: Quadrant; count?: number; children?: ReactNode; className?: string };

export function QuadrantCard({ quadrant, count, children, className }: QuadrantCardProps) {
  return (
    <section className={cx('flex min-h-40 flex-col gap-3 p-4', QUADRANT_CLASSES[quadrant], className)}>
      <header className="flex items-center justify-between gap-2">
        <h3 className="flex items-center gap-2 text-base font-semibold">
          {quadrant === 'delegate' && <IconUser className="size-5" />}
          {QUADRANT_LABELS[quadrant]}
        </h3>
        {count !== undefined && <span className="text-sm font-semibold tabular-nums">{count}</span>}
      </header>
      <div className="flex flex-1 flex-col gap-2">{children}</div>
    </section>
  );
}
```

- [ ] **Step 3 : Vérifier**

Run : `npm run lint && npm run build`
Expected : aucune erreur.

- [ ] **Step 4 : Commit**

```bash
git add -A
git commit -m "Étape 1A : cartes de tâche et de quadrant

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 6: Graphiques (calculs testés et composants SVG)

**Files:**
- Create: `src/lib/charts.ts`, `src/components/charts/ProgressRing.tsx`, `TimeBar.tsx`, `QuadrantDonut.tsx`, `Sparkline.tsx`
- Test: `src/lib/charts.test.ts`

**Interfaces:**
- Consumes : `Quadrant`, `QUADRANTS` et `QUADRANT_LABELS` (tâche 2) ; `formatDuration` et `cx` (tâche 1) ; `Badge` (tâche 3) ; les classes `.animate-ring`, `.animate-grow-x` et `.animate-fade` (tâche 2).
- Produces :
  - `ringOffset(done: number, planned: number, circumference: number): number` ;
  - `type TimeBarLevel = 'ok' | 'warning' | 'over'` ;
  - `timeBarLevel(estimated: number, available: number): TimeBarLevel` ;
  - `barRatio(estimated: number, available: number): number` (entre 0 et 1) ;
  - `type QuadrantCounts = Record<Quadrant, number>` ;
  - `type DonutSegment = { quadrant: Quadrant; length: number; offset: number }` ;
  - `donutSegments(counts: QuadrantCounts, circumference: number): DonutSegment[]` ;
  - `sparklineCoords(values: number[], width: number, height: number, pad?: number): Array<{ x: number; y: number }>` ;
  - les composants :
    - `ProgressRing` : `{ done; planned; label; size? }` ;
    - `TimeBar` : `{ estimatedMinutes; availableMinutes; label? }` ;
    - `QuadrantDonut` : `{ counts: QuadrantCounts; label; size? }` ;
    - `Sparkline` : `{ values: number[]; label; width?; height? }`.

- [ ] **Step 1 : Écrire les tests (ils doivent échouer)**

`src/lib/charts.test.ts` :
```ts
import { describe, expect, it } from 'vitest';
import { barRatio, donutSegments, ringOffset, sparklineCoords, timeBarLevel } from './charts';

describe('ringOffset', () => {
  it("laisse la part non faite de l'anneau", () => {
    expect(ringOffset(3, 4, 100)).toBeCloseTo(25);
  });
  it('plafonne à un anneau plein', () => {
    expect(ringOffset(5, 4, 100)).toBe(0);
  });
  it('reste vide sans tâche prévue', () => {
    expect(ringOffset(0, 0, 100)).toBe(100);
  });
});

describe('timeBarLevel', () => {
  it('reste normal jusqu’à 85 %', () => {
    expect(timeBarLevel(300, 360)).toBe('ok');
    expect(timeBarLevel(306, 360)).toBe('ok');
  });
  it('passe en attention au-delà de 85 %', () => {
    expect(timeBarLevel(310, 360)).toBe('warning');
    expect(timeBarLevel(360, 360)).toBe('warning');
  });
  it('passe en dépassement au-delà de 100 %', () => {
    expect(timeBarLevel(361, 360)).toBe('over');
  });
  it('gère un temps disponible nul', () => {
    expect(timeBarLevel(0, 0)).toBe('ok');
    expect(timeBarLevel(10, 0)).toBe('over');
  });
});

describe('barRatio', () => {
  it('donne la proportion remplie', () => {
    expect(barRatio(180, 360)).toBe(0.5);
  });
  it('plafonne à 1', () => {
    expect(barRatio(500, 360)).toBe(1);
  });
  it('gère un temps disponible nul', () => {
    expect(barRatio(0, 0)).toBe(0);
    expect(barRatio(10, 0)).toBe(1);
  });
});

describe('donutSegments', () => {
  it('répartit la circonférence dans l’ordre des quadrants et saute les zéros', () => {
    expect(donutSegments({ do: 2, plan: 1, delegate: 1, later: 0 }, 100)).toEqual([
      { quadrant: 'do', length: 50, offset: 0 },
      { quadrant: 'plan', length: 25, offset: 50 },
      { quadrant: 'delegate', length: 25, offset: 75 },
    ]);
  });
  it('ne renvoie rien sans tâche', () => {
    expect(donutSegments({ do: 0, plan: 0, delegate: 0, later: 0 }, 100)).toEqual([]);
  });
});

describe('sparklineCoords', () => {
  it('place les points de gauche à droite, le maximum en haut', () => {
    expect(sparklineCoords([0, 5, 10], 100, 20, 0)).toEqual([
      { x: 0, y: 20 },
      { x: 50, y: 10 },
      { x: 100, y: 0 },
    ]);
  });
  it('garde une ligne en bas quand tout vaut zéro', () => {
    expect(sparklineCoords([0, 0], 100, 20, 0)).toEqual([
      { x: 0, y: 20 },
      { x: 100, y: 20 },
    ]);
  });
  it('centre un point unique', () => {
    expect(sparklineCoords([3], 100, 20, 0)).toEqual([{ x: 50, y: 0 }]);
  });
  it('ne renvoie rien sans valeur', () => {
    expect(sparklineCoords([], 100, 20)).toEqual([]);
  });
});
```

- [ ] **Step 2 : Vérifier l'échec**

Run : `npm run test`
Expected : FAIL sur `./charts` introuvable.

- [ ] **Step 3 : Implémenter `src/lib/charts.ts`**

```ts
import { QUADRANTS, type Quadrant } from './types';

export function ringOffset(done: number, planned: number, circumference: number): number {
  if (planned <= 0) return circumference;
  const ratio = Math.min(Math.max(done / planned, 0), 1);
  return circumference * (1 - ratio);
}

export type TimeBarLevel = 'ok' | 'warning' | 'over';

export function timeBarLevel(estimated: number, available: number): TimeBarLevel {
  if (available <= 0) return estimated > 0 ? 'over' : 'ok';
  const ratio = estimated / available;
  if (ratio > 1) return 'over';
  if (ratio > 0.85) return 'warning';
  return 'ok';
}

export function barRatio(estimated: number, available: number): number {
  if (available <= 0) return estimated > 0 ? 1 : 0;
  return Math.min(Math.max(estimated / available, 0), 1);
}

export type QuadrantCounts = Record<Quadrant, number>;
export type DonutSegment = { quadrant: Quadrant; length: number; offset: number };

export function donutSegments(counts: QuadrantCounts, circumference: number): DonutSegment[] {
  const total = QUADRANTS.reduce((sum, q) => sum + counts[q], 0);
  if (total <= 0) return [];
  const segments: DonutSegment[] = [];
  let offset = 0;
  for (const quadrant of QUADRANTS) {
    const count = counts[quadrant];
    if (count <= 0) continue;
    const length = (circumference * count) / total;
    segments.push({ quadrant, length, offset });
    offset += length;
  }
  return segments;
}

export function sparklineCoords(values: number[], width: number, height: number, pad = 2): Array<{ x: number; y: number }> {
  if (values.length === 0) return [];
  const max = Math.max(...values) || 1;
  const innerW = width - 2 * pad;
  const innerH = height - 2 * pad;
  return values.map((value, index) => ({
    x: values.length === 1 ? width / 2 : pad + (index * innerW) / (values.length - 1),
    y: pad + innerH * (1 - value / max),
  }));
}
```

- [ ] **Step 4 : Vérifier**

Run : `npm run test`
Expected : tous les tests PASS.

- [ ] **Step 5 : `src/components/charts/ProgressRing.tsx`**

```tsx
import type { CSSProperties } from 'react';
import { ringOffset } from '../../lib/charts';

type ProgressRingProps = { done: number; planned: number; label: string; size?: number };

export function ProgressRing({ done, planned, label, size = 96 }: ProgressRingProps) {
  const stroke = 8;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = ringOffset(done, planned, circumference);
  const full = planned > 0 && done >= planned;
  const text = `${label} : ${done} sur ${planned}`;
  const center = size / 2;

  return (
    <figure className="flex flex-col items-center gap-2">
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label={text}>
        <title>{text}</title>
        <circle cx={center} cy={center} r={radius} fill="none" stroke="currentColor" strokeOpacity={0.12} strokeWidth={stroke} />
        <circle
          className="animate-ring"
          cx={center}
          cy={center}
          r={radius}
          fill="none"
          stroke={full ? 'var(--color-success)' : 'currentColor'}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          transform={`rotate(-90 ${center} ${center})`}
          style={{ '--ring-from': `${circumference}` } as CSSProperties}
        />
        <text x="50%" y="50%" dominantBaseline="central" textAnchor="middle" className="fill-current text-base font-semibold tabular-nums">
          {done}/{planned}
        </text>
      </svg>
      <figcaption className="text-sm text-fg-muted">{label}</figcaption>
    </figure>
  );
}
```

- [ ] **Step 6 : `src/components/charts/TimeBar.tsx`**

```tsx
import { barRatio, timeBarLevel, type TimeBarLevel } from '../../lib/charts';
import { cx } from '../../lib/cx';
import { formatDuration } from '../../lib/format';
import { Badge } from '../ui/Badge';

const FILL_CLASSES: Record<TimeBarLevel, string> = {
  ok: 'bg-fg',
  warning: 'bg-attention',
  over: 'bg-danger',
};

type TimeBarProps = { estimatedMinutes: number; availableMinutes: number; label?: string };

export function TimeBar({ estimatedMinutes, availableMinutes, label = 'Temps estimé' }: TimeBarProps) {
  const level = timeBarLevel(estimatedMinutes, availableMinutes);
  const ratio = barRatio(estimatedMinutes, availableMinutes);
  const estimated = formatDuration(estimatedMinutes);
  const available = formatDuration(availableMinutes);

  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center justify-between gap-2 text-sm">
        <span className="text-fg-muted">{label}</span>
        <span className="font-semibold tabular-nums">
          {estimated} / {available}
        </span>
      </div>
      <div role="img" aria-label={`${label} : ${estimated} sur ${available} disponibles`} className="h-3 overflow-hidden rounded-full bg-fg/10">
        <div className={cx('animate-grow-x h-full w-full rounded-full', FILL_CLASSES[level])} style={{ transform: `scaleX(${ratio})` }} />
      </div>
      {level === 'over' && (
        <Badge tone="danger" className="self-start">
          Temps dépassé
        </Badge>
      )}
    </div>
  );
}
```

- [ ] **Step 7 : `src/components/charts/QuadrantDonut.tsx`**

```tsx
import { donutSegments, type QuadrantCounts } from '../../lib/charts';
import { QUADRANT_LABELS } from '../../lib/labels';
import { QUADRANTS, type Quadrant } from '../../lib/types';

const SEGMENT_STYLES: Record<Quadrant, { stroke: string; opacity: number }> = {
  do: { stroke: 'var(--color-attention)', opacity: 1 },
  plan: { stroke: 'var(--color-attention)', opacity: 0.45 },
  delegate: { stroke: 'currentColor', opacity: 0.85 },
  later: { stroke: 'currentColor', opacity: 0.25 },
};

type QuadrantDonutProps = { counts: QuadrantCounts; label: string; size?: number };

export function QuadrantDonut({ counts, label, size = 96 }: QuadrantDonutProps) {
  const stroke = 14;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const center = size / 2;
  const segments = donutSegments(counts, circumference);
  const total = QUADRANTS.reduce((sum, q) => sum + counts[q], 0);
  const text = `${label} : ${QUADRANTS.map((q) => `${QUADRANT_LABELS[q]} ${counts[q]}`).join(', ')}`;

  return (
    <figure className="flex flex-col items-center gap-3">
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label={text}>
        <title>{text}</title>
        <circle cx={center} cy={center} r={radius} fill="none" stroke="currentColor" strokeOpacity={0.12} strokeWidth={stroke} />
        {segments.map((segment) => (
          <circle
            key={segment.quadrant}
            className="animate-fade"
            cx={center}
            cy={center}
            r={radius}
            fill="none"
            stroke={SEGMENT_STYLES[segment.quadrant].stroke}
            strokeOpacity={SEGMENT_STYLES[segment.quadrant].opacity}
            strokeWidth={stroke}
            strokeDasharray={`${segment.length} ${circumference - segment.length}`}
            strokeDashoffset={-segment.offset}
            transform={`rotate(-90 ${center} ${center})`}
          />
        ))}
        <text x="50%" y="50%" dominantBaseline="central" textAnchor="middle" className="fill-current text-base font-semibold tabular-nums">
          {total}
        </text>
      </svg>
      <figcaption className="sr-only">{label}</figcaption>
      <ul className="grid grid-cols-2 gap-x-3 gap-y-1 text-sm" aria-hidden="true">
        {QUADRANTS.map((q) => (
          <li key={q} className="flex items-center gap-1.5">
            <span className="size-2.5 rounded-full" style={{ background: SEGMENT_STYLES[q].stroke, opacity: SEGMENT_STYLES[q].opacity }} />
            <span>{QUADRANT_LABELS[q]}</span>
            <span className="font-semibold tabular-nums">{counts[q]}</span>
          </li>
        ))}
      </ul>
    </figure>
  );
}
```

- [ ] **Step 8 : `src/components/charts/Sparkline.tsx`**

```tsx
import { sparklineCoords } from '../../lib/charts';

type SparklineProps = { values: number[]; label: string; width?: number; height?: number };

export function Sparkline({ values, label, width = 160, height = 40 }: SparklineProps) {
  const coords = sparklineCoords(values, width, height, 4);
  const points = coords.map((p) => `${p.x},${p.y}`).join(' ');
  const last = coords.at(-1);
  const text = `${label} : ${values.join(', ')}`;

  return (
    <figure className="flex flex-col gap-2">
      <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} role="img" aria-label={text}>
        <title>{text}</title>
        <polyline className="animate-fade" points={points} fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
        {last && <circle cx={last.x} cy={last.y} r={3.5} fill="var(--color-success)" />}
      </svg>
      <figcaption className="text-sm text-fg-muted">{label}</figcaption>
    </figure>
  );
}
```

- [ ] **Step 9 : Vérifier**

Run : `npm run test && npm run lint && npm run build`
Expected : tous les tests PASS, aucune erreur.

- [ ] **Step 10 : Commit**

```bash
git add -A
git commit -m "Étape 1A : graphiques anneau, barre de temps, donut et courbe

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 7: Mise en page, navigation et pages vides

**Files:**
- Create: `src/app/nav.ts`, `src/app/AppShell.tsx`, `src/app/router.tsx`, `src/app/NotFoundPage.tsx`, `src/features/today/TodayPage.tsx`, `src/features/tasks/TasksPage.tsx`, `src/features/matrix/MatrixPage.tsx`, `src/features/profile/ProfilePage.tsx`, `src/features/design/DesignPage.tsx` (provisoire)
- Modify: `src/main.tsx` (version finale)

**Interfaces:**
- Consumes : tous les composants des tâches 2 à 5.
- Produces :
  - `NAV_ITEMS: NavItem[]` ;
  - `router` (créé par `createBrowserRouter`) ;
  - les routes `/`, `/taches`, `/matrice`, `/profil` et `/design` (uniquement en développement) ;
  - `export function DesignPage()` dans `src/features/design/DesignPage.tsx`, remplacé à la tâche 8.

- [ ] **Step 1 : `src/app/nav.ts`**

```ts
import type { ComponentType, SVGProps } from 'react';
import { IconGrid, IconList, IconToday, IconUser } from '../components/ui/icons';

export type NavItem = { to: string; label: string; Icon: ComponentType<SVGProps<SVGSVGElement>> };

export const NAV_ITEMS: NavItem[] = [
  { to: '/', label: 'Ma journée', Icon: IconToday },
  { to: '/taches', label: 'Tâches', Icon: IconList },
  { to: '/matrice', label: 'Matrice', Icon: IconGrid },
  { to: '/profil', label: 'Profil', Icon: IconUser },
];
```

- [ ] **Step 2 : `src/app/AppShell.tsx`**

```tsx
import { useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router';
import { AppBackground } from '../components/ui/AppBackground';
import { Button } from '../components/ui/Button';
import { GlassBar } from '../components/ui/GlassBar';
import { GlassSheet } from '../components/ui/GlassSheet';
import { IconMic } from '../components/ui/icons';
import { Logo } from '../components/ui/Logo';
import { MicButton } from '../components/ui/MicButton';
import { cx } from '../lib/cx';
import { NAV_ITEMS } from './nav';

export function AppShell() {
  const location = useLocation();
  const [micOpen, setMicOpen] = useState(false);

  return (
    <>
      <AppBackground />

      <aside className="glass fixed inset-y-4 left-4 z-30 hidden w-60 flex-col gap-2 p-4 lg:flex">
        <Logo className="mb-6 px-3" />
        <nav aria-label="Menu principal" className="flex flex-col gap-1">
          {NAV_ITEMS.map(({ to, label, Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              className={({ isActive }) => cx('flex min-h-11 items-center gap-3 rounded-2xl px-3', isActive && 'bg-fg/10 font-semibold')}
            >
              <Icon className="size-5" />
              {label}
            </NavLink>
          ))}
        </nav>
        <Button variant="secondary" className="mt-auto" onClick={() => setMicOpen(true)}>
          <IconMic className="size-5" />
          Dicter une tâche
        </Button>
      </aside>

      <main className="mx-auto min-h-dvh max-w-3xl px-4 pb-[calc(env(safe-area-inset-bottom)+10rem)] pt-[calc(env(safe-area-inset-top)+1.5rem)] lg:ml-68 lg:max-w-none lg:px-10 lg:pb-10">
        <div key={location.pathname} className="animate-fade">
          <Outlet />
        </div>
      </main>

      <MicButton
        className="fixed bottom-[calc(env(safe-area-inset-bottom)+5.5rem)] left-1/2 -translate-x-1/2 lg:hidden"
        onClick={() => setMicOpen(true)}
      />

      <GlassBar label="Navigation principale" className="lg:hidden">
        <ul className="grid grid-cols-4">
          {NAV_ITEMS.map(({ to, label, Icon }) => (
            <li key={to}>
              <NavLink
                to={to}
                end={to === '/'}
                className={({ isActive }) =>
                  cx('flex min-h-14 flex-col items-center justify-center gap-0.5 rounded-2xl text-xs', isActive && 'bg-fg/10 font-semibold')
                }
              >
                <Icon className="size-6" />
                {label}
              </NavLink>
            </li>
          ))}
        </ul>
      </GlassBar>

      <GlassSheet open={micOpen} onClose={() => setMicOpen(false)} title="Dictée vocale">
        <p>La dictée d'une tâche arrive à l'étape 2.</p>
      </GlassSheet>
    </>
  );
}
```

- [ ] **Step 3 : Les pages**

`src/features/today/TodayPage.tsx` :
```tsx
import { useState } from 'react';
import { Button } from '../../components/ui/Button';
import { EmptyState } from '../../components/ui/EmptyState';
import { GlassSheet } from '../../components/ui/GlassSheet';

export function TodayPage() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <h1 className="mb-5 text-2xl font-semibold">Ma journée</h1>
      <EmptyState
        title="Rien d'urgent aujourd'hui."
        message="Ajoute une tâche ou dicte-la."
        action={<Button onClick={() => setOpen(true)}>Ajouter une tâche</Button>}
      />
      <GlassSheet open={open} onClose={() => setOpen(false)} title="Ajouter une tâche">
        <p>La création de tâches arrive à l'étape 2.</p>
      </GlassSheet>
    </>
  );
}
```

`src/features/tasks/TasksPage.tsx` :
```tsx
import { EmptyState } from '../../components/ui/EmptyState';

export function TasksPage() {
  return (
    <>
      <h1 className="mb-5 text-2xl font-semibold">Tâches</h1>
      <EmptyState title="Aucune tâche pour l'instant." message="Les tâches que tu ajoutes apparaîtront ici." />
    </>
  );
}
```

`src/features/matrix/MatrixPage.tsx` :
```tsx
import { QuadrantCard } from '../../components/ui/QuadrantCard';
import { QUADRANTS } from '../../lib/types';

export function MatrixPage() {
  return (
    <>
      <h1 className="mb-5 text-2xl font-semibold">Matrice</h1>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {QUADRANTS.map((quadrant) => (
          <QuadrantCard key={quadrant} quadrant={quadrant} count={0}>
            <p className="text-sm">Aucune tâche</p>
          </QuadrantCard>
        ))}
      </div>
    </>
  );
}
```

`src/features/profile/ProfilePage.tsx` :
```tsx
import { GlassCard } from '../../components/ui/GlassCard';
import { Logo } from '../../components/ui/Logo';

export function ProfilePage() {
  return (
    <>
      <h1 className="mb-5 text-2xl font-semibold">Profil</h1>
      <GlassCard className="flex flex-col gap-2">
        <Logo />
        <p className="text-fg-muted">Ton profil arrivera à l'étape 1C.</p>
      </GlassCard>
    </>
  );
}
```

`src/app/NotFoundPage.tsx` :
```tsx
import { Link } from 'react-router';
import { EmptyState } from '../components/ui/EmptyState';

export function NotFoundPage() {
  return (
    <EmptyState
      title="Page introuvable"
      message="Cette adresse ne mène nulle part."
      action={
        <Link to="/" className="inline-flex min-h-11 items-center rounded-2xl bg-success-strong px-5 font-semibold text-white">
          Revenir à Ma journée
        </Link>
      }
    />
  );
}
```

`src/features/design/DesignPage.tsx` (provisoire) :
```tsx
export function DesignPage() {
  return <h1 className="text-2xl font-semibold">Système visuel</h1>;
}
```

- [ ] **Step 4 : `src/app/router.tsx`**

```tsx
import { createBrowserRouter, type RouteObject } from 'react-router';
import { MatrixPage } from '../features/matrix/MatrixPage';
import { ProfilePage } from '../features/profile/ProfilePage';
import { TasksPage } from '../features/tasks/TasksPage';
import { TodayPage } from '../features/today/TodayPage';
import { AppShell } from './AppShell';
import { NotFoundPage } from './NotFoundPage';

// La page /design n'existe qu'en développement : en production, la branche est supprimée et le fichier n'est pas inclus.
const devRoutes: RouteObject[] = import.meta.env.DEV
  ? [
      {
        path: 'design',
        lazy: async () => ({ Component: (await import('../features/design/DesignPage')).DesignPage }),
      },
    ]
  : [];

export const router = createBrowserRouter([
  {
    path: '/',
    element: <AppShell />,
    children: [
      { index: true, element: <TodayPage /> },
      { path: 'taches', element: <TasksPage /> },
      { path: 'matrice', element: <MatrixPage /> },
      { path: 'profil', element: <ProfilePage /> },
      ...devRoutes,
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]);
```

- [ ] **Step 5 : `src/main.tsx` (version finale)**

```tsx
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { RouterProvider } from 'react-router/dom';
import '@fontsource-variable/inter';
import '@fontsource/poppins/600.css';
import './styles/index.css';
import { router } from './app/router';

const rootElement = document.getElementById('root');
if (!rootElement) throw new Error('Élément #root introuvable');

createRoot(rootElement).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>,
);
```

- [ ] **Step 6 : Vérifier**

Run : `npm run test && npm run lint && npm run build`
Expected : aucune erreur.
Run : `grep -rl "Système visuel" dist/ || echo "absent du build : OK"`
Expected : `absent du build : OK`.

- [ ] **Step 7 : Commit**

```bash
git add -A
git commit -m "Étape 1A : mise en page mobile first, navigation et pages vides

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 8: Page `/design`

**Files:**
- Create: `src/features/design/ThemeSwitch.tsx`
- Modify: `src/features/design/DesignPage.tsx` (remplacement complet)

**Interfaces:**
- Consumes : tous les composants et toutes les fonctions des tâches 1 à 6.
- Produces : `export function DesignPage()` et `export function ThemeSwitch()`.

- [ ] **Step 1 : `ThemeSwitch.tsx`**

```tsx
import { useEffect, useState } from 'react';
import { cx } from '../../lib/cx';

type ThemeChoice = 'system' | 'light' | 'dark';

const CHOICES: Array<{ value: ThemeChoice; label: string }> = [
  { value: 'system', label: 'Système' },
  { value: 'light', label: 'Clair' },
  { value: 'dark', label: 'Sombre' },
];

export function ThemeSwitch() {
  const [choice, setChoice] = useState<ThemeChoice>('system');

  useEffect(() => {
    const root = document.documentElement;
    if (choice === 'system') delete root.dataset.theme;
    else root.dataset.theme = choice;
    return () => {
      delete root.dataset.theme;
    };
  }, [choice]);

  return (
    <div role="group" aria-label="Thème" className="glass-flat inline-flex gap-1 rounded-2xl p-1">
      {CHOICES.map(({ value, label }) => (
        <button
          key={value}
          type="button"
          aria-pressed={choice === value}
          onClick={() => setChoice(value)}
          className={cx('min-h-11 rounded-xl px-4 text-sm font-semibold', choice === value && 'bg-fg/10')}
        >
          {label}
        </button>
      ))}
    </div>
  );
}
```

- [ ] **Step 2 : `DesignPage.tsx`**

```tsx
import { useState, type ReactNode } from 'react';
import { ProgressRing } from '../../components/charts/ProgressRing';
import { QuadrantDonut } from '../../components/charts/QuadrantDonut';
import { Sparkline } from '../../components/charts/Sparkline';
import { TimeBar } from '../../components/charts/TimeBar';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { EmptyState } from '../../components/ui/EmptyState';
import { GlassCard } from '../../components/ui/GlassCard';
import { GlassSheet } from '../../components/ui/GlassSheet';
import { MicButton } from '../../components/ui/MicButton';
import { QuadrantCard } from '../../components/ui/QuadrantCard';
import { Skeleton } from '../../components/ui/Skeleton';
import { StatusChip } from '../../components/ui/StatusChip';
import { TaskCard } from '../../components/ui/TaskCard';
import { contrastRatio } from '../../lib/color';
import { cx } from '../../lib/cx';
import { formatFcfa } from '../../lib/format';
import { QUADRANTS, TASK_STATUSES, type Quadrant, type TaskStatus } from '../../lib/types';
import { ThemeSwitch } from './ThemeSwitch';

type Swatch = { name: string; hex: string; meaning: string; className: string; fg: string; bg: string };

const SWATCHES: Swatch[] = [
  { name: 'Attention', hex: '#FFC21A', meaning: "À faire aujourd'hui, échéance proche, en validation, arbitrage", className: 'bg-attention text-ink', fg: '#091C18', bg: '#FFC21A' },
  { name: 'Attention (texte)', hex: '#8A5A00', meaning: 'Texte « attention » sur fond clair', className: 'bg-white text-attention-text', fg: '#8A5A00', bg: '#FFFFFF' },
  { name: 'Danger', hex: '#DC2626', meaning: 'En retard, bloquée, conflit, erreur, suppression', className: 'bg-danger text-white', fg: '#FFFFFF', bg: '#DC2626' },
  { name: 'Succès', hex: '#16A34A', meaning: 'Terminée, validée, succès (icônes et pastilles)', className: 'bg-success text-ink', fg: '#091C18', bg: '#16A34A' },
  { name: 'Succès fort', hex: '#15803D', meaning: 'Boutons Valider et Créer', className: 'bg-success-strong text-white', fg: '#FFFFFF', bg: '#15803D' },
  { name: 'Encre', hex: '#091C18', meaning: 'Texte, icônes, logo', className: 'bg-ink text-white', fg: '#FFFFFF', bg: '#091C18' },
];

function formatRatio(ratio: number): string {
  return `${ratio.toFixed(1).replace('.', ',')}:1`;
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-lg font-semibold">{title}</h2>
      {children}
    </section>
  );
}

export function DesignPage() {
  const [taskStatus, setTaskStatus] = useState<TaskStatus>('in_progress');
  const [landing, setLanding] = useState<{ quadrant: Quadrant; count: number }>({ quadrant: 'do', count: 0 });
  const [sheetOpen, setSheetOpen] = useState(false);
  const [recording, setRecording] = useState(false);
  const [replay, setReplay] = useState(0);

  function classify() {
    setLanding((prev) => {
      const index = QUADRANTS.indexOf(prev.quadrant);
      const next = QUADRANTS[(index + 1) % QUADRANTS.length] ?? 'do';
      return { quadrant: next, count: prev.count + 1 };
    });
  }

  return (
    <div className="flex flex-col gap-10">
      <header className="flex flex-col gap-3">
        <h1 className="text-2xl font-semibold">Système visuel</h1>
        <p className="text-fg-muted">Page visible seulement en développement.</p>
        <ThemeSwitch />
      </header>

      <Section title="Couleurs">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {SWATCHES.map((s) => (
            <div key={s.name} className={cx('flex flex-col gap-1 rounded-[20px] p-4', s.className)}>
              <span className="font-semibold">{s.name}</span>
              <span className="text-sm tabular-nums">
                {s.hex} · contraste {formatRatio(contrastRatio(s.fg, s.bg))}
              </span>
              <span className="text-sm">{s.meaning}</span>
            </div>
          ))}
        </div>
      </Section>

      <Section title="Verre">
        <div className="grid gap-3 sm:grid-cols-3">
          <GlassCard>Verre clair : surface principale, floutée.</GlassCard>
          <div className="glass-strong surface-dark p-5">Verre foncé : quadrant Déléguer.</div>
          <div className="glass-flat rounded-[20px] p-5">Verre sans flou : élément posé dans une carte.</div>
        </div>
      </Section>

      <Section title="Boutons">
        <div className="flex flex-wrap gap-3">
          <Button>Valider</Button>
          <Button variant="secondary">Annuler</Button>
          <Button variant="danger">Supprimer</Button>
          <Button disabled>Indisponible</Button>
        </div>
      </Section>

      <Section title="Badges et statuts">
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone="attention">Échéance demain</Badge>
          <Badge tone="danger">En retard</Badge>
          <Badge tone="danger">Bloquée</Badge>
          <Badge tone="success">Validée</Badge>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {TASK_STATUSES.map((status) => (
            <StatusChip key={status} status={status} />
          ))}
        </div>
      </Section>

      <Section title="Cartes de tâche">
        <div className="grid gap-3 lg:grid-cols-3">
          <TaskCard
            title="Carte de visite client Ogooué"
            dueLabel="Vendredi"
            status="todo"
            details={<p>Graphisme · {formatFcfa(25000)}</p>}
          />
          <TaskCard title="Relancer le devis du client" dueLabel="Hier" status="in_review" overdue />
          <TaskCard
            title="Préparer la réunion d'équipe"
            dueLabel="Aujourd'hui, 15 h"
            status={taskStatus}
            onComplete={() => setTaskStatus('done')}
          />
        </div>
        <Button variant="secondary" className="self-start" onClick={() => setTaskStatus('in_progress')}>
          Réinitialiser la tâche
        </Button>
      </Section>

      <Section title="Quadrants">
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {QUADRANTS.map((quadrant) => (
            <QuadrantCard key={quadrant} quadrant={quadrant} count={landing.quadrant === quadrant ? 1 : 0}>
              {landing.quadrant === quadrant ? (
                <TaskCard key={landing.count} className="animate-land" title="Nouvelle tâche classée" status="todo" />
              ) : (
                <p className="text-sm">Aucune tâche</p>
              )}
            </QuadrantCard>
          ))}
        </div>
        <Button variant="secondary" className="self-start" onClick={classify}>
          Classer une tâche
        </Button>
      </Section>

      <Section title="Graphiques">
        <div key={replay} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <GlassCard className="flex justify-around">
            <ProgressRing done={3} planned={5} label="En cours" />
            <ProgressRing done={4} planned={4} label="Journée finie" />
          </GlassCard>
          <GlassCard className="flex flex-col gap-4">
            <TimeBar estimatedMinutes={240} availableMinutes={360} />
            <TimeBar estimatedMinutes={330} availableMinutes={360} />
            <TimeBar estimatedMinutes={420} availableMinutes={360} />
          </GlassCard>
          <GlassCard>
            <QuadrantDonut counts={{ do: 3, plan: 2, delegate: 1, later: 2 }} label="Répartition par quadrant" />
          </GlassCard>
          <GlassCard>
            <Sparkline values={[2, 4, 3, 5, 6, 4, 7]} label="Tâches terminées sur 7 jours" />
          </GlassCard>
        </div>
        <Button variant="secondary" className="self-start" onClick={() => setReplay((r) => r + 1)}>
          Rejouer les animations
        </Button>
      </Section>

      <Section title="Animations">
        <div className="flex flex-wrap items-center gap-4">
          <Button variant="secondary" onClick={() => setSheetOpen(true)}>
            Ouvrir la feuille
          </Button>
          <MicButton recording={recording} onClick={() => setRecording((r) => !r)} />
          <span className="text-sm text-fg-muted">{recording ? 'Enregistrement simulé : touche pour arrêter.' : 'Touche le micro pour voir l’onde.'}</span>
        </div>
        <GlassSheet open={sheetOpen} onClose={() => setSheetOpen(false)} title="Feuille en verre">
          <p>Sur téléphone, elle glisse du bas. Sur ordinateur, elle s'ouvre au centre.</p>
        </GlassSheet>
      </Section>

      <Section title="Chargement">
        <div role="status" className="flex flex-col gap-2">
          <span className="sr-only">Chargement…</span>
          <Skeleton className="h-6 w-2/3" />
          <Skeleton className="h-20" />
          <Skeleton className="h-20" />
        </div>
      </Section>

      <Section title="État vide">
        <EmptyState title="Rien d'urgent aujourd'hui." message="Ajoute une tâche ou dicte-la." action={<Button>Ajouter une tâche</Button>} />
      </Section>
    </div>
  );
}
```

- [ ] **Step 3 : Vérifier**

Run : `npm run test && npm run lint && npm run build`
Expected : aucune erreur.
Run : `grep -rl "Rejouer les animations" dist/ || echo "absent du build : OK"`
Expected : `absent du build : OK`.

- [ ] **Step 4 : Commit**

```bash
git add -A
git commit -m "Étape 1A : page /design avec tous les composants

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 9: Vérification visuelle, accessibilité et livraison à Steph

**Files:**
- Modify : uniquement les fichiers à corriger si une vérification échoue.

- [ ] **Step 1 : Lancer le serveur de développement**

Run (en arrière-plan) : `npm run dev`
Expected : `Local: http://localhost:5173/` et une ligne `Network: http://192.168.x.x:5173/`. Noter l'adresse Network pour Steph.

- [ ] **Step 2 : Captures d'écran**

Avec Playwright (outils `mcp__plugin_playwright_playwright__*`) :
- ouvrir `http://localhost:5173/design` ;
- prendre une capture pleine page à 360, 390, 768 et 1280 px de large, en mode clair, puis en mode sombre (bouton « Sombre » de `ThemeSwitch`) ;
- ouvrir aussi `/` et `/matrice` à 360 et 1280 px.

Points à contrôler :
- à moins de 1024 px : barre en bas et bouton micro au-dessus ; à partir de 1024 px : menu latéral ;
- matrice en 2×2 sur téléphone et en 4 colonnes sur ordinateur ;
- aucun débordement horizontal à 360 px (`document.documentElement.scrollWidth <= 360`) ;
- texte encre sur jaune, y compris en mode sombre ;
- feuille ouverte depuis le bas à 360 px et au centre à 1280 px ; Échap et un clic sur le fond la ferment.

- [ ] **Step 3 : Audit d'accessibilité**

Lancer un audit Lighthouse d'accessibilité sur `/design` (outil `lighthouse_audit` de chrome-devtools-mcp, catégorie accessibility), en clair puis en sombre.
Expected : score ≥ 95 et aucune erreur de contraste. Corriger chaque problème signalé, puis relancer `npm run lint && npm run build`.

- [ ] **Step 4 : Mouvement réduit**

Avec Playwright, émuler `prefers-reduced-motion: reduce` et recharger `/design`.
Expected : la feuille, la carte classée et les barres apparaissent directement à leur état final.

- [ ] **Step 5 : Vérification finale**

Run : `npm run build && npm run lint && npm run test`
Expected : les trois commandes réussissent. Noter le nombre de tests passés (au moins 30).

- [ ] **Step 6 : Commit**

```bash
git add -A
git commit -m "Étape 1A : système visuel et page /design

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```
Si aucun fichier n'a changé depuis la tâche 8, ne pas créer de commit vide.

- [ ] **Step 7 : Livrer à Steph (en français simple)**

Donner à Steph :
1. Les commandes, une par ligne :
   ```
   cd "d:\APPLICATION\Projet perso\iwadu-focus"
   npm run dev
   ```
2. **Sur ordinateur**, ouvrir `http://localhost:5173/design`, puis tester :
   - réduire et agrandir la fenêtre (menu latéral ↔ barre en bas) ;
   - le bouton « Sombre » ;
   - « Classer une tâche » ;
   - « Rejouer les animations » ;
   - la coche de « Préparer la réunion d'équipe » ;
   - « Ouvrir la feuille », puis Échap ;
   - la touche Tab, pour voir le contour de focus.
3. **Sur téléphone**, sur le même Wi-Fi, ouvrir l'adresse Network (par exemple `http://192.168.1.20:5173/design`), puis tester :
   - la barre en bas et le bouton micro, à portée du pouce ;
   - la feuille qui glisse du bas ;
   - la lisibilité en plein soleil ;
   - le mode sombre du téléphone.
4. Pour chaque test, une phrase qui décrit la capture attendue.
5. Rappel : rien n'est envoyé sur GitHub tant que Steph n'a pas validé. Après sa validation, lancer `git push origin main`.
