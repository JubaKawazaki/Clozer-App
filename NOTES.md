# Clozer — suivi du portage

Portage de `REFERENCES/Closet-main` (Express + SQLite + Vite) vers Next.js 16 + SQLite.

## Étapes

- [x] 1. Socle Next.js, SQLite, migrations 001→007
- [x] 2. Profils, API people, avatar, shell de navigation
- [x] 3. Closet : liste, ajout/upload, tags, détail d'un vêtement
- [x] 4. Build : composeur de tenues
- [x] 5. Outfits + calendrier
- [x] 6. Home : météo, suggestion du jour, wear log
- [x] 7. Finitions : icônes, pages d'erreur, reduced motion, script de thème

## Points de retour

- **Tags par étape validée** : `step-1-foundation` (`1545a54`), `step-2-profiles` (`52fc0e5`), `step-3-closet` (`ab1497a`), `step-4-build` (`fdca612`), `step-5-outfits`, `step-6-home`, `step-7-finishes`. `laravel-final` (`21af312`) garde l'ancienne app Laravel.
- **Revenir à un fichier ou un écran** : `git checkout step-3-closet -- src/components/Closet.tsx` (copie la version du tag dans le dossier de travail, sans rien committer).
- **Explorer une piste sans toucher à l'état courant** : `git switch -c wip/essai step-4-build`, ou un worktree (`git worktree add ../clozer-essai step-4-build`).
- **Sauvegarde des données** : `node scripts/backup-data.mjs` écrit une copie datée dans `backups/AAAA-MM-JJ_HHMMSS/` (base via l'API de backup SQLite, donc cohérente même serveur allumé, + `images/`). À lancer avant chaque étape sensible.
- **À ne pas perdre** : `data/` et `backups/` sont gitignorés — ce sont les seules copies des profils, vêtements et photos.
- **Distant** : `origin` pointe sur GitHub, `main` et les tags y sont poussés (`git push --tags` après un nouveau tag). Pas de `reset --hard` sur `main` sans accord.

## Background remover (rembg)

- **Rôle** : détoure chaque photo de vêtement (PNG transparent), puis `frameCutout` nettoie et recadre. Sans lui, la pièce garde sa photo d'origine (`status = failed`) et le bouton « Try again » du détail relance le détourage.
- **État actuel** : service absent en local, `/api/health` renvoie `"rembg":"down"`. Un upload reste en `processing` ~3 min (18 tentatives espacées de 10 s) avant de basculer en `failed`.
- **Pour le lancer** (Docker) :
  `docker run -d --name closet-rembg -p 7000:7000 -e U2NET_HOME=/models -e HOME=/tmp -e NUMBA_CACHE_DIR=/tmp -v <chemin>/data/models:/models danielgatis/rembg:latest s --host 0.0.0.0 --port 7000 --log_level info`
  Puis garder `REMBG_URL=http://localhost:7000` et `REMBG_MODEL=isnet-general-use`.
- **Coût** : premier lancement télécharge le modèle (~170 Mo, gardé dans `data/models`) ; ~1 min de démarrage à froid ; ~1,7 Go de RAM une fois chargé (2,5 Go max).
- **Vérifier** : `GET /api/health` doit renvoyer `"rembg":"up"`, puis « Try again » sur une pièce en échec.
- **Amélioration possible** : afficher l'état de rembg dans l'UI (bandeau « détourage indisponible ») au lieu de laisser l'upload en attente.
- **Repli non testé en direct** : le code de secours (`status = failed`, vignette depuis la photo) est porté tel quel depuis `server/src/processing.ts`.

## Idées à creuser

### Identité visuelle et design

- **Objectif** : passer d'un portage fidèle de la référence à une identité propre, sans casser l'usage tablette (paysage) / téléphone (portrait).
- **À définir ensemble** : nom et ton (garder « Clozer » ?), logotype/wordmark, favicon et icônes d'app, palette claire/sombre, couleur d'accent, typographie (Instrument Sans/Serif ou autre), échelle de titres, rayons, ombres, iconographie (lucide), motion (durées, ressorts), états vides et micro-copy.
- **Méthode proposée** : moodboard et références → tokens dans `globals.css` → un écran pilote (Build ou Closet) → généralisation écran par écran → vérification contraste AA et `reducedMotion`.
- **Points à trancher** : chaleur vs sobriété, densité d'information sur tablette, place des photos (cutouts) dans la composition, cohérence des overlays.
- **Livrables** : `DESIGN.md` (principes + tokens), assets (logo, icônes, splash), avant/après par écran.

### Profil, avatar et mensurations

- **Édition du profil** : nom, photo, suppression ; accessible depuis le menu de la personne et l'écran d'accueil.
- **Ajustement de la photo de profil** : après import, recadrage carré avec zoom, déplacement et rotation, aperçu rond ; conserver l'original et stocker la version recadrée (avatar net sur tablette comme sur téléphone).
- **Détails personnels** (tous optionnels) : taille, poids si souhaité, carrure/épaules, poitrine, taille, hanches, entrejambe, longueur de bras, pointure, coupe préférée (slim / regular / oversize), unités cm ou ft-in.
- **Localisation par personne** : ville/coordonnées pour une météo propre à chacun (aujourd'hui la météo est globale via `LAT`/`LON`).
- **Usages prévus** : avatar 3D / mannequin morphologique (voir ci-dessous), conseils de taille et de tombé, suggestion météo par personne, colorimétrie, statistiques.
- **Confidentialité** : données stockées en local avec `data/`, export et suppression faciles, rien de partagé par défaut.
- **Technique** : nouvelles colonnes ou table `person_profile`, `GET/PATCH /api/people/:id/profile`, formulaire en sections repliables, validation douce, migration SQLite dédiée.
- **UI** : sections « Photo », « Mensurations », « Préférences », valeurs facultatables, curseurs/segments pour la carrure, aperçu de l'avatar au fil de la saisie.

### Autres idées (vrac, à trier plus tard)

- Statistiques : coût par port, pièces les plus/moins portées, tenues par saison.
- Recherche et filtres dans le closet (couleur, style, saison, dernière date portée).
- Favoris, liste d'envies, valise/packing list, historique des tenues.
- Gestion du foyer : partage de pièces, rôles, plusieurs tablettes.
- Onboarding première ouverture, mode kiosque tablette, haptique légère, i18n.

### Avatar 3D / mannequin morphologique

- **But** : transformer les photos de vêtements en rendus 3D portés par un avatar ou un mannequin qui reprend la morphologie de la personne (taille, poids, carrure, longueur de jambe, etc.).
- **Intérêt** : voir le tombé réel d'une pièce, comparer les silhouettes, et rendre le Build plus parlant qu'un simple collage de cutouts.
- **Pistes techniques** : avatar 3D paramétrique (SMPL / SMPL-X ou équivalent) construit à partir de quelques mesures ; drapé de vêtements (simulation de tissu ou génération IA image-to-3D) ; rendu temps réel (three.js / WebGL) ou pré-rendu par IA.
- **Données à stocker** : profil morphologique par personne (taille, poids, mensurations, préférences de coupe) + une photo de référence pour l'avatar.
- **Étapes envisagées** : (1) formulaire morphologie dans le profil, (2) avatar neutre, (3) projection des cutouts sur l'avatar, (4) rendu 3D/IA dans le Build et le détail d'un vêtement.
- **Détails** : à préciser plus tard avec l'utilisateur.

## Finitions (étape 7)

- **Icônes** : `src/app/icon.svg` et `src/app/apple-icon.png` (repris de `web/public`), servis et liés automatiquement par Next. Le manifest PWA reste à faire.
- **Pages d'erreur** : `src/app/not-found.tsx` (lien vers les profils) et `src/app/error.tsx` (bouton « Try again »).
- **Reduced motion** : `MotionProvider` applique `MotionConfig reducedMotion="user"` à toute l'app.
- **Script de thème** : passé de `<script>` brut à `InlineScript` (`useServerInsertedHTML`), inséré dans le `<head>` avant le contenu. Plus d'avertissement React 19 et pas de flash clair/sombre.

## Mis de côté (à reprendre après l'étape 7)

- **Refonte visuelle + profil enrichi** : identité graphique de l'app, recadrage/ajustement de la photo de profil, mensurations (taille, carrure…) et préférences — voir la section « Idées à creuser ». À cadrer ensemble avec un plan avant de coder.
- **rembg (détourage)** : toujours à relancer quand on veut de vrais cutouts (voir la section « Background remover » plus haut). Tant qu'il est `down`, les vêtements restent en `failed` et affichent la photo d'origine. À reprendre : lancer le conteneur Docker, vérifier `"rembg":"up"`, puis « Try again » sur les pièces en échec.
- **Tutoriel** : bouton « How it works » affiche juste une alerte. Reprendre `web/src/components/Tutorial.tsx`, `lib/tutorial.ts`.
- **Spotify** : entièrement absent (routes, tokens, lecteur). Reprendre `server/src/spotify.ts`, `routes/spotify.ts`, `web/src/components/Music.tsx`, `lib/spotify.ts`.
- **IA « Make it perfect »** : absent. Reprendre `server/src/ai.ts`, `enhance.ts`, boutons dans `ItemDetail`.
- **Idle reset + wake lock** (tablette) : absents. Reprendre `lib/useIdleReset.ts`, `lib/wakeLock.ts`, `AppConfig`.
- **PWA** : manifest (`manifest.webmanifest`) toujours absent ; les icônes et l'apple-touch-icon sont en place depuis l'étape 7.
- **Détection de la personne côté client** : la liste des profils est chargée côté client (bref écran vide au premier paint). Passer à un rendu serveur si gênant.
- **`/api/config`** : pas encore exposé (idleTimeoutSeconds, ai).
- **Build → météo et suggestion** : en place (sous-titre météo, suggestion du jour déterministe, « Back to today's pick », « Wear today », shuffle conscient de la température, plan du jour qui amorce Build). `rules.useWeather` reste à `false` comme dans la référence : la météo est affichée mais n'écarte pas encore les pièces.
- **`MusicStrip`** : absent, il dépend de Spotify (voir ci-dessus).
- **Détail d'un vêtement → « Make it perfect »** : absent (voir IA ci-dessus).
