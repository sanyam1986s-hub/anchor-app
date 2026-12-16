/* ==========================================================================
   SUPPORT MODEL v1.0 (v2.7) — สร้าง/บันทึก/เรียก Model + แถบ Assign ในแท็บแบบจำลอง 2D
   - แถบคำสั่ง Model (#spMdlBar) ในการ์ดแบบจำลอง: 🆕 สร้าง Model · 💾 บันทึก · 📂 Model ที่บันทึกไว้ · 🔩 จุดต่อที่บันทึกไว้
   - แถบ 🎯 Assign (#spAssign): คลิก Member / แผ่นยึด / 🔩 จุดต่อ ในรูป → ช่องค่าของชิ้นนั้น (แก้แล้วคำนวณทันที)
       ดับเบิลคลิก = หน้าแก้ไขเต็มจอ 3 ขั้น (SupportEditor ① รูปแบบ ② ค่า ③ ตรวจ/ใช้)
   - ดับเบิลคลิกการ์ดรูปแบบ T1–T5 (หรือ 🆕) → popup สร้าง Model 3 ขั้น:
       ① เลือกรูปแบบ ② ตั้งชื่อ + ป้อนระยะ / แรง / หน้าตัด (รูป 2D อัปเดตทันที) ③ 💾 บันทึก · ▶ ส่งไปวิเคราะห์/ออกแบบ
   - คลัง Model / จุดต่อ เก็บในเครื่อง (localStorage) + Export / Import ไฟล์ .json
   ไม่แตะการคำนวณ: ทุกช่องเป็น mirror ของช่องเดิมใน SupportUI (id เดิม)
   ========================================================================== */
(function(){
'use strict';
const $=id=>document.getElementById(id);
const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const f3=v=>isFinite(v)?(+v).toFixed(3):'—';
const U=()=>window.SupportUI, ED=()=>window.SupportEditor;
const KM='spModels.v1', KJ='spJoints.v1';
/* เก็บในเครื่อง (localStorage) · ถ้าเบราว์เซอร์ปิดไว้ (ไฟล์เปิดแบบ file:// บางเครื่อง / โหมดส่วนตัว) ใช้หน่วยความจำชั่วคราว + แจ้งให้ Export */
const MEM={}; let memOnly=false;
const LS={get:k=>{ try{ if(!memOnly){ const v=JSON.parse(localStorage.getItem(k)||'[]'); return Array.isArray(v)?v:[]; } }catch(e){ memOnly=true; } return (MEM[k]||[]).slice(); },
  set:(k,v)=>{ MEM[k]=v.slice(); try{ if(!memOnly){ localStorage.setItem(k,JSON.stringify(v)); return true; } }catch(e){ memOnly=true; } return 'mem'; }};
const MON=['ม.ค.','ก.พ.','มี.ค.','เม.ย.','พ.ค.','มิ.ย.','ก.ค.','ส.ค.','ก.ย.','ต.ค.','พ.ย.','ธ.ค.'];
const thDate=t=>{ const d=new Date(t); if(isNaN(d)) return '—'; const p=n=>String(n).padStart(2,'0'); return `${d.getDate()} ${MON[d.getMonth()]} ${d.getFullYear()+543} ${p(d.getHours())}:${p(d.getMinutes())}`; };
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const JOINT_IDS=['sp_bd','sp_bn','sp_btp','sp_bg','sp_pf','sp_bgeo'];
let cur={id:null,name:''}, popStep=1, msg='';

/* ---------- mirror ช่องค่า (ชี้กลับช่องเดิมด้วย id หรือ index) ---------- */
function mirrorEl(o,label,reg){ if(!o) return '';
  const i=reg.push(o)-1, lab=label||(((o.closest('.field')||{}).querySelector&&o.closest('.field').querySelector('label'))||{}).textContent||o.id||'';
  const ctl=o.tagName==='SELECT'?`<select data-m="${i}">${o.innerHTML}</select>`:`<input type="${o.type==='number'?'number':'text'}" data-m="${i}" step="${o.step||'any'}"${o.readOnly?' readonly':''}>`;
  return `<label class="ae-f"><span>${esc(String(lab).trim())}</span>${ctl}</label>`; }
const mirror=(id,label,reg)=>mirrorEl($(id),label,reg);
function sync(box){ if(!box||!box.__reg) return; box.querySelectorAll('[data-m]').forEach(m=>{ const o=box.__reg[+m.dataset.m]; if(!o||m===document.activeElement) return; if(m.tagName==='SELECT'&&m.innerHTML!==o.innerHTML) m.innerHTML=o.innerHTML; m.value=o.value; }); }
function onM(e){ const m=e.target.closest&&e.target.closest('[data-m]'); if(!m) return; const box=e.currentTarget, o=box.__reg&&box.__reg[+m.dataset.m]; if(!o) return;
  e.stopPropagation(); o.value=m.value; o.dispatchEvent(new Event(e.type,{bubbles:true})); }
function wireM(box){ if(box.__mw) return; box.__mw=1; box.addEventListener('input',onM); box.addEventListener('change',onM); }

/* ---------- แถบคำสั่ง Model + Assign ในการ์ดแบบจำลอง ---------- */
function card(){ const s=$('spSvg'); return s&&s.closest('.card'); }
function build(){
  const c=card(); if(!c||$('spMdlBar')) return !!$('spMdlBar');
  const h=c.querySelector('h2'); if(!h) return false;
  const bar=document.createElement('div'); bar.id='spMdlBar'; bar.className='sm-bar';
  bar.innerHTML=`<button type="button" class="action-btn" data-sm="save" data-tip="บันทึก Model|บันทึกค่าทั้งหมดของ Model นี้ (ระยะ แรง หน้าตัด แผ่นยึด จุดต่อ ค่าที่ 🔒) ไว้ในเครื่อง">💾 บันทึก Model</button>
    <button type="button" class="action-btn" data-sm="lib" data-tip="Model ที่บันทึกไว้|เลือก Model เก่ามาแก้ไขและออกแบบอีกครั้ง · ทำสำเนา · ลบ · Export / Import ไฟล์">📂 Model ที่บันทึกไว้ <b class="sm-n" id="smN"></b></button>
    <button type="button" class="action-btn" data-sm="jlib" data-tip="จุดต่อที่บันทึกไว้|เรียกรูปแบบ Bolt จุดต่อที่บันทึกไว้มาใช้กับ Model นี้">🔩 จุดต่อที่บันทึกไว้ <b class="sm-n" id="smJN"></b></button>
    <span class="sm-cur" id="smCur"></span>`;
  h.after(bar);
  const a=document.createElement('div'); a.id='spAssign'; a.className='sm-assign'; a.__reg=[];
  const tabs=$('spInTabs'); (tabs&&tabs.parentNode===c?tabs:bar).after(a);
  wireM(a);
  bar.addEventListener('click',e=>{ const b=e.target.closest('[data-sm]'); if(!b) return; const k=b.dataset.sm;
    if(k==='new') openPop(1); else if(k==='save') openPop(3); else if(k==='lib') openLib('m'); else if(k==='jlib') openLib('j'); });
  a.addEventListener('click',e=>{ const b=e.target.closest('[data-as]'); if(!b) return; const k=b.dataset.as, ed=ED();
    if(k==='full'&&ed) ed.open(ed.sel||undefined,1); else if(k==='clear'&&ed) ed.select(null);
    else if(k==='load'&&window.SupportLoads&&ed&&ed.sel) SupportLoads.openPop(ed.sel.split(':')[1]);
    else if(k==='jsave') saveJoint(); else if(k==='japply'){ const s=$('smJSel'); if(s&&s.value) applyJoint(s.value); } });
  paintBar(); assign();
  return true;
}
function paintBar(){ if(typeof paintJob==='function') try{ paintJob(); }catch(e){} const n=$('smN'), j=$('smJN'), c=$('smCur'); const M=LS.get(KM), J=LS.get(KJ);
  if(n) n.textContent=M.length?'('+M.length+')':''; if(j) j.textContent=J.length?'('+J.length+')':'';
  if(c) c.innerHTML=cur.id?`📄 <b>${esc(cur.name)}</b>`:'<span class="hint">Model ยังไม่ได้บันทึก</span>'; }
function jointOf(l,node){ const js=(l&&l.an.model.joints)||[]; return js.find(x=>x.node===node)||null; }
function jointPresetsHtml(type){ const J=LS.get(KJ).filter(x=>!type||x.type===type);
  return `<div class="sm-jrow"><button type="button" class="action-btn" data-as="jsave">💾 บันทึกจุดต่อนี้</button>${J.length?`<select id="smJSel">${J.map(x=>`<option value="${esc(x.id)}">${esc(x.name)} — ${esc(x.sum||'')}</option>`).join('')}</select><button type="button" class="action-btn" data-as="japply">📂 ใช้จุดต่อที่เลือก</button>`:'<span class="hint">ยังไม่มีจุดต่อที่บันทึกไว้สำหรับชนิดนี้</span>'}</div>`; }
function assign(){
  const a=$('spAssign'); if(!a) return; const ed=ED(), l=U()&&U()._st&&U()._st.last; a.__reg=[];
  const sel=ed&&ed.sel, jn=ed&&ed.selJoint, st=ed?ed.state():{rows:[]};
  const mine=st.rows.filter(x=>x.k===sel||(jn&&x.k==='joint:'+jn)), worst=mine.reduce((p,x)=>!p||x.v>p.v?x:p,null);
  const chip=worst?`<span class="sm-r ${worst.v>1+1e-9?'ng':worst.v>0.9?'w':'ok'}">Ratio ${f3(worst.v)} ${worst.v>1+1e-9?'❌':'✅'}</span>`:'';
  const btns=`<button type="button" class="action-btn primary" data-as="full" data-tip="ตั้งค่าเต็มจอ 3 ขั้น|① เลือกรูปแบบ ② ป้อน/แก้ค่า ③ ตรวจสอบ แล้วใช้ในแบบ (หรือดับเบิลคลิกชิ้นส่วน)">⚙️ ตั้งค่า 3 ขั้น (ดับเบิลคลิก)</button>`;
  let body='', title='';
  if(!sel||!l){ title='🎯 ยังไม่ได้เลือกชิ้นส่วน';   // v2.8.3: ไม่สะท้อนช่องระยะซ้ำกับแท็บ 1.
    body=`<p class="hint">คลิก Member / แผ่นยึด / 🔩 จุดต่อ ในรูป Model → แท็บนี้แสดงช่องค่าของชิ้นนั้น · ดับเบิลคลิก = หน้าแก้ไขเต็มจอ 3 ขั้น (เลือกรูปแบบ · หน้าตัดประหยัด ±2 · ตรวจ) · ระยะ แรง วัสดุ ป้อนในแท็บ 1 · 1ก · 2</p>`; }
  else { const [t,id]=sel.split(':'), md=l.an.model;
    if(jn){ const j=jointOf(l,jn); title=`🎯 Assign: 🔩 ${esc(j?j.label:'จุดต่อ '+jn)}`;
      body=`<div class="ae-fs">${['sp_bd','sp_bn','sp_btp','sp_bg','sp_pf'].map(k=>mirror(k,null,a.__reg)).join('')}</div><div class="sm-jrow"><button type="button" class="action-btn" data-sj-open="${esc(jn)}">🔩 รูปแบบ Bolt / พิกัด (popup 2 ขั้น)</button><span class="hint" >${esc((($('sjSum')||{}).textContent)||'')}</span></div>${jointPresetsHtml(j&&j.type)}`; }
    else if(t==='mem'){ const m=md.members.find(x=>x.id===id); const g=m&&m.group, gl=m?((((window.SupportEngine||{}).TEMPLATES||{})[l.cfg.tpl]||{}).groups||{})[g]:'';
      title=`🎯 Assign: Member ${esc(id)}${gl?' — '+esc(gl):''}`;
      const ax=$('sp_axw_'+g)&&$('sp_axw_'+g).style.visibility!=='hidden'?mirror('sp_ax_'+g,'การวางหน้าตัด',a.__reg):'';
      body=`<div class="ae-fs">${mirror('sp_t_'+g,'ชนิดหน้าตัด',a.__reg)}${mirror('sp_s_'+g,'ขนาด',a.__reg)}${ax}${mirror('sp_mat','เกรดเหล็ก',a.__reg)}</div>
        <div class="sm-jrow"><button type="button" class="action-btn" data-as="load">➡️ แรงบน Member ${esc(id)}</button>${(md.joints||[]).filter(j=>j.member===id).map(j=>`<button type="button" class="action-btn" data-sj-open="${esc(j.node)}">🔩 จุดต่อ ${esc(j.node)}</button>`).join('')}</div>`; }
    else if(t==='plate'){ const MG=l.pcs&&l.pcs[0]&&l.pcs[0].merged;
      title=`🎯 Assign: ${esc(ed.partTH(sel))}`;
      const ids=MG?['sp_mB','sp_mN','sp_mtp','sp_mn','sp_ped','sp_ped2','sp_w']:id===((md.plates[0]||{}).node)?['sp_pB','sp_pN','sp_ptp','sp_pn','sp_ped','sp_ped2','sp_w']:['sp_qB','sp_qN','sp_qtp','sp_qn','sp_w'];
      const pk=Math.max(0,md.plates.findIndex(x=>x.node===id)), mf=U()&&U().mountForm?U().mountForm(pk):'';
      body=mf+`<div class="ae-fs">${ids.map(k=>mirror(k,null,a.__reg)).join('')}</div>${$('sp_merge')?'<div class="sp-mbtns"><button type="button" class="action-btn" data-spm="1">🔗 รวมเป็นแผ่นเดียว</button><button type="button" class="action-btn" data-spm="0">↔ แยก 2 แผ่น</button><button type="button" class="action-btn" data-spm="">⚙️ อัตโนมัติ</button></div>':''}`; } }
  a.innerHTML=`<div class="sm-ahead"><b>${title}</b>${chip}<span class="ae-sp"></span>${sel?btns+'<button type="button" class="action-btn" data-as="clear">✖ ยกเลิกเลือก</button>':''}</div>${body}`;
  a.classList.toggle('on',!!sel); sync(a);
}

/* ---------- popup สร้าง Model 3 ขั้น ---------- */
function popEl(){ let p=$('smPop'); if(p) return p;
  p=document.createElement('div'); p.id='smPop'; p.className='sm-pop sm-saveonly'; p.setAttribute('role','dialog'); p.setAttribute('aria-label','สร้าง / แก้ Model');
  p.innerHTML=`<div class="sm-box"><div class="sm-head"><b>💾 บันทึก Model Support</b><span class="ae-sp"></span><button type="button" class="action-btn" data-smp="close">✖ ปิด</button></div>
    <div class="se-steps">${[[1,'① เลือกรูปแบบ'],[2,'② ตั้งชื่อ + ป้อนค่า'],[3,'③ 💾 บันทึก · ▶ วิเคราะห์']].map(([n,t])=>`<button type="button" class="se-step" data-smstep="${n}">${t}</button>`).join('')}</div>
    <div class="sm-body"><div class="sm-main" id="smMain"></div><div class="sm-prev"><div id="smPrev" class="sm-svg"></div><div id="smVer" class="sm-ver"></div></div></div>
    <div class="se-stnav"><button type="button" class="action-btn" data-smgo="-1">◀ ก่อนหน้า</button><span class="hint" id="smMsg"></span><button type="button" class="action-btn primary" data-smgo="1">ถัดไป ▶</button></div></div>`;
  ($('supportApp')||document.body).appendChild(p); p.__reg=[]; wireM(p);
  p.addEventListener('click',e=>{ const t=e.target;
    if(t===p||t.closest('[data-smp="close"]')){ closePop(); return; }
    const s=t.closest('[data-smstep]'); if(s){ popGo(+s.dataset.smstep); return; }
    const g=t.closest('[data-smgo]'); if(g){ popGo(popStep+(+g.dataset.smgo)); return; }
    const tp=t.closest('[data-smtpl]'); if(tp){ const b=document.querySelector(`#supportApp .sp-tpl[data-tpl="${tp.dataset.smtpl}"]`); if(b) b.click(); cur={id:null,name:''}; msg=''; popGo(2); return; }
    const md=t.closest('[data-smmode]'); if(md){ const b=document.querySelector(`#supportApp .sp-mode[data-mode="${md.dataset.smmode}"]`); if(b) b.click(); render(); return; }
    const sm=t.closest('[data-smsave]'); if(sm){ saveModel(sm.dataset.smsave==='new'); return; }
    if(t.closest('[data-smrun]')){ run(); return; }
    const o=t.closest('[data-smopen]'); if(o){ loadModel(o.dataset.smopen); return; } });
  p.addEventListener('input',e=>{ if(e.target.id==='smName'){ cur.name=e.target.value; } });
  document.addEventListener('keydown',e=>{ if(e.key==='Escape'&&p.classList.contains('open')&&!$('ldPop')&&!(window.SupportJoint&&$('sjPop')&&$('sjPop').classList.contains('open'))) closePop(); });
  return p; }
function openPop(n){ const p=popEl(); p.classList.add('open'); document.documentElement.classList.add('ae-lock'); popGo(n||1); }
function closePop(){ const p=$('smPop'); if(!p) return; p.classList.remove('open'); if(!($('seFull')&&$('seFull').classList.contains('open'))) document.documentElement.classList.remove('ae-lock'); }
/* v2.8.3: popup เหลือขั้นบันทึกเท่านั้น — เลือกรูปแบบ/ป้อนค่า ทำในแท็บ 📝 ป้อนค่า (ไม่ซ้ำ) */
function popGo(n){ popStep=3; render(); }
function render(){
  const p=$('smPop'); if(!p||!p.classList.contains('open')) return; const u=U(), l=u&&u._st&&u._st.last, SE=window.SupportEngine; p.__reg=[];
  p.querySelectorAll('[data-smstep]').forEach(b=>b.classList.toggle('active',+b.dataset.smstep===popStep));
  p.querySelectorAll('[data-smgo]').forEach(b=>{ b.disabled=(+b.dataset.smgo<0&&popStep===1)||(+b.dataset.smgo>0&&popStep===3); });
  const M=$('smMain'), tpl=u._st.tpl, mode=u._st.mode;
  if(popStep===1){
    const recent=LS.get(KM).slice(0,6);
    M.innerHTML=`<h4>① เลือกรูปแบบโครงสร้าง</h4><div class="se-opts sm-tpls">${[...document.querySelectorAll('#supportApp .sp-tpl')].map(b=>`<button type="button" class="se-opt sm-tpl${b.dataset.tpl===tpl?' cur':''}" data-smtpl="${b.dataset.tpl}">${b.innerHTML}${b.dataset.tpl===tpl?'<i>ใช้อยู่</i>':''}</button>`).join('')}</div>
      ${recent.length?`<h4>📂 หรือเริ่มจาก Model ที่บันทึกไว้</h4><div class="se-opts">${recent.map(m=>`<button type="button" class="se-opt" data-smopen="${esc(m.id)}"><b>${esc(m.name)}</b><span>${esc(m.tpl)} · ${thDate(m.t)}</span>${m.snap&&m.snap.result?`<span class="se-r ${m.snap.result.ok?'ok':'ng'}">Ratio ${f3(m.snap.result.max)}</span>`:''}</button>`).join('')}</div>`:''}`;
  } else if(popStep===2){
    const T=SE.TEMPLATES[tpl], R=p.__reg, ld=[...document.querySelectorAll('#supportApp .sp-ld')];
    const rootOk=$('spRootWrap')&&$('spRootWrap').style.display!=='none';
    const keys=[...new Set(ld.map(i=>i.dataset.k))], cases=[...new Set(ld.map(i=>i.dataset.c))];
    M.innerHTML=`<h4>② ${esc(T.name)}</h4>
      <label class="ae-f sm-name"><span>ชื่อ Model</span><input type="text" id="smName" placeholder="เช่น ขาแขวนรางเคเบิล ชั้น 2 แนว A" value="${esc(cur.name)}"></label>
      <div class="ae-grp sm-g"><h4>📏 ระยะ · ฐานรองรับ</h4><div class="ae-fs">${[...document.querySelectorAll('#spParams input')].map(i=>mirrorEl(i,null,R)).join('')}${rootOk?mirror('sp_root','จุดยึดแขนที่ผนัง/เสา',R):''}</div></div>
      <div class="ae-grp sm-g"><h4>⬇️ แรงที่ปลายแขน (kg)</h4><table class="sp-table sm-ld"><thead><tr><th></th>${cases.map(c=>`<th>${esc(c)}</th>`).join('')}</tr></thead><tbody>${keys.map(k=>`<tr><td>${esc(k)}</td>${cases.map(c=>{ const i=ld.find(x=>x.dataset.k===k&&x.dataset.c===c); return `<td>${i?`<input type="number" data-m="${R.push(i)-1}" step="any">`:''}</td>`; }).join('')}</tr>`).join('')}</tbody></table>
        <button type="button" class="action-btn" onclick="window.SupportLoads&&SupportLoads.openPop()">🧮 Load Case · Combination · แรงบน Member…</button></div>
      <div class="ae-grp sm-g"><h4>┃ หน้าตัด · วัสดุ</h4><div class="ae-fs">${Object.entries(T.groups).map(([g,lab])=>mirror('sp_t_'+g,lab+' — ชนิด',R)+mirror('sp_s_'+g,lab+' — ขนาด',R)).join('')}${mirror('sp_mat','เกรดเหล็ก',R)}</div>
        <div class="sm-mode">${[['design','🔧 ออกแบบอัตโนมัติ (เลือกหน้าตัดให้)'],['check','✍ ตรวจตามค่าที่ป้อน']].map(([k,t])=>`<button type="button" class="action-btn${mode===k?' primary':''}" data-smmode="${k}">${t}</button>`).join('')}</div></div>`;
  } else {
    const s=u.snapshot(), r=s.result;
    M.innerHTML=`<h4>③ บันทึก แล้วส่งไปวิเคราะห์ / ออกแบบ</h4>
      <label class="ae-f sm-name"><span>ชื่อ Model</span><input type="text" id="smName" placeholder="ตั้งชื่อ Model" value="${esc(cur.name)}"></label>
      <table class="sp-table sm-sum"><tbody><tr><td>รูปแบบ</td><td>${esc(s.tplName)}</td></tr><tr><td>ระยะ</td><td>${Object.entries((l&&l.cfg.p)||{}).map(([k,v])=>`${esc(k)} = ${v} cm`).join(' · ')}</td></tr>
        <tr><td>หน้าตัด</td><td>${l?l.mcs.map(x=>`${esc(x.m.id)}: ${esc(x.m.sec.name)}`).join(' · '):''}</td></tr>
        <tr><td>ผลล่าสุด</td><td class="se-r ${r&&r.ok?'ok':'ng'}">${r?(r.ok?`✅ ผ่าน ${r.n} รายการ`:`❌ ไม่ผ่าน ${r.bad}/${r.n}`)+` · Ratio สูงสุด ${f3(r.max)}`:'—'}</td></tr>
        <tr><td>บันทึกล่าสุด</td><td>${cur.id?esc(cur.name)+' · '+thDate((LS.get(KM).find(m=>m.id===cur.id)||{}).t):'ยังไม่ได้บันทึก'}</td></tr></tbody></table>
      <div class="sm-acts"><button type="button" class="action-btn" data-smsave="cur">💾 ${cur.id?'บันทึกทับ':'บันทึก Model'}</button>${cur.id?'<button type="button" class="action-btn" data-smsave="new">💾 บันทึกเป็นชื่อใหม่</button>':''}
        <button type="button" class="action-btn primary" data-smrun="1">▶ ส่งไปวิเคราะห์ / ออกแบบ</button></div>`;
  }
  wireM(p); sync(p); const m=$('smMsg'); if(m) m.innerHTML=msg||(popStep===1?'เลือกการ์ดรูปแบบ (หรือ Model ที่บันทึกไว้)':popStep===2?'ป้อนค่า — รูปด้านขวาอัปเดตทันที':'บันทึก แล้วกด ▶ วิเคราะห์');
  preview();
}
function preview(){ const pv=$('smPrev'), sv=$('spSvg'), v=$('smVer'), vd=$('spVerdict'); if(!pv||!sv) return;
  const c=sv.cloneNode(true); c.removeAttribute('id'); c.setAttribute('class','sp-svg sm-svgc'); c.querySelectorAll('.sp-mhit,.sp-phit,.sp-jhit').forEach(x=>x.removeAttribute('data-mem')); pv.innerHTML=''; pv.appendChild(c);
  if(v&&vd){ v.className='sm-ver '+(vd.className.includes('ng')?'ng':'ok'); v.innerHTML=vd.innerHTML; } }
function run(){ const n=$('smName'); if(n) cur.name=n.value.trim(); const u=U(); u.compute(); closePop();
  if(window.SupportLayout){ SupportLayout.setView('brief'); }
  const c=card(); if(c&&c.scrollIntoView) c.scrollIntoView({behavior:'smooth',block:'start'}); paintBar(); assign(); }

/* ---------- คลัง Model ---------- */
function saveModel(asNew,nm){
  const n=$('smName'); let name=(nm||(n&&n.value)||cur.name||'').trim();
  const u=U(); u.compute(); const s=u.snapshot();
  if(!name) name=`${s.tpl} — ${thDate(Date.now())}`;
  const M=LS.get(KM); let id=(!asNew&&cur.id&&M.some(m=>m.id===cur.id))?cur.id:uid();
  if(asNew&&name===cur.name) name+=' (สำเนา)';
  const rec={id,name,tpl:s.tpl,t:Date.now(),snap:s}; const i=M.findIndex(m=>m.id===id); if(i>=0) M.splice(i,1); M.unshift(rec);
  const ok=LS.set(KM,M); cur={id,name}; msg=ok===true?`💾 บันทึก “${esc(name)}” แล้ว (${M.length} Model ในเครื่อง)`:`💾 บันทึก “${esc(name)}” ไว้ชั่วคราว — เบราว์เซอร์นี้ปิดที่เก็บข้อมูล ปิดหน้าแล้วจะหาย ใช้ 📂 → ⬇ Export เก็บเป็นไฟล์`;
  paintBar(); render(); return rec; }
function loadModel(id,stay){ const m=LS.get(KM).find(x=>x.id===id); if(!m) return false;
  const ok=U().restore(m.snap); if(!ok) return false; cur={id:m.id,name:m.name}; msg=`📂 เปิด “${esc(m.name)}” — แก้ค่าแล้วกด ▶ วิเคราะห์ หรือ 💾 บันทึก`;
  closeLib(); if(!stay&&window.SupportDock){ SupportDock.open('in'); if(window.SupportLayout) SupportLayout.setTab('p1',true); } paintBar(); assign(); return true; }
function dupModel(id){ const M=LS.get(KM), m=M.find(x=>x.id===id); if(!m) return; const c=JSON.parse(JSON.stringify(m)); c.id=uid(); c.name=m.name+' (สำเนา)'; c.t=Date.now(); M.unshift(c); LS.set(KM,M); paintBar(); renderLib(); }
function delModel(id){ LS.set(KM,LS.get(KM).filter(x=>x.id!==id)); if(cur.id===id) cur={id:null,name:''}; paintBar(); renderLib(); }
function download(name,obj){ try{ const b=new Blob([JSON.stringify(obj,null,1)],{type:'application/json'}), a=document.createElement('a'); a.href=URL.createObjectURL(b); a.download=name; document.body.appendChild(a); a.click(); setTimeout(()=>{ URL.revokeObjectURL(a.href); a.remove(); },500); return true; }catch(e){ return false; } }
function exportAll(id){ const M=LS.get(KM), J=LS.get(KJ), sel=id?M.filter(m=>m.id===id):M;
  return download(id&&sel[0]?`Support_${sel[0].name.replace(/[^\w฀-๿-]+/g,'_')}.json`:'Support_Models.json',{app:'Anchor & Support Design',kind:'support-models',v:'2.7',models:sel,joints:id?[]:J}); }
function importText(txt){ let o; try{ o=JSON.parse(txt); }catch(e){ return {ok:false,msg:'ไฟล์ไม่ใช่ JSON'}; }
  const ms=Array.isArray(o)?o:(o&&o.models)||[], js=(o&&o.joints)||[];
  const M=LS.get(KM), J=LS.get(KJ); let nm=0, nj=0;
  ms.forEach(m=>{ if(m&&m.snap&&m.snap.tpl&&m.name){ const c=Object.assign({},m,{id:M.some(x=>x.id===m.id)?uid():(m.id||uid())}); M.unshift(c); nm++; } });
  js.forEach(j=>{ if(j&&j.vals&&j.name){ const c=Object.assign({},j,{id:J.some(x=>x.id===j.id)?uid():(j.id||uid())}); J.unshift(c); nj++; } });
  LS.set(KM,M); LS.set(KJ,J); paintBar(); renderLib(); return {ok:nm+nj>0,nm,nj,msg:`⬆ นำเข้า ${nm} Model · ${nj} จุดต่อ`}; }

/* ---------- คลังจุดต่อ ---------- */
function jointSum(){ const g=U().readGeo&&U().readGeo(), b=id=>($(id)||{}).value||'';
  const j=((U()._st.last||{an:{model:{joints:[]}}}).an.model.joints[0]||{}), pt=j.type==='endplate'?'End plate':'Gusset';
  return `${g?g.pts.length:b('sp_bn')}-${b('sp_bd')}${g?' · พิกัด '+g.pat:''} · ${pt} ${(+b('sp_btp')*10).toFixed(0)} มม.`; }
function saveJoint(name){ const l=U()._st.last, j=l&&l.an.model.joints[0]; if(!j) return null;
  const vals={}; JOINT_IDS.forEach(k=>{ const e=$(k); if(e) vals[k]=e.value; });
  const J=LS.get(KJ), rec={id:uid(),name:name||`จุดต่อ ${j.type==='endplate'?'End Plate':'Gusset'} ${l.cfg.tpl} — ${thDate(Date.now())}`,type:j.type,tpl:l.cfg.tpl,t:Date.now(),vals,sum:jointSum()};
  J.unshift(rec); LS.set(KJ,J); paintBar(); assign(); renderLib(); return rec; }
function applyJoint(id){ const j=LS.get(KJ).find(x=>x.id===id), u=U(), l=u._st.last, jt=l&&l.an.model.joints[0]; if(!j||!jt) return false;
  const same=j.type===jt.type; Object.entries(j.vals).forEach(([k,v])=>{ if(k==='sp_bgeo'&&!same) return; const e=$(k); if(e){ e.value=v; if(k!=='sp_bgeo') u._st.lock[k]=true; } });
  if(window.SupportConn&&SupportConn.paintLocks) SupportConn.paintLocks(); u.compute(); if(window.SupportJoint&&SupportJoint.summary) SupportJoint.summary(); assign(); renderLib(); return same?'all':'size'; }
function delJoint(id){ LS.set(KJ,LS.get(KJ).filter(x=>x.id!==id)); paintBar(); assign(); renderLib(); }

/* ---------- popup คลัง ---------- */
let libTab='m';
function libEl(){ let p=$('smLib'); if(p) return p;
  p=document.createElement('div'); p.id='smLib'; p.className='sm-pop sm-lib'; p.setAttribute('role','dialog'); p.setAttribute('aria-label','Model และจุดต่อที่บันทึกไว้');
  p.innerHTML=`<div class="sm-box"><div class="sm-head"><b>📂 ที่บันทึกไว้ในเครื่อง</b><span class="ae-sp"></span>
     <button type="button" class="action-btn" data-sl="exp">⬇ Export ทั้งหมด (.json)</button><label class="action-btn sm-imp">⬆ Import<input type="file" id="smImp" accept=".json,application/json" hidden></label>
     <button type="button" class="action-btn" data-sl="close">✖ ปิด</button></div>
   <div class="viewbar"><button type="button" class="viewbtn" data-slt="m">🏗️ Model</button><button type="button" class="viewbtn" data-slt="j">🔩 จุดต่อ</button></div>
   <div id="smLibBody" class="sm-libbody"></div><p class="hint" id="smLibMsg"></p></div>`;
  ($('supportApp')||document.body).appendChild(p);
  p.addEventListener('click',e=>{ const t=e.target;
    if(t===p||t.closest('[data-sl="close"]')){ closeLib(); return; }
    if(t.closest('[data-sl="exp"]')){ exportAll(); return; }
    const tb=t.closest('[data-slt]'); if(tb){ libTab=tb.dataset.slt; renderLib(); return; }
    const a=t.closest('[data-sla]'); if(!a) return; const [k,id]=a.dataset.sla.split('|');
    if(k==='open') loadModel(id); else if(k==='dup') dupModel(id); else if(k==='exp') exportAll(id);
    else if(k==='del'){ if(a.dataset.sure){ delModel(id); } else { a.dataset.sure='1'; a.textContent='ยืนยันลบ?'; a.classList.add('danger'); } }
    else if(k==='japply'){ const r=applyJoint(id); const m=$('smLibMsg'); if(m) m.textContent=r==='size'?'ใช้ขนาด/จำนวน Bolt แล้ว (รูปแบบพิกัดเป็นคนละชนิดจุดต่อ จึงไม่นำมา)':'ใช้จุดต่อแล้ว — ค่าที่นำมาถูก 🔒 ล็อก'; }
    else if(k==='jdel'){ if(a.dataset.sure) delJoint(id); else { a.dataset.sure='1'; a.textContent='ยืนยันลบ?'; a.classList.add('danger'); } } });
  p.querySelector('#smImp').addEventListener('change',e=>{ const f=e.target.files&&e.target.files[0]; if(!f) return; const r=new FileReader(); r.onload=()=>{ const o=importText(String(r.result)); const m=$('smLibMsg'); if(m) m.textContent=o.msg; }; r.readAsText(f); e.target.value=''; });
  return p; }
function openLib(t){ libTab=t||libTab; const p=libEl(); p.classList.add('open'); renderLib(); }
function closeLib(){ const p=$('smLib'); if(p) p.classList.remove('open'); }
function renderLib(){ const p=$('smLib'); if(!p||!p.classList.contains('open')) return;
  p.querySelectorAll('[data-slt]').forEach(b=>b.classList.toggle('active',b.dataset.slt===libTab));
  const B=$('smLibBody');
  if(libTab==='m'){ const M=LS.get(KM);
    B.innerHTML=M.length?`<table class="sp-table sm-libt"><thead><tr><th>ชื่อ Model</th><th>รูปแบบ</th><th>บันทึกเมื่อ</th><th>ผลล่าสุด</th><th></th></tr></thead><tbody>${M.map(m=>{ const r=m.snap&&m.snap.result; return `<tr class="${m.id===cur.id?'cur':''}"><td style="text-align:left"><b>${esc(m.name)}</b></td><td>${esc(m.tpl)}</td><td>${thDate(m.t)}</td><td class="se-r ${r&&r.ok?'ok':'ng'}">${r?(r.ok?'✅':'❌')+' '+f3(r.max):'—'}</td>
      <td class="sm-acts"><button type="button" class="action-btn primary" data-sla="open|${esc(m.id)}">📂 เปิดแก้ไข</button><button type="button" class="action-btn" data-sla="dup|${esc(m.id)}">📄 สำเนา</button><button type="button" class="action-btn" data-sla="exp|${esc(m.id)}">⬇</button><button type="button" class="action-btn" data-sla="del|${esc(m.id)}">🗑 ลบ</button></td></tr>`; }).join('')}</tbody></table>`:'<p class="hint">ยังไม่มี Model ที่บันทึกไว้ — กด 💾 บันทึก Model ในแท็บแบบจำลอง</p>';
  } else { const J=LS.get(KJ), jt=((U()._st.last||{an:{model:{joints:[]}}}).an.model.joints[0]||{}).type;
    B.innerHTML=J.length?`<table class="sp-table sm-libt"><thead><tr><th>ชื่อจุดต่อ</th><th>ชนิด</th><th>รายละเอียด</th><th>บันทึกเมื่อ</th><th></th></tr></thead><tbody>${J.map(j=>`<tr><td style="text-align:left"><b>${esc(j.name)}</b></td><td>${j.type==='endplate'?'End Plate':'Gusset'}${j.type!==jt?' <span class="hint">(ต่างชนิด)</span>':''}</td><td>${esc(j.sum||'')}</td><td>${thDate(j.t)}</td>
      <td class="sm-acts"><button type="button" class="action-btn primary" data-sla="japply|${esc(j.id)}">📂 ใช้กับ Model นี้</button><button type="button" class="action-btn" data-sla="jdel|${esc(j.id)}">🗑 ลบ</button></td></tr>`).join('')}</tbody></table>`:'<p class="hint">ยังไม่มีจุดต่อที่บันทึกไว้ — คลิก 🔩 ในรูป แล้วกด 💾 บันทึกจุดต่อนี้</p>'; } }


/* ---------- v2.9.5 หน้าแรก “📂 เปิดงาน” + popup 2 ขั้น (① สร้างใหม่ / เปิดงานเดิม → ② รายการ dropdown) ----------
   แทนแถวการ์ดรูปแบบ T1–T6 (ซ่อนไว้ แต่ยังอยู่ใน DOM ให้คำสั่งเดิมใช้ได้) */
let sj={step:1,mode:'new'};
const TPL=()=>(window.SupportEngine&&SupportEngine.TEMPLATES)||{};
const tplName=k=>String((TPL()[k]||{}).name||k).replace(/^แบบ\s*\d+\s*—\s*/,'');
const curTpl=()=>{ const l=U()&&U()._st&&U()._st.last; return (l&&l.cfg&&l.cfg.tpl)||(document.querySelector('.sp-tpl.active,.sp-tpl.on')||{dataset:{}}).dataset.tpl||''; };
function jobLine(){ const k=curTpl(); return `📄 งาน: <b>${cur.name?esc(cur.name):'ยังไม่ตั้งชื่อ / ยังไม่บันทึก'}</b> · รูปแบบ <b>${esc(k)}</b> ${esc(tplName(k))}`; }
function jobBar(){ const tp=$('spTpls'); if(!tp) return false; const strip=tp.parentNode&&tp.parentNode.classList.contains('sp-tstrip')?tp.parentNode:tp;
  strip.classList.remove('oj-pick'); strip.classList.add('oj-off'); /* v2.9.5 ซ่อนการ์ด 🏗 รูปแบบโครงสร้าง (Model) — เลือกชนิดผ่าน popup เปิดงาน */ let b=$('ojBar');
  if(!b){ b=document.createElement('div'); b.id='ojBar'; b.className='oj-bar';
    b.innerHTML=`<span class="oj-cur" id="ojCur"></span><button type="button" class="action-btn primary" data-oj="go|new">🆕 สร้างงานใหม่</button><button type="button" class="action-btn" data-oj="go|old">📂 เปิดงานเดิม <b id="ojN"></b></button><button type="button" class="action-btn" data-oj="wiz" id="ojWiz" title="ตั้งค่างานทีละขั้น (2 ขั้น) พร้อมรูปประกอบ">⚙️ ตั้งค่างาน 2 ขั้น</button><span class="hint oj-dbl">🖱️ ดับเบิลคลิกแถบงานนี้ หรือกด ⚙️ = ตั้งค่างาน 2 ขั้น (พร้อมรูปประกอบ) · เปลี่ยนชนิด Support ที่ 🆕 สร้างงานใหม่</span>`; }
  if(b.nextSibling!==strip) strip.before(b); paintJob(); return true; }
function paintJob(){ const c=$('ojCur'), n=$('ojN'); if(c) c.innerHTML=jobLine(); if(n) n.textContent=LS.get(KM).length?'('+LS.get(KM).length+')':''; }
function sjEl(){ let p=$('ojPop'); if(p) return p; p=document.createElement('div'); p.id='ojPop'; p.className='sm-pop oj-pop';
  p.innerHTML=`<div class="sm-box oj-box"><div class="oj-head"><b>📂 เปิดงาน Support</b><button type="button" class="small-btn" data-oj="close">✕ ปิด</button></div>
    <div class="oj-steps"><span data-ojs="1">① สร้างใหม่ / เปิดงานเดิม</span><span data-ojs="2">② เลือกจากรายการ</span></div><div id="ojBody"></div></div>`;
  ($('supportApp')||document.body).appendChild(p);
  p.addEventListener('click',e=>{ if(e.target===p) closeJob(); });
  return p; }
function sjRender(){ const p=sjEl(), B=$('ojBody'), M=LS.get(KM);
  p.querySelectorAll('[data-ojs]').forEach(x=>x.classList.toggle('on',+x.dataset.ojs===sj.step));
  const tabs=`<div class="oj-tabs"><button type="button" class="oj-tab${sj.mode==='new'?' on':''}" data-oj="mode|new">🆕 สร้างงานใหม่<small>เลือกชนิด Support แล้วตั้งชื่องาน</small></button><button type="button" class="oj-tab${sj.mode==='old'?' on':''}" data-oj="mode|old">📂 เปิดงานเดิม<small>${M.length?M.length+' งานที่บันทึกไว้ในเครื่อง':'ยังไม่มีงานที่บันทึก'}</small></button></div>`;
  if(sj.step===1){ B.innerHTML=tabs+`<div class="oj-foot"><button type="button" class="action-btn primary" data-oj="next">ถัดไป ▶</button></div>`; return; }
  if(sj.mode==='new'){ const k=curTpl()||Object.keys(TPL())[0];
    B.innerHTML=`<div class="oj-form"><label class="ae-f"><span>ชนิด Support (รูปแบบมาตรฐาน)</span><select id="ojTpl">${Object.keys(TPL()).map(t=>`<option value="${esc(t)}"${t===k?' selected':''}>${esc(t)} — ${esc(tplName(t))}</option>`).join('')}</select></label>
      <label class="ae-f"><span>ชื่องาน</span><input type="text" id="ojName" placeholder="เช่น ฟาร์มบางปลาม้า — Support ท่อดับเพลิง จุด 1"></label>
      <label class="oj-chk"><input type="checkbox" id="ojSave" checked> 💾 บันทึกเข้ารายการงานทันที</label></div>
      <div class="oj-foot"><button type="button" class="action-btn" data-oj="back">◀ ย้อนกลับ</button><button type="button" class="action-btn primary" data-oj="create">✔ สร้างงาน</button></div>`; return; }
  B.innerHTML=M.length?`<div class="oj-form"><label class="ae-f"><span>งานที่บันทึกไว้ (${M.length})</span><select id="ojList">${M.map(m=>`<option value="${esc(m.id)}"${m.id===cur.id?' selected':''}>${esc(m.name)} · ${esc(m.tpl)} · ${esc(thDate(m.t))}</option>`).join('')}</select></label></div>
      <div class="oj-foot"><button type="button" class="action-btn" data-oj="back">◀ ย้อนกลับ</button><button type="button" class="action-btn primary" data-oj="open">✔ เปิดงาน</button></div>`
    :`<p class="hint">ยังไม่มีงานที่บันทึกไว้ในเครื่อง — เลือก 🆕 สร้างงานใหม่ หรือนำเข้าไฟล์ .json ที่ 📂 Model ที่บันทึกไว้</p><div class="oj-foot"><button type="button" class="action-btn" data-oj="back">◀ ย้อนกลับ</button><button type="button" class="action-btn primary" data-oj="mode|new">🆕 สร้างงานใหม่</button></div>`; }
function openJob(mode){ sj={step:mode?2:1,mode:mode||sj.mode||'new'}; const p=sjEl(); p.classList.add('open'); document.documentElement.classList.add('ae-lock'); sjRender(); }
function closeJob(){ const p=$('ojPop'); if(p) p.classList.remove('open'); document.documentElement.classList.remove('ae-lock'); }
function createJob(tpl,name,save){ const b=document.querySelector(`.sp-tpl[data-tpl="${tpl}"]`); if(!b) return null;
  if(window.SupportEditor&&SupportEditor.select) try{ SupportEditor.select(null); }catch(e){}
  b.click(); const nm=(name||'').trim()||`${tpl} — ${thDate(Date.now())}`; cur={id:null,name:nm}; let rec=null;
  if(save!==false){ const u=U(); u.compute(); const sn=u.snapshot(); rec={id:uid(),name:nm,tpl:sn.tpl,t:Date.now(),snap:sn}; const M=LS.get(KM); M.unshift(rec); LS.set(KM,M); cur={id:rec.id,name:nm}; }
  msg=`🆕 สร้างงาน “${esc(nm)}” (${esc(tpl)}) แล้ว`; paintBar(); paintJob(); assign(); return rec||cur; }
function sjAct(a){ const [k,v]=a.split('|');
  if(k==='close') return closeJob(); if(k==='go') return openJob(v); if(k==='wiz') return openWiz(null,1);
  if(k==='mode'){ sj.mode=v; sj.step=2; return sjRender(); } if(k==='next'){ sj.step=2; return sjRender(); } if(k==='back'){ sj.step=1; return sjRender(); }
  if(k==='create'){ createJob($('ojTpl').value,$('ojName').value,$('ojSave').checked); closeJob(); openWiz(null,1); return; }
  if(k==='open'){ const id=$('ojList').value; if(loadModel(id,true)){ closeJob(); paintJob(); } } }
document.addEventListener('click',e=>{ const b=e.target.closest&&e.target.closest('[data-oj]'); if(!b) return; e.preventDefault(); sjAct(b.dataset.oj); });

/* ---------- v2.9.5 ดับเบิลคลิกการ์ดชนิด Support → popup ตั้งค่างาน 2 ขั้น (ช่องเดียวกับหน้าป้อนค่า + รูปประกอบ) ----------
   ① ข้อมูลงาน · ระยะ · วัสดุ (คอนกรีต/เหล็ก)   ② หน้าตัด · แผ่นเหล็ก/Anchor · แรง   → ✔ เสร็จ = โหมด ✍️ ป้อนค่าเองและตรวจสอบ
   ทุกช่องเป็น mirror ของช่องเดิม (id/หน่วย/ค่าตั้งต้นเดียวกัน) แก้แล้วค่าไหลเข้าหน้าป้อนค่าทันที */
let sw={step:1,tpl:''};
const vis=el=>!!el&&el.style.display!=='none'&&!(el.closest('[style*="display: none"],[style*="display:none"]'));
const nv=(id,d)=>{ const e=$(id), x=e?parseFloat(e.value):NaN; return isFinite(x)?x:d; };
function swEl(){ let p=$('swPop'); if(p) return p; p=document.createElement('div'); p.id='swPop'; p.className='sm-pop sw-pop'; p.setAttribute('role','dialog'); p.setAttribute('aria-label','ตั้งค่างาน Support');
  p.innerHTML=`<div class="sm-box sw-box"><div class="oj-head"><b id="swTitle">🧭 ตั้งค่างาน Support</b><button type="button" class="small-btn" data-sw="close">✕ ปิด</button></div>
    <div class="oj-steps sw-steps"><span data-sws="1">① ข้อมูลงาน · ระยะ · วัสดุ</span><span data-sws="2">② หน้าตัด · แผ่นเหล็ก/Anchor · แรง</span></div>
    <div class="sw-body"><div class="sw-form" id="swForm"></div><div class="sw-fig" id="swFig"></div></div>
    <div class="oj-foot"><span class="hint" id="swMsg"></span><button type="button" class="action-btn" data-sw="back">◀ ย้อนกลับ</button><button type="button" class="action-btn primary" data-sw="next">ถัดไป ▶</button><button type="button" class="action-btn primary" data-sw="done">✔ เสร็จ → ✍️ ป้อนค่าและตรวจสอบ</button></div></div>`;
  ($('supportApp')||document.body).appendChild(p); p.__reg=[]; wireM(p);
  p.addEventListener('click',e=>{ if(e.target===p) closeWiz(); });
  p.addEventListener('input',e=>{ if(e.target.id==='swName') cur.name=e.target.value; });
  p.addEventListener('change',e=>{ if(e.target.id==='swTpl'){ const b=document.querySelector(`.sp-tpl[data-tpl="${e.target.value}"]`); if(b){ b.click(); sw.tpl=e.target.value; swRender(); } } });
  document.addEventListener('keydown',e=>{ if(e.key==='Escape'&&p.classList.contains('open')&&!$('ldPop')) closeWiz(); });
  return p; }
const grp=(h,body,cls)=>`<div class="ae-grp sw-g${cls?' '+cls:''}"><h4>${h}</h4><div class="ae-fs">${body}</div></div>`;
function ldTable(R){ const ld=[...document.querySelectorAll('#supportApp .sp-ld')]; if(!ld.length) return '<p class="hint">— ไม่มีจุดรับแรง —</p>';
  const keys=[...new Set(ld.map(i=>i.dataset.k))], cases=[...new Set(ld.map(i=>i.dataset.c))], raw=o=>o?`<select data-m="${R.push(o)-1}">${o.innerHTML}</select>`:'';
  return `<table class="sp-table sm-ld"><thead><tr><th>จุดรับแรง</th><th>ชนิดน้ำหนัก</th>${cases.map(c=>`<th>${esc(c)} (kg)</th>`).join('')}</tr></thead><tbody>${keys.map(k=>{
    const tr=document.querySelector(`#spLoads tr.sp-ldp[data-k="${k}"]`), ft=tr?[...tr.querySelectorAll('.sp-ldf')].map(o=>mirrorEl(o,(o.closest('label')||{}).textContent,R)).join(''):'';
    return `<tr><td>${esc(k)}</td><td>${raw(document.querySelector(`#spLoads select.sp-ldt[data-k="${k}"]`))}</td>${cases.map(c=>{ const i=ld.find(x=>x.dataset.k===k&&x.dataset.c===c); return `<td>${i?`<input type="number" data-m="${R.push(i)-1}" step="any"${i.readOnly?' readonly':''}>`:''}</td>`; }).join('')}</tr>`
      +(tr?`<tr><td colspan="${cases.length+2}"><div class="sw-ldp"><div class="ae-fs">${ft}</div><div class="hint" data-ldw="${esc(k)}">${tr.querySelector('.sp-ldw').innerHTML}</div></div></td></tr>`:''); }).join('')}</tbody></table>`
    +(()=>{ const cr=document.querySelector('#spLoads tr.sp-cbrow'); return cr?`<div class="sw-ldp sw-cbset"><b>💧 ชุด Load Combination (ท่อดับเพลิง — เลือกให้อัตโนมัติ)</b><div class="ae-fs">${[...cr.querySelectorAll('.sp-cbs')].map(o=>mirrorEl(o,(o.closest('label')||{}).textContent,R)).join('')}</div></div>`:''; })(); }
function swRender(){ const p=swEl(), F=$('swForm'), u=U(), SE=window.SupportEngine; if(!u||!SE) return; p.__reg=[]; const R=p.__reg;
  const tpl=u._st.tpl, T=SE.TEMPLATES[tpl]||{groups:{}};
  p.querySelectorAll('[data-sws]').forEach(x=>x.classList.toggle('on',+x.dataset.sws===sw.step));
  $('swTitle').textContent=`🧭 ตั้งค่างาน Support — ${tpl} ${tplName(tpl)}`;
  if(sw.step===1){
    F.innerHTML=`<div class="ae-grp sw-g"><h4>📄 ข้อมูลงาน</h4><div class="ae-fs"><label class="ae-f${sw.req?' sw-req':''}"><span>ชื่องาน${sw.req?' <b class="sw-star">* ต้องใส่</b>':''}</span><input type="text" id="swName" placeholder="เช่น ฟาร์มบางปลาม้า — Support ท่อดับเพลิง จุด 1" value="${esc(cur.name)}"${sw.req?' required':''}></label>
        <label class="ae-f"><span>ชนิด Support (รูปแบบมาตรฐาน)</span><select id="swTpl">${Object.keys(TPL()).map(t=>`<option value="${esc(t)}"${t===tpl?' selected':''}>${esc(t)} — ${esc(tplName(t))}</option>`).join('')}</select></label></div></div>`
      +grp('📏 ระยะ · ฐานรองรับ (cm) — ตามรูปด้านขวา',[...document.querySelectorAll('#spParams input,#spParams select')].map(i=>mirrorEl(i,null,R)).join('')+(vis($('spRootWrap'))?mirror('sp_root','จุดยึดแขนที่ผนัง/เสา (จุด A)',R):'')+mirror('sp_sw','รวมน้ำหนักตัวเหล็กเอง (Self-weight) ใน D',R)+mirror('sp_dlim','เกณฑ์การโก่งตัวยอมให้ L/',R))
      +grp('🧱 คอนกรีตที่ยึด (ACI 318-25)',`<div class="sw-mount"><span id="swMount"></span><button type="button" class="small-btn" data-sw="mount">🔗 เปลี่ยนชนิดโครงสร้างที่ยึด…</button></div>`+mirror('sp_fcp',"ชั้นคุณภาพคอนกรีต (ตาราง)",R)+mirror('sp_fc',"f'c คอนกรีต (ksc ทรงกระบอก)",R)+mirror('sp_ha','ความหนาผนัง/พื้น h_a (cm)',R)+mirror('sp_cedge','ระยะขอบคอนกรีตรอบแผ่น (cm)',R)+mirror('sp_a2a1','A2/A1 (1–4)',R))
      +grp('🔩 เหล็ก (AISC 360-22)',mirror('sp_mat','ชนิดเหล็กรูปพรรณ',R)+mirror('sp_fyfu','Fy / Fu (ksc)',R)+mirror('sp_pmat','วัสดุแผ่นเหล็ก',R)+mirror('sp_pfy','Fy แผ่น (ksc)',R));
  } else {
    const secs=Object.entries(T.groups||{}).map(([g,lab])=>mirror('sp_t_'+g,lab+' — ชนิดหน้าตัด',R)+mirror('sp_s_'+g,lab+' — ขนาด',R)+(vis($('sp_axw_'+g))?mirror('sp_ax_'+g,lab+' — การวาง',R):'')).join('');
    const p2=[...document.querySelectorAll('#spPlate2 input:not([type=hidden]),#spPlate2 select')].filter(vis).map(i=>mirrorEl(i,null,R)).join('');
    F.innerHTML=grp('┃ ชิ้นส่วน · หน้าตัด (เบอร์ M ตามรูป)',secs+mirror('sp_k','K (แรงอัด)',R)+mirror('sp_lb','Lb/L ของแขน',R))
      +grp('▭ แผ่นเหล็กหลัก (จุด A) · Anchor',mirror('sp_pB','B (cm) แนวนอน',R)+mirror('sp_pN','N (cm) ตามแนวแขน',R)+mirror('sp_ptp','ความหนา tp',R)+mirror('sp_ped','ขอบแผ่น → แถว Anchor (ตาม N) cm',R)+mirror('sp_ped2','ขอบแผ่น → Anchor ริม (ตาม B) cm',R)+mirror('sp_pn','จำนวน Anchor ต่อแถว (2 แถว)',R)+mirror('sp_w','รอยเชื่อม Fillet w',R)+mirror('sp_fexx','ลวดเชื่อม',R))
      +(p2?grp('▭ แผ่นเหล็กที่จุด D',p2):'')
      +`<div class="ae-grp sw-g"><h4>⬇️ น้ำหนักบรรทุกที่จุดรับแรง</h4>${ldTable(R)}<p class="hint">เลือกชนิดน้ำหนักได้ทุกจุด: น้ำหนักทั่วไป (ป้อน D/L เอง) · 💧 ท่อดับเพลิง (คำนวณจากขนาด/จำนวนท่อ + ระยะแขวน) · 💧 ท่อ + น้ำหนักทั่วไปเพิ่ม<br>D/L แรงดิ่งลง · H แรงราบ +ขวา · Load Combination และแรงบน Member ตั้งต่อได้ที่ 🧮 ในหน้าป้อนค่า</p></div>`;
  }
  p.querySelector('[data-sw="back"]').disabled=sw.step===1;
  p.querySelector('[data-sw="next"]').style.display=sw.step===1?'':'none';
  p.querySelector('[data-sw="done"]').style.display=sw.step===2?'':'none';
  $('swMsg').textContent=sw.step===1?'ขั้น 1/2 — ค่าที่แก้ส่งเข้าหน้าป้อนค่าทันที · รูปขวาอัปเดตตาม':'ขั้น 2/2 — ตรวจหน้าตัด แผ่นเหล็ก Anchor และแรง แล้วกด ✔ เสร็จ';
  wireM(p); sync(p); swFig(); }
/* รูปประกอบ: รูปโครงสร้าง (มีระยะ + เบอร์ชิ้นส่วน) + รูปหน้าตัดคอนกรีต/Anchor (ขั้น 1) หรือ ผังแผ่นเหล็ก B×N + Anchor (ขั้น 2) */
function concSvg(){ const fc=nv('sp_fc',240), ha=nv('sp_ha',20), ce=nv('sp_cedge',30), mat=(($('sp_mat')||{}).value||'').split(' ')[0];
  return `<svg class="sw-svg" viewBox="0 0 260 150" role="img" aria-label="หน้าตัดคอนกรีตที่ยึด"><rect x="20" y="20" width="70" height="110" fill="#d9d4c8" stroke="#666"/><text x="55" y="14" text-anchor="middle" class="sw-t">ผนัง/พื้นคอนกรีต</text>
    <line x1="20" y1="138" x2="90" y2="138" stroke="#c0392b"/><text x="55" y="148" text-anchor="middle" class="sw-t sw-r">h_a = ${ha} cm</text>
    <rect x="90" y="50" width="8" height="50" fill="#5d7fa3"/><line x1="60" y1="62" x2="112" y2="62" stroke="#333" stroke-width="3"/><line x1="60" y1="88" x2="112" y2="88" stroke="#333" stroke-width="3"/>
    <text x="40" y="78" class="sw-t">f'c ${fc}</text><rect x="98" y="70" width="140" height="10" fill="#8aa4c0"/><text x="168" y="66" text-anchor="middle" class="sw-t">แขน ${esc(mat)}</text>
    <line x1="90" y1="112" x2="90" y2="130" stroke="#999" stroke-dasharray="2"/><text x="96" y="124" class="sw-t">ขอบคอนกรีต c ≥ ${ce} cm</text></svg>`; }
function plateSvg(){ const B=nv('sp_pB',20), N=nv('sp_pN',30), pe=nv('sp_ped',5), pe2=nv('sp_ped2',5), n=Math.max(1,nv('sp_pn',2)|0), tp=$('sp_ptp'), tpt=tp&&tp.selectedIndex>=0?tp.options[tp.selectedIndex].text:'';
  const s=Math.min(160/B,120/N), w=B*s, h=N*s, x0=(260-w)/2, y0=18, xs=[]; for(let i=0;i<n;i++) xs.push(n===1?B/2:pe2+i*(B-2*pe2)/(n-1));
  const dots=[pe,N-pe].map(y=>xs.map(x=>`<circle cx="${x0+x*s}" cy="${y0+y*s}" r="4" fill="#c0392b"/>`).join('')).join('');
  return `<svg class="sw-svg" viewBox="0 0 260 ${h+52}" role="img" aria-label="ผังแผ่นเหล็กหลักและ Anchor"><rect x="${x0}" y="${y0}" width="${w}" height="${h}" fill="#cfd8e3" stroke="#333"/>
    <rect x="${x0+w*0.35}" y="${y0+h*0.3}" width="${w*0.3}" height="${h*0.4}" fill="none" stroke="#5d7fa3" stroke-dasharray="3"/><text x="${x0+w/2}" y="${y0+h/2+4}" text-anchor="middle" class="sw-t">M (แขน)</text>${dots}
    <line x1="${x0}" y1="${y0+h+8}" x2="${x0+w}" y2="${y0+h+8}" stroke="#c0392b"/><text x="${x0+w/2}" y="${y0+h+20}" text-anchor="middle" class="sw-t sw-r">B = ${B} cm</text>
    <line x1="${x0+w+8}" y1="${y0}" x2="${x0+w+8}" y2="${y0+h}" stroke="#c0392b"/><text x="${x0+w+12}" y="${y0+h/2}" class="sw-t sw-r">N = ${N}</text>
    <text x="${x0-4}" y="${y0+pe*s+4}" text-anchor="end" class="sw-t">${pe}</text><text x="${x0+xs[0]*s}" y="${y0-4}" text-anchor="middle" class="sw-t">${n>1?pe2:''}</text>
    <text x="130" y="${h+46}" text-anchor="middle" class="sw-t">PL1 tp ${esc(tpt)} · Anchor 2×${n} = ${2*n} ดอก</text></svg>`; }
function swFig(){ const p=$('swPop'), fg=$('swFig'), sv=$('spSvg'); if(!p||!fg||!p.classList.contains('open')) return;
  p.querySelectorAll('[data-ldw]').forEach(x=>{ const o=document.querySelector(`#spLoads tr.sp-ldp[data-k="${x.dataset.ldw}"] .sp-ldw`); if(o) x.innerHTML=o.innerHTML; });
  const UI=U(), SE=window.SupportEngine, mE=$('swMount'); if(mE&&UI&&SE){ let m=null, cfg=null; try{ cfg=UI._readCfg(); m=SE.mountOf(cfg,0); }catch(e){}
    const auto=!!m&&/^rc/.test(m.type)&&m.type!=='rcWall'; mE.innerHTML=`จุดยึด A: <b>${esc(m?UI.mountTxt(m,cfg):'—')}</b>${auto?' · h_a และระยะขอบคำนวณจากขนาดคาน/เสาคอนกรีตนี้':''}`;
    p.querySelectorAll('[data-m]').forEach(x=>{ const o=p.__reg[+x.dataset.m]; if(o&&(o.id==='sp_ha'||o.id==='sp_cedge')){ x.readOnly=auto; x.title=auto?'คำนวณจากขนาดคาน/เสาคอนกรีตที่ยึด — แก้ที่ 🔗 เปลี่ยนชนิดโครงสร้างที่ยึด':''; } }); }
  let h=`<div class="sw-cap">${sw.step===1?'รูปโครงสร้าง — ระยะตามช่อง 📏':'รูปโครงสร้าง — เบอร์ชิ้นส่วน M ตามช่อง ┃'}</div><div class="sw-main"></div><div class="sw-cap">${sw.step===1?'หน้าตัดคอนกรีตที่ยึด · วัสดุ':'ผังแผ่นเหล็กหลัก (จุด A) + Anchor'}</div>${sw.step===1?concSvg():plateSvg()}`;
  fg.innerHTML=h; if(sv){ const c=sv.cloneNode(true); c.removeAttribute('id'); c.setAttribute('class','sp-svg sm-svgc'); c.querySelectorAll('[data-mem]').forEach(x=>x.removeAttribute('data-mem')); fg.querySelector('.sw-main').appendChild(c); } }
function openWiz(tpl,step){ if(tpl){ const u=U(), b=document.querySelector(`.sp-tpl[data-tpl="${tpl}"]`); if(b&&u&&u._st.tpl!==tpl) b.click(); }
  sw={step:step||1,tpl:U()._st.tpl}; closeJob(); const p=swEl(); p.classList.add('open'); document.documentElement.classList.add('ae-lock','sw-open'); swRender(); return sw; }
function closeWiz(){ const p=$('swPop'); if(p) p.classList.remove('open'); document.documentElement.classList.remove('ae-lock','sw-open'); }
function finishWiz(){ const n=$('swName'); if(n) cur.name=n.value.trim();
  const b=document.querySelector('#supportApp .sp-mode[data-mode="check"]'); if(b) b.click();
  const rec=saveModel(false,cur.name); closeWiz(); msg=`✔ ตั้งค่างาน “${esc(rec.name)}” ครบแล้ว — อยู่ในโหมด ✍️ ป้อนค่าเองและตรวจสอบ`; paintBar(); paintJob(); assign();
  const c=card(); if(c&&c.scrollIntoView) c.scrollIntoView({block:'start'}); return rec; }
/* v2.13.6 งานใหม่จากหน้า 🖼️ เลือกรูปแบบ (ขั้น 3/3): ชื่องานว่าง → ต้องใส่ก่อนไปต่อ */
function newJob(tpl){ cur={id:null,name:''}; const r=openWiz(tpl||null,1); sw.req=true; swRender(); paintJob(); const n=$('swName'); if(n) try{ n.focus(); }catch(e){} return r; }
function needName(){ if(!sw.req) return false; const n=$('swName'), v=n?n.value.trim():cur.name.trim(); if(v){ if(n) n.classList.remove('sw-bad'); return false; }
  if(sw.step!==1){ sw.step=1; swRender(); } const m=$('swName'); if(m){ m.classList.add('sw-bad'); try{ m.focus(); }catch(e){} } $('swMsg').textContent='⚠️ กรุณาใส่ชื่องานก่อน แล้วจึงไปขั้นถัดไป'; return true; }
function swAct(a){ if(a==='close') return closeWiz(); if((a==='next'||a==='done')&&needName()) return; if(a==='mount'){ const UI=U(); if(UI&&UI.mountOpen) UI.mountOpen(0); return; } if(a==='next'){ sw.step=2; return swRender(); } if(a==='back'){ sw.step=1; return swRender(); } if(a==='done') return finishWiz(); }
document.addEventListener('click',e=>{ const b=e.target.closest&&e.target.closest('[data-sw]'); if(!b) return; e.preventDefault(); swAct(b.dataset.sw); });
document.addEventListener('sp-ldt-paint',()=>{ const p=$('swPop'); if(p&&p.classList.contains('open')&&sw.step===2) swRender(); });
document.addEventListener('dblclick',e=>{ const ob=e.target.closest&&e.target.closest('#ojBar'); if(ob&&!e.target.closest('button')){ e.preventDefault(); openWiz(null,1); return; } const t=e.target.closest&&e.target.closest('.sp-tpl'); if(!t) return; e.preventDefault(); openWiz(t.dataset.tpl); });

/* ---------- เชื่อมเหตุการณ์ ---------- */
function hookCompute(){ if(!window.SupportLoads||SupportLoads.__sm) return; SupportLoads.__sm=1; const pa=SupportLoads.afterCompute;
  SupportLoads.afterCompute=function(){ const r=pa.apply(this,arguments); setTimeout(()=>{ try{ build(); jobBar(); assign(); const p=$('smPop'); if(p&&p.classList.contains('open')){ if(popStep===2){ sync(p); preview(); } else render(); } const q=$('swPop'); if(q&&q.classList.contains('open')){ sync(q); swFig(); } }catch(e){ console.error(e); } },0); return r; }; }
function init(){ hookCompute();
  const go=()=>{ if(build()){ jobBar(); if(ED()&&ED().onSelect) ED().onSelect(()=>assign()); return true; } return false; };
  if(!go()){ let n=0; const t=setInterval(()=>{ if(go()||++n>50) clearInterval(t); },100); }
}
if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',()=>setTimeout(init,0)); else setTimeout(init,0);
window.SupportModel={newJob,openWiz,closeWiz,finishWiz,get wiz(){ return sw; },openJob,closeJob,createJob,jobBar,paintJob,get job(){ return sj; },openPop,closePop,popGo,openLib,closeLib,saveModel,loadModel,dupModel,delModel,exportAll,importText,saveJoint,applyJoint,delJoint,assign,
  list:()=>LS.get(KM),joints:()=>LS.get(KJ),get cur(){ return cur; },get step(){ return popStep; }};
})();
