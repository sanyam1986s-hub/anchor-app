// v2.13.6: ปุ่ม 🆕 สร้างงานใหม่ เด่นชัดอยู่หน้าสุดของแถบบน · เปิดโปรแกรม/สร้างงานใหม่ = popup 3 ขั้น (กลุ่ม → แบบ → ชื่องาน + ค่า) · ชื่องานต้องใส่
const {load}=require(__dirname+'/harness2.js');
const {w,errors}=load(process.argv[2],'https://app.test/index.html'); const d=w.document;
let fails=0; const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m); if(!c) fails++;};
const sleep=ms=>new Promise(r=>setTimeout(r,ms)); const $=id=>d.getElementById(id);
(async()=>{
 await sleep(900); w.showAppTab('support'); await sleep(100);
 ok((m=>m&&(+m[1]*1e6+ +m[2]*1e3+ +m[3])>=2013006)(d.title.match(/v?(\d+)\.(\d+)\.(\d+)/)),'ชื่อหน้าเป็น v2.13.6 ขึ้นไป: '+d.title);
 const nb=$('spNewTop'), tabs=d.querySelector('.app-tabs');
 ok(!!nb&&tabs&&tabs.firstElementChild===nb&&/สร้างงานใหม่/.test(nb.textContent)&&nb.classList.contains('app-new'),'ปุ่ม 🆕 สร้างงานใหม่ อยู่หน้าสุดของแถบบน (sticky)');
 ok(!!$('spNewFab'),'มีปุ่มลอย 🆕 งานใหม่ สำหรับมือถือ');
 nb.click(); await sleep(60); const gb=$('spGallery');
 ok(gb&&gb.style.display==='flex'&&/สร้างงานใหม่/.test(gb.querySelector('h2').textContent)&&/1\/3/.test(gb.querySelector('.sg-step').textContent),'กดปุ่ม → popup สร้างงานใหม่ ขั้นที่ 1/3 เลือกกลุ่ม');
 gb.querySelector('[data-grp="fire"]').click(); await sleep(30);
 ok(/2\/3/.test(gb.querySelector('.sg-step').textContent)&&/ชื่องาน/.test($('sgGo').textContent),'ขั้นที่ 2/3 เลือกแบบ · ปุ่ม ถัดไป: ชื่องาน + ค่า');
 gb.querySelector('[data-tpl="T11"]').click(); await sleep(20); $('sgGo').click(); await sleep(450);
 const wz=$('swPop'), SM=w.SupportModel;
 ok(gb.style.display==='none'&&wz&&wz.classList.contains('open')&&SM.wiz.step===1&&w.SupportUI._st.tpl==='T11','ขั้นที่ 3/3 → popup ตั้งค่างาน ① (แบบ T11)');
 ok($('swName').value===''&&$('swName').required&&/ต้องใส่/.test($('swForm').textContent),'ชื่องานว่าง + ทำเครื่องหมาย * ต้องใส่');
 ok($('swForm').querySelectorAll('[data-m]').length>=8,'ขั้น ① มีช่องค่าระยะ/คอนกรีต/เหล็ก ('+$('swForm').querySelectorAll('[data-m]').length+' ช่อง)');
 wz.querySelector('[data-sw="next"]').click(); await sleep(60);
 ok(SM.wiz.step===1&&$('swName').classList.contains('sw-bad')&&/ใส่ชื่องาน/.test($('swMsg').textContent),'กดถัดไปโดยไม่ใส่ชื่อ → ไม่ไปต่อ + เตือนให้ใส่ชื่องาน');
 $('swName').value='ทดสอบ v2.13.6 Clevis จุด 3'; $('swName').dispatchEvent(new w.Event('input',{bubbles:true}));
 wz.querySelector('[data-sw="next"]').click(); await sleep(80); ok(SM.wiz.step===2,'ใส่ชื่อแล้ว → ไปขั้น ② ได้');
 const n0=SM.list().length; wz.querySelector('[data-sw="done"]').click(); await sleep(450);
 ok(!wz.classList.contains('open')&&SM.list().length===n0+1&&SM.list()[0].name==='ทดสอบ v2.13.6 Clevis จุด 3'&&SM.list()[0].tpl==='T11','✔ เสร็จ → บันทึกงานชื่อที่ใส่ แบบ T11');
 ok(/ทดสอบ v2\.13\.6/.test(($('ojCur')||{}).textContent||''),'แถบงานแสดงชื่องานใหม่');
 /* ตั้งค่าจากแถบงาน (⚙️) ไม่บังคับชื่อ เหมือนเดิม */
 SM.openWiz(null,1); await sleep(60); ok(!SM.wiz.req&&!$('swName').required,'⚙️ ตั้งค่างาน 2 ขั้น จากแถบ: ไม่ใช่งานใหม่ ไม่บังคับ'); SM.closeWiz();
 ok(!errors.filter(e=>!/favicon|sw\.js|serviceWorker/i.test(e)).length,'ไม่มี error ในหน้า: '+errors.slice(0,3).join(' | '));
 console.log(fails?`\n${fails} FAIL`:'\nALL PASS'); w.close(); process.exit(fails?1:0);
})();
