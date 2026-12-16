#!/usr/bin/env python3
"""Build: inline src/*.js + src/support.css into index.html (idempotent, marker-based).
Usage: python3 tools/build.py [VERSION]"""
import re, sys, pathlib
ROOT = pathlib.Path(__file__).resolve().parent.parent
VER = sys.argv[1] if len(sys.argv) > 1 else '2.0'
DATE_TH = sys.argv[2] if len(sys.argv) > 2 else '14 ธ.ค. 2569'
p = ROOT / 'index.html'
s = p.read_text(encoding='utf-8')
src = lambda n: (ROOT / 'src' / n).read_text(encoding='utf-8')

def put(s, begin, end, content, anchor, before=True):
    blk = f'{begin}\n{content}\n{end}'
    if begin in s:
        return re.sub(re.escape(begin) + r'.*?' + re.escape(end), lambda m: blk, s, count=1, flags=re.S)
    i = s.index(anchor)
    return s[:i] + blk + '\n' + s[i:] if before else s[:i+len(anchor)] + '\n' + blk + s[i+len(anchor):]

# Help manual: ต้องมีประวัติเวอร์ชันของเวอร์ชันที่ build (บังคับให้อัปเดตคู่มือทุกครั้ง)
manual = (ROOT / 'help' / 'manual.html').read_text(encoding='utf-8')
if f'data-ver="{VER}"' not in manual:
    sys.exit(f'ERROR: help/manual.html ยังไม่มีประวัติเวอร์ชัน data-ver="{VER}" — อัปเดตคู่มือก่อน build')
if not (ROOT / 'src' / 'help-data.js').exists():
    (ROOT / 'src' / 'help-data.js').write_text('window.HELP_DATA={fig:{},ex:{}};', encoding='utf-8')
# CSS
s = put(s, '/*V2-CSS-BEGIN*/', '/*V2-CSS-END*/', src('support.css') + '\n' + src('theme.css') + '\n' + src('help.css') + '\n' + src('mobile.css') + '\n' + src('ui24.css'), '</style>')
# tabs after header
tabs = ('<nav class="app-tabs">'
        '<button type="button" class="app-tab active" data-tab="support" onclick="showAppTab(\'support\')">🏗️ Support เหล็ก + จุดต่อ (AISC 360-22)</button>'
        '<button type="button" class="app-tab" data-tab="anchor" onclick="showAppTab(\'anchor\')">⚓ Anchor to Concrete (ACI 318-25 บทที่ 17)</button>'
        '<button type="button" class="app-tab" data-tab="help" onclick="showAppTab(\'help\')">📖 คู่มือการใช้งาน</button>'
        '</nav>')
s = put(s, '<!--V2-TABS-BEGIN-->', '<!--V2-TABS-END-->', tabs, '</header>', before=False)
# wrap anchor app
if 'id="anchorApp"' not in s:
    s = s.replace('<div class="wrap">', '<div id="anchorApp">\n<div class="wrap">', 1)
    s = s.replace('\n<footer>', '\n</div><!-- /anchorApp -->\n<div id="supportApp" style="display:none"></div>\n<footer>', 1)
# scripts before </body>
js = '<script>\n' + src('support-engine.js') + '\n</script>\n<script>\n' + src('support-pipe.js') + '\n</script>\n<script>\n' + src('custom-input.js') + '\n</script>\n<script>\n' + src('anchor3d.js') + '\n</script>\n<script>\n' + src('support3d.js') + '\n</script>\n<script>\n' + src('support-ui.js') + '\n</script>\n<script>\n' + src('support-found.js') + '\n</script>\n<script>\n' + src('support-rc.js') + '\n</script>\n<script>\n' + src('support-gallery.js') + '\n</script>\n<script>\n' + src('support-loads.js') + '\n</script>\n<script>\n' + src('support-conn.js') + '\n</script>\n<script>\n' + src('anchor-ext.js') + '\n</script>\n<script>\n' + src('anchor-layout.js') + '\n</script>\n<script>\n' + src('console.js') + '\n</script>\n<script>\n' + src('anchor-points.js') + '\n</script>\n<script>\n' + src('anchor-editor.js') + '\n</script>\n<script>\n' + src('anchor-restable.js') + '\n</script>\n<script>\n' + src('support-editor.js') + '\n</script>\n<script>\n' + src('support-joint.js') + '\n</script>\n<script>\n' + src('support-layout.js') + '\n</script>\n<script>\n' + src('support-model.js') + '\n</script>\n<script>\n' + src('support-send.js') + '\n</script>\n<script>\n' + src('support-dock.js') + '\n</script>\n<script>\n' + src('anchor-dock.js') + '\n</script>\n<script>\n' + src('anchor-results.js') + '\n</script>\n<script>\n' + src('ribbon.js') + '\n</script>\n<script>\n' + src('anchor-sync.js') + '\n</script>\n<script>\n' + src('dxf-export.js') + '\n</script>\n<script>\n' + src('doc-center.js') + '\n</script>\n<script>\n' + src('anchor-pattern.js') + '\n</script>\n<script>\n' + src('part-select.js') + '\n</script>\n<script>\n' + src('anchor-vp.js') + '\n</script>\n<script>\n' + src('input-nav.js') + '\n</script>\n<script>\n' + src('help-data.js') + '\n</script>\n<script>\n' + src('help.js') + '\n</script>\n<script>\n' + src('mobile.js') + '\n</script>\n<script>\n' + src('i18n.js') + '\n</script>\n<script>\n' + src('ui-tips.js') + '\n</script>\n<script>\n' + src('bobo-chat.js') + '\n</script>'
s = put(s, '<!--V2-JS-BEGIN-->', '<!--V2-JS-END-->', js, '</body>')
# help template (ก่อนสคริปต์)
s = put(s, '<!--V2-HELP-BEGIN-->', '<!--V2-HELP-END-->', '<template id="helpTpl">\n' + manual.replace('</template>', '<\\/template>') + '\n</template>', '<!--V2-JS-BEGIN-->')

# ---------------- PWA (ติดตั้งเป็นแอป Android / iPhone) ----------------
import json, base64
icons = ROOT / 'icons'; icons.mkdir(exist_ok=True)
s = re.sub(r'<link rel="manifest" href="data:[^"]*">', '<link rel="manifest" href="manifest.webmanifest">', s)
# ไอคอน (สร้างด้วย tools/make_icons.js) ฝังเป็น data URL ใน index.html → ไฟล์เดี่ยวออฟไลน์ยังมีไอคอน iPhone/favicon
b64 = lambda n: base64.b64encode((icons / n).read_bytes()).decode()
s = re.sub(r'<link rel="apple-touch-icon" href="[^"]*">', lambda _: f'<link rel="apple-touch-icon" sizes="180x180" href="data:image/png;base64,{b64("apple-touch-icon.png")}">', s, count=1)
s = re.sub(r'<link rel="icon" type="image/png" href="[^"]*">', lambda _: f'<link rel="icon" type="image/png" href="data:image/png;base64,{b64("favicon-64.png")}">', s, count=1)
manifest = {
  "id": "./", "name": "Anchor & Support Design — ACI 318-25 + AISC 360-22", "short_name": "Anchor Design",
  "description": "ออกแบบ/ตรวจสอบ Anchor to Concrete (ACI 318-25 บทที่ 17) และ Support เหล็ก + จุดต่อ (AISC 360-22)",
  "lang": "th", "dir": "ltr", "start_url": "./?source=pwa", "scope": "./",
  "display": "standalone", "display_override": ["standalone", "minimal-ui"], "orientation": "any",
  "background_color": "#eef8f2", "theme_color": "#0b4d3b", "categories": ["productivity", "utilities", "education"],
  "icons": [{"src": "icons/icon-192.png", "sizes": "192x192", "type": "image/png", "purpose": "any"},
            {"src": "icons/icon-512.png", "sizes": "512x512", "type": "image/png", "purpose": "any"},
            {"src": "icons/icon-maskable-512.png", "sizes": "512x512", "type": "image/png", "purpose": "maskable"}],
  "shortcuts": [{"name": "Anchor to Concrete", "short_name": "Anchor", "url": "./#anchor", "icons": [{"src": "icons/icon-192.png", "sizes": "192x192"}]},
                {"name": "Support เหล็ก + จุดต่อ", "short_name": "Support", "url": "./#support", "icons": [{"src": "icons/icon-192.png", "sizes": "192x192"}]},
                {"name": "คู่มือการใช้งาน", "short_name": "คู่มือ", "url": "./#help", "icons": [{"src": "icons/icon-192.png", "sizes": "192x192"}]}],
  "version": VER}
(ROOT / 'manifest.webmanifest').write_text(json.dumps(manifest, ensure_ascii=False, indent=1), encoding='utf-8')
(ROOT / 'version.json').write_text(json.dumps({'version': VER, 'date': DATE_TH}, ensure_ascii=False), encoding='utf-8')  # v2.14.2 ใช้ตรวจว่าหน้าที่เปิดอยู่เก่ากว่าเว็บหรือไม่
(ROOT / 'sw.js').write_text((ROOT / 'src' / 'sw.template.js').read_text(encoding='utf-8').replace('__VER__', VER), encoding='utf-8')
s = s.replace('content="width=device-width, initial-scale=1.0"', 'content="width=device-width, initial-scale=1.0, viewport-fit=cover"')
s = s.replace('<meta name="theme-color" content="#0B2545">', '<meta name="theme-color" content="#0b4d3b">')
s = s.replace('<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">', '<meta name="apple-mobile-web-app-status-bar-style" content="default">')
# version labels
s = re.sub(r'<title>.*?</title>', f'<title>Anchor &amp; Support Design v{VER} — ACI 318-25 บทที่ 17 + AISC 360-22</title>', s, count=1, flags=re.S)
s = re.sub(r'(<h1>)(.*?)(</h1>)', lambda m: m.group(1) + re.sub(r'\s*<span class="ver-badge">.*?</span>', '', m.group(2)) + f' <span class="ver-badge">v{VER}</span>' + m.group(3), s, count=1, flags=re.S)
s = re.sub(r'(<footer>)(.*?)(</footer>)', lambda m: m.group(1) + re.sub(r'\s*\| เวอร์ชัน .*$', '', m.group(2)) + f' | เวอร์ชัน v{VER} ({DATE_TH})' + m.group(3), s, count=1, flags=re.S)
p.write_text(s, encoding='utf-8')
print('built v' + VER, len(s), 'bytes')
