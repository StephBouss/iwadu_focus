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

## Questions encore ouvertes

- Pays sélectionné par défaut dans le sélecteur de téléphone.
- Ordre d'affichage de la liste des secteurs.
- Où garder ces informations entre l'envoi du lien et le clic (le lien peut être ouvert sur un autre appareil).
