// The Memory Man maze: a fixed layout, plus the checks that keep every cell it hands out reachable.
export const MAZE = [
  // left half (13 columns), the middle column, then it is mirrored: 27 x 15 cells. # = wall, . = path
  ["#############", "#"],
  ["#............", "."],
  ["#.####.#####.", "#"],
  ["#............", "."],
  ["#.####.#.####", "."],
  ["#......#.....", "."],
  ["######.##.###", "."],
  ["     #.#.....", "."],
  ["######.#.#.##", "#"],
  ["#............", "."],
  ["#.####.#####.", "#"],
  ["#...#........", "."],
  ["###.#.#.####.", "#"],
  ["#............", "."],
  ["#############", "#"],
]
export const MW = 27
export const MH = MAZE.length
const mirror = (s: string) => [...s].reverse().join("")
const TEMPLATE = MAZE.map(([l, c]) => l + c + mirror(l))
export const NB = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
] as const

/** Distance (in steps) from a cell to every cell it can reach. Cells not in the map are cut off. */
export function flood(walls: boolean[][], sx: number, sy: number): Map<number, number> {
  const dist = new Map<number, number>([[sy * MW + sx, 0]])
  const queue = [[sx, sy]] as [number, number][]
  for (let i = 0; i < queue.length; i++) {
    const [x, y] = queue[i]!
    for (const [dx, dy] of NB) {
      const nx = x + dx
      const ny = y + dy
      if (nx < 0 || ny < 0 || nx >= MW || ny >= MH || walls[ny]![nx] || dist.has(ny * MW + nx)) continue
      dist.set(ny * MW + nx, dist.get(y * MW + x)! + 1)
      queue.push([nx, ny])
    }
  }
  return dist
}

/** The maze with every cell Pac-Man cannot reach turned into wall: nothing can be placed where it cannot be eaten. */
export function buildMaze(): { walls: boolean[][]; start: { x: number; y: number }; dist: Map<number, number> } {
  const walls = TEMPLATE.map((row) => [...row].map((c) => c !== "."))
  // start: the open cell nearest the bottom middle
  let start = { x: 13, y: MH - 2 }
  for (let r = MH - 2; r > 0; r--) {
    const x = [13, 12, 14, 11, 15].find((x) => !walls[r]![x])
    if (x !== undefined) {
      start = { x, y: r }
      break
    }
  }
  const dist = flood(walls, start.x, start.y)
  for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) if (!walls[y]![x] && !dist.has(y * MW + x)) walls[y]![x] = true
  return { walls, start, dist }
}

