/* ==========================================================================
   SUPPORT LAYOUT v1.0 (v2.5.2) — จัดหน้า Support ใหม่
   - แถบรูปแบบมาตรฐาน (T1–T5 …) = แท็บหลัก เลื่อนซ้าย/ขวาได้ (◀ ▶ / ลาก / ล้อเมาส์) รองรับรูปแบบเพิ่มในอนาคต
   - การ์ด 1 · 1ก · 2 · 3 รวมเป็นเมนูแท็บ "ข้อมูลออกแบบ" แสดงทีละแท็บ · ปุ่ม ▲ ซ่อน / ▼ แสดง
   - ใต้แบบจำลอง 2D: การ์ดผลตรวจ เลือกแสดง "ย่อ" (Ratio ทุกรายการ + รายการไม่ผ่าน + คำแนะนำแก้ไข + ปุ่มแก้/ปรับอัตโนมัติ)
     หรือ "ละเอียด" (ผลออกแบบ + ตารางผลตรวจรวม + แรงปฏิกิริยาที่จุดรองรับ)
   - การ์ดล่าง: ผลการออกแบบและรายการคำนวณ — สมการ + แทนค่า + ผล
   ไม่แตะการคำนวณ: ย้าย DOM เดิม (id เดิมทุกช่อง) เท่านั้น
   ========================================================================== */
(function(){
'use strict';
const $=id=>document.getElementById(id);
const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const f3=v=>isFinite(v)?(+v).toFixed(3):'—';
const LS={get:(k,d)=>{ try{ const v=localStorage.getItem(k); return v==null?d:v; }catch(e){ return d; } },set:(k,v)=>{ try{ localStorage.setItem(k,v); }catch(e){} }};
/* v2.8.3: แท็บป้อนค่าเดียว — 0. รูปแบบ·โหมด (เดิมการ์ดหัว) และ 🎯 ชิ้นที่เลือก (เดิมแผง Assign) รวมเข้ามาเป็นแท็บย่อย */
const TABS=[['p0','🏗️','0. รูปแบบ · โหมด'],['p1','📏','1. ระยะ · จุดยึด · น้ำหนัก'],['p1a','🧮','1ก. Load Case · Combination · แรงบน Member'],['p2','🔩','2. วัสดุ · หน้าตัดเหล็ก'],['as','🎯','ชิ้นที่เลือก (Assign)']];
/* v2.8: 3. จุดต่อ (แผ่นยึด · รอยเชื่อม · Bolt) ย้ายเข้าไปในรูป Model — ดับเบิลคลิกแผ่นยึด ▭ / 🔩 ในรูป → หน้าแก้ไข + เลือกรูปแบบของจุดนั้น
   การ์ดเดิมยังอยู่ (ซ่อน) เพื่อเก็บค่าที่ใช้คำนวณ — หน้าแก้ไขใช้ช่องสะท้อน (mirror) ของการ์ดนี้ */
const JT=['p3','🧷','3. จุดต่อ · แผ่นยึด · รอยเชื่อม · Bolt'];
function firstPlate(){ const U=window.SupportUI, l=U&&U._st&&U._st.last; const p=l&&l.pcs&&l.pcs[0]; return p?'plate:'+(p.node||(p.nodes||[])[0]||'A'):'plate:A'; }
function openJoint(st0){ if(window.SupportEditor) SupportEditor.open(firstPlate(),st0||1); }
let tab=LS.get('spInTab','p1'), open=LS.get('spInOpen','1')!=='0', view=LS.get('spResView','brief');

function cardWith(sel){ const el=document.querySelector('#supportApp '+sel); return el&&el.closest('.card'); }
function build(){
  const root=$('supportApp'); if(!root||$('spInTabs')||!$('spParams')) return false;
  /* ---- แท็บรูปแบบมาตรฐาน เลื่อนซ้าย/ขวา ---- */
  const tp=$('spTpls'); if(tp&&!tp.parentNode.classList.contains('sp-tstrip')){
    const w=document.createElement('div'); w.className='sp-tstrip'; tp.before(w);
    w.innerHTML='<button type="button" class="sp-tnav" data-tnav="-1" data-tip="เลื่อนแท็บไปทางซ้าย|ดูรูปแบบก่อนหน้า">◀</button><button type="button" class="sp-tnav" data-tnav="1" data-tip="เลื่อนแท็บไปทางขวา|ดูรูปแบบถัดไป">▶</button>';
    w.insertBefore(tp,w.lastChild); tp.classList.add('sp-ttabs');
    w.addEventListener('click',e=>{ const b=e.target.closest('[data-tnav]'); if(b) tp.scrollBy({left:+b.dataset.tnav*Math.max(220,tp.clientWidth*0.7),behavior:'smooth'}); });
    tp.addEventListener('wheel',e=>{ if(Math.abs(e.deltaY)>Math.abs(e.deltaX)&&tp.scrollWidth>tp.clientWidth){ tp.scrollLeft+=e.deltaY; e.preventDefault(); } },{passive:false});
    tp.addEventListener('scroll',paintNav); window.addEventListener('resize',paintNav);
  }
  /* ---- เมนูแท็บข้อมูลออกแบบ (การ์ด 1 · 1ก · 2 · 3) ---- */
  const cards={p1:cardWith('#spParams'),p1a:$('spLoadDefs'),p2:cardWith('#sp_mat'),p3:cardWith('#sp_pB')};
  if(Object.values(cards).some(c=>!c)) return false;
  const box=document.createElement('div'); box.className='sp-intabs'; box.id='spInTabs';
  box.innerHTML=`<div class="sp-inhead"><b class="sp-intitle">📝 ป้อนค่า</b>
     <div class="sp-inbar" role="tablist">${TABS.map(([k,ic,t])=>`<button type="button" class="sp-intab" role="tab" data-in="${k}" data-tip="${esc(t)}|แสดงเฉพาะการ์ดนี้ — ค่าที่ป้อนในแท็บอื่นยังใช้คำนวณตามเดิม"><span>${ic}</span> ${esc(t)}${k==='as'?' <small id="smAsLbl"></small>':''}</button>`).join('')}<button type="button" class="sp-intab sp-injt" data-injt="1" data-tip="3. จุดต่อ อยู่ในรูป Model|ดับเบิลคลิกแผ่นยึด ▭ / รอยเชื่อม หรือสัญลักษณ์ 🔩 ในรูป → หน้าแก้ไข: ① เลือกรูปแบบของจุดนั้น ② ป้อน/แก้ค่า ③ ตรวจ · ใช้ — กดปุ่มนี้เพื่อเปิดแผ่นยึดจุดแรก"><span>${JT[1]}</span> ${esc(JT[2])} <small>(ดับเบิลคลิกในรูป)</small></button></div>
     <button type="button" class="sp-intog" data-intog="1" data-tip="ซ่อน / แสดงข้อมูลออกแบบ|ย่อเมนูเพื่อดูแบบจำลองและผลตรวจได้กว้างขึ้น"></button></div>
   <div class="sp-inbody" id="spInBody"></div>`;
  /* v2.7: ข้อมูลออกแบบอยู่ในการ์ดแบบจำลองและผลวิเคราะห์ 2D (ใต้หัวการ์ด) */
  const mc=cardWith('#spSvg'), mh=mc&&mc.querySelector('h2'), oldCol=cards.p1.parentElement;
  if(mh) mh.after(box); else cards.p1.before(box); const body=$('spInBody');
  Object.entries(cards).forEach(([k,c])=>{ c.dataset.inpane=k; c.classList.add('sp-inpane'); if(k==='p3') c.classList.add('sp-jtpane'); body.appendChild(c); });
  /* คอลัมน์ซ้ายเดิมว่างแล้ว → ซ่อน และให้การ์ดแบบจำลองเต็มความกว้าง */
  if(oldCol&&oldCol!==mc&&!oldCol.children.length&&oldCol.parentElement&&oldCol.parentElement.classList.contains('grid')){ oldCol.classList.add('sp-emptycol'); oldCol.parentElement.classList.add('sp-onecol'); }
  box.addEventListener('click',e=>{ if(e.target.closest('[data-injt]')){ openJoint(1); return; } const t=e.target.closest('[data-in]'); if(t){ setTab(t.dataset.in); return; } if(e.target.closest('[data-intog]')) setOpen(!open); });
  /* ---- การ์ดผลตรวจใต้แบบจำลอง: ย่อ / ละเอียด ---- */
  const model=cardWith('#spSvg'), verdict=cardWith('#spVerdict');
  const rc=document.createElement('div'); rc.className='card'; rc.id='spResCard';
  rc.innerHTML=`<h2>✅ ผลการตรวจสอบรวม · แรงปฏิกิริยา · รายการคำนวณ</h2>
   <div class="viewbar sp-resbar"><button type="button" class="viewbtn" data-rv="brief" data-tip="แสดงแบบย่อ|Ratio ทุกรายการ + รายการไม่ผ่าน + คำแนะนำแก้ไข และปุ่มปรับค่า">⚡ ย่อ — Ratio + รายการแก้ไข</button><button type="button" class="viewbtn" data-rv="full" data-tip="แสดงแบบละเอียด|ผลออกแบบ ตารางผลตรวจรวม และแรงปฏิกิริยาที่จุดรองรับทุกชุดแรง">📑 ละเอียด — ผลตรวจรวม + แรงปฏิกิริยา</button><button type="button" class="viewbtn" data-rv="calc" data-tip="รายการคำนวณ|สมการ + แทนค่า + ผล ของทุกรายการตรวจ (เดิมเป็นการ์ดแยกด้านล่าง)">🧾 รายการคำนวณ — สมการ + แทนค่า</button></div>
   <div id="spResBrief" class="sp-brief"></div><div id="spResFull"></div><div id="spResCalc"></div>`;
  model.after(rc);
  rc.insertBefore($('spVerdict'),$('spResBrief'));
  $('spResFull').append($('spSummary'),$('spReact'));
  if(verdict&&verdict!==rc&&!verdict.querySelector('#spVerdict')) verdict.remove();
  rc.addEventListener('click',e=>{ const v=e.target.closest('[data-rv]'); if(v){ setView(v.dataset.rv); return; }
    const ed=e.target.closest('[data-sb-edit]'); if(ed&&window.SupportEditor){ const k=ed.dataset.sbEdit; if(k==='fnd'&&window.SupportFound){ SupportFound.open(); return; } SupportEditor.open(k==='dev'?undefined:k==='defl'||k==='joint'?undefined:k); return; }
    if(e.target.closest('[data-sb-auto]')&&window.SupportEditor&&SupportEditor.auto){ SupportEditor.auto(); setTimeout(brief,30); } });
  /* ---- การ์ดล่าง: ผลการออกแบบและรายการคำนวณ ---- */
  const dc=cardWith('#spDetail'); if(dc){ const h=dc.querySelector('h2'); if(h) h.textContent='📑 ผลการออกแบบและรายการคำนวณ — สมการ + แทนค่า + ผล'; dc.id=dc.id||'spCalcCard';
    /* v2.9: ผลตรวจเป็นการ์ดเดียวมีแท็บ — รายการคำนวณย้ายเข้าแท็บ 🧾 */
    dc.classList.add('sp-calcin'); $('spResCalc').appendChild(dc); }
  new MutationObserver(()=>brief()).observe($('spVerdict'),{childList:true,characterData:true,subtree:true,attributes:true});
  setTab(tab,true); setOpen(open,true); setView(view,true); brief(); paintNav();
  return true;
}
function paintNav(){ const tp=$('spTpls'); if(!tp) return; const w=tp.parentNode; if(!w.classList.contains('sp-tstrip')) return;
  const over=tp.scrollWidth>tp.clientWidth+2; w.classList.toggle('over',over);
  const [l,r]=w.querySelectorAll('.sp-tnav'); if(l) l.disabled=!over||tp.scrollLeft<=1; if(r) r.disabled=!over||tp.scrollLeft+tp.clientWidth>=tp.scrollWidth-1;
  const a=tp.querySelector('.sp-tpl.active'); if(a&&over&&!tp._ae){ tp._ae=1; a.scrollIntoView&&a.scrollIntoView({block:'nearest',inline:'center'}); } }
function setTab(k,quiet){ if(k==='p3'){ if(!quiet) openJoint(2); return; } if(!TABS.some(t=>t[0]===k)) k='p1'; tab=k; if(!quiet) LS.set('spInTab',k);
  document.querySelectorAll('#spInTabs .sp-intab').forEach(b=>{ const on=b.dataset.in===k; b.classList.toggle('active',on); b.setAttribute('aria-selected',on); });
  document.querySelectorAll('#spInBody > .sp-inpane').forEach(c=>c.classList.toggle('sp-tabhide',c.dataset.inpane!==k));
  if(!open&&!quiet) setOpen(true); }
/* v2.8.3: รับแผง (สร้างโดยโมดูลอื่น) เข้าเป็นแท็บย่อยของแท็บป้อนค่าเดียว */
function adopt(el,k){ const body=$('spInBody'); if(!body||!el) return false; el.dataset.inpane=k; el.classList.add('sp-inpane'); el.classList.remove('sm-dockp','dock-on');
  if(k==='p0') body.prepend(el); else body.appendChild(el); el.classList.toggle('sp-tabhide',k!==tab); return true; }
function setOpen(v,quiet){ open=!!v; if(!quiet) LS.set('spInOpen',open?'1':'0'); const b=$('spInTabs'); if(!b) return;
  b.classList.toggle('closed',!open); const t=b.querySelector('.sp-intog'); if(t) t.textContent=open?'▲ ซ่อน':'▼ แสดง'; }
function setView(v,quiet){ view=v==='full'||v==='calc'?v:'brief'; if(!quiet) LS.set('spResView',view);
  document.querySelectorAll('#spResCard [data-rv]').forEach(b=>b.classList.toggle('active',b.dataset.rv===view));
  const B=$('spResBrief'), F=$('spResFull'), C=$('spResCalc'); if(B) B.hidden=view!=='brief'; if(F) F.hidden=view!=='full'; if(C) C.hidden=view!=='calc';
  const V=$('spVerdict'); if(V) V.hidden=view==='calc'; }
/* คำแนะนำแก้ไขตามชนิดรายการ (เรียงจากวิธีที่ได้ผลมากสุด) */
function advice(k,mode){
  if(/^mem:/.test(k)) return mode==='design'?'หน้าตัดในคลังยังไม่พอ — ลดระยะยื่น/แรง หรือเพิ่มเหล็กยึดรั้ง (Tie) · เปลี่ยนชนิดเหล็กให้ F<sub>y</sub> สูงขึ้น':'เพิ่มขนาดหน้าตัด หรือหมุนเป็นแกนหลัก (⇕ เอวอยู่ในระนาบดัด) · หรือกด ⚙️ ให้โปรแกรมเลือกหน้าตัด (โหมดออกแบบ)';
  if(k==='defl') return 'เพิ่มหน้าตัดแขนให้ I มากขึ้น หรือลดระยะยื่น · เกณฑ์ L/'+((($('sp_dlim')||{}).value)||180);
  if(/^plate:/.test(k)) return 'เพิ่มความหนาแผ่น t<sub>p</sub> หรือขนาด B×N · เพิ่มจำนวน Anchor/ระยะขอบ · รอยเชื่อม: เพิ่มขนาด w หรือใช้ลวดเชื่อม F<sub>EXX</sub> สูงขึ้น';
  if(k==='fnd') return 'เปิด 🏛️ เสา คสล. + ฐานราก แล้วกด ⚙️ ออกแบบอัตโนมัติ · หรือเพิ่มขนาดเสา/เหล็กยืน · ขยายฐาน/เพิ่มความหนา · เพิ่มจำนวนเข็ม';
  if(k==='dev') return 'เปลี่ยนขนาดอุปกรณ์รับท่อ (Rod/Clamp/U-bolt) หรือเพิ่มจำนวนจุดแขวน/ค้ำยัน';
  if(k==='joint') return 'เพิ่มขนาด/จำนวน Bolt หรือความหนา Gusset ที่จุดต่อ';
  return '';
}
function brief(){
  const B=$('spResBrief'); if(!B||!window.SupportEditor) return;
  const st=SupportEditor.state(), U=window.SupportUI, mode=U&&U._st?U._st.mode:'';
  if(!st.rows.length){ B.innerHTML='<p class="hint">ยังไม่มีผลคำนวณ</p>'; return; }
  const cls=v=>v>1+1e-9?'r-ng':v>0.9?'r-w':'r-ok';
  const row=x=>`<tr class="${x.v>1+1e-9?'bad':''}"><td style="text-align:left">${esc(x.t)}</td><td class="hint" style="text-align:left">${esc(x.c)}</td><td><span class="sp-bar"><i class="${cls(x.v)}" style="width:${Math.min(100,x.v*100).toFixed(0)}%"></i></span></td><td class="${cls(x.v)}"><b>${f3(x.v)}</b></td></tr>`;
  const bad=st.bad, near=st.rows.filter(x=>x.v>0.9&&x.v<=1+1e-9);
  B.innerHTML=`<table class="sp-table sp-brt"><thead><tr><th>รายการ</th><th>เกณฑ์ / ชุดแรงวิกฤต</th><th></th><th>Ratio</th></tr></thead><tbody>${st.rows.map(row).join('')}</tbody></table>
   ${bad.length?`<div class="sp-fixbox ng"><b>❌ ไม่ผ่าน ${bad.length} รายการ — คำแนะนำแก้ไข</b><ul>${bad.map(x=>`<li><b>${esc(x.t)}</b> Ratio ${f3(x.v)} &gt; 1.0 — ${advice(x.k,mode)} <button type="button" class="small-btn" data-sb-edit="${esc(x.k)}" data-tip="แก้ไขรายการนี้|เปิดหน้าแก้ไขเต็มจอที่ชิ้นส่วนนี้ พร้อม Ratio สด">✏️ แก้ไข</button></li>`).join('')}</ul>
      <button type="button" class="action-btn primary" data-sb-auto="1" data-tip="ปรับแก้อัตโนมัติ|ปลดล็อกเฉพาะช่องของรายการที่ไม่ผ่าน แล้วให้โปรแกรมออกแบบใหม่จนผ่าน">⚙️ ปรับค่าอัตโนมัติให้ผ่าน</button></div>`
     :`<div class="sp-fixbox ok"><b>✅ ผ่านทุกรายการ</b>${near.length?` · ใกล้เกณฑ์ (0.9–1.0): ${near.map(x=>esc(x.t)+' '+f3(x.v)).join(' · ')}`:''}</div>`}`;
}
function init(){ if(!build()){ let n=0; const t=setInterval(()=>{ if(build()||++n>40) clearInterval(t); },100); } }
if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',()=>setTimeout(init,0)); else setTimeout(init,0);
window.SupportLayout={openJoint,adopt,setTab,setOpen,setView,brief,get tab(){ return tab; },get open(){ return open; },get view(){ return view; }};
})();
