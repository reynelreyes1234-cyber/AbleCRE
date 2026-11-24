import 'lenis/dist/lenis.css';
import './styles.css';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';

gsap.registerPlugin(ScrollTrigger);
if (import.meta.env.DEV) window.ScrollTrigger = ScrollTrigger;

const root = document.documentElement;
const $ = (s, c = document) => c.querySelector(s);
const $$ = (s, c = document) => [...c.querySelectorAll(s)];

const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;
const small = () => innerWidth <= 720;

/* ---------------------------------------------------------
   Basics that run in every mode
   --------------------------------------------------------- */
$$('[data-year]').forEach((el) => (el.textContent = new Date().getFullYear()));

// Missing images fall back to a labelled placeholder so the layout never breaks.
$$('.media img').forEach((img) => {
  const fail = () => img.closest('.media').classList.add('is-missing');
  if (img.complete && img.naturalWidth === 0) fail();
  img.addEventListener('error', fail);
});

// Mobile menu
const menu = $('[data-menu]');
const toggle = $('[data-menu-toggle]');
let lenis = null;
function setMenu(open) {
  toggle.setAttribute('aria-expanded', String(open));
  menu.hidden = !open;
  document.body.style.overflow = open ? 'hidden' : '';
  if (lenis) open ? lenis.stop() : lenis.start();
  if (open) menu.querySelector('a').focus();
}
toggle.addEventListener('click', () => setMenu(menu.hidden));
menu.addEventListener('click', (e) => e.target.closest('a') && setMenu(false));
addEventListener('keydown', (e) => e.key === 'Escape' && !menu.hidden && (setMenu(false), toggle.focus()));

// Hero video: lighter file on phones.
const video = $('[data-hero-video]');
const heroSrc = innerWidth < 900 ? video.dataset.srcMobile : video.dataset.srcDesktop;

if (reduced) {
  // Static version: poster image only, no smooth scroll, no scroll-driven motion.
  root.classList.remove('js');
} else {
  initMotion();
}

/* ---------------------------------------------------------
   Motion
   --------------------------------------------------------- */
function initMotion() {
  root.classList.add('motion');
  ScrollTrigger.config({ ignoreMobileResize: true });

  /* ----- smooth scroll (wheel only; touch keeps native scrolling) ----- */
  lenis = new Lenis({ duration: 1.4, easing: (t) => 1 - Math.pow(1 - t, 4), smoothWheel: true });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((t) => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);

  const nav = $('[data-nav]');
  lenis.on('scroll', ({ scroll, direction }) => {
    nav.classList.toggle('is-hidden', direction === 1 && scroll > innerHeight * 0.6 && menu.hidden);
  });

  /* ----- stacked panels: measure natural positions, then make sticky ----- */
  const stackEls = ['#about', '#services', '#specialty', '#sold', '#team'].map((s) => $(s));
  const anchors = new Map();
  ScrollTrigger.addEventListener('refreshInit', () => {
    stackEls.forEach((el) => {
      el.classList.remove('stack');
      el.style.top = ''; // a leftover negative top would shift the (now relative) panel and skew every measurement
    });
    $$('main section[id], main footer[id]').forEach((el) => anchors.set('#' + el.id, el.getBoundingClientRect().top + scrollY));
  });
  ScrollTrigger.addEventListener('refresh', () => {
    stackEls.forEach((el) => {
      el.style.top = Math.min(0, innerHeight - el.offsetHeight) + 'px';
      el.classList.add('stack');
    });
  });

  // anchor links scroll to the section's natural position (sticky panels report their stuck position)
  $$('a[href^="#"]').forEach((a) =>
    a.addEventListener('click', (e) => {
      const id = a.getAttribute('href');
      if (id === '#') return;
      e.preventDefault();
      const y = id === '#top' ? 0 : anchors.get(id) ?? $(id)?.offsetTop ?? 0;
      lenis.scrollTo(y, { duration: 2.2 });
      if (id !== '#top') history.replaceState(null, '', id);
      const target = id === '#top' ? $('#main') : $(id);
      target?.setAttribute('tabindex', '-1');
      setTimeout(() => target?.focus({ preventScroll: true }), 2300);
    })
  );

  // previous section recedes (scale + dim) while the next one slides over it
  const recede = (prev, next) => {
    gsap.timeline({
      scrollTrigger: {
        trigger: next,
        start: 'top bottom',
        end: 'top top',
        scrub: true,
        invalidateOnRefresh: true,
        onLeave: () => gsap.set(prev, { visibility: 'hidden' }),
        onEnterBack: () => gsap.set(prev, { visibility: 'visible' }),
      },
    }).fromTo(
      prev,
      { scale: 1, '--dim': 0, transformOrigin: () => `50% ${Math.max(prev.offsetHeight - innerHeight / 2, innerHeight / 2)}px` },
      { scale: 0.92, '--dim': 0.6, ease: 'none' }
    );
  };
  recede($('#about'), $('[data-expand]'));
  recede($('[data-expand-sticky]'), $('#services'));
  recede($('#services'), $('#specialty'));
  recede($('#specialty'), $('#sold'));
  recede($('#sold'), $('#team'));
  recede($('#team'), $('#contact'));

  initHero();
  initExpand();
  initReveals();
  if (finePointer) initCursor();

  const refresh = () => ScrollTrigger.refresh();
  addEventListener('load', refresh);
  document.fonts?.ready.then(refresh);
}

/* ---------------------------------------------------------
   Masked word splitting
   --------------------------------------------------------- */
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
      } else if (child.nodeType === 1) walk(child);
    });
  };
  walk(el);
  return $$('.wi', el);
}

/* ---------------------------------------------------------
   Hero: scroll-controlled walkthrough video, one title per scene
   --------------------------------------------------------- */
function initHero() {
  // Scene windows as fractions of the hero scroll. They follow the camera path:
  // entry → living room → great room → terrace → pool & skyline.
  const SCENES = [
    [0.0, 0.13],
    [0.17, 0.31],
    [0.35, 0.49],
    [0.53, 0.66],
    [0.7, 0.86],
  ];
  const VIDEO_END = 0.84; // the video hits its last frame here; About slides over from 0.8 → 1

  const track = $('.hero-track');
  const hero = $('[data-hero]');
  const media = $('[data-hero-media]');
  const cam = $('[data-hero-cam]');
  const foot = $('[data-hero-foot]');
  const scenes = $$('[data-scene]');
  const indexEl = $('[data-scene-index]');
  const bar = $('[data-scene-bar]');

  const parts = scenes.map((el) => ({
    words: splitWords($('[data-split]', el)),
    extras: $$('.eyebrow, .scene-sub', el),
  }));

  gsap.set(scenes, { visibility: 'visible' });
  parts.slice(1).forEach(({ words, extras }) => {
    gsap.set(words, { yPercent: 118 });
    gsap.set(extras, { opacity: 0, y: 14 });
  });

  /* Intro: no loader. Straight into the first frame with a slow settle while scene 1 rises in. */
  const first = parts[0];
  const intro = gsap
    .timeline()
    .fromTo(media, { scale: 1.24 }, { scale: 1, duration: 3.6, ease: 'power2.out' }, 0)
    .from(first.words, { yPercent: 118, duration: 1.7, stagger: 0.1, ease: 'power4.out' }, 0.45)
    .from(first.extras, { opacity: 0, y: 14, duration: 1.4, ease: 'power3.out' }, 0.3)
    .from(foot, { opacity: 0, duration: 1.6, ease: 'power2.out' }, 1.2)
    .from('[data-nav]', { opacity: 0, duration: 1.6, ease: 'power2.out' }, 1.0);

  // If someone scrolls before the intro has finished (common on phones), jump the intro to its end.
  // Otherwise it keeps writing scene 1's position and the title never leaves, overlapping later titles.
  const finishIntro = () => {
    if (scrollY < 12) return;
    removeEventListener('scroll', finishIntro);
    if (intro.isActive() || intro.progress() < 1) intro.progress(1);
  };
  addEventListener('scroll', finishIntro, { passive: true });

  /* Scroll timeline: titles enter and leave scene by scene */
  const sceneAt = (p) => {
    let i = 0;
    SCENES.forEach(([start], k) => { if (p >= start - 0.02) i = k; });
    return i;
  };
  const tl = gsap.timeline({
    scrollTrigger: {
      trigger: track,
      start: 'top top',
      end: 'bottom bottom',
      scrub: 1,
      onUpdate: (st) => {
        indexEl.textContent = String(sceneAt(st.progress) + 1).padStart(2, '0');
        bar.style.transform = `scaleX(${Math.min(1, st.progress / SCENES[SCENES.length - 1][1])})`;
      },
    },
  });
  tl.set({}, {}, 1); // timeline length = 1, so positions below read as scroll fractions

  parts.forEach(({ words, extras }, i) => {
    const [start, end] = SCENES[i];
    if (i > 0) {
      tl.to(words, { yPercent: 0, duration: 0.05, stagger: 0.008, ease: 'power3.out' }, start)
        .to(extras, { opacity: 1, y: 0, duration: 0.04, ease: 'power2.out' }, start + 0.01);
    }
    if (i < parts.length - 1) {
      tl.fromTo(words, { yPercent: 0 }, { yPercent: -118, duration: 0.04, stagger: 0.006, ease: 'power2.in', immediateRender: false }, end - 0.04)
        .fromTo(extras, { opacity: 1, y: 0 }, { opacity: 0, y: -10, duration: 0.03, ease: 'power1.in', immediateRender: false }, end - 0.04);
    }
  });

  tl.fromTo(cam, { scale: 1 }, { scale: 1.06, duration: 0.8, ease: 'none' }, 0) // a little extra depth on top of the camera move
    .to(foot, { opacity: 0, duration: 0.06, ease: 'none' }, 0.78)
    .fromTo(hero, { scale: 1, '--dim': 0, borderRadius: 0 }, { scale: 0.9, '--dim': 0.75, borderRadius: 28, duration: 0.2, ease: 'none' }, 0.8);

  const progressToFrame = (st) => Math.min(1, st.progress / VIDEO_END);

  if (!finePointer) {
    // Touch devices: mobile Safari seeks video slowly and a 16:9 file cropped to a tall screen looks soft,
    // so phones get a portrait (720×1080) still-frame sequence drawn to a canvas instead.
    video.remove();
    initFrameSequence(cam, track, progressToFrame);
    return;
  }

  /* Desktop video scrubbing: scroll position → currentTime, eased so the camera glides */
  if (!heroSrc) return;
  video.addEventListener('loadeddata', () => video.classList.add('is-ready'), { once: true });
  video.addEventListener('error', () => video.remove(), { once: true }); // missing file → the poster still carries the hero
  video.src = heroSrc;
  video.load();
  // iOS only buffers video after a play() call; prime it on the first touch.
  addEventListener('touchstart', () => video.play().then(() => video.pause()).catch(() => {}), { once: true, passive: true });

  let duration = 0;
  let target = 0;
  let current = 0;
  video.addEventListener('loadedmetadata', () => (duration = video.duration || 0));
  ScrollTrigger.create({
    trigger: track,
    start: 'top top',
    end: 'bottom bottom',
    onUpdate: (st) => (target = Math.min(1, st.progress / VIDEO_END)),
  });
  gsap.ticker.add(() => {
    if (!duration) return;
    current += (target - current) * 0.1;
    const t = Math.min(duration - 0.04, current * duration);
    if (!video.seeking && Math.abs(video.currentTime - t) > 1 / 48) video.currentTime = t;
  });
}

/* ---------------------------------------------------------
   Touch devices: scroll-scrubbed image sequence on a canvas
   (94 portrait frames cut from the 1080p walkthrough)
   --------------------------------------------------------- */
function initFrameSequence(cam, track, progressToFrame) {
  const COUNT = 94;
  const src = (i) => `/media/hero-frames/f${String(i + 1).padStart(3, '0')}.webp`;

  const canvas = document.createElement('canvas');
  canvas.className = 'hero-canvas';
  canvas.setAttribute('aria-hidden', 'true');
  cam.append(canvas);
  const ctx = canvas.getContext('2d');

  const frames = new Array(COUNT);
  let target = 0;
  let current = 0;
  let drawn = -1;

  // Load the first frame immediately, then coarse-to-fine (every 16th, 8th, 4th…) so scrubbing
  // works early and simply gets smoother as the rest arrive.
  const order = [];
  for (const step of [16, 8, 4, 2, 1]) for (let i = 0; i < COUNT; i += step) if (!order.includes(i)) order.push(i);
  let next = 0;
  const loadNext = () => {
    if (next >= order.length) return;
    const i = order[next++];
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      frames[i] = img;
      if (i === 0) canvas.classList.add('is-ready');
      drawn = -1; // a nearer frame may now be available
      loadNext();
    };
    img.onerror = loadNext;
    img.src = src(i);
  };
  for (let k = 0; k < 4; k++) loadNext(); // 4 parallel requests

  const nearest = (i) => {
    for (let d = 0; d < COUNT; d++) {
      if (frames[i - d]) return frames[i - d];
      if (frames[i + d]) return frames[i + d];
    }
    return null;
  };

  const resize = () => {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(canvas.clientWidth * dpr);
    canvas.height = Math.round(canvas.clientHeight * dpr);
    drawn = -1;
  };
  resize();
  addEventListener('resize', resize);

  const draw = (i) => {
    const img = nearest(i);
    if (!img) return;
    const cw = canvas.width;
    const ch = canvas.height;
    const s = Math.max(cw / img.naturalWidth, ch / img.naturalHeight); // object-fit: cover
    const w = img.naturalWidth * s;
    const h = img.naturalHeight * s;
    ctx.drawImage(img, (cw - w) / 2, (ch - h) / 2, w, h);
  };

  ScrollTrigger.create({
    trigger: track,
    start: 'top top',
    end: 'bottom bottom',
    onUpdate: (st) => (target = progressToFrame(st)),
  });
  gsap.ticker.add(() => {
    current += (target - current) * 0.12;
    const i = Math.round(current * (COUNT - 1));
    if (i !== drawn) {
      draw(i);
      if (frames[i]) drawn = i; // keep redrawing until the exact frame has loaded
    }
  });
}

/* ---------------------------------------------------------
   Image expansion: small frame grows to full screen, text splits apart
   --------------------------------------------------------- */
function initExpand() {
  const track = $('[data-expand]');
  const sticky = $('[data-expand-sticky]');
  const frame = $('[data-expand-frame]');
  const img = $('img', frame);
  const left = $('[data-ex-l]');
  const right = $('[data-ex-r]');
  const caption = $('[data-expand-caption]');

  const startW = () => (small() ? innerWidth * 0.62 : Math.max(260, innerWidth * 0.24));
  const startH = () => (small() ? innerHeight * 0.3 : innerHeight * 0.36);
  const setStart = () => {
    sticky.style.setProperty('--frame-w', startW() + 'px');
    sticky.style.setProperty('--frame-h', startH() + 'px');
  };
  setStart();
  ScrollTrigger.addEventListener('refreshInit', setStart);

  const spread = (sign) => () =>
    small() ? { x: 0, y: sign * (innerHeight - startH()) * 0.5 } : { x: sign * ((innerWidth - startW()) * 0.5 + 40), y: 0 };

  gsap
    .timeline({
      scrollTrigger: { trigger: track, start: 'top top', end: () => '+=' + innerHeight * 1.5, scrub: 1.2, invalidateOnRefresh: true },
    })
    .fromTo(
      frame,
      { width: startW, height: startH, borderRadius: 14 },
      { width: () => innerWidth, height: () => innerHeight, borderRadius: 0, duration: 1, ease: 'power2.inOut' },
      0
    )
    .fromTo(img, { scale: 1.25 }, { scale: 1, duration: 1, ease: 'power2.inOut' }, 0)
    .fromTo(left, { x: 0, y: 0 }, { x: () => spread(-1)().x, y: () => spread(-1)().y, duration: 1, ease: 'power2.inOut' }, 0)
    .fromTo(right, { x: 0, y: 0 }, { x: () => spread(1)().x, y: () => spread(1)().y, duration: 1, ease: 'power2.inOut' }, 0)
    .to([left, right], { opacity: 0, duration: 0.3, ease: 'power1.in' }, 0.7)
    .to(frame, { '--scrim': 1, duration: 0.3, ease: 'none' }, 0.75)
    .fromTo(caption, { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: 0.3, ease: 'power2.out' }, 0.95)
    .to({}, { duration: 0.25 }); // hold before Services slides over
}

/* ---------------------------------------------------------
   Headline reveals, fade-ups, parallax
   --------------------------------------------------------- */
function initReveals() {
  $$('[data-split]:not([data-split="hero"])').forEach((el) => {
    const words = splitWords(el);
    gsap.from(words, {
      yPercent: 118,
      duration: 1.6,
      stagger: 0.07,
      ease: 'power4.out',
      scrollTrigger: { trigger: el, start: 'top 88%', once: true },
    });
  });

  gsap.set('[data-fade]', { opacity: 0, y: 48 });
  ScrollTrigger.batch('[data-fade]', {
    start: 'top 92%',
    once: true,
    onEnter: (batch) => gsap.to(batch, { opacity: 1, y: 0, duration: 1.5, stagger: 0.12, ease: 'power3.out', overwrite: true }),
  });

  $$('.media.parallax').forEach((fig) => {
    gsap.fromTo(
      $('img', fig),
      { yPercent: -6, scale: 1.14 },
      { yPercent: 6, scale: 1.14, ease: 'none', scrollTrigger: { trigger: fig, start: 'top bottom', end: 'bottom top', scrub: true } }
    );
  });
}

/* ---------------------------------------------------------
   Custom cursor + magnetic buttons (desktop only)
   --------------------------------------------------------- */
function initCursor() {
  root.classList.add('has-cursor');
  const cursor = $('[data-cursor-root]');
  const dot = $('.cursor-dot', cursor);
  const ring = $('.cursor-ring', cursor);
  const label = $('[data-cursor-label]');
  const dx = gsap.quickTo(dot, 'x', { duration: 0.12, ease: 'power3' });
  const dy = gsap.quickTo(dot, 'y', { duration: 0.12, ease: 'power3' });
  const rx = gsap.quickTo(ring, 'x', { duration: 0.75, ease: 'power3' });
  const ry = gsap.quickTo(ring, 'y', { duration: 0.75, ease: 'power3' });
  cursor.classList.add('is-hidden');

  addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    cursor.classList.remove('is-hidden');
    dx(e.clientX); dy(e.clientY); rx(e.clientX); ry(e.clientY);
  });
  document.addEventListener('pointerleave', () => cursor.classList.add('is-hidden'));

  const update = (el) => {
    const labelled = el?.closest('[data-cursor]');
    const link = el?.closest('a, button');
    cursor.classList.toggle('is-label', !!labelled);
    cursor.classList.toggle('is-link', !labelled && !!link);
    if (labelled) label.textContent = labelled.dataset.cursor;
  };
  document.addEventListener('pointerover', (e) => update(e.target));
  document.addEventListener('pointerout', (e) => !e.relatedTarget && update(null));

  $$('.magnetic').forEach((el) => {
    const inner = $('span', el);
    const xTo = gsap.quickTo(el, 'x', { duration: 1.1, ease: 'power3.out' });
    const yTo = gsap.quickTo(el, 'y', { duration: 1.1, ease: 'power3.out' });
    const ixTo = gsap.quickTo(inner, 'x', { duration: 1, ease: 'power3' });
    const iyTo = gsap.quickTo(inner, 'y', { duration: 1, ease: 'power3' });
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      const mx = e.clientX - (r.left + r.width / 2);
      const my = e.clientY - (r.top + r.height / 2);
      xTo(mx * 0.28); yTo(my * 0.38); ixTo(mx * 0.12); iyTo(my * 0.16);
    });
    el.addEventListener('pointerleave', () => { xTo(0); yTo(0); ixTo(0); iyTo(0); });
  });
}
