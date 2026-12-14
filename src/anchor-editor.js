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
  const S=(k,el)=>el.replace(/^<(\w+)/,`<$1 data-part="${k}" class="ae-p${sel===k?' ae-sel':''}"`);
  let g='<g class="ae-hit">';
  g+=S('concrete',`<rect x="${X(-W/2)}" y="${Y(H/2)}" width="${W*sc}" height="${H*sc}" rx="2"/>`);
  try{ const p=window.AnchorExt&&AnchorExt.plateGeom?AnchorExt.plateGeom(res):null;
    if(p) g+=S('plate',`<rect x="${X(p.cx-p.B/2)}" y="${Y(p.cy+p.N/2)}" width="${p.B*sc}" height="${p.N*sc}"/>`); }catch(e){}
  (res.geom.bolts||[]).forEach((b,i)=>{ g+=S('bolt:'+i,`<circle cx="${X(b.x)}" cy="${Y(b.y)}" r="11"/>`); });
  g+='</g>';
  svg.insertAdjacentHTML('beforeend',g);
  svg.querySelectorAll('.ae-hit [data-part]').forEach(el=>{ const t=document.createElementNS('http://www.w3.org/2000/svg','title'); t.textContent=PART_TH(el.dataset.part)+' — คลิก = เลือก · ดับเบิลคลิก = แก้ไขเต็มจอ'; el.appendChild(t); });
}
function paintHits(){ const r=lastRes(); hitLayer($('diagram'),r); hitLayer($('dualPlan'),r); }
function viewers(){ const v=[]; try{ if(window.AnchorExt&&AnchorExt.viewer3D) v.push(AnchorExt.viewer3D()); }catch(e){} try{ if(window.AnchorLayout&&AnchorLayout.dualViewer) v.push(AnchorLayout.dualViewer()); }catch(e){} if(viewer) v.push(viewer); return v.filter(Boolean); }
function hook(v){ if(!v||v.__ae) return; v.__ae=1; v.onPick=k=>select(k); v.onDbl=k=>open(k); v.onDblEmpty=()=>{ if(ed&&ed.classList.contains('open')) return false; open(); return true; }; }

function select(k){
  sel=k||null; paintHits();
  viewers().forEach(v=>{ hook(v); if(v.select) v.select(sel); });
  if(ed) focusPart(false);
  if(ed&&ed.classList.contains('open')&&step!==2) showStep(step);
  document.dispatchEvent(new CustomEvent('ae-select',{detail:sel}));
}
function svgClick(e){
  const svg=e.currentTarget; const h=e.target.closest&&e.target.closest('.ae-hit [data-part]');
  if(e.type==='dblclick'){ e.preventDefault(); if(h) open(h.dataset.part); else if(!(ed&&ed.classList.contains('open'))) open(); return; }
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
function moveTools(to){ if(!to) return; TOOL_IDS.forEach(id=>{ const el=$(id); if(el&&el.parentNode!==to) to.appendChild(el); }); }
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
  return grp('concrete','🧱 คอนกรีตรองรับ + ระยะขอบ',`<div class="ae-fs">${['L','R','T','B'].map(s=>mirror('ly_d'+s,null,'cm')).join('')}</div><p class="hint">ความกว้าง/สูง/ha แก้ที่ตารางด้านซ้าย · ขอบว่าง = ไกล</p>`)+
    grp('bolt','⚓ Anchor',`<div class="ae-fs">${mirror('anchorType','ชนิด Anchor')}${mirror('anchorSize','ขนาด')}${mirror('hef','ระยะฝัง hef','cm')}</div><p class="hint">พิกัด X/Y ของแต่ละดอก แก้ในตารางด้านซ้าย (แถวที่เลือกเป็นสีชมพู)</p>`)+
    grp('plate','▭ แผ่นเหล็ก',`<div class="ae-fs">${mirror('p3B','B ตามแกน X','cm')}${mirror('p3N','N ตามแกน Y','cm')}${mirror('p3T','ความหนา t','cm')}</div><p class="hint">ว่าง = อัตโนมัติ (ครอบ Anchor + ขอบ 5 cm)</p>`)+
    grp('member','┃ ชิ้นส่วนเหล็กที่ยึด',`<p class="hint">ชิ้นส่วนเหล็กมาจากหน้า Support (ส่งไปตรวจ Anchor) — แก้หน้าตัดที่หน้า Support · แสดงในภาพ 3D เท่านั้น</p>`);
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
function optCard(kind,val,title,sub,A,cur,okOverride){ const d=govOf(A), ok=okOverride!=null?okOverride:(A&&A.allOk);
  return `<button type="button" class="se-opt${cur?' cur':''}${ok?'':' ng'}" data-aeopt="${kind}|${esc(String(val))}" data-tip="ใช้ค่านี้|คลิก = ใช้ค่านี้และตรวจสอบใหม่ทันที">${cur?'<i>● ใช้อยู่</i>':''}<b>${title}</b><span>${sub||''}</span><span class="${ok?'r-ok':'r-ng'}">${isFinite(d)?'DCR '+f3(d):'—'} ${ok?'✅':'❌'}</span></button>`; }
function optsHtml(){
  if(typeof calculateAll!=='function') return '<p class="hint">ยังคำนวณไม่ได้</p>';
  const k=sel||'', out=[];
  if(!k||/^bolt:/.test(k)){
    const sizes=Object.keys(typeof ANCHOR_SIZES!=='undefined'?ANCHOR_SIZES:{}), cs=$('anchorSize').value, ch=parseFloat($('hef').value)||0;
    out.push(`<h4>⚓ ขนาด Anchor (คง h<sub>ef</sub> ${ch.toFixed(1)} cm) — ±2 ขนาดจากที่ใช้อยู่</h4><div class="se-opts">${around(sizes,cs,2).map(z=>{
      const A=trial(()=>{ $('anchorSize').value=z; if(typeof applySizePreset==='function') applySizePreset(); $('hef').value=ch.toFixed(1); });
      return optCard('size',z,esc(z),'d<sub>a</sub> = '+((ANCHOR_SIZES[z]||{}).da||'—')+' cm',A,z===cs); }).join('')}</div>`);
    const AL=window.AnchorLayout, da=(ANCHOR_SIZES[cs]||{}).da||1, ha=parseFloat($('ha').value)||0, lim=AL&&AL.hefLimits?AL.hefLimits($('anchorType').value,da,ha,0):[0,1e9];
    const hs=[-2,-1,0,1,2].map(i=>Math.round((ch+i*2.5)*2)/2).filter(h=>h>0&&h>=lim[0]-1e-9&&h<=lim[1]+1e-9);
    out.push(`<h4>📏 ระยะฝัง h<sub>ef</sub> (ขนาด ${esc(cs)}) — ±2 ช่วง 2.5 cm · ช่วงที่ใช้ได้ ${lim[0].toFixed(1)}–${lim[1].toFixed(1)} cm</h4><div class="se-opts">${hs.map(h=>{
      const A=trial(()=>{ $('hef').value=h.toFixed(1); }); return optCard('hef',h.toFixed(1),h.toFixed(1)+' cm','ha = '+ha+' cm',A,Math.abs(h-ch)<1e-6); }).join('')}</div>`);
  }
  if(k==='concrete'){
    const SE=window.SupportEngine, fl=(SE&&SE.CONCRETE_TH||[]).map(x=>x[0]), cf=$('fc').value;
    if(fl.length) out.push(`<h4>🧱 กำลังคอนกรีต f'c (ksc ทรงกระบอก) — ±2 ชั้นจากที่ใช้อยู่</h4><div class="se-opts">${around(fl,cf,2).map(v=>{
      const A=trial(()=>{ $('fc').value=v; }); return optCard('fc',v,v+' ksc','',A,+v===+cf); }).join('')}</div>`);
    const cc=$('concreteCond'); if(cc) out.push(`<h4>สภาพคอนกรีต</h4><div class="se-opts">${[...cc.options].map(o=>{
      const A=trial(()=>{ cc.value=o.value; }); return optCard('cond',o.value,esc(o.textContent),'',A,o.value===cc.value); }).join('')}</div>`);
  }
  if(k==='plate'){
    const AL=window.AnchorLayout, ct=parseFloat(($('p3T')||{}).value)||2.0, L=(window.SupportEngine&&SupportEngine.PLATE_T)||[0.6,0.8,0.9,1.0,1.2,1.6,1.9,2.0,2.2,2.5,2.8,3.2,3.6,4.0,5.0];
    const lr=lastRes(), A0=typeof calculateAll==='function'?calculateAll():null, B=parseFloat($('p3B').value)||0, N=parseFloat($('p3N').value)||0;
    const Nmax=A0?Math.max(0,...A0.list.map(x=>x.lc.Nua||0)):0, pc=window.ANCHOR_PLATE_C||{x:0,y:0}, b=typeof getBolts==='function'?getBolts():[];
    if(AL&&AL.plateReq&&B>0&&N>0){ out.push(`<h4>▭ ความหนาแผ่นเหล็ก t — ±2 ขนาดจากที่ใช้อยู่ (แผ่น ${B} × ${N} cm · N<sub>ua</sub> สูงสุด ${Math.round(Nmax)} kg)</h4><div class="se-opts">${around(L,ct,2).map(t=>{
        const pr=AL.plateReq(b,pc,B,N,Nmax,t), ok=t>=pr.tr-1e-9; return `<button type="button" class="se-opt${Math.abs(t-ct)<1e-9?' cur':''}${ok?'':' ng'}" data-aeopt="pt|${t}">${Math.abs(t-ct)<1e-9?'<i>● ใช้อยู่</i>':''}<b>t = ${t} cm</b><span>ต้องการ t<sub>req</sub> = ${pr.tr.toFixed(2)} cm</span><span class="${ok?'r-ok':'r-ng'}">t/t<sub>req</sub> = ${pr.tr>0?(t/pr.tr).toFixed(2):'—'} ${ok?'✅':'❌'}</span></button>`; }).join('')}</div>`); }
    else out.push('<p class="hint">ขนาดแผ่น B × N ยังเป็นอัตโนมัติ — ป้อน B และ N ที่ขั้น ② ก่อน แล้วกลับมาดูทางเลือกความหนา</p>'); void lr;
  }
  if(k==='member') out.push('<p class="hint">ชิ้นส่วนเหล็กมาจากหน้า Support — ทางเลือกหน้าตัดอยู่ในหน้าแก้ไขของ Support</p>');
  if(typeof update==='function') try{ update(); }catch(e){}
  return `<p class="hint">คลิกการ์ด = ใช้ค่านั้นในแบบและตรวจสอบใหม่ทันที (การ์ดเส้นประ = ไม่ผ่าน) · เลือกชิ้นส่วนในผัง/ภาพ 3D เพื่อดูทางเลือกของชิ้นนั้น</p>`+out.join('');
}
function useOpt(v){ const [k,x]=v.split('|'); const set=(id,val)=>{ const o=$(id); if(!o) return; o.value=val; o.dispatchEvent(new Event('input',{bubbles:true})); o.dispatchEvent(new Event('change',{bubbles:true})); };
  if(k==='size'){ $('anchorSize').value=x; if(typeof applySizePreset==='function') applySizePreset(); set('anchorSize',x); }
  else if(k==='hef') set('hef',x); else if(k==='fc') set('fc',x); else if(k==='cond') set('concreteCond',x); else if(k==='pt'){ set('p3T',x); if($('ly_pt')) set('ly_pt',x); }
  dirty=false; upd(()=>showStep(step)); }
function step3Html(){ const st=state(), A=st.A;
  return `<h4>③ ตรวจสอบ · ใช้ในแบบ</h4><p class="${st.ok?'ae-okmsg':'ae-bad'}">${st.ok?'✅ ผ่านทุก Load Case และระยะ/ผังทุกข้อ':'❌ '+esc(st.msg)}</p>
   ${A?`<div class="ae-lcs">${A.list.map((x,i)=>`<span class="ae-lc ${x.ok?'ok':'ng'}${i===A.governIdx?' gov':''}">${esc(x.lc.name)} ${f3(x.dcr)}</span>`).join('')}</div>`:''}
   <div class="se-st3btn"><button type="button" class="action-btn" data-ae="upd">🔄 อัปเดต / ตรวจสอบ</button><button type="button" class="action-btn" data-ae="auto">⚙️ ปรับอัตโนมัติให้ผ่าน</button><button type="button" class="action-btn primary" data-ae="close">✔ ใช้ในแบบ · ปิด</button></div>`; }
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
     <span class="ae-sp"></span><button type="button" class="action-btn" data-ae="auto" data-tip="ปรับแก้อัตโนมัติ|ให้โปรแกรมหาค่าที่ไม่ได้ล็อกใหม่จนผ่านทุกข้อ แล้วอัปเดตผัง 2D/3D และ Ratio">⚙️ ปรับแก้อัตโนมัติ</button><span class="ae-upd" id="aeUpd">—</span><button type="button" class="action-btn ae-updbtn" data-ae="upd" data-tip="อัปเดต / ตรวจสอบ|คำนวณใหม่ด้วยค่าที่แก้ แล้วอัปเดตผัง 2D/3D และตาราง Ratio ทันที — หน้าต่างยังเปิดอยู่ แก้ต่อได้ (Ctrl+Enter)">🔄 อัปเดต / ตรวจสอบ</button><button type="button" class="action-btn primary" data-ae="close" data-tip="ปิด|ปิดหน้าแก้ไข — ถ้าแก้ค่าแล้วยังไม่กดอัปเดต/ตรวจสอบ หรือยังมีรายการไม่ผ่าน จะถามก่อน (Esc)">✔ ปิด</button></div>
   <div class="ae-closebar ae-updbar" id="aeUpdBar" hidden><b>✎ แก้ค่าแล้วยังไม่ได้กดอัปเดต / ตรวจสอบ</b>
     <button type="button" class="action-btn primary" data-ae="updclose" data-tip="อัปเดตแล้วปิด|คำนวณและตรวจสอบใหม่ก่อน ถ้าผ่านทุกข้อจะปิดให้ ถ้าไม่ผ่านจะถามต่อ">🔄 อัปเดตแล้วปิด</button><button type="button" class="action-btn" data-ae="force" data-tip="ปิดโดยไม่ตรวจ|ปิดทันที ผลที่แสดงเป็นผลคำนวณล่าสุด">ปิดโดยไม่ตรวจ</button><button type="button" class="action-btn" data-ae="back" data-tip="กลับไปแก้|ซ่อนแถบเตือนแล้วแก้ค่าต่อ">กลับไปแก้</button></div>
   <div class="ae-closebar ae-optbar" id="aeOptBar" hidden></div>
   <div class="ae-closebar" id="aeCloseBar" hidden><b>⚠️ ยังมีรายการไม่ผ่าน</b> <span id="aeCloseMsg"></span>
     <button type="button" class="action-btn primary" data-ae="autoclose" data-tip="ปรับอัตโนมัติแล้วปิด|ปรับค่าจนผ่าน แล้วปิดหน้าแก้ไข">⚙️ ปรับอัตโนมัติแล้วปิด</button><button type="button" class="action-btn" data-ae="force" data-tip="ปิดโดยไม่ปรับ|เก็บค่าที่แก้ไว้ตามเดิม แม้ยังไม่ผ่าน">ปิดโดยไม่ปรับ</button><button type="button" class="action-btn" data-ae="back" data-tip="กลับไปแก้|ซ่อนแถบเตือนแล้วแก้ค่าต่อ">กลับไปแก้</button></div>
   <div class="ae-body"><div class="ae-main" id="aeMain"></div>
     <div class="ae-side"><div class="ae-3d"><canvas id="ae3d"></canvas><div class="ae-3dbar">${[['plan','📐 ตรงผัง 2D'],['iso','ไอโซ'],['top','ด้านบน'],['side','ด้านข้าง']].map(([k,t])=>`<button type="button" class="viewbtn" data-aev="${k}">${t}</button>`).join('')}</div></div>
       <div class="ae-props" id="aeProps">${stepsHtml()}</div>
       <div class="ae-ratio" id="aeRatio"></div></div></div>`;
  ($('anchorApp')||document.body).appendChild(ed);
  ed.addEventListener('click',e=>{
    const sb=e.target.closest('[data-aest]'); if(sb){ showStep(+sb.dataset.aest); return; }
    const ob=e.target.closest('[data-aeopt]'); if(ob){ useOpt(ob.dataset.aeopt); return; }
    const bb=e.target.closest('[data-aeb]'); if(bb&&bannerCb){ const a=bannerCb[+bb.dataset.aeb]; if(a&&a.fn) a.fn(); return; }
    const b=e.target.closest('[data-ae]'); if(b){ const a=b.dataset.ae;
      if(a==='auto') auto(); else if(a==='upd') upd(); else if(a==='updclose') upd(()=>close(false)); else if(a==='close') close(false); else if(a==='force') close(true);
      else if(a==='autoclose'){ auto(); const st=state(); if(st.ok) close(true); else { $('aeCloseMsg').innerHTML='ปรับอัตโนมัติแล้วยังไม่ผ่าน — '+esc(st.msg)+' · แก้ค่าที่ 🔒 ล็อกไว้ หรือกดปิดโดยไม่ปรับ'; $('aeCloseBar').hidden=false; } } else if(a==='back'){ $('aeCloseBar').hidden=true; $('aeUpdBar').hidden=true; } return; }
    const v=e.target.closest('[data-aev]'); if(v&&viewer){ viewer.setView(v.dataset.aev); return; }
    const g=e.target.closest('.ae-grp h4'); if(g){ const k=g.parentNode.dataset.grp; select(k==='bolt'?'bolt:0':k); }
  });
  ed.addEventListener('input',onMirror); ed.addEventListener('change',onMirror);
  const mark=e=>{ if(e.target.closest&&e.target.closest('.ae-props,.ae-main')&&e.target.matches&&e.target.matches('input,select,textarea')){ dirty=true; updTag(); } };
  ed.addEventListener('input',mark); ed.addEventListener('change',mark);
  viewer=Anchor3D.create($('ae3d')); hook(viewer);
}
function open(part){
  if(!window.Anchor3D) return;
  if(!ed) build();
  if(ed.classList.contains('open')){ if(part!==undefined) select(part); return; }
  const pf=document.querySelector('#anchorApp .plan-flex'); if(!pf) return;
  ph=document.createComment('ae-placeholder'); pf.parentNode.insertBefore(ph,pf); $('aeMain').appendChild(pf);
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
  const pf=$('aeMain').querySelector('.plan-flex'); if(pf&&ph&&ph.parentNode){ ph.parentNode.insertBefore(pf,ph); ph.remove(); } ph=null;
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
  ed.querySelectorAll('.ae-grp').forEach(g=>g.classList.toggle('on',g.dataset.grp===gk));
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
  dcr.className='ae-dcr '+(st.ok?'ok':'ng'); dcr.textContent=(st.ok?'✅ ':'❌ ')+'DCR '+f3(g.dcr);
  const lyBad=[...document.querySelectorAll('#lyCheck .ly-row.bad')].map(x=>{ const c=x.cloneNode(true); c.querySelectorAll('.ly-fix,.ly-sub,button').forEach(y=>y.remove()); return c.textContent.trim(); });
  box.innerHTML=`<h4>📊 Ratio สด — กรณีวิกฤต ${esc(g.lc.name)} <span class="hint">(${esc(I.sizeKey)} × ${I.n} ดอก · hef ${(+I.hef).toFixed(1)} cm)</span></h4>
   <table class="sp-table ae-rt"><thead><tr><th></th><th>โหมด (ACI 318-25)</th><th>φN<sub>n</sub>/φV<sub>n</sub> kg</th><th>N<sub>ua</sub>/φ หรือ V<sub>ua</sub>/φ</th></tr></thead><tbody>${modeRows(r)}
   <tr class="${g.ok?'':'bad'}"><td>N+V</td><td style="text-align:left">ปฏิสัมพันธ์ ACI 17.8 (N ${f3(r.ratioN)} + V ${f3(r.ratioV)})</td><td>—</td><td class="${g.dcr>1?'r-ng':'r-ok'}"><b>${f3(g.dcr)}</b></td></tr></tbody></table>
   <div class="ae-lcs">${A.list.map((x,i)=>`<span class="ae-lc ${x.ok?'ok':'ng'}${i===A.governIdx?' gov':''}">${esc(x.lc.name)} ${f3(x.dcr)}</span>`).join('')}</div>
   ${st.ok?'<p class="ae-okmsg">✅ ผ่านทุก Load Case และระยะ/ผังทุกข้อ</p>':`<div class="ae-bad"><b>❌ รายการที่ไม่ผ่าน</b><ul>${A.list.filter(x=>!x.ok).map(x=>`<li>${esc(x.lc.name)}: DCR ${f3(x.dcr)} &gt; 1.0</li>`).join('')}${lyBad.slice(0,8).map(t=>`<li>${esc(t)}</li>`).join('')}</ul><p class="hint">กด ⚙️ ปรับแก้อัตโนมัติ ให้โปรแกรมหาค่าที่ 🔓 ใหม่จนผ่าน</p></div>`}`;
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
window.AnchorEditor={open,close,select,refresh,state,merge,upd,banner,showStep,useOpt,get step(){ return step; },get dirty(){ return dirty; },get sel(){ return sel; },get isOpen(){ return !!(ed&&ed.classList.contains('open')); },PART_TH};
})();
