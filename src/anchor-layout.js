/* ==========================================================================
   ANCHOR LAYOUT v2.1 — จัดเรียง Anchor + กำหนดระยะอัตโนมัติ + ขอบคอนกรีตรายด้าน
                        + แก้ไข/ล็อกรายค่า + ตรวจสอบทันที + ข้อเสนอแก้ไขพร้อมปุ่มนำไปใช้
                        + ผังแปลน 2D และภาพ 3D แสดงพร้อมกัน
   ระบบพิกัด: ศูนย์กลางแผ่นเหล็ก (plate center) = จุดอ้างอิงของผัง Anchor และระยะขอบคอนกรีต
   ตารางพิกัดเดิมของแอปวัดจากศูนย์กลางคอนกรีตรองรับ → แปลงด้วย window.ANCHOR_PLATE_C
   กำลังรับแรงคำนวณด้วยฟังก์ชันเดิมของแอป (calculateAll) — ไฟล์นี้จัดการผัง การค้นหา และการแสดงผล
   ========================================================================== */
(function(){
'use strict';
const $=id=>document.getElementById(id);
const r05u=v=>Math.ceil(v*2-1e-9)/2, r05d=v=>Math.floor(v*2+1e-9)/2;
const f1=v=>(Math.round(v*10)/10).toFixed(1);
const SIDES=['L','R','T','B'], SIDE_TH={L:'ซ้าย',R:'ขวา',T:'บน',B:'ล่าง'};

/* ======================= pure helpers (unit-tested) ======================= */
// ACI 318-25 Table 17.9.2(a): ระยะห่าง/ระยะขอบต่ำสุด เมื่อไม่มีข้อมูลผลิตภัณฑ์
function minGeom(atype,da){
  if(atype==='Castin')     return {smin:4*da, cmin:6*da, sTxt:'4d<sub>a</sub>', cTxt:'6d<sub>a</sub> (Cast-in ขันแรงบิด)'};
  if(atype==='Mechanical') return {smin:6*da, cmin:8*da, sTxt:'6d<sub>a</sub>', cTxt:'8d<sub>a</sub> (Torque-controlled)'};
  return {smin:6*da, cmin:6*da, sTxt:'6d<sub>a</sub>', cTxt:'6d<sub>a</sub> (Adhesive)'};
}
function plateEdgeMin(da){ return Math.max(2.5, r05u(1.5*da)); }          // ≈ AISC J3.4
function hefLimits(atype,da,ha,hmin){
  const lo=Math.max(atype==='Adhesive'?4*da:0, hmin||0);
  const hi= atype==='Adhesive'?Math.min(20*da,ha/1.5) : atype==='Mechanical'? ha/1.5 : ha-5;
  return [lo,hi];
}
function farDist(hef){ return Math.max(30, r05u(3*hef)); }                // ขอบ "ไกล" = max(3h_ef, 30 cm) จาก Anchor ริมสุด
// ผังกริดรอบศูนย์กลางแผ่น (ox, oy = เยื้องศูนย์กลุ่มจากศูนย์แผ่น)
function gridPts(L){
  const pts=[];
  for(let j=0;j<L.ny;j++) for(let i=0;i<L.nx;i++)
    pts.push([+(L.ox+(i-(L.nx-1)/2)*L.sx).toFixed(2), +(L.oy+(j-(L.ny-1)/2)*L.sy).toFixed(2)]);
  return pts;
}
// ช่วงระยะห่างที่ใช้ได้: กลุ่มต้องห่างขอบคอนกรีตทั้งสองข้าง ≥ c_min  (dNeg/dPos = ระยะจากศูนย์แผ่นถึงขอบ, Infinity = ไกล)
function spacingRange(n,dNeg,dPos,o,g,smax){
  const half=Math.min(dNeg-g.cmin+o, dPos-g.cmin-o);
  if(n<=1) return {ok:half>=-1e-9, lo:0, hi:0};
  const lo=r05u(g.smin); let hi=isFinite(half)?r05d(2*half/(n-1)):Infinity; hi=Math.min(hi,smax||60);
  return {ok:hi>=lo-1e-9, lo, hi};
}
// แปลงขอบคอนกรีต (จากศูนย์แผ่น) → ขนาดคอนกรีตรองรับและตำแหน่งศูนย์แผ่นในพิกัดของแอป
function panelFromEdges(d){ const W=d.L+d.R, H=d.T+d.B; return {W,H,pc:{x:(d.L-d.R)/2, y:(d.B-d.T)/2}}; }
function inferGrid(bolts){
  if(!bolts.length) return null;
  const ux=[...new Set(bolts.map(b=>+b.x.toFixed(2)))].sort((a,b)=>a-b), uy=[...new Set(bolts.map(b=>+b.y.toFixed(2)))].sort((a,b)=>a-b);
  if(ux.length*uy.length!==bolts.length||ux.length>4||uy.length>4) return null;
  const even=u=>u.length<3||u.every((v,i)=>i<2||Math.abs((v-u[i-1])-(u[1]-u[0]))<0.02);
  if(!even(ux)||!even(uy)) return null;
  const set=new Set(bolts.map(b=>b.x.toFixed(2)+','+b.y.toFixed(2)));
  for(const x of ux) for(const y of uy) if(!set.has(x.toFixed(2)+','+y.toFixed(2))) return null;
  return {nx:ux.length, ny:uy.length, sx:ux.length>1?+(ux[1]-ux[0]).toFixed(2):0, sy:uy.length>1?+(uy[1]-uy[0]).toFixed(2):0,
          ox:+((ux[0]+ux[ux.length-1])/2).toFixed(2), oy:+((uy[0]+uy[uy.length-1])/2).toFixed(2)};
}
function minPairSpacing(b){ let s=Infinity; for(let i=0;i<b.length;i++) for(let j=i+1;j<b.length;j++) s=Math.min(s,Math.hypot(b[i].x-b[j].x,b[i].y-b[j].y)); return s; }
function edgeDists(bolts,W,H){ const xs=bolts.map(b=>b.x), ys=bolts.map(b=>b.y);
  return {L:W/2+Math.min(...xs), R:W/2-Math.max(...xs), T:H/2-Math.max(...ys), B:H/2+Math.min(...ys)}; }
// ตรวจสอบเรขาคณิตอย่างเร็ว (ใช้ในการค้นหา)
function geomOk(bolts,W,H,atype,da,hef,ha){
  const g=minGeom(atype,da);
  if(bolts.length>1 && minPairSpacing(bolts)<g.smin-1e-6) return false;
  const c=edgeDists(bolts,W,H); if(Math.min(c.L,c.R,c.T,c.B)<g.cmin-1e-6) return false;
  const [,hi]=hefLimits(atype,da,ha,0); if(hef>hi+1e-6) return false;
  if(atype==='Adhesive'&&hef<4*da-1e-6) return false;
  return true;
}

/* ============================ state ============================ */
const KEYS=['size','hef','nx','ny','sx','sy','ox','oy','pe','pt'];
const LABEL={size:'ขนาด Anchor',hef:'h<sub>ef</sub> ระยะฝัง (cm)',nx:'จำนวนแถวตาม X (n<sub>x</sub>)',ny:'จำนวนแถวตาม Y (n<sub>y</sub>)',
  sx:'ระยะห่างตาม X, s<sub>x</sub> (cm)',sy:'ระยะห่างตาม Y, s<sub>y</sub> (cm)',ox:'เยื้องกลุ่มจากศูนย์แผ่น X, o<sub>x</sub> (cm)',oy:'เยื้องกลุ่มจากศูนย์แผ่น Y, o<sub>y</sub> (cm)',
  pe:'ระยะ Anchor ถึงขอบแผ่น e (cm)',pt:'ความหนาแผ่นเหล็ก t (cm)'};
const SHORT={size:'ขนาด',hef:'h<sub>ef</sub>',nx:'n<sub>x</sub>',ny:'n<sub>y</sub>',sx:'s<sub>x</sub>',sy:'s<sub>y</sub>',ox:'o<sub>x</sub>',oy:'o<sub>y</sub>',pe:'e',pt:'t'};
const DEF_LOCK={size:false,hef:false,nx:false,ny:false,sx:false,sy:false,ox:true,oy:true,pe:false,pt:true};
let lock=Object.assign({},DEF_LOCK), custom=false, busy=false, timer=null, lastMsg='', fixes=[];
// v2.4.1 รายงานผลตรวจ: false = ย่อ (แสดงเฉพาะข้อที่ไม่ผ่าน), true = รายงานเต็มทุกข้อ
let repFull=false;
function setReport(full){ repFull=!!full; refresh(); }
// พิมพ์รายงาน: แสดงเต็มทุกข้อชั่วคราว แล้วคืนค่าเดิม
let repPrint=null;
if(typeof window!=='undefined'){ window.addEventListener('beforeprint',()=>{ if(!repFull){ repPrint=true; repFull=true; refresh(); } }); window.addEventListener('afterprint',()=>{ if(repPrint){ repPrint=null; repFull=false; refresh(); } }); }
const PC=()=>window.ANCHOR_PLATE_C||{x:0,y:0};

function lyNum(k){ const e=$('ly_'+k); return e?parseFloat(e.value):NaN; }
function setLy(k,v){ const e=$('ly_'+k); if(!e||document.activeElement===e) return; e.value=(k==='size'?v:+(+v).toFixed(2)); }
function edgesFromPanel(){ const W=parseFloat($('panelW').value)||0, H=parseFloat($('panelH').value)||0, p=PC();
  return {L:W/2+p.x, R:W/2-p.x, T:H/2-p.y, B:H/2+p.y}; }
// ระยะขอบที่ผู้ใช้กำหนด (ช่องว่าง = ไกล → Infinity)
/* v2.9.2: ล็อกคอนกรีต — ขนาด X · Y · ha และระยะขอบทุกด้านคงตามค่าที่ป้อน (คำสั่ง Auto / จัดรูปแบบ Bolt ไม่เปลี่ยนขนาดคอนกรีต) */
function lockedEdges(){ const W=parseFloat($('panelW').value)||0, H=parseFloat($('panelH').value)||0; if(W>0&&H>0) return edgesFromPanel(); return userEdges(); }
/* ค่าเริ่มต้นของ applyL: ด้านที่ผู้ใช้พิมพ์ระยะขอบใช้ค่านั้น · ด้านที่เว้นว่างล็อกตามคอนกรีตเดิม (ไม่ขยายเอง) */
function inputEdges(){ const u=userEdges(), W=parseFloat($('panelW').value)||0, H=parseFloat($('panelH').value)||0; if(!(W>0&&H>0)) return u; const p=edgesFromPanel(), d={}; SIDES.forEach(s=>{ d[s]=isFinite(u[s])?u[s]:p[s]; }); return d; }
function userEdges(){ const d={}; SIDES.forEach(s=>{ const v=parseFloat(($('ly_d'+s)||{}).value); d[s]=v>0?v:Infinity; }); return d; }
function readL(){
  const L={size:$('anchorSize').value, hef:parseFloat($('hef').value)||0};
  ['nx','ny','sx','sy','ox','oy','pe','pt'].forEach(k=>L[k]=lyNum(k));
  const sz=($('ly_size')||{}).value; if(sz&&ANCHOR_SIZES[sz]) L.size=sz; const h=lyNum('hef'); if(h>0) L.hef=h;
  L.nx=Math.min(4,Math.max(1,Math.round(L.nx||1))); L.ny=Math.min(4,Math.max(1,Math.round(L.ny||1)));
  ['sx','sy','ox','oy'].forEach(k=>{ if(!isFinite(L[k])) L[k]=0; });
  if(!(L.pe>0)) L.pe=plateEdgeMin(ANCHOR_SIZES[L.size].da); if(!(L.pt>0)) L.pt=parseFloat(($('p3T')||{}).value)||2.0;
  return L;
}
function tbodyEl(){ return document.querySelector('#coordTable tbody'); }
function getB(){ return typeof getBolts==='function'?getBolts():[]; }
function setRows(rows){ const tb=tbodyEl(); tb.innerHTML=''; rows.forEach(([x,y])=>tb.appendChild(boltRow(x,y))); renumberBolts(); }

/* เขียนผังลงแอป: ขนาด, h_ef, ขนาดคอนกรีตรองรับจากขอบรายด้าน, พิกัด Anchor, แผ่นเหล็ก */
function applyL(L,opt){
  opt=opt||{};
  if($('anchorSize').value!==L.size){ $('anchorSize').value=L.size; applySizePreset(); }
  $('hef').value=(+L.hef).toFixed(1);
  if(!opt.keepBolts){
    const pts=gridPts(L), xs=pts.map(p=>p[0]), ys=pts.map(p=>p[1]), fd=farDist(L.hef), u=opt.edges||inputEdges();
    const d={L:isFinite(u.L)?u.L:-Math.min(...xs)+fd, R:isFinite(u.R)?u.R:Math.max(...xs)+fd, B:isFinite(u.B)?u.B:-Math.min(...ys)+fd, T:isFinite(u.T)?u.T:Math.max(...ys)+fd};
    const P=panelFromEdges(d);
    $('panelW').value=+P.W.toFixed(2); $('panelH').value=+P.H.toFixed(2); window.ANCHOR_PLATE_C=P.pc;
    setRows(pts.map(([x,y])=>[+(x+P.pc.x).toFixed(2),+(y+P.pc.y).toFixed(2)]));
    if(opt.plate!==false){
      // v2.5.4: แผ่นอยู่ที่ศูนย์แผ่น (Member) → ต้องครอบกลุ่มที่เยื้อง o_x, o_y ด้วย (เดิมไม่รวม o → Bolt หลุดแผ่น)
      $('p3B').value=+((L.nx-1)*L.sx+2*L.pe+2*Math.abs(L.ox||0)).toFixed(1); $('p3N').value=+((L.ny-1)*L.sy+2*L.pe+2*Math.abs(L.oy||0)).toFixed(1); if(window.ANCHOR3D_MEMBER) coverMember();
    }
  }
  if($('p3T')) $('p3T').value=L.pt;
  KEYS.forEach(k=>setLy(k,L[k]));
}
function snapshot(){ return {size:$('anchorSize').value,hef:$('hef').value,abrg:$('abrgInput').value,rows:getB().map(b=>[b.x,b.y]),nr:(tbodyEl()||{querySelectorAll:()=>[]}).querySelectorAll('tr').length,
  W:$('panelW').value,H:$('panelH').value,ha:$('ha').value,pB:$('p3B').value,pN:$('p3N').value,pT:($('p3T')||{}).value,pc:Object.assign({},PC())}; }
function restore(s){ $('anchorSize').value=s.size; $('hef').value=s.hef; $('abrgInput').value=s.abrg; setRows(s.rows); /* v2.9.5: คงแถวว่างเดิม (คืนค่าหลังลองขนาดอื่นแล้วตารางพิกัดไม่หดลง) */ { const tb=tbodyEl(); if(tb&&s.nr>s.rows.length){ for(let i=s.rows.length;i<s.nr;i++){ const r=boltRow('',''); tb.appendChild(r); } renumberBolts(); } }
  $('panelW').value=s.W; $('panelH').value=s.H; $('ha').value=s.ha; $('p3B').value=s.pB; $('p3N').value=s.pN; if($('p3T')) $('p3T').value=s.pT; window.ANCHOR_PLATE_C=s.pc; }

/* ============================ UI ============================ */
function inject(){
  const card=$('anchorModeCard'); if(!card||$('lyPanel')) return;
  const sizes=Object.keys(ANCHOR_SIZES);
  const fld=k=>{
    const inp= k==='size' ? `<select id="ly_size">${sizes.map(s=>`<option>${s}</option>`).join('')}</select>`
      : `<input type="number" id="ly_${k}" step="${k==='nx'||k==='ny'?1:(k==='pt'?0.1:0.5)}" ${k==='nx'||k==='ny'?'min="1" max="4"':''}>`;
    return `<div class="field ly-f"><label>${LABEL[k]}</label><div class="ly-in">${inp}<button type="button" class="ly-lk" data-k="${k}" title="สลับ 🔓 อัตโนมัติ / 🔒 ล็อก"></button></div></div>`;
  };
  const p=document.createElement('div'); p.id='lyPanel';
  p.innerHTML=`<h3 class="ly-h">🧱 ขอบคอนกรีตรายด้าน <span class="hint">— ระยะจากศูนย์กลางแผ่นเหล็ก/เสา ถึงขอบคอนกรีต · เว้นว่าง = ไม่มีขอบใกล้ (ใช้ max(3h<sub>ef</sub>, 30 cm) จาก Anchor ริมสุด)</span></h3>
    <div class="ly-edges">${SIDES.map(s=>`<div class="field"><label>ขอบ${SIDE_TH[s]} d<sub>${s}</sub> (cm)</label><input type="number" id="ly_d${s}" step="0.5" min="0" placeholder="ไกล"></div>`).join('')}
      <div class="ly-mini"><svg id="lyMini" viewBox="0 0 120 120"></svg></div></div>
    <h3 class="ly-h">📐 จัดเรียง Anchor และระยะต่าง ๆ <span class="hint">— 🔓 = โปรแกรมกำหนดให้ · 🔒 = ใช้ค่าที่คุณป้อน (แก้ช่องใดก็ล็อกช่องนั้นให้)</span></h3>
    <div class="ly-grid">${KEYS.map(fld).join('')}</div>
    <div class="ly-bar">
      <button type="button" class="action-btn" id="lyRun" style="background:#1a7f37">⚙️ ปรับหาระยะอัตโนมัติให้ผ่านทุกข้อ (ค่าที่ 🔓)</button>
      <button type="button" class="action-btn" id="lyOptRun" style="background:#6f42c1" title="หาแบบ Auto และทางเลือก ±2 (จำนวน Anchor น้อยกว่า/มากกว่า) พร้อมรายการวัสดุ ความหนาแผ่น และรูปผัง ให้เปรียบเทียบและกดเลือกใช้">🔀 เปรียบเทียบทางเลือก (Auto ±2)</button>
      <button type="button" class="small-btn" id="lyUnlock">🔓 ปลดล็อกทั้งหมด</button>
      <button type="button" class="small-btn" id="lyLockAll">🔒 ล็อกทั้งหมด</button>
      <button type="button" class="small-btn" id="lyGrid" style="display:none">↺ ใช้ผังกริดตามค่าด้านบน</button>
      <label class="ly-live"><input type="checkbox" id="lyLive"> ⚡ ปรับค่าที่ 🔓 ใหม่ทันทีเมื่อแก้ค่าใด ๆ</label>
    </div>
    <div id="lyNote" class="hint"></div>
    <div id="lyOpts" class="ly-opts" style="display:none"></div>
    <div id="lyCheck" class="sp-log"></div>`;
  card.querySelector('.sp-modebar').after(p);
  const hm=$('adHmin'); if(hm && !$('adNmin')){
    const f=document.createElement('div'); f.className='field';
    f.innerHTML=`<label>จำนวน Anchor ขั้นต่ำ (ผังที่โปรแกรมเลือก)</label><select id="adNmin"><option>1</option><option>2</option><option selected>4</option><option>6</option></select>`;
    hm.closest('.field').after(f);
  }
  card.querySelectorAll('[data-amode]').forEach(b=>b.addEventListener('click',()=>{ $('lyLive').checked=b.dataset.amode==='design'; }));
  p.addEventListener('click',e=>{
    const lk=e.target.closest('.ly-lk');
    if(lk){ const k=lk.dataset.k; lock[k]=!lock[k]; paintLocks(); if(!lock[k] && $('lyLive').checked) schedule(); return; }
    const rp=e.target.closest('[data-rep]'); if(rp){ setReport(!repFull); return; }
    const fx=e.target.closest('[data-fix]'); if(fx){ const f=fixes[+fx.dataset.fix]; if(f){ repFull=false; lastMsg='🛠️ นำไปใช้แล้ว: '+f.text; f.apply(); update(); } return; }
    if(e.target.closest('#lyRun')){ autoDesign({show3d:true}); return; }
    if(e.target.closest('#lyOptRun')){ designOptions(); const ob=$('lyOpts'); if(ob&&ob.scrollIntoView) ob.scrollIntoView({block:'nearest'}); return; }
    const op=e.target.closest('[data-opt]'); if(op){ const a=op.dataset.opt, i=+op.dataset.i;
      if(a==='close'){ optState=null; paintOptions(); } else if(a==='use') useOption(i); else if(a==='edit') editOption(i); else if(a==='sel'&&optState){ optState.sel=i; paintOptions(); } return; }
    if(e.target.closest('#lyUnlock')){ KEYS.forEach(k=>lock[k]=false); lock.ox=lock.oy=true; paintLocks(); return; }
    if(e.target.closest('#lyLockAll')){ KEYS.forEach(k=>lock[k]=true); paintLocks(); return; }
    if(e.target.closest('#lyGrid')){ custom=false; applyL(readL()); update(); return; }
  });
  const onEdit=e=>{
    const id=(e.target.id||''); if(!id.startsWith('ly_')) return;
    const k=id.slice(3); lastMsg='';
    if(/^d[LRTB]$/.test(k)){ if(!custom) applyL(readL(),{plate:false,edges:userEdges()}); else applyEdgesKeep(); } /* ผู้ใช้พิมพ์/ลบระยะขอบเอง: ช่องว่าง = ขอบไกล */
    else {
      lock[k]=true; paintLocks(); const L=readL();
      if(k==='size'){ $('anchorSize').value=L.size; applySizePreset(); autoHef(); }
      else if(k==='hef'){ $('hef').value=L.hef; }
      else if(k==='pt'){ if($('p3T')) $('p3T').value=L.pt; }
      else { custom=false; applyL(L); }
    }
    if($('lyLive').checked) schedule();
  };
  p.addEventListener('input',onEdit); p.addEventListener('change',onEdit);
  // แก้ค่าที่อื่นในแท็บ Anchor
  const watch=e=>{
    if(busy) return;
    const t=e.target; if(!t||!t.closest||!t.closest('#anchorApp')||t.closest('#lyPanel')||t.closest('#etabsImp')||t.closest('#aDesignPanel')||t.closest('#a3dWrap')||t.closest('#anAssign')||(t.closest('#dualCard')&&!t.closest('#anInBody'))) return; // v2.9: ช่องป้อนค่าอยู่ในแท็บป้อนค่าของการ์ดรูป
    if(t.id==='anchorSize'){ lock.size=true; paintLocks(); }
    if(t.id==='hef'){ lock.hef=true; paintLocks(); }
    if(t.id==='panelW'||t.id==='panelH'){ const d=edgesFromPanel(); SIDES.forEach(s=>{ const el=$('ly_d'+s); if(el) el.value=+d[s].toFixed(2); }); }
    if(t.closest('#titleBlockCard')||/^proj/.test(t.id||'')) return;
    lastMsg='';
    if($('lyLive').checked && !t.closest('#coordTable')) schedule();
  };
  document.addEventListener('input',watch,true); document.addEventListener('change',watch,true);
  // ขอบเริ่มต้นจากคอนกรีตรองรับปัจจุบัน
  const d=edgesFromPanel(); SIDES.forEach(s=>{ $('ly_d'+s).value=+d[s].toFixed(2); });
  paintLocks(); injectDual(); injectMaterials();
}
/* ---------- วัสดุตามมาตรฐานไทยในแท็บ Anchor ---------- */
function injectMaterials(){
  const SE=window.SupportEngine; if(!SE||$('matDetA')) return;
  if(typeof STEEL_GRADES!=='undefined'){
    SE.ANCHOR_MAT_TH.forEach(a=>{ if(!STEEL_GRADES[a.key]) STEEL_GRADES[a.key]={fya:a.fya,futa:a.futa}; });
    const sel=$('steelGrade'), v=sel.value; fillSelect('steelGrade',STEEL_GRADES); sel.value=v;
  }
  const fc=$('fc'); if(fc && !$('fcPreset')){
    const s=document.createElement('select'); s.id='fcPreset'; s.className='fc-preset'; s.title='ชั้นคุณภาพคอนกรีต';
    s.innerHTML='<option value="">f\'c จากตาราง (ทรงกระบอก ≈ ลูกบาศก์)</option>'+SE.CONCRETE_TH.map(([c,q])=>`<option value="${c}">${c} ksc ทรงกระบอก ≈ ${q} ksc ลูกบาศก์</option>`).join('');
    fc.after(s);
    s.addEventListener('change',()=>{ if(s.value){ fc.value=s.value; } });
    fc.addEventListener('input',()=>{ s.value=''; });
  }
  const card=$('anchorModeCard'); const d=document.createElement('details'); d.id='matDetA'; d.className='mat-det';
  d.innerHTML='<summary>📋 ตารางวัสดุตามมาตรฐานที่ใช้ในประเทศไทย (Anchor / เหล็ก / Bolt / ลวดเชื่อม / คอนกรีต) — เกรด Anchor ทั้งหมดเลือกได้ในช่อง “เกรดเหล็ก Anchor”</summary>'+SE.materialTableHTML();
  card.appendChild(d);
}
// ผังกำหนดเอง: เปลี่ยนขอบโดยคงตำแหน่ง Anchor เทียบศูนย์แผ่น
function applyEdgesKeep(){
  const p0=PC(), rel=getB().map(b=>[b.x-p0.x,b.y-p0.y]), xs=rel.map(r=>r[0]), ys=rel.map(r=>r[1]), u=userEdges(), fd=farDist(parseFloat($('hef').value)||10);
  const d={L:isFinite(u.L)?u.L:-Math.min(...xs)+fd, R:isFinite(u.R)?u.R:Math.max(...xs)+fd, B:isFinite(u.B)?u.B:-Math.min(...ys)+fd, T:isFinite(u.T)?u.T:Math.max(...ys)+fd};
  const P=panelFromEdges(d); $('panelW').value=+P.W.toFixed(2); $('panelH').value=+P.H.toFixed(2); window.ANCHOR_PLATE_C=P.pc;
  setRows(rel.map(([x,y])=>[+(x+P.pc.x).toFixed(2),+(y+P.pc.y).toFixed(2)]));
}
function paintLocks(){
  document.querySelectorAll('#lyPanel .ly-lk').forEach(b=>{ const on=lock[b.dataset.k]; b.textContent=on?'🔒':'🔓'; b.classList.toggle('on',on);
    const f=b.closest('.ly-f'); if(f) f.classList.toggle('locked',on); });
}
function schedule(){ clearTimeout(timer); timer=setTimeout(()=>autoDesign({live:true}),400); }

/* ---------- mini sketch of edges ---------- */
function drawMini(bolts,W,H){
  const svg=$('lyMini'); if(!svg||!W||!H) return;
  const k=100/Math.max(W,H), X=x=>60+x*k, Y=y=>60-y*k, p=PC();
  const pB=parseFloat($('p3B').value), pN=parseFloat($('p3N').value);
  let h=`<rect x="${X(-W/2)}" y="${Y(H/2)}" width="${W*k}" height="${H*k}" fill="#e9edf3" stroke="#8090a8"/>`;
  if(pB>0&&pN>0) h+=`<rect x="${X(p.x-pB/2)}" y="${Y(p.y+pN/2)}" width="${pB*k}" height="${pN*k}" fill="#b9c4d4" stroke="#405070" stroke-width=".8"/>`;
  h+=bolts.map(b=>`<circle cx="${X(b.x)}" cy="${Y(b.y)}" r="2.2" fill="#1a7f37"/>`).join('');
  h+=`<circle cx="${X(p.x)}" cy="${Y(p.y)}" r="1.4" fill="#c0392b"/>`;
  svg.innerHTML=h;
}

/* ============== instant check + failure details + fixes (after every update) ============== */
function refresh(all){
  const box=$('lyCheck'); if(!box) return;
  const bolts=getB(), size=$('anchorSize').value, z=ANCHOR_SIZES[size]; if(!z) return;
  const atype=$('anchorType').value, da=z.da, hef=parseFloat($('hef').value)||0, ha=parseFloat($('ha').value)||0;
  const W=parseFloat($('panelW').value)||0, H=parseFloat($('panelH').value)||0, pc=PC();
  const gi=inferGrid(bolts); custom=!gi;
  if(gi){ setLy('nx',gi.nx); setLy('ny',gi.ny); setLy('sx',gi.sx); setLy('sy',gi.sy); setLy('ox',gi.ox-pc.x); setLy('oy',gi.oy-pc.y); }
  setLy('size',size); setLy('hef',hef);
  if(!(lyNum('pe')>0)) setLy('pe',plateEdgeMin(da));
  if(!(lyNum('pt')>0)) setLy('pt',parseFloat(($('p3T')||{}).value)||2.0);
  const de=edgesFromPanel(); SIDES.forEach(s=>{ const el=$('ly_d'+s); if(el){ el.placeholder='ไกล ('+f1(de[s])+')'; if(el.value!==''&&document.activeElement!==el&&Math.abs(parseFloat(el.value)-de[s])>0.01) el.value=+de[s].toFixed(2); } });
  $('lyGrid').style.display=custom?'':'none';
  $('lyNote').innerHTML=custom?'⚠️ ผังปัจจุบันกำหนดพิกัดเองในตาราง (ไม่ใช่กริดสม่ำเสมอ) — การปรับอัตโนมัติจะคงพิกัดไว้และหาเฉพาะขนาด/h<sub>ef</sub> · กด “↺ ใช้ผังกริด” เพื่อใช้ค่าด้านบน':'';
  drawMini(bolts,W,H);
  fixes=[];
  if(!bolts.length){ box.innerHTML='ไม่มี Anchor'; box.className='sp-log ng'; return; }
  const g=minGeom(atype,da), rows=[]; let nFail=0;
  const fixBtn=(text,apply)=>{ fixes.push({text,apply}); return `<div class="ly-fix">💡 ${text} <button type="button" class="ly-apply" data-fix="${fixes.length-1}">✔ นำไปใช้</button></div>`; };
  const row=(t,pass,ref,fx)=>{ rows.push({pass,html:`<div class="ly-row ${pass?'':'bad'}">${pass?'✅':'❌'} ${t}${ref?` <span class="hint">[${ref}]</span>`:''}${!pass&&fx?fx:''}</div>`}); if(!pass) nFail++; };
  const L=readL(), canGrid=!custom;
  const relayout=(mod,lockKeys)=>()=>{ const L2=Object.assign(readL(),mod); (lockKeys||[]).forEach(k=>lock[k]=true); paintLocks(); applyL(L2); };
  const autoBtn=()=>fixBtn('ให้โปรแกรมปรับหาค่าที่ 🔓 ใหม่ทั้งหมดจนผ่านทุกข้อ',()=>{ autoDesign({}); });

  // 1) spacing
  if(bolts.length>1){
    const s=minPairSpacing(bolts), pass=s>=g.smin-1e-6; let fx='';
    if(!pass){
      if(canGrid){ const sNew=r05u(g.smin), mod={}; if(L.nx>1&&L.sx<g.smin-1e-6) mod.sx=sNew; if(L.ny>1&&L.sy<g.smin-1e-6) mod.sy=sNew;
        fx+=fixBtn(`เพิ่มระยะห่าง ${Object.keys(mod).map(k=>SHORT[k]).join(', ')} เป็น ${f1(sNew)} cm`,relayout(mod,Object.keys(mod))); }
      fx+=autoBtn();
    }
    row(`ระยะห่างน้อยสุด s = ${f1(s)} cm ${pass?'≥':'&lt;'} s<sub>min</sub> = ${g.sTxt} = ${g.smin/da} × ${da} = ${f1(g.smin)} cm`,pass,'ACI 17.9.2',fx);
  }
  // 2) concrete edges, each side
  const c=edgeDists(bolts,W,H), cm=Math.min(c.L,c.R,c.T,c.B);
  SIDES.forEach(sd=>{
    const pass=c[sd]>=g.cmin-1e-6; let fx='';
    if(!pass){
      const need=r05u((sd==='L'||sd==='B'?-1:1)*0+((sd==='L')?-(Math.min(...bolts.map(b=>b.x))-pc.x):(sd==='R')?(Math.max(...bolts.map(b=>b.x))-pc.x):(sd==='B')?-(Math.min(...bolts.map(b=>b.y))-pc.y):(Math.max(...bolts.map(b=>b.y))-pc.y))+g.cmin);
      fx+=fixBtn(`ขยายขอบคอนกรีตด้าน${SIDE_TH[sd]} d<sub>${sd}</sub> เป็น ${f1(need)} cm (จากศูนย์แผ่น)`,()=>{ $('ly_d'+sd).value=need; if(custom) applyEdgesKeep(); else applyL(readL(),{plate:false}); });
      if(canGrid){
        const axis=(sd==='L'||sd==='R')?'x':'y', n=axis==='x'?L.nx:L.ny, u=edgesFromPanel();
        const r=axis==='x'?spacingRange(n,u.L,u.R,L.ox,g,999):spacingRange(n,u.B,u.T,L.oy,g,999);
        if(n>1&&r.ok) fx+=fixBtn(`ลดระยะห่าง s<sub>${axis}</sub> เป็น ${f1(r.hi)} cm ให้ห่างขอบได้ ≥ ${f1(g.cmin)} cm`,relayout({['s'+axis]:r.hi},['s'+axis]));
        const o=axis==='x'?L.ox:L.oy, room=(sd==='L'||sd==='B')?1:-1, shift=r05u(g.cmin-c[sd]);
        const opp=sd==='L'?'R':sd==='R'?'L':sd==='T'?'B':'T';
        if(c[opp]-shift>=g.cmin-1e-6) fx+=fixBtn(`เลื่อนกลุ่ม Anchor ออกจากขอบ${SIDE_TH[sd]} ${f1(shift)} cm (o<sub>${axis}</sub> = ${f1(o+room*shift)} cm)`,relayout({['o'+axis]:o+room*shift},['o'+axis]));
      }
      const smaller=Object.keys(ANCHOR_SIZES).filter(k=>ANCHOR_SIZES[k].da<da&&minGeom(atype,ANCHOR_SIZES[k].da).cmin<=cm+1e-6).pop();
      if(smaller) fx+=fixBtn(`ใช้ขนาดเล็กลงเป็น ${smaller} (c<sub>min</sub> = ${f1(minGeom(atype,ANCHOR_SIZES[smaller].da).cmin)} cm) แล้วตรวจกำลังใหม่`,()=>{ lock.size=true; paintLocks(); $('anchorSize').value=smaller; applySizePreset(); });
    }
    row(`ขอบ${SIDE_TH[sd]} c<sub>a,${sd}</sub> = ${f1(c[sd])} cm ${pass?'≥':'&lt;'} c<sub>min</sub> = ${g.cTxt} = ${f1(g.cmin)} cm`,pass,'ACI 17.9.2',fx);
  });
  // 3) embedment limits
  const [,hHi]=hefLimits(atype,da,ha,0);
  { const pass=hef<=hHi+1e-6; let fx='';
    if(!pass){ const hN=r05d(hHi), haN=atype==='Castin'?r05u(hef+5):r05u(1.5*hef);
      fx+=fixBtn(`ลด h<sub>ef</sub> เป็น ${f1(hN)} cm`,()=>{ lock.hef=true; paintLocks(); $('hef').value=hN.toFixed(1); });
      fx+=fixBtn(`เพิ่มความหนาคอนกรีต h<sub>a</sub> เป็น ${f1(haN)} cm`,()=>{ $('ha').value=haN; }); }
    if(atype==='Castin') row(`h<sub>ef</sub> = ${f1(hef)} cm ${pass?'≤':'&gt;'} h<sub>a</sub> − 5 = ${f1(ha)} − 5 = ${f1(hHi)} cm`,pass,'ระยะหุ้มใต้หัว Anchor',fx);
    else if(atype==='Mechanical') row(`h<sub>ef</sub> = ${f1(hef)} cm ${pass?'≤':'&gt;'} h<sub>a</sub>/1.5 = ${f1(ha)}/1.5 = ${f1(hHi)} cm`,pass,'ACI 17.9.4',fx);
    else row(`h<sub>ef</sub> = ${f1(hef)} cm ${pass?'≤':'&gt;'} min(20d<sub>a</sub>, h<sub>a</sub>/1.5) = min(${f1(20*da)}, ${f1(ha/1.5)}) = ${f1(hHi)} cm`,pass,'ACI 17.6.5.2, 17.9.4',fx);
    if(atype==='Adhesive'){ const p2=hef>=4*da-1e-6; row(`h<sub>ef</sub> = ${f1(hef)} cm ${p2?'≥':'&lt;'} 4d<sub>a</sub> = 4 × ${da} = ${f1(4*da)} cm`,p2,'ACI 17.6.5.2',p2?'':fixBtn(`เพิ่ม h<sub>ef</sub> เป็น ${f1(r05u(4*da))} cm`,()=>{ lock.hef=true; paintLocks(); $('hef').value=r05u(4*da).toFixed(1); })); }
  }
  // 4) plate
  const pB=parseFloat($('p3B').value), pN=parseFloat($('p3N').value);
  if(pB>0&&pN>0){
    const xs=bolts.map(b=>b.x-pc.x), ys=bolts.map(b=>b.y-pc.y);
    const eX=Math.min(pB/2+Math.min(...xs), pB/2-Math.max(...xs)), eY=Math.min(pN/2+Math.min(...ys), pN/2-Math.max(...ys)), e=Math.min(eX,eY), em=plateEdgeMin(da), pass=e>=em-1e-6;
    row(`ระยะ Anchor ถึงขอบแผ่น e = min(${f1(eX)}, ${f1(eY)}) = ${f1(e)} cm ${pass?'≥':'&lt;'} max(1.5d<sub>a</sub>, 2.5) = max(${f1(1.5*da)}, 2.5) = ${f1(em)} cm`,pass,'AISC J3.4 (แนะนำ)',
      pass?'':fixBtn(window.ANCHOR3D_MEMBER?`ขยายแผ่นสมมาตรรอบ Member ให้ครอบ Bolt ทุกดอก (e ≥ ${f1(em)} cm)`:`จัดแผ่นให้อยู่กึ่งกลางกลุ่ม Bolt และครอบทุกดอก (e = ${f1(em)} cm)`,()=>{ fitPlate(true); })+
      (canGrid&&!window.ANCHOR3D_MEMBER?fixBtn(`ขยายแผ่นให้ e = ${f1(em)} cm → ${f1((L.nx-1)*L.sx+2*em+2*Math.abs(L.ox||0))} × ${f1((L.ny-1)*L.sy+2*em+2*Math.abs(L.oy||0))} cm`,()=>{ lock.pe=true; paintLocks(); applyL(Object.assign(readL(),{pe:em})); }):'')+autoBtn());
    const fit=pB<=W+1e-6&&pN<=H+1e-6;
    if(!fit) row(`แผ่นเหล็ก ${f1(pB)} × ${f1(pN)} cm ใหญ่กว่าคอนกรีตรองรับ ${f1(W)} × ${f1(H)} cm`,false,'ตรวจสอบขนาด',
      fixBtn(`ขยายขอบคอนกรีตให้ครอบแผ่น + 5 cm ทุกด้าน`,()=>{ const d=edgesFromPanel(); const need={L:pB/2+5,R:pB/2+5,T:pN/2+5,B:pN/2+5}; SIDES.forEach(s=>{ if(d[s]<need[s]) $('ly_d'+s).value=need[s]; }); if(custom) applyEdgesKeep(); else applyL(readL(),{plate:false}); }));
  }
  // 5) strength, every load case, with details of what fails
  all=all||window.lastAll||(typeof lastAll!=='undefined'?lastAll:null);
  if(all&&all.list&&all.list.length){
    const gv=all.list[all.governIdx];
    const detail=all.list.filter(x=>!x.ok).map(x=>{ const r=x.res;
      const mN=r.tensionModes.find(m=>m.val===r.phiNn), mV=r.shearModes.find(m=>m.val===r.phiVn);
      return `<div class="ly-sub">• ${x.lc.name}: N<sub>ua</sub> ${Math.round(r.inputs.Nua).toLocaleString()} / φN<sub>n</sub> ${Math.round(r.phiNn).toLocaleString()} kg = ${r.ratioN.toFixed(3)} (${mN?mN.label+' '+mN.ref:'-'}) · V<sub>ua</sub> ${Math.round(r.inputs.Vua).toLocaleString()} / φV<sub>n</sub> ${Math.round(r.phiVn).toLocaleString()} kg = ${r.ratioV.toFixed(3)} (${mV?mV.label+' '+mV.ref:'-'}) · ${r.ratioN>0.2&&r.ratioV>0.2?`N+V = ${r.ratioSum.toFixed(3)} &gt; 1.2`:'อัตราส่วน &gt; 1.0'}</div>`; }).join('');
    let fx='';
    if(!all.allOk){
      const sug=suggestStrength(atype,ha,bolts,W,H);
      sug.forEach(s=>{ fx+=fixBtn(s.text,s.apply); });
      fx+=autoBtn();
    }
    row(`กำลัง ACI 17 ทุก Load Case: DCR สูงสุด = ${gv.dcr.toFixed(3)} ${all.allOk?'≤ 1.0':'&gt; 1.0'} (กรณีวิกฤต ${gv.lc.name})${detail}`,all.allOk,'ACI 17.5, 17.8',fx);
  }
  const head=`<b>${nFail?`❌ ไม่ผ่าน ${nFail} รายการ — ดูข้อเสนอแก้ไขด้านล่าง`:'✅ ผ่านทุกข้อ'}</b> — ${size} · ${bolts.length} ดอก${gi?` (${gi.nx}×${gi.ny})`:' (ผังกำหนดเอง)'} · h<sub>ef</sub> ${f1(hef)} cm · คอนกรีต ${f1(W)} × ${f1(H)} × ${f1(ha)} cm`;
  // v2.4.1 ปุ่มดู/ปิดรายงานเต็ม — ค่าเริ่มต้นแสดงเฉพาะข้อที่ไม่ผ่าน (ย่อ) และย่อกลับเองหลังปรับค่าอัตโนมัติ/นำไปใช้
  const nAll=rows.length, nOk=nAll-nFail;
  const tog=`<button type="button" class="ly-rep${repFull?' on':''}" data-rep="1" title="${repFull?'ย่อรายงาน: แสดงเฉพาะข้อที่ไม่ผ่าน':'ดูรายงานผลตรวจเต็มทุกข้อ พร้อมสมการและอ้างอิง ACI'}">${repFull?'🔼 ย่อรายงาน':`📋 ดูรายงานเต็ม (${nAll} ข้อ)`}</button>`;
  const body=repFull?rows.map(r=>r.html).join(''):rows.filter(r=>!r.pass).map(r=>r.html).join('')+(nOk?`<div class="ly-okline">✅ ผ่าน ${nOk} ข้อ <span class="hint">(ซ่อนไว้ — กด 📋 ดูรายงานเต็ม)</span></div>`:'');
  box.innerHTML=`<div class="ly-head">${head}${tog}</div>`+body+(lastMsg?`<div class="ly-msg">${lastMsg}</div>`:'');
  box.className='sp-log '+(nFail?'ng':'ok')+(repFull?' rep-full':' rep-short');
  box.dataset.fail=nFail; box.dataset.pass=nOk; box.dataset.total=nAll;
}
// ข้อเสนอด้านกำลัง: ปรับค่าเดียวโดยคงค่าอื่น (ทดลองคำนวณจริงแล้วคืนค่า)
function suggestStrength(atype,ha,bolts,W,H){
  const out=[], snap=snapshot(), sizes=Object.keys(ANCHOR_SIZES), cur=snap.size, da0=ANCHOR_SIZES[cur].da, h0=parseFloat(snap.hef)||0;
  const step=parseFloat(($('adStep')||{}).value)||1;
  busy=true;
  try{
    // ก) เพิ่ม h_ef
    const [,hi]=hefLimits(atype,da0,ha,0);
    for(let h=Math.ceil((h0+0.01)/step)*step; h<=hi+1e-9; h+=step){ $('hef').value=h.toFixed(1); const a=calculateAll(); if(a&&a.allOk){ const hv=h; out.push({text:`เพิ่ม h<sub>ef</sub> เป็น ${f1(hv)} cm (คงขนาด ${cur})`,apply:()=>{ lock.hef=true; paintLocks(); $('hef').value=hv.toFixed(1); }}); break; } }
    $('hef').value=snap.hef;
    // ข) เพิ่มขนาด
    for(const sz of sizes.slice(sizes.indexOf(cur)+1)){ const d=ANCHOR_SIZES[sz].da; $('anchorSize').value=sz; applySizePreset();
      if(!geomOk(bolts,W,H,atype,d,h0,ha)) continue; const a=calculateAll(); if(a&&a.allOk){ out.push({text:`เปลี่ยนขนาดเป็น ${sz} (คง h<sub>ef</sub> ${f1(h0)} cm)`,apply:()=>{ lock.size=true; paintLocks(); $('anchorSize').value=sz; applySizePreset(); }}); break; } }
    // ค) เพิ่มความหนาคอนกรีต เมื่อ h_ef ถูกจำกัดด้วย h_a
    if(!out.length && hi<h0+3*step){ const haN=r05u(atype==='Castin'?h0+5+3*step:1.5*(h0+3*step)); out.push({text:`เพิ่มความหนาคอนกรีต h<sub>a</sub> เป็น ${f1(haN)} cm เพื่อให้ฝังลึกได้มากขึ้น`,apply:()=>{ $('ha').value=haN; }}); }
  } finally { restore(snap); busy=false; }
  return out;
}
const origTB=window.renderTitleBlock;
window.renderTitleBlock=function(){ const r=origTB?origTB.apply(this,arguments):undefined; if(!busy){ try{ refresh(); }catch(e){ console.error(e); } } return r; };

/* ============================ 2D + 3D side by side ============================ */
let dualViewer=null, dualOn=true, dualMode='both';
/* v2.4: เลือกโหมดแสดง 2D / 3D / 2D+3D / ซ่อน — ปุ่มแบบเดียวกับหน้าวิเคราะห์ Support (viewbar) */
/* v2.5.1: รวมการ์ด "ผังตำแหน่ง Bolt / รูปตัด" เข้ามาเป็นหน้าแสดงเดียว — เลือก ผัง 2D / รูปตัด X-X / รูปตัด Y-Y / 3D / 2D+3D */
/* v2.8: เลือกชั้นการแสดง (ใช้ร่วม 2D + 3D) และมุมมอง 3D เริ่มต้น = ตรงผัง 2D */
const DUAL_LAYERS=[['dims','📏 ระยะ / ขนาด','ขนาดคอนกรีต กว้าง × ยาว, ca1L ca1R ca2T ca2B, h_a, h_ef — แสดง/ซ่อนทั้งผัง 2D และภาพ 3D'],['forces','➡️ แรง N / V','ลูกศรแรงในภาพ 3D (ทิศเดียวกับผัง 2D)'],['xray','🧊 คอนกรีตโปร่งใส','มองทะลุคอนกรีตเห็น Anchor และกรวยแตกหัก'],['cone','🔺 กรวยแตกหัก','กรวยแตกหัก 1.5 h_ef'],['labels','🔢 เลข Anchor · แกน','เลขดอก Anchor และเส้นแกน X-X / Y-Y']];
let dualV='plan';
function paintDual(){ const sh=dualViewer?dualViewer.show:{};
  document.querySelectorAll('#dualCard [data-dl]').forEach(b=>b.classList.toggle('active',b.dataset.dl==='dims'?(typeof showDims==='undefined'||!!showDims):!!sh[b.dataset.dl]));
  document.querySelectorAll('#dualCard [data-dv]').forEach(b=>b.classList.toggle('active',b.dataset.dv===dualV)); }
function setDualView(v){ dualV=v||'plan'; try{ localStorage.setItem('anchorDualView',dualV); }catch(e){} if(dualViewer) dualViewer.setView(dualV); paintDual(); }
function dualLayer(k){
  if(k==='dims'){ const on=typeof showDims==='undefined'||!!showDims; if(dualViewer&&!!dualViewer.show.dims===on) dualViewer.toggle('dims');
    if(typeof toggleDims==='function') toggleDims(); else if(dualViewer) dualViewer.toggle('dims'); }
  else if(dualViewer) dualViewer.toggle(k);
  try{ localStorage.setItem('anchorDualLayers',JSON.stringify(Object.assign(dualViewer?dualViewer.show:{},{dims:typeof showDims==='undefined'||!!showDims}))); }catch(e){}
  paintDual(); }
const DUAL_MODES=[['2d','📐 ผังแปลน 2D'],['secX','✂️ รูปตัด X-X'],['secY','✂️ รูปตัด Y-Y'],['3d','🧊 ภาพ 3D'],['both','📐+🧊 2D + 3D'],['off','✕ ซ่อน']];
const DUAL_CAP={plan:'ผังแปลน (Plan View) · X → ขวา, Y ↑ ขึ้น · N ⊙ พุ่งออกจากหน้าคอนกรีต',sectionX:'รูปตัด X-X — ตัดตามแนวแกน X (ตรงกับเส้นตัด X-X ในผังแปลน)',sectionY:'รูปตัด Y-Y — ตัดตามแนวแกน Y (ตรงกับเส้นตัด Y-Y ในผังแปลน)'};
function dualView(){ return dualMode==='secX'?'sectionX':dualMode==='secY'?'sectionY':'plan'; }
function setDualMode(m){
  if(!DUAL_MODES.some(x=>x[0]===m)) m='both'; dualMode=m; dualOn=m!=='off';
  const g=$('dualGrid'); if(!g) return;
  const two=m==='2d'||m==='secX'||m==='secY';
  g.style.display=dualOn?'':'none'; g.classList.toggle('one',two||m==='3d');
  $('dualP2').hidden=m==='3d'; $('dualP3').hidden=two;
  const cap=document.querySelector('#dualP2 .dual-cap'); if(cap) cap.textContent=DUAL_CAP[dualView()];
  document.querySelectorAll('#dualCard .dual-mode').forEach(b=>b.classList.toggle('active',b.dataset.dm===m));
  try{ localStorage.setItem('anchorDualMode',m); }catch(e){}
  if(dualOn&&typeof update==='function') update();
  if(dualOn&&m!=='2d'&&dualViewer) setTimeout(()=>dualViewer.redraw(),20);
}
function injectDual(){
  const mc=$('anchorModeCard'); if(!mc||$('dualCard')) return;
  const c=document.createElement('div'); c.className='card'; c.id='dualCard';
  c.innerHTML=`<h2>🖼️ ผังแปลน 2D / รูปตัด / ภาพ 3D <span class="hint" style="margin-left:8px">แกน X-Y · ทิศแรง · ระยะขอบ ตรงกันทั้งสองภาพ</span></h2>
   <div class="viewbar dual-bar">${DUAL_MODES.map(([k,t])=>`<button type="button" class="viewbtn dual-mode" data-dm="${k}">${t}</button>`).join('')}</div>
   <div class="dual-grid" id="dualGrid">
     <div class="dual-pane" id="dualP2"><div class="dual-cap">ผังแปลน (Plan View) · X → ขวา, Y ↑ ขึ้น · N ⊙ พุ่งออกจากหน้าคอนกรีต</div><svg id="dualPlan" viewBox="0 0 500 500"></svg></div>
     <div class="dual-pane" id="dualP3"><canvas id="dualCanvas"></canvas>
        <div class="sp-3dbar dual-3dbar"><button type="button" class="viewbtn" data-dv="plan" title="มองตั้งฉากหน้าคอนกรีต = ผัง 2D">📐 ตรงผัง 2D</button><button type="button" class="viewbtn" data-dv="iso">ไอโซเมตริก</button><button type="button" class="viewbtn" data-dv="top">ด้านบน</button><button type="button" class="viewbtn" data-dv="side">ด้านข้าง</button>
        <span class="dual-sep">หน้าคอนกรีต:</span><button type="button" class="viewbtn" data-mount="wall">🧱 ตั้ง</button><button type="button" class="viewbtn" data-mount="floor">⬛ นอน</button><button type="button" class="viewbtn" data-mount="ceil">⬜ ท้อง</button>
        <span class="hint">ลากหมุน · ล้อ/2 นิ้วซูม · ดับเบิลคลิกรีเซ็ต</span></div>
        <div class="sp-3dbar dual-layers"><span class="dual-sep">แสดง:</span>${DUAL_LAYERS.map(([k,t,tip])=>`<button type="button" class="viewbtn dual-lay" data-dl="${k}" data-tip="${t}|${tip}">${t}</button>`).join('')}</div></div>
   </div>`;
  mc.after(c);
  dualViewer=Anchor3D.create($('dualCanvas'));
  c.addEventListener('click',e=>{
    const m=e.target.closest('[data-dm]'); if(m){ setDualMode(m.dataset.dm); return; }
    const mt=e.target.closest('[data-mount]'); if(mt&&window.AnchorExt&&AnchorExt.setMount){ AnchorExt.setMount(mt.dataset.mount); return; }
    const v=e.target.closest('[data-dv]'); if(v){ setDualView(v.dataset.dv); return; }
    const l=e.target.closest('[data-dl]'); if(l){ dualLayer(l.dataset.dl); return; }
  });
  window.addEventListener('resize',()=>{ if(dualOn&&dualViewer) dualViewer.redraw(); });
  /* v2.15.0 เปิดหน้า Anchor มาแสดงภาพ 3D (มุมไอโซเมตริก) ก่อนเสมอ — กดเปลี่ยนเป็นผัง 2D / รูปตัด / 2D+3D ได้ตามเดิม */
  let m0='3d'; try{ dualV='iso';
    const L=JSON.parse(localStorage.getItem('anchorDualLayers')||'null'); if(L&&dualViewer) Object.keys(L).forEach(k=>{ if(k!=='dims'&&k in dualViewer.show&&!!dualViewer.show[k]!==!!L[k]) dualViewer.toggle(k); }); }catch(e){}
  setDualMode(m0); if(dualViewer) dualViewer.setView(dualV); paintDual();
}
const prevRender=window.renderDiagram;
window.renderDiagram=function(res){
  const r=prevRender(res);
  if(dualOn && !busy && $('dualPlan')){
    try{
      const want=dualView(); $('dualPlan').dataset.view=want;
      if(typeof currentView!=='undefined' && currentView!==want){ const cv=currentView; currentView=want; prevRender(res); copyPlan(); currentView=cv; prevRender(res); }
      else copyPlan();
      if(dualViewer && window.AnchorExt && AnchorExt.scene3D) dualViewer.setScene(res?AnchorExt.scene3D(res):null);
      document.querySelectorAll('#dualCard [data-mount]').forEach(b=>b.classList.toggle('active',b.dataset.mount===(window.ANCHOR3D_MOUNT==='floor'||window.ANCHOR3D_MOUNT==='ceil'?window.ANCHOR3D_MOUNT:'wall')));
      if(dualViewer){ const dOn=typeof showDims==='undefined'||!!showDims; if(!!dualViewer.show.dims!==dOn) dualViewer.toggle('dims');
        const mt=window.ANCHOR3D_MOUNT==='floor'?'floor':'wall'; if(dualV==='plan'&&dualViewer.mount!==dualViewer.__m){ dualViewer.__m=dualViewer.mount; dualViewer.setView('plan'); } paintDual(); }
    }catch(e){ console.error(e); }
  }
  return r;
};
function copyPlan(){ const d=$('diagram'), t=$('dualPlan'); if(!d||!t) return; t.setAttribute('viewBox',(d.__pzBase!=null?d.__pzBase:d.getAttribute('viewBox'))||'0 0 500 500'); let h=d.innerHTML; const ids=new Set(); h.replace(/\sid="([^"]+)"/g,(m,i)=>{ ids.add(i); return m; });
  // id ของ marker/gradient ต้องไม่ซ้ำกับผังหลัก (ผังหลักอาจถูกซ่อนในมุมมองลำดับขั้นตอน → ลูกศรหาย)
  if(ids.size){ h=h.replace(/\sid="([^"]+)"/g,(m,i)=>` id="dp_${i}"`).replace(/url\(#([^)]+)\)/g,(m,i)=>ids.has(i)?`url(#dp_${i})`:m).replace(/href="#([^"]+)"/g,(m,i)=>ids.has(i)?`href="#dp_${i}"`:m); }
  t.innerHTML=h; }

/* ============================ automatic design ============================ */
const PATTERNS=[[1,1],[2,1],[1,2],[2,2],[3,2],[2,3],[3,3],[4,2],[2,4],[4,3],[3,4],[4,4]];
function autoDesign(opt){
  opt=opt||{}; if(busy) return null; busy=true; clearTimeout(timer);
  const t0=Date.now(), cur=readL(), atype=$('anchorType').value, ha=parseFloat($('ha').value)||0;
  const allSizes=Object.keys(ANCHOR_SIZES);
  let i0=0,i1=allSizes.length-1; if($('adMin')&&$('adMax')){ const a=allSizes.indexOf($('adMin').value), b=allSizes.indexOf($('adMax').value); i0=Math.min(a,b); i1=Math.max(a,b); }
  const sizes=lock.size?[cur.size]:allSizes.slice(i0,i1+1);
  const step=parseFloat(($('adStep')||{}).value)||1, hmin=parseFloat(($('adHmin')||{}).value)||6, nmin=parseInt(($('adNmin')||{}).value)||4;
  const keepBolts=custom||(lock.nx&&lock.ny&&lock.sx&&lock.sy&&lock.ox&&lock.oy);
  const ue=lockedEdges();
  const saved=snapshot();
  let pats;
  if(keepBolts) pats=[null];
  else if(lock.nx&&lock.ny) pats=[[cur.nx,cur.ny]];
  else if(lock.nx) pats=[1,2,3,4].map(n=>[cur.nx,n]).filter(p=>p[0]*p[1]>=Math.min(nmin,cur.nx*4));
  else if(lock.ny) pats=[1,2,3,4].map(n=>[n,cur.ny]).filter(p=>p[0]*p[1]>=Math.min(nmin,cur.ny*4));
  else pats=PATTERNS.filter(p=>p[0]*p[1]>=nmin);
  let best=null, bestFail=null, evals=0; const why=new Set();
  const collect=!!opt.collect, perKey=new Map();   // v2.5.4: เก็บแบบที่ผ่านดีที่สุดของแต่ละผัง (หรือแต่ละขนาดเมื่อคงผังเดิม) สำหรับชุดทางเลือก
  const nB=getB().length, W0=parseFloat(saved.W)||0, H0=parseFloat(saved.H)||0, keptB=getB();
  try{
  for(const pat of pats){
    const n=pat?pat[0]*pat[1]:nB;
    for(const sz of sizes){
      const da=ANCHOR_SIZES[sz].da, g=minGeom(atype,da);
      let lo,hi; if(lock.hef){ lo=hi=cur.hef; } else { [lo,hi]=hefLimits(atype,da,ha,hmin); lo=Math.ceil(lo/step-1e-9)*step; }
      if(hi<lo-1e-9){ why.add(`${sz}: h<sub>a</sub> = ${f1(ha)} cm บางเกินสำหรับ h<sub>ef</sub> ≥ ${f1(lo)} cm`); continue; }
      if(!pat && !geomOk(keptB,W0,H0,atype,da,Math.min(Math.max(lo,0),hi),ha) && !lock.size){
        const cc=edgeDists(keptB,W0,H0); if(Math.min(cc.L,cc.R,cc.T,cc.B)<g.cmin-1e-6||(nB>1&&minPairSpacing(keptB)<g.smin-1e-6)){ why.add(`${sz}: ผังเดิมไม่ผ่านระยะห่าง/ระยะขอบต่ำสุด`); continue; } }
      const pe=lock.pe?cur.pe:plateEdgeMin(da);
      for(let h=lo; h<=hi+1e-9; h+=step){
        const cost=n*da*h, pk=pat?pat[0]+'x'+pat[1]:sz, ref=collect?perKey.get(pk):best; if(ref&&cost>ref.cost+1e-9) break;
        let strat=['keep'];
        if(pat){
          const fd=farDist(h), dd={L:isFinite(ue.L)?ue.L:Infinity,R:isFinite(ue.R)?ue.R:Infinity,T:isFinite(ue.T)?ue.T:Infinity,B:isFinite(ue.B)?ue.B:Infinity};
          let rx=spacingRange(pat[0],dd.L,dd.R,cur.ox,g,Math.max(r05u(g.smin),r05d(3*h))), ry=spacingRange(pat[1],dd.B,dd.T,cur.oy,g,Math.max(r05u(g.smin),r05d(3*h)));
          if(lock.sx&&pat[0]>1) rx={ok:true,lo:cur.sx,hi:cur.sx}; if(lock.sy&&pat[1]>1) ry={ok:true,lo:cur.sy,hi:cur.sy};
          if(!rx.ok||!ry.ok){ why.add(`${pat[0]}×${pat[1]} ${sz}: ขอบคอนกรีตแคบเกินสำหรับ s<sub>min</sub> ${f1(g.smin)} / c<sub>min</sub> ${f1(g.cmin)} cm`); break; }
          const pick=(r,nn,k)=>{ if(nn<=1) return 0; const v=k==='max'?r.hi:k==='min'?r.lo:r05d(k*h); return Math.min(r.hi,Math.max(r.lo,v)); };
          strat=[...new Set(['min',1.5,2,3,'max'].map(k=>pick(rx,pat[0],k)+'|'+pick(ry,pat[1],k)))];
          void fd;
        }
        let foundHere=false, hopeless=true;   // v2.5.3: ตัดการค้นหาเมื่อโหมดที่ไม่ขึ้นกับ hef (เหล็ก · Breakout เฉือนเมื่อ hef ≥ 8da) ไม่ผ่านทุกระยะห่าง → hef ที่ลึกขึ้นไม่ช่วย
        for(const st of strat){
          const L=Object.assign({},cur,{size:sz,hef:+h.toFixed(1),pe});
          if(pat){ const [a,b]=st.split('|').map(Number); Object.assign(L,{nx:pat[0],ny:pat[1],sx:a,sy:b}); }
          applyL(L,{keepBolts:!pat,plate:false,edges:ue}); evals++;
          const all=calculateAll(); if(!all) continue;
          const B=getB(), Wc=parseFloat($('panelW').value), Hc=parseFloat($('panelH').value);
          const gok=geomOk(B,Wc,Hc,atype,da,h,ha);
          const dcr=Math.max(...all.list.map(x=>x.dcr)), area=pat?((L.nx-1)*L.sx+2*pe+2*Math.abs(L.ox||0))*((L.ny-1)*L.sy+2*pe+2*Math.abs(L.oy||0)):0;
          if(all.allOk&&gok){ foundHere=true;
            if(collect){ const pb=perKey.get(pk); if(!pb||cost<pb.cost-1e-9||(Math.abs(cost-pb.cost)<1e-9&&(area<pb.area-1e-9||(Math.abs(area-pb.area)<1e-9&&dcr<pb.dcr))))
              perKey.set(pk,{L,cost,dcr,area,gov:all.list[all.governIdx].lc.name,n,key:pk}); }
            if(!best||cost<best.cost-1e-9||(Math.abs(cost-best.cost)<1e-9&&(area<best.area-1e-9||(Math.abs(area-best.area)<1e-9&&dcr<best.dcr))))
              best={L,cost,dcr,area,gov:all.list[all.governIdx].lc.name,n}; }
          else if(!bestFail||dcr<bestFail.dcr) bestFail={L,dcr,n};
          if(!(all.allOk&&gok)){ const fixedNG=all.list.some(x=>{ const T=x.res.tensionModes, V=x.res.shearModes, sT=T[0].val, sV=V[0].val, bV=V[1].val;
              return (sT>0&&x.lc.Nua>sT)||(sV>0&&x.lc.Vua>sV)||(h>=8*da-1e-9&&bV>0&&x.lc.Vua>bV); });
            if(!fixedNG) hopeless=false; } else hopeless=false;
        }
        if(foundHere) break;
        if(hopeless&&!lock.hef){ why.add(`${pat?pat[0]+'×'+pat[1]+' ':''}${sz}: เหล็ก Anchor หรือ Breakout เฉือน ไม่ผ่าน — เพิ่ม h<sub>ef</sub> ไม่ช่วย`); break; }
      }
    }
  }
  } catch(e){ console.error(e); }
  if(collect){ restore(saved); busy=false; update();
    return {best:best&&Object.assign({key:best.L?(best.L.nx&&!keepBolts?best.L.nx+'x'+best.L.ny:best.L.size):''},best),cands:[...perKey.values()],evals,ms:Date.now()-t0,why:[...why],keepBolts,ue}; }
  let msg;
  if(best){
    restore(saved);
    applyL(best.L,{keepBolts:keepBolts,plate:!keepBolts,edges:ue});
    const pf=keepBolts?fitPlate():null;
    const L=best.L, B=(L.nx-1)*L.sx+2*L.pe+2*Math.abs(L.ox||0), N=(L.ny-1)*L.sy+2*L.pe+2*Math.abs(L.oy||0);
    const chg=KEYS.filter(k=>!lock[k]).map(k=>SHORT[k]).join(', ');
    msg=`⚙️ <b>ผลปรับอัตโนมัติ:</b> ${L.size} × ${best.n} ดอก${keepBolts?' (คงผังเดิม)':` (${L.nx}×${L.ny}, s<sub>x</sub> ${f1(L.sx)}, s<sub>y</sub> ${f1(L.sy)} cm)`}, h<sub>ef</sub> ${f1(L.hef)} cm`+
      (keepBolts?'':`, แผ่นเหล็ก ${f1(B)} × ${f1(N)} × ${L.pt} cm (e = ${f1(L.pe)} cm)`)+
      ` — DCR สูงสุด ${best.dcr.toFixed(3)} (${best.gov}) ผ่านทุก Load Case และระยะต่ำสุดทุกด้าน · เกณฑ์ประหยัด: n × d<sub>a</sub> × h<sub>ef</sub> = ${best.cost.toFixed(1)} cm² ต่ำสุด แล้วแผ่นเล็กสุด · ทดลอง ${evals} แบบ ใน ${Date.now()-t0} ms`+
      (pf?`<br>🛠️ ${pf}`:'')+
      (chg?`<br><span class="hint">ค่าที่โปรแกรมกำหนด (🔓): ${chg} · ค่าที่ 🔒 คงตามที่ป้อน</span>`:'')+
      `<br><span class="hint">🔒 คอนกรีตคงตามที่ป้อน: ${f1(parseFloat($('panelW').value))} × ${f1(parseFloat($('panelH').value))} cm · h<sub>a</sub> ${f1(parseFloat($('ha').value))} cm · ระยะขอบทุกด้านไม่เปลี่ยน</span>`;
  } else {
    restore(saved);
    msg=`❌ <b>ไม่พบชุดค่าที่ผ่านทุกข้อ</b> ภายใต้ค่าที่ 🔒 ไว้ (ทดลอง ${evals} แบบ) — คงค่าเดิมไว้`+
      (bestFail?`<br>ใกล้ที่สุด: ${bestFail.L.size} × ${bestFail.n} ดอก h<sub>ef</sub> ${f1(bestFail.L.hef)} cm DCR ${bestFail.dcr.toFixed(3)}`:'')+
      (why.size?`<br><span class="hint">${[...why].slice(0,4).join(' · ')}</span>`:'')+
      `<br>แนะนำ: ปลดล็อกค่าเพิ่ม, ขยายขอบคอนกรีต/ความหนา h<sub>a</sub>, เพิ่มขนาดสูงสุดที่พิจารณา หรือลดจำนวนขั้นต่ำ`;
  }
  lastMsg=msg; repFull=false;
  const ad=$('adResult'); if(ad){ ad.style.display=''; ad.innerHTML=msg; ad.className='sp-log '+(best?'ok':'ng'); }
  busy=false;
  update();
  if(opt.show3d && typeof setView==='function') setView('3d');
  return best?{size:best.L.size,hef:best.L.hef,nx:best.L.nx,ny:best.L.ny,sx:best.L.sx,sy:best.L.sy,pe:best.L.pe,n:best.n,dcr:best.dcr,evals}:{fail:true,evals,near:bestFail&&bestFail.dcr};
}

/* ==================== v2.5.4 แผ่นเหล็กต้องครอบ Bolt ทุกดอก ==================== */
// ขยายแผ่นให้ระยะ Bolt ถึงขอบแผ่น ≥ max(1.5da, 2.5) cm — มี Member จาก Support: ขยายสมมาตรรอบศูนย์แผ่นเดิม (Member อยู่กลางแผ่น)
// ไม่มี Member: ย้ายศูนย์แผ่นไปกึ่งกลางกลุ่ม Bolt แล้วกำหนด B × N พอดี · คืนข้อความ หรือ null ถ้าไม่ต้องแก้
function plateEdgeNow(){
  const b=getB(), pB=parseFloat($('p3B').value), pN=parseFloat($('p3N').value), pc=PC(); if(!b.length||!(pB>0)||!(pN>0)) return null;
  const xs=b.map(q=>q.x-pc.x), ys=b.map(q=>q.y-pc.y);
  return Math.min(pB/2+Math.min(...xs), pB/2-Math.max(...xs), pN/2+Math.min(...ys), pN/2-Math.max(...ys));
}
function fitPlate(force){
  const b=getB(), z=ANCHOR_SIZES[$('anchorSize').value]; if(!b.length||!z) return null;
  const em=plateEdgeMin(z.da), e=plateEdgeNow();
  if(!force && e!=null && e>=em-1e-6) return null;
  const pB0=parseFloat($('p3B').value)||0, pN0=parseFloat($('p3N').value)||0;
  let pc=Object.assign({},PC()), B, N, how;
  if(window.ANCHOR3D_MEMBER){
    B=r05u(2*Math.max(...b.map(q=>Math.abs(q.x-pc.x)))+2*em); N=r05u(2*Math.max(...b.map(q=>Math.abs(q.y-pc.y)))+2*em);
    B=Math.max(B,pB0); N=Math.max(N,pN0); how='ขยายแผ่นสมมาตรรอบ Member';
  } else {
    const xs=b.map(q=>q.x), ys=b.map(q=>q.y);
    pc={x:+((Math.min(...xs)+Math.max(...xs))/2).toFixed(2), y:+((Math.min(...ys)+Math.max(...ys))/2).toFixed(2)};
    B=r05u(Math.max(...xs)-Math.min(...xs)+2*em); N=r05u(Math.max(...ys)-Math.min(...ys)+2*em); how='จัดแผ่นให้อยู่กึ่งกลางกลุ่ม Bolt';
  }
  $('p3B').value=B; $('p3N').value=N; window.ANCHOR_PLATE_C=pc;
  return `${how}: แผ่น ${f1(pB0)} × ${f1(pN0)} → ${f1(B)} × ${f1(N)} cm (ระยะ Bolt ถึงขอบแผ่น ${e==null?'-':f1(e)} → ≥ ${f1(em)} cm, AISC J3.4)`;
}

/* ==================== v2.5.4 ชุดทางเลือกการออกแบบ (Auto ±2) ==================== */
const RHO=7.85e-3;                                    // kg/cm³
const PT_LIST=()=>(window.SupportEngine&&SupportEngine.PLATE_T)||[0.6,0.8,0.9,1.0,1.2,1.6,1.9,2.0,2.2,2.5,2.8,3.2,3.6,4.0,5.0];
const FY_PL=t=>{ try{ return window.SupportEngine?SupportEngine.fyAt('',t):2450; }catch(e){ return 2450; } };
// ความหนาแผ่นที่ต้องการ — AISC DG1 ฝั่งแรงดึง t = 2.11√(T·x/(b·Fy)) ทั้ง 2 แกน (T = แรงดึงแถวริม = N/n × จำนวนดอกในแถว)
function plateReq(bolts,pc,B,N,Nmax,tUse){
  const M=window.ANCHOR3D_MEMBER, n=bolts.length||1, Tb=Nmax/n, rel=bolts.map(q=>({x:q.x-pc.x,y:q.y-pc.y}));
  let dx=0,dy=0,tf=0; if(M){ const along=M.axis==='y'; dx=along?(M.bf||0):(M.d||0); dy=along?(M.d||0):(M.bf||0); tf=M.tf||M.t||0; }
  let tr=0, txt=[];
  [['x',B,dx],['y',N,dy]].forEach(([ax,bw,dm])=>{ const other=ax==='x'?N:B;
    const far=Math.max(...rel.map(r=>Math.abs(r[ax]))); if(far<1e-6) return;
    const row=rel.filter(r=>Math.abs(Math.abs(r[ax])-far)<0.05).length/((rel.some(r=>r[ax]>far-0.05)&&rel.some(r=>r[ax]<-far+0.05))?2:1);
    const x=far-dm/2+tf/2; if(x<=0) return;
    const Fy=FY_PL(tUse), t=2.11*Math.sqrt(row*Tb*x/(other*Fy)); if(t>tr) tr=t;
    txt.push(`แกน ${ax.toUpperCase()}: x = ${f1(x)} cm, T<sub>แถว</sub> = ${Math.round(row*Tb)} kg, b = ${f1(other)} cm → ${t.toFixed(2)} cm`);
  });
  return {tr, txt:txt.join(' · ')||'Bolt อยู่ใต้หน้าตัดเหล็ก (x ≤ 0) → ไม่ควบคุม', member:!!M, Fy:FY_PL(tUse)};
}
// รายการวัสดุของแบบหนึ่ง (ค่าประมาณสำหรับประมาณราคา — ความยาว/รูเจาะ/กาว ให้ยืนยันกับเอกสารผลิตภัณฑ์)
function boq(atype,size,n,hef,B,N,t){
  const z=ANCHOR_SIZES[size], da=z.da, nutH=0.8*da+0.3;            // น็อต + แหวน (cm)
  const Lr=Math.ceil((hef+t+nutH+0.5)*2)/2;                         // ความยาว Anchor ≈ h_ef + t + น็อต/แหวน + เกลียวเผื่อ
  const wRod=Math.PI/4*da*da*Lr*RHO*n, wPl=B*N*t*RHO;
  const d0=atype==='Adhesive'?da+(da<=1.2?0.2:0.4):atype==='Mechanical'?da:0, depth=atype==='Mechanical'?hef+da:hef;
  const glue=atype==='Adhesive'?Math.PI/4*(d0*d0-da*da)*depth*n*1.2:0;      // ml (+20% เผื่อ)
  return {Lr,wRod,wPl,d0,depth,glue,total:wRod+wPl};
}
// ค้นหาแบบที่ผ่านดีที่สุดของแต่ละผัง แล้วเลือก Auto (ต้นทุนต่ำสุด) ± 2 ตามจำนวน Anchor
function designOptions(opt){
  opt=opt||{};
  const r=autoDesign({collect:true}); if(!r||!r.cands) return null;
  const atype=$('anchorType').value, saved=snapshot(), keep=r.keepBolts;
  let cands=r.cands.slice().sort((a,b)=>a.n-b.n||a.cost-b.cost||a.area-b.area);
  if(!cands.length){ optState={list:[],r,sel:-1}; paintOptions(); return optState; }
  const bi=cands.findIndex(c=>r.best&&c.key===r.best.key&&Math.abs(c.cost-r.best.cost)<1e-9);
  let k=bi<0?0:bi, lo=Math.max(0,k-2), hi=Math.min(cands.length-1,k+2);
  while(hi-lo<4&&(lo>0||hi<cands.length-1)){ if(lo>0) lo--; else hi++; if(hi-lo>=4) break; if(hi<cands.length-1) hi++; else if(lo>0) lo--; }
  const pick=cands.slice(lo,hi+1), list=[];
  busy=true;
  try{
    pick.forEach((c,i)=>{
      const L=Object.assign({},c.L); applyL(L,{keepBolts:keep,plate:!keep,edges:r.ue}); if(keep) fitPlate();
      const all=calculateAll(); if(!all) return;
      const b=getB(), pc=Object.assign({},PC()), B=parseFloat($('p3B').value)||0, N=parseFloat($('p3N').value)||0;
      const Nmax=Math.max(0,...all.list.map(x=>x.lc.Nua||0));
      const tUser=parseFloat(($('p3T')||{}).value)||2.0;
      const pr=plateReq(b,pc,B,N,Nmax,tUser);
      const tSel=lock.pt?tUser:(PT_LIST().find(x=>x>=Math.max(pr.tr,0.6)-1e-9)||tUser);
      const g=all.list[all.governIdx], R=g.res;
      const mN=R.tensionModes.find(m=>!m.na&&m.val===R.phiNn), mV=R.shearModes.find(m=>!m.na&&m.val===R.phiVn);
      const q=boq(atype,L.size,b.length,L.hef,B,N,tSel);
      list.push({L:Object.assign(L,{pt:tSel}),n:b.length,pat:keep?'ผังเดิม':`${L.nx}×${L.ny}`,size:L.size,hef:L.hef,sx:L.sx,sy:L.sy,pe:L.pe,
        B,N,t:tSel,tReq:pr.tr,tTxt:pr.txt,tMember:pr.member,Fy:pr.Fy,dcr:Math.max(...all.list.map(x=>x.dcr)),gov:g.lc.name,
        modeN:mN?mN.label:'-',modeV:mV?mV.label:'-',phiNn:R.phiNn,phiVn:R.phiVn,cost:c.cost,boq:q,
        bolts:b.map(p=>[p.x-pc.x,p.y-pc.y]),edges:edgesFromPanel(),rank:(lo+i)-k,auto:(lo+i)===k});
    });
  } catch(e){ console.error(e); }
  restore(saved); busy=false; update();
  optState={list,r,sel:list.findIndex(o=>o.auto)}; paintOptions();
  return optState;
}
let optState=null;
function optMini(o){
  const E=o.edges, far=v=>isFinite(v)&&v<200;
  const xL=Math.min(far(E.L)?E.L:o.B/2+10,o.B/2+25), xR=Math.min(far(E.R)?E.R:o.B/2+10,o.B/2+25), yT=Math.min(far(E.T)?E.T:o.N/2+10,o.N/2+25), yB=Math.min(far(E.B)?E.B:o.N/2+10,o.N/2+25);
  const W=xL+xR, H=yT+yB, k=130/Math.max(W,H), X=x=>15+(x+xL)*k, Y=y=>15+(yT-y)*k, da=ANCHOR_SIZES[o.size].da;
  let h=`<rect x="${X(-xL)}" y="${Y(yT)}" width="${W*k}" height="${H*k}" fill="#eef1f5" stroke="#9aa6b8" stroke-dasharray="${far(E.L)&&far(E.R)?'':'3 2'}"/>`;
  h+=`<rect x="${X(-o.B/2)}" y="${Y(o.N/2)}" width="${o.B*k}" height="${o.N*k}" fill="#c9d3e0" stroke="#3b4a63" stroke-width="1"/>`;
  if(window.ANCHOR3D_MEMBER){ const M=window.ANCHOR3D_MEMBER, ay=M.axis==='y', mx=(ay?M.bf:M.d)||0, my=(ay?M.d:M.bf)||0; h+=`<rect x="${X(-mx/2)}" y="${Y(my/2)}" width="${mx*k}" height="${my*k}" fill="none" stroke="#7a5" stroke-width="1.2"/>`; }
  h+=o.bolts.map(([x,y])=>`<circle cx="${X(x)}" cy="${Y(y)}" r="${Math.max(2.2,da*k*0.9)}" fill="#e83e8c" stroke="#7a1043" stroke-width=".6"/>`).join('');
  return `<svg class="opt-svg" viewBox="0 0 ${Math.max(W,H)*k+30} ${Math.max(W,H)*k+30}" width="150" height="150">${h}</svg>`;
}
function rankTxt(o){ return o.auto?'⭐ Auto (แนะนำ)':o.rank<0?`ทางเลือก ${o.rank} (ดอกน้อยกว่า)`:`ทางเลือก +${o.rank} (ดอกมากกว่า)`; }
function paintOptions(){
  const box=$('lyOpts'); if(!box) return; const S=optState;
  if(!S){ box.innerHTML=''; box.style.display='none'; return; }
  box.style.display='';
  if(!S.list.length){ box.innerHTML=`<div class="sp-log ng">❌ ไม่พบแบบที่ผ่านทุกข้อภายใต้ค่าที่ 🔒 — ${(S.r.why||[]).slice(0,3).join(' · ')||'ปลดล็อกค่าเพิ่มแล้วลองใหม่'}</div>`; return; }
  const L=S.list, best=(f,min)=>{ const v=L.map(f); const m=min?Math.min(...v):Math.max(...v); return i=>Math.abs(v[i]-m)<1e-9?' class="opt-best"':''; };
  const kg=v=>v.toFixed(2);
  if(!box.dataset.optDbl){ box.dataset.optDbl='1'; box.addEventListener('dblclick',e=>{ const c=e.target.closest('.opt-card[data-i],.opt-tbl th[data-i]'); if(!c) return; e.preventDefault(); editOption(+c.dataset.i); }); }
  const rows=[
    ['ผัง (แถว X × Y)',o=>o.pat], ['จำนวน Anchor (ดอก)',o=>o.n,best(o=>o.n,true)], ['ขนาด',o=>o.size], ['h<sub>ef</sub> ระยะฝัง (cm)',o=>f1(o.hef),best(o=>o.hef,true)],
    ['ระยะห่าง s<sub>x</sub> / s<sub>y</sub> (cm)',o=>`${f1(o.sx)} / ${f1(o.sy)}`], ['แผ่นเหล็ก B × N × t (cm)',o=>`${f1(o.B)} × ${f1(o.N)} × ${o.t}`],
    ['t ที่ต้องการ (DG1 ฝั่งดึง)',o=>`${o.tReq.toFixed(2)} cm ${o.tReq<=o.t+1e-9?'✓':'✗'}`],
    ['DCR สูงสุด (ACI 17)',o=>`<span class="opt-dcr" style="--w:${Math.min(100,o.dcr*100).toFixed(0)}%">${o.dcr.toFixed(3)}</span>`,best(o=>o.dcr,true)],
    ['โหมดวิกฤต ดึง / เฉือน',o=>`${o.modeN} / ${o.modeV}`], ['φN<sub>n</sub> / φV<sub>n</sub> (kg)',o=>`${Math.round(o.phiNn).toLocaleString()} / ${Math.round(o.phiVn).toLocaleString()}`],
    ['Anchor: จำนวน × ยาว ≈ (cm)',o=>`${o.n} × ${o.size} ยาว ${f1(o.boq.Lr)}`], ['รูเจาะ Ø × ลึก (cm)',o=>o.boq.d0?`${o.n} รู Ø ${f1(o.boq.d0*10)} มม. × ${f1(o.boq.depth)}`:'หล่อฝัง (ไม่เจาะ)'],
    ['กาว Adhesive ≈ (ml, +20%)',o=>o.boq.glue?Math.ceil(o.boq.glue):'-',best(o=>o.boq.glue||0,true)],
    ['น้ำหนักเหล็ก Anchor (kg)',o=>kg(o.boq.wRod)], ['น้ำหนักแผ่นเหล็ก (kg)',o=>kg(o.boq.wPl),best(o=>o.boq.wPl,true)], ['น้ำหนักเหล็กรวม (kg)',o=>kg(o.boq.total),best(o=>o.boq.total,true)],
    ['ดัชนีต้นทุน n·d<sub>a</sub>·h<sub>ef</sub> (cm²)',o=>o.cost.toFixed(1),best(o=>o.cost,true)],
  ];
  box.innerHTML=`<div class="opt-head"><b>🔀 ชุดทางเลือกการออกแบบ</b> — Auto (ต้นทุน n·d<sub>a</sub>·h<sub>ef</sub> ต่ำสุด) และทางเลือก ±2 ตามจำนวน Anchor · ผ่าน ACI 17 ทุก Load Case และระยะต่ำสุดทุกข้อ · ค้นหา ${S.r.evals} แบบ ใน ${(S.r.ms/1000).toFixed(1)} วินาที
    <button type="button" class="small-btn" data-opt="close" title="ปิดชุดทางเลือก">✕</button></div>
    <div class="opt-cards">${L.map((o,i)=>`<div class="opt-card${o.auto?' auto':''}${i===S.sel?' sel':''}" data-opt="sel" data-i="${i}" title="คลิก = เลือกดู · ดับเบิลคลิก = แก้ไขทางเลือกนี้ในหน้าเต็มจอ แล้วอัปเดตใช้ในแบบ">
      <div class="opt-t">${rankTxt(o)}</div>${optMini(o)}
      <div class="opt-k">${o.pat} · ${o.n} × ${o.size} · h<sub>ef</sub> ${f1(o.hef)}</div>
      <div class="opt-k">แผ่น ${f1(o.B)}×${f1(o.N)}×${o.t} · DCR <b class="${o.dcr<=0.9?'ok':'warn'}">${o.dcr.toFixed(3)}</b></div>
      <button type="button" class="action-btn opt-use" data-opt="use" data-i="${i}" title="นำค่าชุดนี้ทั้งหมดไปใช้และคำนวณใหม่">✔ ใช้แบบนี้</button><button type="button" class="action-btn opt-edit" data-opt="edit" data-i="${i}" title="เปิดหน้าแก้ไขเต็มจอด้วยค่าชุดนี้ → ปรับ → 🔄 ตรวจ → ✔ ใช้ในแบบ (ยกเลิก = กลับค่าเดิม)">✏️ แก้ไขแล้วใช้</button></div>`).join('')}</div>
    <div class="opt-tblwrap"><table class="opt-tbl"><tr><th>รายการ</th>${L.map((o,i)=>`<th class="${i===S.sel?'sel':''}" data-i="${i}" title="ดับเบิลคลิก = แก้ไขทางเลือกนี้">${rankTxt(o)}</th>`).join('')}</tr>
    ${rows.map(([t,f,b])=>`<tr><td>${t}</td>${L.map((o,i)=>`<td${b?b(i):''}${i===S.sel&&!b?' class="sel"':''}>${f(o)}</td>`).join('')}</tr>`).join('')}</table></div>
    <div class="hint">ช่องสีเขียว = ดีที่สุดของแถวนั้น · ความหนาแผ่น: ${L[0].tMember?'ใช้ขนาดหน้าตัด Member จาก Support':'ไม่มีข้อมูล Member → สมมติแรงกระทำที่ศูนย์แผ่น (ปลอดภัยไว้ก่อน)'}, F<sub>y</sub> = ${L[0].Fy} ksc, ${lock.pt?'t 🔒 ตามที่ป้อน':'เลือก t จากตารางความหนามาตรฐาน'} · ความยาว Anchor, รูเจาะ และปริมาณกาวเป็นค่าประมาณ ให้ยืนยันกับเอกสารผลิตภัณฑ์ (ESR)</div>`;
}
function useOption(i){
  const S=optState; if(!S||!S.list[i]) return null; const o=S.list[i];
  ['size','hef','nx','ny','sx','sy','pe','pt'].forEach(k=>lock[k]=true); paintLocks();
  if(S.r.keepBolts){ applyL(o.L,{keepBolts:true,edges:S.r.ue}); fitPlate(); } else { custom=false; applyL(o.L,{plate:true,edges:S.r.ue}); }
  if($('p3T')) $('p3T').value=o.t;
  S.sel=i; lastMsg=`✔ ใช้${rankTxt(o)}: ${o.pat} · ${o.n} × ${o.size} · h<sub>ef</sub> ${f1(o.hef)} cm · แผ่น ${f1(o.B)}×${f1(o.N)}×${o.t} cm · DCR ${o.dcr.toFixed(3)} (ค่าถูก 🔒 ไว้ กด 🔓 ปลดล็อกทั้งหมด เพื่อให้โปรแกรมหาใหม่)`;
  repFull=false; update(); paintOptions(); return o;
}

/* v2.6 ดับเบิลคลิกทางเลือก → หน้าแก้ไขเต็มจอ (ขั้น 1 ปรับค่า · ขั้น 2 🔄 อัปเดต/ตรวจสอบ · ขั้น 3 ✔ ใช้ในแบบ / ↩ ยกเลิกกลับค่าเดิม) */
function editOption(i){
  const S=optState; if(!S||!S.list[i]) return null;
  const saved=snapshot(), lk=Object.assign({},lock), custom0=custom, o=useOption(i); if(!o) return null;
  S.editing={i,saved,lk,custom0}; paintOptions();
  const finish=keep=>{ const E=S.editing; if(!E) return; S.editing=null;
    if(!keep){ restore(E.saved); Object.keys(lock).forEach(k=>delete lock[k]); Object.assign(lock,E.lk); custom=E.custom0; paintLocks(); lastMsg=`↩ ยกเลิกการแก้ไข${rankTxt(o)} — กลับเป็นค่าเดิมแล้ว`; }
    else { const L=readL(), n=getB().length; lastMsg=`✔ ใช้${rankTxt(o)} (แก้ไขแล้ว): ${n} × ${L.size} · h<sub>ef</sub> ${f1(L.hef)} cm · แผ่น ${f1(+$('p3B').value)}×${f1(+$('p3N').value)}×${($('p3T')||{}).value||'-'} cm`; }
    repFull=false; update(); paintOptions(); };
  S.finish=finish;
  if(window.AnchorEditor){ AnchorEditor.open();
    if(AnchorEditor.banner) AnchorEditor.banner(`<b>✏️ แก้ไข${rankTxt(o)}</b> <span class="hint">① ปรับจำนวน/ระยะ/ขนาด/h<sub>ef</sub>/แผ่น ② กด 🔄 อัปเดต / ตรวจสอบ ③ ✔ ใช้ในแบบ</span>`,
      [{label:'✔ ใช้ในแบบ',primary:true,fn:()=>AnchorEditor.upd(()=>AnchorEditor.close(false))},
       {label:'↩ ยกเลิก (กลับค่าเดิม)',fn:()=>{ finish(false); AnchorEditor.close(true); }}],
      ()=>finish(true)); }
  return o;
}

/* ==================== v2.9.2 จัดรูปแบบ Bolt (ดับเบิลคลิกแผ่นเหล็ก) ====================
   แต่ละรูปแบบ nx × ny: คงขนาด Anchor · h_ef · คอนกรีต (X · Y · ha · ขอบ) ตามที่ป้อน → หา s ที่ผ่าน (s น้อยสุดก่อน = แผ่นเล็กสุด)
   แผ่นเหล็ก B × N = (n−1)s + 2e (e = max(1.5d_a, 2.5) cm ≈ AISC J3.4) และไม่เล็กกว่ารอยชิ้นส่วนเหล็กที่ยึด + 2 cm */
const PICK=[[1,1],[1,2],[2,1],[1,3],[3,1],[2,2],[1,4],[4,1],[2,3],[3,2],[3,3],[2,4],[4,2],[3,4],[4,3],[4,4]];
function memberNeed(){ const m=window.ANCHOR3D_MEMBER; if(!m||!window.Anchor3D||!Anchor3D.memberFootprint) return {B:0,N:0};
  try{ const fp=Anchor3D.memberFootprint(m,0,0); let xs=[],ys=[]; fp.rects.forEach(r=>r.forEach(q=>{ xs.push(q[0]); ys.push(q[1]); })); if(fp.circle){ xs.push(-fp.circle.r,fp.circle.r); ys.push(-fp.circle.r,fp.circle.r); }
    if(!xs.length) return {B:0,N:0}; return {B:Math.max(...xs)-Math.min(...xs)+4, N:Math.max(...ys)-Math.min(...ys)+4}; }catch(e){ return {B:0,N:0}; } }
function coverMember(){ const mn=memberNeed(); ['p3B','p3N'].forEach((id,i)=>{ const need=i?mn.N:mn.B; if(need>0&&(parseFloat($(id).value)||0)<need) $(id).value=+(Math.ceil(need*2)/2).toFixed(1); }); }
function plateFor(L){ const mn=memberNeed(); return {B:Math.max(+((L.nx-1)*L.sx+2*L.pe).toFixed(1),Math.ceil(mn.B*2)/2), N:Math.max(+((L.ny-1)*L.sy+2*L.pe).toFixed(1),Math.ceil(mn.N*2)/2)}; }
function patternOptions(){
  if(busy) return null; busy=true; clearTimeout(timer);
  const cur=readL(), atype=$('anchorType').value, ha=parseFloat($('ha').value)||0, da=ANCHOR_SIZES[cur.size].da, g=minGeom(atype,da), h=cur.hef;
  const pe=lock.pe?cur.pe:plateEdgeMin(da), ue=lockedEdges(), saved=snapshot(), mem=window.ANCHOR3D_MEMBER, out=[];
  const W=parseFloat(saved.W)||0, H=parseFloat(saved.H)||0, nowB=getB(), gi=inferGrid(nowB);
  try{
    for(const [nx,ny] of PICK){
      const key=nx+'x'+ny, n=nx*ny, smax=Math.max(r05u(g.smin),r05d(3*h));
      const rx=spacingRange(nx,ue.L,ue.R,0,g,smax), ry=spacingRange(ny,ue.B,ue.T,0,g,smax);
      const o={key,nx,ny,n,fit:rx.ok&&ry.ok};
      if(!o.fit){ o.why=!rx.ok?`กว้าง X ${f1(W)} cm แคบเกิน (ต้อง ≥ ${f1(2*g.cmin+(nx-1)*r05u(g.smin))} cm)`:`สูง Y ${f1(H)} cm แคบเกิน (ต้อง ≥ ${f1(2*g.cmin+(ny-1)*r05u(g.smin))} cm)`; out.push(o); continue; }
      const pick=(r,nn,k)=>{ if(nn<=1) return 0; const v=k==='max'?r.hi:k==='min'?r.lo:r05d(k*h); return Math.min(r.hi,Math.max(r.lo,v)); };
      const strat=[...new Set(['min',1.5,2,3,'max'].map(k=>pick(rx,nx,k)+'|'+pick(ry,ny,k)))].map(t=>t.split('|').map(Number)).sort((a,b)=>a[0]*Math.max(1,nx-1)+a[1]*Math.max(1,ny-1)-(b[0]*Math.max(1,nx-1)+b[1]*Math.max(1,ny-1)));
      let best=null, low=null;
      for(const [sx,sy] of strat){
        const L=Object.assign({},cur,{nx,ny,sx,sy,ox:0,oy:0,pe});
        applyL(L,{edges:ue}); window.ANCHOR3D_MEMBER=mem; const P=plateFor(L); $('p3B').value=P.B; $('p3N').value=P.N;
        const all=calculateAll(); if(!all) continue;
        const B=getB(), gok=geomOk(B,W,H,atype,da,h,ha), dcr=Math.max(...all.list.map(x=>x.dcr)), cc=edgeDists(B,W,H);
        const r={sx,sy,B:P.B,N:P.N,dcr,ok:all.allOk&&gok,gok,gov:all.list[all.governIdx].lc.name,cmin:Math.min(cc.L,cc.R,cc.T,cc.B),pts:B.map(b=>[b.x-PC().x,b.y-PC().y])};
        if(r.ok){ best=r; break; } if(!low||dcr<low.dcr) low=r;
      }
      Object.assign(o,best||low||{},{pass:!!best}); out.push(o);
    }
  }catch(e){ console.error(e); }
  restore(saved); window.ANCHOR3D_MEMBER=mem; busy=false; update();
  const curKey=(!custom&&gi)?gi.nx+'x'+gi.ny:(nowB.length===1?'1x1':'');
  return {size:cur.size,hef:h,atype,da,W,H,ha,pe,g,curKey,custom,list:out};
}
function usePattern(o){
  if(!o||!o.fit) return false; const cur=readL(), da=ANCHOR_SIZES[cur.size].da, pe=lock.pe?cur.pe:plateEdgeMin(da), mem=window.ANCHOR3D_MEMBER;
  const L=Object.assign({},cur,{nx:o.nx,ny:o.ny,sx:o.sx||0,sy:o.sy||0,ox:0,oy:0,pe});
  custom=false; applyL(L,{edges:lockedEdges()}); window.ANCHOR3D_MEMBER=mem; const P=plateFor(L); $('p3B').value=P.B; $('p3N').value=P.N;
  lastMsg=`🔩 ใช้รูปแบบ Bolt ${o.nx}×${o.ny} = ${o.n} ดอก (s<sub>x</sub> ${f1(L.sx)} · s<sub>y</sub> ${f1(L.sy)} cm) · แผ่นเหล็ก ${f1(P.B)} × ${f1(P.N)} cm อัตโนมัติ · คอนกรีตคงตามที่ป้อน`;
  update(); return true;
}
/* ===== v2.9.5 h_ef อัตโนมัติตามชนิด + ขนาด Anchor (แก้เองได้) =====
   ค่ามาตรฐาน (typical) ของโปรแกรม: Adhesive 8d_a · Cast-in 12d_a · Mechanical 6d_a ปัด 0.5 cm
   แล้วบีบให้อยู่ในช่วงที่ ACI 318-25 อนุญาต (hefLimits: Adhesive 4d_a–20d_a และ ≤ h_a/1.5 · Mechanical ≤ h_a/1.5 · Cast-in ≤ h_a − 5)
   ที่มา: Adhesive ≈ h_ef,typ ของกาวยี่ห้อหลัก (เช่น Hilti HIT-RE 500 V3) · Cast-in = ความยาวฝังขั้นต่ำ 12d ตาม AISC Design Guide 1
   (F1554 Gr.36 / A307) · Mechanical ≈ h_ef,nom ของ torque-controlled expansion anchor ทั่วไป (ICC-ES ESR) — ต้องตรวจกับผลิตภัณฑ์จริง */
const HEF_RULE={Adhesive:{k:8,src:'≈ h<sub>ef,typ</sub> ของกาวยี่ห้อหลัก (เช่น Hilti HIT-RE 500 V3)'},Castin:{k:12,src:'ความยาวฝังขั้นต่ำ 12d ตาม AISC Design Guide 1 (F1554 Gr.36 / A307)'},Mechanical:{k:6,src:'≈ h<sub>ef,nom</sub> ของ expansion anchor ทั่วไป (ICC-ES ESR)'}};
function hefStd(atype,size,ha){
  const z=ANCHOR_SIZES[size]; if(!z) return null; const R=HEF_RULE[atype]||HEF_RULE.Adhesive, raw=R.k*z.da, base=Math.round(raw*2)/2;
  let [lo,hi]=hefLimits(atype,z.da,ha||0,0); if(!(ha>0)) hi=1e9; lo=r05u(lo); hi=r05d(hi);
  const h=hi>=lo?Math.min(hi,Math.max(lo,base)):base;
  return {hef:h,raw,base,k:R.k,rule:R.k+'d<sub>a</sub>',src:R.src,lo,hi,clamped:Math.abs(h-base)>1e-9,size,atype,da:z.da};
}
function hefNow(){ return hefStd($('anchorType').value,$('anchorSize').value,parseFloat($('ha').value)||0); }
function paintHef(){ const s=hefNow(); if(!s) return; const cur=parseFloat($('hef').value)||0, auto=Math.abs(cur-s.hef)<1e-6;
  const txt=(auto?'🔄 <b>อัตโนมัติ</b>':'✏️ <b>แก้เอง</b>')+` · มาตรฐาน ${esc(s.size)} ${esc(s.atype)} = ${s.rule} = ${f1(s.k)}×${s.da} = ${f1(s.raw)} → <b>${f1(s.hef)} cm</b>`+
    (s.clamped?` (บีบเข้าช่วงที่ใช้ได้ ${f1(s.lo)}–${f1(s.hi)} cm)`:'')+(auto?' · แก้ค่าเองได้':` · <button type="button" class="small-btn" data-hefstd="1">↺ ใช้ค่ามาตรฐาน</button>`);
  document.querySelectorAll('.hef-std').forEach(e=>{ e.innerHTML=txt; e.dataset.mode=auto?'auto':'manual'; }); }
function autoHef(){ const s=hefNow(); if(!s) return null; $('hef').value=s.hef.toFixed(1); const l=$('ly_hef'); if(l) l.value=s.hef.toFixed(1); paintHef(); return s.hef; }
function esc(t){ return String(t).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])); }
function hefInit(){ const h=$('hef'); if(!h||$('hefStdHint')) return;
  const mk=id=>{ const e=document.createElement('p'); e.className='hint hef-std'; if(id) e.id=id; return e; };
  (h.closest('.field')||h.parentNode).appendChild(mk('hefStdHint'));
  const lh=$('ly_hef'); if(lh) (lh.closest('.ly-f')||lh.parentNode).appendChild(mk('hefStdHintLy'));
  const on=()=>{ autoHef(); };
  $('anchorSize').addEventListener('change',on); $('anchorType').addEventListener('change',on);
  ['input','change'].forEach(ev=>{ h.addEventListener(ev,paintHef); if($('ha')) $('ha').addEventListener(ev,paintHef); });
  document.addEventListener('click',e=>{ const b=e.target.closest&&e.target.closest('[data-hefstd]'); if(!b) return; autoHef(); $('hef').dispatchEvent(new Event('input',{bubbles:true})); $('hef').dispatchEvent(new Event('change',{bubbles:true})); lock.hef=false; paintLocks(); }); /* v2.9.6 ↺ ใช้ค่ามาตรฐาน → h_ef กลับเป็น 🔓 (ตามขนาด Bolt อัตโนมัติ) */
  paintHef(); }
window.AnchorLayout={hefStd,autoHef,paintHef,patternOptions,usePattern,lockedEdges,designOptions,useOption,editOption,options:()=>optState,fitPlate,plateReq,boq,plateEdgeNow,dualViewer:()=>dualViewer,setReport,reportFull:()=>repFull,setDualMode,dualMode:()=>dualMode,autoDesign,refresh,minGeom,plateEdgeMin,hefLimits,gridPts,spacingRange,inferGrid,minPairSpacing,edgeDists,panelFromEdges,geomOk,farDist,
  fixes:()=>fixes, applyFix:i=>{ const f=fixes[i]; if(f){ f.apply(); update(); return f.text; } return null; },
  lock:()=>lock, setLock:(k,v)=>{lock[k]=v;paintLocks();}, isCustom:()=>custom,
  /* v2.5.1: กลับไปใช้ผังกริดสม่ำเสมอ (ยกเลิกพิกัดที่แก้เอง) — ใช้ในปุ่มปรับอัตโนมัติของหน้าแก้ไข */
  regrid:()=>{ custom=false; applyL(readL()); }};
if(typeof document!=='undefined' && document.getElementById('anchorModeCard')){ inject(); update(); hefInit(); }
})();
