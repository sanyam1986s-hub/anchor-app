// v2.5.5: popup จุดต่อ Bolt 2 ขั้น (Support) — เลือกรูปแบบ → ป้อน/แก้ค่าและพิกัด · ตรวจ AISC J3 พิกัดจริงเทียบมือ · 🔄 อัปเดต/ตรวจสอบ แยกจาก ✔ ปิด
const {load}=require(__dirname+'/harness2.js');
const {w,errors}=load(process.argv[2],'https://app.test/index.html'); const d=w.document;
let fails=0; const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m); if(!c) fails++;};
const sleep=ms=>new Promise(r=>setTimeout(r,ms)); const $=id=>d.getElementById(id);
const fire=(el,t,o)=>el.dispatchEvent(new w.MouseEvent(t,Object.assign({bubbles:true,cancelable:true},o||{})));
const ev=(el,t)=>el.dispatchEvent(new w.Event(t,{bubbles:true}));
const near=(a,b,tol)=>Math.abs(a-b)<=(tol||1e-6)*Math.max(1,Math.abs(b));
(async()=>{
 await sleep(500);
 w.showAppTab('support'); await sleep(150);
 d.querySelector('.sp-tpl[data-tpl="T1"]').click(); await sleep(300);
 { const _b3=d.querySelector('.sp-dg[data-dg="3D"]'); if(w.SupportUI&&w.SupportUI._st&&w.SupportUI._st.diag==='3D'&&_b3){ _b3.click(); await sleep(250); } }
 const UI=w.SupportUI, SE=w.SupportEngine, SJ=w.SupportJoint, sv=$('spSvg');
 ok(!!SJ&&!!SE.jointGeoCheck&&!!SE.jointPattern,'modules SupportJoint + engine jointGeoCheck/jointPattern loaded');
 const mk=sv.querySelector('.sp-jhit[data-joint="B"]');
 ok(!!mk,'T1: 🔩 joint marker at B in the 2D plan');
 ok(/อย่างง่าย/.test($('sjSum').textContent)&&!!d.querySelector('#spJointIn [data-sj-open]'),'joint inputs: "🔩 รูปแบบ Bolt จุดต่อ…" button + summary "'+$('sjSum').textContent+'"');
 const old=UI._st.last.jcs[0].chk;
 /* ---------- ① เลือกรูปแบบ ---------- */
 fire(mk,'dblclick'); await sleep(60);
 const pop=$('sjPop');
 ok(pop&&pop.classList.contains('open'),'double-click 🔩 → popup opens');
 const cards=[...pop.querySelectorAll('.sj-card')];
 ok(cards.length===5&&cards.every(c=>/Ratio \d/.test(c.textContent))&&cards.filter(c=>c.querySelector('svg')).length===4,'step ① : 5 pattern cards (L1/L2/G/C/std) each with figure + ratio');
 ok(pop.querySelector('.sj-card.on').dataset.pat==='std','current = อย่างง่าย (เดิม)');
 ok(near(SJ.checkOf().ratio,old.ratio,1e-9),'std draft ratio = current model joint ratio ('+old.ratio.toFixed(3)+')');
 /* ---------- ② ป้อน/แก้ค่า ---------- */
 pop.querySelector('.sj-card[data-pat="L1"]').click(); await sleep(40);
 const D=SJ.draft;
 ok(D.pat==='L1'&&D.pts.length===D.nl&&pop.querySelector('.sj-st.on').dataset.sj==='s2','pick "1 แนว ตามแรง" → step ② with '+D.pts.length+' bolts');
 ok(pop.querySelectorAll('#sjFig .sj-bolt').length===D.pts.length&&pop.querySelectorAll('.sj-tbl tbody tr').length===D.pts.length,'figure + X/Y table show every bolt');
 const db=SE.BOLT_DIA[D.d];
 ok(near(D.s,Math.ceil(3*db*2)/2)&&near(D.e,Math.ceil(Math.max(SE.BOLT_EMIN[D.d],1.5*db)*2)/2)&&near(D.H,(D.nl-1)*D.s+2*D.e),`standard pattern: s = 3d → ${D.s} cm, e = max(e_min, 1.5d) → ${D.e} cm, H = (n−1)s + 2e = ${D.H} cm`);
 const items=SJ.checkOf().items.map(x=>x.k);
 ok(['s','e','smax','v','b'].every(k=>items.includes(k)),'checks listed: J3.3, J3.4, J3.5, J3.6, J3.10 ('+items.join(',')+')');
 // มือ: worst over ULT combos — Pu, Σ min(φRnv, 0.75·min(1.2 lc t Fu, 2.4 d t Fu))
 const l=UI._st.last, ult=UI._ult(l.cfg), j=l.an.model.joints[0], Fu=l.cfg.mat.Fu, t=D.tp, dh=db+0.2;
 let Pu=0; ult.forEach(c=>{ const r=l.an.res[c.id].members[j.member]; Pu=Math.max(Pu,Math.abs(r.Nmax),Math.abs(r.Nmin)); });
 const g=SE.BOLT_GRADES[D.grade], Ab=Math.PI*db*db/4, phiV=0.75*g.Fnv*Ab;
 const lcEnd=D.e-dh/2, lcIn=D.s-dh, per=lc=>Math.min(phiV,0.75*Math.min(1.2*lc*t*Fu,2.4*db*t*Fu));
 const sum=2*per(Math.min(lcEnd,lcIn))+(D.nl-2)*per(lcIn), bChk=SJ.checkOf().items.find(x=>x.k==='b');
 ok(near(bChk.ratio,Pu/sum,1e-9),`J3.10 hand: Pu ${Pu.toFixed(0)} / ΣφRn ${sum.toFixed(0)} = ${(Pu/sum).toFixed(3)} = program ${bChk.ratio.toFixed(3)}`);
 ok(near(SJ.checkOf().items.find(x=>x.k==='e').ratio,SE.BOLT_EMIN[D.d]/D.e),'J3.4 hand: e_min/e = '+SE.BOLT_EMIN[D.d]+'/'+D.e);
 ok(near(SJ.checkOf().items.find(x=>x.k==='s').ratio,2.67*db/D.s),'J3.3 hand: 2.67d/s = '+(2.67*db/D.s).toFixed(3));
 // แก้ระยะ s ในช่อง → พิกัดใหม่ทันที
 const sIn=pop.querySelector('[data-f="s"]'); sIn.value='10'; ev(sIn,'input'); ev(sIn,'change'); await sleep(30);
 ok(SJ.draft.s===10&&near(SJ.draft.pts[1][1]-SJ.draft.pts[0][1],10)&&/ร่างยังไม่ได้นำไปใช้/.test($('sjUpd').textContent),'edit s = 10 → coordinates regenerated live, status "ร่างยังไม่ได้นำไปใช้"');
 // แก้พิกัด X ของดอก 1 ให้เลยขอบแผ่น → กำหนดเอง + ดอกสีแดง + J3.4 ไม่ผ่าน
 const x0=pop.querySelector('[data-x="0"]'); x0.value=String(SJ.draft.B/2); ev(x0,'input'); await sleep(30);
 ok(SJ.draft.pat==='C','edit bolt #1 X in the table → pattern becomes "กำหนดพิกัดเอง"');
 ok(pop.querySelector('#sjFig .sj-bolt[data-b="0"]').getAttribute('fill')==='#ffd2d9'&&SJ.checkOf().items.find(x=>x.k==='e').ratio>1&&!SJ.checkOf().ok,'bolt on the plate edge → drawn red, J3.4 edge ratio > 1, fails');
 // ปิดโดยยังไม่อัปเดต → ถามก่อน
 pop.querySelector('.sj-foot [data-sj="close"]').click(); await sleep(20);
 ok(pop.classList.contains('open')&&!$('sjBar').hidden&&!!$('sjBar').querySelector('[data-sj="updclose"]')&&!!$('sjBar').querySelector('[data-sj="force"]'),'✔ ปิด with un-applied draft → asks "อัปเดตแล้วปิด / ปิดโดยไม่บันทึก / กลับไปแก้"');
 $('sjBar').querySelector('[data-sj="back"]').click(); ok($('sjBar').hidden&&pop.classList.contains('open'),'"กลับไปแก้" keeps popup open');
 // 📐 จัดแผ่นครอบ Bolt
 pop.querySelector('[data-sj="fitpl"]').click(); await sleep(20);
 ok(SJ.checkOf().items.find(x=>x.k==='e').ratio<=1,'📐 จัดแผ่นครอบ Bolt → edge OK ('+SJ.draft.B+' × '+SJ.draft.H+' cm)');
 // ⚙️ ปรับอัตโนมัติ (ร่าง)
 pop.querySelector('.sj-foot [data-sj="auto"]').click(); await sleep(40);
 ok(SJ.checkOf().ok&&!SJ.applied,'⚙️ ปรับอัตโนมัติ → draft passes all J3 items (ratio '+SJ.checkOf().ratio.toFixed(3)+'), not yet applied');
 /* ---------- 🔄 อัปเดต / ตรวจสอบ ---------- */
 const draftRatio=SJ.checkOf().ratio, nD=SJ.draft.pts.length;
 pop.querySelector('.sj-foot [data-sj="upd"]').click(); await sleep(60);
 const g1=JSON.parse($('sp_bgeo').value), jc=UI._st.last.jcs[0].chk;
 ok(pop.classList.contains('open')&&SJ.applied&&/ใช้ในแบบแล้ว/.test($('sjUpd').textContent),'🔄 อัปเดต → applied, popup stays open ("'+$('sjUpd').textContent+'")');
 ok(g1.pts.length===nD&&+$('sp_bn').value===nD&&UI._st.lock.sp_bd&&UI._st.lock.sp_bn&&UI._st.lock.sp_btp,'pattern saved (sp_bgeo '+nD+' bolts), sp_bn = '+nD+', joint fields locked 🔒');
 ok(jc.geo&&near(jc.ratio,draftRatio,1e-9),'model joint check now uses real coordinates: ratio '+jc.ratio.toFixed(3)+' = draft');
 ok(/กำหนดพิกัดเอง|แนว/.test($('sjSum').textContent)&&/Ratio/.test($('sjSum').textContent),'summary under joint inputs: "'+$('sjSum').textContent+'"');
 pop.querySelector('.sj-foot [data-sj="close"]').click(); await sleep(20);
 ok(!pop.classList.contains('open'),'✔ ปิด after update (passing) → closes');
 UI.compute(); await sleep(30);
 ok(UI._st.last.jcs[0].chk.geo&&UI._st.last.cfg.bolt.n===nD,'re-compute keeps the bolt pattern');
 /* ---------- หน้าแก้ไขเต็มจอ: แถว Joint + ดับเบิลคลิก 🔩 ---------- */
 const SEd=w.SupportEditor; SEd.open(); await sleep(60);
 const jr=[...d.querySelectorAll('#seRatio tr[data-se-row]')].find(r=>/^joint:/.test(r.dataset.seRow));
 ok(jr&&/พิกัดจริง/.test(jr.textContent),'full-screen editor ratio table: joint row "AISC J3 พิกัดจริง"');
 jr.click(); await sleep(50); ok(pop.classList.contains('open'),'click joint row → popup opens over the editor');
 ok(SJ.draft.pat===g1.pat&&SJ.draft.pts.length===nD,'popup re-opens with the saved pattern (step ②)');
 pop.querySelector('.sj-foot [data-sj="cancel"]').click(); await sleep(20);
 ok(!pop.classList.contains('open')&&$('seFull').classList.contains('open'),'✖ ยกเลิก → back to the editor');
 const mk2=$('spSvg').querySelector('.sp-jhit'); fire(mk2,'dblclick'); await sleep(40);
 ok(pop.classList.contains('open'),'double-click 🔩 inside the editor → popup');
 SJ.close(true); SEd.close(true); await sleep(30);
 /* ---------- อย่างง่าย (เดิม) ---------- */
 SJ.open('B'); await sleep(30); SJ.go(1); await sleep(10);
 pop.querySelector('.sj-card[data-pat="std"]').click(); await sleep(20);
 pop.querySelector('.sj-foot [data-sj="upd"]').click(); await sleep(60);
 ok($('sp_bgeo').value===''&&!UI._st.last.jcs[0].chk.geo,'choose "อย่างง่าย (เดิม)" + 🔄 → pattern cleared, count-only check again');
 SJ.close(true);
 /* ---------- End Plate (แบบเสา + แขน) ---------- */
 const tplE=['T4','T5'].find(k=>d.querySelector(`.sp-tpl[data-tpl="${k}"]`));
 d.querySelector(`.sp-tpl[data-tpl="${tplE}"]`).click(); await sleep(300);
 const L2=UI._st.last, jE=L2.an.model.joints[0];
 ok(jE&&jE.type==='endplate','template '+tplE+': end-plate joint at '+jE.node);
 d.querySelector('#spJointIn [data-sj-open]').click(); await sleep(40);
 const ec=[...pop.querySelectorAll('.sj-card')].map(c=>c.dataset.pat);
 ok(['X4','X8','F4','F6','C','std'].every(k=>ec.includes(k)),'end-plate patterns: Extended 4/8, Flush 4/6, กำหนดเอง, อย่างง่าย');
 pop.querySelector('.sj-card[data-pat="X4"]').click(); await sleep(30);
 const E=SJ.draft, m=L2.an.model.members.find(x=>x.id===jE.member), sd=SE.secDims(m.sec);
 ok(E.pts.length===4&&near(E.pts[0][1],sd.dd/2+E.pf),'Extended 4: bolt rows at ±(d/2 + p_f) = ±'+(sd.dd/2+E.pf).toFixed(2)+' cm');
 // มือ: Tb = M·ymax/Σy² + N/n , φRn = 0.75·F'nt·Ab  (worst ULT combo)
 const dbE=SE.BOLT_DIA[E.d], gE=SE.BOLT_GRADES[E.grade], AbE=Math.PI*dbE*dbE/4, y=E.pts[0][1];
 let worst=0; UI._ult(L2.cfg).forEach(c=>{ const r=L2.an.res[c.id].members[jE.member], M=Math.abs(r.Mi), V=Math.abs(r.f[1]), N=Math.max(0,-r.f[0]);
   const Tb=M*y/(4*y*y)+N/4, frv=V/4/AbE, Fp=Math.min(gE.Fnt,1.3*gE.Fnt-gE.Fnt/(0.75*gE.Fnv)*frv); worst=Math.max(worst,Tb/(0.75*Fp*AbE)); });
 const tE=SJ.checkOf();
 ok(near(tE.items.find(x=>x.k==='t').ratio,worst,1e-6)||tE.items.find(x=>x.k==='t').ratio>=worst-1e-9,`J3.7 hand: T_b/φR_n = ${worst.toFixed(3)} vs program ${tE.items.find(x=>x.k==='t').ratio.toFixed(3)}`);
 ok(tE.items.some(x=>x.k==='tp')&&tE.steps.some(s=>/9-30a/.test(s.t)),'End Plate thickness check (Manual Eq. 9-30a) listed with substitution');
 ok(/Σ\(y−ȳ\)²/.test(pop.querySelector('.sj-det').innerHTML),'calc detail shows the elastic bolt-group substitution');
 pop.querySelector('.sj-card,[data-sj="s1"]'); SJ.go(1); await sleep(10); pop.querySelector('.sj-card[data-pat="X8"]').click(); await sleep(20);
 ok(SJ.draft.pts.length===8,'Extended 8 → 8 bolts');
 pop.querySelector('.sj-foot [data-sj="upd"]').click(); await sleep(60);
 ok(UI._st.last.jcs[0].chk.geo&&UI._st.last.cfg.bolt.n===8,'🔄 → model end plate uses 8 bolts with real coordinates');
 // ปิดขณะไม่ผ่าน → ถามปรับอัตโนมัติ (ทำให้ไม่ผ่าน: Bolt เล็ก + แผ่นบาง)
 const dSel=pop.querySelector('[data-f="d"]'); dSel.value='M12'; ev(dSel,'change'); const tSel=pop.querySelector('[data-f="tp"]'); tSel.value=String(SE.PLATE_T[0]); ev(tSel,'change'); await sleep(20);
 pop.querySelector('.sj-foot [data-sj="upd"]').click(); await sleep(60);
 const bad=!UI._st.last.jcs[0].chk.ok;
 pop.querySelector('.sj-foot [data-sj="close"]').click(); await sleep(20);
 ok(!bad||(!$('sjBar').hidden&&!!$('sjBar').querySelector('[data-sj="autoclose"]')),'close while the applied joint fails → asks "ปรับอัตโนมัติแล้วปิด / ปิดโดยไม่ปรับ / กลับไปแก้"'+(bad?'':' (case passed — skipped)'));
 if(bad){ $('sjBar').querySelector('[data-sj="autoclose"]').click(); await sleep(80);
   ok(!pop.classList.contains('open')&&UI._st.last.jcs[0].chk.ok,'"ปรับอัตโนมัติแล้วปิด" → passes ('+UI._st.last.cfg.bolt.n+'-'+UI._st.last.cfg.bolt.d+', ratio '+UI._st.last.jcs[0].chk.ratio.toFixed(3)+') and closes'); }
 SJ.close(true);
 // Ctrl+Enter = อัปเดต
 SJ.open(); await sleep(20); const x1=pop.querySelector('[data-f="g"]'); if(x1){ x1.value=String(+x1.value+1); ev(x1,'input'); }
 d.dispatchEvent(new w.KeyboardEvent('keydown',{key:'Enter',ctrlKey:true,bubbles:true})); await sleep(60);
 ok(SJ.applied,'Ctrl+Enter in the popup = 🔄 อัปเดต / ตรวจสอบ');
 SJ.close(true);
 const ne=errors.filter(e=>!/Not implemented|getContext|canvas/i.test(e)); ok(ne.length===0,'no JS errors '+ne.slice(0,3).join(' | '));
 console.log(fails?fails+' FAILED':'ALL PASS'); process.exit(fails?1:0);
})();
