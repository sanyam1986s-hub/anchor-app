// v2.8.2: การ์ดหัว Support (เลือกรูปแบบ · โหมด · พิมพ์) ย้ายเข้าแท็บ 🏗️ สร้าง/แก้ไข Model ในแถบคำสั่ง Model
const {load}=require(__dirname+'/harness2.js');
const {w,errors}=load(process.argv[2],'https://app.test/index.html'); const d=w.document;
let fails=0; const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m); if(!c) fails++;};
const sleep=ms=>new Promise(r=>setTimeout(r,ms)); const $=id=>d.getElementById(id);
(async()=>{
 await sleep(600);
 const DK=w.SupportDock, U=w.SupportUI, P=$('spMdlPane'), card=$('spSvg').closest('.card');
 ok(!!P&&card.contains(P),'มีแผง 🏗️ สร้าง/แก้ไข Model ในการ์ดแบบจำลอง');
 const tab=d.querySelector('#smDockTabs [data-dock="md"]');
 ok(!!tab&&/สร้าง\/แก้ไข Model/.test(tab.textContent)&&d.querySelector('#smDockTabs [data-dock]')===tab,'แท็บ 🏗️ สร้าง/แก้ไข Model เป็นแท็บแรกในแถบ Model');
 ok(P.contains($('spTpls'))&&P.querySelector('.sp-tstrip')&&P.querySelectorAll('.sp-tpl').length===5,'เลือกรูปแบบ T1–T5 (แถบเลื่อน) อยู่ในแผง');
 ok(P.querySelectorAll('.sp-mode').length===2&&P.contains($('spModeHint')),'ปุ่มโหมดการทำงาน 2 ปุ่ม + คำอธิบาย อยู่ในแผง');
 ok([...P.querySelectorAll('button')].some(b=>/พิมพ์รายการคำนวณ Support/.test(b.textContent)),'ปุ่ม 🖨️ พิมพ์รายการคำนวณ Support อยู่ในแผง');
 const hc=d.querySelector('#supportApp .card.sp-hdrgone');
 ok(!!hc&&/ระบบออกแบบ Support/.test(hc.textContent)&&hc.children.length===1,'การ์ดหัวเดิมว่างและถูกซ่อนจากหน้าหลัก');
 ok(d.querySelectorAll('#supportApp .sp-tpl').length===5&&d.querySelectorAll('#supportApp .sp-mode').length===2,'ไม่มีปุ่มซ้ำ (ID/ปุ่มเดิมย้าย ไม่ได้คัดลอก)');
 const kids=[...card.children].map(c=>c.id||c.tagName);
 ok(kids[0]==='H2'&&kids.indexOf('spMdlBar')===1&&kids.indexOf('spInTabs')===2&&kids.indexOf('spAssign')===3&&kids.indexOf('spMdlPane')===4,'ลำดับในการ์ด: หัว → แถบ → ข้อมูลออกแบบ → Assign → แผงสร้าง/แก้ไข ('+kids.slice(0,5).join(' · ')+')');
 /* เปิด/ปิด */
 tab.click(); await sleep(30);
 ok(DK.cur==='md'&&P.classList.contains('sm-dockp')&&P.classList.contains('dock-on')&&tab.classList.contains('active'),'กดแท็บ → แผงเด้ง');
 ok(!$('spInTabs').classList.contains('dock-on')&&!$('spAssign').classList.contains('dock-on'),'เปิดได้ครั้งละแผง');
 /* ใช้งานจากในแผง */
 P.querySelector('.sp-mode[data-mode="design"]').click(); await sleep(350);
 P.querySelector('.sp-tpl[data-tpl="T3"]').click(); await sleep(350);
 ok(U._st.tpl==='T3'&&U._st.last&&U._st.last.cfg.tpl==='T3','คลิก T3 ในแผง → เปลี่ยนรูปแบบและคำนวณใหม่');
 ok(U._st.mode==='design'&&P.querySelector('.sp-mode[data-mode="design"]').classList.contains('active'),'โหมดออกแบบจากในแผง ทำงาน');
 P.querySelector('.sp-mode[data-mode="check"]').click(); await sleep(300);
 ok(U._st.mode==='check'&&/ตรวจ/.test($('spModeHint').textContent),'สลับโหมดตรวจสอบจากในแผง + คำอธิบายเปลี่ยน');
 ok(DK.cur==='md','แผงยังเปิดอยู่หลังเปลี่ยนค่า');
 d.dispatchEvent(new w.KeyboardEvent('keydown',{key:'Escape',bubbles:true})); await sleep(20);
 ok(DK.cur===''&&!P.classList.contains('dock-on'),'Esc = ปิดแผง');
 tab.click(); await sleep(20); tab.click(); await sleep(20); ok(DK.cur==='','กดแท็บซ้ำ = ปิด');
 /* ปุ่ม 🆕 ในแผง = popup สร้าง Model */
 DK.open('md'); P.querySelector('[data-sm-go="new"]').click(); await sleep(60);
 ok($('smPop')&&$('smPop').classList.contains('open'),'ปุ่ม 🆕 สร้าง Model 3 ขั้น ในแผง → popup สร้าง Model');
 $('smPop').querySelector('[data-smp="close"]').click(); await sleep(30);
 /* goTo จากแถบสรุป → เปิดแผง */
 DK.close(); DK.reveal($('spTpls')); ok(DK.cur==='md','reveal(เป้าหมายในแผง) → เปิดแผงสร้าง/แก้ไข');
 DK.close(); DK.reveal($('sp_mat')); ok(DK.cur==='in','reveal(ช่องข้อมูลออกแบบ) → เปิดแผงข้อมูลออกแบบ');
 DK.close();
 ok(d.querySelector('#spMdlBar').querySelectorAll('[data-sm]').length===4,'คำสั่ง Model เดิม 4 ปุ่มยังอยู่ในแถบ');
 const real=errors.filter(e=>!/getContext|not implemented/i.test(e)); ok(!real.length,'ไม่มี error ('+real.slice(0,2).join(' | ')+')');
 console.log(fails?`${fails} FAILED`:'ALL PASS'); process.exit(fails?1:0);
})();
