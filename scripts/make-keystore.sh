#!/usr/bin/env bash
# Generates a PKCS12 release keystore and prints the base64 text for the ANDROID_KEYSTORE_B64 secret.
# Nothing is written inside the repo: the keystore goes to a temp directory you choose (default: $HOME).
#
# Usage:  bash scripts/make-keystore.sh [output-dir]
# Needs:  openssl 3.x (ships with Git for Windows) and a password you will keep in a password manager.
set -euo pipefail

OUT_DIR="$(cd "${1:-$HOME}" && pwd)"
FILE="$OUT_DIR/vibefit-release.p12"
ALIAS="vibefit"

if git -C "$OUT_DIR" rev-parse --is-inside-work-tree >/dev/null 2>&1; then
  echo "Refusing to write the keystore inside a git repository: $OUT_DIR" >&2
  exit 1
fi

if [ -e "$FILE" ]; then
  echo "Refusing to overwrite existing $FILE" >&2
  exit 1
fi

read -r -s -p "Choose a keystore/key password (min 8 chars): " PW
echo
read -r -s -p "Repeat password: " PW2
echo
if [ "$PW" != "$PW2" ] || [ "${#PW}" -lt 8 ]; then
  echo "Passwords differ or are shorter than 8 characters." >&2
  exit 1
fi

TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT

# Work inside the temp dir with relative names; MSYS_NO_PATHCONV stops Git Bash on Windows from
# rewriting the "/CN=..." subject as a path.
cd "$TMP"
MSYS_NO_PATHCONV=1 openssl req -x509 -newkey rsa:2048 -sha256 -days 10000 -noenc \
  -keyout key.pem -out cert.pem -subj "/CN=VibeFit/O=VibeFit/C=SE"
PASS="$PW" openssl pkcs12 -export -inkey key.pem -in cert.pem \
  -name "$ALIAS" -out "$FILE" -passout env:PASS

echo
echo "Keystore written to: $FILE"
echo "Keep it and the password in a password manager. Losing either means you can never update the installed app."
echo
echo "Add these two GitHub repository secrets (Settings > Secrets and variables > Actions):"
echo "  KEYSTORE_PASSWORD    = the password you just typed"
echo "  ANDROID_KEYSTORE_B64 = the base64 text of the keystore"
echo
B64="$(base64 < "$FILE" | tr -d '\n')"
if command -v clip >/dev/null 2>&1 && printf '%s' "$B64" | clip 2>/dev/null; then
  echo "The base64 text was copied to the clipboard (paste it as the ANDROID_KEYSTORE_B64 secret)."
else
  echo "------------------------------------------------------------"
  echo "$B64"
  echo "------------------------------------------------------------"
fi
