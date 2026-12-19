#!/bin/sh
# Builds the browser previews and the design system page, and publishes them to Vercel
# (project "snoraire", https://snoraire.vercel.app). Replaces the old GitHub Pages workflow.
#   /v1/             pilot
#   /v2/             full prototype
#   /design-system/  shared by v1 and v2
set -e
cd "$(dirname "$0")/.."

npm run preview

rm -rf .vercel-site/v1 .vercel-site/v2 .vercel-site/design-system
mkdir -p .vercel-site
cp -R preview-dist/. .vercel-site/
printf '<!doctype html><meta http-equiv="refresh" content="0; url=v2/"><a href="v2/">Snoraire</a>\n' > .vercel-site/index.html

cd .vercel-site
[ -f .vercel/project.json ] || vercel link --yes --project snoraire
vercel deploy --prod --yes
