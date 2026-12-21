// npm run render → mark.js, logo/, kit/, social/, banner.png and explore/, through headless Edge (or CHROME_PATH).
// SVGs are written straight from mark.js. PNGs are screenshots of the plain HTML pages in source/ and kit/.
import { mkdir, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { squircle } from './source/geometry.mjs'
import { shoot, evaluate } from './source/shoot.mjs'

await import('./source/build-mark.mjs')
const { MARK, LOCKUP, logoSvg } = await import(`./mark.js?${Date.now()}`)

const here = (p) => fileURLToPath(new URL(p, import.meta.url))
for (const d of ['logo', 'logo/android', 'kit', 'social']) await mkdir(here(d), { recursive: true })

// Mark and lockup in three tones
for (const tone of ['color', 'ink', 'white', 'night']) {
  await writeFile(here(`logo/mark-${tone}.svg`), logoSvg({ kind: 'mark', tone }))
  await writeFile(here(`logo/lockup-${tone}.svg`), logoSvg({ kind: 'lockup', tone }))
}

// Small cut (under 48 px) in the label tones, for the favicon and the 16 px checks.
for (const tone of ['color', 'night']) await writeFile(here(`logo/mark-${tone}-small.svg`), logoSvg({ kind: 'mark', tone, detail: 'small' }))

// v2 photo disc: bake logo/disc-photo.webp from logo/src/cd-silver.png (Codex imagegen), then embed it in the photo SVGs.
const baked = await evaluate('source/disc-photo.html')
await writeFile(here('logo/disc-photo.webp'), Buffer.from(baked.webp.split(',')[1], 'base64'))
const PHOTO = baked.webp
const photoSvg = (kind, tone) => logoSvg({ kind, tone, detail: 'photo', photo: PHOTO })
for (const [kind, tone, name] of [['mark', 'white', 'mark-photo'], ['mark', 'ink', 'mark-photo-ink'], ['lockup', 'white', 'lockup-photo-dark'], ['lockup', 'ink', 'lockup-photo-light']])
  await writeFile(here(`logo/${name}.svg`), photoSvg(kind, tone))

// App icon: the photo mark on a dark n = 5 squircle, monochrome canvas gradient with a soft top lift and a hairline edge light.
const tileDefs = (id) => `<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#232323"/><stop offset="1" stop-color="#0c0c0c"/></linearGradient><radialGradient id="${id}l" cx=".5" cy="0" r=".9"><stop offset="0" stop-color="#fff" stop-opacity=".07"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient><linearGradient id="${id}e" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".14"/><stop offset=".4" stop-color="#fff" stop-opacity="0"/></linearGradient></defs>`
const placed = (box, width, inner, kind = 'mark') => {
  const g = kind === 'lockup' ? LOCKUP : MARK, h = (width / g.w) * g.h
  return inner.replace('<svg ', `<svg x="${(box - width) / 2}" y="${(box - h) / 2}" width="${width}" height="${h}" `)
}
const tile = (bleed = false) => {
  const sq = squircle(1024)
  return bleed ? '<rect width="1024" height="1024" fill="url(#g)"/><rect width="1024" height="1024" fill="url(#gl)"/>' : `<path fill="url(#g)" d="${sq}"/><path fill="url(#gl)" d="${sq}"/><path fill="none" stroke="url(#ge)" stroke-width="3" d="${sq}" transform="translate(1.5 1.5) scale(.99707)"/>`
}
const icon = ({ bleed = false, width = 640, inner = photoSvg('mark', 'white') } = {}) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024">${tileDefs('g')}${tile(bleed)}${placed(1024, width, inner)}</svg>`
await writeFile(here('logo/app-icon.svg'), icon())
await writeFile(here('logo/apple-touch-icon.svg'), icon({ bleed: true }))
// Flat vector for small sizes: favicon and the themed Android layer.
// The favicon is hinted to a 16 px grid instead: 1 px brackets and stem on whole pixels, a 6 px disc with a 2 px hole,
// one colour, so it stays crisp at 16 and 32. Under 16 px tall the up/down label is noise, so it is left out here.
const px = (x, y, w, h) => `M${x} ${y}h${w}v${h}h-${w}Z`
const favMark = [px(2, 3, 1, 10), px(2, 3, 2, 1), px(2, 12, 2, 1), px(13, 3, 1, 10), px(12, 3, 2, 1), px(12, 12, 2, 1), px(5, 3, 1, 8)].join('')
await writeFile(here('logo/favicon.svg'), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16"><defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#262626"/><stop offset="1" stop-color="#0e0e0e"/></linearGradient></defs><rect width="16" height="16" rx="3.6" fill="url(#g)"/><path fill="#fff" shape-rendering="crispEdges" d="${favMark}"/><path fill="#fff" fill-rule="evenodd" d="M5 8a3 3 0 1 0 6 0a3 3 0 1 0-6 0ZM7 8a1 1 0 1 1 2 0a1 1 0 1 1-2 0Z"/></svg>`)

// Android adaptive icon, 108 dp layers. The mark stays inside the 66 dp safe circle. Foreground is the photo mark
// (SVG with the embedded texture here, and ic_launcher_foreground.png as the bitmap layer); monochrome stays flat.
await writeFile(here('logo/android/ic_launcher_foreground.svg'), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 108 108">${placed(108, 56, photoSvg('mark', 'white'))}</svg>`)
await writeFile(here('logo/android/ic_launcher_background.svg'), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 108 108"><defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#232323"/><stop offset="1" stop-color="#0c0c0c"/></linearGradient></defs><rect width="108" height="108" fill="url(#g)"/></svg>`)
await writeFile(here('logo/android/ic_launcher_monochrome.svg'), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 108 108">${placed(108, 50, logoSvg({ tone: 'white', detail: 'small' }))}</svg>`)
console.log('wrote logo/*.svg')

const only = process.argv[2] // npm run render -- logo|kit|social to do one group
const L = (src, out, w, h, pad, bg = '') => [`source/logo.html?src=${src}&pad=${pad}${bg ? `&bg=${bg}` : ''}`, out, w, h, 1, !bg]
const logoJobs = [
  ...['color', 'ink', 'white', 'night'].flatMap((t) => [L(`../logo/mark-${t}.svg`, `logo/mark-${t}.png`, 1024, 1024, 160), L(`../logo/lockup-${t}.svg`, `logo/lockup-${t}.png`, 2400, 720, 120)]),
  L('../logo/mark-photo.svg', 'logo/mark-photo.png', 2048, 2048, 240),
  L('../logo/mark-photo.svg', 'logo/mark-photo-512.png', 512, 512, 60),
  L('../logo/mark-photo-ink.svg', 'logo/mark-photo-ink.png', 2048, 2048, 240),
  L('../logo/lockup-photo-dark.svg', 'logo/lockup-photo-dark.png', 2400, 720, 120, '%23141414'),
  L('../logo/lockup-photo-light.svg', 'logo/lockup-photo-light.png', 2400, 720, 120, '%23ffffff'),
  L('../logo/app-icon.svg', 'logo/app-icon.png', 1024, 1024, 0),
  L('../logo/android/ic_launcher_foreground.svg', 'logo/android/ic_launcher_foreground.png', 432, 432, 0),
  ['source/splash.html', 'logo/splash.png', 1080, 1920, 1],
  L('../logo/favicon.svg', 'logo/favicon-32.png', 32, 32, 0),
  L('../logo/favicon.svg', 'logo/favicon-16.png', 16, 16, 0),
  L('../logo/mark-color-small.svg', 'logo/src/mark-color-16.png', 20, 16, 0),
  L('../logo/mark-night-small.svg', 'logo/src/mark-night-16.png', 20, 16, 0),
  L('../logo/apple-touch-icon.svg', 'logo/apple-touch-icon-180.png', 180, 180, 0),
  L('../logo/app-icon.svg', 'logo/icon-192.png', 192, 192, 0),
  L('../logo/app-icon.svg', 'logo/icon-512.png', 512, 512, 0),
]
logoJobs.push(['explore/mark-v2.html', 'explore/mark-v2.png', 2560, 1440, 1])
const boards = ['logo', 'colour', 'type', 'usage', 'applications']
const kitJobs = boards.map((b, i) => [`kit/kit.html?s=${i + 1}`, `kit/0${i + 1}-${b}.png`, 1920, 1080, 1])
const socialJobs = [
  ['source/social.html?k=og', 'social/og.png', 1200, 630, 1],
  ...['png', 'jpg', 'webp'].map((x) => ['source/social.html?k=wide', `social/og-16x9.${x}`, 1200, 675, 1]),
  ['source/social.html?k=banner', 'banner.png', 1500, 500, 2],
]
const groups = { logo: logoJobs, kit: kitJobs, social: socialJobs }
await shoot(only ? groups[only] : [...logoJobs, ...kitJobs, ...socialJobs])
