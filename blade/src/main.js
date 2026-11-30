import 'lenis/dist/lenis.css';
import './styles.css';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';

gsap.registerPlugin(ScrollTrigger);

const root = document.documentElement;
const $ = (s, c = document) => c.querySelector(s);
const $$ = (s, c = document) => [...c.querySelectorAll(s)];
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const small = () => innerWidth <= 720;

/* ---------------------------------------------------------
   Content: locations (only Miami Lakes is verified; fill in the rest)
   --------------------------------------------------------- */
const LOCATIONS = [
  {
    id: 'miami-lakes',
    city: 'Miami Lakes',
    address: '6851 Main St, Miami Lakes, FL 33014',
    phone: '(305) 640-8262',
    tel: '+13056408262',
    hours: 'Mon–Sat 10 AM–8 PM · Sun 10 AM–6 PM',
    booking: null, // e.g. 'https://booksy.com/...'
  },
  { id: 'doral', city: 'Doral', note: 'The one with the hoop ceiling.' },
  { id: 'miami-beach', city: 'Miami Beach' },
  { id: 'kendall', city: 'Kendall' },
  { id: 'fontainebleau', city: 'Fontainebleau' },
  { id: 'hialeah', city: 'Hialeah' },
  { id: 'hollywood', city: 'Hollywood' },
];
const mapsUrl = (l) =>
  'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(`Blade Barbershop ${l.address || l.city + ' FL'}`);

/* ---------------------------------------------------------
   EN / ES
   --------------------------------------------------------- */
const I18N = {
  en: {
    'nav.services': 'Services', 'nav.specials': 'Specials', 'nav.locations': 'Locations', 'nav.barbers': 'Barbers',
    'cta.book': 'Book a Chair', 'cta.find': 'Find a Location', 'cta.bookHere': 'Book here', 'cta.call': 'Call',
    'cta.callML': 'Call Miami Lakes', 'cta.directions': 'Directions',
    'hero.eyebrow': 'Blade Barbershop · South Florida', 'hero.l1': 'Sharp cuts.', 'hero.l2': 'Sharper you.',
    'hero.sub': 'Fades, beard work and hot towel shaves by barbers with 15+ years behind the chair. Walk in or book ahead.',
    'hero.inside': 'Inside the Doral shop', 'hero.count': '7 shops across South Florida', 'hero.scroll': 'Scroll to walk in',
    'intro.eyebrow': 'The Blade standard', 'intro.stamp': 'Walk-ins welcome',
    'services.eyebrow': 'Services', 'specials.eyebrow': 'Signature packages', 'locations.eyebrow': 'Locations', 'barbers.eyebrow': 'The team',
    'closing.eyebrow': '7 shops · open 7 days', 'closing.l1': 'Your next cut', 'closing.l2': 'is waiting.',
    'sheet.title': 'Pick your shop', 'sheet.note': 'Call to book, or tap an address for directions. Walk-ins are always welcome.',
    'loc.tbd': 'Address and phone coming soon',
  },
  es: {
    'nav.services': 'Servicios', 'nav.specials': 'Especiales', 'nav.locations': 'Locales', 'nav.barbers': 'Barberos',
    'cta.book': 'Reserva tu silla', 'cta.find': 'Busca un local', 'cta.bookHere': 'Reserva aquí', 'cta.call': 'Llamar',
    'cta.callML': 'Llama a Miami Lakes', 'cta.directions': 'Cómo llegar',
    'hero.eyebrow': 'Blade Barbershop · Sur de la Florida', 'hero.l1': 'Cortes con filo.', 'hero.l2': 'Tú, a otro nivel.',
    'hero.sub': 'Fades, barbas y afeitado con toalla caliente, con barberos de más de 15 años de experiencia. Ven sin cita o reserva.',
    'hero.inside': 'Dentro del local de Doral', 'hero.count': '7 barberías en el Sur de la Florida', 'hero.scroll': 'Desliza para entrar',
    'intro.eyebrow': 'El estándar Blade', 'intro.stamp': 'Sin cita, bienvenidos',
    'services.eyebrow': 'Servicios', 'specials.eyebrow': 'Paquetes especiales', 'locations.eyebrow': 'Locales', 'barbers.eyebrow': 'El equipo',
    'closing.eyebrow': '7 barberías · abiertas los 7 días', 'closing.l1': 'Tu próximo corte', 'closing.l2': 'te espera.',
    'sheet.title': 'Elige tu barbería', 'sheet.note': 'Llama para reservar o toca la dirección para ver cómo llegar. Siempre aceptamos clientes sin cita.',
    'loc.tbd': 'Dirección y teléfono próximamente',
  },
};
let lang = 'en';
try { lang = localStorage.getItem('blade-lang') === 'es' ? 'es' : 'en'; } catch {}
const t = (k) => I18N[lang][k] ?? I18N.en[k] ?? k;

function applyLang(next) {
  lang = next;
  root.lang = lang;
  try { localStorage.setItem('blade-lang', lang); } catch {}
  $$('[data-i18n]').forEach((el) => (el.textContent = t(el.dataset.i18n)));
  $$('[data-lang]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.lang === lang)));
  renderLocations();
  ScrollTrigger.refresh();
}
$$('[data-lang]').forEach((b) => b.addEventListener('click', () => applyLang(b.dataset.lang)));

/* ---------------------------------------------------------
   Render location cards, footer list and the booking sheet
   --------------------------------------------------------- */
function renderLocations() {
  const others = LOCATIONS.slice(1);
  $('[data-locations]').innerHTML = others
    .map(
      (l) => `
      <li class="loc-card" data-fade-done>
        <h3 class="display">${l.city}</h3>
        <p>${l.address ? l.address : `<span class="ph">${t('loc.tbd')}</span>`}</p>
        ${l.note ? `<p>${l.note}</p>` : ''}
        <div class="loc-actions">
          <a class="btn btn--blue" href="${mapsUrl(l)}" target="_blank" rel="noopener">${t('cta.directions')} ↗</a>
          ${l.tel ? `<a class="btn btn--line" href="tel:${l.tel}">${t('cta.call')}</a>` : ''}
        </div>
      </li>`
    )
    .join('');

  $('[data-footer-locations]').innerHTML = LOCATIONS.map(
    (l) => `<li><a href="${mapsUrl(l)}" target="_blank" rel="noopener">${l.city}</a>${l.phone ? ` · <a href="tel:${l.tel}">${l.phone}</a>` : ''}</li>`
  ).join('');

  $('[data-sheet-list]').innerHTML = LOCATIONS.map(
    (l) => `
      <li>
        <div><h3>${l.city}</h3><p>${l.phone ? `${l.phone} · ${l.hours}` : t('loc.tbd')}</p></div>
        <div class="actions">
          ${l.booking ? `<a class="btn btn--blue" href="${l.booking}" target="_blank" rel="noopener">${t('cta.bookHere')}</a>` : ''}
          ${l.tel ? `<a class="btn btn--blue" href="tel:${l.tel}">${t('cta.call')}</a>` : ''}
          <a class="btn btn--line" href="${mapsUrl(l)}" target="_blank" rel="noopener" aria-label="${t('cta.directions')}: ${l.city}">Map ↗</a>
        </div>
      </li>`
  ).join('');
}

/* ---------------------------------------------------------
   Basics (every mode)
   --------------------------------------------------------- */
$$('[data-year]').forEach((el) => (el.textContent = new Date().getFullYear()));
$$('.media img').forEach((img) => {
  const fail = () => img.closest('.media').classList.add('is-missing');
  if (img.complete && img.naturalWidth === 0) fail();
  img.addEventListener('error', fail);
});

// Booking sheet
const sheet = $('[data-sheet]');
let lenis = null;
document.addEventListener('click', (e) => {
  if (e.target.closest('[data-book]')) {
    e.preventDefault();
    sheet.showModal();
    lenis?.stop();
  }
});
$('[data-sheet-close]').addEventListener('click', () => sheet.close());
sheet.addEventListener('click', (e) => e.target === sheet && sheet.close()); // click on backdrop
sheet.addEventListener('close', () => lenis?.start());

// Services accordion
$$('[data-menu-item]').forEach((item) => {
  const btn = $('.menu-row', item);
  const body = $('.menu-body', item);
  btn.setAttribute('aria-controls', (body.id = 'menu-' + Math.random().toString(36).slice(2, 8)));
  btn.addEventListener('click', () => {
    const open = btn.getAttribute('aria-expanded') !== 'true';
    btn.setAttribute('aria-expanded', String(open));
    if (!root.classList.contains('motion')) {
      body.hidden = !open;
      return;
    }
    if (open) {
      body.hidden = false;
      gsap.fromTo(body, { height: 0 }, { height: 'auto', duration: 0.8, ease: 'power3.out', onComplete: () => ScrollTrigger.refresh() });
      gsap.from($$('li', body), { y: 18, opacity: 0, duration: 0.6, stagger: 0.05, ease: 'power2.out', delay: 0.1 });
    } else {
      gsap.to(body, { height: 0, duration: 0.6, ease: 'power3.inOut', onComplete: () => { body.hidden = true; body.style.height = ''; ScrollTrigger.refresh(); } });
    }
  });
});

// Hero video: lighter portrait file on phones
const video = $('[data-hero-video]');
video.src = innerWidth <= 760 ? video.dataset.srcMobile : video.dataset.srcDesktop;
video.addEventListener('playing', () => video.classList.add('is-ready'), { once: true });
video.addEventListener('error', () => video.remove(), { once: true });

// Sticky mobile book bar appears once you've scrolled a little
const bar = $('[data-mobile-bar]');
const nav = $('[data-nav]');
let lastY = 0;
const onScroll = () => {
  const y = scrollY;
  bar.classList.toggle('is-on', y > innerHeight * (reduced ? 0.5 : 2.4));
  nav.classList.toggle('is-solid', y > innerHeight * 2.2);
  nav.classList.toggle('is-hidden', y > lastY && y > innerHeight * 0.6 && !sheet.open);
  lastY = y;
};
addEventListener('scroll', onScroll, { passive: true });

applyLang(lang);

// Some viewers (in-app file previews, Quick Look) stretch the page to its full height instead of
// scrolling it, so scroll-driven effects could never fire. Use the static layout there.
// (vh units grow with such a frame, so compare the viewport with the physical screen too.)
const scrollable = document.documentElement.scrollHeight > innerHeight * 1.5 && innerHeight < (screen.height || 1200) * 1.5 + 200;
if (reduced || !scrollable) {
  root.classList.remove('js');
  root.classList.add('static');
  $('.hero-inside').style.opacity = 0; // the street photo carries the static hero
} else {
  initMotion();
}

/* ---------------------------------------------------------
   Motion
   --------------------------------------------------------- */
function initMotion() {
  root.classList.add('motion');
  ScrollTrigger.config({ ignoreMobileResize: true });

  lenis = new Lenis({ duration: 1.3, easing: (x) => 1 - Math.pow(1 - x, 4), smoothWheel: true });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((time) => lenis.raf(time * 1000));
  gsap.ticker.lagSmoothing(0);

  $$('a[href^="#"]').forEach((a) =>
    a.addEventListener('click', (e) => {
      const id = a.getAttribute('href');
      if (id === '#') return;
      e.preventDefault();
      lenis.scrollTo(id === '#top' ? 0 : id, { duration: 1.8 });
    })
  );

  initHero();
  initExpand();
  initReveals();
  initMarquees();

  const refresh = () => ScrollTrigger.refresh();
  addEventListener('load', refresh);
  document.fonts?.ready.then(refresh);
}

/* masked word splitting (from the AbleCRE build) */
function splitWords(el) {
  const walk = (node) => {
    [...node.childNodes].forEach((child) => {
      if (child.nodeType === 3) {
        const frag = document.createDocumentFragment();
        child.textContent.split(/(\s+)/).forEach((part) => {
          if (!part) return;
          if (/^\s+$/.test(part)) return frag.append(' ');
          const w = document.createElement('span');
          const i = document.createElement('span');
          w.className = 'w';
          i.className = 'wi';
          i.textContent = part;
          w.append(i);
          frag.append(w);
        });
        child.replaceWith(frag);
      } else if (child.nodeType === 1 && !child.matches('.inline-pic, [data-i18n]')) walk(child);
    });
  };
  walk(el);
  return $$('.wi, [data-i18n]', el);
}

/* ---------------------------------------------------------
   Hero: scroll pushes you through the front door and into the shop
   --------------------------------------------------------- */
function initHero() {
  const track = $('[data-hero-track]');
  const hero = $('[data-hero]');
  const street = $('[data-street]');
  const streetImg = $('[data-street-img]');
  const inside = $('[data-inside]');
  const insideMedia = $$('picture, video', inside);
  const copy = $('.hero-copy');
  const chipA = $('[data-chip="street"]');
  const chipB = $('[data-chip="inside"]');

  // Zoom origin = the shop's front door (57.6% / 64.7% of the photo), mapped through object-fit: cover.
  const DOOR = { x: 0.576, y: 0.647 };
  const POS = { x: 0.57, y: 0.5 }; // matches object-position in CSS
  const setOrigin = () => {
    const W = street.clientWidth;
    const H = street.clientHeight;
    const s = Math.max(W / 1206, H / 665);
    const rw = 1206 * s;
    const rh = 665 * s;
    const ox = (W - rw) * POS.x + DOOR.x * rw;
    const oy = (H - rh) * POS.y + DOOR.y * rh;
    streetImg.style.transformOrigin = `${ox}px ${oy}px`;
  };
  setOrigin();
  ScrollTrigger.addEventListener('refreshInit', setOrigin);

  // Intro on load
  gsap
    .timeline()
    .fromTo(street, { scale: 1.15 }, { scale: 1, duration: 2.8, ease: 'power2.out' }, 0)
    .from('.hero-title .line', { yPercent: 110, duration: 1.4, stagger: 0.12, ease: 'power4.out' }, 0.3)
    .from('[data-hero-in]', { opacity: 0, y: 18, duration: 1.2, stagger: 0.1, ease: 'power3.out' }, 0.6)
    .from(['[data-hero-foot]', '[data-nav]'], { opacity: 0, duration: 1.4, ease: 'power2.out' }, 1);

  // Scroll: 0 → 0.45 walk to the door and through it; 0.67 → 1 the intro panel slides over.
  const tl = gsap.timeline({
    scrollTrigger: {
      trigger: track,
      start: 'top top',
      end: 'bottom bottom',
      scrub: 1,
      onUpdate: (st) => {
        const p = st.progress;
        if (p > 0.22 && p < 0.99) video.paused && video.play().catch(() => {});
        else if (!video.paused) video.pause();
      },
    },
  });
  tl.set({}, {}, 1);
  tl.fromTo(streetImg, { scale: 1 }, { scale: 3.4, duration: 0.45, ease: 'power2.in' }, 0)
    .fromTo(streetImg, { filter: 'blur(0px) brightness(1)' }, { filter: 'blur(6px) brightness(1.3)', duration: 0.14, ease: 'none' }, 0.3)
    .fromTo(inside, { opacity: 0 }, { opacity: 1, duration: 0.14, ease: 'none' }, 0.3)
    .fromTo(insideMedia, { scale: 1.35 }, { scale: 1, duration: 0.3, ease: 'power2.out' }, 0.3)
    .to(chipA, { opacity: 0, y: -8, duration: 0.04 }, 0.34)
    .fromTo(chipB, { opacity: 0, y: 8 }, { opacity: 1, y: 0, duration: 0.04 }, 0.36)
    .to(copy, { y: () => -innerHeight * 0.06, duration: 0.6, ease: 'none' }, 0)
    .to(copy, { opacity: 0, duration: 0.12, ease: 'none' }, 0.6)
    .to('[data-hero-foot]', { opacity: 0, duration: 0.08, ease: 'none' }, 0.62)
    .fromTo(hero, { scale: 1 }, { scale: 0.9, duration: 0.33, ease: 'none' }, 0.67)
    .fromTo('[data-hero-dim]', { opacity: 0 }, { opacity: 0.6, duration: 0.33, ease: 'none' }, 0.67);
}

/* ---------------------------------------------------------
   Image expansion (AbleCRE pattern)
   --------------------------------------------------------- */
function initExpand() {
  const track = $('[data-expand]');
  const sticky = $('[data-expand-sticky]');
  const frame = $('[data-expand-frame]');
  const img = $('img', frame);
  const left = $('[data-ex-l]');
  const right = $('[data-ex-r]');
  const caption = $('[data-expand-caption]');

  const startW = () => (small() ? innerWidth * 0.5 : Math.max(240, innerWidth * 0.2));
  const startH = () => (small() ? innerHeight * 0.3 : innerHeight * 0.42);
  const setStart = () => {
    sticky.style.setProperty('--frame-w', startW() + 'px');
    sticky.style.setProperty('--frame-h', startH() + 'px');
  };
  setStart();
  ScrollTrigger.addEventListener('refreshInit', setStart);
  const spread = (sign) =>
    small() ? { x: 0, y: sign * (innerHeight - startH()) * 0.5 } : { x: sign * ((innerWidth - startW()) * 0.5 + 40), y: 0 };

  gsap
    .timeline({ scrollTrigger: { trigger: track, start: 'top top', end: 'bottom bottom', scrub: 1.2, invalidateOnRefresh: true } })
    .fromTo(frame, { width: startW, height: startH, borderRadius: 14 }, { width: () => innerWidth, height: () => innerHeight, borderRadius: 0, duration: 1, ease: 'power2.inOut' }, 0)
    .fromTo(img, { scale: 1.3 }, { scale: 1, duration: 1, ease: 'power2.inOut' }, 0)
    .fromTo(left, { x: 0, y: 0 }, { x: () => spread(-1).x, y: () => spread(-1).y, duration: 1, ease: 'power2.inOut' }, 0)
    .fromTo(right, { x: 0, y: 0 }, { x: () => spread(1).x, y: () => spread(1).y, duration: 1, ease: 'power2.inOut' }, 0)
    .to([left, right], { opacity: 0, duration: 0.3, ease: 'power1.in' }, 0.7)
    .to(frame, { '--scrim': 1, duration: 0.3, ease: 'none' }, 0.75)
    .fromTo(caption, { opacity: 0, y: 40 }, { opacity: 1, y: 0, duration: 0.3, ease: 'power2.out' }, 0.95)
    .to({}, { duration: 0.3 });
}

/* ---------------------------------------------------------
   Reveals: headlines rise from masks, blocks fade up, sections scale in
   --------------------------------------------------------- */
function initReveals() {
  $$('[data-split]').forEach((el) => {
    gsap.from(splitWords(el), {
      yPercent: 115, opacity: 0, duration: 1.3, stagger: 0.08, ease: 'power4.out',
      scrollTrigger: { trigger: el, start: 'top 88%', once: true },
    });
  });

  // Intro headline: word by word, then the inline photo opens up between the words
  const introTitle = $('.intro-title');
  const introWords = splitWords(introTitle);
  const pic = $('[data-inline-pic]');
  gsap
    .timeline({ scrollTrigger: { trigger: introTitle, start: 'top 80%', once: true } })
    .from(introWords, { yPercent: 115, duration: 1.3, stagger: 0.09, ease: 'power4.out' })
    .from(pic, { width: 0, marginRight: 0, duration: 1.2, ease: 'power3.inOut' }, 0.3);

  // Services: big list items arrive one at a time
  gsap.set('.menu-item', { opacity: 0, y: 60 });
  ScrollTrigger.batch('.menu-item', {
    start: 'top 92%', once: true,
    onEnter: (b) => gsap.to(b, { opacity: 1, y: 0, duration: 1.1, stagger: 0.15, ease: 'power3.out' }),
  });

  gsap.set('[data-fade]', { opacity: 0, y: 48 });
  ScrollTrigger.batch('[data-fade]', {
    start: 'top 92%', once: true,
    onEnter: (b) => gsap.to(b, { opacity: 1, y: 0, duration: 1.3, stagger: 0.1, ease: 'power3.out', overwrite: true }),
  });

  // Location cards are rendered by JS (and re-rendered on language change), so reveal the grid as a whole
  gsap.from('[data-locations]', { opacity: 0, y: 48, duration: 1.3, ease: 'power3.out', scrollTrigger: { trigger: '[data-locations]', start: 'top 92%', once: true } });

  // Rounded panels scale up into place as they enter, like cards being dealt
  $$('.specials, .locations, .barbers').forEach((sec) => {
    gsap.fromTo(sec, { scale: 0.93, transformOrigin: '50% 0%' }, { scale: 1, ease: 'none', scrollTrigger: { trigger: sec, start: 'top bottom', end: 'top 30%', scrub: true } });
  });

  $$('.media.parallax').forEach((fig) => {
    gsap.fromTo($('img', fig), { yPercent: -6 }, { yPercent: 6, ease: 'none', scrollTrigger: { trigger: fig, start: 'top bottom', end: 'bottom top', scrub: true } });
  });

  gsap.fromTo('.closing-media img', { scale: 1.25 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: '.closing', start: 'top bottom', end: 'bottom top', scrub: true } });
}

/* ---------------------------------------------------------
   Infinite marquees (ribbons + reviews): always drifting, and they
   speed up and follow your scroll direction while you scroll
   --------------------------------------------------------- */
function initMarquees() {
  const tracks = $$('[data-ribbon], [data-quotes]').map((el) => ({
    el,
    x: 0,
    half: 0,
    dir: el.closest('.ribbon--red') ? 1 : -1,
    speed: el.matches('[data-quotes]') ? 45 : 80, // px per second at rest
    paused: false,
  }));
  const measure = () => tracks.forEach((t) => (t.half = t.el.scrollWidth / 2)); // content is duplicated, so half = one loop
  measure();
  addEventListener('resize', measure);
  document.fonts?.ready.then(measure);
  $$('.quotes').forEach((q) => {
    const t = tracks.find((k) => q.contains(k.el));
    q.addEventListener('pointerenter', (e) => e.pointerType === 'mouse' && (t.paused = true));
    q.addEventListener('pointerleave', () => (t.paused = false));
  });

  let boost = 0;
  let sign = 1;
  ScrollTrigger.create({
    start: 0,
    end: 'max',
    onUpdate: (self) => {
      const v = self.getVelocity();
      if (v) sign = v > 0 ? 1 : -1;
      boost = Math.max(boost, Math.min(Math.abs(v) / 250, 7));
    },
  });

  gsap.ticker.add((time, dt) => {
    boost *= 0.94;
    const mult = (1 + boost) * sign;
    tracks.forEach((t) => {
      if (!t.half || t.paused) return;
      t.x += t.dir * t.speed * mult * (dt / 1000);
      if (t.x <= -t.half) t.x += t.half;
      if (t.x > 0) t.x -= t.half;
      t.el.style.transform = 'translate3d(' + t.x + 'px,0,0) skewX(' + (-boost * 1.6 * sign).toFixed(2) + 'deg)';
    });
  });
}
