// v2.9.11: ส่งรอยต่อคอนกรีต Anchor → Support (ครบชุด) · 💾 บันทึก/📂 คลัง · ปุ่มอยู่กลุ่มตรวจสอบ · รูป/แบบ/รายงานตรงกัน · ชิปแรงเปลี่ยน · ทิศแรง −R
const {load}=require(__dirname+'/harness2.js');
const {w,errors}=load(process.argv[2],'https://app.test/index.html'); const d=w.document;
let fails=0; const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m); if(!c) fails++;};
const sleep=ms=>new Promise(r=>setTimeout(r,ms)); const $=id=>d.getElementById(id);
const ev=(el,t)=>el.dispatchEvent(new w.Event(t,{bubbles:true})); const near=(a,b,t=0.011)=>Math.abs(a-b)<=t;
const setv=(id,v)=>{ const e=$(id); e.value=String(v); ev(e,'input'); ev(e,'change'); };
(async()=>{
 await sleep(700); const U=w.SupportUI, SE=w.SupportEngine, SS=w.SupportSend, AS=w.AnchorSync; SS.step=0; SS.delay=0;
 ok(!!AS&&['save','libPop','record','forceState','fkey'].every(k=>typeof AS[k]==='function'),'AnchorSync มี save · libPop · record · forceState · fkey');
 /* ---------- ① Support T2 + แรง → ส่งไป Anchor ---------- */
 d.querySelector('.sp-tpl[data-tpl="T2"]').click(); await sleep(250); { const _b3=d.querySelector('.sp-dg[data-dg="3D"]'); if(w.SupportUI&&w.SupportUI._st&&w.SupportUI._st.diag==='3D'&&_b3){ _b3.click(); await sleep(250); } }
 const md=d.querySelector('.sp-mode[data-mode="design"]'); if(md){ md.click(); await sleep(250); }
 const lD=d.querySelector('#spLoads .sp-ld[data-c="D"]'); lD.value='300'; ev(lD,'input'); U.compute(); await sleep(200);
 SS.open(0); await sleep(60); $('ssPop').querySelector('[data-ss="ok"]').click(); await sleep(450);
 ok(d.querySelector('.app-tab.active').dataset.tab==='anchor','🚀 ส่งไปหน้า Anchor');
 /* ---------- ② ปุ่มในหน้าแก้ไขเต็มจอ ---------- */
 w.AnchorEditor.open(); await sleep(150);
 const g0=d.querySelector('#aeCmds .ae-cg'), keys=[...g0.querySelectorAll('[data-ae]')].map(b=>b.dataset.ae);
 ok(['upd','auto','save','lib','sync','pull'].every(k=>keys.includes(k))&&!d.querySelector('#aeCmds .ae-cg-link'),'กลุ่ม “ออกแบบ · ตรวจสอบ · ส่ง Support”: '+keys.join(' · ')+' (ไม่มีกลุ่มเชื่อม Support แยก)');
 ok(/ส่งรอยต่อไป Support/.test(g0.querySelector('[data-ae="sync"]').textContent)&&!g0.querySelector('[data-ae="sync"]').disabled,'ปุ่ม 📤 ส่งรอยต่อไป Support ใช้งานได้');
 ok(!!g0.querySelector('.asy-fsw')&&/แรงตรงกับ Support/.test(g0.querySelector('.asy-fsw').textContent),'ชิปสถานะแรง: '+g0.querySelector('.asy-fsw').textContent.trim());
 w.AnchorEditor.close(true); await sleep(80);
 ok(!!d.querySelector('#rbBar [data-rb="an-send"]')&&!!d.querySelector('#rbBar [data-rb="an-save"]')&&!!d.querySelector('#rbBar [data-rb="an-lib"]')&&!!d.querySelector('#rbBar [data-rb="an-pull"]'),'Ribbon แท็บป้อนค่า มีกลุ่ม ออกแบบ · ส่ง Support (💾 📂 📤 🔄)');
 /* ---------- ③ ออกแบบรอยต่อใหม่ในหน้า Anchor ---------- */
 const tb=d.querySelector('#coordTable tbody'); const P=[[-8,9],[8,9],[-8,-9],[8,-9]];
 while(tb.querySelectorAll('tr').length>P.length) tb.querySelector('tr:last-child').remove();
 while(tb.querySelectorAll('tr').length<P.length) w.addBolt();
 [...tb.querySelectorAll('tr')].forEach((tr,i)=>{ tr.querySelector('.bx').value=P[i][0]; tr.querySelector('.by').value=P[i][1]; });
 const sz=$('anchorSize'), szv=[...sz.options].map(o=>o.value).find(v=>v!==sz.value&&/16/.test(v))||[...sz.options].map(o=>o.value).find(v=>v!==sz.value); sz.value=szv; ev(sz,'change');
 setv('p3B',26); setv('p3N',30); setv('p3T',1.6); setv('panelW',70); setv('panelH',80); setv('ha',25); setv('hef',11); setv('fc',280);
 w.update(); await sleep(250);
 /* ---------- ④ 💾 บันทึก + 📂 คลัง ---------- */
 w.localStorage.removeItem('anchorConnLib'); const e1=AS.save(); await sleep(40);
 const lib=JSON.parse(w.localStorage.getItem('anchorConnLib')||'[]');
 ok(lib.length===1&&lib[0].items[0].rec.n===4&&lib[0].items[0].rec.size===szv&&lib[0].items[0].rec.hef===11,`💾 บันทึกรอยต่อ: ${lib.length} ชุด · ${lib[0]&&lib[0].items[0].rec.n}-${szv} h_ef 11`);
 AS.libPop(); await sleep(30); const pop=$('asyPop');
 ok(!!pop&&!pop.hidden&&pop.querySelectorAll('[data-asp="open"]').length===1,'📂 รอยต่อที่บันทึก: popup แสดง 1 รายการ');
 AS.closePop&&AS.closePop(); if(pop) pop.hidden=true;
 /* ---------- ⑤ 📤 ส่งไป Support ---------- */
 const rec=AS.record(0,U._st.last.pcs[0]);
 ok(rec.B===26&&rec.N===30&&rec.tp===1.6&&rec.n===4&&rec.grid&&near(rec.ed,6)&&near(rec.ed2,5)&&rec.W===70&&rec.H===80&&rec.ha===25,`record: แผ่น ${rec.B}×${rec.N}×${rec.tp} · ${rec.n} ดอก grid · ed ${rec.ed} ed2 ${rec.ed2} · คอนกรีต ${rec.W}×${rec.H}×${rec.ha}`);
 AS.toSupport(); await sleep(500);
 ok(d.querySelector('.app-tab.active').dataset.tab==='support','ส่งแล้วพากลับหน้า Support ทันที');
 ok(+$('sp_pB').value===26&&+$('sp_pN').value===30&&+$('sp_ptp').value===1.6&&+$('sp_pn').value===2&&near(+$('sp_ped').value,6)&&near(+$('sp_ped2').value,5)&&w.SupportUI._st.last.pcs[0].pl.fc===280,'ช่อง Support: B 26 · N 30 · t 1.6 · 2 ดอก/แถว · ed 6 · ed2 5 · f\'c 280');
 const L=U._st.last, p0=L.pcs[0], ad=p0.pl.ad;
 ok(!!ad&&ad.size===szv&&ad.hef===11&&JSON.stringify(p0.pl.bn)===JSON.stringify(rec.bn),'Support แผ่นจุด A ได้แบบรอยต่อ (pl.ad · pl.bn) ตรงกับหน้า Anchor');
 const lay=SE.anchorLayout(p0.face,p0.pl).map(q=>[q.x,q.y]).sort().join(';'), want=P.map(q=>[q[0],q[1]]).sort().join(';');
 ok(lay===want,'ผัง Anchor ใน Support = พิกัดหน้า Anchor: '+lay);
 const mc=SE.mountConcrete(p0.mnt,p0.face,p0.pl,{ha:L.cfg.ha,cedge:L.cfg.cedge});
 ok(mc.W===70&&mc.H===80&&mc.ha===25,`คอนกรีตใน Support = หน้า Anchor: ${mc.W} × ${mc.H} · h_a ${mc.ha}`);
 const txt=$('supportApp').textContent;
 ok(/แบบรอยต่อจากหน้า Anchor/.test(txt)&&d.querySelector('.sp-adbox'),'ผลย่อ Support แสดงกล่องแบบรอยต่อ');
 ok(!!d.querySelector('.sp-adstep')&&d.querySelector('.sp-adstep').textContent.includes('11'),'ผลละเอียด ง. มีขั้นแบบรอยต่อ (พิกัด · h_ef 11)');
 ok(ad.res&&isFinite(ad.res.dcr)&&txt.includes(ad.res.dcr.toFixed(3)),'สรุปผล Support มี DCR Anchor '+(ad.res&&ad.res.dcr.toFixed(3)));
 /* ---------- ⑥ ภาพ 2D รอยต่อ · แบบ/Mark · รายงาน ---------- */
 const SC=w.SupportConn; if(SC&&SC.scene3){ const sc=SC.scene3({k:'A',pl:p0.pl,face:p0.face,pc:p0,mnt:p0.mnt}); void sc; }
 const DC=w.DocCenter; if(DC&&DC.ctx){ const c=DC.ctx(); const x=c.parts.pl.find(q=>!q.steel&&!q.gusset), a=c.parts.anc.find(q=>q.mark===x.am);
   ok(!!x&&!!a&&a.size===szv&&a.hef===11&&a.n===4,`แบบ/Mark: ${x.mark} ใช้ ${a.mark} ${a.size} h_ef ${a.hef} · ${a.n} ดอก`);
   const sv=DC.plateSvg?DC.plateSvg(c,x,10):null; if(sv){ const hs=(sv.svg?sv.svg():String(sv)).match(/class="dc-hole"/g)||[]; ok(hs.length===4,'แบบขยายแผ่น: รู Anchor 4 รู'); } }
 else ok(true,'(ข้าม DocCenter.ctx — ไม่มี API ทดสอบ)');
 /* ---------- ⑦ ชิปแรงเปลี่ยน ---------- */
 AS.setAuto(false); lD.value='900'; ev(lD,'input'); U.compute(); await sleep(250);
 const fs=AS.forceState(); ok(fs&&fs.diff===1,'แก้แรงใน Support (ซิงก์ปิด) → forceState diff 1');
 w.showAppTab('anchor'); await sleep(60); w.AnchorEditor.open(); await sleep(100);
 ok(/แรงใน Support เปลี่ยน/.test(d.querySelector('#aeCmds .asy-fsw').textContent),'ชิปเตือน: '+d.querySelector('#aeCmds .asy-fsw').textContent.trim());
 d.querySelector('#aeCmds [data-ae="pull"]').click(); await sleep(250);
 ok(AS.forceState().diff===0&&/แรงตรงกับ Support/.test(d.querySelector('#aeCmds .asy-fsw').textContent),'กด 🔄 ดึงแรง → แรงตรงกับ Support');
 w.AnchorEditor.close(true); await sleep(60); AS.setAuto(true);
 lD.value='1200'; ev(lD,'input'); w.showAppTab('support'); U.compute(); await sleep(300);
 ok(AS.forceState().diff===0,'ซิงก์อัตโนมัติเปิด → แก้แรงใน Support แล้วหน้า Anchor ได้แรงใหม่ทันที');
 /* ---------- ⑧ แบบรอยต่อไม่ตรงแผ่นแล้ว (แก้ B ใน Support) ---------- */
 setv('sp_pB',32); U.compute(); await sleep(250);
 ok(!U._st.last.pcs[0].pl.bn&&!!U._st.last.pcs[0].pl.adOld&&!!d.querySelector('.sp-adbox.old,.sp-adbox.ng'),'แก้ B ใน Support → แบบรอยต่อเดิมไม่ใช้ + เตือนให้ส่งใหม่');
 /* ---------- ⑨ ยังไม่เชื่อม + หลายจุด → popup เลือกจุด ---------- */
 SS.state.sent=null; d.querySelector('.sp-tpl[data-tpl="T3"]').click(); await sleep(300); { const _b3=d.querySelector('.sp-dg[data-dg="3D"]'); if(w.SupportUI&&w.SupportUI._st&&w.SupportUI._st.diag==='3D'&&_b3){ _b3.click(); await sleep(250); } }
 w.showAppTab('anchor'); await sleep(50); AS.toSupport(); await sleep(60);
 ok(!$('asyPop').hidden&&$('asyPop').querySelectorAll('[data-asp="to"]').length===2,'ยังไม่เชื่อม + Support มี 2 จุด → popup เลือกจุดปลายทาง');
 $('asyPop').querySelector('[data-asp="to"][data-k="1"]').click(); await sleep(450);
 ok(d.querySelector('.app-tab.active').dataset.tab==='support'&&!!U._st.last.pcs[1].pl.ad,'เลือกจุด D → ส่งรอยต่อไปจุด D แล้วอยู่หน้า Support');
 /* ---------- ⑩ ทิศแรง −R ในรูป 2D + ตารางทิศแรง ---------- */
 d.querySelector('.sp-tpl[data-tpl="T1"]').click(); await sleep(300); { const _b3=d.querySelector('.sp-dg[data-dg="3D"]'); if(w.SupportUI&&w.SupportUI._st&&w.SupportUI._st.diag==='3D'&&_b3){ _b3.click(); await sleep(250); } }
 const ldT=d.querySelector('#spLoads .sp-ld[data-c="D"]'); ldT.value='1000'; ev(ldT,'input'); U.compute(); await sleep(250);
 const dg=d.querySelector('.sp-dg[data-dg="M"]'); if(dg){ dg.click(); await sleep(150); }
 const arrs=[...d.querySelectorAll('#spSvg .sp-ancarr[data-nn]')]; const aD=arrs.find(a=>a.dataset.n==='D'), aA=arrs.find(a=>a.dataset.n==='A');
 const LL=U._st.last; const rD=LL.an.res[Object.keys(LL.an.res)[0]].reactions.D;
 ok(!!aD&&+aD.dataset.nn>0&&rD.Rx<0,'T1 จุด D (Tie): R_x < 0 → ลูกศรม่วงบน Anchor = ดึงถอน ('+(aD&&aD.dataset.nn)+' kg)');
 ok(!!aA&&+aA.dataset.nn<0,'T1 จุด A (แขน): ลูกศรม่วงบน Anchor = อัด ('+(aA&&aA.dataset.nn)+' kg)');
 ok([...d.querySelectorAll('#spSvg .sp-anclbl')].some(t=>/ดึงถอน T/.test(t.textContent))&&[...d.querySelectorAll('#spSvg .sp-anclbl')].some(t=>/อัด C/.test(t.textContent)),'ป้ายในรูป: ดึงถอน T / อัด C');
 const dt=d.querySelectorAll('.sp-dirstep'); ok(dt.length>=2&&/ดึงถอน T/.test(dt[1].textContent+dt[0].textContent),'ผลละเอียด: ตารางทิศแรงบน Anchor ทุกแผ่น ('+dt.length+')');
 const ov=U.overlay(LL.cfg,LL.an,Object.keys(LL.an.res)[0],{}); ok(ov.arrows.some(a=>a.kind==='anc'&&/ดึงถอน/.test(a.t)),'3D overlay: ลูกศรแรงบน Anchor (−R) มีป้ายดึงถอน');
 const rows=U.dirRows(LL.pcs.find(p=>p.node==='D'),LL.cfg); ok(rows.length>0&&rows.every(r=>r.Nn>=0&&Math.abs(r.T-(r.pc.both?r.pc.Tall:Math.max(0,r.pc.Tu)))<1e-9),'ตารางทิศแรงจุด D: ทุก Combo ดึงถอน · N_ua = แรงดึงที่ส่งหน้า Anchor');
 ok(errors.length===0,'ไม่มี JS error'+(errors.length?': '+errors.slice(0,3).join(' | '):''));
 console.log(fails?`\n${fails} FAIL`:'\nALL PASS'); process.exit(fails?1:0);
})();
