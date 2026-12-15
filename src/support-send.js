/* =====================================================================
   v2.8 ส่งค่าจาก Support → ออกแบบ Anchor to Concrete (ACI 318-25 บทที่ 17)
   - ปุ่มเด่น 🚀 ในแถบ Model + ปุ่มส่งของแต่ละแผ่นยึด → เปิด popup ก่อนส่งทุกครั้ง
   - popup: วงหมุน "ทะลุมิติ" แสดงสถานะ ① รวบรวมแรง ② ตรวจค่ารายละเอียด ③ พร้อมส่ง
            ตารางค่าที่จะส่ง (แผ่น · Anchor · แรง · คอนกรีต) + รายการตรวจ ✅ / ⚠ / ❌
   - ✔ ตกลง ส่งไปออกแบบ → แอนิเมชันวาร์ป แล้วเปิดหน้า Anchor (จุดเดียว หรือทุกจุดพร้อมกัน)
   - ↩ ย้อนกลับ → ปิด popup อยู่หน้า Support · หลังส่งแล้วมีปุ่มลอย ↩ กลับไป Support ในหน้า Anchor
   อาศัย: SupportUI (_st.last, sendToAnchor), SupportEngine (anchorLayout, tensionAnchors), showAppTab
   ===================================================================== */
(function(){
'use strict';
const $=id=>document.getElementById(id);
const SE=window.SupportEngine||{};
const f0=v=>isFinite(v)?Math.round(v).toLocaleString('en-US'):'–';
const f1=v=>isFinite(v)?(+v).toFixed(1):'–';
const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const S={i:0,view:'one',busy:false,sent:null,timers:[]};
const API={delay:900,step:170};
const reduce=()=>{ try{ return window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches; }catch(e){ return false; } };
const later=(fn,ms)=>{ const t=setTimeout(fn,ms); S.timers.push(t); return t; };
const clearT=()=>{ S.timers.forEach(clearTimeout); S.timers=[]; };

/* ---------- ข้อมูลที่จะส่ง (สูตรเดียวกับ loadPlate ใน support-ui.js) ---------- */
function plateData(p,cfg){
  const AW=(p.w.ancT&&p.w.ancT.Tanc>0)?p.w.ancT:(p.w.anc||p.w);   // v2.9.9 ใช้ชุดแรง Anchor (ประลัย) ที่แรงดึงสูงสุด — ไม่ใช่ชุดใช้งานของแผ่น (ASD)
  const pl=p.pl, pc=AW.pc, pf=AW.pf, face=p.face;
  let nAll=2*(pl.nPerRow||0), nT=nAll, sMin=Infinity;
  try{ const pts=SE.anchorLayout(face,pl); nAll=pts.length; pts.forEach((a,i)=>pts.forEach((b,k)=>{ if(k>i) sMin=Math.min(sMin,Math.hypot(a.x-b.x,a.y-b.y)); })); nT=(pc.both||!(pc.Tu>0))?nAll:SE.tensionAnchors(face,pl,pf.tensionSide).length; }catch(e){}
  const Nua=pc.both?pc.Tall:Math.max(0,isFinite(pc.Tu)?pc.Tu:0);
  const mc=SE.mountConcrete?SE.mountConcrete(p.mnt,face,pl,{ha:cfg.ha,cedge:cfg.cedge}):{W:(face==='wall'?pl.B:pl.N)+2*cfg.cedge,H:(face==='wall'?pl.N:pl.B)+2*cfg.cedge,ha:cfg.ha,c:cfg.cedge}, W=mc.W, H=mc.H;
  return {label:p.label,face,sec:(p.sec&&p.sec.name)||'',B:pl.B,N:pl.N,tp:pl.tp,nAll,nT,Nua,Vua:Math.abs(pf.V||0),dir:pf.shearDir||'',
    eN:pc.both?(pc.eN||0):0,sMin,ad:pl.ad||null,Tanc:p.w.Tanc,Vanc:p.w.Vanc,combo:(AW.combo&&AW.combo.name)||'',W,H,ha:mc.ha,fc:+(pl.fc!=null?pl.fc:cfg.fc),ce:+(+mc.c).toFixed(1),merged:!!p.merged,steel:!!p.sb};
}
function gather(){
  const U=window.SupportUI; const L=U&&U._st&&U._st.last; if(!L||!L.pcs||!L.pcs.length) return null;
  const cfg=L.cfg; const T=(SE.TEMPLATES&&SE.TEMPLATES[cfg.tpl])||{};
  return {cfg,tpl:cfg.tpl,tname:String(T.name||'').replace(/^แบบ\s*\d+\s*—\s*/,''),list:L.pcs.map(p=>plateData(p,cfg))};
}
/* ---------- ตรวจค่ารายละเอียดก่อนส่ง ---------- */
function checks(G,sel){
  const out=[], add=(st,t)=>out.push({st,t});
  const ds=sel.map(i=>G.list[i]);
  const bad=ds.filter(d=>!isFinite(d.Nua)||!isFinite(d.Vua)||d.Nua<0);
  add(bad.length?'ng':'ok',bad.length?`แรงที่จุดยึดไม่ใช่ตัวเลข: ${bad.map(d=>d.label).join(', ')}`:`แรงออกแบบครบทุกจุด: N<sub>ua</sub> สูงสุด ${f0(Math.max(...ds.map(d=>d.Nua)))} kg · V<sub>ua</sub> สูงสุด ${f0(Math.max(...ds.map(d=>d.Vua)))} kg`);
  const fewA=ds.filter(d=>!(d.nAll>=2));
  add(fewA.length?'ng':'ok',fewA.length?`จำนวน Anchor น้อยกว่า 2 ดอก: ${fewA.map(d=>d.label).join(', ')}`:`ผัง Anchor: ${ds.map(d=>d.nAll+' ดอก').join(' · ')} (ดอกรับดึง ${ds.map(d=>d.nT).join(' · ')})`);
  /* v2.9.12 f'c รายจุดตามชนิดคอนกรีตของจุดยึด */
  const fcs=ds.filter(d=>!d.steel).map(d=>+d.fc), fc=fcs.length?Math.max(...fcs):+G.cfg.fc, fcT=ds.filter(d=>!d.steel).map(d=>`${d.label.replace(/^.*ที่จุด\s*/,'จุด ')} ${f0(d.fc)}`).join(' · ')||f0(fc);
  add(!(fcs.every(v=>v>0)&&fc>0)?'ng':(fc>562?'warn':'ok'),!(fc>0)?`f'c ไม่ถูกต้อง`:`f'c (ksc) ${fcT} ${fc>562?'— มีค่า > 562 ksc (8,000 psi) ACI 17.3.1 จำกัดค่าที่ใช้คำนวณ':'≤ 562 ksc (8,000 psi) ตาม ACI 17.3.1'}`);
  const ha=+G.cfg.ha;
  add(ha>0?'ok':'ng',ha>0?`ความหนาคอนกรีต h<sub>a</sub> = ${f1(ha)} cm · ระยะขอบแผ่นถึงขอบคอนกรีต ${f1(G.cfg.cedge)} cm`:`ความหนาคอนกรีต h<sub>a</sub> ไม่ถูกต้อง`);
  const geo=ds.filter(d=>!(d.B>0&&d.N>0&&d.tp>0));
  add(geo.length?'ng':'ok',geo.length?`ขนาดแผ่นยึดไม่ครบ: ${geo.map(d=>d.label).join(', ')}`:`แผ่นยึด: ${ds.map(d=>`${d.B}×${d.N}×${f0(d.tp*10)} มม.`).join(' · ')} → คอนกรีต ${ds.map(d=>`${f1(d.W)}×${f1(d.H)} cm`).join(' · ')}`);
  /* v2.10.3 ระยะห่าง Anchor ต่ำสุด ACI 318-25 ตาราง 17.9.2(a) — ชนิด/ขนาดจากแบบรอยต่อเดิม (ถ้ามี) หรือค่าปัจจุบันในหน้า Anchor */
  const sp=ancSpacing(ds);
  if(sp) add(sp.bad.length?'warn':'ok',sp.bad.length?`ระยะห่าง Anchor ${sp.bad.map(x=>`${esc(x.d.label.replace(/^.*ที่จุด\s*/,'จุด '))} s = ${f1(x.d.sMin)} cm`).join(' · ')} &lt; s<sub>min</sub> = ${sp.bad[0].g.sTxt} = ${f1(sp.bad[0].g.smin)} cm (${esc(sp.bad[0].size)}, ACI 17.9.2) — เพิ่มขนาดแผ่น N/B หรือลดระยะขอบแผ่นในหน้า Support หรือกด ⚙️ ออกแบบอัตโนมัติในหน้า Anchor`:`ระยะห่าง Anchor ต่ำสุด ${sp.ok.map(x=>f1(x.d.sMin)+' cm').join(' · ')} ≥ s<sub>min</sub> = ${sp.ok[0].g.sTxt} = ${f1(sp.ok[0].g.smin)} cm (${esc(sp.ok[0].size)}, ACI 17.9.2)`);
  const vb=$('spVerdict'), vng=vb&&vb.classList.contains('ng');
  add(vng?'warn':'ok',vng?`Support ยังมีรายการไม่ผ่าน (${esc((vb.textContent||'').replace(/^❌\s*/,''))}) — ส่งไปตรวจ Anchor ได้ แต่ควรแก้ Support ด้วย`:'ผลออกแบบ Support ผ่านทุกรายการ');
  return out;
}
function ancSpacing(ds){
  const AL=window.AnchorLayout; if(!AL||!AL.minGeom||typeof ANCHOR_SIZES==='undefined') return null;
  const v=id=>{ const e=$(id); return e?e.value:''; };
  const L=ds.filter(d=>!d.steel&&d.nAll>1&&isFinite(d.sMin)).map(d=>{ const tk=(d.ad&&d.ad.tk)||v('anchorType')||'Adhesive', size=(d.ad&&d.ad.size)||v('anchorSize')||'M12', S0=ANCHOR_SIZES[size]; if(!S0) return null;
    const g=AL.minGeom(tk,S0.da); return {d,g,size,ok:d.sMin>=g.smin-1e-6}; }).filter(Boolean);
  if(!L.length) return null;
  return {ok:L,bad:L.filter(x=>!x.ok)};
}
const DIR={up:'↑ ขึ้น (+Y)',down:'↓ ลง (−Y)',left:'← ซ้าย (−X)',right:'→ ขวา (+X)'};
const dirTH=d=>DIR[d]||d||'';
const icon=s=>s==='ok'?'✅':s==='warn'?'⚠️':'❌';

/* ---------- popup ---------- */
function shell(){
  let p=$('ssPop'); if(p) return p;
  p=document.createElement('div'); p.id='ssPop'; p.className='ss-pop'; p.setAttribute('role','dialog'); p.setAttribute('aria-modal','true'); p.setAttribute('aria-label','ส่งค่าไปออกแบบ Anchor to Concrete');
  p.innerHTML=`<div class="ss-box">
    <div class="ss-head"><div class="ss-portal" id="ssPortal" aria-hidden="true"><i></i><i></i><i></i><b>⚓</b></div>
      <div><div class="ss-title">🚀 ส่งค่าไปออกแบบ Anchor to Concrete</div><div class="ss-sub">Support เหล็ก (AISC 360-22) → Anchor (ACI 318-25 บทที่ 17)</div>
      <div class="ss-stages" id="ssStages"><span data-sg="1">① รวบรวมแรงที่จุดยึด</span><span data-sg="2">② ตรวจค่ารายละเอียด</span><span data-sg="3">③ ทะลุมิติไป Anchor</span></div>
      <div class="ss-status" id="ssStatus" aria-live="polite"></div></div></div>
    <div class="ss-pick" id="ssPick"></div>
    <div class="ss-body" id="ssBody"></div>
    <div class="ss-chk" id="ssChk"></div>
    <div class="ss-foot"><button type="button" class="action-btn ss-back" data-ss="back" data-tip="ย้อนกลับ|ปิดหน้านี้ กลับไปแก้ค่าในหน้า Support (ยังไม่ส่ง)">↩ ย้อนกลับ</button>
      <button type="button" class="action-btn ss-ok" data-ss="ok" data-tip="ตกลง ส่งไปออกแบบ|ส่งค่าที่ตรวจแล้วไปหน้า Anchor to Concrete แล้วออกแบบ/ตรวจ ACI 17 ทันที" disabled>✔ ตกลง ส่งไปออกแบบ</button></div>
    <div class="ss-warp" aria-hidden="true"></div></div>`;
  document.body.appendChild(p);
  p.addEventListener('click',e=>{
    if(e.target===p){ close(); return; }
    const b=e.target.closest('[data-ss]'); if(b){ if(b.dataset.ss==='back') close(); else if(b.dataset.ss==='ok') ok(); return; }
    const k=e.target.closest('[data-ssp]'); if(k&&!S.busy){ const v=k.dataset.ssp; if(v==='all'){ S.view='all'; } else { S.view='one'; S.i=+v; } render(true); } });
  document.addEventListener('keydown',e=>{ if(e.key==='Escape'&&p.classList.contains('open')&&!S.busy) close(); });
  return p;
}
function sel(G){ return S.view==='all'?G.list.map((_,k)=>k):[Math.min(S.i,G.list.length-1)]; }
function render(anim){
  const p=shell(), G=gather(); clearT();
  if(!G){ $('ssBody').innerHTML='<p class="sp-ng">ยังไม่มีผลออกแบบ Support — เลือกรูปแบบแล้วคำนวณก่อน</p>'; $('ssChk').innerHTML=''; $('ssPick').innerHTML=''; p.querySelector('[data-ss="ok"]').disabled=true; return; }
  if(G.list.length<2) S.view='one';
  const ix=sel(G);
  $('ssPick').innerHTML=G.list.length>1?`<span class="ss-pl">ส่งจุดยึด:</span>`+G.list.map((d,k)=>`<button type="button" class="ss-chip${S.view==='one'&&S.i===k?' on':''}" data-ssp="${k}">📍 ${esc(d.label)}</button>`).join('')+
    `<button type="button" class="ss-chip${S.view==='all'?' on':''}" data-ssp="all">📊 ทุกจุด (${G.list.length}) แสดงพร้อมกัน</button>`:'';
  const rows=[['รูปแบบ Support',d=>esc(G.tpl+(G.tname?' '+G.tname:''))],['การติดตั้ง',d=>d.face==='wall'?'ยึดผนัง (แนวดิ่ง)':d.face==='ceil'?'ยึดท้องพื้น/ใต้คาน (แขวนคว่ำ)':'ยึดพื้น/ฐาน (แนวราบ)'],['หน้าตัดที่ยึด',d=>esc(d.sec)||'–'],
    ['แผ่นยึด B × N × t',d=>`${d.B} × ${d.N} cm × ${f0(d.tp*10)} มม.${d.merged?' (แผ่นรวม)':''}`],['จำนวน Anchor',d=>`${d.nAll} ดอก · รับดึง ${d.nT} ดอก`],
    ['N<sub>ua</sub> กลุ่มรับดึง',d=>`<b>${f0(d.Nua)}</b> kg${d.eN?` · e'<sub>N</sub> ${d.eN.toFixed(2)} cm`:''}`],['V<sub>ua</sub> แรงเฉือน',d=>`<b>${f0(d.Vua)}</b> kg ${esc(dirTH(d.dir))}`],
    ['ต่อดอก T<sub>u</sub> / V<sub>u</sub>',d=>`${f0(d.Tanc)} / ${f0(d.Vanc)} kg`],['Load Case วิกฤต',d=>esc(d.combo)+' <span class="hint">(ส่งทุกชุดประลัย)</span>'],
    ['คอนกรีต กว้าง × ยาว',d=>`${f1(d.W)} × ${f1(d.H)} cm (แผ่น + 2 × ${f1(d.ce)})`],['h<sub>a</sub> · f\'c',d=>`${f1(d.ha)} cm · ${f0(d.fc)} ksc`]];
  $('ssBody').innerHTML=`<div class="ss-tw"><table class="sp-table ss-tbl"><thead><tr><th>ค่าที่ส่งไป</th>${ix.map(k=>`<th>${esc(G.list[k].label)}</th>`).join('')}</tr></thead><tbody>${rows.map(([h,fn])=>`<tr><td>${h}</td>${ix.map(k=>`<td>${fn(G.list[k])}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  const C=checks(G,ix), nNg=C.filter(c=>c.st==='ng').length, nW=C.filter(c=>c.st==='warn').length;
  const okb=p.querySelector('[data-ss="ok"]'); okb.disabled=true;
  const stg=n=>p.querySelectorAll('#ssStages [data-sg]').forEach(s=>{ const g=+s.dataset.sg; s.className=g<n?'done':g===n?'on':''; });
  const box=$('ssChk'); box.innerHTML='<b>ตรวจค่ารายละเอียดก่อนส่ง</b>'+C.map((c,k)=>`<div class="ss-ci ${c.st}" data-k="${k}"><span class="ss-ic">⏳</span> ${c.t}</div>`).join('');
  const finish=()=>{ box.querySelectorAll('.ss-ci').forEach((el,k)=>{ el.classList.add('show'); el.querySelector('.ss-ic').textContent=icon(C[k].st); });
    stg(nNg?2:3); okb.disabled=!!nNg; p.classList.toggle('ss-bad',!!nNg); $('ssPortal').classList.toggle('ready',!nNg);
    $('ssStatus').innerHTML=nNg?`❌ พบ ${nNg} รายการที่ต้องแก้ก่อนส่ง — กด ↩ ย้อนกลับ ไปแก้ในหน้า Support`:`✅ ตรวจแล้วพร้อมส่ง${nW?` (⚠️ ข้อสังเกต ${nW} รายการ)`:''} — กด ✔ ตกลง เพื่อทะลุมิติไปออกแบบ Anchor`; };
  if(!anim||reduce()||API.step<=0){ finish(); return; }
  stg(1); $('ssStatus').textContent='⏳ กำลังรวบรวมแรงที่จุดยึด…'; $('ssPortal').classList.remove('ready');
  later(()=>{ stg(2); $('ssStatus').textContent='🔎 กำลังตรวจค่ารายละเอียด…'; },API.step);
  C.forEach((c,k)=>later(()=>{ const el=box.querySelector(`.ss-ci[data-k="${k}"]`); if(el){ el.classList.add('show'); el.querySelector('.ss-ic').textContent=icon(c.st); } },API.step*(k+2)));
  later(finish,API.step*(C.length+2));
}
function open(i,view){
  const p=shell(); S.i=Math.max(0,i|0); S.view=view==='all'?'all':'one'; S.busy=false;
  p.classList.remove('warping','ss-bad'); p.classList.add('open'); document.body.classList.add('ss-lock');
  render(true); const b=p.querySelector('[data-ss="back"]'); if(b) try{ b.focus({preventScroll:true}); }catch(e){}
}
function close(){ const p=$('ssPop'); if(!p) return; clearT(); S.busy=false; p.classList.remove('open','warping'); document.body.classList.remove('ss-lock'); }
function ok(){
  const p=$('ssPop'), G=gather(); if(!p||!G||S.busy) return; const okb=p.querySelector('[data-ss="ok"]'); if(okb.disabled) return;
  S.busy=true; clearT(); p.classList.add('warping');
  p.querySelectorAll('#ssStages [data-sg]').forEach(s=>s.className=+s.dataset.sg<3?'done':'on');
  $('ssStatus').textContent='🌀 กำลังทะลุมิติไป Anchor to Concrete…';
  const i=Math.min(S.i,G.list.length-1), view=S.view, label=view==='all'?`ทุกจุด (${G.list.length})`:G.list[i].label;
  const go=()=>{ try{ window.SupportUI.sendToAnchor(i,view==='all'?'all':undefined); }catch(e){ console.error(e); }
    S.sent={i,view,label,tpl:G.tpl,at:Date.now()}; S.busy=false; close(); if(window.Ribbon) Ribbon.tab='view'; paintBack(); arrive(); if(window.AnchorSync) AnchorSync.linked(); };
  if(reduce()||API.delay<=0) go(); else later(go,API.delay);
}
/* ---------- ถึงหน้า Anchor: แสงวาร์ปจาง + ปุ่มลอย ↩ กลับไป Support ---------- */
function arrive(){
  if(reduce()) return; const a=document.createElement('div'); a.className='ss-arrive'; a.setAttribute('aria-hidden','true'); a.innerHTML='<i></i><i></i>';
  document.body.appendChild(a); setTimeout(()=>a.remove(),900);
}
/* v2.9.4 แถบเชื่อม Support ย้ายจากแถบลอยด้านล่าง → ด้านบน ในแท็บ Ribbon 📊 แสดงผล (กลุ่ม “เชื่อม Support”) */
function dock(b){ const g=$('rbAnSync'), it=g&&g.querySelector('.rb-items'); if(it&&b.parentNode!==it){ it.appendChild(b); b.classList.add('ss-inrb'); } return b; }
function backEl(){
  let b=$('ssBack'); if(b) return dock(b);
  b=document.createElement('div'); b.id='ssBack'; b.className='ss-backbar';
  b.innerHTML=`<button type="button" class="ss-bk" data-ssb="back" data-tip="ย้อนกลับไป Support|กลับไปหน้า Support เหล็ก + จุดต่อ (Model เดิม) เพื่อแก้ค่าแล้วส่งใหม่">↩ ย้อนกลับไป Support</button><button type="button" class="ss-bk ss-sync" data-ssb="sync" data-tip="ส่งค่ากลับไป Support|ส่งแผ่นเหล็ก B · N · t · จำนวน Anchor · f'c · h<sub>a</sub> ที่แก้ในหน้า Anchor กลับไปที่ Support แล้วคำนวณ Model ใหม่ รูปอัปเดตทันที">📤 ส่งรอยต่อไป Support</button><button type="button" class="ss-bk ss-pull" data-ssb="pull" data-tip="ดึงแรงล่าสุดจาก Support|แทนตาราง Load Case ในหน้า Anchor ด้วยแรงล่าสุดจาก Model Support (ทุกจุดยึดที่รับมา)">🔄 ดึงแรง</button><span class="ss-bl" id="ssBackL"></span><button type="button" class="ss-bx" data-ssb="x" aria-label="ซ่อน">✕</button>`;
  document.body.appendChild(b); dock(b);
  b.addEventListener('click',e=>{ const t=e.target.closest('[data-ssb]'); if(!t) return;
    if(t.dataset.ssb==='back') back(); else if(t.dataset.ssb==='sync'){ if(window.AnchorSync) AnchorSync.toSupport(); } else if(t.dataset.ssb==='pull'){ if(window.AnchorSync) AnchorSync.pull(true); } else { S.sent=null; paintBack(); if(window.AnchorSync) AnchorSync.paint(); } });
  return b;
}
function curTab(){ const a=document.querySelector('.app-tab.active'); return a?a.dataset.tab:''; }
function paintBack(){ const b=backEl(); const on=!!S.sent&&curTab()==='anchor';
  b.classList.toggle('on',on); if(S.sent) $('ssBackL').innerHTML=`🚀 รับค่าจาก Support ${esc(S.sent.tpl)} · ${esc(S.sent.label)}`;
  if(window.Ribbon) Ribbon.paint(); }
function back(){
  const s=S.sent; if(typeof window.showAppTab==='function') window.showAppTab('support');
  paintBack(); const c=$('spSvg'); const card=c&&c.closest('.card');
  if(card&&card.scrollIntoView) try{ card.scrollIntoView({behavior:reduce()?'auto':'smooth',block:'start'}); }catch(e){}
  return s;
}
/* ---------- ปุ่มเด่นในแถบ Model ---------- */
function mountBtn(){
  const bar=$('spMdlBar'); if(!bar||$('ssBtn')) return;
  const b=document.createElement('button'); b.type='button'; b.id='ssBtn'; b.className='ss-btn';
  b.setAttribute('data-tip','ส่งค่าไปออกแบบ Anchor|เปิดหน้าตรวจค่าที่จะส่ง (แผ่นยึด · Anchor · แรง N/V · คอนกรีต) แล้วกด ✔ ตกลง เพื่อส่งไปออกแบบ Anchor to Concrete (ACI 318-25 บทที่ 17)');
  b.innerHTML='<span class="ss-bi">🚀</span><span><b>ส่งค่าไปออกแบบ Anchor</b><small>Anchor to Concrete · ACI 318-25 บทที่ 17</small></span>';
  b.addEventListener('click',()=>open(0,(gather()||{list:[]}).list.length>1?'all':'one'));
  const cur=$('smCur'); bar.insertBefore(b,cur||null);
}
function hook(){
  const sat=window.showAppTab; if(typeof sat==='function'&&!sat._ss){ const fn=function(){ const r=sat.apply(this,arguments); try{ paintBack(); if(arguments[0]==='support') mountBtn(); }catch(e){} return r; };
    Object.keys(sat).forEach(k=>{ fn[k]=sat[k]; }); fn._ss=1; window.showAppTab=fn; }
  if(window.SupportLoads&&!SupportLoads.__ss){ SupportLoads.__ss=1; const pa=SupportLoads.afterCompute;
    SupportLoads.afterCompute=function(){ const r=pa.apply(this,arguments); setTimeout(()=>{ mountBtn(); const p=$('ssPop'); if(p&&p.classList.contains('open')&&!S.busy) render(false); if(window.AnchorSync) AnchorSync.auto(); },0); return r; }; }
}
function init(){ hook(); mountBtn(); setTimeout(mountBtn,0); }
Object.assign(API,{open,close,ok,back,gather,checks:(v)=>{ const G=gather(); return G?checks(G,v||sel(G)):[]; }});
Object.defineProperty(API,'state',{get:()=>S}); Object.defineProperty(API,'isOpen',{get:()=>{ const p=$('ssPop'); return !!(p&&p.classList.contains('open')); }});
API.dirTH=dirTH; API._ancSpacing=ancSpacing; window.SupportSend=API;
if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',init); else init();
})();
