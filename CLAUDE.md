# CLAUDE.md — Iwadu Focus

## Le produit
Iwadu Focus est une application web **mobile first** de gestion des tâches et des priorités, ouverte à tous les métiers (chef d'entreprise, manager, comptable, financier, marketing, RH, commercial, juriste, indépendant…).
Elle classe chaque tâche avec la matrice d'Eisenhower grâce à 5 questions au plus, construit la journée, propose des sous-étapes, suggère qui doit faire quoi et mesure la performance.
Elle fait partie de la gamme **Iwadu** (Iwadu Cash, Iwadu Pharma…).
Nom technique du projet partout : **`iwadu-focus`** (dossier, dépôt GitHub, projet Neon, projet Cloudflare Pages, nom du package npm).

Le cahier des charges du MVP est dans `docs/PRD-MVP.md`. **Le relire avant chaque étape.**

## Qui pilote le projet
Le propriétaire (Steph) pilote le projet par l'IA et n'est pas développeur.
- Expliquer en français simple ce qui a été fait, ce qui reste, et ce qu'il doit tester.
- Donner les commandes exactes à lancer, une par ligne.
- Ne jamais supposer qu'il sait corriger une erreur seul : proposer la correction.

## Stack (ne pas en changer sans accord)
- React 18 + TypeScript (strict) + Vite + Tailwind CSS
- React Router, TanStack Query, Zod (validation de toutes les réponses d'IA et des formulaires)
- **Base de données : Neon** (Postgres serverless, plan gratuit), projet `iwadu-focus`, branche `main` pour la production et une branche `dev` pour le développement
- Accès à la base : driver `@neondatabase/serverless` + **Drizzle ORM** (schéma dans `src/db/schema.ts`, migrations Drizzle Kit)
- **Authentification : Neon Auth** (Better Auth géré par Neon, utilisateurs dans le schéma `neon_auth`), connexion par **lien magique** envoyé avec Resend. Si le lien magique n'est pas pris en charge par Neon Auth, héberger Better Auth soi-même dans l'API avec son plugin `magicLink` : le signaler avant de choisir
- **API serveur : Hono** sur **Cloudflare Pages Functions** (`functions/api/*`), même projet et même domaine que le site
- **Tâches planifiées** : un petit Worker Cloudflare avec Cron Trigger (`workers/cron/`)
- **E-mails** : Resend (liens magiques, invitations)
- Hébergement : Cloudflare Pages (SPA, fichier `public/_redirects` avec `/* /index.html 200`)
- IA texte : API Anthropic, modèle `claude-haiku-5-5`, appelée **uniquement** depuis l'API serveur
- Transcription vocale : OpenAI `gpt-4o-mini-transcribe`, appelée **uniquement** depuis l'API serveur
- Tests : Vitest pour la logique pure (règles de priorisation, tri de la journée)
- Plus tard : Expo / React Native sur la même base Neon et la même API. Garder la logique métier dans `src/lib/` sans dépendance au DOM pour pouvoir la réutiliser.

## Règles absolues
1. **Sécurité**
   - Aucune clé secrète côté navigateur : le navigateur ne parle qu'à l'API `/api/*`, jamais directement à la base.
   - `DATABASE_URL`, `ANTHROPIC_API_KEY`, `OPENAI_API_KEY`, `RESEND_API_KEY` et les secrets d'authentification vivent dans les variables chiffrées de Cloudflare (et dans `.dev.vars` en local, jamais commité).
2. **Isolation des données**
   - Chaque table métier porte `team_id`.
   - Chaque route de l'API vérifie la session et filtre par l'espace de l'utilisateur.
   - En seconde barrière, RLS Postgres est activé sur toutes les tables, avec l'identifiant de l'utilisateur posé dans chaque transaction (`set_config('app.user_id', …, true)`).
   - Un utilisateur ne voit jamais les données d'un autre espace.
   - Le super-administrateur lit les statistiques agrégées, jamais le contenu des tâches des autres.
3. **Validation par l'utilisateur** : rien de ce que propose l'IA n'est enregistré sans un écran de vérification et un clic de validation (champs, classement, sous-étapes).
4. **Classement déterministe** : le classement urgent / important suit des règles fixes en TypeScript (`src/lib/priority.ts`), testées avec Vitest. L'IA ne fait que pré-remplir les réponses et formuler les questions.
5. **Coût de l'IA** : chaque appel d'IA (texte ou voix) est enregistré dans `ai_usage` (fonction, tokens d'entrée et de sortie, secondes audio, coût estimé en USD). Limite par défaut : 150 appels par utilisateur et par jour.
6. **Migrations** : tout changement de base passe par une migration Drizzle versionnée dans `drizzle/`, testée d'abord sur la branche Neon `dev`. Jamais de modification manuelle non tracée.
7. **Audio** : l'audio n'est jamais stocké. Il est transcrit puis jeté.

## Conventions
- **Langue** : interface, messages et textes en français. Code, noms de variables et de tables en anglais.
- **Monnaie** : montants en FCFA entiers (XAF), affichés avec une espace pour les milliers, par exemple `25 000 FCFA`.
- **Dates** : stockées en UTC (`timestamptz`), affichées dans le fuseau de l'utilisateur (`Africa/Libreville` par défaut).
- **Statuts de tâche** : `todo` (À faire), `in_progress` (En cours), `in_review` (En validation), `done` (Terminée).
- **Quadrants** : `do` (Faire aujourd'hui), `plan` (Planifier), `delegate` (Déléguer), `later` (Reporter).
- **Rôles** : `manager`, `member` dans un espace ; `is_super_admin` sur le profil (Steph uniquement).
- **Structure** :
  - `src/app/` : routes et mises en page
  - `src/features/<domaine>/` : écrans et composants par fonctionnalité
  - `src/lib/` : logique pure
  - `src/components/ui/` : composants génériques
  - `src/db/` : schéma Drizzle et accès à la base
  - `functions/api/` : API serveur (Hono)
  - `workers/cron/` : tâches planifiées

## Interface
- **Mobile first** : concevoir d'abord pour 360 px de large, puis tablette (768 px) et ordinateur (1280 px).
- **Navigation** :
  - Téléphone : barre en bas (Ma journée, Tâches, Matrice, Profil) et un gros bouton micro flottant, toujours à portée du pouce.
  - Ordinateur : menu latéral.
- Zones tactiles d'au moins 44 px, champs de saisie en 16 px (pas de zoom sur iPhone), focus visible.
- Esprit Microsoft To Do : titre, échéance et statut visibles ; le reste dans « Plus de détails ».
- **Trois couleurs avec un seul sens chacune** (variables CSS + thème Tailwind). Une couleur n'est jamais décorative.

| Variable | Code | Sens | Règle de texte |
|---|---|---|---|
| `--color-attention` | `#FFC21A` | Jaune : attention (à faire aujourd'hui, échéance proche, en validation, arbitrage) | Toujours en fond, texte encre dessus (10,9:1). Jamais en texte sur fond clair |
| `--color-attention-text` | `#8A5A00` | Jaune foncé pour du texte « attention » sur fond clair | 5,9:1 sur blanc |
| `--color-danger` | `#DC2626` | Rouge : interdit, blocage (en retard, bloquée, conflit, erreur, suppression) | Texte blanc dessus (4,8:1) |
| `--color-success` | `#16A34A` | Vert : validation (terminée, validée, succès), icônes et pastilles | Texte encre dessus |
| `--color-success-strong` | `#15803D` | Vert des boutons d'action principale (Valider, Créer) | Texte blanc dessus (5,0:1) |
| `--color-ink` | `#091C18` | Encre : texte, icônes, logo | — |

- **Boutons** :
  - action principale en vert fort ;
  - actions secondaires en verre ;
  - suppression en rouge ;
  - pastilles d'alerte en jaune avec texte encre.
- **Quadrants**, distingués par l'intensité sans détourner le sens des couleurs :
  - `do` (Faire aujourd'hui) : jaune plein ;
  - `plan` (Planifier) : contour jaune sur verre ;
  - `delegate` (Déléguer) : verre foncé avec une icône de personne ;
  - `later` (Reporter) : verre clair, texte grisé.
  - Le rouge n'apparaît que si une tâche est en retard ou bloquée, le vert que si elle est terminée.
- **Statuts** :
  - À faire : neutre ;
  - En cours : contour encre ;
  - En validation : jaune ;
  - Terminée : vert ;
  - en retard ou bloquée : badge rouge en plus.
- **Glassmorphism (verre dépoli)** :
  - **Fond de l'app** : dégradé très pâle (jaune `#FFF4CC`, vert `#DDF5E5`, pointe de rose `#FDE2E2`) avec 4 grandes taches floues fixes et une trame de points discrète dans deux coins (points `rgba(9,28,24,.2)`, maille 11 px, opacité .45 ; masquée si la transparence est réduite). Pas d'animation lourde.
  - **Verre à deux niveaux** :
    - **Panneau** (`.glass`, barre du bas, menu, feuilles, groupe de cartes `Panel`, grand panneau du contenu sur ordinateur) : `linear-gradient(160deg, rgba(255,255,255,.42), rgba(255,255,255,.16))`, `backdrop-filter: blur(22px) saturate(160%)`, bordure `1px rgba(255,255,255,.8)`, `border-radius: 24px`, ombre `inset 0 1px 0 rgba(255,255,255,.9), 0 12px 40px rgba(9,28,24,.08)`. **Seul le panneau floute.**
    - **Carte** (`.glass-tile`, `GlassCard` par défaut, cartes de tâche, boutons secondaires, champs) : `rgba(255,255,255,.55)`, aucun flou, bordure `1px rgba(255,255,255,.85)`, `border-radius: 16px`, reflet `inset 0 1px 0 rgba(255,255,255,.9)`.
    - **Élément actif** (onglet, choix) : pastille `rgba(255,255,255,.8)` avec reflet.
  - **Mode sombre** : fond encre `#091C18` ; panneau `rgba(255,255,255,.10 → .04)`, bordure `.14` ; carte `rgba(255,255,255,.08)`, bordure `.12` ; pastille `.16`.
  - **Performance et lisibilité** :
    - flou limité aux surfaces principales, jamais de flou imbriqué ;
    - fond opaque de secours via `@supports not (backdrop-filter: blur(1px))` et `prefers-reduced-transparency` ;
    - texte toujours encre sur verre clair.
  - Composants réutilisables : `GlassCard` (`variant` `tile` ou `panel`), `Panel`, `GlassSheet`, `GlassBar`. Jamais de panneau dans un panneau.
- **Charte simple et épurée** :
  - beaucoup d'air, une seule action principale par écran ;
  - 3 tailles de texte maximum par écran ;
  - pas d'ombres fortes, de dégradés vifs ni d'icônes décoratives.
  - Le verre et les trois couleurs suffisent à donner le caractère.
- **Graphiques intégrés au design** (composants SVG faits maison, légers, sans bibliothèque lourde de graphiques) :
  - `ProgressRing` : anneau de progression de la journée (tâches terminées / prévues), vert quand il est plein ;
  - `TimeBar` : barre « temps estimé / temps disponible », jaune au-delà de 85 %, rouge au-delà de 100 % ;
  - `QuadrantDonut` : répartition des tâches par quadrant ;
  - `Sparkline` : tendance sur 7 jours (tâches terminées) ;
  - chaque graphique a un libellé lisible et un texte alternatif.
- **Animations** (douces, utiles, 150 à 400 ms ; uniquement `transform` et `opacity` pour rester fluide sur Android d'entrée de gamme) :
  - la carte de tâche « atterrit » dans son quadrant après le classement ;
  - coche verte avec un léger rebond quand une tâche est terminée ou validée ;
  - anneaux et barres qui se remplissent à l'ouverture ;
  - feuilles en verre qui glissent du bas sur téléphone ;
  - onde autour du bouton micro pendant l'enregistrement ;
  - squelettes de chargement en verre ;
  - transitions de page en fondu court.
  - Tout est coupé si `prefers-reduced-motion`.
  - Bibliothèque autorisée : `motion` (Framer Motion), sinon CSS pur.
- **Polices** : Inter pour l'interface et les chiffres (chiffres tabulaires), Poppins pour les titres.
- **Logo** : entièrement noir (encre `#091C18`), version blanche sur fond sombre. Les fichiers du logo ne sont pas dans ce dépôt. Utiliser un composant `<Logo />` qui affiche « Iwadu Focus » en texte encre en attendant que Steph fournisse le SVG.
- Gérer chaque état : chargement, vide (avec une action proposée), erreur (message clair et bouton Réessayer), hors ligne.

## Méthode de travail
- Travailler **étape par étape** selon `docs/PRD-MVP.md`. À la fin d'une étape, s'arrêter et attendre la validation de Steph avant la suivante.
- Avant de coder une étape : présenter un plan court (fichiers, tables, écrans).
- Après : lister ce que Steph doit tester, **sur téléphone et sur ordinateur**, avec les résultats attendus.
- Lancer `npm run build`, `npm run lint` et `npm run test` avant de dire qu'une étape est terminée.
- Faire un commit Git à la fin de chaque étape, message en français : `Étape N : <résumé>`.
- Ne pas ajouter de dépendance lourde sans le justifier en une phrase.
- Ne jamais toucher aux données de production sans le dire avant.
