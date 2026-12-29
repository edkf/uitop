// Bottom rule and key hints.
import { back, enter, setSort } from "../actions/navigation"
import { startSearch } from "../actions/search"
import { startGame } from "../actions/game"
import { askStop } from "../actions/stop"
import { Line } from "../lib/line"
import { C, PADX } from "../lib/theme"
import { OVERVIEW } from "../model/types"
import { state } from "../state"
import { footer, renderer, set } from "../ui/renderer"

export function renderFooter(W: number, dividers: number[]): void {
  // a thin rule separates the instructions from the body; it meets the column dividers with ┴
  let t = ""
  for (let x = 0; x < W; x++) t += dividers.includes(x) ? "┴" : "─"
  const rule = new Line().add(t, C.sep)
  const l = new Line()
  if (state.status) return set(footer, [rule, l.add(" " + state.status, C.text).fill(W)])
  l.add(" ".repeat(PADX - 1))
  const key = (k: string, label: string, fn: () => void) => {
    l.btn(` ${k}`, fn, C.text, null)
    l.btn(` ${label} `, fn, C.text, null)
  }
  const dash = state.nav === OVERVIEW // the dashboard has no list, so nothing to open, sort or close
  if (state.focus > 0) key("←", "Back", back)
  if (!dash) key("→", "Open", enter)
  key("/", "Search", startSearch)
  if (!dash) {
    key("c", "CPU", () => setSort("cpu", state.focus === 2))
    key("m", "Memory", () => setSort("mem", state.focus === 2))
    key("n", "Name", () => setSort("name", state.focus === 2))
    key("x", "Close", () => askStop("SIGTERM"))
  }
  key("g", "Game", startGame)
  key("␣", state.paused ? "Resume" : "Pause", () => (state.paused = !state.paused))
  key("?", "Help", () => (state.help = !state.help))
  key("q", "Quit", () => renderer.destroy())
  set(footer, [rule, l.fill(W)])
}
