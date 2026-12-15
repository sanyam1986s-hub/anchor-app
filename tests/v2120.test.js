// v2.12.0: 🤖 Bobo AI ในโปรแกรม — ปุ่ม + แผงแชท + tool app_* + วนรอบกับ worker (mock fetch) + เชื่อมด้วย #bobo=<tok>
const {load}=require(__dirname+'/harness2.js');
const TOK='0123456789abcdef01234567';
let fails=0; const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m); if(!c) fails++;};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
 const {w,errors}=load(process.argv[2],'https://app.test/index.html'); const d=w.document, $=id=>d.getElementById(id);
 await sleep(900); const B=w.BoboChat;
 ok(!!B&&!!$('bbFab')&&!!$('bbPanel'),'มีปุ่ม 🤖 Bobo AI + แผงแชท');
 ok(B.tools.length===13,'tool app_* 13 รายการ: '+B.tools.length);
 const defs=B.toolDefs(); ok(defs.every(t=>/^app_[a-z0-9_]{1,40}$/.test(t.name)&&t.input_schema.type==='object'&&t.description.length<=1500),'ชื่อ/schema/คำอธิบาย ตรงเงื่อนไขของ worker');
 ok(new Set(defs.map(t=>t.name)).size===defs.length,'ชื่อ tool ไม่ซ้ำ');
 ok(B.parseTok('https://x/#bobo='+TOK)===TOK&&B.parseTok(TOK.toUpperCase())===TOK&&B.parseTok('abc')==='','parseTok อ่านลิงก์/รหัส และปฏิเสธค่าผิด');
 const J=async(n,i)=>{ const r=await B.runTool(n,i||{}); return {err:r.err,v:r.err?r.text:JSON.parse(r.text)}; };
 let r=await J('app_list_templates'); ok(!r.err&&r.v.length>=9&&r.v.some(t=>t.key==='T4'),'app_list_templates: '+r.v.length+' แบบ');
 r=await J('app_set_template',{key:'T4'}); ok(!r.err&&r.v.template==='T4'&&r.v.calculated,'app_set_template T4 → คำนวณแล้ว ratio '+r.v.maxRatio);
 r=await J('app_set_template',{key:'T99'}); ok(r.err&&/ไม่มีรูปแบบ/.test(r.v),'แบบที่ไม่มี → error ภาษาไทย');
 r=await J('app_get_loads'); const p0=r.v[0]; ok(!r.err&&r.v.length>=1&&p0.point,'app_get_loads: '+r.v.length+' จุด ('+(p0&&p0.point)+')');
 r=await J('app_set_loads',{rows:[{point:p0.point,D:500,L:300,H:0}]}); const lp=r.v.loads.find(x=>x.point===p0.point);
 ok(!r.err&&lp.D===500&&lp.L===300&&r.v.notFound.length===0,`app_set_loads ${p0.point} D 500 L 300 → ratio ${r.v.state.maxRatio}`);
 const ratioT4=r.v.state.maxRatio;
 r=await J('app_get_results',{tab:'support'}); ok(!r.err&&r.v.rows.length>5&&r.v.rows.every(x=>typeof x.ratio==='number'),'app_get_results support: '+r.v.rows.length+' รายการ');
 const g=r.v.rows.reduce((a,b)=>b.ratio>a.ratio?b:a); console.log('   ค่าวิกฤต:',g.item,'|',g.code,'|',g.ratio);
 r=await J('app_foundation',{action:'design',type:'spread',soil:'stiff'}); const fr=r.v.checks||[];
 ok(!r.err&&r.v.foundation&&r.v.foundation.on&&r.v.foundation.type==='spread'&&fr.length===3,'app_foundation design ฐานแผ่ → เสา '+(r.v.foundation&&r.v.foundation.column)+' · '+fr.length+' รายการ');
 fr.forEach(x=>console.log('   ',x.item,'|',x.code,'|',x.ratio)); ok(fr.every(x=>!/[<>]/.test(x.item+x.code)),'ผลฐานรากไม่มีแท็ก HTML');
 ok(!$('fdPop')||!$('fdPop').classList.contains('open'),'ออกแบบเสร็จ Wizard ปิดเอง');
 r=await J('app_get_boq'); ok(!r.err&&r.v.rows.length>0&&r.v.total_baht>0&&r.v.rows.some(x=>/เหล็กรูปพรรณ/.test(x.desc))&&r.v.rows.some(x=>/คอนกรีต/.test(x.desc))&&r.v.rows.every(x=>!/[<>]/.test(x.desc)),'app_get_boq: '+r.v.rows.length+' แถว รวม '+r.v.total_baht+' บาท (มีเหล็ก+คอนกรีต)');
 r=await J('app_foundation',{action:'off'}); ok(!r.err&&r.v.foundation&&!r.v.foundation.on,'app_foundation off');
 r=await J('app_show_tab',{tab:'anchor'}); ok(!r.err&&r.v.tab==='anchor','app_show_tab anchor');
 r=await J('app_list_inputs',{tab:'anchor',filter:'fc'}); const fc=r.v.find(x=>x.id==='fc'); ok(!r.err&&!!fc,'app_list_inputs anchor filter fc → พบ '+r.v.length+' ช่อง (fc = '+(fc&&fc.value)+')');
 r=await J('app_list_inputs',{tab:'anchor'}); ok(r.v.length>=10&&r.v.every(x=>x.id),'app_list_inputs anchor ทั้งหมด '+r.v.length+' ช่อง');
 r=await J('app_set_inputs',{values:{fc:'300',nope_x:'1'}}); ok(!r.err&&$('fc').value==='300'&&r.v.set.includes('fc')&&r.v.notFound.includes('nope_x'),'app_set_inputs fc = 300 และแจ้งช่องที่ไม่มี');
 r=await J('app_get_results',{tab:'anchor'}); ok(!r.err&&(r.v.calculated===false||(r.v.cases.length>=1&&typeof r.v.cases[0].dcr==='number')),'app_get_results anchor: '+(r.v.cases?r.v.cases.length+' LC DCR '+r.v.cases[0].dcr:'ยังไม่คำนวณ'));
 r=await J('app_get_state'); ok(!r.err&&r.v.tab==='anchor'&&r.v.support&&r.v.support.template==='T4','app_get_state: แท็บ + Support T4');
 r=await J('app_nope'); ok(r.err,'tool ที่ไม่รู้จัก → error');
 // ห้ามแก้ช่องนอกโปรแกรม/ไฟล์
 const fi=d.createElement('input'); fi.type='file'; fi.id='zzFile'; ($('anchorApp')||d.body).appendChild(fi);
 r=await J('app_set_inputs',{values:{zzFile:'x',bbInput:'y'}}); ok(r.v.set.length===0&&r.v.notFound.length===2,'ไม่แตะช่องไฟล์ และช่องนอก #anchorApp/#supportApp');
 // ---- วนรอบแชทกับ worker (mock) ----
 const calls=[];
 w.fetch=async(url,o)=>{ const body=o&&o.body?JSON.parse(o.body):null; calls.push({url,method:o&&o.method||'GET',body});
   const R=j=>({ok:true,status:200,json:async()=>j});
   if(!body) return R({ok:true,version:'v1.57.0',admin:true,model:'claude-sonnet-5-5'});
   if(calls.filter(c=>c.body).length===1) return R({ok:true,done:false,stop:'tool_use',text:'ขอเลือกแบบ 4 ก่อนครับ',appended:[{role:'assistant',content:[{type:'text',text:'ขอเลือกแบบ 4 ก่อนครับ'},{type:'tool_use',id:'tu1',name:'app_set_template',input:{key:'T4'}},{type:'tool_use',id:'tu0',name:'design_steel_beam',input:{}}]}],pending:[{id:'tu1',name:'app_set_template',input:{key:'T4'}}],serverResults:[{type:'tool_result',tool_use_id:'tu0',content:'beam ok'}]});
   return R({ok:true,done:true,stop:'end_turn',text:'**สรุป** Support แบบ 4 ratio สูงสุด 0.5 ✅ ผ่าน',appended:[{role:'assistant',content:[{type:'text',text:'**สรุป** Support แบบ 4 ratio สูงสุด 0.5 ✅ ผ่าน'}]}],cost:'≈ 0.30 บาท'});
 };
 await B.connect('https://sanyam1986s-hub.github.io/anchor-app/#bobo='+TOK);
 ok(w.localStorage.getItem('boboTok')===TOK&&/เชื่อมแล้ว/.test($('bbConn').textContent)&&calls[0].url===B.API+'/api/anchor/'+TOK,'connect: GET ตรวจรหัส + จำใน localStorage + แสดงสถานะ');
 B.open(); ok($('bbPanel').classList.contains('open'),'เปิดแผงแชท');
 B.state.files.push({name:'แบบ.pdf',mt:'application/pdf',data:'JVBERi0=',size:5});
 await B.send('ออกแบบ Support แบบ 4 ให้หน่อย');
 const posts=calls.filter(c=>c.body); ok(posts.length===2,'ส่ง POST 2 รอบ (รอบ 2 ส่งผล tool กลับ)');
 const m1=posts[0].body.messages; ok(m1.length===1&&m1[0].role==='user'&&m1[0].content[0].type==='document'&&/สถานะโปรแกรมตอนส่ง/.test(m1[0].content[1].text)&&posts[0].body.tools.length===13,'รอบ 1: แนบ PDF + สถานะโปรแกรม + tool 13');
 const m2=posts[1].body.messages, last=m2[m2.length-1];
 ok(m2.length===3&&m2[1].role==='assistant'&&last.role==='user'&&last.content.length===2&&last.content.some(b=>b.tool_use_id==='tu0')&&last.content.some(b=>b.tool_use_id==='tu1'&&!b.is_error&&/"template":"T4"/.test(b.content)),'รอบ 2: ประวัติ append-only + ผล tool ฝั่งเซิร์ฟเวอร์ + ฝั่งโปรแกรม ครบ');
 ok(B.state.msgs.length===4&&B.state.msgs[3].role==='assistant','ประวัติจบที่คำตอบ assistant');
 const log=$('bbLog').textContent; ok(/ขอเลือกแบบ 4/.test(log)&&/เลือกรูปแบบ Support/.test(log)&&/สรุป/.test(log)&&/0\.30 บาท/.test(log)&&$('bbLog').querySelector('.bb-bot b'),'แชทแสดงข้อความ + กิจกรรม tool + markdown ตัวหนา + ค่าใช้จ่าย');
 ok(B.state.files.length===0&&$('bbFiles').hidden,'ไฟล์แนบถูกส่งแล้วล้างออก');
 // ครบรอบฝั่งเซิร์ฟเวอร์ → ประวัติจบด้วยผล tool → ข้อความถัดไปต้องรวมเป็น user เดียว (ไม่ให้ role ซ้อน)
 const T2=[]; w.fetch=async(url,o)=>{ const body=JSON.parse(o.body); T2.push(body); const R=j=>({ok:true,status:200,json:async()=>j});
   if(T2.length===1) return R({ok:true,done:true,stop:'turns',text:'งานนี้หลายขั้นเกินรอบเดียว — พิมพ์ "ต่อ"',appended:[{role:'assistant',content:[{type:'tool_use',id:'s1',name:'design_rc_beam',input:{}}]},{role:'user',content:[{type:'tool_result',tool_use_id:'s1',content:'x'}]}]});
   return R({ok:true,done:true,stop:'end_turn',text:'ต่อแล้ว',appended:[{role:'assistant',content:[{type:'text',text:'ต่อแล้ว'}]}]}); };
 await B.send('คำนวณคาน'); await B.send('ต่อ');
 const tm=T2[1].messages, roles=tm.map(m=>m.role).join(','), lm=tm[tm.length-1];
 ok(!/user,user/.test(roles)&&lm.content[0].type==='tool_result'&&/ต่อ/.test(lm.content[lm.content.length-1].text)&&/หลายขั้น/.test($('bbLog').textContent),'ครบรอบ → แจ้ง "ต่อ" และรวมผล tool + ข้อความใหม่เป็น user เดียว');
 B.reset(); await B.connect(TOK).catch(()=>{});
 // error จาก worker → แสดงข้อความ + ประวัติไม่ค้าง user
 w.fetch=async()=>({ok:false,status:429,json:async()=>({ok:false,error:'ใช้ครบโควตาวันนี้แล้วครับ'})});
 await B.send('ลองอีกครั้ง'); ok(/ใช้ครบโควตา/.test($('bbLog').textContent)&&B.state.msgs.length===0&&!B.state.busy,'429 → แจ้งเตือนภาษาไทย ประวัติไม่ค้างข้อความที่ส่งไม่สำเร็จ');
 B.disconnect(); ok(!w.localStorage.getItem('boboTok')&&/ยังไม่เชื่อม/.test($('bbConn').textContent),'ยกเลิกการเชื่อม');
 await B.send('สวัสดี'); ok(/ยังไม่ได้เชื่อม/.test($('bbLog').textContent),'ยังไม่เชื่อม → บอกวิธีใช้ /anchor');
 B.reset(); ok($('bbLog').children.length===1&&B.state.msgs.length===0,'🆕 เริ่มแชทใหม่');
 ok(errors.filter(e=>!/Not implemented/.test(e)).length===0,'ไม่มี error ในหน้า '+errors.slice(0,3).join(' | '));
 // ---- สถานะเมื่อเชื่อมไม่ได้ (พบจากทดสอบเว็บจริง: ค้าง "กำลังเชื่อม…") ----
 w.fetch=async()=>{ throw new TypeError('Failed to fetch'); };
 await B.connect(TOK).catch(()=>{}); ok(/เชื่อมไม่ได้/.test($('bbConn').textContent)&&w.localStorage.getItem('boboTok')===TOK,'เน็ตหลุด → สถานะ "เชื่อมไม่ได้" และยังจำรหัสไว้');
 w.fetch=async()=>({ok:false,status:401,json:async()=>({ok:false,error:'ลิงก์หมดอายุหรือไม่ถูกต้อง — พิมพ์ /anchor ใน LINE เพื่อขอลิงก์ใหม่'})});
 const e401=await B.connect(TOK).then(()=>'',e=>e.message); ok(/หมดอายุ/.test(e401)&&/ยังไม่เชื่อม/.test($('bbConn').textContent)&&!w.localStorage.getItem('boboTok'),'รหัสหมดอายุ (401) → ล้างรหัส สถานะ "ยังไม่เชื่อม"');
 const css=d.getElementById('bbCss').textContent; ok(/\.bb-fab\{[^}]*z-index:100010/.test(css)&&/\.bb-panel\{[^}]*z-index:100020/.test(css)&&/#bbFab:hover[^{]*\{[^}]*transform:none!important/.test(css)&&/#bbFab:hover[^{]*\{[^}]*position:fixed!important/.test(css)&&/#bbFab:hover[^{]*\{[^}]*z-index:100010!important/.test(css),'ปุ่ม/แผงอยู่บนหน้าต่างเลือกแบบ (z-index) และปุ่มไม่ขยับตอน hover');
 // ---- เปิดจากลิงก์ LINE (#bobo=) ----
 const L2=load(process.argv[2],'https://app.test/index.html#bobo='+TOK); await sleep(900);
 ok(L2.w.localStorage.getItem('boboTok')===TOK&&!/bobo=/.test(L2.w.location.href)&&L2.w.document.getElementById('bbPanel').classList.contains('open'),'ลิงก์ #bobo= → จำรหัส + ลบออกจาก URL + เปิดแผงแชท');
 console.log(fails?`\n${fails} FAIL`:'\nALL PASS'); process.exit(fails?1:0);
})().catch(e=>{console.log('FAIL exception',e&&e.stack); process.exit(1);});
