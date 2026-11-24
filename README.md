# AbleCRE — website

A cinematic, editorial redesign for [AbleCRE](https://ablecre.com), a Miami real estate investment and brokerage firm.
Built with **Vite + vanilla JS**, **GSAP + ScrollTrigger** and **Lenis** smooth scrolling.

## Run locally

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # production build → dist/
npm run preview    # serve the build at http://localhost:4173
```

## Before launch: fill in

Search `index.html` for these:

| What | Where |
|---|---|
| `[Neighborhood]`, `[Beds / baths]`, `[Sale price]`, `[Monthly rent]` | "Recently sold" cards (orange dashed boxes) |
| Instagram / LinkedIn URLs | Contact footer (`TODO`) and the "More on Instagram" link |
| "Book a meeting" link | Currently opens an email to admin@ablecre.com. Swap in a Calendly link if you have one |

Never publish invented prices, stats or testimonials. Only use verified details.

## Media

All files live in `public/media`:

| File | Used for |
|---|---|
| `home-garden.webp` | Hero still, "Buying & investing" card, sold card 1 |
| `home-sold.webp` | Image-expansion section, "Selling" card, sold card 2 |
| `home-rental.webp` | "Renting" card, sold card 3 (3 bd / 2 ba for rent) |
| `team-isael.webp`, `team-miguel.webp`, `team-ashley.webp` | Team + broker card |
| `logo.svg`, `og-image.jpg` | Logo (vector) and social share image |
| `hero-aerial.mp4`, `hero-aerial-mobile.mp4` | **Not added yet.** The drone video |

**Adding the drone video:** `npm run encode-video -- path/to/drone.mp4` (needs `ffmpeg`).
That writes both hero files at web-ready sizes. The hero switches from the still photo to the scroll-scrubbed video on its own.
If you later get the original prototype (`AbleCRE-website.html`), `npm run extract-media` pulls its embedded base64 media into `public/media`.

## Deploy

### Option A: Netlify (drag & drop, no account setup beyond sign-in)
1. `npm run build`
2. Go to <https://app.netlify.com/drop> and drag the **`dist`** folder onto the page.
3. You get a public URL immediately (e.g. `https://ablecre-xyz.netlify.app`). Rename it under *Site configuration → Change site name*.

### Option B: Netlify or Vercel from GitHub (auto-deploys on every push)
1. Push this repo to GitHub.
2. **Netlify:** *Add new site → Import an existing project →* pick the repo. Settings are read from `netlify.toml`.
   **Vercel:** *Add New → Project →* import the repo. Settings are read from `vercel.json` (framework: Vite).
3. Click Deploy. You'll get a `*.netlify.app` / `*.vercel.app` URL.

### Custom domain
In Netlify (*Domain management*) or Vercel (*Settings → Domains*), add `ablecre.com` and follow the DNS instructions
(an A record / CNAME at the domain registrar). HTTPS is issued automatically.

## Notes
- Motion respects `prefers-reduced-motion`: a static, fully readable version is served.
- Custom cursor and magnetic buttons only run on devices with a mouse. Phones get native touch scrolling.
- Sections stack using CSS `position: sticky`. Positions are re-measured on every ScrollTrigger refresh.
