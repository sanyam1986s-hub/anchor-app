// v2.11.0: เสา คสล. + ฐานราก (ฐานแผ่ / ฐานเข็ม) รองรับ Support ทุกกลุ่ม — ตรวจค่าคำนวณเทียบมือ + Wizard 3 ขั้น + ส่งกลับ Model + รายการคำนวณ/แบบ/BOQ
const {load}=require(__dirname+'/harness2.js');
const {w}=load(process.argv[2],'https://app.test/index.html'); const d=w.document;
let fails=0; const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m); if(!c) fails++;};
const sleep=ms=>new Promise(r=>setTimeout(r,ms)); const $=id=>d.getElementById(id);
const near=(a,b,t)=>Math.abs(a-b)<=(t||1e-6)*Math.max(1,Math.abs(b));
(async()=>{
 await sleep(800); const U=w.SupportUI, SF=w.SupportFound;
 ok(!!SF&&!!$('sp_found'),'มีโมดูล SupportFound + ช่องเก็บค่า sp_found');
 const tpl=t=>{ d.querySelector(`.sp-tpl[data-tpl="${t}"]`).click(); };
 const fresh=ty=>SF.set(Object.assign(SF.get(),{on:true,type:ty,H:300,Df:150,soil:'stiff',phi:'aci',fc:240,fy:4000,fyt:2400,col:{b:0,h:0,nb:0,db:0,dt:0.9,s:0,cov:4},ft:{B:0,L:0,t:0,db:0,cov:7.5},pile:Object.assign(SF.get().pile,{k:'I22',qsrc:'user',Qa:0,n:0,s:0,t:0})}));
 // 1) ปิดอยู่ = ไม่มีรายการ
 tpl('T4'); await sleep(200); ok(!U._st.last.fnd&&!/เสา คสล\./.test($('spSummary').innerHTML),'ค่าตั้งต้น: ยังไม่เปิดเสา+ฐานราก → ไม่มีรายการ');
 // 2) ทุกกลุ่ม × ฐานแผ่/ฐานเข็ม
 for(const t of ['T1','T4','T7','T9']) for(const ty of ['spread','pile']){ tpl(t); fresh(ty); U.compute(); const R=U._st.last.fnd;
   ok(R&&R.res.length>=1&&R.res.every(x=>x.cc.ok&&x.fd.ok),`${t} ${ty}: ออกแบบอัตโนมัติผ่าน เสา ${R.F.col.b}×${R.F.col.h} ${R.F.col.nb}-DB${R.F.col.db*10} · ${ty==='pile'?'เข็ม '+R.F.pile.n+' ต้น t '+R.F.pile.t:'ฐาน '+R.F.ft.B+'×'+R.F.ft.L+'×'+R.F.ft.t} cm`);
   const rows=[...$('spSummary').querySelectorAll('tbody tr')].filter(r=>/เสา คสล\.|ฐานแผ่|ฐานเข็ม/.test(r.cells[0].textContent));
   ok(rows.length===3,`${t} ${ty}: ตารางสรุปมี 3 แถว เสา/เฉือน/ฐานราก`);
   ok(/ช\. เสา คสล\./.test($('spDetail').innerHTML)&&$('spDetail').querySelectorAll('.fd-svg').length>=5,`${t} ${ty}: รายการคำนวณหมวด ช. + รูป 2D/P–M/แปลน/รูปตัด/3D`); }
 // 3) T4 ตรวจมือ: แรงที่โคนเสา
 tpl('T4'); fresh('spread'); U.compute(); let L=U._st.last, R=L.fnd, F=R.F, x=R.res[0];
 const c0=U._ult(L.cfg)[0], Ry=L.an.res[c0.id].reactions[L.pcs[0].node].Ry, Mz=L.an.res[c0.id].reactions[L.pcs[0].node].Mz, b0=x.cs.find(c=>c.c.id===c0.id).base;
 const sw=0.0024*F.col.b*F.col.h*F.H*1.4;
 ok(near(b0.P,Ry+sw),`T4 P_u โคนเสา = R_y + 1.4γ_c bhH = ${Ry.toFixed(1)} + 1.4×0.0024×${F.col.b}×${F.col.h}×${F.H} = ${(Ry+sw).toFixed(1)} kg (โปรแกรม ${b0.P.toFixed(1)})`);
 ok(near(b0.M,-Mz),`T4 M_u โคนเสา = −M_z = ${(-Mz).toFixed(0)} kg-cm (โปรแกรม ${b0.M.toFixed(0)})`);
 // P–M : จุดแรงอัดล้วน
 const As=Math.PI*F.col.db*F.col.db/4*F.col.nb, Ag=F.col.b*F.col.h, cap=0.8*0.65*(0.85*F.fc*(Ag-As)+F.fy*As);
 ok(near(x.cc.cv.cap,cap),`φP_n,max = 0.80×0.65×[0.85×${F.fc}×(${Ag}−${As.toFixed(2)}) + ${F.fy}×${As.toFixed(2)}] = ${cap.toFixed(0)} kg`);
 const pr=SF.pmRatio(x.cc.cv,cap*0.5,0); ok(near(pr.r,0.5,1e-3),'P–M: แรงอัดล้วน 0.5φP_n,max → อัตราส่วน 0.500 ('+pr.r.toFixed(4)+')');
 // แรงดึงล้วน: φPnt = 0.90 fy Ast
 const pt=SF.pmRatio(x.cc.cv,-0.45*F.fy*As,0); ok(near(pt.r,0.5,2e-3),'P–M: แรงดึงล้วน 0.45f_yA_st → อัตราส่วน 0.500 (φ = 0.90) ได้ '+pt.r.toFixed(4));
 // ฐานแผ่: q_max ใช้งาน
 const srv=x.cs.filter(c=>!c.ult); const W=0.0024*x.fd.B*x.fd.L*x.fd.t+0.0018*x.fd.B*x.fd.L*(F.Df-x.fd.t);
 let qm=0; srv.forEach(c=>{ const N=c.base.P+W, M=Math.abs(c.base.M), e=M/N, A=x.fd.B*x.fd.L; const q=e<=x.fd.L/6?N/A*(1+6*e/x.fd.L):2*N/(3*x.fd.B*(x.fd.L/2-e)); qm=Math.max(qm,q); });
 ok(near(x.fd.qmax,qm,1e-6),`T4 ฐานแผ่ q_max = N/BL(1+6e/L) = ${qm.toFixed(4)} ksc = ${(qm*10).toFixed(2)} t/m² ≤ 10 t/m² (ดินเหนียวแข็ง)`);
 ok(qm<=1.0+1e-9,'q_max ≤ q_a = 1.0 ksc');
 // ฐานเข็ม T1 : R = N/n ± Mx/Σx²
 tpl('T1'); fresh('pile'); U.compute(); L=U._st.last; R=L.fnd; F=R.F; x=R.res[0];
 ok(F.pile.n>=2,'T1 ผนัง: มีโมเมนต์ → ใช้เข็ม ≥ 2 ต้น (เข็มต้นเดียวรับโมเมนต์ไม่ได้) n = '+F.pile.n);
 const G=x.fd.G, srv1=x.cs.filter(c=>!c.ult), W1=0.0024*G.Lx*G.By*x.fd.t+0.0018*G.Lx*G.By*(F.Df-x.fd.t); let rm=0;
 srv1.forEach(c=>{ const N=c.base.P+W1, M=Math.abs(c.base.M), sx=G.xy.reduce((a,p)=>a+p[0]*p[0],0); G.xy.forEach(p=>{ rm=Math.max(rm,N/G.xy.length+M*p[0]/sx); }); });
 ok(near(x.fd.Rmax,rm,1e-6),`T1 เข็ม R_max = N/n + Mx/Σx² = ${rm.toFixed(0)} kg ≤ Q_a ${x.fd.Qa} kg`);
 ok(G.s>=3*G.w-1e-9,`ระยะเข็ม s = ${G.s} cm ≥ 3×${G.w} (กฎกระทรวง)`);
 // ค่าตามกฎหมาย: แรงฝืดเข็ม
 const qz=SF.pileQa(Object.assign(SF.get(),{pile:{k:'I22',qsrc:'law',Lp:18}}));
 const fr=10*500+(500*5+80*25)+3*1300; ok(near(qz.fr,fr)&&near(qz.Qa,fr*0.88),`Q_a ตามกฎกระทรวง I22 ยาว 18 m = (10×500 + ∫(500+160y)dy₀⁵ + 3×1300) × 0.88 = ${fr} × 0.88 = ${(fr*0.88).toFixed(0)} kg`);
 ok(SF.qaOf({soil:'soft'})===2&&SF.qaOf({soil:'stiff'})===10&&SF.qaOf({soil:'user',qa:7.5})===7.5,'q_a ดิน: อ่อน 2 · แข็ง 10 · ป้อนเอง 7.5 t/m²');
 // φ ตามกฎกระทรวง
 tpl('T4'); fresh('spread'); SF.set(Object.assign(SF.get(),{phi:'qc'})); U.compute(); ok(/0\.625/.test($('spDetail').innerHTML),'เลือก φ กฎกระทรวง (มี QC) → φ เสาปลอกเดี่ยว 0.625 แสดงในรายการคำนวณ');
 // ไม่ผ่าน: ฐานเล็ก
 SF.set(Object.assign(SF.get(),{phi:'aci',ft:{B:40,L:40,t:20,db:1.2,cov:7.5},soil:'soft'})); U.compute(); ok(U._st.last.fnd.res[0].fd.ok===false&&/ไม่ผ่าน/.test($('spVerdict').textContent),'ฐาน 40×40 บนดินอ่อน → ✘ ไม่ผ่าน แสดงในผลรวม');
 // 4) Wizard
 fresh('spread'); U.compute(); ok(!!$('fdBtn'),'มีปุ่ม 🏛️ เสา คสล. + ฐานราก ในแถบ Model');
 $('fdBtn').click(); await sleep(50); const P=$('fdPop'); ok(P&&P.classList.contains('open'),'กดปุ่ม → เปิดหน้าต่างตั้งค่า 3 ขั้น');
 ok(P.querySelector('[data-fd="type"]')&&P.querySelector('[data-fd="soil"]')&&P.querySelector('[data-fd="phi"]'),'ขั้น 1: ชนิดฐาน · ดิน · φ');
 P.querySelector('[data-fda="next"]').click(); await sleep(30); ok(P.querySelectorAll('.fd-svg').length>=2&&P.querySelector('[data-fd="col.b"]'),'ขั้น 2: รูปหน้าตัดเสา + P–M + ช่องแก้ขนาดเสา');
 const cb=P.querySelector('[data-fd="col.b"]'); cb.value=50; cb.dispatchEvent(new w.Event('change',{bubbles:true})); await sleep(30);
 ok(SF._W.F.col.b===50,'แก้ b = 50 cm → ค่าในหน้าต่างเปลี่ยน');
 P.querySelector('[data-fda="next"]').click(); await sleep(30); ok(P.querySelector('.fd-3d')&&P.querySelector('[data-fdrot]'),'ขั้น 3: แปลน/รูปตัด/3D + แถบหมุน');
 const sel=P.querySelector('[data-fd="type"]'); ok(!sel,'ขั้น 3 ไม่มีช่องชนิดฐาน');
 const rot=P.querySelector('[data-fdrot]'); rot.value=120; rot.dispatchEvent(new w.Event('input',{bubbles:true})); ok(P.querySelector('.fd-3d'),'หมุนภาพ 3D ได้');
 P.querySelector('[data-st="1"]').click(); const ty=P.querySelector('[data-fd="type"]'); ty.value='pile'; ty.dispatchEvent(new w.Event('change',{bubbles:true})); P.querySelector('[data-st="3"]').click(); await sleep(30);
 ok(P.querySelector('[data-fd="pile.n"]'),'เปลี่ยนเป็นฐานเข็ม → ขั้น 3 แสดงช่องเข็ม');
 P.querySelector('[data-fda="auto"]').click(); await sleep(30); ok(SF._W.F.col.b>0&&SF._W.F.pile.n>0,'⚙️ ออกแบบอัตโนมัติ (เข็ม '+SF._W.F.pile.n+' ต้น)');
 P.querySelector('[data-fda="ok"]').click(); await sleep(50);
 const sv=JSON.parse($('sp_found').value).T4; ok(sv&&sv.on&&sv.type==='pile'&&!P.classList.contains('open'),'✔ บันทึกและส่งกลับ Model → sp_found เก็บค่า + ปิดหน้าต่าง');
 const m=U.mountsOf('T4')[0]; ok(m&&m.type==='rcCol'&&m.b===sv.col.b,'ส่งกลับ Model: จุดยึด A เปลี่ยนเป็นเสา คสล. '+(m&&m.b)+'×'+(m&&m.h));
 ok(/เสา คสล\./.test($('spSummary').innerHTML)&&/ฐานเข็ม/.test($('spSummary').innerHTML),'ตารางสรุป Support แสดงเสา + ฐานเข็ม');
 // snapshot / restore
 const snap=U.snapshot(); ok(JSON.stringify(snap).indexOf('sp_found')>=0,'บันทึก Model (snapshot) มี sp_found');
 // 5) DocCenter
 const DC=w.DocCenter; DC.open('calc'); await sleep(100); const cal=$('dcPaper').innerHTML;
 ok(/data-sid="des-found"/.test(cal)&&/ฐานเข็ม/.test(cal),'รายการคำนวณ: หมวด เสา คสล. + ฐานราก');
 DC.setMode('dwg'); await sleep(100); const dw=$('dcPaper').innerHTML; ok(/เสา คสล\. C1/.test(dw)&&/fd-3d/.test(dw),'แบบก่อสร้าง: แผ่นที่ 6 เสา + ฐานราก (หน้าตัด แปลน รูปตัด 3D)');
 const bq=DC.boqRows().filter(r=>r.g==='b-found'); ok(bq.length>=8&&bq.some(r=>/คอนกรีตเสา/.test(r.desc))&&bq.some(r=>/เข็ม/.test(r.desc))&&bq.every(r=>r.qty>0),'BOQ: งานเสา + ฐานราก '+bq.length+' รายการ (คอนกรีต เหล็ก ไม้แบบ ขุดดิน เข็ม)');
 const conc=bq.filter(r=>r.key==='fd:conc').reduce((a,r)=>a+r.qty,0), Fx=SF.get(); ok(conc>0,'ปริมาณคอนกรีตรวม '+conc.toFixed(3)+' m³');
 DC.close();
 // 6) ปิด
 SF.off(); await sleep(50); ok(!U._st.last.fnd&&!/เสา คสล\./.test($('spSummary').innerHTML),'ปิดเงื่อนไข → รายการเสา/ฐานรากหายไป');
 console.log(fails?`\n${fails} FAIL`:'\nALL PASS'); process.exit(fails?1:0);
})().catch(e=>{ console.log('ERR',e.stack); process.exit(1); });
