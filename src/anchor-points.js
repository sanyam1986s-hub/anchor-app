/* =====================================================================
   anchor-points.js — หลายจุดยึด (Multi-point) ในโมดูล Anchor
   - Support ส่งทุกแผ่นยึด (เช่น จุด A แขน, จุด D ค้ำยัน) มาพร้อมกัน
   - แต่ละจุดเก็บสถานะของตัวเองทั้งหมด (ขนาด hef พิกัด Bolt ระยะขอบ Load Case ล็อก แผ่น 3D)
     → แก้/ออกแบบอัตโนมัติแยกกัน
   - เลือกแสดง "ทีละจุด" (แก้ไขด้วยการ์ดปกติ) หรือ "ทุกจุดพร้อมกัน" (ตารางเทียบ + ผัง 2D + 3D ทุกจุด)
   อาศัย: update, calculateAll, renderTitleBlock, setView, boltRow, lcRow, renumberBolts, renumberLC,
          AnchorLayout, AnchorExt.scene3D, Anchor3D, AppConsole
   ===================================================================== */
(function(){
'use strict';
const $=id=>document.getElementById(id);
const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const f0=x=>isFinite(x)?Math.round(x).toLocaleString('en-US'):'-', f1=x=>isFinite(x)?(+x).toFixed(1):'-', f3=x=>isFinite(x)?(+x).toFixed(3):'-';
const SKIP=new Set(['etText','lyLive','apName']);
const P={ list:[], active:0, view:'one', src:'', busy:false };

/* ---------- snapshot / restore สถานะ Anchor ทั้งหน้า ---------- */
function snap(){
  const v={};
  document.querySelectorAll('#anchorApp input[id],#anchorApp select[id],#anchorApp textarea[id]').forEach(e=>{
    if(SKIP.has(e.id)||e.closest('#apBar')||e.closest('#apAll')) return;
    v[e.id]=(e.type==='checkbox'||e.type==='radio')?{c:e.checked}:e.value; });
  const bolts=[...document.querySelectorAll('#coordTable tbody tr')].map(tr=>[tr.querySelector('.bx').value,tr.querySelector('.by').value]);
  const lcs=[...document.querySelectorAll('#lcTable tbody tr')].map(tr=>({name:tr.querySelector('.lc-name').value,Nua:tr.querySelector('.lc-Nua').value,Vua:tr.querySelector('.lc-Vua').value,dir:tr.querySelector('.lc-dir').value,eN:tr.querySelector('.lc-eN').value,eV:tr.querySelector('.lc-eV').value}));
  const L=window.AnchorLayout&&AnchorLayout.lock?Object.assign({},AnchorLayout.lock()):null;
  return { v, bolts, lcs, lock:L,
    plateC:window.ANCHOR_PLATE_C?Object.assign({},window.ANCHOR_PLATE_C):null,
    member:window.ANCHOR3D_MEMBER?Object.assign({},window.ANCHOR3D_MEMBER):null, mount:window.ANCHOR3D_MOUNT||null,
    note:($('a3dNote')||{}).innerHTML||'' };
}
function restore(s){
  if(!s) return;
  Object.keys(s.v).forEach(id=>{ const e=$(id); if(!e) return; const x=s.v[id]; if(x&&typeof x==='object') e.checked=!!x.c; else e.value=x; });
  const tb=document.querySelector('#coordTable tbody');
  if(tb&&typeof boltRow==='function'){ tb.innerHTML=''; s.bolts.forEach(b=>tb.appendChild(boltRow(b[0],b[1]))); if(typeof renumberBolts==='function') renumberBolts(); }
  const lb=document.querySelector('#lcTable tbody');
  if(lb&&typeof lcRow==='function'){ lb.innerHTML=''; s.lcs.forEach(l=>lb.appendChild(lcRow(l))); if(typeof renumberLC==='function') renumberLC(); }
  if(s.lock&&window.AnchorLayout&&AnchorLayout.setLock) Object.keys(s.lock).forEach(k=>AnchorLayout.setLock(k,!!s.lock[k]));
  window.ANCHOR_PLATE_C=s.plateC?Object.assign({},s.plateC):{x:0,y:0};
  window.ANCHOR3D_MEMBER=s.member?Object.assign({},s.member):null; if(s.mount) window.ANCHOR3D_MOUNT=s.mount;
  const n=$('a3dNote'); if(n&&s.note) n.innerHTML=s.note;
}
function calcNow(){ if(typeof window.update==='function') window.update(); }
function lastAll(){ const C=window.AppConsole; if(C&&C.state&&C.state.last) return C.state.last; try{ return window.calculateAll(); }catch(e){ return null; } }

/* ---------- สรุปผลของจุด ---------- */
function modeOf(r,t){ const L=t?r.tensionModes:r.shearModes, v=t?r.phiNn:r.phiVn; return (L.find(m=>!m.na&&Math.abs(m.val-v)<1e-6)||{label:'-'}).label; }
function layoutOf(bolts){
  const xs=[...new Set(bolts.map(b=>(+b[0]).toFixed(2)))].map(Number).sort((a,b)=>a-b), ys=[...new Set(bolts.map(b=>(+b[1]).toFixed(2)))].map(Number).sort((a,b)=>a-b);
  const grid=xs.length*ys.length===bolts.length;
  const sp=a=>a.length>1?Math.min(...a.slice(1).map((x,i)=>x-a[i])):0;
  return {nx:xs.length,ny:ys.length,grid,sx:sp(xs),sy:sp(ys),txt:grid?`${xs.length}×${ys.length}`+(xs.length>1?` · sx ${f1(sp(xs))}`:'')+(ys.length>1?` · sy ${f1(sp(ys))}`:'')+' cm':`กำหนดพิกัดเอง ${bolts.length} ดอก`};
}
function summary(A,s){
  if(!A||!A.list||!A.list.length) return null;
  const g=A.list[A.governIdx], r=g.res, I=r.inputs, ly=$('lyCheck');
  return { ok:!!A.allOk, dcr:g.dcr, lc:g.lc.name, atype:I.atype, size:I.sizeKey, n:I.n, hef:I.hef, fc:I.fc, W:I.panelW, H:I.panelH, ha:I.ha,
    Nua:I.Nua, Vua:I.Vua, phiNn:r.phiNn, phiVn:r.phiVn, rN:r.ratioN, rV:r.ratioV, rS:r.ratioSum, tm:modeOf(r,true), vm:modeOf(r,false),
    lyBad:ly?+(ly.dataset.fail||0):0, layout:layoutOf(s.bolts), plate:[s.v.p3B,s.v.p3N,s.v.p3T], nLC:A.list.length };
}
function shortName(n){ const m=String(n).match(/จุด\s*[A-Z0-9]+(\s*\([^)]*\))?/); return m?m[0]:String(n).slice(0,24); }
function scopeIds(html,p){ const ids=new Set(); html.replace(/\sid="([^"]+)"/g,(m,i)=>{ ids.add(i); return m; }); if(!ids.size) return html;
  return html.replace(/\sid="([^"]+)"/g,(m,i)=>` id="${p}${i}"`).replace(/url\(#([^)]+)\)/g,(m,i)=>ids.has(i)?`url(#${p}${i})`:m).replace(/href="#([^"]+)"/g,(m,i)=>ids.has(i)?`href="#${p}${i}"`:m); }
function planSvg(k){ const d=$('diagram'); if(!d) return ''; const c=d.cloneNode(true); c.removeAttribute('id'); c.setAttribute('class','ap-plan'); c.querySelectorAll('.ae-hit').forEach(x=>x.remove()); return scopeIds(c.outerHTML,'ap'+k+'_'); }
function scene(A){ try{ if(!window.AnchorExt||!A) return null; return JSON.parse(JSON.stringify(AnchorExt.scene3D(A.list[A.governIdx].res))); }catch(e){ return null; } }

/* บันทึกจุดปัจจุบัน (ค่า + ผล) */
function saveActive(full){
  const pt=P.list[P.active]; if(!pt) return;
  pt.s=snap(); const A=lastAll(); pt.sum=summary(A,pt.s);
  if(full){ pt.plan=planSvg(P.active); pt.scene=scene(A); }
  persist();
}
/* คำนวณทุกจุดใหม่ (ใช้ตอนเปิดมุมมองพร้อมกัน / ออกแบบทุกจุด) */
function computeAll(designFn){
  if(!P.list.length) return;
  const C=window.AppConsole; if(C&&C.state&&C.state.dirty&&C.state.dirty.size&&C.run) C.run();
  P.busy=true; const cur=P.active;
  const pv=(typeof currentView!=='undefined')?currentView:'plan';
  try{
    if(P.list[cur]) P.list[cur].s=snap();
    if(pv!=='plan'&&window.setView) window.setView('plan');
    P.list.forEach((pt,k)=>{ P.active=k; restore(pt.s); calcNow(); if(designFn){ designFn(pt,k); calcNow(); }
      pt.s=snap(); const A=lastAll(); pt.sum=summary(A,pt.s); pt.plan=planSvg(k); pt.scene=scene(A); });
    P.active=cur; restore(P.list[cur].s); calcNow();
    if(pv!=='plan'&&window.setView) window.setView(pv);
  }finally{ P.busy=false; }
  persist(); render();
}

/* ---------- สาธารณะ ---------- */
// defs: [{name, apply()}] — apply() ตั้งค่าหน้า Anchor ให้เป็นจุดนั้น (เช่น SupportUI loadPlate)
function load(defs,active,view,src){
  if(!defs||!defs.length) return;
  P.busy=true; P.list=[]; P.src=src||'';
  try{
    defs.forEach((d,k)=>{ d.apply(); calcNow(); const s=snap(); P.list.push({name:d.name,s,sum:summary(lastAll(),s)}); });
  }finally{ P.busy=false; }
  P.active=Math.max(0,Math.min(active|0,P.list.length-1)); restore(P.list[P.active].s); calcNow(); saveActive(false);
  log(`📍 รับ ${P.list.length} จุดยึดจาก Support${src?' ('+src+')':''} — แต่ละจุดแก้ผัง Bolt/ขนาด/hef แยกกันได้`);
  setViewMode(view||'one');
}
function select(k){
  if(k===P.active&&P.view==='one'){ render(); return; }
  const C=window.AppConsole; if(C&&C.state&&C.state.dirty&&C.state.dirty.size&&C.run) C.run();
  if(P.list[P.active]&&P.view==='one') saveActive(false);
  P.active=k; restore(P.list[k].s); calcNow(); saveActive(false);
  log(`📍 แสดง/แก้ไข ${shortName(P.list[k].name)}`);
  setViewMode('one');
}
function setViewMode(v){
  P.view=v==='all'?'all':'one';
  const app=$('anchorApp'); if(app) app.classList.toggle('ap-all',P.view==='all');
  if(P.view==='all') computeAll(); else render();
  try{ localStorage.setItem('anchorPtView',P.view); }catch(e){}
}
function autoAll(){
  if(!window.AnchorLayout||!AnchorLayout.autoDesign) return;
  let res=[];
  computeAll((pt,k)=>{ const r=AnchorLayout.autoDesign({quiet:true}); res.push(shortName(pt.name)+': '+(r&&!r.fail?`${r.size} × ${r.n} hef ${f1(r.hef)} DCR ${f3(r.dcr)}`:'ไม่พบชุดที่ผ่าน')); });
  log('⚙️ ออกแบบอัตโนมัติทุกจุด — '+res.join(' · '));
}
function autoOne(k){ const cur=P.active; computeAll((pt,i)=>{ if(i===k) AnchorLayout.autoDesign({quiet:true}); }); P.active=cur; log('⚙️ ออกแบบอัตโนมัติ '+shortName(P.list[k].name)); }
function clear(){ if(P.list[P.active]) restore(P.list[P.active].s); P.list=[]; P.view='one'; const app=$('anchorApp'); if(app) app.classList.remove('ap-all'); persist(); render(); calcNow(); log('📍 ปิดโหมดหลายจุด — ใช้ค่าของจุดที่แสดงอยู่ต่อ'); }
function log(t){ if(window.AppConsole&&AppConsole.log) AppConsole.log(t); }
function persist(){ try{ if(!P.list.length) localStorage.removeItem('anchorPoints'); else localStorage.setItem('anchorPoints',JSON.stringify({list:P.list.map(p=>({name:p.name,s:p.s})),active:P.active,src:P.src})); }catch(e){} }

/* ---------- UI ---------- */
function ensureUI(){
  if($('apBar')) return; const app=$('anchorApp'); if(!app) return;
  const host=app.querySelector('.wrap')||app;
  const bar=document.createElement('div'); bar.id='apBar'; bar.className='ap-bar'; bar.style.display='none';
  const all=document.createElement('div'); all.id='apAll'; all.style.display='none';
  host.insertBefore(all,host.firstChild); host.insertBefore(bar,all);
  bar.addEventListener('click',e=>{ const b=e.target.closest('button'); if(!b) return;
    if(b.dataset.pt!=null) select(+b.dataset.pt);
    else if(b.id==='apAllBtn') setViewMode('all');
    else if(b.id==='apAuto') autoAll();
    else if(b.id==='apClose') clear(); });
  all.addEventListener('click',e=>{ const b=e.target.closest('button'); if(!b) return;
    if(b.dataset.edit!=null) select(+b.dataset.edit);
    else if(b.dataset.auto!=null) autoOne(+b.dataset.auto); });
}
const viewers=[];
function render(){
  ensureUI(); const bar=$('apBar'), all=$('apAll'); if(!bar) return;
  if(!P.list.length){ bar.style.display='none'; all.style.display='none'; all.innerHTML=''; const app=$('anchorApp'); if(app) app.classList.remove('ap-all'); return; }
  bar.style.display='';
  bar.innerHTML=`<div class="ap-h">📍 จุดยึด ${P.list.length} จุด${P.src?' จาก '+esc(P.src):''} <small>— แต่ละจุดมีผัง Bolt ระยะ ขนาด hef และ Load Case ของตัวเอง แก้/ออกแบบแยกกันได้</small></div>
   <div class="ap-row"><div class="ap-chips">${P.list.map((p,k)=>{ const s=p.sum; return `<button type="button" class="ap-chip ${s?(s.ok&&!s.lyBad?'ok':'ng'):''} ${P.view==='one'&&k===P.active?'on':''}" data-pt="${k}" title="${esc(p.name)}"><b>${esc(shortName(p.name))}</b><span>${s?`${esc(s.size)} × ${s.n} · DCR ${f3(s.dcr)} ${s.ok&&!s.lyBad?'✅':'❌'}`:'-'}</span></button>`; }).join('')}
     <button type="button" id="apAllBtn" class="ap-chip all ${P.view==='all'?'on':''}"><b>📊 ทุกจุดพร้อมกัน</b><span>เทียบผล + ผัง 2D + 3D</span></button></div>
     <div class="ap-acts"><button type="button" id="apAuto" class="action-btn">⚙️ ออกแบบอัตโนมัติทุกจุด</button><button type="button" id="apClose" class="action-btn" title="ใช้ค่าของจุดที่แสดงอยู่ต่อแบบจุดเดียว">✕ ปิดโหมดหลายจุด</button></div></div>`;
  if(P.view!=='all'){ all.style.display='none'; all.innerHTML=''; return; }
  all.style.display='';
  const rows=[
    ['ชนิด / ขนาด',s=>`${esc(s.atype)} · ${esc(s.size)} × ${s.n} ดอก`],
    ['ผัง Bolt',s=>esc(s.layout.txt)],
    ['hef (cm)',s=>f1(s.hef)],
    ['แผ่นเหล็ก B × N (cm)',s=>s.plate[0]?`${esc(s.plate[0])} × ${esc(s.plate[1])}${s.plate[2]?` × ${esc(s.plate[2])}`:''}`:'อัตโนมัติ'],
    ['คอนกรีต X × Y × ha (cm)',s=>`${f1(s.W)} × ${f1(s.H)} × ${f1(s.ha)} · f'c ${f0(s.fc)}`],
    ['Load Case วิกฤต',s=>`${esc(s.lc)} (จาก ${s.nLC})`],
    ['Nua / φNn (kg)',s=>`${f0(s.Nua)} / ${f0(s.phiNn)} = <b>${f3(s.rN)}</b><br><small>${esc(s.tm)}</small>`],
    ['Vua / φVn (kg)',s=>`${f0(s.Vua)} / ${f0(s.phiVn)} = <b>${f3(s.rV)}</b><br><small>${esc(s.vm)}</small>`],
    ['N+V (ACI 17.8)',s=>f3(s.rS)],
    ['ตรวจระยะ/ผัง (17.9)',s=>s.lyBad?`<span class="ng">❌ ${s.lyBad} ข้อ</span>`:'<span class="ok">✅ ผ่าน</span>'],
    ['DCR สูงสุด',s=>`<b class="${s.ok?'ok':'ng'}">${f3(s.dcr)} ${s.ok?'✅ ผ่าน':'❌ ไม่ผ่าน'}</b>`]];
  const L=P.list;
  all.innerHTML=`<div class="card ap-cmp"><h2>📊 เปรียบเทียบทุกจุดยึด (คำนวณพร้อมกันอัตโนมัติ)</h2>
   <div class="ap-tblwrap"><table class="ap-tbl"><tr><th>รายการ</th>${L.map((p,k)=>`<th>${esc(shortName(p.name))}</th>`).join('')}</tr>
   ${rows.map(r=>`<tr><td>${r[0]}</td>${L.map(p=>`<td>${p.sum?r[1](p.sum):'-'}</td>`).join('')}</tr>`).join('')}</table></div></div>
   <div class="ap-grid">${L.map((p,k)=>`<div class="card ap-pt ${p.sum&&p.sum.ok&&!p.sum.lyBad?'ok':'ng'}"><h2>${esc(p.name)}</h2>
     <div class="ap-views"><div class="ap-pv">${p.plan||''}</div><div class="ap-3d"><canvas id="ap3d${k}" width="480" height="380"></canvas><small>ลากเพื่อหมุน · ล้อเมาส์ซูม</small></div></div>
     <div class="ap-btns"><button type="button" class="action-btn" data-edit="${k}">✏️ แก้ไขจุดนี้ (ผัง Bolt / ระยะ / ขนาด)</button><button type="button" class="action-btn" data-auto="${k}">⚙️ ออกแบบอัตโนมัติจุดนี้</button></div></div>`).join('')}</div>`;
  viewers.length=0;
  L.forEach((p,k)=>{ const cv=$('ap3d'+k); if(!cv||!p.scene||!window.Anchor3D) return;
    try{ const v=Anchor3D.create(cv); v.setScene(p.scene); viewers.push(v); }catch(e){} });
}

/* ---------- hooks ---------- */
function hook(){
  const rt=window.renderTitleBlock;
  if(rt&&!rt._ap){ const f=function(){ const r=rt.apply(this,arguments); if(!P.busy&&P.list.length&&P.view==='one'){ saveActive(false); renderChipsOnly(); } return r; }; f._ap=1; window.renderTitleBlock=f; }
}
function renderChipsOnly(){ const bar=$('apBar'); if(!bar||bar.style.display==='none') return; const k=P.active, p=P.list[k], s=p&&p.sum, b=bar.querySelector(`[data-pt="${k}"]`); if(!b||!s) return;
  b.classList.toggle('ok',s.ok&&!s.lyBad); b.classList.toggle('ng',!(s.ok&&!s.lyBad)); b.querySelector('span').textContent=`${s.size} × ${s.n} · DCR ${f3(s.dcr)} ${s.ok&&!s.lyBad?'✅':'❌'}`; }
function init(){
  ensureUI(); hook();
  try{ const j=JSON.parse(localStorage.getItem('anchorPoints')||'null');
    if(j&&j.list&&j.list.length){ P.list=j.list.map(p=>({name:p.name,s:p.s})); P.src=j.src||''; P.active=Math.min(j.active|0,P.list.length-1);
      P.busy=true; try{ P.list.forEach(pt=>{ restore(pt.s); calcNow(); pt.sum=summary(lastAll(),pt.s); }); }finally{ P.busy=false; }
      restore(P.list[P.active].s); calcNow(); render(); } }catch(e){ P.list=[]; }
}
window.AnchorPoints={load,select,setViewMode,autoAll,autoOne,clear,computeAll,render,snap,restore,state:P,
  /* v2.9.11 สรุปผลตรวจของจุดที่แสดงอยู่ (ใช้ส่งรอยต่อกลับ Support) */ curSum:()=>{ try{ return summary(lastAll(),snap()); }catch(e){ return null; } }};
init();
})();
