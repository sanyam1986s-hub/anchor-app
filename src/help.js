/* =====================================================================
   help.js — แท็บ "📖 คู่มือการใช้งาน"
   - เนื้อหาคู่มือ: <template id="helpTpl"> (จาก help/manual.html ตอน build)
   - ภาพ/ค่าตัวอย่าง: window.HELP_DATA (src/help-data.js สร้างโดย tools/make_help.js จากการรันโปรแกรมจริง)
   - แทนที่ {{FIG:key}} / {{EX:key}} ตอนเปิดคู่มือครั้งแรก, สารบัญติดหน้าจอ, ค้นหา, พิมพ์คู่มือ
   ===================================================================== */
(function(){
'use strict';
const $=id=>document.getElementById(id);
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
let built=false, figN=0;

/* ในตาราง ให้เขียน <!--{{EX:key}}--> (ข้อความล้วนใน <table> จะถูก parser ย้ายออกนอกตาราง) */
/* ทำ id ใน SVG/HTML ของภาพให้ไม่ซ้ำกับหน้าโปรแกรมจริง (marker/gradient/pattern) */
function scopeIds(html){
  const p='hpf'+(++figN)+'_', ids=new Set();
  html.replace(/\sid="([^"]+)"/g,(m,id)=>{ ids.add(id); return m; });
  if(!ids.size) return html;
  html=html.replace(/\sid="([^"]+)"/g,(m,id)=>` id="${p}${id}"`);
  html=html.replace(/url\(#([^)]+)\)/g,(m,id)=>ids.has(id)?`url(#${p}${id})`:m);
  html=html.replace(/href="#([^"]+)"/g,(m,id)=>ids.has(id)?`href="#${p}${id}"`:m);
  return html;
}
function fill(html){
  const D=window.HELP_DATA||{fig:{},ex:{}};
  return html
    .replace(/(?:<!--)?\{\{FIG:([\w]+)\}\}(?:-->)?/g,(m,k)=>D.fig&&D.fig[k]!=null?scopeIds(D.fig[k]):`<div class="hp-miss">[ภาพ ${esc(k)} ยังไม่ได้สร้าง — รัน tools/make_help.js]</div>`)
    .replace(/(?:<!--)?\{\{EX:([\w]+)\}\}(?:-->)?/g,(m,k)=>D.ex&&D.ex[k]!=null?String(D.ex[k]):`<span class="hp-miss">[${esc(k)}]</span>`);
}

function build(){
  if(built) return; const host=$('helpApp'), tpl=$('helpTpl'); if(!host||!tpl) return; built=true;
  const body=fill(tpl.innerHTML);
  host.innerHTML=`<div class="hp-wrap">
    <aside class="hp-toc" id="hpToc"><div class="hp-toc-h">📑 สารบัญ</div>
      <input id="hpSearch" type="search" placeholder="🔎 ค้นหาในคู่มือ… เช่น ETABS, ล็อก, hef" autocomplete="off">
      <div id="hpTocList"></div>
      <div class="hp-toc-btns"><button type="button" id="hpPrint">🖨️ พิมพ์คู่มือ</button><button type="button" id="hpTop">⬆ บนสุด</button></div>
      <div class="hp-toc-ver">${esc((window.HELP_DATA&&HELP_DATA.ex&&HELP_DATA.ex.ver)||'')} · ภาพสร้าง ${esc((window.HELP_DATA&&HELP_DATA.ex&&HELP_DATA.ex.gen)||'-')}</div>
    </aside>
    <main class="hp-body" id="hpBody">${body}<div id="hpNoHit" class="hp-nohit" style="display:none">ไม่พบหัวข้อที่ตรงกับคำค้นหา</div></main></div>`;
  const secs=[...host.querySelectorAll('.hp-sec')];
  $('hpTocList').innerHTML=secs.map((s,i)=>`<a href="#${s.id}" data-id="${s.id}">${i?i+'. ':''}${esc(s.dataset.title||s.id)}</a>`).join('');
  host.addEventListener('click',e=>{
    const a=e.target.closest('a[href^="#hp-"]'); if(a){ e.preventDefault(); const t=$(a.getAttribute('href').slice(1)); if(t){ t.style.display=''; t.scrollIntoView({behavior:'smooth',block:'start'}); } return; }
    if(e.target.closest('#hpPrint')) printHelp();
    if(e.target.closest('#hpTop')) window.scrollTo({top:0,behavior:'smooth'});
  });
  $('hpSearch').addEventListener('input',e=>search(e.target.value));
  // ไฮไลต์หัวข้อปัจจุบันในสารบัญ
  if('IntersectionObserver' in window){ const io=new IntersectionObserver(es=>es.forEach(en=>{ if(en.isIntersecting){ host.querySelectorAll('#hpTocList a').forEach(a=>a.classList.toggle('on',a.dataset.id===en.target.id)); } }),{rootMargin:'-20% 0px -70% 0px'}); secs.forEach(s=>io.observe(s)); }
}
function search(q){
  q=(q||'').trim().toLowerCase(); const secs=[...document.querySelectorAll('#hpBody .hp-sec')]; let hit=0;
  secs.forEach(s=>{ const ok=!q||s.textContent.toLowerCase().includes(q); s.style.display=ok?'':'none'; if(ok) hit++;
    const a=document.querySelector(`#hpTocList a[data-id="${s.id}"]`); if(a) a.style.display=ok?'':'none'; });
  const n=$('hpNoHit'); if(n) n.style.display=hit?'none':'';
}
function printHelp(){ document.body.classList.add('print-help'); const off=()=>{ document.body.classList.remove('print-help'); window.removeEventListener('afterprint',off); }; window.addEventListener('afterprint',off); setTimeout(()=>{ window.print(); setTimeout(off,1500); },30); }

/* แท็บโปรแกรม: เพิ่ม 'help' */
function wrapTabs(){
  const prev=window.showAppTab; if(!prev||prev._help) return;
  const fn=function(n){
    const h=$('helpApp');
    if(n==='help'){
      build(); prev('__help');
      if(h) h.style.display='';
      document.body.classList.add('in-help');
      document.querySelectorAll('.app-tab').forEach(b=>b.classList.toggle('active',b.dataset.tab==='help'));
      try{ localStorage.setItem('anchorAppTab','help'); }catch(e){}
      if(window.AppConsole) AppConsole.refresh();
    }else{ if(h) h.style.display='none'; document.body.classList.remove('in-help'); prev(n); }
  };
  fn._help=1; window.showAppTab=fn;
}
function init(){
  if(!$('helpApp')){ const d=document.createElement('div'); d.id='helpApp'; d.style.display='none'; const s=$('supportApp')||$('anchorApp'); if(s) s.after(d); else document.body.appendChild(d); }
  wrapTabs();
  let t=null; try{ t=localStorage.getItem('anchorAppTab'); }catch(e){}
  if(t==='help') showAppTab('help');
}
window.HelpUI={init,build,fill,search,print:printHelp,scopeIds};
init();
})();
