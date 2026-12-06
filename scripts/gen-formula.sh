#!/usr/bin/env bash
# Print the Homebrew formula for a release.
# Usage: scripts/gen-formula.sh <version> <path/to/SHA256SUMS> > Formula/uitop.rb
set -euo pipefail
V="$1"; SUMS="$2"
sum() { awk -v f="uitop-${V}-$1.tar.gz" '$2 == f { print $1 }' "$SUMS" | grep . || { echo "missing checksum for $1" >&2; exit 1; }; }
URL="https://github.com/edkf/uitop/releases/download/v${V}"

cat <<RUBY
class Uitop < Formula
  desc "Terminal system monitor for people who don't read process tables"
  homepage "https://github.com/edkf/uitop"
  version "${V}"
  # PolyForm Noncommercial is not in the SPDX list Homebrew knows.
  license :cannot_represent

  on_macos do
    on_arm do
      url "${URL}/uitop-${V}-darwin-arm64.tar.gz"
      sha256 "$(sum darwin-arm64)"
    end
    on_intel do
      url "${URL}/uitop-${V}-darwin-x64.tar.gz"
      sha256 "$(sum darwin-x64)"
    end
  end

  on_linux do
    on_arm do
      url "${URL}/uitop-${V}-linux-arm64.tar.gz"
      sha256 "$(sum linux-arm64)"
    end
    on_intel do
      url "${URL}/uitop-${V}-linux-x64.tar.gz"
      sha256 "$(sum linux-x64)"
    end
  end

  def install
    bin.install "uitop"
  end

  test do
    assert_match version.to_s, shell_output("#{bin}/uitop --version")
  end
end
RUBY
