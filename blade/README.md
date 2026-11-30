# Blade Barbershop: concept redesign

A mobile-first concept site for Blade Barbershop (7 South Florida shops). It reuses the AbleCRE build
(Vite + GSAP ScrollTrigger + Lenis) with a bolder look: condensed italic headlines, a ticker ribbon and a dark card grid.

**This is a pitch concept, not the official site.** It is set to `noindex` (meta tag + `X-Robots-Tag` header).
Keep the Netlify link unlisted and get the owner's permission before using their photos on a live site.

## Run

```bash
cd blade
npm install
npm run dev       # http://localhost:5173
npm run build     # → blade/dist
```

## Deploy (Netlify)
- **Quickest:** `npm run build`, then drag `blade/dist` onto <https://app.netlify.com/drop>.
- **From GitHub:** *Add new site → Import* this repo, set **Base directory** to `blade`. Build settings come from `blade/netlify.toml`.

## Page flow
1. **Hero:** scroll "walks you in". The Miami Lakes storefront zooms toward the front door, then cross-fades into the looping Doral reel.
2. **Intro:** "Every fade [photo] finished by hand", plus key facts and two ticker ribbons.
3. **Expanding photo:** "15+ years behind the chair" grows to full screen.
4. **Services:** a big-type accordion menu with corrected descriptions and `$XX` prices.
5. **House specials:** MVP Package and CEO Special cards, plus a grid of signature services.
6. **Locations:** Miami Lakes in full, with 6 more cards (address and phone placeholders).
7. Barbers, reviews marquee, Instagram strip, closing CTA and footer.

Also included: a booking sheet on every "Book a Chair" button, a sticky mobile Book/Call bar, an EN/ES toggle, local-business schema and `prefers-reduced-motion` support.

## Fill in before showing the owner
| What | Where |
|---|---|
| `[Your Name]` | Footer concept tag in `index.html` |
| Owner's logo | Replace `.logo-slot` in the nav (`index.html`) with an `<img>` |
| Addresses, phones and booking links for the other 6 shops | `LOCATIONS` in `src/main.js` (plus the JSON-LD in `index.html`) |
| Prices (`$XX`) | Services menu and specials in `index.html` |
| Barber photos and names, real reviews, Facebook URL | `index.html`: look for dashed red placeholders |
| Miami Lakes hours | Taken from directory listings, so please verify |

## Media (`public/media`)
| File | Source / use |
|---|---|
| `hero-doral.mp4` / `-mobile.mp4` (+ posters) | Doral Instagram reel, Instagram UI cropped out. Landscape crop follows the action (desktop); portrait version for phones (~2 MB each) |
| `miami-lakes-storefront.webp` | Storefront at 6851 Main St, used for the hero opening and the Miami Lakes card |
| `doral-wide.webp`, `doral-hoop.webp`, `doral-cut.webp`, `doral-cut-close.webp` | Stills from the reel |
| `shop-logo-wall.webp` | Interior with the logo wall (a photo of a screen, so soft), used as the Barbers background and an Instagram tile |

These are screenshots, so they are lightly sharpened and never scaled past their real size. The biggest upgrade would be real photos of the
Miami Lakes shop (with permission): wide interiors, a barber's hands mid-fade, a hot-towel shave and the storefront at dusk.
