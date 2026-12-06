// The single source of truth is package.json. Bun inlines it when compiling the standalone binary.
import pkg from "../package.json"

export const VERSION: string = pkg.version
