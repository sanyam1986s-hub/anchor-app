/* =====================================================================
   v2.8 แท็บคำสั่งในแถบ Model: 📝 ข้อมูลออกแบบ · 🎯 Assign — กดแล้วเด้งแผงลงมาทับรูป Model
   - ข้อมูลออกแบบ (#spInTabs) และ Assign (#spAssign) ยังเป็นลูกของการ์ดแบบจำลองเหมือนเดิม
     แต่แสดงเป็นแผงลอย (popover) เมื่อกดแท็บ — รูป Model เต็มการ์ดเมื่อไม่ได้ป้อนค่า
   - คลิกชิ้นส่วนในรูป → แผง Assign เด้งเอง · ดับเบิลคลิก = หน้าแก้ไขเต็มจอ (เดิม)
   - Esc / กดแท็บเดิม / ✕ = ปิดแผง · goTo ช่องค่าในข้อมูลออกแบบ → เปิดแผงข้อมูลออกแบบ
   ===================================================================== */
(function(){
'use strict';
const $=id=>document.getElementById(id);
const LS={get:(k,d)=>{ try{ const v=localStorage.getItem(k); return v==null?d:v; }catch(e){ return d; } },set:(k,v)=>{ try{ localStorage.setItem(k,v); }catch(e){} }};
let cur='';           // '' | 'in' | 'as'
const PANE={in:'spInTabs',as:'spAssign'};
function card(){ const s=$('spSvg'); return s&&s.closest('.card'); }
function place(){ const c=card(), bar=$('spMdlBar'); if(!c||!bar) return;
  const top=bar.offsetTop+bar.offsetHeight+4; Object.values(PANE).forEach(id=>{ const p=$(id); if(p) p.style.top=top+'px'; }); }
function paint(){
  Object.entries(PANE).forEach(([k,id])=>{ const p=$(id); if(!p) return; p.classList.add('sm-dockp'); p.classList.toggle('dock-on',cur===k); });
  document.querySelectorAll('#spMdlBar [data-dock]').forEach(b=>{ const on=b.dataset.dock===cur; b.classList.toggle('active',on); b.setAttribute('aria-expanded',on); });
  const x=$('smDockX'); if(x) x.hidden=!cur;
  const c=card(); if(c) c.classList.toggle('sm-docked',!!cur);
  const a=$('smAsLbl'), ed=window.SupportEditor; if(a){ const s=ed&&ed.sel; a.textContent=s?(ed.selJoint?'🔩 '+ed.selJoint:(ed.partTH?ed.partTH(s):s)):''; }
  place();
}
function open(k){ cur=PANE[k]?k:''; LS.set('spDock',cur); paint();
  if(k==='in'&&window.SupportLayout&&!SupportLayout.open) SupportLayout.setOpen(true); }
function close(){ open(''); }
function toggle(k){ open(cur===k?'':k); }
function build(){
  const bar=$('spMdlBar'), c=card(); if(!bar||!c||$('smDockTabs')||!$('spInTabs')||!$('spAssign')) return !!$('smDockTabs');
  c.classList.add('sm-dockhost');
  const g=document.createElement('div'); g.id='smDockTabs'; g.className='sm-dtabs'; g.setAttribute('role','tablist');
  g.innerHTML=`<button type="button" class="sm-dtab" data-dock="in" role="tab" data-tip="📝 ข้อมูลออกแบบ|เด้งแผงป้อนค่า: 1. ระยะ · จุดยึด · น้ำหนัก · 1ก. Load Case · 2. วัสดุ · หน้าตัด (3. จุดต่อ = ดับเบิลคลิกในรูป)">📝 ข้อมูลออกแบบ <span class="sm-car">▾</span></button>
    <button type="button" class="sm-dtab" data-dock="as" role="tab" data-tip="🎯 Assign|เด้งแผงกำหนดค่าของชิ้นที่เลือก — คลิก Member / แผ่นยึด / 🔩 ในรูป แผงนี้เด้งขึ้นเอง · ดับเบิลคลิก = หน้าแก้ไขเต็มจอ 3 ขั้น">🎯 Assign <small id="smAsLbl"></small> <span class="sm-car">▾</span></button>
    <button type="button" class="sm-dx" id="smDockX" data-dock-x="1" hidden data-tip="ปิดแผง|ซ่อนแผงป้อนค่า ให้เห็นรูป Model เต็ม (Esc)">✕</button>`;
  bar.insertBefore(g,bar.firstChild);
  g.addEventListener('click',e=>{ const b=e.target.closest('[data-dock]'); if(b){ toggle(b.dataset.dock); return; } if(e.target.closest('[data-dock-x]')) close(); });
  document.addEventListener('keydown',e=>{ if(e.key==='Escape'&&cur&&!(window.SupportEditor&&SupportEditor.isOpen)&&!document.querySelector('.ss-pop.open,.sm-pop.open,.sj-pop.open')) close(); });
  if(window.SupportEditor&&SupportEditor.onSelect) SupportEditor.onSelect(s=>{ if(s) open('as'); else paint(); });
  if(window.SupportLayout&&!SupportLayout.__dk){ SupportLayout.__dk=1; const st=SupportLayout.setTab;
    SupportLayout.setTab=function(k,quiet){ const r=st.apply(this,arguments); if(!quiet&&k!=='p3') open('in'); return r; }; }
  window.addEventListener('resize',place);
  cur=LS.get('spDock',''); if(!PANE[cur]) cur=''; paint();
  return true;
}
function hook(){
  if(window.SupportLoads&&!SupportLoads.__dk){ SupportLoads.__dk=1; const pa=SupportLoads.afterCompute;
    SupportLoads.afterCompute=function(){ const r=pa.apply(this,arguments); setTimeout(()=>{ build(); paint(); },0); return r; }; }
  const sat=window.showAppTab; if(typeof sat==='function'&&!sat._dk){ const fn=function(n){ const r=sat.apply(this,arguments); if(n==='support') setTimeout(()=>{ build(); place(); },0); return r; };
    Object.keys(sat).forEach(k=>{ fn[k]=sat[k]; }); fn._dk=1; window.showAppTab=fn; }
}
function init(){ hook(); build(); setTimeout(()=>{ hook(); build(); },0); }
window.SupportDock={open,close,toggle,build,get cur(){ return cur; }};
if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',init); else init();
})();
