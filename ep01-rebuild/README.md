# EP01 rebuild starter

This is a **functional reconstruction scaffold**, not a pixel-perfect copy. It restores the route structure found in the supplied bundled JavaScript and provides working navigation, local progress/memo storage, answer-entry placeholders, and a map-selection fallback.

## Start locally

```bash
npm install
cp .env.example .env
npm run dev
```

## Deploy

- GitHub: create a repository and upload these files.
- Vercel: import the repository; build command `npm run build`, output directory `dist`.
- The Vite `base` and React Router basename are both `/ep01/`, matching the original bundle's base path. If deploying at the domain root instead, change both to `/`.

## What was confirmed from the supplied bundle

- React app with React Router and basename `/ep01`.
- Main route groups: pre-play, intro, game rules, maps, location, quiz, answer, clue, choice, ending, review notes.
- Map UI uses Kakao Maps custom-coordinates (`kakao.maps.Coords`) and map tilesets.
- Firebase project configuration is embedded in the bundle, with Firestore collections including `episodeCodes` and `token`; code also reads/writes episode game data and location reports.
- Episode identifier exposed in the bundled Vite config: `EP01_2`.

## Still needed for full feature parity

1. Original `/ep01/assets/` files (images, map tiles, fonts).
2. The original Kakao JavaScript key / script configuration. A key is not present in the supplied JS text.
3. More extraction of the original per-screen copy, clue/quiz content, and Firestore data model.
4. Firebase Firestore security rules and actual database records. A public web config does not grant database access by itself.

## Important

Do not treat the placeholder answer form as a real answer validator. It only saves text in the browser. The original answer checks and server-side access rules must be reconstructed from the remaining source/data before launch.
