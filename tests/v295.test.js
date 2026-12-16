// v2.9.5: หน้าแรก “เปิดงาน” popup 2 ขั้น · h_ef อัตโนมัติตามขนาด · ขนาด/h_ef เป็นรายการ · ตารางเบอร์ชิ้นส่วนในแบบ
const {load}=require(__dirname+'/harness2.js');
const {w,errors}=load(process.argv[2],'https://app.test/index.html'); const d=w.document;
let fails=0; const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m); if(!c) fails++;};
const sleep=ms=>new Promise(r=>setTimeout(r,ms)); const $=id=>d.getElementById(id);
const ev=(el,t)=>el.dispatchEvent(new w.Event(t,{bubbles:true}));
const set=(id,v)=>{ $(id).value=v; ev($(id),'input'); ev($(id),'change'); };
(async()=>{
 await sleep(700); const SM=w.SupportModel, AL=w.AnchorLayout;
 /* v2.9.8: ทดสอบนี้เขียนสำหรับ AISC 360-22 LRFD + ASCE 7 (ค่าเริ่มต้นใหม่คือ ASD 89 + กฎกระทรวง) */ { const _m=w.document.getElementById('sp_method'), _a=w.document.getElementById('sp_aset'); if(_m&&_a){ _m.value='LRFD'; _a.value='ACI'; _m.dispatchEvent(new w.Event('change',{bubbles:true})); await new Promise(r=>setTimeout(r,300)); } }
 /* ---------- ① หน้าแรกเปิดงาน ---------- */
 w.showAppTab('support'); await sleep(150); { const _b3=d.querySelector('.sp-dg[data-dg="3D"]'); if(w.SupportUI&&w.SupportUI._st&&w.SupportUI._st.diag==='3D'&&_b3){ _b3.click(); await sleep(250); } }
 const strip=$('spTpls').parentNode, bar=$('ojBar');
 ok(!!bar&&strip.classList.contains('oj-off')&&w.getComputedStyle(strip).display==='none'&&!!bar.querySelector('#ojWiz[data-oj="wiz"]')&&/ดับเบิลคลิก/.test(bar.textContent),'หน้าแรก: แถบ 📂 เปิดงาน · ซ่อนการ์ด 🏗 รูปแบบโครงสร้าง (Model) · มีปุ่ม ⚙️ ตั้งค่างาน 2 ขั้น');
 ok(!!bar.querySelector('[data-oj="go|new"]')&&!!bar.querySelector('[data-oj="go|old"]')&&/รูปแบบ/.test($('ojCur').textContent),'แถบเปิดงานมีปุ่ม 🆕 สร้างงานใหม่ / 📂 เปิดงานเดิม + งานที่เปิดอยู่');
 const ed=w.SupportEditor; ed.select(null); ed.open(undefined,1); await sleep(150);
 const sp=$('seProps')||d; ok(!sp.querySelector('[data-se-opt^="tpl|"]')&&!!sp.querySelector('[data-oj="go|new"]'),'หน้าแก้ไข Support ไม่แสดงการ์ดรูปแบบแล้ว · มีปุ่มเปิดงาน');
 { const a3=d.querySelector('#seFull .ae-3d'); ok(!!a3&&a3.hidden&&w.getComputedStyle(a3).display==='none','หน้าป้อนค่า (เต็มจอ): ไม่แสดง 3D เล็กด้านบนแผงแล้ว'); }
 ed.close&&ed.close(true); await sleep(60);
 const n0=SM.list().length;
 bar.querySelector('[data-oj="go|new"]').click(); await sleep(60);
 const pop=$('ojPop'); ok(pop.classList.contains('open')&&SM.job.step===2&&!!$('ojTpl'),'🆕 จากแถบ → popup ขั้น ② (dropdown ชนิด Support)');
 pop.querySelector('[data-oj="back"]').click(); await sleep(30);
 ok(SM.job.step===1&&pop.querySelectorAll('.oj-tab').length===2&&pop.querySelector('[data-ojs="1"]').classList.contains('on'),'ขั้น ① แท็บ สร้างใหม่ / เปิดงานเดิม');
 pop.querySelector('[data-oj="mode|new"]').click(); await sleep(30);
 ok($('ojTpl').options.length===Object.keys(w.SupportEngine.TEMPLATES).length,'dropdown มีชนิด Support ครบ '+$('ojTpl').options.length+' แบบ');
 $('ojTpl').value='T6'; $('ojName').value='ทดสอบ ท่อดับเพลิง จุด 1'; pop.querySelector('[data-oj="create"]').click(); await sleep(400);
 const st=w.SupportUI._st.last;
 ok(!pop.classList.contains('open')&&st.cfg.tpl==='T6'&&SM.cur.name==='ทดสอบ ท่อดับเพลิง จุด 1','สร้างงานใหม่ T6 ชื่อ "ทดสอบ ท่อดับเพลิง จุด 1"');
 ok(SM.list().length===n0+1&&SM.list()[0].tpl==='T6'&&/ทดสอบ ท่อดับเพลิง/.test($('ojCur').textContent),'บันทึกเข้ารายการทันที · แถบแสดงชื่องาน');
 /* ---------- popup ตั้งค่างาน 2 ขั้น ---------- */
 const wz=$('swPop'); ok(!!wz&&wz.classList.contains('open')&&SM.wiz.step===1,'✔ สร้างงาน → เปิด popup ตั้งค่างาน ขั้น ①');
 ok($('swName').value==='ทดสอบ ท่อดับเพลิง จุด 1'&&$('swTpl').value==='T6','ขั้น ① มีชื่องาน + ชนิด T6');
 const F1=$('swForm').textContent; ok(/คอนกรีต/.test(F1)&&/f'c/.test(F1)&&/h_a/.test(F1)&&/ชนิดเหล็กรูปพรรณ/.test(F1)&&$('swForm').querySelectorAll('[data-m]').length>=8,'ขั้น ① ช่อง ระยะ · คอนกรีต f\'c/h_a · เหล็ก ('+$('swForm').querySelectorAll('[data-m]').length+' ช่อง)');
 ok(!!$('swFig').querySelector('.sm-svgc')&&!!$('swFig').querySelector('.sw-svg'),'ขั้น ① มีรูปโครงสร้าง + รูปหน้าตัดคอนกรีต');
 const reg=wz.__reg, ifc=[...$('swForm').querySelectorAll('[data-m]')].find(m=>reg[+m.dataset.m]===$('sp_fc'));
 ifc.value='280'; ev(ifc,'input'); ev(ifc,'change'); await sleep(1200);
 ok($('sp_fc').value==='280'&&/f'c 280/.test($('swFig').textContent),"แก้ f'c ใน popup → ช่องเดิมเปลี่ยน 280 + รูปอัปเดต");
 ok(/จุดยึด A:/.test($('swMount').textContent),'แสดงชนิดโครงสร้างที่ยึด (จุด A) + ปุ่มเปลี่ยน: '+$('swMount').textContent.slice(0,60));
 wz.querySelector('[data-sw="next"]').click(); await sleep(60);
 const F2=$('swForm').textContent; ok(SM.wiz.step===2&&/หน้าตัด/.test(F2)&&/Anchor/.test(F2)&&!!$('swForm').querySelector('.sm-ld'),'ขั้น ② หน้าตัด · แผ่นเหล็ก/Anchor · ตารางแรง');
 const reg2=wz.__reg, iB=[...$('swForm').querySelectorAll('[data-m]')].find(m=>reg2[+m.dataset.m]===$('sp_pB'));
 iB.value='24'; ev(iB,'input'); ev(iB,'change'); await sleep(1200);
 ok($('sp_pB').value==='24'&&/B = 24 cm/.test($('swFig').textContent),'แก้ B แผ่นเหล็ก → ช่องเดิม 24 + ผังแผ่นอัปเดต');
 if(!$('smName')){ SM.openPop(); SM.closePop(); } if($('smName')) $('smName').value='ชื่อค้างในหน้าบันทึก';
 wz.querySelector('[data-sw="done"]').click(); await sleep(300);
 ok(!wz.classList.contains('open')&&w.SupportUI._st.mode==='check'&&SM.cur.name==='ทดสอบ ท่อดับเพลิง จุด 1','✔ เสร็จ → ปิด popup · โหมด ✍️ ป้อนค่าและตรวจสอบ');
 const rec=SM.list().find(m=>m.id===SM.cur.id); ok(SM.list().length===n0+1&&rec&&rec.snap&&JSON.stringify(rec.snap).includes('"24"'),'บันทึกงานพร้อมค่าที่ป้อน (ไม่ซ้ำรายการ)');
 $('spTpls').querySelector('[data-tpl="T2"]').dispatchEvent(new w.MouseEvent('dblclick',{bubbles:true})); await sleep(150);
 ok(wz.classList.contains('open')&&w.SupportUI._st.tpl==='T2'&&SM.wiz.step===1,'ดับเบิลคลิกการ์ด T2 → popup ตั้งค่างาน ขั้น ①');
 SM.closeWiz(); $('ojWiz').click(); await sleep(150); ok(wz.classList.contains('open')&&SM.wiz.step===1&&w.SupportUI._st.tpl==='T2','กด ⚙️ ตั้งค่างาน 2 ขั้น ในแถบเปิดงาน → popup ขั้น ①');
 SM.closeWiz(); $('ojCur').dispatchEvent(new w.MouseEvent('dblclick',{bubbles:true})); await sleep(150); ok(wz.classList.contains('open')&&SM.wiz.step===1,'ดับเบิลคลิกแถบงานที่เปิดอยู่ → popup ขั้น ①');
 SM.closeWiz(); $('spTpls').querySelector('[data-tpl="T6"]').click(); await sleep(150); { const _b3=d.querySelector('.sp-dg[data-dg="3D"]'); if(w.SupportUI&&w.SupportUI._st&&w.SupportUI._st.diag==='3D'&&_b3){ _b3.click(); await sleep(250); } }
 $('ojBar').querySelector('[data-oj="go|new"]').click(); await sleep(30); $('ojTpl').value='T1'; $('ojName').value='งาน T1'; $('ojPop').querySelector('[data-oj="create"]').click(); await sleep(400); SM.closeWiz();
 ok(w.SupportUI._st.last.cfg.tpl==='T1','สร้างงานที่สอง T1');
 $('ojBar').querySelector('[data-oj="go|old"]').click(); await sleep(40);
 const ls=$('ojList'); ok(!!ls&&ls.options.length===SM.list().length&&/T6/.test([...ls.options].map(o=>o.textContent).join()),'📂 เปิดงานเดิม → dropdown งานที่บันทึก (ชื่อ · ชนิด · วันที่)');
 ls.value=SM.list().find(m=>m.tpl==='T6').id; $('ojPop').querySelector('[data-oj="open"]').click(); await sleep(400);
 ok(w.SupportUI._st.last.cfg.tpl==='T6'&&SM.cur.name==='ทดสอบ ท่อดับเพลิง จุด 1'&&!$('ojPop').classList.contains('open'),'เปิดงานเดิม T6 กลับมาได้');
 /* ---------- ② แบบ: ตารางเบอร์ชิ้นส่วน ---------- */
 w.DocCenter.open('dwg'); await sleep(300);
 const mk=$('dcView').querySelector('[data-mk]'), mt=mk?mk.textContent:'', P=w.DocCenter.parts?w.DocCenter.parts():null;
 ok(!!mk&&mk.closest('.dw-elmk'),'แผ่นรูปด้านมีตารางเบอร์ชิ้นส่วนข้างรูป');
 const L=w.SupportUI._st.last, secs=[...new Set(L.an.model.members.map(m=>m.sec.name))];
 ok(secs.every(s=>mt.includes(s))&&/M1/.test(mt)&&/PL1/.test(mt),'ตารางมี M1 · PL1 และหน้าตัดที่คำนวณได้ '+secs.join(', '));
 const pc=L.pcs[0].pl; ok(mt.includes(`PL ${(pc.B*10).toFixed(0)}×${(pc.N*10).toFixed(0)}×${(pc.tp*10).toFixed(0)} mm`),'แผ่น PL ขนาดตามผลคำนวณ '+pc.B+'×'+pc.N+'×'+pc.tp+' cm');
 ok(/h\s*ef\s*\d+\.\d cm/.test(mt.replace(/\s+/g,' '))||/hef/.test(mt)||/ef \d/.test(mt),'Anchor แสดง h_ef');
 ok(/Fillet \d+ mm/.test(mt),'รอยเชื่อมแสดงขนาด');
 w.DocCenter.close&&w.DocCenter.close();
 /* ---------- ③ h_ef อัตโนมัติ ---------- */
 w.showAppTab('anchor'); await sleep(150);
 set('anchorType','Adhesive'); set('ha','30'); set('anchorSize','M12'); await sleep(80);
 const s12=AL.hefStd('Adhesive','M12',30); ok(s12.hef===9.5&&$('hef').value==='9.5','M12 Adhesive → 8d_a = 9.6 → h_ef 9.5 cm อัตโนมัติ');
 set('anchorSize','M16'); await sleep(60); ok($('hef').value==='13.0','เปลี่ยนเป็น M16 → h_ef 13.0 cm (8×1.6=12.8)');
 const hh=$('hefStdHint'); ok(!!hh&&/อัตโนมัติ/.test(hh.textContent)&&/8d/.test(hh.textContent),'แสดงที่มา: อัตโนมัติ 8d_a');
 set('hef','15'); await sleep(40); ok($('hef').value==='15'&&/แก้เอง/.test(hh.textContent)&&!!hh.querySelector('[data-hefstd]'),'แก้ h_ef เองได้ (✏️ แก้เอง + ปุ่ม ↺ ใช้ค่ามาตรฐาน)');
 hh.querySelector('[data-hefstd]').click(); await sleep(40); ok($('hef').value==='13.0'&&/อัตโนมัติ/.test(hh.textContent),'↺ กลับค่ามาตรฐาน 13.0 cm');
 set('anchorType','Castin'); await sleep(40); ok($('hef').value==='19.0','Cast-in M16 → 12d_a = 19.2 → 19.0 cm');
 set('anchorType','Mechanical'); await sleep(40); ok($('hef').value==='9.5','Mechanical M16 → 6d_a = 9.6 → 9.5 cm');
 set('ha','12'); set('anchorSize','M24'); await sleep(40); ok(+$('hef').value<=12/1.5+1e-9,'บีบเข้าช่วง ACI (≤ h_a/1.5 = 8 cm) → '+$('hef').value);
 set('ha','30'); set('anchorType','Adhesive'); set('anchorSize','M12'); await sleep(80);
 /* ---------- ④ หน้าแก้ไข Anchor: ขนาด/h_ef เป็นรายการ + ปุ่มเลือก ---------- */
 const AE=w.AnchorEditor; AE.select(null); AE.open(); await sleep(80); $('aeProps').querySelector('[data-aest="1"]').click(); await sleep(80);
 const p1=$('aeProps').querySelector('[data-aest-p="1"]'), lists=p1.querySelectorAll('.ao-list');
 const sr=[...p1.querySelectorAll('[data-aeopt^="size|"]')], hr=[...p1.querySelectorAll('[data-aeopt^="hef|"]')];
 ok(lists.length===2&&sr.length===5&&hr.length>=3&&!p1.querySelector('[data-aeopt^="size|"] svg,[data-aeopt^="hef|"] svg'),'ขนาด Anchor + h_ef เป็นรายการ ไม่มีรูป ('+sr.length+' / '+hr.length+' แถว)');
 ok(sr.every(r=>/DCR \d/.test(r.textContent)&&/ผ่าน/.test(r.textContent))&&sr.filter(r=>r.classList.contains('cur')).length===1,'ทุกแถวมี DCR + ผ่าน/ไม่ผ่าน · ใช้อยู่ 1 แถว');
 ok(sr.filter(r=>!r.classList.contains('cur')).every(r=>r.querySelector('[data-aeuse]')),'แถวอื่นมีปุ่ม ✔ เลือก');
 const m16=sr.find(r=>r.dataset.aeopt==='size|M16'); ok(m16&&/13\.0/.test(m16.textContent),'แถว M16 แสดง h_ef มาตรฐาน 13.0');
 m16.querySelector('[data-aeuse]').click(); await sleep(300);
 ok($('anchorSize').value==='M16'&&$('hef').value==='13.0'&&w.calculateAll().list[0].res.inputs.sizeKey==='M16','ปุ่ม ✔ เลือก M16 → ใช้ทันที h_ef 13.0 + คำนวณใหม่');
 const hr2=[...$('aeProps').querySelectorAll('[data-aest-p="1"] [data-aeopt^="hef|"]')].find(r=>!r.classList.contains('cur')), hv=hr2.dataset.aeopt.split('|')[1];
 hr2.querySelector('[data-aeuse]').click(); await sleep(300); ok((+$('hef').value).toFixed(1)===(+hv).toFixed(1)&&$('anchorSize').value==='M16','ปุ่ม ✔ เลือก h_ef '+hv+' (ขนาดคงเดิม)');
 AE.close(true); await sleep(40);
 /* ---------- ⑤ ปุ่มเดียวแก้ทุกปัญหา ---------- */
 { const AE=w.AnchorEditor, AL=w.AnchorLayout;
   set('anchorSize','M10'); await sleep(60); set('hef','6'); await sleep(60);
   AL.setLock('size',true); AL.setLock('hef',true);
   const tr=[...d.querySelectorAll('#lcTable tbody tr')]; tr.forEach((r,i)=>{ r.querySelector('.lc-Nua').value=i?1100:1500; r.querySelector('.lc-Vua').value=i?700:600; ev(r.querySelector('.lc-Nua'),'input'); });
   w.update&&w.update(); await sleep(100);
   AE.select(null); AE.open(); await sleep(150); AE.upd&&AE.upd(); await sleep(150);
   const A0=w.calculateAll(); ok(!A0.allOk,'ตั้งกรณีไม่ผ่าน: DCR สูงสุด '+Math.max(...A0.list.map(x=>x.dcr)).toFixed(3));
   const fb=$('aeRatio').querySelector('[data-ae="fixall"]'); ok(!!fb,'แผง ❌ รายการที่ไม่ผ่าน มีปุ่ม 🛠️ แก้ทุกปัญหาให้ผ่าน (ปุ่มเดียว)');
   if(fb){ fb.click(); await sleep(400); }
   const A1=w.calculateAll(), st=AE.state();
   ok(A1.allOk&&st.ok,'กดปุ่มเดียว → ผ่านทุก Load Case และทุกข้อ (DCR สูงสุด '+Math.max(...A1.list.map(x=>x.dcr)).toFixed(3)+')');
   const txt=$('aeRatio').textContent; ok(/แก้ทุกปัญหาแล้ว/.test(txt)&&/เปลี่ยน:/.test(txt),'แสดงสิ่งที่เปลี่ยน: '+(txt.match(/เปลี่ยน:[^ใ]*/)||[''])[0].slice(0,120));
   ok($('adMin').value==='M10'&&$('adMax').value==='M24','ค่าตั้งค้นหา (ขนาดต่ำสุด/สูงสุด) คืนค่าเดิม');
   AE.close(true); await sleep(40);
   /* กรณีคอนกรีตบางเกิน → บอกเหตุผล */
   set('ha','6'); await sleep(60); tr.forEach(r=>{ r.querySelector('.lc-Nua').value=9000; ev(r.querySelector('.lc-Nua'),'input'); }); w.update&&w.update(); await sleep(80);
   const R=AE.fixAll(); ok(R&&!R.ok&&/ยังไม่ผ่าน/.test(R.msg)&&/h<sub>a<\/sub>|คอนกรีต/.test(R.msg),'แก้ไม่ได้ → บอกข้อที่ยังไม่ผ่าน + สาเหตุ (คอนกรีตที่ล็อกไว้)');
   /* ⑥ง v2.9.6: ข้อความผลแก้อัตโนมัติผูกกับชุดแรงที่แก้ — รับแรง/ค่าใหม่แล้วไม่ค้าง */
   AE.open(); await sleep(150); AE.refresh(); const stale0=/แก้อัตโนมัติแล้วยังไม่ผ่าน/.test($('aeRatio').textContent);
   set('ha','30'); tr.forEach((r,i)=>{ r.querySelector('.lc-Nua').value=i?1800:2600; ev(r.querySelector('.lc-Nua'),'input'); }); w.update&&w.update(); await sleep(60);
   AE.refresh(); await sleep(60); const stale1=/แก้อัตโนมัติแล้วยังไม่ผ่าน/.test($('aeRatio').textContent);
   ok(stale0&&!stale1,'⑥ง ผลแก้อัตโนมัติ (ไม่ผ่าน) แสดงทันทีหลังกด แต่เมื่อแรง/ค่าเปลี่ยนแล้วข้อความเก่าไม่ค้าง ('+stale0+' → '+stale1+')');
   AE.close(true); await sleep(40); }
 /* ---------- ⑥ค ↺ ใช้ค่ามาตรฐาน h_ef ไม่ล็อกช่อง (ทดสอบเว็บจริง v2.9.6) ---------- */
 { w.showAppTab('anchor'); await sleep(150); const L0=AL.lock(); AL.setLock('hef',false); $('hef').value='9'; ev($('hef'),'input'); await sleep(80);
   const b=d.querySelector('[data-hefstd]'); ok(!!b,'h_ef ≠ มาตรฐาน → มีปุ่ม ↺ ใช้ค่ามาตรฐาน'); if(b){ b.click(); await sleep(150); }
   ok(Math.abs(parseFloat($('hef').value)-AL.hefStd($('anchorType').value,$('anchorSize').value,parseFloat($('ha').value)).hef)<1e-6&&AL.lock().hef===false,'กด ↺ → h_ef = ค่ามาตรฐาน และยังเป็น 🔓 (ไม่ล็อกเอง)'); }
 /* ---------- ⑥ข แบบ 6: สลับจุด P เป็น 💧 → ใช้ท่อตามตัวช่วยของแบบ (6" Sch40 @4.6 ม. = 215 kg) ไม่ลดเป็นค่า 4" ---------- */
 { w.showAppTab('support'); await sleep(100); $('spTpls').querySelector('[data-tpl="T6"]').click(); await sleep(300); { const _b3=d.querySelector('.sp-dg[data-dg="3D"]'); if(w.SupportUI&&w.SupportUI._st&&w.SupportUI._st.diag==='3D'&&_b3){ _b3.click(); await sleep(250); } }
   const s6=d.querySelector('#spLoads select.sp-ldt[data-k="P"]'); s6.value='pipe'; ev(s6,'change'); await sleep(300);
   const D6=+d.querySelector('#supportApp .sp-ld[data-k="P"][data-c="D"]').value, f6=d.querySelector('#spLoads tr.sp-ldp[data-k="P"] .sp-ldf[data-f="pipe"]');
   ok(Math.abs(D6-215.4)<0.6&&f6&&f6.value==='6in','แบบ 6: เลือก 💧 ท่อดับเพลิง → ใช้ท่อ 6" Sch40 @4.6 ม. ตามตัวช่วยของแบบ (D = '+D6+' kg)');
   s6.value='gen'; ev(s6,'change'); await sleep(200); }
 /* ---------- ⑥ ชนิดน้ำหนักต่อจุด: ทั่วไป / ท่อดับเพลิง / ท่อ + ทั่วไป ---------- */
 { w.showAppTab('support'); await sleep(100); $('spTpls').querySelector('[data-tpl="T1"]').click(); await sleep(300); { const _b3=d.querySelector('.sp-dg[data-dg="3D"]'); if(w.SupportUI&&w.SupportUI._st&&w.SupportUI._st.diag==='3D'&&_b3){ _b3.click(); await sleep(250); } }
   const sel=d.querySelector('#spLoads select.sp-ldt[data-k="P"]'); ok(!!sel&&sel.value==='gen'&&sel.options.length===3,'ตารางแรงมีช่อง ชนิดน้ำหนัก (ทั่วไป/ท่อดับเพลิง/ท่อ+ทั่วไป) ค่าตั้งต้น = ทั่วไป');
   const D=()=>d.querySelector('#supportApp .sp-ld[data-k="P"][data-c="D"]'), Lq=()=>d.querySelector('#supportApp .sp-ld[data-k="P"][data-c="L"]');
   sel.value='pipe'; ev(sel,'change'); await sleep(350);
   const tr=d.querySelector('#spLoads tr.sp-ldp[data-k="P"]'); ok(!!tr&&D().readOnly,'เลือก 💧 ท่อดับเพลิง → แถวรายละเอียดท่อ + D/L คำนวณอัตโนมัติ (ล็อกช่อง)');
   const TR=()=>d.querySelector('#spLoads tr.sp-ldp[data-k="P"]'), F=f=>TR().querySelector(`.sp-ldf[data-f="${f}"]`); F('pipe').value='4in'; ev(F('pipe'),'change'); F('n').value='2'; ev(F('n'),'input'); F('span').value='4'; ev(F('span'),'input'); F('LL').value='115'; ev(F('LL'),'input'); await sleep(350);
   const pw=w.SupportEngine.pipeWeight('4in',4), W=2*pw.D;
   ok(Math.abs(+D().value-+W.toFixed(1))<0.06&&+Lq().value===115,`ท่อ 4" × 2 ท่อ ระยะ 4 ม. → W = 2 × ${pw.w.toFixed(2)} × 4 = ${W.toFixed(1)} kg = D · L 115`);
   const cfgD=w.SupportUI._st.last.cfg.loads.P.D; ok(Math.abs(cfgD-+W.toFixed(1))<0.06,'ค่า D เข้าการคำนวณ (cfg.loads.P.D = '+cfgD+')');
   ok(/5W \+ 250 lb/.test(TR().textContent)&&new RegExp((5*W+113.4).toFixed(1)).test(TR().textContent),'แสดงวิธีคำนวณ + เกณฑ์ NFPA 13 = '+(5*W+113.4).toFixed(1)+' kg');
   /* Schedule ท่อ */
   F('sch').value='10'; ev(F('sch'),'change'); await sleep(350); const p10=w.SupportEngine.pipeWeight('4in',4,'10');
   ok(p10.t===3.048&&Math.abs(p10.ws-8.34)<1e-6&&Math.abs(+D().value-+(2*p10.D).toFixed(1))<0.06&&/Sch 10/.test(TR().textContent),'Schedule 10 → ตาราง ASME B36.10M t 3.048 มม. · 8.34 kg/m · W = '+(2*p10.D).toFixed(1)+' kg (Sch 40 = '+W.toFixed(1)+')');
   { const t3=d.querySelector('#spLoads tr.sp-ldp[data-k="P"]'), so=t3.querySelector('.sp-ldf[data-f="sch"]'); ok(so.options.length===3&&/t 6\.02 มม\. · 16\.03 kg\/m/.test(so.options[1].textContent),'dropdown Schedule แสดง t · kg/m จากตาราง: '+so.options[1].textContent);
     const tb=t3.querySelector('details.sp-ptd table.sp-ptbl'); ok(!!tb&&tb.tBodies[0].rows.length===10&&/engineeringtoolbox|ASME B36\.10M/.test(t3.querySelector('details.sp-ptd').textContent),'ตารางมาตรฐาน ASME B36.10M 1"–8" × Sch 10/40/80 + อ้างอิงที่มา');
     tb.querySelector('td[data-pp="6in"][data-ps="80"]').click(); await sleep(350); const o6=w.SupportUI.ldtGet('P'), p6=w.SupportEngine.pipeWeight('6in',4,'80');
     ok(o6.pipe==='6in'&&o6.sch==='80'&&Math.abs(+D().value-+(2*p6.D).toFixed(1))<0.06&&d.querySelector('#spLoads details.sp-ptd').open&&!!d.querySelector('#spLoads td.sp-ptc.on[data-pp="6in"][data-ps="80"]'),'คลิกช่อง 6" Sch 80 ในตาราง → เลือกทันที D = '+D().value+' kg ('+p6.ws+' kg/m ท่อเปล่า)'); }
   { const t4=d.querySelector('#spLoads tr.sp-ldp[data-k="P"]'), F4=f=>t4.querySelector(`.sp-ldf[data-f="${f}"]`); F4('pipe').value='4in'; ev(F4('pipe'),'change'); await sleep(200);
     const t5=d.querySelector('#spLoads tr.sp-ldp[data-k="P"]'), s5=t5.querySelector('.sp-ldf[data-f="sch"]'); s5.value='40'; ev(s5,'change'); await sleep(350); }
   /* ชุด Load Combination แยก (เลือกให้อัตโนมัติ) */
   const L1=w.SupportUI._st.last, cf=L1.cfg, cbr=d.querySelector('#spLoads tr.sp-cbrow');
   ok(!!cbr&&cbr.querySelector('.sp-cbs[data-f="S"]').value==='lrfd'&&cbr.querySelector('.sp-cbs[data-f="B"]').value==='nfpa','มีท่อ → แสดงชุด Load Combination 2 ชุด เลือกอัตโนมัติ (โครงเหล็ก = LRFD · Bolt/Anchor = NFPA 13)');
   ok(cf.fp&&cf.fp.on&&cf.combos.some(c=>c.id==='NF')&&L1.an.res.NF,'เพิ่มชุด NF เข้าการวิเคราะห์');
   const Ry=id=>Object.values(L1.an.res[id].reactions).reduce((s,r)=>s+(r.Ry!=null?r.Ry:r[1]),0), sw=L1.an.res.U1?Ry('U1')/1.4-W:0;
   const exp=5*W+113.4+(cf.sw?1.2*sw:0); ok(Math.abs(Ry('NF')-exp)<1,'ชุด NF: ΣRy = 5W + 113.4'+(cf.sw?' + 1.2×น้ำหนักโครง':'')+' = '+Ry('NF').toFixed(1)+' (คาด '+exp.toFixed(1)+')');
   
   const memC=(L1.mcs||[]).map(x=>x.chk&&x.chk.combo);
   ok(!memC.length||memC.every(n=>!/^NF/.test(n)),'โครงเหล็กใช้ชุด LRFD ('+[...new Set(memC)].join(',')+')');
   const lr=w.SupportUI.lcRows(0); ok(lr.length===1&&/^NF /.test(lr[0].name),'แรงส่งหน้า Anchor ใช้ชุด NF เท่านั้น ('+lr.map(x=>x.name).join(',')+')');
   const cB=cbr.querySelector('.sp-cbs[data-f="B"]'); cB.value='env'; ev(cB,'change'); await sleep(350);
   ok(w.SupportUI.lcRows(0).length>=2&&w.SupportUI.lcRows(0).some(x=>/^NF /.test(x.name)),'เลือก “ค่ามากกว่า” → ส่งทั้ง LRFD + NF');
   const cS=d.querySelector('#spLoads tr.sp-cbrow .sp-cbs[data-f="S"]'); cS.value='nfpa'; ev(cS,'change'); await sleep(350);
   const memN=(w.SupportUI._st.last.mcs||[]).map(x=>x.chk&&x.chk.combo); ok(!memN.length||memN.every(n=>/^NF/.test(n)),'โครงเหล็กเลือก NFPA 13 → ใช้ชุด NF');
   cS.value='lrfd'; ev(cS,'change'); cB.value='nfpa'; ev(cB,'change'); await sleep(350);
   const s2=d.querySelector('#spLoads select.sp-ldt[data-k="P"]'); s2.value='mix'; ev(s2,'change'); await sleep(200);
   const t2=d.querySelector('#spLoads tr.sp-ldp[data-k="P"]'), aD=t2.querySelector('[data-f="aD"]'); aD.value='50'; ev(aD,'input'); await sleep(350);
   ok(Math.abs(+D().value-(W+50))<0.06,'💧 ท่อ + น้ำหนักทั่วไปเพิ่ม D 50 → D = '+D().value);
   const L2=w.SupportUI._st.last; ok(Math.abs(L2.cfg.fp.loadsNF.P.D*1.2-(5*W+113.4+1.2*50))<0.1,'ชุด NF ของจุดผสม = 5W+113.4 + 1.2×50');
   const SM=w.SupportModel; SM.openWiz(null,2); await sleep(150); const wz=$('swPop');
   ok(!!wz.querySelector('.sm-ld select')&&!!wz.querySelector('[data-ldw="P"]')&&/NFPA/.test(wz.querySelector('[data-ldw="P"]').textContent)&&!!wz.querySelector('.sw-cbset select'),'popup ตั้งค่างาน ขั้น ② มีชนิดน้ำหนัก + รายละเอียดท่อ + วิธีคำนวณ + ชุด Load Combination');
   const ws=wz.querySelector('.sm-ld select'); ws.value='gen'; ev(ws,'change'); await sleep(350);
   ok(d.querySelector('#spLoads select.sp-ldt[data-k="P"]').value==='gen'&&!D().readOnly&&!wz.querySelector('[data-ldw="P"]'),'เปลี่ยนเป็นน้ำหนักทั่วไปใน popup → ช่องเดิมกลับมาป้อนเองได้');
   ws.closest&&0; const ws2=wz.querySelector('.sm-ld select'); ws2.value='pipe'; ev(ws2,'change'); await sleep(350); SM.closeWiz();
   const snap=w.SupportUI.snapshot(); $('spTpls').querySelector('[data-tpl="T2"]').click(); await sleep(250); { const _b3=d.querySelector('.sp-dg[data-dg="3D"]'); if(w.SupportUI&&w.SupportUI._st&&w.SupportUI._st.diag==='3D'&&_b3){ _b3.click(); await sleep(250); } } w.SupportUI.restore(snap); await sleep(300);
   ok(d.querySelector('#spLoads select.sp-ldt[data-k="P"]').value==='pipe'&&!!d.querySelector('#spLoads tr.sp-ldp'),'บันทึก/เปิดงาน: ชนิดน้ำหนักและค่าท่อกลับมาครบ');
   w.DocCenter.open('calc'); await sleep(400); const cv=$('dcView').textContent; ok(/ชนิดน้ำหนัก/.test(cv)&&/ท่อดับเพลิง/.test(cv)&&/NFPA 13/.test(cv)&&/แยกชุด Load Combination/.test(cv)&&/ACI 318-25/.test(cv),'รายการคำนวณแสดงชนิดน้ำหนัก + วิธีคำนวณท่อ + ชุด Load Combination ที่เลือก + หมายเหตุ ACI'); w.DocCenter.close&&w.DocCenter.close();
   const s3=d.querySelector('#spLoads select.sp-ldt[data-k="P"]'); s3.value='gen'; ev(s3,'change'); await sleep(200); }
 ok(errors.length===0,'ไม่มี JS error '+errors.slice(0,3).join(' | '));
 console.log(fails?fails+' FAILED':'ALL PASS'); process.exit(fails?1:0);
})().catch(e=>{ console.log('FAIL exception '+(e&&e.stack||e)); process.exit(1); });
