---
name: anchor-support-webapp
description: Use when continuing the Anchor & Support Design web app (repo sanyam1986s-hub/anchor-app) — ACI 318-25 Ch.17 anchors, 3D anchor view, auto anchor design, ETABS reaction import, steel support templates with 2D analysis, AISC 360-22 member/plate/weld/bolt checks, version release.
---
# Anchor & Support Design web app

## Layout
- `index.html` — single self-contained offline file (Thai UI, kg-cm). Contains original anchor engine + DOCS_DATA (base64 PDFs, ~3.4 MB line — never print it).
- `src/support-engine.js` — pure calc (sections, Frame2D solver, templates T1–T5, AISC checks, DG1 plate, weld, bolts). No DOM.
- `src/support-ui.js` — Support tab UI (design/check modes, SVG diagrams, detail report, send-to-anchor).
- `src/anchor3d.js` — reusable Canvas 3D viewer (`Anchor3D.create(canvas).setScene(scene)`).
- `src/anchor-ext.js` — anchor tab extras: 3D view button, auto anchor design mode, ETABS Joint Reactions import, app tabs.
- `src/anchor-layout.js` (v2.1) — anchor layout auto-design: grid nx×ny/sx/sy/ox/oy/plate edge with 🔒 locks (`window.AnchorLayout`), per-side concrete edges dL/dR/dT/dB → panelW/H + `window.ANCHOR_PLATE_C`, live re-design (debounced), instant check list with full substitution + fix buttons (`fixes()/applyFix(i)`), dual 2D plan + 3D card (`#dualCard`), Thai materials injected into anchor tab (steelGrade, `#fcPreset`, `#matDetA`).
- `src/support.css` — styles. `tools/build.py VERSION "DATE_TH"` inlines all src into index.html between markers (idempotent).
- `tests/engine.test.js` (node) — statics checks of solver/templates.
- `tests/v2test.js`, `tests/v21test.js` + `tests/harness2.js` (jsdom + canvas stub): `node tests/v21test.js index.html`.

## Workflow (every change)
1. Edit `src/*`, never hand-edit inlined blocks in index.html.
2. Bump version: `python3 tools/build.py 2.x "วว ดด ปปปป(พ.ศ.)"`; copy to `versions/Anchor_Support_Design_v2.x.html`.
3. Test: `node tests/engine.test.js`; jsdom UI test with canvas stub (dispatch change events for presets); compare anchor baseline numbers.
4. Commit + push main (GitHub Pages deploys), back up versioned HTML to Google Drive, report results in Thai.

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
