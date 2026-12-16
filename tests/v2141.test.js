// v2.14.1: เปิดแอปได้เวอร์ชันล่าสุดทันที (SW skipWaiting + clients.claim + no-cache + updateViaCache none) · ลบโค้ดที่ไม่ได้ใช้
const {load}=require(__dirname+'/harness2.js');
const fs=require('fs'), path=require('path');
const {w,errors}=load(process.argv[2],'https://app.test/index.html'); const d=w.document;
let fails=0; const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m); if(!c) fails++;};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
 await sleep(900);
 const _b3=d.querySelector('.sp-dg[data-dg="3D"]'); if(w.SupportUI&&w.SupportUI._st&&w.SupportUI._st.diag==='3D'&&_b3){ _b3.click(); await sleep(250); } /* v2.15.0: เปิดเป็น 3D ก่อน → กลับ 2D สำหรับเทสต์เดิม */
 const m=d.title.match(/v?(\d+)\.(\d+)\.(\d+)/); ok(m&&(+m[1]*1e6+ +m[2]*1e3+ +m[3])>=2014001,'ชื่อหน้าเป็น v2.14.1 ขึ้นไป: '+d.title);
 const dir=path.dirname(process.argv[2]); const sw=fs.readFileSync(path.join(dir,'sw.js'),'utf8'); const html=fs.readFileSync(process.argv[2],'utf8');
 const inst=sw.slice(sw.indexOf("addEventListener('install'"),sw.indexOf("addEventListener('activate'"));
 ok(/self\.skipWaiting\(\)/.test(inst),'sw.js: install เรียก skipWaiting ทันที (ไม่รอกดปุ่ม)');
 ok(/clients\.claim\(\)/.test(sw)&&/k!==CACHE/.test(sw)&&/caches\.delete/.test(sw),'sw.js: activate ลบแคชเวอร์ชันเก่า + clients.claim');
 ok(/mode==='navigate'[\s\S]{0,80}cache:'no-cache'/.test(sw),'sw.js: หน้าโปรแกรมขอแบบ no-cache เสมอ (ไม่ติดแคช 10 นาทีของ GitHub Pages)');
 ok(/new Request\(u,\{cache:'no-cache'\}\)/.test(inst)&&!/'\.\/',/.test(sw.match(/const CORE=[^;]+/)[0]),'sw.js: เก็บไฟล์ตอนติดตั้งแบบ no-cache · ไม่โหลดหน้า 6.5 MB ซ้ำ 2 ครั้ง');
 ok(/register\('sw\.js',\{updateViaCache:'none'\}\)/.test(html),'หน้าเว็บ: register sw.js แบบ updateViaCache none (ตรวจ sw.js ใหม่จากเว็บทุกครั้ง)');
 ok(/chk\(\); setInterval\(chk/.test(html),'หน้าเว็บ: ตรวจเวอร์ชันใหม่ทันทีที่เปิด + ทุก 30 นาที');
 ok(/hadCtl/.test(html)&&/controllerchange[\s\S]{0,120}touched/.test(html),'หน้าเว็บ: เมื่อ SW ใหม่ยึดหน้า → ยังไม่ป้อนค่า = โหลดใหม่เอง · ป้อนค่าค้าง = ปุ่มอัปเดตเลย');
 ok(!d.querySelector('#supportApp .ae-open-btn[data-se-open]')&&!!d.querySelector('[data-rb="sp-full"]'),'ไม่มีปุ่ม 🔍 เต็มจอในหัวการ์ด Support · Ribbon 🔍 แก้ไขเต็มจอ ยังอยู่');
 ok(d.querySelector('#spVp .sp-vpbar .sp-dg[data-dg="M"]')&&d.querySelector('#spVp #sp_combo')&&d.querySelector('#spVp #spSvg'),'แถบเลือกผล + ชุดแรง อยู่ในกรอบจอภาพเดียวกับรูป (#spVp)');
 { const bs=[...d.querySelectorAll('.sp-dg')]; const a=bs.filter(b=>b.classList.contains('active')); ok(a.length===1&&a[0].getAttribute('aria-pressed')==='true'&&bs.filter(b=>b.getAttribute('aria-pressed')==='false').length===bs.length-1,'สถานะเลือกแสดง 1 ปุ่ม (aria-pressed true) · ที่เหลือไม่เลือก');
   bs.find(b=>b.dataset.dg==='V').click(); const a2=bs.filter(b=>b.classList.contains('active')); ok(a2.length===1&&a2[0].dataset.dg==='V'&&a2[0].getAttribute('aria-pressed')==='true','กด V → V เลือกแสดง ปุ่มอื่นไม่เลือก'); bs.find(b=>b.dataset.dg==='M').click(); }
 ok(/\.viewbtn\.sp-dg\.active[^{]*\{background:var\(--c\)/.test(html)&&/sp-dg\[data-dg="M"\][^{]*\{--c:#dc2626/.test(html),'CSS: สีประจำปุ่ม + เลือก = สีเต็ม / ไม่เลือก = ขอบเส้นประ');
 { const U=w.SupportUI, B=k=>d.querySelector('.sp-dg[data-dg="'+k+'"]'), vp=d.getElementById('spVp'), home=d.getElementById('sp_combo').parentNode;
   B('M').click(); await sleep(80); B('3D').click(); await sleep(200);
   ok(U._st.diag==='3D'&&U._st.d3.dg==='M'&&B('M').classList.contains('active')&&B('3D').classList.contains('active')&&vp.dataset.dim==='3d','2D→3D: ผล M ที่เลือกตามไปใน 3D · ปุ่ม M + 🧊 3D เลือกพร้อมกัน');
   ok(!d.getElementById('sp3dWrap').hidden&&!d.getElementById('sp3dBar').hidden&&vp.contains(d.getElementById('sp3dBar'))&&d.getElementById('sp_combo').parentNode===home,'3D อยู่ในกรอบเดียวกับ 2D · แถบมุมมอง 3D อยู่ในกรอบ · แถบผล/ชุดแรงไม่ย้ายที่');
   ok(d.getElementById('sp3dWrap').classList.contains('sp-fadein')&&parseFloat(d.getElementById('sp3d').style.height)>=380,'สลับแบบค่อย ๆ แสดง (fade) · จอ 3D สูงเท่ารูป 2D ≥ 380 px');
   const cb=d.getElementById('sp_combo'), c2=[...cb.options].map(o=>o.value).find(v=>v!==U._st.combo); if(c2){ cb.value=c2; cb.dispatchEvent(new w.Event('change',{bubbles:true})); await sleep(150); }
   B('N').click(); await sleep(150); ok(U._st.diag==='3D'&&U._st.d3.dg==='N'&&(!c2||U._st.combo===c2),'ใน 3D: เปลี่ยนชุดแรง + กด N → ยังอยู่ 3D แสดง N ชุดแรงที่เลือก');
   B('3D').click(); await sleep(200); ok(U._st.diag==='N'&&d.getElementById('sp3dWrap').hidden&&d.getElementById('sp3dBar').hidden&&d.getElementById('spSvg').style.display===''&&(!c2||U._st.combo===c2)&&d.getElementById('spSvg').classList.contains('sp-fadein'),'กด 🧊 3D อีกครั้ง → กลับ 2D แสดง N ชุดแรงเดิม (ใช้ค่าร่วมกัน)');
   ok(!d.querySelector('#supportApp .sp-d3')&&!d.getElementById('sp3dPanel'),'ไม่มีปุ่มผล 3D ซ้ำ (.sp-d3) และแผงซ้ายเดิม');
   B('M').click(); await sleep(80); }
 ok(!/function (toggleSummaryPanel|renderSummaryPanel|renderAllDetails)\(/.test(html),'ลบฟังก์ชันที่ไม่มีที่ใช้ 3 ตัว (summary panel / renderAllDetails เดิม)');
 ok(typeof w.openDocs==='function'&&typeof w.update==='function','ฟังก์ชันที่ยังใช้ (openDocs, update) ยังอยู่');
 // Anchor tab ยังคำนวณได้หลังตัดโค้ด
 try{ w.update(); ok(true,'Anchor update() ทำงานได้'); }catch(e){ ok(false,'Anchor update() error '+e.message); }
 ok(errors.length===0,'ไม่มี error ในหน้า: '+errors.slice(0,3).join(' | '));
 console.log(fails?fails+' FAIL':'\nALL PASS'); process.exit(fails?1:0);
})();
