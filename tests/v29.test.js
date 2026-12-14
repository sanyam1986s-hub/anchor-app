// v2.9: Ribbon แบบ SA2D · ข้อมูลโครงการในหน้าต่าง · หน้า Anchor แท็บป้อนค่าเดียว + 🎯 ชิ้นที่เลือก · ผลตรวจการ์ดเดียวมีแท็บ · 🔍 ในแถบรูป · หน้าแก้ไข Anchor 3 ขั้น ±2
const {load}=require(__dirname+'/harness2.js');
const {w,errors}=load(process.argv[2],'https://app.test/index.html'); const d=w.document;
let fails=0; const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m); if(!c) fails++;};
const sleep=ms=>new Promise(r=>setTimeout(r,ms)); const $=id=>d.getElementById(id);
const ev=(el,t)=>el.dispatchEvent(new w.Event(t,{bubbles:true}));
const vis=g=>!g.hidden;
(async()=>{
 await sleep(700);
 /* ---------- Ribbon ---------- */
 const R=$('rbBar');
 ok(!!R&&R.previousElementSibling===d.querySelector('.app-tabs')&&R.querySelectorAll('.rb-mt').length===5,'Ribbon อยู่ใต้แท็บโปรแกรม: เมนู ไฟล์ · ป้อนค่า · แสดงผล · เอกสาร (v2.9.2) · ช่วยเหลือ');
 w.showAppTab('anchor'); await sleep(150); w.Ribbon.tab='file';
 const grp=()=>[...R.querySelectorAll('.rb-grp')].filter(vis).map(g=>g.querySelector('.rb-gl').textContent);
 ok(grp().join('|')==='โครงการ|พิมพ์ · ส่งต่อ|แอป','Anchor · ไฟล์: '+grp().join('|'));
 const tb=d.querySelector('#anchorApp .action-toolbar');
 ok(tb.classList.contains('rb-gone')&&!tb.querySelector('button')&&R.querySelectorAll('.rb-moved').length===6,'ปุ่มแถบคำสั่งเดิมย้ายเข้า Ribbon (ไม่สร้างซ้ำ) '+R.querySelectorAll('.rb-moved').length);
 ok(!!$('installBtn')&&$('installBtn').closest('#rbAppOut'),'ปุ่ม 📲 ติดตั้งแอป (id เดิม) อยู่ใน Ribbon');
 const pb=[...R.querySelectorAll('#rbAnOut button')].find(b=>/togglePrintOptions/.test(b.getAttribute('onclick')||''));
 pb.click(); ok($('printOptions').classList.contains('open'),'Ribbon 🖨️ พิมพ์ / PDF → เปิดตัวเลือกพิมพ์'); pb.click();
 /* ข้อมูลโครงการ */
 const P=$('rbProj'); ok(!!P&&P.contains($('titleBlockCard'))&&!P.classList.contains('open'),'ข้อมูลโครงการไม่แสดงบนหน้า (อยู่ในหน้าต่างของ Ribbon)');
 R.querySelector('[data-rb="proj"]').click(); ok(P.classList.contains('open'),'📋 ข้อมูลโครงการ → เปิดหน้าต่าง');
 $('projName').value='โรงงาน JL5'; ev($('projName'),'input'); $('projElement').value='Base plate C1'; ev($('projElement'),'input');
 d.dispatchEvent(new w.KeyboardEvent('keydown',{key:'Escape',bubbles:true})); ok(!P.classList.contains('open'),'Esc ปิดหน้าต่าง');
 w.calculateAll(); if(w.update) w.update(); await sleep(60);
 ok(/โรงงาน JL5/.test($('reportTitleBlock').textContent)&&/Base plate C1/.test($('reportTitleBlock').textContent),'ค่าข้อมูลโครงการยังใช้ในหัวรายงาน');
 w.Ribbon.tab='input'; ok(grp().join('|')==='แท็บป้อนค่า|แก้ไข|ออกแบบ · ส่ง Support','Anchor · ป้อนค่า: '+grp().join('|'));
 w.Ribbon.tab='view'; ok(grp().join('|')==='ผลตรวจ · รายงาน|รูป','Anchor · แสดงผล: '+grp().join('|'));
 w.Ribbon.tab='help'; ok(grp().join('|')==='คู่มือ'&&R.querySelector('#rbHelp').querySelectorAll('button').length===2,'ช่วยเหลือ: 📖 คู่มือ + 📚 เอกสารอ้างอิง');
 /* ---------- แท็บป้อนค่า Anchor ---------- */
 const AD=w.AnchorDock, dc=$('dualCard'), box=$('anInTabs');
 ok(!!box&&dc.contains(box)&&$('anMdlBar').previousElementSibling===dc.querySelector('h2'),'แท็บป้อนค่าอยู่ในการ์ดรูป 2D/3D ใต้หัวการ์ด');
 const panes=[...d.querySelectorAll('#anInBody>.sp-inpane')].map(x=>x.dataset.inpane).join(',');
 ok(panes==='a1,a2,a3,as','แท็บย่อย: 1. ชนิด · 2. ผัง · 3. แรง · 🎯 ('+panes+')');
 ok($('anInBody').contains($('anchorType'))&&$('anInBody').contains($('lyPanel'))&&$('anInBody').contains($('lcTable')),'ช่องป้อนค่าเดิม (id เดิม) ย้ายเข้าแท็บย่อย');
 const c1=$('anchorType').closest('.card'); ok($('anchorSize').closest('.field').classList.contains('an-dupgone')&&$('hef').closest('.field').classList.contains('an-dupgone')&&!!c1.querySelector('.an-dupnote'),'ยกเลิกช่องซ้ำ ขนาด Anchor / hef ในการ์ด 1 (ป้อนที่ผัง Anchor มี 🔒)');
 ok(!!$('ly_size')&&!!$('ly_hef'),'ขนาด / hef ยังป้อนได้ที่ผัง Anchor');
 const before=w.calculateAll().list[0].res.inputs.sizeKey; $('ly_size').value='M16'; ev($('ly_size'),'input'); ev($('ly_size'),'change'); await sleep(80);
 ok($('anchorSize').value==='M16','ly_size → anchorSize = '+$('anchorSize').value+' (เดิม '+before+')');
 ok(d.querySelectorAll('#anchorApp .grid>div.sp-emptycol').length===1&&d.querySelector('#anchorApp .grid').classList.contains('sp-onecol'),'คอลัมน์ซ้ายเดิมว่าง → ซ่อน');
 AD.close(); ok(AD.cur===''&&!box.classList.contains('dock-on'),'ปิดแผง');
 d.querySelector('#anMdlBar [data-adock]').click(); ok(AD.cur==='in'&&box.classList.contains('dock-on'),'กด 📝 ป้อนค่า → แผงเด้ง');
 box.querySelector('[data-ain="a3"]').click(); ok(AD.tab==='a3'&&!$('lcTable').closest('.sp-inpane').classList.contains('sp-tabhide')&&$('lyPanel').closest('.sp-inpane').classList.contains('sp-tabhide'),'แสดงทีละแท็บย่อย');
 /* 🎯 คลิกชิ้นส่วน */
 w.AnchorEditor.select('concrete'); await sleep(30);
 const as=$('anAssign'); ok(AD.tab==='as'&&AD.cur==='in'&&/คอนกรีตรองรับ/.test(as.textContent),'คลิกคอนกรีตในรูป → แท็บ 🎯 ชิ้นที่เลือก');
 const ha=as.querySelector('[data-amir="ha"]'); ha.value='40'; ev(ha,'input'); await sleep(60);
 ok($('ha').value==='40'&&w.calculateAll().list[0].res.inputs.ha===40,'ตั้งค่า ha ของคอนกรีต → ช่องจริง + คำนวณใหม่ (ha = '+$('ha').value+')');
 ok(!as.querySelector('[data-amir="fc"]')&&as.querySelector('[data-ain-go="a1"]'),'f\'c ไม่ป้อนซ้ำ → ปุ่มไปแก้ที่แท็บ 1');
 as.querySelector('[data-ain-go="a2"]').click(); ok(AD.tab==='a2','ปุ่ม ✏️ แก้ระยะขอบ → แท็บ 2. ผัง');
 w.AnchorEditor.select('bolt:2'); await sleep(30);
 const bx=as.querySelector('[data-abolt="2"][data-ax="x"]'), rows=d.querySelectorAll('#coordTable tbody tr');
 ok(bx&&bx.value===rows[2].querySelector('.bx').value,'Anchor #3: พิกัด X ตรงกับตาราง ('+bx.value+')');
 const x0=+bx.value; bx.value=String(x0-1); ev(bx,'input'); await sleep(60); ok(+rows[2].querySelector('.bx').value===x0-1,'แก้ X ของ Anchor #3 → ตารางพิกัดจริง');
 bx.value=String(x0); ev(bx,'input'); await sleep(30);
 w.AnchorEditor.select('plate'); await sleep(20); ok(!!as.querySelector('[data-amir="p3B"]')&&!as.querySelector('[data-amir="p3T"]'),'แผ่นเหล็ก: B · N ป้อนที่นี่ · t ป้อนที่ผัง (ไม่ซ้ำ)');
 as.querySelector('[data-an-sel=""]').click(); ok(!w.AnchorEditor.sel&&/ยังไม่ได้เลือก/.test(as.textContent),'✖ ยกเลิกการเลือก');
 d.dispatchEvent(new w.KeyboardEvent('keydown',{key:'Escape',bubbles:true})); ok(AD.cur==='','Esc ปิดแผง');
 /* ---------- 🔍 ในแถบรูป ---------- */
 ok(!!d.querySelector('#dualTools .ae-open-btn[data-ae-open="1"]')&&!dc.querySelector('h2 .ae-open-btn'),'🔍 เปิดหน้าแก้ไขเต็มจอ อยู่ในแถบเครื่องมือของรูป (ไม่อยู่ที่หัวการ์ด)');
 w.AnchorEditor.refresh&&w.AnchorEditor.refresh(); await sleep(20); ok(d.querySelectorAll('#dualCard .ae-open-btn[data-ae-open="1"]').length===1,'ไม่มีปุ่ม 🔍 ซ้ำหลัง refresh');
 /* ---------- ผลตรวจ Anchor มีแท็บ ---------- */
 const RC=$('anResCard'), AR=w.AnchorResults;
 ok(!!RC&&RC.previousElementSibling===dc&&$('anResBody').querySelectorAll(':scope>.rt-pane').length===4,'การ์ดผลตรวจเดียวต่อจากการ์ดรูป มี 4 แท็บ');
 ok(RC.contains($('verdictBanner'))&&RC.contains($('modeBars'))&&RC.contains($('interactionCard'))&&RC.contains($('detailCard')),'สรุป · เปรียบเทียบ · Interaction · รายการคำนวณ ย้ายเข้าการ์ด (id เดิม)');
 RC.querySelector('[data-rt="r4"]').click(); ok(AR.tab==='r4'&&!$('detailCard').classList.contains('rt-hide')&&$('interactionCard').classList.contains('rt-hide'),'แท็บ 📑 รายการคำนวณ');
 w.Ribbon.act('an-r2'); ok(AR.tab==='r2','Ribbon แสดงผล → 📊 เปรียบเทียบโหมด');
 /* goTo จากค่าสรุป */
 w.AppConsole.goTo('interactionCard'); ok(AR.tab==='r3','goTo(interactionCard) → เปิดแท็บ 🔀');
 w.AppConsole.goTo('lcTable'); ok(AD.cur==='in'&&AD.tab==='a3','goTo(lcTable) → เปิดแผงป้อนค่า แท็บ 3');
 /* ---------- หน้าแก้ไข Anchor 3 ขั้น ---------- */
 const AE=w.AnchorEditor; AE.select(null); AE.open(); await sleep(60);
 const pr=$('aeProps'); ok(pr.querySelectorAll('[data-aest]').length===3&&AE.step===2&&!pr.querySelector('[data-aest-p="2"]').hidden,'หน้าแก้ไข: 3 ขั้น · เปิดที่ ② ป้อน/แก้ค่า');
 pr.querySelector('[data-aest="1"]').click(); await sleep(50);
 const p1=pr.querySelector('[data-aest-p="1"]'), so=[...p1.querySelectorAll('[data-aeopt^="size|"]')], ho=[...p1.querySelectorAll('[data-aeopt^="hef|"]')];
 ok(AE.step===1&&so.length===5&&so.filter(b=>b.classList.contains('cur')).length===1&&ho.length>=3,'① ทางเลือกขนาด ±2 ('+so.length+') และ hef ('+ho.length+') พร้อม DCR');
 const sz0=$('anchorSize').value, hf0=$('hef').value; ok(so.every(b=>/DCR \d/.test(b.textContent)),'ทุกการ์ดแสดง DCR');
 ok($('anchorSize').value===sz0&&$('hef').value===hf0,'คำนวณทางเลือกแล้วค่าในแบบไม่เปลี่ยน');
 const pick=so.find(b=>!b.classList.contains('cur')); const zv=pick.dataset.aeopt.split('|')[1]; pick.click(); pick.dispatchEvent(new w.MouseEvent('dblclick',{bubbles:true})); await sleep(120); /* v2.9.2: คลิก = เลือก/แก้ · ดับเบิลคลิก = ใช้ทันที */
 ok($('anchorSize').value===zv&&w.calculateAll().list[0].res.inputs.sizeKey===zv,'คลิกทางเลือก → ใช้ขนาด '+zv+' และตรวจสอบใหม่');
 AE.select('concrete'); await sleep(40); ok(p1.querySelectorAll('[data-aeopt^="fc|"]').length>=3&&p1.querySelectorAll('[data-aeopt^="cond|"]').length===0&&!!p1.querySelector('[data-cond-lock]'),'คอนกรีต: ทางเลือก f\'c ±2 · สภาพคอนกรีต 🔒 ล็อกตามตั้งค่า (v2.9.4)');
 pr.querySelector('[data-aest="3"]').click(); await sleep(30); ok(/ตรวจสอบ · ใช้ในแบบ/.test(pr.querySelector('[data-aest-p="3"]').textContent)&&pr.querySelector('[data-aest-p="3"] .ae-st3hint'),'③ ตรวจสอบ · ใช้');
 pr.querySelector('[data-aest="2"]').click(); AE.close(true); await sleep(30);
 /* ---------- Support: ผลตรวจมีแท็บ + Ribbon ---------- */
 w.showAppTab('support'); await sleep(200); w.Ribbon.tab='file';
 ok(grp().join('|')==='Model|พิมพ์|แอป','Support · ไฟล์: '+grp().join('|'));
 ok([...d.querySelectorAll('#rbSpOut button')].some(b=>/พิมพ์รายการคำนวณ Support/.test(b.textContent)),'🖨️ พิมพ์รายการคำนวณ Support อยู่ใน Ribbon');
 ok(d.body.classList.contains('rb-on')&&d.querySelectorAll('#spMdlBar [data-sm]').length===3,'ปุ่ม 💾 📂 🔩 เดิมซ่อนจากแถบ Model (ใช้ผ่าน Ribbon)');
 let opened=0; const om=w.SupportModel&&w.SupportModel.openLib; if(om){ w.SupportModel.openLib=function(){ opened++; return om.apply(this,arguments); }; }
 R.querySelector('[data-rb="sm-lib"]').click(); await sleep(30); ok(opened>=1||!!d.querySelector('.sm-pop.open,#smLib:not([hidden])'),'Ribbon 📂 เปิด Model → เปิดคลัง Model');
 const cl=d.querySelector('.sm-pop.open [data-smx],.sm-pop.open .sm-x'); if(cl) cl.click(); d.dispatchEvent(new w.KeyboardEvent('keydown',{key:'Escape',bubbles:true}));
 ok($('spResCalc').contains($('spDetail'))&&$('spResCard').querySelectorAll('[data-rv]').length===3,'Support: รายการคำนวณอยู่ในแท็บ 🧾 ของการ์ดผลตรวจ');
 w.Ribbon.act('sp-calc'); ok(w.SupportLayout.view==='calc'&&!$('spResCalc').hidden&&$('spResFull').hidden&&$('spResBrief').hidden,'Ribbon → 🧾 รายการคำนวณ');
 w.Ribbon.act('sp-p2'); await sleep(20); ok(w.SupportDock.cur==='in'&&w.SupportLayout.tab==='p2','Ribbon ป้อนค่า → แท็บย่อย 2. วัสดุ');
 w.SupportDock.close(); w.SupportLayout.setView('brief');
 w.showAppTab('help'); await sleep(50); ok(R.hidden,'แท็บคู่มือ → ซ่อน Ribbon'); w.showAppTab('support');
 /* ---------- การพิมพ์ ---------- */
 const css=[...d.querySelectorAll('style')].map(s=>s.textContent).join('\n');
 ok(/@media print\{[^@]*\.sm-dockp\{display:block!important;position:static!important/.test(css),'พิมพ์: แผงป้อนค่าแบบเด้งพิมพ์เป็นเนื้อหาปกติ');
 ok(/body\.hide-inputs #anchorApp #dualCard/.test(css)&&/\.rt-body>\.rt-pane\.rt-hide\{display:block!important\}/.test(css)&&/\.rb-dlg\{display:block!important;position:static!important/.test(css),'พิมพ์: ทุกแท็บผลตรวจ · ข้อมูลโครงการ · การ์ดรูปไม่ถูกซ่อนตามตัวเลือก');
 const real=errors.filter(e=>!/getContext|not implemented/i.test(e)); ok(!real.length,'ไม่มี error ('+real.slice(0,2).join(' | ')+')');
 console.log(fails?`${fails} FAILED`:'ALL PASS'); process.exit(fails?1:0);
})();
