// v2.11.1: ผลย่อ (Ratio + รายการแก้ไข) + การ์ด KPI "สถานะรวม Support" ต้องนับเสา คสล./ฐานราก และอุปกรณ์รับท่อ ให้ตรงกับแถบสรุป (พบจากทดสอบบนเว็บจริง v2.11.0)
const {load}=require(__dirname+'/harness2.js');
const {w}=load(process.argv[2],'https://app.test/index.html'); const d=w.document;
let fails=0; const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m); if(!c) fails++;};
const sleep=ms=>new Promise(r=>setTimeout(r,ms)); const $=id=>d.getElementById(id);
(async()=>{
 await sleep(800); const U=w.SupportUI, SF=w.SupportFound, SE=w.SupportEditor, SL=w.SupportLayout;
 const tpl=t=>{ d.querySelector(`.sp-tpl[data-tpl="${t}"]`).click(); };
 const fresh=ty=>SF.set(Object.assign(SF.get(),{on:true,type:ty,H:300,Df:150,soil:'stiff',phi:'aci',fc:240,fy:4000,fyt:2400,col:{b:0,h:0,nb:0,db:0,dt:0.9,s:0,cov:4},ft:{B:0,L:0,t:0,db:0,cov:7.5},pile:Object.assign(SF.get().pile,{k:'I22',qsrc:'user',Qa:0,n:0,s:0,t:0})}));
 const verdictMax=()=>{ const m=$('spVerdict').textContent.match(/(\d+\.\d{3})/); return m?+m[1]:NaN; };
 const kpiAll=()=>{ if(w.AppConsole) w.AppConsole.refresh(); const k=[...d.querySelectorAll('#cmdKpis .kpi')].find(b=>/สถานะรวม Support/.test(b.textContent)); const m=k&&k.textContent.match(/อัตราส่วนสูงสุด (\d+\.\d{3})/); return m?+m[1]:NaN; };
 for(const [t,ty] of [['T4','spread'],['T1','pile'],['T7','spread'],['T9','pile']]){
   tpl(t); fresh(ty); U.compute(); await sleep(60); if(SL&&SL.brief) SL.brief();
   const st=SE.state(), fr=st.rows.filter(r=>r.k==='fnd');
   ok(fr.length===3*U._st.last.fnd.res.length,`${t} ${ty}: ผลย่อมีแถวเสา/เฉือน/ฐานราก ${fr.length} แถว`);
   ok(fr.every(r=>!/[<>]/.test(r.t+r.c)),`${t} ${ty}: ข้อความในผลย่อไม่มีแท็ก HTML ค้าง`);
   ok(/เสา คสล\./.test($('spResBrief').textContent),`${t} ${ty}: ตารางผลย่อแสดงเสา คสล.`);
   const mx=Math.max(...st.rows.map(r=>r.v)), vm=verdictMax(), ka=kpiAll();
   ok(Math.abs(mx-vm)<=1e-3,`${t} ${ty}: Ratio สูงสุดในผลย่อ ${mx.toFixed(3)} = แถบสรุป ${vm}`);
   ok(isNaN(ka)||Math.abs(ka-vm)<=1e-3,`${t} ${ty}: การ์ด KPI สถานะรวม ${ka} = แถบสรุป ${vm}`);
   if(U._st.last.dcs&&U._st.last.dcs.length) ok(st.rows.some(r=>r.k==='dev'),`${t}: อุปกรณ์รับท่อ ${U._st.last.dcs.length} รายการอยู่ในผลย่อ`);
 }
 // ไม่เปิดฐานราก → ไม่มีแถว fnd
 tpl('T4'); SF.off&&SF.off(); U.compute(); await sleep(30);
 ok(!SE.state().rows.some(r=>r.k==='fnd'),'ปิดเสา+ฐานราก → ผลย่อไม่มีแถว fnd');
 // กรณีไม่ผ่าน → คำแนะนำ + ปุ่มเปิด Wizard
 tpl('T4'); fresh('spread'); U.compute(); const F=SF.get(); F.col={b:20,h:20,nb:4,db:1.2,dt:0.6,s:0,cov:4}; F.ft={B:60,L:60,t:20,db:1.2,cov:7.5}; F.soil='soft'; F.H=600; SF.set(F); U.compute(); await sleep(30); if(SL&&SL.brief) SL.brief();
 const bad=SE.state().bad.filter(r=>r.k==='fnd');
 ok(bad.length>=1,'ฐานเล็ก + ดินอ่อน → ผลย่อแจ้งไม่ผ่าน '+bad.length+' รายการ');
 const btn=$('spResBrief').querySelector('[data-sb-edit="fnd"]'); ok(!!btn&&/เสา คสล\./.test($('spResBrief').textContent)&&/ออกแบบอัตโนมัติ/.test($('spResBrief').textContent),'มีคำแนะนำ + ปุ่ม ✏️ แก้ไข ของฐานราก');
 if(btn){ btn.click(); await sleep(30); ok($('fdPop')&&$('fdPop').classList.contains('open'),'กด ✏️ แก้ไข → เปิด Wizard เสา + ฐานราก'); SF.close&&SF.close(); }
 console.log(fails?`\n${fails} FAIL`:'\nALL PASS'); process.exit(fails?1:0);
})().catch(e=>{ console.error(e); process.exit(1); });
