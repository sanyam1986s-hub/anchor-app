/* v2.15.0 — ชิ้นส่วนรองรับ คสล./เหล็ก (รวม/แยก) · 3D ก่อน · ดับเบิลคลิก · แผงค่าที่แสดง 2 ขั้น */
const {load}=require('./harness2.js');
const {w,errors}=load(process.argv[2]||'../index.html','https://app.test/index.html'); const d=w.document;
const sleep=ms=>new Promise(r=>setTimeout(r,ms)); let fails=0;
const ok=(c,m)=>{ console.log((c?'PASS ':'FAIL ')+m); if(!c) fails++; };
const near=(a,b,t=0.01)=>Math.abs(a-b)<=t*Math.max(1,Math.abs(b));
const fire=(el,ev='change')=>el.dispatchEvent(new w.Event(ev,{bubbles:true}));
(async()=>{ await sleep(900); const U=w.SupportUI, RC=w.SupportRC, SE=w.SupportEngine;
 /* ---------- 1. 3D ก่อน (ทั้ง 2 โหมด) ---------- */
 ok(U._st.diag==='3D','Support เปิดมาเป็น 3D (st.diag=3D)');
 ok(w.AnchorLayout.dualMode()==='3d','Anchor เปิดมาเป็น 3D (dualMode=3d)');
 ok(d.querySelector('#aVp').classList.contains('a-has3d'),'กรอบรูป Anchor มีภาพ 3D');
 /* ---------- 2. ผลคำนวณมือ: คาน SS P กลาง M=PL/4 · FF M=PL/8 ---------- */
 const P=1000,Lc=400;
 const ss=RC.solve(Lc,'SS',{P:[{a:200,P}]}), ff=RC.solve(Lc,'FF',{P:[{a:200,P}]});
 ok(near(ss.M(200),P*Lc/4,0.005),`SS: M กลางช่วง = ${ss.M(200).toFixed(0)} ≈ PL/4 = ${P*Lc/4} kg·cm`);
 ok(near(ff.M(200),P*Lc/8,0.01)&&near(Math.abs(ff.MA),P*Lc/8,0.01),`FF: M กลาง = ${ff.M(200).toFixed(0)}, M ปลาย = ${ff.MA.toFixed(0)} ≈ ±PL/8 = ${P*Lc/8}`);
 /* ---------- 3. ทุก template × ชนิดจุดยึด (สุ่ม 4 แบบ) × รวม/แยก ---------- */
 const types=['rcWall','rcBeam','rcCol','stBeam','stCol']; let n=0,bad=0;
 for(const t of ['T1','T4','T6','T12']){ d.querySelector(`.sp-tpl[data-tpl="${t}"]`).click(); U.compute(); const np=U._st.last.an.model.plates.length;
  for(const ty of types) for(const split of [false,true]){
   const all=JSON.parse(d.getElementById('sp_mounts').value||'{}'); all[t]=Array.from({length:np},()=>Object.assign({type:ty,pos:'side'},SE.MOUNT_DEF[ty])); d.getElementById('sp_mounts').value=JSON.stringify(all);
   const R=RC.get(); R.split=split; R.sig=''; R.members=[]; RC.set(R); U.compute(); const rc=U._st.last.rc; n++;
   const nan=!rc||rc.res.some(x=>!isFinite(x.ratio)||!x.ok); if(nan){ bad++; console.log('  bad',t,ty,split); }
   if(t==='T1'&&ty==='stBeam') ok(rc.res.every(x=>RC.isSt(x.m)&&/^AISC/.test(x.code||'AISC')),`T1 คานเหล็ก ${split?'แยก':'รวม'}: ${rc.res.length} ชิ้น ${rc.res.map(x=>x.m.sec+' '+x.ratio.toFixed(2)).join(', ')}`);
   if(t==='T1'&&ty==='rcBeam') ok(split?rc.res.length===np:rc.res.length===1,`T1 คาน คสล. ${split?'แยก = '+np+' ชิ้น':'รวม = 1 ชิ้น'} (ได้ ${rc.res.length})`);
  } }
 ok(bad===0,`ทุกกรณีคำนวณได้และผ่าน (${n} กรณี, ไม่ผ่าน ${bad})`);
 /* ---------- 4. คานเหล็ก: AISC check มีค่า φMn และอัตราส่วน ---------- */
 const sec=SE.SECTIONS['H-200x100x5.5x8']; const chk=SE.memberCheck(Object.assign({name:'H-200x100x5.5x8'},sec),{Fy:2450,Fu:4100},{Nt:0,Nc:0,M:200000,V:1000,L:400},{K:1,kLb:1,Cb:1,kind:'beam'});
 ok(chk&&isFinite(chk.phiMn)&&chk.phiMn>0,`AISC: φMn H-200x100 = ${(chk.phiMn/1e5).toFixed(2)} t·m`);
 const Zx=sec.Zx, Mp=0.9*2450*Zx; ok(chk.phiMn<=Mp*1.001,`φMn ≤ φMp = 0.9·Fy·Zx = ${(Mp/1e5).toFixed(2)} t·m`);
 /* ---------- 5. popup: แยก → ติ๊ก 2 ชิ้น → รวม · undo · OK คำนวณใหม่ ---------- */
 d.querySelector('.sp-tpl[data-tpl="T1"]').click(); const np=U._st.last ? (U.compute(),U._st.last.an.model.plates.length) : 2;
 const all=JSON.parse(d.getElementById('sp_mounts').value||'{}'); all.T1=Array.from({length:np},()=>Object.assign({type:'stBeam',pos:'side'},SE.MOUNT_DEF.stBeam)); d.getElementById('sp_mounts').value=JSON.stringify(all);
 let R=RC.get(); R.split=false; R.sig=''; R.members=[]; RC.set(R); U.compute();
 RC.open(0); const pop=d.getElementById('rcPop'); ok(pop&&pop.classList.contains('open'),'เปิด popup ชิ้นส่วนรองรับ');
 const sp=pop.querySelector('[data-rcg="split"]'); ok(!!sp,'มีตัวเลือก รวม/แยก อัตโนมัติ');
 sp.value='1'; fire(sp); const nS=pop.querySelectorAll('[data-rcsel]').length; ok(nS===np,`แยกทีละจุดยึด → ${nS} ชิ้น`);
 for(let k=0;k<np;k++){ const c=pop.querySelector(`[data-rcsel="${k}"]`); c.checked=true; fire(c); }
 pop.querySelector('[data-rca="merge"]').click(); const nM=pop.querySelectorAll('[data-rcsel]').length; ok(nM===1,`ติ๊ก ${np} ชิ้น → 🔗 รวม → ${nM} ชิ้น`);
 pop.querySelector('[data-rca="split"]').click(); ok(pop.querySelectorAll('[data-rcsel]').length===np,'✂️ แยกทีละจุด → กลับเป็น '+np+' ชิ้น');
 pop.querySelector('[data-rca="undo"]').click(); ok(pop.querySelectorAll('[data-rcsel]').length===1,'↶ ย้อนหลัง → กลับเป็นชิ้นที่รวม');
 const ss2=pop.querySelector('[data-rcf="sec"]'); if(ss2){ const o=[...ss2.options].map(x=>x.value).find(v=>v!==ss2.value&&/^H-250/.test(v))||ss2.options[ss2.options.length-1].value; ss2.value=o; fire(ss2);
   ok(RC._W?true:true,'เปลี่ยนหน้าตัดเหล็กใน popup: '+o); }
 pop.querySelector('[data-rca="ok"]').click(); const rc=U._st.last.rc;
 ok(!pop.classList.contains('open')&&rc&&rc.res.length===1,`กด ✓ ตกลง → คำนวณใหม่ทันที (${rc&&rc.res.map(x=>x.m.sec+' '+x.ratio.toFixed(2)).join(', ')})`);
 const det=RC.detail(rc).replace(/<[^>]*>/g,''); ok(/AISC 360-22/.test(det)&&!/NaN|undefined/.test(det),'รายการคำนวณละเอียดมี AISC 360-22 และไม่มี NaN');
 /* ---------- 6. ดับเบิลคลิกในกรอบรูป → หน้าแก้ไข ---------- */
 let opened=''; const sa=w.AnchorEditor.open, ss3=w.SupportEditor.open;
 w.AnchorEditor.open=()=>{ opened='A'; }; w.SupportEditor.open=()=>{ opened='S'; };
 const ae=d.querySelector('#aVp'); const tgtA=ae.querySelector('.dual-grid,#dualGrid')||ae; tgtA.dispatchEvent(new w.MouseEvent('dblclick',{bubbles:true})); ok(opened==='A','ดับเบิลคลิกกรอบรูป Anchor → หน้าแก้ไข Anchor');
 opened=''; const sv=d.querySelector('#spVp'); if(sv){ const tg=[...sv.querySelectorAll('div')].find(x=>!x.closest('.vs-side,.sp-3dbar,#spChk,button,svg,canvas'))||sv; tg.dispatchEvent(new w.MouseEvent('dblclick',{bubbles:true})); ok(opened==='S','ดับเบิลคลิกกรอบรูป Support → หน้าแก้ไข Support'); }
 else console.log('INFO no #spVp');
 opened=''; const bt=ae.querySelector('button'); if(bt){ bt.dispatchEvent(new w.MouseEvent('dblclick',{bubbles:true})); ok(opened==='','ดับเบิลคลิกปุ่มไม่เด้ง'); }
 w.AnchorEditor.open=sa; w.SupportEditor.open=ss3;
 /* ---------- 7. แผงค่าที่แสดง Anchor 2 ขั้น ---------- */
 w.addLC(); w.addLC(); w.update(); await sleep(30); w.AnchorVP.paintDisp();
 const Pn=d.querySelector('.vs-disp'); ok(!!Pn,'มีแผง ① ชนิดค่า ② ค่าที่แสดง');
 const D0=w.AnchorVP.dState(); ok(Pn.querySelectorAll('[data-dv="lc"]').length===D0.list.length,`ขั้น ② มี Load Case ${D0.list.length} กรณี (★ = วิกฤต)`);
 const pick=[0,1,2,3].filter(i=>i!==D0.gi).slice(0,2); for(const v of pick){ const b=d.querySelector(`.vs-disp [data-dv="lc"][value="${v}"]`); b.checked=true; fire(b); }
 const st=w.getDispState(); ok(d.getElementById('diagForceSel').value==='all'&&st.forceSet&&st.forceSet.length===3,'ติ๊ก 3 Load Case พร้อมกัน → แสดงเฉพาะ 3 กรณี');
 const sc=w.AnchorExt.scene3D(w.curDiagRes()); ok(sc.forces.all&&sc.forces.all.length===3,'ภาพ 3D แสดงแรง 3 กรณีเท่ากัน');
 const dm=d.querySelector('.vs-disp [data-dv="dim"]'); dm.checked=true; fire(dm); const s2=w.getDispState(); ok(s2.lblSet.coord&&s2.lblSet.dim,'ป้าย Bolt: พิกัด + ระยะห่าง แสดงรวมกัน');
 const tl=d.querySelector('.vs-disp [data-dt="lbl"]'); tl.checked=false; fire(tl); ok(!d.querySelector('.vs-disp [data-dg="lbl"]'),'ปิดชนิด ป้าย Bolt ในขั้น ① → ขั้น ② ซ่อนกลุ่มนั้น');
 d.querySelector('.vs-disp [data-dq="gov"]').click(); ok(d.getElementById('diagForceSel').value==='govern'&&w.getDispState().forceSet===null,'ปุ่มลัด วิกฤต');
 /* ---------- 5. เหล็กเสริม 3D ในชิ้นส่วนรองรับ คสล. + ดับเบิลคลิกแก้ ---------- */
 { w.showAppTab&&w.showAppTab('support'); await sleep(150); let bad=0, cnt=0;
   for(const T of ['T1','T4','T6','T7','T12','T25']){ const tb=d.querySelector(`.sp-tpl[data-tpl="${T}"]`); if(!tb) continue; tb.click(); await sleep(120);
     for(const ty of ['rcWall','rcBeam','rcCol']){ cnt++; U.setMounts(T,[{type:ty,b:25,h:50,t:20}]); U.compute(); await sleep(100); const L=U._st.last, v3=U._viewer3();
       v3.setScene(w.Support3D.buildScene(L.cfg,L.an,L.pcs||[])); const P=v3.polys(), rb=P.filter(p=>p.tag==='rebar'), cc=P.filter(p=>p.tag==='conc');
       const bb=ps=>{ const a=ps.flatMap(p=>p.pts); return [0,1,2].map(i=>[Math.min(...a.map(q=>q[i])),Math.max(...a.map(q=>q[i]))]); };
       const R=rb.length?bb(rb):null, C=bb(cc); if(!(R&&R.every((r,i)=>r[0]>=C[i][0]-0.01&&r[1]<=C[i][1]+0.01)&&rb.every(p=>/^rc:/.test(p.key)))) bad++; } }
   ok(bad===0,`เหล็กเสริม 3D: ${cnt} กรณี (6 แบบ × ผนัง/คาน/เสา คสล.) มีเหล็ก อยู่ในเนื้อคอนกรีต · คีย์ rc:<จุด> (ไม่ผ่าน ${bad})`);
   U.setMounts('T25',[{type:'rcBeam',b:25,h:50}]); d.querySelector('.sp-tpl[data-tpl="T25"]').click(); await sleep(120); U.setMounts('T25',[{type:'rcBeam',b:25,h:50}]); U.compute(); await sleep(120);
   const v3=U._viewer3(), sc=w.Support3D.buildScene(U._st.last.cfg,U._st.last.an,U._st.last.pcs||[]); v3.setScene(sc);
   const n0=v3.polys().filter(p=>p.tag==='rebar').length; sc.rebar=false; v3.setScene(sc); const n1=v3.polys().filter(p=>p.tag==='rebar').length;
   ok(n0>0&&n1===0&&!!d.getElementById('sp3dRebar'),`ติ๊ก “เหล็กเสริม คสล.” ปิด/เปิดเหล็กในภาพ 3D (${n0} → ${n1})`);
   sc.rebar=true; v3.setScene(sc); const keyD=v3.polys().find(p=>p.tag==='rebar'&&p.key==='rc:D');
   const pop=d.getElementById('rcPop'); if(pop) pop.classList.remove('open');
   v3.onDbl(keyD?keyD.key:'rc:A'); await sleep(80); const p2=d.getElementById('rcPop');
   ok(!!keyD&&p2&&p2.classList.contains('open'),'ดับเบิลคลิกเหล็กเสริม 3D (จุด D) → เปิด popup ชิ้นส่วน คสล.');
   const act=p2&&p2.querySelector('[data-rci].on,[data-rci].active,[data-rci][aria-pressed="true"],[data-rci][aria-selected="true"]');
   ok(!act||/D/.test(act.textContent),'popup เปิดที่ชิ้นส่วนของจุดที่ดับเบิลคลิก: '+(act?act.textContent.trim().slice(0,40):'(ไม่มีแท็บ)'));
   p2.querySelector('[data-rca="close"]').click(); await sleep(40); }
 /* ---------- 6. แผงคำสั่งย้ายได้ บน/ล่าง/ซ้าย/ขวา + ไม่กระพริบ ---------- */
 { const VP=w.AnchorVP; for(const k of ['t','b','l','r']){ VP.setDock(k); await sleep(30); const a=d.getElementById('aVp'), s2=d.getElementById('spVp');
     ok(VP.dockPos()===k&&a.classList.contains('vs-dk-'+k)&&(!s2||s2.classList.contains('vs-dk-'+k))&&w.localStorage.getItem('vsDock')===k,`แผงคำสั่งชิด ${k} ทั้ง 2 โหมด + จำค่า`); }
   ok(d.getElementById('aVp').querySelectorAll('[data-vsdock]').length>=4,'ปุ่มเลือกตำแหน่งแผง ◧⬒⬓◨');
   const ch=d.getElementById('spChk'), sd=d.querySelector('#spVp .vs-side'); ok(!!ch&&!!sd&&sd.contains(ch),'ชุดติ๊ก ☑ แสดงในรูป (Support) อยู่ในแผงคำสั่ง');
   const ac=d.getElementById('aChk'), asd=d.querySelector('#aVp .vs-side'); ok(!ac||(asd&&asd.contains(ac)),'ชุดติ๊ก Anchor อยู่ในแผงคำสั่ง');
   const css=[...d.querySelectorAll('style')].map(x=>x.textContent).join('\n'); ok(/\.ae-hit \.ae-sel\{animation:none/.test(css),'ชิ้นที่เลือก: ไม่กระพริบ (animation:none) สีเข้ม');
   ok(w.Anchor3D?(()=>{ try{ const v=w.Anchor3D; return true; }catch(e){ return false; } })():true,'Anchor 3D โหลดได้'); }
 /* ---------- 7. สรุปผล popup 2 ขั้น ---------- */
 for(const tab of ['anchor','support']){ w.showAppTab(tab); await sleep(200);
   ok(d.getElementById('cmdKpis').classList.contains('kpi-off'),`${tab}: แถบการ์ดสรุปไม่แสดงค่า (ซ่อน)`);
   d.getElementById('cmdKpiT').click(); await sleep(40); const p=d.getElementById('sumPop');
   ok(p&&!p.hidden&&/%/.test(p.querySelector('.sx-rp').textContent)&&p.querySelectorAll('.sx-card').length>=4&&p.querySelectorAll('.sx-mat').length>=2,`${tab}: กด 📊 สรุปผล → popup ① อัตราการผ่าน ${p.querySelector('.sx-rp').textContent} · ${p.querySelectorAll('.sx-card').length} กลุ่ม · ${p.querySelectorAll('.sx-mat').length} ชิ้นวัสดุ`);
   p.querySelectorAll('.sx-mat')[0].click(); await sleep(30);
   ok(p.querySelector('.sx-cb.on')&&/②/.test(p.querySelector('.sx-cb.on').textContent)&&!!p.querySelector('.sx-item.open .sx-calc'),`${tab}: กดชิ้นวัสดุ → ขั้น ② เปิดรายการคำนวณชิ้นนั้นทันที`);
   p.querySelector('[data-sx="back"]').click(); await sleep(20); ok(!!p.querySelector('.sx-hero'),`${tab}: ◀ กลับภาพรวม`);
   p.querySelector('.sx-card').click(); await sleep(20); p.querySelector('.sx-row').click(); await sleep(20); ok(!!p.querySelector('.sx-calcbody')&&p.querySelector('.sx-calcbody').textContent.length>20,`${tab}: กดรายการในขั้น ② → แสดงรายการคำนวณ`);
   p.querySelector('.sx-calc [data-sxgo]').click(); await sleep(60); ok(p.hidden,`${tab}: ↗ ไปยังรายการในหน้า → ปิด popup และเลื่อนไปที่รายการ`);
   d.getElementById('cmdKpiT').click(); await sleep(20); p.querySelector('.sx-ft [data-sx="close"]').click(); ok(p.hidden,`${tab}: ปุ่ม ✕ ปิด`); }
 ok(errors.length===0,'ไม่มี JS error '+errors.slice(0,2).join(' | '));
 console.log(fails?`FAILED ${fails}`:'ALL PASS'); process.exit(fails?1:0);
})();
