/* v2.15.1 — แผงคำสั่งการแสดง: กว้างขึ้น · ตัวอักษรใหญ่ · ไม่ทับกัน · กลุ่มพับได้ · เลือกสีพื้นแผง (ค่าเริ่มต้นเขียวอ่อน)
   รัน: node v2151.test.js ../index.html */
const {load}=require('./harness2.js');
const {w,errors}=load(process.argv[2]||'../index.html','https://app.test/index.html'); const d=w.document;
const sleep=ms=>new Promise(r=>setTimeout(r,ms)); let fails=0;
const ok=(c,m)=>{ console.log((c?'PASS ':'FAIL ')+m); if(!c) fails++; };
const $=id=>d.getElementById(id);
const PE=(el,t,o)=>el.dispatchEvent(new w.MouseEvent(t,Object.assign({bubbles:true,cancelable:true,button:0},o||{})));
w.ResizeObserver=class{ constructor(f){ this.f=f; } observe(){} unobserve(){} disconnect(){} }; /* jsdom ไม่มี ResizeObserver — ใส่ตัวจำลองเพื่อให้ทางโค้ดของเบราว์เซอร์จริงถูกทดสอบด้วย */
(async()=>{ await sleep(900);
 w.showAppTab('anchor'); await sleep(500); for(let i=0;i<20&&!$('aSide');i++) await sleep(150); await sleep(1700);
 w.showAppTab('support'); await sleep(600); if(w.SupportUI&&w.SupportUI.fitOvl) w.SupportUI.fitOvl(); await sleep(200);
 w.showAppTab('anchor'); await sleep(600);
 const AV=w.AnchorVP, aS=$('aSide'), sS=$('spSide');
 /* ---------- 1. CSS: ความกว้าง/ตัวอักษร ---------- */
 const css=[...d.querySelectorAll('style')].map(s=>s.textContent).join('\n');
 ok(/--vsw:300px/.test(css)&&/\.a-vp>\.vs-side,\.sp-vp\.sp-ovl\.sp-sided>\.vs-side\{width:var\(--vsw\);\}/.test(css),'แผงกว้าง 300 px (Anchor + Support)');
 ok(/:is\(#aSide,#spSide\)\.vs-side :is\(button,select,label/.test(css)&&/font-size:13\.5px!important/.test(css),'ปุ่ม/ช่องติกในแผง ตัวอักษร 13.5 px');
 ok(/white-space:normal!important/.test(css)&&/\.vs-side>\*\{min-width:0;max-width:100%/.test(css),'ข้อความในปุ่มขึ้นบรรทัดใหม่ · เนื้อหาไม่ล้นกรอบแผง');
 ok(/\.vs-disp \.vd-row,\.vs-side \.vs-disp \.vd-g\{display:grid/.test(css),'ค่าที่แสดง ขั้น ② เรียงเป็นตาราง (ไม่ทับกัน)');
 ok(/\.vs-side #psBar input\[type=number\]\{width:62px/.test(css),'แถบเลือก/ย้ายชิ้นส่วน: ช่องตัวเลขไม่ล้น');
 /* ---------- 2. สีพื้นแผง ---------- */
 ok(AV&&typeof AV.setTheme==='function'&&AV.THEMES.map(t=>t[0]).join()==='green,gray,blue,cream,white','AnchorVP.setTheme + 5 สี');
 ok(aS&&aS.dataset.vst==='green'&&sS&&sS.dataset.vst==='green'&&AV.theme==='green','ค่าเริ่มต้น = เขียวอ่อน (ทั้ง Anchor และ Support)');
 ok(aS.querySelectorAll('.vs-head .vs-thm [data-vstheme]').length===5&&sS.querySelectorAll('.vs-head .vs-thm [data-vstheme]').length===5,'แถว 🎨 สีแผง 5 วง ในหัวแผงทั้ง 2 จอ');
 ok(aS.querySelector('[data-vstheme="green"]').classList.contains('active'),'วงสีเขียวถูกเลือกอยู่');
 aS.querySelector('[data-vstheme="gray"]').click(); await sleep(40);
 ok(aS.dataset.vst==='gray'&&sS.dataset.vst==='gray'&&w.localStorage.getItem('vsTheme')==='gray','กดสีเทา → ทั้ง 2 แผงเป็นเทาอ่อน + จำค่า');
 ok(aS.querySelector('[data-vstheme="gray"]').getAttribute('aria-checked')==='true'&&aS.querySelector('[data-vstheme="green"]').getAttribute('aria-checked')==='false','สถานะ aria-checked ตรงกับสีที่เลือก');
 ok(/\.vs-side\[data-vst="gray"\],\.ae-vside\[data-vst="gray"\]\{--vs-bg:#f1f3f5/.test(css),'CSS สีเทาอ่อน #f1f3f5');
 sS.querySelector('[data-vstheme="green"]').click(); await sleep(40);
 ok(aS.dataset.vst==='green'&&w.localStorage.getItem('vsTheme')==='green','กดสีเขียวจากแผง Support → กลับค่าเริ่มต้นทั้งคู่');
 /* ---------- 3. กลุ่มพับ/กาง ---------- */
 const gt=aS.querySelector(':scope > .vs-gtab')||aS.querySelector(':scope > .vs-gmode'), h=gt.querySelector(':scope > h5');
 ok(h.getAttribute('role')==='button'&&h.tabIndex===0,'หัวกลุ่มเป็นปุ่ม (กด/แป้นพิมพ์ได้)');
 h.click(); await sleep(40);
 ok(gt.classList.contains('vs-fold')&&h.getAttribute('aria-expanded')==='false'&&/ตาราง|มุมมอง/.test(w.localStorage.getItem('vsFold')||''),'กดหัวกลุ่ม → พับ + จำสถานะ');
 h.dispatchEvent(new w.KeyboardEvent('keydown',{key:'Enter',bubbles:true})); await sleep(40);
 ok(!gt.classList.contains('vs-fold')&&h.getAttribute('aria-expanded')==='true','Enter ที่หัวกลุ่ม → กางกลับ');
 const sg=sS.querySelector(':scope > .vs-gres'); sg.querySelector(':scope > h5').click(); await sleep(40);
 ok(sg.classList.contains('vs-fold'),'แผง Support: กดหัว 📊 ผลที่แสดง → พับ'); sg.querySelector(':scope > h5').click(); await sleep(40);
 ok(!sg.classList.contains('vs-fold'),'กดอีกครั้ง → กาง');
 /* ---------- 4. จัดกลุ่มตามชนิด (Anchor) ---------- */
 const t=$('dualTools'), kids=[...t.children].map(c=>c.dataset.tslot);
 ok(kids.indexOf('force')>=0&&kids.indexOf('edit')>kids.indexOf('force'),'กลุ่ม 🔢: ค่าที่แสดงอยู่ก่อนเครื่องมือแก้ไข ('+kids.join(',')+')');
 ok(/ค่าในผัง 2D · ✏️ แก้ไข/.test(aS.querySelector('.vs-gtool > h5').textContent),'ชื่อกลุ่ม 🔢 ค่าในผัง 2D · ✏️ แก้ไข');
 ok(!!t.querySelector('.vs-sub[data-tslot="force"] .vs-disp')&&t.contains($('psBar')||t),'แผง 2 ขั้น + แถบเลือกชิ้นส่วนยังอยู่ในกลุ่ม');
 /* ---------- 4b. (v2.15.2) ช่องติกในแผงค่า 2 ขั้น ต้องเป็นช่องติกปกติ ไม่โดนสไตล์ปุ่มตัวเลือก ---------- */
 { const ins=[...aS.querySelectorAll('.vs-disp input[type=checkbox]')]; const bad=ins.filter(i=>{ const c=w.getComputedStyle(i); return c.display==='flex'||/^(3\d|[4-9]\d)px$/.test(c.minHeight)||(c.padding&&c.padding!=='0px'&&c.padding!=='0'); });
   ok(ins.length>=4&&!bad.length,'ช่องติกขั้น ①② ทั้งหมด '+ins.length+' ช่อง เป็นช่องติกปกติ (ไม่กว้างเต็ม/ไม่มี padding ปุ่ม)'+(bad.length?' ผิด: '+bad.map(i=>i.dataset.dv||i.dataset.dt).join(','):''));
   const lb=ins.map(i=>i.closest('label')).filter(Boolean); ok(lb.every(l=>w.getComputedStyle(l).display==='inline-flex'),'ป้ายช่องติกเรียงแนวนอน (inline-flex) ข้อความไม่ตกแนวตั้ง'); }
 /* ---------- 5. กรอบรูปไม่ใช้ data-dock (ไม่ชนตัวจับคลิกนอกแผง) ---------- */
 ok(!$('aVp').hasAttribute('data-dock')&&!$('spVp').hasAttribute('data-dock')&&$('aVp').dataset.vsdk==='r','#aVp/#spVp ใช้ data-vsdk แทน data-dock');
 const AD=w.AnchorDock; if(AD&&AD.open){ AD.open('in'); await sleep(60); const sv=$('dualPlan')||$('diagram'); PE(sv,'pointerdown',{clientX:2,clientY:2}); await sleep(40); ok(AD.cur==='','คลิกที่ว่างในรูป → แผง 📝 ป้อนค่าปิด'); }
 /* ---------- 6. วางแผงด้านบน → แถบแนวนอน กว้างอัตโนมัติ ---------- */
 AV.setDock('t'); await sleep(80); ok($('aVp').classList.contains('vs-dk-t')&&$('aVp').dataset.vsdk==='t','วางแผงด้านบนได้'); AV.setDock('r'); await sleep(80);
 ok(w.AnchorVP.dockPos()==='r','กลับขวา (ค่าเริ่มต้น)');
 /* ---------- 6b. Support เปิด 3D ในเบราว์เซอร์จริง (มี ResizeObserver) ต้องไม่ error ---------- */
 w.showAppTab('support'); await sleep(500);
 { const U=w.SupportUI, b3=d.querySelector('.sp-dg[data-dg="3D"]');
   if(U._st.diag==='3D'&&b3){ b3.click(); await sleep(250); } if(b3){ b3.click(); await sleep(400); }
   U.compute&&U.compute(); await sleep(400);
   const vt=(($('spVerdict')||{}).textContent||'')+' '+((d.querySelector('#supportApp')||d.body).textContent.match(/⚠[^·\n]{0,60}/)||[''])[0];
   ok(U._st.diag==='3D'&&!/is not defined|undefined/.test(vt),'Support สลับเป็น 3D (มี ResizeObserver) แล้วคำนวณได้ ไม่มี "cv is not defined" — '+vt.slice(0,70)); }
 w.showAppTab('anchor'); await sleep(400);
 /* ---------- 7. เวอร์ชัน + คู่มือ ---------- */
 const M=w.MobileApp; ok(M&&M.appVer&&/^2\.15\.[1-9]/.test(M.appVer()),'เวอร์ชัน '+(M&&M.appVer&&M.appVer()));
 const H=w.HELP_DATA||''; ok(typeof H==='string'?/9ฒ\.8/.test(H)&&/data-ver="2\.15\.1"/.test(H):true,'คู่มือ Help มีหัวข้อ 9ฒ.8 + ประวัติเวอร์ชัน 2.15.1');
 ok(errors.length===0,'ไม่มี JS error '+errors.slice(0,2).join(' | '));
 console.log(fails?`FAILED ${fails}`:'ALL PASS'); process.exit(fails?1:0);
})();
