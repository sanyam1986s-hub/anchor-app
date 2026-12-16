// v2.9.4: แบบ 6 — ตัด AB (แผ่นยึดบนเสา BC กำหนดตำแหน่ง a ได้) · ตัด PT · แขน C–P หน้าตัด/วัสดุเดียวกัน
const {load}=require(__dirname+'/harness2.js');
const {w,errors}=load(process.argv[2],'https://app.test/index.html'); const d=w.document;
let fails=0; const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m); if(!c) fails++;};
const sleep=ms=>new Promise(r=>setTimeout(r,ms)); const $=id=>d.getElementById(id);
const ev=(el,t)=>el.dispatchEvent(new w.Event(t,{bubbles:true}));
const set=(id,v)=>{ $(id).value=v; ev($(id),'input'); ev($(id),'change'); };
(async()=>{
 await sleep(600); const SE=w.SupportEngine, U=w.SupportUI, T6=SE.TEMPLATES.T6;
 /* v2.9.8: ทดสอบนี้เขียนสำหรับ AISC 360-22 LRFD + ASCE 7 (ค่าเริ่มต้นใหม่คือ ASD 89 + กฎกระทรวง) */ { const _m=w.document.getElementById('sp_method'), _a=w.document.getElementById('sp_aset'); if(_m&&_a){ _m.value='LRFD'; _a.value='ACI'; _m.dispatchEvent(new w.Event('change',{bubbles:true})); await new Promise(r=>setTimeout(r,300)); } }
 /* แม่แบบ */
 ok(T6.params.map(x=>x[0]).join()==='a,H,Lb,L'&&T6.params[0][3]===0,'พารามิเตอร์ a H Lb L (ไม่มี e) · a ต่ำสุด 0');
 ok(/แผ่นยึด/.test(T6.params[0][1])&&/ปลายแขน/.test(T6.params[3][1]),'ป้าย a = ตำแหน่งแผ่นยึด · L = ถึงจุดแขวน = ปลายแขน');
 /* เรขาคณิตตามตำแหน่งแผ่น a */
 const C=SE.SECTIONS['C-100x50x5x7.5'], S={arm:C,post:C,brace:C};
 const mk=a=>SE.buildModel({tpl:'T6',p:{a,H:30,Lb:36,L:70},secs:S}), ids=m=>m.members.map(x=>x.id).sort().join();
 const m0=mk(0), m10=mk(10), m30=mk(30);
 ok(ids(m0)==='AC,AE,CE,EP'&&m0.nodes.find(n=>n.id==='A').y===0,'a = 0 → แผ่นที่ยอดเสา: เสา AC · ค้ำยัน AE');
 ok(ids(m10)==='AC,BA,BE,CE,EP'&&m10.nodes.find(n=>n.id==='A').y===-10,'a = 10 → เสา BA + AC · ค้ำยัน BE · แผ่น A ห่างยอด 10 cm');
 ok(ids(m30)==='AE,BA,BE,EP'&&m30.nodes.find(n=>n.id==='A').y===-30,'a = H = 30 → แผ่นที่โคนเสา: เสา BA · แขน AE + EP · ค้ำยัน BE');
 const all=[m0,m10,m30];
 ok(all.every(m=>!m.members.some(x=>/^(AB|PT)$/.test(x.id))&&!m.nodes.some(n=>n.id==='T')),'ไม่มีชิ้นส่วน AB และ PT ทุกตำแหน่ง a');
 ok(all.every(m=>m.nodes.find(n=>n.id==='P').x===70&&m.members.filter(x=>x.j==='P').length===1),'จุดแขวน P = ปลายแขน (L 70) มี Member เข้าเพียงชิ้นเดียว');
 ok(all.every(m=>m.members.filter(x=>x.kind==='frame'&&x.i!=='B'&&!(x.i==='A'&&x.j!=='E'||x.j==='A'||x.j==='C')).every(x=>x.group==='arm')),'แขน C–E–P อยู่กลุ่ม arm เดียวกัน');
 ok(all.every(m=>m.plates.length===1&&m.plates[0].node==='A'&&m.plates[0].par===true),'แผ่นยึดที่ A แบบเสาทาบแผ่น (par)');
 ok(all.every(m=>m.nodes.filter(n=>n.x===0).length>=2),'เสาแนบผิวคาน (x = 0)');
 /* UI */
 w.showAppTab('support'); await sleep(120); d.querySelector('.sp-tpl[data-tpl="T6"]').click(); await sleep(350); { const _b3=d.querySelector('.sp-dg[data-dg="3D"]'); if(w.SupportUI&&w.SupportUI._st&&w.SupportUI._st.diag==='3D'&&_b3){ _b3.click(); await sleep(250); } }
 ok(!$('sp_p_e')&&$('sp_p_a').getAttribute('min')==='0','หน้าจอไม่มีช่อง e · ช่อง a ใส่ 0 ได้');
 ok($('sp_s_arm')&&!$('sp_s_tip'),'กลุ่มหน้าตัดแขนเดียวคุม C–P');
 d.querySelector('.sp-mode[data-mode="check"]').click(); await sleep(250);
 ['arm','post','brace'].forEach(g=>{ $('sp_s_'+g).value='C-100x50x5x7.5'; ev($('sp_s_'+g),'change'); }); await sleep(350);
 let L=U._st.last; const ce=L.an.model.members.find(m=>m.id==='CE'), ep=L.an.model.members.find(m=>m.id==='EP');
 ok(ce.sec.name===ep.sec.name&&ce.group===ep.group,'CE และ EP หน้าตัด/วัสดุเดียวกัน ('+ce.sec.name+')');
 $('sp_s_arm').value='C-125x65x6x8'; ev($('sp_s_arm'),'change'); await sleep(350); L=U._st.last;
 ok(L.an.model.members.filter(m=>/^(CE|EP)$/.test(m.id)).every(m=>m.sec.name==='C-125x65x6x8'),'เปลี่ยนหน้าตัดแขน → CE และ EP เปลี่ยนพร้อมกัน');
 $('sp_s_arm').value='C-100x50x5x7.5'; ev($('sp_s_arm'),'change'); await sleep(350);
 const Mu=()=>{ const LL=U._st.last, u=(LL.cfg.combos.find(c=>c.ult)||{}).id||'U2'; return Math.abs(LL.an.res[u].reactions.A.Mz); };
 const mus=[]; for(const a of [0,10,20,30]){ set('sp_p_a',a); await sleep(350); mus.push(Mu()); }
 ok(mus.every(x=>isFinite(x)&&Math.abs(x-mus[0])/mus[0]<0.02),'M_u ที่แผ่นยึด ≈ P·L คงที่ทุก a: '+mus.map(x=>Math.round(x)).join(' / ')+' kg-cm');
 set('sp_p_a',10); await sleep(350); L=U._st.last; const P=L.pcs[0];
 ok(P.pl.nPerRow===2&&P.pl.B===25&&P.pl.N===20,'แผ่น 25×20 · Anchor 2 ต่อแถว');
 ok(isFinite(P.w.pc.ratio)&&P.w.pc.ratio>1.2&&P.w.pc.ratio<1.5,'DG1 แผ่น 9 มม. (เสาทาบแผ่น) = '+P.w.pc.ratio.toFixed(3)+' (ไม่ผ่าน → ต้องหนาขึ้น)');
 ok(isFinite(P.w.wc.ratio)&&P.w.wc.ratio<1,'รอยเชื่อม 2 แนวยาว N ผ่าน: '+P.w.wc.ratio.toFixed(3));
 set('sp_p_a',40); await sleep(350);
 ok(/เกินความยาวเสา/.test(d.getElementById('supportApp').textContent),'a > H → เตือน "เกินความยาวเสา"');
 set('sp_p_a',10); await sleep(350);
 set('sp_pB',15); await sleep(350); L=U._st.last;
 ok(L.pcs[0].w.pc.ok===false||/ชนเสา|ระยะ/.test(d.getElementById('supportApp').textContent),'แผ่นแคบ 15 cm → Anchor ชนเสา/ระยะไม่พอ ถูกเตือน');
 set('sp_pB',25); await sleep(350);
 /* รูป 2D */
 d.querySelector('.sp-dg[data-dg="G"]').click(); await sleep(80);
 const sv=$('spSvg').textContent; ok(/a = 10/.test(sv)&&/H = 30/.test(sv)&&/L = 70 cm/.test(sv)&&/หน้าตัดเดียวกัน/.test(sv)&&!/e = /.test(sv),'รูป 2D: มิติ a · H · L · ป้ายแขน C–P หน้าตัดเดียวกัน · ไม่มีมิติ e');
 /* ส่ง Anchor */
 U.sendToAnchor(0); await sleep(300); if(w.update) w.update(); await sleep(60);
 const ca=w.calculateAll(), r=ca.list[ca.governIdx].res;
 w.showAppTab('support'); await sleep(100); w.Ribbon.tab='file'; w.SupportSend.step=0; w.SupportSend.delay=0; w.SupportSend.open(0); await sleep(150); $('ssPop').querySelector('[data-ss="ok"]').click(); await sleep(450);
 const bk=$('ssBack'), grp=$('rbAnSync');
 ok(!!grp&&grp.contains(bk)&&bk.classList.contains('on')&&!grp.hidden&&w.Ribbon.tab==='view','แถบ ↩ ย้อนกลับ / ⇄ ส่งค่ากลับ / 🔄 ดึงแรง อยู่ด้านบนใน Ribbon 📊 แสดงผล (กลุ่มเชื่อม Support)');
 ok(bk.classList.contains('ss-inrb')&&w.getComputedStyle(bk).position!=='fixed'&&/รับค่าจาก Support T6/.test(bk.textContent),'แถบไม่ลอยด้านล่างแล้ว · แสดง "รับค่าจาก Support T6"');
 ok(isFinite(r.dcr)&&r.inputs.Nua>0&&$('ha').value==='20','ส่งไป Anchor: N_ua '+r.inputs.Nua+' kg · V_ua '+r.inputs.Vua+' · dcr '+r.dcr.toFixed(3));
 w.showAppTab('support'); await sleep(100);
 /* เอกสาร */
 w.DocCenter.open('dwg'); await sleep(250); const dv=$('dcView').textContent;
 ok($('dcView').querySelectorAll('.dc-sheet').length>=4&&!/\bPT\b/.test(dv),'แบบก่อสร้างสร้างได้ ไม่มีชิ้นส่วน PT');
 w.DocCenter.open('boq'); await sleep(200); ok(w.DocCenter.boqRows().length>=3,'BOQ สร้างได้');
 w.DocCenter.close&&w.DocCenter.close();
 /* ค่าตั้งต้นรายการคำนวณ (ตามรูปผู้ใช้) + วัสดุเฉพาะที่ใช้ */
 w.showAppTab('support'); await sleep(100); w.DocCenter.open('calc'); await sleep(300); const dp=$('dcView').closest('.dc-pop')||d;
 const q=sel=>d.querySelector(sel);
 ok(q('[data-dco="src"]').value==='both'&&q('[data-dco="paper"]').value==='A4'&&q('[data-dco="frame"]').checked&&q('input[name="dcLvl"][value="full"]').checked,'ค่าตั้งต้น: ข้อมูลจาก Support + Anchor · A4 · กรอบ + Title block · ละเอียด');
 ok(q('[data-dct="sum"]').checked&&q('[data-dct="note"]').checked,'ค่าตั้งต้น: ติ๊ก สรุปผลการออกแบบ + รายการที่เขียนเพิ่ม (หมายเหตุ)');
 const ms=[...$('dcView').querySelectorAll('[data-sid="mat"]')].map(h=>{ let t='',n=h.nextElementSibling; while(n&&!/^H[23]$/.test(n.tagName)){ t+=n.textContent; n=n.nextElementSibling; } return t; }).join(' ');
 ok(ms.length>0&&/SS400/.test(ms)&&!/SS490|SM520|SD50|ABR490|A193/.test(ms)&&/เฉพาะวัสดุที่ใช้ออกแบบ/.test(ms),'หัวข้อวัสดุแสดงเฉพาะที่ใช้ออกแบบ (SS400 · ลวดเชื่อม · คอนกรีต · Anchor) ไม่แสดงทั้งคลัง');
 ok(!/E60XX/.test(ms)&&/√f'c \(ksc\)\d{3}\d{3}\d{3},\d{3}แสดงเฉพาะ/.test(ms),'ลวดเชื่อม/คอนกรีต แสดงเฉพาะค่าที่ตั้ง');
 w.DocCenter.close&&w.DocCenter.close();
 /* สภาพคอนกรีตล็อกตามตั้งค่า */
 w.showAppTab('anchor'); await sleep(100); const cc=$('concreteCond'); cc.value='uncr_dry'; ev(cc,'change'); await sleep(60);
 w.AnchorEditor.open(); await sleep(250); w.AnchorEditor.select('concrete'); await sleep(80); $('aeProps').querySelector('[data-aest="1"]').click(); await sleep(300);
 const lk=d.querySelector('[data-cond-lock]');
 ok(!!lk&&/ล็อกตามที่ตั้งค่า/.test(lk.textContent)&&d.querySelectorAll('[data-aeopt^="cond|"]').length===0&&d.querySelectorAll('[data-aeopt^="fc|"]').length>=3,'สภาพคอนกรีต 🔒 ล็อกตามตั้งค่า (ไม่มีการ์ดทางเลือก) · f\'c ยังมีทางเลือก ±2 ชั้น');
 ok(cc.value==='uncr_dry','เปิดทางเลือก/คำนวณแล้ว สภาพคอนกรีตยังเป็นค่าที่ตั้ง (ไม่แตกร้าว รูแห้ง)');
 w.AnchorEditor.close&&w.AnchorEditor.close(); cc.value='cracked'; ev(cc,'change');
 ok(errors.length===0,'ไม่มี JS error'+(errors.length?': '+errors.slice(0,3).join(' | '):''));
 console.log(fails?('FAILED '+fails):'ALL PASS'); process.exit(fails?1:0);
})();
