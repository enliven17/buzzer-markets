# [buzzer] brand kit

<img src="kit/01-logo.png" width="720" alt="Logo board">

## Idea

Buzzer runs live in-game prediction markets on football, NBA, NFL and tennis. Every play moves the price, trades settle in a MagicBlock Ephemeral Rollup on Solana devnet, and an AI oracle closes each market.

In the app each game is a **disc**, a photographed compact disc that turns while the game is live. The mark takes that disc and makes it the bowl of the **b**. The counter of the b is the spindle hole. Large, the bowl is the photo disc itself; small, it is a flat vector that hints the CD, and in colour its label splits on the diagonal, **up green over down red**, the only two colours the product owns. The brackets are the product's voice: `[markets]`, `[live]`, `[membership]`. The wordmark `[buzzer]` collapses to `[b]` when the header scrolls, so the mark is the same object the app already shows.

Everything around it stays monochrome and quiet: a dark canvas first, 5% shading instead of borders, squircle buttons, and colour only in data and disc artwork.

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
logo/          v2 photo mark: mark-photo.png (2048) + mark-photo-512.png, mark-photo(-ink).svg, lockup-photo-{dark,light}.png/.svg
logo/          app-icon.png/.svg (photo, texture embedded), apple-touch-icon, icon-192/512, splash.png (1080 x 1920)
logo/          flat vector: mark and lockup in color, ink, white, night (+ mark-{color,night}-small.svg), favicon.svg, favicon-16/32
logo/          disc-photo.webp (the baked disc), src/cd-silver.png (Codex imagegen original) and src/imagegen.log
logo/android/  adaptive icon: ic_launcher_foreground.png (432, photo bitmap) and .svg, background and monochrome layers (108 dp)
kit/           01 logo, 02 colour, 03 type, 04 usage, 05 applications (1920 x 1080), dark canvas
kit/kit.html   source of the boards; kit/src holds photography and the NBA crests (kit/src/teams)
discs/         photoreal CD textures, one NBA colour cast each (2048, webp)
social/        og.png 1200 x 630, og-16x9 1200 x 675 in png, jpg and webp
banner.png     X and LinkedIn banner, 1500 x 500 (@2x, 3000 x 1000)
explore/       mark-v2.png (the mark at 1024, 180, 48 and 16) and the four v1 directions
mark.js        path data, colours and logoSvg(), shared by the site and the generator (mark.d.ts types)
source/        geometry, page sources, the disc bake (disc-photo.html) and the renderer helpers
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

- **Photo mark** (48 px tall and up, app icon, splash, social, large lockups): brackets and stem in solid white or ink, the bowl is `logo/disc-photo.webp`, a top-down silver CD from Codex imagegen, cropped to the bowl and baked in `source/disc-photo.html` with a lifted clear hub, a dark outer rim, one fixed specular streak and the spindle hole cut through. The stem sits in front; the disc is cut around it with a 0.07 r gap.
- **Vector mark** (under 48 px and any one-colour use): built in Inter units, stem 220 wide, x-height 1118, ascender 1490, disc radius 569 on the x-height with a 10 unit overshoot. In the label tones it hints the CD with a grey hub ring (0.40 to 0.45 r) and one grey specular wedge (0.52 to 0.93 r, 34 degrees), plus the up/down label split. One colour keeps the hub groove only.
- **Small cut** (`detail: 'small'`) under 48 px: no hub, no wedge, hole 0.20 r. The favicon is hinted separately to a 16 px grid: 1 px brackets and stem on whole pixels, a 6 px disc with a 2 px hole, white on the dark tile.
- Tones: `color`, `ink`, `white`, `night`. `logoSvg({ detail: 'photo', photo })` gives the photo variant from the same geometry.
- App icon: the white photo mark at 62.5% of an n = 5 squircle, `#232323` to `#0c0c0c` with a soft top lift and a hairline edge light. The Android foreground keeps the mark inside the 66 dp safe circle.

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
| Canvas | `#FFFFFF` | `#191919` to `#0F0F0F`, fine grain | Boards, social, splash |
| Primary button | `#242424` to `#101010`, white label | `#FFFFFF`, `#191919` label | Squircle, radius 14 to 16 |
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

1. Dark first. Boards, social and banner sit on the dark canvas (`#191919` to `#0F0F0F`, fine grain). Light only to compare.
2. No pills. Buttons, chips and tags are squircle rects, radius 12 to 16; cards 20, 24 or 32.
3. No dots: no status, live or bullet dots, no middle-dot separators.
4. No em or en dashes in copy.
5. No accent lines: no dividers, underlines or coloured side bars. Separate with spacing and 5% shading.
6. Gradients, backgrounds and sheens are monochrome greys. Colour lives only in data (up `#178F51`, down `#F34D4D`) and disc artwork.
7. Minimal copy: headings of four words at most, or the two-tone two-line style ("Every play moves. So does the price."). No paragraphs on boards.

## Usage

Do

- Keep clear space of **x = the disc radius** on every side of the bracket box
- Use the photo mark at 48 px tall and up, the vector under 48 px and for one colour; the lockup 24 px tall minimum
- Use white brackets on dark, ink brackets on light
- Write brand and section nouns lowercase in brackets: `[buzzer]`, `[membership]`
- Use sentence case, no exclamation marks, no emoji

Don't

- Recolour the brackets or the b, or use team colours in the mark
- Stretch, rotate, outline, or add shadows and glows
- Set the wordmark in capitals or another face
- Put the photo mark under 48 px, or the mark on team-colour fills or busy imagery
- Spin the mark. Discs in artwork turn; the logo stays still

## Re-render

```
cd brand
npm install
npm run render            # mark.js, logo SVGs, then every PNG (logo, kit, social, banner)
npm run render -- logo    # or kit, or social, for one group
npm run explore           # explore/directions.html + .png (v1 directions)
```

`render.mjs` regenerates `mark.js` from `source/geometry.mjs`, bakes `logo/disc-photo.webp`, writes the SVGs, serves `brand/` on localhost and captures the pages with headless Edge through puppeteer-core (set `CHROME_PATH` for another Chromium). Fonts come from `@fontsource` in `brand/node_modules`, which is gitignored.

Photography in `kit/src` (stadium.png, court.png) was generated with Codex image generation; the prompt is in `kit/src/imagegen.log`. The CD in the mark (`logo/src/cd-silver.png`) is Codex imagegen too, prompt in `logo/src/imagegen.log`. The disc textures in `discs/` are shared with the web (`public/discs`). Crests in `kit/src/teams` are ESPN NBA team logos, used in mockups only; matchups and prices are sample data.
