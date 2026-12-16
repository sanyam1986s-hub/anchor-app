/* ============================================================================
   v2.9.2 จัดรูปแบบ Bolt — ดับเบิลคลิกที่แผ่นเหล็ก (ผัง 2D / ภาพ 3D) หรือ Ribbon 📝 → 🔩 รูปแบบ Bolt
   - แสดงรูปแบบการจัด Bolt 1×1 … 4×4 เป็นรูปแรเงา + รายละเอียด (จำนวน · s_x · s_y · แผ่นเหล็ก · c_min · DCR)
   - คลิกการ์ด = ใช้รูปแบบนั้น: เขียนพิกัด Bolt ลงตาราง + ปรับขนาดแผ่นเหล็กอัตโนมัติ
   - ⚡ Auto เลือกให้ = รูปแบบที่ผ่าน ใช้จำนวนดอกน้อยสุด แล้วแผ่นเล็กสุด
   - คอนกรีต (X · Y · ha · ขอบทุกด้าน) 🔒 คงตามค่าที่ป้อน — ไม่ถูกเปลี่ยน
   การคำนวณ (หา s ที่ผ่าน, DCR) อยู่ใน AnchorLayout.patternOptions / usePattern — ไฟล์นี้เป็น UI อย่างเดียว
   ========================================================================== */
(function(){
'use strict';
const $=id=>document.getElementById(id);
const f1=v=>(Math.round((+v||0)*10)/10).toFixed(1);
const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
let pop=null, data=null;

/* รูปแรเงาของรูปแบบ (หน่วย cm → พิกัดภาพ) : คอนกรีตจาง · แผ่นเหล็กไล่เฉด · Bolt + แหวน · เส้นระยะ s */
function thumb(o,D){
  const S=150, B=o.B||((o.nx-1)*(o.sx||0)+2*D.pe), N=o.N||((o.ny-1)*(o.sy||0)+2*D.pe);
  const span=Math.max(B,N)*1.45+4, k=S/span, cx=S/2, cy=S/2, X=x=>cx+x*k, Y=y=>cy-y*k;
  const pc=(window.ANCHOR_PLATE_C)||{x:0,y:0}, W=D.W, H=D.H;
  let g=`<rect x="0" y="0" width="${S}" height="${S}" fill="url(#apHt)"/>`;
  /* ขอบคอนกรีต (ถ้าอยู่ในกรอบภาพ) */
  const ex={L:-(W/2+pc.x),R:W/2-pc.x,T:H/2-pc.y,B:-(H/2+pc.y)};
  g+=`<rect x="${X(ex.L)}" y="${Y(ex.T)}" width="${(ex.R-ex.L)*k}" height="${(ex.T-ex.B)*k}" fill="#d9dee5" stroke="#7b8796" stroke-width="1.2"/>`;
  g+=`<rect x="${X(-B/2)+2.5}" y="${Y(N/2)+2.5}" width="${B*k}" height="${N*k}" fill="rgba(20,30,45,.25)"/>`;
  g+=`<rect x="${X(-B/2)}" y="${Y(N/2)}" width="${B*k}" height="${N*k}" fill="url(#apPl)" stroke="#33465c" stroke-width="1.2" rx="1"/>`;
  const pts=o.pts||[], rB=Math.max(2.6,(D.da||1.2)*k*0.5), rW=rB*1.9;
  if(pts.length>1&&o.nx>1&&o.sx>0){ const y0=Y(N/2)-6; g+=`<line x1="${X(-(o.nx-1)*o.sx/2)}" y1="${y0}" x2="${X(-(o.nx-1)*o.sx/2+o.sx)}" y2="${y0}" class="ap-dim"/><text x="${X(-(o.nx-1)*o.sx/2+o.sx/2)}" y="${y0-2}" class="ap-dt">${f1(o.sx)}</text>`; }
  if(pts.length>1&&o.ny>1&&o.sy>0){ const x0=X(B/2)+6; g+=`<line x1="${x0}" y1="${Y((o.ny-1)*o.sy/2)}" x2="${x0}" y2="${Y((o.ny-1)*o.sy/2-o.sy)}" class="ap-dim"/><text x="${x0+2}" y="${Y((o.ny-1)*o.sy/2-o.sy/2)+3}" class="ap-dt" text-anchor="start">${f1(o.sy)}</text>`; }
  pts.forEach(p=>{ g+=`<circle cx="${X(p[0])}" cy="${Y(p[1])}" r="${rW}" fill="url(#apWs)" stroke="#2c3a4b" stroke-width=".7"/><circle cx="${X(p[0])}" cy="${Y(p[1])}" r="${rB}" fill="url(#apBt)"/>`; });
  return `<svg class="ap-svg" viewBox="0 0 ${S} ${S}" role="img" aria-label="${o.nx}×${o.ny}">${g}</svg>`;
}
const DEFS=`<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
  <pattern id="apHt" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="8" height="8" fill="#eef1f4"/><line x1="0" y1="0" x2="0" y2="8" stroke="#dde2e8" stroke-width="2"/></pattern>
  <linearGradient id="apPl" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#c9d3de"/><stop offset=".55" stop-color="#8c9cae"/><stop offset="1" stop-color="#5e6f83"/></linearGradient>
  <radialGradient id="apWs" cx=".35" cy=".35" r=".8"><stop offset="0" stop-color="#f4f6f8"/><stop offset="1" stop-color="#8996a6"/></radialGradient>
  <radialGradient id="apBt" cx=".35" cy=".3" r=".85"><stop offset="0" stop-color="#6d7f94"/><stop offset="1" stop-color="#1d2836"/></radialGradient></defs></svg>`;

function best(list){ return list.filter(o=>o.fit&&o.pass).sort((a,b)=>a.n-b.n||(a.B*a.N)-(b.B*b.N)||a.dcr-b.dcr)[0]||null; }
function card(o,D){
  const cur=o.key===D.curKey, dis=!o.fit;
  const det=dis?`<span class="ap-why">⛔ ${esc(o.why)}</span>`:
    `<span>${o.n} ดอก${o.nx>1?` · s<sub>x</sub> ${f1(o.sx)}`:''}${o.ny>1?` · s<sub>y</sub> ${f1(o.sy)}`:''} cm</span><span>แผ่น ${f1(o.B)} × ${f1(o.N)} cm · c<sub>min</sub> ${f1(o.cmin)} cm</span>`+
    `<span class="${o.pass?'r-ok':'r-ng'}"><b>DCR ${isFinite(o.dcr)?o.dcr.toFixed(3):'—'}</b> ${o.pass?'✓ ผ่าน':(o.gok===false?'✗ ระยะไม่ผ่าน':'✗ ไม่ผ่าน')}</span>`;
  return `<button type="button" class="ap-card${cur?' cur':''}${dis?' dis':''}${o.fit&&!o.pass?' ng':''}" data-apk="${o.key}"${dis?' disabled':''} data-tip="${o.nx}×${o.ny}|${dis?'ใช้ไม่ได้ — คอนกรีตคงตามที่ป้อน':'คลิก = เลือก + แก้ค่า · ดับเบิลคลิก = ใช้ทันที · แผ่นเหล็กปรับอัตโนมัติ · ผัง/3D/Ratio อัปเดตทันที'}">
    ${cur?'<i class="ap-cur">● ใช้อยู่</i>':''}${o.key===(D.bestKey||'')?'<i class="ap-best">⚡ แนะนำ</i>':''}
    ${dis?`<div class="ap-svg ap-none">${o.nx} × ${o.ny}</div>`:thumb(o,D)}<b class="ap-t">${o.nx} × ${o.ny}</b>${det}</button>`;
}
function render(){
  if(!pop||!data) return;
  const D=data, b=best(D.list); D.bestKey=b&&b.key;
  $('apHead').innerHTML=`Anchor <b>${esc(D.size)}</b> (d<sub>a</sub> ${f1(D.da)} cm) · h<sub>ef</sub> <b>${f1(D.hef)}</b> cm · 🔒 คอนกรีต <b>${f1(D.W)} × ${f1(D.H)}</b> cm · h<sub>a</sub> ${f1(D.ha)} cm`;
  $('apGrid').innerHTML=D.list.map(o=>card(o,D)).join(''); const ed=$('apEd'); if(ed){ ed.hidden=true; ed.innerHTML=''; }
  $('apFoot').innerHTML=`s<sub>min</sub> = ${D.g.sTxt} = ${f1(D.g.smin)} cm · c<sub>min</sub> = ${D.g.cTxt} = ${f1(D.g.cmin)} cm (ACI 318-25 §17.9.2) · ระยะ Bolt ถึงขอบแผ่น e = max(1.5d<sub>a</sub>, 2.5) = ${f1(D.pe)} cm (≈ AISC 360-22 J3.4) · s เลือกค่าน้อยสุดที่ผ่านทุก Load Case (ไม่เกิน 3h<sub>ef</sub>) · แผ่นเหล็ก B = (n<sub>x</sub>−1)s<sub>x</sub> + 2e · N = (n<sub>y</sub>−1)s<sub>y</sub> + 2e`+
    (D.custom?'<br>⚠️ ผังปัจจุบันกำหนดพิกัดเอง — เลือกรูปแบบแล้วตารางพิกัดจะถูกแทนที่':'')+
    (b?'':'<br>❌ ไม่มีรูปแบบที่ผ่านทุกข้อด้วยขนาด Anchor / h<sub>ef</sub> นี้ — ลองเพิ่มขนาด หรือ h<sub>ef</sub> ที่แท็บ 2 แล้วเปิดใหม่');
  const ab=$('apAuto'); if(ab) ab.disabled=!b;
}
function build(){
  if(pop) return; pop=document.createElement('div'); pop.id='apPop'; pop.className='ap-pop'; pop.setAttribute('role','dialog'); pop.setAttribute('aria-label','จัดรูปแบบ Bolt');
  pop.innerHTML=DEFS+`<div class="ap-box"><div class="ap-top"><b>🔩 จัดรูปแบบ Bolt · แผ่นเหล็กอัตโนมัติ</b>
     <button type="button" class="action-btn primary" id="apAuto" data-tip="⚡ Auto เลือกให้|รูปแบบที่ผ่านทุกข้อ ใช้จำนวนดอกน้อยสุด แล้วแผ่นเหล็กเล็กสุด · คอนกรีตคงตามที่ป้อน">⚡ Auto เลือกให้</button>
     <button type="button" class="ap-x" id="apX" aria-label="ปิด" data-tip="ปิด|Esc">✕</button></div>
   <p class="ap-head" id="apHead"></p><div class="ap-grid" id="apGrid"></div><div class="ao-ed" id="apEd" hidden></div><p class="hint ap-foot" id="apFoot"></p></div>`;
  document.body.appendChild(pop);
  pop.addEventListener('click',e=>{
    if(e.target===pop||e.target.closest('#apX')){ close(); return; }
    if(e.target.closest('#apAuto')){ const b=best(data.list); if(b) use(b); return; }
    if(e.target.closest('[data-ap-use]')){ const ed=$('apEd'), o=data.list.find(x=>x.key===ed.dataset.k); const g=f=>parseFloat((ed.querySelector(`[data-ape="${f}"]`)||{}).value);
      if(o) use(Object.assign({},o,{sx:isFinite(g('sx'))?g('sx'):o.sx,sy:isFinite(g('sy'))?g('sy'):o.sy}),{B:g('B'),N:g('N')}); return; }
    const c=e.target.closest('.ap-card[data-apk]'); if(c&&!c.disabled){ const o=data.list.find(x=>x.key===c.dataset.apk); if(o) pick(o,c); }
  });
  /* ดับเบิลคลิกการ์ด = ส่งไปใช้ในแบบทันที */
  pop.addEventListener('dblclick',e=>{ const c=e.target.closest('.ap-card[data-apk]'); if(!c||c.disabled) return; e.preventDefault(); const o=data.list.find(x=>x.key===c.dataset.apk); if(o) use(o); });
  document.addEventListener('keydown',e=>{ if(e.key==='Escape'&&isOpen()){ e.stopPropagation(); close(); } },true);
}
/* v2.14.5 กล่องแก้ผัง: กำหนด s (ระยะ Bolt) + e (ระยะขอบแผ่นถึงศูนย์ Bolt) → แผ่น B × N อัตโนมัติ = (n−1)s + 2e · แก้ B/N เองได้ (e คำนวณย้อนกลับ) */
const r1=v=>Math.round(v*10)/10;
function edFields(o,D,a){ const nx=o.nx|0, ny=o.ny|0, sx=+o.sx||0, sy=+o.sy||0, B=+o.B||0, N=+o.N||0;
  const ex=r1(Math.max(0,(B-(nx-1)*sx)/2)), ey=r1(Math.max(0,(N-(ny-1)*sy)/2));
  const num=(f,lab,v,tip)=>`<label${tip?` title="${tip}"`:''}><span>${lab}</span><input type="number" data-${a}="${f}" value="${v}" step="0.5" min="0"></label>`;
  return (nx>1?num('sx','s<sub>x</sub> (cm)',sx):'')+(ny>1?num('sy','s<sub>y</sub> (cm)',sy):'')+
    num('ex','ขอบ e<sub>x</sub> (cm)',ex,'ระยะจากขอบแผ่นถึงศูนย์ Bolt แถวริม ด้าน B')+num('ey','ขอบ e<sub>y</sub> (cm)',ey,'ระยะจากขอบแผ่นถึงศูนย์ Bolt แถวริม ด้าน N')+
    `<span class="ap-eq">→</span>`+num('B','แผ่น B (cm) · อัตโนมัติ',B)+num('N','แผ่น N (cm) · อัตโนมัติ',N)+
    `<button type="button" class="action-btn ap-std" data-${a}-std="1" title="ระยะมาตรฐาน|s = s_min ตาม ACI 318-25 17.9.2 (${D&&D.g?D.g.sTxt.replace(/<[^>]+>/g,''):''}) · e = ระยะขอบแผ่นขั้นต่ำ AISC 360-22 J3.4 (≈1.5d_a ≥ 2.5 cm) ปัดขึ้นทุก 0.5 cm">📏 ระยะมาตรฐาน</button>`+
    `<p class="hint ap-edmsg" data-${a}-msg="1" data-nx="${nx}" data-ny="${ny}" data-smin="${D&&D.g?D.g.smin:0}" data-pe="${D?D.pe||0:0}">${edMsg(nx,ny,sx,sy,ex,ey,B,N,D&&D.g?D.g.smin:0,D?D.pe||0:0)}</p>`; }
function edMsg(nx,ny,sx,sy,ex,ey,B,N,smin,pe){ const w=(c,t)=>c?t:`<b class="r-ng">${t}</b>`, f=v=>r1(v).toFixed(1);
  return `B = (${nx} − 1) × ${f(sx)} + 2 × ${f(ex)} = <b>${f(B)}</b> cm · N = (${ny} − 1) × ${f(sy)} + 2 × ${f(ey)} = <b>${f(N)}</b> cm<br>`+
    `${w((nx<2||sx>=smin-1e-9)&&(ny<2||sy>=smin-1e-9),`s ≥ s<sub>min</sub> = ${f(smin)} cm`)} · ${w(ex>=pe-1e-9&&ey>=pe-1e-9,`e ≥ e<sub>แผ่น,min</sub> = ${f(pe)} cm`)} · พิมพ์ s หรือ e → แผ่นคำนวณให้ · พิมพ์ B/N เอง → e ปรับตาม`; }
function edInput(box,a,inp){ const k=inp.dataset[a], m=box.querySelector(`[data-${a}-msg]`); if(!m) return; const g=f=>{ const e=box.querySelector(`[data-${a}="${f}"]`); return e?parseFloat(e.value)||0:0; }, put=(f,v)=>{ const e=box.querySelector(`[data-${a}="${f}"]`); if(e&&e!==inp) e.value=r1(v); };
  const nx=+m.dataset.nx, ny=+m.dataset.ny;
  if(k==='sx'||k==='ex') put('B',(nx-1)*g('sx')+2*g('ex'));
  if(k==='sy'||k==='ey') put('N',(ny-1)*g('sy')+2*g('ey'));
  if(k==='B') put('ex',Math.max(0,(g('B')-(nx-1)*g('sx'))/2));
  if(k==='N') put('ey',Math.max(0,(g('N')-(ny-1)*g('sy'))/2));
  m.innerHTML=edMsg(nx,ny,g('sx'),g('sy'),g('ex'),g('ey'),g('B'),g('N'),+m.dataset.smin,+m.dataset.pe); }
const u05=v=>Math.ceil(v*2-1e-9)/2;
function edStd(box,a){ const m=box.querySelector(`[data-${a}-msg]`); if(!m) return; const sm=u05(+m.dataset.smin||0), pe=u05(+m.dataset.pe||0);
  [['sx',sm],['sy',sm],['ex',pe],['ey',pe]].forEach(([f,v])=>{ const e=box.querySelector(`[data-${a}="${f}"]`); if(e){ e.value=v; edInput(box,a,e); } }); }
document.addEventListener('click',e=>{ const b=e.target&&e.target.closest&&e.target.closest('.ap-std'); if(!b) return; const box=b.closest('.ao-ed'); if(!box) return; e.preventDefault(); e.stopPropagation(); edStd(box,b.dataset.apeStd!=null?'ape':'aoe'); },true);
document.addEventListener('input',e=>{ const t=e.target; if(!t||!t.closest) return; const box=t.closest('.ao-ed'); if(!box) return;
  if(t.dataset.ape!=null) edInput(box,'ape',t); else if(t.dataset.aoe!=null&&box.dataset.pat) edInput(box,'aoe',t); });
/* คลิกครั้งเดียว = เลือก + กล่องแก้ s_x · s_y · แผ่น B × N */
function pick(o,c){ pop.querySelectorAll('.ap-card.sel').forEach(x=>x.classList.remove('sel')); c.classList.add('sel');
  const ed=$('apEd'), num=(f,lab,v,st)=>`<label><span>${lab}</span><input type="number" data-ape="${f}" value="${v}" step="${st||0.5}"></label>`;
  ed.dataset.k=o.key; ed.hidden=false;
  ed.innerHTML=`<b>🔩 ${o.nx} × ${o.ny} = ${o.n} ดอก — กำหนด s และระยะขอบ e → แผ่นอัตโนมัติ (แก้ได้)</b><div class="ao-edf">${edFields(o,data,'ape')}</div>
    <button type="button" class="action-btn primary" data-ap-use="1">✔ ใช้รูปแบบนี้ · ตรวจสอบ</button><span class="hint"> หรือดับเบิลคลิกการ์ด = ใช้ทันที · s<sub>min</sub> ${f1(data.g.smin)} cm · e ≥ ${f1(data.pe)} cm</span>`;
  ed.scrollIntoView&&ed.scrollIntoView({block:'nearest'}); }
function use(o,pl){
  const AL=window.AnchorLayout; if(!AL||!AL.usePattern(o)) return;
  if(pl){ if(pl.B>0) $('p3B').value=pl.B; if(pl.N>0) $('p3N').value=pl.N; if(typeof update==='function') update(); }
  close();
  if(window.AnchorEditor&&AnchorEditor.isOpen) try{ AnchorEditor.upd(); }catch(e){ console.error(e); }
  document.dispatchEvent(new CustomEvent('ap-used',{detail:o}));
}
function open(){
  const AL=window.AnchorLayout; if(!AL||!AL.patternOptions) return false;
  build(); data=AL.patternOptions(); if(!data) return false;
  render(); pop.classList.add('open'); document.documentElement.classList.add('ap-lock'); return true;
}
function close(){ if(!pop) return; pop.classList.remove('open'); document.documentElement.classList.remove('ap-lock'); }
function isOpen(){ return !!(pop&&pop.classList.contains('open')); }
document.addEventListener('click',e=>{ const b=e.target.closest&&e.target.closest('[data-ap-open]'); if(b){ e.preventDefault(); open(); } });
window.AnchorPattern={open,close,isOpen,data:()=>data,best:()=>data&&best(data.list),thumb,edFields,edMsg,edStd};
})();
