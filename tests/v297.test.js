// v2.9.7: 3D เต็มแท็บ + แผงคำสั่งซ้าย (ทุกแบบ) · สูตรในช่องตัวเลข · ✏️ กำหนดเอง · EP · y_t → ระยะขอบ ACI 17 · ดับเบิลคลิกจุดยึด
const {load}=require(__dirname+'/harness2.js');
const {w,errors}=load(process.argv[2],'https://app.test/index.html'); const d=w.document;
let fails=0; const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m); if(!c) fails++;};
const sleep=ms=>new Promise(r=>setTimeout(r,ms)); const $=id=>d.getElementById(id);
const ev=(el,t)=>el.dispatchEvent(new w.Event(t,{bubbles:true}));
(async()=>{
 await sleep(700); const U=w.SupportUI, SE=w.SupportEngine, CI=w.CustomInput;
 w.showAppTab('support'); await sleep(150); { const _b3=d.querySelector('.sp-dg[data-dg="3D"]'); if(w.SupportUI&&w.SupportUI._st&&w.SupportUI._st.diag==='3D'&&_b3){ _b3.click(); await sleep(250); } }
 const tpl=t=>{ $('spTpls').querySelector(`[data-tpl="${t}"]`).click(); };
 const dg=k=>{ d.querySelector(`.viewbar [data-dg="${k}"], #spSide [data-dg="${k}"], #sp3dPanel [data-dg="${k}"]`).click(); };
 /* ---------- ① 3D เต็มแท็บ ทุกแบบ ---------- */
 for(const t of Object.keys(SE.TEMPLATES)){
   tpl(t); await sleep(250); dg('G'); await sleep(60); const vp=$('spVp'), cb0=$('sp_combo').parentNode; dg('3D'); await sleep(120);
   const wr=$('sp3dWrap'), b3=$('sp3dBar');
   ok(!wr.hidden&&!b3.hidden&&vp.contains(wr)&&vp.contains(b3)&&vp.dataset.dim==='3d'&&$('sp_combo').parentNode===cb0&&!!vp.querySelector('[data-dg="M"]')&&!!b3.querySelector('.sp-3dv')&&$('spSvg').style.display==='none',t+': 🧊 3D → ภาพ 3D ในกรอบจอภาพเดียวกับ 2D · แถบผล + ชุดแรงไม่ย้ายที่ · แถบมุมมอง 3D อยู่ในกรอบ (v2.14.1)');
   ok(w.SupportUI._st.d3.dg==='G'&&d.querySelector('.sp-dg[data-dg="G"]').classList.contains('active')&&d.querySelector('.sp-dg[data-dg="3D"]').classList.contains('active'),t+': ผลที่เลือกใน 2D (G) ตามไปใน 3D');
   ok(parseFloat($('sp3d').style.height)>=380,t+': จอ 3D สูงเท่ารูป 2D (≥380 px) ไม่กระโดด');
   dg('V'); await sleep(80); ok(!wr.hidden&&w.SupportUI._st.d3.dg==='V',t+': กด V ใน 3D → อยู่ 3D แสดง V');
   dg('3D'); await sleep(100);
   ok(wr.hidden&&b3.hidden&&vp.dataset.dim==='2d'&&$('spSvg').style.display===''&&w.SupportUI._st.diag==='V'&&$('sp_combo').parentNode===cb0,t+': กด 🧊 3D อีกครั้ง → กลับ 2D แสดง V เดิม · แถบคำสั่งอยู่ที่เดิม');
 }
 /* ---------- ② สูตรในช่องตัวเลข ---------- */
 const E=CI.evalExpr; ok(E('2*45+10')===100&&E('300/2')===150&&Math.abs(E('1.2^2')-1.44)<1e-9&&E('(2+3)*4')===20&&E('7.5×2')===15&&E('9÷3')===3&&E('-2^2')===-4,'evalExpr: 2*45+10=100 · 300/2=150 · 1.2^2=1.44 · (2+3)*4=20 · × ÷');
 let bad=0; try{ E('2*/3'); }catch(_){ bad=1; } ok(bad===1,'สูตรผิด 2*/3 → error');
 tpl('T6'); await sleep(300); dg('G'); await sleep(80);
 const fc=$('sp_fc'); fc.focus&&fc.focus(); ev(fc,'focusin'); fc.value='200+40'; ev(fc,'input'); ev(fc,'change'); await sleep(200);
 ok(fc.value==='240'&&fc.dataset.ceNum!==undefined,"ช่อง f'c พิมพ์ 200+40 → 240");
 ev(fc,'focusin'); fc.value='(2+'; ev(fc,'input'); ev(fc,'change'); await sleep(120);
 ok(fc.value==='240'&&/สูตรไม่ถูกต้อง/.test(d.body.textContent),'สูตรผิด → ⚠ สูตรไม่ถูกต้อง · คืนค่าเดิม 240');
 /* ---------- ③ EP ---------- */
 const L=$('sp_p_L'), Lb=$('sp_p_Lb'), EP=$('sp_p_EP');
 ok(!!EP&&Math.abs(+EP.value-((+L.value)-(+Lb.value)))<1e-6,'T6 มีช่อง EP = L − Lb = '+L.value+' − '+Lb.value+' = '+EP.value);
 const Lb0=+Lb.value; ev(EP,'focusin'); EP.value='40'; ev(EP,'input'); ev(EP,'change'); await sleep(300);
 ok(Math.abs(+L.value-(Lb0+40))<1e-6&&Math.abs(U._st.last.cfg.p.L-(Lb0+40))<1e-6,'แก้ EP = 40 → L = Lb + EP = '+L.value+' (คำนวณใหม่)');
 Lb.value=String(Lb0+4); ev(Lb,'input'); ev(Lb,'change'); await sleep(300);
 ok(Math.abs(+EP.value-(+L.value-(Lb0+4)))<1e-6,'แก้ Lb → EP คำนวณใหม่ = '+EP.value);
 const sv=$('spSvg').textContent; ok(/EP = /.test(sv),'รูป 2D แสดงระยะ EP');
 /* ---------- ④ y_t ---------- */
 U.setMounts('T6',[{type:'rcBeam',pos:'side',b:20,h:40,yt:15}]); U.compute(); await sleep(350);
 const yt=$('sp_myt'); ok(!!yt&&yt.closest('.field').style.display!=='none'&&+yt.value===15,'คานข้าง คสล. → ช่อง y_t แสดง = 15');
 ok(/yt = 15/.test($('spSvg').textContent),'รูป 2D แสดงระยะ yt = 15');
 const st=U._st.last, m=SE.mountOf(st.cfg,0), pl=st.pcs[0].pl, mc=SE.mountConcrete(m,'wall',pl,{ha:st.cfg.ha,cedge:st.cfg.cedge}), N=+pl.N;
 ok(Math.abs(mc.cT-(15-N/2))<1e-6&&Math.abs(mc.cB-(40-15-N/2))<1e-6&&Math.abs(mc.cy-5)<1e-6,`mountConcrete: c_บน = 15 − ${N}/2 = ${mc.cT} · c_ล่าง = 40 − 15 − ${N}/2 = ${mc.cB} · cy = 5`);
 ev(yt,'focusin'); yt.value='10+8'; ev(yt,'input'); ev(yt,'change'); await sleep(300);
 ok(SE.mountOf(U._st.last.cfg,0).yt===18,'แก้ y_t ด้วยสูตร 10+8 → เก็บ 18');
 ev(yt,'focusin'); yt.value='15'; ev(yt,'input'); ev(yt,'change'); await sleep(300);
 U.setMounts('T6',[{type:'rcBeam',pos:'side',b:20,h:40}]); U.compute(); await sleep(300); U.sendToAnchor(0); await sleep(500); const y0=w.getBolts().map(b=>b.y); w.showAppTab('support'); await sleep(150);
 U.setMounts('T6',[{type:'rcBeam',pos:'side',b:20,h:40,yt:15}]); U.compute(); await sleep(300);
 U.sendToAnchor(0); await sleep(500); const B=w.getBolts(), ys=B.map(b=>b.y), H=parseFloat($('panelH').value);
 ok(ys.every((v,i)=>Math.abs(v-y0[i]-5)<0.05)&&w.ANCHOR_PLATE_C&&Math.abs(w.ANCHOR_PLATE_C.y-5)<1e-6,'ส่งไป Anchor: yt 20→15 แผ่นเลื่อน h/2 − yt = 5 cm · Anchor y '+y0.join(', ')+' → '+ys.map(v=>v.toFixed(1)).join(', '));
 ok(Math.abs((H/2-Math.max(...ys))-(H/2-Math.max(...ys)))<1e-9&&(H/2-Math.max(...ys))<(H/2+Math.min(...ys)),'c_a บน ('+(H/2-Math.max(...ys)).toFixed(1)+') < c_a ล่าง ('+(H/2+Math.min(...ys)).toFixed(1)+') ตาม yt');
 w.showAppTab('support'); await sleep(200);
 /* ---------- ⑤ ดับเบิลคลิกจุดยึด + popup ---------- */
 const hit=d.querySelector('#spSvg [data-spm-dbl]'); ok(!!hit,'รูปจุดยึดมี hit area ดับเบิลคลิก');
 if(hit){ hit.dispatchEvent(new w.MouseEvent('dblclick',{bubbles:true})); await sleep(150); }
 const mp=$('spMountPop'); ok(!!mp&&!mp.hidden,'ดับเบิลคลิกจุดยึด → popup เปิด');
 ok(!!mp.querySelector('[data-mp-f="yt"]')&&!!mp.querySelector('[data-mp-f="fc"]')&&!!mp.querySelector('[data-mp-fcp]'),"popup จุดยึดมีช่อง y_t และ f'c");
 U.mountClose(); await sleep(60);
 /* ---------- ⑥ ✏️ กำหนดเอง ---------- */
 CI.scan(); const tp=$('sp_ptp'); ok(!!tp&&[...tp.options].some(o=>o.value==='__cus'),'รายการความหนาแผ่นมี ✏️ กำหนดเอง…');
 const v1=CI.add('tp',{t:30}); CI.scan(); ok([...tp.options].some(o=>o.value===v1)&&SE.PLATE_T.includes(3),'เพิ่มความหนา 30 mm → อยู่ในรายการ + PLATE_T');
 const v2=CI.add('bolt',{d:27}); ok(v2==='M27','เพิ่ม Bolt M27');
 const v3=CI.add('asize',{d:30}); const az=$('anchorSize'), AS=w.eval('ANCHOR_SIZES'); ok(!!AS[v3]&&[...az.options].some(o=>o.value===v3)&&AS[v3].Ase>0,'เพิ่ม Anchor '+v3+' → Ase = '+(AS[v3]||{}).Ase);
 tp.value=v1; ev(tp,'change'); await sleep(300); ok(Math.abs(U._st.last.pcs[0].pl.t-3)<1e-6||+tp.value===3,'ใช้ความหนา 30 mm คำนวณ');
 CI.openDlg('tp',tp,()=>{}); await sleep(50); ok(!!$('ceDlg')&&!$('ceDlg').hidden,'เปิดหน้าต่าง ✏️ กำหนดเอง'); CI.closeDlg();
 /* ---------- ⑦ หน้าแก้ไข Anchor มีช่องครบ ---------- */
 const AE=w.AnchorEditor; if(AE){ w.showAppTab('anchor'); await sleep(150); AE.open(); await sleep(250);
   const box=$('aeFull')||d; const has=id=>!!box.querySelector(`[data-mir="${id}"]`);
   ok(has('fc')&&has('concreteCond')&&has('steelGrade')&&has('tauUncr')&&!!box.querySelector('[data-ae-mem]'),"ตัวแก้ไข Anchor มี f'c · สภาพคอนกรีต · เกรด · τ · ปุ่มแก้ Member"); AE.close(false); await sleep(100); }
 CI._reset&&CI._reset(); U.setMounts('T6',[]);
 ok(errors.length===0,'ไม่มี JS error '+errors.slice(0,3).join(' | '));
 console.log(fails?fails+' FAILED':'ALL PASS'); process.exit(fails?1:0);
})().catch(e=>{ console.log('FAIL exception '+(e&&e.stack||e)); process.exit(1); });
