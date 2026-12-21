export interface LogoGeometry {
  /** viewBox width and height, 128 units per em */
  w: number
  h: number
  /** one-colour path, with the label groove (48 px tall and up) */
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
  /** centre and radius of the record, for clear space and alignment */
  disc: { cx: [number, number]; r: number }
}
export const MARK: LogoGeometry
export const LOCKUP: LogoGeometry
export const COLORS: Record<'ink' | 'paper' | 'up' | 'down' | 'pillTop' | 'pillBottom', string>
export type Tone = 'color' | 'ink' | 'white' | 'night'
export const TONES: Record<Tone, { fg: string; label: boolean }>
export function logoSvg(opts?: { kind?: 'mark' | 'lockup'; tone?: Tone; detail?: 'full' | 'small'; height?: number }): string
