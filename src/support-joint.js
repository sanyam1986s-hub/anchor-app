/* =====================================================================
   v2.5.5 Popup จุดต่อ Bolt (โมดูล Support เหล็ก + จุดต่อ) — 2 ขั้น
   ① เลือกรูปแบบการจัด Bolt   ② ป้อน/แก้ขนาด ระยะ และพิกัด X/Y ของแต่ละดอก
   ตรวจทันทีระหว่างแก้ (ร่าง) ตาม AISC 360-22 J3.3 / J3.4 / J3.5 / J3.6 / J3.7 / J3.10
   คำสั่งแยกกัน: 🔄 อัปเดต / ตรวจสอบ (นำไปใช้ในแบบ + คำนวณใหม่) · ✔ ปิด · ✖ ยกเลิก · ⚙️ ปรับอัตโนมัติ
   เปิดได้จาก: ดับเบิลคลิกสัญลักษณ์ 🔩 ที่จุดต่อในผัง 2D · ปุ่ม "🔩 รูปแบบ Bolt จุดต่อ…" · แถว Joint ในตาราง Ratio
   ใช้: SupportJoint.open(node), close(force), apply(), auto(), summary()
   ===================================================================== */
(function(){
'use strict';
const $=id=>document.getElementById(id);
const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const f2=x=>(+x).toFixed(2), f3=x=>(isFinite(x)?(+x).toFixed(3):'∞');
const SE=()=>window.SupportEngine, U=()=>window.SupportUI;
let pop=null, step=1, node='B', draft=null, applied=true, selBolt=-1, msg='';

function ctx(){
  const u=U(), l=u&&u._st&&u._st.last; if(!l||!l.an||!l.an.model.joints.length) return null;
  const j=l.an.model.joints.find(x=>x.node===node)||l.an.model.joints[0], m=l.an.model.members.find(x=>x.id===j.member);
  return {l,j,m,sec:m.sec,type:j.type};
}
const TYPE_TH=t=>t==='gusset'?'Gusset + Bolt รับเฉือน':'End Plate + Bolt รับโมเมนต์';
function pats(t){ return SE().JOINT_PATTERNS[t]||[]; }
function patName(t,k){ const p=pats(t).find(x=>x.k===k); return p?p.t:k; }

/* ---------- ร่างค่าเริ่มต้นจากค่าปัจจุบันในแบบ ---------- */
function initDraft(c){
  const b=c.l.cfg.bolt, g=U().readGeo&&U().readGeo();
  const base={d:b.d,grade:b.grade,tp:b.tp,pf:b.pf};
  if(g) return Object.assign({},g,base,{pts:g.pts.map(p=>p.slice())});
  if(c.type==='gusset') return regen(c,Object.assign(base,{pat:'std',nl:b.n,nc:1}));
  return regen(c,Object.assign(base,{pat:'std',nl:b.n>=8?4:(b.n>=6?3:2),nc:2,std0:b.n}));
}
/* สร้างพิกัดใหม่จากพารามิเตอร์รูปแบบ (ยกเว้น "กำหนดเอง" ที่คงพิกัดเดิม) */
function regen(c,d){
  if(d.pat==='C') return d;
  const sp=d.pat==='std'?(c.type==='gusset'?'L1':(d.nl>=4?'X8':d.nl===3?'F6':'X4')):d.pat;
  const g=SE().jointPattern(c.type,{pat:sp,d:d.d,nl:d.nl,nc:d.nc,s:d.s,g:d.g,e:d.e,es:d.es,pf:d.pf},c.sec);
  return Object.assign({},d,g,{pat:d.pat,d:d.d,grade:d.grade,tp:d.tp,pf:d.pf,std0:d.std0});
}
/* ตรวจร่างทุก Load Combination (ใช้ผลวิเคราะห์ล่าสุด — แรงในโครงไม่ขึ้นกับ Bolt) */
function checkOf(c,d){
  const cfg=Object.assign({},c.l.cfg,{bolt:Object.assign({},c.l.cfg.bolt,{d:d.d,grade:d.grade,tp:d.tp,pf:d.pf})});
  if(d.pat==='std'){ delete cfg.bolt.geo; cfg.bolt.n=c.type==='gusset'?d.nl*Math.max(1,d.nc):(d.std0||d.pts.length); }
  else { cfg.bolt.geo=geoOf(d); cfg.bolt.n=d.pts.length; }
  const r=U()._jointChecks(cfg,c.l.an); return (r.find(x=>x.node===c.j.node)||r[0]).chk;
}
function geoOf(d){ return {pat:d.pat,d:d.d,nl:d.nl,nc:d.nc,s:d.s,g:d.g,e:d.e,es:d.es,pf:d.pf,B:d.B,H:d.H,pts:d.pts.map(p=>[+(+p[0]).toFixed(2),+(+p[1]).toFixed(2)])}; }

/* ---------- รูปแผ่น + Bolt ---------- */
function drawGeo(c,d,o){
  o=o||{}; const W=o.w||360, Hh=o.h||300, pad=o.mini?8:46, chk=o.chk;
  const B=Math.max(1,d.B||1), H=Math.max(1,d.H||1), pts=d.pts||[], sc=Math.min((W-2*pad)/B,(Hh-2*pad)/H);
  const X=x=>W/2+x*sc, Y=y=>Hh/2-y*sc, db=SE().BOLT_DIA[d.d]||1.6, dh=SE().holeDia(db);
  const bad=new Set(); if(chk&&chk.geo){ const em=SE().BOLT_EMIN[d.d]||1.25*db;
    pts.forEach((p,i)=>{ if(Math.min(B/2-Math.abs(p[0]),H/2-Math.abs(p[1]))<em-1e-6) bad.add(i);
      pts.forEach((q,k)=>{ if(k!==i&&Math.hypot(p[0]-q[0],p[1]-q[1])<2.67*db-1e-6) bad.add(i); }); }); }
  let g=`<svg viewBox="0 0 ${W} ${Hh}" class="sj-svg${o.mini?' mini':''}" xmlns="http://www.w3.org/2000/svg">`;
  if(c.type==='endplate'){ const {dd,tf,bf}=SE().secDims(c.sec);
    g+=`<rect x="${X(-bf/2)}" y="${Y(dd/2)}" width="${bf*sc}" height="${tf*sc}" fill="#c9d3df" opacity=".85"/><rect x="${X(-bf/2)}" y="${Y(-dd/2+tf)}" width="${bf*sc}" height="${tf*sc}" fill="#c9d3df" opacity=".85"/>`;
    g+=`<rect x="${X(-0.3)}" y="${Y(dd/2-tf)}" width="${0.6*sc}" height="${(dd-2*tf)*sc}" fill="#c9d3df" opacity=".85"/>`;
  }
  g+=`<rect x="${X(-B/2)}" y="${Y(H/2)}" width="${B*sc}" height="${H*sc}" rx="2" fill="${o.mini?'#e9eef5':'#dfe7f1'}" stroke="#46586e" stroke-width="1.4" fill-opacity=".75"/>`;
  if(c.type==='gusset'&&!o.mini){ g+=`<line x1="${W-18}" y1="${Y(H/2)+6}" x2="${W-18}" y2="${Y(-H/2)-6}" stroke="#c0392b" stroke-width="2" marker-end="url(#sjAr)" marker-start="url(#sjAr)"/><text x="${W-24}" y="${Hh/2}" class="sj-t" text-anchor="end" fill="#c0392b">P<tspan font-size="9">u</tspan></text>`; }
  if(c.type==='endplate'&&!o.mini){ g+=`<text x="${X(B/2)+6}" y="${Y(H/2)+12}" class="sj-t" fill="#c0392b">ฝั่งดึง (M)</text>`; }
  pts.forEach((p,i)=>{ const on=i===selBolt, r=Math.max(o.mini?2.2:4,dh/2*sc);
    g+=`<circle class="sj-bolt" data-b="${i}" cx="${X(p[0])}" cy="${Y(p[1])}" r="${r}" fill="${bad.has(i)?'#ffd2d9':on?'#ff9ccd':'#fff'}" stroke="${bad.has(i)?'#c0392b':on?'#e0218a':'#0B2545'}" stroke-width="${on?2.4:1.6}"/>`;
    if(!o.mini){ g+=`<line x1="${X(p[0])-r*.7}" y1="${Y(p[1])}" x2="${X(p[0])+r*.7}" y2="${Y(p[1])}" stroke="#0B2545" stroke-width=".8"/><line x1="${X(p[0])}" y1="${Y(p[1])-r*.7}" x2="${X(p[0])}" y2="${Y(p[1])+r*.7}" stroke="#0B2545" stroke-width=".8"/><text x="${X(p[0])+r+2}" y="${Y(p[1])-r}" class="sj-n">${i+1}</text>`; }
  });
  if(!o.mini){
    // มิติแผ่น + ระยะขอบ/ระยะห่าง
    const yb=Y(-H/2)+18, xr=X(B/2)+10;
    g+=`<line x1="${X(-B/2)}" y1="${yb}" x2="${X(B/2)}" y2="${yb}" class="sj-dim"/><text x="${W/2}" y="${yb+13}" class="sj-t" text-anchor="middle">B = ${f2(B)} cm</text>`;
    g+=`<line x1="${xr}" y1="${Y(H/2)}" x2="${xr}" y2="${Y(-H/2)}" class="sj-dim"/><text x="${xr+4}" y="${Y(-H/2)-4}" class="sj-t">H = ${f2(H)}</text>`;
    if(pts.length){ const ys=[...new Set(pts.map(p=>+p[1].toFixed(2)))].sort((a,b)=>b-a), top=ys[0];
      g+=`<text x="${X(-B/2)-4}" y="${(Y(H/2)+Y(top))/2+4}" class="sj-t" text-anchor="end">e ${f2(H/2-top)}</text>`;
      if(ys.length>1) g+=`<text x="${X(-B/2)-4}" y="${(Y(ys[0])+Y(ys[1]))/2+4}" class="sj-t" text-anchor="end">s ${f2(ys[0]-ys[1])}</text>`;
      const xs=[...new Set(pts.map(p=>+p[0].toFixed(2)))].sort((a,b)=>a-b);
      if(xs.length>1) g+=`<text x="${(X(xs[0])+X(xs[1]))/2}" y="${Y(H/2)-6}" class="sj-t" text-anchor="middle">g ${f2(xs[1]-xs[0])}</text>`;
    }
    g+=`<defs><marker id="sjAr" markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto-start-reverse"><path d="M0,0 L8,4 L0,8 z" fill="#c0392b"/></marker></defs>`;
  }
  return g+'</svg>';
}

/* ---------- popup ---------- */
function build(){
  pop=document.createElement('div'); pop.id='sjPop'; pop.className='sj-pop'; pop.setAttribute('role','dialog'); pop.setAttribute('aria-label','รูปแบบ Bolt จุดต่อ');
  pop.innerHTML=`<div class="sj-box"><div class="sj-head"><b id="sjTitle">🔩 จุดต่อ</b>
      <span class="sj-steps"><button type="button" data-sj="s1" class="sj-st">① เลือกรูปแบบ</button><span>›</span><button type="button" data-sj="s2" class="sj-st">② ป้อน/แก้ค่าและพิกัด</button></span>
      <span class="sj-chip" id="sjChip">—</span><span class="ae-sp"></span><button type="button" class="sj-x" data-sj="cancel" title="ยกเลิก (ไม่บันทึกร่าง)">✕</button></div>
    <div class="ae-closebar" id="sjBar" hidden></div>
    <div class="sj-body" id="sjBody"></div>
    <div class="sj-foot"><button type="button" class="action-btn" data-sj="s1" id="sjBack" data-tip="กลับไปเลือกรูปแบบ|ขั้น ① เลือกการจัด Bolt ใหม่ — ค่าขนาด/เกรด/ความหนายังคงเดิม">◀ ① เลือกรูปแบบ</button>
      <button type="button" class="action-btn" data-sj="auto" data-tip="ปรับอัตโนมัติ|หาขนาด Bolt / ความหนา / จำนวนดอก / ระยะ ที่น้อยสุดซึ่งผ่านทุกข้อ (ร่าง) — กด 🔄 อัปเดต เพื่อนำไปใช้">⚙️ ปรับอัตโนมัติ</button>
      <span class="ae-sp"></span><span class="ae-upd" id="sjUpd">—</span>
      <button type="button" class="action-btn ae-updbtn" data-sj="upd" data-tip="อัปเดต / ตรวจสอบ|นำร่างไปใช้ในแบบ (ล็อก 🔒 ค่าจุดต่อ) แล้วคำนวณ Support ใหม่ทั้งหมด — popup ยังเปิดอยู่ แก้ต่อได้ (Ctrl+Enter)">🔄 อัปเดต / ตรวจสอบ</button>
      <button type="button" class="action-btn primary" data-sj="close" data-tip="ปิด|ถ้ายังไม่กดอัปเดต หรือยังไม่ผ่าน จะถามก่อน (Esc)">✔ ปิด</button>
      <button type="button" class="action-btn" data-sj="cancel" data-tip="ยกเลิก|ปิดโดยไม่นำร่างไปใช้">✖ ยกเลิก</button></div></div>`;
  ($('supportApp')||document.body).appendChild(pop);
  pop.addEventListener('click',onClick); pop.addEventListener('input',onInput); pop.addEventListener('change',onInput);
  pop.addEventListener('dblclick',e=>{ const p=e.target.closest('[data-pat]'); if(p){ choose(p.dataset.pat); go(2); } });
}
function onClick(e){
  if(e.target===pop){ return; }
  const p=e.target.closest('[data-pat]'); if(p){ choose(p.dataset.pat); go(2); return; }
  const bt=e.target.closest('.sj-bolt'); if(bt){ selBolt=+bt.dataset.b; paint(); const r=pop.querySelector(`tr[data-row="${selBolt}"] input`); if(r) r.focus(); return; }
  const tr=e.target.closest('tr[data-row]'); if(tr&&!e.target.closest('button')){ selBolt=+tr.dataset.row; paintFig(); pop.querySelectorAll('tr[data-row]').forEach(x=>x.classList.toggle('on',+x.dataset.row===selBolt)); }
  const b=e.target.closest('[data-sj]'); if(!b) return; const a=b.dataset.sj;
  if(a==='s1') go(1); else if(a==='s2') go(2);
  else if(a==='auto') auto();
  else if(a==='upd') apply();
  else if(a==='updclose'){ apply(); close(false); }
  else if(a==='autoclose'){ auto(); apply(); close(true); }
  else if(a==='close') close(false); else if(a==='force') close(true); else if(a==='cancel') close(true);
  else if(a==='back') $('sjBar').hidden=true;
  else if(a==='add'){ const P=draft.pts, l=P[P.length-1]||[0,0]; draft.pts.push([l[0],+(l[1]-(draft.s||5)).toFixed(2)]); toCustom(); selBolt=draft.pts.length-1; dirty(); paint(); }
  else if(a==='del'){ const i=+b.dataset.i; draft.pts.splice(i,1); toCustom(); selBolt=-1; dirty(); paint(); }
  else if(a==='fitpl'){ fitPlate(); dirty(); paint(); }
}
function toCustom(){ if(draft.pat!=='C'){ draft.pat='C'; msg='แก้พิกัดเอง → เปลี่ยนเป็นรูปแบบ "กำหนดพิกัดเอง" (ขนาดแผ่นคงเดิม)'; } }
function fitPlate(){ const c=ctx(); if(!c||!draft.pts.length) return; const db=SE().BOLT_DIA[draft.d], em=Math.max(SE().BOLT_EMIN[draft.d]||1.25*db,draft.e||0,draft.es||0);
  const xs=draft.pts.map(p=>p[0]), ys=draft.pts.map(p=>p[1]), cx=(Math.max(...xs)+Math.min(...xs))/2, cy=(Math.max(...ys)+Math.min(...ys))/2;
  if(c.type==='gusset'){ draft.pts=draft.pts.map(p=>[+(p[0]-cx).toFixed(2),+(p[1]-cy).toFixed(2)]); }
  const ax=Math.max(...draft.pts.map(p=>Math.abs(p[0]))), ay=Math.max(...draft.pts.map(p=>Math.abs(p[1])));
  draft.B=Math.ceil((2*(ax+em))*2-1e-9)/2; draft.H=Math.ceil((2*(ay+em))*2-1e-9)/2;
  if(c.type==='endplate'){ const s=SE().secDims(c.sec); draft.B=Math.max(draft.B,Math.ceil(s.bf*2)/2); draft.H=Math.max(draft.H,Math.ceil(s.dd*2)/2); }
  msg=`จัดแผ่นครอบ Bolt ทุกดอก ระยะขอบ ≥ ${f2(em)} cm → แผ่น ${f2(draft.B)} × ${f2(draft.H)} cm`; }
const NUMF=['nl','nc','s','g','e','es','pf','B','H'];
function onInput(e){
  const t=e.target; if(!t.dataset) return; const c=ctx(); if(!c) return;
  if(t.dataset.f){ const k=t.dataset.f; let v=t.value;
    if(NUMF.includes(k)||k==='tp') v=parseFloat(v); if(NUMF.includes(k)&&!(v>0)) return;
    draft[k]=v;
    if(['B','H'].includes(k)){ toCustom(); }
    else if(!['grade','tp'].includes(k)&&draft.pat!=='C') draft=regen(c,draft);
    dirty(); if(e.type==='change'||t.tagName==='SELECT') paint(); else { paintFig(); paintChk(); paintTable(true); }
    return; }
  if(t.dataset.x!==undefined||t.dataset.y!==undefined){ const i=+(t.dataset.x!==undefined?t.dataset.x:t.dataset.y), v=parseFloat(t.value); if(!isFinite(v)) return;
    draft.pts[i][t.dataset.x!==undefined?0:1]=v; toCustom(); selBolt=i; dirty(); paintFig(); paintChk(); paintHead(); }
}
function dirty(){ applied=false; const u=$('sjUpd'); if(u){ u.className='ae-upd dirty'; u.textContent='✎ ร่างยังไม่ได้นำไปใช้ — กด 🔄 อัปเดต / ตรวจสอบ'; } }
function choose(k){ const c=ctx(); if(!c) return; if(draft.pat===k&&k!=='C') return;
  const was=draft.pat; draft.pat=k;
  if(k==='C'){ if(!draft.pts.length) draft=regen(c,Object.assign(draft,{pat:c.type==='gusset'?'L1':'X4'})); draft.pat='C'; }
  else { if(k==='L1') draft.nc=1; if(k==='L2') draft.nc=2; if(k==='G'&&draft.nc<2) draft.nc=2; draft=regen(c,draft); }
  if(was!==k) dirty(); selBolt=-1; }
function go(s){ step=s; paint(); }

function fieldsHtml(c,d){
  const sel=(f,lab,opts,v,tip)=>`<div class="field"><label>${lab}</label><select data-f="${f}"${tip?` title="${esc(tip)}"`:''}>${opts.map(o=>{ const [k,t]=Array.isArray(o)?o:[o,o]; return `<option value="${esc(k)}"${String(k)===String(v)?' selected':''}>${esc(t)}</option>`; }).join('')}</select></div>`;
  const num=(f,lab,v,dis,step2)=>`<div class="field"><label>${lab}</label><input type="number" data-f="${f}" value="${v==null?'':+(+v).toFixed(2)}" step="${step2||0.5}" min="0"${dis?' disabled':''}></div>`;
  const std=d.pat==='std', cust=d.pat==='C', gus=c.type==='gusset';
  return `<div class="sj-fs">${sel('d','ขนาด Bolt',Object.keys(SE().BOLT_DIA),d.d)}${sel('grade','เกรด (AISC Table J3.2)',Object.keys(SE().BOLT_GRADES),d.grade)}
   ${sel('tp',gus?'หนา Gusset/ปีก t':'หนา End Plate t',SE().PLATE_T.map(t=>[t,(t*10).toFixed(0)+' มม.']),d.tp)}</div>
   ${std?`<div class="sj-fs">${gus?num('nl','จำนวน Bolt n',d.nl,false,1):sel('std0','จำนวน Bolt (2 แถวดึง/อัด)',[4,6,8],d.std0||4)}</div><p class="hint">แบบอย่างง่าย: ตรวจเฉือน/แบกทาน (และดึงสำหรับ End Plate) จากจำนวนดอก — ไม่ตรวจระยะขอบ/ระยะห่าง เลือกรูปแบบอื่นเพื่อกำหนดพิกัดจริง</p>`:
   `<div class="sj-fs">${gus?num('nl','จำนวนตามแรง (แถว)',d.nl,cust,1)+num('nc','จำนวนแนวขวาง',d.nc,cust||d.pat!=='G',1):''}
     ${num('s',gus?'ระยะห่างตามแรง s (cm)':'ระยะห่างแถว s (cm)',d.s,cust||!gus)}${num('g','ระยะห่างขวาง g (cm)',d.g,cust)}
     ${num('e','ระยะขอบปลาย e (cm)',d.e,cust)}${num('es','ระยะขอบข้าง e_s (cm)',d.es,cust)}${gus?'':num('pf','p_f Bolt → ปีก (cm)',d.pf,cust)}
     ${num('B','แผ่นกว้าง B (cm)',d.B,!cust)}${num('H',gus?'แผ่นยาว H (cm)':'แผ่นสูง H (cm)',d.H,!cust)}</div>
     <p class="hint">${cust?'โหมดกำหนดเอง: แก้พิกัด/ขนาดแผ่นได้ตรง ๆ — ปุ่ม 📐 จัดแผ่นครอบ Bolt จะขยายแผ่นให้ระยะขอบ ≥ e':'ค่าระยะคำนวณพิกัดให้อัตโนมัติ · แก้พิกัดในตาราง = เปลี่ยนเป็น "กำหนดพิกัดเอง"'} · e<sub>min</sub> (${esc(d.d)}) = ${f2(SE().BOLT_EMIN[d.d]||0)} cm · 2⅔d = ${f2(2.67*(SE().BOLT_DIA[d.d]||1.6))} cm</p>`}`;
}
function tableHtml(d){
  if(d.pat==='std') return '';
  return `<div class="sj-tblw"><table class="sp-table sj-tbl"><thead><tr><th>ดอก</th><th>X (cm)</th><th>Y (cm)</th><th></th></tr></thead><tbody>${d.pts.map((p,i)=>`<tr data-row="${i}" class="${i===selBolt?'on':''}"><td>${i+1}</td><td><input type="number" step="0.5" data-x="${i}" value="${+(+p[0]).toFixed(2)}"></td><td><input type="number" step="0.5" data-y="${i}" value="${+(+p[1]).toFixed(2)}"></td><td><button type="button" class="small-btn" data-sj="del" data-i="${i}" title="ลบดอกนี้">🗑</button></td></tr>`).join('')}</tbody></table></div>
   <div class="sj-tbar"><button type="button" class="small-btn" data-sj="add">➕ เพิ่ม Bolt</button><button type="button" class="small-btn" data-sj="fitpl" data-tip="จัดแผ่นครอบ Bolt|ขยาย/ย่อแผ่นให้ครอบ Bolt ทุกดอก ระยะขอบ ≥ e">📐 จัดแผ่นครอบ Bolt</button><span class="hint">พิกัดเทียบกึ่งกลางแผ่น · ${ctx()&&ctx().type==='gusset'?'Y = ตามแนวแรง':'Y + = ฝั่งดึง (ปีกบน)'}</span></div>`;
}
function chkHtml(ch){
  if(!ch) return '<p class="hint">ยังไม่มีผลคำนวณ</p>';
  const items=ch.items||ch.steps.filter(s=>/<b>[\d.]+<\/b>/.test(s.h)).map(s=>({t:s.t,ratio:+(s.h.match(/<b>([\d.]+)<\/b>/)||[0,0])[1],ok:s.ok}));
  return `<table class="sp-table sj-ck"><thead><tr><th>รายการตรวจ (AISC 360-22)</th><th>Ratio</th><th></th></tr></thead><tbody>${items.map(x=>`<tr class="${x.ok?'':'bad'}"><td style="text-align:left">${esc(x.t)}</td><td class="${x.ratio>1?'r-ng':x.ratio>0.9?'r-w':'r-ok'}">${f3(x.ratio)}</td><td>${x.ok?'✅':'❌'}</td></tr>`).join('')}</tbody></table>
   <p class="sj-gov ${ch.ok?'ok':'ng'}">${ch.ok?'✅ ผ่านทุกข้อ':'❌ ไม่ผ่าน'} · Ratio สูงสุด <b>${f3(ch.ratio)}</b> · กรณีวิกฤต ${esc(ch.combo||'')}</p>
   <details class="sj-det"><summary>📝 รายการคำนวณ (แทนค่าทีละขั้น)</summary>${ch.steps.map(s=>`<div class="sj-step ${s.ok?'':'ng'}"><b>${esc(s.t)}</b><div>${s.h}</div></div>`).join('')}</details>`;
}
function paintHead(){ const c=ctx(); if(!c) return; const ch=checkOf(c,draft);
  $('sjTitle').textContent=`🔩 จุดต่อที่ ${c.j.node} — ${TYPE_TH(c.type)} (Member ${c.j.member})`;
  const chip=$('sjChip'); chip.className='sj-chip '+(ch.ok?'ok':'ng'); chip.textContent=`${patName(c.type,draft.pat)} · ${draft.pat==='std'?(c.type==='gusset'?draft.nl:(draft.std0||4)):draft.pts.length}-${draft.d} · ร่าง Ratio ${f3(ch.ratio)} ${ch.ok?'✅':'❌'}`;
  pop.querySelectorAll('.sj-st').forEach(b=>b.classList.toggle('on',b.dataset.sj==='s'+step)); return ch; }
function paintFig(){ const c=ctx(), f=$('sjFig'); if(!c||!f) return; f.innerHTML=drawGeo(c,draft,{w:380,h:330,chk:checkOf(c,draft)}); }
function paintChk(){ const c=ctx(), k=$('sjChk'); if(!c||!k) return; k.innerHTML=chkHtml(checkOf(c,draft)); paintHead(); }
function paintTable(keep){ const t=$('sjTbl'); if(!t) return; if(keep&&t.contains(document.activeElement)) return; t.innerHTML=tableHtml(draft); }
function paint(){
  const c=ctx(), body=$('sjBody'); if(!c){ body.innerHTML='<p class="hint">กดคำนวณ Support ก่อน (ยังไม่มีจุดต่อ Bolt ในรูปแบบนี้)</p>'; return; }
  const ch=paintHead(); $('sjBack').hidden=step===1;
  if(step===1){
    body.innerHTML=`<p class="hint">ขั้น ① คลิกการ์ดเพื่อเลือกรูปแบบการจัด Bolt แล้วไปขั้น ② (ดับเบิลคลิก/คลิกการ์ด = ไปขั้นต่อไปทันที)</p><div class="sj-cards">${pats(c.type).map(p=>{
      const d=p.k===draft.pat?draft:(p.k==='std'?Object.assign({},draft,{pat:'std'}):regen(c,Object.assign({},draft,{pat:p.k==='C'?draft.pat==='C'?'C':(c.type==='gusset'?'L1':'X4'):p.k,nc:p.k==='L1'?1:p.k==='L2'?2:p.k==='G'?Math.max(2,draft.nc):draft.nc})));
      const cc=checkOf(c,d);
      return `<button type="button" class="sj-card${p.k===draft.pat?' on':''}" data-pat="${p.k}"><span class="sj-ct">${esc(p.t)}</span>${p.k==='std'?'<span class="sj-std">n × Bolt<br><small>ไม่ระบุพิกัด</small></span>':drawGeo(c,d,{w:130,h:110,mini:true})}<span class="sj-ch">${esc(p.h)}</span><span class="sj-cr ${cc.ok?'ok':'ng'}">${p.k==='std'?(c.type==='gusset'?d.nl:(d.std0||4)):d.pts.length}-${esc(d.d)} · Ratio ${f3(cc.ratio)} ${cc.ok?'✅':'❌'}</span></button>`; }).join('')}</div>`;
    return; }
  body.innerHTML=`<div class="sj-grid"><div class="sj-left"><h4>② ป้อน/แก้ค่า — ${esc(patName(c.type,draft.pat))}</h4>${fieldsHtml(c,draft)}<div id="sjTbl"></div>${msg?`<p class="sj-msg">ℹ️ ${esc(msg)}</p>`:''}</div>
    <div class="sj-mid"><div id="sjFig" class="sj-fig"></div><p class="hint">คลิก Bolt ในรูป = เลือกแถวในตาราง · ดอกสีแดง = ระยะขอบ/ระยะห่างไม่ผ่าน</p></div>
    <div class="sj-right"><h4>📊 ตรวจทันที (ร่าง)</h4><div id="sjChk"></div></div></div>`;
  msg=''; paintTable(); paintFig(); $('sjChk').innerHTML=chkHtml(ch);
}

/* ---------- ⚙️ ปรับอัตโนมัติ (ร่าง) ---------- */
function auto(){
  const c=ctx(); if(!c) return; const SEx=SE();
  if(draft.pat==='std'){ draft.pat=c.type==='gusset'?'L1':'X4'; draft=regen(c,draft); }
  const ds=Object.keys(SEx.BOLT_DIA), di=Math.max(0,ds.indexOf(draft.d)), ts=SEx.PLATE_T.filter(t=>t>=Math.min(draft.tp,c.type==='endplate'?1.2:0.6));
  const base=Object.assign({},draft,{pts:draft.pts.map(p=>p.slice())}); let best=null, tried=0;
  const cand=[];
  if(draft.pat==='C'){ cand.push(base); }
  else if(c.type==='gusset'){ for(let k=0;k<=4;k++) cand.push(Object.assign({},base,{nl:base.nl+k})); }
  else { const order=['X4','F6','X8'].filter(k=>k!==base.pat); cand.push(base); order.forEach(k=>cand.push(Object.assign({},base,{pat:k}))); }
  outer: for(const c0 of cand) for(const d of ds.slice(di)) for(const t of ts){ tried++;
    const db=SEx.BOLT_DIA[d], em=SEx.BOLT_EMIN[d]||1.25*db;
    let x=Object.assign({},c0,{d,tp:t,pts:c0.pts.map(p=>p.slice())});
    if(x.pat!=='C'){ x.s=Math.max(c0.s||0,Math.ceil(3*db*2-1e-9)/2); x.g=Math.max(c0.g||0,Math.ceil(3*db*2-1e-9)/2); x.e=Math.max(c0.e||0,Math.ceil(Math.max(em,1.5*db)*2-1e-9)/2); x.es=Math.max(c0.es||0,x.e); x=regen(c,x); }
    else { const keep=draft; draft=x; fitPlateKeep(c); x=draft; draft=keep; }
    if(checkOf(c,x).ok){ best=x; break outer; } }
  if(best){ draft=best; msg=`ปรับอัตโนมัติ: ${patName(c.type,draft.pat)} ${draft.pts.length}-${draft.d} หนา ${(draft.tp*10).toFixed(0)} มม. (ลอง ${tried} แบบ) — กด 🔄 อัปเดต / ตรวจสอบ เพื่อนำไปใช้`; dirty(); }
  else msg=`ปรับอัตโนมัติ: ลอง ${tried} แบบแล้วยังไม่ผ่าน — ลองเลือกรูปแบบที่มี Bolt มากขึ้นในขั้น ① หรือเพิ่มขนาด Member`;
  selBolt=-1; if(pop&&pop.classList.contains('open')){ if(step===1) step=2; paint(); }
  return !!best;
}
function fitPlateKeep(c){ // แบบกำหนดเอง: ขยายแผ่นเท่าที่ต้องให้ระยะขอบ ≥ e_min (ไม่ย่อ)
  const db=SE().BOLT_DIA[draft.d], em=SE().BOLT_EMIN[draft.d]||1.25*db;
  const ax=Math.max(...draft.pts.map(p=>Math.abs(p[0]))), ay=Math.max(...draft.pts.map(p=>Math.abs(p[1])));
  draft.B=Math.max(draft.B,Math.ceil(2*(ax+em)*2-1e-9)/2); draft.H=Math.max(draft.H,Math.ceil(2*(ay+em)*2-1e-9)/2); }

/* ---------- 🔄 อัปเดต / ตรวจสอบ: นำร่างไปใช้ในแบบ ---------- */
function apply(){
  const c=ctx(); if(!c) return; const u=U(), lock=u._st.lock;
  const setv=(id,v)=>{ const e=$(id); if(!e) return; if(u.ensureOpt) u.ensureOpt(id,v); e.value=String(v); };
  setv('sp_bd',draft.d); setv('sp_bg',draft.grade); setv('sp_btp',draft.tp); if(c.type==='endplate'&&$('sp_pf')) setv('sp_pf',draft.pf);
  const ge=$('sp_bgeo');
  if(draft.pat==='std'){ if(ge) ge.value=''; setv('sp_bn',c.type==='gusset'?draft.nl:(draft.std0||4)); }
  else { if(ge) ge.value=JSON.stringify(geoOf(draft)); setv('sp_bn',draft.pts.length); }
  ['sp_bd','sp_bn','sp_btp'].concat(c.type==='endplate'?['sp_pf']:[]).forEach(id=>{ lock[id]=true; });
  if(window.SupportConn&&SupportConn.paintLocks) SupportConn.paintLocks();
  try{ u.compute(); }catch(e){ console.error(e); }
  applied=true; const ch=lastActual(), uu=$('sjUpd');
  if(uu){ uu.className='ae-upd '+(ch&&ch.ok?'ok':'ng')+' flash'; uu.textContent=`🔄 ใช้ในแบบแล้ว ${new Date().toTimeString().slice(0,8)} · `+(ch?(ch.ok?'✅ ผ่าน':'❌ ไม่ผ่าน')+` · Ratio ${f3(ch.ratio)}`:'—'); setTimeout(()=>uu.classList.remove('flash'),900); }
  $('sjBar').hidden=true; summary();
  if(pop&&pop.classList.contains('open')){ const c2=ctx(); if(c2){ const keepSel=selBolt; draft=initDraft(c2); selBolt=keepSel; } paint(); }
}
function lastActual(){ const l=U()&&U()._st.last; if(!l||!l.jcs) return null; const j=l.jcs.find(x=>x.node===node)||l.jcs[0]; return j?j.chk:null; }

function open(n){
  const u=U(); if(!u) return; if(!u._st.last) try{ u.compute(); }catch(e){}
  node=n||'B'; const c=ctx(); if(!c){ alert('รูปแบบ Support นี้ไม่มีจุดต่อ Bolt (มีเฉพาะแบบ 1, 1ก, 2, 3 ที่มี Tie/ค้ำยัน หรือแบบเสา+แขน)'); return; }
  if(!pop) build(); draft=initDraft(c); applied=true; selBolt=-1; msg='';
  step=draft.pat==='std'?1:2; pop.classList.add('open'); document.documentElement.classList.add('ae-lock'); $('sjBar').hidden=true;
  const uu=$('sjUpd'); uu.className='ae-upd'; uu.textContent='ค่าปัจจุบันในแบบ';
  document.addEventListener('keydown',onKey,true); paint();
}
function close(force){
  if(!pop||!pop.classList.contains('open')) return;
  if(!force){
    if(!applied){ bar('✎ ร่างยังไม่ได้นำไปใช้ในแบบ',[['updclose','🔄 อัปเดตแล้วปิด','primary'],['force','ปิดโดยไม่บันทึก',''],['back','กลับไปแก้','']]); return; }
    const ch=lastActual(); if(ch&&!ch.ok){ bar(`⚠️ จุดต่อยังไม่ผ่าน (Ratio ${f3(ch.ratio)})`,[['autoclose','⚙️ ปรับอัตโนมัติแล้วปิด','primary'],['force','ปิดโดยไม่ปรับ',''],['back','กลับไปแก้','']]); return; }
  }
  pop.classList.remove('open'); if(!(window.SupportEditor&&SupportEditor.isOpen)) document.documentElement.classList.remove('ae-lock');
  document.removeEventListener('keydown',onKey,true); summary();
  if(window.SupportEditor&&SupportEditor.isOpen) SupportEditor.refresh();
}
function bar(t,btns){ const b=$('sjBar'); b.innerHTML=`<b>${esc(t)}</b> `+btns.map(([k,l,cl])=>`<button type="button" class="action-btn ${cl}" data-sj="${k}">${esc(l)}</button>`).join(''); b.hidden=false; }
function onKey(e){ if(!pop||!pop.classList.contains('open')) return;
  if(e.key==='Enter'&&(e.ctrlKey||e.metaKey)){ e.preventDefault(); e.stopPropagation(); apply(); return; }
  if(e.key==='Escape'){ e.preventDefault(); e.stopPropagation(); if(!$('sjBar').hidden){ $('sjBar').hidden=true; return; } close(false); } }

/* สรุปรูปแบบ Bolt ที่ใช้อยู่ ใต้ช่องจุดต่อในหน้าหลัก */
function summary(){ const s=$('sjSum'); if(!s) return; const u=U(); const g=u&&u.readGeo&&u.readGeo(), ch=lastActual(), c=ctx();
  s.className='sj-sum '+(ch?(ch.ok?'ok':'ng'):'');
  s.textContent=(g&&c?`${patName(c.type,g.pat)} · ${g.pts.length}-${g.d} · แผ่น ${f2(g.B)}×${f2(g.H)} cm`:'อย่างง่าย — นับจำนวน Bolt')+(ch?` · Ratio ${f3(ch.ratio)} ${ch.ok?'✅':'❌'}`:''); }

document.addEventListener('click',e=>{ const b=e.target.closest&&e.target.closest('[data-sj-open]'); if(b){ e.preventDefault(); open(b.dataset.sjOpen); } });
window.SupportJoint={open,close,apply,auto,summary,drawGeo,checkOf:()=>{ const c=ctx(); return c&&draft?checkOf(c,draft):null; },
  get draft(){ return draft; },set draft(v){ draft=v; },get applied(){ return applied; },get isOpen(){ return !!(pop&&pop.classList.contains('open')); },go,choose,paint};
})();
