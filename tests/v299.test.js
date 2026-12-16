// v2.9.9: แรงเริ่มต้น = 0 · ค่าจุดยึดเสา/คาน คสล. ถูกต้อง (c_a จริง, ไม่ทับค่าผนังจุดอื่น) · คลิกจุดยึดในรูป 2D/3D → แก้ค่า + คำนวณใหม่ทันที
process.env.ZERO_LOADS='1';
const {load}=require(__dirname+'/harness2.js');
const {w,errors}=load(process.argv[2],'https://app.test/index.html'); const d=w.document;
let fails=0; const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m); if(!c) fails++;};
const sleep=ms=>new Promise(r=>setTimeout(r,ms)); const $=id=>d.getElementById(id);
const ev=(el,t)=>el.dispatchEvent(new w.Event(t,{bubbles:true}));
(async()=>{
 await sleep(800); const U=w.SupportUI, SE=w.SupportEngine;
 /* ① แรงเริ่มต้น = 0 ทุกแบบ · ผลไม่มี NaN */
 const lcs=[...d.querySelectorAll('#lcTable tbody tr')];
 ok(lcs.length>0&&lcs.every(tr=>+tr.querySelector('.lc-Nua').value===0&&+tr.querySelector('.lc-Vua').value===0),'Anchor: N_ua = V_ua = 0 ทุก Load Case ('+lcs.length+' แถว)');
 w.showAppTab('anchor'); await sleep(200); if(typeof w.update==='function') w.update(); await sleep(200);
 const r=w.eval('lastResult'); ok(r&&isFinite(r.ratioN)&&isFinite(r.ratioV)&&isFinite(r.ratioSum),'Anchor แรง 0 → DCR เป็นตัวเลข (N '+(r&&r.ratioN)+' · V '+(r&&r.ratioV)+')');
 const vis=root=>{ const tw=d.createTreeWalker(root,4); let t='',n; while((n=tw.nextNode())) if(!/SCRIPT|STYLE|TEXTAREA/.test(n.parentNode.nodeName)) t+=n.nodeValue+' '; return t; };
 ok(!/NaN|Infinity/.test(vis(d.body)),'Anchor หน้าผล ไม่มี NaN / Infinity');
 w.showAppTab('support'); await sleep(250); { const _b3=d.querySelector('.sp-dg[data-dg="3D"]'); if(w.SupportUI&&w.SupportUI._st&&w.SupportUI._st.diag==='3D'&&_b3){ _b3.click(); await sleep(250); } }
 for(const t of ['T1','T2','T3','T4','T5','T6']){ d.querySelector('.sp-tpl[data-tpl="'+t+'"]').click(); await sleep(300);
   const ld=[...d.querySelectorAll('#spLoads .sp-ld')]; const L=U._st.last, rs=Object.values(L.an.res);
   const fin=rs.every(x=>Object.values(x.reactions).every(q=>isFinite(q.Rx)&&isFinite(q.Ry)&&isFinite(q.Mz||0)));
   const txt=vis($('supportApp'));
   ok(ld.length>0&&ld.every(i=>+i.value===0)&&fin&&!/NaN|Infinity/.test(txt),t+': D = L = H = 0 ('+ld.length+' ช่อง) · วิเคราะห์ได้ (น้ำหนักโครงอย่างเดียว) · ไม่มี NaN'); }
 { const fx=d.querySelector('[data-sp-fixall],#spFixAll,.sp-fixall'); if(fx){ fx.click(); await sleep(400); } ok(errors.length===0,'แรง 0 + แก้ทั้งหมด/ออกแบบ ไม่เกิด JS error'); }
 /* ② ชนิดท่อดับเพลิงยังคำนวณน้ำหนักจากท่อ */
 d.querySelector('.sp-tpl[data-tpl="T6"]').click(); await sleep(300);
 { const s=d.querySelector('#spLoads .sp-ldt[data-k="P"]'); const fo=[...s.options].find(o=>/fp|pipe/i.test(o.value)); if(fo){ s.value=fo.value; ev(s,'change'); await sleep(300); const D=+d.querySelector('#spLoads .sp-ld[data-k="P"][data-c="D"]').value; ok(D>0,'ชนิด 💧 ท่อดับเพลิง → D คำนวณจากท่อ = '+D+' kg (ไม่ใช่ 0)'); s.value='gen'; ev(s,'change'); await sleep(200); } }
 /* ③ จุดยึดเสา คสล. ที่จุด A ไม่ทับระยะขอบผนังของจุด D */
 d.querySelector('.sp-tpl[data-tpl="T1"]').click(); await sleep(300); const ce0=+$('sp_cedge').value, ha0=+$('sp_ha').value;
 U.mountEdit(0,{type:'rcCol'}); await sleep(300); U.mountEdit(0,{b:20}); await sleep(200); U.mountEdit(0,{h:20}); await sleep(300);
 let L=U._st.last, pA=L.pcs[0], pD=L.pcs[1];
 const mA=SE.mountConcrete(pA.mnt,pA.face,pA.pl,{ha:L.cfg.ha,cedge:L.cfg.cedge}), mD=SE.mountConcrete(pD.mnt,pD.face,pD.pl,{ha:L.cfg.ha,cedge:L.cfg.cedge});
 ok(+$('sp_cedge').value===ce0&&+$('sp_ha').value===ha0,'ตั้งจุด A เป็นเสา 20×20 → ช่องผนัง h_a = '+ha0+' · ระยะขอบ = '+ce0+' cm คงเดิม');
 ok(mD.c===ce0&&mD.W===pD.pl.B+2*ce0,'จุด D (ผนัง) ยังใช้ระยะขอบ '+mD.c+' cm → คอนกรีต '+mD.W+' × '+mD.H+' cm (เดิมได้ 0 ผิด)');
 const an=SE.anchorLayout(pA.face,pA.pl), xm=Math.max(...an.map(a=>Math.abs(a.x))), ca=SE.mountCa(mA,pA.face,pA.pl);
 ok(mA.ha===20&&mA.W===20&&Math.abs(mA.c-(20-pA.pl.B)/2)<1e-9,'จุด A เสา: h_a = h = 20 · W = b = 20 · c = (b − B)/2 = (20 − '+pA.pl.B+')/2 = '+mA.c+' cm');
 ok(ca&&Math.abs(ca.cx-(10-xm))<1e-9&&ca.min<=ca.cx,'c_a,x (ศูนย์ Anchor → ผิวเสา) = b/2 − x_max = 10 − '+xm+' = '+ca.cx+' cm · c_a,min = '+ca.min+' cm');
 /* ส่งค่าไปหน้า Anchor ตรงกับที่แสดง */
 if(U.loadPlate) U.loadPlate(0); else if(w.AnchorPoints&&U.sendPlate) U.sendPlate(0); await sleep(300);
 const pw=+$('panelW').value, ph=+$('panelH').value, hh=+$('ha').value, bx=[...d.querySelectorAll('#coordTable tbody tr')].map(tr=>+tr.querySelector('.bx').value);
 ok(!U.loadPlate||(Math.abs(pw-mA.W)<0.05&&Math.abs(ph-mA.H)<0.05&&hh===mA.ha&&Math.abs(pw/2-Math.max(...bx.map(Math.abs))-ca.cx)<0.05),'หน้า Anchor ได้ W '+pw+' × H '+ph+' · h_a '+hh+' · ระยะขอบ Anchor = '+(pw/2-Math.max(...bx.map(Math.abs)))+' cm ตรงกับที่แสดง');
 w.showAppTab('support'); await sleep(200);
 /* ④ คลิกจุดยึดในรูป 2D → แผง 🎯 แก้ค่าได้ทันที */
 d.querySelector('.sp-dg[data-dg="M"]').click(); await sleep(150);
 const mk=$('spSvg').querySelector('[data-spm-dbl="0"]'); ok(!!mk,'รูป 2D มีพื้นที่คลิกจุดยึด A');
 mk.dispatchEvent(new w.MouseEvent('click',{bubbles:true})); await sleep(200);
 ok(w.SupportEditor.sel==='plate:A'&&w.SupportDock.cur==='in'&&!!d.querySelector('#spAssign .sp-mte'),'คลิกเสา/คอนกรีตใน 2D → เลือกจุด A + แผง 🎯 มีช่องจุดยึด');
 const bI=d.querySelector('#spAssign [data-mte="b"]'); bI.value='30'; ev(bI,'change'); await sleep(400); L=U._st.last; pA=L.pcs[0];
 const mA2=SE.mountConcrete(pA.mnt,pA.face,pA.pl,{ha:L.cfg.ha,cedge:L.cfg.cedge}), ca2=SE.mountCa(mA2,pA.face,pA.pl), info=(d.querySelector('#spAssign .sp-mti')||{}).textContent||'';
 ok(pA.mnt.b===30&&mA2.W===30&&Math.abs(ca2.cx-(15-xm))<1e-9&&info.includes('30')&&info.includes(ca2.cx.toFixed(0)),'แก้ b = 30 ในแผง → คำนวณใหม่ทันที: W = 30 · c_a,x = 15 − '+xm+' = '+ca2.cx+' cm (แสดงในแผง)');
 const tI=d.querySelector('#spAssign [data-mte="type"]'); tI.value='rcWall'; ev(tI,'change'); await sleep(400);
 ok(U._st.last.pcs[0].mnt.type==='rcWall'&&!!d.querySelector('#spAssign [data-mte="t"]'),'เปลี่ยนชนิดเป็นผนังในแผง → ช่องความหนา/ระยะขอบ ขึ้นทันที');
 const fI=d.querySelector('#spAssign [data-mte="fc"]'); fI.value='280'; ev(fI,'change'); await sleep(400); ok(U._st.last.pcs[0].pl.fc===280&&(U.mountsOf(U._st.tpl)[0]||{}).fc===280,"แก้ f'c = 280 ในแผง → เก็บเป็น f'c ของจุดยึดนี้ ใช้คำนวณทันที (v2.9.12)");
 /* ⑤ คลิกคอนกรีตใน 3D → เลือกจุดยึด */
 d.querySelector('.sp-dg[data-dg="3D"]').click(); await sleep(250); w.SupportEditor.select(null); await sleep(60);
 const vw=U._viewer3&&U._viewer3();
 if(vw){ vw.onPick('mount:0',{}); await sleep(200); ok(w.SupportEditor.sel==='plate:A'&&!!d.querySelector('#spAssign .sp-mte'),'คลิกคอนกรีตใน 3D (mount:0) → เลือกจุด A + แผงแก้จุดยึด'); }
 else ok(false,'ไม่พบ viewer 3D');
 const sc=w.Support3D.buildScene(U._st.last.cfg,U._st.last.an,U._st.last.pcs); const c=d.createElement('canvas'); const v3=w.Support3D.create(c); v3.setScene(sc);
 ok(v3.polys().some(p=>p.key==='mount:0'),'3D คอนกรีตมีคีย์ mount:0 ให้คลิกเลือก');
 d.querySelector('.sp-dg[data-dg="M"]').click(); U.mountEdit(0,{type:'rcWall'}); await sleep(200);
 ok(errors.length===0,'ไม่มี JS error '+errors.slice(0,3).join(' | '));
 /* ㉑ คลิกชิ้นส่วนในรูปขณะแผงป้อนค่าเปิด → แผงไม่ปิด แต่สลับไป 🎯 พร้อมฟอร์มจุดยึด · คลิกที่ว่างในรูป → ปิด */
 { w.showAppTab('support'); await sleep(200); d.querySelector('.sp-tpl[data-tpl="T1"]').click(); await sleep(300);
   const fire=(el,t)=>{ const E=/pointer/.test(t)?(w.PointerEvent||w.MouseEvent):w.MouseEvent; el.dispatchEvent(new E(t,{bubbles:true,cancelable:true,button:0,clientX:5,clientY:5})); };
   const clk=async el=>{ fire(el,'pointerdown'); fire(el,'mousedown'); await sleep(30); fire(el,'pointerup'); fire(el,'mouseup'); fire(el,'click'); await sleep(600); };
   const on=()=>$('spInTabs').classList.contains('dock-on');
   if(w.SupportDock) w.SupportDock.open('in'); await sleep(100);
   await clk(d.querySelector('#spSvg .sp-phit'));
   ok(on()&&!!d.querySelector('#spAssign .sp-mte')&&/plate:/.test(String(w.SupportEditor.sel)),'แผงเปิดอยู่ → คลิกแผ่นยึดในรูป: แผงยังเปิด สลับเป็น 🎯 '+w.SupportEditor.sel+' พร้อมฟอร์มจุดยึด');
   const mk=d.querySelector('#spSvg [data-spm-dbl]'); if(mk){ await clk(mk); ok(on()&&!!d.querySelector('#spAssign .sp-mte'),'คลิกคอนกรีต/ชิ้นส่วนรองรับในรูป: แผงยังเปิด + ฟอร์มจุดยึด'); }
   await clk($('spSvg')); ok(!on(),'คลิกที่ว่างในรูป → แผงป้อนค่าปิด');
   const ps=String(w.PartSelect?w.PartSelect.toString():''); }
 console.log(fails?fails+' FAILED':'ALL PASS'); process.exit(fails?1:0);
})();
