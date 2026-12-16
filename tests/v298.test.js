// v2.9.8: เลือกหลายชิ้น (คลิกค้าง · Ctrl+คลิก · กรอบ · Lasso) · ลากย้าย X/Y + Grid จุด · คลิกนอกแผงป้อนค่า = ซ่อน
const {load}=require(__dirname+'/harness2.js');
const {w,errors}=load(process.argv[2],'https://app.test/index.html'); const d=w.document;
let fails=0; const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m); if(!c) fails++;};
const sleep=ms=>new Promise(r=>setTimeout(r,ms)); const $=id=>d.getElementById(id);
const PE=(el,t,o)=>el.dispatchEvent(new w.MouseEvent(t,Object.assign({bubbles:true,cancelable:true,button:0},o||{})));
(async()=>{
 await sleep(800); const PS=w.PartSelect, AE=w.AnchorEditor;
 ok(!!PS,'มีโมดูล PartSelect');
 w.showAppTab('anchor'); await sleep(300);
 const plan=()=>{ const a=$('dualPlan'); return a&&a.__aeMap&&a.querySelector('.ae-hit')?a:$('diagram'); };
 AE.select(null); await sleep(100);
 const B=()=>w.getBolts().map(b=>[+b.x,+b.y]); const n0=B().length;
 ok(!!plan()&&!!plan().__aeMap&&plan().querySelectorAll('.ae-hit [data-part^="bolt:"]').length===n0,'ผังแปลนมีชั้นคลิก Bolt ครบ '+n0+' ดอก');
 ok(!!$('psBar')&&!!$('psGx')&&!!$('psGy')&&!!$('psShow')&&!!$('psSnap'),'แถบเครื่องมือ: Grid X, Y · แสดง · Snap');
 /* ① Ctrl+คลิก */
 const hit=k=>plan().querySelector(`.ae-hit [data-part="${k}"]`);
 PE(hit('bolt:0'),'click'); await sleep(60);
 ok(PS.keys().join()==='bolt:0'&&AE.sel==='bolt:0','คลิก Bolt #1 → เลือกชิ้นเดียว');
 PE(hit('bolt:2'),'click',{ctrlKey:true}); await sleep(60);
 ok(PS.keys().join()==='bolt:0,bolt:2'&&AE.sel==='bolt:2','Ctrl+คลิก Bolt #3 → เพิ่ม (2 ชิ้น)');
 ok(hit('bolt:0').classList.contains('ps-msel')&&hit('bolt:2').classList.contains('ae-sel'),'ไฮไลต์ทั้ง 2 ดอก');
 PE(hit('bolt:0'),'click',{ctrlKey:true}); await sleep(60);
 ok(PS.keys().join()==='bolt:2','Ctrl+คลิกซ้ำ → ถอดออก');
 PE(hit('plate'),'click',{ctrlKey:true}); PE(hit('concrete'),'click',{ctrlKey:true}); await sleep(60);
 ok(PS.has('plate')&&PS.has('concrete'),'Ctrl+คลิก แผ่น + คอนกรีต เข้าชุดได้ (ทุกชิ้นส่วน)');
 /* ② กรอบ / Lasso (หน่วย cm) */
 const bs=B(); const below=bs.map((b,i)=>b[1]<0?'bolt:'+i:null).filter(Boolean);
 const ks=PS.boxSelect(-50,-50,50,-0.01); ok(ks.filter(k=>/^bolt/.test(k)).sort().join()===below.sort().join(),'▭ กรอบ y < 0 → เลือก '+ks.join(','));
 const ks2=PS.lassoSelect([[-50,0.01],[50,0.01],[0,50]]); const above=bs.map((b,i)=>b[1]>0&&Math.abs(b[0])<50-b[1]?'bolt:'+i:null).filter(Boolean);
 ok(ks2.filter(k=>/^bolt/.test(k)).sort().join()===above.sort().join(),'➰ Lasso สามเหลี่ยมด้านบน → '+ks2.join(','));
 /* ③ Grid / Snap */
 PS.setGrid({gx:2.5,gy:5,snap:true,show:true}); await sleep(80);
 const g=plan().querySelectorAll('.ps-grid circle').length; ok(g>0,'แสดง Grid จุด ('+g+' จุด)');
 const s=PS.snap(-6.1,-9.2); ok(s.x===-5&&s.y===-10,'Snap (gx 2.5, gy 5): (−6.1, −9.2) → ('+s.x+', '+s.y+')');
 PS.setGrid({show:false}); await sleep(60); ok(plan().querySelectorAll('.ps-grid circle').length===0,'ปิดแสดง Grid');
 PS.setGrid({snap:false}); ok(PS.snap(-6.1,-9.2).x===-6.1,'ปิด Snap → ใช้ค่าจริง'); PS.setGrid({snap:true,show:true});
 /* ④ ย้าย */
 PS.set(['bolt:0','bolt:1']); const b0=B(), t0=PS.snap(b0[0][0]+2.4,b0[0][1]-5.6); PS.dragTo('bolt:0',b0[0][0]+2.4,b0[0][1]-5.6); await sleep(250);
 const b1=B(); const dx=b1[0][0]-b0[0][0], dy=b1[0][1]-b0[0][1];
 ok(b1[0][0]===t0.x&&b1[0][1]===t0.y&&Math.abs(t0.x/2.5-Math.round(t0.x/2.5))<1e-9&&Math.abs(t0.y/5-Math.round(t0.y/5))<1e-9&&Math.abs(b1[1][0]-b0[1][0]-dx)<1e-6&&Math.abs(b1[1][1]-b0[1][1]-dy)<1e-6&&b1[2][0]===b0[2][0],`ลาก Bolt #1 (+2.4, −5.6) → snap Δ (${dx}, ${dy}) · #2 ย้ายตาม · #3 อยู่ที่เดิม`);
 const LR=w.eval('typeof lastResult!=="undefined"?lastResult:null'); ok(LR&&Math.abs(LR.geom.bolts[0].x-b1[0][0])<1e-6,'ย้ายแล้วคำนวณใหม่ทันที (ผลใช้พิกัดใหม่)');
 d.body.focus&&d.body.focus(); d.dispatchEvent(new w.KeyboardEvent('keydown',{key:'ArrowLeft',bubbles:true})); await sleep(250);
 const b2=B(); ok(Math.abs(b2[0][0]-(b1[0][0]-2.5))<1e-6,'ลูกศร ← ย้ายทีละช่อง Grid (−2.5)');
 PS.moveBy(-dx+2.5,-dy); await sleep(250); ok(Math.abs(B()[0][0]-b0[0][0])<1e-6&&Math.abs(B()[0][1]-b0[0][1])<1e-6,'↔ ย้าย ΔX ΔY กลับตำแหน่งเดิม');
 /* ⑤ ลากด้วยเมาส์จริง (pointer) */
 const sv=plan(), m=sv.__aeMap, hb=hit('bolt:3'), cx=+hb.getAttribute('cx'), cy=+hb.getAttribute('cy'), b3=B()[3];
 PS.clear(); await sleep(40); PE(hit('bolt:3'),'pointerdown',{clientX:cx,clientY:cy}); PE(sv,'pointermove',{clientX:cx+10,clientY:cy}); PE(sv,'pointermove',{clientX:cx+5*m.sc,clientY:cy-10*m.sc}); PE(sv,'pointerup',{clientX:cx+5*m.sc,clientY:cy-10*m.sc}); PE(hit('bolt:3'),'click'); await sleep(300);
 const b4=B()[3], t4=PS.snap(b3[0]+5,b3[1]+10); ok(b4[0]===t4.x&&b4[1]===t4.y&&PS.keys().join()==='bolt:3','เมาส์: กดค้าง Bolt #4 ลาก +5, +10 cm → ('+b4.join(', ')+') และยังเลือกอยู่');
 PS.moveBy(b3[0]-b4[0],b3[1]-b4[1]); await sleep(250);
 PS.clear(); await sleep(40); PE(sv,'pointerdown',{clientX:2,clientY:2}); PE(sv,'pointermove',{clientX:40,clientY:40}); PE(sv,'pointermove',{clientX:498,clientY:498}); PE(sv,'pointerup',{clientX:498,clientY:498}); PE(sv,'click'); await sleep(120);
 ok(PS.keys().filter(k=>/^bolt/.test(k)).length===n0&&PS.has('plate')&&PS.has('concrete'),'เมาส์: ลากกรอบทั้งผัง → เลือก Bolt ทุกดอก + แผ่น + คอนกรีต');
 PS.clear(); PE(hit('bolt:1'),'pointerdown',{clientX:1,clientY:1}); await sleep(550); ok(PS.keys().join()==='bolt:1','คลิกค้าง 0.45 วินาที → เลือก Bolt #2'); PE(sv,'pointerup',{clientX:1,clientY:1}); PE(hit('bolt:1'),'click'); await sleep(60);
 ok(PS.keys().join()==='bolt:1','คลิกหลังคลิกค้างไม่ล้างการเลือก');
 /* ⑥ เพิ่ม / ลบ Bolt */
 const k=PS.addBolt(); await sleep(250); const nb=B(); ok(nb.length===n0+1&&k==='bolt:'+n0&&PS.keys().join()===k,'➕ Bolt → '+nb.length+' ดอก ที่ ('+nb[n0].join(', ')+') เป็นจุด Grid ว่าง');
 ok(!nb.slice(0,n0).some(b=>b[0]===nb[n0][0]&&b[1]===nb[n0][1]),'ตำแหน่งใหม่ไม่ทับดอกเดิม');
 d.dispatchEvent(new w.KeyboardEvent('keydown',{key:'Delete',bubbles:true})); await sleep(250); ok(B().length===n0&&PS.keys().length===0,'Delete → ลบ Bolt ที่เลือก');
 d.dispatchEvent(new w.KeyboardEvent('keydown',{key:'a',ctrlKey:true,bubbles:true})); await sleep(60); ok(PS.keys().length===n0,'Ctrl+A → เลือก Bolt ทั้งหมด');
 d.dispatchEvent(new w.KeyboardEvent('keydown',{key:'Escape',bubbles:true})); await sleep(60); ok(PS.keys().length===0,'Esc → ล้าง');
 /* ⑦ 3D Ctrl+คลิก */
 const V=w.AnchorExt&&w.AnchorExt.viewer3D&&w.AnchorExt.viewer3D(); if(V&&V.onPick){ V.onPick('bolt:0',{}); V.onPick('bolt:1',{ctrlKey:true}); await sleep(60);
   ok(PS.keys().join()==='bolt:0,bolt:1'&&(V.msel||[]).join()==='bolt:0,bolt:1','3D: คลิก + Ctrl+คลิก → เลือก 2 ดอก (ไฮไลต์ใน 3D)'); }
 PS.clear();
 /* ⑧ คลิกนอกแผงป้อนค่า Anchor */
 const AD=w.AnchorDock; AD.open('in'); await sleep(60); ok(AD.cur==='in','เปิดแผง 📝 ป้อนค่า Anchor');
 PE($('anInTabs').querySelector('input,select,button')||$('anInTabs'),'pointerdown'); await sleep(30); ok(AD.cur==='in','คลิกในแผง → ยังเปิด');
 const fc=$('fc'), v0=fc.value; fc.value='300'; fc.dispatchEvent(new w.Event('input',{bubbles:true}));
 PE(hit('bolt:0'),'pointerdown',{clientX:1,clientY:1}); PE(sv,'pointerup',{clientX:1,clientY:1}); PE(hit('bolt:0'),'click'); await sleep(80);
 ok(AD.cur==='in'&&AD.tab==='as'&&$('fc').value==='300','v2.9.9 คลิกชิ้นส่วน (Bolt) ขณะแผงเปิด → สลับไปแท็บ 🎯 แก้ค่าชิ้นส่วน · ค่า f\'c = 300 ยังอยู่');
 PE(sv,'pointerdown',{clientX:2,clientY:2}); await sleep(40); ok(AD.cur==='','คลิกพื้นที่ว่างในรูป → แผงซ่อนทันที'); fc.value=v0; fc.dispatchEvent(new w.Event('input',{bubbles:true})); AE.select(null);
 /* ⑨ Support: Ctrl+คลิกหลาย Member · ใช้หน้าตัดเดียวกัน · คลิกนอกแผง */
 w.showAppTab('support'); await sleep(250); { const _b3=d.querySelector('.sp-dg[data-dg="3D"]'); if(w.SupportUI&&w.SupportUI._st&&w.SupportUI._st.diag==='3D'&&_b3){ _b3.click(); await sleep(250); } } $('spTpls').querySelector('[data-tpl="T6"]').click(); await sleep(400);
 const mh=[...$('spSvg').querySelectorAll('.sp-mhit')]; ok(mh.length>=2,'Support T6 มี Member '+mh.length+' ชิ้น');
 PE(mh[0],'click'); await sleep(80); PE($('spSvg').querySelectorAll('.sp-mhit')[1],'click',{ctrlKey:true}); await sleep(120);
 const sk=PS.keys('sp'); ok(sk.length===2&&sk.every(x=>/^mem:/.test(x))&&!$('psSpBar').hidden,'Ctrl+คลิก 2 Member → '+sk.join(', ')+' · แถบหลายชิ้นแสดง');
 ok([...$('spSvg').querySelectorAll('.sp-hsel')].length>=2,'รูป 2D ไฮไลต์ทั้ง 2 Member');
 const SU=w.SupportUI, gOf=id=>SU._st.last.an.model.members.find(x=>x.id===id).group; const g1=gOf(sk[0].slice(4)), g2=gOf(sk[1].slice(4));
 const n=PS.applySection(); await sleep(350);
 ok(g1===g2||($('sp_s_'+g1).value===$('sp_s_'+g2).value&&$('sp_t_'+g1).value===$('sp_t_'+g2).value),'🧩 ใช้หน้าตัดเดียวกัน → กลุ่ม '+g1+' = '+g2+' ('+$('sp_s_'+g1).value+') · '+n+' กลุ่ม');
 PS.clear('sp'); await sleep(60);
 const SD=w.SupportDock; SD.open('in'); await sleep(80); ok(SD.cur==='in','เปิดแผง 📝 ป้อนค่า Support');
 PE($('spSvg'),'pointerdown'); await sleep(40); ok(SD.cur==='','คลิกนอกแผง (ที่รูป) → แผง Support ซ่อนทันที');
 PS.setGrid({gx:2.5,gy:2.5,show:true,snap:true,mode:'box'});
 /* ⑩ รายการคำนวณ: ตัวอักษรรูปแบบเดียว · เลขหัวข้ออัตโนมัติ · ตั้งค่า font / สี */
 w.DocCenter.open('calc'); await sleep(500); const sh=[...$('dcView').querySelectorAll('.dc-sheet')];
 ok(sh.length>0&&sh.every(x=>x.classList.contains('dc-rs')&&/--dc-fg:#000000/.test(x.getAttribute('style'))&&/--dc-fs:10.5pt/.test(x.getAttribute('style'))&&/--dc-font:'Sarabun'/.test(x.getAttribute('style'))),'ทุกหน้า: ตัวอักษร Sarabun 10.5 pt สีดำ (ค่ามาตรฐาน) · '+sh.length+' หน้า');
 const h2=[...$('dcView').querySelectorAll('h2.dc-h[data-sid]')].map(h=>h.textContent.trim()), h3=[...$('dcView').querySelectorAll('h3.dc-hn .dc-no')].map(x=>x.textContent);
 ok(h2.length>=2&&h2.every((t,i)=>t.indexOf((i+1)+'.')===0),'บทเรียงเลขอัตโนมัติ: '+h2.slice(0,3).join(' | '));
 let okn=h3.length>0, prev=null; h3.forEach(n=>{ const [a,b]=n.split('.').map(Number); if(prev&&a===prev[0]&&b!==prev[1]+1) okn=false; if(prev&&a!==prev[0]&&b!==1) okn=false; prev=[a,b]; });
 ok(okn,'หัวข้อย่อยเรียง 1.1, 1.2 … อัตโนมัติ ('+h3.length+' หัวข้อ: '+h3.slice(0,6).join(', ')+')');
 const h4=[...$('dcView').querySelectorAll('h4.dc-hn .dc-no')].map(x=>x.textContent); ok(h4.every(n=>/^\d+\.\d+(\.\d+)?$/.test(n)),'หัวข้อย่อยระดับ 3 มีเลข ('+h4.length+')');
 const og=d.querySelector('.dc-rsg'); ok(!!og&&!!og.querySelector('[data-dcrs="font"]')&&!!og.querySelector('[data-dcrs="fs"]')&&og.querySelectorAll('input[type=color]').length===4,'แผงตั้งค่า: แบบอักษร · ขนาด · สีตัวหนังสือ/หัวข้อ/ผ่าน/ไม่ผ่าน');
 const sf=og.querySelector('[data-dcrs="font"]'); sf.value='Tahoma'; sf.dispatchEvent(new w.Event('change',{bubbles:true})); await sleep(300);
 const fs=d.querySelector('.dc-rsg [data-dcrs="fs"]'); fs.value='12'; fs.dispatchEvent(new w.Event('change',{bubbles:true})); await sleep(300);
 const fg=d.querySelector('.dc-rsg [data-dcrs="hc"]'); fg.value='#1f3a93'; fg.dispatchEvent(new w.Event('change',{bubbles:true})); await sleep(300);
 const st1=$('dcView').querySelector('.dc-sheet').getAttribute('style'); ok(/--dc-font:'Tahoma'/.test(st1)&&/--dc-fs:12pt/.test(st1)&&/--dc-hc:#1f3a93/.test(st1),'เปลี่ยน font Tahoma · 12 pt · สีหัวข้อ → ทุกหน้าอัปเดต');
 d.querySelector('[data-dca="rsreset"]').click(); await sleep(300); ok(/--dc-font:'Sarabun'/.test($('dcView').querySelector('.dc-sheet').getAttribute('style')),'↺ มาตรฐาน → กลับ Sarabun 10.5 สีดำ');
 const cls=new Set(); $('dcView').querySelectorAll('.dc-body [class]').forEach(e=>e.classList.forEach(c=>{ if(!/^dc-|^dw-|^ok$|^ng$|^bad$|^warn$|^n$/.test(c)) cls.add(c); })); console.log('INFO คลาสอื่นในรายการคำนวณ: '+[...cls].slice(0,30).join(' '));
 /* ⑪ รายงานละเอียด: Reaction ทุก combo · ตารางแรงออกแบบ × combo · แรงที่แผ่น/Anchor · แผนภาพ G D M V N ทุก combo */
 const DG0=w.SupportUI._st.diag, CB0=w.SupportUI._st.combo;
 { const DC=d.getElementById('dcPop'); const lv=DC.querySelector('input[name="dcLvl"][value="full"]'); if(lv&&!lv.checked){ lv.checked=true; lv.dispatchEvent(new w.Event('change',{bubbles:true})); await sleep(400); }
   const L=w.SupportUI._st.last, cbs=(L.an.combos||[]).filter(x=>x.on!==false&&L.an.res[x.id]);
   ok(['ana-cmb','ana-plf','ana-diag'].every(k=>DC.querySelector('[data-dct="'+k+'"]')),'หัวข้อใหม่ในรายการเลือก: ตารางแรงออกแบบ · แรงที่แผ่น/Anchor · แผนภาพทุก combo');
   const rt=$('dcView').querySelector('table.dc-react'); const rrows=rt?[...rt.tBodies[0].rows]:[]; const cids=new Set(rrows.map(r=>r.cells[0].textContent.replace(/\(S\)/,'').trim()).filter(x=>x));
   ok(rt&&rrows.some(r=>/\d/.test(r.cells[2].textContent)&&r.cells[2].textContent.trim()!=='-')&&cids.size>=cbs.length,'Reaction แสดงค่าจริง (R<sub>x</sub>, R<sub>y</sub>, M<sub>z</sub>) ครบ '+cids.size+'/'+cbs.length+' combo · ตัวอย่าง '+(rrows[0]?[...rrows[0].cells].map(c=>c.textContent).join(' | '):''));
   const R0=Object.entries(L.an.res[cbs[0].id].reactions)[0]; ok(rrows.some(r=>r.cells[1].textContent===R0[0]&&Math.abs(parseFloat(r.cells[3].textContent.replace(/,/g,''))-R0[1].Ry)<1),'ค่า R<sub>y</sub> ในรายงาน = ผลวิเคราะห์ ('+R0[0]+' '+Math.round(R0[1].Ry)+' kg)');
   const ct=$('dcView').querySelector('table.dc-cmb'); ok(ct&&ct.tBodies[0].rows.length>=w.SupportUI._st.last.an.model.members.length&&/★/.test(ct.textContent),'ตารางสรุปแรงออกแบบ Member × combo (N, V, M) + ★ combo วิกฤต + Ratio ('+(ct?ct.tBodies[0].rows.length:0)+' แถว)');
   const pf=[...$('dcView').querySelectorAll('h3[data-sid="ana-plf"]')]; ok(pf.length===1,'แรงที่แผ่นยึด/Anchor ตามแต่ละ combo (N<sub>ua</sub>, V<sub>ua</sub>)');
   const dg=$('dcView').querySelectorAll('.dc-dg'); ok(dg.length>=1+4*cbs.length,'แผนภาพ G + D/M/V/N ครบทุก combo: '+dg.length+' รูป ('+cbs.length+' combo)');
   ok(w.SupportUI._st.diag===DG0&&w.SupportUI._st.combo===CB0,'สถานะจอเดิม (แผนภาพ '+DG0+' · combo '+CB0+') คืนค่าหลังสร้างแผนภาพ');
 }
 /* ⑫ จัดหน้า: ต่อเนื่อง / ไม่ต่อเนื่อง */
 { const DC=d.getElementById('dcPop'), cnt=()=>$('dcView').querySelectorAll('.dc-sheet').length;
   const rc=DC.querySelector('input[name="dcFlow"][value="cont"]'), rp=DC.querySelector('input[name="dcFlow"][value="page"]');
   ok(rc&&rp&&rc.checked,'ตัวเลือกจัดหน้า: ต่อเนื่อง (ค่าเริ่มต้น) / ไม่ต่อเนื่อง');
   const nCont=cnt(); rp.checked=true; rp.dispatchEvent(new w.Event('change',{bubbles:true})); await sleep(400); const nPage=cnt();
   ok(nPage>nCont&&!$('dcView').querySelector('.dc-flow1,.dc-fpage'),'ไม่ต่อเนื่อง → ขึ้นหน้าใหม่ทุกบท ('+nPage+' แผ่น) · ต่อเนื่อง = '+nCont+' แผ่น');
   // จำลองการวัดขนาดหน้า (jsdom ไม่มี layout): ทุกก้อน = 40 px, พื้นที่เนื้อหา 1000 px/หน้า
   const HP=w.HTMLElement.prototype, sv={}; ['offsetHeight','scrollHeight','clientHeight'].forEach(k=>sv[k]=Object.getOwnPropertyDescriptor(HP,k));
   const unit=e=>e.querySelectorAll('tr,p,h2,h3,h4,li,.dc-dg,.dc-step').length;
   Object.defineProperty(HP,'offsetHeight',{configurable:true,get(){ return 100; }});
   Object.defineProperty(HP,'clientHeight',{configurable:true,get(){ return this.classList&&this.classList.contains('dc-fbody')?1000:100; }});
   Object.defineProperty(HP,'scrollHeight',{configurable:true,get(){ return this.classList&&this.classList.contains('dc-fbody')?[...this.children].reduce((a,c)=>a+40*Math.max(1,unit(c)+(/^(TR|P|H[2-4]|LI)$/.test(c.tagName)?1:0)),0):100; }});
   const rc2=DC.querySelector('input[name="dcFlow"][value="cont"]'); rc2.checked=true; rc2.dispatchEvent(new w.Event('change',{bubbles:true})); await sleep(500);
   const fp=[...$('dcView').querySelectorAll('.dc-fpage')], all=[...$('dcView').querySelectorAll('.dc-sheet')];
   const fits=fp.filter(x=>!x.classList.contains('dc-tall')).every(x=>{ const b=x.querySelector('.dc-fbody'); return b.scrollHeight<=b.clientHeight+1; });
   ok(fp.length>=2&&fits,'ต่อเนื่อง → เนื้อหาไหลต่อเต็มหน้าอัตโนมัติ '+fp.length+' หน้า ไม่มีหน้าล้น');
   const fill=fp.slice(0,-1).map(x=>x.querySelector('.dc-fbody').scrollHeight/1000); ok(fill.every(f=>f>=0.6),'ไม่เสียหน้ากระดาษ: ทุกหน้า (ยกเว้นหน้าสุดท้าย) ใช้พื้นที่ ≥ 60% → '+fill.map(f=>Math.round(f*100)+'%').join(' '));
   ok(fp.every(x=>{ const l=x.querySelector('.dc-fbody').lastElementChild; return !l||!/^H[2-5]$/.test(l.tagName); }),'หัวข้อไม่ค้างท้ายหน้า (ยกไปพร้อมเนื้อหา)');
   const tc=$('dcView').querySelectorAll('table.dc-tcont'); ok(tc.length===0||[...tc].every(t=>t.tHead&&t.tHead.rows.length),'ตารางยาวแยกข้ามหน้าพร้อมหัวตารางซ้ำ ('+tc.length+' ช่วงต่อ)');
   ok(all.every((x,i)=>x.dataset.pg==String(i+1))&&(!all[1].querySelector('.dc-foot')||all[all.length-1].querySelector('.dc-foot').textContent.indexOf(all.length+'')>=0),'เลขหน้าเรียง 1…'+all.length+' และ Title block แสดง หน้า / ทั้งหมด');
   const hs=[...$('dcView').querySelectorAll('h2.dc-h[data-sid]')].map(h=>h.textContent.trim()); ok(hs.every((t,i)=>t.indexOf((i+1)+'.')===0),'เลขบทยังเรียงถูกต้องหลังจัดหน้า ('+hs.length+' บท)');
   ['offsetHeight','scrollHeight','clientHeight'].forEach(k=>{ if(sv[k]) Object.defineProperty(HP,k,sv[k]); else delete HP[k]; });
 }
 /* ⑬ Title block ทุกแผ่น + เลือกตำแหน่ง */
 { const DC=d.getElementById('dcPop'), sel=DC.querySelector('select[data-dco="tbpos"]');
   ok(sel&&[...sel.options].map(o=>o.value).join(',')==='bottom,top,right,left'&&sel.value==='bottom','ตัวเลือกตำแหน่ง Title block: ท้ายแผ่น (ค่าเริ่มต้น) · บนแผ่น · แถบขวา · แถบซ้าย');
   const every=()=>{ const a=[...$('dcView').querySelectorAll('.dc-sheet')]; return a.length>0&&a.every(x=>x.querySelector('.dc-foot .dc-tb')); };
   ok(every(),'Title block (โครงการ · ผู้ออกแบบ · ผู้ตรวจ · วันที่ · แผ่นที่) แสดงครบทุกแผ่น');
   for(const pos of ['top','right','left']){ const s2=DC.querySelector('select[data-dco="tbpos"]'); s2.value=pos; s2.dispatchEvent(new w.Event('change',{bubbles:true})); await sleep(350);
     const a=[...$('dcView').querySelectorAll('.dc-sheet')]; ok(a.every(x=>x.classList.contains('dc-tbp-'+pos))&&every(),'ตำแหน่ง '+pos+' → ใช้กับทุกแผ่น ('+a.length+' แผ่น)'); }
   const tb=DC.querySelector('input[data-dco="tbo"]'); tb.value='15'; tb.dispatchEvent(new w.Event('change',{bubbles:true})); await sleep(300);
   ok(/--dc-tbo:15mm/.test($('dcView').querySelector('.dc-sheet').getAttribute('style')),'ปรับระยะห่างขอบ 15 mm');
   const s3=DC.querySelector('select[data-dco="tbpos"]'); s3.value='bottom'; s3.dispatchEvent(new w.Event('change',{bubbles:true})); await sleep(300);
   const t4=DC.querySelector('input[data-dco="tbo"]'); t4.value='9'; t4.dispatchEvent(new w.Event('change',{bubbles:true})); await sleep(300); }
 w.DocCenter.close&&w.DocCenter.close();
 /* ⑭ วิธีออกแบบ ASD 89 (ค่าเริ่มต้น) · เปลี่ยนวิธี → ชุดแรงมาตรฐานทันที · Anchor ใช้ชุดกำลังประลัยแยก (ACI 318-25 φ เต็ม) */
 { const SE=w.SupportEngine, U=w.SupportUI, me=$('sp_method'), as=$('sp_aset');
   ok(me&&as&&me.value==='ASD89'&&as.value==='TH','ค่าเริ่มต้น: เหล็ก AISC ASD 1989 · Anchor ชุดกำลังประลัย วสท./กฎกระทรวง 2566');
   const setM=async(m,a)=>{ me.value=m; if(a) as.value=a; me.dispatchEvent(new w.Event('change',{bubbles:true})); await sleep(900); return U._st.last; };
   let L=await setM('ASD89','TH'); const ids=a=>a.map(c=>c.id).join(',');
   ok(/^TS/.test(ids(U.US(L.cfg)))&&U.US(L.cfg).every(c=>!c.ult),'ASD 89: เหล็กตรวจด้วยชุดใช้งาน (ไม่คูณ factor) '+ids(U.US(L.cfg)));
   ok(U.UB(L.cfg).length>0&&U.UB(L.cfg).every(c=>c.ult&&/^T\d/.test(c.id))&&U.UB(L.cfg).some(c=>c.f.D===1.4&&c.f.L===1.7),'Anchor ใช้ชุดกำลังประลัย 1.4D+1.7L … แยกจากชุดเหล็ก '+ids(U.UB(L.cfg)));
   const mc=L.mcs[0].chk; ok(mc&&mc.method==='ASD89'&&mc.steps.some(s=>/ASD 1989/.test(s.t))&&mc.steps.some(s=>/E2|F1|F4/.test(s.t)),'Member: สมการ ASD 89 (E2/F1/F4/H1) แสดงพร้อมแทนค่า · '+mc.govern+' = '+mc.ratio.toFixed(3));
   const p0=L.pcs[0]; ok(p0&&p0.w&&p0.w.anc&&/^T\d/.test(p0.w.anc.combo.id)&&!p0.w.combo.ult,'แผ่นเหล็ก/รอยเชื่อม ใช้ชุดใช้งาน · แรงต่อ Anchor มาจากชุดประลัย ('+p0.w.anc.combo.id+')');
   ok(p0.w.pc.steps.some(s=>/ASD 89 J9|0\.35f'c/.test(s.h))&&p0.w.wc.steps.some(s=>/0\.30F/.test(s.h)),'แผ่นเหล็ก F<sub>p</sub> = 0.35f\'c√(A2/A1) · รอยเชื่อม 0.30F<sub>EXX</sub> (ASD 89)');
   ok(U.lcRows(0).every(r=>/^T\d/.test(r.name)),'ตาราง LC ส่งไป Anchor = ชุดประลัยเท่านั้น ('+U.lcRows(0).length+' ชุด)');
   ok(/ASD 1989/.test($('spMethNote').textContent)&&/ACI 318-25/.test($('spMethNote').textContent),'คำอธิบายวิธีออกแบบ + ACI 318-25 ใต้ตัวเลือก');
   const rA=mc.ratio, sA=L.an.combos.length;
   L=await setM('LRFD','ACI'); const mL=L.mcs[0].chk;
   ok(L.an.combos.some(c=>c.id==='U2')&&!L.an.combos.some(c=>/^TS/.test(c.id))&&U.US(L.cfg).every(c=>c.ult),'เลือก LRFD + ACI → โหลด 1.2D+1.6L (ASCE 7 / ACI 318-25 §5.3) ทันที · เหล็กใช้ชุดประลัย');
   ok(mL.method==='LRFD'&&Math.abs(mL.ratio-rA)>1e-6,'คำนวณใหม่ทั้งหมด: ratio เปลี่ยน '+rA.toFixed(3)+' → '+mL.ratio.toFixed(3));
   L=await setM('ASD360','TH');
   ok(L.an.combos.some(c=>c.id==='A2')&&L.an.combos.some(c=>c.id==='T1')&&L.mcs[0].chk.steps[0].t.indexOf('360-22 ASD')>=0,'AISC 360-22 ASD: ASCE 7 §2.4 ใช้งาน + Anchor วสท. · R<sub>n</sub>/Ω (φΩ = 1.5)');
   // ค่าตรวจมือ ASD 89 (H-200×100×5.5×8, F_y 2,400 ksc, P = 3 t, M = 600 kg-m, L = 3 m)
   const sec=SE.SECTIONS['H-200x100x5.5x8'], r=SE.memberCheckASD89(sec,{Fy:2400,Fu:4000},{Nt:0,Nc:3000,M:60000,V:800,L:300},{kind:'frame',K:1,kLb:1,Cb:1});
   const Cc=Math.sqrt(2*Math.PI**2*2040000/2400), klr=300/sec.ry, Fa=12*Math.PI**2*2040000/(23*klr*klr);
   ok(klr>Cc&&Math.abs(r.phiPc-Fa*sec.A)<1&&Math.abs(Fa-597)<2,'ตรวจมือ E2-2: KL/r = '+klr.toFixed(1)+' > C<sub>c</sub> = '+Cc.toFixed(1)+' → F<sub>a</sub> = '+Fa.toFixed(0)+' ksc');
   ok(Math.abs(r.phiMn/176.09-1125)<3&&Math.abs(r.ratio-0.454)<0.002,'ตรวจมือ F1-8 F<sub>b</sub> = 1,125 ksc · H1-1 = 0.454');
   L=await setM('ASD89','TH'); ok(L.an.combos.length===sA,'กลับ ASD 89 → ชุดแรงเดิม '+sA+' ชุด');
   w.DocCenter.open&&w.DocCenter.open('calc'); await sleep(600); const tx=$('dcView')?$('dcView').textContent:'';
   ok(/Allowable Stress Design/.test(tx)&&/ACI 318-25 บทที่ 17/.test(tx)&&/ชุดแรงแยกกัน/.test(tx),'รายการคำนวณระบุวิธี ASD 89 + Anchor ACI 318-25 + การแยกชุดแรง');
   w.DocCenter.close&&w.DocCenter.close(); }
 /* ⑮ φ ของ Anchor เลือกได้: ACI 318-25 (ค่าเริ่มต้น 100%) / วสท. (ACI 318-11 §D.4.5 คู่กับ 1.4D+1.7L) */
 { w.showAppTab('anchor'); await sleep(300); const ps=$('phiSrc'); ok(!!ps&&ps.value==='ACI25','φ ค่าเริ่มต้น = ACI 318-25 (ใช้ 100%)');
   const r0=w.eval('lastResult'), ph0=w.eval('phiSet')($('anchorType').value);
   ok(ph0.src==='ACI25'&&ph0.breakoutV===0.70,'ACI 318-25: φ breakout เฉือน 0.70 · เหล็ก '+ph0.steelT+'/'+ph0.steelV);
   ps.value='EIT'; ps.dispatchEvent(new w.Event('change',{bubbles:true})); await sleep(500);
   const ph1=w.eval('phiSet')($('anchorType').value), r1=w.eval('lastResult');
   ok(ph1.src==='EIT'&&ph1.breakoutV===0.75&&ph1.pryout===0.75&&(ph1.steelT===0.80||ph1.steelT===0.70),'วสท.: φ breakout เฉือน/pryout 0.75 · เหล็ก '+ph1.steelT+'/'+ph1.steelV);
   const sc=JSON.stringify((r1&&r1.steps&&r1.steps.phi)||(r1&&r1.phi)||{}); ok(/"src":"EIT"/.test(sc)||r1!==r0,'เปลี่ยน φ → คำนวณใหม่ทันที');
   const dt=($('detailOut')||d.body).textContent; ok(/ACI 318-11 §D\.4\.5/.test(w.SupportUI.phiTxt())&&/ACI 318-11|วสท/.test(($('phiHint')||{textContent:''}).textContent+w.SupportUI.methodBlock(w.SupportUI._st.last?w.SupportUI._st.last.cfg:{})),'รายงาน/กล่องวิธีออกแบบระบุแหล่ง φ ที่เลือก (วสท.)');
   ps.value='ACI25'; ps.dispatchEvent(new w.Event('change',{bubbles:true})); await sleep(400); }
 /* ⑯ Title block แบบก่อสร้าง ตามไฟล์ตัวอย่าง: แถบขวาแคบ · ช่องป้อนครบ · ปรับขนาดตามกระดาษ · เฉพาะแผ่นแบบ */
 { w.DocCenter.open('dwg'); await sleep(700); const shs=()=>[...$('dcView').querySelectorAll('.dc-sheet.dc-dwg')];
   const S1=shs(); ok(S1.length>0&&S1.every(x=>x.classList.contains('dc-tb2')&&x.querySelector('.tb2')),'ทุกแผ่นแบบ ('+S1.length+') มี Title block แถบขวาแคบ');
   const tx=S1[0].querySelector('.tb2').textContent; const need=['OWNER','ARCHITECTS','STRUCTURAL ENGINEERS','ELECTRICAL ENGINEERS','MECHANICAL ENGINEERS','ENVIRONMENTAL ENGINEERING','INDUSTRIAL ENGINEERING','INTERIOR DESIGNERS','CONTRACTOR','PROJECT NAME','LOCATION','DRAWING TITLE','SCALE','ISSUED / REVISION','DRAWING BY','APPROVED BY','JOB No','DRAWING No.','TOTAL'];
   const miss=need.filter(k=>tx.indexOf(k)<0); ok(!miss.length,'มีครบทุกช่องตามไฟล์ตัวอย่าง'+(miss.length?' ขาด '+miss.join(','):''));
   const f=d.querySelector('.dc-tb2f'); const nIn=f?f.querySelectorAll('[data-dctb]').length:0; ok(nIn>=23,'แผงป้อนค่า Title block มีช่องครบ '+nIn+' ช่อง (รวมโลโก้/รูปแบบ)');
   const setF=async(k,v)=>{ const e=d.querySelector('.dc-tb2f [data-dctb="'+k+'"]'); e.value=v; e.dispatchEvent(new w.Event('change',{bubbles:true})); await sleep(350); };
   await setF('owner','บริษัท ทดสอบ จำกัด'); await setF('loc','ต.บางปลาม้า จ.สุพรรณบุรี'); await setF('job','J-2569-01'); await setF('rev','0 | FIRST ISSUE | SY | 15/12/69\n1 | แก้ไข Anchor | SY | 16/12/69');
   const t2=shs()[0].querySelector('.tb2').textContent; ok(/บริษัท ทดสอบ จำกัด/.test(t2)&&/บางปลาม้า/.test(t2)&&/J-2569-01/.test(t2)&&/แก้ไข Anchor/.test(t2),'ป้อน OWNER · LOCATION · JOB No · Revision → แสดงทุกแผ่นทันที');
   ok(shs().every((x,i,a)=>x.querySelector('.tb2-no').textContent.indexOf('S-'+String(i+1).padStart(2,'0'))>=0&&x.querySelector('.tb2-no').textContent.indexOf(String(a.length))>=0),'DRAWING No. S-01… เรียงอัตโนมัติ + TOTAL');
   const k3=+shs()[0].style.getPropertyValue('--k'); const ps=d.querySelector('[data-dco="paper"]')||d.querySelector('select[data-dcd="paper"]');
   if(ps&&[...ps.options].some(o=>o.value==='A4')){ ps.value='A4'; ps.dispatchEvent(new w.Event('change',{bubbles:true})); await sleep(600); const k4=+shs()[0].style.getPropertyValue('--k');
     ok(Math.abs(k3-1)<0.01&&k4>0.6&&k4<0.8,'กรอบปรับขนาดตามกระดาษอัตโนมัติ: A3 k = '+k3+' · A4 k = '+k4); ps.value='A3'; ps.dispatchEvent(new w.Event('change',{bubbles:true})); await sleep(500); }
   else ok(Math.abs(k3-1)<0.01,'A3 → k = 1 (ไม่พบตัวเลือกกระดาษใน test)');
   await setF('style','old'); ok(shs().every(x=>!x.classList.contains('dc-tb2'))&&!!shs()[0].querySelector('.dw-tb'),'เลือกแบบเดิมได้ (กว้าง 68 mm)'); await setF('style','pdf');
   w.DocCenter.open('calc'); await sleep(500); ok(![...$('dcView').querySelectorAll('.dc-sheet')].some(x=>x.querySelector('.tb2')),'รายการคำนวณไม่เปลี่ยน (ใช้เฉพาะแบบ)');
   w.DocCenter.close&&w.DocCenter.close(); }
 /* ⑰ แรงกระทำ: ค่าและทิศใน 2D / 3D ตรงกับแรงที่ใช้วิเคราะห์ (SE.makeLoadCase) ทุกแบบ · Reaction · ไดอะแกรม D M V N ใน 3D */
 { const U=w.SupportUI, SE=w.SupportEngine, SL=w.SupportLoads; w.showAppTab('support'); await sleep(200);
   const dgBtn=k=>d.querySelector('.sp-dg[data-dg="'+k+'"]');
   for(const tpl of ['T1','T2','T3','T4','T5','T6']){ const tb=d.querySelector('.sp-tpl[data-tpl="'+tpl+'"]'); if(!tb) continue; tb.click(); await sleep(300);
     dgBtn('M').click(); await sleep(150); let L=U._st.last, cid=U._st.combo; const {lc}=U.lcOf(L.cfg,L.an,cid);
     const ar=[...$('spSvg').querySelectorAll('.sp-ldarr')]; let okd=lc.nodal.every(f=>{ const v=ar.find(x=>x.dataset.fy!=null&&Math.abs(+x.dataset.fy-f.Fy)<0.01); if(Math.abs(f.Fy)<1e-9) return true; if(!v) return false; return (f.Fy<0)===(+v.getAttribute('y2')>+v.getAttribute('y1')); });
     okd=okd&&lc.nodal.every(f=>{ if(Math.abs(f.Fx)<1e-9) return true; const v=ar.find(x=>x.dataset.fx!=null&&Math.abs(+x.dataset.fx-f.Fx)<0.01); return v&&((f.Fx>0)===(+v.getAttribute('x2')>+v.getAttribute('x1'))); });
     const R=L.an.res[cid].reactions, rc=[...$('spSvg').querySelectorAll('.sp-rcarr')], okr=Object.entries(R).every(([id,r])=>(Math.abs(r.Ry)<=0.5||rc.some(x=>x.dataset.n===id&&Math.abs(+x.dataset.ry-r.Ry)<0.01&&((r.Ry>0)===(+x.getAttribute('y2')<+x.getAttribute('y1'))))));
     /* สมดุล: ΣRy + ΣFy(แรงจุด) + ΣF(แรงบน Member) + น้ำหนักโครง = 0 */
     const sw=L.cfg.sw?L.an.model.members.reduce((t,m)=>t+SE.comboFactor(L.an.combos.find(c=>c.id===cid)||{},'D')*m.sec.w/100*SE.memberLen(L.an.model,m.id),0):0;
     const sRy=Object.values(R).reduce((t,r)=>t+r.Ry,0), sFy=lc.nodal.reduce((t,f)=>t+f.Fy,0);
     const okeq=lc.mload.length?true:Math.abs(sRy+sFy-sw)<1;
     dgBtn('3D').click(); await sleep(200); const v3=U._st&&w.eval('typeof viewer3')!=='undefined'?null:null;
     const ov=U.overlay(L.cfg,L.an,cid,{dg:'M',loads:true,react:true}); const la=ov.arrows.filter(a=>a.kind==='load');
     const ok3=lc.nodal.every(f=>(Math.abs(f.Fy)<1e-9||la.some(a=>a.F&&Math.abs(a.F[1]-f.Fy)<0.01&&a.d[1]===Math.sign(f.Fy)&&/kg/.test(a.t)))&&(Math.abs(f.Fx)<1e-9||la.some(a=>a.F&&Math.abs(a.F[0]-f.Fx)<0.01&&a.d[0]===Math.sign(f.Fx))));
     ok(okd&&okr&&ok3&&okeq,tpl+' ['+cid+']: ลูกศรแรง 2D + 3D ตรงค่า/ทิศที่วิเคราะห์ ('+lc.nodal.map(f=>f.node+' Fy '+Math.round(f.Fy)+(f.Fx?' Fx '+Math.round(f.Fx):'')).join(', ')+') · Reaction 2D ครบ · ΣRy = '+Math.round(sRy)+(okeq?' สมดุล':' ✗'));
     dgBtn('3D').click(); await sleep(60); dgBtn('M').click(); await sleep(100); } /* v2.14.1: 🧊 3D = สลับ 2D⇄3D (กด M ใน 3D = แสดง M ใน 3D) */
   /* แรงยก (D ติดลบ) → ลูกศรชี้ขึ้นทั้ง 2D และ 3D */
   d.querySelector('.sp-tpl[data-tpl="T2"]').click(); await sleep(300);
   const iD=d.querySelector('#spLoads .sp-ld[data-c="D"]'), iL=d.querySelector('#spLoads .sp-ld[data-c="L"]'), iH=d.querySelector('#spLoads .sp-ld[data-c="H"]'), keep=[iD.value,iL.value,iH&&iH.value];
   iD.value='-300'; iL.value='0'; if(iH) iH.value='-80'; [iD,iL,iH].forEach(e=>{ if(e){ e.dispatchEvent(new w.Event('input',{bubbles:true})); e.dispatchEvent(new w.Event('change',{bubbles:true})); } }); await sleep(400);
   { const L=U._st.last, cid=U._st.combo, {lc}=U.lcOf(L.cfg,L.an,cid), f=lc.nodal[0], ar=$('spSvg').querySelector('.sp-ldarr[data-fy]'), ah=$('spSvg').querySelector('.sp-ldarr[data-fx]');
     const ov=U.overlay(L.cfg,L.an,cid,{}), a3=ov.arrows.find(a=>a.kind==='load'&&a.d[1]!==0), h3=ov.arrows.find(a=>a.kind==='load'&&a.d[0]!==0);
     ok(f.Fy>0&&ar&&+ar.getAttribute('y2')<+ar.getAttribute('y1')&&/↑/.test($('spSvg').textContent)&&a3&&a3.d[1]===1,'แรงยก D = −300 → Fy = +'+Math.round(f.Fy)+' kg ลูกศรชี้ขึ้นทั้ง 2D และ 3D ('+(a3&&a3.t)+')');
     ok(!iH||(f.Fx<0&&ah&&+ah.getAttribute('x2')<+ah.getAttribute('x1')&&h3&&h3.d[0]===-1),'H = −80 → Fx = '+Math.round(f.Fx)+' kg ลูกศรชี้ ← ทั้ง 2D และ 3D'); }
   iD.value=keep[0]; iL.value=keep[1]; if(iH) iH.value=keep[2]; [iD,iL,iH].forEach(e=>{ if(e){ e.dispatchEvent(new w.Event('input',{bubbles:true})); e.dispatchEvent(new w.Event('change',{bubbles:true})); } }); await sleep(300);
   /* แรงบน Member (ลม W แนวนอน) แสดงทิศเดียวกันใน 2D / 3D */
   { const S0=SL._state(), tpl=U._st.last.cfg.tpl, arm=U._st.last.an.model.members.find(m=>m.group==='arm')||U._st.last.an.model.members[0];
     SL._set(Object.assign({},S0,{ml:Object.assign({},S0.ml,{[tpl]:[{member:arm.id,case:'W',type:'U',dir:'GX',val:20,a:0,b:'',rel:0}]})})); U.compute(); await sleep(300);
     const L=U._st.last, cW=L.an.combos.find(c=>SE.comboFactor(c,'W')>0);
     if(cW){ const ov=U.overlay(L.cfg,L.an,cW.id,{}), ma=ov.arrows.filter(a=>a.kind==='mload');
       const m2=[...$('spSvg').querySelectorAll('.sp-mloads line[marker-end]')]; const okx=m2.length>0&&m2.every(l=>+l.getAttribute('x2')>+l.getAttribute('x1'));
       ok(ma.length>0&&ma.every(a=>a.d[0]===1&&a.d[1]===0)&&okx&&ma.some(a=>/W 20 kg\/m/.test(a.t)),'แรงลม W 20 kg/m ทิศ +X บน '+arm.id+' → ลูกศร 2D และ 3D ชี้ทาง +X เหมือนกัน ('+ma.length+' ลูกศร, ชุด '+cW.id+')'); }
     else ok(false,'ไม่พบชุดแรงที่มี W หลังเพิ่มแรงลม');
     SL._set(S0); U.compute(); await sleep(200); }
   /* ผลวิเคราะห์ใน 3D: D M V N + Reaction เปิด/ปิด */
   dgBtn('3D').click(); await sleep(200); const L=U._st.last, nm=L.an.model.members.length;
   for(const k of ['M','V','N','D']){ const b=dgBtn(k); b.click(); await sleep(150); if(U._st.diag!=='3D'||!b.classList.contains('active')||U._st.d3.dg!==k) ok(false,'v2.14.1: กด '+k+' ใน 3D ต้องอยู่ 3D และเลือก '+k); const ov=U.overlay(L.cfg,L.an,U._st.combo,{dg:k});
     ok(b.classList.contains('active')&&(k==='D'?ov.dash.length===nm&&ov.labels.some(l=>/δy/.test(l.t)):ov.dia.length===nm&&ov.labels.some(l=>new RegExp(k+' =').test(l.t))),'3D แสดง '+k+' ทุก Member ('+nm+') + ค่าสูงสุด'); }
   const rr=$('sp3dReact'); rr.checked=false; rr.dispatchEvent(new w.Event('change',{bubbles:true})); await sleep(100);
   ok(U._st.d3.react===false&&!U.overlay(L.cfg,L.an,U._st.combo,U._st.d3).arrows.some(a=>a.kind==='react'),'ปิด Reaction ใน 3D ได้'); rr.checked=true; rr.dispatchEvent(new w.Event('change',{bubbles:true}));
   ok(U.overlay(L.cfg,L.an,U._st.combo,{}).arrows.filter(a=>a.kind==='react').length>0,'Reaction แสดงใน 3D พร้อมค่า (kg)');
   dgBtn('3D').click(); await sleep(60); dgBtn('M').click(); await sleep(100); }
 /* ⑱ ตรวจผลวิเคราะห์ 2D ด้วยมือ (Statics) ทุกแบบ: ΣFx = ΣFy = ΣM = 0 + โมเมนต์ที่จุดรองรับ = P × ระยะ (+ น้ำหนักโครง wL²/2) */
 { const U=w.SupportUI, SE=w.SupportEngine; w.showAppTab('support'); await sleep(150); d.querySelector('.sp-dg[data-dg="M"]').click(); await sleep(100);
   const rel=(a,b)=>Math.abs(a-b)/Math.max(1,Math.abs(b));
   for(const tpl of ['T1','T2','T3','T4','T5','T6']){ d.querySelector('.sp-tpl[data-tpl="'+tpl+'"]').click(); await sleep(300);
     const L=U._st.last, md=L.an.model, cid=U._st.combo, c=L.an.combos.find(x=>x.id===cid), r=L.an.res[cid], fD=SE.comboFactor(c,'D'), fL=SE.comboFactor(c,'L');
     const nd=id=>md.nodes.find(n=>n.id===id), mb=id=>md.members.find(m=>m.id===id), wq=id=>L.cfg.sw?fD*mb(id).sec.w/100:0, Lm=id=>SE.memberLen(md,id);
     const Pof=k=>{ const q=L.cfg.loads[k]||{}; return fD*(q.D||0)+fL*(q.L||0); }, P=Pof('P');
     const Mend=(id,j)=>{ const p=r.members[id].pts; return Math.abs(p[j?p.length-1:0].M); };
     /* สมดุลรวม */
     const {lc}=U.lcOf(L.cfg,L.an,cid), sid=Object.keys(r.reactions)[0], o=nd(sid); let Fx=0,Fy=0,M=0;
     const add=(x,y,fx,fy)=>{Fx+=fx;Fy+=fy;M+=(x-o.x)*fy-(y-o.y)*fx;};
     lc.nodal.forEach(f=>{const n=nd(f.node); add(n.x,n.y,f.Fx,f.Fy);});
     md.members.forEach(m=>{const a=nd(m.i),b=nd(m.j); add((a.x+b.x)/2,(a.y+b.y)/2,0,-wq(m.id)*Lm(m.id));});
     Object.entries(r.reactions).forEach(([id,R])=>{const n=nd(id); Fx+=R.Rx; Fy+=R.Ry; M+=(R.Mz||0)+(n.x-o.x)*R.Ry-(n.y-o.y)*R.Rx;});
     ok(Math.abs(Fx)<0.5&&Math.abs(Fy)<0.5&&Math.abs(M)<5,tpl+' สมดุล: ΣFx = '+Fx.toFixed(2)+' · ΣFy = '+Fy.toFixed(2)+' kg · ΣM = '+M.toFixed(1)+' kg-cm (P = '+fD+'×D + '+fL+'×L = '+P.toFixed(1)+' kg)');
     let hand, eng, txt;
     if(tpl==='T1'||tpl==='T3'){ const B=nd('B'),C=nd('C'), arm=C.x-B.x; hand=P*arm+wq('BC')*arm*arm/2; eng=Mend('BC',0); txt='M ที่ B = P×'+arm+' + w×'+arm+'²/2 = '+(hand/100).toFixed(1)+' kg-m';
       if(tpl==='T1'){ const D=nd('D'), Ry=r.reactions.D.Ry, hRy=P*C.x/B.x; ok(rel(Ry,hRy)<0.02,'T1 ค้ำ: R_Dy ≈ P×'+C.x+'/'+B.x+' = '+hRy.toFixed(0)+' kg (ไม่รวมน้ำหนักโครง) · โปรแกรม '+Ry.toFixed(0)+' kg · แรงในค้ำ ≈ '+(hRy*Math.hypot(B.x-D.x,B.y-D.y)/Math.abs(D.y-B.y)).toFixed(0)+' kg (โปรแกรม '+Math.abs(r.members.DB.pts[0].N).toFixed(0)+')'); } }
     if(tpl==='T2'||tpl==='T4'){ const arm=nd('C').x-nd(tpl==='T2'?'A':'B').x, mid=tpl==='T2'?'AC':'BC'; hand=P*arm+wq(mid)*arm*arm/2; eng=Math.abs(r.reactions.A.Mz); txt='M_A = P×'+arm+' + w×'+arm+'²/2 = '+P.toFixed(0)+'×'+arm+' + '+(wq(mid)*arm*arm/2).toFixed(0)+' = '+(hand/100).toFixed(1)+' kg-m'; }
     if(tpl==='T5'){ const a1=nd('C').x-nd('B').x, a2=nd('B').x-nd('E').x, P2=Pof('P2'); hand=Math.abs(P*a1-P2*a2+wq('BC')*a1*a1/2-wq('BE')*a2*a2/2); eng=Math.abs(r.reactions.A.Mz); txt='M_A = P×'+a1+' − P2×'+a2+' = '+P.toFixed(0)+'×'+a1+' − '+P2.toFixed(0)+'×'+a2+' = '+(hand/100).toFixed(1)+' kg-m';
       ok(rel(Mend('BC',0),P*a1+wq('BC')*a1*a1/2)<0.005&&rel(Mend('BE',0),P2*a2+wq('BE')*a2*a2/2)<0.005,'T5 M ปลายแขน: BC = '+(Mend('BC',0)/100).toFixed(1)+' · BE = '+(Mend('BE',0)/100).toFixed(1)+' kg-m ตรงมือ'); }
     if(tpl==='T6'){ const arm=nd('P').x-nd('E').x; hand=P*arm+wq('EP')*arm*arm/2; eng=Mend('EP',0); txt='M ที่ E = P×'+arm+' + w×'+arm+'²/2 = '+(hand/100).toFixed(1)+' kg-m';
       const hA=P*(nd('P').x-nd('A').x); ok(rel(Math.abs(r.reactions.A.Mz),hA)<0.015,'T6 M_A ≈ P×'+(nd('P').x-nd('A').x)+' = '+(hA/100).toFixed(1)+' kg-m (+น้ำหนักโครง) · โปรแกรม '+(Math.abs(r.reactions.A.Mz)/100).toFixed(1)); }
     ok(rel(eng,hand)<0.005,tpl+' มือ: '+txt+' · โปรแกรม '+(eng/100).toFixed(1)+' kg-m'); } }
 /* ⑲ คลิกนอกแผงป้อนค่า = ซ่อนทันที: ทั้ง 2 โหมด (Anchor to Concrete · Support) × มุมมองลำดับขั้นตอน/อิสระ × รูป 2D/3D/แถบคำสั่ง */
 { const C=w.AppConsole, AD2=w.AnchorDock, SD2=w.SupportDock;
   for(const view of ['free','step']){ if(C&&C.setStepView) C.setStepView(view); await sleep(80);
     w.showAppTab('anchor'); await sleep(250);
     const tests=[['รูป 2D',()=>$('diagram')||$('dualPlan')],['แถบคำสั่งบนรูป',()=>$('anMdlBar').querySelector('.an-mdlhint')],['พื้นหน้าเว็บ',()=>d.body],['หัวการ์ด',()=>$('anMdlBar').parentElement.querySelector('h2')]];
     for(const [nm,f] of tests){ AD2.open('in'); await sleep(50); const el=f(); if(!el){ ok(false,'Anchor ไม่พบ '+nm); continue; } PE(el,'pointerdown'); await sleep(40); ok(AD2.cur==='','Anchor ['+view+'] คลิก'+nm+' → ซ่อนแผงทันที'); }
     AD2.open('in'); await sleep(50); const tg=$('anMdlBar').querySelector('[data-adock]'); PE(tg,'pointerdown'); tg.click(); await sleep(50); ok(AD2.cur==='','Anchor ['+view+'] ปุ่ม 📝 ป้อนค่า กดซ้ำ = ปิด (ไม่เด้งกลับ)');
     PE(tg,'pointerdown'); tg.click(); await sleep(50); ok(AD2.cur==='in','Anchor ['+view+'] ปุ่ม 📝 ป้อนค่า = เปิด'); PE($('anInTabs').querySelector('select,input'),'pointerdown'); await sleep(30); ok(AD2.cur==='in','Anchor ['+view+'] คลิกช่องในแผง → ยังเปิด'); AD2.close&&AD2.close();
     w.showAppTab('support'); await sleep(250);
     for(const k of ['M','3D']){ const b=d.querySelector('.sp-dg[data-dg="'+k+'"]'); if(b) b.click(); await sleep(150);
       SD2.open('in'); await sleep(50); const el=k==='3D'?(d.querySelector('#sp3dWrap canvas,.sp-3d canvas,canvas')||$('spSvg')):$('spSvg'); PE(el,'pointerdown'); await sleep(40); ok(SD2.cur==='','Support ['+view+'] คลิกรูป '+k+' → ซ่อนแผงทันที'); }
     SD2.open('in'); await sleep(50); const sb=$('spMdlBar')||d.querySelector('.sm-bar'); PE(sb,'pointerdown'); await sleep(40); ok(SD2.cur==='','Support ['+view+'] คลิกแถบคำสั่ง → ซ่อนแผงทันที');
     const tg2=d.querySelector('[data-dock="in"]'); PE(tg2,'pointerdown'); tg2.click(); await sleep(50); ok(SD2.cur==='in','Support ['+view+'] ปุ่ม 📝 ป้อนค่า = เปิด'); PE(tg2,'pointerdown'); tg2.click(); await sleep(50); ok(SD2.cur==='','Support ['+view+'] ปุ่ม 📝 กดซ้ำ = ปิด');
     if(w.SupportUI._st.diag==='3D') d.querySelector('.sp-dg[data-dg="3D"]').click(); d.querySelector('.sp-dg[data-dg="M"]').click(); await sleep(80); }
   if(C&&C.setStepView) C.setStepView('free'); }
 ok(errors.length===0,'ไม่มี JS error '+errors.slice(0,3).join(' | '));
 console.log(fails?fails+' FAILED':'ALL PASS'); process.exit(fails?1:0);
})().catch(e=>{ console.log('FAIL exception '+(e&&e.stack||e)); process.exit(1); });
