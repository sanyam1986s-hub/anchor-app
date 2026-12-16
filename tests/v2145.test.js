// v2.14.5: กล่องแก้ผัง Bolt — กำหนด s + ระยะขอบ e → แผ่น B × N อัตโนมัติ = (n−1)s + 2e · แก้ B/N เองได้ (e ปรับตาม) · ปุ่ม 📏 ระยะมาตรฐาน
const {load}=require(__dirname+'/harness2.js');
const {w,errors}=load(process.argv[2],'https://app.test/index.html'); const d=w.document;
let fails=0; const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m); if(!c) fails++;};
const sleep=ms=>new Promise(r=>setTimeout(r,ms)); const $=id=>d.getElementById(id);
const ev=(el,t)=>el.dispatchEvent(new w.Event(t,{bubbles:true,cancelable:true}));
const typ=(el,v)=>{ el.value=v; ev(el,'input'); };
(async()=>{
 await sleep(600); w.showAppTab('anchor'); await sleep(80);
 /* ① popup 🔩 จัดรูปแบบ Bolt */
 w.AnchorPattern.open(); await sleep(120);
 const card=$('apPop').querySelector('.ap-card[data-apk="2x2"]')||$('apPop').querySelector('.ap-card[data-apk]:not([disabled])');
 card.click(); await sleep(40); const ed=$('apEd'), g=f=>ed.querySelector(`[data-ape="${f}"]`);
 ok(g('ex')&&g('ey')&&g('B')&&g('N')&&ed.querySelector('.ap-std'),'กล่องแก้มีช่อง ขอบ e_x · e_y · B · N + ปุ่ม 📏 ระยะมาตรฐาน');
 const nx=+ed.querySelector('[data-ape-msg]').dataset.nx, ny=+ed.querySelector('[data-ape-msg]').dataset.ny;
 if(g('sx')){ typ(g('sx'),12); typ(g('ex'),5); ok(Math.abs(+g('B').value-((nx-1)*12+10))<1e-6,`พิมพ์ s_x = 12, e_x = 5 → B = (${nx}−1)×12 + 2×5 = ${g('B').value}`); }
 else { typ(g('ex'),5); ok(Math.abs(+g('B').value-10)<1e-6,'nx = 1: e_x = 5 → B = 10'); }
 if(g('sy')){ typ(g('sy'),10); typ(g('ey'),4); ok(Math.abs(+g('N').value-((ny-1)*10+8))<1e-6,`พิมพ์ s_y = 10, e_y = 4 → N = ${g('N').value}`); }
 const sx=g('sx')?+g('sx').value:0; typ(g('B'),40); ok(Math.abs(+g('ex').value-(40-(nx-1)*sx)/2)<0.051,'พิมพ์ B = 40 เอง → e_x ปรับตาม = '+g('ex').value);
 ok(/B = \(/.test(ed.querySelector('[data-ape-msg]').textContent),'แสดงสมการ B = (n−1)s + 2e สด');
 ed.querySelector('.ap-std').click(); await sleep(20);
 const D=w.AnchorPattern.data(), u=v=>Math.ceil(v*2-1e-9)/2;
 ok((!g('sx')||+g('sx').value===u(D.g.smin))&&+g('ex').value===u(D.pe)&&+g('ey').value===u(D.pe),`📏 ระยะมาตรฐาน: s = ${u(D.g.smin)} (ACI 17.9.2) · e = ${u(D.pe)} cm (AISC J3.4)`);
 ok(Math.abs(+g('B').value-((nx-1)*(g('sx')?u(D.g.smin):0)+2*u(D.pe)))<1e-6,'หลังกดมาตรฐาน B คำนวณใหม่ = '+g('B').value);
 const Bset=+g('B').value, Nset=+g('N').value; ed.querySelector('[data-ap-use]').click(); await sleep(200);
 ok(Math.abs(+$('p3B').value-Bset)<1e-6&&Math.abs(+$('p3N').value-Nset)<1e-6,`ใช้รูปแบบ → แผ่นในแบบ ${$('p3B').value} × ${$('p3N').value} cm`);
 /* ② หน้าแก้ไข Anchor ขั้น ① การ์ดรูปแบบ */
 const AE=w.AnchorEditor; AE.open(); await sleep(150); if(AE.showStep) AE.showStep(1); await sleep(150);
 const pc=$('aeProps')&&$('aeProps').querySelector('[data-aepat]');
 if(pc){ pc.click(); await sleep(40); const b=$('aeOptEd'), q=f=>b.querySelector(`[data-aoe="${f}"]`);
   ok(q('ex')&&q('B')&&b.querySelector('.ap-std'),'หน้าแก้ไข Anchor: กล่องแก้รูปแบบมี e + แผ่นอัตโนมัติ + ปุ่มมาตรฐาน');
   typ(q('ex'),6); const n2=+b.querySelector('[data-aoe-msg]').dataset.nx; ok(Math.abs(+q('B').value-((n2-1)*(q('sx')?+q('sx').value:0)+12))<1e-6,'หน้าแก้ไข: e_x = 6 → B อัปเดต '+q('B').value); }
 else ok(true,'(ข้าม) ไม่มีการ์ดรูปแบบในขั้น ①');
 /* ③ ความหนาแผ่น t: รายการไม่มีรูป เรียง Ratio มาก → น้อย */
 AE.select('plate'); await sleep(150); AE.showStep(1); await sleep(200);
 { const rows=[...$('aeProps').querySelectorAll('.ao-ptrow')], rr=rows.map(r=>parseFloat((r.textContent.match(/Ratio ([\d.]+)/)||[])[1]));
   ok(rows.length>=3&&!rows.some(r=>r.querySelector('svg')),'ความหนาแผ่น t เป็นรายการ '+rows.length+' แถว ไม่มีรูป');
   ok(rr.every((v,i)=>i===0||rr[i-1]>=v-1e-9),'เรียง Ratio t_req/t มาก → น้อย: '+rr.join(' > '));
   ok(rows.some(r=>r.classList.contains('cur'))&&rows.filter(r=>r.querySelector('[data-aeuse^="pt|"]')).length===rows.length-1,'แถวที่ใช้อยู่มี ● · แถวอื่นมีปุ่ม ✔ เลือก'); }
 ok(errors.length===0,'ไม่มี error ในหน้า: '+errors.slice(0,3).join(' | '));
 console.log(fails?fails+' FAIL':'\nALL PASS'); process.exit(fails?1:0);
})();
