// v2.13.3: แผงมาตรฐานเขียนแบบ (ISO 128-20 กลุ่มเส้น · ISO 3098 ตัวอักษร · ISO 129-1 เส้นบอกระยะ · A1/A0)
//          + แผ่นแบบขยายมาตรฐาน (Typical: Anchor · รอยเชื่อม AISC J2.4/J2.2b · Bolt) + ตัวอักษร DXF ≥ 2.5 mm
const {load}=require(__dirname+'/harness2.js');
const {w,errors}=load(process.argv[2],'https://app.test/index.html'); const d=w.document;
let fails=0; const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m); if(!c) fails++;};
const sleep=ms=>new Promise(r=>setTimeout(r,ms)); const $=id=>d.getElementById(id);
const fire=(el,v)=>{ if(el.type==='checkbox') el.checked=v; else el.value=v; el.dispatchEvent(new w.Event('change',{bubbles:true})); };
const q=k=>d.querySelector(`[data-dco="${k}"]`);
const txtH=s=>{ const L=s.split(/\r?\n/).map(x=>x.trim()), out=[]; let inT=false; for(let i=0;i+1<L.length;i+=2){ if(L[i]==='0') inT=L[i+1]==='TEXT'; else if(inT&&L[i]==='40'){ out.push(+L[i+1]); inT=false; } } return out; };
(async()=>{
 await sleep(900); const DC=w.DocCenter, X=w.DxfExport;
 d.querySelector('.sp-tpl[data-tpl="T10"]').click(); await sleep(500);
 DC.open(); await sleep(150); DC.setMode('dwg'); await sleep(350);
 // ① แผงมาตรฐาน + ค่าอัตโนมัติ A3
 ok(!!d.querySelector('.dc-std'),'มีแผง “มาตรฐานเขียนแบบ” ในโหมดชุดแบบ');
 ['std-lg','std-th','std-tt','std-term','std-gap','std-ext','std-du'].forEach(k=>ok(!!q(k),'มีช่อง '+k));
 ok(/เส้น 0\.5 · ตัวอักษร 2\.5\/3\.5 mm · ขีดเฉียง/.test(d.querySelector('.dc-std summary').textContent),'A3 อัตโนมัติ: กลุ่มเส้น 0.5 · ตัวอักษร 2.5/3.5 · ขีดเฉียง ('+d.querySelector('.dc-std summary').textContent.trim().slice(0,80)+')');
 const pap=[...q('paper').options].map(o=>o.value); ok(pap.includes('A1')&&pap.includes('A0'),'โหมดชุดแบบมีกระดาษ A1/A0 ('+pap.join(',')+')');
 let v=$('dcView').innerHTML;
 ok(/ISO 128-20 กลุ่มเส้น 0\.5 \(0\.50\/0\.25\/0\.18 mm\)/.test(v),'หมายเหตุทั่วไประบุมาตรฐานเขียนแบบที่ใช้');
 const dimTicks=$('dcView').querySelectorAll('.dc-dim line[stroke-width]').length; ok(dimTicks>0,'ปลายเส้นบอกระยะเริ่มต้นเป็นขีดเฉียง ('+dimTicks+' ขีด)');
 // ② แผ่นแบบขยายมาตรฐาน
 const typ=[...$('dcView').querySelectorAll('.dc-sheet')].find(s=>/Typical/.test(s.dataset.title||''));
 ok(!!typ,'มีแผ่น “แบบขยายมาตรฐาน (Typical)”');
 const tt=typ?typ.textContent:'';
 ok(/รายละเอียด Anchor ทั่วไป/.test(tt)&&/รูเจาะ Ø14/.test(tt)&&/≥ 3 เกลียว/.test(tt),'แผ่น Typical: Anchor (รูเจาะ · ส่วนโผล่ ≥ 3 เกลียว)');
 ok(/ยาวรวม L = 117 mm/.test(tt),'Anchor M12 hef 90: ยาวรวม L = 90 + 9 + 2.9 + 9.6 + 5.3 ≈ 117 mm');
 ok(/รอยเชื่อม Fillet ทั่วไป/.test(tt)&&/AISC J2\.4/.test(tt)&&/✔ ผ่าน/.test(tt),'แผ่น Typical: รอยเชื่อม + ตรวจ AISC J2.4 ผ่าน');
 ok(/Bolt ทั่วไป/.test(tt)&&/รูมาตรฐาน Ø14 mm/.test(tt),'แผ่น Typical: Bolt + รูมาตรฐาน d + 2 mm');
 ok(!/NaN|undefined|Infinity/.test(typ?typ.innerHTML:'x'),'แผ่น Typical ไม่มี NaN/undefined');
 ok(!!(typ&&typ.querySelector('.dw-span')),'Anchor ใช้ความกว้างเต็มแผ่น (dw-span)');
 // ③ เปลี่ยนเป็น A1 → อัตโนมัติ 0.7 / 3.5 / 5
 fire(q('paper'),'A1'); await sleep(400);
 ok(/เส้น 0\.7 · ตัวอักษร 3\.5\/5\.0 mm/.test(d.querySelector('.dc-std summary').textContent),'A1 อัตโนมัติ: กลุ่มเส้น 0.7 · ตัวอักษร 3.5/5');
 const sh=$('dcView').querySelector('.dc-sheet'); ok(/width:\s*841mm/.test(sh.getAttribute('style'))&&/height:\s*594mm/.test(sh.getAttribute('style')),'แผ่น A1 แนวนอน 841 × 594 mm');
 fire(q('paper'),'A3'); await sleep(400);
 // ④ ปลายเส้นบอกระยะ ลูกศร / จุด + หน่วย mm
 fire(q('std-term'),'arrow'); await sleep(400); ok($('dcView').querySelectorAll('path.dc-dimt').length>0,'เลือกหัวลูกศร → มีหัวลูกศรทึบ (dc-dimt)');
 fire(q('std-term'),'dot'); await sleep(400); ok($('dcView').querySelectorAll('circle.dc-dimt').length>0,'เลือกจุด → มีจุดปลายเส้นบอกระยะ');
 fire(q('std-du'),'mm'); await sleep(400); v=$('dcView').innerHTML;
 const el=[...$('dcView').querySelectorAll('.dc-sheet')].find(s=>/รูปด้าน/.test(s.dataset.title||''));
 const dimTxt=el?[...el.querySelectorAll('.dc-dim text')].map(t=>t.textContent):[];
 ok(dimTxt.length>0&&dimTxt.every(t=>!/ cm$/.test(t)),'หน่วย mm: ระยะในรูปด้านไม่มี “ cm” ('+dimTxt.slice(0,4).join(' | ')+')');
 ok(/ระยะทั้งหมดเป็นมิลลิเมตร/.test(v),'หน่วย mm: หมายเหตุข้อ 1 เปลี่ยนเป็นมิลลิเมตร');
 fire(q('std-th'),'3.5'); await sleep(400);
 ok(DC.state.dwg.std.th==='3.5','ตั้งตัวอักษร 3.5 mm ได้');
 // ⑤ DXF: ความสูงตัวอักษรบนกระดาษตามที่ตั้ง (≥ 2.5 mm)
 let vs=DC.dxfViews(); let s=X.build(vs,{mode:'paper'}); let hs=txtH(s);
 ok(hs.length>0&&Math.min(...hs)>=2.5-0.01,'DXF ตามกระดาษ (ตั้ง 3.5): ตัวอักษรเล็กสุด '+Math.min(...hs).toFixed(2)+' mm ≥ 2.5');
 ok(hs.filter(h=>Math.abs(h-3.5)<0.01).length>hs.length/3,'DXF ตามกระดาษ: ข้อความส่วนใหญ่สูง 3.5 mm ตามที่ตั้ง');
 d.querySelector('[data-dca="stdreset"]').click(); await sleep(400);
 ok(!Object.keys(DC.state.dwg.std||{}).length,'↺ ค่าตั้งต้น ล้างการตั้งค่า');
 vs=DC.dxfViews(); s=X.build(vs,{mode:'paper'}); hs=txtH(s);
 ok(Math.min(...hs)>=2.5-0.01,'DXF ตามกระดาษ (ค่าตั้งต้น): ตัวอักษรเล็กสุด '+Math.min(...hs).toFixed(2)+' mm ≥ 2.5 (เดิม 1.58)');
 // ⑥ รายการคำนวณไม่ได้รับผลจากค่าชุดแบบ (ใช้ค่ามาตรฐาน A4)
 fire(q('paper'),'A1'); await sleep(300); DC.setMode('calc'); await sleep(400);
 ok(!/NaN|undefined/.test($('dcView').innerHTML),'สลับไปรายการคำนวณหลังตั้ง A1: ไม่มี NaN');
 const pc=[...q('paper').options].map(o=>o.value); ok(!pc.includes('A1')&&!pc.includes('A0'),'รายการคำนวณไม่มีกระดาษ A1/A0');
 DC.setMode('dwg'); await sleep(300); fire(q('paper'),'A3'); await sleep(300);
 // ⑦ แบบ 3 · 11 · 12 · 14 ไม่มี NaN
 DC.close();
 for(const t of ['T3','T11','T12','T14']){ d.querySelector(`.sp-tpl[data-tpl="${t}"]`).click(); await sleep(450); DC.open(); DC.setMode('dwg'); await sleep(350);
   const h=$('dcView').innerHTML; ok(!/NaN|undefined|Infinity/.test(h.replace(/data-[a-z-]+="[^"]*"/g,''))&&/Typical/.test(h),t+': ชุดแบบมีแผ่น Typical และไม่มี NaN'); DC.close(); await sleep(80); }
 ok(/2\.1[3-9]\.\d/.test(d.title),'ชื่อหน้าเป็น v2.13.x ขึ้นไป ('+d.title+')');
 ok(!errors.filter(e=>!/favicon|sw\.js|serviceWorker/i.test(e)).length,'ไม่มี error ในหน้า: '+errors.slice(0,3).join(' | '));
 console.log(fails?`\n${fails} FAIL`:'\nALL PASS'); process.exit(fails?1:0);
})();
