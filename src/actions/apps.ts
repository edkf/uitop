// Picking which apps a game may target, and really closing one.
import { Proc } from "../data/system"
import { Item } from "../model/types"
import { infoOf, me, state } from "../state"

/** Pids of this process and its parents: the terminal running uitop must never be a target. */
function ownChain(): Set<number> {
  const byPid = new Map(state.procs.map((p) => [p.pid, p]))
  const out = new Set<number>([process.pid])
  for (let p = byPid.get(process.pid); p && !out.has(p.ppid); p = byPid.get(p.ppid)) out.add(p.ppid)
  return out
}

/** The biggest of your own apps by memory, minus anything that would take uitop down with it. */
export function targets(max: number): Item[] {
  const safe = ownChain()
  const sec = state.model.sections.find((s) => s.name === "Apps")
  const items = (sec?.items ?? []).filter((it) => it.members.every((p) => p.user === me && !safe.has(p.pid) && !["System", "Service"].includes(infoOf(p).kind)))
  return [...items].sort((a, b) => b.rss - a.rss).slice(0, max)
}

/**
 * Close an app for real. The main process gets SIGTERM first so the app shuts itself down in order, then the rest of
 * its processes. A process that is already gone (ESRCH) is fine: closing the main one took its helpers along.
 * Whatever is still running 3 seconds later gets SIGKILL, which cannot be ignored. Returns false if nothing was reachable.
 */
export function closeApp(main: Proc, procs: Proc[]): boolean {
  let reached = false
  for (const p of [main, ...procs.filter((q) => q.pid !== main.pid)]) {
    try {
      process.kill(p.pid, "SIGTERM")
      reached = true
    } catch (e: any) {
      if (e?.code === "ESRCH") reached = true
    }
  }
  setTimeout(() => {
    for (const p of procs) {
      try {
        process.kill(p.pid, 0) // throws if the process is gone
        process.kill(p.pid, "SIGKILL")
      } catch {}
    }
  }, 3000)
  return reached
}
