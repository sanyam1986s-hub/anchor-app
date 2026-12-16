/* v2.15.3b — แถบด้านบนซ่อนอัตโนมัติ + 📌 ปักหมุด: หัวเรื่อง · แถบขั้นตอน/คำสั่ง (#cmdBar) · Ribbon · แผง 📝 ป้อนค่า
   ทั้งโหมด 🧭 ทีละขั้น และ 🗂️ อิสระ · รัน: node v2153b.test.js ../index.html */
const {load}=require('./harness2.js');
const {w,errors}=load(process.argv[2]||'../index.html','https://app.test/index.html'); const d=w.document;
w.ResizeObserver=class{ constructor(f){ this.f=f; } observe(){} unobserve(){} disconnect(){} };
const sleep=ms=>new Promise(r=>setTimeout(r,ms)); let fails=0;
const ok=(c,m)=>{ console.log((c?'PASS ':'FAIL ')+m); if(!c) fails++; };
const $=id=>d.getElementById(id);
const PE=(el,t,o)=>{ const E=w.PointerEvent||w.MouseEvent; const e=new E(t,Object.assign({bubbles:true,cancelable:true,button:0},o||{})); Object.defineProperty(e,'pointerType',{value:(o&&o.pointerType)||'mouse'}); el.dispatchEvent(e); };
(async()=>{ await sleep(1500); const AH=w.AutoHide, RB=w.Ribbon;
 ok(AH&&AH.bars.hdr&&AH.bars.cmd,'AutoHide ติดที่หัวเรื่อง + แถบขั้นตอน/คำสั่ง');
 const H=d.querySelector('header'), C=$('cmdBar'), sH=d.querySelector('.ah-strip.ah-hdr'), sC=d.querySelector('.ah-strip.ah-cmd');
 ok(H.classList.contains('ah-off')&&C.classList.contains('ah-off')&&sH&&!sH.hidden&&sC&&!sC.hidden,'เริ่มต้น: หัวเรื่อง + แถบคำสั่งซ่อน เหลือแถบบางที่มี ▾ + 📌');
 ok(/Anchor|ACI 318-25/.test(sH.querySelector('.ah-sum').textContent),'แถบบางหัวเรื่องแสดงชื่อโปรแกรม/รุ่น: '+sH.querySelector('.ah-sum').textContent.slice(0,60));
 /* hover */
 PE(sH,'pointerenter'); await sleep(220); ok(!H.classList.contains('ah-off')&&H.classList.contains('ah-pop'),'เลื่อนเมาส์ผ่านแถบบาง → หัวเรื่องเลื่อนลงมาแสดง (ทับหน้า)');
 PE(sH,'pointerleave'); PE(H,'pointerenter'); await sleep(700); ok(!H.classList.contains('ah-off'),'เมาส์อยู่บนหัวเรื่อง → ยังแสดง');
 PE(H,'pointerleave'); await sleep(700); ok(H.classList.contains('ah-off'),'เมาส์ออกจากแถบ 0.6 วิ → ซ่อนเอง');
 /* click ▾ (touch) */
 sC.querySelector('[data-ahshow]').click(); await sleep(10); ok(!C.classList.contains('ah-off')&&C.classList.contains('ah-pop'),'กด ▾ แถบขั้นตอน/คำสั่ง → แสดง');
 PE(d.body,'pointerdown',{pointerType:'touch'}); await sleep(10); ok(C.classList.contains('ah-off'),'คลิกนอกแถบ → ซ่อน');
 sC.querySelector('[data-ahshow]').click(); await sleep(10); $('cmdRun')&&PE($('cmdRun'),'pointerdown'); await sleep(10); ok(!C.classList.contains('ah-off'),'กดปุ่มในแถบ (คำนวณ) → แถบยังแสดง ไม่หายกลางคัน');
 d.dispatchEvent(new w.KeyboardEvent('keydown',{key:'Escape',bubbles:true})); await sleep(10); ok(C.classList.contains('ah-off'),'Esc → ซ่อน');
 /* pin */
 sC.querySelector('[data-ahpin]').click(); await sleep(10); ok(!C.classList.contains('ah-off')&&!C.classList.contains('ah-pop')&&sC.hidden&&w.localStorage.getItem('ahPin_cmd')==='1','📌 ปัก → แถบคำสั่งค้าง (อยู่ในตำแหน่งเดิม) แถบบางหายไป จำค่าไว้');
 PE(d.body,'pointerdown'); await sleep(10); ok(!C.classList.contains('ah-off'),'ปักแล้ว คลิกนอกแถบ → ไม่ซ่อน');
 const ip=C.querySelector('.ah-inpin'); ok(ip&&ip.classList.contains('on'),'ปุ่ม 📌 ในแถบแสดงสถานะปักอยู่');
 /* both modes */
 const vb=$('cmdView'); if(vb){ vb.querySelector('[data-v="step"]').click(); await sleep(50); ok(!C.classList.contains('ah-off'),'โหมด 🧭 ทีละขั้น: แถบที่ปักยังแสดง');
   ip.click(); await sleep(10); ok(C.classList.contains('ah-off')&&!sC.hidden,'โหมด 🧭: เลิกปัก → ซ่อนอัตโนมัติ'); PE(sC,'pointerenter'); await sleep(220); ok(C.classList.contains('ah-pop'),'โหมด 🧭: เลื่อนเมาส์ผ่าน → แสดง'); AH.show('cmd',false);
   vb.querySelector('[data-v="free"]').click(); await sleep(50); ok(C.classList.contains('ah-off'),'โหมด 🗂️ อิสระ: ยังซ่อนอัตโนมัติ'); sC.querySelector('[data-ahshow]').click(); await sleep(10); ok(C.classList.contains('ah-pop'),'โหมด 🗂️: กด ▾ → แสดง'); AH.show('cmd',false); }
 else ok(false,'ไม่พบปุ่มโหมด');
 sH.querySelector('[data-ahpin]').click(); await sleep(10); ok(!H.classList.contains('ah-off')&&sH.hidden,'📌 หัวเรื่อง → แสดงค้าง'); H.querySelector('.ah-inpin').click(); await sleep(10); ok(H.classList.contains('ah-off'),'กด 📌 ในหัวเรื่อง → กลับซ่อนอัตโนมัติ');
 /* ribbon */
 const R=$('rbBar'); ok(R.classList.contains('rb-auto')&&!R.classList.contains('rb-open'),'Ribbon: เริ่มต้นแถบคำสั่งซ่อน (เห็นแถบเมนู)');
 PE(R.querySelector('.rb-menu'),'pointerenter'); await sleep(300); ok(R.classList.contains('rb-open'),'Ribbon: เลื่อนเมาส์ผ่านแถบเมนู → แถบคำสั่งแสดง');
 R.querySelector('[data-rbt="input"]').click(); await sleep(10); ok(R.classList.contains('rb-open')&&RB.tab==='input','Ribbon: กดแท็บ 📝 ป้อนค่า หลังเลื่อนเมาส์ผ่าน → ยังแสดง (ไม่สลับปิด)');
 R.querySelector('[data-rb="an-a1"],[data-rb="sp-p1"]').click(); await sleep(10); ok(!R.classList.contains('rb-open'),'Ribbon: กดคำสั่ง → ซ่อนเอง');
 R.querySelector('[data-rbshow]').click(); await sleep(10); ok(R.classList.contains('rb-open'),'Ribbon: กด ▾ แสดงแถบคำสั่ง → แสดง');
 R.querySelector('[data-rbpin]').click(); await sleep(10); PE(d.body,'pointerdown'); await sleep(10); ok(R.classList.contains('rb-open')&&R.classList.contains('rb-pinned')&&w.localStorage.getItem('rbPin')==='1','Ribbon: 📌 ปัก → ค้าง คลิกนอกไม่ซ่อน');
 R.querySelector('[data-rbpin]').click(); await sleep(10); ok(!R.classList.contains('rb-open'),'Ribbon: เลิกปัก → ซ่อนอัตโนมัติ');
 /* input dock pins */
 w.showAppTab('anchor'); await sleep(500); const AD=w.AnchorDock;
 ok(AD&&AD.cur==='','Anchor แผง 📝 ป้อนค่า: เริ่มต้นซ่อน'); const ap=$('anDockPin'); ok(!!ap,'Anchor แผงป้อนค่ามีปุ่ม 📌');
 ap.click(); await sleep(20); ok(AD.cur==='in'&&AD.pinned,'📌 → แผงป้อนค่าเปิดค้าง');
 PE(d.body,'pointerdown'); await sleep(20); ok(AD.cur==='in','ปักแล้ว คลิกนอกแผง → ไม่ซ่อน');
 ap.click(); await sleep(20); PE(d.body,'pointerdown'); await sleep(20); ok(AD.cur==='','เลิกปัก → คลิกนอกแผงซ่อนอัตโนมัติ');
 w.showAppTab('support'); await sleep(800); const SD=w.SupportDock; const sp=$('smDockPin');
 ok(SD&&sp&&SD.cur==='','Support แผง 📝 ป้อนค่า: เริ่มต้นซ่อน + มีปุ่ม 📌');
 sp.click(); await sleep(20); PE(d.body,'pointerdown'); await sleep(20); ok(SD.cur==='in'&&SD.pinned,'Support 📌 → เปิดค้าง คลิกนอกไม่ซ่อน');
 sp.click(); await sleep(20); PE(d.body,'pointerdown'); await sleep(20); ok(SD.cur==='','Support เลิกปัก → ซ่อนอัตโนมัติ');
 ok(errors.length===0,'ไม่มี error ใน console ('+errors.length+')'+(errors.length?' '+String(errors[0]).slice(0,200):''));
 console.log(fails?`\n${fails} FAIL`:'\nALL PASS'); process.exit(fails?1:0);
})().catch(e=>{ console.log('FAIL exception',e&&e.stack||e); process.exit(1); });
