#!/bin/sh
# Stamps every stylesheet and script link in the pages with that file's content hash (?v=…). GitHub Pages lets a
# browser keep assets for 10 minutes, and Safari's reload does not refetch them, so without the stamp a phone that
# had the site open just before a deploy runs the new home.js against the old home.css (2026-12-11: the scroll fix
# looked broken until the old stylesheet expired). Run it after changing anything in assets/, before committing.
set -eu
cd "$(dirname "$0")/.."
for page in index.html 404.html; do
  perl -i -pe 's{((?:href|src)="/(assets/[^"?]+\.(?:css|js)))(?:\?v=[0-9a-f]+)?"}{"$1?v=" . substr(`shasum "$2"`, 0, 8) . "\""}ge' "$page"
done
grep -ho '"/assets/[^"]*?v=[^"]*"' index.html 404.html
