// v2.9.11: รายการคำนวณ/แบบขยายจุดต่อทีละเบอร์ (ติ๊กเลือก · เลือกเบอร์จากข้อมูลบันทึก · แสดงทั้งหมด · ละเอียด/สรุป)
const {load}=require(__dirname+'/harness2.js');
const {w,errors}=load(process.argv[2],'https://app.test/index.html'); const d=w.document;
let fails=0; const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m); if(!c) fails++;};
const sleep=ms=>new Promise(r=>setTimeout(r,ms)); const $=id=>d.getElementById(id);
const ev=(el,t)=>el.dispatchEvent(new w.Event(t,{bubbles:true})); const near=(a,b,t=0.011)=>Math.abs(a-b)<=t;
const setv=(id,v)=>{ const e=$(id); e.value=String(v); ev(e,'input'); ev(e,'change'); };
(async()=>{
 await sleep(700); const U=w.SupportUI, SE=w.SupportEngine, SS=w.SupportSend, AS=w.AnchorSync; SS.step=0; SS.delay=0;
 ok(!!AS&&['save','libPop','record','forceState','fkey'].every(k=>typeof AS[k]==='function'),'AnchorSync มี save · libPop · record · forceState · fkey');
 /* ---------- ① Support T2 + แรง → ส่งไป Anchor ---------- */
 d.querySelector('.sp-tpl[data-tpl="T2"]').click(); await sleep(250);
 const md=d.querySelector('.sp-mode[data-mode="design"]'); if(md){ md.click(); await sleep(250); }
 const lD=d.querySelector('#spLoads .sp-ld[data-c="D"]'); lD.value='300'; ev(lD,'input'); U.compute(); await sleep(200);
 SS.open(0); await sleep(60); $('ssPop').querySelector('[data-ss="ok"]').click(); await sleep(450);
 ok(d.querySelector('.app-tab.active').dataset.tab==='anchor','🚀 ส่งไปหน้า Anchor');
 /* ---------- ② ปุ่มในหน้าแก้ไขเต็มจอ ---------- */
 w.AnchorEditor.open(); await sleep(150);
 const g0=d.querySelector('#aeCmds .ae-cg'), keys=[...g0.querySelectorAll('[data-ae]')].map(b=>b.dataset.ae);
 ok(['upd','auto','save','lib','sync','pull'].every(k=>keys.includes(k))&&!d.querySelector('#aeCmds .ae-cg-link'),'กลุ่ม “ออกแบบ · ตรวจสอบ · ส่ง Support”: '+keys.join(' · ')+' (ไม่มีกลุ่มเชื่อม Support แยก)');
 ok(/ส่งรอยต่อไป Support/.test(g0.querySelector('[data-ae="sync"]').textContent)&&!g0.querySelector('[data-ae="sync"]').disabled,'ปุ่ม 📤 ส่งรอยต่อไป Support ใช้งานได้');
 ok(!!g0.querySelector('.asy-fsw')&&/แรงตรงกับ Support/.test(g0.querySelector('.asy-fsw').textContent),'ชิปสถานะแรง: '+g0.querySelector('.asy-fsw').textContent.trim());
 w.AnchorEditor.close(true); await sleep(80);
 ok(!!d.querySelector('#rbBar [data-rb="an-send"]')&&!!d.querySelector('#rbBar [data-rb="an-save"]')&&!!d.querySelector('#rbBar [data-rb="an-lib"]')&&!!d.querySelector('#rbBar [data-rb="an-pull"]'),'Ribbon แท็บป้อนค่า มีกลุ่ม ออกแบบ · ส่ง Support (💾 📂 📤 🔄)');
 /* ---------- ③ ออกแบบรอยต่อใหม่ในหน้า Anchor ---------- */
 const tb=d.querySelector('#coordTable tbody'); const P=[[-8,9],[8,9],[-8,-9],[8,-9]];
 while(tb.querySelectorAll('tr').length>P.length) tb.querySelector('tr:last-child').remove();
 while(tb.querySelectorAll('tr').length<P.length) w.addBolt();
 [...tb.querySelectorAll('tr')].forEach((tr,i)=>{ tr.querySelector('.bx').value=P[i][0]; tr.querySelector('.by').value=P[i][1]; });
 const sz=$('anchorSize'), szv=[...sz.options].map(o=>o.value).find(v=>v!==sz.value&&/16/.test(v))||[...sz.options].map(o=>o.value).find(v=>v!==sz.value); sz.value=szv; ev(sz,'change');
 setv('p3B',26); setv('p3N',30); setv('p3T',1.6); setv('panelW',70); setv('panelH',80); setv('ha',25); setv('hef',11); setv('fc',280);
 w.update(); await sleep(250);
 /* ---------- ④ 💾 บันทึก + 📂 คลัง ---------- */
 w.localStorage.removeItem('anchorConnLib'); const e1=AS.save(); await sleep(40);
 const lib=JSON.parse(w.localStorage.getItem('anchorConnLib')||'[]');
 ok(lib.length===1&&lib[0].items[0].rec.n===4&&lib[0].items[0].rec.size===szv&&lib[0].items[0].rec.hef===11,`💾 บันทึกรอยต่อ: ${lib.length} ชุด · ${lib[0]&&lib[0].items[0].rec.n}-${szv} h_ef 11`);
 AS.libPop(); await sleep(30); const pop=$('asyPop');
 ok(!!pop&&!pop.hidden&&pop.querySelectorAll('[data-asp="open"]').length===1,'📂 รอยต่อที่บันทึก: popup แสดง 1 รายการ');
 AS.closePop&&AS.closePop(); if(pop) pop.hidden=true;
 /* ---------- ⑤ 📤 ส่งไป Support ---------- */
 const rec=AS.record(0,U._st.last.pcs[0]);
 ok(rec.B===26&&rec.N===30&&rec.tp===1.6&&rec.n===4&&rec.grid&&near(rec.ed,6)&&near(rec.ed2,5)&&rec.W===70&&rec.H===80&&rec.ha===25,`record: แผ่น ${rec.B}×${rec.N}×${rec.tp} · ${rec.n} ดอก grid · ed ${rec.ed} ed2 ${rec.ed2} · คอนกรีต ${rec.W}×${rec.H}×${rec.ha}`);
 AS.toSupport(); await sleep(500);
 const L=U._st.last, p0=L.pcs[0], ad=p0.pl.ad;
 ok(!!ad&&!!ad.s&&ad.s.bolts.length===4&&ad.s.v.hef==='11','แบบรอยต่อเก็บข้อมูลออกแบบหน้า Anchor ครบ (snapshot · 4 ดอก · h_ef 11)');
 const DC=w.DocCenter; const before=JSON.stringify(w.AnchorPoints.snap().v);
 /* ---------- รายการคำนวณ ละเอียด ---------- */
 DC.open('calc'); await sleep(150); const S=DC.state; S.lvl='full'; S.calc.con={pick:'all',sel:{},lib:[]}; DC.render(); await sleep(200);
 const V=()=>$('dcView'), tx=()=>V().textContent;
 ok(/แบบขยายจุดต่อ — รายการคำนวณทีละเบอร์/.test(tx()),'บทใหม่ แบบขยายจุดต่อ — รายการคำนวณทีละเบอร์');
 const pl=DC.ctx().parts.pl.filter(q=>!q.gusset), m1=pl[0].mark;
 ok(new RegExp('เบอร์ '+m1).test(tx()),`แสดงทุกเบอร์เรียงลำดับ: ${pl.map(q=>q.mark).join(', ')}`);
 ok(/รายการคำนวณ \(สมการ \+ แทนค่า\)/.test(tx())&&/ACI 318-25 บทที่ 17 — ผลตรวจทุก Load Case/.test(tx()),'Anchor ACI 17 สมการ + แทนค่าเต็มของจุดนั้น (จากแบบรอยต่อ)');
 const ac=V().querySelectorAll('.dc-avc .dw-av svg').length;
 ok(ac>=3,`รูปขยายจากหน้า Anchor: Plan · X-X · Y-Y (${ac} รูป)`);
 ok(/ทิศแรง Reaction → แรงบน Anchor/.test(tx())&&/ตรวจแผ่นยึด/.test(tx()),'มีทิศแรงบน Anchor + ตรวจแผ่นยึด (AISC) ในเบอร์');
 ok(JSON.stringify(w.AnchorPoints.snap().v)===before,'หน้า Anchor คืนค่าเดิมหลังสร้างรายการ (ไม่ทับงานที่เปิดอยู่)');
 /* ---------- ตัวเลือก UI ---------- */
 const og=()=>d.querySelector('#dcOpts .dc-cong');
 ok(!!og()&&og().querySelectorAll('[data-dccon]').length===pl.length+(DC.ctx().L.jcs||[]).length,'แถบตัวเลือก 🔩 จุดต่อ: ติ๊กเลือกได้ทุกเบอร์');
 const rs=og().querySelector('input[name="dcConPick"][value="sel"]'); rs.checked=true; ev(rs,'change'); await sleep(150);
 const cb=og().querySelector('[data-dccon]'); cb.checked=false; ev(cb,'change'); await sleep(150);
 ok(!new RegExp('<h3[^>]*>[^<]*<[^>]*>[^<]*</span> เบอร์ '+m1).test(V().innerHTML)&&!/เบอร์ PL1 —/.test(tx().replace(/สรุปผลเบอร์/g,'')),'เอาติ๊กออก → ไม่แสดงเบอร์นั้น');
 const sel=og().querySelector('[data-dco="conpick"]'); const lid=[...sel.querySelectorAll('option')].map(o=>o.value).find(v=>/^L:/.test(v));
 ok(!!lid,'📂 เลือกเบอร์จากข้อมูลบันทึก มีรายการจาก 💾 รอยต่อที่บันทึก');
 sel.value=lid; ev(sel,'change'); await sleep(250);
 ok(/เบอร์ S1 — ข้อมูลบันทึก/.test(tx())&&/สมการ \+ แทนค่า/.test(tx()),'เลือกเบอร์ S1 จากข้อมูลบันทึก → แสดงรายการคำนวณเต็ม');
 const s2=og().querySelector('[data-dco="conpick"]'); s2.value='p:'+m1; ev(s2,'change'); await sleep(200);
 ok(new RegExp('เบอร์ '+m1).test(tx())&&S.calc.con.pick==='sel'&&S.calc.con.sel['p:'+m1],'เลือกเบอร์ '+m1+' มาแสดง');
 /* ---------- แบบสรุป ---------- */
 const lv=d.querySelector('input[name="dcLvl"][value="sum"]'); lv.checked=true; ev(lv,'change'); await sleep(200);
 ok(/แบบสรุป · /.test(tx())&&!/สมการ \+ แทนค่า\)/.test(tx().split('แบบขยายจุดต่อ — รายการคำนวณทีละเบอร์').pop().split('สรุปผลการออกแบบ')[0]),'แบบสรุป: ตารางสรุปต่อเบอร์ (ไม่มีสมการ)');
 d.querySelector('#dcOpts [data-dca="conall"]').click(); await sleep(200);
 ok(S.calc.con.pick==='all','แสดงทั้งหมด (เรียงตามเบอร์)');
 /* ---------- แบบก่อสร้าง ---------- */
 DC.setMode('dwg'); await sleep(250); S.dwg.con={pick:'all',sel:{},lib:[]}; S.dwg.lvl='full'; DC.render(); await sleep(250);
 const cons=V().querySelectorAll('.dw-con.dw-cfull');
 ok(cons.length===pl.length+(DC.ctx().L.jcs||[]).length,`แบบละเอียด: 1 เบอร์ต่อแผ่น (${cons.length} แผ่น)`);
 const c0=cons[0]; ok(c0&&c0.querySelectorAll('.dw-av svg').length>=3&&/รูปจากหน้า Anchor/.test(c0.textContent),'แบบขยายใช้รูปจากหน้า Anchor (Plan · X-X · Y-Y)');
 ok(c0&&/ตำแหน่งในโครงเหล็ก \(รูปจากหน้า Support\)/.test(c0.textContent)&&c0.querySelector('.dc-svg'),'โครงเหล็กใช้รูปจากหน้า Support');
 ok(c0&&/26.*0 × 300 × 16|260 × 300 × 16/.test(c0.textContent)&&new RegExp(szv).test(c0.textContent),'ค่าในแบบตรงกับแบบรอยต่อ (แผ่น 260×300×16 · '+szv+')');
 const dl=og().querySelector('input[name="dcDwgLvl"][value="sum"]'); dl.checked=true; ev(dl,'change'); await sleep(250);
 ok(V().querySelectorAll('.dw-con.dw-csum').length>=1&&!V().querySelector('.dw-cfull'),'แบบสรุป: รูปย่อ + ตารางย่อ');
 /* ---------- หลายจุด (T1: จุด D · A) เรียงตามเบอร์ ---------- */
 DC.close(); if(w.showAppTab) w.showAppTab('support'); d.querySelector('.sp-tpl[data-tpl="T1"]').click(); await sleep(300); U.compute(); await sleep(150);
 DC.open('calc'); S.lvl='full'; S.calc.con={pick:'all',sel:{},lib:[]}; DC.render(); await sleep(250);
 const hs=[...V().querySelectorAll('h3')].map(h=>h.textContent).filter(t=>/เบอร์ /.test(t)).map(t=>(/เบอร์ ([A-Z]+\d+)/.exec(t)||[])[1]);
 ok(hs.length>=2&&hs.join(',')===hs.slice().sort((a,b)=>((/^J/.test(a)?1e4:0)+(+a.replace(/\D/g,'')))-((/^J/.test(b)?1e4:0)+(+b.replace(/\D/g,'')))).join(','),'T1 หลายจุด เรียงตามเบอร์: '+hs.join(' → '));
 ok(/ยังไม่ได้ออกแบบในหน้า Anchor/.test(tx()),'จุดที่ยังไม่ได้ออกแบบ Anchor → แจ้งวิธีทำให้ครบ');
 DC.close();
 ok(!errors.length,'ไม่มี error ('+errors.slice(0,2).join(' | ')+')');
 console.log(fails?fails+' FAILED':'ALL PASS'); process.exit(fails?1:0);
})();
