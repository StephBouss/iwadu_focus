# Création de compte enrichie — décisions (en cours de conception)

Décisions de Steph du 2 décembre 2026. Elles remplacent les points correspondants de F01 dans `PROMPT_MVP.md`.

## Connexion

- Choix A : après le premier lien magique, la personne reste connectée sur l'appareil ; l'app s'ouvre directement sur « Ma journée ». Le lien n'est renvoyé que sur un nouvel appareil ou après « Se déconnecter ». (Fait : voir `2026-12-02-entete-ma-journee-design.md`.)

## Champs du formulaire « Créer un compte »

- Nom et prénom.
- E-mail.
- Téléphone **obligatoire**, sans vérification pour l'instant (une vérification par SMS pourra venir plus tard). Sélecteur de pays avec le drapeau et l'indicatif.
- Secteur d'activité (liste déroulante). C'est la même liste que le « Domaine » de F01, qui charge le modèle `sector_templates` :
  Agence de communication · Banque / finance · Cabinet comptable · BTP · Santé · Éducation · Commerce · Tech / numérique · Administration publique · ONG · Agriculture · Transport · Immobilier · Hôtellerie · Industrie · Autre.
  Les cinq nouveaux secteurs (Agriculture, Transport, Immobilier, Hôtellerie, Industrie) auront besoin d'un modèle de départ (catégories, mot pour « client », valeur des tâches) à définir avant leur mise en service.

## Décisions complémentaires (validées par Steph, « go »)

- Pays par défaut du téléphone : celui de l'appareil (région de `navigator.languages`, repli sur France `FR`). La personne peut le changer.
- Secteurs triés par ordre alphabétique français, « Autre » toujours en dernier.
- Informations gardées **dans la base, en attente** entre l'envoi du lien et le clic, pour que le lien marche sur n'importe quel appareil.

## Conception

### Formulaire « Créer un compte » (un seul écran)

Ordre : Prénom · Nom · E-mail · Téléphone (pays + numéro) · Secteur · bouton « Créer mon compte » · lien « Déjà un compte ? Se connecter ».

- Tous les champs sont obligatoires. Erreurs sous le champ concerné (`aria-describedby`, `aria-invalid`), en français : « Indique ton prénom. », « Indique ton nom. », « Indique une adresse e-mail valide. », « Indique ton numéro de téléphone. », « Ce numéro ne semble pas valide. », « Choisis ton secteur. ».
- Prénom et nom : 1 à 60 caractères après suppression des espaces autour.
- Téléphone :
  - sélecteur de pays = bouton (drapeau + indicatif) qui ouvre une liste en verre avec une case « Rechercher un pays » (recherche sans tenir compte des accents ni de la casse, sur le nom français et l'indicatif) ; navigation au clavier (flèches, Entrée, Échap), rôles `combobox` / `listbox` ;
  - noms des pays en français via `Intl.DisplayNames('fr', { type: 'region' })` ; liste des pays (code ISO + indicatif) dans `src/lib/countries.ts` ;
  - drapeaux en **images SVG** servies localement (`public/flags/<iso>.svg`, issues d'un paquet sous licence MIT comme `flag-icons`, copiées une fois dans le dépôt), car Windows n'affiche pas les drapeaux émoji ; `alt=""` car le nom du pays est écrit à côté ;
  - numéro : on retire espaces, points, tirets et parenthèses, puis un éventuel 0 de tête ; il doit rester 4 à 14 chiffres et le total indicatif + numéro ne doit pas dépasser 15 chiffres (norme E.164). Pas de bibliothèque lourde de validation ;
  - stockage au format E.164 : `+24106123456`.
- Secteur : liste native `<select>` (« Choisis ton secteur »), valeurs = codes stables (`agence_communication`, `banque_finance`, `cabinet_comptable`, `btp`, `sante`, `education`, `commerce`, `tech`, `administration`, `ong`, `agriculture`, `transport`, `immobilier`, `hotellerie`, `industrie`, `autre`), libellés de la liste ci-dessus. Si des codes de secteur existent déjà dans le code ou les données de départ (`sector_templates`), réutiliser ceux-là.
- Après envoi : même écran « Regarde ta boîte mail » qu'aujourd'hui. Adresse déjà inscrite : message existant invitant à se connecter.

### Données en attente

- Nouvelle table `pending_signups` : `email` (minuscules, clé primaire), `first_name`, `last_name`, `phone`, `sector`, `created_at`. Aucun accès direct pour `iwadu_app` (RLS activée, aucune politique, aucun droit sur la table).
- `save_pending_signup(email, first_name, last_name, phone, sector)` : fonction `SECURITY DEFINER` (`search_path` figé, comme `account_exists`) qui supprime d'abord les lignes de plus de 24 h, puis insère ou remplace la ligne de cet e-mail. Exécutable par `iwadu_app`.
- `claim_pending_signup()` : fonction `SECURITY DEFINER` qui lit et supprime la ligne dont l'e-mail = `current_user_email()` (l'e-mail vérifié du jeton) et âgée de moins de 24 h ; renvoie la ligne ou rien.
- API : `POST /api/signup/pending` (corps validé par Zod, mêmes règles que le formulaire, limité comme `/api/account/exists`, refuse si le compte existe déjà) ; le navigateur l'appelle **avant** d'envoyer le lien magique (avec le prénom comme `name`).
- À la création du profil (premier `/api/me`), le serveur appelle `claim_pending_signup()` et remplit `full_name` (« Prénom Nom »), `phone` et `sector`. Sans ligne en attente (anciens comptes), le profil est créé comme aujourd'hui.

### Profil

La carte Profil affiche : nom complet, e-mail, téléphone (lisible : indicatif puis numéro), secteur (libellé). Champ vide : « Non renseigné ». Modification à l'étape 1C.

### Tests

- Pures : validation du téléphone (pays variés, 0 de tête, séparateurs, longueurs limites), tri des secteurs, recherche de pays (accents), pays par défaut depuis la langue.
- Serveur : schéma Zod, route `/api/signup/pending` (succès, champ invalide, compte existant, limite d'essais), remplissage du profil depuis la ligne en attente.
- RLS (`npm run test:rls`, branche dev) : `iwadu_app` ne peut ni lire ni écrire `pending_signups` directement ; `claim_pending_signup()` ne rend que la ligne de l'e-mail du jeton ; une ligne de plus de 24 h n'est pas rendue.

## Hors champ

Modèles de départ des 5 nouveaux secteurs, vérification du téléphone par SMS, modification du profil.
