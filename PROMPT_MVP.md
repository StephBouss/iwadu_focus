# Prompt à coller dans Claude Code — MVP Iwadu Focus

Tu es développeur full-stack senior, spécialiste de React, TypeScript, Postgres (Neon) et Cloudflare, et designer d'interfaces mobile first.
Tu vas construire le **MVP d'Iwadu Focus**, une application web de gestion des tâches et des priorités.
Lis d'abord `CLAUDE.md` à la racine : ses règles s'appliquent à tout ce que tu fais.

## Ta première action
1. Le projet s'appelle **`iwadu-focus`**. Utilise ce nom pour le dossier, le package npm, le dépôt GitHub, le projet Neon et le projet Cloudflare Pages.
2. Enregistre la partie « CAHIER DES CHARGES DU MVP » ci-dessous dans `docs/PRD-MVP.md`, sans la modifier.
3. Vérifie l'environnement : Node 20 ou plus, Git, Wrangler (Cloudflare) et l'accès à la console Neon. Donne-moi les commandes pour installer ce qui manque.
4. Présente-moi ton plan pour l'**étape 1** (fichiers, tables, écrans), puis attends mon accord avant de coder.

Ne fais qu'une étape à la fois. À la fin de chaque étape :
- lance le build, le lint et les tests ;
- fais un commit ;
- donne-moi la liste de ce que je dois tester sur mon téléphone et sur mon ordinateur ;
- attends ma validation.

---

# CAHIER DES CHARGES DU MVP

## 1. Objectif du MVP
Tester l'application à **trois personnes de métiers différents** :
- d'abord Steph (responsable de production en agence de communication, avec une équipe) ;
- puis deux testeurs invités.

Le MVP couvre les **12 fonctionnalités indispensables** décrites plus bas. Ne sont **pas** dans le MVP :
- calendriers Outlook et Gmail ;
- planning heure par heure ;
- délégation complète et relances ;
- performances, valeur des tâches et rapport mensuel ;
- import des comptes rendus Noota ;
- paiement.

Prévois toutefois la base de données pour ces évolutions (voir la section 6).

**Critère de réussite** : sur un téléphone, je dicte une tâche, l'app me pose au plus 5 questions, la classe avec une raison claire, me propose 4 à 5 sous-étapes, et je valide le tout en moins d'une minute.

## 2. Les deux étapes du MVP

### Étape 1 — Fondations et profils
- Projet Vite + React + TS + Tailwind, système visuel de la section 3 bis (trois couleurs, glassmorphism, composants `GlassCard`, `GlassSheet`, `GlassBar`), polices, mise en page mobile first (barre en bas sur téléphone, menu latéral sur ordinateur).
- Projet Neon relié (branches `main` et `dev`), schéma Drizzle et migrations, RLS, API Hono sur Cloudflare Pages Functions, connexion par lien magique (Neon Auth).
- Inscription en 3 questions (F01), espaces et rôles, modèles par domaine.
- Tableau de bord super-administrateur (F03), bouton « Donner un avis » (F04).
- Création du profil complet de Steph, puis écran d'invitation pour les deux testeurs.

Fini quand : je m'inscris sur mon téléphone, je réponds aux 3 questions, et mon espace est pré-rempli selon mon domaine.

### Étape 2 — Tâches et priorisation
- Création rapide en langage naturel (F05), dictée vocale (F06), questions de priorisation (F07), matrice (F08), statuts (F09), catégories (F10), sous-étapes proposées par l'IA (F11), vue « Ma journée » (F12).

Fini quand : le critère de réussite de la section 1 est atteint.

## 3. Les 12 fonctionnalités du MVP

### F01 — Inscription et profil métier
- Après la connexion par lien magique, un parcours en 3 écrans :
  1. **Poste** (liste) : Chef d'entreprise · Manager / responsable de service · Comptable · Financier · Marketing / communication · Ressources humaines · Commercial · Juriste · Indépendant · Autre.
  2. **Domaine** (liste) : Agence de communication · Banque / finance · Cabinet comptable · BTP · Santé · Éducation · Commerce · Tech / numérique · Administration publique · ONG · Autre.
  3. **Seul ou en équipe** : je travaille seul · je gère une équipe.
- Plus le nom complet et le téléphone (facultatif).
- Le domaine choisi charge un **modèle** (`sector_templates`) : catégories proposées, vocabulaire (« client », « dossier », « projet »…), et module « valeur des tâches » activé ou non. Modèles de départ :

| Domaine | Catégories | Mot pour « client » | Valeur des tâches |
|---|---|---|---|
| Agence de communication | Graphisme, Vidéo, Site web, Réseaux sociaux, Réunion, Administratif | client | activée (prix client) |
| Cabinet comptable | Saisie, Déclarations fiscales, Clôture, Paie, Réunion, Administratif | dossier | activée (honoraires) |
| Banque / finance | Budget, Trésorerie, Reporting, Audit, Réunion, Administratif | dossier | désactivée |
| Chef d'entreprise (tout domaine) | Commercial, RH, Finances, Stratégie, Réunion, Administratif | client | désactivée |
| Autres domaines | Administratif, Réunion, Projet, Autre | client | désactivée |

- Si l'utilisateur travaille seul, tout ce qui concerne l'équipe est masqué.
- L'utilisateur peut modifier poste, domaine et catégories plus tard dans Profil.

### F02 — Interface mobile first
- Conçue pour 360 px, testée à 360, 390, 768 et 1280 px.
- **Sur téléphone** :
  - barre en bas : Ma journée · Tâches · Matrice · Profil ;
  - bouton micro flottant au-dessus de la barre ;
  - le respect des zones sûres de l'iPhone (`env(safe-area-inset-*)`).
- **Sur ordinateur** : menu latéral, et la matrice affichée en 4 colonnes.
- Zones tactiles de 44 px minimum, champs en 16 px, animations courtes désactivées si `prefers-reduced-motion`.

### F03 — Super-administrateur
- Réservé aux profils `is_super_admin = true`, c'est-à-dire Steph seulement.
- Il affiche :
  - le nombre d'inscrits par poste et par domaine ;
  - les utilisateurs actifs sur 7 jours ;
  - le nombre de tâches créées par utilisateur (chiffre seulement, pas le contenu) ;
  - le coût de l'IA par utilisateur et au total sur le mois, depuis `ai_usage` ;
  - la liste des avis des testeurs.
- Il permet aussi d'**inviter un testeur** par e-mail : création d'un nouvel espace dont le testeur sera manager.

### F04 — Avis des testeurs
- Un bouton « Donner un avis » discret, accessible depuis chaque écran (menu Profil sur téléphone).
- Il ouvre un champ de texte (avec micro possible), enregistre le message et l'écran concerné (la route) dans `feedback`.

### F05 — Création rapide en langage naturel
- Un champ « Ajouter une tâche » en haut de Ma journée et de Tâches, plus le bouton micro.
- Exemple : « Carte de visite client Ogooué vendredi 25 000 graphisme @Marc ».
- La route serveur `/api/ai-task` renvoie un JSON validé par Zod :
  - `title`, `description` ;
  - `due_at` (date ISO ou null), `client_name`, `price_fcfa` ;
  - `category` (parmi les catégories de l'espace), `assignee_hint` ;
  - `estimated_minutes` ;
  - `prefilled_answers` (voir F07) avec une confiance, et `questions_to_ask`.
- Les dates relatives (« demain », « vendredi ») sont calculées dans le fuseau de l'utilisateur.
- L'écran de vérification montre tous les champs pré-remplis, modifiables, avant tout enregistrement.

### F06 — Saisie vocale
- Bouton micro : appui pour commencer, appui pour arrêter, 2 minutes au maximum, avec une animation de niveau sonore.
- `MediaRecorder` : choisir un format pris en charge (`audio/webm;codecs=opus`, sinon `audio/mp4` pour iPhone).
- L'audio est envoyé à la route serveur `/api/transcribe` (OpenAI `gpt-4o-mini-transcribe`, langue `fr`), puis jeté. Le texte revient dans le champ, modifiable, puis suit le parcours F05.
- Messages clairs si le micro est refusé ou s'il n'y a pas de connexion.

### F07 — Questions de priorisation (5 au maximum)
- **Les 5 questions et leurs réponses** (code entre parenthèses) :
  1. Pour quand doit-elle être faite ? Aujourd'hui (`today`) · Cette semaine (`week`) · Ce mois-ci (`month`) · Pas de date (`none`)
  2. Que se passe-t-il si elle est en retard ? Rien (`none`) · Une gêne (`annoyance`) · Client perdu, pénalité ou blocage (`severe`)
  3. Fait-elle avancer un objectif ou rapporte-t-elle de l'argent ? Oui, directement (`direct`) · Un peu (`some`) · Non (`no`)
  4. Qui l'a demandée ? Client ou hiérarchie (`client_or_boss`) · Collègue (`colleague`) · Moi-même (`self`) · Personne (`nobody`)
  5. Es-tu le seul à pouvoir la faire ? Oui (`yes`) · Quelqu'un d'autre pourrait (`no`)
- **L'IA pré-remplit** les réponses qu'elle peut déduire du texte (confiance ≥ 0,8). Seules les questions restantes sont posées : souvent 2 ou 3.
- L'IA **reformule** les questions avec le vocabulaire du domaine (« client » ou « dossier »), sans changer les choix.
- Une question par écran, réponse en un toucher (grands boutons), bouton Retour. La voix est possible.
- **Règles fixes** dans `src/lib/priority.ts` (fonction pure, testée avec Vitest) :
  - `urgent` = due ∈ {today, week} **ou** (retard = severe **et** due ≠ none) **ou** échéance à moins de 48 h ;
  - `important` = objectif = direct **ou** demandeur = client_or_boss **ou** retard = severe ;
  - quadrant : urgent + important → `do` ; important seul → `plan` ; urgent seul → `delegate` ; aucun → `later` ;
  - `suggest_delegate` = (seul_moi = no) **et** (quadrant = delegate **ou** l'espace a un membre compétent dans la catégorie) ;
  - `reason` : une phrase construite à partir des règles déclenchées, par exemple « Urgente et importante : échéance demain, demandée par un client. »
- **L'écran de résultat** montre le quadrant dans son style (section 3 bis), la raison, et deux interrupteurs Urgent / Important pour corriger d'un toucher. Les corrections sont enregistrées (`priority_overridden = true`) pour ajuster plus tard.
- **Mode rapide** (réglage du profil) : on saute les questions et on garde les deux interrupteurs.
- Si l'utilisateur travaille seul et que la délégation est suggérée, le texte propose de confier la tâche à un collègue, de la sous-traiter ou de la refuser.

### F08 — Matrice d'Eisenhower
- Vue Matrice :
  - sur téléphone, une grille 2×2 compacte (ou des onglets par quadrant si nécessaire) ;
  - sur ordinateur, 4 colonnes.
- Glisser une tâche d'un quadrant à l'autre change urgent / important, ce qui compte comme une correction.
- **Tâche planifiée chaque heure** (Cron Trigger d'un petit Worker Cloudflare, `workers/cron/`) : toute tâche non terminée dont l'échéance tombe dans moins de 48 h devient urgente, et son quadrant est recalculé.

### F09 — Statuts de suivi
- À faire → En cours → En validation → Terminée, par glissement latéral sur téléphone ou par une puce de couleur à toucher.
- `started_at` est rempli au premier passage en cours, `completed_at` au passage à Terminée.
- Chaque changement est écrit dans `task_events`.
- Annuler possible pendant 5 secondes, via un message en bas de l'écran.

### F10 — Catégories par domaine
- Les catégories sont créées depuis le modèle du domaine à l'inscription, chacune avec sa couleur.
- L'utilisateur peut ajouter, renommer, changer la couleur et archiver une catégorie (pas de suppression si des tâches l'utilisent).
- Un filtre par catégorie est disponible dans Tâches.

### F11 — Sous-étapes proposées par l'IA
- Après le classement, la route serveur `/api/ai-subtasks` propose **4 à 5 sous-étapes au maximum**, dans l'ordre logique.
- Elle s'adapte au poste et au domaine de l'utilisateur.
- Chaque sous-étape a :
  - un titre court et une durée estimée en minutes ;
  - une étiquette **« Moi »** ou **« À déléguer »** ;
  - si l'espace a une équipe, le membre suggéré.
- **Écran de vérification** :
  - garder, modifier ou supprimer chaque sous-étape, en ajouter une, changer l'étiquette ou la personne ;
  - puis « Valider tout », qui crée la tâche et ses sous-tâches (`parent_task_id`).
- Au MVP, une sous-étape « À déléguer » est créée avec `assignee_id` si un membre existe ; sinon elle garde l'étiquette pour plus tard.
- La durée estimée de la tâche = la somme des sous-étapes.

### F12 — Vue « Ma journée »
- L'écran d'accueil liste les tâches non terminées pour aujourd'hui, de la plus prioritaire à la moins prioritaire.
- **Tri** (fonction pure `src/lib/day.ts`, testée) :
  1. en retard ;
  2. `do`, échéance la plus proche d'abord ;
  3. `plan` avec une échéance aujourd'hui ou cette semaine ;
  4. `delegate` (à confier ou à suivre) ;
  5. `later` est masqué, avec un lien « Voir les tâches reportées ».
- En haut, un résumé visuel (anneau de progression, barre de temps, donut des quadrants) : nombre de tâches et temps estimé total, comparé au temps disponible. Le temps disponible = 8 h de travail par jour moins **2 h réservées aux imprévus**, réglables dans le profil.
- **États vides** : « Rien d'urgent aujourd'hui. Ajoute une tâche ou dicte-la. »

## 3 bis. Système visuel

Les codes exacts sont dans `CLAUDE.md`, section Interface.

- **Logo** : entièrement noir (encre `#091C18`), en texte provisoire « Iwadu Focus » via `<Logo />`.
- **Interface colorée** autour de trois couleurs, chacune avec un seul sens :
  - **jaune** = attention (à faire aujourd'hui, échéance proche, en validation, questions à trancher) ;
  - **rouge** = interdit ou blocage (en retard, bloquée, erreur, suppression) ;
  - **vert** = validation (terminée, validée, bouton « Valider tout »).
  - Aucune couleur n'est utilisée pour décorer.
- **Fond en glassmorphism** : dégradé pâle jaune, vert et rose avec de grandes taches floues. Cartes, barre du bas et fenêtres en verre dépoli (blanc translucide, flou, fin liseré, coins de 20 px). Un fond opaque de secours sur les appareils qui ne gèrent pas le flou.
- **Matrice** :
  - Faire aujourd'hui : jaune plein ;
  - Planifier : contour jaune ;
  - Déléguer : verre foncé avec une icône de personne ;
  - Reporter : verre clair.
- **Écran de résultat du classement** : la carte prend le style du quadrant. La raison s'affiche en texte encre. Le bouton « Valider » est vert.
- **Lisibilité** : jamais de texte jaune sur fond clair (utiliser `#8A5A00`) ; texte encre sur verre ; contraste vérifié en plein soleil sur téléphone.
- Le système doit fonctionner en mode clair et en mode sombre (fond encre, verre à 8 %).
- **Charte simple et épurée** : beaucoup d'air, une seule action principale par écran, rien de décoratif.
- **Graphiques comme élément de design** : composants SVG légers faits maison (`ProgressRing`, `TimeBar`, `QuadrantDonut`, `Sparkline`).
  - **En haut de « Ma journée »** :
    - un anneau de progression (tâches terminées / prévues) ;
    - une barre « temps estimé / temps disponible », jaune au-delà de 85 %, rouge au-delà de 100 % ;
    - un petit donut de répartition par quadrant.
  - **Dans Profil** : une courbe des tâches terminées sur 7 jours.
- **Animations utiles et douces** (150 à 400 ms, `transform` et `opacity` seulement) :
  - la tâche qui atterrit dans son quadrant après le classement ;
  - la coche verte qui rebondit à la fin d'une tâche ;
  - les anneaux et barres qui se remplissent ;
  - les feuilles en verre qui glissent du bas ;
  - l'onde du micro pendant la dictée ;
  - les squelettes de chargement ;
  - les transitions en fondu.
  - Tout est coupé si `prefers-reduced-motion`. Bibliothèque autorisée : `motion`.
- **Avant de coder les écrans de l'étape 1**, crée une page `/design` (visible seulement en développement) qui montre tous les composants : couleurs, verre, boutons, badges, cartes de tâche, quadrants, graphiques et animations. Je la valide avant que tu construises les vrais écrans.

## 4. Fonctions serveur (API `/api/*`, Hono sur Cloudflare Pages Functions)

| Fonction | Rôle | Entrée | Sortie |
|---|---|---|---|
| `transcribe` | Voix → texte | fichier audio (multipart) | `{ text }` |
| `ai-task` | Texte → tâche structurée + réponses pré-remplies + questions reformulées | texte, profil (poste, domaine), catégories, membres, date et fuseau | JSON F05 |
| `ai-subtasks` | Tâche classée → 4 à 5 sous-étapes | tâche, quadrant, profil, membres et compétences | `{ subtasks: [...] }` |
| `invite-tester` | Le super-admin invite un testeur | e-mail, nom | invitation envoyée |

Chaque fonction :
- vérifie la session de l'utilisateur (Neon Auth / Better Auth) ;
- applique la limite d'appels ;
- écrit dans `ai_usage` ;
- renvoie des erreurs claires en français.

Pour l'IA texte, utilise une sortie JSON stricte, valide-la avec Zod, et réessaie une seule fois si la validation échoue. Les tarifs par million de tokens et par minute sont dans une constante de configuration, pour calculer `cost_usd`.

## 5. Données de départ
- **Profil de Steph** : Stéphane Boussougou, poste Manager / responsable de service, domaine Agence de communication, en équipe, `is_super_admin = true`, mode questions activé.
- **Catalogue de prestations** : vide au départ. Il se remplit au fur et à mesure (hors MVP).
- **Deux testeurs** : invités depuis l'écran super-admin, chacun dans son propre espace.
- **Script `src/db/seed.ts`** : uniquement les modèles de domaine, aucune donnée personnelle.

## 6. Base de données (à créer dès l'étape 1, RLS partout)

| Table | Champs principaux |
|---|---|
| `teams` | id, name, timezone (défaut `Africa/Libreville`), currency (défaut `XAF`), value_module_on, created_at |
| `profiles` | id, user_id (= identifiant de l'utilisateur dans `neon_auth`), team_id, role (`manager`/`member`), full_name, phone, job_title, sector, works_with_team, work_minutes_per_day (480), buffer_minutes_per_day (120), quick_mode (false), is_super_admin (false), onboarded_at |
| `sector_templates` | sector, job_title (nullable), categories (jsonb), vocabulary (jsonb), value_module_on |
| `categories` | id, team_id, name, color, archived |
| `member_skills` | profile_id, category_id |
| `clients` | id, team_id, name, contact |
| `services` | id, team_id, name, category_id, default_price_fcfa, default_minutes (hors MVP, table créée) |
| `tasks` | id, team_id, parent_task_id, title, description, category_id, client_id, service_id, price_fcfa, urgent, important, quadrant, priority_answers (jsonb), priority_reason, priority_overridden, status, created_by, assignee_id, delegate_suggested, due_at, proposed_delivery_at, estimated_minutes, started_at, completed_at, validated_at, validated_by, source (`manual`/`voice`/`meeting_report`/`email`), created_at, updated_at |
| `task_events` | id, task_id, team_id, type, payload (jsonb), actor_id, created_at |
| `ai_usage` | id, profile_id, team_id, feature, model, input_tokens, output_tokens, audio_seconds, cost_usd, created_at |
| `feedback` | id, profile_id, team_id, route, message, created_at |
| `invitations` | id, email, team_id, role, invited_by, accepted_at |

**Créées vides pour la suite** (structure seulement) : `calendar_connections`, `calendar_events`, `meeting_reports`, `arbitrations`, `daily_briefs`, `monthly_reports`.

**Fonctions SQL d'aide pour RLS** : `is_team_member(team_id)`, `is_team_manager(team_id)`, `is_super_admin()`.

**Vue `admin_stats`** : accessible au super-admin seulement. Elle donne des agrégats par poste, domaine et utilisateur, sans le contenu des tâches.

## 7. Ce qui viendra après le MVP (ne pas coder maintenant)
3. Espace équipe complet : délégation, validation par le manager, relances par e-mail (Resend) et lien WhatsApp `wa.me`.
4. Calendriers : Outlook pro via Microsoft Graph (lecture seule, permission `Calendars.Read`, accord du service informatique nécessaire) et Gmail perso via Google Calendar API.
5. Planification intelligente : journée heure par heure, arbitrage réunion / tâche, date de livraison proposée, brief du matin à 7 h 30.
6. Performances par personne, membre et équipe.
7. Valeur des tâches, catalogue qui se remplit au fil des prix saisis, rapport mensuel PDF.
8. Import des comptes rendus **Noota** (plan Pro, par copier-coller ou fichier) et extraction des tâches ; API Noota quand elle sera disponible.

Ensuite : abonnements et paiement, puis application mobile Expo.

## 8. Qualité attendue
- TypeScript strict, aucun `any` non justifié.
- Tests Vitest pour `priority.ts` et `day.ts` : au moins 15 cas, dont les cas limites (pas de date, échéance dans 47 h et dans 49 h, toutes les combinaisons de réponses).
- Accessibilité : libellés sur les boutons-icônes, contraste suffisant, navigation au clavier sur ordinateur.
- Performance : premier affichage rapide sur un téléphone Android d'entrée de gamme en 4G. Pas de bibliothèque lourde pour la matrice (CSS grid).
- **Fin de chaque étape** : liste de tests manuels pour Steph, avec captures d'écran attendues décrites en une phrase chacune.
