// v2.14.2: ชุดคำสั่งแสดงผล (G/D/M/V/N + 3D + Combo + แถบมุมมอง 3D) ลอยอยู่ในกรอบภาพ ทั้ง 2D/3D · version.json + ตรวจเวอร์ชันเอง
const {load}=require(__dirname+'/harness2.js');
const fs=require('fs'), path=require('path');
const {w,errors}=load(process.argv[2],'https://app.test/index.html'); const d=w.document;
let fails=0; const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m); if(!c) fails++;};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
 await sleep(900);
 const _b3=d.querySelector('.sp-dg[data-dg="3D"]'); if(w.SupportUI&&w.SupportUI._st&&w.SupportUI._st.diag==='3D'&&_b3){ _b3.click(); await sleep(250); } /* v2.15.0: เปิดเป็น 3D ก่อน → กลับ 2D สำหรับเทสต์เดิม */
 const dir=path.dirname(process.argv[2]); const html=fs.readFileSync(process.argv[2],'utf8');
 const m=d.title.match(/v?(\d+)\.(\d+)\.(\d+)/); ok(m&&(+m[1]*1e6+ +m[2]*1e3+ +m[3])>=2014002,'ชื่อหน้าเป็น v2.14.2 ขึ้นไป: '+d.title);
 const vp=d.getElementById('spVp');
 ok(vp&&vp.classList.contains('sp-ovl'),'#spVp เป็นกรอบภาพแบบ overlay (.sp-ovl)');
 ok(vp.querySelector('.sp-vpbar .sp-dg[data-dg="G"]')&&vp.querySelector('.sp-vpbar .sp-dg[data-dg="3D"]')&&vp.querySelector('#sp_combo')&&vp.contains(d.getElementById('sp3dBar'))&&vp.contains(d.getElementById('spSvg')),'G/D/M/V/N + 3D + Combo + แถบมุมมอง 3D + รูป อยู่ในกรอบเดียวกัน');
 ok(/\.sp-ovl>\.viewbar\.sp-vpbar\{[^}]*position:absolute/.test(html)||/\.sp-ovl \.sp-vpbar[^{]*\{[^}]*position:absolute/.test(html),'CSS: แถบคำสั่งด้านบน position:absolute ลอยในภาพ');
 ok(/sp3dBar|sp-vp3bar/.test(html)&&/\.sp-vp3bar[^{]*\{[^}]*position:absolute[^}]*bottom/.test(html),'CSS: แถบมุมมอง 3D ลอยที่ขอบล่างของภาพ');
 ok(/var\(--ovt/.test(html)&&/function fitOvl\(/.test(html),'เว้นที่ด้านบน/ล่างตามความสูงแถบ (--ovt/--ovb, fitOvl) ไม่ให้บังรูป');
 ok(/@media print[^@]*\.sp-ovl[^}]*display:none/.test(html)||/@media print[\s\S]{0,400}sp-vpbar[\s\S]{0,80}display:none/.test(html),'พิมพ์: ซ่อนแถบลอย');
 { const h=d.querySelector('.se-hint'); ok(!h||(vp.compareDocumentPosition(h)&w.Node.DOCUMENT_POSITION_FOLLOWING&&!vp.contains(h)),'คำแนะนำ (.se-hint) อยู่ใต้กรอบภาพ ไม่แทรกในกรอบ'); }
 { const U=w.SupportUI, B=k=>vp.querySelector('.sp-dg[data-dg="'+k+'"]');
   B('M').click(); await sleep(80); B('3D').click(); await sleep(250);
   ok(vp.dataset.dim==='3d'&&!d.getElementById('sp3dBar').hidden&&B('M').classList.contains('active'),'3D: แถบคำสั่งเดิมยังลอยในภาพ + แถบมุมมอง 3D แสดง + M ยังเลือก');
   ok(vp.style.getPropertyValue('--ovt')!=='' ,'3D: ตั้งระยะเว้นด้านบนแล้ว --ovt='+vp.style.getPropertyValue('--ovt'));
   ok(B('3D').textContent.trim()==='📐 กลับ 2D'&&/กลับไปรูป 2D/.test((B('3D').getAttribute('aria-description')||B('3D').title)),'v2.14.4: อยู่ 3D ปุ่มสลับชื่อเป็น 📐 กลับ 2D: '+B('3D').textContent);
   ok(vp.classList.contains('sp-3dside'),'v2.14.4: จอกว้าง → แถบมุมมอง 3D ย้ายไปด้านข้างภาพ (.sp-3dside)');
   { const bar=d.getElementById('sp3dBar'), tv=bar.querySelector('.sp-3dv[data-v="top"]'), iv=bar.querySelector('.sp-3dv[data-v="iso"]');
     tv.click(); await sleep(60);
     ok(tv.classList.contains('active')&&tv.getAttribute('aria-pressed')==='true'&&!iv.classList.contains('active')&&U._st.d3.view==='top','v2.14.4: กด Top → ปุ่ม Top เป็นสีเข้ม (active) ปุ่มอื่นไม่ active');
     const cb=d.getElementById('sp3dLoads'), lab=cb&&cb.closest('.sp-3dchk');
     ok(lab&&lab.classList.contains('on')===cb.checked,'v2.14.4: ติ๊ก Loads แล้วป้ายเป็นสีเข้ม (.on) ตามสถานะ');
     if(cb){ cb.click(); await sleep(60); ok(lab.classList.contains('on')===cb.checked,'v2.14.4: เอาติ๊กออก → ป้ายกลับเป็นสีอ่อน');
       cb.click(); await sleep(60); }
     iv.click(); await sleep(60); }
   B('3D').click(); await sleep(250);
   ok(vp.dataset.dim==='2d'&&d.getElementById('sp3dBar').hidden&&U._st.diag==='M','กลับ 2D: แถบมุมมอง 3D ซ่อน · ผล M คงเดิม'); }
 ok(/y="\$\{Hd-8\}" class="sp-lbl sp-rcleg"/.test(html),'v2.14.3: คำอธิบายสีลูกศรแรงอยู่ขอบล่างของภาพ ไม่ซ้อนชื่อรูป');
 ok(vp.querySelector('.sp-dg[data-dg="3D"]').textContent.trim()==='🧊 ดู 3D','v2.14.4: กลับ 2D แล้วปุ่มสลับชื่อเป็น 🧊 ดู 3D');
 ok(/\.sp-vp \.sp-vpbar \.viewbtn\.sp-dg\.active:hover/.test(html)&&/\[data-dg="3D"\]::before[^{]*\{content:none/.test(html),'v2.14.4 CSS: hover ไม่เปลี่ยนเป็นชมพู · ปุ่มสลับไม่มี ○/✓');
 const vj=JSON.parse(fs.readFileSync(path.join(dir,'version.json'),'utf8')); ok(vj.version===(m&&m.slice(1).join('.')),'version.json ตรงกับเวอร์ชันหน้า: '+vj.version);
 const MA=w.MobileApp; ok(MA&&typeof MA.verCheck==='function'&&typeof MA.vNewer==='function','MobileApp.verCheck / vNewer มีอยู่');
 if(MA&&MA.vNewer){ ok(MA.vNewer('2.14.2','2.14.1')&&!MA.vNewer('2.14.1','2.14.2')&&!MA.vNewer('2.14.2','2.14.2')&&MA.vNewer('2.15.0','2.14.9'),'vNewer เทียบเวอร์ชันถูก'); }
 ok(/caches\.keys\(\)[\s\S]{0,200}anchor-design-/.test(html)&&/getRegistrations/.test(html),'hardRefresh ลบแคช anchor-design-* + unregister SW');
 ok(/\.sp-3dside>\.sp-vp3bar\{[^}]*flex-direction:column/.test(html)&&/\.sp-3dchk\.on\{/.test(html)&&/\.sp-3dv\.active[,{]/.test(html),'v2.14.4 CSS: แถบข้างเรียงแนวตั้ง · ปุ่ม/ตัวเลือกที่เลือกเป็นสีเข้ม');
 ok(errors.length===0,'ไม่มี error ในหน้า: '+errors.slice(0,3).join(' | '));
 console.log(fails?fails+' FAIL':'\nALL PASS'); process.exit(fails?1:0);
})();
