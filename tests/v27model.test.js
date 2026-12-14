// v2.7: ข้อมูลออกแบบอยู่ในการ์ดแบบจำลอง 2D · แถบ Assign (คลิก) · หน้าแก้ไข 3 ขั้น (ดับเบิลคลิก) · popup สร้าง/บันทึก/เรียก Model · คลังจุดต่อ
const {load}=require(__dirname+'/harness2.js');
const {w,errors}=load(process.argv[2],'https://app.test/index.html'); const d=w.document;
let fails=0; const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m); if(!c) fails++;};
const sleep=ms=>new Promise(r=>setTimeout(r,ms)); const $=id=>d.getElementById(id);
const fire=(el,t)=>el.dispatchEvent(new w.MouseEvent(t,{bubbles:true,cancelable:true}));
const ev=(el,t)=>el.dispatchEvent(new w.Event(t,{bubbles:true}));
(async()=>{
 await sleep(600);
 w.showAppTab('support'); await sleep(200);
 d.querySelector('.sp-tpl[data-tpl="T1"]').click(); await sleep(300);
 const U=w.SupportUI, SEd=w.SupportEditor, SM=w.SupportModel;
 ok(!!SM&&typeof SM.openPop==='function'&&typeof SM.saveModel==='function','มีโมดูล SupportModel');
 // 1) layout
 const mc=$('spSvg').closest('.card'), kids=[...mc.children].filter(e=>e.id!=='asyBar').map(e=>e.id||e.tagName);
 ok(mc.contains($('spInTabs'))&&mc.contains($('spParams'))&&mc.contains($('sp_pB')),'ข้อมูลออกแบบ (ระยะ · หน้าตัด · แผ่นยึด) อยู่ในการ์ดแบบจำลอง 2D');
 ok(kids[0]==='H2'&&kids.indexOf('spMdlBar')===1&&kids.indexOf('spInTabs')===2&&$('spInBody').contains($('spAssign')),'ลำดับ: หัวการ์ด → แถบ Model → แท็บป้อนค่าเดียว (🎯 ชิ้นที่เลือก เป็นแท็บย่อย) → รูป');
 ok(/ป้อนค่า/.test($('spInTabs').querySelector('.sp-intitle').textContent)&&/Assign/.test($('spInTabs').querySelector('[data-in="as"]').textContent),'หัวข้อ “📝 ป้อนค่า” + แท็บย่อย 🎯 ชิ้นที่เลือก (Assign)');
 ok($('spMdlBar').querySelectorAll('[data-sm]').length===3&&!$('spMdlBar').querySelector('[data-sm="new"]'),'แถบ Model: 💾 บันทึก · 📂 Model · 🔩 จุดต่อ (v2.8.3 ยกเลิก 🆕 ที่ป้อนค่าซ้ำ)');
 ok(!$('spAssign').querySelector('[data-m]')&&/คลิก Member/.test($('spAssign').textContent),'ยังไม่เลือก: แท็บ 🎯 แสดงคำแนะนำ ไม่ซ้ำช่องระยะของแท็บ 1');
 // 2) click member → assign
 const L0=U._st.last, arm=L0.an.model.members.find(m=>m.group==='arm');
 SEd.select('mem:'+arm.id); await sleep(150);
 const A=$('spAssign');
 ok(A.classList.contains('on')&&/Member/.test(A.textContent)&&/Ratio/.test(A.textContent),`คลิก Member ${arm.id} → แถบ Assign ของ Member + Ratio`);
 const ms=[...A.querySelectorAll('[data-m]')];
 ok(ms[0].tagName==='SELECT'&&ms[0].value===$('sp_t_arm').value&&ms[1].value===$('sp_s_arm').value,'ช่องชนิด/ขนาด = ค่าเดียวกับช่องเดิม');
 const big=[...ms[1].options].map(o=>o.value).filter(v=>v!=='__cus').pop(); ms[1].value=big; ev(ms[1],'change'); await sleep(450);
 ok($('sp_s_arm').value===big&&U._st.last.mcs.some(x=>x.m.id===arm.id&&x.m.sec.name===big)&&U._st.mode==='check',`แก้ขนาดใน Assign → ${big} ใช้คำนวณทันที (โหมดตรวจตามค่าที่ป้อน)`);
 ok(!!A.querySelector('[data-as="load"]')&&!!A.querySelector('[data-as="full"]'),'ปุ่ม ➡️ แรงบน Member + ⚙️ ตั้งค่า 3 ขั้น');
 // 3) editor 3 step via dblclick on member
 d.querySelector('.sp-mode[data-mode="design"]').click(); await sleep(300);
 const hit=d.querySelector(`#spSvg [data-mem="${arm.id}"]`)||d.querySelector('#spSvg .sp-mhit');
 if(hit){ fire(hit,'dblclick'); await sleep(250); } else { SEd.open('mem:'+arm.id,1); await sleep(250); }
 ok(SEd.isOpen&&SEd.step===1,'ดับเบิลคลิก Member → หน้าแก้ไขเต็มจอ ขั้น ①');
 ok(d.querySelectorAll('#seFull .se-step').length===3,'มีแท็บ 3 ขั้น ① ② ③');
 const opts=[...d.querySelectorAll('#seFull .se-st[data-st="1"] .se-opt[data-se-opt^="type|"]')];
 const TO=U.typeOptions('arm');
 ok(opts.length>=2&&opts.length===TO.length,`ขั้น ①: การ์ดชนิดหน้าตัด ${opts.length} ชนิด`);
 const okT=TO.filter(o=>o.sec&&o.ok);
 ok(okT.length>0&&okT.every(o=>o.ratio<=1+1e-9),'ทุกการ์ดที่เสนอขนาดผ่าน Ratio ≤ 1.00');
 const pick=okT.find(o=>!o.cur)||okT[0]; const card=opts.find(b=>b.dataset.seOpt===`type|arm|${pick.type}|${pick.sec.name}`);
 if(card){ fire(card,'click'); await sleep(450); }
 ok(!!card&&$('sp_t_arm').value===pick.type&&$('sp_s_arm').value===pick.sec.name&&SEd.step===2,`เลือกการ์ด ${pick.label} ${pick.sec.name} (Ratio ${pick.ratio.toFixed(3)}) → ใช้ในแบบ แล้วไปขั้น ②`);
 SEd.showStep(3); await sleep(150);
 const p3=d.querySelector('#seFull .se-st[data-st="3"]');
 ok(p3&&!p3.hidden&&!!p3.querySelector('[data-se="upd"]')&&!!p3.querySelector('[data-se="close"]'),'ขั้น ③: 🔄 ตรวจสอบ + ✔ ใช้ในแบบและปิด');
 SEd.close(true); await sleep(100);
 // 4) plate options
 const nds=U._st.last.an.model.plates.map(p=>p.node), POs=nds.map(n=>U.plateOptions(n)), ix=POs.reduce((b,P,i)=>Math.max(...P.map(o=>o.Tanc))>Math.max(...POs[b].map(o=>o.Tanc))?i:b,0), nd=nds[ix], PO=POs[ix];
 const mx=nd===nds[0]?4:2;
 ok(PO.length===mx&&PO.some(o=>o.cur),`แผ่น ${nd}: ทางเลือก Anchor ต่อแถว 1–${mx} (มีแบบที่ใช้อยู่)`);
 const vn=PO.map(o=>o.Vanc*o.n), o1=PO[0], o2=PO[1];
 ok(vn.every(x=>Math.abs(x-vn[0])<=1e-6*Math.max(1,vn[0]))&&o2.Tanc<=o1.Tanc+1e-9,`แรงต่อดอกลดลงเมื่อเพิ่มดอก: V ${o1.Vanc.toFixed(0)}×${o1.n} = ${o2.Vanc.toFixed(0)}×${o2.n} = ${vn[0].toFixed(0)} kg/แถว · T ${o1.Tanc.toFixed(0)} → ${o2.Tanc.toFixed(0)} kg/ดอก`);
 SEd.select('plate:'+nd); await sleep(150);
 ok(/แผ่น|Plate/i.test($('spAssign').textContent)&&!!$('spAssign').querySelector('[data-m]'),'คลิกแผ่นยึด → Assign ช่องขนาดแผ่น');
 // 5) joint assign + presets
 const jt=U._st.last.an.model.joints[0];
 SEd.select('mem:'+jt.member,jt.node); await sleep(150);
 ok(/🔩/.test($('spAssign').querySelector('b').textContent)&&!!$('spAssign').querySelector('[data-sj-open]'),'คลิก 🔩 จุดต่อ → Assign ช่อง Bolt + ปุ่มรูปแบบ Bolt');
 try{ w.localStorage.removeItem('spModels.v1'); w.localStorage.removeItem('spJoints.v1'); }catch(e){}
 $('sp_bn').value='3'; ev($('sp_bn'),'input'); await sleep(350);
 const jr=SM.saveJoint('Gusset ทดสอบ'); ok(jr&&jr.vals.sp_bn==='3'&&SM.joints().length===1,`💾 บันทึกจุดต่อ “${jr&&jr.name}” (${jr&&jr.sum})`);
 $('sp_bn').value='2'; ev($('sp_bn'),'input'); await sleep(350);
 const ap=SM.applyJoint(jr.id); await sleep(200);
 ok(ap==='all'&&$('sp_bn').value==='3'&&U._st.lock.sp_bn===true,'📂 ใช้จุดต่อที่บันทึก → Bolt 3 ตัวกลับมา และ 🔒 ล็อก');
 SEd.select(null); await sleep(80);
 // 6) v2.8.3: เลือกรูปแบบ/ป้อนค่าในแท็บป้อนค่าเดียว → 💾 popup บันทึก (ไม่มีขั้น ①② ซ้ำ)
 const t3=d.querySelector('.sp-tpl[data-tpl="T3"]'); fire(t3,'click'); fire(t3,'dblclick'); await sleep(300);
 ok(!($('smPop')&&$('smPop').classList.contains('open'))&&U._st.tpl==='T3','ดับเบิลคลิกการ์ดแบบ T3 = ใช้รูปแบบ (ไม่เปิด popup ป้อนค่าซ้ำ)');
 $('sp_p_L1').value='70'; ev($('sp_p_L1'),'input'); await sleep(450);
 ok(U._st.last.cfg.p.L1===70,'แก้ L1 ในแท็บ 1 = 70 cm → คำนวณใหม่');
 fire($('spMdlBar').querySelector('[data-sm="save"]'),'click'); await sleep(150);
 ok($('smPop').classList.contains('open')&&SM.step===3&&$('smPop').classList.contains('sm-saveonly'),'💾 บันทึก Model → popup ขั้นบันทึกเท่านั้น');
 SM.popGo(1); await sleep(60); ok(SM.step===3,'popGo(1) ยังอยู่ขั้นบันทึก (ขั้น ①② ถูกยกเลิก)');
 $('smName').value='ขาแขวน T3 ทดสอบ'; ev($('smName'),'input');
 ok(/ผลล่าสุด/.test($('smMain').textContent)&&!!d.querySelector('[data-smsave="cur"]')&&!!d.querySelector('[data-smrun]'),'ขั้น ③: สรุป + 💾 บันทึก + ▶ ส่งไปวิเคราะห์');
 fire(d.querySelector('[data-smsave="cur"]'),'click'); await sleep(250);
 let M=SM.list(); ok(M.length===1&&M[0].name==='ขาแขวน T3 ทดสอบ'&&M[0].tpl==='T3'&&M[0].snap.vals.sp_p_L1==='70'&&M[0].snap.result,'💾 บันทึก Model (ชื่อ รูปแบบ ค่า และผลล่าสุด)');
 ok(/ขาแขวน T3 ทดสอบ/.test($('smCur').textContent)&&/\(1\)/.test($('smN').textContent),'แถบแสดงชื่อ Model ปัจจุบัน + จำนวน Model');
 fire(d.querySelector('[data-smrun]'),'click'); await sleep(250);
 ok(!$('smPop').classList.contains('open'),'▶ ส่งไปวิเคราะห์ → ปิด popup และคำนวณ');
 // 7) change, then load back
 d.querySelector('.sp-tpl[data-tpl="T1"]').click(); await sleep(300);
 $('sp_p_L1').value='45'; ev($('sp_p_L1'),'input'); await sleep(350);
 ok(U._st.tpl==='T1','เปลี่ยนไปแบบ T1 และแก้ค่า');
 SM.openLib('m'); await sleep(100);
 ok($('smLib').classList.contains('open')&&$('smLibBody').querySelectorAll('tbody tr').length===1,'📂 คลัง Model แสดง 1 รายการ');
 fire($('smLibBody').querySelector('[data-sla^="open|"]'),'click'); await sleep(400);
 ok(U._st.tpl==='T3'&&$('sp_p_L1').value==='70'&&U._st.last.cfg.p.L1===70&&w.SupportDock.cur==='in'&&w.SupportLayout.tab==='p1','📂 เปิดแก้ไข → กลับเป็น T3, L1 70 cm แล้วเด้งแท็บป้อนค่า 1.');
 SM.closePop();
 // 8) dup / export / import / delete
 SM.dupModel(SM.list()[0].id); ok(SM.list().length===2&&/สำเนา/.test(SM.list()[0].name),'📄 สำเนา Model');
 let blobTxt=null; const BC=w.Blob; w.Blob=function(parts,o){ blobTxt=parts.join(''); return new BC(parts,o); };
 w.URL.createObjectURL=w.URL.createObjectURL||(()=>'blob:x'); w.URL.revokeObjectURL=w.URL.revokeObjectURL||(()=>{});
 const AC=w.HTMLAnchorElement.prototype.click; w.HTMLAnchorElement.prototype.click=function(){}; SM.exportAll(); w.Blob=BC; w.HTMLAnchorElement.prototype.click=AC;
 const ex=blobTxt&&JSON.parse(blobTxt); ok(ex&&ex.kind==='support-models'&&ex.models.length===2&&ex.joints.length===1,'⬇ Export ทั้งหมด → JSON 2 Model + 1 จุดต่อ');
 const id0=SM.list()[0].id; SM.openLib('m'); await sleep(50);
 const del=$('smLibBody').querySelector(`[data-sla="del|${id0}"]`); fire(del,'click'); await sleep(50);
 ok(SM.list().length===2&&/ยืนยัน/.test(del.textContent),'🗑 ลบ ต้องกดยืนยันอีกครั้ง');
 fire($('smLibBody').querySelector(`[data-sla="del|${id0}"]`),'click'); await sleep(50);
 ok(SM.list().length===1,'ยืนยันลบ → เหลือ 1 Model');
 const im=SM.importText(blobTxt); ok(im.ok&&im.nm===2&&SM.list().length===3&&SM.joints().length===2,`⬆ Import → ${im.msg}`);
 ok(!SM.importText('ไม่ใช่ json').ok,'Import ไฟล์เสีย → แจ้งเตือน ไม่พัง');
 SM.closeLib();
 // 9) restore exactness: snapshot → restore → same vals
 const s1=U.snapshot(); $('sp_p_H').value='77'; ev($('sp_p_H'),'input'); await sleep(300); U.restore(s1); await sleep(300);
 const s2=U.snapshot(); const diff=Object.keys(s1.vals).filter(k=>s1.vals[k]!==s2.vals[k]);
 ok(diff.length===0&&JSON.stringify(s1.ld)===JSON.stringify(s2.ld),`snapshot → restore ได้ค่าเดิมทุกช่อง (${Object.keys(s1.vals).length} ช่อง)`);
 try{ w.localStorage.removeItem('spModels.v1'); w.localStorage.removeItem('spJoints.v1'); }catch(e){}
 ok(errors.length===0,'ไม่มี error ใน console'+(errors.length?' : '+errors.slice(0,3).join(' | '):''));
 console.log(fails?`${fails} FAIL`:'ALL PASS'); process.exit(fails?1:0);
})().catch(e=>{ console.log('FAIL exception',e&&e.stack); process.exit(1); });
