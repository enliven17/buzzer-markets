// Browser pieces shared by kit/kit.html and source/social.html. Mock games only, no crests or league marks.
import { logoSvg } from '../mark.js'

export const logo = (kind, tone, height, detail) => logoSvg({ kind, tone, height, detail })

export const GAMES = {
  nba: { league: 'NBA', clock: 'Q3 4:12', a: ['LAL', '#552583'], b: ['BOS', '#007a33'], q: 'Lakers win vs Celtics?', p: 64, d: +3.1, vol: '$1.2M vol' },
  epl: { league: 'Premier League', clock: "67'", a: ['ARS', '#ef0107'], b: ['CHE', '#034694'], q: 'Arsenal win at the Bridge?', p: 58, d: -2.4, vol: '$840K vol' },
  nfl: { league: 'NFL', clock: 'Q4 2:08', a: ['KC', '#e31837'], b: ['BUF', '#00338d'], q: 'Chiefs score next drive?', p: 41, d: +6.8, vol: '$2.4M vol' },
  atp: { league: 'Tennis', clock: 'Set 3 · 4-4', a: ['ALC', '#8c8c8c'], b: ['SIN', '#3d3d3d'], q: 'Alcaraz takes the third set?', p: 52, d: +1.2, vol: '$310K vol' },
}

/** The app disc. size in px, rot in degrees (the rotor turns, the sheen stays put). */
export const disc = (g, size, rot = 0, text = true) => `
<div class="disc" style="width:${size}px;--disc-a:${g.a[1]};--disc-b:${g.b[1]}">
  <div class="disc-body">
    <div class="disc-rotor" style="transform:rotate(${rot}deg)">
      <div class="disc-vinyl"></div><div class="disc-grooves"></div><div class="disc-glint"></div>
      <div class="disc-label"><span class="disc-crest disc-crest-a">${g.a[0]}</span><span class="disc-crest disc-crest-b">${g.b[0]}</span>${text ? `<span class="disc-label-text">${g.a[0]} · ${g.b[0]}</span>` : ''}</div>
    </div>
    <div class="disc-sheen"></div><div class="disc-hole"></div>
  </div>
</div>`

const sign = (n) => (n > 0 ? '+' : n < 0 ? '−' : '') + Math.abs(n).toFixed(1)

/** Feed market card, DESIGN 9 */
export const market = (g, { chips = true, rot = 0 } = {}) => `
<div class="mk">
  <div class="mk-head"><span class="live"></span><span class="subhead-semibold">${g.league}</span><span class="footnote" style="color:var(--dim)">${g.clock}</span><span class="chip sh" style="margin-left:auto;height:24px;padding:0 10px">Watch</span></div>
  <div class="market">
    ${disc(g, 84, rot)}
    <div class="t"><span class="body-semibold">${g.q}</span><span class="subhead" style="color:var(--mute-aa)">${g.vol} · in play</span></div>
    <div class="fig"><div class="title tab">${g.p}%</div><div class="footnote-semibold tab ${g.d >= 0 ? 'up' : 'down'}">${sign(g.d)}</div></div>
  </div>
  ${chips ? `<div class="mk-foot"><span class="chip yes">Yes ${g.p}¢</span><span class="chip no">No ${100 - g.p}¢</span><span class="chip sh" style="margin-left:auto">Share</span></div>` : ''}
</div>`

export const sparkline = (w, h, seed = 3, color = 'currentColor') => {
  let v = 0.5, s = seed
  const rnd = () => ((s = (s * 9301 + 49297) % 233280) / 233280)
  const pts = Array.from({ length: 48 }, (_, i) => { v = Math.min(.92, Math.max(.08, v + (rnd() - .46) * .09)); return [(i / 47) * w, h - v * h] })
  const d = pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join('')
  const [lx, ly] = pts.at(-1)
  return `<svg width="${w}" height="${h + 8}" viewBox="0 -4 ${w} ${h + 8}" style="overflow:visible"><path d="M0 ${h / 2}H${w}" stroke="var(--border)" stroke-dasharray="3 4"/><path d="${d}L${w} ${h}L0 ${h}Z" fill="var(--shading)"/><path d="${d}" fill="none" stroke="${color}" stroke-width="1.5"/><circle cx="${lx}" cy="${ly}" r="3" fill="${color}"/><circle cx="${lx}" cy="${ly}" r="7" fill="${color}" opacity=".15"/></svg>`
}
