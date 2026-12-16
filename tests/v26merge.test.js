// v2.6: แผ่นยึดผนังซ้อนกัน → แผ่นรวมแผ่นเดียว (T1) · ดับเบิลคลิกทางเลือก Auto ±2 → แก้ไขแล้วใช้ · ดับเบิลคลิกที่ว่างในรูป → หน้าแก้ไขเต็มจอ
const {load}=require(__dirname+'/harness2.js');
const {w,errors}=load(process.argv[2],'https://app.test/index.html'); const d=w.document;
let fails=0; const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m); if(!c) fails++;};
const sleep=ms=>new Promise(r=>setTimeout(r,ms)); const $=id=>d.getElementById(id);
const fire=(el,t)=>el.dispatchEvent(new w.MouseEvent(t,{bubbles:true,cancelable:true}));
const near=(a,b,tol)=>Math.abs(a-b)<=(tol||1e-6)*Math.max(1,Math.abs(b));
(async()=>{
 await sleep(500);
 w.showAppTab('support'); await sleep(150);
 d.querySelector('.sp-tpl[data-tpl="T1"]').click(); await sleep(300);
 { const _b3=d.querySelector('.sp-dg[data-dg="3D"]'); if(w.SupportUI&&w.SupportUI._st&&w.SupportUI._st.diag==='3D'&&_b3){ _b3.click(); await sleep(250); } }
 const U=w.SupportUI, SE=w.SupportEngine, SEd=w.SupportEditor;
 ok(typeof SE.plateGap==='function'&&typeof SE.mergeForces==='function'&&typeof SE.mergedPlateCheck==='function','engine: plateGap / mergeForces / mergedPlateCheck');
 ok(near(SE.plateGap(0,30,20,20),-5)&&near(SE.plateGap(0,30,50,20),25),'plateGap: แผ่น N30@0 กับ N20@20 → −5 cm (ซ้อน) · @50 → +25 cm');
 let mi=U.mergeInfo(); ok(mi&&mi.gap>=10&&!mi.on&&U._st.last.pcs.length===2,`T1 ค่าเริ่มต้น: ช่องว่าง ${mi.gap.toFixed(1)} cm → แยก 2 แผ่น`);
 ok(!!$('spMergeIn')&&$('spMergeIn').dataset.on==='0'&&$('spMergeIn').querySelectorAll('[data-spm]').length===3,'การ์ดแผ่นยึด: กล่อง 🔗 แผ่นรวม + ปุ่ม รวม/แยก/อัตโนมัติ');
 // ลด H → ซ้อนกัน
 const h=$('sp_p_H'); h.value='20'; h.dispatchEvent(new w.Event('input',{bubbles:true})); await sleep(400); U.compute(); await sleep(200);
 mi=U.mergeInfo(); let L=U._st.last, p=L.pcs[0];
 ok(mi.gap<0&&mi.on&&mi.mode==='',`H = 20 cm → ซ้อนกัน ${(-mi.gap).toFixed(1)} cm → โหมดอัตโนมัติใช้แผ่นรวม`);
 ok(L.pcs.length===1&&p.merged&&p.parts.length===2&&p.parts.map(q=>q.id).join()==='A,D','ผลลัพธ์มีแผ่นเดียว (แผ่นรวม A + D)');
 ok(near(p.pl.yc,(mi.lo+mi.hi)/2)&&p.pl.N>=mi.hi-mi.lo,`ศูนย์แผ่น y_c = ${p.pl.yc.toFixed(2)} cm · N ${p.pl.N} ≥ ช่วงชิ้นส่วน ${(mi.hi-mi.lo).toFixed(1)} cm`);
 // คำนวณมือ: แรงรวม (Combination วิกฤต)
 const cid=p.w.combo.id, RA=L.an.res[cid].reactions.A, RD=L.an.res[cid].reactions.D, yc=p.pl.yc, H=20;
 const Mh=Math.abs((RA.Mz||0)+(RD.Mz||0)-((0-yc)*RA.Rx+(H-yc)*RD.Rx));
 ok(near(p.w.pf.P,RA.Rx+RD.Rx,1e-9)&&near(p.w.pf.V,Math.abs(RA.Ry+RD.Ry),1e-9)&&near(p.w.pf.M,Mh,1e-9),`${cid}: P = ${(RA.Rx+RD.Rx).toFixed(1)} · V = |${RA.Ry.toFixed(0)} + ${RD.Ry.toFixed(0)}| = ${p.w.pf.V.toFixed(0)} · M = |ΣM − Σe·Rx| = ${Mh.toFixed(0)} kg·cm`);
 if(Math.abs(RA.Rx+RD.Rx)<1e-6&&!RA.Mz&&!RD.Mz) ok(near(Mh,H*Math.abs(RD.Rx),1e-9),`ข้อต่อ Pin: แรงคู่ M = H·|Rx| = 20 × ${Math.abs(RD.Rx).toFixed(0)} = ${(H*Math.abs(RD.Rx)).toFixed(0)} kg·cm (ไม่ขึ้นกับ y_c)`);
 const pc=p.w.pc, tt=pc.steps.find(s=>/แรงดึง/.test(s.t)&&/2\.11/.test(s.h||''));
 ok(pc.treq>0&&pc.treq<=p.pl.tp+1e-9&&near(pc.treq,Math.max(pc.tb||0,pc.tt||0),1e-9),`t_req = max(t_b ${(pc.tb||0).toFixed(3)}, t_t ${(pc.tt||0).toFixed(3)}) = ${pc.treq.toFixed(3)} ≤ t ${p.pl.tp} cm`);
 ok(pc.steps.some(s=>/สมดุล|รวมแรง/.test(s.t)),'รายการคำนวณมีขั้น “รวมแรงเข้าศูนย์แผ่น”');
 ok(p.wOk&&p.w.wc&&p.w.wc.part,`รอยเชื่อมตรวจแยกทีละจุด: วิกฤตที่ ${p.w.wc.part} Ratio ${p.w.wc.ratio.toFixed(3)}`);
 // ตารางเทียบ
 const C=U.mergeCompare(); const cmp=$('spMergeCmp');
 ok(C&&C.S.n===2&&C.M.n===1&&cmp&&cmp.querySelectorAll('tr').length===8,`ตารางเทียบ: แยก Ratio ${C.S.ratio.toFixed(3)} ${C.S.kg.toFixed(2)} kg ${C.S.nA} ดอก / รวม Ratio ${C.M.ratio.toFixed(3)} ${C.M.kg.toFixed(2)} kg ${C.M.nA} ดอก`);
 ok(near(C.M.kg,p.pl.B*p.pl.N*p.pl.tp*0.00785),`น้ำหนักแผ่นรวม = ${p.pl.B}×${p.pl.N}×${p.pl.tp}×0.00785 = ${C.M.kg.toFixed(2)} kg`);
 ok(!!d.querySelector('#spSvg .sp-pmerge')||!!d.querySelector('.sp-pmerge'),'รูป 2D: แผ่นรวมสีม่วง');
 // แยกกลับ
 fire(cmp.querySelector('[data-spm="0"]'),'click'); await sleep(300); L=U._st.last;
 ok($('sp_merge').value==='0'&&L.pcs.length===2&&!L.pcs[0].merged,'↔ แยกกลับเป็น 2 แผ่น → 2 แผ่น A, D');
 ok(/ซ้อนกัน/.test(($('spMergeStat')||{}).textContent||'')&&!!$('spMergeCmp'),'ยังแสดงคำเตือนซ้อนกันและตารางเทียบ');
 // รวมเอง + ล็อกค่า
 fire($('spMergeIn').querySelector('[data-spm="1"]'),'click'); await sleep(300); L=U._st.last;
 ok($('sp_merge').value==='1'&&L.pcs[0].merged,'🔗 รวมเป็นแผ่นเดียว (เลือกเอง)');
 fire($('spMergeIn').querySelector('[data-spm=""]'),'click'); await sleep(300);
 ok($('sp_merge').value===''&&U._st.last.pcs[0].merged,'⚙️ อัตโนมัติ → ซ้อนอยู่จึงยังรวม');
 // H กลับ 50 → แยกเอง
 h.value='50'; h.dispatchEvent(new w.Event('input',{bubbles:true})); await sleep(400); U.compute(); await sleep(200);
 ok(U._st.last.pcs.length===2&&!U.mergeInfo().on,'H = 50 cm → ห่างพอ โหมดอัตโนมัติกลับเป็น 2 แผ่น');
 // ดับเบิลคลิกที่ว่างในรูป 2D Support → หน้าแก้ไขเต็มจอ
 const sv=$('spSvg'); fire(sv,'dblclick'); await sleep(80);
 ok(SEd.isOpen,'Support: ดับเบิลคลิกที่ว่างในรูป 2D → หน้าแก้ไขเต็มจอ');
 SEd.close(true); await sleep(40);
 ok(!SEd.isOpen,'ปิดหน้าแก้ไข Support');
 // ----- Anchor: ทางเลือก Auto ±2 → ดับเบิลคลิกแก้ไข -----
 w.showAppTab('anchor'); await sleep(100); w.update();
 $('anchorType').value='Adhesive'; $('fc').value=240; $('panelW').value=120; $('panelH').value=120; $('ha').value=30; $('concreteCond').value='cracked';
 [...d.querySelectorAll('#lcTable tbody tr')].forEach((r,i)=>{ r.querySelector('.lc-Nua').value=i?1800:3000; r.querySelector('.lc-Vua').value=i?1800:1500; }); w.update();
 const AL=w.AnchorLayout, AE=w.AnchorEditor;
 fire($('lyOptRun'),'click'); await sleep(50); const S=AL.options();
 ok(S&&S.list.length>=2&&typeof AL.editOption==='function','มีชุดทางเลือก '+(S&&S.list.length)+' แบบ');
 const box=$('lyOpts'); ok(box.querySelectorAll('[data-opt="edit"]').length===S.list.length,'การ์ดทุกใบมีปุ่ม ✏️ แก้ไขแล้วใช้');
 const snap=()=>JSON.stringify([...d.querySelectorAll('.bx,.by')].map(e=>e.value))+$('anchorSize').value+$('hef').value+$('p3B').value+$('p3N').value;
 const s0=snap(); const i=S.list.findIndex(o=>!o.auto); const o=S.list[i];
 fire(box.querySelector(`.opt-card[data-i="${i}"]`),'dblclick'); await sleep(80);
 ok(AE.isOpen&&!$('aeOptBar').hidden&&/ใช้ในแบบ/.test($('aeOptBar').textContent),'ดับเบิลคลิกการ์ด → หน้าแก้ไข Anchor เต็มจอ + แถบ ① ② 🔄 ③ ✔ ใช้ในแบบ');
 ok($('anchorSize').value===o.size&&d.querySelectorAll('.bx').length===o.n,`ค่าทางเลือกถูกนำมาให้แก้: ${o.n} × ${o.size}`);
 // ยกเลิก → กลับค่าเดิม
 fire([...$('aeOptBar').querySelectorAll('[data-aeb]')].find(b=>/ยกเลิก/.test(b.textContent)),'click'); await sleep(80);
 ok(!AE.isOpen&&snap()===s0&&!S.editing,'↩ ยกเลิก → ปิด และคืนค่าเดิมทุกค่า');
 // ใช้ในแบบ
 fire(box.querySelector(`.opt-card[data-i="${i}"]`),'dblclick'); await sleep(80);
 const hef=$('hef'); hef.value=String(+o.hef+1); hef.dispatchEvent(new w.Event('input',{bubbles:true})); await sleep(30);
 fire([...$('aeOptBar').querySelectorAll('[data-aeb]')].find(b=>/ใช้ในแบบ/.test(b.textContent)),'click'); await sleep(150);
 if(AE.isOpen) AE.close(true); await sleep(40);
 ok(!AE.isOpen&&$('anchorSize').value===o.size&&near(+$('hef').value,+o.hef+1)&&!S.editing,`✔ ใช้ในแบบ → ใช้ ${o.size} h_ef ${(+o.hef+1)} cm (ค่าที่แก้) เป็นแบบหลัก`);
 // ดับเบิลคลิกที่ว่างในรูป 2D Anchor
 const dp=$('dualPlan')||$('diagram'); fire(dp,'dblclick'); await sleep(80);
 ok(AE.isOpen,'Anchor: ดับเบิลคลิกที่ว่างในรูป 2D → หน้าแก้ไขเต็มจอ');
 AE.close(true);
 ok(errors.length===0,'no runtime errors'+(errors.length?': '+errors.slice(0,3).join(' | '):''));
 console.log(fails?`\n${fails} FAILED`:'\nALL PASS'); process.exit(fails?1:0);
})().catch(e=>{ console.log('FAIL exception '+(e&&e.stack)); process.exit(1); });
