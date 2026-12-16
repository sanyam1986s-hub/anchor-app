/* v2.14.7 ปุ่มนำทางท้ายแผงป้อนค่า ทุกหน้า (Support 📝 ป้อนค่า · Anchor 📝 ป้อนค่า — Anchor to Concrete)
   ◀ ย้อนกลับ = แท็บย่อยก่อนหน้า · ไปต่อ ▶ = แท็บย่อยถัดไป · ขั้น n/N บอกตำแหน่ง
   ✕ ยกเลิก  = คืนค่าทุกช่องกลับเป็นค่าตอนเปิดแผง แล้วคำนวณใหม่ และปิดแผง
               (Support ใช้ SupportUI.snapshot/restore = ค่าทุกช่อง + แรง + Load Case + 🔒 · Anchor เก็บค่าทุกช่องและแถวตาราง)
   ✔ ตกลง   = ใช้ค่าที่ป้อน คำนวณใหม่ แล้วปิดแผง
   ภาพนิ่งของค่า (snapshot) เก็บตอนแผงเปิดจากสถานะปิด — ปิดด้วยวิธีอื่น (✕ มุมแผง · Esc · คลิกนอกแผง) = เก็บค่าที่ป้อน (เหมือนตกลง) */
(function(){
'use strict';
const $=id=>document.getElementById(id);
const P={
  sp:{panel:'spInTabs',body:'spInBody',tabSel:'.sp-inbar [data-in]',key:'in',
      cur:()=>window.SupportLayout?SupportLayout.tab:'',go:k=>{ if(window.SupportLayout) SupportLayout.setTab(k,true); },
      close:()=>{ if(window.SupportDock) SupportDock.close(); },
      snap:()=>{ try{ return window.SupportUI&&SupportUI.snapshot?SupportUI.snapshot():null; }catch(e){ return null; } },
      same:(a,b)=>{ try{ return JSON.stringify(strip(a))===JSON.stringify(strip(b)); }catch(e){ return false; } },
      restore:s=>{ try{ return !!(window.SupportUI&&SupportUI.restore&&SupportUI.restore(s)); }catch(e){ console.error(e); return false; } },
      commit:()=>{ try{ if(window.SupportUI&&SupportUI.compute) SupportUI.compute(); }catch(e){ console.error(e); } }},
  an:{panel:'anInTabs',body:'anInBody',tabSel:'.sp-inbar [data-ain]',key:'ain',
      cur:()=>window.AnchorDock?AnchorDock.tab:'',go:k=>{ if(window.AnchorDock) AnchorDock.setTab(k,true); },
      close:()=>{ if(window.AnchorDock) AnchorDock.close(); },
      snap:()=>anSnap(), same:(a,b)=>anSame(a,b), restore:s=>anRestore(s),
      commit:()=>{ try{ if(typeof window.update==='function') window.update(); }catch(e){ console.error(e); } }}
};
const snaps={sp:null,an:null};
function strip(s){ if(!s) return s; const o=Object.assign({},s); delete o.result; return o; }

/* ---------- Anchor: ภาพนิ่งของค่าในหน้า Anchor (ทุกช่องที่มี id + แถวตารางพิกัด/Load Case) ---------- */
const AN_TABLES=['coordTable','lcTable'];
function ctlList(root){ return [...root.querySelectorAll('input,select,textarea')].filter(e=>e.type!=='file'&&e.type!=='password'&&!e.closest('.ae-full,#ldPop,.in-nav')); }
function anSnap(){ const root=$('anchorApp'); if(!root) return null;
  const vals=new Map(); ctlList(root).forEach(e=>vals.set(e,e.type==='checkbox'||e.type==='radio'?e.checked:e.value));
  const tb={}; AN_TABLES.forEach(id=>{ const t=$(id), b=t&&t.tBodies[0]; if(b) tb[id]=[...b.rows]; });
  return {vals,tb}; }
function anSame(a,b){ if(!a||!b) return false;
  for(const id of AN_TABLES){ const x=a.tb[id]||[], y=b.tb[id]||[]; if(x.length!==y.length||x.some((r,i)=>r!==y[i])) return false; }
  for(const [e,v] of b.vals){ if(!a.vals.has(e)||a.vals.get(e)!==v) return false; } return a.vals.size===b.vals.size; }
function anRestore(s){ if(!s) return false;
  AN_TABLES.forEach(id=>{ const t=$(id), b=t&&t.tBodies[0], rows=s.tb[id]; if(!b||!rows) return; if(rows.length===b.rows.length&&rows.every((r,i)=>r===b.rows[i])) return;
    [...b.rows].forEach(r=>{ if(!rows.includes(r)) r.remove(); }); rows.forEach(r=>b.appendChild(r)); });
  let n=0; s.vals.forEach((v,e)=>{ if(!e.isConnected) return; if(e.type==='checkbox'||e.type==='radio'){ if(e.checked!==v){ e.checked=v; n++; e.dispatchEvent(new Event('change',{bubbles:true})); } }
    else if(e.value!==v){ e.value=v; n++; e.dispatchEvent(new Event('input',{bubbles:true})); e.dispatchEvent(new Event('change',{bubbles:true})); } });
  try{ if(typeof window.update==='function') window.update(); }catch(e){ console.error(e); }
  return true; }

/* ---------- ปุ่มท้ายแผง ---------- */
function tabs(k){ const p=$(P[k].panel); return p?[...p.querySelectorAll(P[k].tabSel)].map(b=>({k:b.dataset[P[k].key],t:b.textContent.replace(/\s+/g,' ').trim()})):[]; }
function nav(k){ const p=$(P[k].panel); if(!p) return null; let n=p.querySelector(':scope > .in-nav'); if(n) return n;
  n=document.createElement('div'); n.className='in-nav'; n.dataset.innavFor=k; n.setAttribute('role','group'); n.setAttribute('aria-label','นำทางแผงป้อนค่า');
  n.innerHTML=`<button type="button" class="in-nb" data-innav="prev" data-tip="ย้อนกลับ|ไปแท็บย่อยก่อนหน้า (ค่าที่ป้อนยังอยู่)">◀ ย้อนกลับ</button>
    <button type="button" class="in-nb" data-innav="next" data-tip="ไปต่อ|ไปแท็บย่อยถัดไป (ค่าที่ป้อนยังอยู่)">ไปต่อ ▶</button>
    <span class="in-step" aria-live="polite"></span>
    <button type="button" class="in-nb" data-innav="cancel" data-tip="ยกเลิก|คืนค่าทุกช่องกลับเป็นค่าตอนเปิดแผงนี้ คำนวณใหม่ แล้วปิดแผง">✕ ยกเลิก</button>
    <button type="button" class="in-nb" data-innav="ok" data-tip="ตกลง|ใช้ค่าที่ป้อน คำนวณใหม่ แล้วปิดแผง">✔ ตกลง</button>`;
  p.appendChild(n);
  n.addEventListener('click',e=>{ const b=e.target.closest('[data-innav]'); if(!b||b.disabled) return; e.stopPropagation(); act(k,b.dataset.innav); });
  return n; }
function paint(k){ const n=nav(k); if(!n) return; const T=tabs(k), c=P[k].cur(), i=Math.max(0,T.findIndex(x=>x.k===c));
  n.querySelector('[data-innav="prev"]').disabled=i<=0; n.querySelector('[data-innav="next"]').disabled=i>=T.length-1;
  const s=n.querySelector('.in-step'); if(s) s.innerHTML=T.length?`ขั้น <b>${i+1}/${T.length}</b> · ${esc(T[i].t)}`:''; }
const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
function toast(t){ try{ const d=document.createElement('div'); d.className='in-toast'; d.textContent=t; document.body.appendChild(d); setTimeout(()=>d.remove(),1800); }catch(e){} }
function act(k,a){ const X=P[k], T=tabs(k), c=X.cur(), i=T.findIndex(x=>x.k===c);
  if(a==='prev'&&i>0){ X.go(T[i-1].k); paint(k); return 'prev'; }
  if(a==='next'&&i<T.length-1){ X.go(T[i+1].k); paint(k); return 'next'; }
  if(a==='ok'){ X.commit(); snaps[k]=null; X.close(); toast('✔ ใช้ค่าที่ป้อนแล้ว'); return 'ok'; }
  if(a==='cancel'){ const s=snaps[k]; let r='none'; if(s&&!X.same(s,X.snap())){ X.restore(s); r='restored'; } snaps[k]=null; X.close(); toast(r==='restored'?'↩️ ยกเลิก — คืนค่าเดิมแล้ว':'✕ ปิดแผง (ไม่มีค่าที่เปลี่ยน)'); return r; }
  return ''; }
/* เปิดแผง (จากปิด) = เก็บภาพนิ่งของค่า · ปิดแผง = ล้าง */
function watch(k){ const p=$(P[k].panel); if(!p||p._inw) return !!p; p._inw=1; nav(k);
  let on=p.classList.contains('dock-on'); if(on) snaps[k]=P[k].snap();
  new MutationObserver(()=>{ const o=p.classList.contains('dock-on'); if(o&&!on) snaps[k]=P[k].snap(); if(!o&&on) snaps[k]=null; on=o; paint(k); }).observe(p,{attributes:true,attributeFilter:['class']});
  p.addEventListener('click',e=>{ if(e.target.closest('[data-in],[data-ain],[data-ain-go]')) setTimeout(()=>paint(k),0); });
  paint(k); return true; }
function init(){ let n=0; const go=()=>{ const a=watch('sp'), b=watch('an'); if(!(a&&b)&&n++<60) setTimeout(go,250); }; go();
  const sat=window.showAppTab; if(typeof sat==='function'&&!sat._inv){ const fn=function(){ const r=sat.apply(this,arguments); setTimeout(()=>{ watch('sp'); watch('an'); },80); return r; };
    Object.keys(sat).forEach(k=>{ fn[k]=sat[k]; }); fn._inv=1; window.showAppTab=fn; } }
window.InputNav={act,paint,watch,snapshot:k=>snaps[k],tabs};
if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',init); else init();
})();
