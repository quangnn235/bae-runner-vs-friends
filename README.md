# Bae Runner and Friends

Bae Runner and Friends is a single-player endless runner set on the rooftops of a neon city. The runner moves automatically. Jump over barriers and spikes, slide under drones, and collect energy gems as the pace increases.

The game runs in the browser with React, strict TypeScript, Vite, Tailwind CSS, Canvas 2D, and Web Audio. The production files can be hosted on a static web server. The game does not require accounts, API keys, or a backend.

## Run locally

Use Node.js 22 LTS and npm.

```sh
npm ci
npm run dev
```

Open the URL shown by Vite. Use `npm run build` to produce the static site in `dist/`, and `npm run preview` to play that production build locally.

## Controls

| Action | Keyboard | Touch |
| --- | --- | --- |
| Start | `Space` on the home screen | **Start run** |
| Jump | `Space` or `Arrow Up` | Tap **Jump** |
| Slide | Hold `Arrow Down` | Hold **Slide** |
| Pause or resume | `P` or `Escape` | Pause button or **Resume run** |
| Restart | **Restart** from pause or **Run again** after a crash | Same buttons |

The score is based on distance, with 25 bonus points for each energy gem. A collision ends the run and records its result. Pause freezes physics and scoring. Switching away from the game pauses an active run.

## Local progress

**Leaderboard** displays the 10 highest-scoring completed runs on this device. Equal scores are ordered by gems collected, then by the earlier finish time. **Run history** displays the 30 most recent completed runs. **Settings** lets you change your nickname for future runs, toggle sound, and reset local progress after confirmation.

The profile is stored under `bae-runner-and-friends:profile` in LocalStorage for the current site origin. It retains valid records when part of the stored data is malformed and restores defaults when the profile cannot be read. If writing is blocked, changes remain available in the open page and a message explains that they cannot be saved. A local development URL, production preview, and deployed site can each have a separate profile because they use different origins.

## Project layout

| Path | Contents |
| --- | --- |
| `src/game/world.ts` | Delta-time simulation, obstacle patterns, scoring, and collision rules |
| `src/game/engine.ts` | Canvas setup, responsive viewport, and the animation loop |
| `src/game/render.ts` | Procedural cityscape, characters, hazards, and particle effects |
| `src/game/audio.ts` | Synthesized effects and audio lifecycle |
| `src/data/profile.ts` | Local profile, validation, history, and ranking |
| `src/ui/` | React game screens, keyboard and touch input, scores, and settings |
| `src/styles.css` | Responsive styling and Tailwind CSS import |
| `scripts/browser-test.mjs` | Production smoke tests using Playwright and Chromium |

## Checks

```sh
npm run lint
npm run typecheck
npm test
npm run build
npm run test:browser
```

The browser check uses an installed Chrome or Edge on Windows. On other platforms, or for a custom installation, set `BAE_BROWSER_PATH` to the full path to a Chromium executable. You can also install Chromium with `npx playwright-core install chromium`. The check serves `dist/` on a temporary loopback port and saves home and game-over screenshots to `test-results/`.
