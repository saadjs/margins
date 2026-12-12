# Margins

[![A smiling runner in a red scarf chases three stars across a notebook page under a paper plane.](docs/margins.jpg)](https://margins-3bc.pages.dev/)

**[Play Margins in your browser](https://margins-3bc.pages.dev/)**

A single-player game on a sheet of warm, ruled paper. Draw a continuous path for the scarf-wearing runner. The best distance and sound preference stay in the browser when local storage is available.

## Play

Open **Margins.html** in a browser. If you're starting from the source, run `npm ci` and `npm run build` to create the file. It includes the artwork, fonts, game engine and synthesized audio and works offline. On mobile devices that only preview local HTML files, open the game from a web server instead.

- Drag left to right from the red dot toward the next bank. A short lift lets you continue at the tip of the line. The first bridge starts the run.
- Curve over or under ink monsters. Stars replenish lead. Collecting every star in a gap builds a streak.
- Catch a paper plane. Hold to climb and release to dive. After the automatic landing, release and start a fresh stroke.
- With a keyboard, hold **Space** to draw and use **↑** or **↓** to steer the pencil. Hold **Space** to climb in flight. **Esc** pauses or resumes. **R** restarts.

The course is endless. Doodles, Geometry, Biology and Space repeat with fresh gaps. Speed and monster size increase up to a cap. After the first circuit, every drawing gap has two monsters.

On iPhone, sound uses media volume, including in Silent Mode. Tap the speaker to mute the game. Playback can interrupt other media. Pausing or leaving the game releases its audio session.

## Develop

Use Node.js 24 or newer and npm.

```sh
npm ci
npm run dev
```

For phone testing on a trusted local network, use `npm run dev -- --host` and open the printed network URL on the phone. The default development server listens locally.

```sh
npm test
npm run build
npx playwright install chromium webkit
npm run test:browser -- chromium webkit
```

The build type-checks the source and writes identical standalone copies to `Margins.html` and `dist/index.html`. Serve the contents of `dist/` on any static host. No backend or API keys are needed.

The simulation tests cover 36 seeded routes and 195 seconds of play per route. Browser tests rebuild the standalone file before running and save screenshots to the system temporary directory. Set `BASE_URL` to run them against a development or hosted copy.

## Source

- `src/game.ts` contains course generation and the 120 Hz fixed-step simulation.
- `src/main.ts` manages game screens, controls, resizing and saving.
- `src/art.ts`, `src/cover.ts`, `src/scenery.ts` and `src/render.ts` draw the notebook and the route recap with Canvas 2D.
- `src/sound.ts` generates sounds using Web Audio. On older iOS browsers without playback session support, a bundled silent MP3 keeps the media channel active during play.

Caveat and Patrick Hand are bundled through Fontsource under the SIL Open Font License. The standalone file includes both license notices.
