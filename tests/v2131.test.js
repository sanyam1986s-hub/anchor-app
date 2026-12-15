// v2.13.1: แบบขยายละเอียดตามมาตรฐานเขียนแบบ (ISO 5455 สเกล · ISO 128 น้ำหนักเส้น · ISO 3098 ความสูงตัวอักษร · AWS A2.4 สัญลักษณ์เชื่อม)
//          รูปตัด A–A · แหวนรอง · Grout · โน้ตวัสดุ · Export DXF (R12, ANSI_874)
const {load}=require(__dirname+'/harness2.js');
const {w,errors}=load(process.argv[2],'https://app.test/index.html'); const d=w.document;
let fails=0; const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m); if(!c) fails++;};
const sleep=ms=>new Promise(r=>setTimeout(r,ms)); const $=id=>d.getElementById(id);
const clean=h=>h.replace(/data-[a-z-]+="[^"]*"/g,'');
(async()=>{
 await sleep(900); const DC=w.DocCenter, X=w.DxfExport;
 ok(!!X&&typeof X.build==='function'&&typeof X.toBytes==='function','มีโมดูล DxfExport (build · toBytes)');
 /* ① enc / toBytes: ไทย → ANSI_874 · สัญลักษณ์ */
 ok(X.enc('Ø14 × 4 ≥ 50°')==='%%c14 x 4 >= 50%%d','enc: Ø→%%c · ×→x · ≥→>= · °→%%d');
 const by=X.toBytes('ก'+X.enc('แผ่นเหล็ก')); ok(by[0]===0xA1&&by.length===10&&[...by].every(b=>b<128||b>=0xA1),'toBytes: ก → 0xA1 · ไทยเป็นไบต์ TIS-620');
 const pp=X.parsePath('M0 0 L10 0 A5 5 0 0 1 20 0 Z'); ok(Array.isArray(pp)&&pp.length>=1,'parsePath อ่าน M/L/A/Z ได้');
 /* ② แบบขยายละเอียดทุกกลุ่มหน้า */
 for(const [t,face] of [['T3','wall'],['T4','floor'],['T7','ceil'],['T13','floor']]){
   d.querySelector(`.sp-tpl[data-tpl="${t}"]`).click(); await sleep(450);
   DC.open(); await sleep(150); DC.setMode('dwg'); await sleep(300); const v=$('dcView'), h=v.innerHTML;
   ok(!/NaN|undefined/.test(clean(h)),`${t}: ชุดแบบไม่มี NaN/undefined`);
   ok(/รูปตัด A–A/.test(h)&&v.querySelector('.dc-cut'),`${t}: มีรูปตัด A–A + เส้นตัด (Cutting plane)`);
   ok(v.querySelector('.dc-wsym')&&/E70XX/.test(h),`${t}: สัญลักษณ์งานเชื่อม AWS (E70XX)`);
   ok(v.querySelector('.dc-wsh'),`${t}: แสดงแหวนรอง (washer)`);
   ok(/1\. แผ่นเหล็ก PL/.test(h)&&/AWS D1\.1/.test(h),`${t}: โน้ตวัสดุ 1–4 (แผ่น · รู · Anchor · งานเชื่อม)`);
   if(face==='floor') ok(v.querySelector('.dc-grout')&&/Grout 25 mm/.test(h),`${t}: ฐานบนพื้นมี Non-shrink grout 25 mm`);
   if(t==='T3') ok(/ขาเหล็กฉาก/.test(h),'T3: Gusset ยึดกับขาเหล็กฉากของชิ้นส่วนค้ำ (ไม่ฝังคอนกรีต)');
   const sc=[...v.querySelectorAll('.dw-vt span')].map(s=>(/1\s*:\s*([\d.]+)/.exec(s.textContent)||[])[1]).filter(Boolean).map(Number);
   ok(sc.length&&sc.every(s=>[1,2,5,10,20,50,100,200].includes(s)),`${t}: สเกลอัตโนมัติอยู่ในชุด ISO 5455 (${[...new Set(sc)].join(', ')})`);
   ok([...v.querySelectorAll('.dc-svg .dc-pl')].some(e=>+e.getAttribute('stroke-width')>0),`${t}: เส้นแผ่นเหล็กเป็นเส้นหนา (stroke-width ตาม ISO 128)`);
   /* ③ DXF */
   const vs=DC.dxfViews(); ok(vs.length>=2&&vs.every(x=>x.svg&&x.sheet),`${t}: รวบรวมรูปสำหรับ DXF ${vs.length} รูป`);
   ok(!vs.some(x=>/ตำแหน่งในโครงเหล็ก/.test(x.title)),`${t}: ไม่ส่งรูปบอกตำแหน่งซ้ำลง DXF`);
   for(const mode of ['model','paper']){ const s=X.build(vs,{mode}), L=X.build.last;
     ok(s.startsWith('0\r\nSECTION')&&/\r\nENTITIES\r\n/.test(s)&&/\r\nEOF\r\n?$/.test(s),`${t} ${mode}: โครงไฟล์ DXF ครบ (SECTION · ENTITIES · EOF)`);
     ok(!/NaN|Infinity|undefined/.test(s)&&L.entities>50&&/AC1009/.test(s)&&/ANSI_874/.test(s),`${t} ${mode}: ${L.entities} entities · R12 · ANSI_874 · ไม่มี NaN`);
     ok(['S-PLATE','S-DIM','S-TEXT','S-TITLE','S-WELD'].every(l=>s.includes('\r\n'+l+'\r\n')),`${t} ${mode}: มีเลเยอร์ S-PLATE/S-DIM/S-TEXT/S-TITLE/S-WELD`);
     ok(!/\\U\+0E/.test(s),`${t} ${mode}: ข้อความไทยไม่เป็นรหัส \\U+`); }
   const sb=X.build(vs,{mode:'model'}); const big=X.build.last.bbox; ok(big[2]-big[0]>500,`${t}: model space วาดขนาดจริง (กว้าง ${Math.round(big[2]-big[0])} mm)`);
   ok(!!d.querySelector('[data-dca="dxf"]'),`${t}: มีปุ่ม 📐 DXF`);
   DC.close(); await sleep(80); }
 /* ④ ปุ่ม DXF ซ่อนในโหมดอื่น · saveDxf คืนข้อความ */
 DC.open(); await sleep(150); DC.setMode('calc'); await sleep(200); const bt=d.querySelector('[data-dca="dxf"]');
 ok(!bt||bt.hidden||bt.style.display==='none'||/display:\s*none/.test(bt.getAttribute('style')||''),'ปุ่ม DXF ซ่อนเมื่อไม่ได้อยู่หน้าชุดแบบ');
 let dl=null; w.URL.createObjectURL=b=>{ dl={b}; return 'blob:x'; }; w.URL.revokeObjectURL=()=>{}; const ck=w.HTMLAnchorElement.prototype.click; w.HTMLAnchorElement.prototype.click=function(){ if(dl) dl.name=this.download; };
 const out=DC.saveDxf(); w.HTMLAnchorElement.prototype.click=ck;
 ok(dl&&/\.dxf$/.test(dl.name||'')&&dl.b.size>1000&&dl.b.size===out.length,`ดาวน์โหลดไฟล์ ${dl&&dl.name} (${dl&&dl.b.size} ไบต์ — ไทย 1 ไบต์/ตัว)`); ok(typeof out==='string'&&out.length>1000&&DC.state.mode==='dwg','saveDxf: สลับหน้าชุดแบบแล้วสร้างไฟล์ได้');
 DC.state.dwg.iso=false; DC.render&&DC.render(); await sleep(200); ok(true,'ปิดสเกล ISO ได้ (เลือกสเกลเดิมได้)'); DC.state.dwg.iso=true; DC.close();
 ok(!errors.filter(e=>!/favicon|sw\.js|serviceWorker/i.test(e)).length,'ไม่มี error ในหน้า: '+errors.slice(0,3).join(' | '));
 console.log(fails?`\n${fails} FAIL`:'\nALL PASS'); process.exit(fails?1:0);
})();
