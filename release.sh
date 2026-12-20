#!/usr/bin/env bash
set -euo pipefail

repo="maxpapin2015/qpteam.github.io"
base="$(cd "$(dirname "$0")" && pwd)"
files="$base/originals"

publish_release() {
  local name="$1" tag="$2" version="$3" file="$4" notes="$5"
  gh api --method POST "repos/$repo/releases" \
    -f "tag_name=$tag" \
    -f "name=$name $version" \
    -f "body=$notes" >/tmp/qp-release.json
  local release_id
  release_id=$(jq -r '.id' /tmp/qp-release.json)
  gh api --method POST "repos/$repo/releases/$release_id/assets?name=$file" \
    -H "Content-Type: application/octet-stream" \
    --input "$files/$file" >/dev/null
  jq -r '"Asset: \(.html_url)"' /tmp/qp-release.json
}

publish_release "QPBOT" "qpbot-v1.2.0" "1.2.0" "qpteam.qpbot.geode" "Glass UI and improved macro recording; async render pipeline; Edit TPS Target/Actual TPS panel; macro tools and visual effects."
publish_release "QPTOOL" "qptool-v0.7.0" "0.7.0" "qpteam.qptool.geode" "Text, photos, GIFs and spinning 3D models built from editor objects."
publish_release "QPHACK" "qphack-v1.1.0" "1.1.0" "qpteam.qphack.geode" "All-in-one mod menu with macro bot, Safe Mode, visuals, hitboxes, practice tools, labels, render and more."
