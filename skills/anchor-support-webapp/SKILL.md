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
- `src/support.css` — styles. `tools/build.py VERSION "DATE_TH"` inlines all src into index.html between markers (idempotent).
- `tests/engine.test.js` (node) — statics checks of solver/templates.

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
