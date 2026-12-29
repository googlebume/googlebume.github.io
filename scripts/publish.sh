#!/bin/sh
# Builds the page and sends only the result to the branch gh-pages, which GitHub Pages serves. Run: pnpm publish:page
set -e
cd "$(dirname "$0")/.."
pnpm build
touch dist/.nojekyll
index=$(mktemp -u)
tree=$(GIT_INDEX_FILE=$index sh -c 'git --work-tree=dist add -A -f . && git write-tree')
rm -f "$index"
git push -f origin "$(git commit-tree "$tree" -m 'Published page')":refs/heads/gh-pages
