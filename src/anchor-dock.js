/* =====================================================================
   v2.9 หน้า Anchor ทำงานแบบเดียวกับ Support: แท็บป้อนค่าเดียว 📝 ในการ์ดรูป 2D/3D
   - การ์ด 1. ชนิด Anchor · วัสดุ / ⚓ โหมด · ผัง · ขอบคอนกรีต / 3. แรงกระทำ รวมเป็นแท็บย่อยในแผงเดียว
     (แผงเด้งลงมาทับรูป — หน้าหลักเหลือรูป 2D/3D + การ์ดผลตรวจแบบมีแท็บ)
   - คลิกชิ้นส่วนในผัง 2D / ภาพ 3D → แท็บย่อย 🎯 ชิ้นที่เลือก: ตั้งค่าของชิ้นนั้น
     (ช่องที่ไม่มีในแท็บอื่น เช่น ha พิกัด X/Y ของ Anchor ขนาดแผ่นเหล็ก) — ช่องที่มีอยู่แล้วในแท็บอื่น
     แสดงค่า + ปุ่มไปแก้ที่แท็บนั้น จึงไม่มีช่องป้อนค่าซ้ำซ้อน
   - ยกเลิกช่องซ้ำ: ขนาด Anchor และ h_ef ในการ์ด 1 (ป้อนที่ผัง Anchor ซึ่งมี 🔒/🔓) — ช่องจริงยังอยู่ (ซ่อน) ใช้คำนวณ
   - 🔍 หน้าแก้ไขเต็มจอ ย้ายเข้าแถบเครื่องมือของรูป (แถบเดียวกับ แสดงแรง/ป้าย/เส้นบอกระยะ)
   ไม่แตะการคำนวณ: ย้าย DOM เดิม (id เดิมทุกช่อง)
   ===================================================================== */
(function(){
'use strict';
const $=id=>document.getElementById(id);
const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const LS={get:(k,d)=>{ try{ const v=localStorage.getItem(k); return v==null?d:v; }catch(e){ return d; } },set:(k,v)=>{ try{ localStorage.setItem(k,v); }catch(e){} }};
const TABS=[['a1','⚓','1. ชนิด Anchor · วัสดุ'],['a2','🧱','2. ผัง Anchor · ขอบคอนกรีต · โหมด'],['a3','➡️','3. แรงกระทำ · Load Case'],['as','🎯','ชิ้นที่เลือก']];
let cur=LS.get('anDock',''), tab=LS.get('anInTab','a1'), quiet=0, pend=0, pin=LS.get('anDockPin','0')==='1';  // v2.15.3 📌 ปักหมุด · เริ่มต้นซ่อนอัตโนมัติ
/* ส่วนที่คลิกได้โดยไม่ซ่อนแผง: ปุ่มเปิดแผง · หน้าต่าง/popup ที่ลอยอยู่ · tooltip */
function outsideOk(t){ return !!t.closest('[data-adock-pin],[data-dock-pin],[data-adock],[data-adock-x],[data-dock],[data-dock-x],[role="dialog"],.rb-dlg,.ce-dlg,#ceDlg,.ae-full,.ap-pop,#ldPop,.spm-pop,.sw-pop,.oj-pop,.ss-pop,.sm-pop,.sj-pop,.ui-tip,.tip-pop'); }
const DUP=['anchorSize','hef'];   // ช่องซ้ำในการ์ด 1 → ป้อนที่ผัง Anchor (ly_size · ly_hef มี 🔒)

function host(){ return $('dualCard'); }
function cardOf(sel){ const el=document.querySelector('#anchorApp '+sel); return el&&el.closest('.card'); }
function place(){ const c=host(), bar=$('anMdlBar'), p=$('anInTabs'); if(!c||!bar||!p) return; p.style.top=(bar.offsetTop+bar.offsetHeight+4)+'px'; }
function paint(){
  const p=$('anInTabs'); if(!p) return;
  p.classList.toggle('dock-on',cur==='in');
  document.querySelectorAll('#anMdlBar [data-adock]').forEach(b=>{ const on=cur==='in'; b.classList.toggle('active',on); b.setAttribute('aria-expanded',on); });
  const x=$('anDockX'); if(x) x.hidden=!cur;
  const pb=$('anDockPin'); if(pb){ pb.classList.toggle('on',pin); pb.setAttribute('aria-pressed',pin); }
  const c=host(); if(c) c.classList.toggle('sm-docked',!!cur);
  const ed=window.AnchorEditor, l=$('anAsLbl'); if(l) l.textContent=ed&&ed.sel?ed.PART_TH(ed.sel):'';
  place();
}
function setTab(k,quiet){ if(!TABS.some(t=>t[0]===k)) k='a1'; tab=k; if(!quiet) LS.set('anInTab',k);
  document.querySelectorAll('#anInTabs .sp-intab').forEach(b=>{ const on=b.dataset.ain===k; b.classList.toggle('active',on); b.setAttribute('aria-selected',on); });
  document.querySelectorAll('#anInBody > .sp-inpane').forEach(c=>c.classList.toggle('sp-tabhide',c.dataset.inpane!==k));
  if(k==='as') assign(); }
function open(k){ if(k&&k!=='in'){ setTab(k,true); k='in'; } cur=k==='in'?'in':''; LS.set('anDock',cur); paint();
  if(cur&&tab==='as') assign(); if(cur) setTimeout(()=>{ try{ window.dispatchEvent(new Event('resize')); }catch(e){} },0); }
function close(){ open(''); }
function setPin(on){ pin=!!on; LS.set('anDockPin',pin?'1':'0'); if(pin&&!cur) open('in'); else paint(); }
function toggle(){ open(cur?'':'in'); }

/* คอลัมน์เดิมที่ว่างแล้ว → ซ่อน (คอลัมน์ที่เหลือแต่การ์ดต้นฉบับซ่อน .ae-src ซ่อนเฉพาะบนจอ — ตอนพิมพ์ยังพิมพ์ผัง/รูปตัดได้) */
function emptyCols(){ document.querySelectorAll('#anchorApp .grid>div').forEach(col=>{ const ch=[...col.children];
  if(!ch.length) col.classList.add('sp-emptycol'); else if(ch.every(x=>x.classList.contains('ae-src'))) col.classList.add('an-emptycol'); });
  const g=document.querySelector('#anchorApp .grid'); if(g) g.classList.add('sp-onecol'); }
function build(){
  const c=host(); if(!c||$('anInTabs')) return !!$('anInTabs');
  const c1=cardOf('#anchorType'), c3=cardOf('#lcTable'), mc=$('anchorModeCard'); if(!c1||!c3||!mc) return false;
  c.classList.add('sm-dockhost');
  /* แถบคำสั่งของรูป: 📝 ป้อนค่า ▾ · ✕ */
  const bar=document.createElement('div'); bar.id='anMdlBar'; bar.className='sm-bar an-mdlbar';
  bar.innerHTML=`<div class="sm-dtabs" role="tablist"><button type="button" class="sm-dtab" data-adock="in" role="tab" data-tip="📝 ป้อนค่า (แท็บเดียว)|เด้งแผงป้อนค่าทั้งหมดของ Anchor: 1. ชนิด · วัสดุ · 2. ผัง Anchor · ขอบคอนกรีต · โหมด · 3. แรงกระทำ · 🎯 ชิ้นที่เลือก (คลิกชิ้นส่วนในรูป)">📝 ป้อนค่า <span class="sm-car">▾</span></button>
     <button type="button" class="sm-dx" id="anDockX" hidden data-adock-x="1" data-tip="ปิดแผง|ซ่อนแผงป้อนค่า ให้เห็นรูป 2D/3D เต็ม (Esc)">✕</button><button type="button" class="sm-dx sm-pin" id="anDockPin" data-adock-pin="1" aria-pressed="false" data-tip="📌 ปักหมุดแผงป้อนค่า|ปัก = แผงแสดงค้าง ไม่ซ่อนเมื่อคลิกในรูป/นอกแผง · ไม่ปัก = ซ่อนอัตโนมัติ (เริ่มต้น) — จำค่าไว้ในเครื่อง">📌</button></div>
     <span class="hint an-mdlhint">คลิกชิ้นส่วนในรูป = ตั้งค่าชิ้นนั้น · ดับเบิลคลิก = หน้าแก้ไขเต็มจอ</span>`;
  const h=c.querySelector('h2'); if(h) h.after(bar); else c.prepend(bar);
  /* แผงป้อนค่า (แท็บย่อย) */
  const box=document.createElement('div'); box.id='anInTabs'; box.className='sp-intabs sm-dockp an-intabs';
  box.innerHTML=`<div class="sp-inhead"><b class="sp-intitle">📝 ป้อนค่า — Anchor to Concrete</b>
     <div class="sp-inbar" role="tablist">${TABS.map(([k,ic,t])=>`<button type="button" class="sp-intab" role="tab" data-ain="${k}" data-tip="${esc(t)}|แสดงเฉพาะส่วนนี้ — ค่าที่ป้อนในแท็บอื่นยังใช้คำนวณตามเดิม"><span>${ic}</span> ${esc(t)}${k==='as'?' <small id="anAsLbl"></small>':''}</button>`).join('')}</div></div>
   <div class="sp-inbody" id="anInBody"></div>`;
  bar.after(box);
  const as=document.createElement('div'); as.id='anAssign'; as.className='card an-assign';
  const body=$('anInBody'); [['a1',c1],['a2',mc],['a3',c3],['as',as]].forEach(([k,el])=>{ el.dataset.inpane=k; el.classList.add('sp-inpane'); body.appendChild(el); });
  dupHide(c1);
  /* คอลัมน์ว่าง → ซ่อน */
  emptyCols();
  box.addEventListener('click',e=>{ const t=e.target.closest('[data-ain]'); if(t){ setTab(t.dataset.ain); return; } });
  bar.addEventListener('click',e=>{ if(e.target.closest('[data-adock-pin]')){ setPin(!pin); return; } if(e.target.closest('[data-adock]')){ toggle(); return; } if(e.target.closest('[data-adock-x]')) close(); });
  as.addEventListener('click',onAssignClick); as.addEventListener('input',onMir); as.addEventListener('change',onMir);
  /* v2.9.8 คลิกนอกแผงป้อนค่า = ซ่อนแผงทันที (ค่าที่ป้อนยังอยู่) · คลิกเลือกชิ้นส่วนในครั้งเดียวกันจะไม่เปิดแผงกลับ */
  document.addEventListener('pointerdown',e=>{ if(!cur||pin) return; const p=$('anInTabs'), t=e.target; if(!p||!t||!t.closest) return; if(p.contains(t)||outsideOk(t)) return; clearTimeout(pend); pend=0; if(t.closest('.ae-hit [data-part]')) return; if(t.closest('canvas')){ pend=1; close(); return; } quiet=Date.now()+700; close(); },true);  // v2.9.9 กดในรูป: ถ้าเป็นการคลิกเลือกชิ้นส่วน → สลับไปแท็บ 🎯 แทนการปิด · คลิกที่ว่างในรูป → ปิดตามเดิม
  document.addEventListener('ae-select',e=>{ if(e.detail){ if(pend){ clearTimeout(pend); pend=0; open('as'); return; } if(Date.now()<quiet){ paint(); return; } open('as'); } else { paint(); if(tab==='as') assign(); } });
  document.addEventListener('keydown',e=>{ if(e.key==='Escape'&&cur&&!(window.AnchorEditor&&AnchorEditor.isOpen)&&!(window.AnchorEditor&&AnchorEditor.sel)&&!document.querySelector('.rb-dlg.open,#ldPop')) close(); });
  let tm=0; const resync=()=>{ clearTimeout(tm); tm=setTimeout(()=>{ if(cur&&tab==='as') sync(); },60); };
  document.addEventListener('input',resync); document.addEventListener('change',resync);
  window.addEventListener('resize',place);
  setTab(tab,true); if(cur!=='in'||!pin) cur=''; paint();
  return true;
}
/* ช่องซ้ำในการ์ด 1 → ซ่อน + บอกว่าป้อนที่ไหน */
function dupHide(c1){
  DUP.forEach(id=>{ const f=$(id)&&$(id).closest('.field'); if(f) f.classList.add('an-dupgone'); });
  if(!c1.querySelector('.an-dupnote')){ const n=document.createElement('p'); n.className='hint an-dupnote';
    n.innerHTML='ขนาด Anchor และระยะฝัง h<sub>ef</sub> ป้อนที่แท็บ <button type="button" class="small-btn" data-ain-go="a2">🧱 2. ผัง Anchor</button> (มี 🔒 ล็อก / 🔓 ให้โปรแกรมเลือก) — ไม่ต้องป้อนซ้ำที่นี่';
    const h=c1.querySelector('h2'); (h||c1.firstChild).after(n);
    n.addEventListener('click',e=>{ const b=e.target.closest('[data-ain-go]'); if(b) setTab(b.dataset.ainGo); }); }
}

/* ---------------- 🎯 ชิ้นที่เลือก ---------------- */
const MIR=(id,lab,unit)=>{ const o=$(id); if(!o) return ''; return `<label class="ae-f"><span>${lab}${unit?` <i>${unit}</i>`:''}</span><input type="number" step="${o.step||'any'}" data-amir="${id}" placeholder="${esc(o.placeholder||'')}"></label>`; };
const BOLT=(i,ax)=>`<label class="ae-f"><span>${ax.toUpperCase()} <i>cm</i></span><input type="number" step="0.5" data-abolt="${i}" data-ax="${ax}"></label>`;
const VAL=id=>{ const o=$(id); if(!o) return '—'; if(o.tagName==='SELECT'){ const op=o.options[o.selectedIndex]; return op?op.textContent:o.value; } return o.value===''?'—':o.value; };
const GO=(k,t)=>`<button type="button" class="small-btn" data-ain-go="${k}">✏️ ${t}</button>`;
function rows(){ return [...document.querySelectorAll('#coordTable tbody tr')]; }
function assign(){
  const as=$('anAssign'); if(!as) return; const ed=window.AnchorEditor, s=ed&&ed.sel;
  const head=t=>`<h2>🎯 ${t}</h2>`;
  if(!s){ as.innerHTML=head('ยังไม่ได้เลือกชิ้นส่วน')+`<p class="hint">คลิกชิ้นส่วนในผัง 2D / ภาพ 3D (คอนกรีต · แผ่นเหล็ก · Anchor แต่ละดอก) เพื่อตั้งค่าของชิ้นนั้นที่นี่ · ดับเบิลคลิก = หน้าแก้ไขเต็มจอ</p>
     <div class="an-pick">${[['concrete','🧱 คอนกรีตรองรับ'],['plate','▭ แผ่นเหล็ก'],['bolt:0','⚓ Anchor #1']].map(([k,t])=>`<button type="button" class="action-btn" data-an-sel="${k}">${t}</button>`).join('')}</div>`; return; }
  let b='';
  if(s==='concrete') b=`<div class="ae-fs">${MIR('ha','ความหนาคอนกรีต ha','cm')}</div>
     <p class="an-ro">ขอบ ซ้าย/ขวา/บน/ล่าง = <b>${['L','R','T','B'].map(k=>VAL('ly_d'+k)).join(' / ')}</b> cm ${GO('a2','แก้ระยะขอบ')}</p>
     <p class="an-ro">f'c = <b>${VAL('fc')}</b> ksc · สภาพ: <b>${esc(VAL('concreteCond'))}</b> ${GO('a1','แก้ f\'c · สภาพคอนกรีต')}</p>`;
  else if(s==='plate') b=`<div class="ae-fs">${MIR('p3B','แผ่นเหล็ก B ตามแกน X','cm')}${MIR('p3N','แผ่นเหล็ก N ตามแกน Y','cm')}</div>
     <p class="hint">ว่าง = อัตโนมัติ (ครอบ Anchor + ขอบแผ่น)</p><p class="an-ro">ความหนา t = <b>${VAL('p3T')}</b> cm ${GO('a2','แก้ความหนาแผ่น')}</p>`;
  else if(/^bolt:/.test(s)){ const i=+s.split(':')[1];
    b=`<div class="ae-fs">${BOLT(i,'x')}${BOLT(i,'y')}</div><p class="hint">พิกัดจากศูนย์กลางคอนกรีตรองรับ (ค่าเดียวกับตารางพิกัดในหน้าแก้ไขเต็มจอ)</p>
     <p class="an-ro">ชนิด <b>${esc(VAL('anchorType'))}</b> · ขนาด <b>${esc(VAL('anchorSize'))}</b> · h<sub>ef</sub> <b>${VAL('hef')}</b> cm (ใช้กับทุกดอก) ${GO('a1','แก้ชนิด · วัสดุ')} ${GO('a2','แก้ขนาด · hef')}</p>`; }
  else b=`<p class="hint">ชิ้นส่วนเหล็กที่ยึดมาจากหน้า Support (ปุ่ม 🚀 ส่งตรวจ Anchor) — แก้หน้าตัดที่หน้า Support · แสดงในภาพ 3D</p>`;
  const st=ed.state?ed.state():null;
  as.innerHTML=head(esc(ed.PART_TH(s)))+b+`<p class="an-ro">${st?(st.ok?'<span class="an-ok">✅ ผ่านทุกข้อ</span>':'<span class="an-ng">❌ '+esc(st.msg||'มีรายการไม่ผ่าน')+'</span>'):''}</p>
     <div class="an-pick"><button type="button" class="action-btn primary" data-an-full="1">🔍 แก้ไขเต็มจอที่ชิ้นนี้</button><button type="button" class="action-btn" data-an-sel="">✖ ยกเลิกการเลือก</button></div>`;
  sync();
}
function sync(){ const as=$('anAssign'); if(!as) return; const rs=rows();
  as.querySelectorAll('[data-amir]').forEach(m=>{ const o=$(m.dataset.amir); if(o&&m!==document.activeElement) m.value=o.value; });
  as.querySelectorAll('[data-abolt]').forEach(m=>{ const r=rs[+m.dataset.abolt], o=r&&r.querySelector('.b'+m.dataset.ax); if(o&&m!==document.activeElement) m.value=o.value; }); }
function onMir(e){ const m=e.target; let o=null;
  if(m.dataset.amir) o=$(m.dataset.amir);
  else if(m.dataset.abolt!=null){ const r=rows()[+m.dataset.abolt]; o=r&&r.querySelector('.b'+m.dataset.ax); }
  if(!o) return; e.stopPropagation(); o.value=m.value; o.dispatchEvent(new Event(e.type,{bubbles:true})); }
function onAssignClick(e){
  const g=e.target.closest('[data-ain-go]'); if(g){ setTab(g.dataset.ainGo); return; }
  const s=e.target.closest('[data-an-sel]'); if(s&&window.AnchorEditor){ AnchorEditor.select(s.dataset.anSel||null); if(!s.dataset.anSel){ setTab('as'); } return; }
  if(e.target.closest('[data-an-full]')&&window.AnchorEditor) AnchorEditor.open(AnchorEditor.sel); }

/* 🔍 เข้าแถบเครื่องมือของรูป */
function moveZoom(){ const dt=$('dualTools'), c=host(); if(!dt||!c) return; const b=c.querySelector('h2 .ae-open-btn[data-ae-open="1"]'); if(b) dt.prepend(b); }
/* goTo จากแถบค่าสรุป: เปิดแผง + แท็บย่อยที่มีเป้าหมาย */
function reveal(el){ if(!el||!el.closest) return false; const p=el.closest('#anInBody > .sp-inpane'); if(!p) return false; setTab(p.dataset.inpane,true); if(!cur) open('in'); return true; }
function hook(){
  const sat=window.showAppTab; if(typeof sat==='function'&&!sat._ad){ const fn=function(n){ const r=sat.apply(this,arguments); if(n==='anchor') setTimeout(()=>{ init1(); place(); },0); return r; };
    Object.keys(sat).forEach(k=>{ fn[k]=sat[k]; }); fn._ad=1; window.showAppTab=fn; }
}
function init1(){ build(); moveZoom(); }
function init(){ hook(); init1(); setTimeout(()=>{ hook(); init1(); },0); setTimeout(init1,300); }
window.AnchorDock={open,close,toggle,setTab,setPin,get pinned(){ return pin; },reveal,build,assign,get cur(){ return cur; },get tab(){ return tab; }};
if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',init); else init();
})();
