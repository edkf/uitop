// Memory Man: draws the maze on a character canvas, scaled up to the biggest size that fits the terminal and centred.
// One maze cell is sx columns by sy rows (sx = 2 * sy, because a terminal cell is about twice as tall as it is wide).
import { Game } from "../actions/game"
import { fmtMem } from "../lib/format"
import { Line } from "../lib/line"
import { MH, MW } from "../lib/maze"
import { C, mode } from "../lib/theme"
import { state } from "../state"
import { gameText, renderer, set } from "../ui/renderer"

type Cell = { ch: string; fg: string; bg?: string }
type Put = (x: number, y: number, text: string, fg: string, bg?: string) => void
const DARK_TEXT = "#0d1117" // text on the coloured app tiles
const PAC = "#e3b341"
const appColor = (rss: number) => (rss > 1048576 ? "#f85149" : rss > 524288 ? "#d29921" : "#3fb950")

const LEGEND_W = 34
const SCALES = [2, 1] // sy; sx is twice that

interface Layout {
  sx: number
  sy: number
  mx: number // maze origin (column, row)
  my: number
  legend: { x: number; y: number; cols: number }
}

/** The biggest scale that fits, with the legend under the maze (or beside it when there is no height left). Null if nothing fits. */
function layout(W: number, H: number, apps: number): Layout | null {
  const area = H - 2 // rows between the HUD and the hints
  for (const sy of SCALES) {
    const sx = sy * 2
    const mw = MW * sx
    const mh = MH * sy
    for (const cols of [1, 2]) {
      const rows = Math.ceil(apps / cols)
      const lw = cols * LEGEND_W
      if (W >= Math.max(mw, lw) + 2 && area >= mh + 1 + rows) {
        const top = 1 + Math.floor((area - (mh + 1 + rows)) / 2)
        return { sx, sy, mx: Math.floor((W - mw) / 2), my: top, legend: { x: Math.floor((W - lw) / 2), y: top + mh + 1, cols } }
      }
    }
    if (W >= mw + 2 + LEGEND_W + 2 && area >= mh) {
      const x = Math.floor((W - (mw + 2 + LEGEND_W)) / 2)
      const top = 1 + Math.floor((area - mh) / 2)
      return { sx, sy, mx: x, my: top, legend: { x: x + mw + 2, y: top + Math.max(0, Math.floor((mh - apps) / 2)), cols: 1 } }
    }
  }
  return null
}

export function renderGame(): void {
  const g = state.game
  if (!g) return
  const W = renderer.width
  const H = renderer.height
  const cv: Cell[][] = Array.from({ length: H }, () => Array.from({ length: W }, () => ({ ch: " ", fg: C.fg })))
  const put: Put = (x, y, text, fg, bg) => {
    if (y < 0 || y >= H) return
    for (let i = 0; i < text.length; i++) if (x + i >= 0 && x + i < W) cv[y]![x + i] = { ch: text[i]!, fg, bg }
  }
  const center = (y: number, text: string, fg: string) => put(Math.floor((W - text.length) / 2), y, text, fg)

  // HUD
  put(0, 0, ` MEMORY MAN   Closed ${g.closed}/${g.apps.length}   Freed ${fmtMem(g.freed)}`, C.text)
  const live = "LIVE: eaten apps are closed for real"
  put(W - live.length - 1, 0, live, C.memRed)

  const L = layout(W, H, g.apps.length)
  if (!L) center(Math.floor(H / 2), `Make the terminal bigger: at least ${MW * 2 + 2} x ${MH + g.apps.length + 3}`, C.text)
  else {
    draw(g, put, L)
    g.apps.forEach((a, i) => {
      const x = L.legend.x + (i % L.legend.cols) * LEGEND_W
      const y = L.legend.y + Math.floor(i / L.legend.cols)
      put(x, y, ` ${a.letter} `, DARK_TEXT, a.eaten ? C.dim : appColor(a.rss))
      const name = a.label.length > 17 ? a.label.slice(0, 16) + "…" : a.label
      put(x + 4, y, name.padEnd(17), a.eaten ? C.dim : C.text)
      put(x + 22, y, a.eaten ? "closed" : fmtMem(a.rss), a.eaten ? C.dim : C.fg)
    })
    const mid = L.my + Math.floor((MH * L.sy) / 2)
    if (g.paused) center(mid, " PAUSED · p to resume ", C.text)
    if (g.phase === "won") {
      center(mid - 1, " ★  ALL CLOSED  ★ ", C.green)
      center(mid, ` ${g.closed} app${g.closed === 1 ? "" : "s"} closed · ${fmtMem(g.freed)} to get back `, C.text)
      if (g.failed) center(mid + 1, ` ${g.failed} could not be reached `, C.yellow)
    }
  }

  put(0, H - 1, g.phase === "play" ? " ← ↑ ↓ →  steer     p  pause     esc  quit" : " enter  play again     esc  back to uitop", C.dim)

  mode.mono = false // the game uses colour; restore for the lists below
  const lines = cv.map((row) => {
    const l = new Line()
    let run = ""
    let cur = row[0]!
    for (const c of row) {
      if ((c.fg !== cur.fg || c.bg !== cur.bg) && run) (l.add(run, cur.fg, { bg: cur.bg }), (run = ""))
      cur = c
      run += c.ch
    }
    return l.add(run, cur.fg, { bg: cur.bg })
  })
  set(gameText, lines)
  mode.mono = true
}

function draw(g: Game, put: Put, L: Layout): void {
  const { sx, sy } = L
  const at = (x: number, y: number) => [L.mx + x * sx, L.my + y * sy] as const
  const fill = (x: number, y: number, ch: string, fg: string, bg?: string) => {
    const [px, py] = at(x, y)
    for (let r = 0; r < sy; r++) put(px, py + r, ch.repeat(sx), fg, bg)
  }
  const mid = (x: number, y: number, text: string, fg: string, bg?: string) => {
    const [px, py] = at(x, y)
    put(px + Math.floor((sx - text.length) / 2), py + Math.floor(sy / 2), text, fg, bg)
  }
  for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) if (g.walls[y]![x]) fill(x, y, "▒", C.fg)
  for (const k of g.dots) mid(k % MW, Math.floor(k / MW), sy > 1 ? "•" : "·", C.dim)
  for (const a of g.apps) {
    if (a.eaten) continue
    const bg = appColor(a.rss)
    fill(a.x, a.y, " ", DARK_TEXT, bg)
    mid(a.x, a.y, a.letter, DARK_TEXT, bg)
  }
  pac(g, put, at(g.pac.x, g.pac.y), sx, sy)
  for (const p of g.pops) {
    const [px, py] = at(p.x, p.y)
    put(px - Math.floor(p.text.length / 2) + Math.floor(sx / 2), py - 1, p.text, C.yellow)
  }
}

/** Pac-Man: a yellow disc with rounded corners that opens and closes its mouth towards where it is heading. */
function pac(g: Game, put: Put, [px, py]: readonly [number, number], sx: number, sy: number): void {
  if (sy === 1) return put(px, py, g.tick % 6 < 3 ? "● " : "◕ ", PAC)
  const open = g.tick % 8 < 4
  const left = g.pac.dx < 0
  for (let r = 0; r < sy; r++) {
    const edge = r === 0 ? "▄" : r === sy - 1 ? "▀" : "█"
    let row = edge + "█".repeat(sx - 2) + edge
    // the mouth: blank out the cells on the side Pac-Man faces, on the middle row
    if (open && r === Math.floor(sy / 2)) row = left ? " ".repeat(Math.ceil(sx / 2)) + row.slice(Math.ceil(sx / 2)) : row.slice(0, Math.floor(sx / 2)) + " ".repeat(Math.ceil(sx / 2))
    put(px, py + r, row, PAC)
  }
}
