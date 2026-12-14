// v2.8.2 (+v2.8.3 แท็บป้อนค่าเดียว): การ์ดหัว Support (เลือกรูปแบบ · โหมด · พิมพ์) ย้ายเข้าแท็บ 🏗️ สร้าง/แก้ไข Model ในแถบคำสั่ง Model
const {load}=require(__dirname+'/harness2.js');
const {w,errors}=load(process.argv[2],'https://app.test/index.html'); const d=w.document;
let fails=0; const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m); if(!c) fails++;};
const sleep=ms=>new Promise(r=>setTimeout(r,ms)); const $=id=>d.getElementById(id);
(async()=>{
 await sleep(600);
 const DK=w.SupportDock, U=w.SupportUI, P=$('spMdlPane'), card=$('spSvg').closest('.card');
 ok(!!P&&$('spInBody').contains(P)&&P.dataset.inpane==='p0','แผง 0. รูปแบบ · โหมด เป็นแท็บย่อยในแท็บป้อนค่าเดียว');
 const tab=d.querySelector('#smDockTabs [data-dock="in"]'), sub=d.querySelector('#spInTabs [data-in="p0"]');
 ok(!!tab&&d.querySelectorAll('#smDockTabs [data-dock]').length===1&&!!sub&&d.querySelector('#spInTabs .sp-intab')===sub,'แถบ Model มีแท็บ 📝 ป้อนค่า แท็บเดียว · แท็บย่อยแรก = 0. รูปแบบ · โหมด');
 ok(P.contains($('spTpls'))&&P.querySelector('.sp-tstrip')&&P.querySelectorAll('.sp-tpl').length===Object.keys(w.SupportEngine.TEMPLATES).length,'เลือกรูปแบบ T1–T6 (แถบเลื่อน) อยู่ในแผง');
 ok(P.querySelectorAll('.sp-mode').length===2&&P.contains($('spModeHint')),'ปุ่มโหมดการทำงาน 2 ปุ่ม + คำอธิบาย อยู่ในแผง');
 ok([...d.querySelectorAll('#rbSpOut button')].some(b=>/พิมพ์รายการคำนวณ Support/.test(b.textContent))&&![...P.querySelectorAll('button')].some(b=>/พิมพ์รายการคำนวณ/.test(b.textContent)),'v2.9: ปุ่ม 🖨️ พิมพ์รายการคำนวณ Support ย้ายเข้า Ribbon ไฟล์ (ไม่ซ้ำในแผง)');
 const hc=d.querySelector('#supportApp .card.sp-hdrgone');
 ok(!!hc&&/ระบบออกแบบ Support/.test(hc.textContent)&&hc.children.length===1,'การ์ดหัวเดิมว่างและถูกซ่อนจากหน้าหลัก');
 ok(d.querySelectorAll('#supportApp .sp-tpl').length===Object.keys(w.SupportEngine.TEMPLATES).length&&d.querySelectorAll('#supportApp .sp-mode').length===2,'ไม่มีปุ่มซ้ำ (ID/ปุ่มเดิมย้าย ไม่ได้คัดลอก)');
 const kids=[...card.children].map(c=>c.id||c.tagName);
 ok(kids[0]==='H2'&&kids.indexOf('spMdlBar')===1&&kids.indexOf('spInTabs')===2&&kids.indexOf('spAssign')<0&&kids.indexOf('spMdlPane')<0,'ลำดับในการ์ด: หัว → แถบ → แท็บป้อนค่าเดียว ('+kids.slice(0,4).join(' · ')+')');
 /* เปิด/ปิด */
 DK.open('md'); await sleep(30);
 ok(DK.cur==='in'&&$('spInTabs').classList.contains('dock-on')&&w.SupportLayout.tab==='p0'&&!P.classList.contains('sp-tabhide'),'open(md) → แผงป้อนค่าเด้ง แท็บย่อย 0. รูปแบบ');
 ok(!P.classList.contains('sm-dockp')&&$('spAssign').classList.contains('sp-tabhide'),'แสดงทีละแท็บย่อยในแผงเดียว');
 /* ใช้งานจากในแผง */
 P.querySelector('.sp-mode[data-mode="design"]').click(); await sleep(350);
 P.querySelector('.sp-tpl[data-tpl="T3"]').click(); await sleep(350);
 ok(U._st.tpl==='T3'&&U._st.last&&U._st.last.cfg.tpl==='T3','คลิก T3 ในแผง → เปลี่ยนรูปแบบและคำนวณใหม่');
 ok(U._st.mode==='design'&&P.querySelector('.sp-mode[data-mode="design"]').classList.contains('active'),'โหมดออกแบบจากในแผง ทำงาน');
 P.querySelector('.sp-mode[data-mode="check"]').click(); await sleep(300);
 ok(U._st.mode==='check'&&/ตรวจ/.test($('spModeHint').textContent),'สลับโหมดตรวจสอบจากในแผง + คำอธิบายเปลี่ยน');
 ok(DK.cur==='in'&&w.SupportLayout.tab==='p0','แผงยังเปิดอยู่หลังเปลี่ยนค่า');
 d.dispatchEvent(new w.KeyboardEvent('keydown',{key:'Escape',bubbles:true})); await sleep(20);
 ok(DK.cur===''&&!$('spInTabs').classList.contains('dock-on'),'Esc = ปิดแผง');
 tab.click(); await sleep(20); tab.click(); await sleep(20); ok(DK.cur==='','กดแท็บซ้ำ = ปิด');
 /* ปุ่ม 🆕 ในแผง = popup สร้าง Model */
 ok(!P.querySelector('[data-sm-go]')&&!d.querySelector('#spMdlBar [data-sm="new"]'),'ไม่มีปุ่ม 🆕 สร้าง Model ที่ป้อนค่าซ้ำ');
 /* goTo จากแถบสรุป → เปิดแผง */
 DK.close(); w.ConsoleUI&&0; DK.reveal($('spTpls')); ok(DK.cur==='in','reveal(เป้าหมายในแผง) → เปิดแผงป้อนค่า');
 DK.close(); DK.reveal($('sp_mat')); ok(DK.cur==='in','reveal(ช่องข้อมูลออกแบบ) → เปิดแผงข้อมูลออกแบบ');
 DK.close();
 ok(d.querySelector('#spMdlBar').querySelectorAll('[data-sm]').length===3,'คำสั่ง 💾 · 📂 · 🔩 ยังอยู่ในแถบ');
 const asT=d.querySelector('#spInTabs [data-in="as"]'); DK.open('in'); asT.click(); await sleep(20);
 ok(DK.cur==='in'&&!$('spAssign').classList.contains('sp-tabhide')&&/ยังไม่ได้เลือก/.test($('spAssign').textContent)&&!$('spAssign').querySelector('[data-m]'),'แท็บย่อย 🎯 ยังไม่เลือก = คำแนะนำ (ไม่ซ้ำช่องระยะ)'); DK.close();
 const real=errors.filter(e=>!/getContext|not implemented/i.test(e)); ok(!real.length,'ไม่มี error ('+real.slice(0,2).join(' | ')+')');
 console.log(fails?`${fails} FAILED`:'ALL PASS'); process.exit(fails?1:0);
})();
