#!/bin/bash
# Rehace las imágenes fijas de los pedestales: `bash scripts/relieve/fijas/hacer.sh` (todas) o con las obras que se quieran.
# Hay que hacerlo si cambia el pedestal, un recorte, o su apoyo o su vista en `modelos.ts`.
set -e
cd "$(dirname "$0")/../../.."
t=$(mktemp -d); trap 'kill $servidor 2>/dev/null; rm -rf "$t" scripts/relieve/fijas/bultos.js' EXIT
python3 - <<'P'
import re
m = open('src/features/escultura/modelos.ts').read()
m = re.sub(r"require\([^)]*\)", '0', m[m.index('const NORMAL'):m.index('export const bultoDe')])
open('scripts/relieve/fijas/bultos.js', 'w').write(m.replace(': Record<string, Bulto>', '').replace('const BULTOS', 'export const BULTOS'))
P
obras=("$@"); [ ${#obras[@]} -gt 0 ] || mapfile -t obras < <(grep -o "^  'obra-[0-9]*': {" scripts/relieve/fijas/bultos.js | grep -o 'obra-[0-9]*')
cp assets/modelos/*.webp "$t"
npx esbuild scripts/relieve/fijas/escena.js --bundle --format=esm --outfile="$t/escena.js" --log-level=error
echo '<!doctype html><canvas></canvas><script type="module" src="escena.js"></script>' > "$t/index.html"
python3 -m http.server 8124 --directory "$t" >/dev/null 2>&1 & servidor=$!
sleep 1
NODE_PATH=${NODE_PATH:-$(npm root -g)} node scripts/relieve/fijas/capturar.cjs "$t" "${obras[@]}"
for o in "${obras[@]}"; do
  python3 -c "import sys; from PIL import Image; Image.open(sys.argv[1]).convert('RGBA').save(sys.argv[2], quality=88, alpha_quality=90, method=6)" "$t/$o.png" "assets/modelos/$o-peana.webp"
done
echo "${#obras[@]} pedestales"
