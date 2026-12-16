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
  const g2=grp('vs-gtool','🛠️ แสดงในผัง 2D · แก้ไข'); g2.appendChild(tools); sd.appendChild(g2);
  /* สิ่งอื่นที่อยู่ระหว่างแถบเดิมกับกริด (ถ้ามี) → กลุ่มเครื่องมือ */
  let n=vp.nextSibling; while(n&&n!==grid&&n.nodeType===1&&!n.classList.contains('ae-hint')&&n.id!=='geomSummary'&&n.matches&&n.matches('.viewbar')){ const x=n; n=n.nextSibling; g2.appendChild(x); }
  if(b3){ const g3=grp('vs-g3d','🧊 ภาพ 3D'); g3.appendChild(b3); sd.appendChild(g3); split3d(b3); }
  /* v2.14.8 ช่องติก (เปิด/ปิดการแสดง) อยู่แถบล่างรูป ภายในกรอบรูป */
  const ck=document.createElement('div'); ck.id='aChk'; ck.className='vs-chkbar a-chk'; ck.setAttribute('role','group'); ck.setAttribute('aria-label','ติกเลือกสิ่งที่แสดงในรูป');
  ck.innerHTML='<b class="vs-chkt">☑ แสดงในรูป:</b>'; vp.appendChild(ck);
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
const SUBS={view:'🧭 มุมมองรูป <small>(เลือก 1)</small>',force:'⚖️ แรงที่แสดงในผัง',show:'ผัง 2D',label:'🏷️ ป้ายกำกับ Bolt <small>(เลือก 1)</small>',edit:'🛠️ แก้ไข · เลือกชิ้นส่วน'};
const SLOT={diagForceSel:'force',forceValBtn:'show',dimToggleBtn:'show',labelModeBtn:'label',psBar:'edit'};
const LBL='<div class="vs-radio" role="radiogroup" aria-label="ป้ายกำกับ Bolt"><button type="button" class="vs-rb" data-lblm="coord">พิกัด (X,Y)</button><button type="button" class="vs-rb" data-lblm="dim">ระยะห่าง (Spacing)</button></div>';
function slotOf(c){ if(c.id&&SLOT[c.id]) return SLOT[c.id]; if(c.dataset&&c.dataset.view) return 'view'; return 'edit'; }
function chkHost(host){ if(host.id==='dualTools') return $('aChk');
  const ds=host.parentNode; if(!ds) return null; let c=ds.querySelector(':scope > .ae-chk');
  if(!c){ c=document.createElement('div'); c.className='vs-chkbar ae-chk'; c.setAttribute('role','group'); c.innerHTML='<b class="vs-chkt">☑ แสดงในรูป:</b>'; const dg=ds.querySelector(':scope > svg'); if(dg) dg.after(c); else ds.appendChild(c); }
  return c; }
function sub(host,k){ const H=k==='show'?(chkHost(host)||host):host; let s=H.querySelector(`:scope > .vs-sub[data-tslot="${k}"]`); if(s) return s;
  if(H!==host){ s=host.querySelector(`:scope > .vs-sub[data-tslot="${k}"]`); if(s){ const l3=H.querySelector(':scope > .vs-chk3d'); if(l3) H.insertBefore(s,l3); else H.appendChild(s); return s; } }
  s=document.createElement('div'); s.className='vs-sub'; s.dataset.tslot=k; s.innerHTML=`<h6>${SUBS[k]}</h6>`+(k==='label'?LBL:''); if(H!==host){ const l3=H.querySelector(':scope > .vs-chk3d'); if(l3) H.insertBefore(s,l3); else H.appendChild(s); } return s; }
function arrange(host){ if(!host) return; const ed=host.id!=='dualTools';
  const order=ed?['view','force','show','label','edit']:['edit','force','show','label'];
  const loose=[...host.children].filter(c=>!c.classList.contains('vs-sub'));
  order.forEach(k=>{ const s=sub(host,k); if(!s.parentNode) host.appendChild(s); });
  loose.forEach(c=>{ const k=slotOf(c); if(!order.includes(k)) return; const s=sub(host,k); if(k==='label') s.insertBefore(c,s.querySelector('.vs-radio')); else s.appendChild(c); });
  if(ed) host.classList.add('ae-vside');
  paintLbl(); }
function lblNow(){ const b=$('labelModeBtn'); return b&&b.classList.contains('active')?'dim':'coord'; }
function paintLbl(){ const m=lblNow(); document.querySelectorAll('[data-lblm]').forEach(b=>{ const on=b.dataset.lblm===m; b.classList.toggle('active',on); b.setAttribute('aria-checked',on?'true':'false'); b.setAttribute('role','radio'); }); }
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
  const wide=!narrow(); vp.classList.toggle('vs-wide',wide);
  const rr=wide&&sd?Math.ceil(sd.getBoundingClientRect().width||(sd.classList.contains('vs-hide')?40:214))+16:0; vp.style.setProperty('--ovr',rr+'px');
  /* เต็มหน้า tab: ความสูงรูป = ความสูงจอ − หัวที่ติดด้านบน − ขอบกรอบ (จอแคบหักความสูงแผงที่อยู่เหนือรูปด้วย) */
  const top=wide?0:(sd?Math.ceil(sd.getBoundingClientRect().height||0):0);
  const avail=Math.round((window.innerHeight||800)-stickyTop()-top-44);
  const hgt=Math.max(wide?420:300,Math.min(m==='both'&&!wide?600:1100,avail));
  vp.style.setProperty('--avh',hgt+'px');
  try{ const v=window.AnchorLayout&&AnchorLayout.dualViewer&&AnchorLayout.dualViewer(); if(v&&v.redraw&&has3) v.redraw(); }catch(e){}
}

/* ---------- แถบ "รับค่าจาก Support" ไม่ลอยบังรูป ---------- */
function dockBack(){ const b=$('ssBack'); if(!b||b.classList.contains('ss-inrb')) return; const app=$('anchorApp'); if(!app) return;
  if(app.firstElementChild!==b) app.insertBefore(b,app.firstChild); b.classList.add('ss-inapp'); }

/* ของที่สร้างทีหลัง (ตารางในรูป #dtMenu · แถบเลือกชิ้นส่วน #psBar) → เข้ากลุ่มของมัน */
function tidy(){ const sd=$('aSide'); if(!sd) return; const dt=$('dtMenu');
  if(dt&&!dt.closest('.vs-gtab')){ let g=sd.querySelector('.vs-gtab'); if(!g){ g=grp('vs-gtab','📋 ตารางในรูป'); const gm=sd.querySelector('.vs-gmode'); if(gm) gm.after(g); else sd.appendChild(g); } g.appendChild(dt); }
  const t=$('dualTools'); if(t&&[...t.children].some(c=>!c.classList.contains('vs-sub'))) arrange(t);
  const b3=sd.querySelector('.dual-3dbar'); if(b3) split3d(b3); }
function init(){
  let tries=0; const go=()=>{ if(!build()&&tries++<40) setTimeout(go,150); }; go();
  dockBack(); setInterval(()=>{ dockBack(); tidy(); },1500);
  const sat=window.showAppTab; if(typeof sat==='function'&&!sat._avp){ const fn=function(){ const r=sat.apply(this,arguments); setTimeout(()=>{ build(); dockBack(); fit(); },60); return r; };
    Object.keys(sat).forEach(k=>{ fn[k]=sat[k]; }); fn._avp=1; window.showAppTab=fn; }
}
window.AnchorVP={fit,build,arrange,paintLbl,setHide,stickyTop,dockBack,get hidden(){ const s=$('aSide'); return !!(s&&s.classList.contains('vs-hide')); }};
if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',init); else init();
})();
