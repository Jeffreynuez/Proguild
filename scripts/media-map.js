/* Local copies of the pictures and videos that used to load from Cloudinary
   cloud dlgc3fj6w (the shared JRD Animation client account).

   Since December 2026 that account's free plan was nearly used up, so every
   JRD site serves its media from its own repo on Vercel. The data files keep
   their CDN: ids (or full res.cloudinary.com URLs) and the build still works
   out each Cloudinary URL; on the way out, build.js passes every page through
   localize(), which swaps each such URL for the copy listed in
   data/media.json. scripts/media.js makes those copies (npm run media). The
   originals stay on Cloudinary as a backup.

   A URL with no copy yet keeps loading from Cloudinary and is listed at the
   end of the build, so a new CMS picture still shows until the next
   npm run media. MEDIA_REMOTE=1 turns the swap off and MEDIA_LIST=<file>
   writes every URL the build used (media.js runs the build that way). */
'use strict';
const fs = require('fs');
const path = require('path');

const SITE = 'https://proguildfm.com';   // for share tags (og:image and the like), which need a full URL
const ROOT = path.join(__dirname, '..');
const RE = /https:\/\/res\.cloudinary\.com\/dlgc3fj6w\/(?:image|video)\/upload\/[^"'\s)<>\\|]*/g;
const USED = new Set();
const MISSING = new Set();
let MAP = null;

function map() {
  if (MAP) return MAP;
  if (process.env.MEDIA_REMOTE) return (MAP = {});
  try { MAP = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'media.json'), 'utf8')); }
  catch (e) { MAP = {}; }
  return MAP;
}

function localize(text) {
  const M = map();
  return blobPass(String(text).replace(RE, (m, at, whole) => {
    const cut = m.indexOf('::');                  // spotlight lists write url::caption
    const u = cut < 0 ? m : m.slice(0, cut), rest = cut < 0 ? '' : m.slice(cut);
    if (/\/upload\/$/.test(u)) return m;
    USED.add(u);
    if (!M[u]) { MISSING.add(u); return m; }
    const before = whole.slice(Math.max(0, at - 12), at);
    return (/content="$/.test(before) ? SITE : '') + M[u] + rest;
  }));
}

/* ---- pictures uploaded through the CMS since December 2026 ----
   The CMS now stores new uploads in the shared Vercel Blob store (up to
   2600px wide) and saves their full https URL in data/*.json. On the way
   out they go through Vercel's image resizer, /_vercel/image (allowed for
   that store under "images" in vercel.json): an <img> gets a srcset, so a
   phone loads a phone-sized copy, and anything else (a CSS background, a
   video poster, a data attribute) gets a 1920px copy. Share tags
   (content="...") and structured data keep the plain https URL; SVG, GIF
   and video go as they are. A focal point (#fp=x,y from the CMS) never
   reaches a URL. Every width used here must be in vercel.json images.sizes. */
const BLOB_HOST = 'ra5ch0upojqt8dbh.public.blob.vercel-storage.com';
const BLOB_RE = /https:\/\/ra5ch0upojqt8dbh\.public\.blob\.vercel-storage\.com\/[^"'\s)<>\\|,#:&]+(?:#fp=[\d.]+,[\d.]+)?/g;
const BLOB_SET = [640, 828, 1080, 1280, 1600, 1920, 2560];
const noFp = u => u.replace(/#fp=[\d.]+,[\d.]+$/, '');
const raster = u => !/\.(svg|gif|mp4|webm|mov)$/i.test(u);
const resized = (u, w) => '/_vercel/image?url=' + encodeURIComponent(u) + '&w=' + w + '&q=75';
function blobPass(text) {
  if (text.indexOf(BLOB_HOST) < 0) return text;
  /* structured data keeps full URLs */
  return text.split(/(<script type="application\/ld\+json">[\s\S]*?<\/script>)/).map((part, i) => {
    if (i % 2) return part.replace(BLOB_RE, noFp);
    part = part.replace(/<img\b[^>]*>/gi, tag => {
      if (/\ssrcset\s*=/i.test(tag)) return tag;
      const m = tag.match(/\ssrc\s*=\s*(["'])(https:\/\/ra5ch0upojqt8dbh\.public\.blob\.vercel-storage\.com\/[^"']+)\1/i);
      if (!m) return tag;
      const u = noFp(m[2]);
      if (!raster(u)) return tag;
      const set = BLOB_SET.map(w => resized(u, w) + ' ' + w + 'w').join(', ');
      return tag.replace(m[0], ' src="' + resized(u, 1280) + '" srcset="' + set + '"' + (/\ssizes\s*=/i.test(tag) ? '' : ' sizes="100vw"'));
    });
    /* a preloaded picture asks for the same copy its <img> will pick */
    part = part.replace(/<link\b[^>]*>/gi, tag => {
      if (!/\srel=["']?preload/i.test(tag) || !/\sas=["']?image/i.test(tag) || /\simagesrcset\s*=/i.test(tag)) return tag;
      const m = tag.match(/\shref\s*=\s*(["'])(https:\/\/ra5ch0upojqt8dbh\.public\.blob\.vercel-storage\.com\/[^"']+)\1/i);
      if (!m) return tag;
      const u = noFp(m[2]);
      if (!raster(u)) return tag;
      const set = BLOB_SET.map(w => resized(u, w) + ' ' + w + 'w').join(', ');
      return tag.replace(m[0], ' href="' + resized(u, 1280) + '" imagesrcset="' + set + '" imagesizes="100vw"');
    });
    return part.replace(BLOB_RE, (m, at, whole) => {
      const u = noFp(m);
      if (!raster(u) || /content=["']$/.test(whole.slice(Math.max(0, at - 9), at))) return u;
      return resized(u, 1920);
    });
  }).join('');
}

function report() {
  if (process.env.MEDIA_LIST) fs.writeFileSync(process.env.MEDIA_LIST, JSON.stringify([...USED].sort(), null, 1));
  if (MISSING.size && !process.env.MEDIA_REMOTE) {
    console.warn('\nmedia: ' + MISSING.size + ' file(s) still load from Cloudinary (run npm run media to copy them here):');
    [...MISSING].sort().forEach(u => console.warn('  ' + u));
  }
}

module.exports = { localize, report };
