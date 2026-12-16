/* =====================================================================
   v2.9 Ribbon แบบโปรแกรม SA2D (แถบเมนูสีเข้ม + แถบไอคอนจัดกลุ่ม)
   แท็บ: 📁 ไฟล์ · 📝 ป้อนค่า · 📊 แสดงผล · ❓ ช่วยเหลือ — เนื้อหาเปลี่ยนตามหน้า (Anchor / Support)
   - 📋 ข้อมูลโครงการ (Project Information) ไม่แสดงบนหน้าแล้ว → ปุ่มใน Ribbon เปิดหน้าต่าง
     ค่ายังใช้ในหัวรายงาน/การพิมพ์เหมือนเดิม (id เดิม projName … projDate)
   - ปุ่มแถบคำสั่งเดิมของหน้า Anchor (พิมพ์ · LINE · อีเมล · ติดตั้ง · เอกสาร) ย้ายเข้ามา (ปุ่มเดิม ไม่สร้างซ้ำ)
   - Support: 💾 บันทึก · 📂 เปิด Model · 🔩 จุดต่อที่บันทึก · 🖨️ พิมพ์ ย้ายเข้าแท็บ ไฟล์ (ไม่มีปุ่มซ้ำบนหน้า)
   - แท็บ ป้อนค่า / แสดงผล = ทางลัดไปแท็บย่อยของแผงป้อนค่า และแท็บของการ์ดผลตรวจ (ไม่ใช่ช่องป้อนค่าซ้ำ)
   ===================================================================== */
(function(){
'use strict';
const $=id=>document.getElementById(id);
const LS={get:(k,d)=>{ try{ const v=localStorage.getItem(k); return v==null?d:v; }catch(e){ return d; } },set:(k,v)=>{ try{ localStorage.setItem(k,v); }catch(e){} }};
const MENU=[['file','📁','ไฟล์'],['input','📝','ป้อนค่า'],['view','📊','แสดงผล'],['doc','📑','เอกสาร'],['help','❓','ช่วยเหลือ']];
let mtab=LS.get('rbTab','file');
/* v2.15.3 แถบคำสั่ง (Ribbon) ซ่อนอัตโนมัติ + 📌 ปักหมุด — เริ่มต้นซ่อน (เห็นแค่แถบเมนู) · กดแท็บเมนู/▾ = แสดงแถบลงมาทับหน้า
   คลิกนอกแถบ · กดคำสั่ง · เมาส์ออกจากแถบ = ซ่อนเอง · 📌 = ค้างไว้ตลอด (จำค่า) — ใช้ได้ทั้งโหมดทีละขั้น/อิสระ */
let pin=LS.get('rbPin','0')==='1', shown=false, hideT=0, shownAt=0;
const B=(id,ic,tx,tip)=>`<button type="button" class="rb-btn" data-rb="${id}" data-tip="${tip||tx}"><span class="rb-ic">${ic}</span><span class="rb-tx">${tx}</span></button>`;
const G=(app,tab,label,inner,id)=>`<div class="rb-grp" data-rbapp="${app}" data-rbtab="${tab}"${id?` id="${id}"`:''}><div class="rb-items">${inner}</div><div class="rb-gl">${label}</div></div>`;
function html(){
  return `<div class="rb-menu" role="tablist"><span class="rb-logo">🏗️ <b>Anchor · Support</b> <small>Ribbon</small></span>${MENU.map(([k,ic,t])=>`<button type="button" class="rb-mt" role="tab" data-rbt="${k}">${ic} ${t}</button>`).join('')}<span class="rb-sp"></span><button type="button" class="rb-tg" data-rbshow="1" aria-expanded="false" data-tip="แสดง/ซ่อนแถบคำสั่ง|แถบคำสั่งซ่อนอัตโนมัติ — กดเพื่อแสดง (หรือกดชื่อแท็บเมนู) · คลิกนอกแถบ/กดคำสั่งแล้วซ่อนเอง">▾ <span class="rb-tgtx">แสดงแถบคำสั่ง</span></button><button type="button" class="rb-pin" data-rbpin="1" aria-pressed="false" data-tip="📌 ปักหมุดแถบคำสั่ง|ปักหมุด = แถบคำสั่งแสดงค้างตลอด · ไม่ปัก = ซ่อนอัตโนมัติ (จำค่าไว้ในเครื่อง)">📌</button></div>
  <div class="rb-tool">
   ${G('anchor','file','โครงการ',B('proj','📋','ข้อมูลโครงการ','ข้อมูลโครงการและผู้ออกแบบ|ชื่อโครงการ ชิ้นส่วน เลขที่รายการคำนวณ ผู้ออกแบบ ผู้ตรวจ วันที่ — ใช้ในหัวรายงานและการพิมพ์'))}
   ${G('anchor','file','พิมพ์ · ส่งต่อ','','rbAnOut')}
   ${G('support','file','Model',B('sm-save','💾','บันทึก Model','บันทึก Model Support|บันทึกค่าทั้งหมดของ Model นี้ไว้ในเครื่อง')+B('sm-lib','📂','เปิด Model','Model ที่บันทึกไว้|เลือก Model เก่ามาแก้ไขและออกแบบอีกครั้ง')+B('sm-jlib','🔩','จุดต่อที่บันทึก','จุดต่อที่บันทึกไว้|เรียกรูปแบบ Bolt จุดต่อที่บันทึกไว้มาใช้'))}
   ${G('support','file','พิมพ์','','rbSpOut')}
   ${G('all','file','แอป','','rbAppOut')}
   ${G('anchor','input','แท็บป้อนค่า',B('an-a1','⚓','1. ชนิด · วัสดุ')+B('an-a2','🧱','2. ผัง · ขอบคอนกรีต')+B('an-a3','➡️','3. แรงกระทำ')+B('an-as','🎯','ชิ้นที่เลือก'))}
   ${G('anchor','input','แก้ไข',B('an-full','🔍','แก้ไขเต็มจอ','หน้าแก้ไข Anchor เต็มจอ|แก้พิกัด Bolt ขนาดคอนกรีต ha ระยะขอบ แผ่นเหล็ก พร้อม Ratio สด')+B('an-bolt','📍','พิกัด Bolt','ตารางพิกัด Bolt|เปิดหน้าแก้ไขเต็มจอที่ Anchor ดอกที่ 1')+B('an-pat','🔩','รูปแบบ Bolt','จัดรูปแบบ Bolt|รูปแบบการจัด Bolt เป็นรูปแรเงา + รายละเอียด คลิกเลือก · แผ่นเหล็กปรับอัตโนมัติ · คอนกรีตคงตามที่ป้อน (หรือดับเบิลคลิกที่แผ่นเหล็ก)'))}
   ${G('anchor','input','ออกแบบ · ส่ง Support',B('an-save','💾','บันทึกรอยต่อ','บันทึกแบบรอยต่อคอนกรีต|เก็บแบบรอยต่อที่ออกแบบเสร็จ (แผ่น · พิกัด Anchor · h<sub>ef</sub> · คอนกรีต · ผล ACI) ไว้ในเครื่องนี้')+B('an-lib','📂','รอยต่อที่บันทึก','เปิด / ลบแบบรอยต่อที่บันทึกไว้')+B('an-send','📤','ส่งรอยต่อไป Support','ส่งแบบรอยต่อทั้งชุดไปจุดยึดใน Support|แผ่น · พิกัด Anchor ทุกดอก · ขนาด · ชนิด · h<sub>ef</sub> · คอนกรีต W × H · h<sub>a</sub> · f\'c · ผล ACI → Support คำนวณใหม่ แล้วพากลับไปหน้า Support')+B('an-pull','🔄','ดึงแรงจาก Support','ดึงแรงล่าสุดจาก Model Support|ใช้หลังแก้ค่าใน Mode Support'),'rbAnDes')}
   ${G('support','input','แท็บป้อนค่า',B('sp-p0','🏗️','0. รูปแบบ · โหมด')+B('sp-p1','📏','1. ระยะ · น้ำหนัก')+B('sp-p1a','🧮','1ก. Load Case')+B('sp-p2','🔩','2. วัสดุ · หน้าตัด')+B('sp-as','🎯','ชิ้นที่เลือก'))}
   ${G('support','input','แก้ไข',B('sp-jt','🧷','3. จุดต่อ','จุดต่อ แผ่นยึด รอยเชื่อม Bolt|เปิดหน้าแก้ไขที่แผ่นยึดจุดแรก (หรือดับเบิลคลิกในรูป)')+B('sp-full','🔍','แก้ไขเต็มจอ','หน้าแก้ไข Support เต็มจอ'))}
   ${G('anchor','view','ผลตรวจ · รายงาน',B('an-r1','✅','สรุปผลตรวจ')+B('an-r2','📊','เปรียบเทียบโหมด')+B('an-r3','🔀','ปฏิสัมพันธ์ T–V')+B('an-r4','📑','รายการคำนวณ'))}
   ${G('anchor','view','เชื่อม Support','','rbAnSync')}
   ${G('anchor','view','รูป',B('an-fig','🖼️','รูป 2D / 3D','ไปที่รูป|เลื่อนไปที่การ์ดผังแปลน 2D / รูปตัด / ภาพ 3D'))}
   ${G('support','view','ผลตรวจ · รายงาน',B('sp-brief','⚡','ผลย่อ · Ratio')+B('sp-full2','📑','ผลละเอียด')+B('sp-calc','🧾','รายการคำนวณ'))}
   ${G('support','view','รูป',B('sp-fig','🖼️','แบบจำลอง 2D','ไปที่แบบจำลองและผลวิเคราะห์ 2D'))}
   ${G('all','doc','รายการคำนวณ',B('dc-calc','📑','รายการคำนวณ ละเอียด','จัดทำรายการคำนวณแบบละเอียด|popup ติ๊กเลือกหัวข้อแบบ ETABS · ปก สารบัญ โครงการ วัสดุ ชิ้นส่วน น้ำหนัก รูป 2D/3D ผลออกแบบ · พิมพ์ / บันทึก')+B('dc-sum','🧾','รายการคำนวณ สรุป','จัดทำรายการคำนวณแบบสรุป|ครบทุกหัวข้อแต่ย่อ (ตาราง + ผลตรวจ ไม่มีสมการทีละขั้น)'))}
   ${G('all','doc','แบบก่อสร้าง',B('dc-dwg','📐','ชุดแบบก่อสร้าง','สร้างชุดแบบก่อสร้างอัตโนมัติ|หมายเหตุวัสดุ · ตารางวัสดุมีเบอร์ · รูปด้าน · รูปตัด · แบบขยาย · 3D แรเงา · กรอบ + Title block ปรับสเกลได้'))}
   ${G('all','doc','ปริมาณ · ราคา',B('dc-boq','💰','BOQ','บัญชีปริมาณวัสดุ (BOQ)|ปริมาณจากแบบจำลอง Mark เดียวกับแบบ · ราคาแก้ได้ · เผื่อเศษ · ค่าแรง · VAT · ส่งออก CSV'))}
   ${G('all','help','คู่มือ',B('help','📖','คู่มือการใช้งาน','เปิดแท็บคู่มือ|ขั้นตอนใช้งานละเอียดพร้อมรูปและตัวอย่างงานจริง'),'rbHelp')}
  </div>`;
}
function app(){ const a=document.querySelector('.app-tab.active'); return a?a.dataset.tab:'support'; }
function paint(){
  const r=$('rbBar'); if(!r) return; const ap=app(); r.hidden=ap==='help';
  r.querySelectorAll('.rb-mt').forEach(b=>{ const on=b.dataset.rbt===mtab; b.classList.toggle('active',on); b.setAttribute('aria-selected',on); });
  const op=pin||shown; r.classList.add('rb-auto-ok'); r.classList.toggle('rb-auto',!pin); r.classList.toggle('rb-open',op); r.classList.toggle('rb-pinned',pin);
  const pb=r.querySelector('[data-rbpin]'); if(pb){ pb.classList.toggle('on',pin); pb.setAttribute('aria-pressed',pin); }
  const tg=r.querySelector('[data-rbshow]'); if(tg){ tg.hidden=pin; tg.setAttribute('aria-expanded',op); tg.firstChild.nodeValue=op?'▴ ':'▾ '; const tx=tg.querySelector('.rb-tgtx'); if(tx) tx.textContent=op?'ซ่อนแถบคำสั่ง':'แสดงแถบคำสั่ง'; }
  r.querySelectorAll('.rb-mt').forEach(b=>{ if(!op) b.classList.remove('active'); });
  r.querySelectorAll('.rb-grp').forEach(g=>{ g.hidden=g.dataset.rbtab!==mtab||!(g.dataset.rbapp==='all'||g.dataset.rbapp===ap)||(!g.querySelector('.rb-btn,.ss-backbar.on')); });
  document.body.classList.add('rb-on');
}
function moveBtn(el,grp,ic){ if(!el||!$(grp)||el.closest('#rbBar')) return; el.classList.add('rb-btn','rb-moved');
  const t=el.textContent.trim().replace(/^[^\u0E00-\u0E7FA-Za-z0-9]+/,'').trim();   // ชื่อเดิมของปุ่ม (ตัดไอคอนหน้า) — คำอธิบายปุ่ม (tooltip) ใช้ชื่อนี้
  el.innerHTML=`<span class="rb-ic">${ic}</span> <span class="rb-tx">${t}</span>`; $(grp).querySelector('.rb-items').appendChild(el); }
function adopt(){
  const r=$('rbBar'); if(!r) return;
  /* หน้า Anchor: ปุ่มแถบคำสั่งเดิม → Ribbon ไฟล์ */
  const tb=document.querySelector('#anchorApp .action-toolbar'); if(tb){ tb.classList.add('rb-gone');
    [...tb.querySelectorAll('button')].forEach(b=>{ const oc=b.getAttribute('onclick')||'';
      if(b.id==='installBtn') moveBtn(b,'rbAppOut','📲');
      else if(/togglePrintOptions/.test(oc)) moveBtn(b,'rbAnOut','🖨️');
      else if(/shareLine/.test(oc)) moveBtn(b,'rbAnOut','💬');
      else if(/sendEmail/.test(oc)) moveBtn(b,'rbAnOut','📧');
      else if(/openDocs/.test(oc)) moveBtn(b,'rbHelp','📚'); }); }
  /* Support: ปุ่มพิมพ์รายการคำนวณ → Ribbon ไฟล์ */
  const sp=document.querySelector('#supportApp button[onclick*="SupportUI.print"]'); if(sp) moveBtn(sp,'rbSpOut','🖨️');
  /* ข้อมูลโครงการ → หน้าต่าง */
  const tc=$('titleBlockCard'); if(tc&&!$('rbProj')){ const d=document.createElement('div'); d.id='rbProj'; d.className='rb-dlg'; d.setAttribute('role','dialog'); d.setAttribute('aria-label','ข้อมูลโครงการและผู้ออกแบบ');
    d.innerHTML=`<div class="rb-dlgbox"><div class="rb-dlghead"><b>📋 ข้อมูลโครงการและผู้ออกแบบ (Project Information)</b><button type="button" class="sm-dx" data-rbx="1" data-tip="ปิด|ค่าที่พิมพ์ไว้ถูกใช้ทันที (Esc)">✕</button></div><div class="rb-dlgslot"></div>
      <div class="rb-dlgfoot"><span class="hint">ค่าใช้ในหัวรายการคำนวณ (รายงาน) และหน้าพิมพ์ทันทีที่พิมพ์</span><button type="button" class="action-btn primary" data-rbx="1">✔ ตกลง</button></div></div>`;
    tc.before(d); d.querySelector('.rb-dlgslot').appendChild(tc);
    d.addEventListener('click',e=>{ if(e.target===d||e.target.closest('[data-rbx]')) proj(false); }); }
  paint();
}
function show(on){ clearTimeout(hideT); if(on&&!shown) shownAt=Date.now(); shown=!!on; paint(); }
function setPin(on){ pin=!!on; LS.set('rbPin',pin?'1':'0'); shown=false; paint(); }
function proj(on){ const d=$('rbProj'); if(!d) return; d.classList.toggle('open',!!on); if(on){ const i=$('projName'); if(i) setTimeout(()=>i.focus(),30); } }
function sm(k){ const b=document.querySelector('#spMdlBar [data-sm="'+k+'"]'); if(b) b.click(); }
function scrollTo(el){ if(el&&el.scrollIntoView) el.scrollIntoView({behavior:'smooth',block:'start'}); }
function act(id){
  const AD=window.AnchorDock, AR=window.AnchorResults, AE=window.AnchorEditor, SL=window.SupportLayout, SE=window.SupportEditor;
  let m;
  if(id==='proj') proj(true);
  else if((m=/^dc-(\w+)$/.exec(id))&&window.DocCenter) DocCenter.open(m[1]);
  else if((m=/^sm-(\w+)$/.exec(id))) sm(m[1]);
  else if((m=/^an-(a\d|as)$/.exec(id))&&AD){ AD.open(m[1]); scrollTo($('dualCard')); }
  else if(id==='an-full'&&AE) AE.open(AE.sel);
  else if(id==='an-save'&&window.AnchorSync) AnchorSync.save();
  else if(id==='an-lib'&&window.AnchorSync) AnchorSync.libPop();
  else if(id==='an-send'&&window.AnchorSync) AnchorSync.toSupport();
  else if(id==='an-pull'&&window.AnchorSync) AnchorSync.pull(true);
  else if(id==='an-pat'&&window.AnchorPattern) AnchorPattern.open();
  else if(id==='an-bolt'&&AE) AE.open('bolt:0');
  else if((m=/^an-(r\d)$/.exec(id))&&AR){ AR.setTab(m[1]); scrollTo($('anResCard')); }
  else if(id==='an-fig') scrollTo($('dualCard'));
  else if((m=/^sp-(p0|p1|p1a|p2|as)$/.exec(id))&&SL){ if(window.SupportDock) SupportDock.open('in'); SL.setTab(m[1],true); if(window.SupportDock) SupportDock.open('in'); const s=document.getElementById('spSvg'); scrollTo(s&&s.closest('.card')); }
  else if(id==='sp-jt'&&SL) SL.openJoint(1);
  else if(id==='sp-full'&&SE) SE.open();
  else if((m=/^sp-(brief|full2|calc)$/.exec(id))&&SL){ SL.setView(m[1]==='full2'?'full':m[1]); scrollTo($('spResCard')); }
  else if(id==='sp-fig'){ const s=$('spSvg'); scrollTo(s&&s.closest('.card')); }
  else if(id==='help'&&typeof window.showAppTab==='function') window.showAppTab('help');
}
function build(){
  if($('rbBar')) return true; const nav=document.querySelector('.app-tabs'); if(!nav) return false;
  const r=document.createElement('div'); r.id='rbBar'; r.className='rb'; r.innerHTML=html(); nav.after(r);
  r.addEventListener('click',e=>{ const t=e.target.closest('[data-rbt]'); if(t){ const same=t.dataset.rbt===mtab; mtab=t.dataset.rbt; LS.set('rbTab',mtab); if(!pin){ shown=(same&&shown&&Date.now()-shownAt>600)?false:true; if(shown) shownAt=Date.now(); } paint(); return; }
    if(e.target.closest('[data-rbpin]')){ setPin(!pin); return; }
    if(e.target.closest('[data-rbshow]')){ show(!shown); return; }
    const b=e.target.closest('[data-rb]'); if(b){ act(b.dataset.rb); if(!pin) show(false); } });
  /* ซ่อนอัตโนมัติ: คลิกนอกแถบ · เมาส์ออกจากแถบ (ค้างไว้ 0.7 วิ) */
  document.addEventListener('pointerdown',e=>{ if(pin||!shown) return; const t=e.target; if(t&&t.closest&&(t.closest('#rbBar')||t.closest('.rb-dlg'))) return; show(false); },true);
  r.addEventListener('pointerleave',e=>{ if(pin||!shown||e.pointerType!=='mouse') return; clearTimeout(hideT); hideT=setTimeout(()=>show(false),700); });
  r.addEventListener('pointerenter',()=>clearTimeout(hideT));
  { let et=0; const m=r.querySelector('.rb-menu'); if(m){ m.addEventListener('pointerenter',e=>{ if(pin||shown||e.pointerType!=='mouse') return; clearTimeout(et); et=setTimeout(()=>show(true),220); }); m.addEventListener('pointerleave',()=>clearTimeout(et)); } }  // เลื่อนเมาส์ผ่านแถบเมนู = แสดงแถบคำสั่ง
  document.addEventListener('keydown',e=>{ if(e.key==='Escape'&&shown&&!pin&&!document.querySelector('.rb-dlg.open')) show(false); });
  document.addEventListener('keydown',e=>{ if(e.key==='Escape'&&$('rbProj')&&$('rbProj').classList.contains('open')){ proj(false); e.stopPropagation(); } },true);
  if(!MENU.some(m=>m[0]===mtab)) mtab='file';
  adopt(); return true;
}
function hook(){ const sat=window.showAppTab; if(typeof sat==='function'&&!sat._rb){ const fn=function(n){ const r=sat.apply(this,arguments); setTimeout(()=>{ adopt(); paint(); },0); return r; };
  Object.keys(sat).forEach(k=>{ fn[k]=sat[k]; }); fn._rb=1; window.showAppTab=fn; } }
function init(){ build(); hook(); setTimeout(()=>{ hook(); adopt(); },0); setTimeout(adopt,400); }
window.Ribbon={act,proj,paint,adopt,show,setPin,get pinned(){ return pin; },get shown(){ return pin||shown; },get tab(){ return mtab; },set tab(v){ mtab=v; paint(); }};
if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',init); else init();
})();
/* =====================================================================
   v2.15.3 AutoHide — แถบด้านบนซ่อนอัตโนมัติ + 📌 ปักหมุด (ทั้งโหมด 🧭 ทีละขั้น และ 🗂️ อิสระ)
   - หัวเรื่อง (header ACI 318-25 Chapter 17 · ชื่อโปรแกรม · รุ่น · TH/EN) และแถบขั้นตอน/คำสั่ง (#cmdBar: Input ·
     Analysis/Design · Results · Auto/Manual · คำนวณ · 3D · พิมพ์ …)
   - เริ่มต้นซ่อน → เหลือแถบบาง (strip) ที่มีปุ่ม ▾ แสดง และ 📌
   - เลื่อนเมาส์ผ่านแถบบาง = แถบเต็มเลื่อนลงมาทับหน้า · เมาส์ออก/คลิกนอกแถบ/Esc = ซ่อนเอง
   - กด ▾ = แสดง/ซ่อน (ใช้กับนิ้วได้) · 📌 = ค้างแถบไว้ตลอด (จำค่าในเครื่อง) — กด 📌 อีกครั้ง = กลับเป็นซ่อนอัตโนมัติ
   ไม่แตะการคำนวณ: ซ่อนด้วย class เท่านั้น (id และปุ่มเดิมทั้งหมดยังอยู่)
   ===================================================================== */
(function(){
'use strict';
const LS={get:(k,d)=>{ try{ const v=localStorage.getItem(k); return v==null?d:v; }catch(e){ return d; } },set:(k,v)=>{ try{ localStorage.setItem(k,v); }catch(e){} }};
const BARS={};
const DEF={
  hdr:{sel:'header',label:'หัวเรื่องโปรแกรม',sum:()=>{ const h=document.querySelector('header h1'); return (h?h.textContent.replace(/\s+/g,' ').trim():'Anchor to Concrete Design')+' · ACI 318-25 Chapter 17'; }},
  cmd:{sel:'#cmdBar',label:'แถบขั้นตอน · คำสั่ง',sum:()=>{ const t=document.getElementById('cmdStatusT'); return 'Input · Analysis/Design · Results · คำนวณ — '+(t?t.textContent.trim():''); }}
};
function attach(key){
  const d=DEF[key]; if(BARS[key]) return BARS[key]; const el=document.querySelector(d.sel); if(!el) return null;
  const st={key,el,pin:LS.get('ahPin_'+key,'0')==='1',show:false,t:0,ent:0,at:0};
  const s=document.createElement('div'); s.className='ah-strip ah-'+key; s.dataset.ah=key;
  s.innerHTML=`<button type="button" class="ah-show" data-ahshow="1" aria-expanded="false" data-tip="แสดง${d.label}|เลื่อนเมาส์ผ่านแถบนี้ หรือกด ▾ เพื่อแสดง · ออกจากแถบ/คลิกนอกแถบ = ซ่อนเอง">▾ <b>${d.label}</b></button><span class="ah-sum"></span><button type="button" class="ah-pinb" data-ahpin="1" aria-pressed="false" data-tip="📌 ปักหมุด${d.label}|ค้างแถบไว้ตลอด · ไม่ปัก = ซ่อนอัตโนมัติ (จำค่าไว้ในเครื่อง)">📌</button>`;
  el.before(s);
  const pb=document.createElement('button'); pb.type='button'; pb.className='ah-pinb ah-inpin'; pb.dataset.ahpin='1'; pb.setAttribute('data-tip','📌 ปักหมุด|ปัก = แถบนี้แสดงค้างตลอด · เลิกปัก = ซ่อนอัตโนมัติ'); pb.textContent='📌'; el.appendChild(pb);
  st.strip=s; st.pb=pb; BARS[key]=st;
  const onClick=e=>{ if(e.target.closest('[data-ahpin]')){ e.stopPropagation(); setPin(key,!st.pin); return; } if(e.target.closest('[data-ahshow]')) show(key,!(st.show&&Date.now()-st.at>600)); };
  s.addEventListener('click',onClick); pb.addEventListener('click',onClick);
  const enter=e=>{ clearTimeout(st.t); if(st.pin||st.show||(e&&e.pointerType&&e.pointerType!=='mouse')) return; st.ent=setTimeout(()=>show(key,true),140); };
  const leave=e=>{ clearTimeout(st.ent); if(st.pin||!st.show||(e&&e.pointerType&&e.pointerType!=='mouse')) return; clearTimeout(st.t); st.t=setTimeout(()=>show(key,false),600); };
  s.addEventListener('pointerenter',enter); s.addEventListener('pointerleave',leave);
  el.addEventListener('pointerenter',()=>clearTimeout(st.t)); el.addEventListener('pointerleave',leave);
  paint(key); return st;
}
function place(st){ if(!st.show||st.pin) return; const r=st.strip.getBoundingClientRect(); const e=st.el.style;
  e.top=Math.max(0,r.top)+'px'; e.left=r.left+'px'; e.width=r.width+'px'; }
function paint(key){ const st=BARS[key]; if(!st) return; const el=st.el, s=st.strip, op=st.pin||st.show;
  el.classList.add('ah-bar'); el.classList.toggle('ah-off',!op); el.classList.toggle('ah-pop',!st.pin&&st.show); el.classList.toggle('ah-pinned',st.pin);
  s.hidden=st.pin; const sb=s.querySelector('[data-ahshow]'); if(sb){ sb.setAttribute('aria-expanded',op); sb.firstChild.nodeValue=st.show?'▴ ':'▾ '; }
  const sm=s.querySelector('.ah-sum'); if(sm){ try{ sm.textContent=DEF[key].sum(); }catch(e){} }
  [s.querySelector('[data-ahpin]'),st.pb].forEach(b=>{ if(b){ b.classList.toggle('on',st.pin); b.setAttribute('aria-pressed',st.pin); } });
  if(!(!st.pin&&st.show)){ el.style.top=el.style.left=el.style.width=''; } else place(st);
  document.body.classList.toggle('ah-'+key+'-off',!st.pin);
}
function show(key,on){ const st=BARS[key]; if(!st) return; clearTimeout(st.t); clearTimeout(st.ent); if(on&&!st.show) st.at=Date.now(); st.show=!!on; paint(key); }
function setPin(key,on){ const st=BARS[key]; if(!st) return; st.pin=!!on; st.show=false; LS.set('ahPin_'+key,st.pin?'1':'0'); paint(key); }
function hideAll(except){ Object.keys(BARS).forEach(k=>{ const st=BARS[k]; if(k!==except&&st.show&&!st.pin) show(k,false); }); }
document.addEventListener('pointerdown',e=>{ const t=e.target; Object.keys(BARS).forEach(k=>{ const st=BARS[k]; if(!st.show||st.pin) return;
  if(t&&t.closest&&(st.el.contains(t)||st.strip.contains(t)||t.closest('[role="dialog"],.rb-dlg,.ui-tip,.tip-pop,.cmd-pop'))) return; show(k,false); }); },true);
document.addEventListener('keydown',e=>{ if(e.key==='Escape') hideAll(); });
window.addEventListener('scroll',()=>Object.values(BARS).forEach(place),{passive:true});
window.addEventListener('resize',()=>Object.values(BARS).forEach(place));
function init(){ let n=0; const go=()=>{ Object.keys(DEF).forEach(attach); if(Object.keys(BARS).length<Object.keys(DEF).length&&n++<40) setTimeout(go,250); }; go();
  setInterval(()=>{ Object.keys(BARS).forEach(k=>{ const st=BARS[k]; if(!st.pin&&!st.show){ const sm=st.strip.querySelector('.ah-sum'); if(sm){ try{ const v=DEF[k].sum(); if(sm.textContent!==v) sm.textContent=v; }catch(e){} } } }); },1500); }
window.AutoHide={attach,show,setPin,paint,get bars(){ return BARS; },state:k=>BARS[k]?{pin:BARS[k].pin,show:BARS[k].show}:null};
if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',init); else init();
})();
