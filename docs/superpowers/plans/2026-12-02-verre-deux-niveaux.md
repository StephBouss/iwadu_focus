# Verre à deux niveaux et trame de points — plan de mise en œuvre

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Remplacer le verre dépoli unique par deux niveaux (panneau flouté + cartes nettes), ajouter une trame de points discrète au fond et une pastille sur l'onglet actif, sur toute l'application.

**Architecture:** Tout le rendu passe par des variables CSS (`tokens.css`) et des classes de composants (`glass.css`) : `.glass` (panneau), `.glass-tile` (carte), `.glass-group` (panneau sur téléphone, transparent sur ordinateur), `.app-content` (grand panneau du contenu sur ordinateur), `.nav-pill`, `.app-dots`. Les composants React ne font que choisir la bonne classe. Deux fonctions pures testées : `mix` (couleur composée, pour les tests de contraste) et `sparklineAreaPath` (aire sous la courbe).

**Tech Stack:** React 18, Vite, Tailwind v4 (`@theme`, `@layer components`), Vitest (environnement node, pas de test de composant React).

Spec : `docs/superpowers/specs/2026-12-02-verre-deux-niveaux-design.md`.

## Global Constraints

- Couleurs autorisées inchangées : `#FFC21A` attention, `#8A5A00` texte attention, `#DC2626` danger, `#16A34A` / `#15803D` succès, `#091C18` encre. Aucune nouvelle couleur de sens, aucune couleur décorative.
- Dégradé du fond inchangé : `linear-gradient(135deg, #FFF4CC 0%, #DDF5E5 55%, #FDE2E2 100%)`.
- Panneau clair : fond `linear-gradient(160deg, rgba(255,255,255,.42), rgba(255,255,255,.16))`, `blur(22px) saturate(160%)`, bordure `1px rgba(255,255,255,.8)`, rayon 24 px, ombre `inset 0 1px 0 rgba(255,255,255,.9), 0 12px 40px rgba(9,28,24,.08)`.
- Carte claire : fond `rgba(255,255,255,.55)`, aucun flou, bordure `1px rgba(255,255,255,.85)`, rayon 16 px, ombre `inset 0 1px 0 rgba(255,255,255,.9)`.
- Sombre : panneau `linear-gradient(160deg, rgba(255,255,255,.10), rgba(255,255,255,.04))`, bordure `rgba(255,255,255,.14)` ; carte `rgba(255,255,255,.08)`, bordure `rgba(255,255,255,.12)`.
- Secours : panneau `--glass-fallback` opaque ; carte `#FFFFFF` (sombre `#1A3A33`).
- `--fg-muted` clair : `#3E4C48`.
- Trame : `radial-gradient(rgba(9,28,24,.2) .8px, transparent 1.1px)`, maille 11 px, opacité .45, masques radiaux 35 % (haut droite) et 30 % (bas gauche) ; sombre points `rgba(255,255,255,.25)`, opacité .3 ; masquée si `prefers-reduced-transparency: reduce`.
- Pastille active : `rgba(255,255,255,.8)`, ombre `inset 0 1px 0 #fff, 0 1px 3px rgba(9,28,24,.08)` ; sombre `rgba(255,255,255,.16)`.
- Jamais de flou imbriqué : seul le panneau floute.
- `.glass-strong` ne change pas.
- Messages de commit en français, terminés par `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`. Pousser sur `origin main` à la fin.

## Fichiers touchés

| Fichier | Rôle |
|---|---|
| `src/lib/color.ts` (+ test) | ajout de `mix` |
| `src/styles/glass-contrast.test.ts` (nouveau) | contrastes pire cas |
| `src/styles/tokens.css` | variables panneau, carte, pastille, trame ; `--fg-muted` |
| `src/styles/glass.css` | classes `.glass`, `.glass-tile`, `.glass-group`, `.app-content`, `.nav-pill`, `.app-dots`, secours |
| `src/components/ui/AppBackground.tsx` | 4ᵉ tache + trame |
| `src/components/ui/GlassCard.tsx` | `variant` |
| `src/components/ui/Panel.tsx` (nouveau) | groupe de cartes |
| `Button`, `StatusChip`, `Skeleton`, `TaskCard`, `QuadrantCard`, `MagicLinkForm`, `ThemeSwitch` | passage à `.glass-tile` / `.nav-pill` |
| `src/app/AppShell.tsx` | pastille, grand panneau ordinateur |
| `src/lib/charts.ts` (+ test), `src/components/charts/Sparkline.tsx` | aire en dégradé |
| écrans (`TodayPage`, `TasksPage`, `MatrixPage`, `ProfilePage`, `AuthLayout`, `NotFoundPage`, `DesignPage`) | regroupement en panneaux |
| `CLAUDE.md` | section Glassmorphism |

---

### Task 1: Fonction `mix` et contrastes du nouveau verre

**Files:**
- Modify: `src/lib/color.ts`
- Modify: `src/lib/color.test.ts`
- Create: `src/styles/glass-contrast.test.ts`

**Interfaces:**
- Produces: `mix(base: string, over: string, alpha: number): string` — pose `over` sur `base` avec l'opacité `alpha` (0 à 1), renvoie `#RRGGBB` en majuscules.

- [ ] **Step 1: Écrire les tests qui échouent**

Ajouter à la fin de `src/lib/color.test.ts` (et `mix` dans l'import de la ligne 2 : `import { contrastRatio, mix, relativeLuminance } from './color';`) :

```ts
describe('mix', () => {
  it('mélange à moitié le noir et le blanc', () => {
    expect(mix('#000000', '#FFFFFF', 0.5)).toBe('#808080');
  });
  it('garde la base à 0 et la couleur posée à 1', () => {
    expect(mix('#123456', '#ABCDEF', 0)).toBe('#123456');
    expect(mix('#123456', '#abcdef', 1)).toBe('#ABCDEF');
  });
  it('refuse une couleur invalide', () => {
    expect(() => mix('#FFF', '#000000', 0.5)).toThrow('Couleur invalide');
  });
});
```

Créer `src/styles/glass-contrast.test.ts` :

```ts
import { describe, expect, it } from 'vitest';
import { contrastRatio, mix } from '../lib/color';

const WHITE = '#FFFFFF';
const INK = '#091C18';
const MUTED_LIGHT = '#3E4C48';

describe('contraste sur le verre à deux niveaux', () => {
  // Pire cas clair : tache rose (la plus foncée), panneau au plus transparent (16 %), carte à 55 %.
  const lightTile = mix(mix('#FBC9C9', WHITE, 0.16), WHITE, 0.55);
  // Pire cas sombre : tache rose à 12 % sur l'encre, panneau à 10 %, carte à 8 %.
  const darkTile = mix(mix(mix(INK, '#FBC9C9', 0.12), WHITE, 0.1), WHITE, 0.08);

  it('garde le texte secondaire clair à au moins 4,5:1', () => {
    expect(contrastRatio(MUTED_LIGHT, lightTile)).toBeGreaterThanOrEqual(4.5);
  });
  it("garde l'encre à au moins 7:1 en clair", () => {
    expect(contrastRatio(INK, lightTile)).toBeGreaterThanOrEqual(7);
  });
  it('garde le texte secondaire sombre (blanc à 72 %) à au moins 4,5:1', () => {
    expect(contrastRatio(mix(darkTile, WHITE, 0.72), darkTile)).toBeGreaterThanOrEqual(4.5);
  });
  it('garde le blanc à au moins 7:1 en sombre', () => {
    expect(contrastRatio(WHITE, darkTile)).toBeGreaterThanOrEqual(7);
  });
  it('reste lisible sur les cartes de secours opaques', () => {
    expect(contrastRatio(MUTED_LIGHT, WHITE)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(mix('#1A3A33', WHITE, 0.72), '#1A3A33')).toBeGreaterThanOrEqual(4.5);
  });
});
```

- [ ] **Step 2: Vérifier qu'ils échouent**

Run: `npx vitest run src/lib/color.test.ts src/styles/glass-contrast.test.ts`
Expected: FAIL, `mix` n'est pas exporté (`mix is not a function`).

- [ ] **Step 3: Écrire `mix`**

Remplacer le contenu de `src/lib/color.ts` par :

```ts
function channel(value: number): number {
  const s = value / 255;
  return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}

function parseHex(hex: string): [number, number, number] {
  const match = /^#?([0-9a-f]{6})$/i.exec(hex);
  if (!match || !match[1]) throw new Error(`Couleur invalide : ${hex}`);
  const n = parseInt(match[1], 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function relativeLuminance(hex: string): number {
  const [r, g, b] = parseHex(hex);
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

export function contrastRatio(a: string, b: string): number {
  const la = relativeLuminance(a);
  const lb = relativeLuminance(b);
  const [high, low] = la > lb ? [la, lb] : [lb, la];
  return (high + 0.05) / (low + 0.05);
}

// Couleur obtenue en posant `over` (opacité `alpha`, de 0 à 1) sur `base`.
export function mix(base: string, over: string, alpha: number): string {
  const [br, bg, bb] = parseHex(base);
  const [or, og, ob] = parseHex(over);
  const blend = (x: number, y: number) => Math.round(x * (1 - alpha) + y * alpha).toString(16).padStart(2, '0');
  return `#${blend(br, or)}${blend(bg, og)}${blend(bb, ob)}`.toUpperCase();
}
```

- [ ] **Step 4: Vérifier qu'ils passent**

Run: `npx vitest run src/lib/color.test.ts src/styles/glass-contrast.test.ts`
Expected: PASS (tous les tests, y compris les anciens de `color.test.ts`).

- [ ] **Step 5: Commit**

```bash
git add src/lib/color.ts src/lib/color.test.ts src/styles/glass-contrast.test.ts
git commit -m "Étape 1B : calcul des couleurs composées et contrastes du verre à deux niveaux

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 2: Variables, classes du verre et fond à points

**Files:**
- Modify: `src/styles/tokens.css`
- Modify: `src/styles/glass.css` (réécriture complète)
- Modify: `src/components/ui/AppBackground.tsx`
- Modify: `src/components/ui/Button.tsx:8`, `src/components/ui/StatusChip.tsx:6`, `src/components/ui/Skeleton.tsx:4`, `src/features/auth/MagicLinkForm.tsx:12`, `src/features/design/ThemeSwitch.tsx:25`, `src/features/design/DesignPage.tsx:87`

**Interfaces:**
- Produces (classes CSS utilisées par les tâches 3 à 5) : `.glass` (panneau), `.glass-tile` (carte), `.glass-group` (groupe de cartes), `.app-content` (grand panneau ≥ 1024 px), `.nav-pill` (pastille active), `.app-dots`, `.app-blob-4`. La classe `.glass-flat` est supprimée.

- [ ] **Step 1: Mettre à jour `tokens.css`**

Dans `:root` (clair), remplacer `--fg-muted: #52615D;` par `--fg-muted: #3E4C48;`, supprimer les lignes `--glass-bg` et `--glass-border` (garder `--glass-shadow`, utilisée par `.glass-strong`), et ajouter après `--glass-shadow` :

```css
  --panel-bg: linear-gradient(160deg, rgba(255, 255, 255, 0.42), rgba(255, 255, 255, 0.16));
  --panel-border: rgba(255, 255, 255, 0.8);
  --panel-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.9), 0 12px 40px rgba(9, 28, 24, 0.08);
  --tile-bg: rgba(255, 255, 255, 0.55);
  --tile-border: rgba(255, 255, 255, 0.85);
  --tile-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.9);
  --tile-fallback: #FFFFFF;
  --pill-bg: rgba(255, 255, 255, 0.8);
  --pill-shadow: inset 0 1px 0 #FFFFFF, 0 1px 3px rgba(9, 28, 24, 0.08);
  --dots-color: rgba(9, 28, 24, 0.2);
  --dots-opacity: 0.45;
```

Dans **les deux** blocs sombres (`@media (prefers-color-scheme: dark) { :root:not([data-theme="light"]) {…} }` et `:root[data-theme="dark"] {…}`), supprimer `--glass-bg` et `--glass-border` et ajouter :

```css
    --panel-bg: linear-gradient(160deg, rgba(255, 255, 255, 0.1), rgba(255, 255, 255, 0.04));
    --panel-border: rgba(255, 255, 255, 0.14);
    --panel-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.08), 0 12px 40px rgba(0, 0, 0, 0.3);
    --tile-bg: rgba(255, 255, 255, 0.08);
    --tile-border: rgba(255, 255, 255, 0.12);
    --tile-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.06);
    --tile-fallback: #1A3A33;
    --pill-bg: rgba(255, 255, 255, 0.16);
    --pill-shadow: none;
    --dots-color: rgba(255, 255, 255, 0.25);
    --dots-opacity: 0.3;
```

- [ ] **Step 2: Réécrire `glass.css`**

Remplacer tout le fichier par :

```css
@layer components {
  /* Panneau : regroupe des cartes ; seule surface qui floute. */
  .glass {
    background: var(--panel-bg);
    -webkit-backdrop-filter: blur(22px) saturate(160%);
    backdrop-filter: blur(22px) saturate(160%);
    border: 1px solid var(--panel-border);
    border-radius: 24px;
    box-shadow: var(--panel-shadow);
  }

  /* Groupe de cartes : un panneau sur téléphone et tablette (neutralisé sur ordinateur, en fin de fichier). */
  .glass-group {
    display: flex;
    flex-direction: column;
    gap: 0.75rem;
    padding: 0.75rem;
    background: var(--panel-bg);
    -webkit-backdrop-filter: blur(22px) saturate(160%);
    backdrop-filter: blur(22px) saturate(160%);
    border: 1px solid var(--panel-border);
    border-radius: 24px;
    box-shadow: var(--panel-shadow);
  }

  /* Carte : posée dans un panneau ou seule sur le fond ; jamais floutée. */
  .glass-tile {
    background: var(--tile-bg);
    border: 1px solid var(--tile-border);
    border-radius: 16px;
    box-shadow: var(--tile-shadow);
  }

  .glass-strong {
    background: var(--glass-strong-bg);
    -webkit-backdrop-filter: blur(18px) saturate(140%);
    backdrop-filter: blur(18px) saturate(140%);
    border: 1px solid rgba(255, 255, 255, 0.14);
    border-radius: 20px;
    box-shadow: var(--glass-shadow);
  }

  /* Pastille de l'onglet ou du choix actif. */
  .nav-pill {
    background: var(--pill-bg);
    box-shadow: var(--pill-shadow);
  }

  /* Sur ordinateur, toute la zone de contenu est un grand panneau. */
  @media (min-width: 1024px) {
    .app-content {
      min-height: calc(100dvh - 2rem);
      padding: 2rem 2.5rem;
      background: var(--panel-bg);
      -webkit-backdrop-filter: blur(22px) saturate(160%);
      backdrop-filter: blur(22px) saturate(160%);
      border: 1px solid var(--panel-border);
      border-radius: 24px;
      box-shadow: var(--panel-shadow);
    }
  }

  /* Jamais de flou imbriqué (les feuilles <dialog> s'affichent au premier plan, on les épargne). */
  :is(.glass, .glass-strong, .glass-group) :is(.glass, .glass-strong, .glass-group):not(dialog) {
    -webkit-backdrop-filter: none;
    backdrop-filter: none;
    box-shadow: none;
  }
  @media (min-width: 1024px) {
    .app-content :is(.glass, .glass-strong):not(dialog) {
      -webkit-backdrop-filter: none;
      backdrop-filter: none;
      box-shadow: none;
    }
  }

  /* Surfaces à couleur fixe : on y force les variables du mode correspondant. */
  .surface-light {
    --fg: var(--color-ink);
    --fg-muted: #3E4C48;
    --attention-fg: var(--color-attention-text);
    --focus-ring: var(--color-ink);
    --glass-shadow: 0 8px 32px rgba(9, 28, 24, 0.08);
    --glass-fallback: var(--glass-fallback-light);
    --panel-bg: linear-gradient(160deg, rgba(255, 255, 255, 0.42), rgba(255, 255, 255, 0.16));
    --panel-border: rgba(255, 255, 255, 0.8);
    --panel-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.9), 0 12px 40px rgba(9, 28, 24, 0.08);
    --tile-bg: rgba(255, 255, 255, 0.55);
    --tile-border: rgba(255, 255, 255, 0.85);
    --tile-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.9);
    --tile-fallback: #FFFFFF;
    --pill-bg: rgba(255, 255, 255, 0.8);
    --pill-shadow: inset 0 1px 0 #FFFFFF, 0 1px 3px rgba(9, 28, 24, 0.08);
    color: var(--fg);
  }

  .surface-dark {
    --fg: #FFFFFF;
    --fg-muted: rgba(255, 255, 255, 0.72);
    --attention-fg: var(--color-attention);
    --focus-ring: #FFFFFF;
    --glass-shadow: 0 8px 32px rgba(0, 0, 0, 0.3);
    --glass-fallback: var(--glass-fallback-dark);
    --panel-bg: linear-gradient(160deg, rgba(255, 255, 255, 0.1), rgba(255, 255, 255, 0.04));
    --panel-border: rgba(255, 255, 255, 0.14);
    --panel-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.08), 0 12px 40px rgba(0, 0, 0, 0.3);
    --tile-bg: rgba(255, 255, 255, 0.08);
    --tile-border: rgba(255, 255, 255, 0.12);
    --tile-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.06);
    --tile-fallback: #1A3A33;
    --pill-bg: rgba(255, 255, 255, 0.16);
    --pill-shadow: none;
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
  .app-blob-4 { width: 25vmax; height: 25vmax; top: 22%; left: -8vmax; background: var(--blob-2); }

  /* Trame de points discrète, seulement dans deux coins. */
  .app-dots {
    position: absolute;
    inset: 0;
    background-image: radial-gradient(var(--dots-color) 0.8px, transparent 1.1px);
    background-size: 11px 11px;
    opacity: var(--dots-opacity);
    -webkit-mask-image: radial-gradient(circle at 100% 0%, #000 0, transparent 35%), radial-gradient(circle at 0% 100%, #000 0, transparent 30%);
    mask-image: radial-gradient(circle at 100% 0%, #000 0, transparent 35%), radial-gradient(circle at 0% 100%, #000 0, transparent 30%);
  }

  .glass-sheet {
    margin: auto auto 0;
    width: 100%;
    max-width: 100%;
    padding: 0;
    color: var(--fg);
    border-radius: 24px 24px 0 0;
    padding-bottom: env(safe-area-inset-bottom);
  }
  .glass-sheet::backdrop {
    background: rgba(9, 28, 24, 0.35);
  }
  @media (min-width: 768px) {
    .glass-sheet {
      margin: auto;
      max-width: 32rem;
      border-radius: 24px;
      padding-bottom: 0;
    }
  }

  @supports not ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px))) {
    .glass, .glass-group { background: var(--glass-fallback); }
    .glass-tile { background: var(--tile-fallback); }
    .glass-strong { background: var(--color-ink); }
    @media (min-width: 1024px) {
      .app-content { background: var(--glass-fallback); }
    }
  }

  @media (prefers-reduced-transparency: reduce) {
    .glass, .glass-strong, .glass-group, .app-content {
      -webkit-backdrop-filter: none;
      backdrop-filter: none;
    }
    .glass, .glass-group { background: var(--glass-fallback); }
    .glass-tile { background: var(--tile-fallback); }
    .glass-strong { background: var(--color-ink); }
    .app-dots { display: none; }
    @media (min-width: 1024px) {
      .app-content { background: var(--glass-fallback); }
    }
  }

  /* Sur ordinateur, le groupe n'est plus un panneau : le contenu entier en est déjà un.
     Placé en dernier pour l'emporter aussi sur les fonds de secours. */
  @media (min-width: 1024px) {
    .glass-group {
      padding: 0;
      background: none;
      -webkit-backdrop-filter: none;
      backdrop-filter: none;
      border: 0;
      border-radius: 0;
      box-shadow: none;
    }
  }
}
```

- [ ] **Step 3: Fond — 4ᵉ tache et trame**

Remplacer `src/components/ui/AppBackground.tsx` par :

```tsx
export function AppBackground() {
  return (
    <div aria-hidden="true" className="app-bg pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      <span className="app-blob app-blob-1" />
      <span className="app-blob app-blob-2" />
      <span className="app-blob app-blob-3" />
      <span className="app-blob app-blob-4" />
      <span className="app-dots" />
    </div>
  );
}
```

- [ ] **Step 4: Remplacer `.glass-flat` par `.glass-tile`**

- `src/components/ui/Button.tsx:8` : `secondary: 'glass-flat text-fg',` → `secondary: 'glass-tile text-fg',`
- `src/components/ui/StatusChip.tsx:6` : `todo: 'glass-flat text-fg',` → `todo: 'glass-tile text-fg',`
- `src/components/ui/Skeleton.tsx:4` : `cx('glass-flat animate-shimmer rounded-[20px]', className)` → `cx('glass-tile animate-shimmer', className)`
- `src/features/auth/MagicLinkForm.tsx:12` : `'glass-flat min-h-11 …'` → `'glass-tile min-h-11 w-full rounded-2xl px-4 text-base font-normal text-fg'`
- `src/features/design/ThemeSwitch.tsx:25` : `className="glass-flat inline-flex gap-1 rounded-2xl p-1"` → `className="glass-tile inline-flex gap-1 rounded-2xl p-1"`
- `src/features/design/DesignPage.tsx:87` : `<div className="glass-flat rounded-[20px] p-5">` → `<div className="glass-tile p-5">` (cette section sera refaite en tâche 5)

Run: `grep -rn "glass-flat\|--glass-bg\|--glass-border" src` → Expected: aucune ligne.

- [ ] **Step 5: Vérifier**

Run: `npm run build && npm run lint && npm run test`
Expected: les trois passent.

- [ ] **Step 6: Commit**

```bash
git add src/styles src/components/ui src/features/auth/MagicLinkForm.tsx src/features/design
git commit -m "Étape 1B : verre à deux niveaux, pastille et trame de points dans les styles

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 3: Composants — carte, panneau, navigation

**Files:**
- Modify: `src/components/ui/GlassCard.tsx`
- Create: `src/components/ui/Panel.tsx`
- Modify: `src/components/ui/TaskCard.tsx:22`
- Modify: `src/components/ui/QuadrantCard.tsx:7-12,18`
- Modify: `src/app/AppShell.tsx:31,52-56,70`
- Modify: `src/features/design/ThemeSwitch.tsx:32`

**Interfaces:**
- Consumes: classes `.glass`, `.glass-tile`, `.glass-group`, `.app-content`, `.nav-pill` (tâche 2).
- Produces: `GlassCard({ variant?: 'panel' | 'tile' = 'tile', ...HTMLAttributes<HTMLDivElement> })` ; `Panel(props: HTMLAttributes<HTMLDivElement>)` qui rend `<div class="glass-group …">`.

- [ ] **Step 1: `GlassCard` avec variante**

Remplacer `src/components/ui/GlassCard.tsx` par :

```tsx
import type { HTMLAttributes } from 'react';
import { cx } from '../../lib/cx';

export type GlassCardVariant = 'panel' | 'tile';

const VARIANT_CLASSES: Record<GlassCardVariant, string> = {
  panel: 'glass p-5',
  tile: 'glass-tile p-5',
};

type GlassCardProps = HTMLAttributes<HTMLDivElement> & { variant?: GlassCardVariant };

export function GlassCard({ variant = 'tile', className, ...rest }: GlassCardProps) {
  return <div className={cx(VARIANT_CLASSES[variant], className)} {...rest} />;
}
```

- [ ] **Step 2: Créer `Panel`**

`src/components/ui/Panel.tsx` :

```tsx
import type { HTMLAttributes } from 'react';
import { cx } from '../../lib/cx';

// Regroupe des cartes : panneau de verre sur téléphone, simple groupe sur ordinateur (le contenu est déjà un panneau).
export function Panel({ className, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cx('glass-group', className)} {...rest} />;
}
```

- [ ] **Step 3: Cartes de tâche et quadrants**

`src/components/ui/TaskCard.tsx:22` : `cx('glass @container …` → `cx('glass-tile @container flex flex-col gap-2 p-3 @[16rem]:p-4', className)`.

`src/components/ui/QuadrantCard.tsx`, remplacer le tableau et la classe de base :

```tsx
const QUADRANT_CLASSES: Record<Quadrant, string> = {
  do: 'surface-light bg-attention',
  plan: 'glass-tile border-2 border-attention',
  delegate: 'glass-strong surface-dark',
  later: 'glass-tile text-fg-muted',
};
```

et ligne 18 : `cx('flex min-h-40 min-w-0 flex-col gap-3 rounded-2xl p-3 sm:p-4', QUADRANT_CLASSES[quadrant], className)`.

- [ ] **Step 4: Pastille et grand panneau dans `AppShell`**

- Ligne 31 : `isActive && 'bg-fg/10 font-semibold'` → `isActive && 'nav-pill font-semibold'`.
- Ligne 70 : même remplacement.
- Remplacer le bloc `<main>…</main>` par :

```tsx
      <main className="mx-auto min-h-dvh max-w-3xl px-4 pb-[calc(env(safe-area-inset-bottom)+8rem)] pt-[calc(env(safe-area-inset-top)+1.5rem)] lg:ml-68 lg:max-w-none lg:py-4 lg:pl-0 lg:pr-4">
        <div className="app-content">
          <div key={location.pathname} className="animate-fade">
            <Outlet />
          </div>
        </div>
      </main>
```

`src/features/design/ThemeSwitch.tsx:32` : `choice === value && 'bg-fg/10'` → `choice === value && 'nav-pill'`.

- [ ] **Step 5: Vérifier**

Run: `grep -rn "bg-fg/10" src` → Expected: seule la ligne de `TimeBar.tsx` (piste de la barre, qui reste).
Run: `npm run build && npm run lint && npm run test` → Expected: les trois passent.

- [ ] **Step 6: Commit**

```bash
git add src/components/ui src/app/AppShell.tsx src/features/design/ThemeSwitch.tsx
git commit -m "Étape 1B : cartes nettes, panneaux et pastille dans la navigation

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 4: Aire en dégradé sous la courbe

**Files:**
- Modify: `src/lib/charts.ts`
- Modify: `src/lib/charts.test.ts`
- Modify: `src/components/charts/Sparkline.tsx`

**Interfaces:**
- Produces: `sparklineAreaPath(coords: Array<{ x: number; y: number }>, height: number): string` — chemin SVG fermé sous la courbe, `''` s'il y a moins de deux points.

- [ ] **Step 1: Test qui échoue**

Dans `src/lib/charts.test.ts`, ajouter `sparklineAreaPath` à l'import de la ligne 2 et à la fin :

```ts
describe('sparklineAreaPath', () => {
  it("ferme l'aire sous la courbe jusqu'en bas", () => {
    expect(
      sparklineAreaPath(
        [
          { x: 0, y: 20 },
          { x: 50, y: 10 },
          { x: 100, y: 0 },
        ],
        20,
      ),
    ).toBe('M0,20 L50,10 L100,0 L100,20 L0,20 Z');
  });
  it("ne dessine pas d'aire avec moins de deux points", () => {
    expect(sparklineAreaPath([{ x: 50, y: 0 }], 20)).toBe('');
    expect(sparklineAreaPath([], 20)).toBe('');
  });
});
```

- [ ] **Step 2: Vérifier l'échec**

Run: `npx vitest run src/lib/charts.test.ts`
Expected: FAIL (`sparklineAreaPath is not a function`).

- [ ] **Step 3: Implémenter**

À la fin de `src/lib/charts.ts` :

```ts
export function sparklineAreaPath(coords: Array<{ x: number; y: number }>, height: number): string {
  const first = coords[0];
  const last = coords.at(-1);
  if (coords.length < 2 || !first || !last) return '';
  const line = coords.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x},${p.y}`).join(' ');
  return `${line} L${last.x},${height} L${first.x},${height} Z`;
}
```

- [ ] **Step 4: Vérifier le passage**

Run: `npx vitest run src/lib/charts.test.ts` → Expected: PASS.

- [ ] **Step 5: Dessiner l'aire dans `Sparkline`**

Remplacer `src/components/charts/Sparkline.tsx` par :

```tsx
import { useId } from 'react';
import { sparklineAreaPath, sparklineCoords } from '../../lib/charts';

type SparklineProps = { values: number[]; label: string; width?: number; height?: number };

export function Sparkline({ values, label, width = 160, height = 40 }: SparklineProps) {
  const gradientId = `spark-${useId().replace(/:/g, '')}`;
  const coords = sparklineCoords(values, width, height, 4);
  const points = coords.map((p) => `${p.x},${p.y}`).join(' ');
  const area = sparklineAreaPath(coords, height);
  const last = coords.at(-1);
  const text = `${label} : ${values.join(', ')}`;

  return (
    <figure className="flex flex-col gap-2">
      <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} role="img" aria-label={text}>
        <title>{text}</title>
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" style={{ stopColor: 'var(--color-success)', stopOpacity: 0.35 }} />
            <stop offset="1" style={{ stopColor: 'var(--color-success)', stopOpacity: 0 }} />
          </linearGradient>
        </defs>
        {area && <path className="animate-fade" d={area} fill={`url(#${gradientId})`} />}
        <polyline className="animate-fade" points={points} fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
        {last && <circle cx={last.x} cy={last.y} r={3.5} fill="var(--color-success)" />}
      </svg>
      <figcaption className="text-sm text-fg-muted">{label}</figcaption>
    </figure>
  );
}
```

- [ ] **Step 6: Vérifier et commit**

Run: `npm run build && npm run lint && npm run test` → Expected: les trois passent.

```bash
git add src/lib/charts.ts src/lib/charts.test.ts src/components/charts/Sparkline.tsx
git commit -m "Étape 1B : aire en dégradé vert sous la petite courbe

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 5: Écrans regroupés en panneaux et page /design

**Files:**
- Modify: `src/features/today/TodayPage.tsx`, `src/features/tasks/TasksPage.tsx`, `src/features/matrix/MatrixPage.tsx`, `src/features/profile/ProfilePage.tsx`, `src/features/auth/AuthLayout.tsx`, `src/app/NotFoundPage.tsx`, `src/features/design/DesignPage.tsx`

**Interfaces:**
- Consumes: `Panel` (`../../components/ui/Panel`, ou `../components/ui/Panel` depuis `src/app`), `GlassCard` avec `variant` (tâche 3).

Règle : contenu et ordre inchangés ; aucune `Panel` dans une autre `Panel` ni dans un `GlassCard variant="panel"`.

- [ ] **Step 1: Ma journée, Tâches, 404**

`TodayPage.tsx` : importer `Panel` et entourer l'`EmptyState` :

```tsx
      <Panel>
        <EmptyState
          title="Rien d'urgent aujourd'hui."
          message="Ajoute une tâche ou dicte-la."
          action={<Button onClick={() => setOpen(true)}>Ajouter une tâche</Button>}
        />
      </Panel>
```

`TasksPage.tsx` :

```tsx
import { EmptyState } from '../../components/ui/EmptyState';
import { Panel } from '../../components/ui/Panel';

export function TasksPage() {
  return (
    <>
      <h1 className="mb-5 text-2xl font-semibold">Tâches</h1>
      <Panel>
        <EmptyState title="Aucune tâche pour l'instant." message="Les tâches que tu ajoutes apparaîtront ici." />
      </Panel>
    </>
  );
}
```

`src/app/NotFoundPage.tsx` : importer `Panel` depuis `'../components/ui/Panel'` et entourer l'`EmptyState` existant de `<Panel>…</Panel>` (props inchangées).

- [ ] **Step 2: Matrice, Profil, Connexion**

`MatrixPage.tsx` :

```tsx
import { Panel } from '../../components/ui/Panel';
import { QuadrantCard } from '../../components/ui/QuadrantCard';
import { QUADRANTS } from '../../lib/types';

export function MatrixPage() {
  return (
    <>
      <h1 className="mb-5 text-2xl font-semibold">Matrice</h1>
      <Panel>
        <div className="grid grid-cols-2 gap-2 min-[22.5rem]:gap-3 lg:grid-cols-4">
          {QUADRANTS.map((quadrant) => (
            <QuadrantCard key={quadrant} quadrant={quadrant} count={0}>
              <p className="text-sm">Aucune tâche</p>
            </QuadrantCard>
          ))}
        </div>
      </Panel>
    </>
  );
}
```

`ProfilePage.tsx` : importer `Panel` et entourer le `<GlassCard className="flex flex-col gap-4">…</GlassCard>` de `<Panel>…</Panel>`.

`AuthLayout.tsx` : `<GlassCard className="flex flex-col gap-5">` → `<GlassCard variant="panel" className="flex flex-col gap-5">` (pas d'`AppShell` ici : la carte de connexion est le panneau, ses champs et boutons sont des cartes).

- [ ] **Step 3: Page /design**

Dans `DesignPage.tsx`, importer `Panel` (`import { Panel } from '../../components/ui/Panel';`) puis :

Remplacer la section « Verre » par :

```tsx
      <Section title="Panneau et cartes">
        <p className="text-fg-muted">Le panneau floute et regroupe ; les cartes posées dedans restent nettes. Utilise le choix du thème en haut pour voir le mode sombre.</p>
        <Panel className="grid gap-3 sm:grid-cols-3">
          <GlassCard>Carte : posée dans un panneau, sans flou.</GlassCard>
          <GlassCard>Deuxième carte du même panneau.</GlassCard>
          <div className="glass-strong surface-dark rounded-2xl p-5">Verre foncé : quadrant Déléguer.</div>
        </Panel>
      </Section>
```

Entourer de `<Panel>` le contenu en grille des sections « Cartes de tâche », « Quadrants », « Graphiques », « Chargement », « État vide », en transférant la grille sur le `Panel` :

- Cartes de tâche : `<div className="grid gap-3 lg:grid-cols-3">` → `<Panel className="grid gap-3 lg:grid-cols-3">` (et `</div>` → `</Panel>`).
- Quadrants : `<div className="grid grid-cols-2 gap-2 min-[22.5rem]:gap-3 lg:grid-cols-4">` → `<Panel className="grid grid-cols-2 gap-2 min-[22.5rem]:gap-3 lg:grid-cols-4">`.
- Graphiques : `<div key={replay} className="grid gap-3 sm:grid-cols-2">` → `<Panel key={replay} className="grid gap-3 sm:grid-cols-2">`.
- Chargement : `<div role="status" className="flex flex-col gap-2">` → `<Panel role="status" className="gap-2">`.
- État vide : `<EmptyState … />` → `<Panel><EmptyState title="Rien d'urgent aujourd'hui." message="Ajoute une tâche ou dicte-la." action={<Button>Ajouter une tâche</Button>} /></Panel>`.

Les boutons placés sous ces grilles restent en dehors du `Panel`.

- [ ] **Step 4: Vérifier**

Run: `npm run build && npm run lint && npm run test` → Expected: les trois passent.

- [ ] **Step 5: Commit**

```bash
git add src/features src/app/NotFoundPage.tsx
git commit -m "Étape 1B : écrans regroupés en panneaux de verre

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 6: Documentation, captures et envoi

**Files:**
- Modify: `CLAUDE.md:99-107`

- [ ] **Step 1: Mettre à jour la section Glassmorphism du `CLAUDE.md`**

Remplacer les lignes 100 à 102 (Fond, Surfaces, Mode sombre) par :

```markdown
  - **Fond de l'app** : dégradé très pâle (jaune `#FFF4CC`, vert `#DDF5E5`, pointe de rose `#FDE2E2`) avec 4 grandes taches floues fixes et une trame de points discrète dans deux coins (points `rgba(9,28,24,.2)`, maille 11 px, opacité .45 ; masquée si la transparence est réduite). Pas d'animation lourde.
  - **Verre à deux niveaux** :
    - **Panneau** (`.glass`, barre du bas, menu, feuilles, groupe de cartes `Panel`, grand panneau du contenu sur ordinateur) : `linear-gradient(160deg, rgba(255,255,255,.42), rgba(255,255,255,.16))`, `backdrop-filter: blur(22px) saturate(160%)`, bordure `1px rgba(255,255,255,.8)`, `border-radius: 24px`, ombre `inset 0 1px 0 rgba(255,255,255,.9), 0 12px 40px rgba(9,28,24,.08)`. **Seul le panneau floute.**
    - **Carte** (`.glass-tile`, `GlassCard` par défaut, cartes de tâche, boutons secondaires, champs) : `rgba(255,255,255,.55)`, aucun flou, bordure `1px rgba(255,255,255,.85)`, `border-radius: 16px`, reflet `inset 0 1px 0 rgba(255,255,255,.9)`.
    - **Élément actif** (onglet, choix) : pastille `rgba(255,255,255,.8)` avec reflet.
  - **Mode sombre** : fond encre `#091C18` ; panneau `rgba(255,255,255,.10 → .04)`, bordure `.14` ; carte `rgba(255,255,255,.08)`, bordure `.12` ; pastille `.16`.
```

et la ligne 107 par :

```markdown
  - Composants réutilisables : `GlassCard` (`variant` `tile` ou `panel`), `Panel`, `GlassSheet`, `GlassBar`. Jamais de panneau dans un panneau.
```

- [ ] **Step 2: Vérification complète**

Run: `npm run build && npm run lint && npm run test`
Expected: les trois passent.

- [ ] **Step 3: Captures**

Lancer `npm run dev` en arrière-plan, puis avec l'outil navigateur (Playwright) :
- `/design` à 360 × 800 et 1280 × 800, en clair puis en sombre (bouton du thème en haut de la page) ;
- `/connexion` à 360 × 800 en clair.

Vérifier sur chaque capture : points visibles seulement dans deux coins, cartes plus blanches posées dans des panneaux, pastille sur l'onglet actif, sur ordinateur un grand panneau autour du contenu sans panneau visible à l'intérieur, texte lisible.
Ma journée et Matrice demandent une connexion : elles se vérifient sur le site Vercel après l'envoi (étape 5).

- [ ] **Step 4: Secours**

Run: `grep -c "prefers-reduced-transparency" dist/assets/*.css` → Expected: au moins 1 ; et `grep -o "app-dots{display:none}" dist/assets/*.css` → Expected: une ligne.

- [ ] **Step 5: Commit et envoi**

```bash
git add CLAUDE.md
git commit -m "Étape 1B : charte du verre à deux niveaux dans CLAUDE.md

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
git push origin main
```

Expected: le déploiement Vercel se lance tout seul ; vérifier qu'il passe à « Ready ».
