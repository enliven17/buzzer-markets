// node explore/explore.mjs → explore/directions.html + directions.png, the four mark directions side by side.
import { writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { setLine, boxFor, labelHalves, circle, INTER, BOX } from '../source/geometry.mjs'
import { shoot } from '../source/shoot.mjs'

const UP = '#178f51', DOWN = '#f34d4d'
const svg = (vb, inner, h) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb.join(' ')}" height="${h}">${inner}</svg>`
const g = (ch, x) => INTER.charToGlyph(ch).getPath(x, 0, 2048).toPathData(1)
const word = (t, x0) => { let x = x0, d = ''; for (const c of t) { d += g(c, x); x += INTER.charToGlyph(c).advanceWidth - 64 } return { d, end: x } }

// A. Disc b: the bowl of the b is a record with a spindle hole, inside the brackets.
const A = {
  name: 'A  Disc b', note: 'The bowl of the b is a record. The counter becomes the spindle hole. Collapses exactly like the app header, [buzzer] to [b].',
  mark: (fg, col, h) => { const l = setLine('[b]'); const hv = labelHalves(l.discX); return svg(boxFor(l), `<path fill="${fg}" d="${l.d}"/>${col ? `<path fill="${UP}" d="${hv.a}"/><path fill="${DOWN}" d="${hv.b}"/>` : ''}`, h) },
  lockup: (fg, h) => { const l = setLine('[buzzer]'); const hv = labelHalves(l.discX); return svg(boxFor(l), `<path fill="${fg}" d="${l.d}"/><path fill="${UP}" d="${hv.a}"/><path fill="${DOWN}" d="${hv.b}"/>`, h) },
}

// B. Bracketed record: a whole disc held by the brackets, the b is gone.
const recB = (fg, col) => {
  const cx = 755 - 64 + 660, cy = -651, R = 660
  const d = `${g('[', 0)}${circle(cx, cy, R)}${circle(cx, cy, R * 0.47, false)}${circle(cx, cy, R * 0.4)}${circle(cx, cy, R * 0.13, false)}${g(']', cx + R + 40)}`
  return { d, w: cx + R + 40 + 544, cx, cy, R }
}
const B = {
  name: 'B  Bracketed record', note: 'A full record held in brackets. Clear disc story, but the b is lost and [ o ] reads as a radio button.',
  mark: (fg, col, h) => { const r = recB(fg, col); return svg([211, BOX.top, r.w - 211, BOX.bottom - BOX.top], `<path fill="${fg}" d="${r.d}"/>${col ? `<circle cx="${r.cx}" cy="${r.cy}" r="${r.R * 0.13}" fill="none" stroke="${UP}" stroke-width="40"/>` : ''}`, h) },
  lockup: (fg, h) => { const r = recB(fg); const w = word('buzzer', r.w + 120); return svg([211, BOX.top, w.end - 211, BOX.bottom - BOX.top], `<path fill="${fg}" d="${r.d}${w.d}"/>`, h) },
}

// C. Groove b: a record whose groove draws a b around the spindle hole.
const grooveC = (fg, bg, id) => {
  const R = 1000, a = 430, gw = 80
  return `<mask id="${id}"><circle r="${R}" fill="#fff"/><circle r="${a}" fill="none" stroke="#000" stroke-width="${gw}"/><rect x="${-a - gw / 2}" y="${-R - 10}" width="${gw}" height="${R + 10}" fill="#000"/><circle r="140" fill="#000"/></mask><circle r="${R}" fill="${fg}" mask="url(#${id})"/>`
}
let n = 0
const C = {
  name: 'C  Groove b', note: 'The groove of the record draws a b, the hole is its counter. Clever, but the b only appears above 48 px and needs a mask.',
  mark: (fg, col, h) => svg([-1000, -1000, 2000, 2000], grooveC(fg, null, 'c' + n++), h),
  lockup: (fg, h) => { const w = word('buzzer', 1150); return svg([-1000, -1000, w.end + 1000, 2000], `${grooveC(fg, null, 'c' + n++)}<path fill="${fg}" transform="translate(0 480)" d="${w.d}"/>`, h) },
}

// D. Orbit: the brackets bend into arcs around a spinning disc.
const orbitD = (fg, col) => {
  const arc = (a0, a1, r) => { const p = (a) => [r * Math.cos(a * Math.PI / 180), r * Math.sin(a * Math.PI / 180)]; const [x0, y0] = p(a0), [x1, y1] = p(a1); return `M${x0} ${y0}A${r} ${r} 0 0 1 ${x1} ${y1}` }
  return `<path d="${arc(130, 230, 880)}${arc(-50, 50, 880)}" fill="none" stroke="${fg}" stroke-width="170"/><path fill="${fg}" fill-rule="evenodd" d="${circle(0, 0, 560)}${circle(0, 0, 90, false)}"/>${col ? `<circle r="250" fill="none" stroke="${UP}" stroke-width="60"/>` : ''}`
}
const D = {
  name: 'D  Orbit', note: 'Brackets bent into arcs around the disc, like motion lines on a turning record. Loses the [ ] voice of the product.',
  mark: (fg, col, h) => svg([-1000, -1000, 2000, 2000], orbitD(fg, col), h),
  lockup: (fg, h) => { const w = word('buzzer', 1150); return svg([-1000, -1000, w.end + 1000, 2000], `${orbitD(fg)}<path fill="${fg}" transform="translate(0 480)" d="${w.d}"/>`, h) },
}

const col = (d) => `
<section>
  <h2>${d.name}</h2>
  <div class="hero">${d.mark('#191919', true, 210)}</div>
  <div class="row">
    <div class="dark">${d.mark('#fff', true, 96)}</div>
    <div class="sizes">${d.mark('#191919', false, 48)}${d.mark('#191919', false, 32)}${d.mark('#191919', false, 16)}</div>
  </div>
  <div class="lock">${d.lockup('#191919', 64)}</div>
  <p>${d.note}</p>
</section>`

const html = `<!doctype html><html><head><meta charset="utf-8"><title>[buzzer] mark directions</title><style>
@font-face{font-family:Inter;src:url(../node_modules/@fontsource/inter/files/inter-latin-400-normal.woff2);font-weight:400}
@font-face{font-family:Inter;src:url(../node_modules/@fontsource/inter/files/inter-latin-500-normal.woff2);font-weight:500}
@font-face{font-family:Plex;src:url(../node_modules/@fontsource/ibm-plex-mono/files/ibm-plex-mono-latin-400-normal.woff2)}
*{box-sizing:border-box;margin:0}body{width:1920px;height:1200px;background:#fff;font-family:Inter;color:#191919;padding:72px 64px;font-feature-settings:"cv11","ss01"}
header{display:flex;justify-content:space-between;align-items:baseline;margin-bottom:40px}h1{font-size:56px;font-weight:500;letter-spacing:-2.4px}header span{font:400 15px Plex;color:#6e6e6e}
.grid{display:grid;grid-template-columns:repeat(4,1fr);gap:16px}
section{background:hsla(0,0%,10%,.05);border-radius:32px;padding:28px;display:flex;flex-direction:column;gap:16px;height:960px}
h2{font-size:20px;font-weight:500;letter-spacing:-.43px}
.hero{background:#fff;border-radius:24px;height:340px;display:grid;place-items:center}
.row{display:grid;grid-template-columns:1fr 1fr;gap:16px}.dark{background:#191919;border-radius:24px;height:180px;display:grid;place-items:center}
.sizes{background:#fff;border-radius:24px;height:180px;display:flex;align-items:center;justify-content:center;gap:24px}
.lock{background:#fff;border-radius:24px;height:160px;display:grid;place-items:center}
p{font-size:17px;line-height:23px;letter-spacing:-.43px;color:#6e6e6e}
section.pick{outline:2px solid #191919;outline-offset:-2px}
</style></head><body>
<header><h1>Mark directions</h1><span>[buzzer] brand / explore</span></header>
<div class="grid">${[A, B, C, D].map(col).join('')}</div>
</body></html>`

const here = (p) => fileURLToPath(new URL(p, import.meta.url))
await writeFile(here('directions.html'), html.replace('<section>\n  <h2>A', '<section class="pick">\n  <h2>A'))
await shoot([['explore/directions.html', 'explore/directions.png', 1920, 1200, 1]])
