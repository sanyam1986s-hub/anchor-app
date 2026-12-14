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
function toSupport(opt){
  opt=opt||{}; const L=sup(), ks=plates(), U=window.SupportUI;
  if(!U||!L||!ks.length){ flash('ยังไม่ได้รับค่าจาก Support — กด 🚀 ส่งค่าไปออกแบบ Anchor ที่หน้า Support ก่อน แล้วจึงส่งกลับได้','warn'); return null; }
  const AP=multi(); if(AP&&window.AppConsole&&AppConsole.state&&AppConsole.state.dirty&&AppConsole.state.dirty.size&&AppConsole.run) AppConsole.run();
  const st=U._st, ch=[], AF=U.AUTO_F||[];
  const set=(id,val,lab)=>{ const e=$(id); if(!e||!(val>0)||!isFinite(val)) return; const old=parseFloat(e.value);
    if(!(Math.abs(old-val)<1e-9)) ch.push({id,lab,old:isFinite(old)?old:'–',val}); e.value=String(+val.toFixed(3)); if(AF.includes(id)) st.lock[id]=true; };
  const done=[];
  ks.forEach(k=>{ const p=L.pcs[k], a=anVals(k), pre=prefix(p), wall=p.face==='wall', lb=p.label;
    set(pre+'B',wall?a.B:a.N,lb+' B'); set(pre+'N',wall?a.N:a.B,lb+' N'); set(pre+'tp',a.tp,lb+' t');
    if(a.nb>=2&&a.nb%2===0) set(pre+'n',a.nb/2,lb+' Anchor/แถว');
    done.push({label:lb,B:a.B,N:a.N,tp:a.tp,nb:a.nb,size:a.size,hef:a.hef,type:a.type}); });
  const a0=anVals(AP?AP.state.active:ks[0]); set('sp_fc',a0.fc,"f'c"); set('sp_ha',a0.ha,'h_a');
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
    const AE=window.AnchorEditor; if(AE&&AE.isOpen&&AE.refresh) try{ AE.refresh(); }catch(e){} }
  if(!o.quiet&&(n||force)) flash(n?`🔄 แรงล่าสุดจาก Support → ตาราง Load Case หน้า Anchor (${n} จุด)`:'แรงในหน้า Anchor ตรงกับ Support แล้ว','ok');
  paint(); return n;
}
/* เรียกหลัง Support คำนวณใหม่ทุกครั้ง (hook ใน support-send) */
function auto(){ if(!S.auto||!link()) return; clearTimeout(S.t); S.t=setTimeout(()=>{ if(S.auto) pull(false,{quiet:true}); },60); }  /* v2.9.5 ตรวจซ้ำตอนถึงเวลา — ปิดซิงก์ระหว่างรอต้องไม่ส่งแรง */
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
  document.querySelectorAll('#aeCmds [data-ae="sync"],#aeCmds [data-ae="pull"],#ssBack [data-ssb="sync"],#ssBack [data-ssb="pull"],#rbBar [data-rb="an-sync"],#rbBar [data-rb="an-pull"]').forEach(x=>{ x.disabled=!on; x.classList.toggle('asy-off',!on); });
  const bl=$('ssBackL'); if(bl&&ln&&S.edited&&!/⚠/.test(bl.innerHTML)) bl.innerHTML+=' · ⚠ แรงถูกแก้เอง กด 🔄 ดึงแรง';
}
function init(){ bar(); paint();
  const sat=window.showAppTab; if(typeof sat==='function'&&!sat._asy){ const fn=function(){ const r=sat.apply(this,arguments); try{ paint(); }catch(e){} return r; }; Object.keys(sat).forEach(k=>{ fn[k]=sat[k]; }); fn._asy=1; window.showAppTab=fn; }
  const AE=window.AnchorEditor; if(AE&&AE.open&&!AE.open._asy){ const o=AE.open; AE.open=function(){ const r=o.apply(this,arguments); try{ paint(); }catch(e){} return r; }; AE.open._asy=1; }
}
window.AnchorSync={toSupport,pull,auto,linked,setAuto,paint,plates,anVals,get state(){ return S; }};
if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',init); else setTimeout(init,0);
})();
