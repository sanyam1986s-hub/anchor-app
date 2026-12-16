// v2.14.0: กลุ่ม 💧 Support ท่อน้ำประปา (แบบ 15–20) + 🏭 Pipe Rack (แบบ 21–25) · PWA ออนไลน์/ออฟไลน์ + อัปเดตอัตโนมัติ
const {load}=require(__dirname+'/harness2.js');
const {w,errors}=load(process.argv[2],'https://app.test/index.html'); const d=w.document;
let fails=0; const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m); if(!c) fails++;};
const sleep=ms=>new Promise(r=>setTimeout(r,ms)); const $=id=>d.getElementById(id);
const setL=(k,c,v)=>{ const i=d.querySelector(`#supportApp .sp-ld[data-k="${k}"][data-c="${c}"]`); if(i) i.value=v; };
(async()=>{
 await sleep(900); const U=w.SupportUI, SE=w.SupportEngine, SP=w.SupportPipe, DC=w.DocCenter, G=w.SupportGallery, M=w.MobileApp;
 ok(/2\.1[4-9]\.\d+/.test(d.title),'ชื่อหน้าเป็น v2.14.x ขึ้นไป: '+d.title);
 const WAT=['T15','T16','T17','T18','T19','T20'], RACK=['T21','T22','T23','T24','T25'], NEW=WAT.concat(RACK);
 /* ① แม่แบบ + กลุ่ม */
 ok(NEW.every(k=>SE.TEMPLATES[k]),'มีแบบ 15–25 ครบ 11 แบบ');
 ok(WAT.every(k=>SE.TEMPLATES[k].grp==='water'&&SE.TEMPLATES[k].water&&SE.TEMPLATES[k].pipe)&&RACK.every(k=>SE.TEMPLATES[k].grp==='rack'&&SE.TEMPLATES[k].rack),'แบบ 15–20 กลุ่มท่อประปา (water) · แบบ 21–25 กลุ่ม Pipe Rack');
 const bases={T15:'T2',T16:'T11',T17:'T7',T18:'T12',T19:'T4',T20:'T3',T21:'T4',T22:'T5',T23:'T9',T24:'T13',T25:'T3'};
 ok(NEW.every(k=>SE.baseTpl(k)===bases[k]),'baseTpl: ใช้เรขาคณิต/โมเดลของแบบเดิมที่ทดสอบแล้ว');
 ok(SE.TPL_GROUPS.length===5&&SE.TPL_GROUPS.some(g=>g.k==='water'&&g.ic==='💧')&&SE.TPL_GROUPS.some(g=>g.k==='rack'&&g.ic==='🏭'),'กลุ่มงาน 5 กลุ่ม (เดิม 3 + ประปา + Pipe Rack)');
 ok(NEW.every(k=>Object.entries(SE.TEMPLATES[k].defSec).every(([g,n])=>{ const s=SE.SECTIONS[n]; const ty=g==='brace'?['L','RHS','C','H','ROD']:(U.TYPE_OPTS[g]||[]).map(x=>x[0]); return s&&ty.includes(s.type); })),'หน้าตัดตั้งต้นของทุกแบบใหม่อยู่ในชนิดที่เลือกได้');
 /* ② Gallery: ขั้นที่ 1 มี 5 กลุ่ม ไม่มีรูปย่อย · ขั้นที่ 2 รูปครบ */
 $('sgTabBtn').click(); await sleep(60); const gb=$('spGallery');
 ok(gb.querySelectorAll('[data-grp]').length===5&&gb.querySelectorAll('[data-grp] svg').length===0,'Gallery ขั้นที่ 1: 5 กลุ่ม ไม่มีรูปย่อย');
 for(const [g,ks] of [['water',WAT],['rack',RACK]]){ gb.querySelector(`[data-grp="${g}"]`).click(); await sleep(30);
   const cs=[...gb.querySelectorAll('[data-tpl]')];
   ok(cs.length===ks.length&&cs.every(c=>c.querySelector('svg line,svg path')&&c.querySelector('svg rect')&&c.querySelector('small').textContent.length>20),`Gallery ขั้นที่ 2 กลุ่ม ${g}: ${cs.length} การ์ด มีรูป + ป้าย${g==='water'?'ประปา':'RACK'} + คำอธิบาย`);
   $('sgBack').click(); await sleep(20); }
 $('sgClose').click();
 /* ③ อุปกรณ์รับท่อตั้งต้น */
 const df=k=>SP.defaults(k);
 ok(df('T15').pts.P.t==='ubolt'&&df('T16').pts.P.t==='hanger'&&df('T17').pts.P2.t==='ubolt'&&df('T19').pts.P.t==='ubolt','อุปกรณ์ตั้งต้นท่อประปา: 15/17/19 U-bolt · 16 Clevis hanger');
 ok(df('T23').pts.P.t==='rest'&&df('T23').pts.P2.t==='guide'&&df('T23').pts.P3.t==='stop'&&df('T23').oop&&df('T24').oop&&df('T21').pts.P.t==='rest','Pipe rack: Shoe (rest) · Guide · Stop + ตรวจเสานอกระนาบ (แบบ 23/24)');
 /* ④ ท่อประปา: ตัวช่วยน้ำหนักท่อ 2" Sch40 ระยะ 2.0 ม. — แทนค่าเทียบมือ */
 U.setTpl('T15'); await sleep(250);
 ok(/ท่อประปา/.test($('spPipe').textContent)&&$('sp_pipe').value==='2in'&&+$('sp_pspan').value===2&&+$('sp_pLL').value===50,'แบบ 15: ตัวช่วยน้ำหนักท่อประปา ค่าเริ่มต้น 2" · 2.0 ม. · L 50 kg');
 const pw=SE.pipeWeight('2in',2.0,'40'), Dh=(5.43+Math.PI/4*Math.pow((60.325-2*3.912)/1000,2)*1000)*2.0;
 ok(Math.abs(pw.D-Dh)<0.2,`น้ำหนักท่อ 2" Sch40 เต็มน้ำ × 2.0 ม. = ${pw.D.toFixed(2)} kg (มือ ${Dh.toFixed(2)})`);
 const po=$('spPipeOut').textContent; ok(/§20\.2\.1/.test(po)&&/ผ่าน ✔/.test(po)&&/3\/8"/.test(po)&&!/5W/.test(po),'ผลตัวช่วยท่อประปา: ตรวจระยะ ≤ 2.0 ม. (§20.2.1) ผ่าน · เหล็กแขวน 3/8" · ไม่มีเกณฑ์ NFPA 5W+250');
 $('sp_pspan').value='2.5'; $('sp_pspan').dispatchEvent(new w.Event('input',{bubbles:true})); await sleep(80);
 ok(/ไม่ผ่าน ✖/.test($('spPipeOut').textContent),'ระยะแขวน 2.5 ม. > 2.0 ม. → ไม่ผ่าน ✖'); $('sp_pspan').value='2.0'; $('sp_pspan').dispatchEvent(new w.Event('input',{bubbles:true})); await sleep(50);
 ok([...d.querySelectorAll('#spLoads select.sp-ldt option')].some(o=>/ท่อประปา/.test(o.textContent)),'ตารางแรง: ชนิดแถว "ท่อประปา (คำนวณจากท่อเต็มน้ำ)"');
 /* ⑤ คำนวณทุกแบบใหม่: ผ่าน + มีรายการตรวจ */
 const R={};
 for(const t of NEW){ U.setTpl(t); await sleep(250); const T=SE.TEMPLATES[t];
   if(T.water){ $('spPipeGo').click(); await sleep(350); } else { (T.loadKeys||[['P']]).forEach(([k])=>{ setL(k,'D',300); setL(k,'L',50); }); U.compute(); await sleep(350); }
   const L=U._st.last; R[t]=L; const v=$('spVerdict').textContent;
   ok(L&&L.cfg.tpl===t&&/ผ่าน/.test(v)&&!/ไม่ผ่าน/.test(v),`${t}: ผลออกแบบผ่าน — ${v.replace(/\s+/g,' ').slice(0,70)}`);
   ok(L.mcs.length>=1&&L.mcs.every(x=>isFinite(x.chk.ratio))&&(L.dfs||[]).length>=1&&L.pcs.length>=1&&L.pcs.every(p=>p.w&&p.wOk===true),`${t}: ตรวจชิ้นส่วน ${L.mcs.length} · การแอ่น ${(L.dfs||[]).length} · แผ่นยึด ${L.pcs.length}`);
   ok(!T.water||!(L.cfg.fp&&L.cfg.fp.on),`${t}: ไม่ใช้ชุด NFPA 13`); }
 { const c=R.T16.dcs.find(x=>/Clevis hanger \+/.test(x.label)); ok(c&&c.steps.some(z=>/§20\.4/.test(z.t))&&!c.steps.some(z=>/NFPA/.test(z.t)),'แบบ 16: ตรวจเหล็กแขวนตาม §20.4 (ไม่ใช้ NFPA 5W+250)');
   ok(R.T16.dcs.some(x=>/§20\.4/.test(x.label)),'แบบ 16: หมายเหตุแรงราบตามข้อกำหนดประปา'); }
 ok(R.T18.dcs.some(x=>/§20\.1/.test(x.label)),'แบบ 18: Riser clamp อ้าง §20.1');
 ok(!R.T17.dcs.some(x=>/Trapeze — S ต้องการตาม NFPA/.test(x.label)),'แบบ 17 สาแหรก: ไม่ใช้เกณฑ์ NFPA Trapeze');
 ok(R.T23.dcs.some(x=>/นอกระนาบ/.test(x.label)&&x.ok)&&R.T24.dcs.some(x=>/นอกระนาบ/.test(x.label)&&x.ok),'Pipe rack 23/24: เสานอกระนาบผ่าน (ออกแบบอัตโนมัติเพิ่มขนาดเสาให้)');
 ok(R.T24.dcs.some(x=>/2 ชั้น/.test(x.label)),'Pipe rack 24: ตรวจช่องว่างระหว่างชั้น');
 /* ⑥ เอกสาร: รายการคำนวณ · แบบ · BOQ */
 for(const t of ['T15','T17','T19','T21','T23','T24']){ U.setTpl(t); await sleep(300);
   DC.open(); await sleep(150); DC.setMode('calc'); await sleep(200); const hc=$('dcView').innerHTML; ok(hc.length>3000&&!/NaN|undefined/.test(hc.replace(/data-[a-z-]+="[^"]*"/g,'')),`${t}: รายการคำนวณ ไม่มี NaN/undefined`);
   DC.setMode('dwg'); await sleep(250); ok($('dcView').querySelectorAll('.dc-sheet').length>=1,`${t}: แบบก่อสร้างสร้างได้`);
   const br=DC.boqRows(); ok(br.length>=3&&br.every(r=>isFinite(r.qty)&&isFinite(r.price)),`${t}: BOQ ${br.length} แถว`); DC.close(); }
 /* ⑦ PWA: ป้ายออฟไลน์ + เวอร์ชัน + sw ไม่ใช้ cache เก่าสำหรับหน้าเว็บ */
 ok(M&&typeof M.netBadge==='function'&&typeof M.appVer==='function'&&/^2\.1[4-9]/.test(M.appVer()),'MobileApp.netBadge / appVer มีและอ่านเวอร์ชันได้ ('+(M&&M.appVer&&M.appVer())+')');
 try{ Object.defineProperty(w.navigator,'onLine',{configurable:true,get:()=>false}); }catch(e){}
 M.netBadge(); const nb=$('netBadge'); ok(nb&&nb.style.display!=='none'&&/ออฟไลน์/.test(nb.textContent),'จำลองออฟไลน์: แสดงป้าย 📴 ออฟไลน์ — ใช้ฉบับในเครื่อง');
 try{ Object.defineProperty(w.navigator,'onLine',{configurable:true,get:()=>true}); }catch(e){} M.netBadge(); ok(!nb||nb.style.display==='none','ออนไลน์: ซ่อนป้าย');
 const fs=require('fs'), path=require('path'), sw=fs.readFileSync(path.join(path.dirname(process.argv[2]),'sw.js'),'utf8');
 ok(/no-cache/.test(sw)&&/anchor-design-v2\.1[4-9]/.test(sw),'sw.js: หน้าเว็บดึงแบบ no-cache (ได้ฉบับล่าสุดเมื่อออนไลน์) · cache ตามเวอร์ชัน');
 ok(!errors.filter(e=>!/favicon|sw\.js|serviceWorker/i.test(e)).length,'ไม่มี error ในหน้า: '+errors.slice(0,3).join(' | '));
 console.log(fails?`\n${fails} FAIL`:'\nALL PASS'); w.close(); process.exit(fails?1:0);
})();
