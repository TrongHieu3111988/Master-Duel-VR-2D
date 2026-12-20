#!/bin/bash
# Usage from repo root with V26_BASE pointing to an unmodified 660d0a5 checkout.
set -euo pipefail
export LUA_ROOT="$(realpath "$LUA_ROOT")"
export OUT="$(realpath "$OUT")"
scratch="$(mktemp -d)"
trap 'rm -rf "$scratch"' EXIT
cp -r dist qa "$scratch"
ln -s "$PWD/node_modules" "$scratch/node_modules"
cp "$V26_BASE/dist/world/framing26.mjs" "$scratch/dist/world/legacyLens.mjs"
cd "$scratch"
sed -i "1i import {tracking} from './legacyLens.mjs'" dist/world/scene.mjs
sed -i 's/T.MathUtils.lerp(rig.A.lane,rig.B.rival,b)/-.21+.38*b/;s/T.MathUtils.lerp(rig.A.rival,rig.B.lane,b)/.21-.38*b/;s/track?lens(C,L,b,gap,camera.aspect,rig)/track?tracking(C,L,b,gap,camera.aspect)/' dist/world/scene.mjs
node qa/composition26.mjs >"$OUT/composition.log" 2>&1
node qa/film23.mjs --bench >"$OUT/bench.log" 2>&1
