# [buzzer] brand kit

<img src="kit/01-logo.png" width="720" alt="Logo board">

## Idea

Buzzer runs live in-game prediction markets on football, NBA, NFL and tennis. Every play moves the price, trades settle in a MagicBlock Ephemeral Rollup on Solana devnet, and an AI oracle closes each market.

In the app each game is a **disc**, a pressed record that turns while the game is live. The mark takes that record and makes it the bowl of the **b**. The counter of the b is the spindle hole, and in colour the record label splits on the diagonal, **up green over down red**, the only two colours the product owns. The brackets are the product's voice: `[markets]`, `[live]`, `[membership]`. The wordmark `[buzzer]` collapses to `[b]` when the header scrolls, so the mark is the same object the app already shows.

Everything around it stays achromatic and quiet: a white or `#191919` canvas, 5% shading fills instead of borders, and one near-black pill as the only loud element.

### Why direction A

Four directions are on `explore/directions.png`:

| | Direction | Verdict |
|---|---|---|
| **A** | **Disc b**: the bowl of the b is a record | **Picked.** It keeps all three things the product already says: the bracket voice, the b of `[b]`, and the disc. It reads at 16 px because it is still a letter, and it is drawn from Inter's own b, so it sits in the wordmark without a seam. |
| B | Bracketed record `[ o ]` | Clear disc story, but the b is gone and `[ o ]` reads as a radio button. |
| C | Groove b, a record whose groove draws the b | Clever, but the b disappears under 48 px and the shape needs a mask. |
| D | Orbit, brackets bent into arcs | Reads as a broadcast or spinning icon and loses the `[ ]` voice. |

## Contents

```
logo/          mark and lockup in colour, ink and white, SVG + PNG (mark 1024², lockup 2400 x 720)
logo/          app-icon (1024), favicon.svg, favicon-32, apple-touch-icon-180, icon-192, icon-512
logo/android/  adaptive icon foreground, background and monochrome layers (108 dp)
kit/           01 logo, 02 colour, 03 type, 04 usage, 05 applications (1920 x 1080)
kit/kit.html   source of the boards; kit/src holds the photography they use
social/        og.png 1200 x 630, og-16x9 1200 x 675 in png, jpg and webp
banner.png     X and LinkedIn banner, 1500 x 500 (@2x, 3000 x 1000)
explore/       the four mark directions, directions.html + directions.png
mark.js        path data, colours and logoSvg(), shared by the site and the generator (mark.d.ts types)
source/        geometry, page sources and the renderer helpers
```

SVGs contain outlines only. The brackets and `uzzer` are Inter 500 converted to paths with opentype.js, the disc b is hand-built from circles and a stem on Inter's b metrics, so no font needs to be installed to open them.

## Mark

- Built in Inter units: stem 220 wide, x-height 1118, ascender 1490, the record's radius 569 sits on the x-height with a 10 unit overshoot. Label radius is 0.40 r, groove 0.05 r, spindle hole 0.13 r.
- **Small cut** (`detail: 'small'`) for anything under 48 px tall: no label groove, hole grows to 0.20 r. The favicon and the monochrome Android layer use it.
- Tones: `color` (ink + up/down label), `ink`, `white`, and `night` (white + up/down label, for dark tiles and the app icon).
- App icon: the primary pill gradient `#242424 → #101010` on an n = 5 superellipse, mark at 57% of the tile width (78% for the favicon so it holds at 32 px). The Android foreground keeps the mark inside the 66 dp safe circle.

## Colour

| Token | Light | Dark | Role |
|---|---|---|---|
| Primary background | `#FFFFFF` | `#191919` | Canvas |
| Secondary background | `#EEEEEE` | `#202020` | Sheets, wells |
| Secondary background dark | `#F2F2F2` | `#252525` | Order rail, pricing cards |
| Primary label | `#191919` | `#FFFFFF` | Text |
| Secondary label | `#7E7E7E` (AA `#6E6E6E`) | `#7E7E7E` (AA `#8E8E8E`) | Meta; use AA for any number |
| Tertiary label | `#A6A6A6` | `#A6A6A6` | Timestamps |
| Shading | black 5% | white 5% | Fills instead of borders |
| Border | black 10% | white 10% | Device frames only |
| Shading dark | black 20% | white 20% | Pressed, scrims |
| Primary pill | `#242424 → #101010`, white label | `#FFFFFF`, `#191919` label | The one loud element |
| Up | `#178F51`, text `#127A45`, tint `#34C7591A` | text `#2EE565` | Price up, Yes |
| Down | `#F34D4D`, text `#D42A2A`, tint `#FF39411A` | text `#FF5A5F` | Price down, No |

Team colours appear only inside disc artwork. Up and down are never decoration.

## Type

| Role | Size / line / tracking (mobile) | Weight | Use |
|---|---|---|---|
| `.display` | 56 / 56 / -2.4 | 500, tabular | Hero probability, balance |
| `.super-title` | 28 / 34 / -1.64 | 500 | Page titles, `[brackets]` |
| `.large-title` | 22 / 28 / -1.21 | 500 | Sheet titles |
| `.title` | 20 / 25 / -0.43 | 500 | Card figures |
| `.body` / `.body-semibold` | 17 / 22 / -0.43 | 400 / 500 | Text, buttons |
| `.subhead` | 15 / 20 / -0.23 | 400 / 500 | Meta, summary rows |
| `.footnote` | 13 / 16 / 0 | 400 / 500 | Timestamps, legal |
| `.note-mono` | 13 / 16, IBM Plex Mono | 400 | Tickers, order ids, tx |

Inter at 400 and 500 only, with `cv11` and `ss01`. At 640 px and up the roles step down (body 15, subhead 13), as in `app/globals.css`. Prices stay in Inter with tabular figures; Plex Mono is for the tape.

## Rules

Do

- Keep clear space of **x = the record's radius** on every side of the bracket box
- Use the mark at 16 px tall minimum (small cut under 48 px), the lockup at 24 px tall / 96 px wide minimum
- Use colour on white, night on `#191919`, white over dark photography
- Write brand and section nouns lowercase in brackets: `[buzzer]`, `[membership]`
- Use sentence case, no exclamation marks, no emoji

Don't

- Recolour the brackets or the b, or use team colours in the mark
- Stretch, rotate, outline, or add shadows and glows
- Set the wordmark in capitals or another face
- Put the mark on team-colour fills or busy imagery
- Spin the mark. Discs in artwork turn; the logo stays still

## Re-render

```
cd brand
npm install
npm run render            # mark.js, logo SVGs, then every PNG (logo, kit, social, banner)
npm run render -- logo    # or kit, or social, for one group
npm run explore           # explore/directions.html + .png
```

`render.mjs` regenerates `mark.js` from `source/geometry.mjs`, writes the SVGs, serves `brand/` on localhost and captures the pages with headless Edge through puppeteer-core (set `CHROME_PATH` for another Chromium). Fonts come from `@fontsource` in `brand/node_modules`, which is gitignored.

Photography in `kit/src` (stadium.png, court.png) was generated with Codex image generation; the prompt is in `kit/src/imagegen.log`. Team names in the mockups are sample data; no league or club marks are used.
