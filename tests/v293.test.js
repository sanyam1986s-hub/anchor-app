// v2.9.3: แบบ 6 — Support ท่อดับเพลิง แขนยื่นยึดข้างคานคอนกรีต + เสาสั้น + ค้ำยัน (ตามสเก็ตช์ผู้ใช้)
const {load}=require(__dirname+'/harness2.js');
const {w,errors}=load(process.argv[2],'https://app.test/index.html'); const d=w.document;
let fails=0; const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m); if(!c) fails++;};
const sleep=ms=>new Promise(r=>setTimeout(r,ms)); const $=id=>d.getElementById(id);
const ev=(el,t)=>el.dispatchEvent(new w.Event(t,{bubbles:true}));
const set=(id,v)=>{ $(id).value=v; ev($(id),'input'); ev($(id),'change'); };
(async()=>{
 await sleep(600); const SE=w.SupportEngine, U=w.SupportUI;
 /* v2.9.9 ค่าคอนกรีตของจุดยึดไม่เขียนทับช่อง sp_ha / sp_cedge แล้ว → ตรวจจาก mountConcrete ของแผ่นแรก */
 const mcA=()=>{ const L=U._st.last, p=L.pcs[0]; return SE.mountConcrete(p.mnt,p.face,p.pl,{ha:L.cfg.ha,cedge:L.cfg.cedge}); };
 /* v2.9.8: ทดสอบนี้เขียนสำหรับ AISC 360-22 LRFD + ASCE 7 (ค่าเริ่มต้นใหม่คือ ASD 89 + กฎกระทรวง) */ { const _m=w.document.getElementById('sp_method'), _a=w.document.getElementById('sp_aset'); if(_m&&_a){ _m.value='LRFD'; _a.value='ACI'; _m.dispatchEvent(new w.Event('change',{bubbles:true})); await new Promise(r=>setTimeout(r,300)); } }
 ok(!!SE.TEMPLATES.T6&&SE.TEMPLATES.T6.mount==='wall'&&/ท่อดับเพลิง/.test(SE.TEMPLATES.T6.name),'คลังแบบมีแบบ 6: '+SE.TEMPLATES.T6.name);
 /* น้ำหนักท่อ 6" Sch40 */
 const pw=SE.pipeWeight('6"',4.6);
 ok(Math.abs(pw.ws-28.19)<0.05&&Math.abs(pw.ww-18.64)<0.05&&Math.abs(pw.D-215.4)<0.3 /* v2.9.5 ใช้ kg/m จากตาราง ASME B36.10M (เดิมคำนวณจาก OD/t = 28.26) */,`ท่อ 6" Sch40: เหล็ก ${pw.ws.toFixed(2)} + น้ำ ${pw.ww.toFixed(2)} = ${pw.w.toFixed(2)} kg/m × 4.6 ม. = ${pw.D.toFixed(1)} kg`);
 /* โมเดลเรขาคณิต */
 const C=SE.SECTIONS['C-100x50x5x7.5'];
 const md=SE.buildModel({tpl:'T6',p:{a:10,H:30,Lb:36,L:70},secs:{arm:C,post:C,brace:C}});
 const N=id=>md.nodes.find(n=>n.id===id);
 ok(N('B').x===0&&N('A').x===0&&N('A').y===-10&&N('C').y===-30&&N('E').x===36&&N('P').x===70&&!N('T')&&md.loadNodes.P==='P','v2.9.4 โหนด B A C E P (เสาแนบคาน · แผ่นที่ A ห่างยอดเสา a 10 · H 30 · Lb 36 · L 70 · ไม่มี T)');
 ok(md.members.map(m=>m.id).sort().join()==='AC,BA,BE,CE,EP'&&md.members.find(m=>m.id==='BE').kind==='truss'&&md.plates.length===1&&md.plates[0].node==='A'&&/คานคอนกรีต/.test(md.plates[0].label),'v2.9.4 Member BA AC (เสา) CE EP (แขน) BE (ค้ำยัน) · ไม่มี AB/PT · แผ่นยึดที่ A บนเสา');
 const md2=SE.buildModel({tpl:'T6',p:{a:10,H:30,Lb:90,L:70},secs:{arm:C,post:C,brace:C}});
 ok(md2.nodes.find(n=>n.id==='E').x<70&&!md2.nodes.find(n=>n.id==='T'),'Lb ยาวเกินจุดแขวน → ปลายค้ำยันถูกจำกัดก่อนจุด P · ไม่มีปลายยื่น');
 /* หน้าเว็บ */
 w.showAppTab('support'); await sleep(120); { const _b3=d.querySelector('.sp-dg[data-dg="3D"]'); if(w.SupportUI&&w.SupportUI._st&&w.SupportUI._st.diag==='3D'&&_b3){ _b3.click(); await sleep(250); } }
 const card=d.querySelector('.sp-tpl[data-tpl="T6"]'); ok(!!card&&card.querySelector('svg circle'),'การ์ดแบบ 6 มีรูปไอคอน (ท่อแขวน)');
 const pB0=$('sp_pB').value;
 card.click(); await sleep(350);
 ok(['arm','post','brace'].every(g=>$('sp_t_'+g).value==='C'),'หน้าตัดตั้งต้นทุกกลุ่ม = Channel');
 ok($('sp_pB').value==='25'&&$('sp_pN').value==='20'&&$('sp_ptp').value==='0.9'&&$('sp_pn').value==='2'&&U.isLocked('sp_pB'),'v2.9.4 แผ่นยึด 25×20 cm หนา 9 มม. · Anchor 2 ต่อแถว ข้างเสา (ล็อกตามแบบ)');
 ok($('sp_ha').value==='20'&&$('sp_cedge').value==='10','คานคอนกรีต 20×40 → h_a 20 · ระยะขอบ (40−20)/2 = 10 cm');
 const ld=k=>d.querySelector(`#supportApp .sp-ld[data-k="P"][data-c="${k}"]`);
 ok(ld('D').value==='215'&&ld('L').value==='115'&&!!$('spPipe').querySelector('#sp_pipe'),'แรงตั้งต้นที่จุด P: D 215 (ตาราง ASME) · L 115 kg + ตัวช่วยน้ำหนักท่อ');
 /* โหมดตรวจสอบตามแบบ */
 d.querySelector('.sp-mode[data-mode="check"]').click(); await sleep(250);
 ['arm','post','brace'].forEach(g=>{ $('sp_s_'+g).value='C-100x50x5x7.5'; ev($('sp_s_'+g),'change'); }); await sleep(350);
 let L=U._st.last;
 ok(L&&L.cfg.tpl==='T6'&&L.an.model.members.every(m=>m.sec.name==='C-100x50x5x7.5'),'คำนวณแบบ 6 ด้วย C-100×50×5×7.5 ทุกชิ้น');
 const fin=Object.values(L.an.res).every(r=>Object.values(r.members).every(m=>isFinite(m.Mmax)&&isFinite(m.Nmax))&&isFinite(r.reactions.A.Mz));
 ok(fin,'ผลวิเคราะห์ 2D ทุกชุดแรงเป็นตัวเลข (ไม่มี NaN)');
 const mc=L.mcs.map(x=>x.m.id+' '+x.chk.ratio.toFixed(3)).join(' · '); ok(L.mcs.length===5&&L.mcs.every(x=>isFinite(x.chk.ratio)),'ตรวจ Member AISC ครบ 5 ชิ้น: '+mc);
 ok(L.pcs.length===1&&isFinite(L.pcs[0].w.pc.ratio)&&isFinite(L.pcs[0].w.wc.ratio),`ตรวจแผ่นเหล็ก DG1 ${L.pcs[0].w.pc.ratio.toFixed(3)} · รอยเชื่อม ${L.pcs[0].w.wc.ratio.toFixed(3)}`);
 ok(L.dfs.length>=1&&/จุด P/.test(L.dfs[0].name)&&Math.abs(L.dfs[0].L-70)<1e-9,`ตรวจการโก่งตัวที่จุดแขวน: δ ${L.dfs[0].val.toFixed(3)} ≤ 70/180 = ${L.dfs[0].lim.toFixed(3)} cm`);
 /* ตัวช่วยท่อ 4" ระยะ 3.0 ม. */
 set('sp_pipe','4in'); set('sp_pspan',3); await sleep(40);
 ok(/ท่อ 4"/.test($('spPipeOut').textContent)&&/5 ×/.test($('spPipeOut').textContent),'เปลี่ยนท่อ 4" ระยะ 3 ม. → แสดงที่มาของน้ำหนัก + ค่าอ้างอิงชิ้นส่วนแขวน');
 $('spPipeGo').click(); await sleep(350); const w4=SE.pipeWeight('4"',3);
 ok(ld('D').value===String(Math.round(w4.D))&&U._st.last.cfg.loads.P.D===Math.round(w4.D),'กด ⬇️ ใช้ค่านี้ → D = '+Math.round(w4.D)+' kg เข้าตารางแรงและคำนวณใหม่');
 /* Popup จุดยึด: คานคอนกรีต 25×50 → ส่งค่า Anchor */
 ok(!!$('spMountBar')&&/คานคอนกรีต/.test($('spMountBar').textContent)&&!!$('spPipeMnt'),'แถบจุดยึดแสดง "คานคอนกรีต" + ปุ่มเปิด popup ในการ์ดท่อ');
 d.querySelector('[data-spm-open="0"]').click(); await sleep(60); const pop=$('spMountPop');
 ok(pop&&!pop.hidden&&pop.querySelectorAll('[data-mp-t]').length===5&&pop.querySelectorAll('[data-mp-pos]').length===2,'Popup จุดยึด: ชนิด 5 แบบ (คาน/เสา/ผนัง คสล. · คาน/เสาเหล็ก) + ตำแหน่ง ข้าง/บน');
 const mf=(f,v)=>{ const i=pop.querySelector(`[data-mp-f="${f}"]`); i.value=v; ev(i,'input'); };
 pop.querySelector('[data-mp-t="rcBeam"]').click(); await sleep(20); mf('b',25); mf('h',50); await sleep(20);
 ok(/25/.test($('spmOut').textContent)&&!!pop.querySelector('svg'),'กรอกหน้าตัดคาน 25×50 → รูปตัวอย่าง + ค่า Anchor อัปเดตทันที');
 pop.querySelector('[data-mp-ok]').click(); await sleep(350);
 ok(pop.hidden&&mcA().ha===25&&Math.abs(mcA().c-15)<1e-9,'✔ ใช้จุดยึดนี้ → คาน 25×50 → h_a 25 · ระยะขอบ (50−20)/2 = 15 cm');
 /* ระยะแขวนท่อ */
 set('sp_p_L',90); await sleep(350); L=U._st.last;
 ok(L.an.model.nodes.find(n=>n.id==='P').x===90&&Math.abs(L.dfs[0].L-90)<1e-9,'แก้ระยะผนัง → จุดแขวนท่อ L = 90 cm → คำนวณใหม่');
 /* รูป 2D */
 d.querySelector('.sp-dg[data-dg="G"]').click(); await sleep(80);
 const sv=$('spSvg').textContent; ok(/a = 10/.test(sv)&&/Lb = /.test(sv)&&/L = 90 cm/.test(sv)&&/H = 30/.test(sv)&&/ค้ำยัน ยาว/.test(sv)&&/ท่อ 4"/.test(sv),'รูป 2D มีมิติ a · Lb · L · H · ความยาวค้ำยัน · ท่อแขวน');
 /* ส่งไปตรวจ Anchor (ACI 318-25 บทที่ 17) */
 U.sendToAnchor(0); await sleep(300);
 ok($('ha').value==='25'&&+$('panelH').value===50,'ส่งไปหน้า Anchor: h_a 25 · ความลึกคอนกรีต (แนวดิ่ง) = '+$('panelH').value+' cm = ความลึกคาน');
 const ca=w.calculateAll(); ok(ca&&ca.list&&ca.list.length>=1,'หน้า Anchor คำนวณตาม ACI 318-25 บทที่ 17 ได้');
 /* เอกสาร */
 w.showAppTab('support'); await sleep(80); w.DocCenter.open('calc'); await sleep(150);
 { const _r=d.querySelector('input[name="dcFlow"][value="page"]'); if(_r&&!_r.checked){ _r.checked=true; _r.dispatchEvent(new w.Event('change',{bubbles:true})); await sleep(300); } } /* v2.9.8: jsdom ไม่มี layout → ทดสอบจำนวนแผ่นแบบไม่ต่อเนื่อง */ 
 ok($('dcView').querySelectorAll('.dc-sheet').length>=8&&/แบบ 6/.test($('dcView').textContent),'รายการคำนวณอัตโนมัติของแบบ 6 สร้างได้');
 w.DocCenter.close&&w.DocCenter.close();
 /* ออกจากแบบ 6 → คืนค่าแผ่นเดิม */
 d.querySelector('.sp-tpl[data-tpl="T2"]').click(); await sleep(300); { const _b3=d.querySelector('.sp-dg[data-dg="3D"]'); if(w.SupportUI&&w.SupportUI._st&&w.SupportUI._st.diag==='3D'&&_b3){ _b3.click(); await sleep(250); } }
 ok(!U.isLocked('sp_ptp')||$('sp_ptp').value!=='0.9','กลับไปแบบ 2 → ไม่ติดค่าแผ่นของแบบ 6 (B เดิม '+pB0+')');
 d.querySelector('.sp-tpl[data-tpl="T6"]').click(); await sleep(300); { const _b3=d.querySelector('.sp-dg[data-dg="3D"]'); if(w.SupportUI&&w.SupportUI._st&&w.SupportUI._st.diag==='3D'&&_b3){ _b3.click(); await sleep(250); } }
 ok($('sp_pB').value==='25'&&mcA().ha===25,'กลับเข้าแบบ 6 → จำค่าแผ่น/คานที่แก้ไว้');
 /* จุดยึดคานเหล็ก (ข้าง) → Bolt AISC J3 แทน Anchor */
 d.querySelector('[data-spm-open="0"]').click(); await sleep(40); pop.querySelector('[data-mp-t="stBeam"]').click(); await sleep(20); pop.querySelector('[data-mp-ok]').click(); await sleep(400); L=U._st.last;
 ok(/คานเหล็ก \(Bolt\)/.test(L.pcs[0].label)&&L.pcs[0].sb&&isFinite(L.pcs[0].sb.ratio)&&L.pcs[0].sb.steps.length>=4,`คานเหล็ก → ตรวจ Bolt ยึด AISC J3 (เฉือน/ดึงร่วม/แบกทาน/ระยะ/เอวรับดัด) ratio ${L.pcs[0].sb&&L.pcs[0].sb.ratio.toFixed(3)}`);
 ok(/Bolt ยึดคานเหล็ก/.test($('spSummary').textContent)&&!!d.querySelector('.sp-anc-st'),'ตารางสรุปมีแถว Bolt ยึดคานเหล็ก + กล่องผล Bolt แทนปุ่มส่ง Anchor');
 w.DocCenter.open('draw'); await sleep(200); const dv=$('dcView').textContent;
 ok(/คานเหล็ก H-200x100/.test(dv)&&/Bolt ยึดแผ่นกับเหล็ก/.test(dv),'แบบก่อสร้าง/BOQ: วาดคานเหล็ก + รายการ Bolt ยึดแผ่นกับเหล็ก');
 w.DocCenter.close&&w.DocCenter.close();
 /* วางบนคานคอนกรีต (บน) */
 d.querySelector('[data-spm-open="0"]').click(); await sleep(40); pop.querySelector('[data-mp-t="rcBeam"]').click(); pop.querySelector('[data-mp-pos="top"]').click(); await sleep(20); mf('b',25); mf('h',50); pop.querySelector('[data-mp-ok]').click(); await sleep(400); L=U._st.last;
 const ids=L.an.model.nodes.map(n=>n.id).join('');
 ok(ids.startsWith('ACBEP')&&L.pcs[0].face==='floor'&&/แผ่นยึดบนคานคอนกรีต/.test(L.pcs[0].label)&&mcA().ha===50,'วางบนคาน 25×50 → เสาตั้งจาก A · แผ่นยึดหน้าพื้น · h_a 50 cm');
 ok(L.mcs.every(x=>isFinite(x.chk.ratio))&&L.dfs.some(x=>/ยอดเสา/.test(x.name)),'วิเคราะห์แบบวางบนคาน: Member ครบ + ตรวจการเอียงตัวที่ยอดเสา');
 U.sendToAnchor(0); await sleep(300); ok($('ha').value==='50'&&+$('panelW').value===25,'ส่ง Anchor (บนคาน): h_a 50 · ความกว้างคอนกรีต 25 cm');
 /* แบบ 1 จุด D ยึดเสาเหล็ก · แบบ 4 ฐานบนเสาคอนกรีต */
 w.showAppTab('support'); d.querySelector('.sp-tpl[data-tpl="T1"]').click(); await sleep(350); { const _b3=d.querySelector('.sp-dg[data-dg="3D"]'); if(w.SupportUI&&w.SupportUI._st&&w.SupportUI._st.diag==='3D'&&_b3){ _b3.click(); await sleep(250); } }
 d.querySelector('[data-spm-open="1"]').click(); await sleep(40); ok(pop.querySelectorAll('[data-mp-k]').length===2,'Popup แบบ 1 มีแท็บแยกจุดยึด 2 จุด (A, D)');
 pop.querySelector('[data-mp-t="stCol"]').click(); pop.querySelector('[data-mp-ok]').click(); await sleep(400); L=U._st.last;
 ok(/ข้างเสาเหล็ก \(Bolt\) ที่จุด D/.test(L.pcs[L.pcs.length-1].label)&&L.pcs[L.pcs.length-1].sb,'แบบ 1 จุด D → ยึดข้างเสาเหล็กด้วย Bolt (ตรวจ AISC J3)');
 d.querySelector('.sp-tpl[data-tpl="T4"]').click(); await sleep(350); { const _b3=d.querySelector('.sp-dg[data-dg="3D"]'); if(w.SupportUI&&w.SupportUI._st&&w.SupportUI._st.diag==='3D'&&_b3){ _b3.click(); await sleep(250); } } d.querySelector('[data-spm-open="0"]').click(); await sleep(40); pop.querySelector('[data-mp-t="rcCol"]').click(); pop.querySelector('[data-mp-ok]').click(); await sleep(400); L=U._st.last;
 ok(/แผ่นฐานเสา \(Base Plate\) บนเสาคอนกรีต/.test(L.pcs[0].label)&&mcA().ha===100,'แบบ 4 → Base Plate บนเสาคอนกรีต 40×40 · h_a 100 cm');
 ok(JSON.stringify(U.snapshot()).includes('rcCol'),'บันทึกโปรเจกต์เก็บจุดยึดทุกจุด');
 w.DocCenter.open('calc'); await sleep(200); ok(/จุดยึด:/.test($('dcView').textContent),'รายการคำนวณระบุจุดยึดของแต่ละแผ่น'); w.DocCenter.close&&w.DocCenter.close();
 ok(errors.length===0,'ไม่มี JS error'+(errors.length?': '+errors.slice(0,3).join(' | '):''));
 console.log(fails?('FAILED '+fails):'ALL PASS'); process.exit(fails?1:0);
})();
