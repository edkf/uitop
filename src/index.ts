#!/usr/bin/env bun
// Entry point. Handle command-line flags before loading the app: importing it opens the terminal.
import { VERSION } from "./version"

const arg = process.argv[2]
if (arg === "--version" || arg === "-v" || arg === "version") {
  console.log(VERSION)
} else if (arg === "--help" || arg === "-h") {
  console.log(`uitop ${VERSION}: a terminal system monitor for people who don't read process tables.\n\nUsage: uitop [--version] [--help]`)
} else {
  await import("./main")
}
