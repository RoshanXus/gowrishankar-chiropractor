# 3shul Chiropractor — Gowri Shankar

Demo website for Chiropractor Gowri Shankar's clinic in Hyderabad, in English and Telugu (`/te/`).

Built with Astro (static), GSAP + Lenis for motion, and three.js for the 3D spine and the adjustment scene.

## Run it

```bash
npm install
npm run dev       # http://localhost:4321
npm run build     # static site in dist/
npm run preview   # serve dist/ on http://localhost:4321
```

Node 22.23.4 or newer.

## Deploy

**GitHub Pages** (current): every push to `main` builds and publishes the site with
`.github/workflows/deploy.yml`, at https://roshanxus.github.io/gowrishankar-chiropractor/.
The workflow sets the sub-folder (`BASE_PATH`) and adds a `noindex` tag (`PUBLIC_NOINDEX`) while this is a demo.

**Netlify** (alternative): connect the repository; `netlify.toml` sets the build. The site is served at the root there.

## Where things are

- `src/i18n/en.ts`, `src/i18n/te.ts`: all text, English and Telugu.
- `src/data/site.ts`: phone numbers, links, conditions, and which videos appear.
- `src/views/`, `src/components/`: pages and sections. `src/styles/global.css`: tokens, grid, type.
- `src/scripts/motion.ts`: scrolling, section colours, reveals. `src/scripts/spine3d.ts`: the 3D spine.
  `src/scripts/how3d.ts`: the 3D adjustment scene.
- `scripts/`: one-off image tools (cut-out photo, badge, media sizes, social image).
