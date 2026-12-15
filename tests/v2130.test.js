// v2.13.0: Support รูปแบบก่อสร้างจริงเพิ่ม 5 แบบ — ท่อดับเพลิง (แบบ 10 Wall bracket · 11 Clevis hanger เดี่ยว · 12 Riser clamp)
//          และท่อสตีม (แบบ 13 Pipe rack 2 ชั้น · 14 Spring hanger trapeze) : โมเดล · การตรวจ · การแอ่น · แบบ · BOQ · Gallery
const {load}=require(__dirname+'/harness2.js');
const {w,errors}=load(process.argv[2],'https://app.test/index.html'); const d=w.document;
let fails=0; const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m); if(!c) fails++;};
const sleep=ms=>new Promise(r=>setTimeout(r,ms)); const $=id=>d.getElementById(id);
(async()=>{
 await sleep(900); const U=w.SupportUI, SE=w.SupportEngine, SP=w.SupportPipe, DC=w.DocCenter, G=w.SupportGallery;
 const NEW=['T10','T11','T12','T13','T14'];
 /* ① ข้อมูลแบบ + กลุ่ม */
 ok(NEW.every(k=>SE.TEMPLATES[k]),'มีแบบ 10–14 ครบ');
 ok(['T10','T11','T12'].every(k=>SE.TEMPLATES[k].grp==='fire')&&['T13','T14'].every(k=>SE.TEMPLATES[k].grp==='steam'),'แบบ 10–12 อยู่กลุ่มดับเพลิง · แบบ 13–14 อยู่กลุ่มสตีม');
 ok(SE.baseTpl('T10')==='T3'&&SE.baseTpl('T14')==='T7'&&SE.baseTpl('T11')==='T11','baseTpl: แบบ 10 ใช้เรขาคณิตแบบ 3 · แบบ 14 ใช้แบบ 7');
 ok(NEW.every(k=>G.USE[k]&&G.keysOf(SE.TEMPLATES[k].grp).includes(k)),'Gallery: มีคำอธิบายและการ์ดของแบบ 10–14');
 ok(NEW.every(k=>d.querySelector(`.sp-tpl[data-tpl="${k}"] svg line, .sp-tpl[data-tpl="${k}"] svg path`)),'ไอคอนรูปแบบ 10–14 วาดได้');
 /* ② โมเดล (ตรวจเรขาคณิตด้วยมือ) */
 const sec=n=>SE.SECTIONS[n];
 const m11=SE.buildModel({tpl:'T11',p:{H:50},secs:{rod:sec('RB-12')}});
 ok(m11.members.length===1&&m11.members[0].kind==='truss'&&m11.supports.P[0]===1&&m11.plates[0].face==='ceil','T11: เหล็กแขวน 1 เส้น (truss) · P ค้ำข้าง · แผ่นใต้พื้น');
 const m12=SE.buildModel({tpl:'T12',p:{S:40},secs:{arm:sec('L-65x65x6')}});
 ok(m12.nodes.find(n=>n.id==='P').x===20&&m12.plates.length===2&&m12.plates.every(p=>p.face==='floor'&&p.par),'T12: ท่อที่กึ่งกลาง x = S/2 = 20 cm · แผ่นรอง 2 จุดบนพื้น');
 const m13=SE.buildModel({tpl:'T13',p:{H:200,H1:100,S:120,a1:60,a2:40,a3:80},secs:{post:sec('H-150x150x7x10'),arm:sec('H-150x75x5x7')}});
 ok(m13.members.length===9&&m13.nodes.find(n=>n.id==='P').y===100&&m13.nodes.find(n=>n.id==='Q').y===200,'T13: 9 ชิ้นส่วน · ท่อล่างที่ H1 = 100 · ท่อบนที่ H = 200');
 const g13=SE.t13Geo({H:200,H1:195,S:120,a1:60,a2:90,a3:30}); ok(g13.H1===190&&g13.a2<g13.a3,`t13Geo: H1 ถูกจำกัด ≤ H − 10 (= ${g13.H1}) และเรียง a2 < a3`);
 const m14=SE.buildModel({tpl:'T14',p:{S:100,H:80,a1:35,a2:65},secs:{rod:sec('RB-16'),arm:sec('C-125x65x6x8')}});
 ok(m14.tpl==='T14'&&m14.base==='T7'&&m14.members.length===5,'T14: โมเดลแบบ Trapeze (base T7) · tpl ยังเป็น T14');
 ok(SP.defaults('T14').pts.P.t==='spring'&&SP.defaults('T14').pts.P.sk===15&&SP.defaults('T11').pts.P.t==='hanger'&&SP.defaults('T13').oop===true&&SP.defaults('T10').pts.P.t==='ubolt','อุปกรณ์ตั้งต้น: 14 Spring k 15 · 11 Clevis · 10 U-bolt · 13 ตรวจนอกระนาบ');
 /* ③ คำนวณทุกแบบ ผ่าน + มีรายการตรวจ */
 const R={};
 for(const t of NEW){ d.querySelector(`.sp-tpl[data-tpl="${t}"]`).click(); await sleep(350); const L=U._st.last; R[t]=L; const v=$('spVerdict').textContent;
   ok(L&&L.cfg.tpl===t&&/ผ่าน/.test(v)&&!/ไม่ผ่าน/.test(v),`${t}: ผลออกแบบผ่าน — ${v.slice(0,80)}`);
   ok(L.mcs&&L.mcs.length>=1&&L.mcs.every(x=>isFinite(x.chk.ratio)),`${t}: ตรวจชิ้นส่วน ${L.mcs.length} ตัว ratio เป็นตัวเลข`);
   ok((L.dcs||[]).length>=1&&L.dcs.every(x=>isFinite(x.ratio)&&x.steps&&x.steps.length),`${t}: รายการตรวจอุปกรณ์/เกณฑ์ ${(L.dcs||[]).length} รายการ มีขั้นตอนแทนค่า`);
   ok((L.dfs||[]).length>=1&&L.dfs.every(x=>isFinite(x.val)&&x.lim>0),`${t}: ตรวจการแอ่น ${(L.dfs||[]).map(x=>x.name).join(' / ')}`);
   ok(L.pcs&&L.pcs.length>=1&&L.pcs.every(p=>p.w&&p.wOk===true),`${t}: ออกแบบแผ่นยึด ${L.pcs.length} แผ่น`); }
 /* ④ ค่าเฉพาะ — แทนค่าเทียบมือ */
 { const L=R.T12, c=L.dcs.find(x=>/Riser clamp/.test(x.label)); const pw=SE.pipeWeight(L.cfg.loadTypes&&L.cfg.loadTypes.P&&L.cfg.loadTypes.P.pipe||($('sp_pipe')||{}).value||'6"',1);
   ok(c&&c.steps[0].h.includes('S<sub>min</sub>')&&isFinite(c.ratio),`T12: ตรวจระยะ Clamp คร่อมท่อ ratio ${c&&c.ratio.toFixed(3)}`); }
 { const L=R.T13, c=L.dcs.find(x=>/2 ชั้น/.test(x.label)); ok(c&&c.ok,`T13: ช่องว่างระหว่างชั้น ratio ${c&&c.ratio.toFixed(3)} ผ่าน`);
   ok(L.dcs.some(x=>/นอกระนาบ/.test(x.label)),'T13: ตรวจเสารับแรงตามแนวท่อ (นอกระนาบ) เหมือนแบบ 9');
   ok(L.dfs.some(x=>/คานล่าง/.test(x.name))&&L.dfs.some(x=>/คานบน/.test(x.name))&&L.dfs.some(x=>/หัวเสา/.test(x.name)),'T13: การแอ่นคานล่าง + คานบน + เสาเอียง');
   ok(L.jcs&&L.jcs.length===1&&L.jcs[0].type==='endplate','T13: จุดต่อคานบน–เสา End Plate ที่ B'); }
 { const L=R.T14, s=L.dcs.find(x=>/spring/i.test(x.label)||/Spring/.test(x.label)); ok(!!s&&s.steps.some(z=>/variab|25/.test(z.t+z.h)),`T14: ตรวจ Spring hanger (variability ≤ 25 %) — ${s&&s.label}`);
   ok(!L.dcs.some(x=>/Trapeze — S ต้องการตาม NFPA/.test(x.label)),'T14: ไม่ใช้เกณฑ์ NFPA Trapeze (เป็นท่อสตีม)'); }
 { const L=R.T11, c=L.dcs.find(x=>/Clevis hanger เดี่ยว/.test(x.label)), h=L.dcs.find(x=>/Clevis hanger \+/.test(x.label));
   ok(!!c&&!!h&&h.steps.some(z=>/NFPA/.test(z.t)),'T11: ตรวจเหล็กแขวน (AISC + NFPA 5W+250 lb / ขนาดขั้นต่ำ) + หมายเหตุแรงราบให้ Sway brace');
   ok(L.pcs[0].face==='ceil'&&L.pcs[0].w&&L.pcs[0].w.pf.P<0,`T11: แผ่นใต้พื้นรับแรงดึงถอน P = ${L.pcs[0].w&&L.pcs[0].w.pf.P.toFixed(0)} kg`); }
 { const L=R.T10; ok(L.pcs.length===2&&L.jcs&&L.jcs.length===1&&L.jcs[0].type==='gusset','T10: แผ่นยึด 2 จุด (แขน + ค้ำยัน) · จุดต่อ Gusset ที่ B แบบเดียวกับแบบ 3'); }
 /* ⑤ รูป 2D มิติ + Doc center + BOQ */
 for(const t of NEW){ d.querySelector(`.sp-tpl[data-tpl="${t}"]`).click(); await sleep(300); U._st.diag='G'; U.compute(); await sleep(200);
   const sv=d.querySelector('#supportApp svg.sp-svg, #supportApp #spSvg')||d.querySelector('#supportApp svg'); ok(!!sv&&/sp-dim/.test(sv.innerHTML)&&/cm/.test(sv.innerHTML),`${t}: รูป 2D มีมิติ`);
   DC.open(); await sleep(150); DC.setMode('calc'); await sleep(200); const hc=$('dcView').innerHTML; ok(hc.length>3000&&!/NaN|undefined/.test(hc.replace(/data-[a-z-]+="[^"]*"/g,'')),`${t}: Doc center รายการคำนวณสร้างได้ ไม่มี NaN/undefined`);
   DC.setMode('dwg'); await sleep(250); ok($('dcView').querySelectorAll('.dc-sheet').length>=1,`${t}: แบบก่อสร้างสร้างได้`);
   const br=DC.boqRows(); ok(br.length>=3&&br.every(r=>isFinite(r.qty)&&isFinite(r.price)),`${t}: BOQ ${br.length} แถว ปริมาณ/ราคาเป็นตัวเลข`);
   if(t==='T12') ok(br.some(r=>/Riser clamp ข้างที่ 2/.test(r.desc))&&br.some(r=>/Bolt \+ น็อต รัด Riser clamp/.test(r.desc)),'T12 BOQ: เหล็ก Clamp ข้างที่ 2 + Bolt รัดท่อ');
   DC.close(); }
 U._st.diag='M';
 /* ⑥ บันทึก/เปิด snapshot ข้ามแบบ */
 d.querySelector('.sp-tpl[data-tpl="T13"]').click(); await sleep(300); const sn=U.snapshot(); d.querySelector('.sp-tpl[data-tpl="T1"]').click(); await sleep(250);
 U.restore&&U.restore(sn); await sleep(350); ok(!U.restore||U._st.tpl==='T13','บันทึก/เปิด Model แบบ 13 กลับมาได้');
 ok(!errors.filter(e=>!/favicon|sw\.js|serviceWorker/i.test(e)).length,'ไม่มี error ในหน้า: '+errors.slice(0,3).join(' | '));
 console.log(fails?`\n${fails} FAIL`:'\nALL PASS'); process.exit(fails?1:0);
})();
