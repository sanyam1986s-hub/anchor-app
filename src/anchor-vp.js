/* v2.14.6 กรอบรูป Anchor แบบเดียวกับ Mode Support
   - การ์ดรูป #dualCard: ผัง 2D / รูปตัด X-X / Y-Y / ภาพ 3D อยู่ในกรอบเดียว (.a-vp) สูงเต็มจอที่เหลือ (เต็มหน้า tab)
   - ชุดคำสั่งทั้งหมดอยู่ใน "แผงด้านขวา" ของจอรูป (.vs-side) จัดกลุ่มคำสั่งที่เหมือนกันไว้ด้วยกัน:
       🧭 มุมมองรูป (2D / รูปตัด / 3D / ทั้งสอง · ตารางในรูป) · 🛠️ เครื่องมือในรูป (แรง · ค่า · ป้าย · เส้นบอกระยะ ·
       แก้ไขเต็มจอ · เลือก/ย้ายชิ้นส่วน) · 🧊 มุมมอง 3D + หน้าคอนกรีต · 👁 ชั้นแสดงใน 3D (2 กลุ่มหลังแสดงเมื่อมีภาพ 3D)
   - จอแคบ ≤ 700 px: แผงอยู่เหนือรูป (ไม่ลอยทับ) · ปุ่ม ▸ ย่อแผงเหลือแถบแคบ (จำไว้ใน localStorage)
   - แถบ "รับค่าจาก Support" ที่ลอย (กรณีไม่ได้อยู่ใน Ribbon) ไม่บังรูปอีก: วางเป็นแถบปกติบนสุดของหน้า Anchor
     และซ่อนเมื่อเปิดหน้าแก้ไขเต็มจอ (หน้าแก้ไขมีปุ่ม 🔄 ดึงแรง / 📤 ส่ง ของตัวเอง)
   ย้ายเฉพาะกล่องเดิมทั้งกล่อง (id/คลาสเดิม) — ตัวจับคลิกอยู่ที่ #dualCard จึงทำงานเหมือนเดิม */
(function(){
'use strict';
const $=id=>document.getElementById(id);
const LS={get:(k,d)=>{ try{ const v=localStorage.getItem(k); return v==null?d:v; }catch(e){ return d; } },set:(k,v)=>{ try{ localStorage.setItem(k,v); }catch(e){} }};
let ro=null, raf=0;
const narrow=()=>!!(window.matchMedia&&window.matchMedia('(max-width:700px)').matches);

function mode(){ const b=document.querySelector('#dualCard .dual-mode.active'); return b?b.dataset.dm:'both'; }
/* ความสูงหัวหน้าจอที่ติดด้านบน (แท็บแอป · แถบคำสั่ง · ขั้นตอน) */
function stickyTop(){ let m=0;
  document.querySelectorAll('body > *, body > * > *').forEach(el=>{ if(!el.getBoundingClientRect) return; let cs; try{ cs=getComputedStyle(el); }catch(e){ return; }
    if(cs.position!=='sticky'&&cs.position!=='fixed') return; const t=parseFloat(cs.top); if(!isFinite(t)||t>160||cs.display==='none') return;
    const r=el.getBoundingClientRect(); if(!r.height||r.height>(window.innerHeight||800)*0.5) return; m=Math.max(m,t+r.height); });
  return m; }
function grp(cls,title){ const g=document.createElement('div'); g.className='vs-grp '+cls; g.innerHTML=`<h5>${title}</h5>`; return g; }

function build(){
  const dc=$('dualCard'); if(!dc) return false; if($('aVp')) return true;
  const bar=dc.querySelector('.dual-bar'), grid=$('dualGrid'), tools=$('dualTools'); if(!bar||!grid||!tools) return false;
  const p3=$('dualP3'), b3=p3&&p3.querySelector('.dual-3dbar'), bl=p3&&p3.querySelector('.dual-layers');
  const vp=document.createElement('div'); vp.id='aVp'; vp.className='a-vp sp-sided';
  const sd=document.createElement('div'); sd.id='aSide'; sd.className='vs-side a-side'; sd.setAttribute('role','toolbar'); sd.setAttribute('aria-label','ชุดคำสั่งแสดงผลรูป Anchor');
  sd.innerHTML='<div class="vs-head"><b>⚙️ ชุดคำสั่งแสดงผล</b><button type="button" class="vs-col" data-avcol="1" data-tip="ย่อ / ขยายแผงคำสั่ง|ย่อ = เหลือแถบแคบ ให้รูปกว้างเต็มจอ · กดอีกครั้งเพื่อแสดงแผง">▸</button></div>';
  bar.before(vp); vp.appendChild(sd); vp.appendChild(grid);
  const g1=grp('vs-gmode','🧭 มุมมองรูป <small>(เลือก 1)</small>'); g1.appendChild(bar); sd.appendChild(g1);
  const dt=$('dtMenu'); if(dt){ const g0=grp('vs-gtab','📋 ตารางในรูป'); g0.appendChild(dt); sd.appendChild(g0); }
  const g2=grp('vs-gtool','🔢 ค่าในผัง 2D · ✏️ แก้ไข'); g2.appendChild(tools); sd.appendChild(g2);
  /* สิ่งอื่นที่อยู่ระหว่างแถบเดิมกับกริด (ถ้ามี) → กลุ่มเครื่องมือ */
  let n=vp.nextSibling; while(n&&n!==grid&&n.nodeType===1&&!n.classList.contains('ae-hint')&&n.id!=='geomSummary'&&n.matches&&n.matches('.viewbar')){ const x=n; n=n.nextSibling; g2.appendChild(x); }
  if(b3){ const g3=grp('vs-g3d','🧊 ภาพ 3D'); g3.appendChild(b3); sd.appendChild(g3); split3d(b3); }
  /* v2.14.8 ช่องติก (เปิด/ปิดการแสดง) อยู่แถบล่างรูป ภายในกรอบรูป */
  const ck=document.createElement('div'); ck.id='aChk'; ck.className='vs-chkbar a-chk'; ck.setAttribute('role','group'); ck.setAttribute('aria-label','ติกเลือกสิ่งที่แสดงในรูป');
  ck.innerHTML='<b class="vs-chkt">☑ แสดงในรูป:</b>'; sd.appendChild(ck);   /* v2.15.0 ช่องติกอยู่ในแผงคำสั่ง (ไม่อยู่ใต้รูป) */
  if(bl){ bl.querySelectorAll('.dual-sep').forEach(x=>x.remove()); const s3=document.createElement('div'); s3.className='vs-sub vs-chk3d'; s3.dataset.tslot='lay3'; s3.innerHTML='<h6>ภาพ 3D</h6>'; s3.appendChild(bl); ck.appendChild(s3); }
  arrange(tools);
  dc.addEventListener('click',e=>{ if(e.target.closest('[data-dm]')) setTimeout(fit,30); if(e.target.closest('[data-avcol]')) setHide(!sd.classList.contains('vs-hide')); });
  setHide(LS.get('aSideHide','0')==='1',true);
  if(window.ResizeObserver){ ro=new ResizeObserver(()=>later()); ro.observe(sd); }
  window.addEventListener('resize',later);
  tidy(); fit(); return true;
}
/* ---------- v2.14.8 แยกกลุ่มตามชนิดการแสดง ----------
   กลุ่มย่อย (.vs-sub) อยู่ "ภายใน" กล่องเดิม (#dualTools · แถบรูปในหน้าแก้ไขเต็มจอ) — id/ตัวจับคลิกเดิมไม่เปลี่ยน
   ช่องติก ☑/☐ = เปิด/ปิดการแสดง (ค่าแรง · เส้นบอกระยะ · ชั้นใน 3D) · ปุ่มกลม ◉/○ = เลือกได้ 1 อย่าง (มุมมอง · ป้าย) */
const SUBS={view:'🧭 มุมมองรูป <small>(เลือก 1)</small>',force:'🎛️ ค่าที่แสดงในผัง <small>(2 ขั้น · รวมได้หลายชนิด)</small>',show:'ผัง 2D',label:'🏷️ ป้ายกำกับ Bolt <small>(เลือก 1)</small>',edit:'🛠️ แก้ไข · เลือกชิ้นส่วน'};
const SLOT={diagForceSel:'force',forceValBtn:'show',dimToggleBtn:'show',labelModeBtn:'label',psBar:'edit'};
const LBL='<div class="vs-radio" role="radiogroup" aria-label="ป้ายกำกับ Bolt"><button type="button" class="vs-rb" data-lblm="coord">พิกัด (X,Y)</button><button type="button" class="vs-rb" data-lblm="dim">ระยะห่าง (Spacing)</button></div>';
function slotOf(c){ if(c.id&&SLOT[c.id]) return SLOT[c.id]; if(c.dataset&&c.dataset.view) return 'view'; return 'edit'; }
function chkHost(host){ if(host.id==='dualTools') return $('aChk');
  const ds=host.parentNode; if(!ds) return null; let c=ds.querySelector(':scope > .ae-chk');
  if(!c){ c=document.createElement('div'); c.className='vs-chkbar ae-chk'; c.setAttribute('role','group'); c.innerHTML='<b class="vs-chkt">☑ แสดงในรูป:</b>'; const dg=ds.querySelector(':scope > svg'); if(dg) dg.after(c); else ds.appendChild(c); }
  return c; }
function sub(host,k){ const H=k==='show'?(chkHost(host)||host):host; let s=H.querySelector(`:scope > .vs-sub[data-tslot="${k}"]`); if(s) return s;
  if(H!==host){ s=host.querySelector(`:scope > .vs-sub[data-tslot="${k}"]`); if(s){ const l3=H.querySelector(':scope > .vs-chk3d'); if(l3) H.insertBefore(s,l3); else H.appendChild(s); return s; } }
  s=document.createElement('div'); s.className='vs-sub'; s.dataset.tslot=k; s.innerHTML=`<h6>${SUBS[k]}</h6>`+(k==='label'?LBL:'')+(k==='force'?'<div class="vs-disp" data-disp="1"></div>':''); if(H!==host){ const l3=H.querySelector(':scope > .vs-chk3d'); if(l3) H.insertBefore(s,l3); else H.appendChild(s); } return s; }
function arrange(host){ if(!host) return; const ed=host.id!=='dualTools';
  const order=ed?['view','force','show','label','edit']:['force','show','label','edit'];   /* v2.15.1 ค่าที่แสดงก่อน · เครื่องมือแก้ไขท้ายกลุ่ม */
  const loose=[...host.children].filter(c=>!c.classList.contains('vs-sub'));
  order.forEach(k=>{ const s=sub(host,k); if(!s.parentNode) host.appendChild(s); });
  loose.forEach(c=>{ const k=slotOf(c); if(!order.includes(k)) return; const s=sub(host,k); if(k==='label') s.insertBefore(c,s.querySelector('.vs-radio')); else s.appendChild(c); });
  if(ed) host.classList.add('ae-vside');
  paintLbl(); paintDisp(); }
function lblNow(){ const b=$('labelModeBtn'); return b&&b.classList.contains('active')?'dim':'coord'; }
function paintLbl(){ const m=lblNow(); document.querySelectorAll('[data-lblm]').forEach(b=>{ const on=b.dataset.lblm===m; b.classList.toggle('active',on); b.setAttribute('aria-checked',on?'true':'false'); b.setAttribute('role','radio'); }); }
/* ---------- v2.15.0 แผง "ค่าที่แสดงในผัง" ใช้งาน 2 ขั้น ----------
   ① ติ๊กชนิดค่า (รวมได้หลายชนิดพร้อมกัน): ⚖️ แรง Load Case · 🏷️ ป้าย Bolt · 📏 ระยะขอบ
   ② ติ๊กค่าภายในชนิดที่เลือก: Load Case หลายกรณีพร้อมกัน (★ = วิกฤต) + ตัวเลขแรง · พิกัด (X,Y) + ระยะห่าง s พร้อมกัน · ca
   ตัวขับเดิม (#diagForceSel · labelMode · showForceVals · showDims) ยังเป็นตัวจริง — แผงนี้แค่สั่งตัวเดิม */
function dState(){ const st=typeof window.getDispState==='function'?window.getDispState():{}; const all=st.all, sel=$('diagForceSel');
  const list=all&&all.list?all.list:[]; const gi=Math.max(0,list.findIndex(x=>all&&x.res===all.govern));
  const v=sel?sel.value:'govern'; let S;
  if(v==='govern') S=[gi]; else if(v==='all') S=st.forceSet?st.forceSet.slice():list.map((x,i)=>i); else S=[+v];
  const ls=st.lblSet||{coord:st.labelMode!=='dim',dim:st.labelMode==='dim'};
  return {list,gi,S,fval:!!st.showForceVals,coord:!!ls.coord,dim:!!ls.dim,dims:st.showDims!==false}; }
function dHtml(D){ const ck=(a,on,t,tip)=>`<label class="vd-ck"${tip?` title="${tip}"`:''}><input type="checkbox" ${a}${on?' checked':''}> ${t}</label>`;
  const lbl=D.coord||D.dim;
  let h='<div class="vd-step"><b>① ชนิดค่า</b> <small>ติ๊กได้หลายชนิดพร้อมกัน</small><div class="vd-row">'
   +ck('data-dt="force" disabled',1,'⚖️ แรง Load Case','แสดงเสมอ — เลือกกรณีในขั้น ②')+ck('data-dt="lbl"',lbl,'🏷️ ป้าย Bolt')+ck('data-dt="edge"',D.dims,'📏 ระยะขอบ ca')+'</div></div>';
  h+='<div class="vd-step"><b>② ค่าในชนิดที่เลือก</b><div class="vd-g" data-dg="force"><i>⚖️ แรง</i><span class="vd-q"><button type="button" data-dq="gov">วิกฤต</button><button type="button" data-dq="all">ทั้งหมด</button></span>';
  h+=D.list.map((x,i)=>ck(`data-dv="lc" value="${i}"`,D.S.includes(i),`${x.lc.name}${i===D.gi?' ★':''}`)).join('');
  h+=ck('data-dv="fval"',D.fval,'🔢 ตัวเลขแรง')+'</div>';
  if(lbl) h+='<div class="vd-g" data-dg="lbl"><i>🏷️ ป้าย Bolt</i>'+ck('data-dv="coord"',D.coord,'พิกัด (X,Y)')+ck('data-dv="dim"',D.dim,'ระยะห่าง s')+'</div>';
  if(D.dims) h+='<div class="vd-g" data-dg="edge"><i>📏 ระยะขอบ</i>'+ck('data-dv="ca"',1,'ca1L · ca1R · ca2T · ca2B')+'</div>';
  return h+'</div>'; }
let dKey='';
function paintDisp(){ const ps=document.querySelectorAll('.vs-disp'); if(!ps.length) return; const D=dState();
  const k=JSON.stringify([D.list.map(x=>x.lc.name),D.gi,D.S,D.fval,D.coord,D.dim,D.dims]);
  ps.forEach(p=>{ if(p.dataset.k!==k){ p.innerHTML=dHtml(D); p.dataset.k=k; } }); dKey=k; }
function setLCs(S,n){ const sel=$('diagForceSel'); if(!sel) return; const D=dState(); S=[...new Set(S)].filter(i=>i>=0&&i<D.list.length).sort((a,b)=>a-b);
  if(!S.length) S=[D.gi];
  let v, fs=null; if(S.length===1) v=S[0]===D.gi?'govern':String(S[0]); else { v='all'; if(S.length<D.list.length) fs=S; }
  if(typeof window.setForceSet==='function') window.setForceSet(fs);
  sel.value=v; sel.dispatchEvent(new Event('change',{bubbles:true})); paintDisp(); }
function dispAct(t){ const D=dState();
  if(t.dataset.dq){ setLCs(t.dataset.dq==='all'?D.list.map((x,i)=>i):[D.gi]); return; }
  const dt=t.dataset.dt, dv=t.dataset.dv;
  if(dv==='lc'){ const i=+t.value; setLCs(t.checked?D.S.concat(i):D.S.filter(x=>x!==i)); return; }
  if(dv==='fval'){ if(t.checked!==D.fval&&typeof window.toggleForceVals==='function') window.toggleForceVals(); paintDisp(); return; }
  if(dt==='edge'||dv==='ca'){ if(t.checked!==D.dims&&typeof window.toggleDims==='function') window.toggleDims(); paintDisp(); return; }
  if(dt==='lbl'){ if(typeof window.setLblSet==='function') window.setLblSet(t.checked?{coord:true,dim:false}:{coord:false,dim:false}); paintLbl(); paintDisp(); return; }
  if(dv==='coord'||dv==='dim'){ const o={coord:D.coord,dim:D.dim}; o[dv]=t.checked; if(typeof window.setLblSet==='function') window.setLblSet(o); paintLbl(); paintDisp(); } }
document.addEventListener('change',e=>{ const t=e.target; if(t&&t.closest&&t.closest('.vs-disp')&&(t.dataset.dt||t.dataset.dv)) dispAct(t); });
document.addEventListener('click',e=>{ const t=e.target.closest&&e.target.closest('.vs-disp [data-dq]'); if(t){ e.preventDefault(); dispAct(t); } });
/* แถบ 3D ของรูป Anchor: มุมมอง (เลือก 1) · หน้าคอนกรีต (เลือก 1) · คำแนะนำ */
function split3d(b3){ if(!b3||b3.querySelector('.vs-sub')) return;
  const v=document.createElement('div'); v.className='vs-sub'; v.dataset.tslot='dv'; v.innerHTML='<h6>🧊 มุมมอง 3D <small>(เลือก 1)</small></h6>';
  const m=document.createElement('div'); m.className='vs-sub'; m.dataset.tslot='mount'; m.innerHTML='<h6>🧱 หน้าคอนกรีต <small>(เลือก 1)</small></h6>';
  [...b3.children].forEach(c=>{ if(c.dataset&&c.dataset.dv) v.appendChild(c); else if(c.dataset&&c.dataset.mount) m.appendChild(c); else if(c.classList.contains('dual-sep')) c.remove(); });
  b3.prepend(m); b3.prepend(v); }
document.addEventListener('click',e=>{ const b=e.target.closest&&e.target.closest('[data-lblm]'); if(!b) return;
  if(lblNow()!==b.dataset.lblm&&typeof window.toggleLabelMode==='function') window.toggleLabelMode(); paintLbl(); });
function setHide(on,quiet){ const sd=$('aSide'); if(!sd) return; sd.classList.toggle('vs-hide',!!on); const b=sd.querySelector('[data-avcol]'); if(b){ b.textContent=on?'◂':'▸'; b.setAttribute('aria-pressed',on?'true':'false'); }
  if(!quiet) LS.set('aSideHide',on?'1':'0'); later(); }
function later(){ if(raf) return; raf=(window.requestAnimationFrame||(f=>setTimeout(f,16)))(()=>{ raf=0; fit(); }); }
function fit(){
  const vp=$('aVp'); if(!vp) return; const sd=$('aSide'), m=mode();
  vp.dataset.dim=m==='3d'?'3d':m==='both'?'both':m==='off'?'off':'2d';
  const has3=m==='3d'||m==='both'; vp.classList.toggle('a-has3d',has3);
  const wide=!narrow(); vp.classList.toggle('vs-wide',wide); dockCls(vp); const hz=dk==='t'||dk==='b';
  const rr=wide&&sd&&!hz?Math.ceil(sd.getBoundingClientRect().width||(sd.classList.contains('vs-hide')?40:300))+16:0; vp.style.setProperty('--ovr',rr+'px');
  /* เต็มหน้า tab: ความสูงรูป = ความสูงจอ − หัวที่ติดด้านบน − ขอบกรอบ (จอแคบหักความสูงแผงที่อยู่เหนือรูปด้วย) */
  const top=wide&&!hz?0:(sd?Math.ceil(sd.getBoundingClientRect().height||0)+8:0);
  const avail=Math.round((window.innerHeight||800)-stickyTop()-top-44);
  let hgt=Math.max(wide?420:300,Math.min(m==='both'&&!wide?600:1100,avail));
  /* v2.15.0 แผงข้าง (ซ้าย/ขวา): รูปสูงอย่างน้อยเท่าเนื้อหาแผง — แผงไม่ต้องเลื่อน ไม่บังรูป */
  if(wide&&!hz&&sd&&!sd.classList.contains('vs-hide')){ const need=Math.min(1400,(sd.scrollHeight||0)-4); if(need>hgt) hgt=need; }
  vp.style.setProperty('--avh',hgt+'px');
  try{ const v=window.AnchorLayout&&AnchorLayout.dualViewer&&AnchorLayout.dualViewer(); if(v&&v.redraw&&has3) v.redraw(); }catch(e){}
}

/* ---------- แถบ "รับค่าจาก Support" ไม่ลอยบังรูป ---------- */
function dockBack(){ const b=$('ssBack'); if(!b||b.classList.contains('ss-inrb')) return; const app=$('anchorApp'); if(!app) return;
  if(app.firstElementChild!==b) app.insertBefore(b,app.firstChild); b.classList.add('ss-inapp'); }

/* ของที่สร้างทีหลัง (ตารางในรูป #dtMenu · แถบเลือกชิ้นส่วน #psBar) → เข้ากลุ่มของมัน */
function tidy(){ const sd=$('aSide'); if(!sd) return; const dt=$('dtMenu');
  paintDisp();
  if(dt&&!dt.closest('.vs-gtab')){ let g=sd.querySelector('.vs-gtab'); if(!g){ g=grp('vs-gtab','📋 ตารางในรูป'); const gm=sd.querySelector('.vs-gmode'); if(gm) gm.after(g); else sd.appendChild(g); } g.appendChild(dt); }
  const t=$('dualTools'); if(t&&[...t.children].some(c=>!c.classList.contains('vs-sub'))) arrange(t);
  const dc=$('dualCard'); if(dc){ const x3=[...dc.querySelectorAll('.dual-3dbar')].find(b=>!sd.contains(b)); if(x3){ let g=sd.querySelector('.vs-g3d'); if(!g){ g=grp('vs-g3d','🧊 ภาพ 3D'); const ck=$('aChk'); if(ck) sd.insertBefore(g,ck); else sd.appendChild(g); } g.appendChild(x3); }
    const xl=[...dc.querySelectorAll('.dual-layers')].find(b=>!sd.contains(b)), ck=$('aChk'); if(xl&&ck){ xl.querySelectorAll('.dual-sep').forEach(x=>x.remove()); let s3=ck.querySelector('.vs-chk3d'); if(!s3){ s3=document.createElement('div'); s3.className='vs-sub vs-chk3d'; s3.dataset.tslot='lay3'; s3.innerHTML='<h6>ภาพ 3D</h6>'; ck.appendChild(s3); } s3.appendChild(xl); } }
  const ck0=$('aChk'); if(ck0&&ck0.parentNode!==sd) sd.appendChild(ck0);
  dockCls($('aVp')); dockCls($('spVp'));
  const b3=sd.querySelector('.dual-3dbar'); if(b3) split3d(b3); }
function init(){
  let tries=0; const go=()=>{ if(!build()&&tries++<40) setTimeout(go,150); }; go();
  dockBack(); setInterval(()=>{ dockBack(); tidy(); },1500);
  const sat=window.showAppTab; if(typeof sat==='function'&&!sat._avp){ const fn=function(){ const r=sat.apply(this,arguments); setTimeout(()=>{ build(); dockBack(); fit(); },60); return r; };
    Object.keys(sat).forEach(k=>{ fn[k]=sat[k]; }); fn._avp=1; window.showAppTab=fn; }
}
/* ---------- v2.15.0 ตำแหน่งแผงคำสั่ง: ขวา (มาตรฐาน) · ซ้าย · บน · ล่าง — ใช้ร่วมทุกจอรูป (Anchor #aVp · Support #spVp) ----------
   ระยะมาตรฐานอัตโนมัติ: แผงห่างขอบกรอบ 8 px · รูปเว้นที่เท่าความกว้าง/สูงแผง + 8 px — แผงไม่ลอยทับรูป ข้อความ หรือตาราง */
const DOCKS=[['l','◧','ซ้าย'],['t','⬒','บน'],['b','⬓','ล่าง'],['r','◨','ขวา']];
let dk=(()=>{ const v=LS.get('vsDock','r'); return 'ltbr'.includes(v)&&v.length===1?v:'r'; })();
function dockCls(vp){ if(!vp) return; DOCKS.forEach(([k])=>vp.classList.toggle('vs-dk-'+k,k===dk)); vp.dataset.vsdk=dk; if(vp.dataset.dock) delete vp.dataset.dock;   /* v2.15.0 fix: ห้ามใช้ data-dock บนกรอบรูป (ชนกับตัวจับ "คลิกนอกแผงปิดแผง") */
  const hd=vp.querySelector(':scope > .vs-side > .vs-head'); if(hd&&!hd.querySelector('.vs-dock')){ const g=document.createElement('span'); g.className='vs-dock'; g.setAttribute('role','radiogroup'); g.setAttribute('aria-label','ตำแหน่งแผงคำสั่ง');
    g.innerHTML=DOCKS.map(([k,i,t])=>`<button type="button" data-vsdock="${k}" role="radio" title="วางแผงคำสั่งด้าน${t}" data-tip="วางแผงคำสั่งด้าน${t}|รูปจะขยับเว้นที่ให้อัตโนมัติ ไม่บังรูป ข้อความ หรือตาราง">${i}</button>`).join('');
    const c=hd.querySelector('.vs-col'); if(c) hd.insertBefore(g,c); else hd.appendChild(g); }
  decor(vp.querySelector(':scope > .vs-side')); vp.querySelectorAll('[data-vsdock]').forEach(b=>{ const on=b.dataset.vsdock===dk; b.classList.toggle('active',on); b.setAttribute('aria-checked',on?'true':'false'); }); }
/* ---------- v2.15.1 แผงคำสั่งการแสดง: สีพื้นแผง (ค่าเริ่มต้น เขียวอ่อน · เทาอ่อน · ฟ้าอ่อน · ครีม · ขาว) + กลุ่มคำสั่งพับ/กางได้ (จำค่าไว้) ---------- */
const THEMES=[['green','เขียวอ่อน'],['gray','เทาอ่อน'],['blue','ฟ้าอ่อน'],['cream','ครีม'],['white','ขาว']];
let vst=(()=>{ const v=LS.get('vsTheme','green'); return THEMES.some(t=>t[0]===v)?v:'green'; })();
let folds=(()=>{ try{ const a=JSON.parse(LS.get('vsFold','[]')); return Array.isArray(a)?a:[]; }catch(e){ return []; } })();
function gKey(g){ const h=g.querySelector(':scope > h5'); return h?h.textContent.replace(/\(.*?\)/g,'').trim().slice(0,40):''; }
function decor(sd){ if(!sd) return; sd.dataset.vst=vst;
  const hd=sd.querySelector(':scope > .vs-head');
  if(hd&&!hd.querySelector('.vs-thm')){ const s=document.createElement('span'); s.className='vs-thm'; s.setAttribute('role','radiogroup'); s.setAttribute('aria-label','สีพื้นแผงคำสั่ง');
    s.innerHTML='🎨 สีแผง '+THEMES.map(([k,t])=>`<button type="button" data-vstheme="${k}" role="radio" title="สีพื้นแผง: ${t}" aria-label="สีพื้นแผง ${t}"></button>`).join(''); hd.appendChild(s); }
  sd.querySelectorAll('[data-vstheme]').forEach(b=>{ const on=b.dataset.vstheme===vst; b.classList.toggle('active',on); b.setAttribute('aria-checked',on?'true':'false'); });
  sd.querySelectorAll(':scope > .vs-grp').forEach(g=>{ const h=g.querySelector(':scope > h5'); if(!h) return;
    if(!h.hasAttribute('tabindex')){ h.tabIndex=0; h.setAttribute('role','button'); h.title='กดเพื่อพับ / กางกลุ่มคำสั่งนี้'; }
    const f=folds.includes(gKey(g)); g.classList.toggle('vs-fold',f); h.setAttribute('aria-expanded',f?'false':'true'); }); }
function decorAll(){ document.querySelectorAll('.vs-side').forEach(decor); document.querySelectorAll('.ae-vside').forEach(x=>{ x.dataset.vst=vst; }); }
function setTheme(k){ if(!THEMES.some(t=>t[0]===k)) return; vst=k; LS.set('vsTheme',k); decorAll(); }
function toggleFold(g){ const k=gKey(g); if(!k) return; const i=folds.indexOf(k); if(i>=0) folds.splice(i,1); else folds.push(k); LS.set('vsFold',JSON.stringify(folds)); decorAll();
  fit(); const U=window.SupportUI; if(U&&U.fitOvl) U.fitOvl(); }
document.addEventListener('click',e=>{ const t=e.target; if(!t||!t.closest) return;
  const b=t.closest('[data-vstheme]'); if(b){ e.preventDefault(); setTheme(b.dataset.vstheme); return; }
  const h=t.closest('.vs-side > .vs-grp > h5'); if(h&&!narrow()){ toggleFold(h.parentNode); } });
document.addEventListener('keydown',e=>{ if(e.key!=='Enter'&&e.key!==' ') return; const h=e.target&&e.target.closest&&e.target.closest('.vs-side > .vs-grp > h5'); if(h){ e.preventDefault(); toggleFold(h.parentNode); } });
function dockPos(){ return dk; }
function setDock(p){ if(!'ltbr'.includes(p)||p.length!==1) return; dk=p; LS.set('vsDock',p); dockCls($('aVp')); dockCls($('spVp'));
  fit(); const U=window.SupportUI; if(U&&U.fitOvl) U.fitOvl(); setTimeout(()=>{ fit(); if(U&&U.fitOvl) U.fitOvl(); },60); }
document.addEventListener('click',e=>{ const b=e.target.closest&&e.target.closest('[data-vsdock]'); if(!b) return; e.preventDefault(); setDock(b.dataset.vsdock); });
window.AnchorVP={setTheme,get theme(){ return vst; },THEMES,toggleFold,fit,build,arrange,paintLbl,paintDisp,dState,setLCs,dockPos,setDock,dockCls,setHide,stickyTop,dockBack,get hidden(){ const s=$('aSide'); return !!(s&&s.classList.contains('vs-hide')); }};
if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',init); else init();
/* v2.15.0 ดับเบิลคลิกพื้นที่ว่างในกรอบรูป (Anchor #aVp · Support #spVp) → เด้งเข้าหน้าแก้ไขเต็มจอทันที
   (คลิกบนผัง 2D / ภาพ 3D มีตัวจับเดิมอยู่แล้ว: เปิดหน้าแก้ไขที่ชิ้นที่คลิก) — แก้ค่าแล้วคำนวณใหม่ทันทีในหน้าแก้ไข */
document.addEventListener('dblclick',e=>{ const t=e.target; if(e.defaultPrevented||!t||!t.closest) return;
  const vp=t.closest('#aVp,#spVp'); if(!vp||t.closest('button,input,select,textarea,label,a,canvas,svg,.vs-side,.sp-3dbar,#spChk')) return;
  e.preventDefault();
  if(vp.id==='aVp'){ if(window.AnchorEditor&&AnchorEditor.open) AnchorEditor.open(); }
  else if(window.SupportEditor&&SupportEditor.open) SupportEditor.open(undefined,1); });
})();
