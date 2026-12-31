# Love Island 2027

Interactive 3D moonlit island built with **React + Vite + Three.js (React Three Fiber) + Socket.io**.

## Features
- **Character setup lobby:** Choose **Male or Female** (both options available for every player), enter custom **character names**, and play with **2 or 3 players** (Local Duo/Trio OR Online Room Code).
- **Virtual Joystick + WASD:** Smooth touch & mouse-drag joystick plus keyboard movement.
- **Close-range couple interactions:** Walk near another character to unlock **Kiss**, **Hug**, and **Hold Hands** (with walking together while holding hands).
- **All island zones:** Welcome Pier, Glowing Heart Spot, Outdoor Cinema, Beach Swing, The Love Gallery Hut (walk-in interior with 6 framed photos), Neon Dance Floor, Ferris Wheel, `2027` Arch + Typewriter Love Letter, and Elevated Fireworks Deck.
- **Zone Firecrackers + Sky Text:** Entering any zone launches colorful crackling firecrackers and writes **`LOVE YOU BACCHA`** in shimmering firework particles across the night sky!

## Add your personal media
Place your files inside `public/`:
- Photos (gallery): `public/photos/photo1.jpg` ... `public/photos/photo6.jpg`
- Video (outdoor cinema): `public/video/memory.mp4`
- Song (background music): `public/audio/our-song.mp3`

You can also edit names, letter message, captions, and sky message in `src/config.js`.

## Run locally
```bash
npm install
npm run dev
```

For **Online Room multiplayer (2–3 devices)**:
```bash
npm run server
```
(In another terminal run `npm run dev` — Vite automatically proxies `/socket.io` to `http://localhost:3001`.)
