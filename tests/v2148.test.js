// v2.14.8: แผงขวาแยกกลุ่มตามชนิดการแสดง · เปิด/ปิด = ช่องติก ☑/☐ · เลือกได้ 1 = ปุ่มกลม ◉/○ (Support + Anchor + หน้าแก้ไขเต็มจอ)
const {load}=require(__dirname+'/harness2.js');
const {w,errors}=load(process.argv[2],'https://app.test/index.html'); const d=w.document;
let fails=0; const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m); if(!c) fails++;};
const sleep=ms=>new Promise(r=>setTimeout(r,ms)); const $=id=>d.getElementById(id);
(async()=>{
 await sleep(700);
 /* Support 3D */
 w.showAppTab('support'); await sleep(200);
 const b3=$('sp3dBar');
 ok(b3.querySelector('.vs-s3v .sp-3dv[data-v="iso"]')&&!b3.querySelector('.sp-3dchk'),'Support 3D: แผงขวา = มุมมอง 3D (เลือก 1) เท่านั้น ไม่มีช่องติกปน');
 { const ck=$('spChk'); ok(ck&&$('spVp').contains(ck)&&ck.contains($('sp3dLoads'))&&ck.contains($('sp3dReact'))&&!!ck.closest('.vs-side'),'Support: ช่องติก แรงกระทำ + ค่า · Reaction อยู่แถบใต้รูป ในกรอบรูป');
   { const _b3=d.querySelector('.sp-dg[data-dg="3D"]'); if(w.SupportUI&&w.SupportUI._st&&w.SupportUI._st.diag==='3D'&&_b3){ _b3.click(); await sleep(250); } } /* v2.15.0 เปิดเป็น 3D ก่อน → กลับ 2D */ 
   ok(ck.hidden,'โหมด 2D: แถบติก 3D ซ่อน');
   $('spSide').querySelector('.sp-dg[data-dg="3D"]').click(); await sleep(150); ok(!ck.hidden,'กด 🧊 ดู 3D → แถบติกใต้รูปแสดง');
   $('sp3dReact').click(); await sleep(60); ok(!$('sp3dReact').checked&&!$('sp3dReact').closest('.sp-3dchk').classList.contains('on'),'ไม่ติก Reaction → ช่องว่าง'); $('sp3dReact').click(); await sleep(40);
   $('spSide').querySelector('.sp-dg[data-dg="3D"]').click(); await sleep(100); }
 /* Anchor */
 w.showAppTab('anchor'); await sleep(500); for(let i=0;i<20&&!$('aSide');i++) await sleep(150); await sleep(1700);
 const t=$('dualTools'), sl=k=>t.querySelector(`:scope > .vs-sub[data-tslot="${k}"]`);
 ok(sl('force')&&sl('force').contains($('diagForceSel')),'Anchor: ⚖️ แรงที่แสดงในผัง = กลุ่มของตัวเลือกแรง');
 { const ck=$('aChk'), sh=ck&&ck.querySelector('.vs-sub[data-tslot="show"]');
   ok(ck&&$('aVp').contains(ck)&&!!ck.closest('.vs-side'),'Anchor: แถบช่องติกอยู่ในแผงคำสั่ง ภายในกรอบรูป #aVp (v2.15.0)');
   ok(sh&&sh.contains($('forceValBtn'))&&sh.contains($('dimToggleBtn')),'Anchor: ☑ ผัง 2D = ค่าแรง + เส้นบอกระยะ (ช่องติกใต้รูป)');
   ok(ck.querySelector('.vs-chk3d .dual-layers [data-dl="dims"]'),'Anchor: ☑ ภาพ 3D = ชั้นแสดง (ช่องติกใต้รูป)');
   ok(![...$('aSide').querySelectorAll('.dimbtn:not(#labelModeBtn),.dual-lay')].some(e=>!ck.contains(e)),'แผงขวา: ช่องติกอยู่ในกลุ่มช่องติกเท่านั้น'); }
 ok(sl('label')&&sl('label').contains($('labelModeBtn'))&&sl('label').querySelectorAll('[data-lblm]').length===2,'Anchor: 🏷️ ป้ายกำกับ = ปุ่มกลม พิกัด / ระยะห่าง');
 ok(sl('edit')&&sl('edit').querySelector('[data-ae-open="1"]')&&sl('edit').querySelector('[data-ae-open="bolt"]'),'Anchor: 🛠️ แก้ไข · เลือกชิ้นส่วน');
 ok(['diagForceSel','labelModeBtn'].every(id=>t.contains($(id)))&&$('dualCard').contains($('forceValBtn')),'ปุ่มยังอยู่ในการ์ดรูปเดิม (ตัวจับคลิกเดิม)');
 { const rb=sl('label').querySelector('[data-lblm="dim"]'); rb.click(); await sleep(60);
   ok($('labelModeBtn').classList.contains('active')&&rb.classList.contains('active')&&!sl('label').querySelector('[data-lblm="coord"]').classList.contains('active'),'กด ◉ ระยะห่าง → ป้ายเปลี่ยนเป็นระยะห่าง');
   sl('label').querySelector('[data-lblm="coord"]').click(); await sleep(60); ok(!$('labelModeBtn').classList.contains('active'),'กด ◉ พิกัด → กลับเป็นพิกัด'); }
 { const fv=$('forceValBtn'), a0=fv.classList.contains('active'); fv.click(); await sleep(40);
   ok(fv.classList.contains('active')!==a0&&/แสดงค่าแรง/.test(fv.textContent),'ติก/ไม่ติก ค่าแรง: ข้อความคงที่ "แสดงค่าแรง" สถานะดูจากช่องติก'); fv.click(); await sleep(30); }
 const as=$('aSide');
 ok(as.querySelector('.dual-3dbar .vs-sub[data-tslot="dv"] [data-dv="iso"]')&&as.querySelector('.dual-3dbar .vs-sub[data-tslot="mount"] [data-mount="wall"]'),'Anchor 3D: มุมมอง 3D กับ หน้าคอนกรีต แยกกลุ่ม');
 ok(!as.querySelector('.dual-3dbar .dual-sep')&&!d.querySelector('#aChk .dual-sep'),'ตัดตัวคั่นข้อความเดิมออก');
 ok(!$('dtMenu')||!!$('dtMenu').closest('.vs-gtab'),'📋 ตารางในรูป เป็นกลุ่มของตัวเอง');
 /* หน้าแก้ไขเต็มจอ */
 w.AnchorEditor.open(); await sleep(300);
 const vb=d.querySelector('#aeMain .diagram-side .viewbar');
 ok(vb&&vb.classList.contains('ae-vside'),'หน้าแก้ไขเต็มจอ: แถบปุ่มรูปเป็นแผงขวา (.ae-vside)');
 const vs=k=>vb.querySelector(`:scope > .vs-sub[data-tslot="${k}"]`);
 ok(vs('view')&&vs('view').querySelector('[data-view="plan"]')&&vs('view').querySelector('[data-view="sectionX"]'),'แผงขวาหน้าแก้ไข: 🧭 มุมมองรูป (ผังบน · รูปตัด · 3D)');
 ok(vs('force').contains($('diagForceSel'))&&vs('label').contains($('labelModeBtn')),'แผงขวาหน้าแก้ไข: ⚖️ แรง · 🏷️ ป้าย');
 { const ec=d.querySelector('#aeMain .diagram-side > .ae-chk'); ok(ec&&ec.contains($('dimToggleBtn'))&&ec.contains($('forceValBtn'))&&ec.previousElementSibling&&ec.previousElementSibling.id==='diagram','หน้าแก้ไข: ช่องติก ค่าแรง · เส้นบอกระยะ อยู่ใต้รูปผัง'); }
 { const tv=d.querySelector('#aeFull .ae-3d .ae-3dv'); ok(tv&&tv.querySelectorAll('[data-aev]').length===4&&!d.querySelector('#aeCmds [data-aev]'),'หน้าแก้ไข: ปุ่มมุมมอง 3D ย้ายจากแถบคำสั่งด้านบน → อยู่ในกรอบภาพ 3D');
   tv.querySelector('[data-aev="top"]').click(); await sleep(40); ok(tv.querySelector('[data-aev="top"]').classList.contains('active')&&!tv.querySelector('[data-aev="iso"]').classList.contains('active'),'กด ◉ ด้านบน → เลือกได้ทีละ 1'); }
 w.AnchorEditor.close(true); await sleep(300);
 ok($('aChk').contains($('dimToggleBtn'))&&sl('force').contains($('diagForceSel')),'ปิดหน้าแก้ไข → ปุ่มกลับเข้ากลุ่มเดิม (ติกใต้รูป · แรงในแผงขวา)');
 const css=[...d.querySelectorAll('style')].map(s=>s.textContent).join('\n');
 ok(/#aChk \.dimbtn\.active::before[^{]*\{content:'✓'/.test(css)&&/\.vs-rb\.active::before\{/.test(css),'CSS: ช่องติก ✓ และปุ่มกลม ◉');
 ok(errors.length===0,'ไม่มี error ในหน้า: '+errors.slice(0,3).join(' | '));
 console.log(fails?fails+' FAIL':'\nALL PASS'); process.exit(fails?1:0);
})();
