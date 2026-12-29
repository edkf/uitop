# uitop

A system monitor for your terminal. A friendlier replacement for `top` and `htop`.

uitop shows what is running on your machine and what is slowing it down, in plain language. Instead of a wall of process names and cryptic status codes, you get readable program names, helper processes folded into the app they belong to, and a dashboard with CPU, memory, disk and load at a glance.

![uitop](screenshot.png)

## Install

### With a coding agent (macOS and Linux)

The easiest way is to ask a coding agent (Claude Code, Codex, Cursor, or similar) to do it for you. Open a terminal, start your agent, and paste this:

```text
Install uitop on this machine. It's a terminal system monitor: https://github.com/edkf/uitop

- On macOS: use Homebrew (`brew install edkf/tap/uitop`). If Homebrew isn't installed, tell me before installing it.

Then start `uitop` to confirm it works, and tell me what you did.
```

### macOS

```sh
brew install edkf/tap/uitop
```

### Linux

Use the install script. It detects your architecture (x86_64 or arm64), downloads the latest release and puts `uitop` in `~/.local/bin`. No `sudo` needed.

```sh
curl -fsSL https://raw.githubusercontent.com/edkf/uitop/main/scripts/install.sh | sh
```

If it says `~/.local/bin` is not on your `PATH`, add it and open a new terminal:

```sh
echo 'export PATH="$HOME/.local/bin:$PATH"' >> ~/.bashrc   # or ~/.zshrc
```

To pin a version or change the folder: `UITOP_VERSION=1.0.0 UITOP_BIN_DIR=/usr/local/bin sh -c "$(curl -fsSL https://raw.githubusercontent.com/edkf/uitop/main/scripts/install.sh)"`.

Binaries are also on the [Releases](https://github.com/edkf/uitop/releases) page.

### Run it

```sh
uitop
```

Press `?` inside uitop to see every shortcut, and `q` to quit.

## What it does

- **Overview.** A dashboard with CPU, memory, the programs using the most of each, programs per section, and facts about the machine (system, processor, uptime, disk, load). CPU and memory keep a live history chart.
- **Plain-language list.** Every process gets a readable name, a type, and a status word (Working, Idle, Paused, Stuck) instead of `Ss` or `R+`.
- **Sections.** Programs are sorted into Apps, Developer tools, Other programs, Background services and System. **All** lists everything in one place.
- **Groups.** Processes of the same program collapse into one row: `Browser ×16` is the app plus its 15 helpers. Open it to see each process.
- **Quick search.** Press `/` to search by name, PID, owner or command.
- **Safe stop.** Close program and Force stop always ask first. Risky targets, such as system programs and other users' processes, default to "No".
- **Mouse and keyboard.** Use either.
- **Memory Man.** Press `g` for a tiny Pac-Man. The 5 apps that use the most memory sit in the maze, every one on a spot Pac-Man can reach. Eat one and that app is closed, for real: first asked politely (SIGTERM), then force-stopped (SIGKILL) if it is still running 3 seconds later. No enemies: it is just a different way to close things. The maze grows to fill your terminal. The terminal running uitop is never a target.

## Status

Early. Expect rough edges and layout changes.

## License

Licensed under the [PolyForm Noncommercial License 1.0.0](LICENSE). You are free to use, modify and share this project for non-commercial purposes. Commercial use, including selling it, requires permission from the author.
