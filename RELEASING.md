# Releasing

1. Bump `version` in `package.json` and commit.
2. `git tag vX.Y.Z && git push origin main vX.Y.Z`
3. The `release` workflow builds the four binaries, publishes the GitHub Release with `SHA256SUMS`, and updates `Formula/uitop.rb` in `edkf/homebrew-tap`.

Users install with `brew install edkf/tap/uitop`.

The tap step needs the `TAP_TOKEN` repository secret: a fine-grained personal access token with **Contents: read and write** on `edkf/homebrew-tap` only. Without it the workflow still publishes the release and skips the tap.
