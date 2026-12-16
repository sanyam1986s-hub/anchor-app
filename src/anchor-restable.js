/* v2.5.3: ตาราง Design input + ผลตรวจ ฝังในรูป — ผังแปลน 2D / รูปตัด X-X / Y-Y (วาดเป็น SVG ต่อท้ายใต้ภาพ) และภาพ 3D (วาดลงบน canvas)
   - เป็นส่วนหนึ่งของรูปจริง (พิมพ์ / บันทึกภาพติดไปด้วย) ไม่ใช่กล่องลอยแปะทับ
   - ตัวเลขอัปเดตอัตโนมัติทุกครั้งที่แก้ค่า (ผูกกับ renderDiagram)
   - เพิ่ม/ลดแถว: ปุ่ม "📋 ตารางในรูป" บนแถบมุมมอง หรือ ✕ ท้ายแถวในรูป · จำไว้ใน localStorage
   - ดับเบิลคลิกแถว (ทั้งในผัง 2D และภาพ 3D) → รายการคำนวณโดยละเอียดของ Load Case และหัวข้อสมการของโหมดนั้น */
(function(){
'use strict';
const $=id=>document.getElementById(id);
const f0=v=>v==null||!isFinite(v)?'N/A':Math.round(v).toLocaleString('en-US');
const f1=v=>v==null||!isFinite(v)?'—':(+v).toFixed(1).replace(/\.0$/,'');
const f3=v=>v==null||!isFinite(v)?'—':v.toFixed(3);
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
// key · ป้าย · label ในเครื่องคำนวณ · T/V · หัวข้อรายการคำนวณ
const MODES=[
  ['steelT','เหล็ก ดึง (Steel T)','Steel (T)','T','4.'],
  ['bond','ยึดเหนี่ยว (Bond T)','Bond (T)','T','5A.'],
  ['pull','ถอนตัว (Pullout T)','Pullout (T)','T','5B.'],
  ['breakT','กรวยคอนกรีต ดึง (Breakout T)','Breakout (T)','T','6.'],
  ['blow','ระเบิดด้านข้าง (Blowout T)','Side-Face Blowout (T)','T','7.'],
  ['steelV','เหล็ก เฉือน (Steel V)','Steel (V)','V','4.'],
  ['breakV','กรวยคอนกรีต เฉือน (Breakout V)','Breakout (V)','V','8.'],
  ['pry','ง้างคอนกรีต (Pryout V)','Pryout (V)','V','9.'],
];
const INPUTS=[['inAnchor','Input: Anchor · ขนาด · เกรดเหล็ก','0.'],['inConc','Input: คอนกรีต f′c · hef · ha · สภาพ','0.'],['inGeo','Input: แผง · จำนวน · ระยะขอบ','0.'],['inPhi','Input: φ ที่ใช้ (Table 17.5.3)','4.']];
const GROUPS=[...INPUTS.map(x=>[x[0],x[1]]),['sum','สรุป φNn · φVn · DCR'],['lc','ผลแต่ละ Load Case'],...MODES.map(m=>[m[0],m[1]])];
const DEF=GROUPS.map(g=>g[0]);
let rows=DEF.slice(), on=true, menu=false;
try{ const r=JSON.parse(localStorage.getItem('dualTblRows2')||'null'); if(Array.isArray(r)) rows=r.filter(k=>GROUPS.some(g=>g[0]===k)); const o=localStorage.getItem('dualTblOn'); if(o!==null) on=o!=='0'; }catch(e){}
function save(){ try{ localStorage.setItem('dualTblRows2',JSON.stringify(rows)); localStorage.setItem('dualTblOn',on?'1':'0'); }catch(e){} }
function getAll(){ try{ if(typeof lastAll!=='undefined'&&lastAll&&lastAll.list) return lastAll; }catch(e){} try{ return window.calculateAll(); }catch(e){ return null; } }

/* ---------- ข้อมูลแถว (ใช้ร่วมกัน 2D / 3D) ---------- */
function rowData(all){
  if(!all||!all.list) return [];
  const gi=all.governIdx, g=all.list[gi], R=g.res, I=R.inputs, s=R.steps, P=s.phi||{}, N=g.lc.Nua||0, V=g.lc.Vua||0, out=[];
  const v=id=>{ const e=$(id); return e?(e.selectedOptions&&e.selectedOptions[0]?e.selectedOptions[0].text:e.value):''; };
  const condTH=I.cond==='cracked'?'แตกร้าว':I.cond==='uncr_dry'?'ไม่แตกร้าว-แห้ง':'ไม่แตกร้าว-เปียก';
  const caMin=s.breakoutT&&R.geom?Math.min(...['ca1L','ca1R','ca2B','ca2T'].map(k=>R.geom[k]).filter(x=>x!=null)):null;
  const add=(key,cells,cls,go,lc,tip)=>{ if(rows.includes(key)) out.push({key,cells,cls:cls||'',go:go||key,lc:lc==null?gi:lc,tip:tip||''}); };
  add('inAnchor',[`${I.atype==='Castin'?'Cast-in':I.atype} ${I.sizeKey}`,`${(v('steelGrade')||'').replace(/\s*\(.*\)/,'')}`,`f_uta ${f0(I.futa)}`,'IN'],'in','inAnchor',gi,'Design input');
  add('inConc',[`f′c ${f0(I.fc)} ksc`,`hef ${f1(I.hef)} cm`,`ha ${f1(I.ha)}`,condTH],'in','inConc');
  add('inGeo',[`แผง ${f1(I.panelW)}×${f1(I.panelH)} cm`,`${I.n} ดอก`,caMin!=null&&isFinite(caMin)?`c_min ${f1(caMin)}`:'—','IN'],'in','inGeo');
  add('inPhi',[`φ เหล็ก ${P.duct?'เหนียว':'เปราะ'} ${(P.steelT||0).toFixed(2)}/${(P.steelV||0).toFixed(2)}`,`φ คอนกรีต ${(P.breakoutT||0).toFixed(2)}`,I.atype==='Castin'?'Cast-in':'Cat '+P.cat,'φ'],'in','inPhi');
  add('sum',[`สรุป · Governing ${g.lc.name}`,`φNn ${f0(R.phiNn)} · φVn ${f0(R.phiVn)}`,f3(g.dcr),all.allOk?'✓ OK':'✗ NG'],'sum '+(all.allOk?'ok':'ng'),'sum');
  if(rows.includes('lc')) all.list.forEach((L,i)=>out.push({key:'lc',cells:[`▶ ${L.lc.name}${i===gi?' (GOV)':''}`,`N ${f0(L.lc.Nua)} · V ${f0(L.lc.Vua)}`,f3(L.dcr),L.ok?'✓':'✗'],cls:(L.ok?'ok':'ng')+(i===gi?' gov':''),go:'lc',lc:i}));
  MODES.forEach(([k,t,lab,TV])=>{
    const m=(TV==='T'?R.tensionModes:R.shearModes).find(x=>x.label===lab), val=(!m||m.na||m.val==null||isNaN(m.val))?null:m.val;
    const dem=TV==='T'?N:V, rat=val?dem/val:null, gov=val!=null&&Math.abs(val-(TV==='T'?R.phiNn:R.phiVn))<1e-6;
    add(k,[t+(gov?' ◀ GOVERN':''),val==null?'N/A':f0(val),rat==null?'—':f3(rat),val==null?'—':rat>1?'✗':'✓'],(val==null?'na':rat>1?'ng':rat>0.9?'warn':'ok')+(gov?' gov':''),k);
  });
  return out;
}

/* ---------- 2D / รูปตัด: วาดตารางเป็น SVG ต่อใต้ภาพ ---------- */
const COL={ok:'#1a7f37',ng:'#b42318',warn:'#b26a00',na:'#98a2b3',in:'#0B2545'};
function drawSvg(){
  const svg=$('dualPlan'); if(!svg) return;
  const old=svg.querySelector('#dtSvg'); if(old) old.remove();
  const vb0=svg.dataset.vb0||(svg.__pzBase!=null?svg.__pzBase:svg.getAttribute('viewBox')); svg.dataset.vb0=vb0;
  const [x0,y0,W,H]=vb0.split(/[\s,]+/).map(Number);
  if(!on){ svg.setAttribute('viewBox',vb0); return; }
  const R=rowData(getAll()); if(!R.length){ svg.setAttribute('viewBox',vb0); return; }
  const rh=15, pad=8, tw=W-2*pad, top=y0+H+6, th=24+rh*(R.length+1)+18;
  const cx=[x0+pad+6, x0+pad+tw*0.50, x0+pad+tw*0.80, x0+pad+tw*0.92];
  let g=`<g id="dtSvg" class="dt-svg" font-family="Sarabun, Segoe UI, sans-serif">`+
    `<rect x="${x0+pad}" y="${top}" width="${tw}" height="${th}" rx="7" fill="#ffffff" stroke="#9fb3cc" stroke-width="1"/>`+
    `<rect x="${x0+pad}" y="${top}" width="${tw}" height="20" rx="7" fill="#0f2a52"/><rect x="${x0+pad}" y="${top+12}" width="${tw}" height="8" fill="#0f2a52"/>`+
    `<text x="${cx[0]}" y="${top+14}" font-size="11" font-weight="700" fill="#fff">📋 Design input + ผลตรวจ ACI 318-25 (อัปเดตอัตโนมัติ)</text>`;
  let y=top+20;
  g+=`<rect x="${x0+pad}" y="${y}" width="${tw}" height="${rh}" fill="#e8eef6"/>`+
    ['รายการ','ค่า / φRn (kg)','Ratio','ผล'].map((t,i)=>`<text x="${cx[i]+(i===1||i===2?(i===1?tw*0.27:tw*0.10):0)}" y="${y+11}" font-size="10" font-weight="700" fill="#0f2a52" text-anchor="${i===1||i===2?'end':'start'}">${t}</text>`).join('');
  y+=rh;
  R.forEach((r,i)=>{
    const c=r.cls.split(' ')[0], col=COL[c]||'#13284a', gov=/gov/.test(r.cls), bg=gov?'#eef7ff':c==='in'?'#f6f8fb':c==='ng'?'#fdf0f0':(i%2?'#fbfcfe':'#ffffff');
    g+=`<g class="dt-row ${esc(r.cls)}" data-go="${esc(r.go)}" data-lc="${r.lc}" data-key="${esc(r.key)}" style="cursor:zoom-in"><title>ดับเบิลคลิก → รายการคำนวณ</title>`+
      `<rect x="${x0+pad}" y="${y}" width="${tw}" height="${rh}" fill="${bg}"/>`+
      `<text x="${cx[0]}" y="${y+11}" font-size="10" fill="${c==='in'?'#0B2545':'#13284a'}" font-weight="${gov||c==='in'?700:400}">${esc(r.cells[0])}</text>`+
      `<text x="${cx[1]+tw*0.27}" y="${y+11}" font-size="10" fill="#13284a" text-anchor="end">${esc(r.cells[1])}</text>`+
      `<text x="${cx[2]+tw*0.10}" y="${y+11}" font-size="10" fill="${c==='warn'?COL.warn:c==='ng'?COL.ng:'#13284a'}" font-weight="${c==='warn'||c==='ng'?700:400}" text-anchor="end">${esc(r.cells[2])}</text>`+
      `<text x="${cx[3]}" y="${y+11}" font-size="10" fill="${col}" font-weight="700">${esc(r.cells[3])}</text>`+
      `<text class="dt-x" data-dtdel="${esc(r.key)}" x="${x0+pad+tw-8}" y="${y+11}" font-size="10" fill="#c0262d" text-anchor="end" style="cursor:pointer"><title>ลบแถวนี้ออกจากตาราง</title>✕</text></g>`;
    y+=rh;
  });
  g+=`<text x="${cx[0]}" y="${y+12}" font-size="9" fill="#5b6b80">ดับเบิลคลิกแถว → รายการคำนวณ · ✕ ลบแถว · เพิ่มแถวที่ปุ่ม 📋 ตารางในรูป · Ratio โหมด = แรงของ Load Case วิกฤต / φRn</text></g>`;
  svg.insertAdjacentHTML('beforeend',g);
  svg.setAttribute('viewBox',`${x0} ${y0} ${W} ${H+6+th+4}`);
}

/* ---------- 3D: วาดตารางลงบน canvas ---------- */
function drawCanvas(ctx,w,h){
  if(!on) return [];
  const R=rowData(getAll()); if(!R.length) return [];
  const fs=w<480?9.5:11, rh=fs+6, tw=Math.min(w*0.56,fs*36), x=w-tw-8, top=8, hdr=rh+2, H=hdr+rh*R.length+4;
  ctx.save(); ctx.globalAlpha=1;
  ctx.fillStyle='rgba(255,255,255,0.95)'; ctx.strokeStyle='#9fb3cc'; ctx.lineWidth=1;
  rr(ctx,x,top,tw,H,6); ctx.fill(); ctx.stroke();
  ctx.fillStyle='#0f2a52'; rr(ctx,x,top,tw,hdr,6); ctx.fill();
  ctx.font=`bold ${fs}px Sarabun, Segoe UI, sans-serif`; ctx.fillStyle='#fff'; ctx.textBaseline='middle';
  ctx.fillText('📋 Design input + ผลตรวจ',x+6,top+hdr/2);
  const c1=x+tw*0.70, c2=x+tw*0.88, hits=[];
  R.forEach((r,i)=>{
    const y=top+hdr+i*rh, c=r.cls.split(' ')[0], gov=/gov/.test(r.cls);
    ctx.fillStyle=gov?'#eef7ff':c==='in'?'#f6f8fb':c==='ng'?'#fdf0f0':(i%2?'#fbfcfe':'#fff'); ctx.fillRect(x+1,y,tw-2,rh);
    ctx.font=`${gov||c==='in'?'bold ':''}${fs}px Sarabun, Segoe UI, sans-serif`; ctx.fillStyle='#13284a'; ctx.textAlign='left';
    ctx.fillText(clip(ctx,r.cells[0],tw*0.44),x+6,y+rh/2);
    ctx.font=`${fs}px Sarabun, Segoe UI, sans-serif`; ctx.textAlign='right';
    ctx.fillText(clip(ctx,r.cells[1],tw*0.30),c1,y+rh/2);
    ctx.fillStyle=c==='ng'?COL.ng:c==='warn'?COL.warn:'#13284a'; ctx.fillText(r.cells[2],c2,y+rh/2);
    ctx.textAlign='left'; ctx.font=`bold ${fs}px Sarabun, Segoe UI, sans-serif`; ctx.fillStyle=COL[c]||'#13284a'; ctx.fillText(clip(ctx,r.cells[3],tw*0.11),c2+5,y+rh/2);
    hits.push({x,y,w:tw,h:rh,go:r.go,lc:r.lc,key:r.key});
  });
  ctx.restore(); return hits;
}
function rr(c,x,y,w,h,r){ c.beginPath(); c.moveTo(x+r,y); c.arcTo(x+w,y,x+w,y+h,r); c.arcTo(x+w,y+h,x,y+h,r); c.arcTo(x,y+h,x,y,r); c.arcTo(x,y,x+w,y,r); c.closePath(); }
function clip(c,t,mw){ t=String(t); if(!c.measureText||c.measureText(t).width<=mw) return t; while(t.length>2&&c.measureText(t+'…').width>mw) t=t.slice(0,-1); return t+'…'; }

/* ---------- ไปยังรายการคำนวณ ---------- */
function goCalc(key,lc){
  const C=window.AppConsole; try{ if(C&&C.state&&C.state.view==='step'&&C.setStep) C.setStep('anchor',3,true); }catch(e){}
  const sel=$('detailLCSelect');
  if(sel&&lc!=null&&[...sel.options].some(o=>o.value===String(lc))){ sel.value=String(lc); if(typeof window.onDetailSelect==='function') window.onDetailSelect(); }
  const m=MODES.find(x=>x[0]===key), inp=INPUTS.find(x=>x[0]===key), pre=m?m[4]:inp?inp[2]:'10.';
  const det=[...document.querySelectorAll('#detailSteps details')].find(d=>{ const s=d.querySelector('summary'); return s&&s.textContent.trim().startsWith(pre); });
  const tgt=det||$('detailCard'); if(!tgt) return null;
  if(det){ det.open=true; det.classList.add('dt-flash'); setTimeout(()=>det.classList.remove('dt-flash'),1800); }
  try{ tgt.scrollIntoView({behavior:'smooth',block:'start'}); }catch(e){ try{ tgt.scrollIntoView(); }catch(_){} }
  return det?det.querySelector('summary').textContent.trim():'detailCard';
}

/* ---------- ปุ่มเลือกแถว (บนแถบมุมมอง ไม่ทับรูป) ---------- */
function menuHtml(){
  return `<button type="button" class="viewbtn dt-menubtn${on?' active':''}" data-dt="toggle" title="แสดง/ซ่อน ตารางในรูป">📋 ตารางในรูป ${on?'✓':''}</button>`+
    `<button type="button" class="viewbtn" data-dt="menu" title="เพิ่ม / ลด แถวในตาราง">☰ แถว ${menu?'▲':'▼'}</button>`+
    (menu?`<div class="dt-menu">${GROUPS.map(([k,t])=>`<label><input type="checkbox" data-dtrow="${k}" ${rows.includes(k)?'checked':''}> ${t}</label>`).join('')}`+
    `<div class="dt-mbar"><button type="button" class="viewbtn" data-dt="all">ทั้งหมด</button><button type="button" class="viewbtn" data-dt="ng">Input + GOVERN/ไม่ผ่าน</button><button type="button" class="viewbtn" data-dt="def">ค่าเริ่มต้น</button></div></div>`:'');
}
function refresh(){
  const m=$('dtMenu'); if(m) m.innerHTML=menuHtml();
  drawSvg();
  const v=window.AnchorLayout&&AnchorLayout.dualViewer&&AnchorLayout.dualViewer(); if(v&&v.redraw) v.redraw();
}
function act(a){
  if(a==='menu') menu=!menu;
  else if(a==='toggle') on=!on;
  else if(a==='all') rows=DEF.slice();
  else if(a==='def') rows=DEF.slice();
  else if(a==='ng'){ const all=getAll(); rows=INPUTS.map(x=>x[0]).concat('sum'); if(all){ const R=all.list[all.governIdx].res; if(!all.allOk) rows.push('lc');
      MODES.forEach(([k,,lab,TV])=>{ const m=(TV==='T'?R.tensionModes:R.shearModes).find(x=>x.label===lab); if(m&&!m.na&&m.val!=null&&(Math.abs(m.val-(TV==='T'?R.phiNn:R.phiVn))<1e-6||(TV==='T'?all.list[all.governIdx].lc.Nua:all.list[all.governIdx].lc.Vua)>m.val)) rows.push(k); }); } }
  save(); refresh();
}
function inject(){
  const bar=document.querySelector('#dualCard .dual-bar'), svg=$('dualPlan'); if(!bar||!svg) return false;
  if(!$('dtMenu')){
    const m=document.createElement('span'); m.id='dtMenu'; m.className='dt-menuwrap'; bar.appendChild(m);
    m.addEventListener('click',e=>{ const b=e.target.closest('[data-dt]'); if(b){ e.stopPropagation(); act(b.dataset.dt); } });
    m.addEventListener('change',e=>{ const c=e.target.closest('[data-dtrow]'); if(!c) return; const k=c.dataset.dtrow; rows=GROUPS.map(x=>x[0]).filter(x=>x===k?c.checked:rows.includes(x)); save(); refresh(); });
    svg.addEventListener('click',e=>{ const x=e.target.closest&&e.target.closest('[data-dtdel]'); if(x){ e.stopPropagation(); rows=rows.filter(k=>k!==x.getAttribute('data-dtdel')); save(); refresh(); } },true);
    svg.addEventListener('dblclick',e=>{ const r=e.target.closest&&e.target.closest('.dt-row'); if(!r) return; e.preventDefault(); e.stopPropagation(); goCalc(r.getAttribute('data-go'),+r.getAttribute('data-lc')); },true);
    m.innerHTML=menuHtml();
  }
  const v=window.AnchorLayout&&AnchorLayout.dualViewer&&AnchorLayout.dualViewer();
  if(v&&!v.__dt){ v.__dt=1; v.overlay=drawCanvas; v.onOverlayDbl=hit=>goCalc(hit.go,hit.lc); }
  return true;
}
const prev=window.renderDiagram;
window.renderDiagram=function(res){
  const r=prev.apply(this,arguments);
  const pl=$('dualPlan'); if(pl&&!pl.querySelector('#dtSvg')) delete pl.dataset.vb0;   // ภาพถูกคัดลอกใหม่ → ใช้ viewBox ของภาพใหม่
  try{ if(inject()){ drawSvg(); const v=AnchorLayout.dualViewer(); if(v&&v.redraw&&on) v.redraw(); } }catch(e){ console.error(e); }
  return r;
};
let tries=0; (function boot(){ if(inject()){ refresh(); return; } if(++tries<40) setTimeout(boot,100); })();
window.AnchorResTable={refresh,goCalc,rowData:()=>rowData(getAll()),setRows:r=>{ rows=r.slice(); save(); refresh(); },setOn:v=>{ on=!!v; save(); refresh(); },get rows(){ return rows.slice(); },get on(){ return on; },MODES,GROUPS};
})();
