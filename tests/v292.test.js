// v2.9.2: Ribbon 📑 เอกสาร — รายการคำนวณ (ละเอียด/สรุป) · ชุดแบบก่อสร้าง · BOQ · popup ติ๊กเลือก · แก้ไข · บันทึก
const {load}=require(__dirname+'/harness2.js');
const {w,errors}=load(process.argv[2],'https://app.test/index.html'); const d=w.document;
let fails=0; const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m); if(!c) fails++;};
const sleep=ms=>new Promise(r=>setTimeout(r,ms)); const $=id=>d.getElementById(id);
const ev=(el,t)=>el.dispatchEvent(new w.Event(t,{bubbles:true}));
(async()=>{
 await sleep(600);
 /* v2.9.8: ทดสอบนี้เขียนสำหรับ AISC 360-22 LRFD + ASCE 7 (ค่าเริ่มต้นใหม่คือ ASD 89 + กฎกระทรวง) */ { const _m=w.document.getElementById('sp_method'), _a=w.document.getElementById('sp_aset'); if(_m&&_a){ _m.value='LRFD'; _a.value='ACI'; _m.dispatchEvent(new w.Event('change',{bubbles:true})); await new Promise(r=>setTimeout(r,300)); } }
 const DC=w.DocCenter, RB=w.Ribbon; ok(!!DC&&typeof DC.open==='function','มีโมดูล DocCenter');
 /* Ribbon */
 w.showAppTab('support'); await sleep(120);
 d.querySelector('#rbBar [data-rbt="doc"]').click(); await sleep(30);
 const vis=[...d.querySelectorAll('#rbBar .rb-grp')].filter(g=>!g.hidden).map(g=>g.querySelector('.rb-gl').textContent);
 ok(vis.join('|')==='รายการคำนวณ|แบบก่อสร้าง|ปริมาณ · ราคา','Ribbon เมนู 📑 เอกสาร: '+vis.join(' · '));
 d.querySelector('.sp-tpl[data-tpl="T1"]').click(); await sleep(300);
 d.querySelector('#rbBar [data-rb="dc-calc"]').click(); await sleep(80);
 const pop=$('dcPop'); ok(pop&&pop.classList.contains('open')&&DC.isOpen,'กด 📑 รายการคำนวณ → popup เด้ง');
 { const _r=d.querySelector('input[name="dcFlow"][value="page"]'); if(_r&&!_r.checked){ _r.checked=true; _r.dispatchEvent(new w.Event('change',{bubbles:true})); await sleep(300); } } /* v2.9.8: jsdom ไม่มี layout → ทดสอบจำนวนแผ่นแบบไม่ต่อเนื่อง */ 
 const sh=[...pop.querySelectorAll('#dcView .dc-sheet')]; ok(sh.length>=10,'สร้างอัตโนมัติทันที: '+sh.length+' แผ่น (A4)');
 const txt=$('dcView').textContent;
 ['รายละเอียดโครงการ','คุณสมบัติวัสดุ','รายการชิ้นส่วน','ชิ้นส่วนหลัก','ชิ้นส่วนย่อย','น้ำหนักและแรงกระทำ','รูปแบบจำลอง','ผลการวิเคราะห์','ผลการออกแบบ Support','สรุปผลการออกแบบ','รายการที่เขียนเพิ่ม','สารบัญ'].forEach(h=>ok(txt.indexOf(h)>=0,'มีหัวข้อ: '+h));
 ok(pop.querySelectorAll('#dcView .dc-sheet.dc-framed .dc-tb').length===sh.length,'ทุกแผ่นมีกรอบ + Title block');
 ok(!!pop.querySelector('#dcView .dc-fig svg.dc-svg')&&/1 : \d+/.test(txt),'รูป 2D แบบจำลองมีมาตราส่วน');
 const P=DC.parts(); ok(P.mem.length>=2&&P.mem[0].mark==='M1'&&P.pl.length>=1&&P.anc.length===1,`ชิ้นส่วนมีเบอร์: ${P.mem.map(x=>x.mark+' '+x.name).join(', ')} · ${P.pl.map(x=>x.mark).join(', ')} · ${P.anc[0].mark} ${P.anc[0].size}×${P.anc[0].n}`);
 const wt=P.mem.reduce((s,x)=>s+x.wt,0); ok(wt>1&&Math.abs(P.mem[0].wt-P.mem[0].w*P.mem[0].len/100)<1e-9,`น้ำหนัก Member = kg/m × ยาว (${wt.toFixed(1)} kg)`);
 const nFull=$('dcView').querySelectorAll('.dc-step').length; ok(nFull>5,'แบบละเอียดมีขั้นตอนคำนวณ '+nFull+' ขั้น');
 /* สรุป */
 pop.querySelector('input[name="dcLvl"][value="sum"]').click(); await sleep(60);
 const t2=$('dcView').textContent; ok($('dcView').querySelectorAll('.dc-step').length===0&&/รายการคำนวณแบบสรุป/.test(t2)&&t2.indexOf('ผลการออกแบบ Support')>=0&&t2.indexOf('คุณสมบัติวัสดุ')>=0,'แบบสรุป: ไม่มีสมการทีละขั้น แต่ครบทุกหัวข้อ');
 pop.querySelector('input[name="dcLvl"][value="full"]').click(); await sleep(60);
 /* ติ๊กเลือก */
 const cb=pop.querySelector('[data-dct="mat"]'); cb.checked=false; ev(cb,'change'); await sleep(60);
 ok($('dcView').textContent.indexOf('คุณสมบัติวัสดุ')<0&&/^3\. รายการชิ้นส่วน/.test([...$('dcView').querySelectorAll('h2.dc-h')].map(h=>h.textContent).find(t=>/รายการชิ้นส่วน/.test(t))||''),'ไม่ติ๊ก “วัสดุ” → หัวข้อหาย + เลขข้อเรียงใหม่');
 cb.checked=true; ev(cb,'change'); await sleep(60);
 const kd=pop.querySelector('[data-dct="parts-sub"]'); kd.checked=false; ev(kd,'change'); await sleep(60);
 ok($('dcView').textContent.indexOf('ชิ้นส่วนย่อย')<0&&$('dcView').textContent.indexOf('ชิ้นส่วนหลัก')>=0,'ติ๊กหัวข้อย่อยได้ (ซ่อนเฉพาะชิ้นส่วนย่อย)');
 kd.checked=true; ev(kd,'change'); await sleep(60);
 /* แก้ไขข้อความ */
 let nt=$('dcView').querySelector('[data-ek="note"]'); ok(nt&&nt.getAttribute('contenteditable')==='true','ข้อความแก้ไขได้ (contenteditable)');
 nt.innerHTML='<p>ทดสอบ Pull-out test 3 ตัวอย่าง</p>'; ev(nt,'input'); pop.querySelector('[data-dca="gen"]').click(); await sleep(60);
 nt=$('dcView').querySelector('[data-ek="note"]'); ok(/Pull-out test 3/.test(nt.textContent)&&nt.classList.contains('dc-edited'),'ข้อความที่แก้ยังอยู่หลังสร้างใหม่ (จำไว้)');
 /* รายละเอียดโครงการ */
 const pj=pop.querySelector('[data-dcpj="projName"]'); pj.value='โรงงานบางปลาม้า'; ev(pj,'input'); ev(pj,'change'); await sleep(60);
 ok($('projName').value==='โรงงานบางปลาม้า'&&/โรงงานบางปลาม้า/.test(pop.querySelector('.dc-tb').textContent),'แก้รายละเอียดโครงการใน popup → Title block + ข้อมูลโครงการ');
 /* บันทึก HTML */
 const html=DC.docHtml(); ok(/^<!DOCTYPE html>/.test(html)&&/dc-sheet/.test(html)&&!/contenteditable="true"/.test(html)&&/@page/.test(html),'💾 บันทึกเป็นไฟล์ HTML (มี CSS + @page)');
 /* แบบก่อสร้าง */
 pop.querySelector('[data-dcm="dwg"]').click(); await sleep(100);
 const ds=[...$('dcView').querySelectorAll('.dc-sheet.dc-dwg')]; const nCon=(()=>{ const c=w.DocCenter.ctx(); return c.parts.pl.filter(q=>!q.gusset).length+((c.L&&c.L.jcs)||[]).length; })(); ok(ds.length===5+nCon,'ชุดแบบก่อสร้าง '+ds.length+' แผ่น (A3 แนวนอน · แบบขยายจุดต่อ 1 เบอร์/แผ่น × '+nCon+' · + แผ่น Typical v2.13.3)');
 ok(ds.every(s=>s.querySelector('.dw-tb, .tb2'))&&/S-01/.test(ds[0].textContent)&&/S-05/.test(ds[4].textContent),'ทุกแผ่นมีกรอบ + Title block เลขแผ่น S-01…S-05');
 ok(/หมายเหตุทั่วไป/.test(ds[0].textContent)&&/ตารางรายการวัสดุ/.test(ds[0].textContent)&&/M1/.test(ds[0].textContent)&&/PL1/.test(ds[0].textContent)&&/AB1/.test(ds[0].textContent),'แผ่นที่ 1: หมายเหตุวัสดุ + ตารางวัสดุมีเบอร์');
 ok(ds[1].querySelectorAll('.dc-mk').length>=3&&ds[1].querySelectorAll('.dc-dim').length>=3,'รูปด้าน: เบอร์ Mark + เส้นบอกระยะ');
 ok(ds[2].querySelectorAll('.dw-view').length===P.mem.length&&ds[3].querySelectorAll('.dc-hole').length>=4,'รูปตัดทุกหน้าตัด · แบบขยายมีรูเจาะ');
 const sc0=(/มาตราส่วน 1 : (\d+)/.exec(ds[1].textContent)||[])[1];
 const ss=pop.querySelector('[data-dcsc="s2"]'); ss.value='50'; ev(ss,'change'); await sleep(80);
 const ds2=[...$('dcView').querySelectorAll('.dc-sheet.dc-dwg')], w50=parseFloat(ds2[1].querySelector('svg.dc-svg').getAttribute('width'));
 /* v2.13.2: ติ๊ก ISO เป็นค่าเริ่มต้น → dropdown ไม่มี 1:25 แล้ว ใช้ 1:20 (ISO 5455) แทน */
 const ss2=pop.querySelector('[data-dcsc="s2"]'); ss2.value='20'; ev(ss2,'change'); await sleep(80); const w25=parseFloat($('dcView').querySelectorAll('.dc-sheet.dc-dwg')[1].querySelector('svg.dc-svg').getAttribute('width'));
 ok(w25>w50*1.2&&/1 : 20/.test($('dcView').querySelectorAll('.dc-sheet.dc-dwg')[1].textContent),`ปรับสเกลได้: อัตโนมัติ 1:${sc0} → 1:50 กว้าง ${w50.toFixed(0)} mm → 1:20 (ISO) กว้าง ${w25.toFixed(0)} mm`);
 const ss3=pop.querySelector('[data-dcsc="s2"]'); ss3.value='auto'; ev(ss3,'change'); await sleep(60);
 const mk=pop.querySelector('[data-dco="marks"]'); mk.checked=false; ev(mk,'change'); await sleep(60);
 ok($('dcView').querySelectorAll('.dc-sheet.dc-dwg')[1].querySelectorAll('.dc-mk').length===0,'ปิดเบอร์ Mark ได้'); mk.checked=true; ev(mk,'change'); await sleep(60);
 /* BOQ */
 pop.querySelector('[data-dcm="boq"]').click(); await sleep(80);
 const rows=DC.boqRows(); ok(rows.length>=5&&rows.some(r=>r.mark==='M1'&&r.unit==='kg')&&rows.some(r=>r.mark==='AB1'&&r.unit==='ชุด'),'BOQ: '+rows.map(r=>r.mark+' '+r.qty.toFixed(1)+' '+r.unit).join(' · '));
 const m1=rows.find(r=>r.mark==='M1'); ok(Math.abs(m1.qty-P.mem[0].wt*1.05)<1e-6,'ปริมาณเหล็ก = น้ำหนัก × (1 + เผื่อเศษ 5%)');
 const tot0=$('dcView').querySelector('.dc-grand').textContent;
 const sets=pop.querySelector('[data-dco="sets"]'); sets.value='4'; ev(sets,'change'); await sleep(60);
 ok(Math.abs(DC.boqRows().find(r=>r.mark==='M1').qty-4*m1.qty)<1e-6,'จำนวนชุด 4 → ปริมาณ × 4');
 const pr=$('dcView').querySelector('[data-pk^="mem:"]'); pr.textContent='50'; ev(pr,'input'); await sleep(700);
 ok(DC.state.boq.unit[pr.dataset.pk]===50&&$('dcView').querySelector('.dc-grand').textContent!==tot0,'แก้ราคาต่อหน่วย → ยอดรวมคำนวณใหม่ + จำราคาไว้');
 const csv=DC.boqCsv(); ok(/^﻿"ลำดับ"/.test(csv)&&csv.split('\r\n').length===DC.boqRows().length+1,'📊 ส่งออก CSV');
 sets.value='1'; ev(sets,'change'); pop.querySelector('[data-dca="reset"]').click(); await sleep(60);
 /* Anchor อย่างเดียว */
 pop.querySelector('[data-dca="close"]').click(); ok(!DC.isOpen,'✕ ปิด popup');
 w.showAppTab('anchor'); await sleep(100); DC.open('calc'); await sleep(80);
 const so=pop.querySelector('[data-dco="src"]'); so.value='anchor'; ev(so,'change'); await sleep(80);
 const ta=$('dcView').textContent; ok(/ผลการออกแบบ Anchor/.test(ta)&&ta.indexOf('ผลการออกแบบ Support')<0&&/ข้อมูลออกแบบ Anchor/.test(ta),'ข้อมูลจาก Anchor: หัวข้อ Anchor · ไม่มีหัวข้อ Support');
 ok(pop.querySelector('[data-dct="des"]').disabled,'หัวข้อที่ไม่มีข้อมูลติ๊กไม่ได้ (ไม่มีข้อมูล)');
 DC.setMode('dwg'); await sleep(80); ok($('dcView').querySelectorAll('.dc-sheet.dc-dwg').length>=3&&$('dcView').querySelectorAll('.dc-hole').length>=1,'แบบก่อสร้างจากหน้า Anchor: แผ่นยึด + รูเจาะ');
 so.value; const so2=pop.querySelector('[data-dco="src"]'); so2.value='auto'; ev(so2,'change'); DC.setMode('calc'); DC.close();
 w.dispatchEvent(new w.KeyboardEvent('keydown',{key:'Escape'}));
 const real=errors.filter(e=>!/getContext|not implemented/i.test(e)); ok(!real.length,'ไม่มี error ('+real.slice(0,2).join(' | ')+')');
 console.log(fails?`${fails} FAILED`:'ALL PASS'); process.exit(fails?1:0);
})();
