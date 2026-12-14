// v2.5.4: ชุดทางเลือกการออกแบบ (Auto ±2) + แผ่นเหล็กครอบ Bolt
const {load}=require(__dirname+'/harness2.js');
const {w,errors}=load(process.argv[2],'https://app.test/index.html'); const d=w.document;
let fails=0; const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m); if(!c) fails++;};
const sleep=ms=>new Promise(r=>setTimeout(r,ms)); const $=id=>d.getElementById(id);
const click=el=>el.dispatchEvent(new w.MouseEvent('click',{bubbles:true,cancelable:true}));
(async()=>{
 await sleep(500); w.update();
 const AL=w.AnchorLayout; ok(!!AL&&typeof AL.designOptions==='function'&&typeof AL.useOption==='function','AnchorLayout.designOptions / useOption พร้อม');
 ok(!!$('lyOptRun')&&/Auto ±2/.test($('lyOptRun').textContent),'ปุ่ม 🔀 เปรียบเทียบทางเลือก (Auto ±2) อยู่ในการ์ดจัดเรียง');
 // ตั้งกรณี: Adhesive M12 ตอม่อ 120×120 ha 30 · แรง 3,000 / 1,500 kg
 $('anchorType').value='Adhesive'; $('fc').value=240; $('panelW').value=120; $('panelH').value=120; $('ha').value=30; $('concreteCond').value='cracked';
 const tr=[...d.querySelectorAll('#lcTable tbody tr')]; tr.forEach((r,i)=>{ r.querySelector('.lc-Nua').value=i?1800:3000; r.querySelector('.lc-Vua').value=i?1800:1500; });
 w.update();
 const snap=()=>JSON.stringify([...d.querySelectorAll('.bx,.by')].map(e=>e.value))+$('anchorSize').value+$('hef').value+$('p3B').value+$('p3N').value;
 const s0=snap();
 const t0=Date.now(); click($('lyOptRun')); const S=AL.options(); const dt=Date.now()-t0;
 ok(S&&S.list&&S.list.length>=3,`ได้ทางเลือก ${S&&S.list.length} แบบ (ค้นหา ${S&&S.r.evals} แบบ ${dt} ms)`);
 ok(snap()===s0,'การค้นหาทางเลือกไม่เปลี่ยนค่าที่ป้อนอยู่');
 const L=S.list, ai=L.findIndex(o=>o.auto);
 ok(ai>=0,'มีแบบ Auto (แนะนำ) ในชุด');
 const ad=AL.autoDesign({quiet:true}); const auto=L[ai];
 ok(ad&&!ad.fail&&ad.size===auto.size&&Math.abs(ad.hef-auto.hef)<1e-6&&ad.n===auto.n,`แบบ Auto ตรงกับ ⚙️ ปรับอัตโนมัติ (${auto.pat} ${auto.n}×${auto.size} hef ${auto.hef} = ${ad.n}×${ad.size} hef ${ad.hef})`);
 // คืนค่าเดิมก่อนตรวจต่อ (autoDesign เปลี่ยนค่า) แล้วค้นใหม่
 AL.designOptions(); const S2=AL.options();
 ok(L.every((o,i)=>i===0||o.n>=L[i-1].n),'เรียงตามจำนวน Anchor น้อย → มาก: '+L.map(o=>o.n+'×'+o.size).join(', '));
 ok(L.length<=5&&L.filter(o=>o.rank<0).length<=2&&L.some(o=>o.auto),'ชุดไม่เกิน 5 แบบ (Auto + ทางเลือก, ดอกน้อยกว่าไม่เกิน 2): '+L.map(o=>o.rank).join(','));
 ok(L.every(o=>o.dcr<=1+1e-9),'ทุกทางเลือก DCR ≤ 1.0: '+L.map(o=>o.dcr.toFixed(3)).join(', '));
 // ตรวจความหนาแผ่นมือ: t = 2.11√(T·x/(b·Fy))
 const o=L[ai];
 ok(o.t>=o.tReq-1e-9||o.tReq>o.t&&/✗/.test($('lyOpts').innerHTML),`แผ่น t ${o.t} cm vs t ที่ต้องการ ${o.tReq.toFixed(2)} cm (${o.tTxt.replace(/<[^>]+>/g,'')})`);
 { const Nmax=3000, n=o.n, far=Math.max(...o.bolts.map(b=>Math.abs(b[0]))), row=o.bolts.filter(b=>Math.abs(b[0]-far)<0.05).length, x=far, b=o.N;
   const hand=2.11*Math.sqrt(row*Nmax/n*x/(b*o.Fy)); ok(o.tReq>=hand-1e-6,`ตรวจมือแกน X: 2.11√(${row}×${Nmax}/${n}×${x}/(${b}×${o.Fy})) = ${hand.toFixed(3)} ≤ t_req ${o.tReq.toFixed(3)}`); }
 // BOQ มือ
 { const q=o.boq, da={M8:0.8,M10:1.0,M12:1.2,M16:1.6,M20:2.0,M24:2.4}[o.size];
   ok(Math.abs(q.wPl-o.B*o.N*o.t*7.85e-3)<1e-6,`น้ำหนักแผ่น = ${o.B}×${o.N}×${o.t}×0.00785 = ${q.wPl.toFixed(2)} kg`);
   const d0=da+(da<=1.2?0.2:0.4); ok(Math.abs(q.glue-Math.PI/4*(d0*d0-da*da)*o.hef*o.n*1.2)<1e-6,`กาว = π/4(${d0}²−${da}²)×${o.hef}×${o.n}×1.2 = ${q.glue.toFixed(1)} ml`);
   ok(q.Lr>=o.hef+o.t,`ความยาว Anchor ${q.Lr} ≥ h_ef + t`); }
 const html=$('lyOpts').innerHTML;
 ok($('lyOpts').style.display!=='none'&&d.querySelectorAll('#lyOpts .opt-card').length===L.length&&d.querySelectorAll('#lyOpts .opt-svg').length===L.length,'การ์ดทางเลือกพร้อมรูปผังครบทุกแบบ');
 ok(/น้ำหนักแผ่นเหล็ก/.test(html)&&/กาว Adhesive/.test(html)&&/รูเจาะ/.test(html)&&/DCR สูงสุด/.test(html)&&/opt-best/.test(html),'ตารางเปรียบเทียบมี DCR · วัสดุ · ไฮไลต์ค่าดีที่สุด');
 // กดเลือกการ์ด → ไฮไลต์ · กด ✔ ใช้แบบนี้
 const pickI=L.findIndex(x=>!x.auto);
 click(d.querySelector(`#lyOpts .opt-card[data-i="${pickI}"]`)); ok(d.querySelector(`#lyOpts .opt-card[data-i="${pickI}"]`).classList.contains('sel'),'คลิกการ์ด → ไฮไลต์สีชมพู');
 click(d.querySelector(`#lyOpts .opt-use[data-i="${pickI}"]`)); await sleep(30);
 const A=w.calculateAll(), P=L[pickI];
 ok($('anchorSize').value===P.size&&Math.abs(+$('hef').value-P.hef)<1e-6&&d.querySelectorAll('#coordTable tbody tr').length===P.n,`✔ ใช้แบบนี้ → ${P.n} × ${P.size} hef ${P.hef} ถูกนำไปใช้`);
 ok(A.allOk&&Math.abs(Math.max(...A.list.map(x=>x.dcr))-P.dcr)<1e-6,`คำนวณใหม่ DCR ${Math.max(...A.list.map(x=>x.dcr)).toFixed(3)} = ค่าในตาราง ${P.dcr.toFixed(3)}`);
 ok(+$('p3T').value===P.t&&Math.abs(+$('p3B').value-P.B)<1e-6,'แผ่นเหล็ก B × t ตามทางเลือก');
 ok(AL.lock().size&&AL.lock().hef,'ค่าที่ใช้ถูก 🔒 ไว้ (ไม่ถูก Auto ทับ)');
 ok(AL.plateEdgeNow()>=AL.plateEdgeMin(+({M8:0.8,M10:1.0,M12:1.2,M16:1.6,M20:2.0,M24:2.4}[P.size]))-1e-6,'Bolt อยู่ในแผ่นและห่างขอบแผ่นตามเกณฑ์');
 click(d.querySelector('#lyOpts [data-opt="close"]')); ok($('lyOpts').style.display==='none','ปิดชุดทางเลือกได้');

 /* ---- กรณีรูปที่แจ้ง: กลุ่ม 2×2 เยื้อง oy 12.5 จากศูนย์แผ่น 38×38 → Bolt หลุดแผ่น ---- */
 const setB=pts=>{ const tb=d.querySelector('#coordTable tbody'); tb.innerHTML=''; pts.forEach(([x,y])=>tb.appendChild(w.boltRow(x,y))); w.renumberBolts(); };
 $('anchorType').value='Adhesive'; $('anchorSize').value='M12'; w.applySizePreset(); $('hef').value=11; $('panelW').value=100; $('panelH').value=95; $('ha').value=20;
 w.ANCHOR_PLATE_C={x:0,y:0}; w.ANCHOR3D_MEMBER=null; setB([[-16.5,-4],[16.5,-4],[-16.5,29],[16.5,29]]); $('p3B').value=38; $('p3N').value=38; $('p3T').value=2; w.update();
 ok(AL.plateEdgeNow()<0,`จำลองรูป: ระยะ Bolt ถึงขอบแผ่น = ${AL.plateEdgeNow().toFixed(1)} cm (หลุดแผ่น)`);
 const fixTxt=[...d.querySelectorAll('#lyCheck .ly-fix')].map(e=>e.textContent).join(' | ');
 ok(/ครอบ/.test(fixTxt),'มีปุ่มแก้ "จัดแผ่นให้ครอบ Bolt"');
 const fb=[...d.querySelectorAll('#lyCheck .ly-fix')].find(e=>/ครอบ Bolt|ครอบทุกดอก/.test(e.textContent)); click(fb.querySelector('.ly-apply')); await sleep(20);
 ok(AL.plateEdgeNow()>=2.5-1e-6,`กดแก้แล้ว e = ${AL.plateEdgeNow().toFixed(2)} cm ≥ 2.5 · แผ่น ${$('p3B').value}×${$('p3N').value} ศูนย์ (${w.ANCHOR_PLATE_C.x},${w.ANCHOR_PLATE_C.y})`);
 // ผังกริดเยื้อง + ⚙️ ปรับอัตโนมัติ → แผ่นต้องครอบด้วย (รวม o_y)
 w.ANCHOR_PLATE_C={x:0,y:0}; setB([[-16.5,-4],[16.5,-4],[-16.5,29],[16.5,29]]); $('p3B').value=38; $('p3N').value=38; w.update();
 const r=AL.autoDesign({quiet:true}); w.update();
 ok(r&&!r.fail&&AL.plateEdgeNow()>=AL.plateEdgeMin(1.2)-1e-6,`⚙️ ปรับอัตโนมัติกับกลุ่มเยื้อง → Bolt ห่างขอบแผ่น ${AL.plateEdgeNow().toFixed(2)} cm (${r&&r.n}×${r&&r.size}, แผ่น ${$('p3B').value}×${$('p3N').value})`);
 const realErr=errors.filter(e=>!/getContext|Not implemented/.test(e));
 ok(!realErr.length,'ไม่มี JS error '+realErr.slice(0,2).join(' | '));
 console.log(fails?`${fails} FAIL`:'ALL PASS'); process.exit(fails?1:0);
})();
