/* ==========================================================================
   ANCHOR EXTENSION v2.0 — เพิ่มให้โมดูล Anchor (ACI 318-25 บทที่ 17)
   1) โหมด: ป้อนค่าเองและตรวจสอบ / ออกแบบ Anchor อัตโนมัติ
   2) มุมมอง 3D (หมุน/ซูม/เลื่อน) ของคอนกรีต แผ่นเหล็ก Anchor กรวยแตกหัก และแรง
   3) แท็บสลับ Anchor ↔ Support
   อาศัยฟังก์ชันเดิมของแอป: calculate, calculateAll, update, setView, renderDiagram, anchorColor, applySizePreset
   ========================================================================== */
(function(){
'use strict';
const $=id=>document.getElementById(id);

/* ---------------- app tabs ---------------- */
window.showAppTab=function(name){
  const a=$('anchorApp'), s=$('supportApp');
  if(a) a.style.display=name==='anchor'?'':'none';
  if(s) s.style.display=name==='support'?'':'none';
  document.querySelectorAll('.app-tab').forEach(b=>b.classList.toggle('active',b.dataset.tab===name));
  const tb=document.querySelector('.action-toolbar'); if(tb) tb.style.display=name==='anchor'?'':'none';
  if(name==='anchor' && viewer && currentView==='3d') setTimeout(()=>viewer.redraw(),30);
  try{ localStorage.setItem('anchorAppTab',name); }catch(e){}
};

/* ---------------- 3D view ---------------- */
let viewer=null;
function inject3D(){
  const bar=document.querySelector('.viewbar'); const svg=$('diagram'); if(!bar||!svg) return;
  const b=document.createElement('button'); b.className='viewbtn'; b.dataset.view='3d'; b.type='button'; b.textContent='🧊 3D';
  b.onclick=()=>setView('3d');
  const secY=bar.querySelector('[data-view="sectionY"]'); secY.after(b);
  const wrap=document.createElement('div'); wrap.id='a3dWrap'; wrap.style.display='none';
  wrap.innerHTML=`<canvas id="a3dCanvas"></canvas>
   <div class="a3d-bar">
     <span class="a3d-g">มุมมอง:
       <button type="button" class="dimbtn" data-v="plan" title="มองตั้งฉากหน้าคอนกรีต — แกน X-Y และทิศแรงตรงกับผัง 2D">📐 ตรงผัง 2D</button><button type="button" class="dimbtn" data-v="iso">ไอโซเมตริก</button><button type="button" class="dimbtn" data-v="top">ด้านบน</button><button type="button" class="dimbtn" data-v="front">ด้านหน้า</button><button type="button" class="dimbtn" data-v="side">ด้านข้าง</button></span>
     <span class="a3d-g">
       <button type="button" class="dimbtn active" data-t="xray"><span class="dot"></span>คอนกรีตโปร่งใส</button><button type="button" class="dimbtn active" data-t="cone"><span class="dot"></span>กรวยแตกหัก 1.5h<sub>ef</sub></button><button type="button" class="dimbtn active" data-t="dims"><span class="dot"></span>ระยะ</button><button type="button" class="dimbtn active" data-t="forces"><span class="dot"></span>แรง</button><button type="button" class="dimbtn" data-png="1">💾 บันทึกภาพ PNG</button></span>
     <span class="a3d-g">หน้าคอนกรีต: <button type="button" class="dimbtn a3d-mount" data-mount="wall">🧱 ตั้ง (ผนัง/เสา)</button><button type="button" class="dimbtn a3d-mount" data-mount="floor">⬛ นอน (พื้น/ฐาน)</button><button type="button" class="dimbtn a3d-mount" data-mount="ceil">⬜ ท้อง (ใต้พื้น/คาน)</button></span>
   </div>
   <div class="row3 a3d-plate">
     <div class="field"><label>แผ่นเหล็ก B ตามแกน X (cm) — ว่าง = อัตโนมัติ</label><input type="number" id="p3B" step="1" placeholder="อัตโนมัติ"></div>
     <div class="field"><label>แผ่นเหล็ก N ตามแกน Y (cm)</label><input type="number" id="p3N" step="1" placeholder="อัตโนมัติ"></div>
     <div class="field"><label>ความหนาแผ่น t (cm)</label><input type="number" id="p3T" step="0.1" placeholder="2.0"></div>
   </div>
   <p class="hint" id="a3dNote">แผ่นเหล็กในภาพ 3D ใช้แสดงผลเท่านั้น (ไม่มีผลต่อการคำนวณ ACI 17) — ว่างไว้ = ครอบ Anchor + ขอบ 5 cm</p>`;
  svg.after(wrap);
  viewer=Anchor3D.create($('a3dCanvas'));
  try{ const m=localStorage.getItem('anchor3dMount'); if(m&&!window.ANCHOR3D_MOUNT) window.ANCHOR3D_MOUNT=m; }catch(e){} paintMount();
  wrap.addEventListener('click',e=>{
    const v=e.target.closest('[data-v]'); if(v){ viewer.setView(v.dataset.v); return; }
    const mt=e.target.closest('[data-mount]'); if(mt){ setMount(mt.dataset.mount); return; }
    const t=e.target.closest('[data-t]'); if(t){ const on=viewer.toggle(t.dataset.t); t.classList.toggle('active',on); return; }
    if(e.target.closest('[data-png]')){ const a=document.createElement('a'); a.href=viewer.toDataURL(); a.download='Anchor3D.png'; a.click(); }
  });
  // clear member stub when user edits plate manually
  ['p3B','p3N'].forEach(id=>$(id).addEventListener('input',()=>{ window.ANCHOR3D_MEMBER=null; window.ANCHOR_PLATE_C=null; }));
  window.addEventListener('resize',()=>{ if(currentView==='3d') viewer.redraw(); });
}
/* v2.4: หน้าคอนกรีตตั้ง (wall) / นอน (floor) — ใช้แสดงภาพ 3D เท่านั้น */
function getMount(){ const m=window.ANCHOR3D_MOUNT; return m==='floor'||m==='ceil'?m:'wall'; }
function paintMount(){ document.querySelectorAll('[data-mount]').forEach(b=>b.classList.toggle('active',b.dataset.mount===getMount())); }
function setMount(m){ window.ANCHOR3D_MOUNT=m==='floor'||m==='ceil'?m:'wall'; paintMount(); try{ localStorage.setItem('anchor3dMount',window.ANCHOR3D_MOUNT); }catch(e){} if(typeof update==='function') update(); }
/* แผ่นเหล็ก (ใช้ร่วม 2D/3D) — พิกัดวัดจากศูนย์กลางคอนกรีต เหมือนพิกัด Anchor */
function plateGeom(res){
  const G=res.geom, pB=parseFloat(($('p3B')||{}).value), pN=parseFloat(($('p3N')||{}).value), pT=parseFloat(($('p3T')||{}).value);
  const cx=(G.xmin+G.xmax)/2, cy=(G.ymin+G.ymax)/2;
  const B=pB>0?pB:Math.max(10,G.extentX+10), N=pN>0?pN:Math.max(10,G.extentY+10);
  return {B,N,t:pT>0?pT:2.0,cx:pB>0?((window.ANCHOR_PLATE_C||{}).x||0):cx,cy:pN>0?((window.ANCHOR_PLATE_C||{}).y||0):cy};
}
function forceInfo(res){
  const I=res.inputs, b=res.geom.bolts, n=b.length||1;
  const f={N:I.Nua,V:I.Vua,dir:I.shearDir,cx:b.reduce((s,q)=>s+q.x,0)/n,cy:b.reduce((s,q)=>s+q.y,0)/n};
  const fm=(($('diagForceSel')||{}).value)||'govern';
  if(fm==='all' && typeof lastAll!=='undefined' && lastAll && lastAll.list){ const fs=(typeof forceSet!=='undefined')?forceSet:null; f.all=lastAll.list.map(x=>({dir:x.lc.shearDir,V:x.lc.Vua,name:x.lc.name})).filter((x,i)=>!fs||fs.includes(i)); }  /* v2.15.0 กรองตาม Load Case ที่ติ๊ก */
  return f;
}
function scene3D(res){
  const I=res.inputs, G=res.geom;
  return {panel:{W:I.panelW,H:I.panelH,ha:I.ha}, plate:plateGeom(res), member:window.ANCHOR3D_MEMBER||null, mount:getMount(),
    edges:{ca1L:G.ca1L,ca1R:G.ca1R,ca2T:G.ca2T,ca2B:G.ca2B,xmin:G.xmin,xmax:G.xmax,ymin:G.ymin,ymax:G.ymax},
    bolts:G.bolts, hef:I.hef, da:I.da, atype:I.atype, color:anchorColor(I.atype).main,
    forces:forceInfo(res), title:`${I.sizeKey} ${anchorColor(I.atype).label} · h_ef ${I.hef} cm · ${I.n} ดอก · ${I.lcName}`};
}
/* v2.4: วาดแผ่นเหล็ก + รูปตัดท่อนเหล็ก + ทิศเอวลงบนผังแปลน 2D (แกนเดียวกับภาพ 3D) */
function planSteel(res){
  const svg=$('diagram'); if(!svg||!res) return;
  const W=res.inputs.panelW, H=res.inputs.panelH, k=Math.min(380/W,380/H), X=x=>250+x*k, Y=y=>250-y*k;
  const pl=plateGeom(res), m=window.ANCHOR3D_MEMBER||null;
  let g=`<rect x="${X(pl.cx-pl.B/2)}" y="${Y(pl.cy+pl.N/2)}" width="${pl.B*k}" height="${pl.N*k}" fill="rgba(96,112,132,.16)" stroke="#46586e" stroke-width="1.4" stroke-dasharray="6,3"/>`;
  g+=`<text x="${X(pl.cx-pl.B/2)+3}" y="${Y(pl.cy-pl.N/2)-4}" font-size="9.5" fill="#3b4a5e">แผ่นเหล็ก ${pl.B}×${pl.N}</text>`;
  if(m && window.Anchor3D && Anchor3D.memberFootprint){
    const fp=Anchor3D.memberFootprint(m,pl.cx,pl.cy);
    if(fp.circle) g+=`<circle cx="${X(pl.cx)}" cy="${Y(pl.cy)}" r="${fp.circle.r*k}" fill="rgba(70,88,110,.45)" stroke="#2e3d50" stroke-width="1.2"/>`;
    fp.rects.forEach(r=>{ g+=`<polygon points="${r.map(p=>X(p[0])+','+Y(p[1])).join(' ')}" fill="rgba(70,88,110,.55)" stroke="#2e3d50" stroke-width="1"/>`; });
    if(fp.web){ const h=(fp.d/2+2), a=fp.web==='y'?[X(pl.cx),Y(pl.cy+h),X(pl.cx),Y(pl.cy-h)]:[X(pl.cx-h),Y(pl.cy),X(pl.cx+h),Y(pl.cy)];
      g+=`<line x1="${a[0]}" y1="${a[1]}" x2="${a[2]}" y2="${a[3]}" stroke="#7a4a00" stroke-width="1.2" stroke-dasharray="7,2,2,2"/>`; }
    g+=`<text x="${X(pl.cx+pl.B/2)+4}" y="${Y(pl.cy+pl.N/2)+10}" font-size="9.5" font-weight="700" fill="#46586e">${Anchor3D.memberLabel(m)}</text>`;
  }
  /* v2.8: ขนาดคอนกรีตรวม กว้าง W (X) × ยาว H (Y) แบบเดียวกับภาพ 3D */
  if(typeof showDims==='undefined'||showDims){
    const L=X(-W/2), R=X(W/2), T=Y(H/2), B=Y(-H/2), yd=T-50, xd=L-34, C='#5a6472';
    g+=`<g class="plan-tot"><line x1="${L}" y1="${yd}" x2="${R}" y2="${yd}" stroke="${C}" stroke-width="1.1" marker-start="url(#dimArrow)" marker-end="url(#dimArrow)"/>`
      +`<line x1="${L}" y1="${yd-6}" x2="${L}" y2="${T-4}" stroke="${C}" stroke-width=".8" stroke-dasharray="2,2"/><line x1="${R}" y1="${yd-6}" x2="${R}" y2="${T-4}" stroke="${C}" stroke-width=".8" stroke-dasharray="2,2"/>`
      +`<rect x="${L+(R-L)*0.22-44}" y="${yd-14}" width="88" height="13" fill="#fff" opacity=".92" rx="2"/><text x="${L+(R-L)*0.22}" y="${yd-4}" font-size="10" font-weight="700" fill="${C}" text-anchor="middle">กว้าง ${W} cm (X)</text>`
      +`<line x1="${xd}" y1="${T}" x2="${xd}" y2="${B}" stroke="${C}" stroke-width="1.1" marker-start="url(#dimArrow)" marker-end="url(#dimArrow)"/>`
      +`<line x1="${xd-6}" y1="${T}" x2="${L-4}" y2="${T}" stroke="${C}" stroke-width=".8" stroke-dasharray="2,2"/><line x1="${xd-6}" y1="${B}" x2="${L-4}" y2="${B}" stroke="${C}" stroke-width=".8" stroke-dasharray="2,2"/>`
      +`<text transform="translate(${xd-5},${T+(B-T)*0.25}) rotate(-90)" font-size="10" font-weight="700" fill="${C}" text-anchor="middle">ยาว ${H} cm (Y)</text></g>`;
  }
  const el=document.createElementNS('http://www.w3.org/2000/svg','g'); el.setAttribute('class','plan-steel'); el.innerHTML=g;
  const first=[...svg.children].find(c=>c.tagName.toLowerCase()==='circle'&&c.getAttribute('r')==='9');
  if(first) svg.insertBefore(el,first); else svg.appendChild(el);
}
const origRender=window.renderDiagram;
window.renderDiagram=function(res){
  const is3d=currentView==='3d', wrap=$('a3dWrap'), svg=$('diagram');
  if(wrap) wrap.style.display=is3d?'':'none'; if(svg) svg.style.display=is3d?'none':'';
  if(is3d && viewer){ lastResult=res; paintMount(); viewer.setScene(res?scene3D(res):null); return; }
  const r=origRender(res);
  if(res && currentView==='plan'){ try{ planSteel(res); }catch(e){ console.error(e); } }
  return r;
};

/* ---------------- mode bar + automatic anchor design ---------------- */
function injectMode(){
  const grid=document.querySelector('#anchorApp .grid'); if(!grid) return;
  const card=document.createElement('div'); card.className='card'; card.id='anchorModeCard';
  const sizes=Object.keys(ANCHOR_SIZES);
  card.innerHTML=`<h2>⚓ โหมดการออกแบบ Anchor</h2>
   <div class="sp-modebar">
     <button type="button" class="sp-mode active" data-amode="check">✍️ ป้อนค่าเองและตรวจสอบ (พร้อมภาพ 3D)</button>
     <button type="button" class="sp-mode" data-amode="design">🔧 ออกแบบ Anchor อัตโนมัติ</button>
     <button type="button" class="action-btn" style="margin-left:auto" onclick="setView('3d')">🧊 ดูภาพ 3D</button>
   </div>
   <div id="aDesignPanel" style="display:none">
     <div class="row3">
       <div class="field"><label>ขนาดเล็กสุดที่พิจารณา</label><select id="adMin">${sizes.map(s=>`<option ${s==='M10'?'selected':''}>${s}</option>`).join('')}</select></div>
       <div class="field"><label>ขนาดใหญ่สุดที่พิจารณา</label><select id="adMax">${sizes.map(s=>`<option ${s==='M24'?'selected':''}>${s}</option>`).join('')}</select></div>
       <div class="field"><label>ความละเอียด h<sub>ef</sub> (cm)</label><select id="adStep"><option>0.5</option><option selected>1</option><option>2</option></select></div>
     </div>
     <div class="row3"><div class="field"><label>h<sub>ef</sub> ต่ำสุดที่ยอมรับ (cm) — ตามเอกสารผลิตภัณฑ์/หน้างาน</label><input type="number" id="adHmin" value="6" step="0.5"></div></div>
     <p class="hint">โปรแกรมคงชนิด Anchor, เกรดเหล็ก, f'c, ผังตำแหน่ง และ Load Case ไว้ แล้วไล่ขนาดจากเล็กไปใหญ่ และ h<sub>ef</sub> จากตื้นไปลึก (ภายในขีดจำกัด: Adhesive 4d<sub>a</sub>–20d<sub>a</sub>, Post-installed h<sub>a</sub> ≥ 1.5h<sub>ef</sub> ตาม ACI 17.9.4, Cast-in h<sub>ef</sub> ≤ h<sub>a</sub> − 5 cm) จนผ่าน<b>ทุก Load Case</b> แล้วเติมค่าลงช่องให้</p>
     <button type="button" class="action-btn" id="adRun" style="background:#1a7f37">▶ เริ่มออกแบบ</button>
     <div id="adResult" class="sp-log" style="display:none;margin-top:10px"></div>
   </div>
   <details id="etabsImp" style="margin-top:10px"><summary style="cursor:pointer;font-weight:700;color:var(--navy)">📥 นำเข้าแรงจาก ETABS (Joint Reactions) → Load Case</summary>
     <p class="hint">ใน ETABS: Display ▸ Show Tables ▸ Analysis Results ▸ Joint Output ▸ Reactions ▸ <b>Joint Reactions</b> → เลือกแถว → Copy แล้ววางด้านล่าง (หัวตารางต้องมี Output Case, FX, FY, FZ · ใช้แกน Global) — แรงถอน N<sub>ua</sub> = −FZ (เมื่อ FZ &lt; 0), แรงเฉือน V<sub>ua</sub> = √(FX² + FY²) · โมเมนต์ที่ฐานไม่ถูกนำเข้า (ถ้ามี ให้ใช้แท็บ Support / Base Plate)</p>
     <div class="row3">
       <div class="field"><label>หน่วยแรงในตาราง</label><select id="etUnit"><option value="1000">tonf</option><option value="101.97">kN</option><option value="1">kgf</option><option value="453.59">kip</option></select></div>
       <div class="field"><label>เฉพาะ Joint/Label (ว่าง = ทั้งหมด)</label><input type="text" id="etJoint" placeholder="เช่น 12"></div>
       <div class="field"><label>&nbsp;</label><button type="button" class="action-btn" id="etRun">⬇ นำเข้า (สูงสุด 8 กรณีวิกฤต)</button></div>
     </div>
     <textarea id="etText" rows="5" style="width:100%;font-family:monospace;font-size:12px;border:1.5px solid var(--line);border-radius:6px;padding:6px" placeholder="Story	Joint Label	Unique Name	Output Case	Case Type	FX	FY	FZ	MX	MY	MZ"></textarea>
     <div id="etMsg" class="hint"></div>
   </details>`;
  grid.before(card);
  card.addEventListener('click',e=>{
    const m=e.target.closest('[data-amode]'); if(m){ card.querySelectorAll('[data-amode]').forEach(b=>b.classList.toggle('active',b===m)); $('aDesignPanel').style.display=m.dataset.amode==='design'?'':'none'; return; }
    if(e.target.closest('#adRun')){ if(window.AnchorLayout) AnchorLayout.autoDesign({show3d:true}); else autoDesignAnchor(); }
  });
  // ETABS import: delegated at document level (v2.2 moves the import box next to Load Cases)
  document.addEventListener('click',e=>{ if(e.target.closest('#etRun')) importEtabs(); });
}
function hefRange(atype,da,ha){
  let lo=Math.max(atype==='Adhesive'?4*da:0, parseFloat(($('adHmin')||{}).value)||6), hi;
  if(atype==='Adhesive') hi=Math.min(20*da, ha/1.5);
  else if(atype==='Mechanical') hi=ha/1.5;
  else hi=ha-5;
  return [lo,hi];
}
function autoDesignAnchor(){
  const sizes=Object.keys(ANCHOR_SIZES), i0=sizes.indexOf($('adMin').value), i1=sizes.indexOf($('adMax').value), step=parseFloat($('adStep').value)||1;
  const keep={size:$('anchorSize').value, hef:$('hef').value, abrg:$('abrgInput').value};
  const atype=$('anchorType').value, ha=parseFloat($('ha').value)||0;
  const tried=[]; let found=null;
  for(let i=Math.min(i0,i1);i<=Math.max(i0,i1) && !found;i++){
    const sz=sizes[i], da=ANCHOR_SIZES[sz].da; $('anchorSize').value=sz; applySizePreset();
    const [lo,hi]=hefRange(atype,da,ha); if(hi<lo){ tried.push(`${sz}: h<sub>a</sub> ไม่พอ (ต้อง h<sub>ef</sub> ≥ ${lo.toFixed(1)} cm)`); continue; }
    let best=null;
    for(let h=Math.ceil(lo/step)*step; h<=hi+1e-9; h+=step){
      $('hef').value=h.toFixed(1); const all=calculateAll(); if(!all) continue;
      const dcr=Math.max(...all.list.map(x=>x.dcr));
      if(all.allOk){ best={sz,h,dcr,gov:all.list[all.governIdx].lc.name}; break; }
      if(!best||dcr<best.dcr) best={sz,h,dcr,fail:true};
    }
    if(best&&!best.fail) found=best; else if(best) tried.push(`${sz}: DCR ต่ำสุด ${best.dcr.toFixed(3)} ที่ h<sub>ef</sub> ${best.h} cm — ไม่ผ่าน`);
  }
  const box=$('adResult'); box.style.display='';
  if(found){
    $('anchorSize').value=found.sz; applySizePreset(); $('hef').value=found.h.toFixed(1);
    box.innerHTML=`✅ <b>ผลออกแบบ: ${found.sz} h<sub>ef</sub> = ${found.h.toFixed(1)} cm</b> — DCR สูงสุด ${found.dcr.toFixed(3)} (กรณีวิกฤต ${found.gov}) ผ่านทุก Load Case${tried.length?'<br><span class="hint">ขนาดที่เล็กกว่าไม่ผ่าน: '+tried.join(' · ')+'</span>':''}<br><span class="hint">ค่าถูกเติมลงช่องแล้ว — สลับเป็นโหมด “ป้อนค่าเอง” เพื่อปรับต่อได้</span>`;
    box.className='sp-log ok';
  } else {
    $('anchorSize').value=keep.size; $('hef').value=keep.hef; $('abrgInput').value=keep.abrg;
    box.innerHTML=`❌ ไม่พบขนาดที่ผ่านในช่วงที่เลือก — ${tried.join(' · ')}<br>แนะนำ: เพิ่มจำนวน/ระยะห่าง Anchor, เพิ่มระยะขอบ, เพิ่มความหนาคอนกรีต หรือเปลี่ยนชนิด Anchor`;
    box.className='sp-log ng';
  }
  update(); setView('3d');
}

/* ---------------- ETABS joint reaction import ---------------- */
function parseEtabs(text){
  const lines=text.split(/\r?\n/).map(l=>l.trim()).filter(Boolean);
  const split=l=>l.includes('\t')?l.split('\t'):(l.includes(',')?l.split(','):l.split(/\s{2,}|\s+/));
  let hi=lines.findIndex(l=>/\bFX\b/i.test(l)&&/\bFZ\b/i.test(l)); if(hi<0) throw new Error('ไม่พบหัวตาราง FX / FY / FZ');
  const H=split(lines[hi]).map(h=>h.trim().toLowerCase());
  const col=(...names)=>H.findIndex(h=>names.some(n=>h===n||h.startsWith(n)));
  const cFX=col('fx'),cFY=col('fy'),cFZ=col('fz'),cCase=col('output case','outputcase','load case','case','combo'),cJ=col('joint label','label','joint','unique name');
  const rows=[];
  lines.slice(hi+1).forEach(l=>{ const c=split(l).map(x=>x.trim()); const fx=parseFloat(c[cFX]),fy=parseFloat(c[cFY]),fz=parseFloat(c[cFZ]);
    if(!isFinite(fx)||!isFinite(fy)||!isFinite(fz)) return; // unit rows / blanks
    rows.push({joint:cJ>=0?c[cJ]:'',kase:cCase>=0?c[cCase]:'Case'+(rows.length+1),fx,fy,fz}); });
  return rows;
}
function importEtabs(){
  const msg=$('etMsg');
  try{
    const f=parseFloat($('etUnit').value)||1, jf=$('etJoint').value.trim();
    let rows=parseEtabs($('etText').value); if(jf) rows=rows.filter(r=>String(r.joint)===jf);
    if(!rows.length) throw new Error('ไม่พบแถวข้อมูลที่ใช้ได้');
    const lcs=rows.map(r=>{ const N=Math.max(0,-r.fz*f), V=Math.hypot(r.fx,r.fy)*f;
      const dir=Math.abs(r.fx)>=Math.abs(r.fy)?(r.fx>=0?'right':'left'):(r.fy>=0?'up':'down');
      return {name:(r.joint?('J'+r.joint+' '):'')+r.kase, Nua:Math.round(N), Vua:Math.round(V), dir, eN:0, eV:0}; });
    // keep the 8 most critical (by uplift, then shear)
    lcs.sort((a,b)=>(b.Nua-a.Nua)||(b.Vua-a.Vua)); const pick=lcs.slice(0,8);
    const lb=document.querySelector('#lcTable tbody'); lb.innerHTML=''; pick.forEach(lc=>lb.appendChild(lcRow(lc))); if(typeof renumberLC==='function') renumberLC();
    update();
    msg.innerHTML=`✅ นำเข้า ${pick.length} จาก ${rows.length} แถว (หน่วย × ${f} → kg) — แรงถอนสูงสุด ${pick[0].Nua.toLocaleString()} kg`;
  }catch(e){ msg.innerHTML='❌ '+e.message; }
}
window.AnchorExt={viewer3D:()=>viewer,parseEtabs,importEtabs,autoDesignAnchor,scene3D,plateGeom,planSteel,getMount,setMount};

/* ---------------- init ---------------- */
function init(){
  inject3D(); injectMode();
  if(window.SupportUI) SupportUI.init();
  let tab='support'; try{ tab=localStorage.getItem('anchorAppTab')||'support'; }catch(e){}  /* v2.8: Support เป็นหน้าแรก */
  showAppTab(tab==='anchor'?'anchor':'support');
  update();
}
init();
})();
