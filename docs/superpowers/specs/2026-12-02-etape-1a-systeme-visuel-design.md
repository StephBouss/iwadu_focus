# Étape 1A — Système visuel : document de conception

Date : 2026-12-02 · Validé à l'oral par Steph, section par section.
Références : `CLAUDE.md` (section Interface) et `docs/PRD-MVP.md` (sections 2, 3 bis et F02).

## 1. Découpage de l'étape 1

| Partie | Contenu | Validation par Steph |
|---|---|---|
| **1A — Système visuel** (ce document) | Projet front, système visuel, composants, graphiques, animations, mise en page, page `/design` | `/design` sur téléphone et ordinateur |
| **1B — Base et connexion** | Neon (`main` et `dev`), tables de la section 6 du PRD, RLS, API Hono sur Cloudflare Pages Functions, connexion par lien magique | Lien reçu sur téléphone, connexion réussie |
| **1C — Profils et administration** | Inscription en 3 questions (F01), modèles par domaine, « Donner un avis » (F04), super-admin (F03), invitations | Critère de fin de l'étape 1 du PRD |

Chaque partie se termine par : build, lint et tests verts, liste de tests pour Steph, validation, commit `Étape 1X : <résumé>`, puis `git push origin main` vers `https://github.com/StephBouss/iwadu_focus.git`.

## 2. Décisions prises pendant la conception

1. **E-mails de connexion (concerne 1B)** : Neon Auth propose le lien magique (plugin géré, en bêta). Pendant le MVP, **le serveur d'e-mails de Neon** envoie les liens, car Steph n'a pas encore de domaine : sans domaine vérifié, Resend n'envoie qu'à l'adresse du titulaire du compte. Resend sera branché plus tard via le webhook `send.magic_link` de Neon Auth. Le code d'envoi reste remplaçable.
2. **Invitations (concerne 1C)** : le super-admin saisit l'e-mail et le nom du testeur. L'app crée l'espace et la ligne `invitations`, puis affiche un lien à copier (WhatsApp ou autre). Le testeur ouvre le lien, demande son lien magique, et à sa première connexion il est rattaché à son espace comme `manager` grâce à son e-mail.
3. **Animations** : CSS pur, sans la bibliothèque `motion`, pour rester léger sur Android d'entrée de gamme. `motion` ne sera ajoutée que si un effet l'exige, avec une justification.
4. **Mode sombre** : il suit `prefers-color-scheme`. Un attribut `data-theme` sur `<html>` permet de forcer le mode, avec un bouton sur `/design` en 1A et un réglage dans Profil plus tard.
5. **Polices** : Inter et Poppins sont hébergées dans le projet (paquets `@fontsource`), sans appel à Google Fonts.
6. **Nom du dépôt** : `iwadu_focus` sur GitHub, `iwadu-focus` partout ailleurs (package npm, Neon, Cloudflare).

## 3. Périmètre de 1A

**Inclus** : projet Vite, React 18, TypeScript strict et Tailwind CSS ; React Router ; ESLint ; Vitest ; système visuel complet ; composants, graphiques et animations ; mise en page mobile first ; page `/design` ; 4 pages d'onglets vides avec leur état vide ; `public/_redirects`.

**Exclus** : base de données, API, connexion, appel à l'IA, vrai micro, mise en ligne sur Cloudflare. Tout cela arrive en 1B et 1C.

## 4. Fichiers et composants

### Fondations
- `package.json`, nommé `iwadu-focus`, avec les scripts `dev`, `build`, `lint`, `test` et `preview`.
- `src/styles/tokens.css` : les variables CSS `--color-attention`, `--color-attention-text`, `--color-danger`, `--color-success`, `--color-success-strong`, `--color-ink`, les réglages du verre (fond, flou, bordure, rayon de 20 px, ombre), le fond dégradé et ses variantes sombres.
- La configuration Tailwind expose ces variables (`bg-attention`, `text-ink`…). Aucune valeur de couleur n'est écrite en dur ailleurs.
- `src/styles/glass.css` : la classe de verre, le fond opaque de secours (`@supports not (backdrop-filter: blur(1px))` et `prefers-reduced-transparency`) et les animations (`@keyframes`) coupées par `prefers-reduced-motion`.
- `public/_redirects` contient `/* /index.html 200`.

### Composants génériques — `src/components/ui/`
| Composant | Rôle et règles |
|---|---|
| `GlassCard` | Surface en verre standard |
| `GlassSheet` | Feuille qui glisse du bas sur téléphone, fenêtre centrée à partir de 768 px. Se ferme avec Échap et par un clic sur le fond. Le focus reste dans la feuille tant qu'elle est ouverte |
| `GlassBar` | Barre en verre (la barre du bas). Respecte `env(safe-area-inset-bottom)` |
| `Button` | `primary` : vert fort, texte blanc · `secondary` : verre, texte encre · `danger` : rouge, texte blanc · hauteur minimale de 44 px |
| `Badge` | Pastille d'alerte : jaune, texte encre · rouge, texte blanc pour « En retard » et « Bloquée » |
| `StatusChip` | `todo` neutre · `in_progress` contour encre · `in_review` jaune · `done` vert, texte encre |
| `QuadrantCard` | `do` jaune plein · `plan` contour jaune sur verre · `delegate` verre foncé avec une icône de personne · `later` verre clair, texte grisé |
| `TaskCard` | Titre, échéance et statut visibles. « Plus de détails » se déplie. Rouge uniquement si la tâche est en retard ou bloquée, vert uniquement si elle est terminée |
| `Logo` | « Iwadu Focus » en texte encre, blanc en mode sombre |
| `Skeleton` | Bloc de chargement en verre, avec un reflet animé en `opacity` |

Il n'y a jamais de flou imbriqué : un composant posé dans une surface en verre n'applique pas son propre `backdrop-filter`.

### Graphiques — `src/components/charts/`
SVG fait maison, sans bibliothèque. Chaque graphique a un `aria-label` et un `<title>`.
- `ProgressRing` (terminées / prévues) : vert quand il est plein, sinon encre.
- `TimeBar` (estimé / disponible) : encre jusqu'à 85 %, jaune au-delà de 85 %, rouge au-delà de 100 %.
- `QuadrantDonut` : répartition des tâches entre `do`, `plan`, `delegate` et `later`, avec les mêmes styles que les quadrants.
- `Sparkline` : tâches terminées sur 7 jours.

### Mise en page — `src/app/`
- `AppShell` :
  - en dessous de 1024 px : `GlassBar` en bas avec 4 onglets (Ma journée, Tâches, Matrice, Profil) et un bouton micro flottant au-dessus de la barre ;
  - à partir de 1024 px : menu latéral.
- Routes : `/` (Ma journée), `/taches`, `/matrice`, `/profil`, et `/design`, déclarée uniquement si `import.meta.env.DEV`.
- Chaque onglet affiche son état vide. Ma journée affiche « Rien d'urgent aujourd'hui. Ajoute une tâche ou dicte-la. »

### Logique pure — `src/lib/`
- `format.ts` : `formatFcfa(25000)` renvoie `25 000 FCFA`, avec une espace insécable pour les milliers. Testée avec Vitest.

## 5. Animations

Durée de 150 à 400 ms, uniquement `transform` et `opacity`. Si `prefers-reduced-motion` est activé, l'état final s'affiche directement.

| Animation | Démonstration sur `/design` |
|---|---|
| La carte atterrit dans son quadrant | Bouton « Classer » |
| La coche verte rebondit | Bouton « Terminer » sur une `TaskCard` |
| Les anneaux et les barres se remplissent | À l'ouverture et avec le bouton « Rejouer » |
| La feuille glisse du bas | Bouton « Ouvrir la feuille » |
| L'onde du micro | Mode « enregistrement » simulé |
| Le squelette de chargement | Bloc d'exemple |
| Le fondu entre les pages | Changement d'onglet |

## 6. La page `/design`

Elle est organisée en sections : couleurs (avec leur sens et le ratio de contraste), verre (clair et sombre), boutons, badges et statuts, cartes de tâche (normale, en retard, terminée), 4 quadrants, 4 graphiques avec des données d'exemple, animations, squelettes, et un bouton pour basculer entre clair et sombre.

## 7. Accessibilité et performance

- Les boutons qui n'affichent qu'une icône ont un `aria-label`.
- Le focus est visible (`:focus-visible`), en encre ou en blanc selon le mode.
- Les zones tactiles mesurent au moins 44 px et les champs 16 px.
- Jamais de texte jaune sur fond clair : on utilise `#8A5A00`.
- Les contrastes sont vérifiés par un outil automatique sur `/design`.
- Aucune dépendance lourde : React, React Router, Tailwind et les polices `@fontsource` suffisent.

## 8. Vérifications et tests

- `npm run build`, `npm run lint` et `npm run test` passent.
- Je prends des captures de `/design` à 360, 390, 768 et 1280 px, en mode clair et en mode sombre.
- Steph reçoit une liste de tests sur ordinateur (`npm run dev`, puis `/design`) et sur téléphone (adresse réseau locale, sur le même Wi-Fi), avec le résultat attendu de chaque test en une phrase.
