/* ==========================================================================
   SUPPORT UI v2.0 — หน้าจอโมดูล Support (ใช้ SupportEngine สำหรับคำนวณทั้งหมด)
   โหมด: ออกแบบอัตโนมัติ (Analysis & Design) / ป้อนค่าและตรวจสอบ (Input & Check)
   ========================================================================== */
(function(){
'use strict';
const SE=window.SupportEngine; if(!SE) return;
const BT=t=>SE.baseTpl?SE.baseTpl(t):t; /* v2.14.0 แบบใหม่ที่ใช้เรขาคณิตแบบเดิม (base) */
const $=id=>document.getElementById(id);
const f0=n=>(n===null||n===undefined||!isFinite(n))?'—':Math.round(n).toLocaleString('en-US');
const f2=n=>(n===null||n===undefined||!isFinite(n))?'—':n.toFixed(2);
const f3=n=>(n===null||n===undefined||!isFinite(n))?'—':n.toFixed(3);
const okTag=(ok,warn)=>ok?'<span class="sp-ok">✔ ผ่าน</span>':(warn?'<span class="sp-warn">⚠ ควรตรวจ</span>':'<span class="sp-ng">✘ ไม่ผ่าน</span>');
const ratioCls=r=>r<=0.85?'sp-r-good':(r<=1?'sp-r-mid':'sp-r-bad');

const TYPE_OPTS={
  arm:[['H','H-Beam (JIS)'],['C','Channel [ (JIS)'],['RHS','ท่อเหลี่ยม □ (STKR)']],
  post:[['H','H-Beam (JIS)'],['RHS','ท่อเหลี่ยม □ (STKR)']],
  braceT:[['L','เหล็กฉาก L'],['ROD','เหล็กเส้น/Tie Rod (รับดึงเท่านั้น)'],['RHS','ท่อเหลี่ยม □'],['C','Channel [']],
  braceC:[['L','เหล็กฉาก L'],['RHS','ท่อเหลี่ยม □'],['C','Channel ['],['H','H-Beam']],
  rod:[['ROD','เหล็กเส้นเกลียว (Threaded rod — รับดึงเท่านั้น)'],['L','เหล็กฉาก L (Rigid hanger — รับแรงยกได้)'],['RHS','ท่อเหลี่ยม □ (Rigid hanger)']],
};
const DEF_SEC={arm:'H-150x75x5x7',post:'H-150x150x7x10',brace:'L-65x65x6',rod:'RB-12'};
/* v2.9.3 หน้าตัดตั้งต้นตามแบบ (แบบ 6 = เหล็กรางน้ำ C-100×50×5×7.5 ทุกชิ้น) */
const defSec=g=>((SE.TEMPLATES[st.tpl]||{}).defSec||{})[g]||DEF_SEC[g];
/* v2.5 ชุดผสมแรงที่ใช้จริง (มาจาก SupportLoads — Load Case/Combination แบบ ETABS) */
const CBS=cfg=>(cfg&&cfg.combos)||SE.COMBOS, ULT=cfg=>CBS(cfg).filter(c=>c.ult), SRV=cfg=>CBS(cfg).filter(c=>!c.ult);
/* v2.9.5 ท่อดับเพลิง: US = ชุดออกแบบโครงเหล็ก · UB = ชุดออกแบบแผ่นยึด/รอยเชื่อม/Bolt/Anchor (ไม่มีท่อ = ULT เดิม) */
const pickU=(cfg,set)=>{ const u=ULT(cfg); if(!cfg||!cfg.fp||!cfg.fp.on) return u.filter(c=>!c.nf); const nf=u.filter(c=>c.nf), lr=u.filter(c=>!c.nf); return set==='nfpa'?nf:(set==='env'?u:lr); };
/* v2.9.8 วิธีออกแบบ: ASD89 (ค่าเริ่มต้น) / ASD360 / LRFD · ชุดผสมติดป้าย grp: 'S' = โครงเหล็ก/แผ่นเหล็ก, 'A' = Anchor (ACI 318-25 กำลังประลัย)
   US = ชุดออกแบบเหล็กรูปพรรณ · UB = ชุดแรงประลัยสำหรับ Anchor/Bolt · PD = ชุดออกแบบแผ่นเหล็ก/รอยเชื่อม (ASD ใช้ชุดใช้งาน) */
const METH=cfg=>SE.methodOf(cfg&&cfg.method), isASD=cfg=>METH(cfg)!=='LRFD', hasG=(c,g)=>!c.grp||c.grp.indexOf(g)>=0;
const UB=cfg=>{ if(cfg&&cfg.aset==='NFPA'&&cfg.fp&&cfg.fp.on){ const nf=pickU(cfg,'nfpa'); if(nf.length) return nf; } const u=pickU(cfg,cfg&&cfg.fp&&cfg.fp.B), a=u.filter(c=>hasG(c,'A')); return a.length?a:u; };
const US=cfg=>{ const fpS=cfg&&cfg.fp&&cfg.fp.S;
  if(isASD(cfg)){ if(cfg.fp&&cfg.fp.on&&fpS==='nfpa') return pickU(cfg,'nfpa'); const sv=SRV(cfg), s1=sv.filter(c=>hasG(c,'S')&&c.grp); return s1.length?s1:(sv.length?sv:pickU(cfg,fpS)); }
  const u=pickU(cfg,fpS), s1=u.filter(c=>hasG(c,'S')); return s1.length?s1:u; };
const PD=cfg=>isASD(cfg)?US(cfg):UB(cfg);
const ancPl=pl=>Object.assign({},pl,{method:'LRFD'});
const st={tpl:'T1', mode:'design', combo:'U2', diag:'3D',   /* v2.15.0 เปิดมาแสดงภาพ 3D ก่อน (กด 📐 กลับ 2D ได้) */ d3:{dg:'M',loads:true,react:true}, pvals:{}, axes:{}, lock:{}, warn:[], last:null};

/* ---------------- template icons ---------------- */
function icon(t){
  const W='<line x1="8" y1="6" x2="8" y2="58" stroke="#5a6472" stroke-width="3"/>'+Array.from({length:7},(_,i)=>`<line x1="2" y1="${10+i*7}" x2="8" y2="${5+i*7}" stroke="#9aa4b2" stroke-width="1.2"/>`).join('');
  const F='<line x1="4" y1="58" x2="96" y2="58" stroke="#5a6472" stroke-width="3"/>'+Array.from({length:13},(_,i)=>`<line x1="${6+i*7}" y1="64" x2="${11+i*7}" y2="58" stroke="#9aa4b2" stroke-width="1.2"/>`).join('');
  const P=(x,y)=>`<line x1="${x}" y1="${y-16}" x2="${x}" y2="${y-3}" stroke="#c0392b" stroke-width="2.2"/><polygon points="${x-4},${y-8} ${x+4},${y-8} ${x},${y-1}" fill="#c0392b"/>`;
  const m='stroke="#0B2545" stroke-width="4" stroke-linecap="round"', b='stroke="#C69214" stroke-width="3" stroke-linecap="round"';
  let g='';
  if(t==='T1') g=W+`<line x1="8" y1="44" x2="90" y2="44" ${m}/><line x1="8" y1="12" x2="60" y2="44" ${b}/>`+P(90,44);
  if(BT(t)==='T2') g=W+`<line x1="8" y1="30" x2="90" y2="30" ${m}/>`+P(90,30);
  if(t==='T3') g=W+`<line x1="8" y1="18" x2="90" y2="18" ${m}/><line x1="8" y1="52" x2="56" y2="18" ${b}/>`+P(90,18);
  if(BT(t)==='T4') g=F+`<line x1="20" y1="58" x2="20" y2="16" ${m}/><line x1="20" y1="16" x2="88" y2="16" ${m}/>`+P(88,16);
  if(t==='T6') g=W+`<rect x="9" y="18" width="3" height="12" fill="#8a95a3"/><line x1="14" y1="12" x2="14" y2="42" ${m}/><line x1="14" y1="42" x2="94" y2="42" ${m}/><line x1="14" y1="12" x2="56" y2="42" ${b}/><line x1="80" y1="42" x2="80" y2="50" stroke="#5a6472" stroke-width="1.6"/><circle cx="80" cy="55" r="5" fill="#fff" stroke="#c0392b" stroke-width="2"/>`;
  /* v2.10.0 แบบใหม่: 7 Trapeze ใต้พื้น · 8 Sway brace · 9 Pipe rack ∏ */
  const C='<line x1="4" y1="6" x2="96" y2="6" stroke="#5a6472" stroke-width="3"/>'+Array.from({length:13},(_,i)=>`<line x1="${6+i*7}" y1="6" x2="${11+i*7}" y2="0" stroke="#9aa4b2" stroke-width="1.2"/>`).join('');
  const O=(x,y,r)=>`<circle cx="${x}" cy="${y}" r="${r||6}" fill="#fff" stroke="#c0392b" stroke-width="2"/>`, rd='stroke="#5a6472" stroke-width="2"';
  if(t==='T7') g=C+`<line x1="16" y1="6" x2="16" y2="48" ${rd}/><line x1="84" y1="6" x2="84" y2="48" ${rd}/><line x1="10" y1="48" x2="90" y2="48" ${m}/>`+O(38,40)+O(62,40);
  if(t==='T8') g=C+`<line x1="30" y1="6" x2="30" y2="44" ${rd}/><line x1="76" y1="6" x2="32" y2="44" ${b}/>`+O(30,52,7);
  if(BT(t)==='T9') g=F+`<line x1="18" y1="58" x2="18" y2="20" ${m}/><line x1="82" y1="58" x2="82" y2="20" ${m}/><line x1="12" y1="20" x2="88" y2="20" ${m}/>`+O(34,13,5)+O(50,13,5)+O(66,13,5);
  /* v2.13.0 แบบ 10–14 */
  if(t==='T10') g=W+`<line x1="8" y1="18" x2="80" y2="18" ${m}/><line x1="8" y1="50" x2="62" y2="18" ${b}/><line x1="80" y1="18" x2="80" y2="26" ${rd}/>`+O(80,32,6);
  if(BT(t)==='T11') g=C+`<line x1="50" y1="6" x2="50" y2="40" ${rd}/><path d="M40,40 Q50,58 60,40" fill="none" stroke="#0B2545" stroke-width="2.5"/>`+O(50,46,8);
  if(BT(t)==='T12') g=F+`<rect x="40" y="58" width="20" height="8" fill="#fff"/><line x1="12" y1="52" x2="88" y2="52" ${m}/><line x1="50" y1="4" x2="50" y2="66" stroke="#c0392b" stroke-width="10" stroke-opacity=".35"/><line x1="44" y1="4" x2="44" y2="66" stroke="#c0392b" stroke-width="1.5"/><line x1="56" y1="4" x2="56" y2="66" stroke="#c0392b" stroke-width="1.5"/>`;
  if(BT(t)==='T13') g=F+`<line x1="18" y1="58" x2="18" y2="10" ${m}/><line x1="82" y1="58" x2="82" y2="10" ${m}/><line x1="12" y1="10" x2="88" y2="10" ${m}/><line x1="12" y1="36" x2="88" y2="36" ${m}/>`+O(50,29,5)+O(38,3,4)+O(62,3,4);
  if(t==='T14') g=C+`<line x1="16" y1="6" x2="16" y2="16" ${rd}/><path d="M12,16 l8,3 l-8,3 l8,3 l-8,3 l8,3" fill="none" stroke="#C69214" stroke-width="2"/><line x1="16" y1="34" x2="16" y2="48" ${rd}/><line x1="84" y1="6" x2="84" y2="16" ${rd}/><path d="M80,16 l8,3 l-8,3 l8,3 l-8,3 l8,3" fill="none" stroke="#C69214" stroke-width="2"/><line x1="84" y1="34" x2="84" y2="48" ${rd}/><line x1="10" y1="48" x2="90" y2="48" ${m}/>`+O(38,40)+O(62,40);
  if(BT(t)==='T5') g=F+`<line x1="50" y1="58" x2="50" y2="18" ${m}/><line x1="12" y1="18" x2="88" y2="18" ${m}/>`+P(88,18)+P(12,18);
  /* v2.14.0 แบบที่ใช้เรขาคณิตแบบเดิม (base) แต่ไม่มีรูปเฉพาะ → ใช้รูปแบบ base + ป้ายกลุ่ม 💧 ประปา / 🏭 Rack */
  const TT=(SE.TEMPLATES||{})[t]||{};
  if(!g&&BT(t)!==t){ const s0=icon(BT(t)); g=s0.replace(/^<svg[^>]*>|<\/svg>$/g,''); }
  if(TT.water) g+='<rect x="66" y="52" width="32" height="14" rx="4" fill="#1f78b4"/><text x="82" y="62.5" font-size="9" font-weight="700" fill="#fff" text-anchor="middle">ประปา</text>';
  if(TT.rack) g+='<rect x="66" y="52" width="32" height="14" rx="4" fill="#6b4f1d"/><text x="82" y="62.5" font-size="9" font-weight="700" fill="#fff" text-anchor="middle">RACK</text>';
  return `<svg viewBox="0 0 100 68" width="100" height="68">${g}</svg>`;
}

/* ---------------- static HTML ---------------- */
function opts(list,sel){ return list.map(o=>{const [v,t]=Array.isArray(o)?o:[o,o]; return `<option value="${v}" ${String(v)===String(sel)?'selected':''}>${t}</option>`;}).join(''); }
function shell(){
  const root=$('supportApp');
  root.innerHTML=`
<div class="wrap">
 <div class="card">
  <h2>🏗️ ระบบออกแบบ Support เหล็ก — เลือกรูปแบบมาตรฐาน</h2>
  <div class="sp-tpls" id="spTpls">${Object.entries(SE.TEMPLATES).map(([k,t])=>`<button type="button" class="sp-tpl" data-tpl="${k}">${icon(k)}<span>${t.name}</span></button>`).join('')}</div>
  <div class="sp-modebar">
    <span class="sp-mlabel">โหมดการทำงาน:</span>
    <button type="button" class="sp-mode" data-mode="design">🔧 วิเคราะห์โครงสร้างและออกแบบ (เลือกหน้าตัดอัตโนมัติ)</button>
    <button type="button" class="sp-mode" data-mode="check">✍️ ป้อนค่าเองและตรวจสอบ</button>
    <button type="button" class="action-btn" style="margin-left:auto" onclick="SupportUI.print()">🖨️ พิมพ์รายการคำนวณ Support</button>
  </div>
  <p class="hint" id="spModeHint"></p>
 </div>
 <div class="grid">
  <div>
   <div class="card"><h2>1. ระยะ รูปแบบจุดยึด และน้ำหนักบรรทุก</h2>
     <div id="spParams" class="row3"></div>
     <div class="row3">
       <div class="field" id="spRootWrap"><label>จุดยึดแขนที่ผนัง/เสา (จุด A)</label><select id="sp_root">${opts([['fix','ยึดแน่น (Fixed) — แผ่นรับโมเมนต์'],['pin','ยึดหมุน (Pinned) — แผ่นรับแรงเฉือน/ดึง']],'pin')}</select></div>
       <div class="field"><label>รวมน้ำหนักตัวเหล็กเอง (Self-weight) ใน D</label><select id="sp_sw">${opts([['1','รวม'],['0','ไม่รวม']],'1')}</select></div>
       <div class="field"><label>เกณฑ์การโก่งตัวยอมให้ (ใช้งาน D+L) L/</label><input type="number" id="sp_dlim" value="180" step="10"></div>
     </div>
     <input type="hidden" id="sp_ldt" value=""><table class="sp-table sp-ldtbl"><thead><tr><th>จุดรับแรง</th><th>ชนิดน้ำหนัก</th><th>D — น้ำหนักคงที่ (kg)</th><th>L — น้ำหนักจร (kg)</th><th>H — แรงราบ +ขวา (kg)</th></tr></thead><tbody id="spLoads"></tbody></table>
     <p class="hint">ทิศแรง: D และ L เป็นแรงดิ่งลง · H เป็นแรงราบ (คิดเป็นแรงจร ตัวคูณเดียวกับ L) · ชุดผสมแรง (Load Combination) และแรงบน Member (แรงจุด / แรงแผ่สม่ำเสมอ) ตั้งได้ในการ์ด <b>1ก.</b> ด้านล่าง — เลือกชุด ASCE 7 หรือกฎกระทรวง พ.ศ. 2566 ได้ · กดที่เส้น Member ในรูปเพื่อป้อนแรงได้ทันที</p>
     <div id="spPipe"></div>
     <input type="hidden" id="sp_dev" value=""><div id="spDev"></div>
   </div>
   <div id="spLoadDefs"></div>
   <div class="card"><h2>2. วิธีออกแบบ วัสดุ และหน้าตัดเหล็ก <span class="note" id="spMethTag">(AISC ASD 1989)</span></h2>
     <div class="row2 sp-meth">
       <div class="field"><label>วิธีออกแบบเหล็กรูปพรรณ / แผ่นเหล็ก / รอยเชื่อม</label><select id="sp_method">${opts(Object.entries(SE.DESIGN_METHODS).map(([k,v])=>[k,v.name.replace(/<[^>]+>/g,'')]),'ASD89')}</select></div>
       <div class="field"><label>ชุด Load Combination ออกแบบ Anchor / จุดต่อคอนกรีต (ACI 318-25 บทที่ 17)</label><select id="sp_aset">${opts(Object.entries(SE.ANCHOR_SETS).map(([k,v])=>[k,v.name]),'TH')}</select></div>
     </div>
     <div class="note sp-methnote" id="spMethNote"></div>
     <div class="row2">
       <div class="field"><label>ชนิดเหล็กรูปพรรณ</label><select id="sp_mat">${opts(Object.keys(SE.STEEL_MAT),'SS400 (มอก.1227 / JIS G3101)')}</select></div>
       <div class="field"><label>F<sub>y</sub> / F<sub>u</sub> (ksc) ตามความหนา</label><input type="text" id="sp_fyfu" readonly></div>
     </div>
     <details class="mat-det"><summary>📋 ตารางวัสดุตามมาตรฐานที่ใช้ในประเทศไทย (มอก. / JIS / ASTM) — คลิกเพื่อเปิด</summary>${SE.materialTableHTML()}</details>
     <div id="spSecs"></div>
     <div class="row3">
       <div class="field"><label>K (แรงอัด) ชิ้นส่วนรับแรงอัด</label><input type="number" id="sp_k" value="1.0" step="0.1"></div>
       <div class="field"><label>L<sub>b</sub>/L ของแขน (ช่วงไม่ค้ำยันด้านข้าง)</label><input type="number" id="sp_lb" value="1.0" step="0.1"></div>
       <div class="field"><label>C<sub>b</sub> (ค่าเผื่อปลอดภัย = 1.0)</label><input type="number" id="sp_cb" value="1.0" step="0.05"></div>
     </div>
   </div>
   <div class="card"><h2>3. จุดต่อ: แผ่นเหล็กยึดคอนกรีต รอยเชื่อม และ Bolt</h2>
     <input type="hidden" id="sp_mounts" value=""><input type="hidden" id="sp_anc" value=""><input type="hidden" id="sp_found" value=""><input type="hidden" id="sp_rc" value=""><div id="spMountBar" class="spm-bar"></div>
     <h3>แผ่นเหล็กหลัก (จุด A) — B ตามแนวนอน, N ตามแนวแขนดัด</h3>
     <div class="row3">
       <div class="field"><label>B (cm)</label><input type="number" id="sp_pB" value="20" step="1"></div>
       <div class="field"><label>N (cm)</label><input type="number" id="sp_pN" value="30" step="1"></div>
       <div class="field"><label>ความหนา t<sub>p</sub> (มม.)</label><select id="sp_ptp">${opts(SE.PLATE_T.map(t=>[t,(t*10).toFixed(0)+' มม.']),1.6)}</select></div>
     </div>
     <div class="row2">
       <div class="field"><label>วัสดุแผ่นเหล็ก (F<sub>y</sub> ลดตามความหนา t &gt; 16 / 40 มม.)</label><select id="sp_pmat">${opts(Object.keys(SE.STEEL_MAT).filter(k=>/^(SS|SM|ASTM A36|ASTM A572)/.test(k)),'SS400 (มอก.1227 / JIS G3101)')}</select></div>
       <div class="field"><label>F<sub>y</sub> แผ่นที่ความหนาปัจจุบัน (ksc)</label><input type="text" id="sp_pfy" readonly></div>
     </div>
     <div class="row3">
       <div class="field"><label>ระยะขอบแผ่น → แถว Anchor (ตาม N), cm</label><input type="number" id="sp_ped" value="5" step="0.5"></div>
       <div class="field"><label>ระยะขอบแผ่น → Anchor ริม (ตาม B), cm</label><input type="number" id="sp_ped2" value="5" step="0.5"></div>
       <div class="field"><label>จำนวน Anchor ต่อแถว (2 แถว)</label><select id="sp_pn">${opts([1,2,3,4],2)}</select></div>
     </div>
     <div id="spPlate2"></div>
     <div class="row3">
       <div class="field"><label>f'c คอนกรีต (ksc) · <select id="sp_fcp" class="fc-preset" title="ชั้นคุณภาพคอนกรีต">${'<option value="">เลือกจากตาราง</option>'+SE.CONCRETE_TH.map(([c,q])=>`<option value="${c}">${c} ทรงกระบอก ≈ ${q} ลูกบาศก์</option>`).join('')}</select></label><input type="number" id="sp_fc" value="240" step="10"></div>
       <div class="field"><label>√(A<sub>2</sub>/A<sub>1</sub>) → ใส่ A<sub>2</sub>/A<sub>1</sub> (1–4)</label><input type="number" id="sp_a2a1" value="1" step="0.5"></div>
       <div class="field"><label>ความหนาผนัง/พื้นคอนกรีต h<sub>a</sub> (cm)</label><input type="number" id="sp_ha" value="20" step="1"></div>
     </div>
     <div class="row3">
       <div class="field"><label>ระยะขอบคอนกรีตรอบแผ่น (cm) — ส่งไปตรวจ Anchor</label><input type="number" id="sp_cedge" value="30" step="1"></div>
       <div class="field"><label>ขนาดรอยเชื่อม Fillet w</label><select id="sp_w">${opts(SE.WELD_W.map(w=>[w,(w*10).toFixed(0)+' มม.']),0.6)}</select></div>
       <div class="field"><label>ลวดเชื่อม</label><select id="sp_fexx">${opts(Object.entries(SE.ELECTRODES).map(([k,v])=>[v,k]),4920)}</select></div>
     </div>
     <div id="spJointIn"></div>
   </div>
  </div>
  <div>
   <div class="card"><h2>แบบจำลองและผลวิเคราะห์ 2D (Direct Stiffness)</h2>
     <div class="sp-vp sp-ovl sp-sided" id="spVp" data-dim="2d"><!-- v2.14.6: ชุดคำสั่งแสดงผลทั้งหมดอยู่ใน "แผงด้านขวา" ของจอรูป จัดกลุ่มคำสั่งที่เหมือนกันไว้ด้วยกัน (จอแคบ ≤ 700 px = อยู่เหนือรูป) -->
     <div class="sp-vpbar vs-side" id="spSide" role="toolbar" aria-label="ชุดคำสั่งแสดงผล (ใช้ร่วมกันทั้ง 2D และ 3D)">
       <div class="vs-head"><b>⚙️ ชุดคำสั่งแสดงผล</b><button type="button" class="vs-col" data-vscol="1" data-tip="ย่อ / ขยายแผงคำสั่ง|ย่อ = เหลือแถบแคบ ให้รูปกว้างเต็มจอ · กดอีกครั้งเพื่อแสดงแผง">▸</button></div>
       <div class="vs-grp vs-gdim"><h5>🧭 มุมมอง</h5><button type="button" class="viewbtn sp-dg sp-dim" data-dg="3D" data-lb="🧊 ดู 3D" title="ตอนนี้แสดง 2D — กดเพื่อดูภาพ 3D (ผลที่เลือกและชุดแรงคงเดิม)">🧊 ดู 3D</button></div>
       <div class="vs-grp vs-gres"><h5>📊 ผลที่แสดง</h5>${[['G','📐 รูปแบบ/ระยะ'],['D','〰️ การโก่งตัว'],['M','M — โมเมนต์'],['V','V — เฉือน'],['N','N — แรงตามแกน']].map(([k,t])=>`<button type="button" class="viewbtn sp-dg" data-dg="${k}">${t}</button>`).join('')}</div>
       <div class="vs-grp vs-gcmb"><h5>⚖️ ชุดแรง (Load Combination)</h5><select class="viewbtn sp-cmbsel" id="sp_combo" title="ชุดแรง (Load Combination) ที่แสดงในจอภาพ — ใช้ร่วมกันทั้ง 2D และ 3D">${opts(SE.COMBOS.map(c=>[c.id,'ชุดแรง '+c.name]),'U2')}</select></div>
       <div class="sp-3dbar sp-vp3bar vs-grp vs-g3d" id="sp3dBar" role="toolbar" aria-label="คำสั่งมุมมอง 3D" hidden><div class="vs-sub vs-s3v" role="radiogroup"><h6>🧊 มุมมอง 3D <small>(เลือก 1)</small></h6>${[['iso','มุมมองไอโซ'],['front','ด้านหน้า (ระนาบดัด)'],['top','ด้านบน'],['end','มองตามแนวแขน']].map(([k,t])=>`<button type="button" class="viewbtn sp-3dv" data-v="${k}">${t}</button>`).join('')}</div><span class="hint">หน้าตัดแสดงตามการวางที่เลือก: ⇕ แกนหลัก = เอว (Web) อยู่ในระนาบดัด · ⇔ แกนรอง = หมุน 90° · ลากหมุน · ล้อเลื่อนซูม</span></div>
     </div>
     <svg id="spSvg" viewBox="0 0 640 430" class="sp-svg"></svg>
     <div id="sp3dWrap" class="sp-3dwrap" hidden><canvas id="sp3d" class="sp-3d"></canvas></div>
     <div class="vs-chkbar" id="spChk" role="group" aria-label="ติกเลือกสิ่งที่แสดงในภาพ 3D" hidden><b class="vs-chkt">☑ แสดงในรูป:</b><label class="sp-3dchk"><input type="checkbox" id="sp3dLoads" checked> แรงกระทำ + ค่า</label><label class="sp-3dchk"><input type="checkbox" id="sp3dReact" checked> Reaction</label><label class="sp-3dchk" title="เหล็กเสริมในชิ้นส่วนรองรับ คสล. — ดับเบิลคลิกเหล็กเพื่อแก้"><input type="checkbox" id="sp3dRebar" checked> เหล็กเสริม คสล.</label></div>
     </div>
     <div id="spReact"></div>
   </div>
   <div class="card"><h2>ผลการตรวจสอบรวม</h2><div id="spVerdict" class="verdict-banner">—</div><div id="spSummary"></div></div>
  </div>
 </div>
 <div class="card"><h2>รายการคำนวณโดยละเอียด — สมการ + แทนค่า + ผล</h2><div id="spDetail"></div></div>
</div>`;
}

/* ---------------- dynamic inputs ---------------- */
function braceKind(t){ return t==='T1'?'braceT':'braceC'; }
function buildTplInputs(){
  const T=SE.TEMPLATES[st.tpl];
  document.querySelectorAll('.sp-tpl').forEach(b=>b.classList.toggle('active',b.dataset.tpl===st.tpl));
  $('spParams').innerHTML=T.params.map(([k,lab,def,mn])=>{ const v=st.pvals[st.tpl+k]??def; return `<div class="field"><label data-pk="${k}">${lab}, cm</label><input type="number" id="sp_p_${k}" data-k="${k}" value="${v}" step="5" min="${mn??1}"></div>`; }).join('')
    +(st.tpl==='T6'?`<div class="field sp-epf"><label data-pk="EP">ระยะปลายค้ำยัน E → จุดแขวนท่อ P (EP), cm</label><input type="number" id="sp_p_EP" data-ep="1" step="1" min="2" title="EP = L − Lb · แก้ EP → L = Lb + EP (คง Lb)"></div><div class="field sp-epf sp-ytf"><label data-pk="yt">ระยะกลางแผ่น A → หลังคาน (y<sub>t</sub>), cm</label><input type="number" id="sp_myt" data-yt="1" step="1" min="1" title="y_t = ระยะจากกึ่งกลางแผ่น A ขึ้นไปถึงผิวบนคาน คสล. · ค่าตั้งต้น h/2 · ใช้คำนวณระยะขอบ c บน/ล่าง ของ Anchor (ACI 17)"></div>`:'');
  epSync(); epInit(); ytSync();
  $('spRootWrap').style.display=T.rootOpt?'':'none'; $('sp_root').value=T.rootDefault;
  /* v2.9.9 แรงที่ป้อน D, L, H ค่าเริ่มต้น = 0 ทุกแบบ (ตัวอย่าง/ทดสอบใช้ค่าตัวอย่างผ่าน window.__SP_DEMO_LOADS) */
  const keys=T.loadKeys?T.loadKeys:BT(st.tpl)==='T5'?[['P','P1 (แขนขวา, จุด C)'],['P2','P2 (แขนซ้าย, จุด E)']]:(st.tpl==='T6'?[['P','P (จุดแขวนท่อ, จุด P)']]:[['P','P (ปลายแขน, จุด C)']]);
  const pw6=st.tpl==='T6'?SE.pipeWeight('6"',4.6):null;
  $('spLoads').innerHTML=keys.map(([k,t])=>`<tr><td>${t}</td><td><select class="sp-ldt" data-k="${k}">${opts(ldtT(),'gen')}</select></td><td><input type="number" class="sp-ld" data-k="${k}" data-c="D" value="${window.__SP_DEMO_LOADS?(pw6?Math.round(pw6.D):(T.loadKeys?(k==='P'?120:80):(k==='P2'?150:200))):0}"></td><td><input type="number" class="sp-ld" data-k="${k}" data-c="L" value="${window.__SP_DEMO_LOADS?(pw6?115:(T.loadKeys?50:(k==='P2'?300:500))):0}"></td><td><input type="number" class="sp-ld" data-k="${k}" data-c="H" value="0"></td></tr>`).join(''); ldtPaint();
  const groups=Object.entries(T.groups);
  $('spSecs').innerHTML=groups.map(([g,lab])=>{ const kind=g==='brace'?braceKind(st.tpl):(g==='post'&&st.tpl==='T6'?'arm':g); const t0=SE.SECTIONS[defSec(g)].type;
    const ax0=st.axes[st.tpl+g]||'major';
    return `<div class="row3 sp-secrow"><div class="field"><label>${lab} — ชนิดหน้าตัด</label><select id="sp_t_${g}" data-g="${g}" class="sp-type">${opts(TYPE_OPTS[kind],t0)}</select></div>
      <div class="field"><label>${lab} — ขนาด <span class="sp-auto" id="sp_auto_${g}"></span></label><select id="sp_s_${g}"></select></div>
      <div class="field sp-axf" id="sp_axw_${g}"><label>การวางหน้าตัด (แกนรับดัด)</label><select id="sp_ax_${g}" data-g="${g}" class="sp-ax">${opts([['major','⇕ แกนหลัก (Strong x-x)'],['minor','⇔ แกนรอง (Weak y-y)']],ax0)}</select></div></div>`; }).join('');
  groups.forEach(([g])=>{ fillSecSel(g,defSec(g)); axVis(g); });
  pipeUI(); devUI(); relabelParams();
  // secondary plate (tie/brace) & joint inputs
  const hasP2=st.tpl==='T1'||SE.baseTpl(st.tpl)==='T3';
  $('spPlate2').innerHTML=hasP2?`<h3>แผ่นเหล็กยึด${st.tpl==='T1'?' Tie':'ค้ำยัน'} (จุด D)</h3><div class="row3">
     <div class="field"><label>B (cm)</label><input type="number" id="sp_qB" value="15" step="1"></div>
     <div class="field"><label>N (cm)</label><input type="number" id="sp_qN" value="20" step="1"></div>
     <div class="field"><label>t<sub>p</sub></label><select id="sp_qtp">${opts(SE.PLATE_T.map(t=>[t,(t*10).toFixed(0)+' มม.']),1.2)}</select></div></div>
     <div class="row3"><div class="field"><label>Anchor ต่อแถว (2 แถว)</label><select id="sp_qn">${opts([1,2],1)}</select></div></div>
     <div class="sp-merge" id="spMergeIn" data-on="0"><h3>🔗 แผ่นรวม A + D (แผ่นเดียว รับแรง 2 จุด)</h3><input type="hidden" id="sp_merge" value="">
     <div class="sp-mstat" id="spMergeStat">—</div>
     <div class="sp-mfs"><div class="row3"><div class="field"><label>B (cm)</label><input type="number" id="sp_mB" value="20" step="1"></div>
     <div class="field"><label>N (cm)</label><input type="number" id="sp_mN" value="60" step="1"></div>
     <div class="field"><label>t<sub>p</sub></label><select id="sp_mtp">${opts(SE.PLATE_T.map(t=>[t,(t*10).toFixed(0)+' มม.']),1.6)}</select></div></div>
     <div class="row3"><div class="field"><label>Anchor ต่อแถว (2 แถว)</label><select id="sp_mn">${opts([1,2,3,4],2)}</select></div></div></div>
     <div class="sp-mbtns"><button type="button" class="action-btn" data-spm="1" data-tip="รวมเป็นแผ่นเดียว|ใช้แผ่นเหล็กแผ่นเดียวยึดทั้งจุด A และ D — แรงทั้ง 2 จุดตามตำแหน่งจริงรวมเข้าศูนย์กลางแผ่น แล้วออกแบบแผ่น + Anchor ทุก Load Combination">🔗 รวมเป็นแผ่นเดียว</button>
     <button type="button" class="action-btn" data-spm="0" data-tip="แยกกลับเป็น 2 แผ่น|กลับไปใช้แผ่น A และแผ่น D แยกกัน (ค่าเดิมของแต่ละแผ่นยังอยู่)">↔ แยกกลับเป็น 2 แผ่น</button>
     <button type="button" class="action-btn" data-spm="" data-tip="อัตโนมัติ|รวมให้อัตโนมัติเมื่อแผ่น A กับ D ซ้อนกัน · ถ้าแค่ชิดกันจะเสนอให้เลือก">⚙️ อัตโนมัติ (รวมเมื่อซ้อน)</button></div></div>`:'';
  const bolts=Object.keys(SE.BOLT_DIA), grades=Object.keys(SE.BOLT_GRADES);
  if(hasP2) $('spJointIn').innerHTML=`<h3>จุดต่อ${st.tpl==='T1'?' Tie':'ค้ำยัน'}–แขน ที่จุด B (Gusset + Bolt รับเฉือน)</h3><div class="row3">
     <div class="field"><label>Bolt</label><select id="sp_bd">${opts(bolts,'M16')}</select></div>
     <div class="field"><label>จำนวน Bolt</label><select id="sp_bn">${opts([2,3,4,6],2)}</select></div>
     <div class="field"><label>หนา Gusset/ปีก (มม.)</label><select id="sp_btp">${opts(SE.PLATE_T.map(t=>[t,(t*10).toFixed(0)]),0.9)}</select></div></div>
     <div class="field"><label>เกรด Bolt (AISC Table J3.2)</label><select id="sp_bg">${opts(grades,'ASTM F3125 A325 / 8.8 (N)')}</select></div>${jointBtn()}`;
  else if(BT(st.tpl)==='T4'||BT(st.tpl)==='T5'||BT(st.tpl)==='T9'||BT(st.tpl)==='T13') $('spJointIn').innerHTML=`<h3>จุดต่อแขน–เสา ที่จุด B (End Plate + Bolt)</h3><div class="row3">
     <div class="field"><label>Bolt</label><select id="sp_bd">${opts(bolts,'M16')}</select></div>
     <div class="field"><label>จำนวน Bolt (2 แถวดึง/อัด)</label><select id="sp_bn">${opts([4,6,8],4)}</select></div>
     <div class="field"><label>หนา End Plate</label><select id="sp_btp">${opts(SE.PLATE_T.map(t=>[t,(t*10).toFixed(0)+' มม.']),1.6)}</select></div></div>
     <div class="row2"><div class="field"><label>เกรด Bolt</label><select id="sp_bg">${opts(grades,'ASTM F3125 A325 / 8.8 (N)')}</select></div>
     <div class="field"><label>p<sub>f</sub> ระยะ Bolt → ปีก (cm)</label><input type="number" id="sp_pf" value="4" step="0.5"></div></div>${jointBtn()}`;
  else $('spJointIn').innerHTML='';
}
/* v2.5.5 รูปแบบ Bolt (พิกัดจริง) เก็บใน input ซ่อน sp_bgeo (JSON) — แก้ผ่าน popup 2 ขั้น (SupportJoint) */
function jointBtn(){ return `<input type="hidden" id="sp_bgeo" value=""><div class="sj-bar"><button type="button" class="action-btn sj-open" data-sj-open="B" data-tip="รูปแบบ Bolt จุดต่อ|เปิด popup 2 ขั้น: ① เลือกรูปแบบการจัด Bolt ② ป้อน/แก้ขนาด ระยะ และพิกัด X/Y ของแต่ละดอก — ตรวจ AISC J3.3–J3.10 อัตโนมัติ (หรือดับเบิลคลิกสัญลักษณ์ 🔩 ที่จุดต่อในผัง)">🔩 รูปแบบ Bolt จุดต่อ…</button><span class="sj-sum" id="sjSum">อย่างง่าย — นับจำนวน Bolt</span></div>`; }
function readGeo(){ const e=$('sp_bgeo'); if(!e||!e.value) return null; try{ const g=JSON.parse(e.value); return g&&g.pat&&g.pat!=='std'&&Array.isArray(g.pts)&&g.pts.length?g:null; }catch(x){ return null; } }
/* แสดงตัวเลือกแกนเฉพาะ H / Channel (หน้าตัดสมมาตรไม่มีผล) */
function axVis(g){ const w=$('sp_axw_'+g), t=$('sp_t_'+g); if(w&&t) w.style.visibility=(t.value==='H'||t.value==='C')?'':'hidden'; }
const axOf=g=>{ const e=$('sp_ax_'+g), t=$('sp_t_'+g); return e&&t&&(t.value==='H'||t.value==='C')?e.value:'major'; };
function fillSecSel(g,pick){
  const type=$('sp_t_'+g).value, list=SE.sectionsOfTypes([type]);
  const sel=$('sp_s_'+g); const prev=pick||sel.value;
  sel.innerHTML=list.map(s=>`<option value="${s.name}">${s.name} (${s.w.toFixed(1)} kg/m)</option>`).join('');
  if(list.some(s=>s.name===prev)) sel.value=prev;
}
function setModeUI(){
  document.querySelectorAll('.sp-mode').forEach(b=>b.classList.toggle('active',b.dataset.mode===st.mode));
  const design=st.mode==='design';
  $('spModeHint').innerHTML=design?'🔧 <b>โหมดวิเคราะห์และออกแบบ:</b> ป้อนระยะ วัสดุ และแรง — โปรแกรมวิเคราะห์ 2D แล้วเลือก<b>หน้าตัดเบาที่สุดที่ผ่าน</b> ความหนาแผ่นเหล็ก ขนาดรอยเชื่อม และจำนวน/ขนาด Bolt ให้อัตโนมัติ (ค่าในช่องจะถูกเติมผลที่ออกแบบได้) · ช่องจุดต่อที่ 🔓 = โปรแกรมกำหนดด้วยค่ามาตรฐาน, แก้ค่าเองจะ 🔒 ช่องนั้น'
    :'✍️ <b>โหมดป้อนค่าเองและตรวจสอบ:</b> เลือกหน้าตัดเอง — ช่องจุดต่อที่ 🔓 ยังจัดอัตโนมัติด้วยค่ามาตรฐาน กด 🔒 หรือแก้ค่าเพื่อกำหนดเอง โปรแกรมตรวจสอบทุกรายการ พร้อมแสดงผ่าน/ไม่ผ่าน';
  document.querySelectorAll('#spSecs select[id^="sp_s_"]').forEach(s=>s.classList.toggle('sp-autofill',design));
}

/* v2.9.3 แบบ 6 — ค่าแผ่นเหล็กตามสเก็ตช์ (15×15×0.6 cm, Anchor 1 ต่อแถว) ล็อกไว้เมื่อเข้าแบบ 6 · คืนค่าเดิมเมื่อออก */
const esc6=x=>String(x).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
function tplSwitch(from,to){
  if(from===to) return; const Tf=SE.TEMPLATES[from]||{}, Tt=SE.TEMPLATES[to]||{};
  if(Tf.plateDef){ st.plateKeep=st.plateKeep||{}; const keep={};
    Object.keys(Tf.plateDef).forEach(id=>{ const e=$(id); if(e) keep[id]={v:e.value,lock:!!st.lock[id]}; }); st.plateKeep[from]=keep;
    const prev=(st.platePrev||{}); Object.keys(Tf.plateDef).forEach(id=>{ const e=$(id), p=prev[id]; if(!e) return; if(p){ e.value=p.v; if(p.lock) st.lock[id]=true; else delete st.lock[id]; } else delete st.lock[id]; }); }
  if(Tt.plateDef){ const prev={}; Object.keys(Tt.plateDef).forEach(id=>{ const e=$(id); if(e) prev[id]={v:e.value,lock:!!st.lock[id]}; }); st.platePrev=prev;
    const kept=(st.plateKeep||{})[to];
    Object.entries(Tt.plateDef).forEach(([id,v])=>{ const e=$(id); if(!e) return; const k=kept&&kept[id]; e.value=k?k.v:v; if(!k||k.lock) st.lock[id]=true; else delete st.lock[id]; }); }
  if((Tf.plateDef||Tt.plateDef)&&window.SupportConn&&SupportConn.paintLocks) SupportConn.paintLocks();
}
/* v2.14.0 กลุ่มท่อประปา (water) — ไม่ใช้ชุด NFPA 13 · ตรวจระยะยึด/ขนาดเหล็กแขวนตามข้อกำหนดงานระบบประปา หมวดการแขวนโยงท่อ (§20) */
const isWater=t=>!!((SE.TEMPLATES||{})[t||st.tpl]||{}).water, isNF=t=>{ const T=(SE.TEMPLATES||{})[t||st.tpl]||{}; return !T.water&&!T.rack; };
const nomIn=nm=>{ const m=String(nm||'').replace(/in|"/g,'').match(/^(\d*)\s*([¼½¾])?$/); if(!m) return parseFloat(nm)||0; return (+m[1]||0)+({'¼':.25,'½':.5,'¾':.75}[m[2]]||0); };
function waterRule(nm,span){ const d=nomIn(nm), rod=d<=3?'3/8"':d<=5?'1/2"':d<=6?'5/8"':'3/4"', rodMM=d<=3?9.5:d<=5?12.7:d<=6?15.9:19.1, smax=2.0, okS=(+span||0)<=smax+1e-9;
  return {d,rod,rodMM,smax,okS,vert:d>=3?'ท่อ ≥ 3": ยึดอย่างน้อย 1 จุดต่อครึ่งความยาวท่อ (§20.1.1)':'ท่อ ≤ 2½": ยึดทุกระยะไม่เกิน 1.20 ม. (§20.1.2)'}; }
/* v2.9.3 ตัวช่วยน้ำหนักท่อดับเพลิง (แบบ 6): ขนาดท่อ Sch40 + ระยะห่างจุดแขวน → D = (ท่อ + น้ำ) × ระยะ */
function pipeUI(){
  const box=$('spPipe'); if(!box) return; const T=SE.TEMPLATES[st.tpl];
  if(!T.pipe){ box.innerHTML=''; return; }
  const W=!!T.water, d0=W?'2in':'6in';
  box.innerHTML=`<div class="sp-pipe"><h3>💧 ตัวช่วยน้ำหนักท่อ${W?'ประปา (ท่อเหล็กอาบสังกะสี/ท่อเหล็กเต็มน้ำ)':'ดับเพลิง'} (${esc6(T.name)})</h3>
   <div class="row3"><div class="field"><label>ขนาดท่อเหล็ก (ASME B36.10M)</label><select id="sp_pipe">${opts(pipeSizeOpts(),d0)}</select></div>
   <div class="field"><label>Schedule ท่อ</label><select id="sp_psch">${opts(pipeSchOpts(d0),'40')}</select></div>
   <div class="field"><label>ระยะห่างจุดแขวน (ม.)${W?' — ท่อเหล็กแนวนอน ≤ 2.0 ม. (§20.2.1)':''}</label><input type="number" id="sp_pspan" value="${W?'2.0':'4.6'}" step="0.1" min="0.5"></div>
   <div class="field"><label>L — น้ำหนักจรติดตั้ง/ซ่อมบำรุง (kg)</label><input type="number" id="sp_pLL" value="${W?'50':'115'}" step="5"></div></div>
   <div class="spm-pipe">🧱 จุดยึดแผ่น A: <span id="spPipeMnt"></span> <button type="button" class="action-btn spm-open" data-spm-open="0">⚙️ เลือก/แก้จุดยึด… (คาน/เสา/ผนัง คอนกรีต · คาน/เสาเหล็ก · ยึดข้าง/วางบน)</button></div>
   <div id="spPipeOut" class="hint"></div>
   <button type="button" class="action-btn" id="spPipeGo" data-tip="ใช้ค่าน้ำหนักท่อ|เติม D = (น้ำหนักท่อ + น้ำ) × ระยะห่างจุดแขวน และ L ลงในตารางแรงทุกจุดรับท่อ แล้วคำนวณใหม่">⬇️ ใช้ค่านี้เป็นแรงที่${T.loadKeys&&T.loadKeys.length>1?'ทุกจุดรับท่อ':'จุด P'}</button></div>`;
  pipeOut();
}
/* v2.9.5 ตัวเลือกจากตารางมาตรฐาน ASME B36.10M */
const pipeKey=r=>r[0].replace('"','in');
function pipeSizeOpts(){ return SE.PIPE_TBL.map(r=>[pipeKey(r),r[0]+' (OD '+r[1].toFixed(1)+' มม.)']); }
function pipeSchOpts(nm){ const r=SE.PIPE_TBL.find(x=>pipeKey(x)===nm||x[0]===nm)||SE.PIPE_TBL[0];
  return ['10','40','80'].map(sc=>[sc,`Sch ${sc}${sc==='40'?' (STD)':sc==='80'?' (XS)':' (ผนังบาง)'} · t ${r[2][sc][0].toFixed(2)} มม. · ${r[2][sc][1].toFixed(2)} kg/m`]); }
function pipeTbl(k,nm,sc){ const cell=(r,c)=>{ const v=r[2][c], ID=r[1]-2*v[0], ww=Math.PI/4*ID*ID*1e-3, on=pipeKey(r)===nm&&String(sc)===c;
    return `<td class="sp-ptc${on?' on':''}" data-ptk="${k}" data-pp="${pipeKey(r)}" data-ps="${c}" title="เลือก ${r[0]} Sch ${c}">${v[0].toFixed(2)} · <b>${v[1].toFixed(2)}</b> · ${(v[1]+ww).toFixed(2)}</td>`; };
  return `<table class="sp-table sp-ptbl"><thead><tr><th rowspan="2">ขนาด</th><th rowspan="2">OD (มม.)</th><th colspan="3">t (มม.) · ท่อเปล่า (kg/m) · ท่อเต็มน้ำ (kg/m) — คลิกเพื่อเลือก</th><th rowspan="2">ระยะแขวน สูงสุด (ม.)</th></tr><tr><th>Sch 10</th><th>Sch 40 (STD)</th><th>Sch 80 (XS)</th></tr></thead><tbody>${
    SE.PIPE_TBL.map(r=>`<tr><td><b>${r[0]}</b></td><td>${r[1].toFixed(2)}</td>${cell(r,'10')}${cell(r,'40')}${cell(r,'80')}<td>${r[3]}</td></tr>`).join('')}</tbody></table>
    <div class="hint">ที่มา: ${esc6(SE.PIPE_SRC)} · น้ำ = π/4·ID²·1000 (ID = OD − 2t)</div>`; }
let ptOpen=null;
function pipeCalc(){ const W=isWater(); return SE.pipeWeight(($('sp_pipe')||{}).value||(W?'2in':'6in'),num('sp_pspan',W?2.0:4.6),($('sp_psch')||{}).value||'40'); }
function pipeOut(){ const o=$('spPipeOut'); if(!o) return; const w=pipeCalc(), LL=num('sp_pLL',isWater()?50:115), Pn=5*w.D+113.4;
  if(isWater()){ const r=waterRule(w.name,w.span);
    o.innerHTML=`ท่อ ${esc6(w.name)} Sch ${w.sch}: OD ${w.OD} · t ${w.t} · ID ${w.ID.toFixed(1)} มม. → ท่อเปล่า (ตาราง ASME B36.10M) = <b>${w.ws.toFixed(2)}</b> kg/m · น้ำ π/4·ID²·1000 = <b>${w.ww.toFixed(2)}</b> kg/m · รวม <b>${w.w.toFixed(2)}</b> kg/m<br>
     D = ${w.w.toFixed(2)} × ${w.span} ม. = <b>${w.D.toFixed(1)} kg</b> · L = <b>${LL} kg</b> → ตารางแรงใช้ชุด ASD/LRFD ปกติ (1.4D · 1.2D+1.6L = ${(1.2*w.D+1.6*LL).toFixed(1)} kg) ไม่ใช้ชุด NFPA 13<br>
     ตรวจข้อกำหนดงานระบบประปา หมวดการแขวนโยงท่อ: ระยะยึดท่อเหล็กแนวนอน ${w.span} ม. ${r.okS?'≤':'>'} ${r.smax.toFixed(2)} ม. (§20.2.1) → <b class="${r.okS?'sp-ok':'sp-warn'}">${r.okS?'ผ่าน ✔':'ไม่ผ่าน ✖ ลดระยะแขวน'}</b> · เหล็กแขวน/ยูโบลท์ขั้นต่ำ ท่อ ${r.d}" → <b>${r.rod}</b> (Ø ${r.rodMM} มม., §20.4) · ท่อยืน: ${r.vert} · ห้ามแขวนด้วยโซ่/ลวด และห้ามแขวนจากท่ออื่น (§20.5)`;
    return; }
  o.innerHTML=`ท่อ ${esc6(w.name)} Sch ${w.sch}: OD ${w.OD} · t ${w.t} · ID ${w.ID.toFixed(1)} มม. → ท่อเปล่า (ตาราง ASME B36.10M) = <b>${w.ws.toFixed(2)}</b> kg/m · น้ำ π/4·ID²·1000 = <b>${w.ww.toFixed(2)}</b> kg/m · รวม <b>${w.w.toFixed(2)}</b> kg/m<br>
   D = ${w.w.toFixed(2)} × ${w.span} ม. = <b>${w.D.toFixed(1)} kg</b> · L = <b>${LL} kg</b>${w.span>w.smax?` · <span class="sp-warn">⚠ ระยะแขวน ${w.span} ม. เกินค่าทั่วไปของท่อขนาดนี้ (${w.smax} ม.)</span>`:''}<br>
   อ้างอิงเกณฑ์ชิ้นส่วนแขวนท่อดับเพลิง (NFPA 13): ต้องรับได้ ≥ 5 × น้ำหนักท่อเต็มน้ำ + 250 lb = 5 × ${w.D.toFixed(1)} + 113.4 = <b>${Pn.toFixed(0)} kg</b> (ใช้ตรวจเกลียวแขวน/อุปกรณ์แขวนแยกต่างหาก)`; }
function pipeApply(){ const w=pipeCalc(), T=SE.TEMPLATES[st.tpl], ks=(T.loadKeys||[['P']]).map(x=>x[0]), set=(k,c,v)=>{ const i=document.querySelector(`#supportApp .sp-ld[data-k="${k}"][data-c="${c}"]`); if(i) i.value=v; };
  ks.forEach(k=>{ set(k,'D',Math.round(w.D)); set(k,'L',num('sp_pLL',115)); }); compute(); }

/* ---------------- v2.10.0 อุปกรณ์รับท่อ + วัสดุที่เลือกได้ (ข้อมูลเก็บใน <input id="sp_dev"> JSON ต่อแบบ) ---------------- */
function devAll(){ try{ const v=JSON.parse(($('sp_dev')||{}).value||'{}'); return v&&typeof v==='object'?v:{}; }catch(e){ return {}; } }
function devCur(){ return window.SupportPipe?SupportPipe.merge(st.tpl,devAll()[st.tpl]):null; }
function devSave(d){ const a=devAll(); a[st.tpl]=d; const e=$('sp_dev'); if(e) e.value=JSON.stringify(a); }
/* น้ำหนักท่อเต็มน้ำต่อเมตร (สำหรับ Sway: W = w × L_z) จากแถวท่อของจุดนั้น หรือ ตัวช่วยน้ำหนักท่อ */
function pwOf(k){ try{ const o=ldtGet(k); if(o.t!=='gen'){ const c=ldtCalc(o); return {w:c.w.w*c.n}; } }catch(e){} return null; }
const DVF={ hanger:[['rate','พิกัด Clevis จากผู้ผลิต (kg, 0 = ไม่ตรวจ)',0,10]],
  spring:[['sk','ค่าคงที่สปริง k (kg/cm)',50,1],['sD','ระยะเคลื่อนตัว Δ เย็น→ร้อน (cm, + ขึ้น)',1.5,0.1],['smin','ช่วงทำงานต่ำสุด (kg)',0,10],['smax','ช่วงทำงานสูงสุด (kg, 0 = ไม่ตรวจ)',0,10]],
  ubolt:[['up','แรงยกท่อ (kg, ค่าใช้งาน)',0,5]],
  shoe:[['hs','Shoe สูง h_s (cm)',10,1],['Ls','Shoe ยาว L_s (cm)',30,1],['tw','web หนา t_w (cm)',0.9,0.1],['w','รอยเชื่อม w (cm)',0.6,0.1]],
  ptfe:[['pB','PTFE กว้าง (cm)',10,1],['pN','PTFE ยาว (cm)',15,1]],
  roller:[['rate','พิกัด Roller (kg, 0 = ไม่ตรวจ)',0,10]],
  guide:[['gf','แรงกันข้าง = × D',0.3,0.05],['hg','ฉากสูง h_g (cm)',10,1],['Lg','ฉากยาว L_g (cm)',15,1],['gt','ฉากหนา t (cm)',0.6,0.1],['gb','ระยะรอยเชื่อม b (cm)',5,0.5]],
  stop:[['Fa','แรง Anchor ตามแนวท่อ F_a (kg)',0,10]] };
function devFields(o){ const t=o.t, L=[]; if(t==='hanger') L.push(...DVF.hanger); if(t==='spring') L.push(...DVF.spring,...DVF.hanger);
  if(t==='ubolt') L.push(...DVF.ubolt); if(['rest','ptfe','roller','guide','stop'].indexOf(t)>=0) L.push(...DVF.shoe); if(t==='ptfe') L.push(...DVF.ptfe); if(t==='roller') L.push(...DVF.roller);
  if(t==='guide'||t==='stop') L.push(...DVF.guide); if(t==='stop') L.push(...DVF.stop); return L; }
function devUI(){ const box=$('spDev'); if(!box||!window.SupportPipe) return; const SP=SupportPipe, d=devCur(), T=SE.TEMPLATES[st.tpl], nw=!!T.loadKeys;
  const sel=(f,list,v,pt)=>`<select ${pt?`data-dvk="${pt}"`:''} data-dv="${f}" class="sp-dvf">${opts(list,v)}</select>`, inp=(f,v,stp,pt)=>`<input type="number" ${pt?`data-dvk="${pt}"`:''} data-dv="${f}" class="sp-dvf" value="${v}" step="${stp}">`;
  const keys=Object.keys(d.pts), lab=k=>((T.loadKeys||[]).find(x=>x[0]===k)||[k,k])[1];
  const rows=keys.map(k=>{ const o=d.pts[k], sh=['rest','ptfe','roller','guide','stop'].indexOf(o.t)>=0;
    return `<tr class="sp-dvrow" data-k="${k}"><td><b>${esc6(lab(k))}</b></td><td>${sel('t',SP.DEVICES,o.t,k)}</td><td>${sh?sel('fr',Object.entries(SP.FRICTION).map(([a,b])=>[a,b.n+' μ '+b.mu]),o.fr,k):'—'}${o.t==='ptfe'?'<br>'+sel('ptfe',Object.entries(SP.PTFE_TYPES).map(([a,b])=>[a,b.n+' '+b.fb+' ksc']),o.ptfe,k):''}${o.t==='ubolt'?sel('uD',SP.ROD_DIA.map(x=>[x,'U-bolt M'+x]),o.uD,k):''}</td>
      <td class="sp-dvin">${devFields(o).map(([f,l,,stp])=>`<label>${l}${inp(f,o[f],stp,k)}</label>`).join('')||'—'}</td></tr>`; }).join('');
  box.innerHTML=`<details class="sp-dev" ${nw?'open':''}><summary>🔩 อุปกรณ์รับท่อ / วัสดุ (Pipe attachments — ${nw?'แบบนี้ใช้งานอยู่':'เลือกใช้ได้ทุกแบบ'})</summary>
   <div class="row3"><div class="field"><label>วัสดุเกลียวแขวน (Hanger rod)</label>${sel('rg',Object.keys(SP.ROD_GRADES),d.rg)}</div>
    <div class="field"><label>ขนาดเกลียวแขวน (Clevis/Spring)</label>${sel('rd',SP.ROD_DIA.map(x=>[x,'M'+x]),d.rd)}</div>
    <div class="field"><label>วัสดุ U-bolt</label>${sel('ug',Object.keys(SP.ROD_GRADES),d.ug)}</div>
    <div class="field"><label>วัสดุ Shoe / Guide / Stop</label>${sel('pm',Object.keys(SE.STEEL_MAT),d.pm)}</div></div>
   ${(st.tpl==='T7'||st.tpl==='T8')?`<div class="row3 sp-sway"><div class="field"><label>Sway brace แผ่นดินไหว (NFPA 13 §18.5)</label>${sel('sway',[['1','ใช้ (Fpw = Cp·1.15W)'],['0','ไม่ใช้']],d.sway?'1':'0')}</div>
    <div class="field"><label>C<sub>p</sub> (NFPA 13 Table 18.5.9.3 ตามค่า S<sub>s</sub>)</label>${inp('Cp',d.Cp,0.05)}</div>
    <div class="field"><label>ระยะโซนรับแรง L<sub>z</sub> (m, ทางขวาง ≤ 12.2)</label>${inp('Lz',d.Lz,0.5)}</div>
    <div class="field"><label>W ในโซน (kg, 0 = คำนวณจากท่อ)</label>${inp('wz',d.wz,10)}</div></div>`:''}
   ${BT(st.tpl)==='T9'?`<div class="row3"><div class="field"><label>ตรวจเสารับแรงตามแนวท่อ (นอกระนาบ)</label>${sel('oop',[['1','ตรวจ (ฐานยึดแน่น = เสาคานยื่น)'],['0','ไม่ตรวจ (มีค้ำยันตามยาว)']],d.oop?'1':'0')}</div></div>`:''}
   <table class="sp-table sp-dvtbl"><thead><tr><th>จุดรับท่อ</th><th>อุปกรณ์ (MSS SP-58)</th><th>ผิวสัมผัส / ชนิด</th><th>ขนาด / ค่า</th></tr></thead><tbody>${rows}</tbody></table>
   <p class="hint">μ ตามตาราง (แก้โดยเลือกผิวสัมผัส) · Guide: แรงกันข้างในระนาบ = ค่าที่ป้อน × D (คูณตัวคูณ D) · แรงตามแนวท่อ μN / F<sub>a</sub> ส่งตรวจเสา Pipe rack นอกระนาบ · Spring: แรงออกแบบโครง = max(W<sub>cold</sub>, W<sub>hot</sub>) · ตรวจอุปกรณ์ด้วย LRFD φ กับชุดแรงประลัยเดียวกับ Anchor/Bolt + เกณฑ์ NFPA 13 5W + 250 lb</p></details>`; }
function devOn(e){ const t=e.target; if(!t||!t.dataset||t.dataset.dv==null) return false; const d=devCur(), f=t.dataset.dv, k=t.dataset.dvk, v=t.tagName==='SELECT'&&isNaN(+t.value)?t.value:(+t.value);
  if(k){ d.pts[k][f]=(f==='t'||f==='fr'||f==='ptfe')?t.value:v; } else d[f]=(f==='sway'||f==='oop')?t.value==='1':((f==='rg'||f==='ug'||f==='pm')?t.value:v);
  devSave(d); if(e.type==='change'&&(f==='t'||f==='sway')) devUI(); return true; }

/* ---------------- v2.9.5 ชนิดน้ำหนักต่อจุดรับแรง: น้ำหนักทั่วไป / ท่อดับเพลิง / ท่อ + น้ำหนักทั่วไป ----------------
   เก็บใน <input id="sp_ldt"> JSON {T1:{P:{t,pipe,n,span,LL,crit,aD,aL}}} → บันทึก/เปิดงานไปกับ snapshot เดิม
   ท่อ: W = n × (เหล็ก + น้ำ) kg/m × ระยะห่างจุดแขวน · LRFD: D = W, L = น้ำหนักติดตั้ง/ซ่อมบำรุง
   NFPA 13 (hanger): ชิ้นส่วนแขวนต้องรับ ≥ 5 × น้ำหนักท่อเต็มน้ำ + 250 lb (113.4 kg) → D = 5W + 113.4, L = 0 */
const LDT_T=[['gen','น้ำหนักทั่วไป (ป้อน D/L เอง)'],['pipe','💧 ท่อดับเพลิง (คำนวณจากท่อ)'],['mix','💧 ท่อ + น้ำหนักทั่วไปเพิ่ม']];
const ldtT=()=>{ const T=(SE.TEMPLATES||{})[st.tpl]||{}; return T.water?[LDT_T[0],['pipe','💧 ท่อประปา (คำนวณจากท่อเต็มน้ำ)'],LDT_T[2]]:T.rack?[LDT_T[0],['pipe','🏭 ท่อในโรงงาน (คำนวณจากท่อเต็มน้ำ)'],LDT_T[2]]:LDT_T; };
const LDT_DEF={t:'gen',pipe:'4in',sch:'40',n:1,span:4.0,LL:115,aD:0,aL:0};
/* v2.9.5 ชุด Load Combination เฉพาะกรณีมีท่อดับเพลิง: S = ออกแบบโครงเหล็ก (Member) · B = ออกแบบแผ่นยึด/รอยเชื่อม/Bolt/Anchor
   lrfd = ชุด LRFD ปกติ (1.4D · 1.2D+1.6L, D = ท่อเต็มน้ำ W) · nfpa = ชุด NF (ท่อ 1.0×(5W+250 lb) ไม่คูณ factor) · env = ค่ามากกว่าของทั้งสอง */
const CBSET_T=[['lrfd','ASCE 7 LRFD: 1.4D · 1.2D+1.6L (D = ท่อเต็มน้ำ W)'],['nfpa','NFPA 13: 1.0 × (5W + 250 lb) ไม่คูณ factor'],['env','ค่ามากกว่าของ LRFD กับ NFPA 13']];
const CBSET_DEF={S:'lrfd',B:'nfpa'};
function ldtAll(){ try{ const v=JSON.parse(($('sp_ldt')||{}).value||'{}'); return v&&typeof v==='object'?v:{}; }catch(e){ return {}; } }
/* v2.9.5 แบบ 6: ค่าเริ่มต้นท่อของจุดที่ยังไม่เคยตั้ง = ตามตัวช่วยท่อดับเพลิงของแบบ (6" Sch40 @4.6 ม.) ไม่ให้ D ลดเองเมื่อสลับเป็น 💧 */
function ldtDef(){ const d=Object.assign({},LDT_DEF), p=$('sp_pipe'); if(p&&p.value){ d.pipe=p.value; d.sch=($('sp_psch')||{}).value||'40'; d.span=num('sp_pspan',4.6); d.LL=num('sp_pLL',115); } return d; }
function ldtGet(k){ return Object.assign(ldtDef(),(ldtAll()[st.tpl]||{})[k]||{}); }
function ldtSet(k,o){ const a=ldtAll(); a[st.tpl]=Object.assign({},a[st.tpl]||{},{[k]:o}); const e=$('sp_ldt'); if(e) e.value=JSON.stringify(a); }
function cbGet(){ return Object.assign({},CBSET_DEF,(ldtAll()[st.tpl]||{})._cb||{}); }
const cbLab=v=>(CBSET_T.find(x=>x[0]===v)||CBSET_T[0])[1];
function ldtCalc(o){ const w=SE.pipeWeight(o.pipe,+o.span,o.sch), n=Math.max(1,Math.round(+o.n)||1), W=n*w.D, nf=5*W+113.4;
  let D=W, L=+o.LL||0; if(o.t==='mix'){ D+=(+o.aD||0); L+=(+o.aL||0); }
  return {w,n,W,nf,D:+D.toFixed(1),L:+L.toFixed(1),lr:1.2*W+1.6*(+o.LL||0)}; }
function ldtTxt(o,c){ const w=c.w;
  return `ท่อ ${esc6(w.name)} Sch ${w.sch} (OD ${w.OD} · t ${w.t} · ID ${w.ID.toFixed(1)} มม.): ท่อเปล่า (ตาราง ASME B36.10M) ${w.ws.toFixed(2)} + น้ำ π/4·ID²·1000 = ${w.ww.toFixed(2)} → <b>${w.w.toFixed(2)} kg/m</b><br>`+
    `W = ${c.n} ท่อ × ${w.w.toFixed(2)} × ${w.span} ม. = <b>${c.W.toFixed(1)} kg</b> (ท่อเต็มน้ำต่อจุดแขวน)${w.span>w.smax?` · <span class="sp-warn">⚠ ระยะแขวนเกินค่าทั่วไปของท่อขนาดนี้ (${w.smax} ม.)</span>`:''}<br>`+
    `ชุด LRFD (ตารางแรง): D = W = ${c.W.toFixed(1)} kg · L = ${(+o.LL||0)} kg (ติดตั้ง/ซ่อมบำรุง)`+(o.t==='mix'?` · บวกน้ำหนักทั่วไป D ${+o.aD||0} / L ${+o.aL||0} kg`:'')+` → <b>D = ${c.D} kg · L = ${c.L} kg</b> · 1.2D+1.6L ของท่อ = ${c.lr.toFixed(1)} kg<br>`+
    (!isNF()?`ท่อ${isWater()?'ประปา':''}ในกลุ่มนี้ใช้ชุด ASD/LRFD ปกติ (ไม่ใช้ชุด NFPA 13)`+(isWater()?(r=>` · ระยะแขวน ${w.span} ม. ${r.okS?'≤ 2.00 ม. ผ่าน ✔':'> 2.00 ม. ✖'} (§20.2.1) · เหล็กแขวนขั้นต่ำ ${r.rod} (§20.4)`)(waterRule(w.name,w.span)):''):
    `ชุด NF (NFPA 13 ชิ้นส่วนแขวน ≥ 5W + 250 lb, ไม่คูณ factor): 5 × ${c.W.toFixed(1)} + 113.4 = <b>${c.nf.toFixed(1)} kg</b>`+(o.t==='mix'?` + น้ำหนักทั่วไป 1.2×${+o.aD||0} + 1.6×${+o.aL||0}`:''))+
    (isNF()&&c.nf<c.lr?` · <span class="sp-warn">⚠ NFPA 13 น้อยกว่า 1.2D+1.6L ของท่อ — แนะนำเลือกชุด “ค่ามากกว่า”</span>`:''); }
/* แรงชุด NF ต่อจุด: ใช้ combo f:{D:1.2,L:1.6} จึงเก็บ D' = (5W+113.4)/1.2 + aD → 1.2D' = 5W+113.4 + 1.2aD, L' = aL */
function fpCfg(loads){ const rows=[...document.querySelectorAll('#spLoads select.sp-ldt')].map(s=>s.dataset.k).filter(k=>ldtGet(k).t!=='gen');
  if(!rows.length||!isNF()) return {on:false};
  const cb=cbGet(), ln=JSON.parse(JSON.stringify(loads||{})), pts=[];
  rows.forEach(k=>{ const o=ldtGet(k), c=ldtCalc(o), q=ln[k]=ln[k]||{D:0,L:0,H:0}; q.D=+(c.nf/1.2+(o.t==='mix'?(+o.aD||0):0)).toFixed(3); q.L=o.t==='mix'?(+o.aL||0):0; pts.push({k,W:c.W,nf:c.nf,lr:c.lr}); });
  return {on:true,S:cb.S,B:cb.B,loadsNF:ln,pts}; }
const NF_COMBO={id:'NF',name:'NF: NFPA 13 — ท่อ 1.0×(5W+250 lb) + อื่น ๆ 1.2D+1.6L',f:{D:1.2,L:1.6},fD:1.2,fL:1.6,ult:true,type:'ult',nf:true,ref:'NFPA 13 §17.1.3 hanger (ไม่คูณ factor ส่วนท่อ)'};
/* ข้อความชุดที่ใช้ (รายงาน/คู่มือ) */
function fpInfo(cfg){ const f=cfg&&cfg.fp; if(!f||!f.on) return '';
  return `<p class="dc-ldw"><b>ท่อดับเพลิง — แยกชุด Load Combination</b><br>ออกแบบโครงเหล็ก (Member + ระยะแอ่น): <b>${esc6(cbLab(f.S))}</b><br>ออกแบบแผ่นยึด · รอยเชื่อม · Bolt · Anchor: <b>${esc6(cbLab(f.B))}</b>`+
    (f.B!=='lrfd'?`<br><span class="sp-warn">หมายเหตุ ACI 318-25 §17.5.1 / §5.3: ค่า φ ของ Anchor สอบเทียบกับแรงประลัยที่คูณ factor แล้ว — แรง NFPA 13 (5W + 250 lb) เป็นเกณฑ์ความแข็งแรงชิ้นส่วนแขวนของ NFPA ไม่ใช่ load combination ของ ACI/ASCE 7 · ใช้ได้เมื่อมากกว่า 1.2D+1.6L (ท่อทั่วไป W > ~19 kg/จุด) · เป็นการเลือกเกณฑ์ของผู้ออกแบบ</span>`:'')+
    `<br>ตารางท่อ: ${esc6(SE.PIPE_SRC)}`+f.pts.map(x=>`<br>จุด ${esc6(x.k)}: NF = ${x.nf.toFixed(1)} kg · 1.2D+1.6L ท่อ = ${x.lr.toFixed(1)} kg${x.nf<x.lr?' ⚠ NF น้อยกว่า':''}`).join('')+'</p>'; }
function ldtApply(k){ const o=ldtGet(k), tr=document.querySelector(`#spLoads tr.sp-ldp[data-k="${k}"]`);
  const sD=document.querySelector(`#supportApp .sp-ld[data-k="${k}"][data-c="D"]`), sL=document.querySelector(`#supportApp .sp-ld[data-k="${k}"][data-c="L"]`);
  const pipe=o.t!=='gen'; [sD,sL].forEach(i=>{ if(i){ i.readOnly=pipe; i.title=pipe?'คำนวณจากท่อดับเพลิง — แก้ที่แถวรายละเอียดท่อด้านล่าง':''; } });
  if(!pipe) return null; const c=ldtCalc(o); if(sD) sD.value=c.D; if(sL) sL.value=c.L; const t=tr&&tr.querySelector('.sp-ldw'); if(t) t.innerHTML=ldtTxt(o,c); return c; }
function ldtPaint(){ const tb=$('spLoads'); if(!tb) return; tb.querySelectorAll('tr.sp-ldp,tr.sp-cbrow').forEach(r=>r.remove()); let any=false;
  tb.querySelectorAll('select.sp-ldt').forEach(s=>{ const k=s.dataset.k, o=ldtGet(k); s.value=o.t;
    if(o.t!=='gen'){ any=true; const tr=document.createElement('tr'); tr.className='sp-ldp'; tr.dataset.k=k; const f=(fd,lab,ctl)=>`<label class="sp-ldf-w"><span>${lab}</span>${ctl}</label>`;
      tr.innerHTML=`<td colspan="5"><div class="sp-ldfs">${f('pipe','ขนาดท่อเหล็ก (ASME B36.10M)',`<select class="sp-ldf" data-k="${k}" data-f="pipe">${opts(pipeSizeOpts(),o.pipe)}</select>`)}
        ${f('sch','Schedule ท่อ (t · kg/m จากตาราง)',`<select class="sp-ldf" data-k="${k}" data-f="sch">${opts(pipeSchOpts(o.pipe),String(o.sch))}</select>`)}
        ${f('n','จำนวนท่อที่แขวน (ท่อ)',`<input type="number" class="sp-ldf" data-k="${k}" data-f="n" value="${o.n}" min="1" step="1">`)}
        ${f('span','ระยะห่างจุดแขวน (ม.)',`<input type="number" class="sp-ldf" data-k="${k}" data-f="span" value="${o.span}" min="0.5" step="0.1">`)}
        ${f('LL','L ติดตั้ง/ซ่อมบำรุง (kg)',`<input type="number" class="sp-ldf" data-k="${k}" data-f="LL" value="${o.LL}" step="5">`)}
        ${o.t==='mix'?f('aD','D ทั่วไปเพิ่ม (kg)',`<input type="number" class="sp-ldf" data-k="${k}" data-f="aD" value="${o.aD}" step="5">`)+f('aL','L ทั่วไปเพิ่ม (kg)',`<input type="number" class="sp-ldf" data-k="${k}" data-f="aL" value="${o.aL}" step="5">`):''}</div>
        <details class="sp-ptd" data-k="${k}"${ptOpen===k?' open':''}><summary>📋 ตารางท่อเหล็กมาตรฐาน ASME B36.10M — คลิกช่องเพื่อเลือกขนาด + Schedule</summary>${pipeTbl(k,o.pipe,o.sch)}</details>
        <div class="hint sp-ldw"></div></td>`;
      s.closest('tr').after(tr); }
    ldtApply(k); });
  if(any){ const cb=cbGet(), tr=document.createElement('tr'); tr.className='sp-cbrow';
    const sel=f=>`<select class="sp-cbs" data-f="${f}">${opts(CBSET_T,cb[f])}</select>`;
    tr.innerHTML=`<td colspan="5"><div class="sp-cbset"><b>💧 ชุด Load Combination (มีท่อดับเพลิง — เลือกให้อัตโนมัติแล้ว)</b><div class="sp-ldfs"><label class="sp-ldf-w"><span>ออกแบบโครงเหล็ก (Member)</span>${sel('S')}</label><label class="sp-ldf-w"><span>ออกแบบแผ่นยึด/รอยเชื่อม/Bolt/Anchor</span>${sel('B')}</label></div>
      <div class="hint">ชุด NF = NFPA 13 ชิ้นส่วนแขวนรับ 5W + 250 lb (113.4 kg) แบบไม่คูณ factor · น้ำหนักทั่วไปอื่นในชุด NF ยังคูณ 1.2D+1.6L · ระยะแอ่นใช้ชุดใช้งาน D+L เสมอ</div></div></td>`;
    tb.appendChild(tr); }
  document.dispatchEvent(new CustomEvent('sp-ldt-paint')); }
function ldtOn(e){ const t=e.target; if(!t||!t.classList) return;
  if(t.classList.contains('sp-cbs')){ if(e.type!=='change') return; const a=ldtAll(); a[st.tpl]=Object.assign({},a[st.tpl]||{}); a[st.tpl]._cb=Object.assign(cbGet(),{[t.dataset.f]:t.value}); const el=$('sp_ldt'); if(el) el.value=JSON.stringify(a); document.dispatchEvent(new CustomEvent('sp-ldt-paint')); return; }
  if(t.classList.contains('sp-ldt')){ if(e.type!=='change') return; const o=ldtGet(t.dataset.k); o.t=t.value; ldtSet(t.dataset.k,o); ldtPaint(); return; }
  if(t.classList.contains('sp-ldf')){ const k=t.dataset.k, o=ldtGet(k), f=t.dataset.f; o[f]=/^(pipe|sch)$/.test(f)?t.value:(parseFloat(t.value)||0); ldtSet(k,o); if(/^(pipe|sch)$/.test(f)&&e.type==='change') ldtPaint(); else ldtApply(k); } }
/* คลิกช่องในตารางมาตรฐาน → เลือกขนาด + Schedule */
function ptClick(e){ const c=e.target.closest&&e.target.closest('td[data-pp]'); if(!c) return; const k=c.dataset.ptk, o=ldtGet(k); o.pipe=c.dataset.pp; o.sch=c.dataset.ps; ldtSet(k,o); ptOpen=k; ldtPaint(); compute(); }
document.addEventListener('toggle',e=>{ const d=e.target; if(d&&d.classList&&d.classList.contains('sp-ptd')) ptOpen=d.open?d.dataset.k:(ptOpen===d.dataset.k?null:ptOpen); },true);
document.addEventListener('click',e=>{ if(e.target.closest&&e.target.closest('#spLoads td[data-pp]')) ptClick(e); });
/* รายการสำหรับรายงาน/แบบ: [{k,type,txt}] */
function ldtRows(){ return [...document.querySelectorAll('#spLoads select.sp-ldt')].map(s=>{ const k=s.dataset.k, o=ldtGet(k), lab=(LDT_T.find(x=>x[0]===o.t)||LDT_T[0])[1].replace(/^💧 /,'');
  return {k,t:o.t,type:lab,txt:o.t==='gen'?'':ldtTxt(o,ldtCalc(o))}; }); }
/* ---------------- v2.9.3 จุดยึด (Mount) ต่อแผ่นยึด: ชนิดโครงสร้างที่ยึด + ตำแหน่ง + หน้าตัด ---------------- */
/* เก็บใน <input id="sp_mounts"> เป็น JSON {T1:[{type,pos,b,h,t,c,sec,bd,bg}, ...], ...} → บันทึก/เรียก Model ได้ด้วย snapshot เดิม */
function mountsAll(){ try{ return JSON.parse(($('sp_mounts')||{}).value||'{}')||{}; }catch(e){ return {}; } }
function mountsOf(t){ const a=mountsAll()[t||st.tpl]; return Array.isArray(a)?a:[]; }
function setMounts(t,arr){ const all=mountsAll(); all[t]=arr; const e=$('sp_mounts'); if(e) e.value=JSON.stringify(all); }
/* v2.9.11 แบบรอยต่อคอนกรีตที่ส่งกลับจากหน้า Anchor ต่อแผ่นยึด: <input id="sp_anc"> JSON {T1:{'0':rec,'1':rec,'M':rec}} → บันทึก/เรียก Model ได้ด้วย snapshot เดิม */
function ancAll(){ try{ return JSON.parse(($('sp_anc')||{}).value||'{}')||{}; }catch(e){ return {}; } }
function ancRec(key,t){ const a=ancAll()[t||st.tpl]; return a&&a[key]||null; }
function setAncRec(key,rec,t){ const all=ancAll(), k=t||st.tpl; all[k]=Object.assign({},all[k]||{}); if(rec) all[k][key]=rec; else delete all[k][key]; const e=$('sp_anc'); if(e) e.value=JSON.stringify(all); }
/* ใช้แบบรอยต่อกับแผ่นยึด ถ้าแผ่นใน Support ยังตรงกับที่ออกแบบ (B · N · t · Anchor/แถว) → ผังจริงทุกดอก + ed/ed2 ของแผ่นนั้น ; ไม่ตรง = แจ้งเตือน (ไม่ใช้ผัง) */
function adFit(r,pl){ return !!r&&Math.abs(r.B-pl.B)<0.01&&Math.abs(r.N-pl.N)<0.01&&Math.abs(r.tp-pl.tp)<0.001&&(r.nRow|0)===(pl.nPerRow|0)&&(!(+r.fc>0)||!(+pl.fc>0)||Math.abs(r.fc-pl.fc)<1e-6); }   // v2.9.12 f'c จุดยึดเปลี่ยน → ต้องออกแบบรอยต่อใหม่
function adApply(pl,key){ const r=ancRec(key); if(!r) return pl;
  if(adFit(r,pl)){ pl.bn=r.bn.map(q=>q.slice()); pl.ad=r; if(r.grid){ pl.ed=r.ed; pl.ed2=r.ed2; } }
  else pl.adOld=r;
  return pl; }
const isRC=m=>!!(SE.MOUNT_TYPES[(m||{}).type]||SE.MOUNT_TYPES.rcWall).rc;
function mountTxt(m,cfg){ if(!m) return '—'; const nm=SE.mountName(m), at=m.pos==='top'?'บน':'ข้าง';
  if(m.type==='rcWall') return nm+' หนา '+(m.t!=null?m.t:(cfg?cfg.ha:num('sp_ha',20)))+' cm';
  if(isRC(m)) return at+nm+' '+m.b+'×'+m.h+' cm';
  return at+nm+' '+m.sec+' · Bolt '+m.bd; }
/* plate 0 (จุด A) คอนกรีต → ค่า h_a และระยะขอบ c ในช่องกรอก (ใช้ตรวจ/ส่ง Anchor) */
function mountSync(cfg){
  let face='wall'; try{ face=(SE.buildModel(cfg).plates[0]||{}).face||'wall'; }catch(e){}
  const m=SE.mountOf(cfg,0); if(!isRC(m)||m.type==='rcWall') return;
  /* v2.9.9 ไม่เขียนค่าเสา/คาน คสล. ทับช่อง h_a และระยะขอบรอบแผ่น (ช่องนี้เป็นค่าของผนัง/พื้น) — เดิมทำให้จุดยึดผนังอื่น (เช่นจุด D) ได้ระยะขอบ 0 ผิด · ค่าของแต่ละจุดคำนวณจาก mountConcrete ของจุดนั้นเอง */
  return;
}
/* Bolt ยึดแผ่นเข้ากับคาน/เสาเหล็ก (ต่อดอก) — AISC J3 */
function steelBolt(cfg,pd,Tanc,Vanc){ const m=pd.mnt; if(!m||isRC(m)) return null; const sec=SE.SECTIONS[m.sec]; if(!sec) return null;
  const T=Math.max(0,isFinite(Tanc)?Tanc:0), V=Math.abs(isFinite(Vanc)?Vanc:0);
  const r=SE.steelBoltCheck({Tb:T,Vb:V,d:m.bd,grade:m.bg,tp:pd.pl.tp,sec,type:m.type,pos:m.pos,Fu:cfg.mat.Fu,pl:pd.pl}); r.Tb=T; r.Vb=V; return r; }
/* แบบ 6: ป้ายระยะตามตำแหน่ง (ยึดข้าง / วางบน) */
/* v2.9.7 ช่องระยะ EP (ปลายค้ำยัน E → จุดแขวน P) แบบ 6: EP = L − Lb · แก้ EP → L = Lb + EP (คง Lb) · แก้ L หรือ Lb → EP คำนวณใหม่ */
function epSync(){ const e=$('sp_p_EP'), L=$('sp_p_L'), b=$('sp_p_Lb'); if(!e||!L||!b||e===document.activeElement) return; const v=(parseFloat(L.value)||0)-(parseFloat(b.value)||0); e.value=+v.toFixed(2); }
function epInit(){ const P=$('spParams'); if(!P||P.dataset.epOn) return; P.dataset.epOn='1';
  P.addEventListener('input',ev=>{ const t=ev.target; if(t.id==='sp_p_EP'){ const ep=parseFloat(t.value), b=parseFloat(($('sp_p_Lb')||{}).value)||0, L=$('sp_p_L'); if(!(ep>0)||!L) return; L.value=+(b+ep).toFixed(2); L.dispatchEvent(new Event('input',{bubbles:true})); }
    else if(t.id==='sp_p_L'||t.id==='sp_p_Lb') epSync(); });
  P.addEventListener('change',ev=>{ const t=ev.target; if(t.id==='sp_myt'){ ytSet(parseFloat(t.value)); compute(); return; } if(t.id==='sp_p_EP'){ const L=$('sp_p_L'), ep=parseFloat(t.value), b=parseFloat(($('sp_p_Lb')||{}).value)||0; if(L&&ep>0){ L.value=+(b+ep).toFixed(2); L.dispatchEvent(new Event('change',{bubbles:true})); } epSync(); } else if(t.id==='sp_p_L'||t.id==='sp_p_Lb') epSync(); }); }
/* v2.9.7 y_t (กลางแผ่น A → หลังคาน) เก็บใน mounts[0].yt · แสดงเฉพาะแบบ 6 ยึดข้างคาน คสล. */
function ytMount(){ const cfg={tpl:st.tpl,mounts:[mountsOf(st.tpl)[0]||{}]}; return SE.mountOf(cfg,0); }
function ytShow(){ const m=ytMount(); return st.tpl==='T6'&&m.type==='rcBeam'&&m.pos!=='top'; }
function ytN(){ return num('sp_pN',30); }
function ytSync(){ const e=$('sp_myt'); if(!e) return; const f=e.closest('.field'), on=ytShow(); if(f) f.style.display=on?'':'none'; if(!on||e===document.activeElement) return;
  e.value=+SE.beamYt(ytMount(),ytN()).toFixed(1); }
function ytSet(v){ const arr=mountsOf(st.tpl).slice(), m0=Object.assign({},ytMount(),arr[0]||{}); const h=+m0.h||40;
  if(!(v>0)){ delete m0.yt; } else m0.yt=+v; arr[0]=m0; setMounts(st.tpl,arr);
  const n=ytN(), cl=SE.beamYt(m0,n); return {h,cl,v}; }
function relabelParams(){ if(st.tpl!=='T6') return; const top=(mountsOf('T6')[0]||{}).pos==='top';
  const L=top?{a:'ระยะแผ่นยึด → จุดค้ำยันบนเสา (a)',H:'ระยะจุดค้ำยัน → ยอดเสา (H)',Lb:'ระยะเสา → ปลายค้ำยันบนแขน (Lb)',L:'ระยะเสา → จุดแขวนท่อ = ปลายแขน (L)'}:null;
  SE.TEMPLATES.T6.params.forEach(([k,lab])=>{ const e=document.querySelector(`#spParams label[data-pk="${k}"]`); if(e) e.textContent=(L?L[k]:lab)+', cm'; }); }
/* ขอบเขตชิ้นส่วนรองรับ (พิกัดแบบจำลอง cm) สำหรับมาตราส่วนผัง 2D */
function mountBox(cfg,md){ let b=null; const add=(a,c,d,e)=>{ b=b?[Math.min(b[0],a),Math.min(b[1],c),Math.max(b[2],d),Math.max(b[3],e)]:[a,c,d,e]; };
  (md.plates||[]).forEach((pl,k)=>{ const m=pl.mnt||SE.mountOf(cfg,k), n=md.nodes.find(x=>x.id===pl.node); if(!n||m.type==='rcWall') return; const s=SE.SECTIONS[m.sec]||{};
    if(pl.face==='wall'){ if(m.type==='rcBeam'){ const yt=SE.beamYt(m,(cfg.plate||{}).N); add(n.x-m.b,n.y+yt-m.h,n.x,n.y+yt); } else if(m.type==='rcCol') add(n.x-m.h,n.y,n.x,n.y); else if(m.type==='stBeam') add(n.x-s.tw/2-s.bf/2,n.y-s.d/2,n.x,n.y+s.d/2); else add(n.x-s.d,n.y,n.x,n.y); }
    else { const af=pl.face==='ceil'?(p,q,r2,t)=>add(p,2*n.y-t,r2,2*n.y-q):add; if(m.type==='rcBeam') af(n.x-m.b/2,n.y-m.h,n.x+m.b/2,n.y); else if(m.type==='rcCol') af(n.x-m.b/2,n.y,n.x+m.b/2,n.y); else if(m.type==='stBeam') af(n.x-s.bf/2,n.y-s.d,n.x+s.bf/2,n.y); else af(n.x-s.d/2,n.y,n.x+s.d/2,n.y); } });
  return b; }
/* วาดชิ้นส่วนรองรับในผัง 2D ตามชนิดจุดยึด */
function mountSvg(cfg,md,X,Y,sc,x0,x1,y0,y1,wall){
  let g='', strip=false; const ya=Y(y1)-40, yb=Y(y0)+40, HT0='fill="url(#spHatch)" stroke="#5a6472"', STL0='fill="#d6dee8" stroke="#46586e" stroke-width="1.2"';
  const R=(xa,ya_,xb,yb_,a)=>`<rect x="${Math.min(xa,xb)}" y="${Math.min(ya_,yb_)}" width="${Math.abs(xb-xa)}" height="${Math.abs(yb_-ya_)}" ${a}/>`, T=(x,y,t,an)=>`<text x="${x}" y="${y}" class="sp-dim spm-lb"${an?` text-anchor="${an}"`:''}>${t}</text>`;
  (md.plates||[]).forEach((pl,k)=>{ const m=pl.mnt||SE.mountOf(cfg,k), n=md.nodes.find(x=>x.id===pl.node); if(!n) return; const s=SE.SECTIONS[m.sec]||{};
    /* v2.9.7 ดับเบิลคลิกคอนกรีต/เหล็กรองรับ → popup แก้จุดยึด (ชนิด ขนาด y_t f'c) */ const HT=HT0+` class="spm-hit" data-spm-dbl="${k}"`, STL=STL0+` class="spm-hit" data-spm-dbl="${k}"`;
    if(m.type==='rcWall'){ if(!strip){ strip=true; g+=wall?R(X(0)-14,ya,X(0),yb,HT):(pl.face==='ceil'?R(X(x0)-60,Y(0)-14,X(x1)+60,Y(0),HT)+T(X(x1)+64,Y(0)-2,'พื้น/ท้องพื้น คสล.'):R(X(x0)-60,Y(0),X(x1)+60,Y(0)+14,HT)); } return; }
    if(wall){
      if(m.type==='rcBeam'){ const yt=SE.beamYt(m,(cfg.plate||{}).N), yT=n.y+yt, yB=yT-m.h; g+=R(X(n.x-m.b),Y(yT),X(n.x),Y(yB),HT)+T(X(n.x-m.b/2),Y(yB)+14,`คาน คสล. ${m.b}×${m.h}`,'middle'); }
      else if(m.type==='rcCol'){ g+=R(X(n.x-m.h),ya,X(n.x),yb,HT)+T(X(n.x-m.h)-4,yb-4,`เสา คสล. ${m.b}×${m.h}`,'end'); }
      else if(m.type==='stBeam'){ const xw=n.x-s.tw/2, f=(yy)=>R(X(xw-s.bf/2),Y(yy),X(xw+s.bf/2),Y(yy-s.tf),STL);
        g+=f(n.y+s.d/2)+f(n.y-s.d/2+s.tf)+R(X(n.x-s.tw),Y(n.y+s.d/2-s.tf),X(n.x),Y(n.y-s.d/2+s.tf),STL)+T(X(xw),Y(n.y-s.d/2)+14,`คานเหล็ก ${m.sec}`,'middle'); }
      else { g+=R(X(n.x-s.d),ya,X(n.x),yb,STL)+`<line x1="${X(n.x-s.tf)}" y1="${ya}" x2="${X(n.x-s.tf)}" y2="${yb}" stroke="#46586e"/><line x1="${X(n.x-s.d+s.tf)}" y1="${ya}" x2="${X(n.x-s.d+s.tf)}" y2="${yb}" stroke="#46586e"/>`+T(X(n.x-s.d)-4,yb-4,`เสาเหล็ก ${m.sec}`,'end'); }
    } else { const cl=pl.face==='ceil', Yf=cl?(v=>Y(2*n.y-v)):Y, ybf=cl?ya:yb;
      if(m.type==='rcBeam'){ g+=R(X(n.x-m.b/2),Yf(n.y),X(n.x+m.b/2),Yf(n.y-m.h),HT)+T(X(n.x+m.b/2)+6,Yf(n.y-m.h/2),`คาน คสล. ${m.b}×${m.h}`); }
      else if(m.type==='rcCol'){ g+=R(X(n.x-m.b/2),Yf(n.y),X(n.x+m.b/2),ybf,HT)+T(X(n.x+m.b/2)+6,ybf-6,`เสา คสล. ${m.b}×${m.h}`); }
      else if(m.type==='stBeam'){ g+=R(X(n.x-s.bf/2),Yf(n.y),X(n.x+s.bf/2),Yf(n.y-s.tf),STL)+R(X(n.x-s.bf/2),Yf(n.y-s.d+s.tf),X(n.x+s.bf/2),Yf(n.y-s.d),STL)+R(X(n.x-s.tw/2),Yf(n.y-s.tf),X(n.x+s.tw/2),Yf(n.y-s.d+s.tf),STL)+T(X(n.x+s.bf/2)+6,Yf(n.y-s.d/2),`คานเหล็ก ${m.sec}`); }
      else { g+=R(X(n.x-s.d/2),Yf(n.y),X(n.x+s.d/2),ybf,STL)+`<line x1="${X(n.x-s.d/2+s.tf)}" y1="${Yf(n.y)}" x2="${X(n.x-s.d/2+s.tf)}" y2="${ybf}" stroke="#46586e"/><line x1="${X(n.x+s.d/2-s.tf)}" y1="${Yf(n.y)}" x2="${X(n.x+s.d/2-s.tf)}" y2="${ybf}" stroke="#46586e"/>`+T(X(n.x+s.d/2)+6,ybf-6,`เสาเหล็ก ${m.sec}`); }
    } });
  return g;
}
/* แถบจุดยึดในการ์ด 3 + บรรทัดในตัวช่วยท่อ (แบบ 6) */
function mountBar(cfg,an,pcs){
  const bar=$('spMountBar'); const pls=an.model.plates||[];
  const rr=k=>{ const p=(pcs||[]).find(x=>x.idx===k||(x.nodes&&k===0)); return p&&p.sb?` · Bolt ${f3(p.sb.ratio)} ${p.sb.ok?'✔':'✘'}`:''; };
  if(bar) bar.innerHTML=`<div class="spm-bar-h"><b>🧱 จุดยึด — ชนิดโครงสร้างที่ยึดแผ่น</b><button type="button" class="action-btn spm-open" data-spm-open="0" data-tip="เลือกจุดยึด|เปิด popup เลือกชนิดโครงสร้างที่ยึดแต่ละแผ่น: คาน/เสา/ผนังคอนกรีต (ตรวจ Anchor ACI 318-25 บทที่ 17) หรือ คาน/เสาเหล็ก (ตรวจ Bolt AISC J3) พร้อมกำหนดหน้าตัด">⚙️ เลือก/แก้จุดยึด…</button></div>`+
    pls.map((pl,k)=>`<button type="button" class="spm-chip ${isRC(pl.mnt)?'rc':'st'}" data-spm-open="${k}"><i>${(SE.MOUNT_TYPES[pl.mnt.type]||{}).ic||'🧱'}</i> จุด ${pl.node}: ${mountTxt(pl.mnt,cfg)} <span>→ ${isRC(pl.mnt)?'Anchor ACI 17':'Bolt AISC J3'}${rr(k)}</span></button>`).join('');
  const pp=$('spPipeMnt'); if(pp&&pls[0]) pp.innerHTML=`<b>${mountTxt(pls[0].mnt,cfg)}</b> → ${isRC(pls[0].mnt)?'Anchor (ACI 318-25 บทที่ 17)':'Bolt (AISC J3)'}`;
}

/* ---------- popup เลือกจุดยึด ---------- */
const MT_ORDER=['rcBeam','rcCol','rcWall','stBeam','stCol'];
function mtIcon(t,top){ const H='fill="url(#spmH)" stroke="#5a6472"', S='fill="#d6dee8" stroke="#46586e"', P='<rect fill="#2f6fd6" ';
  const defs='<defs><pattern id="spmH" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="5" stroke="#a9b3c1" stroke-width="1.6"/></pattern></defs>';
  let b='';
  if(!top){ const arm='<line x1="40" y1="27" x2="70" y2="27" stroke="#0B2545" stroke-width="4"/>'+P+'x="36" y="17" width="4" height="20"/>';
    b= t==='rcWall'?`<rect x="22" y="2" width="14" height="50" ${H}/>`: t==='rcBeam'?`<rect x="12" y="13" width="24" height="28" ${H}/>`: t==='rcCol'?`<rect x="18" y="2" width="18" height="50" ${H}/>`:
       t==='stBeam'?`<rect x="10" y="12" width="28" height="3" ${S}/><rect x="10" y="39" width="28" height="3" ${S}/><rect x="33" y="15" width="3" height="24" ${S}/>`:`<rect x="20" y="2" width="16" height="50" ${S}/><line x1="23" y1="2" x2="23" y2="52" stroke="#46586e"/><line x1="33" y1="2" x2="33" y2="52" stroke="#46586e"/>`;
    return `<svg viewBox="0 0 74 54" class="spm-ic">${defs}${b}${arm}</svg>`; }
  const post='<line x1="37" y1="20" x2="37" y2="2" stroke="#0B2545" stroke-width="4"/><line x1="37" y1="3" x2="68" y2="3" stroke="#0B2545" stroke-width="3"/>'+P+'x="25" y="20" width="24" height="3"/>';
  b= t==='rcWall'?`<rect x="2" y="23" width="70" height="12" ${H}/>`: t==='rcBeam'?`<rect x="21" y="23" width="32" height="28" ${H}/>`: t==='rcCol'?`<rect x="23" y="23" width="28" height="31" ${H}/>`:
     t==='stBeam'?`<rect x="19" y="23" width="36" height="3" ${S}/><rect x="19" y="48" width="36" height="3" ${S}/><rect x="35.5" y="26" width="3" height="22" ${S}/>`:`<rect x="25" y="23" width="24" height="31" ${S}/><line x1="28" y1="23" x2="28" y2="54" stroke="#46586e"/><line x1="46" y1="23" x2="46" y2="54" stroke="#46586e"/>`;
  return `<svg viewBox="0 0 74 54" class="spm-ic">${defs}${b}${post}</svg>`;
}
function mpFace(k){ const L=st.last; const pl=L.an.model.plates[k]||{}; if(SE.TEMPLATES[st.tpl].mountPos&&k===0) return st.mp.d[k].pos==='top'?'floor':'wall'; return pl.face||'wall'; }
function mpPl(k){ const L=st.last, p=(L.pcs||[]).find(x=>x.idx===k)||(L.pcs||[])[0]; return p?p.pl:L.cfg.plate; }
function mpOpen(k){
  const L=st.last; if(!L) return; const pls=L.an.model.plates; if(!pls.length) return;
  st.mp={k:Math.min(Math.max(0,k|0),pls.length-1),d:pls.map((pl,i)=>{ const m=Object.assign({},SE.MOUNT_DEF[pl.mnt.type]||{},pl.mnt); if(m.type==='rcWall'){ if(m.t==null) m.t=num('sp_ha',20); if(m.c==null) m.c=num('sp_cedge',30); } return m; })};
  let pop=$('spMountPop');
  if(!pop){ pop=document.createElement('div'); pop.id='spMountPop'; pop.className='spm-pop'; document.body.appendChild(pop);
    pop.addEventListener('click',mpClick); pop.addEventListener('input',mpInput); pop.addEventListener('change',mpInput);
    document.addEventListener('keydown',e=>{ if(e.key==='Escape'&&!pop.hidden) mpClose(); }); }
  pop.hidden=false; document.body.classList.add('spm-on'); mpRender();
}
/* v2.9.9 แก้จุดยึดจากรูป: คลิกแผ่น/คอนกรีต/ชิ้นส่วนรองรับใน 2D หรือ 3D → แผง 🎯 แสดงช่องจุดยึดของจุดนั้น · แก้แล้วคำนวณใหม่ทันที (ca, h_a, DCR ตามค่าใหม่) */
function mountDraft(){ const L=st.last; return L.an.model.plates.map(pl=>{ const m=Object.assign({},SE.MOUNT_DEF[pl.mnt.type]||{},pl.mnt); if(m.type==='rcWall'){ if(m.t==null) m.t=num('sp_ha',20); if(m.c==null) m.c=num('sp_cedge',30); } return m; }); }
function mountEdit(k,patch){ const L=st.last; if(!L) return; const d=mountDraft(); k=Math.min(Math.max(0,k|0),d.length-1); let m=d[k];
  if(patch.type&&patch.type!==m.type){ const t2=patch.type; m=Object.assign({},SE.MOUNT_DEF[t2]||{},{type:t2,pos:m.pos}); if(t2==='rcWall'){ m.t=num('sp_ha',20); m.c=num('sp_cedge',30); } }
  Object.keys(patch).forEach(f=>{ if(f==='type') return; if(f==='fc'){ const v=parseFloat(patch.fc); if(v>0) m.fc=v; else delete m.fc; return; } m[f]=/^(sec|bd|bg|pos)$/.test(f)?patch[f]:(parseFloat(patch[f])||0); });
  d[k]=m; st.mp={k,d}; mpApply(); }
function mountInfo(k){ const L=st.last; if(!L) return ''; const p=(L.pcs||[])[k]; if(!p) return ''; const m=p.mnt; if(!isRC(m)) return 'ตรวจ Bolt ยึด'+SE.mountName(m)+' (AISC 360-22 J3)';
  const mc=SE.mountConcrete(m,p.face,p.pl,{ha:L.cfg.ha,cedge:L.cfg.cedge}), ca=SE.mountCa(mc,p.face,p.pl);
  return mc.h+'<br>'+(ca?ca.h+'<br>':'')+`→ หน้า Anchor: คอนกรีต <b>${mc.W.toFixed(1)} × ${mc.H.toFixed(1)} cm</b> · h<sub>a</sub> <b>${mc.ha} cm</b> · f'c <b>${p.pl.fc} ksc</b> · Anchor <b>${ca?ca.n:2*p.pl.nPerRow} ดอก</b>`; }
function mountForm(k){ const L=st.last; if(!L) return ''; const pls=L.an.model.plates; if(!pls[k]) return ''; const m=mountDraft()[k], top=pls[k].face!=='wall';
  const T=SE.MOUNT_TYPES||{}, o=(v,t,sel)=>`<option value="${v}"${v===sel?' selected':''}>${t}</option>`;
  const f=(fl,lab,v,x)=>`<div class="field"><label>${lab}</label><input type="number" data-mte="${fl}" data-mtk="${k}" value="${v??''}" ${x||'step="1" min="1"'}></div>`;
  let fs=`<div class="field"><label>ชนิดโครงสร้างที่ยึด</label><select data-mte="type" data-mtk="${k}">${Object.keys(T).map(t=>o(t,SE.mountName({type:t}),m.type)).join('')}</select></div>`;
  if(m.type==='rcWall') fs+=f('t',top?'ความหนาพื้น t = h<sub>a</sub> (cm)':'ความหนาผนัง t = h<sub>a</sub> (cm)',m.t)+f('c','ระยะขอบคอนกรีตรอบแผ่น c (cm)',m.c,'step="1" min="0"');
  else if(m.type==='rcBeam') fs+=f('b','คาน คสล. กว้าง b (cm)',m.b)+f('h','คาน คสล. ลึก h (cm)',m.h)+(top?'':f('yt','กลางแผ่น → หลังคาน y<sub>t</sub> (cm)',m.yt!=null&&m.yt!==''?m.yt:+SE.beamYt(m,pls[k].N||(L.pcs[k]||{pl:{}}).pl.N).toFixed(1)));
  else if(m.type==='rcCol') fs+=f('b',`เสา คสล. หน้ากว้าง b (cm) ${top?'(แนว N)':'(แนว B)'}`,m.b)+f('h',`เสา คสล. ลึก h (cm) ${top?'(แนว B)':'(ทิศฝัง Anchor)'}`,m.h);
  else fs+=`<div class="field"><label>หน้าตัด H</label><select data-mte="sec" data-mtk="${k}">${SE.sectionsOfTypes(['H']).map(x=>o(x.name,x.name,m.sec)).join('')}</select></div><div class="field"><label>Bolt</label><select data-mte="bd" data-mtk="${k}">${Object.keys(SE.BOLT_DIA).map(x=>o(x,x,m.bd)).join('')}</select></div>`;
  if(isRC(m)) fs+=f('fc',"f'c คอนกรีตจุดนี้ (ksc ทรงกระบอก)",m.fc>0?m.fc:num('sp_fc',240),'step="10" min="100"');
  return `<div class="sp-mte"><b>🧱 จุดยึด ${esc6(L.pcs[k]?L.pcs[k].label.replace(/^.*ที่จุด\s*/,'จุด '):'')}</b> <span class="hint">แก้แล้วคำนวณใหม่ทันที</span><div class="ae-fs">${fs}</div><p class="hint sp-mti">${mountInfo(k)}</p><button type="button" class="action-btn" data-spm-open="${k}">🧱 หน้าตั้งค่าจุดยึด (รูป + ทุกจุด)</button></div>`; }
document.addEventListener('change',e=>{ const t=e.target; if(!t||!t.dataset||!t.dataset.mte) return; mountEdit(+t.dataset.mtk,{[t.dataset.mte]:t.value}); },true);
function mpClose(){ const p=$('spMountPop'); if(p) p.hidden=true; document.body.classList.remove('spm-on'); }
function mpField(f,lab,val,extra){ return `<div class="field"><label>${lab}</label><input type="number" data-mp-f="${f}" value="${val}" ${extra||'step="5" min="5"'}></div>`; }
function mpRender(){
  const pop=$('spMountPop'); if(!pop||!st.last) return; const L=st.last, k=st.mp.k, m=st.mp.d[k], pls=L.an.model.plates, T=SE.TEMPLATES[st.tpl], face=mpFace(k), top=face!=='wall';
  const tabs=pls.length>1?`<div class="spm-tabs">${pls.map((pl,i)=>`<button type="button" class="spm-tab${i===k?' on':''}" data-mp-k="${i}">จุด ${pl.node} — ${mountTxt(st.mp.d[i],L.cfg)}</button>`).join('')}</div>`:'';
  const types=MT_ORDER.map(t=>{ const D=SE.MOUNT_TYPES[t], nm=top&&t==='rcWall'?D.nTop:D.n;
    return `<button type="button" class="spm-type${m.type===t?' on':''}" data-mp-t="${t}">${mtIcon(t,top)}<b>${nm}</b><span>${D.rc?'Anchor · ACI 318-25 บทที่ 17':'Bolt · AISC 360-22 J3'}</span></button>`; }).join('');
  const posBox=(T.mountPos&&k===0)?`<div class="spm-pos">${[['side','ยึดข้าง','แผ่นติดผิวข้างคาน/เสา · แขนยื่น + เสาสั้นห้อยลง + ค้ำยัน'],['top','วางบน','แผ่นวางบนผิวบนคาน/หัวเสา/พื้น · เสาตั้งขึ้น + แขนยื่น + ค้ำยัน']].map(([v,t,h])=>`<button type="button" class="spm-type spm-p${m.pos===v?' on':''}" data-mp-pos="${v}">${mtIcon(m.type,v==='top')}<b>${t}</b><span>${h}</span></button>`).join('')}</div>`
    :`<p class="hint">ตำแหน่งตามรูปแบบ ${st.tpl}: <b>${top?'วางบน (แผ่นฐาน)':'ยึดข้าง (ผิวแนวดิ่ง)'}</b></p>`;
  let fs='';
  if(m.type==='rcWall') fs=mpField('t',(top?'ความหนาพื้น':'ความหนาผนัง')+' t = h<sub>a</sub> (cm)',m.t,'step="1" min="10"')+mpField('c','ระยะขอบคอนกรีตรอบแผ่น c (cm)',m.c,'step="1" min="0"');
  else if(m.type==='rcBeam') fs=mpField('b','คาน คสล. — กว้าง b (cm)',m.b)+mpField('h','คาน คสล. — ลึก h (cm)',m.h)+(top?'':mpField('yt','กลางแผ่น → หลังคาน y<sub>t</sub> (cm) · ว่าง = h/2',m.yt!=null&&m.yt!==''?m.yt:+SE.beamYt(m,mpPl(k).N).toFixed(1),'step="1" min="1"'));
  else if(m.type==='rcCol') fs=mpField('b',`เสา คสล. — หน้ากว้าง b (cm) ${top?'(ตามแนว N)':'(ตามแนว B)'}`,m.b)+mpField('h',`เสา คสล. — ลึก h (cm) ${top?'(ตามแนว B)':'(ทิศฝัง Anchor)'}`,m.h);
  else { const Hs=SE.sectionsOfTypes(['H']).map(x=>x.name);
    fs=`<div class="field"><label>${m.type==='stBeam'?'คานเหล็ก':'เสาเหล็ก'} — หน้าตัด H</label><select data-mp-f="sec">${opts(Hs,m.sec)}</select></div>
      <div class="field"><label>Bolt — ขนาด</label><select data-mp-f="bd">${opts(Object.keys(SE.BOLT_DIA),m.bd)}</select></div>
      <div class="field"><label>Bolt — เกรด</label><select data-mp-f="bg">${opts(Object.keys(SE.BOLT_GRADES),m.bg)}</select></div>`; }
  if(isRC(m)){ const fv=m.fc>0?m.fc:num('sp_fc',240); fs+=`<div class="field"><label>ชั้นคุณภาพคอนกรีต (ตาราง)</label><select data-mp-fcp="1"><option value="">— ป้อนเอง —</option>${SE.CONCRETE_TH.map(([c,q])=>`<option value="${c}"${+c===+fv?' selected':''}>${c} ทรงกระบอก ≈ ${q} ลูกบาศก์</option>`).join('')}</select></div>`+mpField('fc',"กำลังคอนกรีต f'c จุดนี้ (ksc ทรงกระบอก)",fv,'step="10" min="100"'); }  // v2.9.12 f'c แยกรายจุดตามชนิดคอนกรีต
  const note=isRC(m)?`f'c ของจุดนี้ใช้ทั้งตรวจแผ่น หน้า Anchor ตารางจุดต่อ และตารางวัสดุ (จุดที่ไม่ได้ป้อนใช้ค่าตั้งต้นการ์ด 3) · จำนวน Anchor = ${2*mpPl(k).nPerRow} ดอก (ตั้งที่แผ่นเหล็ก)`:`จำนวน Bolt = ${2*mpPl(k).nPerRow} ดอก (2 แถว × ${mpPl(k).nPerRow} — ตั้งที่ "จำนวน Anchor ต่อแถว") · เหล็กชิ้นส่วนรองรับ ${$('sp_mat')?$('sp_mat').value:''}`;
  pop.innerHTML=`<div class="spm-box" role="dialog" aria-label="เลือกจุดยึด">
   <div class="spm-hd"><b>🧱 จุดยึดแผ่นเหล็ก — ${esc6(SE.TEMPLATES[st.tpl].name)}</b><button type="button" class="spm-x" data-mp-x="1" aria-label="ปิด">✕</button></div>${tabs}
   <div class="spm-body"><div class="spm-l">
     <h4>① ชนิดโครงสร้างที่ยึด</h4><div class="spm-types">${types}</div>
     <h4>② ตำแหน่งการยึด</h4>${posBox}
     <h4>③ หน้าตัด / ขนาด</h4><div class="row3">${fs}</div><p class="hint">${note}</p></div>
    <div class="spm-r"><div id="spmPrev"></div><div id="spmOut" class="spm-out"></div></div></div>
   <div class="spm-ft">${pls.length>1?'<button type="button" class="action-btn" data-mp-all="1">⧉ ใช้แบบนี้กับทุกจุด</button>':''}<span></span><button type="button" class="action-btn" data-mp-x="1">ยกเลิก</button><button type="button" class="action-btn primary spm-ok" data-mp-ok="1">✔ ใช้จุดยึดนี้ + คำนวณใหม่</button></div></div>`;
  mpPreview();
}
function mpPreview(){
  const L=st.last, k=st.mp.k, m=st.mp.d[k], face=mpFace(k), pl=mpPl(k), pv=$('spmPrev'), out=$('spmOut'); if(!pv||!out) return;
  pv.innerHTML=mpSvg(m,face,pl);
  if(isRC(m)){ const mc=SE.mountConcrete(m,face,pl,{ha:m.t!=null?m.t:L.cfg.ha,cedge:m.c!=null?m.c:L.cfg.cedge});
    const ca=SE.mountCa(mc,face,pl), cm=ca?ca.min:mc.c, fcv=m.fc>0?m.fc:num('sp_fc',240);
    out.innerHTML=`<b>→ ส่งไปตรวจ Anchor (ACI 318-25 บทที่ 17)</b><br>${mc.h}<br>${ca?ca.h+'<br>':''}คอนกรีตที่ส่งไปหน้า Anchor: <b>W ${mc.W.toFixed(1)} × H ${mc.H.toFixed(1)} cm</b> · h<sub>a</sub> <b>${mc.ha} cm</b> · f'c <b>${fcv} ksc</b> · แผ่น B ${pl.B} × N ${pl.N} cm · Anchor <b>${ca?ca.n:2*pl.nPerRow} ดอก</b>${cm<6*1.2?` <span class="sp-warn">⚠ c<sub>a,min</sub> ${cm.toFixed(1)} cm น้อย — Breakout/Side-face blowout ลดลงมาก</span>`:''}`; return; }
  const p=(L.pcs||[]).find(x=>x.idx===k)||(L.pcs||[])[0]; const sec=SE.SECTIONS[m.sec];
  if(!p||!sec){ out.innerHTML='—'; return; }
  const r=SE.steelBoltCheck({Tb:Math.max(0,p.w.Tanc||0),Vb:Math.abs(p.w.Vanc||0),d:m.bd,grade:m.bg,tp:pl.tp,sec,type:m.type,pos:m.pos||(face!=='wall'?'top':'side'),Fu:L.cfg.mat.Fu,pl});
  out.innerHTML=`<b>→ ตรวจ Bolt ยึด${SE.mountName(m)} (AISC 360-22 J3)</b> — แรงจากผลวิเคราะห์ล่าสุด T<sub>u</sub> ${f0(p.w.Tanc)} · V<sub>u</sub> ${f0(Math.abs(p.w.Vanc))} kg/ดอก (${p.w.combo.name})<br>`+
    r.steps.map(x=>`<div class="${x.ok?'ok':'ng'}">${x.ok?'✔':'✘'} ${x.t}: <b>${(x.h.match(/<b>([\d.]+)<\/b>\s*$/)||[])[1]||''}</b></div>`).join('')+`<div class="spm-tot ${r.ok?'ok':'ng'}">Ratio สูงสุด <b>${f3(r.ratio)}</b> ${r.ok?'✔ ผ่าน':'✘ ไม่ผ่าน'}</div>`;
}
/* รูปตัวอย่างจุดยึด (สเกลจริงย่อ) — แผ่น + Anchor/Bolt + ชิ้นส่วนรองรับ + ระยะ */
function mpSvg(m,face,pl){
  const s=SE.SECTIONS[m.sec]||{d:20,bf:10,tw:0.55,tf:0.8}, rc=isRC(m), top=face!=='wall', tp=pl.tp, Lp=top?pl.N:pl.N; let g='';
  const W=300,Hh=230; let bw,bh; // ขนาดชิ้นส่วนรองรับในรูป (cm)
  if(m.type==='rcWall'){ bw=m.t||20; bh=Lp+2*(m.c||10); } else if(m.type==='rcBeam'){ bw=top?m.b:m.b; bh=top?m.h:m.h; } else if(m.type==='rcCol'){ bw=top?m.b:m.h; bh=Lp+40; } else if(m.type==='stBeam'){ bw=top?s.bf:s.bf; bh=s.d; } else { bw=top?s.d:s.d; bh=Lp+40; }
  const ytP=m.type==='rcBeam'&&!top?SE.beamYt(m,pl.N):bh/2, span=top?Math.max(bw,Lp)+10:bw+40, tall=top?bh+50:Math.max(2*Math.max(ytP,bh-ytP),Lp)+10, k=Math.min((W-70)/span,(Hh-50)/tall);
  const HT='fill="url(#spmH2)" stroke="#5a6472"', ST='fill="#d6dee8" stroke="#46586e" stroke-width="1.2"', R=(x,y,w,h,a)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" ${a}/>`;
  const dim=(x1,y1,x2,y2,t,dx,dy)=>`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#5a6472" marker-start="url(#spmA)" marker-end="url(#spmA)"/><text x="${(x1+x2)/2+(dx||0)}" y="${(y1+y2)/2+(dy||-4)}" class="spm-dt" text-anchor="middle">${t}</text>`;
  const defs='<defs><pattern id="spmH2" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="6" stroke="#a9b3c1" stroke-width="1.6"/></pattern><marker id="spmA" markerWidth="6" markerHeight="6" refX="3" refY="3" orient="auto-start-reverse"><path d="M0,0 L6,3 L0,6 z" fill="#5a6472"/></marker></defs>';
  const nB=2, zs=[-(pl.N/2-pl.ed),pl.N/2-pl.ed];
  if(!top){ const x0=40+bw*k, cy=Hh/2; // ผิวยึดที่ x0, แผ่นแนวดิ่ง
    if(m.type==='rcWall'||m.type==='rcCol') g+=R(40,10,bw*k,Hh-20,HT); else if(m.type==='rcBeam'){ const yt=SE.beamYt(m,pl.N); g+=R(40,cy-yt*k,bw*k,bh*k,HT)+dim(32,cy-yt*k,32,cy,'yt '+(+yt).toFixed(1),-12,4); }
    else if(m.type==='stBeam'){ const xw=x0-s.tw*k/2; g+=R(xw-s.bf*k/2,cy-s.d*k/2,s.bf*k,s.tf*k,ST)+R(xw-s.bf*k/2,cy+s.d*k/2-s.tf*k,s.bf*k,s.tf*k,ST)+R(x0-s.tw*k,cy-s.d*k/2+s.tf*k,s.tw*k,(s.d-2*s.tf)*k,ST); }
    else g+=R(40,10,bw*k,Hh-20,ST)+`<line x1="${x0-s.tf*k}" y1="10" x2="${x0-s.tf*k}" y2="${Hh-10}" stroke="#46586e"/>`;
    g+=R(x0,cy-pl.N*k/2,Math.max(2,tp*k),pl.N*k,'fill="#2f6fd6"')+`<line x1="${x0+tp*k}" y1="${cy}" x2="${W-6}" y2="${cy}" stroke="#0B2545" stroke-width="6"/>`;
    zs.forEach(z=>{ const y=cy+z*k; g+=rc?`<line x1="${x0-Math.min(bw*0.7,12)*k}" y1="${y}" x2="${x0+tp*k+6}" y2="${y}" stroke="#c0392b" stroke-width="2.4"/>`:`<line x1="${x0-(m.type==='stBeam'?s.tw:s.tf)*k-5}" y1="${y}" x2="${x0+tp*k+5}" y2="${y}" stroke="#c0392b" stroke-width="2.6"/><rect x="${x0+tp*k+3}" y="${y-4}" width="4" height="8" fill="#c0392b"/><rect x="${x0-(m.type==='stBeam'?s.tw:s.tf)*k-7}" y="${y-4}" width="4" height="8" fill="#c0392b"/>`; });
    if(m.type==='rcBeam'){ const yt=SE.beamYt(m,pl.N), t0=cy-yt*k; g+=dim(40,t0-10,x0,t0-10,'b = '+m.b)+dim(14,t0,14,t0+bh*k,'h = '+m.h,-10,4); }
    else if(m.type==='rcWall') g+=dim(40,16,x0,16,'t = '+m.t);
    else if(m.type==='rcCol') g+=dim(40,16,x0,16,'h = '+m.h);
    g+=dim(x0+tp*k+16,cy-pl.N*k/2,x0+tp*k+16,cy+pl.N*k/2,'N = '+pl.N,22,4);
  } else { const cx=W/2, y0=50; // ผิวบนที่ y0, แผ่นแนวนอน
    if(m.type==='rcWall') g+=R(10,y0,W-20,bw*k,HT); else if(m.type==='rcBeam') g+=R(cx-bw*k/2,y0,bw*k,bh*k,HT); else if(m.type==='rcCol') g+=R(cx-bw*k/2,y0,bw*k,Hh-y0-6,HT);
    else if(m.type==='stBeam') g+=R(cx-s.bf*k/2,y0,s.bf*k,s.tf*k,ST)+R(cx-s.bf*k/2,y0+(s.d-s.tf)*k,s.bf*k,s.tf*k,ST)+R(cx-s.tw*k/2,y0+s.tf*k,s.tw*k,(s.d-2*s.tf)*k,ST);
    else g+=R(cx-s.d*k/2,y0,s.d*k,Hh-y0-6,ST);
    g+=R(cx-pl.N*k/2,y0-Math.max(2,tp*k),pl.N*k,Math.max(2,tp*k),'fill="#2f6fd6"')+`<line x1="${cx}" y1="${y0-tp*k}" x2="${cx}" y2="8" stroke="#0B2545" stroke-width="6"/><line x1="${cx}" y1="10" x2="${W-8}" y2="10" stroke="#0B2545" stroke-width="5"/>`;
    zs.forEach(z=>{ const x=cx+z*k; g+=rc?`<line x1="${x}" y1="${y0-tp*k-6}" x2="${x}" y2="${y0+Math.min((m.type==='rcWall'?bw:bh)*0.7,12)*k}" stroke="#c0392b" stroke-width="2.4"/>`:`<line x1="${x}" y1="${y0-tp*k-5}" x2="${x}" y2="${y0+s.tf*k+5}" stroke="#c0392b" stroke-width="2.6"/>`; });
    if(m.type==='rcBeam') g+=dim(cx-bw*k/2,y0+bh*k+10,cx+bw*k/2,y0+bh*k+10,'b = '+m.b,0,14)+dim(cx+bw*k/2+14,y0,cx+bw*k/2+14,y0+bh*k,'h = '+m.h,22,4);
    else if(m.type==='rcCol') g+=dim(cx-bw*k/2,Hh-14,cx+bw*k/2,Hh-14,'b = '+m.b);
    g+=dim(cx-pl.N*k/2,y0-tp*k-12,cx+pl.N*k/2,y0-tp*k-12,'N = '+pl.N);
  }
  return `<svg viewBox="0 0 ${W} ${Hh}" class="spm-prev">${defs}${g}<text x="6" y="${Hh-4}" class="spm-dt" text-anchor="start">${rc?'● Anchor':'● Bolt + น็อต'} · ${top?'วางบน':'ยึดข้าง'} · ${SE.mountName(m)}</text></svg>`;
}
function mpClick(e){
  const t=e.target; if(t===e.currentTarget){ mpClose(); return; }
  const c=t.closest('[data-mp-x],[data-mp-k],[data-mp-t],[data-mp-pos],[data-mp-ok],[data-mp-all]'); if(!c) return;
  const k=st.mp.k, m=st.mp.d[k];
  if(c.dataset.mpX){ mpClose(); return; }
  if(c.dataset.mpK!=null){ st.mp.k=+c.dataset.mpK; mpRender(); return; }
  if(c.dataset.mpT){ const t2=c.dataset.mpT; const keep={pos:m.pos}; st.mp.d[k]=Object.assign({},SE.MOUNT_DEF[t2]||{},m.type===t2?m:{},{type:t2},keep);
    if(t2==='rcWall'){ st.mp.d[k].t=m.t!=null?m.t:num('sp_ha',20); st.mp.d[k].c=m.c!=null?m.c:num('sp_cedge',30); }
    if(t2==='stCol'&&st.mp.d[k].pos!=='top'&&mpPl(k).nPerRow<2) st.mp.note='⚠ ยึดปีกเสาเหล็กต้องใช้ Bolt ≥ 2 ดอกต่อแถว (คร่อมเอว)';
    mpRender(); return; }
  if(c.dataset.mpPos){ m.pos=c.dataset.mpPos; mpRender(); return; }
  if(c.dataset.mpAll){ st.mp.d=st.mp.d.map((x,i)=>i===k?x:Object.assign({},m,{pos:x.pos})); mpRender(); return; }
  if(c.dataset.mpOk){ mpApply(); }
}
function mpInput(e){ if(e.target.dataset&&e.target.dataset.mpFcp){ const v=parseFloat(e.target.value); if(v>0){ st.mp.d[st.mp.k].fc=v; const i=e.target.closest('.spm-box').querySelector('[data-mp-f="fc"]'); if(i) i.value=v; mpPreview(); } return; } const f=e.target.dataset&&e.target.dataset.mpF; if(!f) return; const m=st.mp.d[st.mp.k];
  m[f]=/^(sec|bd|bg)$/.test(f)?e.target.value:(parseFloat(e.target.value)||0); mpPreview(); }
function mpApply(){
  const pls=st.last.an.model.plates, arr=st.mp.d.map((m,i)=>{ const o={type:m.type,pos:m.pos};
    if(m.type==='rcWall'){ if(i===0){ const ha=$('sp_ha'), ce=$('sp_cedge'); if(ha&&m.t>0) ha.value=m.t; if(ce&&m.c>=0) ce.value=m.c; } else { o.t=m.t; o.c=m.c; } }
    else if(isRC(m)){ o.b=m.b; o.h=m.h; if(m.type==='rcBeam'&&m.yt>0) o.yt=m.yt; } else { o.sec=m.sec; o.bd=m.bd; o.bg=m.bg; }
    if(isRC(m)&&m.fc>0) o.fc=+m.fc;   // v2.9.12 f'c รายจุด
    if(!SE.TEMPLATES[st.tpl].mountPos||i>0) o.pos=(pls[i]||{}).face!=='wall'?'top':'side'; return o; });
  setMounts(st.tpl,arr); mpClose(); relabelParams(); compute();
}

/* ---------------- read config ---------------- */
const num=(id,d)=>{ const e=$(id); const v=e?parseFloat(e.value):NaN; return isFinite(v)?v:d; };
function readCfg(){
  const T=SE.TEMPLATES[st.tpl], p={};
  T.params.forEach(([k,,def,mn])=>{ p[k]=Math.max(mn??1,num('sp_p_'+k,def)); st.pvals[st.tpl+k]=p[k]; }); epSync();
  const secs={}; Object.keys(T.groups).forEach(g=>{ secs[g]=SE.orientSec(SE.SECTIONS[$('sp_s_'+g).value],axOf(g)); st.axes[st.tpl+g]=axOf(g); });
  const loads={}; document.querySelectorAll('.sp-ld').forEach(i=>{ (loads[i.dataset.k]=loads[i.dataset.k]||{})[i.dataset.c]=parseFloat(i.value)||0; });
  /* v2.10.0 อุปกรณ์รับท่อ: Guide → HF (ในระนาบ) · Sway → HE (Fpw/0.7) · Spring → D = max(W_cold, W_hot) · μN/F_a → F_z นอกระนาบ */
  const dev=window.SupportPipe?SupportPipe.merge(st.tpl,devAll()[st.tpl]):null, AD=dev?SupportPipe.applyDevices(st.tpl,dev,loads,pwOf):{loads,info:{},sway:null};
  Object.keys(loads).forEach(k=>delete loads[k]); Object.assign(loads,AD.loads);
  const anyL=c=>Object.values(loads).some(q=>Math.abs(q[c]||0)>1e-9);
  const LP=window.SupportLoads?SupportLoads.part(st.tpl,{E:anyL('HE'),W:anyL('HW')}):{combos:SE.COMBOS,mloads:[],cases:SE.LOAD_CASES};
  const fp=fpCfg(loads), combos=fp.on?LP.combos.concat([NF_COMBO]):LP.combos;
  const matKey=$('sp_mat').value, mat=SE.STEEL_MAT[matKey];
  const pmat=($('sp_pmat')||{}).value||'SS400 (มอก.1227 / JIS G3101)';
  return {tpl:st.tpl,tplName:T.name,mounts:mountsOf(st.tpl),p,secs,loads,fp,combos,dev,devInfo:AD.info,sway:AD.sway,mloads:LP.mloads,cases:LP.cases,pmat,root:T.rootOpt?$('sp_root').value:T.rootDefault,mat,matKey,sw:$('sp_sw').value==='1',
    method:SE.methodOf(($('sp_method')||{}).value||'ASD89'),aset:(($('sp_aset')||{}).value||'TH'),dlim:num('sp_dlim',180),K:num('sp_k',1),kLb:num('sp_lb',1),Cb:num('sp_cb',1),
    plate:{B:num('sp_pB',20),N:num('sp_pN',30),tp:num('sp_ptp',1.6),ed:num('sp_ped',5),ed2:num('sp_ped2',5),nPerRow:num('sp_pn',2)},
    plate2:{B:num('sp_qB',15),N:num('sp_qN',20),tp:num('sp_qtp',1.2),nPerRow:num('sp_qn',1)},
    merge:{mode:($('sp_merge')||{}).value||'',B:num('sp_mB',20),N:num('sp_mN',60),tp:num('sp_mtp',1.6),nPerRow:num('sp_mn',2)},
    fc:num('sp_fc',240),A2A1:num('sp_a2a1',1),ha:num('sp_ha',20),cedge:num('sp_cedge',30),
    w:num('sp_w',0.6),FEXX:num('sp_fexx',4920),
    bolt:(()=>{ const b={d:($('sp_bd')||{}).value||'M16',n:num('sp_bn',2),tp:num('sp_btp',0.9),grade:($('sp_bg')||{}).value||'ASTM F3125 A325 / 8.8 (N)',pf:num('sp_pf',4)}, g=readGeo(); if(g){ b.geo=g; b.n=g.pts.length; } return b; })()};
}

/* ---------------- analysis + checks ---------------- */
function runAll(cfg){
  const model=SE.buildModel(cfg), res={};
  CBS(cfg).forEach(c=>{ res[c.id]=SE.analyze(model,SE.makeLoadCase(model,c.nf&&cfg.fp&&cfg.fp.on?cfg.fp.loadsNF:cfg.loads,c,cfg.sw,{mloads:cfg.mloads})); });
  return {model,res,combos:CBS(cfg)};
}
function memberChecks(cfg,an){
  const out=[];
  an.model.members.forEach(m=>{
    let worst=null;
    US(cfg).forEach(c=>{
      const r=an.res[c.id].members[m.id];
      const F={Nt:Math.max(0,r.Nmax),Nc:Math.max(0,-r.Nmin),M:Math.abs(r.Mmax),V:Math.abs(r.Vmax),L:r.L};
      const tmax=Math.max(m.sec.tf||0,m.sec.tw||0,m.sec.t||0), matT=Object.assign({},cfg.mat,{Fy:SE.fyAt(cfg.matKey,tmax)});
      const mc=SE.memberDesign(cfg.method,m.sec,matT,F,{kind:m.kind,K:cfg.K,kLb:m.group==='arm'?cfg.kLb:1,Cb:cfg.Cb});
      mc.F=F; mc.combo=c.name;
      if(!worst||mc.ratio>worst.ratio) worst=mc;
    });
    out.push({m,chk:worst});
  });
  return out;
}
function deflChecks(cfg,an){
  // v2.5: ตรวจทุกชุดใช้งาน (serv) แล้วใช้ค่าที่วิกฤตที่สุดของแต่ละรายการ
  const svs=SRV(cfg); if(!svs.length) return [];
  const all=svs.map(c=>({c,out:deflOne(cfg,an,an.res[c.id],c)}));
  return all[0].out.map((x,k)=>{ let w=all[0]; all.forEach(a=>{ if(a.out[k].val>w.out[k].val) w=a; }); const r=w.out[k]; r.combo=w.c.name; return r; });
}
function deflOne(cfg,an,S,cb){
  const out=[], p=cfg.p, t=cfg.tpl;
  const top6=t==='T6'&&SE.mountOf(cfg,0).pos==='top';
  if(['T7','T8','T9','T11','T12','T13','T14'].indexOf(BT(t))>=0) return deflNew(cfg,an,S,cb);
  const Larm = t==='T6'?SE.t6Geo(p,top6).L:(BT(t)==='T2'?p.L:(BT(t)==='T4'?p.L:(BT(t)==='T5'?Math.max(p.L1,p.L2):p.L1+p.L2)));
  const tip=an.model.loadNodes.P, d=S.disp[tip];
  // relative vertical deflection of arm tip (subtract support-point movement for floor types)
  let dy=Math.abs(d.uy); if(BT(t)==='T4'||BT(t)==='T5'||top6){ dy=Math.abs(d.uy-S.disp.B.uy); }
  const lim=Larm/cfg.dlim;
  out.push({name:'การโก่งตัวดิ่งที่ปลายแขน (จุด '+tip+')',val:dy,lim,L:Larm,ok:dy<=lim,group:'arm',
    h:`δ = ${dy.toFixed(3)} cm (${cb.name}) ; δ<sub>allow</sub> = L/${cfg.dlim} = ${Larm}/${cfg.dlim} = ${lim.toFixed(3)} cm`});
  if(BT(t)==='T5'){ const e=S.disp.E; const dE=Math.abs(e.uy-S.disp.B.uy), lE=p.L1/cfg.dlim; out.push({name:'การโก่งตัวดิ่งปลายแขนซ้าย (จุด E)',val:dE,lim:lE,L:p.L1,ok:dE<=lE,group:'arm',h:`δ = ${dE.toFixed(3)} cm ; δ<sub>allow</sub> = ${p.L1}/${cfg.dlim} = ${lE.toFixed(3)} cm`}); }
  if(top6){ const ux=Math.abs(S.disp.B.ux), Hp=p.a+p.H, l2=Hp/cfg.dlim;
    out.push({name:'การเอียงตัวที่ยอดเสา (จุด B)',val:ux,lim:l2,L:Hp,ok:ux<=l2,group:'post',h:`Δ = ${ux.toFixed(3)} cm ; Δ<sub>allow</sub> = (a + H)/${cfg.dlim} = ${Hp}/${cfg.dlim} = ${l2.toFixed(3)} cm`}); }
  if(BT(t)==='T4'||BT(t)==='T5'){ const ux=Math.abs(S.disp.B.ux), l2=p.H/cfg.dlim;
    out.push({name:'การเอียงตัวที่หัวเสา (จุด B)',val:ux,lim:l2,L:p.H,ok:ux<=l2,group:'post',h:`Δ = ${ux.toFixed(3)} cm ; Δ<sub>allow</sub> = H/${cfg.dlim} = ${p.H}/${cfg.dlim} = ${l2.toFixed(3)} cm`}); }
  return out;
}
/* v2.10.0 การแอ่นแบบ 7 (คาน Trapeze เทียบเส้นเชื่อมปลายเกลียว) · 9 (คาน Pipe rack เทียบหัวเสา + เสาเอียง) · 8 (การเซจุดยึดท่อ) */
function deflNew(cfg,an,S,cb){ const out=[], p=cfg.p, t=cfg.tpl, D=S.disp, lim=L=>L/cfg.dlim;
  if(t==='T8'){ const ux=Math.abs(D.P.ux), l=lim(p.H); out.push({name:'การเซทางข้างที่จุดยึดท่อ (จุด P)',val:ux,lim:l,L:p.H,ok:ux<=l,group:'brace',h:`Δ = ${ux.toFixed(3)} cm (${cb.name}) ; Δ<sub>allow</sub> = H/${cfg.dlim} = ${p.H}/${cfg.dlim} = ${l.toFixed(3)} cm`}); return out; }
  /* v2.13.0 แบบ 11 การยืดเหล็กแขวน · แบบ 12 Clamp เทียบจุดวาง A–D · แบบ 13 คานล่าง E–F + คานบน B–C + เสาเอียง */
  if(BT(t)==='T11'){ const v=Math.abs(D.P.uy), l=lim(p.H); out.push({name:'การยืดตัวเหล็กแขวน (จุด P)',val:v,lim:l,L:p.H,ok:v<=l,group:'rod',h:`δ = ${v.toFixed(3)} cm (${cb.name}) ; δ<sub>allow</sub> = H/${cfg.dlim} = ${p.H}/${cfg.dlim} = ${l.toFixed(3)} cm`}); return out; }
  if(BT(t)==='T12'||BT(t)==='T13'){ const beams=BT(t)==='T12'?[['A','D',['P'],'arm','เหล็ก Clamp']]:[['E','F',['P'],'arm','คานล่าง'],['B','C',['Q','R'],'arm','คานบน']];
    beams.forEach(([i,j,ks,gp,nm])=>{ const ni=an.model.nodes.find(z=>z.id===i), nj=an.model.nodes.find(z=>z.id===j), L=nj.x-ni.x; let w={v:-1,k:ks[0]};
      ks.forEach(id=>{ const n=an.model.nodes.find(z=>z.id===id), base=D[i].uy+(D[j].uy-D[i].uy)*((n.x-ni.x)/L), v=Math.abs(D[id].uy-base); if(v>w.v) w={v,k:id}; });
      out.push({name:`การโก่งตัวดิ่ง${nm} (จุด ${w.k} เทียบปลาย ${i}–${j})`,val:w.v,lim:lim(L),L,ok:w.v<=lim(L),group:gp,h:`δ = ${w.v.toFixed(3)} cm (${cb.name}) ; δ<sub>allow</sub> = L/${cfg.dlim} = ${L.toFixed(0)}/${cfg.dlim} = ${lim(L).toFixed(3)} cm`}); });
    if(BT(t)==='T13'){ const ux=Math.abs(D.B.ux), l=lim(p.H); out.push({name:'การเอียงตัวที่หัวเสา (จุด B)',val:ux,lim:l,L:p.H,ok:ux<=l,group:'post',h:`Δ = ${ux.toFixed(3)} cm ; Δ<sub>allow</sub> = H/${cfg.dlim} = ${p.H}/${cfg.dlim} = ${l.toFixed(3)} cm`}); }
    return out; }
  const L=p.S, ends=['B','C'], ya=D[ends[0]].uy, yb=D[ends[1]].uy, xs={B:0,C:L};
  let w={v:-1,k:'P'}; Object.values(an.model.loadNodes).forEach(id=>{ const n=an.model.nodes.find(z=>z.id===id), base=ya+(yb-ya)*(n.x/L), v=Math.abs(D[id].uy-base); if(v>w.v) w={v,k:id}; });
  out.push({name:`การโก่งตัวดิ่งคาน (จุด ${w.k} เทียบปลาย B–C)`,val:w.v,lim:lim(L),L,ok:w.v<=lim(L),group:'arm',h:`δ = ${w.v.toFixed(3)} cm (${cb.name}) ; δ<sub>allow</sub> = S/${cfg.dlim} = ${L}/${cfg.dlim} = ${lim(L).toFixed(3)} cm`});
  if(BT(t)==='T9'){ const ux=Math.abs(D.B.ux), l=lim(p.H); out.push({name:'การเอียงตัวที่หัวเสา (จุด B)',val:ux,lim:l,L:p.H,ok:ux<=l,group:'post',h:`Δ = ${ux.toFixed(3)} cm ; Δ<sub>allow</sub> = H/${cfg.dlim} = ${p.H}/${cfg.dlim} = ${l.toFixed(3)} cm`}); }
  return out; }
/* v2.9.8 เปลี่ยนวิธีออกแบบ / ชุด Anchor → โหลดชุด Load Combination มาตรฐานของวิธีนั้นทันที แล้วคำนวณใหม่ทั้งหมด */
function methodNote(){ const m=SE.methodOf(($('sp_method')||{}).value), a=($('sp_aset')||{}).value||'TH', D=SE.DESIGN_METHODS[m], A=SE.ANCHOR_SETS[a]||SE.ANCHOR_SETS.TH;
  const tg=$('spMethTag'); if(tg) tg.textContent='('+D.short+' · Anchor ACI 318-25 φ เต็ม 100%)';
  const n=$('spMethNote'); if(n) n.innerHTML=`<b>${D.name}</b> — ${D.note}<br><b>Anchor / จุดต่อคอนกรีต:</b> ACI 318-25 บทที่ 17 (สมการและค่า φ ตาม Table 17.5.3 ครบ 100%) ใช้ชุดแรง: ${A.name} <span class="note">(${A.ref})</span>${a==='NFPA'?' — เปิดใช้เมื่อเลือกท่อดับเพลิงในการ์ดน้ำหนักท่อ':''}`; }
function applyMethod(recalc){
  methodNote(); if(!window.SupportLoads) { if(recalc) schedule(); return; }
  const m=SE.methodOf($('sp_method').value), a=$('sp_aset').value, key=SE.methodSetKey(m,a), S=SupportLoads._state();
  SupportLoads._set(Object.assign({},S,{set:key,combos:SE.methodCombos(m,a)}));
  const ids=SE.methodCombos(m,a).map(c=>c.id); if(ids.indexOf(st.combo)<0) st.combo=(ids.find(i=>/^(T1|U2|A2)$/.test(i))||ids[0]);
  try{ SupportLoads.render(); }catch(err){}
  if(recalc) compute();
}
/* v2.9.8 แหล่งค่า φ ของ Anchor (เลือกในหน้า Anchor) */
function phiTxt(){ return ((document.getElementById('phiSrc')||{}).value==='EIT')?'φ ตามทางเลือก วสท. (ACI 318-11 §D.4.5 Condition B — ชุดค่า φ ที่ใช้คู่กับ 1.4D+1.7L)':'φ ตาม ACI 318-25 Table 17.5.3 เต็ม 100%'; }
/* v2.9.8 กล่องสรุปวิธีออกแบบ + การแยกชุดแรง (เหล็ก ASD ใช้งาน / Anchor ACI กำลังประลัย) */
function methodBlock(cfg){
  const m=METH(cfg), D=SE.DESIGN_METHODS[m], A=SE.ANCHOR_SETS[cfg.aset]||SE.ANCHOR_SETS.TH, ids=a=>a.map(c=>c.id).join(', ')||'—';
  return `<div class="sp-step sp-methblk"><div class="sp-st">⚙ วิธีออกแบบและชุดแรงที่ใช้</div><div class="sp-sb">
  <b>เหล็กรูปพรรณ:</b> ${D.name} — ชุดแรง: ${ids(US(cfg))}<br>
  <b>แผ่นเหล็กฐาน / รอยเชื่อม:</b> ${m==='LRFD'?'AISC DG1 + J2.4 (LRFD φ)':m==='ASD360'?'AISC DG1 + J2.4 (ASD Ω)':'AISC DG1 ปรับเป็นหน่วยแรงที่ยอมให้ ASD 89 (F<sub>b</sub> = 0.75F<sub>y</sub>, F<sub>p</sub> = 0.35f\'c√(A<sub>2</sub>/A<sub>1</sub>), F<sub>v,weld</sub> = 0.30F<sub>EXX</sub>)'} — ชุดแรง: ${ids(PD(cfg))}<br>
  <b>Anchor / จุดต่อคอนกรีต:</b> ACI 318-25 บทที่ 17 สมการเต็ม 100% · ${phiTxt()} — ชุดแรงกำลังประลัย: ${A.name} → ${ids(UB(cfg))}<br>
  <b>Bolt ยึดเหล็ก / จุดต่อ Gusset:</b> AISC 360-22 J3 (LRFD φ) กับชุดกำลังประลัยเดียวกับ Anchor<br>
  ${m!=='LRFD'?'<span class="note">⚠ ชุดแรงแยกกัน: เหล็ก (ASD) ใช้แรงใช้งานไม่คูณ factor · Anchor ใช้แรงประลัยคูณ factor — แรงต่อ Anchor ในหัวข้อ ง. มาจากชุดกำลังประลัย ไม่ใช่ชุดใช้งาน</span>':'<span class="note">LRFD: เหล็กและ Anchor ใช้ชุดกำลังประลัย</span>'}</div></div>`;
}
function plateDefs(cfg,an){
  return an.model.plates.map((pd,i)=>{
    const g=an.model.members.find(m=>m.id===pd.member);
    const P=i===0?cfg.plate:Object.assign({},cfg.plate,cfg.plate2,{ed:Math.min(cfg.plate.ed,cfg.plate2.N/4),ed2:Math.min(cfg.plate.ed2,cfg.plate2.B/4)});
    return Object.assign({},pd,{sec:g.sec,kind:g.kind,pl:adApply({B:P.B,N:P.N,tp:P.tp,ed:P.ed,ed2:P.ed2,nPerRow:P.nPerRow,Fy:SE.fyAt(cfg.pmat,P.tp),fc:SE.fcOf(pd.mnt,cfg),A2A1:cfg.A2A1,sec:g.sec,par:!!pd.par,method:METH(cfg)},String(i)),idx:i});
  });
}
/* ---------------- v2.6 แผ่นรวม A + D (แผ่นยึดผนัง 2 จุดซ้อน/ชิดกัน → แผ่นเดียว) ---------------- */
const MERGE_GAP=10; // cm ช่องว่างต่ำสุดระหว่างขอบแผ่น (ประแจ/น็อต 2×4 cm + เผื่อ, กรวยแตกร้าว Anchor สองกลุ่มซ้อนกัน)
function mergeInfo(cfg,md){
  md=md||SE.buildModel(cfg); const pls=md.plates||[]; if(pls.length<2||pls.some(p=>p.face!=='wall')) return null;
  const nd=id=>md.nodes.find(n=>n.id===id), A=nd(pls[0].node), D=nd(pls[1].node), fA=plateFootprint(cfg,0), fD=plateFootprint(cfg,1);
  const gap=SE.plateGap(A.y,cfg.plate.N,D.y,cfg.plate2.N);
  const parts0=[{id:pls[0].node,member:pls[0].member,y:A.y,dep:fA.dep,wid:fA.wid},{id:pls[1].node,member:pls[1].member,y:D.y,dep:fD.dep,wid:fD.wid}];
  const lo=Math.min(...parts0.map(p=>p.y-p.dep/2)), hi=Math.max(...parts0.map(p=>p.y+p.dep/2));
  const mode=(cfg.merge&&cfg.merge.mode)||'';
  return {gap,overlap:gap<0,close:gap<MERGE_GAP,mode,on:mode==='1'||(mode===''&&gap<0),parts0,lo,hi,yc:(lo+hi)/2};
}
function mergedDef(cfg,an,mi){
  const md=an.model, P=cfg.merge, mem=id=>md.members.find(m=>m.id===id), p0=md.plates[0];
  const parts=mi.parts0.map(p=>Object.assign({},p,{sec:mem(p.member).sec}));
  const pl=adApply({B:P.B,N:P.N,tp:P.tp,ed:cfg.plate.ed,ed2:cfg.plate.ed2,nPerRow:P.nPerRow,Fy:SE.fyAt(cfg.pmat,P.tp),fc:SE.fcOf(p0.mnt,cfg),A2A1:cfg.A2A1,yc:mi.yc,sec:parts[0].sec,method:METH(cfg)},'M');
  return {node:p0.node,nodes:parts.map(p=>p.id),merged:true,member:p0.member,face:'wall',label:'แผ่นรวม A + D (แผ่นเดียว)',sec:parts[0].sec,kind:mem(p0.member).kind,pl,idx:0,parts,at:{x:0,y:mi.yc},mi};
}
function mergedAt(an,d,cid,pl){ return SE.mergedPlateCheck(pl||d.pl,d.parts.map(p=>Object.assign({},p,{R:an.res[cid].reactions[p.id]}))); }
function weldOf(cfg,sec,R,face,tp){ const pf=SE.plateForces(face,R), LwT=sec.type==='ROD'?Math.PI*sec.dia:2*(sec.b||sec.d)+2*(sec.t||0.5); return SE.weldCheck(sec,cfg.w,cfg.FEXX,{P:pf.P,M:pf.M,V:pf.V},tp,LwT,METH(cfg)); }
/* v2.9.9 แรงต่อ Anchor = ค่าสูงสุดจากทุกชุดแรง Anchor (UB) แยก T กับ V พร้อมชื่อชุดที่ควบคุม (เดิมใช้ชุดที่แผ่น/รอยเชื่อมวิกฤต ซึ่งอาจไม่ใช่ชุดที่ Anchor รับแรงมากสุด
   และ ASD แสดงชื่อชุดใช้งานแทนชุดประลัย) · ancT = ชุดที่แรงดึง Anchor สูงสุด → ใช้กำหนดด้านแรงดึง/แรงที่ส่งไปหน้า Anchor */
function ancEnv(worst,ub){ if(!ub.length) return worst; let aT=ub[0], aV=ub[0]; ub.forEach(r=>{ if(r.Tanc>aT.Tanc+1e-9) aT=r; if(r.Vanc>aV.Vanc+1e-9) aV=r; });
  return Object.assign({},worst,{Tanc:aT.Tanc,Vanc:aV.Vanc,cT:aT.combo,cV:aV.combo,ancT:aT}); }
function mergedEntry(cfg,an,mi){
  const d=mergedDef(cfg,an,mi); let worst=null, wOk=true;
  const one=(c,pl)=>{ const pc=mergedAt(an,d,c.id,pl); let wc=null;
    d.parts.forEach(p=>{ const w=weldOf(cfg,p.sec,an.res[c.id].reactions[p.id],'wall',d.pl.tp); if(!wc||w.ratio>wc.ratio){ wc=w; wc.part=p.id; } });
    const nRow=d.pl.nPerRow, Tanc=(isFinite(pc.Tu)&&pc.Tu>0)?pc.Tu/nRow:0, Vanc=pc.pf.V/(2*nRow), score=Math.max(pc.ratio,wc.ratio);
    return {combo:c,R:pc.R,pf:pc.pf,pc,wc,Tanc,Vanc,score}; };
  PD(cfg).forEach(c=>{ const rec=one(c); if(!rec.wc.ok) wOk=false; if(!worst||rec.score>worst.score) worst=rec; });
  if(worst){ let anc=null; const ub=UB(cfg).map(c=>one(c,isASD(cfg)?ancPl(d.pl):undefined)); if(isASD(cfg)) ub.forEach(r=>{ if(!anc||r.score>anc.score) anc=r; }); if(anc) worst=Object.assign({},worst,{anc}); worst=ancEnv(worst,ub); }
  return Object.assign(d,{w:worst,wOk});
}
function autoMerge(cfg,an,log,mi){
  const P=cfg.merge, L=id=>isLocked(id), ed=cfg.plate.ed, ed2=cfg.plate.ed2;
  if(!L('sp_mN')) P.N=Math.max(STD.Nmin,up5(mi.hi-mi.lo+2*(STD.cNut+ed)));
  if(!L('sp_mB')) P.B=Math.max(STD.Bmin,cfg.plate.B,cfg.plate2.B,up5(Math.max(...mi.parts0.map(p=>p.wid))+5));
  if(!L('sp_mn')) P.nPerRow=(P.B-2*ed2)>=STD.sMin?(P.B-2*ed2>=45?3:2):1;
  for(let k=0;k<14;k++){
    const d=mergedDef(cfg,an,mi), at=t=>PD(cfg).map(c=>mergedAt(an,d,c.id,Object.assign({},d.pl,{tp:t,Fy:SE.fyAt(cfg.pmat,t)})));
    if(at(d.pl.tp).some(x=>!isFinite(x.Tu))){ if(!L('sp_mN')){ P.N+=5; continue; } break; }
    if(L('sp_mtp')) break;
    const t=SE.PLATE_T.find(x=>Math.max(...at(x).map(y=>y.treq))<=x+1e-9);
    if(t===undefined){ let g=false; if(!L('sp_mN')){P.N+=5;g=true;} if(!L('sp_mB')){P.B+=5;g=true; if(!L('sp_mn')) P.nPerRow=(P.B-2*ed2)>=STD.sMin?(P.B-2*ed2>=45?3:2):1;} if(!g){ P.tp=SE.PLATE_T[SE.PLATE_T.length-1]; break; } continue; }
    P.tp=t; break;
  }
  if(log) log.push(`แผ่นรวม A + D (แผ่นเดียว): ${P.B}×${P.N} cm หนา <b>${(P.tp*10).toFixed(0)} มม.</b> · Anchor ${2*P.nPerRow} ดอก · ศูนย์กลางแผ่น y<sub>c</sub> = ${mi.yc.toFixed(1)} cm${['sp_mB','sp_mN','sp_mtp','sp_mn'].some(L)?' (มีค่าที่ 🔒)':''}`);
}
const plW=p=>p.B*p.N*p.tp*0.00785; // kg (เหล็ก 7.85 t/m³)
/* เปรียบเทียบ แยก 2 แผ่น vs แผ่นเดียว (ออกแบบทั้งสองแบบด้วยแรงชุดเดียวกัน) */
function mergeCompare(cfg,an,mi){
  const sep=plateChecks(cfg,an,true);
  let mer; if(mi.on) mer=mergedEntry(cfg,an,mi);
  else { const c2=Object.assign({},cfg,{merge:Object.assign({},cfg.merge)}); autoMerge(c2,an,null,mi); mer=mergedEntry(c2,an,mi); }
  const R=p=>Math.max(p.w.pc.ratio,p.w.wc.ratio);
  return {mi,sep,mer,S:{n:2,ratio:Math.max(...sep.map(R)),nA:sep.reduce((s,p)=>s+2*p.pl.nPerRow,0),T:Math.max(...sep.map(p=>p.w.Tanc)),V:Math.max(...sep.map(p=>p.w.Vanc)),kg:sep.reduce((s,p)=>s+plW(p.pl),0),txt:sep.map(p=>`${p.pl.B}×${p.pl.N}×${(p.pl.tp*10).toFixed(0)}`).join(' + ')},
    M:{n:1,ratio:R(mer),nA:2*mer.pl.nPerRow,T:mer.w.Tanc,V:mer.w.Vanc,kg:plW(mer.pl),txt:`${mer.pl.B}×${mer.pl.N}×${(mer.pl.tp*10).toFixed(0)}`}};
}
function mergeHtml(C){
  const mi=C.mi, S=C.S, M=C.M, g=mi.gap, on=mi.on;
  const st=mi.overlap?`<span class="ng">❌ แผ่น A กับ D ซ้อนกัน ${(-g).toFixed(1)} cm — ติดตั้งแยก 2 แผ่นไม่ได้</span>`:(mi.close?`<span class="ng">⚠ แผ่น A กับ D ชิดกัน ช่องว่าง ${g.toFixed(1)} cm (&lt; ${MERGE_GAP} cm ใส่น็อต/ประแจยาก และกรวยแตกร้าว Anchor สองกลุ่มซ้อนกัน)</span>`:`<span class="ok">✓ แผ่น A กับ D ห่างกัน ${g.toFixed(1)} cm</span>`);
  const cell=(a,b,lowBetter)=>{ const best=lowBetter?Math.min(a,b):Math.max(a,b); return [a,b].map(v=>Math.abs(v-best)<1e-9&&a!==b?' class="best"':''); };
  const rows=[['จำนวนแผ่น',S.n,M.n,null],['ขนาด B × N × t (cm × cm × มม.)',S.txt,M.txt,null],['Ratio สูงสุด แผ่น + รอยเชื่อม',S.ratio,M.ratio,true,3],['จำนวน Anchor (ดอก)',S.nA,M.nA,true,0],
    ['T<sub>u</sub> สูงสุดต่อดอก (kg)',S.T,M.T,true,0],['V<sub>u</sub> สูงสุดต่อดอก (kg)',S.V,M.V,true,0],['น้ำหนักแผ่นเหล็ก (kg)',S.kg,M.kg,true,2]];
  const fmt=(v,d)=>typeof v==='number'?(d===0?f0(v):d===2?v.toFixed(2):d===3?v.toFixed(3):String(v)):v;
  return `<div class="sp-mcmp${mi.close&&!on?' warn':''}" id="spMergeCmp"><b>🔗 แผ่นยึดผนัง A + D — เทียบแบบแยก 2 แผ่น กับแบบรวมแผ่นเดียว</b> · ตอนนี้ใช้: <b>${on?'แผ่นรวม (แผ่นเดียว)':'แยก 2 แผ่น'}</b>${mi.mode===''?' (อัตโนมัติ)':''}<div>${st}</div>
    <table><tr><th>รายการ</th><th class="${on?'':'cur'}">แยก 2 แผ่น (A, D)</th><th class="${on?'cur':''}">แผ่นรวมแผ่นเดียว</th></tr>${rows.map(([t,a,b,lb,d])=>{ const c=lb===null?['','']:cell(a,b,lb); return `<tr><td>${t}</td><td${c[0]}>${fmt(a,d)}</td><td${c[1]}>${fmt(b,d)}</td></tr>`; }).join('')}</table>
    <div class="sp-mbtns"><button type="button" class="action-btn${on?' on':''}" data-spm="1">🔗 รวมเป็นแผ่นเดียว</button><button type="button" class="action-btn${!on&&mi.mode==='0'?' on':''}" data-spm="0">↔ แยกกลับเป็น 2 แผ่น</button><button type="button" class="action-btn${mi.mode===''?' on':''}" data-spm="">⚙️ อัตโนมัติ</button>${on?'<button type="button" class="action-btn" data-se-plate="A">✏️ แก้ไขแผ่นรวมเต็มจอ</button>':''}</div>
    <div class="hint">แผ่นรวม: ถือเป็นแผ่นเหล็กแข็งแผ่นเดียว — ย้ายแรงปฏิกิริยาทุกจุดตามตำแหน่งจริงเข้าศูนย์กลางแผ่น (ΣR<sub>x</sub>, ΣR<sub>y</sub>, M = ΣM − Σe·R<sub>x</sub>) แล้วตรวจแรงแบกทาน/แรงดึง Anchor ตาม AISC DG1 · ความหนาคิด Cantilever จากผิวชิ้นส่วนที่ใกล้ขอบ/แถว Anchor ที่สุด · รอยเชื่อมตรวจแยกแต่ละจุดด้วยแรงของจุดนั้น</div></div>`;
}
function paintMerge(C,cfg){
  const box=$('spMergeIn'); if(!box) return; const on=!!(C&&C.mi.on); box.dataset.on=on?'1':'0';
  const s=$('spMergeStat'); if(s) s.innerHTML=!C?'ใช้ได้เฉพาะแบบที่มีแผ่นยึดผนัง 2 จุด':(C.mi.overlap?`<span class="ng">❌ ซ้อนกัน ${(-C.mi.gap).toFixed(1)} cm</span>`:C.mi.close?`<span class="ng">⚠ ชิดกัน ${C.mi.gap.toFixed(1)} cm</span>`:`<span class="ok">✓ ห่าง ${C.mi.gap.toFixed(1)} cm</span>`)+` · ใช้: <b>${on?'แผ่นรวม':'แยก 2 แผ่น'}</b>${C.mi.mode===''?' (อัตโนมัติ)':''} · แยก Ratio ${f3(C.S.ratio)} ${f2(C.S.kg)} kg / รวม Ratio ${f3(C.M.ratio)} ${f2(C.M.kg)} kg`;
  box.querySelectorAll('[data-spm]').forEach(b=>b.classList.toggle('on',!!C&&(b.dataset.spm==='1'?on:b.dataset.spm==='0'?(!on&&C.mi.mode==='0'):C.mi.mode==='')));
  if(C&&!on){ const set=(id,v)=>{ const e=$(id); if(e&&!isLocked(id)) e.value=String(v); }; set('sp_mB',C.mer.pl.B); set('sp_mN',C.mer.pl.N); set('sp_mtp',C.mer.pl.tp); set('sp_mn',C.mer.pl.nPerRow); }
  void cfg;
}
function setMerge(v){ const e=$('sp_merge'); if(!e) return; e.value=v==null?'':String(v); compute(); }
function plateChecks(cfg,an,forceSep){
  const mi=forceSep?null:mergeInfo(cfg,an.model);
  if(mi&&mi.on){ const e=mergedEntry(cfg,an,mi); e.mnt=an.model.plates[0].mnt; e.sb=e.w?steelBolt(cfg,e,e.w.Tanc,e.w.Vanc):null; if(e.sb) e.sb.combo=e.w.combo; return [e]; }
  return plateDefs(cfg,an).map(pd=>{
    let worst=null, wOk=true, sbW=null;
    const one=(c,pl)=>{
      const R=an.res[c.id].reactions[pd.node], pf=SE.plateForces(pd.face,R);
      const pc=SE.plateCheck(pl,pf);
      const LwT=pd.sec.type==='ROD'?Math.PI*pd.sec.dia:2*(pd.sec.b||pd.sec.d)+2*(pd.sec.t||0.5);
      const wc=SE.weldCheck(pd.par?Object.assign({},pd.sec,{par:true,Lp:pd.pl.N}):pd.sec,cfg.w,cfg.FEXX,{P:pf.P,M:pf.M,V:pf.V},pd.pl.tp,LwT,pl.method);
      // anchors per row / shear per anchor
      const nRow=pd.pl.nPerRow, nTot=2*nRow;
      const Tanc = pc.both ? (pc.Tu/nRow) : (isFinite(pc.Tu)&&pc.Tu>0 ? pc.Tu/nRow : 0);
      const Vanc = pf.V/nTot;
      return {combo:c,R,pf,pc,wc,Tanc,Vanc,score:Math.max(pc.ratio,wc.ratio)}; };
    PD(cfg).forEach(c=>{ const rec=one(c,pd.pl); if(!rec.wc.ok) wOk=false; if(!worst||rec.score>worst.score) worst=rec; });
    let anc=null; const ub=[];
    UB(cfg).forEach(c=>{ const r=one(c,isASD(cfg)?ancPl(pd.pl):pd.pl); ub.push(r); if(isASD(cfg)&&(!anc||r.score>anc.score)) anc=r;
      const sb=steelBolt(cfg,pd,r.Tanc,r.Vanc); if(sb&&(!sbW||sb.ratio>sbW.ratio)){ sbW=sb; sbW.combo=c; } });
    if(worst&&isASD(cfg)&&anc) worst=Object.assign({},worst,{anc});
    if(worst) worst=ancEnv(worst,ub);
    return Object.assign(pd,{w:worst,wOk,sb:sbW});
  });
}
function jointChecks(cfg,an){
  return an.model.joints.map(j=>{
    let worst=null;
    UB(cfg).forEach(c=>{
      const r=an.res[c.id].members[j.member]; let chk;
      const G=cfg.bolt.geo, mm=an.model.members.find(x=>x.id===j.member);
      if(G&&G.pts&&G.pts.length){ const jj={db:SE.BOLT_DIA[cfg.bolt.d],grade:cfg.bolt.grade,t:cfg.bolt.tp,Fu:cfg.mat.Fu};
        if(j.type==='gusset'){ const Pu=Math.max(Math.abs(r.Nmax),Math.abs(r.Nmin)); chk=SE.jointGeoCheck('gusset',jj,G,{Pu},mm.sec); chk.Pu=Pu; }
        else chk=SE.jointGeoCheck('endplate',jj,G,{M:Math.abs(r.Mi),V:Math.abs(r.f[1]),N:Math.max(0,-r.f[0])},mm.sec);
        chk.geo=true; chk.combo=c.name; if(!worst||chk.ratio>worst.ratio+1e-12||(Math.abs(chk.ratio-worst.ratio)<=1e-12&&chk.ratioF>worst.ratioF)) worst=chk; return; }
      if(j.type==='gusset'){ const Pu=Math.max(Math.abs(r.Nmax),Math.abs(r.Nmin));
        chk=SE.gussetCheck({db:SE.BOLT_DIA[cfg.bolt.d],grade:cfg.bolt.grade,tg:cfg.bolt.tp,Fu:cfg.mat.Fu,nb:cfg.bolt.n},Pu); chk.Pu=Pu; }
      else { const m=an.model.members.find(x=>x.id===j.member); const N=-r.f[0];
        chk=SE.endPlateCheck({db:SE.BOLT_DIA[cfg.bolt.d],grade:cfg.bolt.grade,tp:cfg.bolt.tp,Fu:cfg.mat.Fu,nb:cfg.bolt.n,nbt:cfg.bolt.n/2,pf:cfg.bolt.pf,p:Math.max(4,(m.sec.bf||m.sec.d)/2)},m.sec,{M:Math.abs(r.Mi),V:Math.abs(r.f[1]),N:Math.max(0,N)}); }
      chk.combo=c.name; if(!worst||chk.ratio>worst.ratio) worst=chk;
    });
    return Object.assign({},j,{chk:worst});
  });
}

/* ---------------- automatic design ---------------- */
/* ค่าที่โปรแกรมกำหนดอัตโนมัติ (🔓) — แก้ค่าเองในช่องใดจะล็อก 🔒 ช่องนั้นทันที */
const AUTO_F=['sp_pB','sp_pN','sp_ptp','sp_ped','sp_ped2','sp_pn','sp_qB','sp_qN','sp_qtp','sp_qn','sp_mB','sp_mN','sp_mtp','sp_mn','sp_w','sp_bd','sp_bn','sp_btp','sp_pf'];
const isLocked=id=>!!st.lock[id];
const up5=x=>Math.ceil(x/5-1e-9)*5, up05=x=>Math.ceil(x*2-1e-9)/2;
/* มาตรฐานรูปทรง: ระยะขอบ 5 cm (≥ AISC J3.4 สำหรับ M16 = 2.2 cm), ช่องว่างหัวน็อต 4 cm (≈2.5d, ใช้ประแจได้),
   ระยะห่าง Anchor ≥ 10 cm (≥ 6d ของ M16), ขนาดแผ่นปัดขึ้นทีละ 5 cm, ความหนา/รอยเชื่อม/Bolt จากตารางขนาดมาตรฐานที่มีขาย */
const STD={ed:5,ed2:5,cNut:4,sMin:10,Bmin:20,Bmin2:15,Nmin:20};
function plateFootprint(cfg,k){
  const md=SE.buildModel(cfg), pd=md.plates[k]; if(!pd) return null;
  const m=md.members.find(x=>x.id===pd.member), s=m.sec, nd=id=>md.nodes.find(n=>n.id===id);
  const a=nd(m.i), b=nd(m.j), L=Math.hypot(b.x-a.x,b.y-a.y)||1;
  const dep=s.depth||s.d||s.dia||5, wid=s.width||s.bf||s.b||s.dia||5;
  if(pd.par){ const P=k?cfg.plate2:cfg.plate; return {dep:(P&&P.N)||20,wid,face:pd.face,par:true}; }   // v2.9.4 เสาทาบแผ่นตลอด N
  // ความยาวรอยตัดบนแผ่น: แผ่นผนัง (ตั้งฉาก x) → dep/|cosθx| ; แผ่นพื้น (ตั้งฉาก y) → dep/|cosθy|
  const c=pd.face==='wall'?Math.abs((b.x-a.x)/L):Math.abs((b.y-a.y)/L);
  return {dep:dep/Math.max(0.35,c),wid,face:pd.face};
}
function autoGeom(cfg,log){
  [['plate','p',0,STD.Bmin],['plate2','q',1,STD.Bmin2]].forEach(([key,c,k,Bmin])=>{
    const fp=plateFootprint(cfg,k); if(!fp) return; const P=cfg[key], L=id=>isLocked('sp_'+c+id);
    if(key==='plate'){ if(!L('ed')) P.ed=STD.ed; if(!L('ed2')) P.ed2=STD.ed2; }
    const ed=key==='plate'?P.ed:Math.min(cfg.plate.ed,STD.ed), ed2=key==='plate'?P.ed2:Math.min(cfg.plate.ed2,STD.ed2);
    if(fp.par){ if(!L('N')) P.N=Math.max(STD.Nmin,P.N||0); if(!L('B')) P.B=Math.max(Bmin,up5(fp.wid+2*(STD.cNut+ed2))); if(!L('n')) P.nPerRow=2;
      log.push(`แผ่น A (เสาทาบแผ่น): Anchor อยู่ข้างเสา 2 ดอกต่อแถว → B = b + 2(${STD.cNut}+${ed2}) = ${fp.wid.toFixed(1)} + ${2*(STD.cNut+ed2)} ⇒ <b>${P.B}</b> cm, N ⇒ <b>${P.N}</b> cm`); return; }
    if(!L('N')) P.N=Math.max(STD.Nmin,up5(fp.dep+2*(STD.cNut+ed)));
    if(!L('B')) P.B=Math.max(Bmin,up5(fp.wid+5),up5(2*ed2+STD.sMin));
    if(!L('n')) P.nPerRow=(P.B-2*ed2)>=STD.sMin?(P.B-2*ed2>=45?3:2):1;
    log.push(`${k?'แผ่นจุด D':'แผ่นหลัก A'} (มาตรฐาน): รอยหน้าตัดบนแผ่น ${fp.dep.toFixed(1)}×${fp.wid.toFixed(1)} cm → N = ${fp.dep.toFixed(1)} + 2(${STD.cNut}+${ed}) ⇒ <b>${P.N}</b> cm, B ⇒ <b>${P.B}</b> cm, Anchor <b>${2*P.nPerRow}</b> ดอก${L('N')||L('B')?' (มีค่าที่ 🔒)':''}`);
  });
  if(!isLocked('sp_pf')) cfg.bolt.pf=Math.max(3.5,up05(1.5*SE.BOLT_DIA[cfg.bolt.d]+cfg.w));
}
function autoSections(cfg,log){
  const T=SE.TEMPLATES[cfg.tpl];
  const lists={}; Object.keys(T.groups).forEach(g=>{ lists[g]=SE.sectionsOfTypes([$('sp_t_'+g).value]).map(x=>SE.orientSec(x,axOf(g))); cfg.secs[g]=lists[g][0]; });
  let an, guard=0, done=false;
  while(!done && guard++<120){
    an=runAll(cfg); const mcs=memberChecks(cfg,an), dfs=deflChecks(cfg,an); done=true;
    const bump=new Set();
    mcs.forEach(x=>{ if(!x.chk.ok) bump.add(x.m.group); });
    dfs.forEach(d=>{ if(!d.ok){ const g0=lists[d.group]?d.group:(lists.arm?'arm':Object.keys(lists)[0]); bump.add(g0); if(cfg.secs.post) bump.add('post'); } });
    /* v2.10.0 เกณฑ์เฉพาะแบบ: Trapeze S (NFPA) → คาน · l/r ค้ำยัน → ค้ำยัน · เสานอกระนาบ (Pipe rack) → เสา */
    if(window.SupportPipe&&/^T(7|8|9|13)$/.test(BT(cfg.tpl))) SupportPipe.tplChecks(cfg,an,{mcs}).forEach(x=>{ if(x.ok) return; if(/Trapeze/.test(x.label)) bump.add('arm'); else if(/Sway/.test(x.label)&&lists.brace) bump.add('brace'); else if(/Pipe rack/.test(x.label)&&cfg.root==='fix') bump.add('post'); }); // floor types: post rotation adds to arm-tip deflection
    if(bump.size){ done=false; let moved=false;
      bump.forEach(g=>{ const L=lists[g], i=L.indexOf(cfg.secs[g]); if(i<L.length-1){ cfg.secs[g]=L[i+1]; moved=true; } });
      if(!moved){ // arm maxed out → stiffen brace for deflection
        if(cfg.secs.brace){ const L=lists.brace,i=L.indexOf(cfg.secs.brace); if(i<L.length-1){ cfg.secs.brace=L[i+1]; moved=true; } }
      }
      if(!moved){ log.push('⚠ หน้าตัดใหญ่สุดในรายการยังไม่ผ่าน — ลองเปลี่ยนชนิดหน้าตัดหรือลดระยะ/แรง'); break; }
    }
  }
  Object.keys(T.groups).forEach(g=>log.push(`${T.groups[g]}: เลือก <b>${cfg.secs[g].name}</b>${(cfg.secs[g].axis==='minor')?' (แกนรอง)':''} (${cfg.secs[g].w.toFixed(1)} kg/m)`));
}
function autoConn(cfg,log){
  autoGeom(cfg,log);
  let an=runAll(cfg);
  // plates: ความหนามาตรฐานบางสุดที่ผ่าน DG1 (ขยาย B/N ทีละ 5 cm ถ้าจำเป็นและไม่ได้ล็อก)
  const sizePlate=(key,i,c)=>{
    const P=cfg[key], tpL=isLocked('sp_'+c+'tp'), grow=(k)=>{ let g=false; if(!isLocked('sp_'+c+'N')){P.N+=5;g=true;} if(k&&!isLocked('sp_'+c+'B')){P.B+=5;g=true;} return g; };
    for(let k=0;k<12;k++){
      an=runAll(cfg); const pc=plateChecks(cfg,an,true)[i]; if(!pc) return;
      if(!isFinite(pc.w.pc.Tu)||!isFinite((pc.w.anc||pc.w).pc.Tu)){ if(!grow(false)) break; continue; }
      if(tpL) break;
      const treqAt=tt=>Math.max(...PD(cfg).map(cb=>{ const R=an.res[cb.id].reactions[pc.node]; return SE.plateCheck(Object.assign({},pc.pl,{tp:tt,Fy:SE.fyAt(cfg.pmat,tt)}),SE.plateForces(pc.face,R)).treq; }));
      const t=SE.PLATE_T.find(x=>x>=treqAt(x)-1e-9);
      if(t===undefined){ if(!grow(true)){ P.tp=SE.PLATE_T[SE.PLATE_T.length-1]; break; } continue; }
      P.tp=t; break;
    }
    log.push(`${i===0?'แผ่นเหล็กหลัก (A)':'แผ่นเหล็กจุด D'}: ${P.B}×${P.N} cm หนา <b>${(P.tp*10).toFixed(0)} มม.</b>${tpL?' 🔒':''}`);
  };
  sizePlate('plate',0,'p'); if(an.model.plates.length>1) sizePlate('plate2',1,'q');
  { const mi=mergeInfo(cfg,an.model); if(mi&&mi.on) autoMerge(cfg,an,log,mi); }
  // weld — ขนาดมาตรฐานเล็กสุดที่ผ่าน (≥ ขนาดต่ำสุด AISC Table J2.4 ตามความหนาแผ่น)
  if(!isLocked('sp_w')){
    const tmin=Math.min(cfg.plate.tp,...an.model.members.map(m=>m.sec.tf||m.sec.t||m.sec.tw||1)), wmin=tmin<=0.6?0.3:(tmin<=1.3?0.5:(tmin<=1.9?0.6:0.8));
    for(const w of SE.WELD_W.filter(x=>x>=wmin)){ cfg.w=w; an=runAll(cfg); if(plateChecks(cfg,an).every(p=>p.wOk)) break; }
  }
  log.push(`รอยเชื่อม Fillet: <b>${(cfg.w*10).toFixed(0)} มม.</b>${isLocked('sp_w')?' 🔒':''}`);
  // joint bolts — ขนาด/จำนวนมาตรฐาน (M12–M24) น้อยสุดที่ผ่าน
  if(an.model.joints.length){
    const j=an.model.joints[0];
    const ds=isLocked('sp_bd')?[cfg.bolt.d]:['M12','M16','M20','M24'];
    const ns=isLocked('sp_bn')?[cfg.bolt.n]:(j.type==='gusset'?[2,3,4,6]:[4,6,8]);
    const ts=isLocked('sp_btp')?[cfg.bolt.tp]:SE.PLATE_T.filter(t=>t>=(j.type==='endplate'?1.2:0.6));
    let found=false;
    if(cfg.bolt.geo){ // v2.5.5 รูปแบบพิกัดจริง: ปรับขนาด/ความหนา และจำนวนดอกตามแนวแรง (ระยะตามมาตรฐาน 3d, e ≥ Table J3.4) — แบบกำหนดเองคงพิกัด
      const G0=cfg.bolt.geo, cust=G0.pat==='C', nls=cust||isLocked('sp_bn')?[G0.nl]:[G0.nl,G0.nl+1,G0.nl+2,G0.nl+3].filter(x=>j.type==='gusset'||x===G0.nl);
      const pats=cust||isLocked('sp_bn')||j.type!=='endplate'?[G0.pat]:[G0.pat,...['X4','F6','X8'].filter(x=>x!==G0.pat)];
      geoLoop: for(const pt of pats) for(const nl of nls) for(const d of ds) for(const t of ts){ cfg.bolt.d=d; cfg.bolt.tp=t;
        if(!isLocked('sp_pf')) cfg.bolt.pf=Math.max(3.5,up05(1.5*SE.BOLT_DIA[d]+cfg.w));
        cfg.bolt.geo=cust?G0:SE.jointPattern(j.type,{pat:pt,d,nl,nc:G0.nc,pf:cfg.bolt.pf},an.model.members.find(x=>x.id===j.member).sec); cfg.bolt.n=cfg.bolt.geo.pts.length;
        if(jointChecks(cfg,an)[0].chk.ok){found=true;break geoLoop;} }
      if(!found){ cfg.bolt.geo=G0; cfg.bolt.n=G0.pts.length; }
      const ge=$('sp_bgeo'); if(ge) ge.value=JSON.stringify(cfg.bolt.geo);
    }
    else outer: for(const n of ns) for(const d of ds) for(const t of ts){ cfg.bolt.n=n; cfg.bolt.d=d; cfg.bolt.tp=t;
      if(!isLocked('sp_pf')) cfg.bolt.pf=Math.max(3.5,up05(1.5*SE.BOLT_DIA[d]+cfg.w));
      if(jointChecks(cfg,runAll(cfg))[0].chk.ok){found=true;break outer;} }
    log.push(found?`จุดต่อที่ B: Bolt <b>${cfg.bolt.n}-${cfg.bolt.d}</b> หนา ${j.type==='endplate'?'End Plate':'Gusset'} <b>${(cfg.bolt.tp*10).toFixed(0)} มม.</b>${j.type==='endplate'?`, p<sub>f</sub> = ${cfg.bolt.pf} cm`:''}`:'⚠ จุดต่อที่ B: ยังหา Bolt ที่ผ่านไม่ได้ภายใต้ค่าที่ล็อก — ปลดล็อก 🔓 หรือเพิ่มเกรด Bolt');
  }
}
function autoDesign(cfg){ const log=[]; autoSections(cfg,log); autoConn(cfg,log); return log; }
/* ตรวจค่าที่ป้อน — ค่าผิดช่วงหรือขัดกันทางเรขาคณิต */
function validate(cfg){
  const W=[]; const bad=(id,msg)=>{ W.push(msg); const e=$(id); if(e) e.classList.add('sp-badval'); };
  document.querySelectorAll('.sp-badval').forEach(e=>e.classList.remove('sp-badval'));
  const T=SE.TEMPLATES[cfg.tpl];
  if(cfg.tpl==='T6'&&SE.mountOf(cfg,0).pos!=='top'&&cfg.p.a>cfg.p.H) bad('sp_p_a',`ตำแหน่งแผ่น a = ${cfg.p.a} cm เกินความยาวเสา H = ${cfg.p.H} cm → ใช้ a = H (แผ่นที่โคนเสา)`);
  { const m0=SE.mountOf(cfg,0), N=cfg.plate.N; if(cfg.tpl==='T6'&&m0.type==='rcBeam'&&m0.pos!=='top'&&m0.yt>0){ const yc=SE.beamYt(m0,N); if(Math.abs(yc-m0.yt)>1e-6) bad('sp_myt',`ระยะกลางแผ่น → หลังคาน y<sub>t</sub> = ${m0.yt} cm ทำให้แผ่น N = ${N} cm ล้นคานลึก ${m0.h} cm → ใช้ y<sub>t</sub> = ${yc.toFixed(1)} cm (ช่วงที่ใช้ได้ ${(N/2).toFixed(1)}–${(m0.h-N/2).toFixed(1)} cm)`); } }  // v2.9.7
  if(BT(cfg.tpl)==='T13'&&!(cfg.p.H1<=cfg.p.H-10)) bad('sp_p_H1',`ความสูงคานล่าง H1 = ${cfg.p.H1} cm ต้องต่ำกว่าคานบน H = ${cfg.p.H} cm อย่างน้อย 10 cm → ใช้ H1 = ${SE.t13Geo(cfg.p).H1} cm`);   // v2.13.0
  T.params.forEach(([k,lab,,mn])=>{ if(!(cfg.p[k]>=(mn??10)&&cfg.p[k]<=1000)) bad('sp_p_'+k,`${lab} = ${cfg.p[k]} cm อยู่นอกช่วงใช้งาน ${mn??10}–1,000 cm`); });
  Object.entries(cfg.loads).forEach(([k,q])=>{ if(q.D<0||q.L<0) W.push(`แรง ${k}: D และ L ต้องไม่ติดลบ (ทิศลงเป็นบวก)`); });
  if(!(cfg.fc>=150&&cfg.fc<=600)) bad('sp_fc',`f'c = ${cfg.fc} ksc นอกช่วง 150–600 ksc`); (cfg.mounts||[]).forEach((m,i)=>{ if(m&&m.fc>0&&!(m.fc>=150&&m.fc<=600)) bad('sp_fc',`f'c จุดยึดที่ ${i+1} = ${m.fc} ksc นอกช่วง 150–600 ksc`); });  // v2.9.12
  if(!(cfg.A2A1>=1&&cfg.A2A1<=4)) bad('sp_a2a1','A2/A1 ต้องอยู่ระหว่าง 1–4 (AISC J8)');
  if(!(cfg.ha>=10)) bad('sp_ha',`h_a = ${cfg.ha} cm บางเกินไป (≥ 10 cm)`);
  if(!(cfg.K>=0.5&&cfg.K<=2.1)) bad('sp_k','K นอกช่วง 0.5–2.1');
  if(!(cfg.Cb>=1&&cfg.Cb<=3)) bad('sp_cb','Cb ต้องอยู่ระหว่าง 1.0–3.0');
  const MI=mergeInfo(cfg);
  if(MI&&!MI.on&&MI.overlap) bad('sp_qN',`แผ่น A กับแผ่น D ซ้อนกัน ${(-MI.gap).toFixed(1)} cm — กด 🔗 รวมเป็นแผ่นเดียว หรือลด N / เพิ่มระยะ H`);
  if(MI&&MI.on){ const P=cfg.merge, top=MI.yc+P.N/2-cfg.plate.ed-MI.hi, bot=MI.lo-(MI.yc-P.N/2+cfg.plate.ed);
    if(Math.min(top,bot)<2.5) bad('sp_mN',`แผ่นรวม: แถว Anchor ห่างผิวชิ้นส่วนเพียง ${Math.min(top,bot).toFixed(1)} cm (&lt; 2.5 cm ใส่น็อตไม่ได้) — เพิ่ม N เป็น ≥ ${up5(MI.hi-MI.lo+2*(STD.cNut+cfg.plate.ed))} cm`);
    if(P.B<Math.max(...MI.parts0.map(p=>p.wid))) bad('sp_mB',`แผ่นรวม: B = ${P.B} cm แคบกว่าชิ้นส่วน`);
    if(P.nPerRow>1&&(P.B-2*cfg.plate.ed2)/(P.nPerRow-1)<6*1.6) bad('sp_mn',`แผ่นรวม: ระยะห่าง Anchor ${((P.B-2*cfg.plate.ed2)/(P.nPerRow-1)).toFixed(1)} cm < 6d (M16 = 9.6 cm)`); }
  [['plate','p',0],['plate2','q',1]].forEach(([key,c,k])=>{ if(MI&&MI.on) return; const fp=plateFootprint(cfg,k); if(!fp) return; const P=cfg[key];
    const ed=k?Math.min(cfg.plate.ed,P.N/4):P.ed, ed2=k?Math.min(cfg.plate.ed2,P.B/4):P.ed2;
    if(!k&&ed<2.2) bad('sp_ped',`ed = ${ed} cm < ระยะขอบต่ำสุด AISC J3.4 (M16 = 2.2 cm)`);
    if(!k&&ed2<2.2) bad('sp_ped2',`ed2 = ${ed2} cm < ระยะขอบต่ำสุด AISC J3.4 (M16 = 2.2 cm)`);
    if(fp.par){ const cx=(P.nPerRow>1?P.B/2-ed2:0)-fp.wid/2; if(cx<2.5) bad(P.nPerRow>1?'sp_'+c+'B':'sp_'+c+'n',`แผ่น A (เสาทาบแผ่น): Anchor ห่างขอบเสาเพียง ${cx.toFixed(1)} cm (&lt; 2.5 cm ชนเสา/ใส่น็อตไม่ได้) — ใช้ Anchor 2 ดอกต่อแถว และ B ≥ ${up5(fp.wid+2*(STD.cNut+ed2))} cm`); }
    else { const clr=P.N/2-ed-fp.dep/2; if(clr<2.5) bad('sp_'+c+'N',`${k?'แผ่น D':'แผ่น A'}: แถว Anchor ห่างผิวชิ้นส่วนเพียง ${clr.toFixed(1)} cm (< 2.5 cm ใส่น็อตไม่ได้) — เพิ่ม N เป็น ≥ ${up5(fp.dep+2*(STD.cNut+ed))} cm`); }
    if(P.B<fp.wid) bad('sp_'+c+'B',`${k?'แผ่น D':'แผ่น A'}: B = ${P.B} cm แคบกว่าชิ้นส่วน (${fp.wid.toFixed(1)} cm)`);
    if(P.nPerRow>1&&(P.B-2*ed2)/(P.nPerRow-1)<6*1.6) bad('sp_'+c+'n',`${k?'แผ่น D':'แผ่น A'}: ระยะห่าง Anchor ${((P.B-2*ed2)/(P.nPerRow-1)).toFixed(1)} cm < 6d (M16 = 9.6 cm)`);
  });
  return W;
}
function ensureOpt(id,v){ const e=$(id); if(e&&e.tagName==='SELECT'&&![...e.options].some(o=>o.value===String(v))){ const o=document.createElement('option'); o.value=String(v); o.textContent=String(v); e.appendChild(o); } }
function writeBack(cfg,secsToo){
  if(secsToo) Object.keys(cfg.secs).forEach(g=>{ const s=$('sp_s_'+g); if(s){ s.value=cfg.secs[g].name; const a=$('sp_auto_'+g); if(a) a.textContent='(ออกแบบอัตโนมัติ)'; } });
  const set=(id,v)=>{ const e=$(id); if(e&&!isLocked(id)) e.value=String(v); };
  set('sp_ped',cfg.plate.ed); set('sp_ped2',cfg.plate.ed2); set('sp_pn',cfg.plate.nPerRow); set('sp_qn',cfg.plate2.nPerRow); set('sp_pf',cfg.bolt.pf);
  set('sp_pB',cfg.plate.B); set('sp_pN',cfg.plate.N); set('sp_ptp',cfg.plate.tp);
  set('sp_qB',cfg.plate2.B); set('sp_qN',cfg.plate2.N); set('sp_qtp',cfg.plate2.tp);
  if(cfg.merge&&$('sp_mB')&&(mergeInfo(cfg)||{}).on){ set('sp_mB',cfg.merge.B); set('sp_mN',cfg.merge.N); set('sp_mtp',cfg.merge.tp); set('sp_mn',cfg.merge.nPerRow); }
  set('sp_w',cfg.w); set('sp_bd',cfg.bolt.d); ensureOpt('sp_bn',cfg.bolt.n); set('sp_bn',cfg.bolt.n); set('sp_btp',cfg.bolt.tp); if(window.SupportJoint&&SupportJoint.summary) SupportJoint.summary();
  updMat();
}

/* ---------------- drawing ---------------- */
/* v2.9.8 แรงที่ป้อน · ทิศ · Reaction · ไดอะแกรม — ข้อมูลชุดเดียวกับที่ใช้วิเคราะห์ (SE.makeLoadCase) ใช้วาดทั้ง 2D และ 3D
   พิกัดแบบจำลอง: x = ตามแนวแขน (ออกจากผนัง/เสา +), y = ขึ้น + · Fy < 0 = แรงกดลง · Fx > 0 = ไปทาง +x */
function loadsOf(cfg,c){ return (c&&c.nf&&cfg.fp&&cfg.fp.on)?cfg.fp.loadsNF:cfg.loads; }
function lcOf(cfg,an,cid){ const c=CBS(cfg).find(x=>x.id===cid)||CBS(cfg)[0]; return {c,lc:SE.makeLoadCase(an.model,loadsOf(cfg,c),c,false,{mloads:cfg.mloads})}; }
const fmtKg=v=>Math.round(v).toLocaleString('en-US');
function mlDir(dir,m,md){ const a=md.nodes.find(n=>n.id===m.i), b=md.nodes.find(n=>n.id===m.j); const L=Math.hypot(b.x-a.x,b.y-a.y)||1, c=(b.x-a.x)/L, s=(b.y-a.y)/L;
  return dir==='G'?[0,-1]:dir==='GX'?[1,0]:dir==='GY'?[0,1]:dir==='L1'?[c,s]:[-s,c]; }
/* overlay ในพิกัดแบบจำลอง (cm) สำหรับภาพ 3D: ลูกศรแรง · Reaction · ไดอะแกรม M V N · รูปโก่ง */
function overlay(cfg,an,cid,o){
  o=o||{}; const md=an.model, r=an.res[cid]; if(!r) return null; const nd=id=>md.nodes.find(n=>n.id===id);
  const xs=md.nodes.map(n=>n.x), ys=md.nodes.map(n=>n.y), span=Math.max(30,Math.max(...xs)-Math.min(...xs),Math.max(...ys)-Math.min(...ys));
  const L0=span*0.22, out={arrows:[],dia:[],dash:[],labels:[],span};
  const {c,lc}=lcOf(cfg,an,cid);
  if(o.loads!==false){
    lc.nodal.forEach(f=>{ const n=nd(f.node), key=(Object.entries(md.loadNodes).find(([k,id])=>id===f.node)||[f.node])[0];
      if(Math.abs(f.Fy)>1e-9) out.arrows.push({at:[n.x,n.y],d:[0,Math.sign(f.Fy)],len:L0,t:`${key} = ${fmtKg(Math.abs(f.Fy))} kg ${f.Fy<0?'↓':'↑'}`,col:'#c0392b',kind:'load',F:[0,f.Fy]});
      if(Math.abs(f.Fx)>1e-9) out.arrows.push({at:[n.x,n.y],d:[Math.sign(f.Fx),0],len:L0*0.8,t:`H = ${fmtKg(Math.abs(f.Fx))} kg ${f.Fx>0?'→':'←'}`,col:'#c0392b',kind:'load',F:[f.Fx,0]}); });
    (cfg.mloads||[]).forEach(ml=>{ const m=md.members.find(x=>x.id===ml.member), v=+ml.val||0, k=SE.comboFactor(c,ml.case); if(!m||!v||!k) return;
      const a=nd(m.i), b=nd(m.j), L=Math.hypot(b.x-a.x,b.y-a.y); if(!L) return; let [dx,dy]=mlDir(ml.dir||'G',m,md); if(v<0){ dx=-dx; dy=-dy; }
      const pos=q=>ml.rel?(+q||0)*L:(+q||0), at=x=>[a.x+(b.x-a.x)*x/L,a.y+(b.y-a.y)*x/L], unit=ml.type==='P'?'kg':'kg/m', col=ml.case==='W'?'#1F6FEB':(ml.case==='E'?'#8e44ad':'#d35400');
      if(ml.type==='P'){ out.arrows.push({at:at(Math.min(L,Math.max(0,pos(ml.a)))),d:[dx,dy],len:L0*0.8,t:`${ml.case} ${Math.abs(v)} ${unit} (×${k})`,col,kind:'mload'}); }
      else { const xa=Math.max(0,pos(ml.a)), xb=Math.min(L,ml.b===''||ml.b==null?L:pos(ml.b)); if(xb<=xa) return; const n=Math.max(2,Math.round((xb-xa)/L*7));
        for(let i=0;i<=n;i++) out.arrows.push({at:at(xa+(xb-xa)*i/n),d:[dx,dy],len:L0*0.45,t:i===Math.round(n/2)?`${ml.case} ${Math.abs(v)} ${unit} (×${k})`:'',col,kind:'mload',thin:1}); } });
  }
  if(o.react!==false) Object.entries(r.reactions||{}).forEach(([id,R])=>{ const n=nd(id); if(!n) return;
    if(Math.abs(R.Rx)>0.5) out.arrows.push({at:[n.x,n.y],d:[Math.sign(R.Rx),0],len:L0*0.7,t:`R${id}x = ${fmtKg(Math.abs(R.Rx))} kg`,col:'#1a7f37',kind:'react',F:[R.Rx,0]});
    if(Math.abs(R.Ry)>0.5) out.arrows.push({at:[n.x,n.y],d:[0,Math.sign(R.Ry)],len:L0*0.7,t:`R${id}y = ${fmtKg(Math.abs(R.Ry))} kg`,col:'#1a7f37',kind:'react',F:[0,R.Ry]});
    if(Math.abs(R.Mz||0)>50) out.labels.push({at:[n.x,n.y],t:`M${id} = ${(Math.abs(R.Mz)/100).toFixed(1)} kg-m ${R.Mz>0?'↺':'↻'}`,col:'#1a7f37'});
    /* v2.9.11 แรงที่โครงสร้างกระทำต่อแผ่น/Anchor (= −R) สีม่วง พร้อมบอก ดึงถอน/อัด/เฉือน */
    const pd=(md.plates||[]).find(q=>q.node===id); if(pd&&o.anc!==false){ const wall=pd.face==='wall', ceil=pd.face==='ceil', Nn=wall?-R.Rx:(ceil?R.Ry:-R.Ry), Vt=wall?-R.Ry:-R.Rx, Ny=ceil?-Nn:Nn;
      if(Math.abs(Nn)>0.5) out.arrows.push({at:[n.x,n.y],d:wall?[Math.sign(Nn),0]:[0,Math.sign(Ny)],len:L0*0.55,t:`บน Anchor ${id}: ${Nn>0?'ดึงถอน T':'อัด C'} ${fmtKg(Math.abs(Nn))} kg`,col:'#7b2cbf',kind:'anc',F:wall?[Nn,0]:[0,Ny]});
      if(Math.abs(Vt)>0.5) out.arrows.push({at:[n.x,n.y],d:wall?[0,Math.sign(Vt)]:[Math.sign(Vt),0],len:L0*0.55,t:`เฉือนบน Anchor ${id}: V ${fmtKg(Math.abs(Vt))} kg`,col:'#7b2cbf',kind:'anc',F:wall?[0,Vt]:[Vt,0]}); } });
  const dk=o.dg;
  if(dk==='M'||dk==='V'||dk==='N'){ let mx=1e-9; md.members.forEach(m=>r.members[m.id].pts.forEach(p=>mx=Math.max(mx,Math.abs(p[dk])))); const amp=span*0.16/mx, sign=dk==='M'?-1:1;
    const col=dk==='M'?'#1F6FEB':(dk==='V'?'#1a7f37':'#C69214');
    md.members.forEach(m=>{ const a=nd(m.i), b=nd(m.j), rm=r.members[m.id], c2=rm.c, s2=rm.s, nx=-s2, ny=c2;
      const pts=rm.pts.map(p=>[a.x+c2*p.x+nx*p[dk]*amp*sign, a.y+s2*p.x+ny*p[dk]*amp*sign]); out.dia.push({pts:[[a.x,a.y],...pts,[b.x,b.y]],col});
      let pk=rm.pts[0]; rm.pts.forEach(p=>{ if(Math.abs(p[dk])>Math.abs(pk[dk])) pk=p; });
      if(Math.abs(pk[dk])<=1e-6) out.labels.push({at:[(a.x+b.x)/2,(a.y+b.y)/2],t:`${m.id}: ${dk} = 0 ${dk==='M'?'kg-m':'kg'}`,col});
      if(Math.abs(pk[dk])>1e-6) out.labels.push({at:[a.x+c2*pk.x+nx*pk[dk]*amp*sign, a.y+s2*pk.x+ny*pk[dk]*amp*sign],t:`${m.id}: ${dk} = ${dk==='M'?(pk[dk]/100).toFixed(1)+' kg-m':fmtKg(pk[dk])+' kg'}`,col}); }); }
  if(dk==='D'){ let dm=1e-9; Object.values(r.disp).forEach(d=>dm=Math.max(dm,Math.hypot(d.ux,d.uy))); const k=span*0.12/dm;
    md.members.forEach(m=>{ const a=nd(m.i), b=nd(m.j), da=r.disp[m.i], db=r.disp[m.j]; out.dash.push([[a.x+da.ux*k,a.y+da.uy*k],[b.x+db.ux*k,b.y+db.uy*k]]); });
    const tip=md.loadNodes.P||Object.values(md.loadNodes)[0], d=tip&&r.disp[tip], n=tip&&nd(tip); if(d) out.labels.push({at:[n.x+d.ux*k,n.y+d.uy*k],t:`δy = ${d.uy.toFixed(3)} cm (ขยาย ${k.toFixed(0)}×)`,col:'#c0392b'}); }
  out.title=(c?c.name||c.id:cid); return out;
}
let viewer3=null;
function draw3D(cfg,an){
  if(!window.Support3D) return;
  if(!viewer3) viewer3=Support3D.create($('sp3d'));
  if(!an.res[st.combo]) st.combo=(CBS(cfg).find(c=>c.id==='U2')||ULT(cfg)[0]||CBS(cfg)[0]).id;
  const sc=Support3D.buildScene(cfg,an,(st.last&&st.last.pcs)||[]); sc.ov=overlay(cfg,an,st.combo,st.d3); if(sc.ov) sc.title+=' — '+sc.ov.title+(st.d3.dg&&st.d3.dg!=='G'?' · '+({D:'การโก่งตัว',M:'โมเมนต์ M',V:'เฉือน V',N:'แรงตามแกน N'})[st.d3.dg]:'');
  sc.rebar=st.d3.rebar!==false; viewer3.setScene(sc); paint3dBar(); }
function paint3dBar(){ paintDg(); const a=$('sp3dLoads'), b=$('sp3dReact'), c=$('sp3dRebar'); if(a) a.checked=st.d3.loads!==false; if(b) b.checked=st.d3.react!==false; if(c) c.checked=st.d3.rebar!==false; paint3v(); }
/* v2.14.1: 2D ⇄ 3D ในกรอบจอภาพเดียว — แถบคำสั่งไม่ย้ายที่ · ความสูงจอคงเดิม (ใช้ความสูงรูป 2D ล่าสุด) · ค่อย ๆ แสดง (fade) · ผลที่เลือก/ชุดแรง/มุมกล้องใช้ร่วมกัน */
let r3o=null;
function paintDg(){ const r=st.d3.dg||'M'; document.querySelectorAll('.sp-dg').forEach(b=>{ const on=b.dataset.dg==='3D'?st.diag==='3D':b.dataset.dg===r; b.classList.toggle('active',on); b.setAttribute('aria-pressed',on?'true':'false');
    /* v2.14.4: ปุ่มสลับมิติ = ปุ่มสวิตช์ ชื่อสลับตามโหมด · อยู่ 2D แสดง “🧊 ดู 3D” · อยู่ 3D แสดง “📐 กลับ 2D” */
    if(b.dataset.dg==='3D'){ const lb=on?'📐 กลับ 2D':'🧊 ดู 3D'; if(b.dataset.lb!==lb){ b.dataset.lb=lb; b.textContent=lb; } b.title=on?'ตอนนี้แสดง 3D — กดเพื่อกลับไปรูป 2D (ผลที่เลือกและชุดแรงคงเดิม)':'ตอนนี้แสดง 2D — กดเพื่อดูภาพ 3D (ผลที่เลือกและชุดแรงคงเดิม)'; } }); }
function fadeIn(el){ if(!el) return; el.classList.remove('sp-fadein'); void el.offsetWidth; el.classList.add('sp-fadein'); }
/* v2.14.4: ปุ่มมุมมอง 3D ที่กดอยู่ + ช่องติ๊กที่เปิดแสดง = สีเข้ม */
function paint3v(){ const v=st.d3.view||'iso'; document.querySelectorAll('#sp3dBar .sp-3dv').forEach(b=>{ const on=b.dataset.v===v; b.classList.toggle('active',on); b.setAttribute('aria-pressed',on?'true':'false'); });
  document.querySelectorAll('#spChk .sp-3dchk,#sp3dBar .sp-3dchk').forEach(l=>{ const i=l.querySelector('input'); l.classList.toggle('on',!!(i&&i.checked)); }); }
function stage3D(is3){ const svg=$('spSvg'), w3=$('sp3dWrap'), b3=$('sp3dBar'), vp=$('spVp'); if(!svg||!w3) return;
  if(is3&&svg.style.display!=='none'){ const h=svg.getBoundingClientRect().height; if(h>120) st.vpH=h; }
  const was3=!w3.hidden; svg.style.display=is3?'none':''; w3.hidden=!is3; if(b3) b3.hidden=!is3; { const ck=$('spChk'); if(ck) ck.hidden=!is3; } if(vp) vp.dataset.dim=is3?'3d':'2d';
  if(is3){ size3D();
    const cv=$('sp3d'); /* v2.15.1 fix: cv ไม่ได้ประกาศ → 'cv is not defined' ในเบราว์เซอร์จริง (jsdom ไม่มี ResizeObserver จึงไม่เจอ) */ if(!r3o&&window.ResizeObserver&&cv){ r3o=new ResizeObserver(()=>{ if(viewer3&&st.diag==='3D'&&viewer3.redraw) viewer3.redraw(); }); r3o.observe(cv); } }
  if(was3!==is3) fadeIn(is3?w3:svg); paintDg(); paint3v(); fitOvl(); }
/* v2.14.2: แถบคำสั่งลอยอยู่ในภาพ (2D และ 3D) — เว้นที่บน/ล่างของภาพเท่าความสูงแถบ เพื่อไม่ให้บังรูป */
let ovo=null;
/* v2.15.0 ภาพ 3D สูงเต็มพื้นที่ tab (จอ − หัวที่ติดด้านบน − ขอบ) · ไม่เตี้ยกว่าเนื้อหาแผงข้าง · แผงบน/ล่างหักความสูงแผง */
let s3need=0, s3hz=0, s3top=null, s3tt=0;
function size3D(need,hzH){ if(need!==undefined){ s3need=need||0; s3hz=hzH||0; } const cv=$('sp3d'); if(!cv||st.diag!=='3D') return;
  const AV=window.AnchorVP, now=Date.now(); if(s3top===null||now-s3tt>2000){ s3top=AV&&AV.stickyTop?AV.stickyTop():0; s3tt=now; } const top=s3top;   /* หัวที่ติดด้านบน: วัดไม่เกินทุก 2 วินาที */
  let h=Math.round((window.innerHeight||900)-top-s3hz-44); h=Math.max(420,Math.min(1100,h)); if(s3need-20>h) h=Math.min(1400,s3need-20);
  if(Math.abs((parseFloat(cv.style.height)||0)-h)>2) cv.style.height=h+'px'; }
window.addEventListener('resize',()=>{ try{ fitOvl(); }catch(e){} });
function fitOvl(){ const vp=$('spVp'); if(!vp) return; const sd=$('spSide'), b3=$('sp3dBar');
  /* v2.14.6: ชุดคำสั่งทั้งหมดอยู่ในแผงด้านขวาของจอรูป (จอกว้าง) — เว้นที่ขวาเท่าความกว้างแผง (--ovr) · จอแคบ ≤ 700 px = แผงอยู่เหนือรูป (ไม่ลอยทับ) */
  const side=!(window.matchMedia&&window.matchMedia('(max-width:700px)').matches); vp.classList.toggle('sp-3dside',side); vp.classList.toggle('vs-wide',side);
  const AV=window.AnchorVP, dk=AV&&AV.dockPos?AV.dockPos():'r', hz=dk==='t'||dk==='b'; if(AV&&AV.dockCls) AV.dockCls(vp);
  { const ck=$('spChk'); if(ck&&sd&&ck.parentNode!==sd) sd.appendChild(ck); }   /* v2.15.0 ช่องติกอยู่ในแผงคำสั่ง */
  const col=!!(sd&&sd.classList.contains('vs-hide'));
  const rr=side&&sd&&!hz?Math.ceil(sd.getBoundingClientRect().width||(col?40:300))+16:0;
  vp.style.setProperty('--ovt',side?'10px':'0px'); vp.style.setProperty('--ovb','0px'); vp.style.setProperty('--ovr',rr+'px');
  size3D(side&&!hz&&sd&&!col?sd.scrollHeight:0, hz&&sd?sd.getBoundingClientRect().height+8:0);
  if(!ovo&&window.ResizeObserver){ ovo=new ResizeObserver(()=>fitOvl()); if(sd) ovo.observe(sd); if(b3) ovo.observe(b3); } }
function drawModel(cfg,an){
  const is3=st.diag==='3D'; stage3D(is3);
  if(is3){ draw3D(cfg,an); return; }
  if(!an.res[st.combo]) st.combo=(CBS(cfg).find(c=>c.id==='U2')||ULT(cfg)[0]||CBS(cfg)[0]).id;
  const svg=$('spSvg'), md=an.model, r=an.res[st.combo];
  const xs=md.nodes.map(n=>n.x), ys=md.nodes.map(n=>n.y); const mb=mountBox(cfg,md); if(mb){ xs.push(mb[0],mb[2]); ys.push(mb[1],mb[3]); }
  const x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys);
  /* v2.9.7 แบบ 6: ขยายขอบซ้าย/ขวา ให้มิติ a · H · y_t และป้ายท่อไม่ถูกตัดขอบภาพ */
  const w6=cfg.tpl==='T6', Wd=w6?800:640,Hd=430,pad=80,pL=w6?160:pad,pR=w6?170:pad, sc=Math.min((Wd-pL-pR)/Math.max(1,x1-x0),(Hd-2*pad)/Math.max(1,y1-y0));
  svg.setAttribute('viewBox',`0 0 ${Wd} ${Hd}`);
  const X=x=>pL+(x-x0)*sc+((Wd-pL-pR)-(x1-x0)*sc)/2, Y=y=>Hd-pad-(y-y0)*sc-((Hd-2*pad)-(y1-y0)*sc)/2;
  let g='<defs><marker id="spAr" markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto"><path d="M0,0 L8,4 L0,8 z" fill="#c0392b"/></marker></defs>';
  // support surfaces
  const wall=(md.plates[0]||{}).face==='wall';
  g+=mountSvg(cfg,md,X,Y,sc,x0,x1,y0,y1,wall);
  g='<defs><pattern id="spHatch" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="7" stroke="#9aa4b2" stroke-width="2"/></pattern></defs>'+g;
  const nd=id=>md.nodes.find(n=>n.id===id);
  const maxAbs=k=>Math.max(1e-9,...md.members.map(m=>Math.max(...r.members[m.id].pts.map(p=>Math.abs(p[k])))));
  const kMap={M:'M',V:'V',N:'N'}; const dk=kMap[st.diag];
  const axTag=sec=>(sec.type==='H'||sec.type==='C')?(sec.axis==='minor'?' ⇔แกนรอง':' ⇕แกนหลัก'):'';
  const amp=dk?55/maxAbs(dk):0;
  // deflection scale
  let dmax=1e-9; Object.values(r.disp).forEach(d=>dmax=Math.max(dmax,Math.hypot(d.ux,d.uy)));
  const dsc=st.diag==='D'?40/(dmax*sc):0;
  md.members.forEach(m=>{
    const a=nd(m.i),b=nd(m.j), rm=r.members[m.id], col=m.group==='arm'?'#0B2545':(m.group==='post'?'#13315C':'#C69214');
    g+=`<line x1="${X(a.x)}" y1="${Y(a.y)}" x2="${X(b.x)}" y2="${Y(b.y)}" stroke="${col}" stroke-width="${m.kind==='truss'?4:6}" stroke-linecap="round" opacity="${st.diag==='G'?1:0.35}"/>`;
    if(dk){
      const c=rm.c,s=rm.s, nx=-s, ny=c; // local +y normal (world)
      const sign=dk==='M'?-1:1;  // draw M on tension side convention
      const pts=rm.pts.map(p=>{ const wx=a.x+c*p.x, wy=a.y+s*p.x; const v=p[dk]*amp*sign; return [X(wx)+nx*v, Y(wy)-ny*v]; });
      const base=[[X(a.x),Y(a.y)],...pts,[X(b.x),Y(b.y)]];
      g+=`<polygon points="${base.map(q=>q.join(',')).join(' ')}" fill="${dk==='M'?'rgba(31,111,235,.18)':(dk==='V'?'rgba(26,127,55,.18)':'rgba(198,146,20,.22)')}" stroke="${dk==='M'?'#1F6FEB':(dk==='V'?'#1a7f37':'#C69214')}" stroke-width="1.4"/>`;
      // label extreme
      let pk=rm.pts[0]; rm.pts.forEach(p=>{ if(Math.abs(p[dk])>Math.abs(pk[dk])) pk=p; });
      if(Math.abs(pk[dk])>1e-6){ const wx=a.x+c*pk.x, wy=a.y+s*pk.x, v=pk[dk]*amp*sign; const lx=X(wx)+nx*v, ly=Y(wy)-ny*v;
        const val=dk==='M'?(pk[dk]/100).toFixed(1)+' kg-m':Math.round(pk[dk]).toLocaleString()+' kg';
        g+=`<text x="${lx+4}" y="${ly-4}" class="sp-lbl">${val}</text>`; }
    }
    if(st.diag==='D'){
      const da=r.disp[m.i], db=r.disp[m.j];
      g+=`<line x1="${X(a.x+da.ux*dsc)}" y1="${Y(a.y+da.uy*dsc)}" x2="${X(b.x+db.ux*dsc)}" y2="${Y(b.y+db.uy*dsc)}" stroke="#c0392b" stroke-width="2.4" stroke-dasharray="6,3"/>`;
    }
  });
  if(st.diag==='D'){ const tip=md.loadNodes.P, d=r.disp[tip], n=nd(tip); g+=`<text x="${X(n.x)+8}" y="${Y(n.y)+22}" class="sp-lbl" fill="#c0392b">δy = ${d.uy.toFixed(3)} cm (ขยาย ${dsc.toFixed(0)}×)</text>`; }
  // supports & nodes
  Object.entries(md.supports).forEach(([id,R])=>{ const n=nd(id); const fixed=R[2]===1;
    g+= fixed?`<rect x="${X(n.x)-6}" y="${Y(n.y)-6}" width="12" height="12" fill="#0B2545"/>`:`<circle cx="${X(n.x)}" cy="${Y(n.y)}" r="6" fill="#fff" stroke="#0B2545" stroke-width="2.5"/>`; });
  md.nodes.forEach(n=>{ g+=`<circle cx="${X(n.x)}" cy="${Y(n.y)}" r="2.6" fill="#0B2545"/><text x="${X(n.x)+7}" y="${Y(n.y)-8}" class="sp-node">${n.id}</text>`; });
  // loads — v2.9.8 ใช้แรงชุดเดียวกับที่วิเคราะห์ (SE.makeLoadCase) ทิศตามเครื่องหมายจริง: Fy < 0 ลง, Fy > 0 ขึ้น (แรงยก), Fx > 0 → ขวา
  { const {lc}=lcOf(cfg,an,st.combo);
    lc.nodal.forEach(f=>{ const n=nd(f.node), k=(Object.entries(md.loadNodes).find(([kk,id])=>id===f.node)||[f.node])[0], x=X(n.x), y=Y(n.y);
      if(Math.abs(f.Fy)>1e-9){ const dn=f.Fy<0, y1=dn?y-58:y+58, y2=dn?y-8:y+8;
        g+=`<line class="sp-ldarr" data-k="${k}" data-fy="${f.Fy.toFixed(2)}" x1="${x}" y1="${y1}" x2="${x}" y2="${y2}" stroke="#c0392b" stroke-width="2.6" marker-end="url(#spAr)"/><text x="${x+6}" y="${dn?y-46:y+50}" class="sp-lbl" fill="#c0392b">${k} = ${fmtKg(Math.abs(f.Fy))} kg ${dn?'↓':'↑ (ยก)'}</text>`; }
      if(Math.abs(f.Fx)>1e-9){ const rt=f.Fx>0;
        g+=`<line class="sp-ldarr" data-k="${k}" data-fx="${f.Fx.toFixed(2)}" x1="${x-(rt?60:-60)}" y1="${y+16}" x2="${x-(rt?8:-8)}" y2="${y+16}" stroke="#c0392b" stroke-width="2.4" marker-end="url(#spAr)"/><text x="${x-58}" y="${y+32}" class="sp-lbl" fill="#c0392b">H = ${fmtKg(Math.abs(f.Fx))} kg ${rt?'→':'←'}</text>`; } }); }
  // v2.9.8 Reaction (แรงที่จุดยึดกระทำต่อโครงสร้าง) แสดงในมุมมองผลวิเคราะห์
  if(st.diag!=='G'){ g+='<defs><marker id="spArR" markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto"><path d="M0,0 L8,4 L0,8 z" fill="#1a7f37"/></marker></defs>';
    Object.entries(r.reactions||{}).forEach(([id,R])=>{ const n=nd(id); if(!n) return; const x=X(n.x), y=Y(n.y);
      if(Math.abs(R.Ry)>0.5){ const up=R.Ry>0; g+=`<line class="sp-rcarr" data-n="${id}" data-ry="${R.Ry.toFixed(2)}" x1="${x+14}" y1="${up?y+52:y-52}" x2="${x+14}" y2="${up?y+8:y-8}" stroke="#1a7f37" stroke-width="2.2" marker-end="url(#spArR)"/><text x="${x+18}" y="${up?y+48:y-40}" class="sp-lbl" fill="#1a7f37">R${id}y = ${fmtKg(Math.abs(R.Ry))} kg</text>`; }
      if(Math.abs(R.Rx)>0.5){ const rt=R.Rx>0; g+=`<line class="sp-rcarr" data-n="${id}" data-rx="${R.Rx.toFixed(2)}" x1="${rt?x-56:x+56}" y1="${y-14}" x2="${rt?x-8:x+8}" y2="${y-14}" stroke="#1a7f37" stroke-width="2.2" marker-end="url(#spArR)"/><text x="${rt?x-56:x+12}" y="${y-20}" class="sp-lbl" fill="#1a7f37">R${id}x = ${fmtKg(Math.abs(R.Rx))} kg</text>`; }
      if(Math.abs(R.Mz||0)>50) g+=`<text x="${x+18}" y="${y+18}" class="sp-lbl" fill="#1a7f37">M${id} = ${(Math.abs(R.Mz)/100).toFixed(1)} kg-m ${R.Mz>0?'↺':'↻'}</text>`;
      /* v2.9.11 แรงที่โครงสร้างกระทำต่อแผ่น/Anchor = −R (สีม่วง) — ชี้ออกจากผิวคอนกรีต = ดึงถอน · ชี้เข้าผิว = อัด */
      const pd=(md.plates||[]).find(q=>q.node===id); if(pd){ const wall=pd.face==='wall', ceil=pd.face==='ceil', Nn=wall?-R.Rx:(ceil?R.Ry:-R.Ry), Vt=wall?-R.Ry:-R.Rx, tx=Nn>0?'ดึงถอน T':'อัด C';
        if(Math.abs(Nn)>0.5){ if(wall){ const o2=Nn>0; g+=`<line class="sp-ancarr" data-n="${id}" data-nn="${Nn.toFixed(2)}" x1="${o2?x-44:x+52}" y1="${y+30}" x2="${o2?x+4:x+4}" y2="${y+30}" stroke="#7b2cbf" stroke-width="2.4" marker-end="url(#spArA)"/><text x="${x+8}" y="${y+44}" class="sp-lbl sp-anclbl" fill="#7b2cbf">บน Anchor ${id}: ${tx} ${fmtKg(Math.abs(Nn))} kg</text>`; }
          else { const o2=ceil?Nn<0:Nn>0; g+=`<line class="sp-ancarr" data-n="${id}" data-nn="${Nn.toFixed(2)}" x1="${x-16}" y1="${o2?y+44:y-52}" x2="${x-16}" y2="${o2?y-4:y-4}" stroke="#7b2cbf" stroke-width="2.4" marker-end="url(#spArA)"/><text x="${x-20}" y="${y+58}" text-anchor="end" class="sp-lbl sp-anclbl" fill="#7b2cbf">บน Anchor ${id}: ${tx} ${fmtKg(Math.abs(Nn))} kg</text>`; } }
        if(Math.abs(Vt)>0.5){ if(wall){ const dn=Vt<0; g+=`<line class="sp-ancarr" data-n="${id}" data-vt="${Vt.toFixed(2)}" x1="${x-8}" y1="${dn?y-46:y+46}" x2="${x-8}" y2="${dn?y-4:y+4}" stroke="#7b2cbf" stroke-width="2" stroke-dasharray="5,2" marker-end="url(#spArA)"/><text x="${x-12}" y="${dn?y-50:y+60}" text-anchor="end" class="sp-lbl sp-anclbl" fill="#7b2cbf">เฉือนบน Anchor V ${fmtKg(Math.abs(Vt))} kg ${dn?'↓':'↑'}</text>`; }
          else { const lt=Vt<0; g+=`<line class="sp-ancarr" data-n="${id}" data-vt="${Vt.toFixed(2)}" x1="${lt?x+46:x-46}" y1="${y+10}" x2="${lt?x+4:x-4}" y2="${y+10}" stroke="#7b2cbf" stroke-width="2" stroke-dasharray="5,2" marker-end="url(#spArA)"/><text x="${x+8}" y="${y+24}" class="sp-lbl sp-anclbl" fill="#7b2cbf">เฉือนบน Anchor V ${fmtKg(Math.abs(Vt))} kg ${lt?'←':'→'}</text>`; } } } });
    g+=`<defs><marker id="spArA" markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto"><path d="M0,0 L8,4 L0,8 z" fill="#7b2cbf"/></marker></defs><text x="8" y="${Hd-8}" class="sp-lbl sp-rcleg"><tspan fill="#1a7f37">━ R = แรงที่จุดยึดกระทำต่อโครงสร้าง</tspan><tspan fill="#7b2cbf"> · ━ −R = แรงที่กระทำต่อแผ่น/Anchor (ใช้ออกแบบ): ออกจากผิว = ดึงถอน, เข้าผิว = อัด</tspan></text>`; }
  // dimensions (geometry view)
  if(st.diag==='G'){
    const p=cfg.p, dim=(xa,ya,xb,yb,t,o)=>`<line x1="${xa}" y1="${ya}" x2="${xb}" y2="${yb}" stroke="#5a6472" stroke-width="1" marker-start="url(#spAr)"/><text x="${(xa+xb)/2+(o?o[0]:0)}" y="${(ya+yb)/2+(o?o[1]:-5)}" class="sp-dim${/^(L1|L2|Lb|L|H|a|e|EP|yt)\s*=/.test(t)?' cn-sym':''}" data-f="${((k)=>k==='yt'?'sp_myt':'sp_p_'+k)((/^(L1|L2|Lb|L|H|a|e|EP|yt)(?=\s*=)/.exec(t)||[''])[0])}" text-anchor="middle">${t}</text>`;
    const yb=Y(y0)+34;
    if(cfg.tpl==='T1'||SE.baseTpl(cfg.tpl)==='T3'){ const yy=cfg.tpl==='T1'?Y(0)+34:Y(0)-30; g+=dim(X(0),yy,X(p.L1),yy,'L1 = '+p.L1+' cm')+dim(X(p.L1),yy,X(p.L1+p.L2),yy,'L2 = '+p.L2+' cm');
      const xh=X(0)-34; g+=dim(xh,Y(0),xh,Y(cfg.tpl==='T1'?p.H:-p.H),'H = '+p.H,[-26,0]);
      const br=md.members.find(m=>m.group==='brace'); const L=Math.hypot(p.L1,p.H); const a=Math.atan2(p.H,p.L1)/Math.PI*180;
      g+=`<text x="${X(p.L1/2)+8}" y="${Y((cfg.tpl==='T1'?p.H:-p.H)/2)}" class="sp-dim">${br.group==='brace'?(cfg.tpl==='T1'?'Tie':'Strut'):''} ยาว ${L.toFixed(1)} cm · ${a.toFixed(1)}°</text>`; }
    if(BT(cfg.tpl)==='T2') g+=dim(X(0),Y(0)+34,X(p.L),Y(0)+34,'L = '+p.L+' cm');
    if(BT(cfg.tpl)==='T4'){ g+=dim(X(0),Y(p.H)-34,X(p.L),Y(p.H)-34,'L = '+p.L+' cm')+dim(X(0)-34,Y(0),X(0)-34,Y(p.H),'H = '+p.H,[-26,0]); }
    if(BT(cfg.tpl)==='T5'){ g+=dim(X(-p.L1),Y(p.H)-34,X(0),Y(p.H)-34,'L1 = '+p.L1)+dim(X(0),Y(p.H)-34,X(p.L2),Y(p.H)-34,'L2 = '+p.L2)+dim(X(0)+34,Y(0),X(0)+34,Y(p.H),'H = '+p.H,[30,0]); }
    if(cfg.tpl==='T6'&&!wall){ const q=SE.t6Geo(p,true), yt=q.a+q.H, ya6=Y(yt)-40;
      g+=dim(X(0)-34,Y(0),X(0)-34,Y(q.a),'a = '+p.a,[-26,0])+dim(X(0)-34,Y(q.a),X(0)-34,Y(yt),'H = '+p.H,[-26,0])
        +dim(X(0),ya6,X(q.xE),ya6,'Lb = '+q.xE.toFixed(0))+dim(X(q.xE),ya6,X(q.L),ya6,'EP = '+(q.L-q.xE).toFixed(0)+' cm')+dim(X(0),ya6-26,X(q.L),ya6-26,'L = '+q.L+' cm (เสา → จุดแขวนท่อ)')+(q.e>0?dim(X(q.L),ya6,X(q.L+q.e),ya6,'e = '+q.e):'');
      const Lbr=Math.hypot(q.xE,q.H), ang=Math.atan2(q.H,q.xE)/Math.PI*180;
      g+=`<text x="${X(q.xE/2)+10}" y="${Y(q.a+q.H/2)+16}" class="sp-dim">ค้ำยัน ยาว ${Lbr.toFixed(1)} cm · ${ang.toFixed(1)}°</text>`;
      const pp=nd('P'); g+=`<line x1="${X(pp.x)}" y1="${Y(pp.y)+4}" x2="${X(pp.x)}" y2="${Y(pp.y)+16}" stroke="#5a6472" stroke-width="1.6"/><circle cx="${X(pp.x)}" cy="${Y(pp.y)+26}" r="10" fill="none" stroke="#c0392b" stroke-width="2"/><text x="${X(pp.x)+14}" y="${Y(pp.y)+30}" class="sp-dim">ท่อ ${esc6($('sp_pipe')?SE.pipeWeight($('sp_pipe').value,1).name:'6"')}</text>`; }
    if(cfg.tpl==='T6'&&wall){ const q=SE.t6Geo(p), yb6=Y(-q.H)+54, mb6=mountBox(cfg,md), xr=(mb6?X(mb6[0]):X(0)-20)-22;
      /* v2.9.4 เสาชิดผิวคาน: มิติ a (ยอดเสา → กึ่งกลางแผ่น) + H ทางซ้าย · Lb · L · e ด้านล่าง */
      const m60=SE.mountOf(cfg,0), yt6=m60.type==='rcBeam'&&m60.pos!=='top'?SE.beamYt(m60,cfg.plate.N):null;
      g+=(yt6!=null?`<line x1="${xr-70}" y1="${Y(-q.a+yt6)}" x2="${X(-m60.b)}" y2="${Y(-q.a+yt6)}" stroke="#9aa4b2" stroke-dasharray="3 3"/><line x1="${xr-70}" y1="${Y(-q.a)}" x2="${X(0)}" y2="${Y(-q.a)}" stroke="#9aa4b2" stroke-dasharray="3 3"/>`+dim(xr-64,Y(-q.a),xr-64,Y(-q.a+yt6),'yt = '+(+yt6).toFixed(1),[-30,4]):'')
        +(q.a>0?dim(xr,Y(0),xr,Y(-q.a),'a = '+q.a,[-26,0]):'')+dim(xr-30,Y(0),xr-30,Y(-q.H),'H = '+q.H,[-26,0])
        +dim(X(0),yb6,X(q.xE),yb6,'Lb = '+q.xE.toFixed(0))+dim(X(q.xE),yb6,X(q.L),yb6,'EP = '+(q.L-q.xE).toFixed(0)+' cm')
        +dim(X(0),yb6+30,X(q.L),yb6+30,'L = '+q.L+' cm (ผิวคาน → จุดแขวนท่อ)')+(q.e>0?dim(X(q.L),yb6,X(q.L+q.e),yb6,'e = '+q.e):'');
      const Lbr=Math.hypot(q.xE,q.H), ang=Math.atan2(q.H,q.xE)/Math.PI*180;
      g+=`<text x="${X(q.xE/2)+10}" y="${Y(-q.H/2)-4}" class="sp-dim">ค้ำยัน ยาว ${Lbr.toFixed(1)} cm · ${ang.toFixed(1)}°</text>`;
      const pp=nd('P'); g+=`<line x1="${X(pp.x)}" y1="${Y(pp.y)+4}" x2="${X(pp.x)}" y2="${Y(pp.y)+16}" stroke="#5a6472" stroke-width="1.6"/><circle cx="${X(pp.x)}" cy="${Y(pp.y)+26}" r="10" fill="none" stroke="#c0392b" stroke-width="2"/><text x="${X(pp.x)+14}" y="${Y(pp.y)+30}" class="sp-dim">ท่อ ${esc6($('sp_pipe')?SE.pipeWeight($('sp_pipe').value).name:'6"')} (แขวนเกลียว)</text>`; }
    if(SE.baseTpl(cfg.tpl)==='T7'||BT(cfg.tpl)==='T9'){ const t7=SE.baseTpl(cfg.tpl)==='T7', q=t7?SE.t7Geo(p):SE.t9Geo(p), yB=t7?-p.H:p.H, yd=t7?Y(yB)+44:Y(yB)-40, ks=t7?['a1','a2']:['a1','a2','a3'], xs=t7?[q.a1,q.a2]:q.a;
      const ch=[0].concat(xs,[p.S]), o2=t7?26:-26; for(let i=0;i<ch.length-1;i++){ if(ch[i+1]-ch[i]>0.5) g+=dim(X(ch[i]),yd,X(ch[i+1]),yd,(ch[i+1]-ch[i]).toFixed(0)); }
      g+=dim(X(0),yd+o2,X(p.S),yd+o2,'S = '+p.S+' cm ('+ks.map((k,i)=>k+' = '+(+xs[i]).toFixed(0)).join(', ')+')')+dim(X(p.S)+34,Y(0),X(p.S)+34,Y(yB),'H = '+p.H,[30,0]);
      xs.forEach((x,i)=>{ const yy=Y(yB)-14; g+=`<circle cx="${X(x)}" cy="${yy}" r="10" fill="none" stroke="#c0392b" stroke-width="2"/><text x="${X(x)}" y="${yy-14}" text-anchor="middle" class="sp-dim">ท่อ ${i+1}</text>`; }); }
    if(cfg.tpl==='T8'){ const th=Math.atan(p.Lb/p.H)*180/Math.PI;
      g+=dim(X(0)-34,Y(0),X(0)-34,Y(-p.H),'H = '+p.H,[-26,0])+dim(X(0),Y(0)-30,X(p.Lb),Y(0)-30,'Lb = '+p.Lb+' cm')
        +`<text x="${X(p.Lb/2)+8}" y="${Y(-p.H/2)}" class="sp-dim${th<30?' sp-ng':''}">ค้ำยัน ${Math.hypot(p.H,p.Lb).toFixed(1)} cm · θ = ${th.toFixed(1)}° จากแนวดิ่ง ${th>=30?'(≥ 30° ✔)':'(< 30° ✘)'}</text>`
        +`<circle cx="${X(0)}" cy="${Y(-p.H)+16}" r="11" fill="none" stroke="#c0392b" stroke-width="2"/><text x="${X(0)+16}" y="${Y(-p.H)+20}" class="sp-dim">ท่อ (Clevis + Sway brace)</text>`; }
    /* v2.13.0 มิติแบบ 11–13 */
    if(BT(cfg.tpl)==='T11'){ g+=dim(X(0)-34,Y(0),X(0)-34,Y(-p.H),'H = '+p.H+' cm',[-26,0])+`<circle cx="${X(0)}" cy="${Y(-p.H)+14}" r="11" fill="none" stroke="#c0392b" stroke-width="2"/><text x="${X(0)+16}" y="${Y(-p.H)+18}" class="sp-dim">ท่อ (Clevis hanger MSS Type 1)</text>`; }
    if(BT(cfg.tpl)==='T12'){ g+=dim(X(0),Y(0)+40,X(p.S),Y(0)+40,'S = '+p.S+' cm (ระยะจุดวาง A–D)')+`<line x1="${X(p.S/2)}" y1="${Y(0)-70}" x2="${X(p.S/2)}" y2="${Y(0)+70}" stroke="#c0392b" stroke-width="16" stroke-opacity=".25"/><text x="${X(p.S/2)+14}" y="${Y(0)-56}" class="sp-dim">ท่อยืน (Riser) ผ่านช่องเปิดพื้น</text>`; }
    if(BT(cfg.tpl)==='T13'){ const q=SE.t13Geo(p), yd=Y(q.H)-40; g+=dim(X(q.S)+34,Y(0),X(q.S)+34,Y(q.H1),'H1 = '+q.H1,[30,0])+dim(X(q.S)+70,Y(0),X(q.S)+70,Y(q.H),'H = '+q.H,[30,0])
        +dim(X(0),yd,X(q.a2),yd,'a2 = '+q.a2)+dim(X(0),yd-26,X(q.a3),yd-26,'a3 = '+q.a3)+dim(X(0),Y(q.H1)+40,X(q.a1),Y(q.H1)+40,'a1 = '+q.a1)+dim(X(0),Y(0)+34,X(q.S),Y(0)+34,'S = '+q.S+' cm');
      [[q.a1,q.H1,'ท่อล่าง'],[q.a2,q.H,'ท่อบน 1'],[q.a3,q.H,'ท่อบน 2']].forEach(([x,y,n])=>{ g+=`<circle cx="${X(x)}" cy="${Y(y)-14}" r="10" fill="none" stroke="#c0392b" stroke-width="2"/><text x="${X(x)}" y="${Y(y)-28}" text-anchor="middle" class="sp-dim">${n}</text>`; }); }
    md.members.forEach(m=>{ const a=nd(m.i),b=nd(m.j); if((SE.baseTpl(cfg.tpl)==='T7'||BT(cfg.tpl)==='T9')&&/^(PQ|QC|QR|RC|DC)$/.test(m.id)) return; if(BT(cfg.tpl)==='T12'&&m.id==='PD') return; if(BT(cfg.tpl)==='T13'&&/^(PF|QR|RC|FC|DF|EB)$/.test(m.id)) return; if(m.id==='BC'&&cfg.tpl!=='T5'&&cfg.tpl!=='T4'&&cfg.tpl!=='T6') return; if(cfg.tpl==='T6'&&/^(AB|BA|CE|AE|PT|AC|BE)$/.test(m.id)) return; const e6=cfg.tpl==='T6'&&m.id==='EP', c6=e6&&nd((md.members.find(z=>z.group==='arm'&&z.j==='E')||{i:'C'}).i); g+=`<text x="${e6&&c6?(X(c6.x)+X(b.x))/2:(X(a.x)+X(b.x))/2+6}" y="${(Y(a.y)+Y(b.y))/2+(e6?34:16)}" class="sp-sec"${e6?' text-anchor="middle"':''}>${cfg.tpl==='T6'&&m.id==='EP'?'แขน '+(md.members.find(z=>z.group==='arm'&&z.j==='E')||{i:'C'}).i+'–P (หน้าตัดเดียวกัน): ':''}${m.sec.name}${axTag(m.sec)}</text>`; });
  }
  // v2.5 แรงบน Member (แบบ ETABS) + เส้นคลิกเลือก Member เพื่อเปิดหน้าต่างป้อนแรง
  if(window.SupportLoads) g+=SupportLoads.svg(cfg,md,X,Y,st.combo);
  g+=`<text x="10" y="18" class="sp-lbl">${SE.TEMPLATES[cfg.tpl].name} — ${(CBS(cfg).find(c=>c.id===st.combo)||{name:st.combo}).name}</text>`;
  svg.innerHTML=g;
}

/* ---------------- render results ---------------- */
function stepsHtml(steps){ return steps.map(s=>`<div class="sp-step ${s.ok?'':(s.warnOnly?'warn':'bad')}"><div class="sp-st">${s.ok?'✔':(s.warnOnly?'⚠':'✘')} ${s.t}</div><div class="sp-sb">${s.h}</div></div>`).join(''); }
function render(cfg,an,mcs,dfs,pcs,jcs,log){
  st.last={cfg,an,mcs,dfs,pcs,jcs};
  if(!an.res[st.combo]) st.combo=(CBS(cfg).find(c=>c.id==='U2')||ULT(cfg)[0]||CBS(cfg)[0]).id;
  { const sel=$('sp_combo'), h=opts(CBS(cfg).map(c=>[c.id,'ชุดแรง '+c.name]),st.combo); if(sel&&sel.innerHTML!==h){ sel.innerHTML=h; } if(sel) sel.value=st.combo; }
  drawModel(cfg,an); mountBar(cfg,an,pcs); ytSync();
  if(window.SupportLoads) SupportLoads.afterCompute(cfg,an);
  // reactions
  $('spReact').innerHTML=`<h3>แรงปฏิกิริยาที่จุดรองรับ (แรงที่จุดยึดกระทำต่อโครงสร้าง)</h3><div style="overflow-x:auto"><table class="sp-table"><thead><tr><th>ชุดแรง</th>${Object.keys(an.model.supports).map(id=>`<th>${id}: R<sub>x</sub> (kg)</th><th>${id}: R<sub>y</sub> (kg)</th><th>${id}: M (kg-m)</th>`).join('')}</tr></thead><tbody>`+
    CBS(cfg).map(c=>`<tr><td>${c.name}</td>${Object.keys(an.model.supports).map(id=>{const R=an.res[c.id].reactions[id];return `<td>${f0(R.Rx)}</td><td>${f0(R.Ry)}</td><td>${(R.Mz/100).toFixed(1)}</td>`;}).join('')}</tr>`).join('')+`</tbody></table></div>
    <p class="hint">ตรวจสมดุล (${(CBS(cfg).find(c=>c.id===st.combo)||{}).name}): ΣF<sub>y</sub> = ${(()=>{const r=an.res[st.combo];const sumR=Object.values(r.reactions).reduce((s,R)=>s+R.Ry,0);return f2(sumR);})()} kg = น้ำหนักลงรวม (รวม Self-weight ถ้าเลือก)</p>`;
  // summary table
  const rows=[];
  mcs.forEach(x=>rows.push([`ชิ้นส่วน ${x.m.id} — ${SE.TEMPLATES[cfg.tpl].groups[x.m.group]}`,x.m.sec.name+((x.m.sec.type==='H'||x.m.sec.type==='C')&&x.m.sec.axis==='minor'?' (แกนรอง)':''),x.chk.govern+' · '+x.chk.combo,x.chk.ratio]));
  dfs.forEach(d=>rows.push([d.name,`${d.val.toFixed(3)} / ${d.lim.toFixed(3)} cm`,'L/'+cfg.dlim+' (ใช้งาน)',d.val/d.lim]));
  pcs.forEach(p=>{ if(p.sb) rows.push(['Bolt ยึด'+SE.mountName(p.mnt)+' จุด '+(p.node||'A'),`${2*p.pl.nPerRow}-${p.mnt.bd} · ${esc6(p.mnt.sec)}`,'AISC J3 · '+p.sb.combo.name,p.sb.ratio]); });
  pcs.forEach(p=>{ rows.push([p.label,`${p.pl.B}×${p.pl.N}×${(p.pl.tp*10).toFixed(0)} มม.`,'DG1 · '+p.w.combo.name,p.w.pc.ratio]); rows.push(['รอยเชื่อม '+p.label.replace('แผ่นยึดผนัง ','').replace('แผ่นฐานเสา (Base Plate) ',''),`Fillet ${(cfg.w*10).toFixed(0)} มม.`,'AISC J2.4',p.w.wc.ratio]); });
  pcs.forEach(p=>{ const r=p.pl.ad; if(r&&r.res&&isFinite(r.res.dcr)) rows.push([`Anchor ${p.label.replace('แผ่นยึดผนัง ','').replace('แผ่นฐานเสา (Base Plate) ','')} (แบบรอยต่อจากหน้า Anchor)`,`${r.n}-${esc6(r.size)} · h<sub>ef</sub> ${r.hef} cm`,'ACI 318-25 Ch.17 · '+esc6(r.res.lc||''),r.res.dcr]); });   // v2.9.11
  /* v2.10.0 อุปกรณ์รับท่อ + เกณฑ์เฉพาะแบบ (NFPA Trapeze/Sway, Pipe rack นอกระนาบ) */
  const pof=k=>{ const o=ldtGet(k); return o.t!=='gen'?SE.pipeWeight(o.pipe,1,o.sch).name:($('sp_pipe')?SE.pipeWeight($('sp_pipe').value,1).name:null); };
  const dcs=window.SupportPipe?SupportPipe.devChecks(cfg,an,{ult:UB(cfg),pipeOf:pof}).concat(SupportPipe.tplChecks(cfg,an,{mcs,pipeOf:pof})):[];
  st.last.dcs=dcs;
  dcs.forEach(x=>rows.push([x.label,x.N!=null?`N<sub>u</sub> ${f0(x.N)} · H<sub>u</sub> ${f0(x.H)} kg`:'—',x.combo?'LRFD φ · '+x.combo:'NFPA 13 / AISC',x.ratio]));
  const fnd=window.SupportFound?SupportFound.compute(cfg,an,pcs):null; st.last.fnd=fnd; if(fnd) SupportFound.rows(fnd).forEach(r=>rows.push(r));   // v2.11.0 เสา คสล. + ฐานราก
  const rcm=window.SupportRC?SupportRC.compute(cfg,an,pcs):null; st.last.rc=rcm; if(rcm) SupportRC.rows(rcm).forEach(r=>rows.push(r));   // v2.15.0 ชิ้นส่วน คสล. เสา·คาน·พื้น·ผนัง
  jcs.forEach(j=>rows.push([j.label,`${cfg.bolt.n}-${cfg.bolt.d}`+(j.type==='endplate'?` / t ${(cfg.bolt.tp*10).toFixed(0)} มม.`:''),'AISC J3 · '+j.chk.combo,j.chk.ratio]));
  const allOk=rows.every(r=>r[3]<=1+1e-9);
  const worst=rows.reduce((a,b)=>b[3]>a[3]?b:a,rows[0]);
  const vb=$('spVerdict'); vb.className='verdict-banner '+(allOk?'ok':'ng');
  vb.innerHTML=allOk?`✅ ผ่านทุกรายการ — อัตราส่วนสูงสุด ${f3(worst[3])} (${worst[0]})`:`❌ ไม่ผ่าน — ${worst[0]} อัตราส่วน ${f3(worst[3])}`;
  $('spSummary').innerHTML=(log&&log.length?`<div class="sp-log"><b>ผลออกแบบอัตโนมัติ</b><br>${log.join('<br>')}</div>`:'')+
    `<table class="sp-table"><thead><tr><th>รายการ</th><th>หน้าตัด/ขนาด</th><th>เกณฑ์/กรณีวิกฤต</th><th>อัตราส่วน</th><th>ผล</th></tr></thead><tbody>${rows.map(r=>`<tr><td style="text-align:left">${r[0]}</td><td>${r[1]}</td><td>${r[2]}</td><td class="${ratioCls(r[3])}">${f3(r[3])}</td><td>${okTag(r[3]<=1+1e-9)}</td></tr>`).join('')}</tbody></table>`+
    (st.mcmp?mergeHtml(st.mcmp):'')+
    (pcs.filter(p=>!p.sb).length>1?`<div class="sp-anc sp-anc-all"><div><b>📍 ส่งทุกจุดยึด (${pcs.length} จุด) ไป Anchor พร้อมกัน</b> — แต่ละจุดมีผัง Bolt ระยะ และขนาดของตัวเอง แก้/ออกแบบแยกกันได้ เลือกดูทีละจุดหรือพร้อมกัน</div>
    <button type="button" class="action-btn" onclick="window.SupportSend?SupportSend.open(0,'all'):SupportUI.sendToAnchor(0,'all')">🚀 ส่งทุกจุด + แสดงพร้อมกัน (ผัง 2D + 3D)</button></div>`:'')+
    pcs.map(p=>anchorBox(cfg,p)).join('');
  // detail
  let d='';
  d+=`<details open><summary>ก. ข้อมูลออกแบบและแบบจำลอง</summary><div class="sp-sb">รูปแบบ: <b>${SE.TEMPLATES[cfg.tpl].name}</b> · จุด A: <b>${cfg.root==='fix'?'ยึดแน่น (Fixed)':'ยึดหมุน (Pinned)'}</b> · เหล็ก ${cfg.matKey} F<sub>y</sub> = ${cfg.mat.Fy} ksc (t ≤ 16 มม.; ${cfg.mat.Fy40} ksc เมื่อ 16 &lt; t ≤ 40 มม.), F<sub>u</sub> = ${cfg.mat.Fu} ksc · แผ่นเหล็ก ${cfg.pmat} F<sub>y</sub> = ${SE.fyAt(cfg.pmat,cfg.plate.tp)} ksc ที่ t<sub>p</sub> ${(cfg.plate.tp*10).toFixed(0)} มม. · E = 2,040,000 ksc<br>
    ระยะ: ${Object.entries(cfg.p).map(([k,v])=>k+' = '+v+' cm').join(', ')} · แรง: ${Object.entries(cfg.loads).map(([k,q])=>`${k}: D ${q.D}, L ${q.L}, H ${q.H} kg`).join(' ; ')}<br>
    วิเคราะห์: Direct Stiffness Method 2D (3 DOF/จุด) — ชิ้นส่วนแขน/เสา = Frame, Tie/ค้ำยัน = Truss (ปลายหมุน) · คุณสมบัติหน้าตัดคำนวณจากมิติ (ไม่รวมรัศมีโค้ง → ค่าเผื่อปลอดภัยเล็กน้อย)</div></details>`;
  mcs.forEach(x=>{ const F=x.chk.F; d+=`<details><summary>ข. ชิ้นส่วน ${x.m.id} — ${x.m.sec.name} : ${okTag(x.chk.ok)} (${f3(x.chk.ratio)})</summary>
    <div class="sp-sb">แรงออกแบบ (${x.chk.combo}): P<sub>u,ดึง</sub> = ${f0(F.Nt)} kg, P<sub>u,อัด</sub> = ${f0(F.Nc)} kg, M<sub>u</sub> = ${(F.M/100).toFixed(1)} kg-m, V<sub>u</sub> = ${f0(F.V)} kg, L = ${F.L.toFixed(1)} cm<br>
    หน้าตัด: ${(x.m.sec.type==='H'||x.m.sec.type==='C')?(x.m.sec.axis==='minor'?'<b>วางรับดัดแกนรอง (y-y)</b> — ค่า I, Z, S ด้านล่างเป็นค่ารอบแกนรอง · ':'<b>วางรับดัดแกนหลัก (x-x)</b> · '):''}A = ${f2(x.m.sec.A)} cm², I<sub>x</sub> = ${f2(x.m.sec.Ix)} cm⁴${x.m.sec.Zx?`, Z<sub>x</sub> = ${f2(x.m.sec.Zx)} cm³, S<sub>x</sub> = ${f2(x.m.sec.Sx)} cm³`:''}, r<sub>min</sub> = ${f2(x.m.sec.rmin)} cm, w = ${x.m.sec.w.toFixed(2)} kg/m</div>${stepsHtml(x.chk.steps)}</details>`; });
  d+=`<details><summary>ค. ตรวจการโก่งตัว (ใช้งาน D+L) : ${okTag(dfs.every(x=>x.ok))}</summary>${dfs.map(x=>`<div class="sp-step ${x.ok?'':'bad'}"><div class="sp-st">${x.ok?'✔':'✘'} ${x.name}</div><div class="sp-sb">${x.h} → <b>${(x.val/x.lim).toFixed(3)}</b></div></div>`).join('')}</details>`;
  pcs.forEach(p=>{ const pf=p.w.pf; d+=`<details><summary>ง. ${p.label} — ${okTag(p.w.pc.ok&&p.w.wc.ok)} (${f3(Math.max(p.w.pc.ratio,p.w.wc.ratio))})</summary>
    <div class="sp-sb">แรงที่แผ่น (${p.w.combo.name} · Combo ออกแบบแผ่น/รอยเชื่อม): P<sub>u</sub> = ${f0(pf.P)} kg ${pf.P>=0?'(อัดเข้าคอนกรีต)':'(ดึงถอนออกจากคอนกรีต)'}, M<sub>u</sub> = ${(pf.M/100).toFixed(1)} kg-m, V<sub>u</sub> = ${f0(pf.V)} kg · ${p.face==='wall'?'แผ่นติดผนัง: แรงตั้งฉากผนัง = R<sub>x</sub>, แรงเฉือน = R<sub>y</sub>':'แผ่นฐานบนพื้น: แรงอัด = R<sub>y</sub>, แรงเฉือน = R<sub>x</sub>'}</div>
    <div class="sp-sb">จุดยึด: <b>${mountTxt(p.mnt,cfg)}</b>${p.sb?'':(()=>{ const mc=SE.mountConcrete(p.mnt,p.face,p.pl,{ha:cfg.ha,cedge:cfg.cedge}), ca=SE.mountCa(mc,p.face,p.pl); return ' · '+mc.h+(ca?' · c<sub>a,min</sub> = '+ca.min.toFixed(1)+' cm':''); })()}</div>
    ${dirHtml(p,cfg)}${adHtml(p,cfg,true)}${stepsHtml(p.w.pc.steps)}${stepsHtml(p.w.wc.steps)}
    ${p.sb?`<div class="sp-step"><div class="sp-st">➜ Bolt ยึดแผ่นเข้ากับ${SE.mountName(p.mnt)} ${esc6(p.mnt.sec)} — ${2*p.pl.nPerRow}-${p.mnt.bd} ${esc6(p.mnt.bg)} (${p.sb.combo.name})</div><div class="sp-sb">T<sub>u</sub> = ${f0(p.sb.Tb)} kg/ดอก · V<sub>u</sub> = ${f0(p.sb.Vb)} kg/ดอก · F<sub>u</sub> ชิ้นส่วนรองรับ = ${cfg.mat.Fu} ksc</div></div>${stepsHtml(p.sb.steps)}`:''}
    <div class="sp-step"${p.sb?' hidden':''}><div class="sp-st">➜ แรงต่อ Anchor (ส่งไปตรวจ ACI 318-25 บทที่ 17)</div><div class="sp-sb">${p.w.pc.both?`แรงถอนทั้ง 2 แถว: แถวดึงมาก T<sub>u</sub> = ${f0(p.w.pc.Tu)} kg ÷ ${p.pl.nPerRow} ดอก`:`แถวด้านดึง T<sub>u</sub> = ${f0(p.w.pc.Tu)} kg ÷ ${p.pl.nPerRow} ดอก`} = <b>${f0(p.w.Tanc)} kg/ดอก</b> ; เฉือน V<sub>u</sub> = ${f0(pf.V)} ÷ ${2*p.pl.nPerRow} = <b>${f0(p.w.Vanc)} kg/ดอก</b></div></div></details>`; });
  jcs.forEach(j=>{ d+=`<details><summary>จ. ${j.label} — ${okTag(j.chk.ok)} (${f3(j.chk.ratio)})</summary>${j.chk.Pu!==undefined?`<div class="sp-sb">แรงตามแกน Tie/ค้ำยัน P<sub>u</sub> = ${f0(j.chk.Pu)} kg (${j.chk.combo})</div>`:''}${stepsHtml(j.chk.steps)}</details>`; });
  d+=methodBlock(cfg)+`<p class="hint">อ้างอิง: ${METH(cfg)==='ASD89'?'AISC ASD 1989 9th Ed. (D1, E2, F1, F2, F3, F4, H1, H2, J2.5, J9, Table B5.1) · ':''}AISC 360-22 (D2, E3, B4.1, F2, F3, F7, G2, G4, H1, J2.4, J3.6, J3.7, J3.11, J8, App.8) · AISC Design Guide 1 (3rd Ed.) · ACI 318-25 บทที่ 17 (ตรวจ Anchor ในแท็บ Anchor) · ชุดผสมแรง: ${(SE.ANCHOR_SETS[cfg.aset]||SE.ANCHOR_SETS.TH).ref} — วิศวกรผู้ออกแบบต้องตรวจสอบรายละเอียดการต่อ ระยะขอบ Bolt (J3.4) และ Block Shear (J4.3) ประกอบ</p>`;
  if(st.last.dcs&&st.last.dcs.length) d+=`<details open><summary>ฉ. อุปกรณ์รับท่อ / เกณฑ์ท่อดับเพลิง–ท่อสตีม (v2.10)</summary>${st.last.dcs.map(x=>`<div class="sp-step"><div class="sp-st">${x.label} — ${okTag(x.ok)} อัตราส่วน ${f3(x.ratio)}</div>${stepsHtml(x.steps.map(s=>({t:s.t,h:s.h,ok:s.ok})))}</div>`).join('')}</details>`;
  if(st.last.fnd) d+=SupportFound.detail(st.last.fnd);   // v2.11.0
  if(st.last.rc) d+=SupportRC.detail(st.last.rc);   // v2.15.0
  $('spDetail').innerHTML=d;
  if(window.SupportFound) SupportFound.mountBtn(); if(window.SupportRC) SupportRC.mountBtn();
}
const ancCb=w=>{ const t=w.cT&&w.cT.name, v=w.cV&&w.cV.name; return !t?(w.combo&&w.combo.name)||'':(t===v?t:'T: '+t+' · V: '+v); };
/* v2.9.11 กล่องแบบรอยต่อคอนกรีตที่รับจากหน้า Anchor (ใช้ทั้งผลย่อ · รายการคำนวณ) — ค่าเดียวกับที่ตรวจ ACI 17 ในหน้า Anchor */
/* v2.9.11 ทิศแรง: Reaction (จุดยึด → โครงสร้าง) → แรงที่โครงสร้างกระทำต่อแผ่น/Anchor/คอนกรีต (= −R) ทุก Combo ที่ใช้ออกแบบ Anchor
   ผนังอยู่ด้าน −x ของจุดยึด (โครงสร้างยื่นไป +x) · พื้น/ผิวบนคานอยู่ด้าน −y : แรงบน Anchor ตั้งฉากผิว = −R ตามแนวตั้งฉาก
   → −R ชี้ออกจากผิว = ดึงถอน (T) · ชี้เข้าผิว = อัด (C) ; โมเมนต์ M ที่แผ่น = −M_R → แถวดึง = ด้านที่ถูกงัดออก */
function dirRows(p,cfg){ if(!st.last||!st.last.an) return []; const an=st.last.an, pl=isASD(cfg)?ancPl(p.pl):p.pl, wall=p.face==='wall';
  return UB(cfg).map(c=>{ let R=null, f, pc;
    if(p.merged){ const parts=p.parts.map(q=>Object.assign({},q,{R:an.res[c.id].reactions[q.id]})); R=SE.mergeForces(parts,pl.yc||0); pc=SE.mergedPlateCheck(pl,parts); f=pc.pf||SE.plateForces('wall',R); }
    else { R=an.res[c.id].reactions[p.node]; f=SE.plateForces(p.face,R); pc=SE.plateCheck(pl,f); }
    const Nn=wall?-R.Rx:-R.Ry, Vt=wall?-R.Ry:-R.Rx, T=pc.both?pc.Tall:Math.max(0,isFinite(pc.Tu)?pc.Tu:0);
    return {c,R,f,pc,Nn,Vt,T,row:pc.both?'ทั้ง 2 แถว':(T>0?(wall?(f.tensionSide==='top'?'แถวบน':'แถวล่าง'):(f.tensionSide==='left'?'แถวซ้าย (−x)':'แถวขวา (+x)')):'—')}; }); }
function dirHtml(p,cfg){ const rs=dirRows(p,cfg); if(!rs.length) return ''; const wall=p.face==='wall', arr=v=>wall?(v<0?'↓':'↑'):(v<0?'←':'→');
  const tc=r=>Math.abs(r.Nn)<0.5?'0':(r.Nn>0?`<b class="sp-dT">ดึงถอน T ${f0(r.Nn)}</b>`:`<b class="sp-dC">อัด C ${f0(-r.Nn)}</b>`);
  return `<div class="sp-step sp-dirstep"><div class="sp-st">↔ ทิศแรง: Reaction → แรงที่กระทำต่อ Anchor / คอนกรีต (ใช้ออกแบบ Anchor)</div><div class="sp-sb">
    R = แรงที่จุดยึดกระทำต่อโครงสร้าง (ผลวิเคราะห์ ลูกศรสีเขียว) · แรงที่โครงสร้างกระทำต่อแผ่นและ Anchor = <b>−R</b> (ลูกศรสีม่วง) ·
    ${wall?'แผ่นติดผนัง/ข้างคาน (ผิวคอนกรีตอยู่ด้าน −x): แรงตั้งฉาก = −R<sub>x</sub> (+ = ดึงออกจากผิว = ดึงถอน) · เฉือน = −R<sub>y</sub> · M<sub>R</sub> ↺ (+) → แถวบนดึง':'แผ่นบนพื้น/บนคาน (ผิวคอนกรีตอยู่ด้าน −y): แรงตั้งฉาก = −R<sub>y</sub> (+ = ยกขึ้น = ดึงถอน) · เฉือน = −R<sub>x</sub> · M<sub>R</sub> ↺ (+) → แถวซ้ายดึง'}
    <table class="sp-table sp-dirt"><thead><tr><th>Combo</th><th>R<sub>x</sub> · R<sub>y</sub> (kg) · M<sub>R</sub> (kg-m)</th><th>แรงตั้งฉากบน Anchor (kg)</th><th>เฉือนบน Anchor V (kg)</th><th>M → แถวดึง</th><th>N<sub>ua</sub> ส่งหน้า Anchor (kg)</th></tr></thead><tbody>${rs.map(r=>`<tr><td>${String(r.c.id).replace(/[<>&]/g,"")}</td><td>${f0(r.R.Rx)} · ${f0(r.R.Ry)} · ${((r.R.Mz||0)/100).toFixed(1)}</td><td>${tc(r)}</td><td>${f0(Math.abs(r.Vt))} ${Math.abs(r.Vt)>=0.5?arr(r.Vt):''}</td><td>${(r.f.M/100).toFixed(1)} kg-m → ${r.row}</td><td>${f0(r.T)}${r.pc.both?' (ดึงทั้งแผ่น)':''}</td></tr>`).join('')}</tbody></table>
    <small>ดันเข้าผิวคอนกรีตล้วน → Anchor ไม่รับแรงดึง (แบกทานคอนกรีต) · ดึงออกล้วน → Anchor ทุกแถวรับแรงดึงเท่ากัน · มีโมเมนต์ → แถวด้านที่ถูกงัดออกรับแรงดึง ด้านตรงข้ามกดแบกทานคอนกรีต (AISC DG1)</small></div></div>`; }
function adForceOk(p){ const r=p.pl.ad, AS=window.AnchorSync; if(!r||!r.fk||!AS||!AS.fkey||!st.last) return true; const i=st.last.pcs.indexOf(p); if(i<0) return true;
  try{ return AS.fkey(lcRows(i))===r.fk; }catch(e){ return true; } }
function adHtml(p,cfg,full){
  const r=p.pl.ad, o=p.pl.adOld, tmm=v=>(v*10).toFixed(0);
  if(!r&&!o) return '';
  if(!r) return `<div class="sp-adbox old">⚠ <b>แบบรอยต่อจากหน้า Anchor ไม่ตรงกับแผ่นใน Support แล้ว</b> — รับมา: แผ่น ${o.B}×${o.N}×${tmm(o.tp)} มม. · ${o.n}-${esc6(o.size)} ; ตอนนี้: ${p.pl.B}×${p.pl.N}×${tmm(p.pl.tp)} มม. · ${2*p.pl.nPerRow} ดอก (แผ่นถูกแก้ใน Support หลังรับค่า) → แสดงผังมาตรฐานของ Support · ส่งรอยต่อจากหน้า Anchor ใหม่ (📤) เพื่อใช้แบบล่าสุด</div>`;
  const R=r.res||{}, fOk=adForceOk(p), mc=SE.mountConcrete(p.mnt,p.face,p.pl,{ha:cfg.ha,cedge:cfg.cedge}), ca=p.sb?null:SE.mountCa(mc,p.face,p.pl);
  const lay=r.grid?`2 แถว × ${r.nRow} ดอก · ระยะห่าง s = ${f2(r.sb)} cm · ระยะแถว g = ${f2(r.sn)} cm · ระยะขอบแผ่น ed = ${f2(r.ed)} cm · ed2 = ${f2(r.ed2)} cm`:`กำหนดพิกัดเอง ${r.n} ดอก (Support ใช้ ${r.nRow} ดอก/แถว แบ่งแรงต่อดอก)`;
  const pts=r.bn.map((q,k)=>`#${k+1} (${f2(q[0])}, ${f2(q[1])})`).join(' · ');
  const res=R.dcr!=null?`DCR = <b class="${ratioCls(R.dcr)}">${f3(R.dcr)}</b> ${okTag(!!R.ok)} · ${esc6(R.lc||'')} · ดึง ${esc6(R.tm||'-')} (N<sub>ua</sub>/φN<sub>n</sub> ${f3(R.rN)}) · เฉือน ${esc6(R.vm||'-')} (V<sub>ua</sub>/φV<sub>n</sub> ${f3(R.rV)}) · ตรวจ ${R.nLC||1} Load Case`:'— (ยังไม่มีผลตรวจ)';
  const head=`<b>⚓ แบบรอยต่อคอนกรีตจากหน้า Anchor</b> <span class="hint">(ACI 318-25 บทที่ 17 · รับเมื่อ ${new Date(r.at).toLocaleString('th-TH',{dateStyle:'short',timeStyle:'short'})})</span>`;
  const warn=fOk?'':`<div class="sp-adw">⚠ แรงใน Support เปลี่ยนหลังออกแบบรอยต่อ — ผลตรวจนี้ใช้แรงชุดเดิม · ไปหน้า Anchor กด 🔄 ดึงแรงจาก Support แล้วตรวจ + 📤 ส่งรอยต่อใหม่</div>`;
  if(!full) return `<div class="sp-adbox${R.ok&&fOk?'':' ng'}" data-ad="${p.merged?'M':p.idx|0}">${head}<br>Anchor <b>${r.n}-${esc6(r.size)}</b> ${esc6(r.type)} · h<sub>ef</sub> <b>${r.hef} cm</b> · แผ่น ${r.B}×${r.N}×${tmm(r.tp)} มม. · คอนกรีต ${f2(mc.W)}×${f2(mc.H)} cm h<sub>a</sub> ${mc.ha} cm f'c ${p.pl.fc} ksc${ca?` · c<sub>a,min</sub> ${ca.min.toFixed(1)} cm`:''}<br>${res}${warn}</div>`;
  return `<div class="sp-step sp-adstep"><div class="sp-st">➜ ${head}</div><div class="sp-sb">
    Anchor: <b>${r.n}-${esc6(r.size)}</b> ${esc6(r.type)} · ความลึกฝังประสิทธิผล h<sub>ef</sub> = <b>${r.hef} cm</b><br>
    แผ่นเหล็ก B × N × t = ${r.B} × ${r.N} cm × ${tmm(r.tp)} มม. · ผัง: ${lay}<br>
    พิกัด Anchor บนแผ่น (b ตามแนว B, n ตามแนว N จากศูนย์แผ่น, cm): ${pts}<br>
    คอนกรีต (ตามแบบรอยต่อ): W ${f2(mc.W)} × H ${f2(mc.H)} cm · h<sub>a</sub> = ${mc.ha} cm · f'c = ${p.pl.fc} ksc · ศูนย์แผ่นในคอนกรีต (${f2(r.cx)}, ${f2(r.cy)}) cm${ca?'<br>'+ca.h:''}<br>
    ผลตรวจ ACI 318-25 บทที่ 17 (หน้า Anchor): ${res}${R.phiNn!=null?` · φN<sub>n</sub> = ${f0(R.phiNn)} kg · φV<sub>n</sub> = ${f0(R.phiVn)} kg · N<sub>ua</sub> = ${f0(R.Nua)} kg · V<sub>ua</sub> = ${f0(R.Vua)} kg`:''}</div>${warn}</div>`;
}
function anchorBox(cfg,p){
  const mb=`<button type="button" class="action-btn spm-open" data-spm-open="${p.idx|0}" data-tip="จุดยึด|เลือกชนิดโครงสร้างที่ยึดแผ่นนี้ (คาน/เสา/ผนังคอนกรีต · คาน/เสาเหล็ก) + ตำแหน่ง + หน้าตัด">🧱 จุดยึด: ${mountTxt(p.mnt,cfg)}</button>`;
  if(p.sb) return `<div class="sp-anc sp-anc-st"><div><b>${p.label}</b> — Bolt ${2*p.pl.nPerRow}-${p.mnt.bd}: T<sub>u</sub> = <b>${f0(p.sb.Tb)}</b> kg/ดอก, V<sub>u</sub> = <b>${f0(p.sb.Vb)}</b> kg/ดอก · Ratio <b class="${ratioCls(p.sb.ratio)}">${f3(p.sb.ratio)}</b> ${okTag(p.sb.ok)} (AISC J3 · ${p.sb.combo.name})</div>${mb}</div>`;
  return `<div class="sp-anc">${mb}<div><b>${p.label}</b> — Anchor ${2*p.pl.nPerRow} ดอก: T<sub>u</sub> = <b>${f0(p.w.Tanc)}</b> kg/ดอก, V<sub>u</sub> = <b>${f0(p.w.Vanc)}</b> kg/ดอก (${ancCb(p.w)})</div>
    <button type="button" class="action-btn" onclick="window.SupportSend?SupportSend.open(${p.idx}):SupportUI.sendToAnchor(${p.idx})">🚀 ส่งไปตรวจ/ออกแบบ Anchor (ACI 17) + ดู 3D</button></div>`+adHtml(p,cfg);
}

/* ---------------- main compute ---------------- */
function compute(){
  try{
    const cfg=readCfg(); const log=[];
    if(st.mode==='design') autoSections(cfg,log);
    else document.querySelectorAll('.sp-auto').forEach(a=>a.textContent='');
    autoConn(cfg,log); writeBack(cfg,st.mode==='design');
    mountSync(cfg);
    st.warn=validate(cfg);
    if(st.warn.length) log.unshift('<span class="sp-ng">⚠ ตรวจค่าที่ป้อน:</span> '+st.warn.join(' · '));
    if(window.SupportConn) SupportConn.refresh();
    const an=runAll(cfg);
    const mi=mergeInfo(cfg,an.model); st.mcmp=null;
    if(mi){ try{ st.mcmp=mergeCompare(cfg,an,mi); }catch(e){ console.error(e); } }
    if(mi&&mi.on) log.push(`🔗 ใช้แผ่นรวม A + D ${mi.mode===''?'อัตโนมัติ (แผ่นแยกซ้อนกัน '+(-mi.gap).toFixed(1)+' cm)':'(เลือกเอง)'}`);
    else if(mi&&mi.close) log.push(`⚠ แผ่น A กับ D ${mi.overlap?'ซ้อนกัน '+(-mi.gap).toFixed(1):'ชิดกัน '+mi.gap.toFixed(1)} cm — ดูตารางเทียบ แยก / รวมแผ่นเดียว ด้านล่าง`);
    render(cfg,an,memberChecks(cfg,an),deflChecks(cfg,an),plateChecks(cfg,an),jointChecks(cfg,an),log);
    paintMerge(st.mcmp,cfg);
  }catch(e){ $('spVerdict').className='verdict-banner ng'; $('spVerdict').textContent='⚠ '+e.message; console.error(e); }
}
let timer=null; const schedule=()=>{ clearTimeout(timer); timer=setTimeout(compute,120); };

/* ---------------- v2.7 ทางเลือกขั้น ① (หน้าแก้ไข 3 ขั้น) + บันทึก/เรียก Model ---------------- */
/* ชนิดหน้าตัดของกลุ่ม g: หาหน้าตัดเบาสุดของแต่ละชนิดที่ผ่าน (กลุ่มอื่นคงค่าปัจจุบัน) */
function typeOptions(g){
  const T=SE.TEMPLATES[st.tpl]; if(!T||!T.groups[g]) return [];
  const cfg0=readCfg(), kind=g==='brace'?braceKind(st.tpl):g, cur=($('sp_t_'+g)||{}).value;
  return TYPE_OPTS[kind].map(([type,label])=>{
    const ax=(type==='H'||type==='C')?axOf(g):'major', list=SE.sectionsOfTypes([type]).map(x=>SE.orientSec(x,ax));
    let best=null;
    for(const s of list){ const cfg=Object.assign({},cfg0,{secs:Object.assign({},cfg0.secs,{[g]:s})}), an=runAll(cfg);
      const mc=memberChecks(cfg,an).filter(x=>x.m.group===g), df=deflChecks(cfg,an);
      const r=Math.max(...mc.map(x=>x.chk.ratio),...df.map(d=>d.val/d.lim)), ok=mc.every(x=>x.chk.ok)&&df.every(d=>d.ok);
      best={sec:s,ratio:r,ok,govern:(mc.reduce((a,b)=>!a||b.chk.ratio>a.chk.ratio?b:a,null)||{chk:{}}).chk.govern||''}; if(ok) break; }
    return Object.assign({type,label,cur:type===cur,g},best||{sec:null,ratio:Infinity,ok:false});
  });
}
/* v2.8.1 รายการหน้าตัดประหยัด ±n ของทุกชนิดเหล็กในกลุ่ม g (เรียงหน้าตัดใหญ่ → เล็ก)
   หาหน้าตัดเบาสุดที่ผ่านของแต่ละชนิด (best) แล้วเอาขนาดรอบข้าง best−n … best+n มาตรวจทุกตัว
   กลุ่มอื่นคงค่าปัจจุบัน · ใช้แรงทุก Load Combination เหมือนการตรวจจริง */
function sectionList(g,n){
  n=n==null?2:n; const T=SE.TEMPLATES[st.tpl]; if(!T||!T.groups[g]) return [];
  const cfg0=readCfg(), kind=g==='brace'?braceKind(st.tpl):g, curT=($('sp_t_'+g)||{}).value, curS=($('sp_s_'+g)||{}).value;
  const evalSec=s=>{ const cfg=Object.assign({},cfg0,{secs:Object.assign({},cfg0.secs,{[g]:s})}), an=runAll(cfg);
    const mc=memberChecks(cfg,an).filter(x=>x.m.group===g), df=deflChecks(cfg,an);
    const gv=mc.reduce((a,b)=>!a||b.chk.ratio>a.chk.ratio?b:a,null);
    return {sec:s,ratio:Math.max(...mc.map(x=>x.chk.ratio),...df.map(d=>d.val/d.lim)),ok:mc.every(x=>x.chk.ok)&&df.every(d=>d.ok),govern:gv?gv.chk.govern||'':''}; };
  return TYPE_OPTS[kind].map(([type,label])=>{
    const ax=(type==='H'||type==='C')?axOf(g):'major', list=SE.sectionsOfTypes([type]).map(x=>SE.orientSec(x,ax)), memo={};
    const at=i=>memo[i]||(memo[i]=evalSec(list[i]));
    let b=-1; for(let i=0;i<list.length;i++){ if(at(i).ok){ b=i; break; } }
    const nb=b<0, c=nb?list.length-1:b, idx=new Set();
    for(let i=Math.max(0,c-n);i<=Math.min(list.length-1,c+n);i++) idx.add(i);
    if(type===curT){ const ci=list.findIndex(x=>x.name===curS); if(ci>=0) idx.add(ci); }
    const items=[...idx].map(i=>Object.assign({i,best:i===b,cur:type===curT&&list[i].name===curS,d:i-c},at(i))).sort((x,y)=>y.sec.w-x.sec.w||y.i-x.i);
    return {g,type,label,cur:type===curT,best:nb?null:list[b].name,none:nb,items};
  });
}
function applyType(g,type,secName){ const t=$('sp_t_'+g); if(!t) return false; t.value=type; fillSecSel(g); axVis(g);
  if(secName&&$('sp_s_'+g)){ $('sp_s_'+g).value=secName; if(st.mode==='design'){ st.mode='check'; setModeUI(); } }
  compute(); return true; }
/* จำนวน Anchor ต่อแถวของแผ่นยึด (แผ่นรวมใช้ sp_mn) */
function plateOptions(node){
  const L=st.last; if(!L) return []; const cfg=L.cfg, an=L.an, p=(L.pcs||[]).find(x=>x.node===node||(x.nodes||[]).includes(node))||L.pcs[0]; if(!p) return [];
  const first=an.model.plates[0]&&an.model.plates[0].node, id=p.merged?'sp_mn':(p.node===first?'sp_pn':'sp_qn'), max=id==='sp_qn'?2:4;
  return Array.from({length:max},(_,i)=>i+1).map(n=>{ const pl=Object.assign({},p.pl,{nPerRow:n}); let ratio=0, Tanc=0, Vanc=0;
    const chk=(c,q)=>p.merged?mergedAt(an,p,c.id,q):SE.plateCheck(q,SE.plateForces(p.face,an.res[c.id].reactions[p.node]));
    PD(cfg).forEach(c=>{ ratio=Math.max(ratio,chk(c,pl).ratio); });
    UB(cfg).forEach(c=>{ const r=chk(c,isASD(cfg)?ancPl(pl):pl); if(isFinite(r.Tu)&&r.Tu>0) Tanc=Math.max(Tanc,r.Tu/n); Vanc=Math.max(Vanc,(r.pf||SE.plateForces(p.face,an.res[c.id].reactions[p.node])).V/(2*n)); });
    const s=n>1?(pl.B-2*cfg.plate.ed2)/(n-1):null;
    return {n,id,ratio,Tanc,Vanc,s,sOk:s==null||s>=6*1.6,cur:n===p.pl.nPerRow,B:pl.B}; });
}
function setPlateN(id,n){ const e=$(id); if(!e) return false; e.value=String(n); st.lock[id]=true; if(window.SupportConn) SupportConn.paintLocks(); compute(); return true; }
/* สถานะทั้งหมดของ Model (ทุกช่องใน Support + แรง + 🔒) สำหรับบันทึก/เรียกกลับ */
function snapshot(){
  const vals={}; document.querySelectorAll('#supportApp input[id], #supportApp select[id]').forEach(e=>{ if(e.type==='file'||e.closest('#smPop,#smLib,.ae-full')) return; vals[e.id]=e.value; });
  const ld=[...document.querySelectorAll('#supportApp .sp-ld')].map(i=>[i.dataset.k,i.dataset.c,i.value]);
  let loads=null; if(window.SupportLoads){ const S=SupportLoads._state(); loads=JSON.parse(JSON.stringify({set:S.set,rev:S.rev,cases:S.cases,combos:S.combos,ml:{[st.tpl]:(S.ml||{})[st.tpl]||[]}})); }
  const L=st.last, sum=L&&window.SupportEditor?SupportEditor.state():null;
  return {v:'2.7',tpl:st.tpl,tplName:SE.TEMPLATES[st.tpl].name,mode:st.mode,vals,ld,lock:Object.assign({},st.lock),pvals:Object.assign({},st.pvals),axes:Object.assign({},st.axes),loads,
    result:sum?{ok:sum.ok,n:sum.rows.length,bad:sum.bad.length,max:sum.rows.reduce((a,b)=>Math.max(a,b.v),0)}:null};
}
function restore(s){
  if(!s||!SE.TEMPLATES[s.tpl]) return false;
  Object.assign(st.pvals,s.pvals||{}); Object.assign(st.axes,s.axes||{}); st.tpl=s.tpl;
  if(window.SupportLoads&&s.loads){ const S=SupportLoads._state(); SupportLoads._set(Object.assign({},S,{set:s.loads.set,rev:s.loads.rev,cases:s.loads.cases,combos:s.loads.combos,ml:Object.assign({},S.ml||{},s.loads.ml||{})})); }
  buildTplInputs(); st.mode=s.mode==='check'?'check':'design';
  const V=s.vals||{};
  Object.keys(V).filter(k=>/^sp_t_/.test(k)).forEach(k=>{ const e=$(k); if(e){ e.value=V[k]; fillSecSel(k.slice(5)); axVis(k.slice(5)); } });
  Object.keys(V).forEach(k=>{ if(/^sp_t_/.test(k)) return; const e=$(k); if(e&&e.type!=='file'&&!e.closest('#smPop,#smLib,.ae-full')) e.value=V[k]; });
  if(!('sp_method' in V)&&$('sp_method')) $('sp_method').value='LRFD'; // v2.9.8 ไฟล์โครงการเดิม (ก่อน 2.9.8) ออกแบบด้วย LRFD → คงผลเดิม
  methodNote();
  (s.ld||[]).forEach(([k,c,val])=>{ const i=document.querySelector(`#supportApp .sp-ld[data-k="${k}"][data-c="${c}"]`); if(i) i.value=val; }); ldtPaint();
  Object.keys(st.lock).forEach(k=>delete st.lock[k]); Object.assign(st.lock,s.lock||{});
  setModeUI(); updMat(); if(window.SupportConn&&SupportConn.paintLocks) SupportConn.paintLocks();
  if(window.SupportLoads&&SupportLoads.render) try{ SupportLoads.render(); }catch(e){}
  compute(); return true;
}

/* ---------------- link to ACI 17 anchor module ---------------- */
/* ตั้งค่าหน้า Anchor ให้เป็นแผ่นยึดจุดที่ i (ไม่เปลี่ยนแท็บ ไม่คำนวณ) */
/* v2.9.1 แรงทุก Load Combination ที่แผ่นยึด i → แถว Load Case ของหน้า Anchor (ใช้ทั้งส่งไปและซิงก์แรงอัตโนมัติ) */
function lcRows(i){
  if(!st.last) return []; const {cfg}=st.last; const p=st.last.pcs[i]; if(!p) return []; const pl=isASD(cfg)?ancPl(p.pl):p.pl, face=p.face;
  return UB(cfg).map(c=>{ let f, pc; if(p.merged){ pc=mergedAt(st.last.an,p,c.id,pl); f=pc.pf; } else { const R=st.last.an.res[c.id].reactions[p.node]; f=SE.plateForces(face,R); pc=SE.plateCheck(pl,f); }
    const N=pc.both?pc.Tall:Math.max(0,isFinite(pc.Tu)?pc.Tu:0);
    return {name:c.id+' '+(p.merged?p.nodes.join('+'):p.node),Nua:Math.round(N),Vua:Math.round(f.V),dir:f.shearDir,eN:+(pc.both?pc.eN:0).toFixed(2),eV:0}; });
}
function loadPlate(i){
  if(!st.last) return; const {cfg}=st.last; const p=st.last.pcs[i]; if(!p) return;
  const pl=p.pl, AW=(p.w.ancT&&p.w.ancT.Tanc>0)?p.w.ancT:(p.w.anc||p.w), pf=AW.pf, face=p.face;
  const anchors=AW.pc.both||!(AW.pc.Tu>0) ? SE.anchorLayout(face,pl) : SE.tensionAnchors(face,pl,pf.tensionSide);
  const Nua=AW.pc.both?AW.pc.Tall:Math.max(0,isFinite(AW.pc.Tu)?AW.pc.Tu:0);
  const eN=AW.pc.both?AW.pc.eN:0;
  const set=(id,v)=>{ const e=document.getElementById(id); if(e){ e.value=v; } };
  /* v2.9.3 คอนกรีตรอบแผ่นตามชนิดจุดยึด (ผนัง/คาน/เสา คสล.) */
  const mc=SE.mountConcrete(p.mnt,face,pl,{ha:cfg.ha,cedge:cfg.cedge});
  set('panelW',+mc.W.toFixed(1)); set('panelH',+mc.H.toFixed(1)); set('ha',mc.ha); set('fc',pl.fc);
  // bolts
  const tb=document.querySelector('#coordTable tbody'); tb.innerHTML='';
  /* v2.9.7 แผ่นเยื้องจากกึ่งกลางความลึกคาน (y_t ≠ h/2) → ศูนย์แผ่นอยู่ที่ y = cy ในแผงคอนกรีต · ระยะขอบบน/ล่างของ Anchor จึงต่างกันตามจริง */
  const cyP=((face==='wall'||mc.ax)&&isFinite(mc.cy))?mc.cy:0, cxP=(mc.ax&&isFinite(mc.cx))?mc.cx:0;   /* v2.9.11 + ตำแหน่งแผ่นตามแบบรอยต่อจาก Anchor */
  anchors.forEach(a=>tb.appendChild(boltRow(+(a.x+cxP).toFixed(2),+(a.y+cyP).toFixed(2)))); if(typeof renumberBolts==='function') renumberBolts();
  // load cases: governing + all ultimate combos at this plate
  const lb=document.querySelector('#lcTable tbody'); lb.innerHTML='';
  lcRows(i).forEach(r=>lb.appendChild(lcRow(r)));
  if(typeof renumberLC==='function') renumberLC();
  // 3D plate & member stub
  const ad=pl.ad; if(ad){ const ty=document.getElementById('anchorType'); if(ty&&ad.tk&&ty.value!==ad.tk){ ty.value=ad.tk; ty.dispatchEvent(new Event('change',{bubbles:true})); }
    const sz=document.getElementById('anchorSize'); if(sz&&ad.size){ sz.value=ad.size; sz.dispatchEvent(new Event('change',{bubbles:true})); } if(ad.hef>0) set('hef',ad.hef); }   /* v2.9.11 แบบรอยต่อเดิมจากหน้า Anchor */
  set('p3B',face==='wall'?pl.B:pl.N); set('p3N',face==='wall'?pl.N:pl.B); set('p3T',pl.tp);
  window.ANCHOR_PLATE_C={x:cxP,y:cyP}; window.ANCHOR3D_MOUNT=face==='wall'?'wall':face==='ceil'?'ceil':'floor';   /* v2.10.1 ท้องพื้น */
  const s=p.sec; window.ANCHOR3D_MEMBER = (s.type==='H'||s.type==='C'||s.type==='RHS')?{type:s.type,d:s.d,bf:s.bf,tw:s.tw,tf:s.tf,t:s.t,len:Math.max(20,s.d*1.5),axis:(face==='wall')!==(s.axis==='minor')?'y':'x'}:null;
  const note=document.getElementById('a3dNote'); if(note) note.innerHTML=`ส่งมาจาก Support: <b>${p.label}</b> — แรงต่อกลุ่ม Anchor ด้านดึง N<sub>ua</sub> = ${f0(Nua)} kg${eN?`, e'<sub>N</sub> = ${eN.toFixed(2)} cm`:''} · แผ่น ${pl.B}×${pl.N}×${(pl.tp*10).toFixed(0)} มม. · จุดยึด ${mountTxt(p.mnt,cfg)} — ${mc.h}`;
  return p.label;
}
/* ส่งทุกแผ่นยึดไป Anchor พร้อมกัน — แสดงจุด i (view 'one') หรือทุกจุด (view 'all') */
function sendToAnchor(i,view){
  if(!st.last) return; const pcs=st.last.pcs||[]; if(!pcs[i|0]&&view!=='all') return;
  if(window.AnchorPoints&&pcs.length>1){
    window.showAppTab('anchor');
    const T=(SE.TEMPLATES&&SE.TEMPLATES[st.last.cfg.tpl])||{};
    AnchorPoints.load(pcs.map((p,k)=>({name:p.label,apply:()=>loadPlate(k)})),i|0,view||'one','Support '+(st.last.cfg.tpl||'')+(T.name?' '+String(T.name).replace(/^แบบ\s*\d+\s*—\s*/,''):''));
  }else{
    if(window.AnchorPoints&&AnchorPoints.state.list.length) AnchorPoints.clear();
    loadPlate(i|0); window.showAppTab('anchor'); if(typeof update==='function') update();
  }
  if(view!=='all'&&typeof setView==='function') setView('3d');
  window.scrollTo({top:0,behavior:'smooth'});
}

/* ---------------- print ---------------- */
function print(){ document.body.classList.add('print-support'); document.querySelectorAll('#spDetail details').forEach(d=>d.open=true); setTimeout(()=>{ window.print(); setTimeout(()=>document.body.classList.remove('print-support'),500); },60); }

/* ---------------- init ---------------- */
function init(){
  shell(); buildTplInputs(); setModeUI(); methodNote();
  try{ if(localStorage.getItem('spSideHide')==='1'){ const sd=$('spSide'), c=sd&&sd.querySelector('[data-vscol]'); if(sd){ sd.classList.add('vs-hide'); if(c) c.textContent='◂'; } } }catch(e){}
  const root=$('supportApp');
  root.addEventListener('click',e=>{
    if(e.target.closest('#spPipeGo')){ pipeApply(); return; }
    const t=e.target.closest('.sp-tpl'); if(t){ const f=st.tpl; st.tpl=t.dataset.tpl; tplSwitch(f,st.tpl); buildTplInputs(); setModeUI(); updMat(); compute(); return; }
    const m=e.target.closest('.sp-mode'); if(m){ st.mode=m.dataset.mode; setModeUI(); compute(); return; }
    const vc=e.target.closest('[data-vscol]'); if(vc){ const sd=$('spSide'); if(sd){ const h=!sd.classList.contains('vs-hide'); sd.classList.toggle('vs-hide',h); vc.textContent=h?'◂':'▸'; try{ localStorage.setItem('spSideHide',h?'1':'0'); }catch(x){} fitOvl(); if(viewer3&&st.diag==='3D'&&viewer3.redraw) setTimeout(()=>viewer3.redraw(),30); } return; }
    const v3=e.target.closest('.sp-3dv'); if(v3){ if(viewer3) viewer3.setView(v3.dataset.v); st.d3.view=v3.dataset.v; paint3v(); return; }
    const d=e.target.closest('.sp-dg'); if(d){ const k=d.dataset.dg; /* v2.14.1: 🧊 3D = สลับ 2D⇄3D · G/D/M/V/N = ผลที่แสดง ใช้ทั้ง 2D และ 3D (อยู่ในโหมดเดิม) */
      if(k==='3D'){ if(st.diag==='3D') st.diag=st.d3.dg||'M'; else { if(st.diag!=='3D') st.d3.dg=st.diag; st.diag='3D'; } }
      else { st.d3.dg=k; if(st.diag!=='3D') st.diag=k; }
      paintDg(); if(st.last) drawModel(st.last.cfg,st.last.an); return; }
  });
  const onChange=e=>{ e.stopPropagation(); ldtOn(e); if(devOn(e)){ schedule(); return; }
    if(e.target.classList.contains('sp-type')){ fillSecSel(e.target.dataset.g); axVis(e.target.dataset.g); }
    if(e.target.id==='sp_mat'||e.target.id==='sp_pmat'||e.target.id==='sp_ptp') updMat();
    if(e.target.id==='sp_fcp'&&e.target.value){ $('sp_fc').value=e.target.value; }
    if(e.target.id==='sp_fc'&&$('sp_fcp')) $('sp_fcp').value='';
    if(/^sp_(pipe|pspan|pLL|psch)$/.test(e.target.id)){ if(e.target.id==='sp_pipe'){ const ps=$('sp_psch'); if(ps){ const v=ps.value; ps.innerHTML=opts(pipeSchOpts(e.target.value),v); ps.value=v; } } pipeOut(); return; }
    if((e.target.id==='sp_method'||e.target.id==='sp_aset')&&e.type==='change'){ applyMethod(true); return; }
    if(e.target.id==='sp3dLoads'||e.target.id==='sp3dReact'||e.target.id==='sp3dRebar'){ st.d3[{sp3dLoads:'loads',sp3dReact:'react',sp3dRebar:'rebar'}[e.target.id]]=e.target.checked; paint3v(); if(st.last&&st.diag==='3D') draw3D(st.last.cfg,st.last.an); return; }
    if(e.target.id==='sp_combo'){ st.combo=e.target.value; if(st.last) drawModel(st.last.cfg,st.last.an); return; }
    // manual edit of an auto-designed field in design mode → switch to check mode so the user's value is kept
    if(!e.spAuto&&AUTO_F.includes(e.target.id)){ st.lock[e.target.id]=true; if(window.SupportConn) SupportConn.paintLocks(); }
    if(st.mode==='design' && e.type==='change' && /^sp_s_/.test(e.target.id)){ st.mode='check'; setModeUI(); }
    schedule(); };
  root.addEventListener('input',onChange); root.addEventListener('change',onChange);
  document.addEventListener('click',e=>{ const mo=e.target.closest&&e.target.closest('[data-spm-open]'); if(mo){ e.preventDefault(); mpOpen(+mo.dataset.spmOpen); return; }
    const b=e.target.closest&&e.target.closest('[data-spm]'); if(b){ e.preventDefault(); setMerge(b.dataset.spm); return; }
    const sp=e.target.closest&&e.target.closest('[data-se-plate]'); if(sp&&window.SupportEditor){ SupportEditor.open('plate:'+sp.dataset.sePlate); } });
  st.diag='3D'; st.d3.dg='M'; paintDg();   /* v2.15.0 เปิดมาเป็น 3D ก่อน */
  updMat(); compute();
}
function updMat(){ const m=SE.STEEL_MAT[$('sp_mat').value]; $('sp_fyfu').value=`Fy ${m.Fy} (t≤16) · ${m.Fy40} (≤40) · ${m.Fy100} (>40 มม.) / Fu ${m.Fu}`;
  const pk=($('sp_pmat')||{}).value, tp=parseFloat(($('sp_ptp')||{}).value)||1.6; if($('sp_pfy')&&pk) $('sp_pfy').value=`Fy ${SE.fyAt(pk,tp)} ksc ที่ t = ${(tp*10).toFixed(0)} มม. / Fu ${SE.STEEL_MAT[pk].Fu}`; }

window.SupportUI={fitOvl:()=>fitOvl(),size3D:()=>size3D(),icon:k=>icon(k),setTpl:k=>{ if(!SE.TEMPLATES[k]) return; const f=st.tpl; st.tpl=k; tplSwitch(f,k); buildTplInputs(); setModeUI(); updMat(); compute(); },devCur:()=>devCur(),dirRows,dirHtml,overlay:(c,a,i,o)=>overlay(c,a,i,o),lcOf:(c,a,i)=>lcOf(c,a,i),phiTxt:()=>phiTxt(),US:c=>US(c),UB:c=>UB(c),PD:c=>PD(c),methodBlock:c=>methodBlock(c),applyMethod,pipeTbl,ldtRows,ldtPaint,ldtGet,ldtCalc,LDT_T,fpInfo,cbGet,CBSET_T,mountBox,mountOpen:mpOpen,loadPlate:i=>loadPlate(i),mountEdit,mountForm,mountInfo,mountClose:mpClose,mountsOf,setMounts,mountTxt,ancRec,setAncRec,ancAll,adHtml:(p,cfg)=>adHtml(p,cfg),init,compute,sendToAnchor,lcRows,isLocked:id=>isLocked(id),print,schedule:()=>schedule(),AUTO_F,STD,plateFootprint:c=>plateFootprint(c||readCfg(),0),_st:st,_readCfg:readCfg,_runAll:runAll,_viewer3:()=>viewer3,_draw:()=>{ if(st.last) drawModel(st.last.cfg,st.last.an); },_plateChecks:plateChecks,setMerge,typeOptions,sectionList,applyType,plateOptions,setPlateN,snapshot,restore,TYPE_OPTS,mergeInfo:c=>mergeInfo(c||readCfg()),_mergedAt:mergedAt,mergeCompare:()=>st.mcmp,_jointChecks:(c,a)=>jointChecks(c,a),_ult:c=>ULT(c),ensureOpt,readGeo};
})();
