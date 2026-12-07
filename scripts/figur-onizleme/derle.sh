#!/bin/sh
# Önizlemeyi derler: /tmp/figur/index.html (tarayıcıda açılır)
cd "$(dirname "$0")/../.."
mkdir -p /tmp/figur
npx esbuild scripts/figur-onizleme/${GIRIS:-giris}.tsx --bundle --outfile=/tmp/figur/app.js --platform=browser --format=iife \
  --alias:react-native=react-native-web --resolve-extensions=.web.tsx,.web.ts,.web.js,.tsx,.ts,.js \
  --main-fields=browser,module,main --define:__DEV__=false --define:process.env.NODE_ENV='"production"' \
  --define:global=window --jsx=automatic --loader:.js=jsx --log-level=error
printf '<html><body style="margin:0"><div id="k"></div><script src="app.js"></script></body></html>' > /tmp/figur/index.html
