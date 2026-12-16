// v2.14.2: ชุดคำสั่งแสดงผล (G/D/M/V/N + 3D + Combo + แถบมุมมอง 3D) ลอยอยู่ในกรอบภาพ ทั้ง 2D/3D · version.json + ตรวจเวอร์ชันเอง
const {load}=require(__dirname+'/harness2.js');
const fs=require('fs'), path=require('path');
const {w,errors}=load(process.argv[2],'https://app.test/index.html'); const d=w.document;
let fails=0; const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m); if(!c) fails++;};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
 await sleep(900);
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
   B('3D').click(); await sleep(250);
   ok(vp.dataset.dim==='2d'&&d.getElementById('sp3dBar').hidden&&U._st.diag==='M','กลับ 2D: แถบมุมมอง 3D ซ่อน · ผล M คงเดิม'); }
 ok(/y="\$\{Hd-8\}" class="sp-lbl sp-rcleg"/.test(html),'v2.14.3: คำอธิบายสีลูกศรแรงอยู่ขอบล่างของภาพ ไม่ซ้อนชื่อรูป');
 const vj=JSON.parse(fs.readFileSync(path.join(dir,'version.json'),'utf8')); ok(vj.version===(m&&m.slice(1).join('.')),'version.json ตรงกับเวอร์ชันหน้า: '+vj.version);
 const MA=w.MobileApp; ok(MA&&typeof MA.verCheck==='function'&&typeof MA.vNewer==='function','MobileApp.verCheck / vNewer มีอยู่');
 if(MA&&MA.vNewer){ ok(MA.vNewer('2.14.2','2.14.1')&&!MA.vNewer('2.14.1','2.14.2')&&!MA.vNewer('2.14.2','2.14.2')&&MA.vNewer('2.15.0','2.14.9'),'vNewer เทียบเวอร์ชันถูก'); }
 ok(/caches\.keys\(\)[\s\S]{0,200}anchor-design-/.test(html)&&/getRegistrations/.test(html),'hardRefresh ลบแคช anchor-design-* + unregister SW');
 ok(errors.length===0,'ไม่มี error ในหน้า: '+errors.slice(0,3).join(' | '));
 console.log(fails?fails+' FAIL':'\nALL PASS'); process.exit(fails?1:0);
})();
