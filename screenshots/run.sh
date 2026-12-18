#!/usr/bin/env bash
# Screenshot harness: attaches to the `pnpm dev:screenshots` Chromium (logged-in ERP
# profile + dev extension) and photographs every read-only feature.
#
#   pnpm dev:screenshots            # terminal 1, log into the ERP once if needed
#   pnpm screenshots                # terminal 2: all scenes
#   pnpm screenshots 03 06          # only scenes whose file name starts with 03 / 06
#
# Read-only by construction: see screenshots/README.md. Inventur is never opened.
set -euo pipefail

HERE="$(cd "$(dirname "$0")" && pwd)"
[[ -f "$HERE/config.env" ]] && source "$HERE/config.env"

CDP_PORT="${CDP_PORT:-9240}"
OUT="${OUT:-$(cd "$HERE/.." && pwd)/docs/screenshots}" # committed, shown in the README
SESSION="cycle-screens"
CDP="http://127.0.0.1:$CDP_PORT"

if ! targets="$(curl -sf "$CDP/json/list")"; then
  echo "No browser on $CDP. Start it with: pnpm dev:screenshots" >&2
  exit 1
fi
# Extension ID: Chrome derives an unpacked extension's ID from its absolute path
# (sha256, first 32 hex digits mapped 0-f → a-p). Live targets are added as fallback.
# preflight.js picks the one named Cycle Customiser.
DEV_BUILD="$(cd "$HERE/.." && pwd)/build/chrome-mv3-dev"
candidate_ids="$(
  { printf %s "$DEV_BUILD" | shasum -a 256 | cut -c1-32 | tr '0-9a-f' 'a-p'
    jq -r '.[] | .url | select(startswith("chrome-extension://")) | .[19:51]' <<<"$targets"
  } | sort -u | jq -R . | jq -sc .
)"

mkdir -p "$OUT"
WORK="$(mktemp -d)"
cd "$WORK" # playwright-cli writes .playwright-cli/ into the cwd
trap 'playwright-cli -s="$SESSION" detach >/dev/null 2>&1 || true; /usr/bin/trash "$WORK" 2>/dev/null || true' EXIT

playwright-cli -s="$SESSION" attach --cdp="$CDP" >/dev/null

# Wraps prelude + one script into a run-code function and runs it; prints its result.
run_script() { # <script> <cfg-json>
  local wrapped="$WORK/$(basename "$1")"
  { printf 'async page => {\nconst CFG = %s;\n' "$2"
    cat "$HERE/prelude.js" "$HERE/anonymise.js"
    if [[ "$1" == *preflight.js || "$1" == *health.js ]]; then
      cat "$1"
    else
      printf '\ntry {\n'; cat "$1"
      printf '\n} catch (error) { const lines = error.message.split("\\n"); log("FAILED:", lines[0] + (lines.find((l) => l.includes("waiting for")) ?? "").replace(/^\\s*-?/, " —")); } finally { await cleanup(); }\nreturn out.join("\\n");\n'
    fi
    printf '}\n'
  } >"$wrapped"
  playwright-cli -s="$SESSION" --raw run-code --filename="$wrapped"
}

cfg="$(jq -nc \
  --arg out "$OUT" --argjson ids "$candidate_ids" \
  --arg rentalId "${RENTAL_ID:-}" --arg storageOrderUrl "${STORAGE_ORDER_URL:-}" --arg rechnungUrl "${RECHNUNG_URL:-}" \
  '{out: $out, candidateIds: $ids, width: 1600, height: 1000, timeout: 20000,
    rentalId: $rentalId, storageOrderUrl: $storageOrderUrl, rechnungUrl: $rechnungUrl}')"

pre="$(run_script "$HERE/preflight.js" "$cfg" | jq -r 'if type == "string" then fromjson else . end')"
ext_id="$(jq -r '.extensionId // empty' <<<"$pre")"
if [[ -z "$ext_id" ]]; then
  echo "Cycle Customiser is not loaded in the dev browser (chrome://extensions is empty?)." >&2
  echo "Quit that browser and run: pnpm dev:screenshots" >&2
  exit 1
fi
jq -r '.notes[] | "note: " + .' <<<"$pre"
if [[ "$(jq '.problems | length' <<<"$pre")" != 0 ]]; then
  echo "Refusing to run, the extension has state that acts on page load:" >&2
  jq -r '.problems[] | "  - " + .' <<<"$pre" >&2
  exit 1
fi
cfg="$(jq -c --arg id "$ext_id" '. + {extensionId: $id}' <<<"$cfg")"

failed=0
for scene in "$HERE"/scenes/*.js; do
  name="$(basename "$scene" .js)"
  if (($#)); then
    match=0; for want in "$@"; do [[ "$name" == "$want"* ]] && match=1; done
    ((match)) || continue
  fi
  echo "▶ $name"
  # Quick health check first: is the extension still loaded in the dev browser?
  health="$(run_script "$HERE/health.js" "$cfg" 2>&1 || true)"
  if [[ "$health" != *'"ok"'* ]]; then
    printf '  %s\n' "$(jq -r 'if type == "string" then . else tostring end' <<<"$health" 2>/dev/null || printf '%s' "$health")"
    echo "Stopping: no scene can work without the extension." >&2
    exit 2
  fi
  # Screenshots of a scene start with its number; old ones go first so nothing stale is left.
  for old in "$OUT/${name:0:2}"-*.png; do [[ -e "$old" ]] && /usr/bin/trash "$old"; done
  result="$(run_script "$scene" "$cfg" 2>&1 || true)"
  result="$(jq -r 'if type == "string" then . else tostring end' <<<"$result" 2>/dev/null || printf '%s' "$result")"
  printf '%s\n' "$result" | sed 's/^/  /'
  if grep -q -E 'FAILED|Error' <<<"$result"; then
    failed=$((failed + 1))
    # A failed scene leaves no screenshots behind.
    while read -r path; do [[ -e "$path" ]] && /usr/bin/trash "$path" && echo "  removed $path"; done \
      < <(sed -n 's/^saved //p' <<<"$result")
  fi
done

echo
echo "Screenshots in $OUT"
((failed == 0)) || { echo "$failed scene(s) failed" >&2; exit 1; }
