// v2.14.6–2.14.7: แผงคำสั่งแสดงผลด้านขวาของจอรูป (Support + Anchor) · รูป Anchor เต็ม tab · ชิ้นที่เลือกกระพริบ + ป้าย · แถบย้อนกลับไม่ลอยบัง
//                 ปุ่มท้ายแผงป้อนค่า ◀ ย้อนกลับ · ไปต่อ ▶ · ✕ ยกเลิก (คืนค่า) · ✔ ตกลง (ปิดแผง)
const {load}=require(__dirname+'/harness2.js');
const {w,errors}=load(process.argv[2],'https://app.test/index.html'); const d=w.document;
let fails=0; const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m); if(!c) fails++;};
const sleep=ms=>new Promise(r=>setTimeout(r,ms)); const $=id=>d.getElementById(id);
const ev=(el,t)=>el.dispatchEvent(new w.Event(t,{bubbles:true,cancelable:true}));
(async()=>{
 await sleep(700);
 /* ① Support: แผงขวา */
 w.showAppTab('support'); await sleep(200);
 const side=$('spSide');
 ok(side&&side.classList.contains('vs-side')&&side.closest('#spVp'),'Support: มีแผง ⚙️ ชุดคำสั่งแสดงผล #spSide ในจอรูป');
 ok(side&&side.querySelector('.vs-gdim .sp-dg[data-dg="3D"]')&&side.querySelector('.vs-gres .sp-dg[data-dg="M"]')&&side.querySelector('.vs-gcmb #sp_combo'),'กลุ่ม มุมมอง · ผลที่แสดง (M) · ชุดแรง (Combo) อยู่ในแผงขวา');
 ok(side&&side.querySelector('#sp3dBar.vs-grp'),'กลุ่ม 🧊 มุมมอง 3D อยู่ในแผงขวา');
 { const col=side.querySelector('[data-vscol]'); col.click(); await sleep(30); const h=side.classList.contains('vs-hide'); col.click(); await sleep(30);
   ok(h&&!side.classList.contains('vs-hide'),'ปุ่ม ▸/◂ ย่อ-ขยายแผงขวาได้'); }
 side.querySelector('.sp-dg[data-dg="M"]').click(); await sleep(60);
 ok(side.querySelector('.sp-dg[data-dg="M"]').classList.contains('active')||side.querySelector('.sp-dg[data-dg="M"]').getAttribute('aria-pressed')==='true','กดปุ่ม M ในแผงขวาได้ (คลิกยังทำงานหลังย้าย)');
 /* ② Support: ปุ่มท้ายแผงป้อนค่า */
 w.SupportDock.open('in'); await sleep(120);
 const sp=$('spInTabs'), nv=sp&&sp.querySelector(':scope > .in-nav');
 ok(nv&&['prev','next','cancel','ok'].every(a=>nv.querySelector(`[data-innav="${a}"]`)),'Support 📝 ป้อนค่า: มีปุ่ม ◀ ย้อนกลับ · ไปต่อ ▶ · ✕ ยกเลิก · ✔ ตกลง');
 const T=w.InputNav.tabs('sp'); w.SupportLayout.setTab(T[0].k,true); w.InputNav.paint('sp');
 ok(nv.querySelector('[data-innav="prev"]').disabled,'แท็บแรก: ปุ่มย้อนกลับกดไม่ได้');
 nv.querySelector('[data-innav="next"]').click(); await sleep(40);
 ok(w.SupportLayout.tab===T[1].k,'ไปต่อ ▶ → แท็บ '+T[1].k+' ('+nv.querySelector('.in-step').textContent+')');
 nv.querySelector('[data-innav="prev"]').click(); await sleep(40);
 ok(w.SupportLayout.tab===T[0].k,'◀ ย้อนกลับ → แท็บ '+T[0].k);
 { const f=['sp_pB','sp_pN','sp_k'].map($).find(e=>e&&e.type!=='hidden');
   const before=f.value; f.value=String((+before||10)+7); ev(f,'input'); ev(f,'change'); await sleep(60);
   nv.querySelector('[data-innav="cancel"]').click(); await sleep(150);
   ok(f.value===before,`✕ ยกเลิก: ${f.id} คืนค่าเดิม ${before}`);
   ok(!sp.classList.contains('dock-on'),'✕ ยกเลิก แล้วปิดแผง'); }
 w.SupportDock.open('in'); await sleep(120);
 { const f=$('sp_pB'), nb=String((+f.value||20)+2); f.value=nb; ev(f,'input'); ev(f,'change'); await sleep(40);
   nv.querySelector('[data-innav="ok"]').click(); await sleep(150);
   ok(!sp.classList.contains('dock-on')&&f.value===nb,'✔ ตกลง: เก็บค่าใหม่ '+nb+' และปิดแผง'); }
 /* ③ Anchor */
 w.showAppTab('anchor'); await sleep(400);
 for(let i=0;i<20&&!$('aSide');i++) await sleep(150);
 const as=$('aSide');
 ok(as&&as.closest('#aVp')&&$('aVp').contains($('dualGrid')),'Anchor: รูป 2D/3D อยู่ในกรอบ #aVp พร้อมแผงขวา #aSide');
 ok(as&&as.querySelector('.vs-gmode .dual-bar')&&as.querySelector('.vs-gtool #dualTools')&&as.querySelector('.dual-3dbar'),'แผงขวา Anchor: กลุ่ม มุมมองรูป · เครื่องมือในรูป · มุมมอง 3D');
 ok(as&&as.querySelector('#dualTools .ae-open-btn[data-ae-open="1"]'),'ปุ่ม 🔍 แก้ไขเต็มจอ ยังอยู่ใน #dualTools');
 ok(/--avh/.test($('aVp').getAttribute('style')||'')||$('aVp').style.getPropertyValue('--avh')!=='','กำหนดความสูงรูป --avh (เต็มหน้า tab)');
 /* ④ ชิ้นที่เลือกกระพริบ + ป้าย */
 const dv=w.AnchorLayout&&w.AnchorLayout.dualViewer(); if(dv&&w.AnchorEditor&&w.AnchorEditor.select){ w.AnchorEditor.select('bolt:0'); await sleep(200);
   ok(dv.selected==='bolt:0'&&typeof dv.selInfo==='function','เลือก Anchor #1 → รูปเล็กเลือกชิ้นเดียวกัน');
   ok(dv.blinking!==true&&dv.blinkOn!==true,'v2.15.0 รูปเล็ก: ไม่กระพริบ (ชิ้นที่เลือกสีเข้มนิ่ง)');
   ok(/Anchor #1/.test(String(dv.selInfo('bolt:0'))),'ป้ายค่าชิ้นที่เลือก: '+String(dv.selInfo('bolt:0')).split('\n')[0]); }
 else ok(false,'ไม่พบ dualViewer / AnchorEditor.select');
 const css=[...d.querySelectorAll('style')].map(s=>s.textContent).join('\n');
 ok(/@keyframes aeBlink/.test(css)&&/\.ss-backbar\.ss-inapp/.test(css),'CSS: กระพริบ aeBlink + แถบรับค่า Support ไม่ลอย (.ss-inapp)');
 /* ⑤ Anchor: ปุ่มท้ายแผง */
 w.AnchorDock.open('in'); await sleep(150);
 const ap=$('anInTabs'), an=ap&&ap.querySelector(':scope > .in-nav');
 ok(an&&an.querySelectorAll('[data-innav]').length===4,'Anchor 📝 ป้อนค่า: มีปุ่มนำทาง 4 ปุ่ม');
 const TA=w.InputNav.tabs('an'); w.AnchorDock.setTab(TA[0].k,true); w.InputNav.paint('an');
 an.querySelector('[data-innav="next"]').click(); await sleep(40);
 ok(w.AnchorDock.tab===TA[1].k,'Anchor ไปต่อ ▶ → '+TA[1].k);
 { const f=[...$('anchorApp').querySelectorAll('input[type="number"]')].find(e=>e.id&&!e.closest('.in-nav,.ae-full')&&!e.disabled);
   const b0=f.value; f.value=String((+b0||1)+3); ev(f,'input'); ev(f,'change'); await sleep(60);
   an.querySelector('[data-innav="cancel"]').click(); await sleep(150);
   ok(f.value===b0&&!ap.classList.contains('dock-on'),`Anchor ✕ ยกเลิก: ${f.id} คืนค่า ${b0} และปิดแผง`); }
 w.AnchorDock.open('in'); await sleep(100); an.querySelector('[data-innav="ok"]').click(); await sleep(100);
 ok(!ap.classList.contains('dock-on'),'Anchor ✔ ตกลง ปิดแผง');
 ok(errors.length===0,'ไม่มี error ในหน้า: '+errors.slice(0,3).join(' | '));
 console.log(fails?fails+' FAIL':'\nALL PASS'); process.exit(fails?1:0);
})();
