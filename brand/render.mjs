// npm run render → mark.js, logo/, kit/, social/, banner.png and explore/, through headless Edge (or CHROME_PATH).
// SVGs are written straight from mark.js. PNGs are screenshots of the plain HTML pages in source/ and kit/.
import { mkdir, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { squircle } from './source/geometry.mjs'
import { shoot } from './source/shoot.mjs'

await import('./source/build-mark.mjs')
const { MARK, COLORS, logoSvg } = await import(`./mark.js?${Date.now()}`)

const here = (p) => fileURLToPath(new URL(p, import.meta.url))
for (const d of ['logo', 'logo/android', 'kit', 'social']) await mkdir(here(d), { recursive: true })

// Mark and lockup in three tones
for (const tone of ['color', 'ink', 'white']) {
  await writeFile(here(`logo/mark-${tone}.svg`), logoSvg({ kind: 'mark', tone }))
  await writeFile(here(`logo/lockup-${tone}.svg`), logoSvg({ kind: 'lockup', tone }))
}

// App icon: the primary pill gradient on a superellipse tile, the white mark with the up/down label.
const grad = (id) => `<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${COLORS.pillTop}"/><stop offset="1" stop-color="${COLORS.pillBottom}"/></linearGradient></defs>`
const placed = (box, width, detail = 'full', tone = 'night') => {
  const h = (width / MARK.w) * MARK.h
  const inner = logoSvg({ tone, detail }).replace('<svg ', `<svg x="${(box - width) / 2}" y="${(box - h) / 2}" width="${width}" height="${h}" `)
  return inner
}
const icon = ({ detail = 'full', bleed = false, width = 584 } = {}) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024">${grad('g')}${bleed ? '<rect width="1024" height="1024" fill="url(#g)"/>' : `<path fill="url(#g)" d="${squircle(1024)}"/>`}${placed(1024, width, detail)}</svg>`
await writeFile(here('logo/app-icon.svg'), icon())
await writeFile(here('logo/favicon.svg'), icon({ detail: 'small', width: 800 }))
await writeFile(here('logo/apple-touch-icon.svg'), icon({ bleed: true }))

// Android adaptive icon, 108 dp layers. The mark stays inside the 66 dp safe circle (corner radius 31.6 dp).
await writeFile(here('logo/android/ic_launcher_foreground.svg'), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 108 108">${placed(108, 50)}</svg>`)
await writeFile(here('logo/android/ic_launcher_background.svg'), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 108 108">${grad('g')}<rect width="108" height="108" fill="url(#g)"/></svg>`)
await writeFile(here('logo/android/ic_launcher_monochrome.svg'), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 108 108">${placed(108, 50, 'small', 'white')}</svg>`)
console.log('wrote logo/*.svg')

const only = process.argv[2] // npm run render -- logo|kit|social to do one group
const L = (src, out, w, h, pad, bg = '') => [`source/logo.html?src=${src}&pad=${pad}${bg ? `&bg=${bg}` : ''}`, out, w, h, 1, !bg]
const logoJobs = [
  ...['color', 'ink', 'white'].flatMap((t) => [L(`../logo/mark-${t}.svg`, `logo/mark-${t}.png`, 1024, 1024, 160), L(`../logo/lockup-${t}.svg`, `logo/lockup-${t}.png`, 2400, 720, 120)]),
  L('../logo/app-icon.svg', 'logo/app-icon.png', 1024, 1024, 0),
  L('../logo/favicon.svg', 'logo/favicon-32.png', 32, 32, 0),
  L('../logo/apple-touch-icon.svg', 'logo/apple-touch-icon-180.png', 180, 180, 0),
  L('../logo/app-icon.svg', 'logo/icon-192.png', 192, 192, 0),
  L('../logo/app-icon.svg', 'logo/icon-512.png', 512, 512, 0),
]
const boards = ['logo', 'colour', 'type', 'usage', 'applications']
const kitJobs = boards.map((b, i) => [`kit/kit.html?s=${i + 1}`, `kit/0${i + 1}-${b}.png`, 1920, 1080, 1])
const socialJobs = [
  ['source/social.html?k=og', 'social/og.png', 1200, 630, 1],
  ...['png', 'jpg', 'webp'].map((x) => ['source/social.html?k=wide', `social/og-16x9.${x}`, 1200, 675, 1]),
  ['source/social.html?k=banner', 'banner.png', 1500, 500, 2],
]
const groups = { logo: logoJobs, kit: kitJobs, social: socialJobs }
await shoot(only ? groups[only] : [...logoJobs, ...kitJobs, ...socialJobs])
