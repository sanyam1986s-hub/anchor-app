// v2.8: Support ขึ้นก่อน · ปุ่ม 🚀 ส่งค่าไปออกแบบ Anchor (popup ทะลุมิติ ตรวจค่า → ตกลง / ย้อนกลับ) · Anchor ผัง 2D/3D ชั้นการแสดง + ขนาดคอนกรีตรวม
const {load}=require(__dirname+'/harness2.js');
const {w,errors}=load(process.argv[2],'https://app.test/index.html'); const d=w.document;
let fails=0; const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m); if(!c) fails++;};
const sleep=ms=>new Promise(r=>setTimeout(r,ms)); const $=id=>d.getElementById(id);
const num=s=>+String(s).replace(/[^\d.\-]/g,'');
(async()=>{
 await sleep(600);
 /* ---------- 1. Support ขึ้นก่อน ---------- */
 const tabs=[...d.querySelectorAll('.app-tab')].map(b=>b.dataset.tab);
 ok(tabs[0]==='support'&&tabs[1]==='anchor','ลำดับแท็บ: Support → Anchor → คู่มือ ('+tabs.join(' → ')+')');
 ok($('supportApp').style.display===''&&$('anchorApp').style.display==='none'&&d.querySelector('.app-tab.active').dataset.tab==='support','เปิดครั้งแรก (ยังไม่เคยเลือก) → หน้า Support');
 const mb=[...d.querySelectorAll('#mbNav .mb-tab[data-tab]')].map(b=>b.dataset.tab); ok(!mb.length||mb[0]==='support','เมนูล่างมือถือ: Support ก่อน ('+mb.join(' · ')+')');
 /* ---------- 2. ปุ่มเด่น ---------- */
 const SS=w.SupportSend; ok(!!SS&&typeof SS.open==='function','มีโมดูล SupportSend');
 SS.step=0; SS.delay=0;
 d.querySelector('.sp-tpl[data-tpl="T3"]').click(); await sleep(250); { const _b3=d.querySelector('.sp-dg[data-dg="3D"]'); if(w.SupportUI&&w.SupportUI._st&&w.SupportUI._st.diag==='3D'&&_b3){ _b3.click(); await sleep(250); } }
 d.querySelector('.sp-mode[data-mode="design"]').click(); await sleep(350);
 const btn=$('ssBtn'); ok(!!btn&&$('spMdlBar').contains(btn)&&/ส่งค่าไปออกแบบ Anchor/.test(btn.textContent)&&/🚀/.test(btn.textContent),'ปุ่ม 🚀 ส่งค่าไปออกแบบ Anchor อยู่ในแถบ Model');
 ok($('spMdlBar').querySelectorAll('[data-sm]').length===3,'คำสั่ง Model 💾 · 📂 · 🔩 ยังอยู่ (v2.8.3 ยกเลิก 🆕 ที่ซ้ำ)');
 /* ---------- 3. popup ทุกจุด ---------- */
 const pcs=w.SupportUI._st.last.pcs; ok(pcs.length===2,'T3 มี 2 แผ่นยึด');
 btn.click(); await sleep(60);
 const P=$('ssPop'); ok(SS.isOpen&&P.classList.contains('open'),'กดปุ่ม → popup ส่งค่า เปิด');
 ok(P.querySelectorAll('.ss-portal i').length===3,'วงหมุนทะลุมิติ 3 วง');
 ok(SS.state.view==='all'&&P.querySelectorAll('.ss-chip').length===3&&P.querySelector('.ss-chip.on').dataset.ssp==='all','2 จุดยึด → เลือก “ทุกจุด” อัตโนมัติ + ชิป 3 อัน');
 const th=[...P.querySelectorAll('.ss-tbl thead th')].map(x=>x.textContent); ok(th.length===3&&th[1]===pcs[0].label&&th[2]===pcs[1].label,'ตารางค่าที่ส่ง: '+th.join(' | '));
 const rowsT=[...P.querySelectorAll('.ss-tbl tbody tr')].map(r=>r.cells[0].textContent);
 ['แผ่นยึด','จำนวน Anchor','Nua','Vua','คอนกรีต','f\'c'].forEach(k=>ok(rowsT.some(t=>t.includes(k)),'ตารางมีแถว '+k));
 const ci=[...P.querySelectorAll('.ss-ci')]; ok(ci.length===7&&ci.every(e=>e.classList.contains('show')),'รายการตรวจค่า 7 ข้อ (v2.10.3 + ระยะห่าง Anchor ACI 17.9.2) แสดงครบ: '+ci.map(e=>e.textContent.trim().slice(0,2)).join(' '));
 ok(!P.querySelector('[data-ss="ok"]').disabled&&/พร้อมส่ง/.test($('ssStatus').textContent),'ตรวจผ่าน → ปุ่ม ✔ ตกลง ใช้ได้: '+$('ssStatus').textContent.trim());
 ok(P.querySelectorAll('#ssStages .done').length===2&&P.querySelector('#ssStages .on').dataset.sg==='3','สถานะ ① ✓ ② ✓ ③ พร้อม');
 // values = formula of loadPlate
 const G=SS.gather(), d0=G.list[0], p0=pcs[0], cfg=w.SupportUI._st.last.cfg;
 const AW=(p0.w.ancT&&p0.w.ancT.Tanc>0)?p0.w.ancT:(p0.w.anc||p0.w), N0=AW.pc.both?AW.pc.Tall:Math.max(0,AW.pc.Tu||0);   // v2.9.9 ใช้ชุดแรง Anchor (ประลัย) เหมือน loadPlate
 ok(Math.abs(d0.Nua-N0)<1e-6&&Math.abs(d0.Vua-Math.abs(AW.pf.V))<1e-6,`ค่า N_ua = ${Math.round(d0.Nua)} kg · V_ua = ${Math.round(d0.Vua)} kg ตรงกับแผ่น ${p0.label}`);
 const W0=(p0.face==='wall'?p0.pl.B:p0.pl.N)+2*cfg.cedge; ok(Math.abs(d0.W-W0)<1e-9,`คอนกรีตกว้าง = แผ่น + 2×ระยะขอบ = ${W0} cm`);
 // ↩ ย้อนกลับ = ไม่ส่ง
 P.querySelector('[data-ss="back"]').click(); await sleep(40);
 ok(!SS.isOpen&&$('supportApp').style.display===''&&$('anchorApp').style.display==='none','↩ ย้อนกลับ → ปิด popup อยู่หน้า Support ไม่ส่ง');
 /* ---------- 4. ปุ่มส่งของแผ่น D → เลือกจุดนั้น แล้ว ✔ ตกลง ---------- */
 d.querySelectorAll('.sp-anc:not(.sp-anc-all) button:not([data-spm-open])')[1].click(); await sleep(60);
 ok(SS.isOpen&&SS.state.view==='one'&&SS.state.i===1&&P.querySelector('.ss-chip.on').dataset.ssp==='1','ปุ่มส่งของแผ่น D → popup เลือก '+pcs[1].label);
 ok(P.querySelectorAll('.ss-tbl thead th').length===2,'จุดเดียว → ตาราง 1 คอลัมน์ค่า');
 P.querySelector('[data-ss="ok"]').click(); await sleep(400);
 const AP=w.AnchorPoints.state;
 ok(!SS.isOpen&&$('anchorApp').style.display===''&&d.querySelector('.app-tab.active').dataset.tab==='anchor','✔ ตกลง → ไปหน้า Anchor');
 ok(AP.list.length===2&&AP.view==='one'&&AP.active===1,'ส่งทั้ง 2 จุด เปิดจุด D');
 const gW=+$('panelW').value; ok(Math.abs(gW-G.list[1].W)<1e-6,`หน้า Anchor ได้คอนกรีตกว้าง ${gW} cm = ค่าใน popup`);
 const bk=$('ssBack'); ok(!!bk&&bk.classList.contains('on')&&/ย้อนกลับไป Support/.test(bk.textContent)&&bk.textContent.includes(pcs[1].label),'หน้า Anchor มีปุ่มลอย ↩ ย้อนกลับไป Support: '+$('ssBackL').textContent);
 bk.querySelector('[data-ssb="back"]').click(); await sleep(80);
 ok($('supportApp').style.display===''&&!bk.classList.contains('on'),'กด ↩ → กลับหน้า Support (ปุ่มลอยซ่อน)');
 w.showAppTab('anchor'); await sleep(40); ok(bk.classList.contains('on'),'กลับมาหน้า Anchor อีกครั้ง ปุ่มลอยยังอยู่');
 bk.querySelector('[data-ssb="x"]').click(); await sleep(20); ok(!bk.classList.contains('on'),'✕ ซ่อนปุ่มลอย');
 /* ---------- 5. ตรวจค่าไม่ผ่าน → ส่งไม่ได้ ---------- */
 w.showAppTab('support'); await sleep(60);
 const L=w.SupportUI._st.last, fc0=L.pcs[0].pl.fc; L.pcs[0].pl.fc=0; SS.open(0); await sleep(40);
 ok(P.querySelector('[data-ss="ok"]').disabled&&P.classList.contains('ss-bad')&&P.querySelector('.ss-ci.ng'),'f\'c = 0 → ❌ ต้องแก้ก่อน ปุ่มตกลงกดไม่ได้');
 P.querySelector('[data-ss="ok"]').click(); await sleep(60); ok(SS.isOpen,'กดตกลงไม่ได้ผล (ยังไม่ส่ง)');
 L.pcs[0].pl.fc=fc0; SS.close();
 L.pcs[0].pl.fc=600; SS.open(0); await sleep(40); ok(!P.querySelector('[data-ss="ok"]').disabled&&P.querySelector('.ss-ci.warn'),'f\'c 600 ksc > 562 → ⚠️ เตือน (ACI 17.3.1) แต่ส่งได้'); L.pcs[0].pl.fc=fc0; SS.close();
 /* ---------- 6. Anchor ผัง 2D/3D ---------- */
 w.showAppTab('anchor'); await sleep(60); w.update(); await sleep(80);
 const res=w.calculateAll().list[w.calculateAll().governIdx].res, Wp=res.inputs.panelW, Hp=res.inputs.panelH;
 const tot=$('diagram').querySelector('.plan-tot'); const tt=tot?[...tot.querySelectorAll('text')].map(t=>t.textContent):[];
 ok(!!tot&&tt.some(t=>t.includes('กว้าง')&&num(t.replace('(X)',''))===Wp)&&tt.some(t=>t.includes('ยาว')&&num(t.replace('(Y)',''))===Hp),'ผัง 2D: ขนาดคอนกรีตรวม '+tt.join(' · '));
 ok(!!$('dualPlan').querySelector('.plan-tot'),'การ์ด 2D+3D: ผัง 2D มีขนาดคอนกรีตรวมด้วย');
 const lay=[...d.querySelectorAll('#dualCard [data-dl]')]; ok(lay.length===5,'แถบ “แสดง:” 5 ชั้น: '+lay.map(b=>b.textContent).join(' | '));
 const DV=w.AnchorLayout.dualViewer();
 ok(d.querySelector('#dualCard [data-dv].active')&&['iso','plan'].includes(d.querySelector('#dualCard [data-dv].active').dataset.dv),'มุมมอง 3D เริ่มต้น = 🧊 ภาพ 3D (v2.15.0 เปิดเป็น 3D ก่อน)');
 const f0=!!DV.show.forces; d.querySelector('#dualCard [data-dl="forces"]').click(); await sleep(40);
 ok(!!DV.show.forces===!f0&&d.querySelector('#dualCard [data-dl="forces"]').classList.contains('active')===!f0,'กด ➡️ แรง → สลับแสดงแรงใน 3D');
 d.querySelector('#dualCard [data-dl="forces"]').click(); await sleep(40);
 d.querySelector('#dualCard [data-dl="dims"]').click(); await sleep(80);
 ok(w.eval('showDims')===false&&!DV.show.dims&&!$('diagram').querySelector('.plan-tot'),'กด 📏 ระยะ → ซ่อนระยะทั้ง 2D และ 3D');
 d.querySelector('#dualCard [data-dl="dims"]').click(); await sleep(80);
 ok(w.eval('showDims')===true&&!!DV.show.dims&&!!$('diagram').querySelector('.plan-tot'),'กดอีกครั้ง → แสดงระยะทั้ง 2D และ 3D');
 d.querySelector('#dualCard [data-dv="iso"]').click(); await sleep(30);
 ok(w.localStorage.getItem('anchorDualView')==='iso'&&d.querySelector('#dualCard [data-dv="iso"]').classList.contains('active'),'จำมุมมองที่เลือก (iso)');
 d.querySelector('#dualCard [data-dv="plan"]').click(); await sleep(30);
 ok(w.localStorage.getItem('anchorDualView')==='plan','กลับมุมมองตรงผัง 2D');
 /* ---------- 7. 3. จุดต่อ อยู่ในรูป Model ---------- */
 w.showAppTab('support'); await sleep(80);
 const SEd=w.SupportEditor, ib=[...d.querySelectorAll('#spInTabs .sp-intab')];
 ok(ib.filter(b=>b.dataset.in).map(b=>b.dataset.in).join(',')==='p0,p1,p1a,p2,as'&&!!d.querySelector('#spInTabs [data-injt]'),'แท็บป้อนค่า 0 · 1 · 1ก · 2 · 🎯 + ปุ่ม “3. จุดต่อ (ดับเบิลคลิกในรูป)”');
 const p3=$('sp_pB').closest('.sp-inpane'); ok(p3&&p3.classList.contains('sp-jtpane'),'การ์ด 3 จุดต่อ ไม่แสดงในแท็บแล้ว (ค่ายังใช้คำนวณ)');
 const pl=d.querySelector('#spSvg [data-plate]');
 ok(!!pl,'รูป Model มีแผ่นยึดให้ดับเบิลคลิก');
 if(pl){ pl.dispatchEvent(new w.MouseEvent('dblclick',{bubbles:true,cancelable:true})); await sleep(200);
  ok(SEd.isOpen&&SEd.sel==='plate:'+pl.dataset.plate&&SEd.step===1,'ดับเบิลคลิกแผ่นยึด '+pl.dataset.plate+' → หน้าแก้ไข ขั้น ① เลือกรูปแบบ');
  ok(d.querySelectorAll('#seFull .se-st[data-st="1"] .se-opt').length>=2,'ขั้น ①: การ์ดรูปแบบของจุดนั้น '+d.querySelectorAll('#seFull .se-st[data-st="1"] .se-opt').length+' แบบ');
  SEd.showStep(2); await sleep(40);
  const mir=[...d.querySelectorAll('#seFull .se-st[data-st="2"] [data-mir]')].map(m=>m.dataset.mir);
  ok(['sp_w','sp_fexx','sp_fc','sp_ha','sp_cedge'].every(k=>mir.includes(k))&&mir.some(k=>/^sp_(p|q|m)B$/.test(k)),'ขั้น ②: ขนาดแผ่น · รอยเชื่อม · คอนกรีต ครบ ('+mir.length+' ช่อง)');
  const mw=d.querySelector('#seFull [data-mir="sp_w"]'), w0=$('sp_w').value; const nv=String((+w0||6)+2);
  if(mw.tagName==='SELECT'){ const o=[...mw.options].find(x=>x.value!==w0); if(o) mw.value=o.value; } else mw.value=nv;
  mw.dispatchEvent(new w.Event('change',{bubbles:true})); await sleep(60);
  ok($('sp_w').value===mw.value&&$('sp_w').value!==w0,'แก้รอยเชื่อมในหน้าแก้ไข → ค่าที่ใช้คำนวณเปลี่ยนตาม ('+w0+' → '+$('sp_w').value+')');
  $('sp_w').value=w0; $('sp_w').dispatchEvent(new w.Event('change',{bubbles:true})); SEd.close(true); await sleep(60); }
 const jh=d.querySelector('#spSvg [data-joint]');
 if(jh&&w.SupportJoint){ jh.dispatchEvent(new w.MouseEvent('dblclick',{bubbles:true,cancelable:true})); await sleep(150);
  const jp=d.querySelector('.sj-pop.open,#sjPop.open,[id^="sj"].open'); ok(!!jp,'ดับเบิลคลิก 🔩 จุดต่อ '+jh.dataset.joint+' → popup เลือกรูปแบบ Bolt'); const x=d.querySelector('[data-sj="cancel"]'); if(x) x.click(); await sleep(40); }
 else ok(true,'แบบนี้ไม่มีจุดต่อ Bolt ในรูป (ข้าม)');
 /* ---------- 8. v2.8.3 แท็บป้อนค่าเดียวในแถบ Model (แผงเด้ง) ---------- */
 const DK=w.SupportDock; ok(!!DK&&!!$('smDockTabs')&&$('spMdlBar').contains($('smDockTabs'))&&$('smDockTabs').querySelectorAll('[data-dock]').length===1,'แถบ Model มีแท็บ 📝 ป้อนค่า เพียงแท็บเดียว');
 DK.close(); await sleep(20);
 ok(!$('spInTabs').classList.contains('dock-on')&&$('spInTabs').classList.contains('sm-dockp')&&$('spInTabs').contains($('spAssign'))&&!$('spAssign').classList.contains('sm-dockp'),'ปิดอยู่: แผงซ่อน รูป Model เต็มการ์ด · 🎯 อยู่ในแผงเดียวกัน');
 d.querySelector('#smDockTabs [data-dock="in"]').click(); await sleep(30);
 ok($('spInTabs').classList.contains('dock-on')&&d.querySelector('#smDockTabs [data-dock="in"]').classList.contains('active')&&!$('smDockX').hidden,'กด 📝 → เด้งแผงป้อนค่า (+ ปุ่ม ✕)');
 d.querySelector('#spInTabs [data-in="as"]').click(); await sleep(30);
 ok(w.SupportLayout.tab==='as'&&!$('spAssign').classList.contains('sp-tabhide')&&DK.cur==='in','แท็บย่อย 🎯 → แสดงชิ้นที่เลือกในแผงเดียวกัน');
 d.querySelector('#smDockTabs [data-dock="in"]').click(); await sleep(30); ok(!DK.cur,'กดแท็บเดิมซ้ำ → ปิดแผง');
 const mm=w.SupportUI._st.last.an.model.members[0]; w.SupportEditor.select('mem:'+mm.id); await sleep(80);
 ok(DK.cur==='in'&&w.SupportLayout.tab==='as'&&$('smAsLbl').textContent.length>0&&!!$('spAssign').querySelector('[data-m]'),'คลิก Member '+mm.id+' ในรูป → แผงป้อนค่าเด้ง แท็บ 🎯 ป้าย: '+$('smAsLbl').textContent);
 w.SupportEditor.select(null); await sleep(30);
 d.dispatchEvent(new w.KeyboardEvent('keydown',{key:'Escape',bubbles:true})); await sleep(30); ok(!DK.cur,'Esc → ปิดแผง');
 w.SupportLayout.setTab('p2'); await sleep(30); ok(DK.cur==='in','เลือกแท็บข้อมูล (หรือ goTo ช่องค่า) → เด้งแผงป้อนค่า'); DK.close();
 ok(!errors.length,'ไม่มี error: '+errors.slice(0,3).join(' | '));
 console.log(fails?`${fails} FAIL`:'ALL PASS'); process.exit(fails?1:0);
})().catch(e=>{ console.log('FAIL exception '+e.stack); process.exit(1); });
