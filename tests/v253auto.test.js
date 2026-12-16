// v2.5.3: ทดสอบปรับแก้อัตโนมัติหลายกรณี — Anchor (autoDesign) สุ่ม 24 กรณี + Support (T1–T5 × น้ำหนัก 3 ระดับ)
// ตรวจซ้ำอิสระ: หลังปรับต้องผ่านทุก Load Case จริง (คำนวณใหม่), เรขาคณิตอยู่ในแผงคอนกรีต, ไม่ผ่านต้องคงค่าเดิมและบอกเหตุผล
const {load}=require(__dirname+'/harness2.js');
const {w,errors}=load(process.argv[2],'https://app.test/index.html'); const d=w.document;
let fails=0; const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m); if(!c) fails++;};
const sleep=ms=>new Promise(r=>setTimeout(r,ms)); const $=id=>d.getElementById(id);
const ev=(el,t)=>el.dispatchEvent(new w.Event(t,{bubbles:true}));
const click=el=>el.dispatchEvent(new w.MouseEvent('click',{bubbles:true,cancelable:true}));
let seed=253; const rnd=()=>{ seed=(seed*16807)%2147483647; return (seed-1)/2147483646; }; const pick=a=>a[Math.floor(rnd()*a.length)];
(async()=>{
 await sleep(500); w.update();
 const AL=w.AnchorLayout; ok(!!AL&&typeof AL.autoDesign==='function','AnchorLayout.autoDesign พร้อม');
 const lcRows=()=>[...d.querySelectorAll('#lcTable tbody tr')];
 function setLC(N,V,dir){ const r=lcRows(); r.forEach((tr,i)=>{ tr.querySelector('.lc-Nua').value=i===0?N:Math.round(N*0.6); tr.querySelector('.lc-Vua').value=i===0?V:Math.round(V*1.2); tr.querySelector('.lc-dir').value=dir; tr.querySelector('.lc-eN').value=0; tr.querySelector('.lc-eV').value=0; }); }
 let nPass=0,nFail=0,nRestore=0,bad=[],tMax=0,tSum=0;
 for(let i=0;i<24;i++){ if(process.env.ONLY&&+process.env.ONLY!==i+1){ for(let k=0;k<9;k++) rnd(); continue; }
  const c={atype:pick(['Adhesive','Castin','Mechanical']),fc:pick([180,210,240,280,320]),W:pick([40,60,80,120,200]),H:pick([40,60,80,120,200]),ha:pick([15,20,30,45,60]),
    cond:pick(['cracked','uncr_dry']),N:Math.round(500+rnd()*7500),V:Math.round(300+rnd()*4700),dir:pick(['down','left','right','up'])};
  $('anchorType').value=c.atype; $('fc').value=c.fc; $('panelW').value=c.W; $('panelH').value=c.H; $('ha').value=c.ha; $('concreteCond').value=c.cond;
  setLC(c.N,c.V,c.dir); w.update();
  const before=JSON.stringify([...d.querySelectorAll('.bx,.by')].map(e=>e.value))+$('anchorSize').value+$('hef').value;
  const t0=Date.now(); const r=AL.autoDesign({quiet:true}); const dt=Date.now()-t0; tMax=Math.max(tMax,dt); tSum+=dt;
  const tag=`#${i+1} ${c.atype} fc${c.fc} ${c.W}×${c.H} ha${c.ha} ${c.cond} N${c.N} V${c.V} ${c.dir}`;
  if(!r){ bad.push(tag+': คืนค่า null'); continue; }
  const A=w.calculateAll();
  if(!r.fail){
    const mx=Math.max(...A.list.map(x=>x.dcr)), G=A.govern.geom||{}, bolts=A.govern.geom?A.govern.geom.bolts:[];
    const inside=bolts.every(b=>Math.abs(b.x)<c.W/2&&Math.abs(b.y)<c.H/2);
    const hefOk=+$('hef').value<c.ha;   // ACI 17.9: h_ef ต้องน้อยกว่าความหนา
    if(A.allOk&&mx<=1+1e-9&&Math.abs(mx-r.dcr)<1e-6&&inside&&hefOk) nPass++;
    else bad.push(`${tag}: ปรับแล้วแต่ allOk=${A.allOk} DCR=${mx.toFixed(3)} (รายงาน ${r.dcr&&r.dcr.toFixed(3)}) inside=${inside} hef ${$('hef').value}<ha=${hefOk}`);
  } else {
    nFail++;
    const after=JSON.stringify([...d.querySelectorAll('.bx,.by')].map(e=>e.value))+$('anchorSize').value+$('hef').value;
    const msg=($('adResult')||{}).textContent||'';
    if(after===before&&/ไม่พบชุดค่าที่ผ่าน/.test(msg)&&/แนะนำ/.test(msg)) nRestore++; else bad.push(tag+': ไม่ผ่านแต่ไม่คงค่าเดิม/ไม่มีคำแนะนำ');
  }
 }
 ok(!bad.length,`Anchor ปรับอัตโนมัติ 24 กรณีสุ่ม: ผ่าน ${nPass} · หาไม่ได้ ${nFail} (คงค่าเดิม + คำแนะนำ ${nRestore}/${nFail}) · นานสุด ${tMax} ms`+(bad.length?'\n   '+bad.join('\n   '):''));
 ok(nPass>=12,'อย่างน้อยครึ่งหนึ่งหาชุดที่ผ่านได้ ('+nPass+'/24)');
 /* v2.9.5: เวลาใน jsdom ขึ้นกับความเร็วเครื่องทดสอบ (profile v2.9.4 กับ v2.9.5 เท่ากัน ~60% เป็นการค้น DOM ของ jsdom) → เกณฑ์ 45 s · เวลาจริงวัดในเบราว์เซอร์ตอนทดสอบบนเว็บ */
 /* v2.13.2: เกณฑ์เดิม 45 s ล้มบนเครื่อง CI/คอนเทนเนอร์ที่ช้า (วัดได้ ~65 s ทั้งรันเดี่ยวและขนาน) ทั้งที่ผลคำนวณผ่านครบ →
    เกณฑ์นี้มีไว้จับ "ค้นไม่จบ/วนไม่รู้จบ" เท่านั้น จึงตั้ง 120 s (ปรับได้ด้วย env V253_TMAX_MS) และเช็กค่าเฉลี่ยแยกเพื่อจับการช้าลงทั้งชุด */
 const tLim=Number(process.env.V253_TMAX_MS)||120000;
 ok(tMax<tLim,'แต่ละกรณีไม่เกิน '+(tLim/1000)+' วินาทีใน jsdom (กันค้นไม่จบ) — เบราว์เซอร์จริงเร็วกว่าหลายเท่า ('+tMax+' ms)');
 ok(tSum/24<tLim/2,'เวลาเฉลี่ยต่อกรณีไม่เกินครึ่งเกณฑ์ ('+Math.round(tSum/24)+' ms)');

 /* ---------------- Support ---------------- */
 w.showAppTab('support'); await sleep(400);
 { const _b3=d.querySelector('.sp-dg[data-dg="3D"]'); if(w.SupportUI&&w.SupportUI._st&&w.SupportUI._st.diag==='3D'&&_b3){ _b3.click(); await sleep(250); } } /* v2.15.0: เปิดเป็น 3D ก่อน — ทดสอบนี้วัดการคำนวณ จึงสลับเป็น 2D (jsdom วาด 3D ช้า) */
 const U=w.SupportUI, SE=w.SupportEditor; ok(!!U&&!!SE&&typeof SE.auto==='function','SupportEditor.auto พร้อม');
 const tpls=[...d.querySelectorAll('#spTpls .sp-tpl')].map(b=>b.dataset.tpl);
 const sbad=[]; let sOk=0, sTot=0;
 for(const t of tpls){
  click(d.querySelector(`#spTpls .sp-tpl[data-tpl="${t}"]`)); await sleep(250);
  const L=d.querySelector('.sp-ld[data-c="L"]')||d.querySelector('.sp-ld'); const v0=L?L.value:null;
  for(const f of [1,3,8]){
   sTot++;
   const cm=d.querySelector('#supportApp .sp-mode[data-mode="check"]'); if(cm){ click(cm); await sleep(150); }
   if(L){ L.value=String(Math.round((+v0||100)*f)); ev(L,'input'); ev(L,'change'); await sleep(60); }
   U.compute&&U.compute(); await sleep(150);
   SE.auto(); await sleep(350);
   const st=SE.state(), tag=`${t} น้ำหนัก ×${f}`;
   const finite=st.rows.every(x=>isFinite(x.v)&&x.v>=0);
   if(st.ok&&finite&&st.rows.every(x=>x.v<=1+1e-9)&&U._st.mode==='design') sOk++;
   else if(!st.ok){ const vb=$('spVerdict').textContent, fx=$('spResBrief')&&$('spResBrief').querySelector('.sp-fixbox.ng');
     if(!(fx&&/❌/.test(vb)&&fx.querySelectorAll('li').length===st.bad.length)) sbad.push(`${tag}: ไม่ผ่าน ${st.bad.length} รายการ แต่ไม่แสดงรายการ/คำแนะนำครบ`);
     else console.log(`   (${tag}: ยังไม่ผ่าน ${st.bad.map(x=>x.k+' '+x.v.toFixed(2)).join(', ')} — แสดงคำแนะนำครบ)`); }
   else sbad.push(`${tag}: ผล ok แต่ค่า Ratio ผิดรูป`);
  }
  if(L){ L.value=v0; ev(L,'input'); ev(L,'change'); await sleep(60); U.compute&&U.compute(); await sleep(150); }
 }
 ok(!sbad.length,`Support ปรับอัตโนมัติ ${tpls.length} รูปแบบ × 3 ระดับน้ำหนัก: ผ่านหลังปรับ ${sOk}/${sTot}`+(sbad.length?'\n   '+sbad.join('\n   '):''));
 ok(sOk>=Math.ceil(sTot*0.6),`ปรับแล้วผ่านอย่างน้อย 60% (${sOk}/${sTot})`);
 const errs=errors.filter(e=>!/getContext|Not implemented/.test(String(e)));
 ok(!errs.length,'ไม่มี JS error'+(errs.length?': '+errs.slice(0,3).join(' | '):''));
 console.log(fails?`\n${fails} FAILED`:'\nALL PASS'); process.exit(fails?1:0);
})();
