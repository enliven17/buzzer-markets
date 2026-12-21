// Builds every Buzzer mark from Inter 500 outlines (opentype.js) plus the hand-drawn disc b.
// Units are Inter font units (2048 per em), y down, baseline at y = 0. Output is plain path data.
import opentype from 'opentype.js'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const fontFile = (w) => fileURLToPath(new URL(`../node_modules/@fontsource/inter/files/inter-latin-${w}-normal.woff`, import.meta.url))
const load = (w) => {
  const b = readFileSync(fontFile(w))
  return opentype.parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength))
}
export const INTER = load(500)

const r1 = (n) => Math.round(n * 10) / 10
const fmt = (d) => d.replace(/-?\d+\.?\d*(e-?\d+)?/g, (n) => String(r1(Number(n))))

// Circle as two arcs. cw = clockwise on screen (y down), so nonzero fill can punch holes with ccw.
export const circle = (cx, cy, r, cw = true) => {
  const s = cw ? 1 : 0
  return `M${r1(cx - r)} ${r1(cy)}A${r1(r)} ${r1(r)} 0 1 ${s} ${r1(cx + r)} ${r1(cy)}A${r1(r)} ${r1(r)} 0 1 ${s} ${r1(cx - r)} ${r1(cy)}Z`
}
const rect = (x1, y1, x2, y2) => `M${r1(x1)} ${r1(y1)}H${r1(x2)}V${r1(y2)}H${r1(x1)}Z` // clockwise

// Inter b metrics: stem 148..368, x-height 1118, ascender 1490. The bowl becomes a record.
export const DISC_B = (() => {
  const r = 569, cy = -559, stemL = 148, stemW = 220
  const cx = stemL + r
  // glint: the one specular wedge of the v2 vector disc, an annular sector on the data surface (degrees, screen y down).
  return { r, cx, cy, stemL, stemW, hole: 0.13 * r, holeSmall: 0.2 * r, label: 0.4 * r, groove: 0.05 * r, glint: { r0: 0.52 * r, r1: 0.93 * r, at: -58, span: 34 }, advance: Math.round(cx + r + 96) }
})()

/** The disc b, x offset ox. detail: 'full' keeps the label groove, 'small' drops it for 16 to 48 px.
 * open: leave the label area empty (for the colour versions, so no ink sits under the coloured label). */
export const discB = (ox = 0, detail = 'full', open = false) => {
  const { r, cx, cy, stemL, stemW, label, groove } = DISC_B
  const hole = detail === 'small' ? DISC_B.holeSmall : DISC_B.hole
  const stem = rect(ox + stemL, -1490, ox + stemL + stemW, 0)
  if (detail === 'photo') return stem // the photo disc is an image laid over the stem
  const parts = [stem, circle(ox + cx, cy, r)]
  const gap = detail === 'full' ? groove : 0
  if (open) parts.push(circle(ox + cx, cy, label + gap, false))
  else {
    if (gap) parts.push(circle(ox + cx, cy, label + gap, false), circle(ox + cx, cy, label))
    parts.push(circle(ox + cx, cy, hole, false))
  }
  return parts.join('')
}

/** The two halves of the record label (colour version), split on the 135 degree diagonal like the app disc:
 * a = top-left (home), b = bottom-right (away). Each half is a semicircle band between the label and the hole. */
export const labelHalves = (ox = 0, detail = 'full') => {
  const { cx, cy, label: L } = DISC_B
  const h = detail === 'small' ? DISC_B.holeSmall : DISC_B.hole
  const x = ox + cx, k = Math.SQRT1_2
  const bl = (r) => `${r1(x - r * k)} ${r1(cy + r * k)}`, tr = (r) => `${r1(x + r * k)} ${r1(cy - r * k)}`
  const half = (from, to) => `M${from(L)}A${r1(L)} ${r1(L)} 0 0 1 ${to(L)}L${to(h)}A${r1(h)} ${r1(h)} 0 0 0 ${from(h)}Z`
  return { a: half(bl, tr), b: half(tr, bl) }
}

/** v2 CD hints for the colour versions: the clear hub as a ring filling the label groove, and one specular wedge. */
export const cdHints = (ox = 0) => {
  const { cx, cy, label, groove, glint: g } = DISC_B
  const x = ox + cx, p = (r, a) => `${r1(x + r * Math.cos((a * Math.PI) / 180))} ${r1(cy + r * Math.sin((a * Math.PI) / 180))}`
  const a0 = g.at - g.span / 2, a1 = g.at + g.span / 2
  const glint = `M${p(g.r0, a0)}L${p(g.r1, a0)}A${r1(g.r1)} ${r1(g.r1)} 0 0 1 ${p(g.r1, a1)}L${p(g.r0, a1)}A${r1(g.r0)} ${r1(g.r0)} 0 0 0 ${p(g.r0, a0)}Z`
  // the hub runs under the label too, so no background seam shows between label and ring
  return { hub: circle(x, cy, label + groove) + circle(x, cy, DISC_B.hole, false), glint }
}

const glyph = (ch, x) => fmt(INTER.charToGlyph(ch).getPath(x, 0, 2048).toPathData(1))
const TRACK = -64 // about -0.03 em, the app's large-title tracking scaled for display sizes

/** Lay out text with Inter advances, kerning and logo tracking. `b` is swapped for the disc b. */
export const setLine = (text, { disc = true, detail = 'full', open = false } = {}) => {
  let x = 0, d = '', discX = null, prev = null
  for (const ch of text) {
    if (prev) x += INTER.getKerningValue(INTER.charToGlyph(prev), INTER.charToGlyph(ch))
    if (ch === 'b' && disc) { d += discB(x, detail, open); discX = x; x += DISC_B.advance }
    else { d += glyph(ch, x); x += INTER.charToGlyph(ch).advanceWidth }
    x += TRACK; prev = ch
  }
  return { d, width: x - TRACK, discX }
}

// Vertical extent of the bracket glyph, which is the tallest thing in every lockup.
const BR = INTER.charToGlyph('[').getBoundingBox()
export const BOX = { top: -BR.y2, bottom: -BR.y1, left: BR.x1 } // -1581 .. 279

/** Tight viewBox around a set line, with the bracket's own side bearing trimmed on both ends. */
export const boxFor = (line, pad = 0) => {
  const L = BOX.left, R = line.width - (755 - 544) // ] glyph right edge
  return [L - pad, BOX.top - pad, R - L + 2 * pad, BOX.bottom - BOX.top + 2 * pad].map(r1)
}

/** Superellipse squircle (n = 5) as a closed path, the app icon tile. */
export const squircle = (size, n = 5, steps = 96) => {
  const a = size / 2, pts = []
  for (let i = 0; i < steps; i++) {
    const t = (i / steps) * Math.PI * 2, c = Math.cos(t), s = Math.sin(t)
    pts.push([a + a * Math.sign(c) * Math.abs(c) ** (2 / n), a + a * Math.sign(s) * Math.abs(s) ** (2 / n)])
  }
  return 'M' + pts.map(([x, y]) => `${r1(x)} ${r1(y)}`).join('L') + 'Z'
}

/** Move and scale absolute path data (M L H V Q C A Z, as written above and by opentype.js). */
export const place = (d, dx, dy, s, dp = 2) => {
  const q = 10 ** dp, n = (v) => String(Math.round(v * q) / q)
  const X = (v) => n((v + dx) * s), Y = (v) => n((v + dy) * s)
  return d.replace(/([MLHVQCAZ])([^MLHVQCAZ]*)/g, (_, c, args) => {
    const v = (args.match(/-?\d*\.?\d+(?:e-?\d+)?/g) || []).map(Number)
    const out = []
    if (c === 'H') v.forEach((a) => out.push(X(a)))
    else if (c === 'V') v.forEach((a) => out.push(Y(a)))
    else if (c === 'A') for (let i = 0; i < v.length; i += 7) out.push(n(v[i] * s), n(v[i + 1] * s), v[i + 2], v[i + 3], v[i + 4], X(v[i + 5]), Y(v[i + 6]))
    else for (let i = 0; i < v.length; i += 2) out.push(X(v[i]), Y(v[i + 1]))
    return c + out.join(' ')
  }).replace(/ -/g, '-')
}
