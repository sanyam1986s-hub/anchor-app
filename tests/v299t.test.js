// v2.9.9 ⑳ Traceability: ผลวิเคราะห์ (an.res) → ค่าที่ใช้ออกแบบ (ชิ้นส่วน / แผ่นยึด / รอยเชื่อม / Anchor / Bolt / หน้า ACI 17) — T1–T6 · ASD89 + LRFD · ท่อดับเพลิง NFPA
const {load}=require(__dirname+'/harness2.js');
const {w,errors}=load(process.argv[2],'https://app.test/index.html'); const d=w.document;
let fails=0; const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m); if(!c) fails++;};
const sleep=ms=>new Promise(r=>setTimeout(r,ms)); const $=id=>d.getElementById(id);
const ev=(el,t)=>el.dispatchEvent(new w.Event(t,{bubbles:true}));
const eq=(a,b,t)=>Math.abs(a-b)<=(t||1e-6)*Math.max(1,Math.abs(a),Math.abs(b));
const TBL=[]; const row=(...a)=>TBL.push(a.join(' | '));
(async()=>{
 await sleep(800); const U=w.SupportUI, SE=w.SupportEngine; w.showAppTab('support'); await sleep(250);
 const setMeth=async m=>{ const s=$('sp_method'); s.value=m; ev(s,'change'); await sleep(350); };
 for(const meth of ['ASD89','LRFD']){
  await setMeth(meth);
  for(const t of ['T1','T2','T3','T4','T5','T6']){
   d.querySelector('.sp-tpl[data-tpl="'+t+'"]').click(); await sleep(350);
   const L=U._st.last, cfg=L.cfg, an=L.an, US=U.US(cfg), UB=U.UB(cfg), PD=U.PD(cfg), asd=SE.methodOf(cfg.method)!=='LRFD';
   const usN=US.map(c=>c.name), ubN=UB.map(c=>c.name), pdN=PD.map(c=>c.name);
   /* ชุดแรงถูกชุด */
   ok(US.length&&UB.length&&PD.length&&(asd?US.every(c=>!c.ult):US.every(c=>c.ult))&&UB.every(c=>c.ult)&&(asd?pdN.join()===usN.join():pdN.join()===ubN.join()),
     `${meth} ${t}: ชุดแรง — โครงเหล็ก ${asd?'ชุดใช้งาน':'ชุดประลัย'} [${usN.join(', ')}] · Anchor ชุดประลัย [${ubN.join(', ')}] · แผ่น/รอยเชื่อม = ${asd?'ชุดโครงเหล็ก':'ชุด Anchor'}`);
   /* ชิ้นส่วน: F = จากผลวิเคราะห์ของชุดที่ควบคุม · ชุดที่ควบคุม = ratio สูงสุดจริง · แรงดึง/อัดไม่สลับ */
   let mOk=true, why='';
   L.mcs.forEach(({m,chk})=>{
     const c=US.find(x=>x.name===chk.combo); if(!c){ mOk=false; why+=m.id+' ชุดไม่อยู่ใน US; '; return; }
     const r=an.res[c.id].members[m.id], F=chk.F;
     if(!(eq(F.Nt,Math.max(0,r.Nmax))&&eq(F.Nc,Math.max(0,-r.Nmin))&&eq(F.M,Math.abs(r.Mmax))&&eq(F.V,Math.abs(r.Vmax))&&F.Nt>=0&&F.Nc>=0)){ mOk=false; why+=m.id+' F ไม่ตรง; '; }
     const tmax=Math.max(m.sec.tf||0,m.sec.tw||0,m.sec.t||0), matT=Object.assign({},cfg.mat,{Fy:SE.fyAt(cfg.matKey,tmax)});
     let best=0, bc=''; US.forEach(cc=>{ const rr=an.res[cc.id].members[m.id]; const FF={Nt:Math.max(0,rr.Nmax),Nc:Math.max(0,-rr.Nmin),M:Math.abs(rr.Mmax),V:Math.abs(rr.Vmax),L:rr.L};
       const q=SE.memberDesign(cfg.method,m.sec,matT,FF,{kind:m.kind,K:cfg.K,kLb:m.group==='arm'?cfg.kLb:1,Cb:cfg.Cb}); if(q.ratio>best){ best=q.ratio; bc=cc.name; } });
     if(!eq(best,chk.ratio,1e-9)){ mOk=false; why+=m.id+' ratio '+chk.ratio+' ≠ max '+best+'; '; }
     const Nsig=Math.abs(r.Nmax)>=Math.abs(r.Nmin)?r.Nmax:r.Nmin;
     if(meth==='ASD89') row(t,'ชิ้นส่วน '+m.id,`N ${Nsig.toFixed(0)} kg (${Nsig>=0?'ดึง':'อัด'}) · M ${(r.Mmax/100).toFixed(1)} kg-m · V ${r.Vmax.toFixed(0)} kg`,`Nt ${F.Nt.toFixed(0)} · Nc ${F.Nc.toFixed(0)} · |M| ${(F.M/100).toFixed(1)} · |V| ${F.V.toFixed(0)}`,chk.combo,'ratio '+chk.ratio.toFixed(3));
   });
   ok(mOk,`${meth} ${t}: ชิ้นส่วน ${L.mcs.length} ตัว — Nt = max(0,N_max), Nc = max(0,−N_min), M = |M_max|, V = |V_max| จากชุดที่ควบคุม · ชุดที่ควบคุม = ratio สูงสุดจริงทุกชุด ${why}`);
   /* แผ่นยึด / รอยเชื่อม / Anchor */
   let pOk=true, pw='';
   L.pcs.forEach((p,i)=>{
     if(p.merged) return;
     const c=PD.find(x=>x.name===p.w.combo.name), R=an.res[c.id].reactions[p.node], pf=SE.plateForces(p.face,R);
     const P0=p.face==='wall'?R.Rx:R.Ry, V0=Math.abs(p.face==='wall'?R.Ry:R.Rx);
     if(!(eq(p.w.pf.P,P0)&&eq(p.w.pf.M,Math.abs(R.Mz||0))&&eq(p.w.pf.V,V0)&&eq(pf.P,p.w.pf.P))){ pOk=false; pw+=p.node+' pf; '; }
     if(pf.tensionSide!==((R.Mz||0)>=0?'top':'bottom')&&p.face==='wall'){ pOk=false; pw+=p.node+' tensionSide; '; }
     const n=p.pl.nPerRow; let T=0,V=0,cT='',cV='';
     UB.forEach(cc=>{ const RR=an.res[cc.id].reactions[p.node], f=SE.plateForces(p.face,RR), pc=SE.plateCheck(asd?Object.assign({},p.pl,{method:'LRFD'}):p.pl,f);
       const Ta=(isFinite(pc.Tu)&&pc.Tu>0)?pc.Tu/n:0, Va=f.V/(2*n); if(Ta>T+1e-9){T=Ta;cT=cc.name;} if(Va>V+1e-9){V=Va;cV=cc.name;} });
     if(!(eq(p.w.Tanc,T,1e-9)&&eq(p.w.Vanc,V,1e-9))){ pOk=false; pw+=p.node+` Tanc ${p.w.Tanc}≠${T} / Vanc ${p.w.Vanc}≠${V}; `; }
     if(T>0&&p.w.cT.name!==cT){ pOk=false; pw+=p.node+' ชุด T; '; }
     /* แถว Load Case ที่ส่งไปหน้า ACI 17 = ทุกชุด Anchor · N_ua = แรงดึงกลุ่มด้านดึง · V_ua = V */
     const rows=U.lcRows(i); let lOk=rows.length===UB.length;
     rows.forEach((r,k)=>{ const cc=UB[k], RR=an.res[cc.id].reactions[p.node], f=SE.plateForces(p.face,RR), pc=SE.plateCheck(asd?Object.assign({},p.pl,{method:'LRFD'}):p.pl,f);
       const N=pc.both?pc.Tall:Math.max(0,isFinite(pc.Tu)?pc.Tu:0); if(r.name.indexOf(cc.id)!==0||r.Nua!==Math.round(N)||r.Vua!==Math.round(f.V)) lOk=false; });
     if(!lOk){ pOk=false; pw+=p.node+' lcRows; '; }
     if(meth==='ASD89'||t==='T1'){ const RT=an.res[(UB.find(x=>x.name===(p.w.cT||p.w.combo).name)||UB[0]).id].reactions[p.node];
       row(t+(meth==='LRFD'?' (LRFD)':''),'แผ่น '+p.node+' ('+p.face+')',`Rx ${R.Rx.toFixed(0)} · Ry ${R.Ry.toFixed(0)} kg · Mz ${((R.Mz||0)/100).toFixed(1)} kg-m`,`P ${p.w.pf.P.toFixed(0)} (${p.w.pf.P>=0?'อัด':'ถอน'}) · M ${(p.w.pf.M/100).toFixed(1)} kg-m · V ${p.w.pf.V.toFixed(0)} → แผ่น ${p.w.pc.ratio.toFixed(3)} · เชื่อม ${p.w.wc.ratio.toFixed(3)}`,p.w.combo.name,'');
       row(t+(meth==='LRFD'?' (LRFD)':''),'Anchor '+p.node,`Rx ${RT.Rx.toFixed(0)} · Ry ${RT.Ry.toFixed(0)} · Mz ${((RT.Mz||0)/100).toFixed(1)} kg-m`,`T_u ${p.w.Tanc.toFixed(0)} kg/ดอก (${2*n} ดอก) · V_u ${p.w.Vanc.toFixed(0)} kg/ดอก`,(p.w.cT||{}).name+' / '+(p.w.cV||{}).name,'ส่ง ACI 17 '+rows.length+' ชุด'); }
   });
   ok(pOk,`${meth} ${t}: แผ่นยึด ${L.pcs.length} จุด — P/M/V = จากแรงปฏิกิริยา (ผนัง P = Rx, V = |Ry|; พื้น P = Ry, V = |Rx|) · ด้านดึงตามเครื่องหมาย Mz · T_u, V_u ต่อดอก = สูงสุดของชุด Anchor · แถวที่ส่งหน้า ACI 17 ครบทุกชุด ${pw}`);
  }
 }
 /* ทิศทางแรง: T1 คาน AB อัด → แผ่น A แรงอัด (P > 0) · ค้ำ DB ดึง → แผ่น D แรงถอน (P < 0) */
 await setMeth('LRFD'); d.querySelector('.sp-tpl[data-tpl="T1"]').click(); await sleep(350);
 { const L=U._st.last, c=L.an.combos.find(x=>x.id==='T1')||U.UB(L.cfg)[0], r=L.an.res[c.id], N=id=>r.members[id];
   const pA=L.pcs.find(p=>p.node==='A'), pD=L.pcs.find(p=>p.node==='D'), fA=SE.plateForces('wall',r.reactions.A), fD=SE.plateForces('wall',r.reactions.D);
   const mAB=L.an.model.members.find(m=>(m.i==='A'&&m.j==='B')||(m.i==='B'&&m.j==='A')), mDB=L.an.model.members.find(m=>(m.i==='D'||m.j==='D'));
   ok(pA&&pD&&N(mAB.id).Nmin<0&&fA.P>0&&N(mDB.id).Nmax>0&&fD.P<0===(N(mDB.id).Nmax>0&&(L.an.model.nodes.find(n=>n.id==='D').x<L.an.model.nodes.find(n=>n.id==='B').x)),
     `T1 ${c.name}: คาน AB N = ${N(mAB.id).Nmin.toFixed(0)} kg (อัด) → แผ่น A P = +${fA.P.toFixed(0)} (อัดผนัง) · ค้ำ ${mDB.id} N = ${N(mDB.id).Nmax.toFixed(0)} → แผ่น D P = ${fD.P.toFixed(0)} kg`); }
 /* ท่อดับเพลิง: ชุด NFPA ใช้แรงไม่คูณค่า (loadsNF) */
 d.querySelector('.sp-tpl[data-tpl="T6"]').click(); await sleep(300);
 { const s=d.querySelector('#spLoads .sp-ldt[data-k="P"]'); const fo=s&&[...s.options].find(o=>/fp|pipe/i.test(o.value));
   if(fo){ s.value=fo.value; ev(s,'change'); await sleep(400); const L=U._st.last, cfg=L.cfg, nf=L.an.combos.filter(c=>c.nf);
     let good=cfg.fp&&cfg.fp.on&&nf.length>0; nf.forEach(c=>{ const R=SE.analyze(L.an.model,SE.makeLoadCase(L.an.model,cfg.fp.loadsNF,c,cfg.sw,{mloads:cfg.mloads})); Object.keys(R.reactions).forEach(k=>{ if(!eq(R.reactions[k].Ry,L.an.res[c.id].reactions[k].Ry)) good=false; }); });
     const lr=L.an.combos.filter(c=>!c.nf&&c.ult)[0], diff=lr&&nf[0]&&!eq(L.an.res[lr.id].reactions.A.Ry,L.an.res[nf[0].id].reactions.A.Ry);
     ok(good&&diff,`T6 ท่อดับเพลิง: ชุด NFPA ${nf.map(c=>c.name).join(', ')} วิเคราะห์ด้วยแรงท่อไม่คูณค่า (loadsNF) ตรงกับคำนวณแยก · ต่างจากชุด ${lr&&lr.name}`);
     s.value='gen'; ev(s,'change'); await sleep(250); } else ok(false,'ไม่พบตัวเลือกท่อดับเพลิง'); }
 /* ป้ายชุดที่ Anchor แสดง = ชุดประลัย (ไม่ใช่ชุดใช้งาน ASD) */
 await setMeth('ASD89'); d.querySelector('.sp-tpl[data-tpl="T1"]').click(); await sleep(350);
 { const L=U._st.last, ub=U.UB(L.cfg).map(c=>c.name), box=[...d.querySelectorAll('#supportApp .sp-anc')].map(e=>e.textContent).join(' ');
   ok(L.pcs.every(p=>ub.indexOf(p.w.cT.name)>=0)&&ub.some(n=>box.indexOf(n)>=0),'ASD89: แรงต่อ Anchor แสดงพร้อมชื่อชุดประลัยที่ควบคุม ('+L.pcs.map(p=>p.w.cT.name).join(', ')+')'); }
 ok(errors.length===0,'ไม่มี JS error'+(errors.length?': '+errors[0]:''));
 console.log('\nTRACE\n'+TBL.join('\n'));
 console.log(fails?'FAILED '+fails:'ALL PASS'); process.exit(fails?1:0);
})();
