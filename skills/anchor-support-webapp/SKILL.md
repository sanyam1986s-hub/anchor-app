---
name: anchor-support-webapp
description: Use when continuing the Anchor & Support Design web app (repo sanyam1986s-hub/anchor-app, live https://sanyam1986s-hub.github.io/anchor-app/) — ACI 318-25 Ch.17 anchors, auto anchor design, multi-point anchors, steel supports T1–T5 with 2D/3D analysis, major/minor axis, AISC 360-22 checks, connection Auto/locks/library, in-app manual, mobile PWA, version release.
---
# Anchor & Support Design web app

## Layout
- `index.html` — single self-contained offline file (Thai UI, kg-cm). Contains original anchor engine + DOCS_DATA (base64 PDFs, ~3.4 MB line — never print it).
- `src/support-engine.js` — pure calc (sections, Frame2D solver, templates T1–T5, AISC checks, DG1 plate, weld, bolts). No DOM.
- `src/support-ui.js` — Support tab UI (design/check modes, SVG diagrams, detail report, send-to-anchor).
- `src/anchor3d.js` — reusable Canvas 3D viewer (`Anchor3D.create(canvas).setScene(scene)`).
- `src/anchor-ext.js` — anchor tab extras: 3D view button, auto anchor design mode, ETABS Joint Reactions import, app tabs.
- `src/anchor-layout.js` (v2.1) — anchor layout auto-design: grid nx×ny/sx/sy/ox/oy/plate edge with 🔒 locks (`window.AnchorLayout`), per-side concrete edges dL/dR/dT/dB → panelW/H + `window.ANCHOR_PLATE_C`, live re-design (debounced), instant check list with full substitution + fix buttons (`fixes()/applyFix(i)`), dual 2D plan + 3D card (`#dualCard`), Thai materials injected into anchor tab (steelGrade, `#fcPreset`, `#matDetA`).
- `src/support.css`, `src/theme.css` (v2.2 sci-green theme, cmdbar, 3-step tabs, gold hover, 3D/connection styles), `src/help.css`, `src/mobile.css` (v2.3), `src/ui24.css` (v2.4 hover/selected = bigger + pink text, language bar). `tools/build.py VERSION "DATE_TH"` inlines all src into index.html between markers (idempotent); JS order: support-engine, anchor3d, support3d, support-ui, support-conn, anchor-ext, anchor-layout, console, anchor-points, help-data, help, mobile, i18n.
- `src/console.js` (v2.2) — command bar, status light, log, KPI cards, ⚡ auto / ▶ command mode (Ctrl+Enter), 3-step tabs (step/free) for Anchor + Support.
- `src/anchor-points.js` (v2.2) — multi-point anchors from Support (A + D sent together, own spacing each, view one/all).
- `src/support3d.js` (v2.2) — `Support3D.create(canvas)/buildScene(cfg,an,pcs)`: extruded real sections (major/minor), wall/slab, plates, anchors, loads; mouse + touch (1 finger rotate, 2 finger pinch/pan; `project(p)` for tests).
- Support engine v2.2: `orientSec(sec,'minor')` for H/C (swaps Ix/Iy, Sx=Iy/c, Zx=Zy via `plasticZyC`, depth=bf); minor flexure AISC F6 (Mp=min(FyZy,1.6FySy), FLB F6-2/3, no LTB), shear G6 (Aw=2bf·tf, kv=1.2, φ0.9); weld/end plate per axis. UI: per-group `sp_ax_<g>` select (H/C only).
- `src/support-conn.js` (v2.2) — connection card 3: all fields Auto standard values (`SupportUI.STD` ed 5, ed2 5, nut clearance 4, s ≥ 10, B ≥ 20, N ≥ 20 in 5 cm steps; tp/weld from tables, weld ≥ J2.4 min; bolts M12–M24, min 2), typing locks 🔒 (`st.lock`), symbol tags + clickable symbols in SVG (`.cn-sym[data-f]` → quick edit `#cnQuick`), figure click → modal `#cnModal` 2D/3D, library in localStorage `spConnLib` (save/use/delete/export/import, Buddhist dates). `validate(cfg)` marks `.sp-badval` + log warnings.
- Help (v2.2): `help/manual.html` (template; must contain `data-ver="<VER>"` changelog or build fails), `tools/make_help.js` runs real examples → `src/help-data.js` ({{FIG:x}}/{{EX:x}} placeholders), `src/help.js` renders 📖 tab. Rule (user): every update must update the manual: step-by-step usage with figures, an example for every tool, real worked example with site values.
- Mobile/PWA (v2.3): `src/mobile.js` (`MobileApp`: bottom nav `#mbNav`, install sheet per platform iOS/Android/LINE in-app/offline file, SW register + update toast, `#anchor/#support/#help` deep links), `src/mobile.css` (≤760px app layout, 16px inputs, 44px targets, safe-area). build.py writes `manifest.webmanifest`, `sw.js` (from `src/sw.template.js`, cache `anchor-design-v<VER>`), embeds `icons/apple-touch-icon.png` + favicon; `tools/make_icons.js icons` draws icons (192, 512, maskable 512, apple 180, favicon 64). GitHub Pages must serve index.html + manifest.webmanifest + sw.js + icons/ from repo root.
- 2D↔3D consistency (v2.4): `Anchor3D` scene has `mount:'wall'|'floor'` (wall = concrete face vertical facing viewer via (x,y,z)→(x,−z,y); X right, Y up, N toward viewer = same as 2D plan), `edges{ca1L..}` drawn on the face where 2D draws them, forces from bolt-group centroid with length 0.32·max(W,H), `setView('plan')`. `Anchor3D.memberFootprint(m,cx,cy)` is shared by 2D plan overlay (`AnchorExt.planSteel`) and 3D (axis 'y' = depth along Y; v2.3 bug drew axis y like x). `window.ANCHOR3D_MOUNT` set by Support `loadPlate` (face), saved per point in AnchorPoints. Dual card modes 2d/3d/both/off (`AnchorLayout.setDualMode`, localStorage anchorDualMode).
- Language (v2.4): `src/i18n.js` `I18N.set('en'|'th')` phrase dictionary (longest first, only when not glued to other Thai letters), keeps original text per node, MutationObserver translates re-rendered content, skips #helpApp/inputs; canvas labels via `I18N.tr` in anchor3d/support3d halo(). Add new UI strings to the dictionary `D`. Flags + status pill `#langBar/#langStatus` in header.
- `tests/engine.test.js` (node) — statics checks of solver/templates.
- `tests/v2test.js`, `v21test.js`, `v22test.js`, `v22mp.test.js`, `v22ax.test.js`, `v22conn.test.js`, `v23mobile.test.js`, `v24dual.test.js`, `v241report.test.js`, `v25loads.test.js` + `tests/harness2.js` (jsdom; `load(path,url)` — pass an https url for localStorage/SW logic): `node tests/X.js index.html`. Canvas PNGs via @napi-rs/canvas (/home/user/testenv/node_modules).

## Workflow (every change)
1. Edit `src/*`, never hand-edit inlined blocks in index.html.
2. Update `help/manual.html` (section + figures + example + changelog `data-ver`) and `tools/make_help.js` for new figures.
3. Release: `bash tools/release.sh 2.x "วว ดด ปปปป(พ.ศ.)"` = build → make_help → build → all tests → copy `versions/Anchor_Support_Design_v2.x.html`. Also compare anchor baseline numbers (default DCR 1.954, castin 0.106, near edge 1.002, mech 0.484, class10.9 0.437).
4. Commit + push main (GitHub Pages deploys; push.negotiate=true), back up versioned HTML to Google Drive, report results in Thai (version, tests, problems fixed, unverified items, live URL). D:\Claude_Project is not reachable from the cloud.

## Engineering conventions
- ACI 318-25 Ch.17 fixes in v1.1 (cNa uses τuncr, ANc/ANa/AVc caps, hef', ca1', ψc, ψcp, blowout corner/group, pullout φ 0.65 PI).
- Support: LRFD combos U1 1.4D, U2 1.2D+1.6L(H as live), S = D+L for deflection (L/xxx editable).
- Wall plate: normal = Rx, shear = Ry; floor plate: normal = Ry, shear = Rx. Reaction Mz>0 → top (wall) / left (floor) tension.
- Send-to-anchor: tension row anchors only, Nua = DG1 Tu, Vua = full shear (conservative); uplift → all anchors with e'N.

## Thai materials (v2.1, support-engine.js)
- `STEEL_TABLE`/`STEEL_MAT`: มอก.1227 SS/SM, มอก.1228 SSC400, มอก.107 STK/STKR, ASTM A36/A572/A992/A500/A53, SR24 — values in ksc (MPa×10.197, rounded 10). `fyAt(key, t_cm)` gives Fy by thickness (≤1.6, ≤4.0, >4.0 cm).
- SS400 = Fy 2500 / Fu 4080 ksc (changed from 2450/4100 in v2.0).
- `BOLT_GRADES` add ISO 898-1 4.6/5.6/8.8/10.9, JIS F10T; `ELECTRODES` E60/E70/E4303/E4316/E4916/E80; `CONCRETE_TH` cylinder↔cube (approx.); `ANCHOR_MAT_TH` JIS B1220 ABR/ABM, SS400 rod, 5.6, A193 B7, SR24, SD30/40/50.
- ACI 17.9.2 minimum geometry in anchor-layout: cast-in s 4da c 6da; mechanical s 6da c 8da; adhesive s 6da c 6da (product ESR may govern).

## v2.4.1 — Anchor check report short/full
- `#lyCheck` (anchor-layout.js `refresh`): rows stored as `{pass,html}`; module flag `repFull` (default false = short: failed rows + one "✅ ผ่าน N ข้อ (ซ่อนไว้)" line). Toggle button `.ly-rep[data-rep]`. Box has `data-fail/data-pass/data-total` and class `rep-short|rep-full`.
- Auto-collapse (`repFull=false`) on ✔ นำไปใช้ and at the end of `autoDesign` (also live ⚡ mode). `beforeprint` shows full, `afterprint` restores.
- Counts for KPI/step/points summary read `lyCheck.dataset.fail` (old ❌ text count over-counted by 1 because of the header). API `AnchorLayout.setReport(full)`, `reportFull()`.
- Version labels may be x.y.z (v2test regex allows patch).

## v2.5 — Load Case / Load Combination / member loads (ETABS-style) + command tooltips
- Engine (`support-engine.js`): `LOAD_CASES` (D,L fixed; W wind; E seismic), `CASE_TYPES`, `COMBO_SETS` = `ASCE7-LRFD` (U1–U7 + S, default → U1,U2,S as before), `ASCE7-ASD` (A1–A8 serv), `TH2566` (กฎกระทรวง 2566 ข้อ 7 T1–T5 ult, ข้อ 6 TS1–TS6 serv). Combo `{id,f:{D:..,L:..,W:..},type:'ult'|'serv',ref}`; `comboFactor(c,k)` also reads old fD/fL. `expandCombos(list,{cases,hasLoad,rev})` skips combos whose W/E/other case has no load and adds ± mirror (`id+'−'`). `analyze` takes `mload:[{member,type:'P'|'U',dir:'G'|'GX'|'GY'|'L1'|'L2',v,a,b}]` (v kg or kg/cm, a/b cm from node i; G = gravity +down) with fixed-end forces, diagram stations at load points. `makeLoadCase(model,loads,combo,sw,{mloads})` with user units (P kg, U kg/m, rel 0–1 or cm).
- UI (`support-ui.js`): `CBS(cfg)/ULT/SRV` replace every `SE.COMBOS`; cfg carries `combos, mloads, cases` from `SupportLoads.part(tpl)`; deflection = worst serv combo (`dfs[].combo`); combo select rebuilt after each compute.
- `src/support-loads.js` (built after support-ui): card `#spLoadDefs` "1ก." 3 tabs (combo/case/mload), localStorage `spLoadDefs_v25` `{v:1,set,rev,cases,combos,ml:{T1:[..]}}`, undo stack (no confirm()). SVG overlay `SupportLoads.svg()` = arrows coloured by case type + transparent `.sp-mhit[data-mem]` lines; click → popup `#ldPop` (Add / Replace existing (same case+member) / Delete existing, ✔ ตกลง / นำไปใช้ / ปิด, Esc). Test helpers `_reset/_set/_state`.
- `src/ui-tips.js` (built last): `UITips.REG` regex→[icon,name,usage]; scan adds icon if a button has none + `data-tip="name|usage"`; title attrs moved to data-tip (observer watches title); tooltip `#uiTip` on hover (hover-capable pointers) or keyboard focus; text via I18N.tr.
- Manual: 7.5, 7.6, example 3 (§9ก.) generated in make_help (T3 + TH2566 + W uplift 40 kg/m GY on AB,BC + D 40 kg point at 0.5 AB; hand check ΣRy(T3)−ΣRy(T3−) = −2×1.6×W).

## v2.5.1 — click-select / double-click full-screen editor + single Anchor view
- `anchor3d.js`/`support3d.js`: polygons carry `key` ('concrete'|'plate'|'member'|'bolt:i' / 'mem:<id>'|'plate:<node>'); `select(k)` paints pink [224,33,138] alpha 1, others ×0.28; `pick(x,y)` two-pass (solid alpha≥0.6 first); click (≤5 px move) → `onPick`, dblclick → `onDbl`. Track `down` INSIDE the existing pointerdown handler (tests' fake addEventListener keeps one handler per type — a second listener broke v23mobile pinch).
- `src/anchor-editor.js` (after anchor-points): `.ae-hit` layer on `#diagram` (plan view) and `#dualPlan` (only when `dataset.view==='plan'`); `AnchorEditor.open/close/select/refresh/state/merge`. Overlay `#aeFull` moves the real `.plan-flex` (coord table + diagram) in, mirrors `[data-mir]`, live ratio, closebar (autoclose / force / back). `state()` uses `AppConsole.state.last` while manual mode has held edits. `auto()`: autoDesign → unlock size/hef → if still failing and `AnchorLayout.isCustom()` → `AnchorLayout.regrid()` + autoDesign; autoclose closes only if ok.
- Single view (merge): bolt layout card gets `#boltCard.ae-src` (display:none!important, printed via @media print without diagram); `#dualTools` row in `#dualCard` holds 📍 แก้ไขตำแหน่ง Bolt (`data-ae-open="bolt"`) + diagForceSel/forceValBtn/labelModeBtn/dimToggleBtn (moved into the editor viewbar while open, back on close); `#geomSummary` under the dual card. Dual modes now 2d/secX/secY/3d/both/off (`dualPlan.dataset.view`). console.js goTo('coordTable') opens the editor, 'diagram' → dualCard; cmd3d → setDualMode('3d').
- `src/support-editor.js`: `.sp-mhit`/`.sp-phit` click = select, dblclick = `#seFull`; LOCK_OF unlock for failing plates/joints then design mode.
- Tests: `tests/v251editor.test.js` (fake canvas Proxy); v24dual expects 6 mode buttons. Manual 5.6–5.7, 7.7 with real T3 values (`ed_*` in make_help: move bolt #1 to 3 cm from edge → 2 layout fails → autoclose regrids).

## v2.5.2 — จัดหน้า Support (src/support-layout.js)
- โมดูลใหม่ `src/support-layout.js` (build.py ต่อจาก support-editor.js) ย้าย DOM หลัง shell สร้างเสร็จ — ไม่แตะการคำนวณ id เดิมทุกช่อง
- `#spTpls` อยู่ใน `.sp-tstrip` (◀ ▶ `data-tnav`) class `sp-ttabs` = flex แถวเดียว overflow-x:auto
- `#spInTabs.sp-intabs` > `.sp-inhead` (`.sp-intab[data-in=p1|p1a|p2|p3]`, `[data-intog]`) + `#spInBody` > การ์ด `.sp-inpane[data-inpane]` (ซ่อนด้วย `.sp-tabhide`) · localStorage spInTab / spInOpen / spResView
- `#spResCard` อยู่ถัดการ์ดแบบจำลอง: `#spVerdict` + `#spResBrief` (สร้างจาก `SupportEditor.state().rows`, ปุ่ม `data-sb-edit` / `data-sb-auto`) + `#spResFull` (`#spSummary` + `#spReact`) · การ์ดผลตรวจรวมเดิมถูกลบ
- console.js: cardsOf ให้ spResCard = ขั้น 2 · refreshSteps นับการ์ดใน `.sp-intabs>.sp-inbody>.card` · goTo เปิดแท็บ/มุมมองที่มีเป้าหมาย แล้วสลับขั้นตามการ์ด
- `SupportEditor.auto` export แล้ว · API: `SupportLayout.{setTab,setOpen,setView,brief,tab,open,view}`
- ทดสอบ: tests/v252layout.test.js (อยู่ใน release.sh) · คู่มือข้อ 7.8 รูป 8ซ–8ฏ (make_help บล็อก v2.5.2)

## v2.5.3 — φ Table 17.5.3 · A_brg · ตารางผลตรวจฝังในรูป (src/anchor-restable.js)
- φ มาจาก `phiSet(atype)` เท่านั้น (index.html หลัง PHI): steel เหนียว 0.75/0.65 เปราะ 0.65/0.60 (`STEEL_GRADES[*].duct`, override `#steelDuct`); Cast-in breakout/pullout/blowout 0.70; post-installed Cat 1/2/3 (`#anchorCat`) 0.65/0.55/0.45; breakout V / pryout 0.70. รายงานต้องอ่าน `steps.phi.*` ห้ามเขียนตัวเลข φ ตายตัว.
- `ANCHOR_SIZES.Abrg = 0.866·sNut² − π·d²/4` (M12 3.06, M16 4.30, M20 5.73, M24 10.0 cm²). Blowout เฉพาะ Cast-in. ψc,P = 1.0 เมื่อ cracked หรือ post-installed.
- ตารางผลตรวจ: `AnchorResTable.{refresh,goCalc,rowData,setRows,setOn}` วาด `<g id="dtSvg">` ต่อท้าย `#dualPlan` (ขยาย viewBox เก็บค่าเดิมใน `dataset.vb0`) + `api.overlay` ใน anchor3d วาดบน canvas; dblclick → `goCalc(key,lc)` เปิด `#detailSteps details` ตามคำนำหน้า ("4." "5A." "5B." "6." ...). แถวเก็บใน localStorage `dualTblRows2`/`dualTblOn`.
- autoDesign ตัดกิ่ง "hopeless": ถ้าทุก strategy ที่ (pattern,size,h) แพ้เพราะโหมดที่ไม่ขึ้นกับ hef (steel T/V, breakout V เมื่อ h ≥ 8da) → break วง hef + ใส่เหตุผลใน `why`.
- ทดสอบ: `tests/v253verify.test.js` (คำนวณมือ psi/in/lb 7 กรณี 63 ค่า + AISC F2/E3/G2/H1 + ตารางฝัง) · `tests/v253auto.test.js` (24 กรณีสุ่ม Anchor + Support T1–T5, limit 30 s/กรณีใน jsdom, `ONLY=` filter).
- ถัดไป v2.5.4: UI แบบ SA2D (menubar + ribbon `.igrp` + step tabs + dialog ตั้งค่า แทน Design input ในหน้า).

## v2.5.4 — ชุดทางเลือก Auto ±2 + แผ่นครอบ Bolt (src/anchor-layout.js)
- `autoDesign({collect:true})` ปิดการตัดกิ่งข้ามผัง เก็บแบบผ่านถูกสุดของแต่ละผัง (`perKey`, คงผังเดิม → ต่อขนาด) แล้วคืนค่าเดิม
- `designOptions()` เรียงตาม n แล้วต้นทุน → หน้าต่าง Auto ±2 (≤5 แบบ) · ประเมินแต่ละแบบ: `plateReq` (DG1 t = 2.11√(T·x/(b·Fy)) สองแกน, Member จาก `ANCHOR3D_MEMBER`), `boq` (ยาว Anchor, รูเจาะ, กาว, น้ำหนัก) · UI `#lyOpts` การ์ด + ตาราง · `useOption(i)` นำไปใช้และ 🔒 ค่า
- `applyL` แผ่น = (n−1)s + 2pe + 2|o| (เดิมไม่รวม o → Bolt หลุดแผ่น) · `fitPlate()` ครอบ Bolt (มี Member ขยายสมมาตร, ไม่มีย้ายศูนย์แผ่น) ใช้ในปุ่มแก้และ autoDesign แบบคงผังเดิม
- ทดสอบ: `tests/v254opts.test.js`

## v2.5.5 — popup จุดต่อ Bolt 2 ขั้น + คำสั่ง 🔄 อัปเดต/ตรวจสอบ แยกจาก ✔ ปิด
- Engine (`src/support-engine.js`): `BOLT_EMIN` (Table J3.4M), `holeDia` (d+2 มม. ≤M24), `JOINT_PATTERNS` (gusset L1/L2/G/C/std · endplate X4/X8/F4/F6/C/std), `jointPattern(type,p,sec)` → `{pat,d,nl,nc,s,g,e,es,pf,B,H,pts}` พิกัดเทียบกึ่งกลางแผ่น (gusset y = ตามแรง · endplate y+ = ฝั่งดึง), `jointGeoCheck(type,{db,grade,t,Fu},geo,{Pu}|{M,V,N},sec)` → `items` k = s/e/smax/v/b/t/tp + `steps` แทนค่า + `ratioF` (ส่วนขึ้นกับแรง ใช้เลือกกรณีวิกฤตเมื่อ ratio เท่ากัน). l_c ต่อดอกใช้ค่าน้อยของสองทิศ (แรงกลับทิศได้). endplate Tb = M·ymax/Σ(y−ȳ)² + N/n, tmin Eq. 9-30a ใช้ Fu, p = B/จำนวนดอกในแถวนอกสุด.
- support-ui: รูปแบบเก็บใน `<input type=hidden id=sp_bgeo>` (JSON) ใน `#spJointIn` (`jointBtn()`), `readGeo()` → `cfg.bolt.geo` และ `n = pts.length`; `jointChecks` ใช้ `jointGeoCheck` เมื่อมี geo (`chk.geo=true`); autoConn แบบมี geo วน pattern/nl/d/t (กำหนดเองคงพิกัด); export `_jointChecks,_ult,ensureOpt,readGeo`.
- `src/support-joint.js` (build หลัง support-editor): `SupportJoint.{open(node),close(force),apply,auto,summary,checkOf,draft,applied,go,choose}`; ร่าง (draft) ตรวจทุก ULT combo ด้วย `an` ล่าสุด (แรงในโครงไม่ขึ้นกับ Bolt); `apply` เขียน sp_bd/bg/btp/pf/bn/bgeo + ล็อก 🔒 + `SupportUI.compute()`. สัญลักษณ์ `.sp-jhit[data-joint]` วาดใน support-loads overlay; editor: dblclick → popup, แถว ratio key `joint:<node>`.
- คำสั่ง 🔄: `SupportEditor.upd()` / `AnchorEditor.upd()` (Ctrl+Enter) + `dirty` flag (listener capture ก่อน onMirror ที่ stopPropagation) · ปิดขณะ dirty → แถบ `#seUpdBar/#aeUpdBar` ก่อนแถบไม่ผ่าน · โหมดกดคำสั่ง: คัดลอกค่าจาก mirror ใน AppConsole.dirty แล้ว `AppConsole.run`.
- ทดสอบ: `tests/v255joint.test.js` (มือ J3.3/J3.4/J3.10/J3.7) + ปรับ `tests/v251editor.test.js` ให้กด 🔄 ก่อนปิด.
- (v2.6 ทำแล้ว ดูด้านล่าง)

## v2.6 — แผ่นยึดซ้อน → แผ่นรวม · ดับเบิลคลิกแก้ไขทางเลือก · ดับเบิลคลิกที่ว่างในรูป
- Engine: `plateGap(yA,NA,yD,ND)` (+ = ช่องว่าง, − = ซ้อน), `mergeForces(parts,yc)` → `{Rx,Ry,Mz}` โดย Mz = ΣMz − Σ(y−yc)·Rx (Mz ทวนเข็ม +), `mergedPlateCheck(pl{B,N,tp,Fy,fc,A2A1,ed,ed2,nPerRow,yc},parts[{id,y,R,dep,wid,sec}])` = plateCheck DG1 (sec หลอก) + หนาแบกทานจากผิวชิ้นส่วนใกล้ขอบอัด + หนาแถวดึง 2.11√(T·x/(B·Fy)) x จากชิ้นส่วนใกล้สุด.
- support-ui: `#spMergeIn` ใน `#spPlate2` (hidden `#sp_merge`: ''=auto, '1', '0'; ฟิลด์ sp_mB/mN/mtp/mn อยู่ใน AUTO_F), `mergeInfo(cfg,md)` (on = '1' หรือ auto & gap<0; close = gap<MERGE_GAP 10 cm), `mergedEntry` (pcs ตัวเดียว merged:true, nodes, parts, at, worst combo + รอยเชื่อมตรวจแยกทีละจุด `wOk`), `autoMerge` (N จากช่วงชิ้นส่วน + 2(cNut+ed), B ≥ wid+5, t บางสุดที่ผ่าน), `mergeCompare` → `st.mcmp` ตาราง `#spMergeCmp` (`mergeHtml`), ปุ่ม `[data-spm]` (document click) → `setMerge`. `plateChecks(cfg,an,forceSep)`. loadPlate ใช้ `mergedAt`. support-conn: PART_F.M + fk 'M'; support-loads วาด `.sp-pmerge`.
- anchor-layout: `editOption(i)` snapshot → useOption → AnchorEditor + `AnchorEditor.banner(html,acts,onClose)` (`#aeOptBar`) ✔ ใช้ในแบบ = upd แล้ว close · ↩ ยกเลิก = restore ค่า + lock + custom; dblclick `.opt-card[data-i]`/`.opt-tbl th[data-i]` และปุ่ม `data-opt="edit"`.
- ดับเบิลคลิกที่ว่าง: viewer 3D เรียก `api.onDblEmpty(e)` (คืน true = จัดการแล้ว) ก่อน setView('iso'); SVG 2D (spSvg/dualPlan/diagram) dblclick ที่ว่าง → `open()`.
- ทดสอบ `tests/v26merge.test.js` (มือ: M = H·Rx แรงคู่ pin, P/V รวม, treq = max(tb,tt), น้ำหนัก, ปุ่ม, editOption ยกเลิก/ใช้, dblclick ที่ว่าง).

## v2.7 — ข้อมูลออกแบบในแท็บแบบจำลอง 2D · Assign · หน้าแก้ไข 3 ขั้น · Model
- support-layout.js: `#spInTabs` ย้ายไปอยู่ในการ์ดแบบจำลอง (`cardWith('#spSvg')`) หลัง h2 · หัวข้อ “📝 ข้อมูลออกแบบ (Assign)”.
- src/support-model.js ใหม่ (build.py ใส่หลัง support-layout.js): แถบ `#spMdlBar` (data-sm new/save/lib/jlib) · แถบ `#spAssign` (mirror `data-m` → index ใน `box.__reg`, dispatch event เดิม) refresh ผ่าน `SupportEditor.onSelect` + wrap `SupportLoads.afterCompute` · popup `#smPop` 3 ขั้น (`openPop(n)/popGo/closePop`, dblclick `.sp-tpl`) · คลัง `#smLib` (Model | จุดต่อ) · localStorage `spModels.v1` / `spJoints.v1` · `window.SupportModel` = openPop, saveModel, loadModel, dupModel, delModel, exportAll, importText, saveJoint, applyJoint, list, joints.
- support-ui.js: `typeOptions(g)` (ขนาดเบาสุดที่ผ่านต่อชนิด, `sec` เป็น object), `applyType`, `plateOptions(node)` (sp_qn สูงสุด 2), `setPlateN`, `snapshot()` / `restore(s)` (ตั้ง sp_t_ ก่อน แล้วค่าอื่น, lock เป็น object เดิม).
- support-editor.js: หน้าแก้ไข 3 ขั้น `.se-step` / `.se-st[data-st]` · ดับเบิลคลิก → `open(k,1)` · `pickOpt('type|g|T|SEC' | 'pn|id|n' | 'tpl|Tk')` · `selJoint`, `onSelect`, `step`.
- ทดสอบ tests/v27model.test.js (release.sh) · คู่มือ 7.12 `hp-assign`, 7.13 `hp-model` (FIG a_bar, a_mem, a_step1, mp_s2, mp_lib).
- ถัดไป: หน้าตาแบบ SA2D (เมนูบน + ribbon).

## v2.8 — Support ขึ้นก่อน · 🚀 ส่งค่าไป Anchor · จุดต่อในรูป · แผงเด้ง · Anchor 2D/3D
- build.py: แท็บ Support อยู่ก่อน Anchor · anchor-ext.js init เปิด Support เมื่อยังไม่เคยเลือก (`anchorAppTab`) · mobile.js TABS Support ก่อน · เทสต์ที่เริ่มจากหน้า Anchor ต้องเรียก `showAppTab('anchor')` ก่อน.
- src/support-send.js ใหม่ (หลัง support-model.js): ปุ่ม `#ssBtn` ในแถบ Model · popup `#ssPop` (วงหมุน `.ss-portal`, ขั้น `#ssStages [data-sg]`, ชิป `data-ssp` i/all, ตาราง `.ss-tbl`, ตรวจ 6 ข้อ `.ss-ci` ok/warn/ng, `data-ss` ok/back) · ✔ ตกลง → `SupportUI.sendToAnchor(i,view)` · ปุ่มลอย `#ssBack` ↩ ใน Anchor · ปุ่มส่งเดิมใน support-ui/support-conn เรียก `SupportSend.open` · `SupportSend.step/delay` = 0 ในเทสต์.
- support-layout.js: แท็บ p3 (จุดต่อ) ออกจากแถบ → ปุ่ม `data-injt` เปิด `SupportEditor` แผ่นยึดแรก · การ์ด 3 ซ่อน (`sp-jtpane`) แต่ค่ายังใช้คำนวณ · `setTab('p3')` → `openJoint(2)`.
- src/support-dock.js ใหม่: แท็บ `#smDockTabs [data-dock=in|as]` ในแถบ Model · `#spInTabs`/`#spAssign` เป็นแผงเด้ง `.sm-dockp.dock-on` (ยังเป็นลูกของการ์ด) · เลือกชิ้น → เด้ง Assign · setTab → เด้งข้อมูลออกแบบ · `SupportDock.open/close/cur`.
- anchor-layout.js: แถบ `.dual-layers [data-dl]` (dims/forces/xray/cone/labels) · dims sync `showDims` · มุมมองเริ่มต้น plan (`anchorDualView`) · anchor-ext.js `planSteel` วาด `.plan-tot` กว้าง/ยาวคอนกรีต.
- ทดสอบ tests/v28send.test.js · คู่มือ 5.11 `hp-dual2`, 7.14 `hp-send` (FIG ss_btn, ss_pop, ss_plate, d8_bar, d8_plan).
- ถัดไป: หน้าตาแบบ SA2D (เมนูบน + ribbon).

## v2.8.1 — หน้าตัดประหยัด ±2 ทุกชนิดเหล็ก
- support-ui.js `sectionList(g,n=2)`: ต่อชนิดใน TYPE_OPTS หาหน้าตัดเบาสุดที่ผ่าน (best) แล้วตรวจ best−n…best+n (+ หน้าตัดที่ใช้อยู่) เรียง w มาก → น้อย · `{g,type,label,cur,best,none,items:[{sec,ratio,ok,govern,best,cur}]}`.
- support-editor.js `secListHtml(g,gl)` ในขั้น ① (Member = กลุ่มนั้น, ไม่เลือก = ทุกกลุ่ม) · แถว `.se-slr[data-se-sec="g|type|name"]` คลิก=pick, ดับเบิลคลิก/Enter = `SupportEditor.useSec` → `applyType` (โหมด check) + ข้อความ `.se-slmsg` ok/ng · อยู่ขั้น ① ต่อ.
- เทสต์ tests/v281sec.test.js · คู่มือ 7.15 `hp-sec2` (FIG sl_list, sl_msg).
- ถัดไป v2.9: หน้า Anchor แบบ Support (แท็บข้อมูลออกแบบ/Assign เด้ง, คลิกชิ้นส่วน, หน้าแก้ไข 3 ขั้น, หน้าหลักเหลือรูป+รายงาน) + ribbon แบบ sa2d3d (Project Information อยู่ใน ribbon).

## v2.8.2 — แท็บ 🏗️ สร้าง/แก้ไข Model (14 ธ.ค. 2569)
- support-dock.js `mdlPane(c)`: ย้าย `.sp-tstrip`(#spTpls) + `.sp-modebar` (ตัด .sp-mlabel, รวมปุ่ม 🖨️) + #spModeHint จากการ์ดหัวเข้า `#spMdlPane` (sm-dockp, หลัง #spAssign) · การ์ดหัวที่เหลือแค่ h2 → class `sp-hdrgone` (display:none)
- PANE={md,in,as} · แท็บ `data-dock="md"` เป็นแท็บแรก · ปุ่ม `[data-sm-go=new]` ในแผง = คลิก `#spMdlBar [data-sm=new]`
- `SupportDock.reveal(el)` เปิดแผงที่มีเป้าหมาย; console.js goTo เรียกก่อน SupportLayout.setTab
- help.css `.hp-shot .sm-dockp` แสดงแบบ static ในคู่มือ · คู่มือ 7.16 (FIG md_bar, md_pane · EX md_case, md_mode, md_hide)
- tests/v282mdl.test.js (21 checks) · release รวม 22 ชุด

## v2.8.3 — แท็บป้อนค่าเดียว (14 ธ.ค. 2569)
- คำขอ: ยกเลิกคำสั่งป้อนค่าที่ซ้ำ รวมที่เหลือในแท็บป้อนค่าเดียว
- support-dock PANE={in} เท่านั้น · แท็บ `📝 ป้อนค่า` แท็บเดียว · open('md')→in+p0, open('as')→in+as · onSelect → open('as')
- support-layout TABS = p0 · p1 · p1a · p2 · as (+ ปุ่ม 3. จุดต่อ) · `SupportLayout.adopt(el,k)` รับ #spMdlPane (p0) และ #spAssign (as) เข้า #spInBody · #smAsLbl อยู่ในแท็บย่อย as
- support-model: ตัดปุ่ม 🆕 (data-sm=new) · popup `sm-saveonly` popGo ล็อกขั้น 3 · ไม่มี dblclick การ์ดรูปแบบ → popup · loadModel → เด้งแท็บป้อนค่า p1 · Assign ไม่เลือก = คำแนะนำ (ไม่ mirror ช่องระยะ)
- ปุ่มแท็บย่อยในแผงเรียก setTab ภายใน (ไม่ผ่าน wrapper) — ใช้ได้เมื่อแผงเปิดอยู่
- tests ปรับ: v252layout · v27model · v28send · v282mdl

## v2.9 — Ribbon SA2D · Anchor แบบ Support · ผลตรวจการ์ดเดียว (14 ธ.ค. 2569)
- คำขอ: Ribbon แบบ sa2d3d.html · ข้อมูลโครงการไปอยู่ใน Ribbon · หน้า Anchor = แท็บป้อนค่า + คลิกชิ้นส่วนตั้งค่า แบบ Support · ผลตรวจเป็นแท็บ · 🔍 ในแถบรูป · หน้าแก้ไข Anchor 3 ขั้น ±2 (DCR)
- ไฟล์ใหม่ (build.py ต่อจาก support-dock.js): `anchor-dock.js` (AnchorDock: TABS a1 card1 · a2 #anchorModeCard · a3 card3 · as #anAssign; #anMdlBar หลัง h2 ของ #dualCard; dupHide ซ่อน anchorSize/hef ในการ์ด 1 (.an-dupgone); mirror `data-amir` / `data-abolt`+`data-ax` → ตั้งค่าเดิม + dispatch event เดิม; mirror ห้ามมีคลาส bx/by) · `anchor-results.js` (AnchorResults: #anResCard r1 verdict · r2 modeBars · r3 #interactionCard · r4 #detailCard) · `ribbon.js` (Ribbon: #rbBar หลัง .app-tabs, tab file/input/view/help, กลุ่ม data-rbapp, adopt ย้ายปุ่ม .action-toolbar เข้า Ribbon โดยคงข้อความเดิม (ui-tips จับ regex), #rbProj ห่อ #titleBlockCard, `act(id)`)
- anchor-layout watch: ยกเว้น `#anAssign` และ `#dualCard` ที่ไม่อยู่ใน `#anInBody` (ไม่งั้น 🔒 hef / live redesign เสีย)
- คอลัมน์ที่เหลือแต่ .ae-src (boltCard) → `an-emptycol` ซ่อนเฉพาะจอ (พิมพ์ยังมี diagram)
- anchor-editor: 3 ขั้น `[data-aest]`/`[data-aest-p]`, ① `trial()` snapshot → calculateAll → restore, `[data-aeopt="size|hef|fc|cond|pt|v"]`, useOpt → upd; ANCHOR_SIZES เป็น const ระดับ global (ไม่ใช่ window.*) ใช้ `typeof ANCHOR_SIZES`
- support-layout: #spResCard มี view brief/full/calc (#spResCalc ถือ #spDetail card) · console goTo เปิดแท็บผลตรวจ/แผงป้อนค่าให้ (AnchorDock.reveal, AnchorResults.reveal)
- print CSS (support.css v2.9): .sm-dockp static, rt-hide แสดง, .rb-dlg static, override `body.hide-* #anchorApp #anResCard` ด้วย 2-id selector
- คู่มือ 7.17 (FIG rb_file, rb_input, rb_sp, rb_proj, an_bar, an_a2, an_as, an_asc, an_res, sp_rescalc, ae_st1, ae_st3 · EX rb_proj, an_in, an_as, an_res, ae_st1)
- tests/v29.test.js (≈50 checks) · ปรับ v22test · v252layout · v282mdl · release รวม 23 ชุด

## v2.9.1 — ส่งค่ากลับ Anchor → Support · ซิงก์แรงไปมา · ชุดคำสั่งหน้าแก้ไขกลุ่มเดียว (14 ธ.ค. 2569)
- คำขอ: ปุ่มส่งค่าแผ่นที่แก้ใน Anchor กลับ Support (รูปอัปเดตทันที) · แรงอัปเดตไปมาเมื่อแก้แรง/ชนิด · รวมคำสั่งหน้าแก้ไข Anchor เป็นชุดเดียว ตัดซ้ำ เติมที่ขาด
- ไฟล์ใหม่ `src/anchor-sync.js` (build.py ต่อจาก ribbon.js) = `window.AnchorSync` {toSupport, pull, auto, linked, setAuto, paint, plates, anVals, state}
  - plates(): หลายจุด = index ทุกจุดของ AnchorPoints · จุดเดียว = [SupportSend.state.sent.i]
  - toSupport(): เขียน sp_p*/sp_q*/sp_m* (B·N·tp·n) ตาม face (wall ตรง · floor สลับ B/N) · nb คู่ → nPerRow=nb/2 · sp_fc/sp_ha จากจุด active · ล็อก AUTO_F · U.compute() · pull(true,quiet) · เปิด support + asy-flash · คืน {at,ch,done,anc}
  - pull(force): เทียบ key(lcRows) · ไม่ force = ข้ามจุดที่ผู้ใช้แก้แรงเอง (state.edited) · หลายจุดเขียนผ่าน `AP.computeAll(designFn)`
  - auto(): debounce 60 ms เรียกจาก hook SupportLoads.afterCompute (ใน support-send.js) · ปิดได้ด้วย #asyAuto (localStorage asyAuto)
  - แถบ #asyBar (.asy-bar) หลัง #spMdlBar · ซ่อนจนกว่าจะเชื่อม
- support-ui: แยก `lcRows(i)` (ULT combo → {name,Nua,Vua,dir,eN,eV}) ใช้ทั้ง loadPlate และ AnchorSync · export lcRows, isLocked
- support-send: #ssBack เพิ่ม data-ssb sync/pull · ✕ = ยกเลิกเชื่อม + paint
- anchor-editor: หัวเหลือชื่อ/DCR/#aeUpd · `#aeCmds` 4 กลุ่ม `.ae-cg` (ตรวจสอบ upd/auto · มุมมอง 3D data-aev · เชื่อม Support sync/pull · ปิด close) · ลบ .ae-3dbar และปุ่มขั้น ③ (เหลือ .ae-st3hint)
- แรงที่แก้เองใน Anchor ไม่ย้อนเป็นแรง Member ได้ (ไม่มี inverse) → แจ้งผู้ใช้
- คู่มือ 7.18 hp-sync (FIG sy_back, sy_bar, ae_cmds · EX sy_back, sy_force) · tests/v291.test.js (30 checks) · v29 ขั้น ③ ตรวจ .ae-st3hint · release รวม 24 ชุด

## v2.9.2 — 📑 เอกสาร (รายการคำนวณ · แบบก่อสร้าง · BOQ) · 🔩 จัดรูปแบบ Bolt · คอนกรีตล็อก · ทางเลือกมีรูป · ปุ่มแก้ไขทันที (14 ธ.ค. 2569)
- คำขอ: รายการคำนวณอัตโนมัติแบบ ETABS (ละเอียด/สรุป มีกรอบ) · ชุดแบบก่อสร้าง (Mark · รูปด้าน · ตัด · ขยาย · 3D · สเกล) · Ribbon เอกสาร popup แก้ได้ 100% · ย้ายตารางพิกัดเข้าแท็บ ② · ดับเบิลคลิกแผ่นเหล็กเลือกรูปแบบ Bolt (รูปแรเงา) · Auto ล็อกคอนกรีต · การ์ดทางเลือกมีรูป คลิก=เลือก/แก้ ดับเบิลคลิก=ใช้ · ปุ่มแก้ไขในรายการไม่ผ่าน · ซ่อน KPI หน้า Anchor · แท็บป้อนค่า Support สีฟ้าอ่อน
- `src/doc-center.js` = `window.DocCenter` {open(mode calc|sum|dwg|boq), close, setMode, parts, boqRows, boqCsv, docHtml, _elev} · popup #dcPop (.dc-top · .dc-side #dcTree #dcOpts · #dcView) · Ribbon เมนู `doc` ปุ่ม dc-calc/dc-sum/dc-dwg/dc-boq
  - รูปด้าน elevSvg: bboxS margin = max(30, 26k) · มิติแนวนอนใต้คาน (ยึดผนัง) · แนวดิ่งขวา · ค้ำยันด้านนอก −(hh+6) · ป้าย Mark ชิ้นเดียวกันครั้งเดียว (seenMk) · secSvg มิติ off +7 (นอกหน้าตัด) tf ซ้าย
- `src/anchor-pattern.js` = `window.AnchorPattern` {open, close, data, best, thumb} · popup #apPop 16 การ์ด .ap-card[data-apk] · #apEd (data-ape sx/sy/B/N, data-ap-use) · #apAuto · global click [data-ap-open] · Ribbon an-pat
- anchor-layout: `patternOptions()` / `usePattern(o)` / `lockedEdges()` (แผงมีขนาด → edgesFromPanel) · applyL ค่าเริ่มต้น `inputEdges()` = ด้านที่พิมพ์ใช้ค่าพิมพ์ ด้านว่างล็อกตามแผง · handler ช่อง ly_d* ใช้ userEdges() (ผู้ใช้ลบ = ขอบไกล) · autoDesign/pattern ใช้ lockedEdges → ไม่ขยายคอนกรีต · applyL ไม่ล้าง ANCHOR3D_MEMBER (coverMember)
- anchor-editor: กลุ่ม coords (#aeCoordHome) ในแท็บ ② (coordIn/coordOut ย้าย .coord-side) · optPic รูปย่อ · optSelect + #aeOptEd · dblclick ใช้ทันที · patHtml [data-aepat] · fixBtns .ae-fixbtn[data-aefix] (.conc = เปลี่ยนคอนกรีต) + fixMsg 15 s
- console.js: `.cmd-kpis.kpi-off` เมื่อ tab=anchor · support.css: #spInTabs ตัวแปร --sp-lb/--sp-lb2/--sp-lbl/--sp-lbt/--sp-lba (ฟ้าอ่อน + น้ำเงินเข้ม) กับ .sp-intab/.sp-tpl/.sp-mode
- คู่มือ 7.19 hp-doc (FIG dc_top, dc_side, dc_elev, dc_boq, ap_pop, ae_optpic, ae_fixes, ae_coords, sp_intabs · EX dc_calc, dc_dwg, dc_boq, ap_case, ap_res, ap_auto, ae_fix)
- tests: v292.test.js (เอกสาร) · v292bolt.test.js (รูปแบบ Bolt/ล็อกคอนกรีต/รูป/ปุ่มแก้/ฟ้าอ่อน) · v29 คลิกทางเลือกเปลี่ยนเป็น dblclick · v21 ผ่านด้วย inputEdges · release รวม 26 ชุด

## v2.9.3 — แบบ 6 Support ท่อดับเพลิง (14 ธ.ค. 2569)
- `SupportEngine.TEMPLATES.T6`: แผ่นยึดข้างคานคอนกรีต (A, Fixed) → AB แขนบน (a) → BC เสาสั้น (H) → C–E–P–T แขนล่าง (P = จุดแขวนท่อ ที่ L จากผนัง, T = ปลายยื่น e) + ค้ำยัน BE (truss) · `t6Geo(p)` บังคับ a < E < P
- ฟิลด์ใหม่ของ template: `defSec` (หน้าตัดตั้งต้นต่อแบบ), `plateDef` (ค่าแผ่น/คอนกรีตเมื่อเข้าแบบ — ล็อก แล้วคืนค่าเดิมเมื่อออก ผ่าน `tplSwitch` ใน support-ui), `pipe` (แสดงการ์ด 💧 #spPipe), `mountDef`/`mountPos` (แทน beam เดิม)
- `SupportEngine.PIPES` / `pipeWeight(name|'6in', span)`: Sch40 เหล็ก π(OD−t)t·7850 + น้ำ π/4·ID²·1000 → D ต่อจุดแขวน · ค่าอ้างอิงชิ้นส่วนแขวน 5W + 250 lb (ข้อมูลเท่านั้น)
- ค่าตัวเลือก select ห้ามมีเครื่องหมาย " (opts ไม่ escape) → ใช้ '6in'
- แบบ 6 ค่าตั้งต้นยึดข้างคาน คสล. 20×40 (ผู้ใช้ "คานปูน"): ha = b, cedge = (h − N)/2 · ส่ง Anchor panelH = h, panelW = B + 2·max(c, h)
- ผลตัวอย่างตามสเก็ตช์ (6" @4.6 ม., L 70, C100 ทุกชิ้น, แผ่น 15×15×0.6, M12 hef 9, คาน 20×40): Member ผ่าน (สูงสุด ~0.32) · แผ่น DG1 ~2.3 ไม่ผ่าน · Anchor ~3.5 ไม่ผ่าน → แนะนำแผ่นใหญ่/หนาขึ้นและ Anchor 4 ดอก
- **จุดยึด (mount) ทุกแบบ** — engine: `MOUNT_TYPES` {rcWall, rcBeam, rcCol, stBeam, stCol}, `MOUNT_DEF`, `mountOf(cfg,k)` (รวม MOUNT_DEF[ชนิดที่ผู้ใช้เลือก] + template.mountDef + cfg.mounts[k]; ถ้าเปลี่ยนชนิดจากค่า template ห้ามเอา b,h ของ template มาปน), `mountName`, `mountLabel` (เปลี่ยนชื่อแผ่น), `mountConcrete(m,face,pl,base)` → {ha,W,H,c} ส่ง Anchor, `steelBoltCheck` (AISC J3.6/J3.7/J3.11/J3.4 + ปีก/เอวดัดเฉพาะที่ √(4.44Tb′/(pFu)))
- template.mountPos = เลือก ข้าง/บน ได้ (เฉพาะ T6 จุด A) · T6 บน: โหนด A C B E P T, แผ่น face floor, member AC/CB/BE/EP/CE(truss)/PT, ตรวจเอียงยอดเสา B
- UI: เก็บใน hidden `#sp_mounts` = JSON {T1:[...],T6:[...]} (snapshot เก็บอัตโนมัติ) · `SupportUI.mountOpen(k)/setMounts(tpl,arr)/mountsOf/mountTxt/mountBox` · popup `#spMountPop` (data-mp-t / data-mp-pos / data-mp-f / data-mp-ok / data-mp-k) · แถบ `#spMountBar` · ปุ่ม `[data-spm-open=k]` · mountSync() ตั้ง sp_ha/sp_cedge สำหรับจุด 0 คอนกรีต · แผ่นเหล็ก: entry.sb, แถวสรุป "Bolt ยึด…", กล่อง .sp-anc-st แทนส่ง Anchor
- doc-center: bboxS ใช้ plates[0].face + mountBox · mountDoc() วาดคาน/เสา คสล. (hatch) หรือ H เหล็ก · แผ่น steel วาด Bolt + น็อตสองด้าน, ไม่มี hef/grout · BOQ P.bolt (mount:true) "Bolt ยึดแผ่นกับเหล็ก" · calc des-plate มีแถว Bolt + "จุดยึด:" + steps J3
- test: tests/v293.test.js (40 ข้อ: ท่อ, popup, คานเหล็ก, วางบนคาน, T1 เสาเหล็ก, T4 เสาคอนกรีต, snapshot, DocCenter)

## v2.9.4 — แบบ 6 เสาแนบคาน + แผ่นยึดบนเสา · ตัด AB/PT · แถบเชื่อม Support ใน Ribbon (14 ธ.ค. 2569)
- T6 (ยึดข้าง): ไม่มี AB และ PT แล้ว — เสาสั้น x = 0 แนบผิวคาน · โหนด B(0,0) (ถ้า a>0) · A(0,−a) แผ่นยึด Fixed · C(0,−H) (ถ้า a<H) · E(xE,−H) · P(L,−H) = ปลายแขน · Member BA/AC (post), nB+'E' + EP (arm, หน้าตัด/วัสดุเดียวกันตลอด C–P), nT+'E' (brace truss) · params `[['a',..,10,0],['H'],['Lb'],['L']]` (ไม่มี e) · `t6Geo` คืน e:0 เสมอ (top ก็เช่นกัน)
- พารามิเตอร์ template มีค่าต่ำสุดตัวที่ 4 `[k,label,def,min]` → ใช้ใน input min, readCfg `Math.max(mn??1)`, ช่วงตรวจ `mn??10`–1000 · เตือน a > H
- แผ่นเสาทาบแผ่น `plate.par=true` (support-engine `plateCheck`): d_d = N/0.95 → m≈0 · n=(B−0.95b)/2 · ด้านดึง x=(B/2−ed2)−b_f/2 (ต้อง ≥ `STD_CNUT`=4 cm ไม่งั้น “Anchor ชนเสา”) · b_eff = 2·min(N/2,2x) · t_req = 2.11√(Tu·x/(b_eff·Fy)) · `weldCheck` par: Lw = Lv = 2N, Sw = 2N²/6 · footprint par {dep:N, wid:bf} → autoGeom B = up5(wid+2(cNut+ed2)), nPerRow 2 · validate ระยะข้าง ≥ 2.5 cm · doc-center วาดแถบเสากว้าง b ทับแผ่น
- T6 plateDef ใหม่ 25×20×0.9, n 2, ha 20, cedge 10 · ผลตัวอย่าง C-100 a=10: DG1 1.358 ✘ · weld 0.301 · Mu = P·L คงที่ทุก a (21,593 kg-cm)
- แถบ `#ssBack` (↩ ย้อนกลับ / ⇄ ส่งค่ากลับ / 🔄 ดึงแรง / “รับค่าจาก Support”) ย้ายเข้า Ribbon กลุ่ม `#rbAnSync` (app anchor, tab view) ด้วย `dock()` ใน support-send · class `ss-inrb` (position static) · ส่งค่าแล้วตั้ง `Ribbon.tab='view'` · Ribbon.paint แสดงกลุ่มเมื่อมี `.ss-backbar.on`
- ทดสอบ tests/v294.test.js (อยู่ใน release.sh) · v293 ปรับค่าคาดหวังตามเรขาคณิตใหม่ · make_help EX.t6_pos ตารางเลื่อน a = 0/10/20/30
- doc-center DEF ใหม่ `{dv:294, src:'both', lvl:'full', frame:true, calc.paper 'A4'}` · load(): ถ้า o.dv!==294 ปรับค่าที่จำไว้เป็นค่าตั้งต้นใหม่ครั้งเดียว (src/lvl/frame/paper + เปิด sum/note)
- หัวข้อ 'mat' ของรายการคำนวณ: เฉพาะวัสดุที่ใช้ (เหล็ก matKey/pmat · Bolt เฉพาะเกรดใน P.bolt · ลวดเชื่อมถ้ามี P.weld · f'c/Anchor ถ้ามี P.anc) · `SupportEngine.materialTableHTML(sel)` รับ sel `{steel,bolt,anc:{key,fya,futa},fexx,fc}` (ไม่ส่ง = ทั้งคลังเหมือนเดิมสำหรับหน้า Support)
- anchor-editor ทางเลือกคอนกรีต: สภาพคอนกรีตเป็นข้อความ 🔒 `[data-cond-lock]` (ไม่มีการ์ด cond| และ useOpt ไม่ set concreteCond) · f'c ±2 ชั้นคงเดิม

## v2.9.5 — เปิดงาน · ตั้งค่างาน 2 ขั้น · h_ef อัตโนมัติ · list ขนาด/h_ef · ตารางเบอร์ชิ้นส่วน · แก้ทุกปัญหาปุ่มเดียว (14 ธ.ค. 2569)
- **เปิดงาน** (support-model.js `jobBar/openJob/createJob`): แถบ `#ojBar` เหนือ `.sp-tstrip` (การ์ด T1–T6 **ซ่อน** class `oj-off` แต่ยังอยู่ใน DOM ให้โค้ด/test คลิกได้) · ปุ่ม `#ojWiz[data-oj=wiz]` ⚙️ + dblclick `#ojBar` (ไม่ใช่ปุ่ม) → `openWiz(null,1)` · popup `#ojPop` 2 ขั้น ① แท็บ สร้างใหม่/เปิดงานเดิม ② dropdown `#ojTpl`+`#ojName` หรือ `#ojList` · `✔ สร้างงาน` → `openWiz()` ต่อ · หน้าแก้ไข Support ไม่มีการ์ด `tpl|` แล้ว
- **ตั้งค่างาน 2 ขั้น** (`openWiz/closeWiz/finishWiz`, `#swPop`): ⚙️ `#ojWiz` / dblclick `#ojBar` / dblclick `.sp-tpl` (ซ่อนแล้ว) หรือหลังสร้างงาน · ทุกช่อง mirror ช่องเดิม (`mirrorEl` + `wireM`) · ① ชื่อ/ชนิด · `#spParams` · sp_root/sw/dlim · คอนกรีต sp_fcp/fc/ha/cedge/a2a1 (+ ชนิดจุดยึด `mountOpen(0)`; จุดยึดคาน/เสา RC → ha/cedge readonly เพราะ `mountSync` คำนวณให้) · เหล็ก sp_mat/fyfu/pmat/pfy ② sp_t_/sp_s_/sp_ax_ ทุกกลุ่ม · K/Lb · แผ่น A sp_pB/pN/ptp/ped/ped2/pn/w/fexx · `#spPlate2` · ตาราง `.sp-ld` · รูปขวา `swFig()` = clone `#spSvg` + `concSvg()`/`plateSvg()` · เสร็จ = คลิก `.sp-mode[data-mode=check]` + `saveModel(false)` (ทับรายการงานเดิม) · `afterCompute` hook sync+swFig
- **h_ef อัตโนมัติ** (anchor-layout.js `hefStd/autoHef/paintHef/hefInit`): Adhesive 8d_a (≈ h_ef,typ Hilti HIT-RE 500 V3) · Cast-in 12d_a (AISC DG1) · Mechanical 6d_a (≈ ESR h_ef,nom) · ปัด 0.5 cm · clamp Adhesive 4–20d_a & ≤ h_a/1.5 · Mechanical ≤ h_a/1.5 · Cast-in ≤ h_a−5 · ทำเฉพาะตอนผู้ใช้เปลี่ยนขนาด/ชนิด (ไม่ทำตอนโหลด) · `.hef-std` แสดง 🔄 อัตโนมัติ / ✏️ แก้เอง + ↺
- **list ขนาด/h_ef** (anchor-editor.js `optRow/optList`, `.ao-list/.ao-row`, ปุ่ม `[data-aeuse]`) ไม่มีรูป · แถวขนาดใช้ h_ef มาตรฐานของขนาดนั้น
- **ตารางเบอร์ชิ้นส่วน** (doc-center.js `markHtml`, tree `s2-mk`): M/PL/AB/Bolt/W + น้ำหนัก ข้างรูปด้าน (`.dw-elmk`) · ใช้ `cfg.matKey`
- **แก้ทุกปัญหาปุ่มเดียว** (`AnchorEditor.fixAll()`, `[data-ae=fixall]`): ปลดล็อก → autoDesign M8–M24 (ถ้าไม่ได้ adNmin=1) → AL.fixes ≤8 รอบ (ยกเว้นคอนกรีต) → เกรดเหล็ก F_uta สูงขึ้น → คืนช่วงค้นหา → ผ่านและมี Support link → `AnchorSync.toSupport({})` · คืน `{ok,dcr0,dcr1,changes,steps,msg}` · ห้ามแตะคอนกรีต
- test: `tests/v295.test.js` (48 ข้อ) · v292bolt ปรับให้ size/h_ef ไม่มีรูป · คู่มือ 7.21 ก–ฉ (รูป sj_*, hef_*, ao_list, dw_mark, sw1, sw2, fix0, fix1) · fix-all figure สร้างท้าย make_help (เปลี่ยนค่าหน้า Anchor)
- **ชนิดน้ำหนักต่อจุด** (support-ui.js `LDT_T/ldtGet/ldtSet/ldtCalc/ldtTxt/ldtApply/ldtPaint/ldtOn/ldtRows`): select `.sp-ldt[data-k]` ในตาราง `#spLoads` (gen/pipe/mix) · แถวรายละเอียด `tr.sp-ldp` ช่อง `.sp-ldf[data-f=pipe|sch|n|span|LL|aD|aL]` (crit ถูกตัด) · เก็บ `#sp_ldt` JSON ต่อ tpl (ไปกับ snapshot) · ท่อ: W = n·pipeWeight().D · LRFD D=W, L=LL · NFPA 13 D=5W+113.4, L=0 · mix บวก aD/aL · D/L readonly · `ldtOn` ต้นทาง onChange · event `sp-ldt-paint` → wizard rerender · doc-center ตาราง Load Case มีคอลัมน์ชนิด + วิธีคำนวณ
- ⚠️ id/class ของเปิดงานใช้ `oj*` (`#ojBar #ojPop data-oj .oj-*`) — `sj*` เป็นของ popup จุดต่อ (support-joint.js) ห้ามชน
- anchor-layout `snapshot/restore` เก็บจำนวนแถวพิกัด (`nr`) คืนแถวว่าง (เดิม suggestStrength→restore ทำตารางหด)
- **ตารางท่อ** (support-engine.js `PIPE_TBL [name,OD,{'10'|'40'|'80':[t,kg/m]},smax]`, `PIPE_SRC`, `PIPE_SCH`, `pipeWeight(name,span,sch)`): ASME B36.10M/B36.19M SI (engineeringtoolbox) 1"–8" · น้ำ = π/4·ID²·1000 · smax NFPA 13 (1"–1¼" 3.7 m, ≥1½" 4.6 m) · UI `pipeSizeOpts/pipeSchOpts/pipeTbl` (`details.sp-ptd > table.sp-ptbl td.sp-ptc[data-ptk][data-pp][data-ps]` คลิกเลือก) · T6 helper `#sp_psch`
- **ชุด Load Combination ท่อดับเพลิง** (support-ui.js): มีแถว pipe → `fpCfg(loads)` on · `readCfg` เติม `NF_COMBO` (f D1.2 L1.6 กับโหลดที่สเกลแล้ว: D'=nf/1.2(+aD), L'=aL → 1.2D' = 5W+113.4 kg) · `cfg.fp.loadsNF` ใช้เฉพาะ combo `nf` · `pickU(cfg,set)` → `US(cfg)` โครงเหล็ก (memberChecks) / `UB(cfg)` แผ่น-รอยเชื่อม-Bolt-Anchor (plate/weld/lcRows/plateOptions) · ค่าเริ่ม `CBSET_DEF={S:'lrfd',B:'nfpa'}` เลือกได้ lrfd/nfpa/env ที่ `tr.sp-cbrow .sp-cbs[data-f=S|B]` (เก็บ `_cb` ใน ldt ต่อ tpl) · wizard mirror `.sw-cbset` · รายงาน `fpInfo(cfg)` (หมายเหตุ ACI 318-25 §17.5.1 φ คาลิเบรตกับ factored load · ⚠ ถ้า NF < 1.2D+1.6L)
- **หน้าป้อนค่าเต็มจอ**: `.ae-3d` ใน `.ae-side` ของ `#seFull` ตั้ง `hidden` (viewer ยังสร้างอยู่ ไม่ต้องแตะ) · ดู 3D เต็มที่ปุ่ม 3D (`#sp3dWrap`)
- ตรวจ fix-all ผ่าน Support จริงต้องส่งด้วย `SupportSend.open(i)` + คลิก `[data-ss=ok]` (ไม่ใช่ `SupportUI.sendToAnchor`) เพราะ sync กลับต้องมี `SupportSend.state.sent` · คู่มือ `EX.fix6`

## v2.9.6 — แก้จากการทดสอบเว็บจริง (14 ธ.ค. 2569)
- support-ui.js `ldtDef()`: จุด P สลับเป็น 💧 ท่อดับเพลิง → ค่าเริ่มต้นท่อใช้ตัวช่วยของแบบ T6 (sp_pipe/sp_psch/sp_pspan/sp_pLL) ไม่ใช่ 4" @4 ม. (เดิม D ตกจาก 215 → 97 kg)
- anchor-layout.js hefInit: ปุ่ม `[data-hefstd]` ↺ → autoHef แล้วตั้ง `lock.hef=false; paintLocks()` (เดิมการ dispatch input ทำให้ล็อก 🔒)
- anchor-editor.js: `fixAllSig = fxSig(A1)` (ชื่อ LC:DCR) ตอน fixAll; ใน refresh() ถ้าลายเซ็นเปลี่ยน → ล้าง `fixAllMsg` (ข้อความ "❌ แก้อัตโนมัติแล้วยังไม่ผ่าน" ไม่ค้าง)
- tests/v295.test.js: ⑥ข (T6 💧 → D≈215.4, ท่อ 6in) · ⑥ค (↺ → 🔓) · ⑥ง (ข้อความ fix-all หายเมื่อแรงเปลี่ยน)
- บทเรียน: ทดสอบเว็บจริงด้วย remote browser ที่ ?v=29x หลัง deploy เสมอ — 3 ปัญหานี้ unit test ไม่เจอ

## v2.9.7 — 3D เต็มแท็บ · สูตรในช่องตัวเลข · ✏️ กำหนดเอง · EP · y_t (14 ธ.ค. 2569)
- 3D: `layout3D(is3)` ใน support-ui.js ย้าย `.viewbar` (มี sp_combo) + `.sp-3dbar` เข้า `#sp3dPanel` (prepend ใน `#sp3dWrap`) ใส่ class `sp-3dfull` (CSS grid 210px | 1fr, canvas `calc(100vh - 210px)`) + ResizeObserver วาดใหม่ · ใช้ได้ทุกแบบ T1–T6 · กลับ 2D ย้ายแถบกลับ
- สูตร: `src/custom-input.js` (`window.CustomInput`) ใส่ใน build.py ต่อจาก support-engine.js · focusin เปลี่ยน input number → text + `data-ce-num` · Enter/blur คำนวณ (+ − × ÷ ^ วงเล็บ) · ผิด → "⚠ สูตรไม่ถูกต้อง" คืนค่าเดิม
- ✏️ กำหนดเอง: KINDS sec/bolt/tp/weld/cnt/mat/bgrade/fexx/asize เพิ่ม option `__cus` → dialog `#ceDlg` → ลงตาราง SE/ANCHOR_SIZES + localStorage `ce_custom_v1` · test ต้องเรียก `CustomInput._reset()` ตอนจบ
- EP (T6): `#sp_p_EP` · L = Lb + EP (L เป็นค่าที่ได้) · แก้ L/Lb → EP คำนวณใหม่
- y_t (T6 คานข้าง คสล.): `SE.beamYt(m,N)` ค่าเริ่ม h/2 จำกัด [N/2, h−N/2] · `#sp_myt` เก็บใน mounts[0].yt · mountConcrete คืน cT = yt − N/2, cB = h − yt − N/2, cy = h/2 − yt · sendToAnchor เลื่อน Anchor y + cy และ `ANCHOR_PLATE_C.y = cy` → c_a ACI 17 จริง
- ดับเบิลคลิกรูปจุดยึด `[data-spm-dbl]` → `SupportUI.mountOpen(k)` (popup ใช้ `hidden` ไม่ใช่ class open) · popup มีช่อง yt และ f'c
- หน้าแก้ไข Anchor: mirror fc, concreteCond, ha, steelGrade, fyaInput, futaInput, steelDuct, abrgInput, anchorCat, adhesiveProduct, tau* + ปุ่ม `data-ae-mem`
- test: tests/v297.test.js (37 ข้อ) · คู่มือหัวข้อ 9ข. + รูปที่ 21–26 (make_help.js บล็อก v2.9.7: FIG t6_yt, ep_f, ce_dlg, ce_asz, ce_sel, mnt_pop7 · EX t6_geo, t6_yt, expr)

## v2.9.8 — เลือก/ลาก/Grid · ASD 89 ค่าเริ่มต้น · ชุดแรง Anchor · φ เลือกได้ · รายการคำนวณ · Title block แบบ (15 ธ.ค. 2569)
- `src/part-select.js` (PartSelect): คลิก / Ctrl+คลิก / คลิกค้าง-กรอบ / Lasso (Alt) ทุกชิ้นส่วน · `boxSelect(x0,y0,x1,y1)` `lassoSelect(pts)` หน่วย cm พิกัดเดียวกับ `getBolts()` · `setGrid({gx,gy,show,snap,mode})` · ลบ / ➕ Bolt ที่จุด Grid / ย้าย ΔX ΔY / ลูกศรทีละช่อง · Member Support เป็น parametric → ย้ายด้วยพารามิเตอร์ ไม่ใช่การลาก
- แผงป้อนค่า (anchor-dock / support-dock): pointerdown นอกแผง → ซ่อน
- วิธีออกแบบ (`cfg.method`, select `sp_method`): `ASD89` ค่าเริ่มต้น · `ASD360` · `LRFD` — `SE.memberDesign(method,…)` → `memberCheckASD89` (D1, E2, F1–F4, H1-1/2/3, H2-1) · ASD360 = 1.5×แรงใช้งานเทียบ φRn (φΩ = 1.5) · `plateMeth(m)` ค่า c1/c2/fp ของแผ่น · `weldCheck(...,meth)` ASD 0.30FEXX
- ชุดแรง: `methodCombos(method,aset)` รวมชุดเหล็ก (grp S) + ชุด Anchor กำลังประลัย (grp A) · key `M:<method>:<aset>` · helper ใน support-ui: `US(cfg)` เหล็ก, `UB(cfg)` Anchor, `PD(cfg)` แผ่น/รอยเชื่อม, `ancPl()` · `applyMethod(true)` เปลี่ยนวิธี → set combos ใหม่ + compute ทันที · โครงการเก่าที่ไม่มี sp_method → LRFD
- Anchor (`cfg.aset`, select `sp_aset`): `TH` กฎกระทรวง 2566 ข้อ 7 (ค่าเริ่มต้น) · `ACI` ACI 318-25 Table 5.3.1 · `NFPA` · สมการ ACI 318-25 Ch.17 เต็ม · φ เลือกใน index.html `#phiSrc` (`ACI25` ค่าเริ่มต้น / `EIT` = ACI 318-11 §D.4.5 Cond. B) — `phiSet()` · `SupportUI.phiTxt()` ใส่ในรายงาน
- doc-center: `S.rs` รูปแบบตัวอักษร/สี · เลขหัวข้ออัตโนมัติ · `S.flow` cont/page · `S.tbpos` ตำแหน่ง Title block รายการคำนวณ · paginate แตก wrapper ลูกเดียว · Title block แผ่นแบบ `S.tb2` (TB2F 22 ช่อง + logo dataURL ≤300 KB, style pdf/old) → `tb2Html()` แถบขวา `--k = W/420` กว้าง max(20, 22.5k) mm
- make_help.js: ตัวอย่าง 2–3 ตั้ง LRFD+ACI ก่อน (ข้อความคู่มือเดิมอ้าง U2) · บล็อก v2.9.8 ตั้ง ASD89+TH · คู่มือหัวข้อ 9ค. รูป 27–36
- test: `tests/v298.test.js` (ต้องเข้าถึง `lastResult` ด้วย `w.eval('lastResult')`)

### v2.9.8 (ต่อ) — แรงกระทำ/ผลวิเคราะห์ 2D-3D + คลิกนอกแผง
- ลูกศรแรง 2D ใช้ `SupportUI.lcOf(cfg,an,cid)` (makeLoadCase จริง) → ทิศตามเครื่องหมาย: Fy<0 ลง, D ติดลบ = แรงยก ↑, H ติดลบ = ←. Reaction (`.sp-rcarr`) แสดงเมื่อแผนภาพ ≠ G.
- 3D: `SupportUI.overlay(cfg,an,cid,{dg,loads,react})` → scene.ov (arrows load/mload/react, dia M/V/N, dash D, labels) วาดโดย `support3d.drawOv`; แถบ "ผลวิเคราะห์ใน 3D" (.sp-d3) + ติ๊กแรงกระทำ/Reaction. แผนภาพที่เป็นศูนย์แสดง "= 0".
- ทดสอบ v298 ⑰ ทิศ/ค่าแรง T1–T6, ⑱ ตรวจมือ Statics (ΣF=ΣM=0, M_support = P×arm + wL²/2), ⑲ คลิกนอกแผงทั้ง Anchor/Support × ลำดับขั้นตอน/อิสระ × 2D/3D/แถบคำสั่ง.
- คลิกนอกแผงป้อนค่า: ยกเว้นเฉพาะปุ่ม toggle `[data-adock],[data-dock]` และ popup/dialog — แถบคำสั่งทั้งแถบไม่ถูกยกเว้นแล้ว.
- คู่มือ 9ค.8 + make_help `png3s(...,view,ov)` วาด overlay ใน 3D.

## v2.9.9 (15 ธ.ค. 2569)
- แรงเริ่มต้น D/L/H และ N_ua/V_ua = 0 (ทดสอบที่ต้องการแรงตัวอย่าง: harness2 ตั้ง `window.__SP_DEMO_LOADS=1` เว้นแต่ `ZERO_LOADS=1`)
- `mountSync` ไม่เขียนค่าเสา/คานทับ sp_ha / sp_cedge อีกต่อไป · `SE.mountCa(mc,face,pl)` = ระยะศูนย์ Anchor → ขอบคอนกรีตจริง (c_a,min)
- คลิกจุดยึดใน 2D (`[data-spm-dbl]`) / 3D (key `mount:k`) → select `plate:<node>` → ฟอร์ม `.sp-mte` (`SupportUI.mountForm/mountEdit`) แก้แล้ว compute ทันที
- Traceability: `ancEnv(worst,ub)` → `p.w.Tanc/Vanc` = สูงสุดของทุกชุด UB แยก T/V, `cT/cV` = ชุดที่ควบคุม, `ancT` = record ชุดแรงดึงสูงสุด (loadPlate / support-send ใช้ ancT ก่อน anc)
- ทดสอบ: tests/v299.test.js (ค่า 0, จุดยึด, คลิกแก้), tests/v299t.test.js (ผลวิเคราะห์ → ค่าออกแบบ T1–T6 × ASD89/LRFD + NFPA) · Help หัวข้อ 9ง.

## v2.9.12 — f'c รายจุดยึด + ดับเบิลคลิกแท่นคอนกรีตใน 3D
- `SE.fcOf(m,cfg)` = `m.fc` (f'c ของจุดยึด) ถ้า > 0 ไม่งั้น `cfg.fc` (ช่อง sp_fc = ค่าตั้งต้น) · `plateDefs/mergedDef` ตั้ง `pl.fc` ด้วยค่านี้ → ใช้ `p.pl.fc` ทุกที่ (adHtml · mountInfo · loadPlate → ช่อง fc หน้า Anchor · SupportSend.plateData)
- popup จุดยึด: select `[data-mp-fcp]` (SE.CONCRETE_TH) + `mpField('fc')` → `st.mp.d[k].fc` → `mpApply` เก็บ `o.fc` ใน sp_mounts · แผง 🎯 `mountEdit(k,{fc})` เก็บที่ mount ไม่ทับ sp_fc (ไม่มี st.mp.fc แล้ว)
- AnchorSync.toSupport: `ms[i].fc = a.fc` ต่อจุด (ไม่ set sp_fc อีก) · `adFit` เทียบ `r.fc` กับ `pl.fc` → แก้ f'c ภายหลัง = adOld (ต้องออกแบบรอยต่อใหม่)
- DocCenter: `fcP(c,p)` (ad.fc → pl.fc → fcOf) · key เบอร์ PL รวม `|fc:` · `fcMarks(c)` = [[f'c, 'PL1, PL2']] ใช้ในตารางวัสดุและหมายเหตุแบบ · conRows fallback ใช้ `x.fc`
- Support3D.buildScene → `scene.mounts` (type/b/h/t/yt/sec/fc ต่อจุด) · build() วาดแท่นคอนกรีต/เหล็กรองรับรายจุด key `mount:k` tag 'conc' + ป้าย “(ดับเบิลคลิกแก้)” · bbox จาก `s.cb`
- support-editor hook: `onDbl('mount:k')` → `SupportUI.mountOpen(k)` (ระวัง: บรรทัด hook ต่อเนื่อง ห้ามใส่ // comment กลางบรรทัด)
- ทดสอบ: tests/v2912.test.js (f'c รายจุด popup/แผง/ส่ง Anchor/ส่งกลับ/รายงาน + 3D ดับเบิลคลิก) · v299 ปรับให้ f'c ในแผงเป็นของจุดยึด

## v2.12.0 — 🤖 Bobo AI ในโปรแกรม (15 ธ.ค. 2569)
- `src/bobo-chat.js` (build.py ต่อท้าย ui-tips.js): ปุ่มลอย + แผงแชท · ไฟล์แนบ PDF/รูป (ย่อรูป > 3.5 MB) · เชื่อม `#bobo=<24hex>` → localStorage `boboTok` (ลบ hash) · API `https://bobo-line-bot.sanyam1986s.workers.dev/api/anchor/<tok>` (override localStorage `boboApi`).
- วนรอบ stateless: POST {messages, tools} → worker คืน {done, appended, pending, serverResults}; client รัน app_* แล้ว POST ต่อ (≤15 รอบ) · ประวัติ append-only · หลัง stop "turns" รวมผล tool + ข้อความใหม่เป็น user เดียว · error → ตัดประวัติกลับจุดปลอดภัย.
- 13 tool: app_get_state, app_list_templates, app_set_template, app_show_tab, app_list_inputs, app_set_inputs (เฉพาะ #anchorApp/#supportApp, ไม่แตะ file/password), app_get_loads, app_set_loads, app_run, app_get_results, app_foundation (design/off/open), app_get_boq, app_open.
- ฝั่ง worker: Bobo LINE bot v1.57.0 `src/web/anchorapi.ts` + คำสั่ง LINE `/anchor` (ผู้ดูแลเท่านั้น, ลิงก์ 29 วัน, 300 ครั้ง/วัน).
- เทสต์ `tests/v2120.test.js` (mock fetch) · คู่มือ 9ซ (รูปที่ 51–52).
- ระวัง: อย่าตั้งชื่อตัวแปร `CSS` ใน IIFE (บัง window.CSS.escape) — ใช้ helper cssEsc.

## v2.13.0 — รูปแบบ Support ก่อสร้างจริง แบบ 10–14 (15 ธ.ค. 2569)
- TEMPLATES T10 (fire, Wall bracket + ค้ำยัน, `base:'T3'`) · T11 (fire, Clevis hanger เดี่ยว, rod truss A–P) · T12 (fire, Riser clamp A–P–D floor par) · T13 (steam, Pipe rack 2 ชั้น A,E,B,P,Q,R,F,C,D + endplate B) · T14 (steam, Spring trapeze, `base:'T7'`, plateDef tp 1.2).
- `SE.baseTpl(t)` = TEMPLATES[t].base || t — ใช้ทุกที่ที่เดิมเช็ค `tpl==='T3'`/`'T7'` (มิติ 2D, plate 2, deflection) · `SE.t13Geo(p)` บังคับ H1 ≤ H−10, a2<a3.
- support-pipe: defaults อุปกรณ์ (T10 ubolt, T11 hanger, T13 rest/guide/stop + oop, T14 spring k 15 Δ 1.0) · tplChecks T11/T12/T13 (ต้องส่ง ctx.pipeOf) · BOQ T12 Clamp ข้างที่ 2 + Bolt.
- autoSections เรียก tplChecks สำหรับ /^T(7|8|9|13)$/ → แบบ 13 ขยายเสาตามแรงนอกระนาบ.
- doc-center: แผ่นประกับ GP มี `bolts` (จาก cfg.bolt.geo.pts หรือแนวเดียว 3d) + `bd` → plateSvg ไม่ใช้ผัง Anchor (เดิมได้ NaN ทั้งแบบ 3).
- ผล st.last: `dfs` (ไม่ใช่ defl), pcs ใช้ `w`/`wOk`, jcs ใช้ `.type` ตรง ๆ.
- เทสต์ tests/v2130.test.js (อยู่ใน release.sh) · คู่มือ 9ฌ รูปที่ 53–57.

## v2.13.1 — แบบขยายละเอียดตามมาตรฐานเขียนแบบ + Export DXF (15 ธ.ค. 2569)
- มาตรฐานที่ใช้ (อ้างอิงในคู่มือ 9ญ): ISO 5455 สเกล (`SCALES_ISO=[1,2,5,10,20,50,100,200]`, ปิดได้ด้วย `S.dwg.iso=false` → ใช้ `SCALES` เดิม) · ISO 128-20 น้ำหนักเส้น (`LW={thick:0.5,thin:0.25,fine:0.18}` mm, ใส่ผ่าน `lwSvg(g,k)`) · ISO 3098 ตัวอักษร (`TXH={n:2.5,t:3.5}`) · AWS A2.4 สัญลักษณ์เชื่อม (`weldSym`) · แนวปฏิบัติไทย กองอาคารฯ.
- plateSvg: มิติรวมอยู่นอกแผ่น · เส้นตัด A–A (`.dc-cut`) · รูปตัดชื่อ "รูปตัด A–A (...)" (ไม่ใช่ "รูปตัดข้าง" แล้ว — เทสต์เก่าต้องรับทั้งสองแบบ) · แหวนรอง `.dc-wsh` (`wshT(d)`) · Grout 25 mm `.dc-grout` เฉพาะ floor บนคอนกรีต · โน้ตวัสดุ "1. แผ่นเหล็ก PL…" ถึง 5 · Gusset (`x.gusset`) วาดยึด Bolt กับขาเหล็กฉาก `c.parts.mem` type L (ไม่ฝังคอนกรีต).
- ระวัง: `x.mnt` อาจไม่มี (เอกสารจากหน้า Anchor อย่างเดียว) → เรียก `SE.mountName` ต้องเช็ค `x.mnt` ก่อน (บั๊กที่เจอใน regression v292).
- DXF: `src/dxf-export.js` (`window.DxfExport={build,parsePath,parseTransform,enc,toBytes,LAYERS,svgPrims}`) — R12 AC1009, `$DWGCODEPAGE ANSI_874`, ข้อความไทยเก็บเป็นไบต์ TIS-620 ผ่าน `toBytes` (U+0E01–0E5B → 0xA1–0xFB), สัญลักษณ์ Ø→%%c ° →%%d ± →%%p × →x ≥ →>=; 17 เลเยอร์ S-*; mode model (หน่วย SVG ของ dc-svg = cm → ×10 mm, ตัวอักษร = ขนาดกระดาษ × สเกล) / paper. build.py ใส่ dxf-export.js ก่อน doc-center.js.
- doc-center: ปุ่ม `[data-dca="dxf"]` แสดงเฉพาะโหมด dwg · `dxfViews()` ข้ามรูปซ้ำ (outerHTML) และ view ที่มี `data-dxf="skip"` (รูปตำแหน่งในโครงเหล็ก, `view(...,skip=1)`) · `saveDxf()` ดาวน์โหลด Uint8Array. ตัวเลือก `data-dco="iso"`, `data-dco="dxf"` (model/paper).
- DWG สร้างตรงในเบราว์เซอร์ไม่ได้ (รูปแบบปิด Autodesk) → แนะนำ AutoCAD SAVEAS หรือ ODA File Converter.
- ตรวจ DXF นอกเบราว์เซอร์: `pip install ezdxf cairosvg` → `ezdxf.recover.readfile` (errors/fixes = 0) + render ด้วย drawing addon svg backend. ตัวเรนเดอร์ใน sandbox ไม่มีฟอนต์ไทยจึงเห็นเป็นกล่อง แต่สตริงถอดรหัสถูก.
- เทสต์ tests/v2131.test.js (88 ข้อ, ใน release.sh) — stub `URL.createObjectURL` + `HTMLAnchorElement.prototype.click` เพื่อจับไฟล์ดาวน์โหลดใน jsdom. v295 รอ 1200 ms หลังแก้ค่าใน popup (เครื่องช้า). v253auto/v251editor/v291 ไม่ผ่านเป็นครั้งคราวเมื่อรันขนาน 4 ตัว (timing) — รันเดี่ยวผ่าน.
- คู่มือ 9ญ รูปที่ 58–60 + ตัวอย่างจริง T4 PL1 19×200×350 @1:10, T3 PL1 8×200×300 @1:5, J1 PL 6×150×150 @1:2.

## v2.13.2 — ตรวจเว็บซ้ำ + สเกลรายแผ่นตาม ISO + แก้เกณฑ์เวลา v253auto (15 ธ.ค. 2569)
- doc-center: `scaleList(cur)` คืน `SCALES_ISO` เมื่อ `S.dwg.iso!==false` (ค่าเริ่มต้น undefined = ISO) ไม่งั้น `SCALES` · ถ้าแผ่นเคยเลือกค่านอกรายการ (เช่น 15) จะเติมค่านั้นต่อท้ายแล้ว sort เพื่อไม่ให้ select เปลี่ยนค่าเงียบ ๆ · `item()` ใน list ใช้ `scaleList(S.dwg.scale[t.id])` แทน `SCALES.map` · ช่องติ๊ก `data-dco="iso"` เรียก render ใหม่อยู่แล้ว.
- เทสต์ใหม่ tests/v2132.test.js (14 ข้อ, ใน release.sh บรรทัด 11 เป็นตัวแรก): ISO only / ปิด ISO ครบ 15 ค่า / ค่า 1:15 ค้างแสดง / กลับเป็นอัตโนมัติแล้วหาย / title v2.13.2. ยิง change ด้วย `el.dispatchEvent(new w.Event('change',{bubbles:true}))`.
- tests/v253auto: เกณฑ์ `tMax` ใช้ `V253_TMAX_MS` (ค่าเริ่ม 120000) เพราะคอนเทนเนอร์ช้าวัดได้ ~65 s ทั้งที่ผลผ่าน · เพิ่มเช็กค่าเฉลี่ย `tSum/24 < tLim/2` เพื่อจับการช้าลงทั้งชุด. เกณฑ์นี้มีไว้กันค้นไม่จบเท่านั้น.
- คู่มือ 9ญ.6 (ตารางสเกล ISO/ไม่ ISO + ขั้นตอน + ตัวอย่างแบบ 3 PL1 1:15) + changelog 2.13.2.
- เว็บจริงทดสอบผ่าน remote browser (bash proxy บล็อก github.io): ชื่อ v2.13.2, หน้า 📐 ชุดแบบก่อสร้าง, dropdown สเกลเฉพาะ ISO, ปุ่ม DXF.

## v2.13.3 — มาตรฐานเขียนแบบปรับเองได้ + แผ่นแบบขยายมาตรฐาน (Typical) + ตรวจแบบ 10–14 / DXF (16 ธ.ค. 2569)
- doc-center: `LGRP` (ISO 128-20 กลุ่มเส้น 0.35/0.5/0.7/1), `TXS=[1.8,2.5,3.5,5,7]`, `CAP=0.72` (font-size = h ÷ 0.72), `DIMS{term,gap,ext,du}`, `STD_DEF`; `stdAuto()` (A4/A3 → 0.5 · 2.5/3.5 ; A2–A0 → 0.7 · 3.5/5), `stdGet()`, `applyStd()` (เรียกต้น `dwgHtml`), `stdReset()` (เรียกใน render เมื่อไม่ใช่ dwg → รายการคำนวณ/BOQ ใช้ค่า A4 เสมอ). TXH.s ≥ 2.5 mm.
- state: `S.dwg.std={lg,th,tt,term,gap,ext,du}` (ว่าง = อัตโนมัติ) · UI `data-dco="std-*"` ใน `<details class="dc-std">` + ปุ่ม `data-dca="stdreset"` · กระดาษ A1/A0 แสดงเฉพาะโหมด dwg · กรอบ/Title block ใช้ `kk=max(1,W/420)`.
- `fz(h,k)` ใช้แทน font-size ทุกจุดในรูป · `dimLine` ตาม ISO 129-1 (เส้นช่วยเว้น gap เลย ext · ปลาย tick/arrow `path.dc-dimt`/dot `circle.dc-dimt` · ข้อความหมุนไม่เกิน ±90° · ไม่มี transform เมื่อมุม 0) · `dimT(v)` ตามหน่วย cm/mm · หมายเหตุข้อ 1 + ข้อสุดท้าย (มาตรฐานเขียนแบบที่ใช้) ตาม std.
- แผ่นใหม่ `s4t` (TREE dwg หลัง s4): `typViews(c,aw,ah)` → `ancTypSvg` (เต็มกว้าง `.dw-span`), `weldTypSvg` (AISC 360-22 Table J2.4 `weldMin(t)` + J2.2b smax, คืน `.ok`), `boltTypSvg` (รู `stdHole` d+2 · L ปัดขึ้น 5 mm `r5` · grip). ส่วนโผล่ Anchor = ceil(แหวน + 0.8d + 3P) เป็น mm เต็ม (`pitchOf` ISO 261) → ผลรวมมิติลงตัว (T10 M12 hef 90 → L 117).
- ป้ายชี้ `leadTxt` ประมาณความกว้างข้อความ = ตัวอักษร (ไม่นับสระบน/ล่าง/วรรณยุกต์) × h/0.72 × 0.58 — ข้อความยาวทำให้ autoScale เลือกสเกลเล็ก: ให้รูปที่มีข้อความยาวใช้เต็มกว้างหรือย่อข้อความ.
- CSS ใหม่: `.dc-dimt .dc-rod .dc-thr .dc-hid .dc-adh .dc-note`, `.dw-grid .dw-span{grid-column:1/-1}`, `.dc-std .dc-stdg`. DXF CLS: dc-rod/dc-thr → S-ANCHOR, dc-hid → S-HIDDEN, dc-adh → S-CONC.
- ตรวจ: ezdxf 1.4.5 (`recover.readfile` + `audit`) T3/T10/T11/T12/T14 × model/paper = 0 error · cp874 ไทยถูก · ความสูงตัวอักษร paper = {2.5, 3.5, 5} (v2.13.2 มี 1.58–1.87). LibreOffice ไม่อ่าน $DWGCODEPAGE → ไทยเพี้ยน (ข้อจำกัดของ LO ไม่ใช่ไฟล์).
- ภาพตรวจในเครื่อง: ดึง SVG ของแผ่น → `soffice --headless --convert-to png` (ไม่มี rsvg/chromium) · soffice ไม่วาดข้อความ text-anchor=middle ขนาดเล็กมาก (สเกล 1:1) — ตรวจบนเบราว์เซอร์จริงแทน.
- เทสต์ tests/v2133.test.js (38 ข้อ, ตัวแรกใน release.sh) · แก้ v292 (แผ่น 5+nCon เพราะเพิ่ม Typical) · v2132 เช็คชื่อ /2\.1[3-9]\.\d/.
- คู่มือ 9ญ.7 (ตารางค่าเริ่มต้น · รูปเส้นบอกระยะ · รูป Anchor Typical · ตัวอย่างจริงแบบ 10) + changelog 2.13.3.

## v2.13.4 — ความยาว Anchor ตรงกันทุกเอกสาร (16 ธ.ค. 2569)
- ที่มา: ตรวจเว็บจริงแบบ 10/11/12/14 → ตารางวัสดุ/ตารางเบอร์/BOQ ใช้ `h_ef + t + 3d` (ไม่รวมเกราต์, ไม่ใช่ส่วนโผล่จริง) เช่น แบบ 12 = 13.5 cm แต่แผ่น Typical = 142 mm.
- doc-center: helper ใหม่ (หลัง `pitchOf`) `grOf(pl)` (แผ่นบนพื้นที่ไม่ใช่จุดยึดเหล็ก → 2.5 cm), `ancProj(d)` (แหวน + น็อต 0.8d + 3P ปัดขึ้น 1 mm), `ancLen(z,hef,pl)` (cm) — ใช้ใน `amap` (max ต่อเบอร์), หน้า Anchor อย่างเดียว (`face:'wall'`), และ `ancTypSvg`.
- `typViews` เลือกแผ่นของเบอร์นั้นที่ให้ `ancLen` สูงสุด → ค่าในรูป Typical = ตาราง.
- แสดงผล: ตารางวัสดุ `M12 L 142 mm` (เดิม `L=14`) · ตารางเบอร์ `L 14.2 cm` (ทศนิยม 1).
- ค่าตรวจ: T10 117 · T11 117 · T12 142 (เกราต์) · T14 120 (แผ่น 12) · T1 116 · T6 117 mm.
- เทสต์ tests/v2134.test.js (29 ข้อ, ตัวแรกใน release.sh) · คู่มือ changelog + ตัวอย่างแบบ 12 ใน 9ญ.7.
- บทเรียน: ค่าที่แสดงซ้ำหลายเอกสาร (ตาราง/BOQ/รูป) ต้องมาจากฟังก์ชันเดียว — ตรวจด้วยเทสต์ที่เทียบข้อความข้ามแผ่น.
- Release v2.13.4: dev ไม่มีโฟลเดอร์ versions/ → คัดลอก index.html ไป repo versions/ ตรง ๆ · build เขียน sw.js + manifest.webmanifest ใหม่ด้วย ต้องคัดลอกไป repo ทุกครั้ง (รอบนี้ลืม manifest ต้อง push ซ้ำ).

## v2.13.5 — การ์ดกลุ่มหน้าเลือกแบบไม่มีรูปย่อย (16 ธ.ค. 2569)
- ผู้ใช้ขอ (ภาพหน้าจอ): หน้า 🖼️ เลือกรูปแบบ Support ขั้นที่ 1/2 ไม่ต้องแสดงรูปย่อยแต่ละแบบใต้การ์ดกลุ่ม — เฉพาะหน้านี้.
- แก้ src/support-gallery.js `render()` สาขา `!grp`: ลบ `<div class="sg-mini">${ks.slice(0,3).map(ic)}</div>` · คงไอคอน `.sg-g` ชื่อกลุ่ม และ `<small>N แบบ: …</small>` · ขั้นที่ 2/2 (`data-tpl`) ยังใช้ `ic(k)` แสดงรูปครบ · CSS `.sg-mini` ยังอยู่ (ไม่ได้ใช้ ไม่กระทบ).
- เทสต์ tests/v2135.test.js (12 ข้อ, ตัวแรกใน release.sh): การ์ดกลุ่ม 0 svg · ยังมีไอคอน/ชื่อ/รายการ · ขั้นที่ 2 gen 5 / fire 6 / steam 3 แบบพร้อมรูป · v2100 เดิมยังผ่าน.
- คู่มือ: หัวข้อเลือกแบบ Support (ขั้นที่ 1/2) อัปเดตรายการแบบในกลุ่ม (ดับเพลิง 6, 7, 8, 10, 11, 12 · สตีม 9, 13, 14) + บอกว่าไม่มีรูปย่อย · changelog 2.13.5.

## v2.13.6 — ปุ่มสร้างงานใหม่สีทอง + ป๊อปอัปเริ่มงาน 3 ขั้น (16 ธ.ค. 2569)
- ปุ่ม `#spNewTop` (ทอง, ด้านบนสุด) และ `#spNewFab` (มือถือ) เรียก `newJob()` → เปิด gallery ขั้นที่ 1/3 กลุ่ม → 2/3 แบบ → 3/3 ชื่องาน (ต้องใส่, `needName`) + ค่าตั้งต้น → เสร็จ
- เปิดโปรแกรมครั้งแรกแสดงป๊อปอัปเดียวกันทันที; ชื่อว่างกด “เสร็จ” ไม่ได้ (ช่องขอบแดง)
- test: tests/v2136.test.js · regression 49 ชุดผ่านทั้งหมด

## v2.14.0 — 💧 Support ท่อน้ำประปา (แบบ 15–20) + 🏭 Pipe Rack (แบบ 21–25) + PWA ออนไลน์/ออฟไลน์ (16 ธ.ค. 2569)
- แบบใหม่ใช้ `base:` ชี้เรขาคณิต/โมเดลเดิม (T15→T2, T16→T11, T17→T7, T18→T12, T19→T4, T20→T3, T21→T4, T22→T5, T23→T9, T24→T13, T25→T3); โค้ดทุกจุดที่เทียบชื่อแบบต้องใช้ `BT(tpl)` = `SE.baseTpl(tpl)` (support-ui/support-pipe) — ถ้าเทียบตรง `'T9'` แบบใหม่จะหลุดเกณฑ์
- flag: `water:true` / `rack:true`, `dev:'ubolt'|'hanger'|'rack'` (rack → rest/guide/stop ตามลำดับจุด); `TPL_GROUPS` มี 5 กลุ่ม (gen, fire, steam, water, rack)
- defSec ต้องอยู่ใน TYPE_OPTS (arm: H/C/RHS · post: H/RHS) — ใส่ L ที่ arm/post select จะตกเป็น H
- กลุ่มประปา: ไม่ใช้ NFPA 13 (`fpCfg` off), ตัวช่วยน้ำหนักตรวจ §20.2.1 ระยะ ≤ 2.0 ม., §20.4 เหล็กแขวนขั้นต่ำ (≤3″ 3/8″, 4–5″ 1/2″, 6″ 5/8″, 8–12″ 3/4″), §20.1 ท่อยืน, §20.5 ห้ามโซ่/ลวด; อ้างอิง eprocurement.swu.ac.th/upload_att/A_2170.pdf
- Pipe rack: autoSections bump เสานอกระนาบใช้ `BT(cfg.tpl)`; ตัวอย่างแบบ 23 (ท่อ 4/6/4″ ระยะ 6 ม.) ผ่าน max 0.976 แผ่นฐาน
- PWA: sw.js navigation `fetch(...,{cache:'no-cache'})`, cache `anchor-design-v<ver>`, ตรวจอัปเดตทุก 30 นาที/visibility/online; ไม่มีค่าที่ป้อน → reload เอง, มีค่า → toast “อัปเดตเลย”; `#netBadge` ป้ายออฟไลน์
- คู่มือ: หัวข้อ 9ฎ (ประปา + rack พร้อมตัวอย่างจริงแทนค่า) และ 9ฏ (ออฟไลน์/อัปเดต)
- test: tests/v2140.test.js (แม่แบบ/กลุ่ม/แกลเลอรี/§20/คำนวณ 11 แบบ/เอกสาร/PWA); v2100 และ v2135 เปลี่ยนจำนวนกลุ่มเป็น `>=3`

## v2.14.1 — เปิดแอปได้เวอร์ชันล่าสุดทันที + ตัดโค้ดที่ไม่ใช้ (16 ธ.ค. 2569)
- อาการ: เปิดโปรแกรมแล้วเด้งหน้าเก่าก่อน · สาเหตุ (1) sw.js รุ่นก่อน v2.14.0 ดึงหน้าด้วย `fetch(r)` ธรรมดา → ได้ฉบับจาก HTTP cache ของ GitHub Pages (max-age 600 s) (2) SW ใหม่ค้างสถานะ waiting จนผู้ใช้กดปุ่ม “โหลดใหม่”
- แก้: sw.template.js `install` เรียก `self.skipWaiting()` ทันที + `c.addAll(CORE.map(u=>new Request(u,{cache:'no-cache'})))` (ไม่เก็บ './' ซ้ำกับ index.html) — ห้ามเปลี่ยนเป็น fetch+put: test v23mobile จำลอง cache มีแค่ addAll และ fetch ล้มเหลว (offline) · `activate` ลบแคช `anchor-design-*` เก่า + `clients.claim()` · navigation `{cache:'no-cache'}`
- mobile.js: `register('sw.js',{updateViaCache:'none'})`, `chk()` ทันทีที่เปิด + ทุก 30 นาที/visibility/online, `controllerchange` (เฉพาะเมื่อมี controller อยู่ก่อน `hadCtl`) → ยังไม่ป้อนค่า = reload ทันที · ป้อนค่าค้าง = toast “อัปเดตเลย”
- ช่วงเปลี่ยนผ่านจาก v2.13.x: หน้าเก่าอาจโผล่แวบหนึ่งแล้ว reload เอง (SW เก่าฟัง controllerchange อยู่แล้ว)
- ตรวจ SW อื่นบนโดเมนเดียวกัน: ใช้ `navigator.serviceWorker.getRegistrations()` บนหน้า /anchor-app/ ดู scope (Bobo Engineering Suite อยู่ scope /-1/ คุมหน้านี้ไม่ได้)
- ตรวจโค้ดตาย: tools สแกน `/home/user/scan/dead.js` (ชื่อฟังก์ชันที่ปรากฏครั้งเดียวใน src+index+manual+build) → src ไม่มีฟังก์ชันตาย · ใน index.html ฐานเดิมลบ `toggleSummaryPanel`, `renderSummaryPanel`, `renderAllDetails` (อ้าง #summaryGrid ที่ไม่มีใน DOM) · ลบโฟลเดอร์ `webapp_v1_addon/` · DOCS_DATA (PDF 3.4 MB) ยังใช้ในปุ่ม 📚 คู่มือ/เอกสารอ้างอิง ห้ามลบ
- test: tests/v2141.test.js · test v2135/v2136 เปลี่ยนการตรวจเลขเวอร์ชันเป็นเทียบตัวเลข (เดิม regex แตกเมื่อขึ้น 2.14)
- แถบเลือกผลในจอภาพ: support-ui.js ห่อ viewbar + `#sp3dBar` + `#spSvg` + `#sp3dWrap` ใน `<div class="sp-vp" id="spVp" data-dim="2d|3d">` · สีปุ่ม `--c` (G #475569, D #7c3aed, M #dc2626, V #2563eb, N #059669, 3D #0891b2) · ไม่เลือก = พื้นขาว ขอบเส้นประ ○ · เลือก = สีเต็ม ✓ (`!important` ทับสีชมพูของ ui24.css) · ชุดแรง = ชิปอำพันชิดขวา · `aria-pressed`
- 2D ⇄ 3D จอเดียว: ปุ่ม `.sp-dg[data-dg="3D"]` = สลับ 2D/3D · G/D/M/V/N ตั้ง `st.d3.dg` (ผลที่แสดง ใช้ร่วม) และถ้าอยู่ 2D ตั้ง `st.diag` ด้วย → กด M ใน 3D = ยังอยู่ 3D แสดง M · กด 🧊 3D อีกครั้ง → `st.diag=st.d3.dg` · `paintDg()` ทาสถานะ · `stage3D(is3)` ซ่อน/แสดง svg/3D/แถบมุมมอง 3D, ล็อกความสูง canvas = ความสูงรูป 2D ล่าสุด (`st.vpH`, 380 px ถึง 80% ของจอ), fade `.sp-fadein` · ลบ `layout3D`/`vbMark`/แผงซ้าย `#sp3dPanel` (.sp-3dfull/.sp-3dpanel) และปุ่มผล 3D ซ้ำ `.sp-d3` · test ที่เคยกด M เพื่อออกจาก 3D ต้องกด 🧊 3D ก่อน (แก้แล้วใน v22ax, v297, v298)
- ปุ่ม 🔍 เปิดหน้าแก้ไขเต็มจอที่หัวการ์ด Support ถูกเอาออก (support-editor.js ลบ `.ae-open-btn[data-se-open]` ถ้ามี) · เข้าเต็มจอได้จาก Ribbon `[data-rb="sp-full"]` และดับเบิลคลิก · test v251editor ตรวจ 0 ปุ่ม
- คู่มือ: §9ฎ ท่อประปา/Pipe Rack · §9ฏ ออนไลน์/ออฟไลน์/อัปเดตทันที · §9ฐ แถบผลในจอภาพ + §9ฐ.1 2D⇄3D (ตัวอย่างจริง T1)

## v2.14.2 — ชุดคำสั่งแสดงผลลอยอยู่ในกรอบภาพ ทั้ง 2D และ 3D + ตรวจเวอร์ชันเอง (16 ธ.ค. 2569)
- ที่มา: ผู้ใช้ส่งภาพหน้าจอแถบ “📐 Geometry / 〰 Deflection / M — Moment …” สีเขียวอ่อน ไม่มี ○/✓ + บรรทัด Combo แยกใต้แถบ แล้วบอก “คำสั่งนี้ยังไม่ได้ทำ” → ตรวจเว็บจริง v2.14.1 ใน remote browser แล้วแสดงแบบใหม่ถูกต้องทั้ง TH/EN และทั้งโหมด 🧭 ลำดับขั้นตอน / 🗂️ อิสระ → ภาพนั้นมาจากฉบับเก่า ≤ v2.14.0 (แคชเบราว์เซอร์/PWA หรือไฟล์ HTML เก่าบน D:/Drive) · สไตล์เขียวอ่อนมาจาก theme.css `body.theme-sci .viewbtn` + ชมพูของปุ่มเลือกมาจาก ui24.css `.viewbtn.active{color:var(--pink-l)!important}`
- ตีความ “ทำทั้ง 2 โหมด” = 2D และ 3D (และใช้ได้ทั้ง 2 โหมดการแสดงขั้นตอน)
- support-ui.js: `<div class="sp-vp sp-ovl" id="spVp">` · แถบ `.viewbar.sp-vpbar` (G/D/M/V/N + 🧊 3D + `#sp_combo`) ลอยด้านบน (`position:absolute` top/left/right 8px, กระจกขาว blur, `::before` “👁 แสดง”) · แถบมุมมอง 3D `#sp3dBar.sp-vp3bar` ลอยขอบล่าง (กระจกฟ้า) · `fitOvl()` วัดความสูงแถบด้วย ResizeObserver → ตั้ง `--ovt`/`--ovb` เป็น padding ของกรอบเพื่อไม่ให้แถบบังรูป · เรียกท้าย `stage3D()` · กรอบเปลี่ยนสีขอบเป็นฟ้า #22a6c4 เมื่อ 3D · พิมพ์ซ่อนแถบลอย
- support-editor.js wire(): `.se-hint` แทรก “หลัง” กรอบ `.sp-vp` (เดิมแทรกก่อน svg ซึ่งตอนนี้อยู่ในกรอบ)
- ตรวจเวอร์ชันเอง: build.py เขียน `version.json` {version,date} · mobile.js `verCheck()` (หลังเปิด 1.5 s + visibilitychange) ดึง `version.json?t=` no-store → ถ้าเว็บใหม่กว่า: ยังไม่ป้อนค่า = `hardRefresh()` (ลบแคช anchor-design-*, unregister SW, `location.replace('?v=')`, กันวนด้วย sessionStorage) · ป้อนค่าค้าง = toast “อัปเดตเลย” · เปิดจากไฟล์ (file://) = toast บอกเวอร์ชันล่าสุด + ปุ่มเปิดเว็บ · export `MobileApp.verCheck/vNewer`
- release ต้อง copy `version.json` ไป repo ด้วย
- test: tests/v2142.test.js (overlay, CSS absolute, --ovt, se-hint ใต้กรอบ, 2D⇄3D, version.json, vNewer)
- คู่มือ: §9ฐ.2 แถบคำสั่งลอยอยู่ในภาพ (รูป 9ฐ-3, ขั้นตอน 1–4, ตัวอย่างจริง T1 M −0.6 kg-m ชุดแรง 1.4D+1.7L, วิธีแก้ถ้ายังเห็นแถบเก่า)

## v2.14.3 — คำอธิบายสีลูกศรแรงย้ายไปขอบล่างของภาพ (16 ธ.ค. 2569)
- พบจากตรวจเว็บจริง v2.14.2: ใน drawModel() คำอธิบาย `.sp-rcleg` (━ R / ━ −R) อยู่ y=14 ซ้อนกับชื่อรูปแบบ + ชุดแรงที่ y=18 (ซ้อนมาตั้งแต่ก่อน แต่เห็นชัดเมื่อแถบลอยอยู่เหนือมุมบนซ้าย) · โหมด EN ข้อความยาวเกินกรอบด้วย
- แก้: `<text x="8" y="${Hd-8}" class="sp-lbl sp-rcleg">` (ขอบล่างของภาพ, Hd=430 ช่องว่างล่าง pad 80) · ชื่อรูปแบบคงที่ y=18 มุมบนซ้าย
- test v2142 ตรวจ y=${Hd-8} · คู่มือ §9ฐ.2 + changelog v2.14.3

## v2.14.4 — ปุ่มสลับ 2D/3D ชื่อสลับตามโหมด + แถบมุมมอง 3D ด้านข้าง สีเข้มเมื่อเลือก (16 ธ.ค. 2569)
- ที่มา: ผู้ใช้ “ปรับชื่อ 2D,3D รูปแบบการกดเปลี่ยนและสลับชื่อ” (ภาพปุ่ม ✓ 🧊 3D สีชมพูอ่อนขอบทอง) + “ย้ายตำแหน่งให้อยู่ด้านข้าง เมื่อกดแสดงให้แสดงสีเข้ม” (ภาพแถบมุมมอง 3D ที่ขอบล่าง)
- สาเหตุสีชมพู: ui24.css `.viewbtn:hover{background:var(--pink-bg);color:var(--pink);border-color:#b8860b}` ค้างหลังแตะบนจอสัมผัส → support.css override ทุก state ด้วย prefix `.sp-vp .sp-vpbar …` (ต้องชนะ `body.theme-sci .viewbtn.sp-dg:not(.active)`)
- ปุ่ม `[data-dg="3D"]` เป็นสวิตช์: paintDg() ตั้ง label `🧊 ดู 3D` (2D, ฟ้า #0891b2) / `📐 กลับ 2D` (3D, เทาเข้ม #475569) เก็บใน `data-lb` · `::before{content:none}` (ไม่มี ○/✓) · i18n: View 3D / Back to 2D
- ui-tips.js ย้าย `title` → `aria-description` แล้ว removeAttribute('title') → test ต้องอ่าน `aria-description||title`
- แผงด้านข้าง: fitOvl() ถ้าไม่ใช่ `(max-width:700px)` → `#spVp.sp-3dside`, `--ovr`=ความกว้างแผง+16, `--ovb`=0 · มือถือคงขอบล่าง (`--ovb`) · CSS `.sp-vp.sp-ovl.sp-3dside>.sp-vp3bar{right:8px;top:var(--ovt);bottom:8px;width:178px;flex-direction:column}` · `.sp-vp.sp-ovl{padding-right:var(--ovr,0px)}`
- สีเข้ม: `paint3v()` toggle `.active`+aria-pressed บน `.sp-3dv` ตาม `st.d3.view` และ `.on` บน `.sp-3dchk` ตาม checkbox · เรียกจาก stage3D/paint3dBar/คลิกมุมมอง/เปลี่ยนติ๊ก · active = #0b4f63 ตัวขาว
- test v2142: label สลับ, `.sp-3dside`, กด Top → active, ติ๊ก Loads → .on, CSS column/สีเข้ม · คู่มือ §9ฐ.2 ตารางปุ่มสลับ + รูป 9ฐ-4 แผงด้านข้าง + ตัวอย่าง T1 · changelog v2.14.4
- ยังค้าง: โหมด EN คำอธิบายสีลูกศรแรงยาวเกินขอบขวา

## v2.14.5 — ระยะ s + ขอบ e → แผ่น B/N อัตโนมัติ · 📏 ระยะมาตรฐาน · ความหนา t เป็นรายการเรียง Ratio (16 ธ.ค. 2569)
- กล่องแก้ผัง Bolt (popup 🔩 จัดรูปแบบ `#apEd` และหน้าแก้ไข Anchor `#aeOptEd`): ช่อง s_x/s_y + e_x/e_y → `B = (n_x−1)s_x + 2e_x`, `N = (n_y−1)s_y + 2e_y` อัปเดตสด แสดงสมการ · พิมพ์ B/N เอง → e ปรับตาม `e = (B − (n−1)s)/2`
- ปุ่ม 📏 ระยะมาตรฐาน (`.ap-std`): s = smin ACI 17.9.2 (ปัดขึ้น 0.5 cm), e = ระยะขอบแผ่น AISC J3.4 (`AnchorPattern.data().pe`)
- ความหนาแผ่น t (ขั้น ① plate): `.ao-ptrow` รายการไม่มีรูป เรียง Ratio t_req/t มาก → น้อย · แถวที่ใช้ ● · แถวอื่นปุ่ม ✔ เลือก (`data-aeuse="pt|…"`)
- ทดสอบ: tests/v2145.test.js

## v2.14.6 — แผงคำสั่งแสดงผลด้านขวาของจอรูป (Support + Anchor) · รูป Anchor เต็ม tab · ชิ้นที่เลือกกระพริบ (16 ธ.ค. 2569)
- Support `#spVp.sp-sided` > `#spSide.vs-side.sp-vpbar` กลุ่ม `.vs-gdim` (3D) · `.vs-gres` (G/D/M/V/N) · `.vs-gcmb` (`#sp_combo`) · `#sp3dBar.vs-grp` · ปุ่ม `[data-vscol]` ย่อ/ขยาย (localStorage `spSideHide`) · `fitOvl()` ตั้ง `--ovr` = ความกว้างแผง + 16
- Anchor ไฟล์ใหม่ `src/anchor-vp.js` (build.py: หลัง part-select.js): `#aVp.a-vp.sp-sided` > `#aSide` + `#dualGrid` · ย้ายทั้งก้อน `.dual-bar` · `#dualTools` · `.dual-3dbar` · `.dual-layers` (listener delegate บน #dualCard จึงไม่หลุด) · `--avh` = สูงจอ − sticky top (≥420 จอกว้าง) · `AnchorVP.dockBack()` ย้าย `#ssBack` เข้าแอป `.ss-inapp` ไม่ลอยบังรูป
- กระพริบ: anchor3d `BLINK_MIX` [219,39,119] ⇄ [249,168,212] คาบ 1.2 s ทุก 60 ms + ป้าย `selLabel` จาก `api.selInfo` (anchor-editor `selInfo(k)`) · 2D CSS `@keyframes aeBlink` #db2777 ⇄ #f9a8d4 · ปิดเมื่อ prefers-reduced-motion
- ข้อควรระวัง: v251editor ต้องการสีชิ้นที่เลือก r>180 g<70 b>100 — สีเข้มสุดของการกระพริบต้องไม่เข้มกว่า #db2777 · ≤700px แผงอยู่เหนือรูป
- matchMedia ใน jsdom อาจไม่มี → side=true

## v2.14.7 — ปุ่มท้ายแผงป้อนค่า ◀ ย้อนกลับ · ไปต่อ ▶ · ✕ ยกเลิก · ✔ ตกลง (16 ธ.ค. 2569)
- ไฟล์ใหม่ `src/input-nav.js` (build.py: หลัง anchor-vp.js) · `.in-nav` ต่อท้าย `#spInTabs` และ `#anInTabs` · `.in-step` "ขั้น n/N · ชื่อแท็บ"
- snapshot ตอนแผงได้ class `dock-on` (MutationObserver) · Support = `SupportUI.snapshot/restore` (เทียบ JSON ไม่รวม result) · Anchor = Map ค่าทุก control ใน #anchorApp + แถว tbody coordTable/lcTable
- ตกลง = commit (SupportUI.compute / update()) + ปิดแผง · ยกเลิก = restore ถ้าเปลี่ยน + ปิด · ปิดด้วย ✕/Esc/คลิกนอก = เก็บค่า
- `window.InputNav={act,paint,watch,snapshot,tabs}` · ทดสอบ tests/v2147.test.js (รวมเช็ก v2.14.6)
- คู่มือ: หัวข้อ 9ฑ (9ฑ.1–9ฑ.3) + changelog 2.14.6/2.14.7

## v2.14.8 — แยกกลุ่มตามชนิดการแสดง · ◉ ตัวเลือกแผงขวา · ☑ ช่องติกใต้รูป (16 ธ.ค. 2569)
- หลัก UX ที่ผู้ใช้กำหนด: คำสั่งแสดงผลอยู่ "ในกรอบรูป" ทั้งหมด · เลือกได้ 1 อย่าง = ปุ่มกลม ◉/○ ในแผงขวา แยกกลุ่ม · เปิด/ปิด = ช่องติก ☑/☐ ในแถบใต้รูป (`.vs-chkbar`)
- Support: `#sp3dBar` เหลือ `.vs-sub.vs-s3v` (มุมมอง 3D) · ช่องติก `#sp3dLoads/#sp3dReact` ย้ายไป `#spChk` หลัง `#sp3dWrap` (stage3D ซ่อน/แสดงตาม 3D) · paint3v ใช้ `#spChk .sp-3dchk`
- Anchor (`anchor-vp.js`): `#dualTools` มีกลุ่มย่อย `.vs-sub[data-tslot=edit|force|label]` · `show` (forceValBtn, dimToggleBtn) อยู่ `#aChk` ใต้ `#dualGrid` + `.vs-chk3d` (.dual-layers) · ป้ายกำกับ = ปุ่มกลม `[data-lblm=coord|dim]` เรียก `toggleLabelMode()` (#labelModeBtn ซ่อน) · `split3d()` แยก [data-dv] กับ [data-mount] · `tidy()` ทุก 1.5 s จัด #dtMenu / ของที่มาทีหลัง
- `AnchorVP.arrange(host)` ถูกเรียกจาก anchor-editor `moveTools` (ไม่ย้ายซ้ำถ้าอยู่ใน host หรือแถบติก) · หน้าแก้ไขเต็มจอ: viewbar ของ #boltCard → `.ae-vside` (grid คอลัมน์ขวา 200px) + `.ae-chk` ใต้ `svg#diagram` · ปุ่ม `[data-aev]` ย้ายจาก #aeCmds ไป `.ae-3d .ae-3dv` (ใส่ active เอง)
- forceValBtn ข้อความคงที่ "แสดงค่าแรง" (สถานะดูจากช่องติก) — แก้ใน template index.html `toggleForceVals`
- เทสต์ v251editor ปรับ: tools อยู่ใน `#dualCard` / `.diagram-side` (ไม่ใช่ #dualTools ทั้งหมดแล้ว) · ใหม่ tests/v2148.test.js
- คู่มือ 9ฑ.4 + รูป 9ฑ-3
## v2.15.0 — ชิ้นส่วนรองรับ คสล./เหล็ก · 3D ก่อน · ดับเบิลคลิก · แผงค่า 2 ขั้น · Dock 4 ด้าน · เลิกกระพริบ · เหล็กเสริม 3D · 📊 สรุปผล popup (16 ธ.ค. 2569)
- ใหม่ `src/support-rc.js` (`window.SupportRC`): ชิ้นส่วนรองรับจุดยึด col/beam/slab/wall (ACI 318-25) + sbeam/scol (AISC 360-22 ผ่าน `SupportEngine.memberCheck(secObj,mat,F,{kLb ratio})`) · `solve(L,cond,{P:[{a,P}],M,w})` · `autoMembers/sync/compute/rows/detail/open` · popup `#rcPop` (data-rca merge/split/undo/redo/ok · data-rcsel · data-rci) · `rebarFor(node,mnt,face)` / `openNode(node)` สำหรับ 3D
- 3D ก่อน: support-ui `st.diag='3D'` (init อย่าตั้งกลับเป็น M) · anchor-layout injectDual `m0='3d'` iso · เทสต์ที่ทดสอบ 2D ต้องกด 📐 กลับ 2D ก่อน
- ดับเบิลคลิกที่ว่างในกรอบ (#aVp/#spVp) → AnchorEditor.open() / SupportEditor.open(undefined,1) (anchor-vp.js ท้ายไฟล์ ยกเว้นปุ่ม/ช่อง/canvas/svg/แผง)
- แผงค่าที่แสดง Anchor 2 ขั้น: `.vs-disp` (AnchorVP.paintDisp) · ใน index.html template `lblSet/forceSet/setLblSet/setForceSet/getDispState` · anchor-ext forceInfo กรองตาม forceSet (2D=3D)
- Dock: AnchorVP `dockPos/setDock(l|t|b|r)/dockCls` · LS 'vsDock' · คลาส `.vs-dk-X` ทั้ง #aVp และ #spVp · #spChk/#aChk อยู่ใน `.vs-side` · support-ui `size3D()` (cache stickyTop 2 s — ห้ามเรียก getComputedStyle ทุก fitOvl ช้า 4 s)
- เลิกกระพริบ: CSS `.ae-hit .ae-sel{animation:none;fill:#be185d}` + `svg:has(.ae-hit .ae-sel)>…{opacity:.32}` · anchor3d `blinkOn` ต้อง `api.blink===true` · 3D ชิ้นที่เลือก [190,24,93] ชิ้นอื่น mix 55% ขาว alpha×0.2
- เหล็กเสริม 3D: support3d `rebar3(q,B)` วาดใน box คอนกรีตของ mount rc* (บันทึกผ่าน `lastB/rcQ`) · คาน/เสา = barPts + ปลอก (≤40 วง) · พื้น/ผนัง = ตะแกรง (≤24 เส้น/ทิศ) · tag 'rebar' key `rc:<node>` · onDbl ใน support-editor hook → `SupportRC.openNode` · ช่องติก `#sp3dRebar` (st.d3.rebar → scene.rebar)
- 📊 สรุปผล: console.js `openSum/closeSum/sumModel` popup `#sumPop` (.sx-*) ขั้น ① hero ring % + `.sx-card` กลุ่ม + `.sx-mat` ชิ้นวัสดุ · ขั้น ② `.sx-row` → `.sx-calc` clone `#spDetail details` ที่ summary มี `find` · `[data-sxgo]` = goTo + เปิด details · แถบ `#cmdKpis` ใส่ `kpi-off` ทั้ง 2 โหมด (ยังสร้าง .kpi ไว้ให้เทสต์/ลิงก์)
- เทสต์ใหม่ tests/v2150.test.js (3D ก่อน · SS PL/4 · 250 กรณีรวม/แยก · popup · ดับเบิลคลิก · แผงค่า · เหล็กเสริม 3D 18 กรณี · dock · สรุปผล popup) · คู่มือ 9ฒ.1–9ฒ.7

### v2.15.0 — ตรวจสมการ (16 ธ.ค. 2569)
- Hand-check scripts (keep as reference): Anchor = re-derive Nb, ANc, ψ, Ncbg, Vb, Vcbg, Vcpg, Np, Nba from `calculate(lc).steps` and check numbers appear in `buildDetails(res)`; RC = `SupportRC.pmc/pmRatio/solve` vs As·fy(d−a/2), 0.80φP0, PL/4, PL/8, 3PL/16, wL²/8, wL²/12; Steel = `memberCheck` vs Mp, E3 Fcr, G2.1a.
- Fixed: Nb 5/3 law for cast-in hef 11–25 in; β1 from f'c in MPa (support-rc + support-found); HSS H3-6 includes V; Cv2 third branch (G2-11) in G4/G6; DG1 λn′=√(d·bf)/4 (λ=1); footing-column shear label shows 0.17λ√f'c = 0.543√f'c ksc.
- Old tests assumed Support/Anchor open in 2D: before 2D assertions click `.sp-dg[data-dg="3D"]` once when `SupportUI._st.diag==='3D'`; v24dual default dm is now '3d'; selected 3D part colour is dark pink #be185d (not blinking).
- บั๊กที่พบตอนทดสอบ: กรอบรูป `#aVp/#spVp` เคยใส่ `data-dock` → ตัวจับ "คลิกนอกแผงปิดแผง" (`outsideOk()` ใน anchor-dock.js / support-dock.js ถือ `[data-dock]` เป็น "ในแผง") ทำให้คลิกที่ว่างในรูปไม่ปิดแผง 📝 → ใช้ `data-vsdk` แทน **ห้ามใช้ attribute `data-dock` กับอะไรที่ไม่ใช่แผงป้อนค่า**
- ทดสอบเก่าที่เขียนก่อน "เปิดเป็น 3D ก่อน" ต้องสลับเป็น 2D ก่อนตรวจรูป: `{ const _b3=d.querySelector('.sp-dg[data-dg="3D"]'); if(w.SupportUI&&w.SupportUI._st&&w.SupportUI._st.diag==='3D'&&_b3){ _b3.click(); await sleep(250); } }` หลังคลิกแบบ/เปิดแท็บ Support

## v2.15.1 — แผงคำสั่งการแสดง: กว้าง 300 px · ตัวอักษร 13.5 px · ไม่ทับกัน · กลุ่มพับได้ · 🎨 เลือกสีพื้นแผง (16 ธ.ค. 2569)
- CSS (ท้าย `src/support.css`): ตัวแปรบน `.vs-side,.ae-vside` → `--vsw:300px; --vs-bg; --vs-g; --vs-bd; --vs-h` · กว้างแผง `#dualCard .a-vp>.vs-side, .sp-vp.sp-ovl.sp-sided>.vs-side {width:var(--vsw)}` (กฎ `.vs-hide` 40px และ dock บน/ล่าง `width:auto` ใช้ `!important` จึงยังชนะ) · `.vs-side>*{min-width:0;max-width:100%}` (ห้ามใส่ overflow:hidden — ตัด dropdown)
- ปุ่ม/ช่องติก/select ในแผง `:is(#aSide,#spSide)` 13.5px, `white-space:normal`, min-height 32px · psBar เป็นคอลัมน์ ช่องตัวเลข 62px · `.vs-disp .vd-row/.vd-g` เป็น grid `repeat(auto-fill,minmax(122px,1fr))`
- สีแผง: `[data-vst=green|gray|blue|cream|white]` บน `.vs-side/.ae-vside` · ค่าเริ่มต้น green `#edf7ee` · LS `vsTheme` · ปุ่ม 🎨 5 วงใน `.vs-head` (`[data-vstheme]`) สร้างโดย `decor()` ใน anchor-vp.js · `AnchorVP.setTheme(k)`, `AnchorVP.theme`, `AnchorVP.THEMES`
- พับกลุ่ม: กด/Enter ที่ `h5` ของ `.vs-side > .vs-grp` → `.vs-fold` (ซ่อนทุกอย่างยกเว้น h5) · LS `vsFold` = JSON รายชื่อกลุ่ม (คีย์ = ข้อความ h5 ตัดวงเล็บ) · มือถือ ≤700px ไม่พับ · `AnchorVP.toggleFold(g)` แล้วเรียก fit() + `SupportUI.fitOvl()`
- กลุ่ม Anchor 🔢 "ค่าในผัง 2D · ✏️ แก้ไข": ลำดับ force (ค่าที่แสดง 2 ขั้น) → label → edit (psBar, ขอบบนชมพู) · fallback ความกว้างใน fit()/fitOvl = 300
- ทดสอบ: `tests/v2151.test.js` (28 ข้อ: CSS กว้าง/ตัวอักษร, 5 สี, ค่าเริ่มต้นเขียว, สลับสีทั้ง 2 แผง+จำค่า, พับ/กาง+Enter, ลำดับกลุ่ม, data-vsdk, คลิกนอกปิดแผง, dock บน, เวอร์ชัน, คู่มือ 9ฒ.8)
- คู่มือ: หัวข้อ `9ฒ.8` + `hp-ver data-ver="2.15.1"`
- **บทเรียน v2.15.1 (บั๊กหลุดขึ้นเว็บ v2.15.0):** `stage3D()` ใน support-ui.js ใช้ตัวแปร `cv` ที่ไม่ได้ประกาศ ในทางโค้ดที่รันเฉพาะเมื่อมี `window.ResizeObserver` → jsdom ไม่มี ResizeObserver จึงไม่เจอ แต่ Chrome จริงขึ้น "⚠ cv is not defined" ทั้งหน้า Support · แก้ `const cv=$('sp3d')` · **ชุดทดสอบใหม่ต้องใส่ตัวจำลอง** `w.ResizeObserver=class{observe(){} unobserve(){} disconnect(){}}` หลัง load (ดู v2151) และทดสอบออนไลน์ในเบราว์เซอร์จริงทุกครั้งก่อนรายงาน

## v2.15.2 — ช่องติกในแผงค่า 2 ขั้น (Anchor) กลับเป็นช่องติกปกติ (16 ธ.ค. 2569)
- บั๊ก (พบตอนทดสอบออนไลน์ v2.15.1): input checkbox ใน `.vs-disp` มี `data-dv`/`data-dt` → โดนกฎปุ่มตัวเลือก `#aSide [data-dv]{display:flex!important;width:100%}` + `::before` วงกลม + padding/min-height ของปุ่มในแผง → ช่องติกใหญ่ ข้อความตกแนวตั้งทีละตัวอักษร
- แก้: กฎท้าย support.css `html body :is(#aSide,#spSide).vs-side input:is([data-dv],[data-dt],[type=checkbox]){display:inline-block!important;width:15px!important;...}` + `label.vd-ck{display:inline-flex!important}` · **ห้ามใช้ selector แบบ attribute ล้วน (`[data-dv]`) กับสไตล์ปุ่ม — ให้ระบุ tag `button[data-dv]`**
- เทสต์: v2151 ข้อ 4b ตรวจ getComputedStyle ของช่องติกทุกช่อง (jsdom คำนวณ cascade ได้ จับบั๊กนี้ได้)
- Google Drive: ตั้งแต่ 16 ธ.ค. 2569 เก็บไฟล์ HTML + SKILL.md ไว้ในโฟลเดอร์ "01_Anchor Support Design" (ใน "Bobo Engineering Suite") ไม่ใช่ราก Drive
- ไฟล์ HTML ใหญ่เกิน 7.5 MB (ขีดต่อครั้งของ Drive connector) → zip (deflate 9) แล้วอัปโหลดเป็น .zip ลงโฟลเดอร์เดียวกัน (v2.15.2: 7.6 MB → zip 3.1 MB)
## v2.15.3 — คาน/เสารองรับ: ช่วง + น้ำหนักบรรทุกเพิ่ม · บิด + ดัดข้างจากจุดต่อ · ดึงแรง STAAD/ETABS · กดค้างลากเลื่อนรูป · แถบบนซ่อนอัตโนมัติ + 📌 (16 ธ.ค. 2569)
- `support-rc.js`: member เพิ่ม `xP[{a,D,L}]` (คาน = แรงจุด, เสา = บวก N) · `hzP` (% |Ry|) · `hzK` (kg) · `ez` (cm) · `imp` (ตารางนำเข้า {rows,src,unit,sel,flip,off})
  - `oopOf(m,BT,pt)`: คานหน้า 'wall' → Hz ขนานแกนคาน (ไม่ดัดข้าง) T = |Ry|·ez · เสาทุก face → Hz ดัดแกนอ่อน, My = |N|·ez, Tc = Hz·h/2 (face wall) — **บั๊กเดิม: เสา face 'wall' ไม่ได้ Hz**
  - envelope บวก (superpose) แรงนำเข้าทุกชุดแรง · ความยาวนำเข้าต่างจาก ℓ > 2% → scale ระยะ
  - ขั้นรายการคำนวณแรก `loadStep` (cmp=1 ไม่นับอัตราส่วน) แทนค่า wu, Pu จุดเพิ่ม, จุดต่อ, Hz, Tต่อ, สรุปแรงนำเข้า
  - คาน คสล. บิด 22.7: อัตราส่วนเหล็กยืน = (As,ดัด + max(Aℓ,Aℓmin))/ΣAs — **บั๊กเดิมหารด้วยเหล็กที่เหลือหลังดัด (=0) → 3.27e9**
  - เสา คสล.: Bresler (Pu ≥ 0.1f'cAg) หรือผลรวมอัตราส่วน · Tth คูณ √(1+Nu/(0.33Agλ√f'c))
  - เหล็ก: H1-1a/b สองแกน (เสา B1y) + DG9 ปีกเป็นคานรับ Hf,i = Ti/ho (แสดงรายการแต่ละจุด) · HSS H3-6
- นำเข้า `parseImp(text,{unit})`: ETABS Element Forces - Frames (P−=อัด), STAAD Beam Force Detail/End Forces (Fx+=อัด), CSV/TSV/space/; ไม่มีหัว = x,N,V,Vz,T,My,Mz · หน่วย `IMP_U` kN-m/tonf-m/kgf-m/kgf-cm/N-mm (อ่านจากหัวคอลัมน์) · เลือก case |M| มากสุด · flip/off
- เลื่อนรูป: `anchor3d.js`/`support3d.js` กดค้าง `holdMs` 320 ms ไม่ขยับ → pan (คลิกขวา/ล้อ/Shift ทันที) · ลากทันที = หมุน · `part-select.js` 2D pan ด้วย viewBox + `svg.__pzBase` (MutationObserver คืน pan หลังวาดใหม่) — โค้ดที่อ่าน viewBox ฐาน (restable, copyPlan, dxf) ต้องใช้ `__pzBase`
- แถบบนซ่อนอัตโนมัติ (ท้าย `ribbon.js` IIFE `AutoHide`): `header` + `#cmdBar` → แถบบาง `.ah-strip` (▾ + สรุป + 📌) · hover 140 ms แสดงแบบ `position:fixed` ทับ (`.ah-pop`) · ออก 600 ms/คลิกนอก/Esc ซ่อน · 📌 = `localStorage ahPin_hdr/ahPin_cmd` · ปุ่ม 📌 ในแถบ `.ah-inpin` · พิมพ์ยังพิมพ์ header
  - Ribbon: `rb-auto` ซ่อนแถบไอคอน (เห็นแถบเมนู) · hover แถบเมนู 220 ms / กดแท็บ / ▾ = แสดง · กดคำสั่ง = ซ่อน · 📌 `rbPin` · กดแท็บซ้ำ <600 ms หลัง hover ไม่สลับปิด (`shownAt`)
  - แผง 📝 ป้อนค่า: `anDockPin`/`spDockPin` · ปักแล้ว pointerdown นอกแผงไม่ปิด · เริ่มต้นซ่อนเสมอถ้าไม่ปัก
- คู่มือ 9ณ (9ณ.1–9ณ.7) ตัวอย่างค่าจริงจาก engine (ตรวจด้วยสคริปต์ก่อนเขียน — อย่าเดาตัวเลข)
- เทสต์ใหม่: `v2153.test.js` (engine/import/pan) · `v2153b.test.js` (autohide + pin ทั้ง 2 โหมด) · regression รัน `xargs -P 3` timeout 520 (P 4 + 280 s timeout เกินบ่อย)
