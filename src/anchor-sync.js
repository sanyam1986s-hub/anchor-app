/* =====================================================================
   v2.9.1 เชื่อมค่าสองทาง Anchor ⇄ Support
   - ⇄ ส่งค่ากลับ Support: แผ่นเหล็ก B · N · t · จำนวน Anchor (ต่อแถว) · f'c · h_a ที่แก้ในหน้า Anchor
       → ช่องแผ่นยึดของ Support (🔒 ล็อกค่า) → คำนวณ Model ใหม่ → รูป 2D/3D ของ Support อัปเดตทันที
   - 🔄 ดึงแรง / ซิงก์อัตโนมัติ: Support คำนวณใหม่เมื่อไร (แก้แรง ชนิด หน้าตัด แผ่น) แรงทุก Load Combination
       ที่จุดยึดถูกส่งไปแทนตาราง Load Case หน้า Anchor ทันที (ทุกจุดที่รับมา) — คงผัง Bolt/ขนาด/hef ที่แก้ใน Anchor
       ถ้าแรงในหน้า Anchor ถูกแก้เอง จะไม่ทับ (แจ้งเตือน + ให้กด 🔄 ดึงแรง)
   อาศัย: SupportSend.state.sent (ลิงก์ที่รับมา), SupportUI (_st.last.pcs, lcRows, compute, AUTO_F), AnchorPoints
   ===================================================================== */
(function(){
'use strict';
const $=id=>document.getElementById(id);
const f0=v=>isFinite(v)?Math.round(v).toLocaleString('en-US'):'–';
const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const LS={get:(k,d)=>{ try{ const v=localStorage.getItem(k); return v==null?d:v; }catch(e){ return d; } },set:(k,v)=>{ try{ localStorage.setItem(k,v); }catch(e){} }};
const S={auto:LS.get('asyAuto','1')!=='0', pushed:{}, edited:false, last:null, pulls:0, t:0};

function link(){ const SS=window.SupportSend; return (SS&&SS.state&&SS.state.sent)||null; }
function sup(){ const U=window.SupportUI; return U&&U._st&&U._st.last; }
function multi(){ const AP=window.AnchorPoints; return AP&&AP.state&&AP.state.list.length>1?AP:null; }
/* แผ่นที่เชื่อมอยู่: หลายจุด = ทุกจุดใน AnchorPoints · จุดเดียว = จุดที่ส่งมา */
function plates(){ const L=sup(), ln=link(); if(!L||!ln||!L.pcs||!L.pcs.length) return [];
  const AP=multi(); if(AP) return AP.state.list.map((_,k)=>k).filter(k=>k<L.pcs.length);
  return [Math.min(ln.i|0,L.pcs.length-1)]; }
const prefix=p=>p.merged?'sp_m':(p.idx>0?'sp_q':'sp_p');
/* ค่าของจุด k ในหน้า Anchor (จุดที่แสดงอยู่ = ช่องจริง · จุดอื่น = snapshot ของ AnchorPoints) */
function snapOf(k){ const AP=multi(), A=window.AnchorPoints;
  if(AP&&k!==AP.state.active) return AP.state.list[k].s;
  return A&&A.snap?A.snap():null; }
function anVals(k){ const s=snapOf(k); const v=id=>s&&s.v&&id in s.v?s.v[id]:(($(id)||{}).value);
  const nb=s?s.bolts.length:document.querySelectorAll('#coordTable tbody tr').length;
  const ty=$('anchorType'), tv=v('anchorType'), opt=ty?[...ty.options].find(o=>o.value===tv):null;
  return {B:+v('p3B'),N:+v('p3N'),tp:+v('p3T'),nb,fc:+v('fc'),ha:+v('ha'),size:v('anchorSize'),hef:+v('hef'),type:opt?opt.textContent.trim():(tv||'')}; }

/* ---------- ⇄ Anchor → Support ---------- */
/* v2.9.11 รอยต่อคอนกรีตที่ออกแบบเสร็จในหน้า Anchor → ส่งครบทุกค่าไป Support
   แผ่น B·N·t · จำนวน + พิกัด Anchor ทุกดอก (ผัง ระยะขอบแผ่น ed/ed2 ระยะห่าง) · ขนาด · ชนิด · h_ef · f'c
   · ขนาดคอนกรีต W × H × h_a + ตำแหน่งแผ่นในคอนกรีต (→ จุดยึดของ Support) · ผลตรวจ ACI 17 (DCR · โหมดวิบัติ · Load Case วิกฤต)
   Support เก็บเป็น “แบบรอยต่อ” ต่อจุด (ช่อง sp_anc → บันทึก Model ได้) แล้วใช้ค่าเดียวกันในรูป 2D/3D · แบบก่อสร้าง/Mark · รายการคำนวณ */
const r2=v=>Math.round(v*100)/100;
/* แผ่นเหล็กของจุด k ในพิกัดหน้า Anchor (สูตรเดียวกับ plateGeom ของ anchor-ext) */
function geomOf(k){ const s=snapOf(k)||{v:{},bolts:[]}, v=s.v||{}, bs=(s.bolts||[]).map(b=>[+b[0]||0,+b[1]||0]);
  const xs=bs.map(b=>b[0]), ys=bs.map(b=>b[1]), x0=Math.min(...xs), x1=Math.max(...xs), y0=Math.min(...ys), y1=Math.max(...ys);
  const pB=parseFloat(v.p3B), pN=parseFloat(v.p3N), pT=parseFloat(v.p3T), pc=s.plateC||{};
  return {bs,B:pB>0?pB:Math.max(10,(x1-x0)+10),N:pN>0?pN:Math.max(10,(y1-y0)+10),tp:pT>0?pT:2.0,
    cx:pB>0?(+pc.x||0):(x0+x1)/2,cy:pN>0?(+pc.y||0):(y0+y1)/2,W:parseFloat(v.panelW),H:parseFloat(v.panelH),ha:parseFloat(v.ha),s}; }
function sumOf(k){ const AP=multi(), A=window.AnchorPoints;
  if(AP&&k!==AP.state.active) return AP.state.list[k].sum||null;
  return A&&A.curSum?A.curSum():null; }
/* แบบรอยต่อ 1 จุด → ค่าในพิกัดแผ่นของ Support (b ตามแนว B, n ตามแนว N) */
function record(k,p){
  const g=geomOf(k), a=anVals(k), wall=(p?p.face:'wall')==='wall';
  const B=wall?g.B:g.N, N=wall?g.N:g.B;
  const bn=g.bs.map(([x,y])=>wall?[r2(x-g.cx),r2(y-g.cy)]:[r2(y-g.cy),r2(x-g.cx)]);
  const ns=[...new Set(bn.map(q=>q[1]))].sort((x,y)=>x-y), bb=[...new Set(bn.map(q=>q[0]))].sort((x,y)=>x-y);
  const even=bb.length<3||bb.slice(1).every((x,i)=>Math.abs((x-bb[i])-(bb[1]-bb[0]))<0.05);
  const grid=ns.length===2&&Math.abs(ns[0]+ns[1])<0.05&&bb.length*2===bn.length&&Math.abs(bb[0]+bb[bb.length-1])<0.05&&even;
  const mn=Math.max(...bn.map(q=>Math.abs(q[1]))), mb=Math.max(...bn.map(q=>Math.abs(q[0])));
  const S=sumOf(k);
  return {v:1,at:Date.now(),label:p?p.label:'',face:wall?'wall':'floor',B:r2(B),N:r2(N),tp:r2(g.tp),n:bn.length,nRow:grid?bb.length:Math.max(1,Math.ceil(bn.length/2)),grid,
    ed:r2(N/2-mn),ed2:r2(B/2-mb),sb:bb.length>1?r2(bb[1]-bb[0]):0,sn:ns.length>1?r2(ns[ns.length-1]-ns[0]):0,bn,
    size:a.size,type:a.type,tk:(g.s.v||{}).anchorType||'',hef:a.hef,fc:a.fc,ha:g.ha,W:g.W,H:g.H,cx:r2(g.cx),cy:r2(g.cy),
    res:S?{ok:!!S.ok,dcr:S.dcr,lc:S.lc,rN:S.rN,rV:S.rV,rS:S.rS,tm:S.tm,vm:S.vm,phiNn:S.phiNn,phiVn:S.phiVn,Nua:S.Nua,Vua:S.Vua,nLC:S.nLC}:null,
    fk:key(curRows(k))}; }
/* ขนาดคอนกรีตของหน้า Anchor → ค่าจุดยึด (Mount) ของ Support ตามชนิดเดิม + ax = ขนาดจริงที่ใช้ตรวจ ACI 17 */
function mountFrom(m,rc,face){ const o=Object.assign({},m), wall=face==='wall', X=wall?rc.B:rc.N, Y=wall?rc.N:rc.B, f=v=>+(+v).toFixed(1);
  if(!(rc.W>0&&rc.H>0&&rc.ha>0)) return o; const t=o.type||'rcWall', top=o.pos==='top';
  if(t==='stBeam'||t==='stCol') return o;                          // จุดยึดเหล็ก: ไม่มีคอนกรีต
  if(t==='rcWall'){ o.t=f(rc.ha); o.c=f(Math.max(0,Math.min((rc.W-X)/2,(rc.H-Y)/2))); }
  else if(t==='rcBeam'&&!top){ o.b=f(rc.ha); o.h=f(rc.H); o.yt=f(rc.H/2-(wall?rc.cy:0)); }
  else if(t==='rcCol'&&!top){ o.h=f(rc.ha); o.b=f(rc.W); }
  else if(t==='rcBeam'){ o.h=f(rc.ha); o.b=f(rc.W); }
  else { o.b=f(rc.W); o.h=f(rc.H); }
  o.ax={W:f(rc.W),H:f(rc.H),ha:f(rc.ha),cx:rc.cx,cy:rc.cy};   // ตำแหน่งศูนย์แผ่นในคอนกรีต (พิกัดหน้า Anchor)
  return o; }
const recKey=p=>p.merged?'M':String(p.idx|0);
function toSupport(opt){
  opt=opt||{}; const L=sup(), U=window.SupportUI;
  if(!U||!L||!L.pcs||!L.pcs.length){ flash('ยังไม่มี Model ใน Support — ไปหน้า Support เลือกรูปแบบแล้วคำนวณ (หรือกด 🚀 ส่งค่าไปออกแบบ Anchor) ก่อน','warn'); pick(null,'ยังไม่มี Model ใน Support — เปิดหน้า Support เลือกรูปแบบและคำนวณก่อน จึงส่งรอยต่อกลับได้'); return null; }
  /* ยังไม่เคยรับค่าจาก Support → เลือกจุดยึดปลายทาง (1 จุด = ส่งเลย) */
  if(!link()){ const SS=window.SupportSend; let k=opt.k;
    if(k==null&&L.pcs.length===1) k=0;
    if(k==null){ pick(L.pcs); return null; }
    k=Math.min(Math.max(0,k|0),L.pcs.length-1);
    if(SS&&SS.state) SS.state.sent={i:k,view:'one',label:L.pcs[k].label,tpl:L.cfg.tpl,at:Date.now()}; }
  const ks=plates(); if(!ks.length){ flash('ยังไม่ได้รับค่าจาก Support','warn'); return null; }
  const AP=multi(); if(AP&&window.AppConsole&&AppConsole.state&&AppConsole.state.dirty&&AppConsole.state.dirty.size&&AppConsole.run) AppConsole.run();
  const st=U._st, ch=[], AF=U.AUTO_F||[], tpl=L.cfg.tpl;
  const set=(id,val,lab)=>{ const e=$(id); if(!e||!(val>0)||!isFinite(val)) return; const old=parseFloat(e.value);
    if(!(Math.abs(old-val)<1e-9)) ch.push({id,lab,old:isFinite(old)?old:'–',val}); e.value=String(+val.toFixed(3)); if(AF.includes(id)) st.lock[id]=true; };
  const done=[], recs={}, ms=(U.mountsOf?U.mountsOf(tpl):[]).slice();
  ks.forEach(k=>{ const p=L.pcs[k], a=anVals(k), pre=prefix(p), rc=record(k,p), lb=p.label;
    set(pre+'B',rc.B,lb+' B'); set(pre+'N',rc.N,lb+' N'); set(pre+'tp',rc.tp,lb+' t');
    set(pre+'n',rc.nRow,lb+' Anchor/แถว');
    if(pre!=='sp_q'&&rc.grid){ set('sp_ped',rc.ed,'ed'); if(rc.nRow>1) set('sp_ped2',rc.ed2,'ed2'); }
    if(!p.sb){ const i=p.merged?0:(p.idx|0), m0=Object.assign({},p.mnt||{},ms[i]||{}); delete m0.ax; const m1=mountFrom(m0,rc,p.face);
      if(m1.ax){ ms[i]=Object.assign({},m1); if(i===0&&m1.type==='rcWall'){ set('sp_ha',m1.t,'h_a'); set('sp_cedge',m1.c,'ขอบคอนกรีต'); } }
      /* v2.9.12 f'c ของแบบรอยต่อ → เก็บเป็น f'c ของจุดยึดนี้ (ไม่ทับค่าตั้งต้นของจุดอื่น) */
      const fcA=+a.fc; if(fcA>0){ const old=+(((ms[i]||m0)||{}).fc)||+L.cfg.fc; ms[i]=Object.assign({},ms[i]||m0,{fc:fcA}); if(Math.abs(old-fcA)>1e-9) ch.push({id:'sp_fc',lab:lb+" f'c",old,val:fcA}); } }
    /* v2.9.11 เก็บข้อมูลออกแบบหน้า Anchor ทั้งชุด (snapshot) ไว้กับแบบรอยต่อ → รายการคำนวณ/แบบขยายทีละเบอร์สร้างสมการ ACI 17 เต็มได้ทุกจุด */
    try{ rc.s=JSON.parse(JSON.stringify(snapOf(k)||null)); }catch(e){ rc.s=null; }
    recs[recKey(p)]=rc;
    done.push({label:lb,B:a.B,N:a.N,tp:a.tp,nb:a.nb,size:a.size,hef:a.hef,type:a.type,dcr:rc.res?rc.res.dcr:NaN,ok:rc.res?rc.res.ok:null,grid:rc.grid}); });
  if(U.setMounts) U.setMounts(tpl,ms.map((m,i)=>m||Object.assign({},(L.an.model.plates[i]||{}).mnt||{})));
  const a0=anVals(AP?AP.state.active:ks[0]);   // v2.9.12 f'c ส่งเป็นรายจุด (ms[i].fc) แทนการทับค่าตั้งต้น sp_fc
  if(U.setAncRec) Object.keys(recs).forEach(k=>U.setAncRec(k,recs[k],tpl));
  S.last={at:Date.now(),ch,done,anc:a0};
  if(window.SupportConn&&SupportConn.paintLocks) try{ SupportConn.paintLocks(); }catch(e){}
  S.pushed={}; S.edited=false;               // แรงชุดใหม่จาก Model ใหม่ → ดึงเข้าหน้า Anchor ได้เลย
  try{ U.compute(); }catch(e){ console.error(e); }
  pull(true,{quiet:true});
  if(!opt.stay&&typeof window.showAppTab==='function'){ window.showAppTab('support');
    const c=$('spSvg'), card=c&&c.closest('.card'); if(card){ card.classList.remove('asy-flash'); void card.offsetWidth; card.classList.add('asy-flash');
      if(card.scrollIntoView) try{ card.scrollIntoView({behavior:'smooth',block:'start'}); }catch(e){} } }
  paint(); return S.last;
}
/* ---------- 💾 บันทึกแบบรอยต่อ (คลังในเครื่อง) ---------- */
const LIB='anchorConnLib';
function lib(){ try{ const a=JSON.parse(localStorage.getItem(LIB)||'[]'); return Array.isArray(a)?a:[]; }catch(e){ return []; } }
function libSet(a){ try{ localStorage.setItem(LIB,JSON.stringify(a.slice(0,30))); return true; }catch(e){ return false; } }
function save(){
  const AP=multi(), A=window.AnchorPoints, L=sup(), ks=AP?AP.state.list.map((_,k)=>k):[AP?AP.state.active:0];
  if(AP&&A&&A.state.list[A.state.active]) try{ A.state.list[A.state.active].s=A.snap(); }catch(e){}
  const pcs=(L&&L.pcs)||[], ln=link();
  const items=ks.map(k=>{ const p=pcs[AP?k:(ln?Math.min(ln.i|0,pcs.length-1):0)]||{label:(AP&&AP.state.list[k].name)||'จุดยึด',face:window.ANCHOR3D_MOUNT==='floor'||window.ANCHOR3D_MOUNT==='ceil'?window.ANCHOR3D_MOUNT:'wall'};
    const rc=record(k,p); return {name:(AP&&AP.state.list[k].name)||rc.label||'จุดยึด',rec:rc,s:snapOf(k)}; });
  const nm=((($('projName')||{}).value||'').trim()||'รอยต่อคอนกรีต')+' · '+new Date().toLocaleString('th-TH',{dateStyle:'short',timeStyle:'short'});
  const e={id:'c'+Date.now(),name:nm,at:Date.now(),items};
  const ok=libSet([e].concat(lib()));
  S.saved={at:e.at,n:items.length,ok};
  msg(ok?`💾 บันทึกแบบรอยต่อแล้ว ${items.length} จุด — ${items.map(x=>`${esc(x.name)}: ${x.rec.n}-${esc(x.rec.size)} h<sub>ef</sub> ${x.rec.hef} cm · DCR ${x.rec.res?x.rec.res.dcr.toFixed(3):'–'}`).join(' · ')} (เปิดดูได้ที่ 📂 รอยต่อที่บันทึก)`:'⚠ บันทึกไม่ได้ (พื้นที่เก็บในเบราว์เซอร์เต็ม/ถูกปิด)',ok?'ok':'warn');
  paint(); return e;
}
function libOpen(id){ const e=lib().find(x=>x.id===id); if(!e||!e.items[0]) return false; const A=window.AnchorPoints;
  if(A&&A.state.list.length>1) A.clear();
  if(A&&A.restore){ A.restore(e.items[0].s); if(typeof update==='function') try{ update(); }catch(x){} }
  const AE=window.AnchorEditor; if(AE&&document.querySelector('#aeFull.open')&&AE.refresh) try{ AE.refresh(); }catch(x){}
  msg(`📂 เปิดแบบรอยต่อ “${esc(e.items[0].name)}” จาก ${esc(e.name)} แล้ว`,'ok'); closePop(); return true; }
function libDel(id){ libSet(lib().filter(x=>x.id!==id)); libPop(); }
/* ---------- popup: เลือกจุดปลายทาง / คลังรอยต่อ ---------- */
function popEl(){ let p=$('asyPop'); if(p) return p; p=document.createElement('div'); p.id='asyPop'; p.className='asy-pop'; p.setAttribute('role','dialog'); p.setAttribute('aria-modal','true'); p.hidden=true;
  document.body.appendChild(p);
  p.addEventListener('click',e=>{ if(e.target===p){ closePop(); return; } const t=e.target.closest('[data-asp]'); if(!t) return; const v=t.dataset.asp;
    if(v==='x') closePop(); else if(v==='to'){ closePop(); toSupport({k:+t.dataset.k}); } else if(v==='open') libOpen(t.dataset.id); else if(v==='del') libDel(t.dataset.id); else if(v==='sup'){ closePop(); if(typeof window.showAppTab==='function') window.showAppTab('support'); } });
  document.addEventListener('keydown',e=>{ if(e.key==='Escape'&&!p.hidden) closePop(); });
  return p; }
function closePop(){ const p=$('asyPop'); if(p) p.hidden=true; }
function pick(pcs,why){ const p=popEl();
  p.innerHTML=`<div class="asy-box"><b>📤 ส่งรอยต่อคอนกรีตไป Support</b>`+(pcs?`<p class="hint">หน้า Anchor ยังไม่ได้รับค่าจาก Support — เลือกจุดยึดใน Support ที่จะรับแบบรอยต่อนี้ (แผ่น · Anchor · h<sub>ef</sub> · คอนกรีต · ผลตรวจ)</p><div class="asy-pick">${pcs.map((q,k)=>`<button type="button" class="action-btn" data-asp="to" data-k="${k}">📍 ${esc(q.label)}</button>`).join('')}</div>`
    :`<p class="hint">${why||''}</p><div class="asy-pick"><button type="button" class="action-btn primary" data-asp="sup">🏗️ ไปหน้า Support</button></div>`)+`<div class="asy-ft"><button type="button" class="action-btn" data-asp="x">ปิด</button></div></div>`;
  p.hidden=false; }
function libPop(){ const p=popEl(), a=lib();
  p.innerHTML=`<div class="asy-box"><b>📂 แบบรอยต่อคอนกรีตที่บันทึก (${a.length})</b>`+(a.length?`<table class="sp-table asy-lt"><thead><tr><th>บันทึกเมื่อ</th><th>จุด · Anchor · h<sub>ef</sub> · คอนกรีต</th><th>DCR</th><th></th></tr></thead><tbody>${a.map(e=>`<tr><td>${esc(e.name)}</td><td>${e.items.map(x=>`${esc(x.name)}: ${x.rec.n}-${esc(x.rec.size)} · ${x.rec.hef} cm · ${x.rec.W}×${x.rec.H}×${x.rec.ha}`).join('<br>')}</td><td>${e.items.map(x=>x.rec.res?(x.rec.res.ok?'✔ ':'✘ ')+x.rec.res.dcr.toFixed(3):'–').join('<br>')}</td><td><button type="button" class="small-btn" data-asp="open" data-id="${e.id}">เปิด</button> <button type="button" class="small-btn" data-asp="del" data-id="${e.id}">ลบ</button></td></tr>`).join('')}</tbody></table>`:'<p class="hint">ยังไม่มีแบบที่บันทึก — กด 💾 บันทึกรอยต่อ หลังออกแบบเสร็จ</p>')+`<div class="asy-ft"><button type="button" class="action-btn" data-asp="x">ปิด</button></div></div>`;
  p.hidden=false; }
/* ข้อความสถานะในหน้า Anchor (ข้างปุ่ม) */
function msg(h,tone){ S.msg={h,tone,at:Date.now()}; document.querySelectorAll('.asy-amsg').forEach(m=>{ m.innerHTML=h; m.className='asy-amsg '+(tone||''); }); }
/* สถานะแรง: แรงในตาราง Load Case หน้า Anchor ตรงกับ Model Support ล่าสุดหรือไม่ */
function forceState(){ const U=window.SupportUI, ks=plates(); if(!U||!U.lcRows||!ks.length) return null; let diff=0;
  ks.forEach(k=>{ try{ if(key(U.lcRows(k))!==key(curRows(k))) diff++; }catch(e){} }); return {n:ks.length,diff}; }

/* ---------- 🔄 Support → Anchor (แรง) ---------- */
const key=r=>JSON.stringify((r||[]).map(x=>[String(x.name),+x.Nua,+x.Vua,String(x.dir||''),+(+x.eN||0).toFixed(2)]));
function curRows(k){ const s=snapOf(k); return s?s.lcs:[]; }
function writeRows(rows){ const lb=document.querySelector('#lcTable tbody'); if(!lb||typeof lcRow!=='function') return;
  lb.innerHTML=''; rows.forEach(r=>lb.appendChild(lcRow(r))); if(typeof renumberLC==='function') renumberLC(); }
function pull(force,o){
  o=o||{}; const U=window.SupportUI, ks=plates(); if(!U||!U.lcRows||!ks.length){ if(force&&!o.quiet) flash('ยังไม่ได้รับค่าจาก Support','warn'); return 0; }
  const want={}; let skip=0;
  ks.forEach(k=>{ const rows=U.lcRows(k), nk=key(rows), ck=key(curRows(k));
    if(nk===ck){ S.pushed[k]=nk; return; }
    if(!force&&S.pushed[k]&&ck!==S.pushed[k]){ skip++; return; }   // ผู้ใช้แก้แรงในหน้า Anchor เอง → ไม่ทับ
    want[k]=rows; });
  S.edited=skip>0; const n=Object.keys(want).length;
  if(n){ const AP=multi();
    if(AP) AP.computeAll((pt,k)=>{ if(want[k]) writeRows(want[k]); });
    else { writeRows(want[ks[0]]); if(typeof update==='function') try{ update(); }catch(e){} }
    Object.keys(want).forEach(k=>{ S.pushed[k]=key(want[k]); }); S.pulls++;
    const AE=window.AnchorEditor; if(AE&&document.querySelector('#aeFull.open')&&AE.refresh) try{ AE.refresh(); }catch(e){} }
  if(!o.quiet&&(n||force)) flash(n?`🔄 แรงล่าสุดจาก Support → ตาราง Load Case หน้า Anchor (${n} จุด)`:'แรงในหน้า Anchor ตรงกับ Support แล้ว','ok');
  paint(); return n;
}
/* เรียกหลัง Support คำนวณใหม่ทุกครั้ง (hook ใน support-send) */
function auto(){ if(!S.auto||!link()){ try{ paint(); }catch(e){} return; }   /* v2.9.11 ปิดซิงก์ → อัปเดตชิปเตือน 'แรงใน Support เปลี่ยน' */ clearTimeout(S.t); S.t=setTimeout(()=>{ if(S.auto) pull(false,{quiet:true}); },60); }  /* v2.9.5 ตรวจซ้ำตอนถึงเวลา — ปิดซิงก์ระหว่างรอต้องไม่ส่งแรง */
/* เมื่อเพิ่งรับค่าจาก Support (🚀) → จำแรงชุดที่ส่งมาเป็นค่าตั้งต้น */
function linked(){ S.pushed={}; S.edited=false; const U=window.SupportUI; plates().forEach(k=>{ S.pushed[k]=key(curRows(k)); }); void U; paint(); }
function setAuto(on){ S.auto=!!on; if(!S.auto) clearTimeout(S.t); LS.set('asyAuto',S.auto?'1':'0'); if(S.auto) auto(); paint(); }

/* ---------- สถานะบนหน้าจอ ---------- */
function flash(msg,tone){ const b=bar(); if(!b) return; const m=b.querySelector('.asy-msg'); if(m){ m.innerHTML=msg; m.className='asy-msg '+(tone||''); } }
function bar(){ let b=$('asyBar'); if(b) return b; const mb=$('spMdlBar'); if(!mb) return null;
  b=document.createElement('div'); b.id='asyBar'; b.className='asy-bar'; b.hidden=true;
  b.innerHTML=`<b>⇄ เชื่อมกับ Anchor</b><span class="asy-msg"></span><label class="asy-auto" data-tip="ซิงก์แรงอัตโนมัติ|Support คำนวณใหม่เมื่อไร ส่งแรงทุก Load Combination ไปหน้า Anchor ทันที"><input type="checkbox" id="asyAuto"> ซิงก์แรงอัตโนมัติ</label><button type="button" class="action-btn" data-asy="pull">🔄 ส่งแรงไป Anchor</button><button type="button" class="action-btn primary" data-asy="go">⚓ ไปหน้า Anchor</button>`;
  mb.after(b);
  b.addEventListener('click',e=>{ const t=e.target.closest('[data-asy]'); if(!t) return;
    if(t.dataset.asy==='pull') pull(true); else if(t.dataset.asy==='go'&&typeof window.showAppTab==='function'){ window.showAppTab('anchor'); const d=$('dualCard'); if(d&&d.scrollIntoView) try{ d.scrollIntoView({behavior:'smooth',block:'start'}); }catch(e){} } });
  b.addEventListener('change',e=>{ if(e.target.id==='asyAuto') setAuto(e.target.checked); });
  return b; }
function paint(){
  const ln=link(), b=bar();
  if(b){ b.hidden=!ln; const a=$('asyAuto'); if(a) a.checked=S.auto;
    const m=b.querySelector('.asy-msg'); if(m&&ln&&!m.dataset.keep){
      const L=S.last; m.className='asy-msg';
      m.innerHTML=L?`รับค่าจาก Anchor ${new Date(L.at).toLocaleTimeString('th-TH',{hour:'2-digit',minute:'2-digit'})}: ${L.done.map(d=>`${esc(d.label)} แผ่น ${d.B}×${d.N}×${f0(d.tp*10)} มม. · ${d.nb} ดอก ${esc(d.size)} h<sub>ef</sub> ${d.hef} cm`).join(' · ')}${L.ch.length?` · เปลี่ยน ${L.ch.length} ค่า (${L.ch.map(c=>esc(c.lab)+' '+c.old+'→'+c.val).join(', ')})`:' · ค่าเท่าเดิม'}`
        :`ส่งไปหน้า Anchor แล้ว: ${esc(ln.label)}${S.edited?' · ⚠ แรงในหน้า Anchor ถูกแก้เอง (ไม่ทับอัตโนมัติ)':''}`; } }
  const on=!!ln;
  /* v2.9.11 ปุ่ม 📤 ส่งรอยต่อใช้ได้ตลอด (ยังไม่เชื่อม → เปิดหน้าต่างเลือกจุด Support) · ปุ่ม 🔄 ดึงแรงต้องเชื่อมก่อน */
  document.querySelectorAll('#aeCmds [data-ae="pull"],#ssBack [data-ssb="pull"],#rbBar [data-rb="an-pull"]').forEach(x=>{ x.disabled=!on; x.classList.toggle('asy-off',!on); });
  const hasSup=!!(window.SupportUI&&window.SupportUI.compute);
  document.querySelectorAll('#aeCmds [data-ae="sync"],#ssBack [data-ssb="sync"],#rbBar [data-rb="an-send"]').forEach(x=>{ x.disabled=!hasSup; x.classList.toggle('asy-off',!hasSup); });
  /* ชิปสถานะแรง: แรงในหน้า Anchor ตรงกับ Model Support ล่าสุดหรือไม่ */
  const fs=on?forceState():null, chip=!fs?'':fs.diff?`<span class="asy-fs bad" data-tip="แรงใน Support เปลี่ยน|มีการแก้ใน Mode Support หลังดึงแรงครั้งล่าสุด ${fs.diff}/${fs.n} จุด — กด 🔄 ดึงแรงจาก Support หรือเปิดซิงก์อัตโนมัติ">⚠ แรงใน Support เปลี่ยน ${fs.diff}/${fs.n} จุด — กด 🔄 ดึงแรง</span>`
    :`<span class="asy-fs ok">✓ แรงตรงกับ Support (${fs.n} จุด)</span>`;
  document.querySelectorAll('.asy-fsw').forEach(w=>{ w.innerHTML=chip; });
  document.querySelectorAll('.asy-amsg').forEach(m=>{ if(S.msg&&!m.innerHTML){ m.innerHTML=S.msg.h; m.className='asy-amsg '+(S.msg.tone||''); } });
  const bl=$('ssBackL'); if(bl&&ln&&S.edited&&!/⚠/.test(bl.innerHTML)) bl.innerHTML+=' · ⚠ แรงถูกแก้เอง กด 🔄 ดึงแรง';
}
function init(){ bar(); paint();
  const sat=window.showAppTab; if(typeof sat==='function'&&!sat._asy){ const fn=function(){ const r=sat.apply(this,arguments); try{ paint(); }catch(e){} return r; }; Object.keys(sat).forEach(k=>{ fn[k]=sat[k]; }); fn._asy=1; window.showAppTab=fn; }
  const AE=window.AnchorEditor; if(AE&&AE.open&&!AE.open._asy){ const o=AE.open; AE.open=function(){ const r=o.apply(this,arguments); try{ paint(); }catch(e){} return r; }; AE.open._asy=1; }
}
window.AnchorSync={snapOf,toSupport,pull,auto,linked,setAuto,paint,plates,anVals,record,save,lib,libPop,libOpen,libDel,closePop,msg,forceState,fkey:r=>key(r),get state(){ return S; }};
if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',init); else setTimeout(init,0);
})();
