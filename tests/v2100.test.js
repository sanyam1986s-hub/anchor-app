// v2.10.0: Support ท่อดับเพลิง/ท่อสตีม แบบ 7–9 · อุปกรณ์รับท่อ (MSS SP-58) · Sway brace (NFPA 13) · Spring hanger
//          · รายการคำนวณ/BOQ ใน Doc center · หน้าเลือกแบบ Support (Gallery)
const {load}=require(__dirname+'/harness2.js');
const {w,errors}=load(process.argv[2],'https://app.test/index.html'); const d=w.document;
let fails=0; const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m); if(!c) fails++;};
const sleep=ms=>new Promise(r=>setTimeout(r,ms)); const $=id=>d.getElementById(id);
const ev=(el,t)=>el.dispatchEvent(new w.Event(t,{bubbles:true}));
(async()=>{
 await sleep(800); const U=w.SupportUI, SE=w.SupportEngine, SP=w.SupportPipe, DC=w.DocCenter, G=w.SupportGallery;
 /* ① ข้อมูลแบบ + กลุ่ม */
 ok(['T7','T8','T9'].every(k=>SE.TEMPLATES[k])&&SE.TPL_GROUPS.length===3,'มีแบบ 7–9 และกลุ่มงาน 3 กลุ่ม (ทั่วไป · ดับเพลิง · สตีม)');
 ok(Object.keys(SE.TEMPLATES).every(k=>SE.TPL_GROUPS.some(g=>g.k===SE.TEMPLATES[k].grp)),'ทุกแบบ (T1–T9) อยู่ในกลุ่มใดกลุ่มหนึ่ง');
 /* ② ฟังก์ชันวัสดุ/อุปกรณ์ (แทนค่าตรวจมือ) */
 const rc=SP.rodCap(12,Object.keys(SP.ROD_GRADES).find(k=>/A36/.test(k)));
 ok(rc&&Math.abs(rc.Ab-1.131)<0.01&&Math.abs(rc.phiRn-0.75*0.75*4080*rc.Ab)<1,`เกลียวแขวน M12 A36: Ab ${rc&&rc.Ab.toFixed(3)} cm² · φRn = 0.75×0.75×4080×Ab = ${rc&&rc.phiRn.toFixed(0)} kg`);
 ok(SP.nfpaRodMin(4)===10&&SP.nfpaRodMin(6)===12&&SP.nfpaRodMin(10)===16,'NFPA 13 ขนาดเกลียวแขวนขั้นต่ำ ≤4" = 10 · ≤8" = 12 · >8" = 16 mm');
 const sc=SP.springCalc(500,{sk:50,sD:1.5,smin:0,smax:0}); ok(sc&&Math.abs(sc.Wc-575)<0.5&&Math.abs(sc.varb-0.15)<0.001&&sc.ok,`Spring: Wc = 500 + 50×1.5 = ${sc&&sc.Wc} kg · variability ${sc&&(sc.varb*100).toFixed(0)}% ≤ 25%`);
 const sc2=SP.springCalc(500,{sk:100,sD:1.5}); ok(sc2&&!sc2.ok,`Spring: k·Δ/W = 150/500 = 30% > 25% → ไม่ผ่าน`);
 ok(Object.keys(SP.FRICTION).length>=7&&Object.keys(SP.PTFE_TYPES).length>=3&&SP.DEVICES.length>=9,'วัสดุ/อุปกรณ์เลือกได้: ผิวสัมผัส μ ≥ 7 · PTFE 3 ชนิด · อุปกรณ์ 9 ชนิด');
 /* ③ คำนวณแบบ 7–9 ผ่าน + มีรายการอุปกรณ์ */
 for(const t of ['T7','T8','T9']){ d.querySelector(`.sp-tpl[data-tpl="${t}"]`).click(); await sleep(300); const L=U._st.last;
   ok(L&&/ผ่าน/.test($('spVerdict').textContent)&&!/ไม่ผ่าน/.test($('spVerdict').textContent),`${t}: ผลออกแบบผ่าน — ${$('spVerdict').textContent.slice(0,70)}`);
   ok((L.dcs||[]).length>=1&&L.dcs.every(x=>isFinite(x.ratio)&&x.steps&&x.steps.length),`${t}: รายการตรวจอุปกรณ์/เกณฑ์ ${L.dcs.length} รายการ มีขั้นตอนแทนค่าครบ`);
   ok(/อุปกรณ์รับท่อ/.test($('supportApp').innerHTML),`${t}: แสดงการ์ด 🔩 อุปกรณ์รับท่อ และหัวข้อ ฉ. ในรายการคำนวณ`); }
 let L=U._st.last; ok(L.pcs.every(p=>p.face==='floor'),'T9: แผ่นฐานเสาบนพื้น (floor)');
 d.querySelector('.sp-tpl[data-tpl="T7"]').click(); await sleep(300); L=U._st.last;
 ok(L.pcs.length===2&&L.pcs.every(p=>p.face==='ceil'),'T7: แผ่นยึดใต้พื้น (ceil) 2 จุด A, D');
 ok(L.pcs.every(p=>p.w&&p.w.pf&&p.w.pf.P<0),`T7: แรงบนแผ่นใต้พื้นเป็นแรงดึงถอน (P = ${L.pcs.map(p=>p.w.pf.P.toFixed(0)).join(', ')} kg)`);
 ok(L.dcs.some(x=>/Trapeze/.test(x.label)),'T7: ตรวจ Trapeze S ต้องการ NFPA 13 §17.1.4');
 d.querySelector('.sp-tpl[data-tpl="T8"]').click(); await sleep(300); L=U._st.last;
 ok(L.cfg.combos.some(c=>/4/.test(c.id))&&L.dcs.some(x=>/Sway/.test(x.label)),'T8: Sway brace สร้าง Combo แผ่นดินไหว (E) + ตรวจมุม · l/r · ระยะโซน');
 ok(L.dcs.every(x=>x.ok),`T8: อุปกรณ์ผ่านทั้งหมด (${L.dcs.map(x=>x.ratio.toFixed(3)).join(' · ')})`);
 /* ④ เปลี่ยนอุปกรณ์ที่จุดรับท่อ T9 → PTFE */
 d.querySelector('.sp-tpl[data-tpl="T9"]').click(); await sleep(300);
 const s0=d.querySelector('#spDev select[data-dv="t"][data-dvk]'); const pk=s0&&s0.dataset.dvk;
 if(s0){ s0.value='ptfe'; ev(s0,'change'); await sleep(50); U.compute(); await sleep(300); }
 L=U._st.last; ok(!!s0&&L.cfg.dev.pts[pk].t==='ptfe'&&L.dcs.some(x=>/PTFE/.test(x.label)),`T9 จุด ${pk}: เลือก PTFE slide → มีรายการตรวจแรงกด PTFE`);
 const fz1=L.dcs.find(x=>/PTFE/.test(x.label)); ok(fz1&&fz1.ok,`PTFE bearing ratio ${fz1&&fz1.ratio.toFixed(3)} ผ่าน`);
 /* ⑤ Doc center: รายการคำนวณ + BOQ */
 DC.open(); await sleep(200); DC.setMode('calc'); await sleep(250);
 ok(/อุปกรณ์รับท่อ/.test($('dcView').innerHTML)&&/PTFE/.test($('dcView').innerHTML),'Doc center รายการคำนวณ: หัวข้ออุปกรณ์รับท่อ + PTFE');
 const br=DC.boqRows(); ok(br.some(r=>r.g==='b-dev'&&/PTFE/.test(r.desc))&&br.some(r=>r.g==='b-dev'&&/shoe/i.test(r.desc)),`BOQ หมวด 9 อุปกรณ์รับท่อ: ${br.filter(r=>r.g==='b-dev').length} รายการ (Shoe · PTFE · Guide/Stop · รอยเชื่อม)`);
 ok(br.filter(r=>r.g==='b-dev').every(r=>r.qty>0&&r.price>0),'BOQ อุปกรณ์: ปริมาณและราคาต่อหน่วยมากกว่า 0 ทุกแถว');
 DC.setMode('dwg'); await sleep(300); ok($('dcView').querySelectorAll('.dc-sheet').length>=1,'Doc center แบบก่อสร้างของ T9 สร้างได้');
 { const sv=[...$('dcView').querySelectorAll('svg')].find(s=>/รูปตัด(ข้าง| A–A) \(ตั้งบนพื้น\)/.test(s.innerHTML)); const c2=sv&&sv.querySelector('rect.dc-conc'), p2=sv&&[...sv.querySelectorAll('rect.dc-pl')].pop(); ok(!!sv&&!!c2&&!!p2&&+c2.getAttribute('y')>=+p2.getAttribute('y'),'v2.10.1 แบบขยายแผ่นฐาน T9: รูปตัดข้างแนวดิ่ง คอนกรีตอยู่ใต้แผ่น'); }
 DC.setMode('boq'); await sleep(200); ok(/Pipe shoe/.test($('dcView').innerHTML)&&/PTFE/.test($('dcView').innerHTML),'หน้า BOQ แสดงรายการอุปกรณ์รับท่อ (Pipe shoe · PTFE)'); DC.close();
 d.querySelector('.sp-tpl[data-tpl="T7"]').click(); await sleep(300); DC.open(); await sleep(150); DC.setMode('dwg'); await sleep(300);
 ok($('dcView').querySelectorAll('.dc-sheet').length>=1&&/ท้องพื้น|ใต้พื้น/.test($('dcView').innerHTML),'แบบก่อสร้าง T7 (ยึดใต้พื้น) สร้างได้'); DC.close();
 { const h=$('dcView').innerHTML, num=(e,a)=>+e.getAttribute(a); const svgs=[...$('dcView').querySelectorAll('svg')], el=svgs.find(s=>s.querySelector('.dc-anc-ceil'));
   const pls=el?[...el.querySelectorAll('rect.dc-pl')]:[], con=el?el.querySelector('rect.dc-conc'):null, an=el?[...el.querySelectorAll('.dc-anc-ceil')]:[];
   const okE=!!con&&pls.length>=1&&pls.every(r=>Math.abs(num(con,'y')+num(con,'height')-num(r,'y'))<0.01)&&an.every(a=>Math.min(num(a,'y1'),num(a,'y2'))<num(pls[0],'y')&&Math.min(num(a,'y1'),num(a,'y2'))>num(con,'y'));
   ok(okE,`v2.10.1 รูปด้าน T7: พื้น คสล. อยู่เหนือแผ่นยึด (ผิวล่างพื้น = ผิวบนแผ่น) และ Anchor ${an.length} เส้นฝังขึ้นในพื้น`);
   const dt=el?[...el.querySelectorAll('.dc-dim text')].filter(t=>/80\.0 cm/.test(t.textContent)):[]; ok(dt.length>=1&&dt.every(t=>+t.getAttribute('y')>num(pls[0],'y')),'v2.10.2 รูปด้าน T7: ระยะแนวนอน (80.0 cm) อยู่ใต้โครง ไม่ทับพื้น คสล.');
   const sv=svgs.find(s=>/รูปตัด(ข้าง| A–A) \(ติดท้องพื้น\)/.test(s.innerHTML)); const c2=sv&&sv.querySelector('rect.dc-conc'), p2=sv&&[...sv.querySelectorAll('rect.dc-pl')].pop();
   ok(!!sv&&!!c2&&!!p2&&num(c2,'y')<num(p2,'y')&&sv.querySelectorAll('.dc-anc-v').length>=1,'v2.10.1 แบบขยายแผ่นยึด T7: รูปตัดข้างหมุนแนวดิ่ง คอนกรีตอยู่บนแผ่น'); }
 /* v2.10.1 ส่งแผ่นใต้พื้นไป Anchor → ภาพ 3D หน้าคอนกรีต "ท้อง" */
 DC.close&&DC.close(); w.SupportUI.sendToAnchor(0); await sleep(400);
 ok(w.ANCHOR3D_MOUNT==='ceil'&&!!d.querySelector('[data-mount="ceil"].active'),'v2.10.1 ส่ง T7 จุด A ไป Anchor: ภาพ 3D ตั้งเป็นหน้าคอนกรีต "ท้อง (ใต้พื้น)" อัตโนมัติ');
 { const A3=w.Anchor3D, cv=d.createElement('canvas'); let okv=false; try{ const v=A3.create(cv); v.setScene(Object.assign({},w.AnchorExt.scene3D?{}:{}, {panel:{W:40,H:40,ha:15},plate:{B:15,N:15,t:0.9,cx:0,cy:0},bolts:[{x:-5,y:0},{x:5,y:0}],hef:7,da:1.2,mount:'ceil'})); okv=v.mount==='ceil'; }catch(e){ okv=false; } ok(okv===true,'Anchor3D รับโหมด ceil (หมุนกลับหัว แผ่นห้อยใต้คอนกรีต)'); }
 w.showAppTab('support'); await sleep(100);
 /* ⑥ Gallery */
 ok(!!G&&$('spGallery')==null,'Gallery ไม่เด้งเองระหว่างทดสอบ (มีโหมดข้าม)');
 ok(!!$('sgTabBtn'),'มีปุ่ม 🖼️ เลือกแบบ Support ในแถบแท็บ');
 $('sgTabBtn').click(); await sleep(50); const gb=$('spGallery');
 ok(gb&&gb.style.display==='flex'&&gb.querySelectorAll('[data-grp]').length===3,'เปิด Gallery: ขั้นที่ 1 แสดงการ์ดกลุ่ม 3 กลุ่ม');
 gb.querySelector('[data-grp="fire"]').click(); await sleep(30);
 const cards=[...gb.querySelectorAll('[data-tpl]')].map(x=>x.dataset.tpl); ok(cards.join()==='T6,T7,T8,T10,T11,T12'&&gb.querySelectorAll('[data-tpl] svg').length===6,`ขั้นที่ 2 กลุ่มดับเพลิง: การ์ด ${cards.join(', ')} พร้อมรูป`);
 gb.querySelector('[data-tpl="T8"]').click(); await sleep(20); ok(!$('sgGo').disabled&&gb.querySelector('[data-tpl="T8"]').classList.contains('on'),'คลิกการ์ด = เลือก (ปุ่มเข้าออกแบบใช้ได้)');
 w.showAppTab('anchor'); gb.querySelector('[data-tpl="T8"]').dispatchEvent(new w.MouseEvent('dblclick',{bubbles:true})); await sleep(350);
 ok(gb.style.display==='none'&&U._st.tpl==='T8'&&$('supportApp').style.display!=='none','ดับเบิลคลิกการ์ด T8 → ปิด Gallery เข้าหน้าออกแบบ Support แบบ 8 ทันที');
 G.open(); gb.querySelector('[data-grp="steam"]').click(); await sleep(20); ok([...gb.querySelectorAll('[data-tpl]')].map(x=>x.dataset.tpl).join()==='T9,T13,T14','กลุ่มสตีม: แบบ 9, 13, 14'); $('sgBack').click(); await sleep(20);
 ok(gb.querySelectorAll('[data-grp]').length===3,'ปุ่มกลับ → ขั้นที่ 1'); $('sgClose').click(); ok(gb.style.display==='none','ปุ่ม ✕ ปิด Gallery');
 ok(errors.length===0,'ไม่มี JS error '+errors.slice(0,3).join(' | '));
 console.log(fails?`FAILED ${fails}`:'ALL PASS'); process.exit(fails?1:0); })();
