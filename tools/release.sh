#!/usr/bin/env bash
# ออกเวอร์ชันใหม่: build → สร้างภาพ/ตัวอย่างคู่มือจากการรันจริง → build อีกครั้ง → ทดสอบ → สำเนา versions/
# ใช้: tools/release.sh 2.2 "14 ธ.ค. 2569"
set -euo pipefail
VER="$1"; DATE="${2:-}"
cd "$(dirname "$0")/.."
python3 tools/build.py "$VER" "$DATE"
[ -f icons/icon-512.png ] || node tools/make_icons.js icons
node tools/make_help.js
python3 tools/build.py "$VER" "$DATE"
for t in tests/v2141.test.js tests/v2140.test.js tests/v2136.test.js tests/v2135.test.js tests/v2134.test.js tests/v2133.test.js tests/v2132.test.js tests/v2131.test.js tests/engine.test.js tests/v2test.js tests/v21test.js tests/v22test.js tests/v22mp.test.js tests/v22ax.test.js tests/v22conn.test.js tests/v23mobile.test.js tests/v24dual.test.js tests/v241report.test.js tests/v25loads.test.js tests/v251editor.test.js tests/v252layout.test.js tests/v253verify.test.js tests/v253auto.test.js tests/v254opts.test.js tests/v255joint.test.js tests/v26merge.test.js tests/v27model.test.js tests/v28send.test.js tests/v281sec.test.js tests/v282mdl.test.js tests/v29.test.js tests/v291.test.js tests/v292.test.js tests/v292bolt.test.js tests/v293.test.js tests/v294.test.js tests/v295.test.js tests/v297.test.js tests/v298.test.js tests/v299.test.js tests/v299t.test.js tests/v2911.test.js tests/v2911dir.test.js tests/v2911con.test.js tests/v2912.test.js tests/v2100.test.js tests/v2103.test.js tests/v2110.test.js tests/v2111.test.js tests/v2120.test.js tests/v2130.test.js; do
  [ -f "$t" ] && { echo "== $t"; node "$t" index.html; }
done
mkdir -p versions
cp index.html "versions/Anchor_Support_Design_v${VER}.html"
echo "released v${VER} → versions/Anchor_Support_Design_v${VER}.html"
