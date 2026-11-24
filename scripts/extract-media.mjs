#!/usr/bin/env node
/**
 * Extracts every base64 data-URI asset from the AbleCRE prototype
 * (AbleCRE-website.html) into /public/media, with web-ready compression.
 *
 *   npm run extract-media                     # reads ./AbleCRE-website.html
 *   npm run extract-media -- path/to/file.html
 *
 * What it produces (the site references these exact names):
 *   logo.png                      the AbleCRE logo (also logo.svg if the source was SVG)
 *   hero-aerial.mp4               desktop drone video, H.264, no audio, < 8 MB, scrub-friendly GOP
 *   hero-aerial-mobile.mp4        lighter 720p version for phones
 *   hero-poster.webp              first frame, used as poster / reduced-motion still
 *   sold-1.webp … sold-3.webp     the Instagram sold-home photos
 *   team-isael.webp, team-miguel.webp, team-ashley.webp, team-4.webp
 *   still-1.webp …                drone stills
 *   unmapped-N.*                  anything the script could not classify
 *
 * Role detection is based on the HTML around each data URI (alt text, ids,
 * classes, nearby words). It prints a table at the end. If something lands
 * under the wrong name, just rename the file in /public/media.
 */
import { readFile, writeFile, mkdir, rm, stat } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import sharp from 'sharp';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const src = path.resolve(process.argv[2] || path.join(root, 'AbleCRE-website.html'));
const out = path.join(root, 'public', 'media');
const tmp = path.join(out, '_raw');

if (!existsSync(src)) {
  console.error(`\n✗ Prototype not found: ${src}\n  Put AbleCRE-website.html in the project root (or pass its path) and run again.\n`);
  process.exit(1);
}

const html = await readFile(src, 'utf8');
await mkdir(tmp, { recursive: true });

const re = /data:([a-z0-9.+\/-]+);base64,([A-Za-z0-9+/=\s]+)/gi;
const seen = new Map();
const assets = [];
let m;
while ((m = re.exec(html))) {
  const mime = m[1].toLowerCase();
  const b64 = m[2].replace(/\s+/g, '');
  if (b64.length < 160) continue; // tiny icons / spacer gifs
  if (!/^(image|video)\//.test(mime)) continue;
  const buf = Buffer.from(b64, 'base64');
  const hash = createHash('sha1').update(buf).digest('hex').slice(0, 10);
  const strip = (t) => t.replace(/data:[^"')\s]{100,}/g, '[data]').toLowerCase();
  // "own" = the tag (or CSS rule) that holds this data URI; "near" = what precedes it
  const before = html.slice(Math.max(0, m.index - 4000), m.index);
  const tagStart = Math.max(before.lastIndexOf('<'), before.lastIndexOf('}'), before.lastIndexOf(';'));
  const afterText = html.slice(m.index + m[0].length, m.index + m[0].length + 400);
  const tagEnd = afterText.search(/[>{]/);
  const own = strip(before.slice(tagStart + 1) + ' ' + afterText.slice(0, tagEnd < 0 ? 200 : tagEnd));
  const near = strip(before.slice(-700));
  const context = own;
  if (seen.has(hash)) { seen.get(hash).context += ' ' + context; continue; }
  const a = { mime, buf, hash, context, near, index: assets.length };
  seen.set(hash, a);
  assets.push(a);
}

if (!assets.length) { console.error('✗ No base64 images or videos found in the prototype.'); process.exit(1); }

// ---------- classify ----------
const any = (text, words) => words.some((w) => text.includes(w));
const counters = { sold: 0, still: 0, unmapped: 0 };
const taken = new Set();
const RULES = [
  [['logo', 'brand'], 'logo'],
  [['isael', 'prieto', 'broker'], 'team-isael'],
  [['miguel', 'abinader'], 'team-miguel'],
  [['ashley', 'galvez'], 'team-ashley'],
  [['poster'], 'hero-poster-src'],
];
const free = (base) => { for (let i = 4; ; i++) if (!taken.has(`${base}-${i}`)) return `${base}-${i}`; };
function classify(text) {
  for (const [words, name] of RULES) if (any(text, words) && !taken.has(name)) return name;
  if (any(text, ['team', 'headshot', 'associate', 'agent', 'avatar', 'portrait'])) return free('team');
  if (any(text, ['still', 'aerial', 'drone', 'frame', 'skyline'])) return `still-${++counters.still}`;
  if (any(text, ['sold', 'instagram', 'listing', ' bd', 'bed', 'rental', 'home', 'house', 'property'])) return `sold-${++counters.sold}`;
  return null;
}
function role(a) {
  if (a.mime.startsWith('video/')) return taken.has('hero-aerial') ? `unmapped-video-${++counters.unmapped}` : 'hero-aerial';
  return classify(a.context) || classify(a.near) || `unmapped-${++counters.unmapped}`;
}

const kb = (n) => `${(n / 1024).toFixed(0)} KB`;
const results = [];

for (const a of assets) {
  const name = role(a);
  taken.add(name);
  const ext = a.mime.split('/')[1].replace('jpeg', 'jpg').replace('svg+xml', 'svg').replace('quicktime', 'mov');
  const raw = path.join(tmp, `${name}.${ext}`);
  await writeFile(raw, a.buf);

  if (a.mime.startsWith('video/')) {
    const files = await encodeVideo(raw, name);
    results.push({ name, from: a.mime, files });
    continue;
  }

  const files = [];
  if (name === 'logo') {
    if (ext === 'svg') { await writeFile(path.join(out, 'logo.svg'), a.buf); files.push('logo.svg'); }
    await sharp(a.buf, { density: 300 }).resize({ width: 640, withoutEnlargement: ext !== 'svg' }).png({ compressionLevel: 9 }).toFile(path.join(out, 'logo.png'));
    files.push('logo.png');
  } else {
    const isHead = name.startsWith('team-');
    const target = name === 'hero-poster-src' ? 'hero-poster' : name;
    const width = isHead ? 900 : 2200;
    await sharp(a.buf).rotate().resize({ width, withoutEnlargement: true }).webp({ quality: isHead ? 80 : 76, effort: 6 }).toFile(path.join(out, `${target}.webp`));
    files.push(`${target}.webp`);
  }
  results.push({ name, from: a.mime, files });
}

// poster from the first video frame if the prototype didn't ship one
if (existsSync(path.join(out, 'hero-aerial.mp4')) && !existsSync(path.join(out, 'hero-poster.webp'))) {
  const png = path.join(tmp, 'poster.png');
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', path.join(out, 'hero-aerial.mp4'), '-frames:v', '1', png]);
  await sharp(png).webp({ quality: 72 }).toFile(path.join(out, 'hero-poster.webp'));
  results.push({ name: 'hero-poster', from: 'video frame', files: ['hero-poster.webp'] });
}

await rm(tmp, { recursive: true, force: true });

const manifest = [];
for (const r of results) for (const f of r.files) manifest.push({ role: r.name, file: f, size: (await stat(path.join(out, f))).size, source: r.from });
await writeFile(path.join(out, 'manifest.json'), JSON.stringify(manifest, null, 2));

console.log(`\n✓ Extracted ${assets.length} assets from ${path.basename(src)} → public/media\n`);
console.table(manifest.map((x) => ({ role: x.role, file: x.file, size: kb(x.size) })));
console.log('If a file got the wrong name, rename it in public/media (the site uses the names listed in this script header).\n');

// ---------- video ----------
async function encodeVideo(input, name) {
  const hasFfmpeg = (() => { try { execFileSync('ffmpeg', ['-version'], { stdio: 'ignore' }); return true; } catch { return false; } })();
  if (!hasFfmpeg) {
    const dest = path.join(out, `${name}.mp4`);
    await writeFile(dest, await readFile(input));
    console.warn('! ffmpeg not found — copied the video as-is. Install ffmpeg and re-run for compression.');
    return [`${name}.mp4`];
  }
  const variants = [
    { file: `${name}.mp4`, width: 1920, budget: 7.8 * 1024 * 1024 },
    { file: `${name}-mobile.mp4`, width: 960, budget: 3 * 1024 * 1024 },
  ];
  const done = [];
  for (const v of variants) {
    const dest = path.join(out, v.file);
    // short GOP so scroll-scrubbing (seeking) stays smooth; raise CRF until under budget
    for (let crf = 23; crf <= 36; crf += 2) {
      execFileSync('ffmpeg', [
        '-v', 'error', '-y', '-i', input,
        '-an', '-vf', `scale='min(${v.width},iw)':-2,fps=30`,
        '-c:v', 'libx264', '-preset', 'slow', '-crf', String(crf),
        '-g', '10', '-keyint_min', '10', '-sc_threshold', '0',
        '-pix_fmt', 'yuv420p', '-movflags', '+faststart', dest,
      ]);
      if ((await stat(dest)).size <= v.budget) break;
    }
    done.push(v.file);
  }
  return done;
}
