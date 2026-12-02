# En-tête de « Ma journée » et déconnexion visible — conception

Validé par Steph le 2 décembre 2026. Petit ajout à la fin de l'étape 1B, avant l'envoi sur GitHub.

## But

Accueillir la personne avec chaleur : la détendre quand la journée est calme, l'encourager à agir (sans pression) quand elle se charge, pour que ses tâches ne deviennent pas urgentes.

## Ce qui s'affiche en haut de « Ma journée »

```
Mercredi 2 décembre · 18:05
Bonsoir Steph

😌  Belle journée en vue. Prends le temps de bien faire ce qui compte pour toi.
```

1. **Date et heure** de l'appareil, en français, format `Mercredi 2 décembre · 18:05` (jour avec majuscule, heure sur 24 h). Mise à jour chaque minute. Texte secondaire (`text-fg-muted`).
2. **Salutation** = le titre `h1` de la page (remplace « Ma journée » ; le nom de l'onglet reste « Ma journée » dans le menu). Prénom = premier mot de `user.name` ; si le nom est vide, la salutation s'affiche sans prénom.

   | Heure locale | Texte |
   |---|---|
   | 5 h 00 – 11 h 59 | « Bonjour {prénom} ☀️ » |
   | 12 h 00 – 17 h 59 | « Bon après-midi {prénom} » |
   | 18 h 00 – 21 h 59 | « Bonsoir {prénom} » |
   | 22 h 00 – 4 h 59 | « Il se fait tard, {prénom}. Pense à te reposer 🌙 » |

3. **Humeur du jour** : un émoji et une phrase, dans une carte en verre, texte encre, aucune couleur ajoutée (jaune, rouge et vert gardent leur sens).

## Calcul de l'humeur

Charge = temps estimé des tâches du jour ÷ temps disponible (8 h − 2 h d'imprévus = 360 min par défaut). Mêmes seuils que la barre de temps du cahier des charges (jaune au-delà de 85 %, rouge au-delà de 100 %).

| Niveau | Condition | Émoji |
|---|---|---|
| `calme` | charge < 50 % | 😌 |
| `rythme` | 50 % ≤ charge ≤ 85 % | 💪 |
| `rempli` | 85 % < charge ≤ 100 % | ⚡ |
| `deborde` | charge > 100 %, **ou** au moins une tâche en retard | 🤗 |

Si le temps disponible vaut 0 ou moins, le niveau est `deborde` dès qu'il y a du temps estimé, sinon `calme`.

Deux phrases par niveau ; l'app choisit selon le jour de l'année (pair → première, impair → seconde), donc la phrase reste la même toute la journée et change le lendemain.

- `calme` : « Belle journée en vue. Prends le temps de bien faire ce qui compte pour toi. » / « Tout est sous contrôle. Avance à ton rythme, tu es sur la bonne voie. »
- `rythme` : « Tu tiens le bon rythme. Une chose à la fois, et tout va se faire. » / « Belle énergie aujourd'hui ! Garde ce cap, tu avances bien. »
- `rempli` : « Journée bien remplie, mais tu en es capable. Commence par la plus importante, le reste suivra. » / « Petit coup d'accélérateur ! Règle la tâche clé maintenant, tu te sentiras plus léger·e. »
- `deborde` : « Respire, tu n'as pas à tout faire seul·e. Reporte ou délègue une tâche, et le reste devient possible. » / « Grosse journée, et c'est normal d'avoir besoin d'aide. Choisis une tâche à confier ou à reporter, tu vas y arriver. »

Tant que les tâches n'existent pas (avant l'étape 2), la page passe 0 minute estimée et 0 tâche en retard → `calme`. L'étape 2 branchera les vraies valeurs (F12).

## Déconnexion visible

- Ordinateur : un bouton « Se déconnecter » dans le menu de gauche, juste au-dessus de « Dicter une tâche ».
- Téléphone : inchangé, le bouton reste dans Profil (pas de place dans la barre du bas).
- La logique de déconnexion (appel, redirection vers `/connexion`, message d'erreur) est sortie de `ProfilePage` dans un hook partagé `useSignOut`, utilisé par les deux boutons.

## Découpage

- `src/lib/greeting.ts` — fonctions pures : `greeting(hour, firstName)`, `formatDayTime(date)`, `dayMood({ estimatedMinutes, availableMinutes, overdueCount })`, `moodMessage(mood, date)`. Testées dans `greeting.test.ts` (chaque borne d'heure, chaque seuil dont 50 %, 85 % et 100 % exacts, retard, temps disponible nul, prénom vide, alternance des phrases).
- `src/features/today/DayHeader.tsx` — affiche les trois lignes ; une horloge interne relue chaque minute.
- `src/features/auth/use-sign-out.ts` — hook partagé.
- Modifiés : `TodayPage.tsx`, `ProfilePage.tsx`, `AppShell.tsx`.

## Hors champ

Brief du matin, rythme choisi par la personne, phrases générées par l'IA.

## Ouverture directe quand on est déjà connecté (choix A de Steph)

La session Neon Auth reste active sur l'appareil après le premier lien : l'app s'ouvre directement sur « Ma journée ». Le lien par e-mail ne sert que sur un nouvel appareil ou après « Se déconnecter ».

- Une personne déjà connectée qui ouvre `/connexion` ou `/inscription` est envoyée directement sur `/` (pas de formulaire). Pendant la vérification, un squelette de chargement ; si la vérification échoue, le formulaire s'affiche normalement.
