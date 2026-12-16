/* ==========================================================================
   ANCHOR EDITOR v1.0 (v2.5.1) — เลือกชิ้นส่วน + หน้าแก้ไขเต็มจอ (ผัง 2D / ภาพ 3D)
   - คลิก 1 ครั้งที่ชิ้นส่วน (คอนกรีต / แผ่นเหล็ก / Bolt / ชิ้นส่วนเหล็ก) = เลือก → สีชมพูทึบ ตัวอื่นจางลง
     (ผัง 2D หลัก, ผัง 2D การ์ด 2D+3D และภาพ 3D ทุกภาพเลือกตรงกัน)
   - ดับเบิลคลิก = เปิดหน้าแก้ไขเต็มจอ โฟกัสที่ชิ้นส่วนนั้นทันที
   - หน้าแก้ไข: ตารางพิกัด Bolt + ขนาดคอนกรีต (ย้ายของจริงเข้ามา) · ระยะขอบ · แผ่นเหล็ก · ขนาด/h_ef
     ผัง 2D + ภาพ 3D อัปเดตทันที · Ratio/DCR สด · รายการที่ไม่ผ่าน
   - ก่อนปิด: ถ้ายังไม่ผ่าน → เสนอ "ปรับอัตโนมัติแล้วปิด" / "ปิดโดยไม่ปรับ" / "กลับไปแก้"
   ใช้: AnchorEditor.open(part), AnchorEditor.close(force), AnchorEditor.select(part), AnchorEditor.sel
        part = 'concrete' | 'plate' | 'member' | 'bolt:<index เริ่ม 0>'
   ========================================================================== */
(function(){
'use strict';
const $=id=>document.getElementById(id);
const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const f3=v=>isFinite(v)?(+v).toFixed(3):'—', f0=v=>isFinite(v)?Math.round(v).toLocaleString():'—';
const PART_TH=k=>!k?'':k==='concrete'?'คอนกรีตรองรับ':k==='plate'?'แผ่นเหล็ก':k==='member'?'ชิ้นส่วนเหล็กที่ยึด':/^bolt:/.test(k)?'Anchor #'+(+k.split(':')[1]+1):k;
let sel=null, ed=null, viewer=null, ph=null, tmr=null, dirty=false, lastChk=null;

/* ---------------- ชั้นคลิกเลือกบนผัง 2D ---------------- */
function lastRes(){ return (typeof lastResult!=='undefined'&&lastResult)?lastResult:null; }
function hitLayer(svg,res){
  if(!svg) return; svg.querySelectorAll('.ae-hit').forEach(x=>x.remove());
  svg.classList.toggle('ae-on',!!sel); svg.classList.add('ae-svg');
  const isPlan=svg.id==='dualPlan'?(svg.dataset.view||'plan')==='plan':(typeof currentView==='undefined'||currentView==='plan');
  if(!res||!isPlan) return;
  const I=res.inputs, W=+I.panelW||1, H=+I.panelH||1, sc=Math.min(380/W,380/H), X=x=>250+x*sc, Y=y=>250-y*sc;
  const MS=window.PartSelect?PartSelect.keys('an'):[];
  const S=(k,el)=>el.replace(/^<(\w+)/,`<$1 data-part="${k}" class="ae-p${sel===k?' ae-sel':''}${MS.includes(k)&&sel!==k?' ps-msel':''}"`);
  let g='<g class="ae-hit">';
  g+=S('concrete',`<rect x="${X(-W/2)}" y="${Y(H/2)}" width="${W*sc}" height="${H*sc}" rx="2"/>`);
  try{ const p=window.AnchorExt&&AnchorExt.plateGeom?AnchorExt.plateGeom(res):null;
    if(p) g+=S('plate',`<rect x="${X(p.cx-p.B/2)}" y="${Y(p.cy+p.N/2)}" width="${p.B*sc}" height="${p.N*sc}"/>`); }catch(e){}
  (res.geom.bolts||[]).forEach((b,i)=>{ g+=S('bolt:'+i,`<circle cx="${X(b.x)}" cy="${Y(b.y)}" r="11"/>`); });
  g+='</g>';
  svg.insertAdjacentHTML('beforeend',g); svg.__aeMap={W,H,sc}; if(window.PartSelect) PartSelect.decorate(svg);   // v2.9.8 Grid จุด + เลือกหลายชิ้น
  svg.querySelectorAll('.ae-hit [data-part]').forEach(el=>{ const t=document.createElementNS('http://www.w3.org/2000/svg','title'); t.textContent=PART_TH(el.dataset.part)+' — คลิก = เลือก · ดับเบิลคลิก = แก้ไขเต็มจอ'; el.appendChild(t); });
}
function paintHits(){ const r=lastRes(); hitLayer($('diagram'),r); hitLayer($('dualPlan'),r); }
function viewers(){ const v=[]; try{ if(window.AnchorExt&&AnchorExt.viewer3D) v.push(AnchorExt.viewer3D()); }catch(e){} try{ if(window.AnchorLayout&&AnchorLayout.dualViewer) v.push(AnchorLayout.dualViewer()); }catch(e){} if(viewer) v.push(viewer); return v.filter(Boolean); }
/* v2.14.6 ค่าของชิ้นที่เลือก — แสดงเป็นป้ายกระพริบในภาพ 3D ทุกภาพ (รวมรูปเล็กในหน้าแก้ไขเต็มจอ) */
function selInfo(k){ const r=lastRes(); if(!r||!k) return ''; const I=r.inputs, f=v=>(+v).toLocaleString(undefined,{maximumFractionDigits:1});
  if(k==='concrete') return `คอนกรีตรองรับ\n${f(I.panelW)} × ${f(I.panelH)} cm · h_a ${f(I.ha)} cm\nf'c ${f(I.fc)} ksc`;
  if(k==='plate'){ let p=null; try{ p=window.AnchorExt&&AnchorExt.plateGeom?AnchorExt.plateGeom(r):null; }catch(e){} return p?`แผ่นเหล็ก\n${f(p.B)} × ${f(p.N)} cm × ${f(p.t*10)} มม.`:'แผ่นเหล็ก'; }
  if(/^bolt:/.test(k)){ const i=+k.split(':')[1], b=(r.geom.bolts||[])[i]; if(!b) return PART_TH(k); const n=(r.geom.bolts||[]).length||1;
    return `Anchor #${i+1} · ${I.sizeKey}\nX ${f(b.x)} · Y ${f(b.y)} cm · h_ef ${f(I.hef)} cm\nกลุ่ม ${n} ดอก: N_ua ${f(I.Nua)} · V_ua ${f(I.Vua)} kg`; }
  if(k==='member'){ const m=window.ANCHOR3D_MEMBER; return 'ชิ้นส่วนเหล็กที่ยึด'+(m&&window.Anchor3D&&Anchor3D.memberLabel?'\n'+Anchor3D.memberLabel(m):''); }
  return PART_TH(k); }
function hook(v){ if(v&&!v.selInfo) v.selInfo=selInfo; if(!v||v.__ae) return; v.__ae=1; v.onPick=(k,e)=>{ if(e&&(e.ctrlKey||e.metaKey||e.shiftKey)&&window.PartSelect){ if(k) PartSelect.toggle(k,'an'); return; } select(k); }; v.onDbl=k=>{ if(k==='plate') dblPlate(); else open(k); }; v.onDblEmpty=()=>{ if(ed&&ed.classList.contains('open')) return false; open(); return true; }; }

/* v2.9.2: ดับเบิลคลิกแผ่นเหล็ก = เปิดหน้าแก้ไขที่แผ่นเหล็ก + popup จัดรูปแบบ Bolt */
function dblPlate(){ open('plate'); if(window.AnchorPattern) AnchorPattern.open(); }
function select(k){
  sel=k||null; paintHits();
  viewers().forEach(v=>{ hook(v); if(v.select) v.select(sel); });
  if(ed) focusPart(false);
  if(ed&&ed.classList.contains('open')&&step!==2) showStep(step);
  document.dispatchEvent(new CustomEvent('ae-select',{detail:sel}));
}
function svgClick(e){
  const svg=e.currentTarget; const h=e.target.closest&&e.target.closest('.ae-hit [data-part]');
  if(window.PartSelect&&PartSelect.onClick(e,h?h.dataset.part:null,'an')) return;   // v2.9.8 Ctrl+คลิก / หลังลาก
  if(e.type==='dblclick'){ e.preventDefault(); if(h&&h.dataset.part==='plate'){ dblPlate(); return; } if(h) open(h.dataset.part); else if(!(ed&&ed.classList.contains('open'))) open(); return; }
  select(h?h.dataset.part:null);
}
function wire(svg){ if(!svg||svg.dataset.ae) return; svg.dataset.ae='1'; svg.addEventListener('click',svgClick); svg.addEventListener('dblclick',svgClick); }

/* ---------------- ปุ่มเปิดหน้าแก้ไข (เด่น) ---------------- */
const BTN='<button type="button" class="ae-open-btn" data-ae-open="1" data-tip="เปิดหน้าแก้ไขเต็มจอ|แก้พิกัด Bolt ขนาดคอนกรีต ha ระยะขอบ แผ่นเหล็ก — ผัง 2D/3D และ Ratio อัปเดตทันที · ปรับอัตโนมัติได้ก่อนปิด">🔍 เปิดหน้าแก้ไขเต็มจอ</button>';
function addButtons(){
  const d=$('diagram'); const card=d&&d.closest('.card'); const h=card&&card.querySelector('h2');
  if(h&&!h.querySelector('.ae-open-btn')) h.insertAdjacentHTML('beforeend',BTN);
  /* v2.9: 🔍 อยู่ในแถบเครื่องมือของรูป (#dualTools) */
  const dc=$('dualCard'), dt=$('dualTools'), dh=dc&&dc.querySelector('h2'); if(dc&&!dc.querySelector('.ae-open-btn[data-ae-open="1"]')){ if(dt) dt.insertAdjacentHTML('afterbegin',BTN); else if(dh) dh.insertAdjacentHTML('beforeend',BTN); }
  else if(dt&&dh){ const b=dh.querySelector('.ae-open-btn[data-ae-open="1"]'); if(b) dt.prepend(b); }
  const hint='<p class="hint ae-hint">🖱️ คลิกชิ้นส่วนในผัง 2D / ภาพ 3D = เลือก (สีชมพู) · ดับเบิลคลิกชิ้นส่วน = เปิดหน้าแก้ไขเต็มจอที่ชิ้นส่วนนั้น · ดับเบิลคลิกที่ว่างในรูป = เปิดหน้าแก้ไขเต็มจอ</p>';
  const gs=$('geomSummary'); if(gs&&!document.querySelector('.ae-hint')) gs.insertAdjacentHTML('beforebegin',hint);
}

/* ---------------- v2.5.1 รวม 2 การ์ดเป็นหน้าแสดงเดียว ----------------
   การ์ด "ผังตำแหน่ง Bolt / รูปตัด + พิกัด Anchor" ถูกซ่อน (ของจริงยังอยู่ — คำนวณ/พิมพ์ใช้ต่อได้)
   หน้าแสดงเดียว = การ์ด 2D/3D: เลือก ผัง 2D / รูปตัด X-X / Y-Y / 3D / 2D+3D
   ปุ่มแสดงแรง/ป้าย/เส้นบอกระยะ ย้ายมาไว้ที่การ์ดนี้ · ตารางพิกัด Bolt + ขนาดคอนกรีต แก้ใน popup (หน้าแก้ไขเต็มจอ) */
const TOOL_IDS=['diagForceSel','forceValBtn','labelModeBtn','dimToggleBtn'];
const BOLT_BTN='<button type="button" class="ae-open-btn ae-bolt-btn" data-ae-open="bolt" data-tip="แก้ไขตำแหน่ง Bolt|เปิด popup ตารางพิกัด X/Y ของ Bolt ทุกดอก + ความกว้าง/สูง/ha ของคอนกรีต — ผัง 2D/3D และ Ratio อัปเดตทันที">📍 แก้ไขตำแหน่ง Bolt</button>';
function srcCard(){ const d=$('diagram'); return d&&d.closest('.card'); }
function toolsHome(){ return $('dualTools'); }
function moveTools(to){ if(!to) return; let mv=0; const ck=to.id==='dualTools'?$('aChk'):(to.parentNode&&to.parentNode.querySelector(':scope > .ae-chk')); TOOL_IDS.forEach(id=>{ const el=$(id); if(el&&!to.contains(el)&&!(ck&&ck.contains(el))){ to.appendChild(el); mv=1; } });
  /* v2.14.8 จัดเข้ากลุ่มตามชนิดการแสดง (แรง · ติกแสดง · ป้าย · มุมมอง) */ if(window.AnchorVP&&AnchorVP.arrange&&(mv||!to.querySelector(':scope > .vs-sub'))) try{ AnchorVP.arrange(to); }catch(e){ console.error(e); } }
function merge(){
  const dc=$('dualCard'), sc=srcCard(); if(!dc||!sc) return;
  if(!sc.id) sc.id='boltCard'; sc.classList.add('ae-src');
  if(!$('dualTools')){ const bar=dc.querySelector('.dual-bar'); const t=document.createElement('div'); t.className='viewbar dual-tools'; t.id='dualTools';
    t.innerHTML=BOLT_BTN; (bar||dc.querySelector('h2')).after(t); }
  if(!(ed&&ed.classList.contains('open'))) moveTools(toolsHome());
  const gs=$('geomSummary'); if(gs&&gs.parentNode!==dc&&!(ed&&ed.classList.contains('open'))){ const h=document.querySelector('.ae-hint'); dc.appendChild(gs); if(h) gs.before(h); }
}
function unmergeForEditor(){ const vb=document.querySelector('#aeMain .diagram-side .viewbar'); moveTools(vb); const gs=$('geomSummary'); const ds=document.querySelector('#aeMain .diagram-side'); if(gs&&ds) ds.appendChild(gs); }
function remergeAfterEditor(){ moveTools(toolsHome()); const dc=$('dualCard'), gs=$('geomSummary'); if(dc&&gs){ const h=document.querySelector('.ae-hint'); dc.appendChild(gs); if(h) gs.before(h); } }

/* ---------------- ช่องป้อนค่าแบบสะท้อน (mirror) — แก้ที่นี่ = แก้ช่องจริง ---------------- */
function mirror(id,label,unit){
  const o=$(id); if(!o) return '';
  const lab=label||((o.closest('.field')||{}).querySelector?((o.closest('.field').querySelector('label')||{}).textContent||id):id);
  const ctl=o.tagName==='SELECT'?`<select data-mir="${id}">${o.innerHTML}</select>`:`<input type="${o.type==='number'?'number':'text'}" data-mir="${id}" step="${o.step||'any'}" placeholder="${esc(o.placeholder||'')}">`;
  return `<label class="ae-f"><span>${esc(lab)}${unit?` <i>${unit}</i>`:''}</span>${ctl}</label>`;
}
function syncMirrors(){ if(!ed) return; ed.querySelectorAll('[data-mir]').forEach(m=>{ const o=$(m.dataset.mir); if(!o||m===document.activeElement) return;
  if(m.tagName==='SELECT'&&m.innerHTML!==o.innerHTML) m.innerHTML=o.innerHTML; m.value=o.value; }); }
function onMirror(e){ const m=e.target.closest&&e.target.closest('[data-mir]'); if(!m) return; const o=$(m.dataset.mir); if(!o) return;
  o.value=m.value; o.dispatchEvent(new Event(e.type,{bubbles:true})); }

/* ---------------- หน้าแก้ไขเต็มจอ ---------------- */
function propsHtml(){
  const grp=(k,t,body)=>`<div class="ae-grp" data-grp="${k}"><h4>${t}</h4>${body}</div>`;
  return grp('coords','📍 พิกัด Anchor · ขนาดคอนกรีต (สูงสุด 16 ดอก)',`<div class="ae-coordhome" id="aeCoordHome"></div>`)+
    grp('concrete','🧱 คอนกรีตรองรับ + ระยะขอบ',`<div class="ae-fs">${mirror('fc',"กำลังคอนกรีต f'c",'ksc')}${mirror('concreteCond','สภาพคอนกรีต (แตกร้าว/ไม่แตกร้าว)')}${mirror('ha','ความหนาคอนกรีต ha','cm')}${['L','R','T','B'].map(s=>mirror('ly_d'+s,null,'cm')).join('')}</div><p class="hint">ความกว้าง/สูง/ha แก้ที่หัวข้อ 📍 ด้านบน · ขอบว่าง = ไกล</p>`)+
    grp('bolt','⚓ Anchor',`<div class="ae-fs">${mirror('anchorType','ชนิด Anchor')}${mirror('anchorSize','ขนาด')}${mirror('hef','ระยะฝัง hef','cm')}${mirror('steelGrade','เกรดเหล็ก Anchor')}${mirror('fyaInput','fya','ksc')}${mirror('futaInput','futa','ksc')}${mirror('steelDuct','ความเหนียว (Ductile)')}${mirror('abrgInput','Abrg (หัว/แหวน)','cm²')}${mirror('anchorCat','Category (Post-installed)')}${mirror('adhesiveProduct','ผลิตภัณฑ์กาว (Adhesive)')}${mirror('tauUncr','τuncr','ksc')}${mirror('tauCr','τcr','ksc')}${mirror('tauWet','τwet','ksc')}</div><p class="hint">พิกัด X/Y ของแต่ละดอก แก้ในตาราง 📍 ด้านบน (แถวที่เลือกเป็นสีชมพู)</p>`)+
    grp('plate','▭ แผ่นเหล็ก',`<div class="ae-fs">${mirror('p3B','B ตามแกน X','cm')}${mirror('p3N','N ตามแกน Y','cm')}${mirror('p3T','ความหนา t','cm')}</div><p class="hint">ว่าง = อัตโนมัติ (ครอบ Anchor + ขอบ 5 cm)</p><button type="button" class="small-btn ap-open" data-ap-open="1" data-tip="🔩 จัดรูปแบบ Bolt|เลือกรูปแบบการจัด Bolt จากรูปแรเงา · แผ่นเหล็กปรับอัตโนมัติ · คอนกรีตคงตามที่ป้อน (หรือดับเบิลคลิกที่แผ่นเหล็ก)">🔩 จัดรูปแบบ Bolt…</button>`)+
    grp('member','┃ ชิ้นส่วนเหล็กที่ยึด',`<p class="hint">ชิ้นส่วนเหล็กมาจากหน้า Support (ส่งไปตรวจ Anchor) · แก้ชนิด/ขนาดหน้าตัด วัสดุ แผ่น Bolt รอยเชื่อม และจุดยึดคอนกรีตได้ที่หน้าแก้ไข Support</p><button type="button" class="small-btn" data-ae-mem="1">✏️ แก้ชิ้นส่วนเหล็ก / หน้าตัด (หน้า Support)…</button>`);
}
/* ---------------- v2.9 หน้าแก้ไข 3 ขั้น (แบบเดียวกับ Support): ① ทางเลือก ±2 พร้อม DCR · ② ป้อน/แก้ค่า · ③ ตรวจสอบ · ใช้ ---------------- */
const STEPS=[[1,'① ทางเลือก ±2 (DCR)'],[2,'② ป้อน / แก้ค่า'],[3,'③ ตรวจสอบ · ใช้']];
let step=2;
function stepsHtml(){ return `<div class="se-steps ae-steps" role="tablist">${STEPS.map(([n,t])=>`<button type="button" class="se-step" data-aest="${n}">${t}</button>`).join('')}</div>
  <div class="se-st" data-aest-p="1"></div><div class="se-st" data-aest-p="2">${propsHtml()}</div><div class="se-st" data-aest-p="3"></div>`; }
const govOf=A=>A&&A.list&&A.list.length?Math.max(...A.list.map(x=>x.dcr)):NaN;
/* ลองค่า → คำนวณ → คืนค่าเดิม (ไม่เปลี่ยนแบบ) */
function trial(set){ const c1=$('anchorType')&&$('anchorType').closest('.card'), ids=['anchorSize','hef','fc','concreteCond','p3T','fyaInput','futaInput','abrgInput','steelGrade','steelDuct'];
  const snap=ids.map(id=>[id,$(id)&&$(id).value]); let A=null;
  try{ set(); A=calculateAll(); }catch(e){ console.error(e); }
  snap.forEach(([id,v])=>{ if($(id)&&v!=null) $(id).value=v; }); void c1; return A; }
function around(list,cur,n){ let i=list.findIndex(v=>String(v)===String(cur)); if(i<0){ i=list.findIndex(v=>+v>=+cur); if(i<0) i=list.length-1; }
  let lo=Math.max(0,i-n), hi=Math.min(list.length-1,i+n); while(hi-lo<2*n&&(lo>0||hi<list.length-1)){ if(lo>0) lo--; else hi++; } return list.slice(lo,hi+1); }
/* v2.9.2: รูปย่อของทางเลือก (แปลน / รูปตัด) — เห็นก่อนเลือก */
function optPic(kind,val){
  const W=96,H=64, P=n=>(+n).toFixed(1); let g='';
  const conc=(x,y,w,h)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="url(#aoHt)" stroke="#7b8796" stroke-width=".8"/>`;
  if(kind==='size'){ const B=parseFloat($('p3B').value)||20, N=parseFloat($('p3N').value)||20, k=Math.min(80/B,52/N), pc=window.ANCHOR_PLATE_C||{x:0,y:0}, da=((typeof ANCHOR_SIZES!=='undefined'&&ANCHOR_SIZES[val])||{}).da||1.2;
    g+=conc(0,0,W,H)+`<rect x="${P(48-B*k/2)}" y="${P(32-N*k/2)}" width="${P(B*k)}" height="${P(N*k)}" fill="url(#aoPl)" stroke="#33465c" stroke-width=".9"/>`;
    (typeof getBolts==='function'?getBolts():[]).forEach(b=>{ const x=48+(b.x-pc.x)*k, y=32-(b.y-pc.y)*k, r=Math.max(1.4,da*k*0.5); g+=`<circle cx="${P(x)}" cy="${P(y)}" r="${P(r*1.8)}" fill="#e7ebef" stroke="#2c3a4b" stroke-width=".5"/><circle cx="${P(x)}" cy="${P(y)}" r="${P(r)}" fill="url(#aoBt)"/>`; }); }
  else if(kind==='hef'){ const ha=parseFloat($('ha').value)||20, h=+val, k=52/Math.max(ha,h*1.05), d=h*k, w=Math.min(46,1.5*h*k);
    g+=conc(0,6,W,H-6)+`<polygon points="${48-w},6 ${48+w},6 48,${P(6+d)}" fill="rgba(192,57,43,.18)" stroke="#c0392b" stroke-width=".6" stroke-dasharray="2,1.5"/><rect x="38" y="2" width="20" height="4" fill="url(#aoPl)" stroke="#33465c" stroke-width=".6"/><rect x="46.6" y="0" width="2.8" height="${P(6+d)}" fill="url(#aoBt)"/><text x="${P(52)}" y="${P(Math.min(60,6+d))}" font-size="7" fill="#7a2a20">h_ef ${val}</text>`; }
  else if(kind==='fc'){ const f=Math.min(1,(+val)/450); g+=conc(0,0,W,H); for(let i=0;i<Math.round(10+40*f);i++){ const x=(i*37)%92+2, y=(i*53)%60+2; g+=`<circle cx="${x}" cy="${y}" r="1.2" fill="#8a96a3"/>`; } g+=`<text x="48" y="38" font-size="12" font-weight="700" text-anchor="middle" fill="#26364a">${esc(String(val))}</text>`; }
  else if(kind==='cond'){ g+=conc(0,0,W,H); if(val==='cracked') g+=`<polyline points="10,4 18,20 14,34 24,52 22,62" fill="none" stroke="#5a2a20" stroke-width="1.3"/><polyline points="70,2 64,18 72,30 66,46" fill="none" stroke="#5a2a20" stroke-width="1.1"/>`; if(val==='uncr_wet') for(let i=0;i<9;i++) g+=`<path d="M${10+i*9},${20+(i%3)*12} q2,-4 4,0 q-2,4 -4,0" fill="#4a90d9"/>`; }
  else if(kind==='pt'){ const t=+val, th=Math.max(1.5,t*6); g+=conc(0,22,W,H-22)+`<rect x="14" y="${P(22-th)}" width="68" height="${P(th)}" fill="url(#aoPl)" stroke="#33465c" stroke-width=".8"/><rect x="26" y="${P(22-th-5)}" width="3" height="${P(th+20)}" fill="url(#aoBt)"/><rect x="67" y="${P(22-th-5)}" width="3" height="${P(th+20)}" fill="url(#aoBt)"/><text x="48" y="${P(22-th-3)}" font-size="7" text-anchor="middle" fill="#26364a">t ${val}</text>`; }
  else return '';
  return `<svg class="ao-pic" viewBox="0 0 ${W} ${H}" aria-hidden="true">${g}</svg>`;
}
const AO_DEFS=`<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs><pattern id="aoHt" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="6" height="6" fill="#eef1f4"/><line x1="0" y1="0" x2="0" y2="6" stroke="#dde2e8" stroke-width="1.6"/></pattern><linearGradient id="aoPl" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#c9d3de"/><stop offset="1" stop-color="#5e6f83"/></linearGradient><radialGradient id="aoBt" cx=".35" cy=".3" r=".85"><stop offset="0" stop-color="#6d7f94"/><stop offset="1" stop-color="#1d2836"/></radialGradient></defs></svg>`;
function optCard(kind,val,title,sub,A,cur,okOverride){ const d=govOf(A), ok=okOverride!=null?okOverride:(A&&A.allOk);
  return `<button type="button" class="se-opt ao-opt${cur?' cur':''}${ok?'':' ng'}" data-aeopt="${kind}|${esc(String(val))}" data-tip="${esc(String(title).replace(/<[^>]+>/g,''))}|คลิก = เลือก + แก้ค่า · ดับเบิลคลิก = ส่งไปใช้ในแบบทันที">${cur?'<i>● ใช้อยู่</i>':''}${optPic(kind,val)}<b>${title}</b><span>${sub||''}</span><span class="${ok?'r-ok':'r-ng'}">${isFinite(d)?'DCR '+f3(d):'—'} ${ok?'✅':'❌'}</span></button>`; }
/* v2.9.5: ขนาด Anchor / h_ef แสดงเป็นรายการ (list) + ปุ่มคลิกเลือก — ไม่มีรูป */
function optRow(kind,val,cells,A,cur){ const d=govOf(A), ok=A&&A.allOk;
  return `<div class="se-opt ao-opt ao-row${cur?' cur':''}${ok?'':' ng'}" data-aeopt="${kind}|${esc(String(val))}" data-tip="${esc(String(cells[0]).replace(/<[^>]+>/g,''))}|คลิกแถว = แก้ค่า · ปุ่ม ✔ เลือก = ใช้ในแบบทันที">${cells.map((c,i)=>`<span class="ao-c${i?'':' ao-c0'}">${c}</span>`).join('')}<span class="ao-c ${ok?'r-ok':'r-ng'}">${isFinite(d)?'DCR '+f3(d):'—'} ${ok?'✅ ผ่าน':'❌ ไม่ผ่าน'}</span><span class="ao-c">${cur?'<i class="ao-cur">● ใช้อยู่</i>':`<button type="button" class="ao-pick" data-aeuse="${kind}|${esc(String(val))}">✔ เลือก</button>`}</span></div>`; }
function optList(head,rows,rh){ return `<div class="se-opts ao-list"><div class="ao-lh">${head.map(h=>`<span>${h}</span>`).join('')}<span>${rh||'DCR · ผล'}</span><span></span></div>${rows}</div>`; }
function optsHtml(){
  if(typeof calculateAll!=='function') return '<p class="hint">ยังคำนวณไม่ได้</p>';
  const k=sel||'', out=[];
  if(!k||/^bolt:/.test(k)){
    const sizes=Object.keys(typeof ANCHOR_SIZES!=='undefined'?ANCHOR_SIZES:{}), cs=$('anchorSize').value, ch=parseFloat($('hef').value)||0;
    const AL0=window.AnchorLayout, std=z=>{ const r=AL0&&AL0.hefStd?AL0.hefStd($('anchorType').value,z,parseFloat($('ha').value)||0):null; return r?r.hef:ch; };
    out.push(`<h4>⚓ ขนาด Anchor (h<sub>ef</sub> มาตรฐานตามขนาด · v2.9.5) — ±2 ขนาดจากที่ใช้อยู่</h4>${optList(['ขนาด','d<sub>a</sub> (cm)','h<sub>ef</sub> (cm)'],around(sizes,cs,2).map(z=>{
      const hz=z===cs?ch:std(z), A=trial(()=>{ $('anchorSize').value=z; if(typeof applySizePreset==='function') applySizePreset(); $('hef').value=hz.toFixed(1); });
      return optRow('size',z,['<b>'+esc(z)+'</b>',String((ANCHOR_SIZES[z]||{}).da||'—'),hz.toFixed(1)],A,z===cs); }).join(''))}`);
    const AL=window.AnchorLayout, da=(ANCHOR_SIZES[cs]||{}).da||1, ha=parseFloat($('ha').value)||0, lim=AL&&AL.hefLimits?AL.hefLimits($('anchorType').value,da,ha,0):[0,1e9];
    const hs=[-2,-1,0,1,2].map(i=>Math.round((ch+i*2.5)*2)/2).filter(h=>h>0&&h>=lim[0]-1e-9&&h<=lim[1]+1e-9);
    out.push(`<h4>📏 ระยะฝัง h<sub>ef</sub> (ขนาด ${esc(cs)}) — ±2 ช่วง 2.5 cm · ช่วงที่ใช้ได้ ${lim[0].toFixed(1)}–${lim[1].toFixed(1)} cm</h4>${optList(['h<sub>ef</sub> (cm)','h<sub>a</sub> (cm)','h<sub>ef</sub>/d<sub>a</sub>'],hs.map(h=>{
      const A=trial(()=>{ $('hef').value=h.toFixed(1); }); return optRow('hef',h.toFixed(1),['<b>'+h.toFixed(1)+'</b>',String(ha),(h/da).toFixed(1)],A,Math.abs(h-ch)<1e-6); }).join(''))}`);
  }
  if(k==='concrete'){
    const SE=window.SupportEngine, fl=(SE&&SE.CONCRETE_TH||[]).map(x=>x[0]), cf=$('fc').value;
    if(fl.length) out.push(`<h4>🧱 กำลังคอนกรีต f'c (ksc ทรงกระบอก) — ±2 ชั้นจากที่ใช้อยู่</h4><div class="se-opts">${around(fl,cf,2).map(v=>{
      const A=trial(()=>{ $('fc').value=v; }); return optCard('fc',v,v+' ksc','',A,+v===+cf); }).join('')}</div>`);
    /* v2.9.4 สภาพคอนกรีต 🔒 ล็อกตามที่ตั้งค่าไว้ — ไม่เสนอทางเลือก/ไม่ให้ Auto เปลี่ยน (แก้ได้เฉพาะที่ขั้น ① ชนิด · วัสดุ) */
    const cc=$('concreteCond'); if(cc){ const o=cc.selectedOptions&&cc.selectedOptions[0]; out.push(`<h4>สภาพคอนกรีต</h4><p class="ae-condlock" data-cond-lock="1">🔒 ล็อกตามที่ตั้งค่า: <b>${esc(o?o.textContent:cc.value)}</b> — ไม่ปรับอัตโนมัติ · แก้ได้ที่ขั้น ① ชนิด · วัสดุ</p>`); }
  }
  if(k==='plate'){
    const AL=window.AnchorLayout, ct=parseFloat(($('p3T')||{}).value)||2.0, L=(window.SupportEngine&&SupportEngine.PLATE_T)||[0.6,0.8,0.9,1.0,1.2,1.6,1.9,2.0,2.2,2.5,2.8,3.2,3.6,4.0,5.0];
    const lr=lastRes(), A0=typeof calculateAll==='function'?calculateAll():null, B=parseFloat($('p3B').value)||0, N=parseFloat($('p3N').value)||0;
    const Nmax=A0?Math.max(0,...A0.list.map(x=>x.lc.Nua||0)):0, pc=window.ANCHOR_PLATE_C||{x:0,y:0}, b=typeof getBolts==='function'?getBolts():[];
    if(AL&&AL.plateReq&&B>0&&N>0){ /* v2.14.5: รายการ (ไม่มีรูป) เรียง Ratio = t_req/t มาก → น้อย */
      const rs=around(L,ct,2).map(t=>{ const pr=AL.plateReq(b,pc,B,N,Nmax,t), r=t>0?pr.tr/t:Infinity; return {t,tr:pr.tr,r,ok:r<=1+1e-9}; }).sort((a,c)=>c.r-a.r||a.t-c.t);
      out.push(`<h4>▭ ความหนาแผ่นเหล็ก t — ±2 ขนาดจากที่ใช้อยู่ (แผ่น ${B} × ${N} cm · N<sub>ua</sub> สูงสุด ${Math.round(Nmax)} kg) · เรียง Ratio มาก → น้อย</h4>${optList(['t (cm)','t<sub>req</sub> (cm)','t/t<sub>req</sub>'],rs.map(x=>{ const cur=Math.abs(x.t-ct)<1e-9;
        return `<div class="se-opt ao-opt ao-row ao-ptrow${cur?' cur':''}${x.ok?'':' ng'}" data-aeopt="pt|${x.t}" data-tip="t = ${x.t} cm|คลิกแถว = แก้ค่า · ปุ่ม ✔ เลือก = ใช้ในแบบทันที"><span class="ao-c ao-c0"><b>${x.t}</b></span><span class="ao-c">${x.tr.toFixed(2)}</span><span class="ao-c">${x.tr>0?(x.t/x.tr).toFixed(2):'—'}</span><span class="ao-c ${x.ok?'r-ok':'r-ng'}">Ratio ${isFinite(x.r)?f3(x.r):'—'} ${x.ok?'✅ ผ่าน':'❌ ไม่ผ่าน'}</span><span class="ao-c">${cur?'<i class="ao-cur">● ใช้อยู่</i>':`<button type="button" class="ao-pick" data-aeuse="pt|${x.t}">✔ เลือก</button>`}</span></div>`; }).join(''),'Ratio t<sub>req</sub>/t · ผล')}`); }
    else out.push('<p class="hint">ขนาดแผ่น B × N ยังเป็นอัตโนมัติ — ป้อน B และ N ที่ขั้น ② ก่อน แล้วกลับมาดูทางเลือกความหนา</p>'); void lr;
  }
  if(!k||/^bolt:/.test(k)||k==='plate') out.push(patHtml());
  if(k==='member') out.push('<p class="hint">ชิ้นส่วนเหล็กมาจากหน้า Support — ทางเลือกหน้าตัดอยู่ในหน้าแก้ไขของ Support</p>');
  if(typeof update==='function') try{ update(); }catch(e){}
  return AO_DEFS+`<p class="hint">คลิกการ์ด = เลือก + เปิดช่องแก้ค่า · <b>ดับเบิลคลิก = ส่งไปใช้ในแบบทันที</b> แล้วตรวจสอบใหม่ (การ์ดเส้นประ = ไม่ผ่าน) · เลือกชิ้นส่วนในผัง/ภาพ 3D เพื่อดูทางเลือกของชิ้นนั้น</p>`+out.join('');
}
/* v2.9.2: รูปแบบการจัด Bolt ในขั้น ① (ผลคำนวณเก็บไว้จนค่าที่ป้อนเปลี่ยน) */
let patCache=null;
function patKey(){ return [...document.querySelectorAll('#anchorApp input,#anchorApp select')].filter(e=>!e.closest('#coordTable')&&!e.closest('#aeFull')).map(e=>e.id+'='+e.value).join('|')+'|'+(window.ANCHOR3D_MEMBER?1:0); }
function patData(){ const AL=window.AnchorLayout; if(!AL||!AL.patternOptions) return null; const key=patKey(); if(patCache&&patCache.key===key){ const b=getBolts(), gi=AL.inferGrid(b); patCache.D.curKey=(!AL.isCustom()&&gi)?gi.nx+'x'+gi.ny:(b.length===1?'1x1':''); return patCache.D; }
  const D=AL.patternOptions(); if(D) patCache={key,D}; return D; }
function patHtml(){ const D=patData(); if(!D||!window.AnchorPattern) return '';
  const fit=D.list.filter(o=>o.fit), nf=D.list.length-fit.length;
  return `<h4>🔩 รูปแบบการจัด Bolt (${esc(D.size)} · h<sub>ef</sub> ${D.hef.toFixed(1)} cm) — แผ่นเหล็กปรับอัตโนมัติ · 🔒 คอนกรีต ${D.W}×${D.H} cm</h4><div class="se-opts ao-pats">${fit.map(o=>{ const cur=o.key===D.curKey;
    return `<button type="button" class="se-opt ao-opt ao-pat${cur?' cur':''}${o.pass?'':' ng'}" data-aepat="${o.key}" data-tip="${o.nx}×${o.ny}|คลิก = เลือก + แก้ s / แผ่น · ดับเบิลคลิก = ส่งไปใช้ในแบบทันที">${cur?'<i>● ใช้อยู่</i>':''}${AnchorPattern.thumb(o,D).replace('class="ap-svg"','class="ao-pic ao-pp"')}<b>${o.nx} × ${o.ny} · ${o.n} ดอก</b><span>แผ่น ${o.B} × ${o.N} cm</span><span class="${o.pass?'r-ok':'r-ng'}">DCR ${isFinite(o.dcr)?f3(o.dcr):'—'} ${o.pass?'✅':'❌'}</span></button>`; }).join('')}</div>`+
    (nf?`<p class="hint">อีก ${nf} รูปแบบใช้ไม่ได้ เพราะคอนกรีตที่ล็อกไว้แคบเกินระยะ s<sub>min</sub> / c<sub>min</sub> (ดูทั้งหมดใน 🔩 จัดรูปแบบ Bolt…)</p>`:''); }
function patUse(key,vals){ const D=patData(), o=D&&D.list.find(x=>x.key===key); if(!o) return;
  const v=vals||{}, oo=Object.assign({},o,{sx:isFinite(v.sx)?v.sx:o.sx,sy:isFinite(v.sy)?v.sy:o.sy});
  if(!window.AnchorLayout.usePattern(oo)) return;
  if(v.B>0) $('p3B').value=v.B; if(v.N>0) $('p3N').value=v.N; patCache=null; dirty=false; upd(()=>showStep(step)); }
/* คลิกครั้งเดียว = เลือก + กล่องแก้ค่าใต้กลุ่มการ์ด */
function optSelect(btn){
  const pr=$('aeProps'); pr.querySelectorAll('.ao-opt.sel').forEach(b=>b.classList.remove('sel')); btn.classList.add('sel');
  const old=$('aeOptEd'); if(old) old.remove();
  const box=document.createElement('div'); box.id='aeOptEd'; box.className='ao-ed';
  const num=(f,lab,v,st)=>`<label><span>${lab}</span><input type="number" data-aoe="${f}" value="${v}" step="${st||0.5}"></label>`;
  let body='', title='';
  if(btn.dataset.aepat){ const D=patData(), o=D.list.find(x=>x.key===btn.dataset.aepat); title=`🔩 ${o.nx} × ${o.ny} = ${o.n} ดอก`;
    body=window.AnchorPattern&&AnchorPattern.edFields?AnchorPattern.edFields(o,D,'aoe'):((o.nx>1?num('sx','s<sub>x</sub> (cm)',o.sx):'')+(o.ny>1?num('sy','s<sub>y</sub> (cm)',o.sy):'')+num('B','แผ่น B (cm)',o.B)+num('N','แผ่น N (cm)',o.N));
    title+=' — กำหนด s และระยะขอบ e → แผ่นอัตโนมัติ'; box.dataset.pat=o.key; }
  else { const [kd,v]=btn.dataset.aeopt.split('|'); box.dataset.kind=kd;
    if(kd==='size'){ title='⚓ ขนาด Anchor'; body=`<label><span>ขนาด</span><select data-aoe="v">${Object.keys(ANCHOR_SIZES).map(z=>`<option${z===v?' selected':''}>${z}</option>`).join('')}</select></label>`+num('hef','h<sub>ef</sub> (cm)',(()=>{ const r=window.AnchorLayout&&AnchorLayout.hefStd?AnchorLayout.hefStd($('anchorType').value,v,parseFloat($('ha').value)||0):null; return v===$('anchorSize').value||!r?$('hef').value:r.hef.toFixed(1); })())+'<p class="hint">h<sub>ef</sub> ตั้งค่ามาตรฐานตามขนาดให้แล้ว · แก้เองได้</p>'; }
    else if(kd==='hef'){ title='📏 ระยะฝัง h_ef'; body=num('v','h<sub>ef</sub> (cm)',v); }
    else if(kd==='fc'){ title="🧱 f'c"; body=num('v',"f'c (ksc)",v,5); }
    else if(kd==='cond'){ title='สภาพคอนกรีต'; body=`<label><span>สภาพ</span><select data-aoe="v">${$('concreteCond').innerHTML}</select></label>`; }
    else if(kd==='pt'){ title='▭ ความหนาแผ่น t'; body=num('v','t (cm)',v,0.1); } }
  box.innerHTML=`<b>${title}</b><div class="ao-edf">${body}</div><button type="button" class="action-btn primary" data-aoe-use="1">✔ ใช้ในแบบ · ตรวจสอบ</button><span class="hint"> หรือดับเบิลคลิกการ์ด = ใช้ทันที</span>`;
  if(box.dataset.kind==='cond'){ const sl=box.querySelector('select'); sl.value=btn.dataset.aeopt.split('|')[1]; }
  btn.closest('.se-opts').after(box);
}
function optEdUse(box){ const g=f=>{ const e=box.querySelector(`[data-aoe="${f}"]`); return e?e.value:undefined; };
  if(box.dataset.pat){ patUse(box.dataset.pat,{sx:parseFloat(g('sx')),sy:parseFloat(g('sy')),B:parseFloat(g('B')),N:parseFloat(g('N'))}); return; }
  const kd=box.dataset.kind;
  if(kd==='size'){ $('anchorSize').value=g('v'); if(typeof applySizePreset==='function') applySizePreset(); const h=parseFloat(g('hef')); if(h>0) $('hef').value=h.toFixed(1); useOpt('size|'+g('v')); if(h>0){ $('hef').value=h.toFixed(1); $('hef').dispatchEvent(new Event('input',{bubbles:true})); dirty=false; upd(()=>showStep(step)); } }
  else useOpt(kd+'|'+g('v')); }
let fixMsg='', fixT=0;
function applyFix(i){ fixAllMsg=''; const AL=window.AnchorLayout; if(!AL||!AL.applyFix) return; const t=AL.applyFix(i); if(t==null) return; fixMsg=t; clearTimeout(fixT); fixT=setTimeout(()=>{ fixMsg=''; },15000); patCache=null; dirty=false; upd(()=>showStep(step)); }
function useOpt(v){ fixAllMsg=''; const [k,x]=v.split('|'); const set=(id,val)=>{ const o=$(id); if(!o) return; o.value=val; o.dispatchEvent(new Event('input',{bubbles:true})); o.dispatchEvent(new Event('change',{bubbles:true})); };
  if(k==='size'){ $('anchorSize').value=x; if(typeof applySizePreset==='function') applySizePreset(); set('anchorSize',x); }
  else if(k==='hef') set('hef',x); else if(k==='fc') set('fc',x); else if(k==='pt'){ set('p3T',x); if($('ly_pt')) set('ly_pt',x); }
  dirty=false; upd(()=>showStep(step)); }
function step3Html(){ const st=state(), A=st.A;
  return `<h4>③ ตรวจสอบ · ใช้ในแบบ</h4><p class="${st.ok?'ae-okmsg':'ae-bad'}">${st.ok?'✅ ผ่านทุก Load Case และระยะ/ผังทุกข้อ':'❌ '+esc(st.msg)}</p>
   ${A?`<div class="ae-lcs">${A.list.map((x,i)=>`<span class="ae-lc ${x.ok?'ok':'ng'}${i===A.governIdx?' gov':''}">${esc(x.lc.name)} ${f3(x.dcr)}</span>`).join('')}</div>`:''}
   <p class="hint ae-st3hint">คำสั่งอยู่ในชุดคำสั่งด้านบนชุดเดียว: 🔄 อัปเดต / ตรวจสอบ · ⚙️ ปรับแก้อัตโนมัติ · ⇄ ส่งค่ากลับ Support · ✔ ใช้ในแบบ · ปิด</p>`; }
function showStep(n){ step=Math.min(3,Math.max(1,n|0)); if(!ed) return; const pr=$('aeProps'); if(!pr) return;
  pr.querySelectorAll('[data-aest]').forEach(b=>b.classList.toggle('active',+b.dataset.aest===step));
  pr.querySelectorAll('[data-aest-p]').forEach(p=>{ p.hidden=+p.dataset.aestP!==step; });
  if(step===1){ const b=pr.querySelector('[data-aest-p="1"]'); try{ b.innerHTML=optsHtml(); }catch(e){ console.error(e); b.innerHTML='<p class="hint">คำนวณทางเลือกไม่ได้</p>'; } }
  if(step===3) pr.querySelector('[data-aest-p="3"]').innerHTML=step3Html(); }
/* v2.6 แถบงานเฉพาะ (เช่น แก้ไขทางเลือก Auto ±2): banner(html, [{label,fn,primary}], onClose) · banner(null) = ซ่อน */
let bannerCb=null, bannerClose=null;
function banner(html,acts,onClose){ if(!ed) build(); const b=$('aeOptBar'); if(!b) return;
  if(!html){ b.hidden=true; b.innerHTML=''; bannerCb=null; bannerClose=null; return; }
  b.innerHTML=html+' '+(acts||[]).map((a,i)=>`<button type="button" class="action-btn${a.primary?' primary':''}" data-aeb="${i}">${a.label}</button>`).join('');
  b.hidden=false; bannerCb=acts||[]; bannerClose=onClose||null; }
function build(){
  ed=document.createElement('div'); ed.id='aeFull'; ed.className='ae-full'; ed.setAttribute('role','dialog'); ed.setAttribute('aria-label','หน้าแก้ไข Anchor เต็มจอ');
  ed.innerHTML=`<div class="ae-head"><b>🔍 หน้าแก้ไข Anchor เต็มจอ</b><span class="ae-chip" id="aeChip"></span><span class="ae-dcr" id="aeDcr">—</span>
     <span class="ae-sp"></span><span class="ae-upd" id="aeUpd">—</span></div>
   <div class="ae-cmds" id="aeCmds" role="toolbar" aria-label="ชุดคำสั่งหน้าแก้ไข Anchor">
     <div class="ae-cg"><div class="ae-ci"><button type="button" class="action-btn ae-updbtn" data-ae="upd" data-tip="อัปเดต / ตรวจสอบ|คำนวณใหม่ด้วยค่าที่แก้ แล้วอัปเดตผัง 2D/3D และตาราง Ratio ทันที — หน้าต่างยังเปิดอยู่ แก้ต่อได้ (Ctrl+Enter)">🔄 อัปเดต / ตรวจสอบ</button><button type="button" class="action-btn" data-ae="auto" data-tip="ปรับแก้อัตโนมัติ|ให้โปรแกรมหาค่าที่ไม่ได้ล็อกใหม่จนผ่านทุกข้อ แล้วอัปเดตผัง 2D/3D และ Ratio">⚙️ ปรับแก้อัตโนมัติ</button><span class="ae-csep"></span><button type="button" class="action-btn" data-ae="save" data-tip="💾 บันทึกแบบรอยต่อ|เก็บแบบรอยต่อคอนกรีตที่ออกแบบเสร็จ (แผ่น · พิกัด Anchor · ขนาด · h<sub>ef</sub> · คอนกรีต · ผล ACI) ไว้ในคลังของเครื่องนี้ — เปิดกลับมาใช้ได้ที่ 📂">💾 บันทึกรอยต่อ</button><button type="button" class="action-btn" data-ae="lib" data-tip="📂 รอยต่อที่บันทึก|เปิด/ลบแบบรอยต่อที่บันทึกไว้">📂 รอยต่อที่บันทึก</button><button type="button" class="action-btn primary asy-send" data-ae="sync" data-tip="📤 ส่งรอยต่อไป Support|ส่งแบบรอยต่อทั้งชุด: แผ่น B · N · t · พิกัด Anchor ทุกดอก · ขนาด · ชนิด · h<sub>ef</sub> · คอนกรีต W × H · h<sub>a</sub> · f'c · ผล ACI ไปจุดยึดใน Support แล้วคำนวณ Model ใหม่ และพากลับไปหน้า Support ทันที">📤 ส่งรอยต่อไป Support</button><button type="button" class="action-btn" data-ae="pull" data-tip="🔄 ดึงแรงจาก Support|แทนตาราง Load Case ด้วยแรงล่าสุดจาก Model Support (หลังแก้ค่าใน Mode Support)">🔄 ดึงแรงจาก Support</button></div><small>ออกแบบ · ตรวจสอบ · ส่ง Support</small><div class="ae-asyst"><span class="asy-fsw"></span><span class="asy-amsg"></span></div></div>
     <div class="ae-cg"><div class="ae-ci">${[['plan','📐 ตรงผัง 2D'],['iso','🧊 ไอโซ'],['top','⬇️ ด้านบน'],['side','➡️ ด้านข้าง']].map(([k,t])=>`<button type="button" class="viewbtn" data-aev="${k}" data-tip="มุมมองภาพ 3D|หมุนภาพ 3D ด้านขวาเป็นมุม ${t.replace(/^\S+\s/,'')}">${t}</button>`).join('')}</div><small>มุมมอง 3D</small></div>
     <div class="ae-cg"><div class="ae-ci"><button type="button" class="action-btn primary" data-ae="close" data-tip="ใช้ในแบบ · ปิด|ปิดหน้าแก้ไข — ถ้าแก้ค่าแล้วยังไม่กดอัปเดต/ตรวจสอบ หรือยังมีรายการไม่ผ่าน จะถามก่อน (Esc)">✔ ใช้ในแบบ · ปิด</button></div><small>ปิด</small></div>
   </div>
   <div class="ae-closebar ae-updbar" id="aeUpdBar" hidden><b>✎ แก้ค่าแล้วยังไม่ได้กดอัปเดต / ตรวจสอบ</b>
     <button type="button" class="action-btn primary" data-ae="updclose" data-tip="อัปเดตแล้วปิด|คำนวณและตรวจสอบใหม่ก่อน ถ้าผ่านทุกข้อจะปิดให้ ถ้าไม่ผ่านจะถามต่อ">🔄 อัปเดตแล้วปิด</button><button type="button" class="action-btn" data-ae="force" data-tip="ปิดโดยไม่ตรวจ|ปิดทันที ผลที่แสดงเป็นผลคำนวณล่าสุด">ปิดโดยไม่ตรวจ</button><button type="button" class="action-btn" data-ae="back" data-tip="กลับไปแก้|ซ่อนแถบเตือนแล้วแก้ค่าต่อ">กลับไปแก้</button></div>
   <div class="ae-closebar ae-optbar" id="aeOptBar" hidden></div>
   <div class="ae-closebar" id="aeCloseBar" hidden><b>⚠️ ยังมีรายการไม่ผ่าน</b> <span id="aeCloseMsg"></span>
     <button type="button" class="action-btn primary" data-ae="autoclose" data-tip="ปรับอัตโนมัติแล้วปิด|ปรับค่าจนผ่าน แล้วปิดหน้าแก้ไข">⚙️ ปรับอัตโนมัติแล้วปิด</button><button type="button" class="action-btn" data-ae="force" data-tip="ปิดโดยไม่ปรับ|เก็บค่าที่แก้ไว้ตามเดิม แม้ยังไม่ผ่าน">ปิดโดยไม่ปรับ</button><button type="button" class="action-btn" data-ae="back" data-tip="กลับไปแก้|ซ่อนแถบเตือนแล้วแก้ค่าต่อ">กลับไปแก้</button></div>
   <div class="ae-body"><div class="ae-main" id="aeMain"></div>
     <div class="ae-side"><div class="ae-3d"><canvas id="ae3d"></canvas></div>
       <div class="ae-props" id="aeProps">${stepsHtml()}</div>
       <div class="ae-ratio" id="aeRatio"></div></div></div>`;
  ($('anchorApp')||document.body).appendChild(ed);
  /* v2.14.8 ปุ่มมุมมอง 3D ย้ายจากแถบคำสั่งด้านบน → อยู่ในกรอบภาพ 3D (เลือกได้ 1) */
  { const vb=ed.querySelector('[data-aev]'), cg=vb&&vb.closest('.ae-cg'), f=ed.querySelector('.ae-3d');
    if(cg&&f){ const bar=document.createElement('div'); bar.className='ae-3dv'; bar.setAttribute('role','radiogroup'); bar.setAttribute('aria-label','มุมมองภาพ 3D');
      bar.innerHTML='<b>🧊 มุมมอง 3D</b>'; cg.querySelectorAll('[data-aev]').forEach(b=>bar.appendChild(b)); cg.remove(); f.prepend(bar);
      const a=bar.querySelector('[data-aev="iso"]'); if(a) a.classList.add('active'); } }
  ed.addEventListener('dblclick',e=>{ if(e.target.closest('[data-aeuse]')) return; const ob=e.target.closest('[data-aeopt],[data-aepat]'); if(!ob) return; e.preventDefault();
    if(ob.dataset.aepat) patUse(ob.dataset.aepat); else useOpt(ob.dataset.aeopt); });
  ed.addEventListener('click',e=>{
    if(e.target.closest('[data-ae-mem]')){ /* v2.9.7 แก้ชิ้นส่วนเหล็กที่ยึด → หน้าแก้ไข Support */ close(true); if(typeof showAppTab==='function') showAppTab('support'); setTimeout(()=>{ if(window.SupportEditor) window.SupportEditor.open('plate:A',2); },60); return; }
    const sb=e.target.closest('[data-aest]'); if(sb){ showStep(+sb.dataset.aest); return; }
    const fb=e.target.closest('[data-aefix]'); if(fb){ applyFix(+fb.dataset.aefix); return; }
    if(e.target.closest('[data-aoe-use]')){ optEdUse(e.target.closest('.ao-ed')); return; }
    const pk=e.target.closest('[data-aeuse]'); if(pk){ useOpt(pk.dataset.aeuse); return; }
    const ob=e.target.closest('[data-aeopt],[data-aepat]'); if(ob){ optSelect(ob); return; }
    const bb=e.target.closest('[data-aeb]'); if(bb&&bannerCb){ const a=bannerCb[+bb.dataset.aeb]; if(a&&a.fn) a.fn(); return; }
    const b=e.target.closest('[data-ae]'); if(b){ const a=b.dataset.ae;
      if(a==='auto') auto(); else if(a==='fixall') fixAll(); else if(a==='upd') upd(); else if(a==='updclose') upd(()=>close(false)); else if(a==='close') close(false); else if(a==='force') close(true);
      else if(a==='autoclose'){ auto(); const st=state(); if(st.ok) close(true); else { $('aeCloseMsg').innerHTML='ปรับอัตโนมัติแล้วยังไม่ผ่าน — '+esc(st.msg)+' · แก้ค่าที่ 🔒 ล็อกไว้ หรือกดปิดโดยไม่ปรับ'; $('aeCloseBar').hidden=false; } } else if(a==='back'){ $('aeCloseBar').hidden=true; $('aeUpdBar').hidden=true; } else if(a==='sync'&&window.AnchorSync){ if(dirty) upd(); close(true); AnchorSync.toSupport(); } else if(a==='save'&&window.AnchorSync){ if(dirty) upd(); AnchorSync.save(); } else if(a==='lib'&&window.AnchorSync){ AnchorSync.libPop(); } else if(a==='pull'&&window.AnchorSync){ AnchorSync.pull(true); dirty=false; upd(); } return; }
    const v=e.target.closest('[data-aev]'); if(v&&viewer){ viewer.setView(v.dataset.aev); ed.querySelectorAll('[data-aev]').forEach(b=>b.classList.toggle('active',b===v)); return; }
    const g=e.target.closest('.ae-grp h4'); if(g){ const k=g.parentNode.dataset.grp; select(k==='bolt'?'bolt:0':k); }
  });
  ed.addEventListener('input',onMirror); ed.addEventListener('change',onMirror);
  const mark=e=>{ if(e.target.closest&&e.target.closest('.ae-props,.ae-main')&&e.target.matches&&e.target.matches('input,select,textarea')){ dirty=true; updTag(); } };
  ed.addEventListener('input',mark); ed.addEventListener('change',mark);
  viewer=Anchor3D.create($('ae3d')); hook(viewer);
}
/* v2.9.2: ตารางพิกัด Anchor + ขนาดคอนกรีต (X · Y · ha) ย้ายเข้าแท็บ ② ป้อน / แก้ค่า — รูปผังได้พื้นที่เต็ม */
function coordIn(pf){ const cs=pf&&pf.querySelector('.coord-side'), home=$('aeCoordHome'); if(!cs||!home) return; home.appendChild(cs); pf.classList.add('ae-nocoord'); }
function coordOut(pf){ const cs=document.querySelector('#aeCoordHome .coord-side'); if(!cs||!pf) return; pf.insertBefore(cs,pf.querySelector('.diagram-side')); pf.classList.remove('ae-nocoord'); }
function open(part){
  if(!window.Anchor3D) return;
  if(!ed) build();
  if(ed.classList.contains('open')){ if(part!==undefined) select(part); return; }
  const pf=document.querySelector('#anchorApp .plan-flex'); if(!pf) return;
  ph=document.createComment('ae-placeholder'); pf.parentNode.insertBefore(ph,pf); $('aeMain').appendChild(pf);
  coordIn(pf);
  if(typeof currentView!=='undefined'&&currentView==='3d'&&typeof setView==='function') setView('plan');
  ed.classList.add('open'); unmergeForEditor(); document.documentElement.classList.add('ae-lock'); $('aeCloseBar').hidden=true; $('aeUpdBar').hidden=true; dirty=false; lastChk=null; updTag();
  if(typeof update==='function') update();
  select(part!==undefined?part:sel);
  showStep(step);
  setTimeout(()=>{ if(viewer) viewer.redraw(); focusPart(true); },30);
  document.addEventListener('keydown',onKey);
}
function close(force){
  if(!ed||!ed.classList.contains('open')) return;
  if(!force&&dirty){ $('aeCloseBar').hidden=true; $('aeUpdBar').hidden=false; return; }
  const st=state();
  if(!force&&!st.ok){ $('aeUpdBar').hidden=true; $('aeCloseMsg').innerHTML=esc(st.msg); $('aeCloseBar').hidden=false; return; }
  $('aeUpdBar').hidden=true; dirty=false;
  const pf=$('aeMain').querySelector('.plan-flex'); coordOut(pf); if(pf&&ph&&ph.parentNode){ ph.parentNode.insertBefore(pf,ph); ph.remove(); } ph=null;
  ed.classList.remove('open'); document.documentElement.classList.remove('ae-lock'); remergeAfterEditor();
  { const cb=bannerClose; if(bannerCb||cb) banner(null); if(cb) try{ cb(); }catch(e){ console.error(e); } }
  document.removeEventListener('keydown',onKey);
  document.querySelectorAll('#coordTable tr.ae-row').forEach(r=>r.classList.remove('ae-row'));
  if(typeof update==='function') update();
}
function onKey(e){
  if(e.key==='Enter'&&(e.ctrlKey||e.metaKey)&&!$('ldPop')){ e.preventDefault(); e.stopPropagation(); upd(); return; }
  if(e.key!=='Escape'||$('ldPop')) return; if(!$('aeCloseBar').hidden||!$('aeUpdBar').hidden){ $('aeCloseBar').hidden=true; $('aeUpdBar').hidden=true; return; } close(false); }
/* 🔄 อัปเดต / ตรวจสอบ — คำสั่งแยกจากปิด: คำนวณใหม่ทันที (รวมค่าที่โหมด "กดคำสั่ง" พักไว้) แล้วอัปเดตผัง/3D/Ratio โดยไม่ปิดหน้าต่าง */
function upd(then){
  const C=window.AppConsole&&AppConsole.state, done=()=>{ dirty=false; refresh(); const st=state(), A=st.A, g=A&&A.list[A.governIdx];
    lastChk={t:new Date(),ok:st.ok,nLC:A?A.list.length:0,bad:A?A.list.filter(x=>!x.ok).length:0,nBad:st.nBad,max:g?g.dcr:0}; updTag(true); if($('aeUpdBar')) $('aeUpdBar').hidden=true; if(st.ok&&$('aeCloseBar')) $('aeCloseBar').hidden=true; if(then) then(); };
  if(C&&C.dirty&&C.dirty.size){ C.dirty.forEach(m=>{ if(m.dataset&&m.dataset.mir){ const o=$(m.dataset.mir); if(o) o.value=m.value; } }); AppConsole.run('(🔄 อัปเดต/ตรวจสอบ ในหน้าแก้ไข)'); setTimeout(done,60); return; }
  try{ if(typeof update==='function') update(); }catch(e){ console.error(e); } done(); }
function updTag(flash){ const u=$('aeUpd'); if(!u) return;
  if(dirty){ u.className='ae-upd dirty'; u.textContent='✎ แก้ค่าแล้ว — กด 🔄 อัปเดต / ตรวจสอบ'; return; }
  if(!lastChk){ u.className='ae-upd'; u.textContent='ยังไม่ได้กดตรวจสอบ'; return; }
  const c=lastChk, hh=c.t.toTimeString().slice(0,8);
  u.className='ae-upd '+(c.ok?'ok':'ng')+(flash?' flash':''); u.textContent=`🔄 ตรวจล่าสุด ${hh} · `+(c.ok?`✅ ผ่าน ${c.nLC} Load Case`:`❌ ไม่ผ่าน ${c.bad}/${c.nLC} Load Case`+(c.nBad?` + ระยะ ${c.nBad} ข้อ`:''))+` · DCR สูงสุด ${f3(c.max)}`;
  if(flash){ setTimeout(()=>u.classList.remove('flash'),900); } }
/* ปรับอัตโนมัติ: หาค่าที่ 🔓 ใหม่ · ถ้ายังไม่ผ่านเพราะขนาด/h_ef ถูกล็อก (เช่นแก้มือในหน้านี้) → ปลดล็อก 2 ค่านี้แล้วลองอีกครั้ง */
function auto(){
  const AL=window.AnchorLayout; if(!AL||!AL.autoDesign) return;
  AL.autoDesign({}); if(typeof update==='function') update();
  if(!state().ok&&AL.lock&&AL.setLock){ const lk=AL.lock()||{}; const un=['size','hef'].filter(k=>lk[k]);
    if(un.length){ un.forEach(k=>AL.setLock(k,false)); AL.autoDesign({}); if(typeof update==='function') update(); } }
  // พิกัดที่แก้เองทำให้ระยะขอบ/ระยะห่างไม่ผ่าน และโปรแกรมคงผังเดิมไว้ → กลับไปผังกริดแล้วออกแบบใหม่
  if(!state().ok&&AL.isCustom&&AL.isCustom()&&AL.regrid){ AL.regrid(); if(typeof update==='function') update(); AL.autoDesign({}); if(typeof update==='function') update(); }
  dirty=false; if(ed&&ed.classList.contains('open')) upd(); }

/* v2.9.5 🛠️ แก้ทุกปัญหาให้ผ่าน (ปุ่มเดียว): ปลดล็อกทุกค่า Anchor (ยกเว้นคอนกรีต: ขนาด · h_a · f'c · สภาพ คงตามที่ตั้ง) → กลับผังกริด
   → ค้นหาเต็มช่วง M8–M24 ทุกผัง (จำนวนขั้นต่ำ 1) → ใช้ปุ่มแก้รายข้อที่ไม่เปลี่ยนคอนกรีตซ้ำจนไม่เหลือ → ใช้ในแบบทันที
   + ถ้ารับค่ามาจาก Support ส่งแผ่น/จำนวน Anchor กลับไปให้ Support คำนวณหน้าตัดใหม่ */
let fixAllMsg='', fixAllSig=''; /* v2.9.6 ผลแก้ทุกปัญหาผูกกับชุดแรง/ผลที่แก้ — รับแรงใหม่หรือแก้ค่าแล้ว ข้อความเก่าไม่ค้าง */
const fxSig=A=>A&&A.list?A.list.map(x=>x.lc.name+':'+f3(x.dcr)).join('|'):'';
function fixAll(){
  const AL=window.AnchorLayout; if(!AL||!AL.autoDesign) return null;
  const val=id=>($(id)||{}).value, pick=()=>({g:val('steelGrade'),size:val('anchorSize'),hef:val('hef'),n:document.querySelectorAll('#coordTable tbody tr').length,B:val('p3B'),N:val('p3N'),t:val('p3T')});
  const b0=pick(), A0=calculateAll(), d0=A0?Math.max(...A0.list.map(x=>x.dcr)):NaN;
  const keep={}; ['adMin','adMax','adNmin'].forEach(id=>{ if($(id)) keep[id]=$(id).value; });
  const sz=Object.keys(ANCHOR_SIZES); if($('adMin')) $('adMin').value=sz[0]; if($('adMax')) $('adMax').value=sz[sz.length-1];
  const steps=[];
  try{
    if(AL.regrid&&AL.isCustom&&AL.isCustom()){ AL.regrid(); steps.push('กลับผังกริด'); }
    ['size','hef','nx','ny','sx','sy','ox','oy','pe','pt'].forEach(k=>AL.setLock&&AL.setLock(k,false));
    let r=AL.autoDesign({}); if(typeof update==='function') update();
    if(!state().ok&&$('adNmin')&&$('adNmin').value!=='1'){ $('adNmin').value='1'; r=AL.autoDesign({}); if(typeof update==='function') update(); steps.push('ยอมให้จำนวน Anchor ต่ำกว่าขั้นต่ำเดิม'); }
    for(let i=0;i<8&&!state().ok;i++){ const fx=(AL.fixes?AL.fixes():[])||[], j=fx.findIndex(f=>f&&!/คอนกรีต|ให้โปรแกรมปรับหาค่า/.test(f.text||'')); if(j<0) break;
      const t=AL.applyFix(j); if(t) steps.push(String(t).replace(/<[^>]+>/g,'')); if(typeof update==='function') update(); }
    /* ยังไม่ผ่านเพราะกำลังเหล็ก Anchor → ลองเกรดเหล็กสูงขึ้น (เหนียวก่อน) */
    if(!state().ok&&$('steelGrade')&&typeof STEEL_GRADES!=='undefined'){ const g0=$('steelGrade').value, f0=(STEEL_GRADES[g0]||{}).futa||0;
      const cand=Object.keys(STEEL_GRADES).filter(k=>STEEL_GRADES[k].futa>f0&&k!=='กำหนดเลือกเอง').sort((a,b)=>(STEEL_GRADES[b].duct-STEEL_GRADES[a].duct)||(STEEL_GRADES[a].futa-STEEL_GRADES[b].futa));
      for(const gk of cand){ $('steelGrade').value=gk; $('steelGrade').dispatchEvent(new Event('change',{bubbles:true})); AL.autoDesign({}); if(typeof update==='function') update();
        if(state().ok){ steps.push('เกรดเหล็ก Anchor '+g0+' → '+gk); break; } }
      if(!state().ok){ $('steelGrade').value=g0; $('steelGrade').dispatchEvent(new Event('change',{bubbles:true})); AL.autoDesign({}); if(typeof update==='function') update(); } }
    void r;
  }catch(e){ console.error(e); }
  Object.keys(keep).forEach(id=>{ $(id).value=keep[id]; });
  const st=state(), b1=pick(), A1=st.A, d1=A1?Math.max(...A1.list.map(x=>x.dcr)):NaN;
  const chg=[['เกรดเหล็ก','g',''],['ขนาด','size',''],['h<sub>ef</sub>','hef',' cm'],['จำนวน','n',' ดอก'],['แผ่น B','B',' cm'],['แผ่น N','N',' cm'],['แผ่น t','t',' cm']].filter(([,k])=>String(b0[k])!==String(b1[k])).map(([l,k,u])=>`${l} ${esc(b0[k]||'auto')} → <b>${esc(b1[k]||'auto')}</b>${u}`);
  let sync='';
  if(st.ok&&window.AnchorSync&&window.SupportSend&&SupportSend.state&&SupportSend.state.sent){ try{ AnchorSync.toSupport({}); sync=' · ⇄ ส่งแผ่น/จำนวน Anchor กลับ Support แล้ว — Support คำนวณหน้าตัดใหม่ตามค่าที่ใช้งาน'; }catch(e){ console.error(e); } }
  const ly=$('lyCheck'), left=ly?[...ly.querySelectorAll('.ly-row.bad')].map(x=>{ const c=x.cloneNode(true); c.querySelectorAll('.ly-fix,.ly-sub,button').forEach(y=>y.remove()); return c.textContent.trim(); }):[];
  const why=(($('adResult')||{}).innerHTML||'').match(/<span class="hint">([^<]*(?:<sub>[^<]*<\/sub>[^<]*)*)<\/span>/);
  fixAllMsg=st.ok?`🛠️ <b>แก้ทุกปัญหาแล้ว — ผ่านทุก Load Case และระยะ/ผังทุกข้อ</b> · DCR สูงสุด ${f3(d0)} → <b>${f3(d1)}</b>${chg.length?'<br>เปลี่ยน: '+chg.join(' · '):''}${steps.length?'<br><span class="hint">'+esc(steps.join(' · '))+'</span>':''}<br><span class="hint">ใช้ในแบบแล้ว (ผัง 2D/3D · รายงาน · แบบ · ตารางเบอร์ชิ้นส่วน อัปเดตตามค่านี้) · 🔒 คอนกรีตคงตามที่ตั้ง${sync}</span>`
    :`❌ <b>แก้อัตโนมัติแล้วยังไม่ผ่าน</b> · DCR สูงสุด ${f3(d0)} → ${f3(d1)}${chg.length?'<br>เปลี่ยนแล้ว: '+chg.join(' · '):''}<br>ที่ยังไม่ผ่าน: ${esc([...(A1?A1.list.filter(x=>!x.ok).map(x=>x.lc.name+' DCR '+f3(x.dcr)):[]),...left].slice(0,6).join(' · '))||'—'}`+
      `<br>สาเหตุ: ค้นหาครบทุกขนาด M8–M24 ทุกผัง Bolt แล้ว แต่คอนกรีตที่ล็อกไว้ไม่พอ${why?' — '+why[1]:''}<br>ต้องแก้ค่าที่โปรแกรมไม่เปลี่ยนเอง: เพิ่มความหนา h<sub>a</sub> · ขยายขนาด/ขอบคอนกรีต · เพิ่ม f'c · หรือลดแรง (กด 🛠️ ท้ายข้อที่ระบุ “เปลี่ยนคอนกรีต”)`;
  fixAllSig=fxSig(A1);
  fixMsg=''; dirty=false; if(ed&&ed.classList.contains('open')) upd();
  return {ok:st.ok,dcr0:d0,dcr1:d1,changes:chg,steps,msg:fixAllMsg};
}
function state(){
  // โหมด "กดคำสั่ง" ที่ยังมีค่าค้างไม่ได้คำนวณ → ใช้ผลล่าสุด ไม่คำนวณแทรก
  const C=window.AppConsole&&AppConsole.state, held=C&&C.mode==='manual'&&C.dirty&&C.dirty.size>0;
  const A=held?C.last:(typeof calculateAll==='function'?calculateAll():null), ly=$('lyCheck'), nBad=ly?+(ly.dataset.fail||0):0;
  if(!A) return {ok:false,A,nBad,msg:'ยังไม่มีผลคำนวณ'};
  const nLC=A.list.filter(x=>!x.ok).length, msg=[];
  if(nLC) msg.push(`กำลัง ACI 17 ไม่ผ่าน ${nLC}/${A.list.length} Load Case (DCR สูงสุด ${f3(A.list[A.governIdx].dcr)})`);
  if(nBad) msg.push(`ระยะ/ผังไม่ผ่าน ${nBad} ข้อ`);
  return {ok:A.allOk&&!nBad,A,nBad,msg:msg.join(' · ')};
}
function focusPart(scroll){
  if(!ed) return; const k=sel||'';
  $('aeChip').textContent=k?'เลือก: '+PART_TH(k):'ยังไม่ได้เลือกชิ้นส่วน — คลิกที่ผัง/ภาพ 3D';
  const gk=/^bolt:/.test(k)?'bolt':k;
  if(scroll&&(gk==='bolt'||gk==='concrete')&&step!==2) showStep(2);
  ed.querySelectorAll('.ae-grp').forEach(g=>g.classList.toggle('on',g.dataset.grp===gk||(g.dataset.grp==='coords'&&(gk==='bolt'||gk==='concrete'))));
  const rows=[...document.querySelectorAll('#coordTable tbody tr')]; rows.forEach(r=>r.classList.remove('ae-row'));
  if(/^bolt:/.test(k)){ const r=rows[+k.split(':')[1]]; if(r){ r.classList.add('ae-row'); if(scroll){ r.scrollIntoView&&r.scrollIntoView({block:'nearest'}); const x=r.querySelector('.bx'); if(x) x.focus(); } } }
  else if(scroll){ const g=ed.querySelector('.ae-grp.on'); if(g){ g.scrollIntoView&&g.scrollIntoView({block:'nearest'}); const i=g.querySelector('input,select'); if(i) i.focus(); }
    if(k==='concrete'&&$('panelW')) $('panelW').focus(); }
}
function modeRows(r){
  const I=r.inputs, row=(t,lab,val,ref,dem)=>{ const q=dem/val; return `<tr class="${q>1+1e-9?'bad':''}"><td>${t}</td><td style="text-align:left">${esc(lab)} <span class="hint">${ref||''}</span></td><td>${f0(val)}</td><td class="${q>1?'r-ng':q>0.9?'r-w':'r-ok'}">${f3(q)}</td></tr>`; };
  return r.tensionModes.filter(m=>!m.na&&isFinite(m.val)&&m.val>0).map(m=>row('N',m.label,m.val,m.ref,I.Nua)).join('')+
         r.shearModes.filter(m=>!m.na&&isFinite(m.val)&&m.val>0).map(m=>row('V',m.label,m.val,m.ref,I.Vua)).join('');
}
function refresh(){
  if(!ed||!ed.classList.contains('open')) return;
  syncMirrors(); focusPart(false);
  const st=state(), A=st.A, box=$('aeRatio'), dcr=$('aeDcr');
  if(!A){ box.innerHTML='<p class="hint">ยังไม่มีผลคำนวณ — ป้อนพิกัด Anchor และแรง</p>'; dcr.textContent='—'; return; }
  const g=A.list[A.governIdx], r=g.res, I=r.inputs;
  if(fixAllMsg&&fixAllSig!==fxSig(A)) fixAllMsg='';
  dcr.className='ae-dcr '+(st.ok?'ok':'ng'); dcr.textContent=(st.ok?'✅ ':'❌ ')+'DCR '+f3(g.dcr);
  /* v2.9.2: ทุกข้อที่ไม่ผ่านมีปุ่ม 🛠️ แก้ไขและนำไปใช้ (ค่าตามข้อความของข้อนั้น) — กดแล้วผัง/3D/Ratio อัปเดตทันที */
  const lyBad=[...document.querySelectorAll('#lyCheck .ly-row.bad')].map(x=>{ const fx=[...x.querySelectorAll('.ly-fix')].map(f=>{ const b=f.querySelector('[data-fix]'), c=f.cloneNode(true); c.querySelectorAll('button').forEach(y=>y.remove()); return {i:b?+b.dataset.fix:-1,t:c.innerHTML.replace(/^\s*💡\s*/,'').trim()}; }).filter(f=>f.i>=0);
    const c=x.cloneNode(true); c.querySelectorAll('.ly-fix,.ly-sub,button').forEach(y=>y.remove()); return {t:c.textContent.trim(),fx}; });
  const fixBtns=fx=>fx.length?`<div class="ae-fixes">${fx.slice().sort((a,b)=>(/คอนกรีต/.test(a.t)?1:0)-(/คอนกรีต/.test(b.t)?1:0)).map(f=>{ const cc=/คอนกรีต/.test(f.t);
    return `<button type="button" class="ae-fixbtn${cc?' conc':''}" data-aefix="${f.i}" data-tip="แก้ไขและนำไปใช้|กด = ปรับค่าตามข้อนี้ แล้วผัง 2D/3D และ Ratio อัปเดตทันที${cc?' · ข้อนี้เปลี่ยนขนาดคอนกรีต (คำสั่ง Auto ไม่ทำเอง)':''}">🛠️ ${f.t}${cc?' <small>(เปลี่ยนคอนกรีต)</small>':''}</button>`; }).join('')}</div>`:'';
  const lcFix=`<div class="ae-fixes"><button type="button" class="ae-fixbtn ae-fixall" data-ae="fixall" data-tip="แก้ทุกปัญหาให้ผ่าน|ปุ่มเดียว: หาขนาด · h_ef · จำนวน/ผัง Bolt · ระยะ · แผ่นเหล็ก ใหม่ทั้งหมดจนผ่านทุก Load Case และทุกข้อ แล้วใช้ในแบบทันที · คอนกรีตคงตามที่ตั้ง">🛠️ แก้ทุกปัญหาให้ผ่าน (ปุ่มเดียว)</button><button type="button" class="ae-fixbtn" data-ae="auto" data-tip="ปรับแก้อัตโนมัติ|หาขนาด / h_ef / ผัง Bolt ที่ 🔓 ใหม่จนผ่าน · คอนกรีตคงตามที่ป้อน">⚙️ ปรับอัตโนมัติจนผ่าน (คอนกรีตคงเดิม)</button><button type="button" class="ae-fixbtn" data-ap-open="1" data-tip="จัดรูปแบบ Bolt|เลือกรูปแบบที่ผ่านจากรูป · แผ่นเหล็กปรับอัตโนมัติ">🔩 เลือกรูปแบบ Bolt ที่ผ่าน</button></div>`;
  box.innerHTML=`<h4>📊 Ratio สด — กรณีวิกฤต ${esc(g.lc.name)} <span class="hint">(${esc(I.sizeKey)} × ${I.n} ดอก · hef ${(+I.hef).toFixed(1)} cm)</span></h4>
   <table class="sp-table ae-rt"><thead><tr><th></th><th>โหมด (ACI 318-25)</th><th>φN<sub>n</sub>/φV<sub>n</sub> kg</th><th>N<sub>ua</sub>/φ หรือ V<sub>ua</sub>/φ</th></tr></thead><tbody>${modeRows(r)}
   <tr class="${g.ok?'':'bad'}"><td>N+V</td><td style="text-align:left">ปฏิสัมพันธ์ ACI 17.8 (N ${f3(r.ratioN)} + V ${f3(r.ratioV)})</td><td>—</td><td class="${g.dcr>1?'r-ng':'r-ok'}"><b>${f3(g.dcr)}</b></td></tr></tbody></table>
   <div class="ae-lcs">${A.list.map((x,i)=>`<span class="ae-lc ${x.ok?'ok':'ng'}${i===A.governIdx?' gov':''}">${esc(x.lc.name)} ${f3(x.dcr)}</span>`).join('')}</div>
   ${st.ok?'<p class="ae-okmsg">✅ ผ่านทุก Load Case และระยะ/ผังทุกข้อ</p>':`<div class="ae-bad"><b>❌ รายการที่ไม่ผ่าน</b>${fixAllMsg?`<p class="ae-fixmsg ng">${fixAllMsg}</p>`:''}${A.list.every(x=>x.ok)?`<div class="ae-fixes"><button type="button" class="ae-fixbtn ae-fixall" data-ae="fixall">🛠️ แก้ทุกปัญหาให้ผ่าน (ปุ่มเดียว)</button></div>`:''}${fixMsg?`<p class="ae-fixmsg">✔ นำไปใช้แล้ว: ${fixMsg}</p>`:''}<ul>${A.list.filter(x=>!x.ok).map((x,i)=>`<li>${esc(x.lc.name)}: DCR ${f3(x.dcr)} &gt; 1.0${i===0?lcFix:''}</li>`).join('')}${lyBad.slice(0,8).map(o=>`<li>${esc(o.t)}${fixBtns(o.fx)}</li>`).join('')}</ul><p class="hint">กด 🛠️ ท้ายแต่ละข้อ = แก้ไขและนำไปใช้ทันที · หรือ ⚙️ ปรับแก้อัตโนมัติ ให้โปรแกรมหาค่าที่ 🔓 ใหม่จนผ่าน</p></div>`}`;
  if(st.ok&&fixMsg) box.insertAdjacentHTML('beforeend',`<p class="ae-fixmsg">✔ นำไปใช้แล้ว: ${fixMsg}</p>`);
  if(st.ok&&fixAllMsg) box.insertAdjacentHTML('beforeend',`<p class="ae-fixmsg">${fixAllMsg}</p>`);
  try{ if(viewer&&window.AnchorExt) viewer.setScene(AnchorExt.scene3D(lastRes()||r)); if(viewer) viewer.select(sel); }catch(e){ console.error(e); }
}

/* ---------------- เชื่อมกับการวาดผังเดิม ---------------- */
const prev=window.renderDiagram;
if(typeof prev==='function') window.renderDiagram=function(res){
  const r=prev(res);
  try{ wire($('diagram')); wire($('dualPlan')); merge(); addButtons(); paintHits(); viewers().forEach(v=>{ hook(v); if(v.select&&v.selected!==sel) v.select(sel); }); }catch(e){ console.error(e); }
  if(ed&&ed.classList.contains('open')){ clearTimeout(tmr); tmr=setTimeout(refresh,20); }
  return r;
};
function init(){ wire($('diagram')); wire($('dualPlan')); merge(); addButtons();
  document.addEventListener('click',e=>{ const b=e.target.closest&&e.target.closest('[data-ae-open]'); if(!b) return;
    if(b.dataset.aeOpen==='bolt') open(sel&&/^bolt:/.test(sel)?sel:'bolt:0'); else open(sel); });
  document.addEventListener('keydown',e=>{ if(e.key==='Escape'&&sel&&!(ed&&ed.classList.contains('open'))&&!$('ldPop')) select(null); });
  paintHits(); viewers().forEach(hook);
}
if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',init); else init();
window.AnchorEditor={fixAll,open,close,select,refresh,state,merge,upd,banner,showStep,useOpt,patUse,optSelect,applyFix,get step(){ return step; },get dirty(){ return dirty; },get sel(){ return sel; },get isOpen(){ return !!(ed&&ed.classList.contains('open')); },PART_TH,selInfo,viewers};
})();
