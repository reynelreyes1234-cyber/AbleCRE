#!/usr/bin/env node
/**
 * Builds preview/blade-preview.html: the whole site in ONE self-contained file
 * (CSS, JS, images and both hero videos inlined), so it opens anywhere without a server.
 * Run with `npm run build-preview`.
 */
import fs from 'node:fs';

const d = 'dist/';
const mime = { webp: 'image/webp', jpg: 'image/jpeg', svg: 'image/svg+xml', mp4: 'video/mp4' };
const uri = (f) => `data:${mime[f.split('.').pop()]};base64,` + fs.readFileSync('public/media/' + f).toString('base64');
const inlineMedia = (s) =>
  s.replace(/\/media\/([\w.-]+\.(webp|jpg|svg|mp4))/g, (m, f) => (fs.existsSync('public/media/' + f) ? uri(f) : m));

let html = fs.readFileSync(d + 'index.html', 'utf8');
html = html.replace(/<link rel="stylesheet"[^>]*href="(\/assets\/[^"]+\.css)"[^>]*>/, (m, h) => '<style>' + inlineMedia(fs.readFileSync(d + h.slice(1), 'utf8')) + '</style>');
html = html.replace(/<script type="module"[^>]*src="(\/assets\/[^"]+\.js)"[^>]*><\/script>/, (m, h) => {
  const js = fs.readFileSync(d + h.slice(1), 'utf8');
  if (js.includes('</script')) throw new Error('inline script would break');
  return '<script type="module">' + inlineMedia(js) + '</script>';
});
html = html.replace(/<link rel="icon"[^>]*>/, `<link rel="icon" href="data:image/svg+xml;base64,${fs.readFileSync('public/favicon.svg').toString('base64')}" />`);
html = html.replace(/<link rel="preload" as="image"[^>]*>/, '');
html = html.replace(/<meta property="og:image"[^>]*>/, '');
html = inlineMedia(html);

fs.mkdirSync('preview', { recursive: true });
fs.writeFileSync('preview/blade-preview.html', html);
console.log(`preview/blade-preview.html  ${(html.length / 1048576).toFixed(1)} MB`);
