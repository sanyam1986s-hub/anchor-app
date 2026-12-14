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
  bar.innerHTML=`<button type="button" class="action-btn" data-sm="new" data-tip="สร้าง Model|popup 3 ขั้น: ① เลือกรูปแบบ ② ตั้งชื่อ + ป้อนระยะ แรง หน้าตัด ③ บันทึก แล้วส่งไปวิเคราะห์ (หรือดับเบิลคลิกการ์ดรูปแบบ)">🆕 สร้าง / แก้ Model</button>
    <button type="button" class="action-btn" data-sm="save" data-tip="บันทึก Model|บันทึกค่าทั้งหมดของ Model นี้ (ระยะ แรง หน้าตัด แผ่นยึด จุดต่อ ค่าที่ 🔒) ไว้ในเครื่อง">💾 บันทึก Model</button>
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
function paintBar(){ const n=$('smN'), j=$('smJN'), c=$('smCur'); const M=LS.get(KM), J=LS.get(KJ);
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
  if(!sel||!l){ title='🎯 Assign — คลิก Member / แผ่นยึด / 🔩 จุดต่อ ในรูปเพื่อกำหนดค่า';
    body=`<div class="ae-fs">${[...document.querySelectorAll('#spParams input')].map(i=>mirrorEl(i,null,a.__reg)).join('')}</div>`; }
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
      body=`<div class="ae-fs">${ids.map(k=>mirror(k,null,a.__reg)).join('')}</div>${$('sp_merge')?'<div class="sp-mbtns"><button type="button" class="action-btn" data-spm="1">🔗 รวมเป็นแผ่นเดียว</button><button type="button" class="action-btn" data-spm="0">↔ แยก 2 แผ่น</button><button type="button" class="action-btn" data-spm="">⚙️ อัตโนมัติ</button></div>':''}`; } }
  a.innerHTML=`<div class="sm-ahead"><b>${title}</b>${chip}<span class="ae-sp"></span>${sel?btns+'<button type="button" class="action-btn" data-as="clear">✖ ยกเลิกเลือก</button>':''}</div>${body}`;
  a.classList.toggle('on',!!sel); sync(a);
}

/* ---------- popup สร้าง Model 3 ขั้น ---------- */
function popEl(){ let p=$('smPop'); if(p) return p;
  p=document.createElement('div'); p.id='smPop'; p.className='sm-pop'; p.setAttribute('role','dialog'); p.setAttribute('aria-label','สร้าง / แก้ Model');
  p.innerHTML=`<div class="sm-box"><div class="sm-head"><b>🏗️ สร้าง / แก้ Model Support</b><span class="ae-sp"></span><button type="button" class="action-btn" data-smp="close">✖ ปิด</button></div>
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
function popGo(n){ popStep=Math.min(3,Math.max(1,n|0)); render(); }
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
function saveModel(asNew){
  const n=$('smName'); let name=((n&&n.value)||cur.name||'').trim();
  const u=U(); u.compute(); const s=u.snapshot();
  if(!name) name=`${s.tpl} — ${thDate(Date.now())}`;
  const M=LS.get(KM); let id=(!asNew&&cur.id&&M.some(m=>m.id===cur.id))?cur.id:uid();
  if(asNew&&name===cur.name) name+=' (สำเนา)';
  const rec={id,name,tpl:s.tpl,t:Date.now(),snap:s}; const i=M.findIndex(m=>m.id===id); if(i>=0) M.splice(i,1); M.unshift(rec);
  const ok=LS.set(KM,M); cur={id,name}; msg=ok===true?`💾 บันทึก “${esc(name)}” แล้ว (${M.length} Model ในเครื่อง)`:`💾 บันทึก “${esc(name)}” ไว้ชั่วคราว — เบราว์เซอร์นี้ปิดที่เก็บข้อมูล ปิดหน้าแล้วจะหาย ใช้ 📂 → ⬇ Export เก็บเป็นไฟล์`;
  paintBar(); render(); return rec; }
function loadModel(id,stay){ const m=LS.get(KM).find(x=>x.id===id); if(!m) return false;
  const ok=U().restore(m.snap); if(!ok) return false; cur={id:m.id,name:m.name}; msg=`📂 เปิด “${esc(m.name)}” — แก้ค่าแล้วกด ▶ วิเคราะห์ หรือ 💾 บันทึก`;
  closeLib(); if(!stay) openPop(2); paintBar(); assign(); return true; }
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

/* ---------- เชื่อมเหตุการณ์ ---------- */
function hookCompute(){ if(!window.SupportLoads||SupportLoads.__sm) return; SupportLoads.__sm=1; const pa=SupportLoads.afterCompute;
  SupportLoads.afterCompute=function(){ const r=pa.apply(this,arguments); setTimeout(()=>{ try{ build(); assign(); const p=$('smPop'); if(p&&p.classList.contains('open')){ if(popStep===2){ sync(p); preview(); } else render(); } }catch(e){ console.error(e); } },0); return r; }; }
function init(){ hookCompute();
  const go=()=>{ if(build()){ if(ED()&&ED().onSelect) ED().onSelect(()=>assign()); return true; } return false; };
  if(!go()){ let n=0; const t=setInterval(()=>{ if(go()||++n>50) clearInterval(t); },100); }
  document.addEventListener('dblclick',e=>{ const t=e.target.closest&&e.target.closest('#supportApp .sp-tpl'); if(!t) return; e.preventDefault(); setTimeout(()=>openPop(2),0); });
}
if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',()=>setTimeout(init,0)); else setTimeout(init,0);
window.SupportModel={openPop,closePop,popGo,openLib,closeLib,saveModel,loadModel,dupModel,delModel,exportAll,importText,saveJoint,applyJoint,delJoint,assign,
  list:()=>LS.get(KM),joints:()=>LS.get(KJ),get cur(){ return cur; },get step(){ return popStep; }};
})();
