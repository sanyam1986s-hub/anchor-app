// v2.8.1: รายการหน้าตัดประหยัด ±2 ทุกชนิดเหล็ก · เรียงใหญ่→เล็ก · ดับเบิลคลิกใช้ + ตรวจทันที
const {load}=require(__dirname+'/harness2.js');
const {w,errors}=load(process.argv[2],'https://app.test/index.html'); const d=w.document;
let fails=0; const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m); if(!c) fails++;};
const sleep=ms=>new Promise(r=>setTimeout(r,ms)); const $=id=>d.getElementById(id);
const fire=(el,t)=>el.dispatchEvent(new w.MouseEvent(t,{bubbles:true,cancelable:true}));
(async()=>{
 await sleep(600);
 w.showAppTab('support'); await sleep(200);
 d.querySelector('.sp-tpl[data-tpl="T1"]').click(); await sleep(300);
 d.querySelector('.sp-mode[data-mode="design"]').click(); await sleep(300);
 const U=w.SupportUI, SEd=w.SupportEditor;
 ok(typeof U.sectionList==='function','มี SupportUI.sectionList');
 let t0=Date.now(); const SL=U.sectionList('arm',2); const ms=Date.now()-t0;
 ok(SL.length===3,`กลุ่มแขน: ${SL.length} ชนิดเหล็ก (H, C, RHS) · ${ms} ms`);
 SL.forEach(t=>{
   const ws=t.items.map(o=>o.sec.w), desc=ws.every((v,i)=>!i||v<=ws[i-1]);
   const nb=t.items.filter(o=>!o.cur).length;
   ok(desc,`${t.label}: เรียงจากหน้าตัดใหญ่ → เล็ก (${t.items.map(o=>o.sec.name).join(', ')})`);
   ok(nb<=5&&t.items.length>=1,`${t.label}: ไม่เกิน ±2 ขนาดรอบหน้าตัดประหยัดสุด (${t.items.length} แถว)`);
   if(!t.none){ const b=t.items.find(o=>o.best); ok(b&&b.ok&&t.items.filter(o=>o.sec.w<b.sec.w).every(o=>!o.ok),`${t.label}: ประหยัดสุด ${b&&b.sec.name} ผ่าน และขนาดที่เบากว่าไม่ผ่าน`); }
 });
 // editor on member arm
 const arm=U._st.last.an.model.members.find(m=>m.group==='arm');
 SEd.open('mem:'+arm.id,1); await sleep(300);
 const box=d.querySelector('#seFull .se-st[data-st="1"] .se-sl[data-sl-g="arm"]');
 ok(!!box,'ขั้น ① ของ Member แขน มีกล่อง 📋 หน้าตัดประหยัด ±2');
 const rows=[...box.querySelectorAll('[data-se-sec]')];
 ok(rows.length===SL.reduce((a,t)=>a+t.items.length,0),`แสดงครบ ${rows.length} แถว ทุกชนิด`);
 // pick a passing row that is not current, prefer a different type
 const curS=$('sp_s_arm').value, target=rows.find(r=>!r.classList.contains('ng')&&!r.classList.contains('cur')&&r.dataset.seSec.split('|')[1]!==$('sp_t_arm').value)||rows.find(r=>!r.classList.contains('cur')&&!r.classList.contains('ng'));
 const [g,ty,nm]=target.dataset.seSec.split('|');
 fire(target,'click'); await sleep(50);
 ok(target.classList.contains('pick')&&$('sp_s_arm').value===curS,'คลิกครั้งเดียว = เลือกแถว (ยังไม่เปลี่ยนค่า)');
 fire(target,'dblclick'); await sleep(400);
 ok($('sp_t_arm').value===ty&&$('sp_s_arm').value===nm,`ดับเบิลคลิก → ใช้ ${nm} (${ty}) ทันที`);
 ok(U._st.mode==='check','เปลี่ยนเป็นโหมดตรวจตามค่าที่เลือก (Auto ไม่ทับ)');
 ok(U._st.last.mcs.filter(x=>x.m.group==='arm').every(x=>x.m.sec.name===nm),'คำนวณใหม่ด้วยหน้าตัดใหม่ทุก Member ในกลุ่ม');
 ok(SEd.step===1,'ยังอยู่ขั้น ① เพื่อเลือกต่อได้');
 const msg=d.querySelector('#seFull .se-slmsg');
 ok(msg&&msg.textContent.includes(nm)&&/Ratio/.test(msg.textContent)&&/ผ่าน/.test(msg.textContent),'แสดงผลตรวจทันที: '+(msg&&msg.textContent.trim()));
 const cr=d.querySelector('#seFull .se-sl[data-sl-g="arm"] .se-slr.cur');
 ok(cr&&cr.dataset.seSec===`arm|${ty}|${nm}`,'แถวที่เลือกถูกทำเครื่องหมาย “ใช้อยู่”');
 // a failing (lighter) section via Enter key
 const ngRow=[...d.querySelectorAll('#seFull .se-sl[data-sl-g="arm"] .se-slr.ng')][0];
 if(ngRow){ const nn=ngRow.dataset.seSec.split('|')[2]; ngRow.dispatchEvent(new w.KeyboardEvent('keydown',{key:'Enter',bubbles:true})); await sleep(400);
   const m2=d.querySelector('#seFull .se-slmsg'); ok($('sp_s_arm').value===nn&&m2&&m2.classList.contains('ng')&&/ไม่ผ่าน/.test(m2.textContent),`Enter บนหน้าตัดที่ไม่ผ่าน ${nn} → แสดง ❌ ไม่ผ่านทันที`); }
 // no selection → all groups
 SEd.select(null); SEd.open(null,1); await sleep(400);
 const T=w.SupportEngine.TEMPLATES[U._st.tpl], gs=Object.keys(T.groups);
 const boxes=[...d.querySelectorAll('#seFull .se-st[data-st="1"] .se-sl')].map(b=>b.dataset.slG);
 ok(gs.every(g=>boxes.includes(g)),`ยังไม่เลือกชิ้นส่วน: แสดงทุกรายการออกแบบ (${boxes.join(', ')})`);
 // other templates: lists for every group
 for(const tp of ['T2','T3']){ const b=d.querySelector(`.sp-tpl[data-tpl="${tp}"]`); if(!b) continue; SEd.close&&SEd.close(true); b.click(); await sleep(300);
   const G=Object.keys(w.SupportEngine.TEMPLATES[tp].groups); ok(G.every(g=>U.sectionList(g,2).every(t=>t.items.length>0)),`${tp}: มีรายการทุกกลุ่ม (${G.join(', ')})`); }
 ok(errors.length===0,'ไม่มี error: '+errors.slice(0,3).join(' | '));
 console.log(fails?`${fails} FAIL`:'ALL PASS'); process.exit(fails?1:0);
})().catch(e=>{console.error(e); process.exit(1);});
