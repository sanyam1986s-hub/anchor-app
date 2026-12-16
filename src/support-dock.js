/* =====================================================================
   v2.8 แท็บคำสั่งในแถบ Model: 📝 ข้อมูลออกแบบ · 🎯 Assign — กดแล้วเด้งแผงลงมาทับรูป Model
   - ข้อมูลออกแบบ (#spInTabs) และ Assign (#spAssign) ยังเป็นลูกของการ์ดแบบจำลองเหมือนเดิม
     แต่แสดงเป็นแผงลอย (popover) เมื่อกดแท็บ — รูป Model เต็มการ์ดเมื่อไม่ได้ป้อนค่า
   - คลิกชิ้นส่วนในรูป → แผง Assign เด้งเอง · ดับเบิลคลิก = หน้าแก้ไขเต็มจอ (เดิม)
   - Esc / กดแท็บเดิม / ✕ = ปิดแผง · goTo ช่องค่าในข้อมูลออกแบบ → เปิดแผงข้อมูลออกแบบ
   v2.8.3 รวมการป้อนค่าที่ซ้ำกันเหลือแท็บเดียว 📝 ป้อนค่า: แท็บย่อย 0. รูปแบบ·โหมด · 1 · 1ก · 2 · 🎯 ชิ้นที่เลือก
     (ยกเลิกแท็บ 🎯 Assign แยก · ปุ่ม 🆕 สร้าง/แก้ Model · popup ขั้น ①② ที่ป้อนค่าซ้ำ)
   v2.8.2 แท็บ 🏗️ สร้าง/แก้ไข Model: ย้ายการ์ดหัว "ระบบออกแบบ Support เหล็ก" (เลือกแบบ T1–T5 ·
     โหมดการทำงาน · 🖨️ พิมพ์) เข้าแผง #spMdlPane — หน้าหลักเหลือแค่รูป Model + ผลรายงาน
   ===================================================================== */
(function(){
'use strict';
const $=id=>document.getElementById(id);
const LS={get:(k,d)=>{ try{ const v=localStorage.getItem(k); return v==null?d:v; }catch(e){ return d; } },set:(k,v)=>{ try{ localStorage.setItem(k,v); }catch(e){} }};
let cur='', quiet=0, pend=0, pin=LS.get('spDockPin','0')==='1';  // v2.15.3 📌 ปักหมุด · เริ่มต้นซ่อนอัตโนมัติ   // '' | 'md' | 'in' | 'as'
function outsideOk(t){ return !!t.closest('[data-adock-pin],[data-dock-pin],[data-adock],[data-adock-x],[data-dock],[data-dock-x],[role="dialog"],.rb-dlg,.ce-dlg,#ceDlg,.ae-full,.se-full,.ap-pop,#ldPop,.spm-pop,.sw-pop,.oj-pop,.ss-pop,.sm-pop,.sj-pop,.ui-tip,.tip-pop,#spMountPop,#swPop,#ojPop'); }
const PANE={in:'spInTabs'};  // v2.8.3: แท็บป้อนค่าเดียว — 0. รูปแบบ·โหมด และ 🎯 ชิ้นที่เลือก เป็นแท็บย่อยในแผงนี้
function card(){ const s=$('spSvg'); return s&&s.closest('.card'); }
function place(){ const c=card(), bar=$('spMdlBar'); if(!c||!bar) return;
  const top=bar.offsetTop+bar.offsetHeight+4; Object.values(PANE).forEach(id=>{ const p=$(id); if(p) p.style.top=top+'px'; }); }
function paint(){
  Object.entries(PANE).forEach(([k,id])=>{ const p=$(id); if(!p) return; p.classList.add('sm-dockp'); p.classList.toggle('dock-on',cur===k); });
  document.querySelectorAll('#spMdlBar [data-dock]').forEach(b=>{ const on=b.dataset.dock===cur; b.classList.toggle('active',on); b.setAttribute('aria-expanded',on); });
  const x=$('smDockX'); if(x) x.hidden=!cur;
  const pb=$('smDockPin'); if(pb){ pb.classList.toggle('on',pin); pb.setAttribute('aria-pressed',pin); }
  const c=card(); if(c) c.classList.toggle('sm-docked',!!cur);
  const a=$('smAsLbl'), ed=window.SupportEditor; if(a){ const s=ed&&ed.sel; a.textContent=s?(ed.selJoint?'🔩 '+ed.selJoint:(ed.partTH?ed.partTH(s):s)):''; }
  place();
}
function open(k){ const sub={md:'p0',as:'as'}[k]; if(sub) k='in';
  cur=PANE[k]?k:''; LS.set('spDock',cur); paint();
  const SL=window.SupportLayout; if(cur==='in'&&SL){ if(!SL.open) SL.setOpen(true,true); if(sub&&SL.tab!==sub) SL.setTab(sub,true);
    if((sub||SL.tab)==='p0') setTimeout(()=>{ try{ window.dispatchEvent(new Event('resize')); }catch(e){} },0); } }
function close(){ open(''); }
function setPin(on){ pin=!!on; LS.set('spDockPin',pin?'1':'0'); if(pin&&!cur) open('in'); else paint(); }
function toggle(k){ open(cur===k?'':k); }
function build(){
  const bar=$('spMdlBar'), c=card(); if(!bar||!c||$('smDockTabs')||!$('spInTabs')||!$('spAssign')) return !!$('smDockTabs');
  c.classList.add('sm-dockhost'); mdlPane(c); if(window.SupportLayout&&SupportLayout.adopt) SupportLayout.adopt($('spAssign'),'as');
  const g=document.createElement('div'); g.id='smDockTabs'; g.className='sm-dtabs'; g.setAttribute('role','tablist');
  g.innerHTML=`<button type="button" class="sm-dtab" data-dock="in" role="tab" data-tip="📝 ป้อนค่า (แท็บเดียว)|เด้งแผงป้อนค่าทั้งหมด: 0. รูปแบบ · โหมด · 1. ระยะ · จุดยึด · น้ำหนัก · 1ก. Load Case · 2. วัสดุ · หน้าตัด · 🎯 ชิ้นที่เลือก (คลิกชิ้นส่วนในรูป) · 3. จุดต่อ = ดับเบิลคลิกในรูป">📝 ป้อนค่า <span class="sm-car">▾</span></button>
    <button type="button" class="sm-dx" id="smDockX" data-dock-x="1" hidden data-tip="ปิดแผง|ซ่อนแผงป้อนค่า ให้เห็นรูป Model เต็ม (Esc)">✕</button><button type="button" class="sm-dx sm-pin" id="smDockPin" data-dock-pin="1" aria-pressed="false" data-tip="📌 ปักหมุดแผงป้อนค่า|ปัก = แผงแสดงค้าง ไม่ซ่อนเมื่อคลิกในรูป/นอกแผง · ไม่ปัก = ซ่อนอัตโนมัติ (เริ่มต้น) — จำค่าไว้ในเครื่อง">📌</button>`;
  bar.insertBefore(g,bar.firstChild);
  g.addEventListener('click',e=>{ if(e.target.closest('[data-dock-pin]')){ setPin(!pin); return; } const b=e.target.closest('[data-dock]'); if(b){ toggle(b.dataset.dock); return; } if(e.target.closest('[data-dock-x]')) close(); });
  document.addEventListener('keydown',e=>{ if(e.key==='Escape'&&cur&&!(window.SupportEditor&&SupportEditor.isOpen)&&!document.querySelector('.ss-pop.open,.sm-pop.open,.sj-pop.open')) close(); });
  /* v2.9.8 คลิกนอกแผงป้อนค่า = ซ่อนแผงทันที (ค่าที่ป้อนยังอยู่) */
  document.addEventListener('pointerdown',e=>{ if(!cur||pin) return; const p=$('spInTabs'), t=e.target; if(!p||!t||!t.closest) return; if(p.contains(t)||outsideOk(t)) return; clearTimeout(pend); pend=0; if(t.closest('#spSvg .sp-mhit,#spSvg .sp-phit,#spSvg [data-spm-dbl],#spSvg .sp-jhit')) return; if(t.closest('canvas')){ pend=1; close(); return; } quiet=Date.now()+700; close(); },true);  // v2.9.9 กดในรูป: ถ้าเป็นการคลิกเลือกชิ้นส่วน → สลับไปแท็บ 🎯 แทนการปิด · คลิกที่ว่างในรูป → ปิดตามเดิม
  if(window.SupportEditor&&SupportEditor.onSelect) SupportEditor.onSelect(s=>{ if(s&&pend){ clearTimeout(pend); pend=0; open('as'); return; } if(s&&Date.now()>=quiet) open('as'); else paint(); });  // คลิกชิ้นส่วน → แท็บป้อนค่า · 🎯 ชิ้นที่เลือก
  if(window.SupportLayout&&!SupportLayout.__dk){ SupportLayout.__dk=1; const st=SupportLayout.setTab;
    SupportLayout.setTab=function(k,quiet){ const r=st.apply(this,arguments); if(!quiet&&k!=='p3') open('in'); return r; }; }
  window.addEventListener('resize',place);
  cur=LS.get('spDock',''); if(!PANE[cur]||!pin) cur=''; paint();
  return true;
}
/* v2.8.2: ย้ายเนื้อหาการ์ดหัว (เลือกรูปแบบ · โหมด · พิมพ์) เข้าแผง 🏗️ สร้าง/แก้ไข Model */
function mdlPane(c){
  let p=$('spMdlPane'); if(p) return p;
  const tp=$('spTpls'); if(!tp) return null;
  const hc=tp.closest('.card'); if(!hc||hc===c) return null;
  const strip=tp.parentNode&&tp.parentNode.classList.contains('sp-tstrip')?tp.parentNode:tp;
  const mb=hc.querySelector('.sp-modebar'), hint=$('spModeHint');
  p=document.createElement('div'); p.id='spMdlPane'; p.className='sm-mdlpane';
  p.innerHTML=`<div class="sm-mdhead"><b>🏗️ รูปแบบโครงสร้าง · โหมดการทำงาน — ระบบออกแบบ Support เหล็ก</b></div>
    <div class="sm-mdsec"><h4>① เปิดงาน <small>🆕 สร้างงานใหม่ · 📂 เปิดงานเดิม · ⚙️ / ดับเบิลคลิกแถบงาน = ตั้งค่างาน 2 ขั้น</small></h4><div class="sm-mdslot" data-slot="tpl"></div></div>
    <div class="sm-mdsec"><h4>② โหมดการทำงาน · พิมพ์</h4><div class="sm-mdslot" data-slot="mode"></div></div>`;
  if(!(window.SupportLayout&&SupportLayout.adopt&&SupportLayout.adopt(p,'p0'))){ const as=$('spAssign'); (as&&as.parentNode===c?as:c.querySelector('h2')).after(p); }
  { const sl=p.querySelector('[data-slot="tpl"]'), ob=$('ojBar'); if(ob) sl.appendChild(ob); sl.appendChild(strip); }  /* v2.9.5 แถบเปิดงานย้ายตามการ์ดชนิด */
  const ms=p.querySelector('[data-slot="mode"]'); if(mb){ const lb=mb.querySelector('.sp-mlabel'); if(lb) lb.remove(); ms.appendChild(mb); } if(hint) ms.appendChild(hint);
  /* การ์ดหัวว่างแล้ว → ซ่อน (ค่าทั้งหมดยังอยู่ในแผง ID เดิม) */
  if(![...hc.children].some(x=>x.tagName!=='H2')) hc.classList.add('sp-hdrgone');
  return p;
}
/* เปิดแผงที่มีเป้าหมายอยู่ (ใช้กับ goTo จากแถบสรุป) */
function reveal(el){ if(!el||!el.closest) return; const p=el.closest('.sm-dockp'); if(!p) return; const k=Object.keys(PANE).find(x=>PANE[x]===p.id); if(k&&cur!==k) open(k); }
function hook(){
  if(window.SupportLoads&&!SupportLoads.__dk){ SupportLoads.__dk=1; const pa=SupportLoads.afterCompute;
    SupportLoads.afterCompute=function(){ const r=pa.apply(this,arguments); setTimeout(()=>{ build(); paint(); },0); return r; }; }
  const sat=window.showAppTab; if(typeof sat==='function'&&!sat._dk){ const fn=function(n){ const r=sat.apply(this,arguments); if(n==='support') setTimeout(()=>{ build(); place(); },0); return r; };
    Object.keys(sat).forEach(k=>{ fn[k]=sat[k]; }); fn._dk=1; window.showAppTab=fn; }
}
function init(){ hook(); build(); setTimeout(()=>{ hook(); build(); },0); }
window.SupportDock={open,close,toggle,setPin,get pinned(){ return pin; },build,reveal,get cur(){ return cur; }};
if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',init); else init();
})();
