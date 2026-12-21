// Browser pieces shared by kit/kit.html and source/social.html. NBA mock games; crests are ESPN team logos in kit/src/teams.
import { logoSvg, LOCKUP } from '../mark.js'

export const logo = (kind, tone, height, detail) => logoSvg({ kind, tone, height, detail })
/** The photo mark as an <img>, white brackets on dark or ink on light. */
export const photoMark = (height, light = false) => `<img src="/logo/mark-photo${light ? '-ink' : ''}.svg" height="${height}" style="display:block">`
export const photoLockup = (height, light = false) => `<img src="/logo/lockup-photo-${light ? 'light' : 'dark'}.svg" height="${height}" style="display:block">`

const T = (abbr, logo, tex) => ({ abbr, logo: `/kit/src/teams/${logo}.png`, tex })
export const TEAMS = { LAL: T('LAL', 'lal', 'lal'), BOS: T('BOS', 'bos', 'bos'), GSW: T('GSW', 'gsw', 'gsw'), DEN: T('DEN', 'den', 'den'), NYK: T('NYK', 'ny', 'nyk'), MIA: T('MIA', 'mia', 'mia'), DAL: T('DAL', 'dal', 'dal'), PHX: T('PHX', 'phx', 'phx') }
const g = (home, away, q, p, d, clock, vol) => ({ home: TEAMS[home], away: TEAMS[away], q, p, d, clock, vol })
export const GAMES = {
  lal: g('LAL', 'BOS', 'Lakers beat the Celtics?', 64, +3.1, 'Q3 4:12', '$1.2M vol'),
  gsw: g('GSW', 'DEN', 'Warriors hold the lead?', 58, -2.4, 'Q2 7:40', '$840K vol'),
  nyk: g('NYK', 'MIA', 'Knicks win in Miami?', 41, +6.8, 'Q4 2:08', '$2.4M vol'),
  dal: g('DAL', 'PHX', 'Mavericks top the Suns?', 52, +1.2, 'Q1 9:15', '$310K vol'),
  den: g('DEN', 'LAL', 'Nuggets win at home?', 47, -1.6, 'Q3 1:02', '$620K vol'),
  bos: g('BOS', 'NYK', 'Celtics cover the spread?', 55, +2.2, 'Q2 3:30', '$1.0M vol'),
  mia: g('MIA', 'GSW', 'Heat win the fourth?', 38, -3.4, 'Q4 6:51', '$450K vol'),
  phx: g('PHX', 'DAL', 'Suns score 120?', 61, +4.0, 'Q3 8:20', '$730K vol'),
}

let n = 0
/** The app disc: photo, printed hub ring (matchup over the top, [buzzer] at the bottom), crests at 9 and 3. rot in degrees. */
export const disc = (game, size, rot = 0, { crests = true } = {}) => {
  const id = `d${n++}`, tex = game ? game.home.tex : 'lal'
  const lw = (5.6 * LOCKUP.w) / LOCKUP.h
  const print = game ? `${game.away.abbr}  v  ${game.home.abbr}  nba` : 'trade every play'
  return `
<div class="disc" style="width:${size}px">
  <div class="disc-body">
    <div class="disc-rotor" style="transform:rotate(${rot}deg)">
      <img class="disc-photo" src="/discs/${tex}.webp" alt="">
      <svg viewBox="0 0 200 200" class="disc-print">
        <path id="${id}" d="M60.5 100 a39.5 39.5 0 1 1 79 0 a39.5 39.5 0 1 1 -79 0" fill="none"/>
        <circle cx="100" cy="100" r="41" fill="none" stroke="#0a0a0a" stroke-width="14"/>
        <circle cx="100" cy="100" r="47.6" fill="none" stroke="rgb(255 255 255 / .4)" stroke-width=".6"/>
        <text class="disc-print-text" fill="#fff" text-anchor="middle"><textPath href="#${id}" startOffset="25%">${print}</textPath></text>
        <svg x="${100 - lw / 2}" y="${141 - 2.8}" height="5.6" width="${lw}" viewBox="0 0 ${LOCKUP.w} ${LOCKUP.h}" class="disc-print-mark"><path d="${LOCKUP.small}" fill="#fff"/></svg>
        ${game && crests ? `<image href="${game.home.logo}" x="15" y="88" width="24" height="24" class="disc-print-logo"/><image href="${game.away.logo}" x="161" y="88" width="24" height="24" class="disc-print-logo"/>` : ''}
      </svg>
    </div>
    <div class="disc-sheen"></div>
  </div>
</div>`
}

export const sign = (v) => (v > 0 ? '+' : v < 0 ? '\u2212' : '') + Math.abs(v).toFixed(1)

/** Feed market card, DESIGN 9 */
export const market = (gm, { chips = true, rot = 0, size = 84 } = {}) => `
<div class="mk">
  <div class="mk-head"><span class="subhead-semibold">NBA</span><span class="footnote tab" style="color:var(--mute-aa)">${gm.clock}</span></div>
  <div class="market">
    ${disc(gm, size, rot)}
    <div class="t"><span class="body-semibold">${gm.q}</span><span class="subhead" style="color:var(--mute-aa)">${gm.vol}</span></div>
    <div class="fig"><div class="title tab">${gm.p}%</div><div class="footnote-semibold tab ${gm.d >= 0 ? 'up' : 'down'}">${sign(gm.d)}</div></div>
  </div>
  ${chips ? `<div class="mk-foot" style="padding-top:4px"><span class="chip up">Yes ${gm.p}\u00a2</span><span class="chip down">No ${100 - gm.p}\u00a2</span></div>` : ''}
</div>`

/** Price line, no end dots or guides: data colour only. */
export const sparkline = (w, h, seed = 3, color = 'currentColor') => {
  let v = 0.42, s = seed
  const rnd = () => ((s = (s * 9301 + 49297) % 233280) / 233280)
  const pts = Array.from({ length: 48 }, (_, i) => { v = Math.min(.95, Math.max(.06, v + (rnd() - .42) * .08)); return [(i / 47) * w, h - v * h] })
  const d = pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join('')
  return `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" style="overflow:visible;display:block"><defs><linearGradient id="sf${seed}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".1"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient></defs><path d="${d}L${w} ${h}L0 ${h}Z" fill="url(#sf${seed})"/><path d="${d}" fill="none" stroke="${color}" stroke-width="2" stroke-linejoin="round"/></svg>`
}

/** Reference-style hero row: two large discs centred, smaller discs out to both edges, cut by the frame. No labels. */
export const discRow = (w, h, big, { gap = 0.06, y = 0.5, games = ['den', 'lal', 'nyk', 'gsw', 'bos', 'mia', 'dal', 'phx'], left = 9 } = {}) => {
  const small = big * 0.78, gp = big * gap, cy = h * y, out = []
  const place = (gm, s, x, rot) => out.push(`<div style="position:absolute;left:${x - s / 2}px;top:${cy - s / 2}px">${disc(GAMES[gm], s, rot)}</div>`)
  place(games[1], big, w / 2 - big / 2 - gp / 2, 8)
  place(games[2], big, w / 2 + big / 2 + gp / 2, -14)
  // outward from each big disc until a disc crosses the frame edge
  for (const dir of [-1, 1]) {
    let x = w / 2 + dir * (big + gp / 2), k = 0
    while (dir < 0 ? x > 0 && k < left : x < w) {
      const c = x + dir * (gp + small / 2)
      place(games[(3 + k * 2 + (dir > 0 ? 1 : 0)) % games.length], small, c, (k + 1) * 23 * dir)
      x = c + dir * (small / 2); k++
    }
  }
  return out.join('')
}

/** Pass card, dark credential. side 'front' (price, embossed [b]) or 'back' (active, address, expiry, number, guilloche). */
export const pass = (side, w = 380) => {
  const h = Math.round(w / 1.586)
  const emboss = `<div style="filter:drop-shadow(0 -1px 0 #ffffff1f) drop-shadow(0 1.5px 1px #000c)">${logo('mark', 'ink', h * 0.34).replace(/fill="#191919"/, 'fill="#1e1e1e"')}</div>`
  const guilloche = (() => {
    let d = ''
    for (let k = 0; k < 18; k++) { let p = ''; for (let i = 0; i <= 120; i++) { const x = (i / 120) * w, y = h * 0.62 + Math.sin(i / 7 + k * 0.35) * (h * 0.16) + Math.sin(i / 19 + k) * 6; p += `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}` } d += p }
    return `<svg width="${w}" height="${h}" style="position:absolute;inset:0"><path d="${d}" fill="none" stroke="#fff" stroke-opacity=".05" stroke-width=".7"/></svg>`
  })()
  const face = `position:relative;width:${w}px;height:${h}px;border-radius:24px;corner-shape:superellipse(1.5);overflow:hidden;background:linear-gradient(160deg,#2a2a2a,#121212 60%,#0b0b0b);box-shadow:inset 0 1px 0 #ffffff14,var(--shadow-dark);color:#fff;padding:${w * 0.06}px`
  if (side === 'front') return `
    <div style="${face}">
      <div style="position:absolute;right:${w * 0.06}px;top:${w * 0.055}px">${emboss}</div>
      <div style="position:absolute;left:${w * 0.06}px;bottom:${w * 0.055}px"><div class="small-label" style="color:#8e8e8e">[membership]</div><div style="display:flex;align-items:baseline;gap:8px;margin-top:2px"><span class="super-title tab">$5</span><span class="footnote" style="color:#8e8e8e">30 days</span></div></div>
    </div>`
  return `
    <div style="${face}">${guilloche}
      <div style="position:relative;display:flex;flex-direction:column;height:100%;justify-content:space-between">
        <div style="display:flex;justify-content:space-between;align-items:flex-start"><span class="subhead-semibold" style="color:#2ee565">active</span><span class="note-mono" style="font-size:11px;color:#8e8e8e">PASS 0042</span></div>
        <div class="mono" style="font-size:${w * 0.045}px;letter-spacing:.06em;color:#e6e6e6">7xKX 9fQ2 4hLm vB3s</div>
        <div style="display:flex;justify-content:space-between;align-items:baseline"><span class="title tab">Jan 20 2027</span><span class="footnote tab" style="color:#8e8e8e">23 days left</span></div>
      </div>
    </div>`
}
