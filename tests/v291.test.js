// v2.9.1: ส่งค่ากลับ Anchor → Support (แผ่น B·N·t · จำนวน Anchor · f'c · ha) · แรง Support → Anchor ซิงก์อัตโนมัติ · ชุดคำสั่งหน้าแก้ไข Anchor กลุ่มเดียว
const {load}=require(__dirname+'/harness2.js');
const {w,errors}=load(process.argv[2],'https://app.test/index.html'); const d=w.document;
let fails=0; const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m); if(!c) fails++;};
const sleep=ms=>new Promise(r=>setTimeout(r,ms)); const $=id=>d.getElementById(id);
const ev=(el,t)=>el.dispatchEvent(new w.Event(t,{bubbles:true}));
(async()=>{
 await sleep(600);
 /* v2.9.8: ทดสอบนี้เขียนสำหรับ AISC 360-22 LRFD + ASCE 7 (ค่าเริ่มต้นใหม่คือ ASD 89 + กฎกระทรวง) */ { const _m=w.document.getElementById('sp_method'), _a=w.document.getElementById('sp_aset'); if(_m&&_a){ _m.value='LRFD'; _a.value='ACI'; _m.dispatchEvent(new w.Event('change',{bubbles:true})); await new Promise(r=>setTimeout(r,300)); } }
 const SS=w.SupportSend, AS=w.AnchorSync, U=w.SupportUI, AP=w.AnchorPoints; SS.step=0; SS.delay=0;
 ok(!!AS&&typeof AS.toSupport==='function'&&typeof U.lcRows==='function','มีโมดูล AnchorSync + SupportUI.lcRows');
 /* ยังไม่เชื่อม → ปุ่มส่งกลับใช้ไม่ได้ */
 ok(AS.toSupport({stay:true})===null,'ยังไม่ได้รับค่าจาก Support → ส่งกลับไม่ได้ (แจ้งเตือน)');
 /* ---------- จุดเดียว: T2 ---------- */
 w.showAppTab('support'); await sleep(100);
 d.querySelector('.sp-tpl[data-tpl="T2"]').click(); await sleep(250); { const _b3=d.querySelector('.sp-dg[data-dg="3D"]'); if(w.SupportUI&&w.SupportUI._st&&w.SupportUI._st.diag==='3D'&&_b3){ _b3.click(); await sleep(250); } }
 d.querySelector('.sp-mode[data-mode="design"]').click(); await sleep(300);
 const L=U._st.last, p0=L.pcs[0]; ok(L.pcs.length===1,'T2 มี 1 แผ่นยึด ('+p0.label+')');
 SS.open(0,'one'); await sleep(30); d.querySelector('#ssPop [data-ss="ok"]').click(); await sleep(150);
 ok(d.querySelector('.app-tab.active').dataset.tab==='anchor'&&!!SS.state.sent,'🚀 ส่งไป Anchor → หน้า Anchor + เชื่อมแล้ว');
 const bar=$('ssBack'); ok(bar.classList.contains('on')&&!!bar.querySelector('[data-ssb="sync"]')&&!!bar.querySelector('[data-ssb="pull"]')&&!bar.querySelector('[data-ssb="sync"]').disabled,'ปุ่มลอย: ↩ ย้อนกลับ · ⇄ ส่งค่ากลับ Support · 🔄 ดึงแรง');
 const rows0=U.lcRows(0), lc0=[...d.querySelectorAll('#lcTable tbody tr')];
 ok(rows0.length===lc0.length&&+lc0[0].querySelector('.lc-Nua').value===rows0[0].Nua,`แรงที่รับมา ${rows0.length} Load Case = แรงจาก Support (N_ua ${rows0[0].Nua} kg)`);
 /* แก้แผ่นในหน้า Anchor แล้วส่งกลับ */
 const wall=p0.face==='wall', B1=p0.pl.B+5, N1=p0.pl.N+5;
 const setA=(id,v)=>{ const e=$(id); e.value=String(v); ev(e,'input'); ev(e,'change'); };
 setA('p3B',wall?B1:N1); setA('p3N',wall?N1:B1); setA('p3T',2.0); setA('fc',280); w.update(); await sleep(60);
 const nb=d.querySelectorAll('#coordTable tbody tr').length;
 const r=AS.toSupport(); await sleep(250);
 const L2=U._st.last.pcs[0].pl;
 ok(r&&L2.B===B1&&L2.N===N1&&Math.abs(L2.tp-2.0)<1e-9,`⇄ ส่งค่ากลับ: Support แผ่น ${p0.label} = ${L2.B}×${L2.N}×${L2.tp*10} มม. (เดิม ${p0.pl.B}×${p0.pl.N}×${p0.pl.tp*10})`);
 ok(U._st.last.pcs[0].pl.fc===280&&(U.mountsOf(U._st.tpl)[U._st.last.pcs[0].idx|0]||{}).fc===280,"f'c ส่งกลับ = 280 ksc (เก็บเป็น f'c ของจุดยึดนั้น v2.9.12)");
 ok(nb%2===0?L2.nPerRow===nb/2:true,`จำนวน Anchor ${nb} ดอก → ${L2.nPerRow} ดอก/แถว`);
 ok(U._st.lock.sp_pB&&U._st.lock.sp_pN&&U._st.lock.sp_ptp,'ค่าที่รับกลับถูก 🔒 ล็อก (ออกแบบอัตโนมัติไม่ทับ)');
 ok(d.querySelector('.app-tab.active').dataset.tab==='support','หลังส่งกลับ → เปิดหน้า Support (รูปคำนวณใหม่)');
 const ab=$('asyBar'); ok(ab&&!ab.hidden&&/รับค่าจาก Anchor/.test(ab.textContent)&&/→/.test(ab.textContent),'แถบ ⇄ เชื่อมกับ Anchor แสดงค่าที่เปลี่ยน: '+ab.querySelector('.asy-msg').textContent.slice(0,90));
 /* แรงไปมา: แก้แรงใน Support → ตาราง Anchor อัปเดตเอง */
 const ld=d.querySelector('.sp-ld'); const v0=+ld.value; ld.value=String(v0*2+50); ev(ld,'input'); U.compute(); await sleep(900);
 const rows1=U.lcRows(0), lc1=[...d.querySelectorAll('#lcTable tbody tr')];
 ok(JSON.stringify(rows1.map(x=>x.Nua))!==JSON.stringify(rows0.map(x=>x.Nua))||JSON.stringify(rows1.map(x=>x.Vua))!==JSON.stringify(rows0.map(x=>x.Vua)),'แก้แรงใน Support → แรงที่จุดยึดเปลี่ยน');
 ok(lc1.length===rows1.length&&lc1.every((tr,i)=>+tr.querySelector('.lc-Nua').value===rows1[i].Nua&&+tr.querySelector('.lc-Vua').value===rows1[i].Vua),'ซิงก์อัตโนมัติ: ตาราง Load Case หน้า Anchor = แรงใหม่ทันที');
 ok($('anchorSize').value===r.anc.size,'ซิงก์แรงไม่แตะขนาด Anchor ที่เลือกในหน้า Anchor ('+$('anchorSize').value+')');
 /* แก้แรงเองในหน้า Anchor → ไม่ทับ */
 const n1=lc1[0].querySelector('.lc-Nua'); n1.value='1234'; ev(n1,'input');
 ld.value=String(v0); ev(ld,'input'); U.compute(); await sleep(500);
 ok(d.querySelector('#lcTable tbody tr .lc-Nua').value==='1234'&&AS.state.edited,'แรงที่แก้เองในหน้า Anchor ไม่ถูกทับ + แจ้งเตือน');
 AS.pull(true); await sleep(60); ok(+d.querySelector('#lcTable tbody tr .lc-Nua').value===U.lcRows(0)[0].Nua&&!AS.state.edited,'🔄 ดึงแรง → ใช้แรงล่าสุดจาก Support');
 AS.setAuto(false); ld.value=String(v0*3); ev(ld,'input'); U.compute(); await sleep(150);
 ok(+d.querySelector('#lcTable tbody tr .lc-Nua').value!==U.lcRows(0)[0].Nua||U.lcRows(0)[0].Nua===0,'ปิดซิงก์อัตโนมัติ → ไม่ส่งแรงเอง'); AS.setAuto(true); await sleep(150);
 ok(+d.querySelector('#lcTable tbody tr .lc-Nua').value===U.lcRows(0)[0].Nua,'เปิดซิงก์อีกครั้ง → ส่งแรงล่าสุด');
 /* ---------- หลายจุด: T3 ---------- */
 w.showAppTab('support'); await sleep(80);
 d.querySelector('.sp-tpl[data-tpl="T3"]').click(); await sleep(300); { const _b3=d.querySelector('.sp-dg[data-dg="3D"]'); if(w.SupportUI&&w.SupportUI._st&&w.SupportUI._st.diag==='3D'&&_b3){ _b3.click(); await sleep(250); } }
 SS.open(0,'all'); await sleep(30); d.querySelector('#ssPop [data-ss="ok"]').click(); await sleep(250);
 ok(AP.state.list.length===2&&AS.plates().length===2,'T3 ส่งทุกจุด → เชื่อม 2 จุด');
 AP.select(1); await sleep(80); setA('p3T',2.5); w.update(); await sleep(60);
 AS.toSupport({stay:true}); await sleep(250);
 const pc3=U._st.last.pcs; ok(pc3.length>=1&&Math.abs((pc3[1]||pc3[0]).pl.tp-2.5)<1e-9,`จุดที่ 2 (${(pc3[1]||pc3[0]).label}) t = 25 มม. ส่งกลับแล้ว`);
 ok(AP.state.list.every((pt,k)=>pt.s.lcs.length===U.lcRows(k).length&&+pt.s.lcs[0].Nua===U.lcRows(k)[0].Nua),'แรงทุกจุดใน Anchor = แรงจาก Model ใหม่');
 /* ---------- ชุดคำสั่งหน้าแก้ไข Anchor ---------- */
 const AE=w.AnchorEditor; AE.open(); await sleep(60);
 const C=$('aeCmds'), gl=[...C.querySelectorAll('.ae-cg>small')].map(x=>x.textContent);
 ok(gl.join('|')==='ออกแบบ · ตรวจสอบ · ส่ง Support|ปิด','ชุดคำสั่งกลุ่มเดียว (v2.14.8 มุมมอง 3D ย้ายเข้ากรอบรูป): '+gl.join(' · '));
 const ae=$('aeFull'); const cnt=k=>ae.querySelectorAll(`[data-ae="${k}"]`).length;
 ok(cnt('upd')===1&&cnt('auto')===1&&cnt('close')===1&&C.contains(ae.querySelector('[data-ae="close"]')),'ไม่มีปุ่มซ้ำ: 🔄 อัปเดต · ⚙️ ปรับอัตโนมัติ · ✔ ปิด อย่างละ 1 ปุ่ม');
 { const v3=ae.querySelector('.ae-3d .ae-3dv'); ok(ae.querySelectorAll('[data-aev]').length===4&&!ae.querySelector('.ae-3dbar')&&v3&&[...ae.querySelectorAll('[data-aev]')].every(b=>v3.contains(b))&&!C.querySelector('[data-aev]'),'มุมมอง 3D อยู่ในกรอบรูป 3D (v2.14.8) ไม่ซ้ำในชุดคำสั่ง'); }
 ok(!C.querySelector('[data-ae="sync"]').disabled&&!C.querySelector('[data-ae="pull"]').disabled,'เพิ่ม ⇄ ส่งค่ากลับ Support · 🔄 ดึงแรงจาก Support (ใช้ได้เมื่อเชื่อมอยู่)');
 $('aeProps').querySelector('[data-aest="3"]').click(); await sleep(30); ok(!$('aeProps').querySelector('[data-aest-p="3"] [data-ae]')&&/ชุดคำสั่งด้านบน/.test($('aeProps').textContent),'ขั้น ③ ไม่มีปุ่มซ้ำ → ชี้ไปชุดคำสั่ง');
 setA('p3T',3.2); C.querySelector('[data-ae="sync"]').click(); await sleep(300);
 ok(!AE.isOpen&&d.querySelector('.app-tab.active').dataset.tab==='support'&&U._st.last.pcs.some(p=>Math.abs(p.pl.tp-3.2)<1e-9),'กด ⇄ ในหน้าแก้ไข → ปิด + ส่งค่ากลับ Support (t = 32 มม.)');
 /* ยกเลิกการเชื่อม */
 w.showAppTab('anchor'); await sleep(40); $('ssBack').querySelector('[data-ssb="x"]').click(); await sleep(20);
 ok(!SS.state.sent&&$('aeCmds').querySelector('[data-ae="pull"]').disabled&&!$('aeCmds').querySelector('[data-ae="sync"]').disabled,'✕ ยกเลิกการเชื่อม → ปุ่มดึงแรงปิด · ปุ่มส่งยังใช้ได้ (เลือกจุดใหม่)');
 const real=errors.filter(e=>!/getContext|not implemented/i.test(e)); ok(!real.length,'ไม่มี error ('+real.slice(0,2).join(' | ')+')');
 console.log(fails?`${fails} FAILED`:'ALL PASS'); process.exit(fails?1:0);
})();
