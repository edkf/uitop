#!/bin/sh
# Install uitop from the latest GitHub release.
#   curl -fsSL https://raw.githubusercontent.com/edkf/uitop/main/scripts/install.sh | sh
# Options (environment variables):
#   UITOP_VERSION   install this version (e.g. 1.0.0) instead of the latest
#   UITOP_BIN_DIR   install here instead of ~/.local/bin
set -eu

REPO="edkf/uitop"
BIN_DIR="${UITOP_BIN_DIR:-$HOME/.local/bin}"

fail() { echo "uitop install: $*" >&2; exit 1; }

case "$(uname -s)" in
  Linux)  os=linux ;;
  Darwin) os=darwin ;;
  *) fail "unsupported system: $(uname -s) (macOS and Linux only)" ;;
esac

case "$(uname -m)" in
  x86_64|amd64)  arch=x64 ;;
  aarch64|arm64) arch=arm64 ;;
  *) fail "unsupported architecture: $(uname -m)" ;;
esac

command -v curl >/dev/null 2>&1 || fail "curl is required"
command -v tar >/dev/null 2>&1 || fail "tar is required"

version="${UITOP_VERSION:-}"
if [ -z "$version" ]; then
  version=$(curl -fsSL "https://api.github.com/repos/$REPO/releases/latest" \
    | sed -n 's/.*"tag_name": *"v\{0,1\}\([^"]*\)".*/\1/p' | head -n 1)
  [ -n "$version" ] || fail "could not find the latest version"
fi
version="${version#v}"

url="https://github.com/$REPO/releases/download/v$version/uitop-$version-$os-$arch.tar.gz"
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT

echo "Downloading uitop $version ($os-$arch)..."
curl -fsSL "$url" -o "$tmp/uitop.tar.gz" || fail "download failed: $url"
tar -xzf "$tmp/uitop.tar.gz" -C "$tmp" uitop || fail "could not extract the download"

mkdir -p "$BIN_DIR"
mv "$tmp/uitop" "$BIN_DIR/uitop"
chmod +x "$BIN_DIR/uitop"

echo "Installed uitop $version to $BIN_DIR/uitop"
case ":$PATH:" in
  *":$BIN_DIR:"*) echo "Run it with: uitop" ;;
  *) echo "$BIN_DIR is not on your PATH. Add it with:"
     echo "  echo 'export PATH=\"$BIN_DIR:\$PATH\"' >> ~/.bashrc   # or ~/.zshrc"
     echo "Then open a new terminal and run: uitop" ;;
esac
