# Proguild Facility Management — website (CMS-managed)

Static site rendered from `data/*.json` by `scripts/build.js`, editable through the
shared JRD CMS at https://jrd-online-portfolio.vercel.app/admin.

- `data/pages.json` `team.json` `privacy.json` — content
- `data/theme.json` — design tokens → compiled to `assets/css/theme.css`
- `data/_schema.json` — describes editable sections/fields for the CMS
- `scripts/build.js` — renders data → `index.html`, `our-team.html`, `privacy-policy.html`; stamps `data-edit` for the visual editor
- `scripts/map.svg` — the coverage-map SVG (states colored at runtime from the editable COVERAGE config)
- `assets/js/main.js` — behaviors + the `?edit=1` visual-editor bridge

Build: `npm run build`. Deploy: Vercel builds on push (`vercel.json`). Images: originals on Cloudinary `dlgc3fj6w` (folder `proguild/`).

Since December 2026 these pictures are served from this repo (`assets/media/`, on Vercel), not from Cloudinary: the shared Cloudinary free plan was nearly used up. `scripts/media-map.js` swaps each Cloudinary URL in a built page for the copy listed in `data/media.json`; `npm run media` (`scripts/media.js`, needs sharp) makes the copies from the originals, which stay on Cloudinary as a backup. Pictures uploaded through the CMS since then go to the shared Vercel Blob store instead (store `jrd-cms-media`, this site's folder) and need no extra step: the data files hold their https URL and the build sends them through Vercel's image resizer (`/_vercel/image`, set up under `images` in `vercel.json`), with a srcset so phones get phone-sized copies (see the end of `scripts/media-map.js`). A Cloudinary picture picked from the CMS library's Older tab is the exception: run `npm run media`, then `npm run build`, and commit `assets/media/` and `data/media.json`; until then the build lists it and it still loads from Cloudinary.

Built by Jeffrey De La Nuez with Claude.
