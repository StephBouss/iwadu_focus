# Verre à deux niveaux et trame de points — conception

Date : 2026-12-02
Inspiration : un tableau de bord d'analyse en glassmorphisme fourni par Steph (fond texturé de points, panneaux de verre qui regroupent des cartes plus blanches, courbes intégrées aux cartes, pastille sur l'élément actif).
Maquettes validées : `.superpowers/brainstorm/…/verre-direction-v2.html`, version **B1 · Verre plus présent**.

## Objectif

Faire évoluer le verre dépoli actuel vers un rendu plus riche, sur toute l'application, **sans toucher aux trois couleurs ni à leur sens** (jaune attention, rouge blocage, vert validation). Aucune nouvelle fonction, aucun changement de base de données.

## Décisions

- On reprend le **rendu** du visuel, pas ses couleurs (indigo, lavande, turquoise refusés : règle des trois couleurs du CLAUDE.md).
- On garde le fond dégradé jaune, vert et rose.
- Trame de points **légère** (A1), puis **réduite** encore.
- Verre **plus présent** (B1) : flou plus fort, reflet blanc en haut des panneaux, cartes plus transparentes.

## 1. Fond (`AppBackground`, `tokens.css`, `glass.css`)

- Dégradé inchangé : `linear-gradient(135deg, #FFF4CC 0%, #DDF5E5 55%, #FDE2E2 100%)`.
- Taches floues : les 3 actuelles plus une 4ᵉ verte (`--blob-2`), à gauche vers le premier tiers de la hauteur, pour que le verre ait de la matière à montrer.
- **Trame de points** : un calque `.app-dots` au-dessus des taches.
  - Clair : `radial-gradient(rgba(9,28,24,.2) .8px, transparent 1.1px)`, maille de 11 px, opacité 0,45.
  - Visible uniquement en haut à droite (masque radial de 35 %) et en bas à gauche (30 %).
  - Sombre : points `rgba(255,255,255,.25)`, opacité 0,3.
  - Masqué si `prefers-reduced-transparency: reduce`.

## 2. Verre à deux niveaux

Deux surfaces, une seule floutée : la règle « jamais de flou imbriqué » reste vraie.

| Niveau | Classe | Rôle | Réglages (clair) |
|---|---|---|---|
| Panneau | `.glass` (modifiée) | Regroupe des cartes ; seule surface qui floute | fond `linear-gradient(160deg, rgba(255,255,255,.42), rgba(255,255,255,.16))`, `backdrop-filter: blur(22px) saturate(160%)`, bordure `1px rgba(255,255,255,.8)`, rayon 24 px, ombre `inset 0 1px 0 rgba(255,255,255,.9), 0 12px 40px rgba(9,28,24,.08)` |
| Carte | `.glass-tile` (nouvelle) | Contenu posé dans un panneau ou seul sur le fond | fond `rgba(255,255,255,.55)`, **aucun flou**, bordure `1px rgba(255,255,255,.85)`, rayon 16 px, ombre `inset 0 1px 0 rgba(255,255,255,.9)` |

- **Mode sombre** : panneau `linear-gradient(160deg, rgba(255,255,255,.10), rgba(255,255,255,.04))`, bordure `rgba(255,255,255,.14)` ; carte `rgba(255,255,255,.08)`, bordure `rgba(255,255,255,.12)`.
- **Secours** (`@supports not (backdrop-filter…)` et `prefers-reduced-transparency`) : panneau sur `--glass-fallback` opaque, carte en blanc opaque (`#FFFFFF`, sombre `#1A3A33`).
- **Texte secondaire** : `--fg-muted` passe de `#52615D` à `#3E4C48` en clair, pour garder au moins 4,5:1 sur les cartes plus transparentes. À vérifier par le calcul sur le pire cas (carte au-dessus de la tache la plus foncée).
- `.glass-strong` (verre foncé du quadrant `delegate`) ne change pas.
- Les variables du verre sont aussi redéfinies dans `.surface-light` et `.surface-dark`.

## 3. Composants

- `GlassCard` reçoit `variant?: 'panel' | 'tile'`, **`tile` par défaut** : tous les usages actuels deviennent des cartes sans flou. Les écrans les regroupent ensuite dans des panneaux.
- `GlassBar` (barre du bas) et `GlassSheet` (feuilles) utilisent le panneau.
- `Skeleton`, `TaskCard`, `QuadrantCard` (`plan`, `later`) et `StatusChip` utilisent la carte quand ils sont en verre.
- `Button variant="secondary"` : surface carte (pas de flou), pour rester net dans un panneau.

## 4. Navigation

- Onglet actif, barre du bas et menu latéral : **pastille blanche** `rgba(255,255,255,.8)` avec un reflet `inset 0 1px 0 #fff` et une ombre `0 1px 3px rgba(9,28,24,.08)`. En sombre : `rgba(255,255,255,.16)`. Elle remplace le voile `bg-fg/10`.
- Ordinateur (≥ 1024 px) : le menu latéral reste un panneau ; la zone de contenu devient un grand panneau, comme sur le visuel.
- Téléphone : pas de panneau autour de tout l'écran (trop étroit) ; chaque écran regroupe ses cartes dans un ou plusieurs panneaux.

## 5. Écrans existants

Ma journée, Tâches, Matrice, Profil, Connexion, Inscription, 404 et `/design` : regrouper les cartes voisines dans un panneau, sans changer leur contenu ni leur ordre. Sur ordinateur, à l'intérieur du grand panneau, les sections restent des cartes (pas de panneau dans le panneau).

## 6. Graphiques

- `Sparkline` : aire sous la courbe en dégradé vertical qui s'efface vers le bas (opacité 0,35 → 0), sans axes. Couleur : celle de la donnée (vert pour les tâches terminées).
- `ProgressRing`, `TimeBar`, `QuadrantDonut` : inchangés, simplement posés sur des cartes.

## 7. Documentation

- Mettre à jour la section **Glassmorphism** du `CLAUDE.md` avec les nouvelles valeurs (deux niveaux, trame de points) et la règle : seul le panneau floute.
- Ajouter dans `/design` une section « Panneau et cartes » (clair et sombre).

## 8. Vérification

- `npm run build`, `npm run lint`, `npm run test` passent.
- Calcul du contraste : texte encre et texte secondaire sur une carte, dans le pire cas, en clair et en sombre.
- Captures à 360 px et 1280 px, en clair et en sombre, de Ma journée, Matrice et `/design`.
- Avec la transparence réduite activée : fonds opaques et pas de trame.

## Hors périmètre

Nouvelles couleurs, nouvelles fonctions, nouveaux graphiques, changements de données ou d'API.
