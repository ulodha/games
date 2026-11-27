# games.lodhas.net

Offline-ready tabletop & party PWA games hosted on Cloudflare Pages.

## Included Games

- **Rapid Charades** (`/rapid-charades`): Phone-driven Guesstures-style party game.
  - Pick **Easy (1 pt)**, **Medium (2 pts)**, or **Hard (3 pts)** for each of the 4 rack slots before seeing the cards.
  - Each dealt card gives 2 words of that chosen difficulty — select 1 word per card and reorder the drop sequence.
  - Act fast as the Mimer Rack drops slots sequentially; tap each card to **snatch** it before it gets swallowed.
  - Ships with a curated **600-word offline bank** (200 Easy, 200 Medium, 200 Hard), synthesized Web Audio chimes/ticks, haptics, and Screen Wake Lock.

## Tech Stack

- **Vite + React 19 + TypeScript**
- **vite-plugin-pwa (Workbox)** for full offline caching & installability
- **Vitest** for unit tests

## Local Development

> On Windows PowerShell if execution policy blocks `npm.ps1`, use `npm.cmd`.

```bash
npm install
npm run dev
```

Run tests and production build:

```bash
npm test
npm run build
```

## Deploying to Cloudflare Pages (`games.lodhas.net`)

1. Push this repository to GitHub.
2. In **Cloudflare Dashboard → Workers & Pages → Create → Pages → Connect to Git**, select the repository.
3. Set:
   - **Framework preset**: `Vite`
   - **Build command**: `npm run build`
   - **Build output directory**: `dist`
4. Under **Custom domains**, add `games.lodhas.net` (Cloudflare automatically creates the CNAME record for `lodhas.net`).

SPA fallback (`public/_redirects`) and cache headers (`public/_headers`) are already included.
