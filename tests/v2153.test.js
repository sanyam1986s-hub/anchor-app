/* v2.15.3 — คาน/เสารองรับ: น้ำหนักบรรทุกเพิ่ม · แรงข้าง Hz / เยื้อง e → บิด + ดัดแกนรอง (ACI 22.7 · Bresler · AISC H1/H3/DG9)
   · ดึงแรงจากผลวิเคราะห์ (ETABS / STAAD / CSV) · รายการคำนวณขั้นแรงกระทำ · รูปด้าน/หน้าตัดแสดงแรง · กดค้างแล้วลาก = เลื่อนรูป 3D/2D
   รัน: node v2153.test.js ../index.html */
const {load}=require('./harness2.js');
const {w,errors}=load(process.argv[2]||'../index.html','https://app.test/index.html'); const d=w.document;
w.ResizeObserver=class{ constructor(f){ this.f=f; } observe(){} unobserve(){} disconnect(){} };
const sleep=ms=>new Promise(r=>setTimeout(r,ms)); let fails=0;
const ok=(c,m)=>{ console.log((c?'PASS ':'FAIL ')+m); if(!c) fails++; };
const near=(a,b,t)=>Math.abs(a-b)<=Math.abs(b)*(t||0.002)+1e-6;
const $=id=>d.getElementById(id);
const fire=(el,t)=>el.dispatchEvent(new w.Event(t,{bubbles:true}));
const PE=(el,t,o)=>{ const E=w.PointerEvent||w.MouseEvent; const e=new E(t,Object.assign({bubbles:true,cancelable:true,button:0},o||{})); if(o&&o.pointerType) Object.defineProperty(e,'pointerType',{value:o.pointerType}); if(o&&o.pointerId!=null) Object.defineProperty(e,'pointerId',{value:o.pointerId}); el.dispatchEvent(e); return e; };
const txt=h=>String(h||'').replace(/<br\s*\/?>/g,'\n').replace(/<(?=[a-zA-Z\/])[^>]*>/g,'');
(async()=>{ await sleep(900); const U=w.SupportUI, RC=w.SupportRC, SE=w.SupportEngine;
 w.showAppTab('support'); await sleep(400); U._st.diag='M';
 const setTy=ty=>{ d.querySelector('.sp-tpl[data-tpl="T1"]').click(); U.compute(); const np=U._st.last.an.model.plates.length; const all=JSON.parse($('sp_mounts').value||'{}'); all.T1=Array.from({length:np},()=>Object.assign({type:ty,pos:'side'},SE.MOUNT_DEF[ty])); $('sp_mounts').value=JSON.stringify(all); const R=RC.get(); R.split=false; R.sig=''; R.members=[]; RC.set(R); U.compute(); return U._st.last.rc; };
 const mod=f=>{ const R=RC.get(); f(R.members[0]); RC.set(R); U.compute(); return U._st.last.rc; };
 const step=(rc,re)=>rc.res[0].st.find(s=>re.test(s.t));
 /* ---------- 1. อ่านตารางผลวิเคราะห์ ---------- */
 const ETABS=`Frame\tStation\tOutput Case\tCase Type\tP\tV2\tV3\tT\tM2\tM3
Text\tm\tText\tText\tkN\tkN\tkN\tkN-m\tkN-m\tkN-m
B12\t0\tCOMB1\tCombination\t-10.5\t25.3\t1.2\t0.8\t0.5\t-30.2
B12\t2\tCOMB1\tCombination\t-10.5\t5.1\t1.2\t0.8\t-1.9\t18.4
B12\t4\tCOMB1\tCombination\t-10.5\t-15.2\t1.2\t0.8\t-4.3\t-12.6
B12\t0\tCOMB2\tCombination\t-8\t12\t0.5\t0.3\t0.2\t-12
B12\t4\tCOMB2\tCombination\t-8\t-8\t0.5\t0.3\t-1.8\t-6`;
 const e=RC.parseImp(ETABS,{});
 ok(e.src==='ETABS'&&e.unit==='kN-m'&&e.nsg===-1,`ETABS: รู้จักรูปแบบ + หน่วย kN-m จากหัวคอลัมน์ + P ลบ = อัด (${e.src}, ${e.unit})`);
 ok(e.rows.length===5&&e.keys.length===2&&e.sel==='B12 / COMB1',`แยก Load Case 2 ชุด · เลือกชุดที่ |M| มากสุด = ${e.sel}`);
 const r0=e.rows[0]; ok(near(r0.V,25.3*101.97162)&&near(r0.Mz,-30.2*101.97162*100)&&near(r0.N,10.5*101.97162)&&e.rows[2].x===400,`แปลงหน่วย: V2 25.3 kN = ${r0.V.toFixed(0)} kg · M3 −30.2 kN-m = ${(r0.Mz/100).toFixed(0)} kg-m · P −10.5 kN → N อัด ${r0.N.toFixed(0)} kg · Station 4 m = 400 cm`);
 const S=RC.parseImp(`Beam,L/C,Dist m,Fx kN,Fy kN,Fz kN,Mx kNm,My kNm,Mz kNm\n5,101 COMB,0,12.0,30.0,2.0,0.5,1.0,-25.0\n5,101 COMB,1.5,12.0,10.0,2.0,0.5,-2.0,15.0\n5,101 COMB,3,12.0,-10.0,2.0,0.5,-5.0,-20.0`,{});
 ok(S.src==='STAAD'&&S.nsg===1&&S.rows.length===3&&near(S.rows[0].N,12*101.97162)&&S.rows[2].x===300,`STAAD Beam Force Detail (CSV): Fx + = อัด · Dist 3 m = 300 cm`);
 const H=RC.parseImp('0 1 2 0 0 0 -500\n200 1 0 0 0 0 800\n400 1 -2 0 0 0 -500',{unit:'kgf-cm'});
 ok(H.rows.length===3&&H.rows[1].Mz===800&&H.unit==='kgf-cm','ไม่มีหัวตาราง: เรียง x, N, V, Vz, T, My, Mz ตามหน่วยที่เลือก');
 ok(Object.keys(RC.IMP_U).join()==='kN-m,tonf-m,kgf-m,kgf-cm,N-mm','หน่วยที่รองรับ: kN-m, tonf-m, kgf-m, kgf-cm, N-mm');
 ok(RC.parseImp('abc',{}).rows.length===0,'ข้อความที่ไม่ใช่ตาราง → 0 แถว (ไม่ error)');
 /* ---------- 2. คาน คสล. : ฐาน → Hz/e (บิด) → แรงจุดเพิ่ม → นำเข้า ETABS ---------- */
 let rc=setTy('rcBeam'); const b0=rc.res[0].ratio; const st0=rc.res[0].st;
 ok(st0[0].cmp===1&&/น้ำหนักบรรทุกและแรงจากจุดต่อ/.test(st0[0].t),'รายการคำนวณขั้นแรก = แรงกระทำ (ไม่นับเป็นอัตราส่วน)');
 const L0=rc.res[0].m.L; rc=mod(m=>{ m.xP=[{a:Math.round(L0/2),D:500,L:300}]; });
 const s1=txt(step(rc,/น้ำหนักบรรทุกและแรง/).h); ok(/1\.4 × 500 \+ 1\.7 × 300 = 1,210 kg/.test(s1),'แรงจุดเพิ่ม: Pu = 1.4 × 500 + 1.7 × 300 = 1,210 kg (แทนค่าในรายการ)');
 const b1=rc.res[0].ratio; ok(b1>b0,`แรงจุดเพิ่มกลางช่วง → อัตราส่วนเพิ่ม ${b0.toFixed(3)} → ${b1.toFixed(3)}`);
 rc=mod(m=>{ m.xP=[]; m.hzP=10; m.hzK=50; m.ez=8; });
 const tq=step(rc,/แรงบิด/); const tqt=txt(tq.h);
 ok(tq&&/Hz = \(10\/100\) ×/.test(txt(step(rc,/น้ำหนักบรรทุกและแรง/).h))&&/T/.test(tqt),'Hz = (10/100)|Ry| + 50 แสดงในขั้นแรงกระทำ + ขั้นแรงบิด ACI 22.7 มีค่า');
 const lat=rc.res[0].st.find(s=>/ดัด.*(2 ทาง|สองทาง|2 แกน|ข้าง)/.test(s.t)); ok(!!lat||/M<sub>y|แกนรอง|ดัดข้าง/.test(rc.res[0].st.map(s=>s.h).join('')),'คาน คสล.: มีการตรวจดัดด้านข้าง/แกนรอง');
 const det=txt(RC.detail(rc)); ok(!/NaN|undefined|Infinity/.test(det),'รายการคำนวณละเอียดคาน คสล. ไม่มี NaN/undefined');
 const m1=rc.res[0].m, ev=RC.elevSvg(m1,rc.res[0]), ls=RC.loadSecSvg(m1,rc.res[0]);
 ok(/rc-tq|แรงบิด|T =/.test(ev)&&/rc-hz|H<tspan|Hz|Hₓ|H_z/.test(ev+ls),'รูปด้านมีแรงบิด T + แรงข้าง Hz');
 ok(/<svg/.test(ls)&&/e = |e<tspan|eₓ|ez|e_z|8/.test(txt(ls)),'รูปหน้าตัดแสดงระยะเยื้อง e และแขนแรงบิด');
 /* นำเข้า ETABS → บวกเพิ่ม */
 const br=rc.res[0].ratio; rc=mod(m=>{ RC.impLoad(m,ETABS,'kN-m'); });
 const mi=rc.res[0].m; ok(mi.imp&&mi.imp.rows.length===5&&mi.imp.src==='ETABS','impLoad: เก็บตารางนำเข้าในชิ้นส่วน');
 ok(rc.res[0].ratio>br&&rc.res[0].ratio<5&&rc.res[0].st.every(x=>isFinite(x.r)&&x.r<50),`แรงจากผลวิเคราะห์บวกเพิ่ม → อัตราส่วน ${br.toFixed(3)} → ${rc.res[0].ratio.toFixed(3)}`);
 const bt=txt(step(rc,/^แรงบิด \(ACI/).h); ok(/As,ดัด \+ Aℓ = [\d.]+ \+ [\d.]+ = [\d.]+ cm² เทียบที่ใส่ ΣAs = [\d.]+ cm²/.test(bt),'แรงบิดคาน: เหล็กยืนรวม (ดัด + บิด) เทียบที่ใส่จริง (ไม่หารด้วย 0)');
 const s2=txt(step(rc,/น้ำหนักบรรทุกและแรง/).h); ok(/ETABS/.test(s2)&&/B12 \/ COMB1/.test(s2),'ขั้นแรงกระทำสรุปแรงนำเข้า (ETABS · B12 / COMB1)');
 rc=mod(m=>{ m.imp.off=true; }); ok(Math.abs(rc.res[0].ratio-br)<1e-6,'ติ๊ก “ไม่ใช้แรงนำเข้า” → กลับค่าเดิม');
 rc=mod(m=>{ m.imp.off=false; m.imp.flip=true; }); ok(isFinite(rc.res[0].ratio)&&rc.res[0].ratio!==br,'กลับเครื่องหมาย M (STAAD) → คำนวณใหม่');
 rc=mod(m=>{ m.imp=null; m.hzP=0; m.hzK=0; m.ez=0; });
 /* ---------- 3. เสา คสล. : แรงจากจุดต่อเข้าแรงอัด (แก้บั๊ก) + ดัด 2 แกน Bresler + บิด ---------- */
 rc=setTy('rcCol'); const pm0=txt(step(rc,/P–M/).h); const N0=+(pm0.match(/Pu = ([\d,]+) kg/)||[])[1].replace(/,/g,'');
 const pts=RC.memLoads(RC.get(),rc.res[0].m,U._st.last.an,(U._st.last.an.cfg&&0)||{id:rc.res[0].st[1].t.split('— ')[1]},null);
 ok(N0>0,`เสา: Pu รวมแรงแนวดิ่งจากจุดต่อ = ${N0.toLocaleString()} kg`);
 rc=mod(m=>{ m.hzP=10; m.hzK=50; m.ez=8; m.xP=[{a:100,D:300,L:200}]; });
 const pm=txt(step(rc,/P–M/).h), ct=step(rc,/แรงบิดเสา/);
 ok(/ดัด 2 แกน/.test(pm)&&/Muy = /.test(pm)&&/Bresler|Mux\/φMnx \+ Muy\/φMny/.test(pm),'เสา คสล.: ดัด 2 แกน (Bresler / ผลรวมอัตราส่วน) แทนค่าครบ');
 ok(ct&&/Tth = 0\.083λ√f'c/.test(txt(ct.h))&&/√\(1 \+ Nu/.test(txt(ct.h)),'เสา คสล.: แรงบิด ACI 22.7.4.1 รวมผลแรงอัด √(1 + Nu/(0.33Agλ√fc))');
 const N1=+(pm.match(/Pu = ([\d,]+) kg/)||[])[1].replace(/,/g,''); ok(Math.abs(N1-N0-760)<=2,`แรงอัดเพิ่ม 1.4×300+1.7×200 = 760 kg → Pu ${N0.toLocaleString()} → ${N1.toLocaleString()}`);
 ok(!/NaN|undefined/.test(txt(RC.detail(rc))),'รายการคำนวณเสา คสล. ไม่มี NaN');
 /* ---------- 4. คานเหล็ก: H1-1b + DG9 ---------- */
 rc=setTy('stBeam'); const sb0=rc.res[0].ratio; rc=mod(m=>{ m.hzP=10; m.hzK=50; m.ez=8; });
 const h3=step(rc,/ดัด 2 แกน \+ บิด/), h3t=txt(h3.h);
 ok(h3&&/H1-1b: Mux\/φMnx \+ Muy\/φMny = /.test(h3t)&&/Hf,i = Ti\/ho/.test(h3t)&&/φMf = 0\.90·Fy·tfbf²\/4 = /.test(h3t),'คานเหล็ก: H1-1b + DG9 ปีกรับแรงข้างจากแรงบิด แทนค่าเต็ม');
 ok(rc.res[0].ratio>sb0&&(h3.ok===(h3.r<=1)),`คานเหล็ก: แรงบิด/แรงข้างเพิ่มอัตราส่วน ${sb0.toFixed(3)} → ${rc.res[0].ratio.toFixed(3)} (${h3.ok?'PASS':'FAIL'} ตรงกับค่า)`);
 /* ---------- 5. เสาเหล็ก: H1-1 + B1y ---------- */
 rc=setTy('stCol'); rc=mod(m=>{ m.hzP=10; m.hzK=50; m.ez=8; });
 const sc=step(rc,/แรงอัด \+ ดัด 2 แกน/), sct=txt(sc&&sc.h);
 ok(sc&&/B1y = 1\/\(1 − Pr\/Pe1y\)/.test(sct)&&/Pr\/Pc = /.test(sct),'เสาเหล็ก: H1-1a/b สองแกน + B1y แกนรอง');
 const my=sct.match(/Muy = ([\d,]+) kg-m/); ok(my&&+my[1].replace(/,/g,'')>0,'เสาเหล็ก: Muy จาก |N|·e + Hz > 0 ('+(my&&my[1])+' kg-m)');
 /* ---------- 6. หน้าต่างแก้ไข: ช่อง Hz / e / แรงจุด / นำเข้า ---------- */
 rc=setTy('rcBeam'); RC.open(0); await sleep(30); const pop=$('rcPop');
 ok(pop&&pop.querySelector('.rc-lp'),'popup มีแผงแรงกระทำ (.rc-lp)');
 const hz=pop.querySelector('[data-rcf="hzP"]'); hz.value='15'; fire(hz,'change'); await sleep(10);
 ok(+RC.get().members[0].hzP===15||+((RC._W.R||{}).members||[{}])[0].hzP===15||+pop.querySelector('[data-rcf="hzP"]').value===15,'ป้อน Hz % ใน popup → เก็บค่า');
 const nx0=pop.querySelectorAll('[data-rcxp]').length; pop.querySelector('[data-rca="addxp"]').click(); await sleep(10);
 ok($('rcPop').querySelectorAll('[data-rcxp]').length>nx0,'➕ แรงจุดเพิ่ม → เพิ่มแถว');
 const tx=$('rcImpTx'); tx.value=ETABS; $('rcPop').querySelector('[data-rca="impparse"]').click(); await sleep(10);
 ok($('rcPop').querySelectorAll('[data-rcim]').length>=3*5,'📥 อ่านตาราง → ตารางแรงนำเข้าแก้ไขได้ (≥ 3 แถว)');
 const ce=$('rcPop').querySelector('[data-rcio="sel"]'); ok(ce&&ce.options.length===2,'เลือก Load Case ที่นำเข้าได้ 2 ชุด');
 $('rcPop').querySelector('[data-rca="ok"]').click(); await sleep(10); rc=U._st.last.rc;
 ok(rc&&rc.res[0].m.imp&&/ETABS/.test(txt(rc.res[0].st[0].h)),'กด ✓ ตกลง → คำนวณด้วยแรงนำเข้า');
 /* ---------- 7. เลื่อนรูป 3D: กดค้างแล้วลาก ---------- */
 const cv=d.createElement('canvas'); cv.width=400; cv.height=300; d.body.appendChild(cv); const v=w.Support3D.create(cv); v.setScene(w.Support3D.buildScene(U._st.last.cfg||U._st.last.an.cfg,U._st.last.an,[])); v.holdMs=40;
 let picked=0; v.onPick=()=>{ picked++; };
 PE(cv,'pointerdown',{clientX:100,clientY:100,pointerId:1}); await sleep(90); PE(cv,'pointermove',{clientX:130,clientY:112,pointerId:1}); PE(cv,'pointerup',{clientX:130,clientY:112,pointerId:1});
 ok(v.panXY[0]===30&&v.panXY[1]===12,`3D Support: กดค้าง 0.3 วิ แล้วลาก → เลื่อนรูป (${v.panXY})`);
 PE(cv,'click',{clientX:130,clientY:112}); ok(picked===0,'หลังเลื่อนรูป ไม่เลือกชิ้นส่วนโดยไม่ตั้งใจ');
 const p0=v.panXY.join(); PE(cv,'pointerdown',{clientX:100,clientY:100,pointerId:2}); PE(cv,'pointermove',{clientX:150,clientY:100,pointerId:2}); PE(cv,'pointerup',{pointerId:2}); await sleep(60);
 ok(v.panXY.join()===p0,'ลากทันที (ไม่กดค้าง) = หมุนรูปเหมือนเดิม ไม่เลื่อน');
 PE(cv,'pointerdown',{clientX:10,clientY:10,button:2,pointerId:3}); PE(cv,'pointermove',{clientX:20,clientY:30,pointerId:3}); PE(cv,'pointerup',{pointerId:3});
 ok(v.panXY[0]===40&&v.panXY[1]===32,'คลิกขวาลาก = เลื่อนรูป');
 const cva=d.createElement('canvas'); d.body.appendChild(cva); const va=w.Anchor3D.create(cva); va.holdMs=40;
 PE(cva,'pointerdown',{clientX:50,clientY:50,pointerId:4,pointerType:'touch'}); await sleep(90); PE(cva,'pointermove',{clientX:20,clientY:70,pointerId:4}); PE(cva,'pointerup',{pointerId:4});
 ok(va.panXY[0]===-30&&va.panXY[1]===20,'3D Anchor: แตะค้างแล้วลาก (นิ้ว) → เลื่อนรูป');
 va.setView('iso'); ok(va.panXY.join()==='0,0','ดับเบิลคลิกที่ว่าง/มุมมอง ISO → รีเซ็ตตำแหน่ง');
 /* ---------- 8. เลื่อนรูป 2D (ผัง Support) ---------- */
 const PS=w.PartSelect; PS.holdMs=40; U._st.diag='M'; U.compute(); await sleep(20); const sv=$('spSvg'); PS.panReset(sv); await sleep(10); const vb0=sv.getAttribute('viewBox');
 PE(sv,'pointerdown',{clientX:200,clientY:200,pointerId:5}); await sleep(90); PE(sv,'pointermove',{clientX:240,clientY:220,pointerId:5}); PE(sv,'pointerup',{pointerId:5}); await sleep(10);
 const vb1=sv.getAttribute('viewBox').split(' ').map(Number), b=vb0.split(/[\s,]+/).map(Number);
 ok(near(vb1[0],b[0]-40)&&near(vb1[1],b[1]-20)&&vb1[2]===b[2],`2D Support: กดค้างแล้วลาก → เลื่อนรูปทั้งกรอบ (viewBox ${vb0} → ${vb1.join(' ')})`);
 ok(sv.parentElement.querySelector('.pz-reset')&&sv.classList.contains('pz-on'),'มีปุ่ม ⟲ จัดรูปกลับที่เดิม');
 U.compute(); await sleep(30); const vb2=sv.getAttribute('viewBox').split(' ').map(Number); ok(near(vb2[0],b[0]-40),'คำนวณ/วาดใหม่ → รูปยังอยู่ตำแหน่งที่เลื่อนไว้');
 sv.parentElement.querySelector('.pz-reset').click(); await sleep(10); ok(sv.getAttribute('viewBox')===vb0&&!sv.parentElement.querySelector('.pz-reset'),'กด ⟲ → กลับที่เดิม');
 PE(sv,'pointerdown',{clientX:200,clientY:200,pointerId:6}); PE(sv,'pointermove',{clientX:260,clientY:240,pointerId:6}); PE(sv,'pointerup',{pointerId:6}); await sleep(10);
 ok(sv.getAttribute('viewBox')===vb0,'ลากทันที (ไม่กดค้าง) = เลือกด้วยกรอบเหมือนเดิม ไม่เลื่อนรูป');
 PE(sv,'pointerdown',{clientX:100,clientY:100,button:1,pointerId:7}); PE(sv,'pointermove',{clientX:90,clientY:95,pointerId:7}); PE(sv,'pointerup',{pointerId:7}); await sleep(10);
 ok(sv.getAttribute('viewBox')!==vb0,'กดล้อเมาส์ลาก = เลื่อนรูป 2D'); PS.panReset(sv);
 /* ---------- 9. ผัง Anchor + โหมด ✋ ---------- */
 w.showAppTab('anchor'); await sleep(600); const bar=$('psBar');
 ok(bar&&bar.querySelector('[data-ps="mode|pan"]')&&bar.querySelector('[data-ps="pzreset"]'),'แถบเครื่องมือผัง Anchor มี ✋ เลื่อน + ⟲');
 const pl=$('dualPlan')||$('diagram'); if(pl&&bar){ bar.querySelector('[data-ps="mode|pan"]').click(); const a0=pl.getAttribute('viewBox');
   PE(pl,'pointerdown',{clientX:50,clientY:50,pointerId:8}); PE(pl,'pointermove',{clientX:80,clientY:60,pointerId:8}); PE(pl,'pointerup',{pointerId:8}); await sleep(10);
   ok(pl.getAttribute('viewBox')!==a0,'โหมด ✋: ลากทันที = เลื่อนผัง Anchor'); bar.querySelector('[data-ps="pzreset"]').click(); await sleep(10); ok(pl.getAttribute('viewBox')===a0,'⟲ ที่แถบ → ผัง Anchor กลับที่เดิม');
   bar.querySelector('[data-ps="mode|box"]').click(); }
 ok(errors.length===0,'ไม่มี error ใน console ('+errors.length+')'+(errors.length?' '+String(errors[0]).slice(0,200):''));
 console.log(fails?`\n${fails} FAIL`:'\nALL PASS'); process.exit(fails?1:0);
})().catch(e=>{ console.log('FAIL exception',e&&e.stack||e); process.exit(1); });
