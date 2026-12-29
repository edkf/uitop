// "Memory Man": a tiny Pac-Man maze, no enemies. The 5 biggest apps sit in the maze; Pac-Man eats one and that app is closed.
// Every app is placed on a cell Pac-Man can reach (the maze is flood-filled first and walled-in cells are filled
// with wall), so no app can end up locked away behind a wall.
import { Proc } from "../data/system"
import { fmtMem } from "../lib/format"
import { MH, MW, buildMaze } from "../lib/maze"
import { state } from "../state"
import { app } from "../ui/hooks"
import { gameBox, renderer } from "../ui/renderer"
import { closeApp, targets } from "./apps"
import { flash } from "./stop"

export const APPS = 5 // how many apps are in the maze: the biggest ones
let timer: ReturnType<typeof setInterval> | undefined

export interface MApp {
  label: string
  letter: string
  rss: number // KiB
  procs: Proc[]
  main: Proc
  x: number
  y: number
  eaten: boolean
}
export interface Mover {
  x: number
  y: number
  dx: number
  dy: number
}
export interface Game {
  phase: "play" | "won"
  paused: boolean
  walls: boolean[][] // [y][x]
  dots: Set<number> // y * MW + x
  apps: MApp[]
  pac: Mover & { nx: number; ny: number } // (nx, ny) is the turn the player asked for
  start: { x: number; y: number }
  tick: number
  freed: number // KiB
  closed: number
  failed: number
  pops: { x: number; y: number; text: string; ttl: number }[]
}

export function startGame(): void {
  const picked = targets(APPS)
  if (!picked.length) return flash("No apps of yours to play with.")
  const { walls, start, dist } = buildMaze()
  // the apps go on reachable cells spread over the maze, the biggest one farthest from where Pac-Man starts
  const cells = [...dist.entries()].filter(([, d]) => d > 3).sort((a, b) => a[1] - b[1] || a[0] - b[0])
  const pick = (i: number, n: number) => cells[Math.min(cells.length - 1, Math.floor(((n - i - 0.5) / n) * cells.length))]![0]
  const apps: MApp[] = picked.map((it, i) => {
    const c = pick(i, picked.length)
    return { label: it.label, letter: "ABCDE"[i]!, rss: it.rss, procs: it.members, main: it.p, x: c % MW, y: Math.floor(c / MW), eaten: false }
  })
  const dots = new Set<number>()
  for (const k of dist.keys()) dots.add(k)
  dots.delete(start.y * MW + start.x)
  for (const a of apps) dots.delete(a.y * MW + a.x)
  state.game = {
    phase: "play",
    paused: false,
    walls,
    dots,
    apps,
    pac: { x: start.x, y: start.y, dx: 0, dy: 0, nx: 0, ny: 0 },
    start,
    tick: 0,
    freed: 0,
    closed: 0,
    failed: 0,
    pops: [],
  }
  gameBox.visible = true
  clearInterval(timer)
  timer = setInterval(step, 50)
  app.render()
}

export function endGame(): void {
  clearInterval(timer)
  timer = undefined
  const g = state.game
  state.game = null
  gameBox.visible = false
  if (g && g.closed > 0) flash(`Memory Man: closed ${g.closed} app${g.closed > 1 ? "s" : ""}, ${fmtMem(g.freed)} to get back.`)
  app.render()
}
renderer.on("destroy", () => clearInterval(timer))

const free = (g: Game, x: number, y: number) => x >= 0 && y >= 0 && x < MW && y < MH && !g.walls[y]![x]

function step(): void {
  const g = state.game
  if (!g) return
  if (g.phase === "play" && !g.paused) update(g)
  app.render()
}

function eat(g: Game): void {
  const { x, y } = g.pac
  g.dots.delete(y * MW + x)
  const a = g.apps.find((q) => !q.eaten && q.x === x && q.y === y)
  if (!a) return
  a.eaten = true
  g.freed += a.rss
  g.pops.push({ x, y, text: `-${fmtMem(a.rss)}`, ttl: 16 })
  closeApp(a.main, a.procs) ? g.closed++ : g.failed++
  if (g.apps.every((q) => q.eaten)) g.phase = "won"
}

function update(g: Game): void {
  g.tick++
  for (const p of g.pops) (p.ttl--, g.tick % 3 === 0 && p.y--)
  g.pops = g.pops.filter((p) => p.ttl > 0)
  // Pac-Man: take the turn the player asked for as soon as it is open, otherwise keep going
  if (g.tick % 4 === 0) {
    const p = g.pac
    if ((p.nx || p.ny) && free(g, p.x + p.nx, p.y + p.ny)) ((p.dx = p.nx), (p.dy = p.ny))
    if (free(g, p.x + p.dx, p.y + p.dy)) ((p.x += p.dx), (p.y += p.dy))
    eat(g)
  }
}

/** Keys while the game is open. */
export function gameKey(key: { name: string }): void {
  const g = state.game
  if (!g) return
  const n = key.name
  if (n === "escape" || n === "q") return endGame()
  if (g.phase !== "play") {
    if (n === "return" || n === "r") startGame()
  } else if (n === "p" || n === "space") g.paused = !g.paused
  else if (!g.paused) {
    const dir = n === "left" || n === "a" ? [-1, 0] : n === "right" || n === "d" ? [1, 0] : n === "up" || n === "w" ? [0, -1] : n === "down" || n === "s" ? [0, 1] : undefined
    if (dir) [g.pac.nx, g.pac.ny] = dir
  }
  app.render()
}
