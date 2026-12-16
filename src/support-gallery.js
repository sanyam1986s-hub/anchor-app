/* v2.10.0 หน้าเลือกรูปแบบ Support (Gallery) — แสดงเมื่อเปิดโปรแกรม
   ขั้นที่ 1 เลือกกลุ่มงาน → ขั้นที่ 2 การ์ดแบบย่อย (คลิกเลือก · ดับเบิลคลิก = เข้าหน้าออกแบบ Support ทันที)
   ปิดการแสดงอัตโนมัติได้ (localStorage 'spGalSkip') · เปิดซ้ำได้จากปุ่ม 🖼️ ในแถบแท็บ */
(function(){
const $=id=>document.getElementById(id);
const USE={
  T1:'แขนยื่นยึดผนัง + Tie ด้านบน — ท่อ/รางสายไฟริมผนัง ระยะยื่นปานกลาง',
  T2:'แขนยื่นยึดผนังอย่างเดียว — น้ำหนักน้อย ระยะยื่นสั้น',
  T3:'แขนยื่น + ค้ำยันล่าง (Knee brace) — ระยะยื่นยาว/น้ำหนักมาก',
  T4:'เสาตั้งพื้น + แขนยื่นรูป Γ — ท่อเดินบนพื้น/หลังคา',
  T5:'เสาตั้งพื้นรูป T แขนสองข้าง — ท่อสองแนวบนเสาเดียว',
  T6:'ท่อดับเพลิง: เสาสั้นยึดข้างคาน คสล.',
  T7:'Trapeze hanger แขวนใต้พื้น/ท้องคาน — ท่อดับเพลิงหลายเส้น (NFPA 13 §17.4)',
  T8:'Sway brace แขวน + ค้ำยันเฉียง — ต้านแผ่นดินไหวท่อดับเพลิง (NFPA 13 §18.5)',
  T9:'Pipe rack รูป ∏ บนพื้น — ท่อสตีม/ท่อร้อน มี Shoe · PTFE · Guide · Stop (MSS SP-58)',
  T10:'Wall bracket + ค้ำยันเฉียง ยึดผนัง/เสา — ท่อดับเพลิงเดินริมผนัง (MSS Type 32/33 + U-bolt/Clevis)',
  T11:'Clevis hanger แขวนเดี่ยว เหล็กเกลียว 1 เส้น — ท่อดับเพลิงแนวนอนทั่วไป (NFPA 13 §17 · MSS Type 1)',
  T12:'Riser clamp ท่อยืน วางบนพื้นรอบช่องเปิดทุกชั้น (NFPA 13 §17.4.5 · MSS Type 8/42)',
  T13:'Pipe rack 2 ชั้น เสา 2 ต้น คาน 2 ระดับ — ท่อสตีม/คอนเดนเสทหลายแนว (MSS SP-58 + Guide/Stop)',
  T14:'Spring hanger trapeze — ท่อสตีมที่ขยายตัวขึ้น-ลง (MSS Type 51/52, variability ≤ 25 %)',
  T15:'ท่อประปาเดินริมผนัง ท่อเล็ก ½–2" — แขนเหล็กฉาก + แคลมป์/ยูโบลท์ ระยะยึดท่อเหล็ก ≤ 2.0 ม. (ข้อกำหนดงานประปา §20.2)',
  T16:'ท่อประปาแนวนอนใต้พื้น — Clevis/Swing hanger + เหล็กเกลียว 3/8"–3/4" ตามขนาดท่อ (§20.4) ห้ามแขวนด้วยลวด/โซ่',
  T17:'สาแหรก (Trapeze) + ชะเนาะ — ท่อประปาหลายเส้นขนานกัน แขวนจากใต้พื้น/ท้องคาน (§20)',
  T18:'Riser clamp ท่อประปายืนในช่องท่อ — วางบนพื้นทุกชั้น ท่อ ≥ 3" (§20.1)',
  T19:'Pipe stand ท่อประปา/ท่อปั๊มน้ำ บนพื้นหรือดาดฟ้า — เสาเหล็กฉาก + แขน Γ (MSS Type 38)',
  T20:'ท่อเมนประปาขนาดใหญ่ 3"–6" ริมผนัง — แขนยื่น + ค้ำยันเฉียง (MSS Type 33)',
  T21:'Pipe rack เสาเดี่ยวแขนยื่น (Γ) — แนวท่อในโรงงานริมทาง/ข้างอาคาร (PIP STC01015)',
  T22:'Pipe rack เสาเดี่ยวรูป T — ท่อสองแนวบนเสาเดียว กลางลาน/ระหว่างอาคาร',
  T23:'Pipe rack โครง ∏ ชั้นเดียว — ท่อหลายเส้นบนคาน ระยะเสา 6–9 ม. ตามแนว (Shoe/Guide/Stop)',
  T24:'Pipe rack ∏ 2 ชั้น — ท่อชั้นล่าง + ท่อ/รางสายไฟชั้นบน ระยะชั้น 2.5–3.5 ม.',
  T25:'Pipe rack ยึดผนัง/เสาอาคาร — แขนรับท่อ + ค้ำยัน สำหรับท่อหลายเส้นริมอาคาร'
};
const SKIP='spGalSkip';
let grp=null, sel=null;
function css(){ if($('spGalCss')) return; const s=document.createElement('style'); s.id='spGalCss'; s.textContent=`
#spGallery{position:fixed;inset:0;z-index:9000;background:rgba(11,37,69,.55);display:flex;align-items:center;justify-content:center;padding:12px}
#spGallery .sg-box{background:#fff;color:#1b2430;border-radius:14px;max-width:1040px;width:100%;max-height:94vh;overflow:auto;box-shadow:0 12px 40px rgba(0,0,0,.35);padding:16px 18px}
#spGallery .sg-hd{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:10px}
#spGallery .sg-hd h2{margin:0;font-size:20px;flex:1;color:#0B2545}
#spGallery .sg-step{font-size:13px;color:#5a6472;margin:0 0 10px}
#spGallery .sg-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:12px}
#spGallery .sg-card{border:2px solid #d6dde6;border-radius:12px;padding:10px;cursor:pointer;background:#f8fafc;text-align:left;font:inherit;color:inherit;transition:.15s}
#spGallery .sg-card:hover{border-color:#C69214;background:#fffaf0}
#spGallery .sg-card.on{border-color:#0B2545;background:#eef4fb;box-shadow:0 0 0 3px rgba(198,146,20,.35)}
#spGallery .sg-card svg{width:100%;height:auto;max-height:120px;display:block;background:#fff;border-radius:8px}
#spGallery .sg-card b{display:block;margin:6px 0 2px;font-size:14px}
#spGallery .sg-card small{color:#5a6472;font-size:12px;line-height:1.35;display:block}
#spGallery .sg-g{font-size:40px;line-height:1}
.app-new{order:-1;border:2px solid #8a5a00;background:linear-gradient(180deg,#f5b82e,#c69214);color:#1b1300;padding:9px 20px;border-radius:12px;font:800 15px/1.1 inherit;font-family:inherit;cursor:pointer;box-shadow:0 3px 0 #8a5a00,0 6px 14px rgba(198,146,20,.35);margin-right:6px;white-space:nowrap}
.app-new:hover{filter:brightness(1.06)}.app-new:active{transform:translateY(2px);box-shadow:0 1px 0 #8a5a00}
.app-new-fab{display:none}
@media (max-width:760px){.app-new-fab{display:flex;flex-direction:column;align-items:center;justify-content:center;position:fixed;right:12px;top:calc(10px + env(safe-area-inset-top));z-index:1600;width:64px;height:64px;border-radius:18px;border:2px solid #8a5a00;background:linear-gradient(180deg,#f5b82e,#c69214);color:#1b1300;font:800 22px/1 inherit;font-family:inherit;box-shadow:0 4px 0 #8a5a00,0 8px 18px rgba(0,0,0,.3);cursor:pointer}.app-new-fab span{font-size:11px;margin-top:2px}}
body.print-help .app-new-fab,body.print-help .app-new{display:none!important}
#spGallery .sg-mini{display:flex;gap:4px;margin-top:8px}#spGallery .sg-mini svg{width:33%;max-height:56px}
#spGallery .sg-ft{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-top:12px}
#spGallery .sg-ft label{font-size:13px;color:#5a6472;flex:1}
#spGallery button.sg-b{border:1px solid #0B2545;background:#fff;color:#0B2545;border-radius:8px;padding:7px 14px;cursor:pointer;font:inherit}
#spGallery button.sg-b.pri{background:#0B2545;color:#fff}
#spGallery button.sg-b:disabled{opacity:.45;cursor:default}
@media (prefers-color-scheme:dark){#spGallery .sg-box{background:#1b2430;color:#e8edf3}#spGallery .sg-card{background:#243041;border-color:#3a4a60}#spGallery .sg-card.on{background:#2c3e57}#spGallery .sg-hd h2{color:#f0c25a}}`; document.head.appendChild(s); }
const SE=()=>window.SupportEngine||{}, T=()=>SE().TEMPLATES||{}, G=()=>SE().TPL_GROUPS||[{k:'gen',n:'ทั้งหมด',ic:'🏗️'}];
const ic=k=>window.SupportUI&&SupportUI.icon?SupportUI.icon(k):'';
const keysOf=g=>Object.keys(T()).filter(k=>(T()[k].grp||'gen')===g);
function render(){ const box=$('spGallery'); if(!box) return; const b=box.querySelector('.sg-body'), st=box.querySelector('.sg-step'), back=$('sgBack'), go=$('sgGo');
  if(!grp){ st.textContent='ขั้นที่ 1/3 — เลือกกลุ่มงาน (คลิกการ์ดกลุ่ม) · ขั้นที่ 3/3 ตั้งชื่องานและค่าต่าง ๆ';
    b.innerHTML=`<div class="sg-grid">${G().map(g=>{ const ks=keysOf(g.k); return `<button type="button" class="sg-card" data-grp="${g.k}"><span class="sg-g">${g.ic}</span><b>${g.n}</b><small>${ks.length} แบบ: ${ks.map(k=>k.replace('T','แบบ ')).join(' · ')}</small></button>`; }).join('')}</div>`;
    back.style.display='none'; go.disabled=true; return; }
  const g=G().find(x=>x.k===grp)||{n:''}; st.textContent=`ขั้นที่ 2/3 — ${g.ic||''} ${g.n}: คลิกเลือกแบบ แล้วกด "ถัดไป" หรือ ดับเบิลคลิกการ์ด → ขั้นที่ 3/3 ตั้งชื่องานและค่าต่าง ๆ`;
  b.innerHTML=`<div class="sg-grid">${keysOf(grp).map(k=>`<button type="button" class="sg-card${sel===k?' on':''}" data-tpl="${k}">${ic(k)}<b>${T()[k].name}</b><small>${USE[k]||''}</small></button>`).join('')}</div>`;
  back.style.display=''; go.disabled=!sel; }
function open(){ css(); let box=$('spGallery'); grp=null; sel=null;
  if(!box){ box=document.createElement('div'); box.id='spGallery'; box.setAttribute('role','dialog'); box.setAttribute('aria-label','เลือกรูปแบบ Support');
    box.innerHTML=`<div class="sg-box"><div class="sg-hd"><h2>🆕 สร้างงานใหม่ — เลือกรูปแบบ Support</h2><button type="button" class="sg-b" id="sgAnchor">⚓ ไปหน้า Anchor</button><button type="button" class="sg-b" id="sgClose" title="ปิด">✕</button></div><p class="sg-step"></p><div class="sg-body"></div>
      <div class="sg-ft"><label><input type="checkbox" id="sgSkip"> ไม่ต้องแสดงหน้านี้อัตโนมัติเมื่อเปิดโปรแกรม (เปิดได้จากปุ่ม 🖼️ เลือกแบบ)</label><button type="button" class="sg-b" id="sgBack">← กลับไปเลือกกลุ่ม</button><button type="button" class="sg-b pri" id="sgGo">ถัดไป: ชื่องาน + ค่า ➜</button></div></div>`;
    document.body.appendChild(box);
    box.addEventListener('click',e=>{ if(e.target===box){ close(); return; }
      const gc=e.target.closest('[data-grp]'); if(gc){ grp=gc.dataset.grp; sel=null; render(); return; }
      const tc=e.target.closest('[data-tpl]'); if(tc){ sel=tc.dataset.tpl; box.querySelectorAll('[data-tpl]').forEach(x=>x.classList.toggle('on',x===tc)); $('sgGo').disabled=false; return; }
      if(e.target.closest('#sgBack')){ grp=null; sel=null; render(); return; }
      if(e.target.closest('#sgGo')&&sel){ pick(sel); return; }
      if(e.target.closest('#sgClose')){ close(); return; }
      if(e.target.closest('#sgAnchor')){ close(); if(window.showAppTab) showAppTab('anchor'); } });
    box.addEventListener('dblclick',e=>{ const tc=e.target.closest('[data-tpl]'); if(tc) pick(tc.dataset.tpl); });
    box.addEventListener('change',e=>{ if(e.target.id==='sgSkip') try{ localStorage.setItem(SKIP,e.target.checked?'1':''); }catch(_){ } });
    document.addEventListener('keydown',e=>{ if(e.key==='Escape'&&$('spGallery')&&$('spGallery').style.display!=='none') close(); }); }
  try{ $('sgSkip').checked=localStorage.getItem(SKIP)==='1'; }catch(_){ }
  box.style.display='flex'; render(); }
function close(){ const b=$('spGallery'); if(b) b.style.display='none'; }
function pick(k){ close(); if(window.showAppTab) showAppTab('support'); if(window.SupportUI&&SupportUI.setTpl) SupportUI.setTpl(k);
  const a=$('supportApp'); if(a&&a.scrollIntoView) try{ a.scrollIntoView({block:'start'}); }catch(_){ }
  /* v2.13.6 ขั้นที่ 3/3: popup ตั้งค่างาน — ต้องใส่ชื่องาน + ค่าต่าง ๆ ก่อนเข้าหน้าหลัก */
  if(window.SupportModel&&SupportModel.newJob) try{ SupportModel.newJob(k); }catch(e){ console.error(e); } }
function tabBtn(){ if($('sgTabBtn')) return; const t=document.querySelector('.app-tab[data-tab="support"]'); if(!t) return;
  const b=document.createElement('button'); b.type='button'; b.id='sgTabBtn'; b.className='app-tab'; b.textContent='🖼️ เลือกแบบ Support'; b.onclick=open; t.parentNode.appendChild(b);
  /* v2.13.6 ปุ่ม 🆕 สร้างงานใหม่ เด่นชัด อยู่หน้าสุดของแถบบน (sticky) + ปุ่มลอยบนมือถือ */
  const n=document.createElement('button'); n.type='button'; n.id='spNewTop'; n.className='app-new'; n.innerHTML='🆕 สร้างงานใหม่'; n.title='สร้างงานใหม่: เลือกรูปแบบ Support → ตั้งชื่องานและค่าต่าง ๆ'; n.onclick=open; t.parentNode.insertBefore(n,t.parentNode.firstChild);
  if(!$('spNewFab')){ const f=document.createElement('button'); f.type='button'; f.id='spNewFab'; f.className='app-new-fab'; f.innerHTML='🆕<span>งานใหม่</span>'; f.setAttribute('aria-label','สร้างงานใหม่'); f.onclick=open; document.body.appendChild(f); } }
function auto(){ tabBtn();
  const test=window.__SP_DEMO_LOADS||/jsdom/i.test(navigator.userAgent||''); let skip=false; try{ skip=localStorage.getItem(SKIP)==='1'; }catch(_){ }
  const q=/[?&]gallery=1/.test(location.search||'');
  if(q||(!test&&!skip)) open(); }
window.SupportGallery={open,close,pick,keysOf,USE};
if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',auto); else setTimeout(auto,0);
})();
