#!/bin/bash
# Slaže Bela.ipa bez Maca: u postojeću datoteku s Maca stavi današnje datoteke igre i broj verzije. Dio složen na Macu ostaje isti.
#   ios/bez-maca.sh [polazna.ipa] [cilj.ipa]     bez ičega: mijenja ../Bela.ipa
# Odbije ako se od zadnje datoteke s Maca promijenio sam iPhone dio: tada treba .github/workflows/iphone.yml.
set -euo pipefail; cd "$(dirname "$0")"
FROM=$(realpath "${1:-../Bela.ipa}"); TO=$(realpath -m "${2:-../Bela.ipa}"); V=$(sed -E 's/.*"v": *"([0-9.]+)".*/\1/' ../verzija.json); W=$(mktemp -d); trap 'rm -rf "$W"' EXIT
MAC=$(git log -1 --format=%H --author='github-actions\[bot\]' -- ../Bela.ipa); [ -n "$MAC" ] || { echo "Ne nalazim nijednu Bela.ipa s Maca."; exit 1; }
git diff --quiet "$MAC" -- Bela.swift Info.plist izradi.sh ../icon-512.png || { echo "Promijenjen je iPhone dio (od ${MAC:0:7}): ovu verziju mora složiti Mac."; exit 1; }
unzip -q "$FROM" -d "$W"; A="$W/Payload/Bela.app"; rm -rf "$A/www"; mkdir -p "$A/www/fonts" "$A/www/cards/hrv"
eval "$(grep -E '^  cp \.\./' izradi.sh)"          # isti popis datoteka kao na Macu
python3 -I - "$A/Info.plist" "$V" <<'P'
import plistlib, sys
f, v = sys.argv[1:]; s = open(f, encoding="utf8").read(); old = plistlib.loads(s.encode())["CFBundleShortVersionString"]; a = f"<string>{old}</string>"
assert s.count(a) == 2, "broj verzije u Info.plist nije na dva mjesta"
s = s.replace(a, f"<string>{v}</string>"); p = plistlib.loads(s.encode()); assert p["CFBundleShortVersionString"] == p["CFBundleVersion"] == v; open(f, "w", encoding="utf8").write(s)
P
(cd "$W" && zip -qry -X new.ipa Payload); mv "$W/new.ipa" "$TO"; ls -l "$TO"; echo "Bela.ipa $V, iPhone dio s Maca iz ${MAC:0:7}"
