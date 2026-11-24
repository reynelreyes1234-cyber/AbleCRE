#!/usr/bin/env node
/**
 * Compresses the aerial drone video for the hero.
 *
 *   npm run encode-video -- path/to/drone.mov
 *
 * Writes to public/media:
 *   hero-walkthrough.mp4          1920px wide, H.264, no audio, < 8 MB, short GOP so scroll-scrubbing stays smooth
 *   hero-walkthrough-mobile.mp4   960px wide, < 3 MB (plays on a slow loop on phones)
 * Requires ffmpeg (brew install ffmpeg / apt install ffmpeg).
 */
import { execFileSync } from 'node:child_process';
import { statSync, existsSync } from 'node:fs';
import path from 'node:path';

const input = process.argv[2];
if (!input || !existsSync(input)) {
  console.error('Usage: npm run encode-video -- path/to/drone-video.mp4');
  process.exit(1);
}
const out = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..', 'public', 'media');
const variants = [
  { file: 'hero-walkthrough.mp4', width: 1920, budget: 7.8 * 1024 * 1024 },
  { file: 'hero-walkthrough-mobile.mp4', width: 960, budget: 3 * 1024 * 1024 },
];
for (const v of variants) {
  const dest = path.join(out, v.file);
  for (let crf = 23; crf <= 37; crf += 2) {
    execFileSync('ffmpeg', [
      '-v', 'error', '-y', '-i', input, '-an',
      '-vf', `scale='min(${v.width},iw)':-2,fps=30`,
      '-c:v', 'libx264', '-preset', 'slow', '-crf', String(crf),
      '-g', '10', '-keyint_min', '10', '-sc_threshold', '0',
      '-pix_fmt', 'yuv420p', '-movflags', '+faststart', dest,
    ]);
    const size = statSync(dest).size;
    if (size <= v.budget || crf >= 37) {
      console.log(`✓ ${v.file}  ${(size / 1048576).toFixed(1)} MB  (crf ${crf})`);
      break;
    }
  }
}
