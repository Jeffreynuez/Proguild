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
  return String(text).replace(RE, (m, at, whole) => {
    const cut = m.indexOf('::');                  // spotlight lists write url::caption
    const u = cut < 0 ? m : m.slice(0, cut), rest = cut < 0 ? '' : m.slice(cut);
    if (/\/upload\/$/.test(u)) return m;
    USED.add(u);
    if (!M[u]) { MISSING.add(u); return m; }
    const before = whole.slice(Math.max(0, at - 12), at);
    return (/content="$/.test(before) ? SITE : '') + M[u] + rest;
  });
}

function report() {
  if (process.env.MEDIA_LIST) fs.writeFileSync(process.env.MEDIA_LIST, JSON.stringify([...USED].sort(), null, 1));
  if (MISSING.size && !process.env.MEDIA_REMOTE) {
    console.warn('\nmedia: ' + MISSING.size + ' file(s) still load from Cloudinary (run npm run media to copy them here):');
    [...MISSING].sort().forEach(u => console.warn('  ' + u));
  }
}

module.exports = { localize, report };
