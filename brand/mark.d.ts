export interface LogoGeometry {
  /** viewBox width and height, 128 units per em */
  w: number
  h: number
  /** one-colour path, with the hub groove (48 px tall and up) */
  d: string
  /** one-colour path without the groove and with a larger hole (under 48 px) */
  small: string
  /** d / small with the label area left empty, to sit under the up / down halves */
  open: string
  openSmall: string
  /** the two record-label halves: up = top-left, down = bottom-right */
  up: string
  down: string
  upSmall: string
  downSmall: string
  /** v2 CD hints for the label tones (48 px and up): the hub ring under the label, and one specular wedge */
  hub: string
  glint: string
  /** brackets, letters and the b stem without the disc, for the photo variant (the disc is an image over the bowl) */
  photo: string
  /** the b stem as [x, y, w, h]; the photo disc is masked around it */
  stem: [number, number, number, number]
  /** centre and radius of the record, for clear space, alignment and placing the photo disc */
  disc: { cx: [number, number]; r: number }
}
export const MARK: LogoGeometry
export const LOCKUP: LogoGeometry
export const COLORS: Record<'ink' | 'paper' | 'up' | 'down' | 'pillTop' | 'pillBottom' | 'canvasTop' | 'canvasBottom', string>
export type Tone = 'color' | 'ink' | 'white' | 'night'
export const TONES: Record<Tone, { fg: string; label: boolean; hub?: string; glint?: string }>
/** detail 'photo' needs photo: the disc image URL (brand/logo/disc-photo.webp, or a data URI for standalone SVG). */
export function logoSvg(opts?: { kind?: 'mark' | 'lockup'; tone?: Tone; detail?: 'full' | 'small' | 'photo'; height?: number; photo?: string }): string
