# Clozer — suivi du portage

Portage de `REFERENCES/Closet-main` (Express + SQLite + Vite) vers Next.js 16 + SQLite.

## Étapes

- [x] 1. Socle Next.js, SQLite, migrations 001→007
- [x] 2. Profils, API people, avatar, shell de navigation
- [x] 3. Closet : liste, ajout/upload, tags, détail d'un vêtement
- [ ] 4. Build : composeur de tenues
- [ ] 5. Outfits + calendrier
- [ ] 6. Home : suggestion du jour, météo, wear log
- [ ] 7. Finitions

## Mis de côté (à reprendre après l'étape 7)

- **Tutoriel** : bouton « How it works » affiche juste une alerte. Reprendre `web/src/components/Tutorial.tsx`, `lib/tutorial.ts`.
- **Spotify** : entièrement absent (routes, tokens, lecteur). Reprendre `server/src/spotify.ts`, `routes/spotify.ts`, `web/src/components/Music.tsx`, `lib/spotify.ts`.
- **IA « Make it perfect »** : absent. Reprendre `server/src/ai.ts`, `enhance.ts`, boutons dans `ItemDetail`.
- **Idle reset + wake lock** (tablette) : absents. Reprendre `lib/useIdleReset.ts`, `lib/wakeLock.ts`, `AppConfig`.
- **PWA** : manifest, icônes, apple-touch-icon non portés.
- **Détection de la personne côté client** : la liste des profils est chargée côté client (bref écran vide au premier paint). Passer à un rendu serveur si gênant.
- **`/api/config`** : pas encore exposé (idleTimeoutSeconds, ai).
- **rembg** : service absent en local. Les uploads garderont la photo originale (`status = failed`) tant que rembg ne tourne pas sur le port 7000.
- **Détail d'un vêtement → section Outfits** : l'API `/api/items/:id/outfits` renvoie `[]` pour l'instant. Les vignettes d'outfits reviennent à l'étape 5 (`OutfitTile`, `outfitsWithItem`).
- **Détail d'un vêtement → « Make it perfect »** : absent (voir IA ci-dessus).
- **Vérification du repli `failed`** : non testée en direct car rembg échoue après ~3 min de tentatives ; le code est porté tel quel depuis `server/src/processing.ts`.
