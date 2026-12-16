/* ==========================================================================
   SUPPORT EDITOR v1.0 (v2.5.1) — เลือก/แก้ไขชิ้นส่วน Support แบบเดียวกับหน้า Anchor
   - คลิก 1 ครั้งที่ Member หรือแผ่นยึด (ผัง 2D / ภาพ 3D) = เลือก → สีชมพูทึบ ตัวอื่นจางลง
   - ดับเบิลคลิก = เปิดหน้าแก้ไขเต็มจอ โฟกัสที่ชิ้นส่วนนั้น
       Member → ชนิด/ขนาดหน้าตัด แกนดัด + แรงบน Member (เพิ่ม/แทนที่/ลบ ผ่านหน้าต่างแรงเดิม)
       แผ่นยึด → ขนาด B×N×t ระยะขอบ จำนวน Anchor รอยเชื่อม
   - Ratio ทุกรายการสด + รายการที่ไม่ผ่าน · ปรับอัตโนมัติก่อนปิด (โหมดวิเคราะห์และออกแบบ)
   ใช้: SupportEditor.open(part), close(force), select(part), sel — part = 'mem:<id>' | 'plate:<node>'
   ========================================================================== */
(function(){
'use strict';
const $=id=>document.getElementById(id);
const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const f3=v=>isFinite(v)?(+v).toFixed(3):'—';
let sel=null, ed=null, viewer=null, moved=[], ph=null, dirty=false, lastChk=null, step=2, selJoint=null, optCache={};
const selCbs=[]; // v2.7: ผู้ฟังการเลือก (แถบ Assign)
const L=()=>(window.SupportUI&&SupportUI._st&&SupportUI._st.last)||null;
function partTH(k){ if(!k) return ''; const [t,id]=k.split(':'); const l=L();
  if(t==='mem'){ const m=l&&l.an.model.members.find(x=>x.id===id); const gl=m&&window.SupportEngine?((SupportEngine.TEMPLATES[l.cfg.tpl]||{}).groups||{})[m.group]:''; return `Member ${id}${gl?' — '+gl:''}${m?' ('+m.sec.name+')':''}`; }
  if(t==='plate'){ const m=l&&(l.pcs||[]).find(x=>x.merged&&(x.nodes||[]).includes(id)); if(m) return m.label; const p=l&&(l.an.model.plates||[]).find(x=>x.node===id); return p?p.label:'แผ่นยึดจุด '+id; }
  return k; }

function viewers(){ const v=[]; try{ if(window.SupportUI&&SupportUI._viewer3) v.push(SupportUI._viewer3()); }catch(e){} if(viewer) v.push(viewer); return v.filter(Boolean); }
function hook(v){ if(!v||v.__se) return; v.__se=1; v.onPick=(k,e)=>{ if(k&&/^mount:/.test(k)){ const l=L(), pl=l&&l.an.model.plates[+k.slice(6)]; k=pl?'plate:'+pl.node:null; }  if(e&&(e.ctrlKey||e.metaKey||e.shiftKey)&&window.PartSelect){ if(k) PartSelect.toggle(k,'sp'); return; } select(k); }; v.onDbl=k=>{ if(k&&/^rc:/.test(k)&&window.SupportRC&&SupportRC.openNode){ SupportRC.openNode(k.slice(3)); return; } /* v2.15.0 ดับเบิลคลิกเหล็กเสริม 3D → popup ชิ้นส่วน คสล. */ if(k&&/^mount:/.test(k)&&window.SupportUI&&SupportUI.mountOpen){ SupportUI.mountOpen(+k.slice(6)); return; } open(k,1); }; /* v2.9.12 ดับเบิลคลิกแท่นคอนกรีต/ชิ้นส่วนรองรับใน 3D → popup แก้จุดยึด */ v.onDblEmpty=()=>{ if(ed&&ed.classList.contains('open')) return false; open(undefined,1); return true; }; }
function select(k,jt){
  sel=k||null; selJoint=jt||null; const svg=$('spSvg'); if(svg) svg.classList.toggle('sp-selon',!!sel);
  if(window.SupportUI&&SupportUI._draw) SupportUI._draw();
  viewers().forEach(v=>{ hook(v); if(v.select) v.select(sel); });
  if(ed&&ed.classList.contains('open')) refresh();
  selCbs.forEach(f=>{ try{ f(sel,selJoint); }catch(e){ console.error(e); } });
}
function svgEv(e){
  const jh=e.target.closest&&e.target.closest('.sp-jhit');
  if(jh){ e.preventDefault(); if(e.type==='dblclick'&&window.SupportJoint) SupportJoint.open(jh.dataset.joint); else { const l=L(), jj=l&&l.an.model.joints.find(x=>x.node===jh.dataset.joint); if(jj) select('mem:'+jj.member,jh.dataset.joint); } return; }
  const mh=e.target.closest&&e.target.closest('[data-spm-dbl]'); if(mh&&e.type==='dblclick'&&window.SupportUI&&SupportUI.mountOpen){ e.preventDefault(); SupportUI.mountOpen(+mh.dataset.spmDbl); return; }  // v2.9.7
  const m=e.target.closest&&e.target.closest('.sp-mhit'), p=e.target.closest&&e.target.closest('.sp-phit');
  const k=m?'mem:'+m.dataset.mem:(p?'plate:'+p.dataset.plate:null);
  if(window.PartSelect&&PartSelect.onClick(e,k||(mh?'mount:'+mh.dataset.spmDbl:null),'sp')) return;   // v2.9.8
  if(!k&&e.type==='click'){ const mk=e.target.closest&&e.target.closest('[data-spm-dbl]'); if(mk){ const l=L(), pl=l&&l.an.model.plates[+mk.dataset.spmDbl]; if(pl){ select('plate:'+pl.node); return; } } }   // v2.9.9 คลิกคอนกรีต/ชิ้นส่วนรองรับ = เลือกจุดยึดนั้น → แก้ค่าในแผง 🎯
  if(e.type==='dblclick'){ e.preventDefault(); if(k) open(k,1); else if(!(ed&&ed.classList.contains('open'))) open(undefined,1); return; }
  select(k);
}
function wire(){ const s=$('spSvg'); if(s&&!s.dataset.se){ s.dataset.se='1'; s.addEventListener('click',svgEv); s.addEventListener('dblclick',svgEv); }
  const card=s&&s.closest('.card'), h=card&&card.querySelector('h2');
  /* v2.14.1: ไม่แสดงปุ่ม 🔍 เปิดหน้าแก้ไขเต็มจอ ในหัวการ์ดแล้ว (ผู้ใช้ขอ) — เข้าเต็มจอได้จาก Ribbon 🔍 แก้ไขเต็มจอ หรือดับเบิลคลิกในรูป */
  if(h){ const ob=h.querySelector('.ae-open-btn[data-se-open]'); if(ob) ob.remove(); }
  /* v2.14.2: คำแนะนำย้ายไปใต้กรอบภาพ ให้ในภาพมีแต่รูป + แถบคำสั่ง */
  const hv=s&&(s.closest('.sp-vp')||s);
  if(hv&&!document.querySelector('.se-hint')) hv.insertAdjacentHTML(hv===s?'beforebegin':'afterend','<p class="hint se-hint">🖱️ คลิก Member / แผ่นยึด ในผัง 2D หรือภาพ 3D = เลือก (สีชมพู) · ดับเบิลคลิกชิ้นส่วน = เปิดหน้าแก้ไขเต็มจอที่ชิ้นนั้น · ดับเบิลคลิกแท่นคอนกรีต/ชิ้นส่วนรองรับ = popup แก้ชนิด ขนาด ระยะ และ f\'c ของจุดยึด · ดับเบิลคลิกที่ว่างในรูป = เปิดหน้าแก้ไขทั้งโครง</p>');
  viewers().forEach(hook);
}

/* mirror fields (เหมือนหน้า Anchor) */
function mirror(id,label){ const o=$(id); if(!o) return '';
  const lab=label||(((o.closest('.field')||{}).querySelector&&o.closest('.field').querySelector('label'))||{}).textContent||id;
  const ctl=o.tagName==='SELECT'?`<select data-mir="${id}">${o.innerHTML}</select>`:`<input type="${o.type==='number'?'number':'text'}" data-mir="${id}" step="${o.step||'any'}"${o.readOnly?' readonly':''}>`;
  return `<label class="ae-f"><span>${esc(lab.trim())}</span>${ctl}</label>`; }
function syncMirrors(){ if(!ed) return; ed.querySelectorAll('[data-mir]').forEach(m=>{ const o=$(m.dataset.mir); if(!o||m===document.activeElement) return; if(m.tagName==='SELECT'&&m.innerHTML!==o.innerHTML) m.innerHTML=o.innerHTML; m.value=o.value; }); }
function onMirror(e){ const m=e.target.closest&&e.target.closest('[data-mir]'); if(!m) return; e.stopPropagation(); const o=$(m.dataset.mir); if(!o) return; o.value=m.value; o.dispatchEvent(new Event(e.type,{bubbles:true})); }

function propsHtml(){
  const l=L(); if(!l) return '<p class="hint">กดคำนวณก่อน</p>';
  const [t,id]=(sel||'').split(':'), md=l.an.model, tpl=l.cfg.tpl;
  const params=[...document.querySelectorAll('#spParams input')].map(i=>mirror(i.id)).join('');
  if(t==='mem'){
    const m=md.members.find(x=>x.id===id); if(!m) return '';
    const g=m.group, ml=((window.SupportLoads&&SupportLoads._state().ml[tpl])||[]).map((x,i)=>[x,i]).filter(([x])=>x.member===id);
    const joint=$('sp_bd')?`<div class="ae-grp on"><h4>🔩 จุดต่อที่ B</h4><div class="ae-fs">${['sp_bd','sp_bn','sp_btp','sp_bg','sp_pf'].map(k=>mirror(k)).join('')}</div><button type="button" class="action-btn sj-open" data-sj-open="B">🔩 รูปแบบ Bolt / พิกัด (popup 2 ขั้น)…</button></div>`:'';
    return `<div class="ae-grp on"><h4>┃ หน้าตัด Member ${esc(id)} <span class="hint">(กลุ่มเดียวกันใช้หน้าตัดเดียวกัน)</span></h4><div class="ae-fs">${mirror('sp_t_'+g,'ชนิดหน้าตัด')}${mirror('sp_s_'+g,'ขนาด')}${$('sp_ax_'+g)&&$('sp_axw_'+g)&&$('sp_axw_'+g).style.visibility!=='hidden'?mirror('sp_ax_'+g,'การวาง (แกนรับดัด)'):''}</div></div>
     <div class="ae-grp on"><h4>➡️ แรงบน Member ${esc(id)} (${ml.length} รายการ)</h4>
       ${ml.length?`<table class="sp-table ae-ml"><tbody>${ml.map(([x,i])=>`<tr><td>${esc(x.case)}</td><td>${x.type==='P'?'จุด P':'แผ่ U'}</td><td>${esc(x.dir)}</td><td>${esc(x.val)} ${x.type==='P'?'kg':'kg/m'}</td><td><button type="button" class="small-btn" data-se-edit="${i}">✏️</button></td></tr>`).join('')}</tbody></table>`:'<p class="hint">ยังไม่มีแรงบน Member นี้</p>'}
       <button type="button" class="action-btn" data-se-load="1">➕ เพิ่ม / แทนที่ / ลบแรงบน Member ${esc(id)}</button></div>
     ${joint}<div class="ae-grp"><h4>📏 ระยะ/รูปแบบ</h4><div class="ae-fs">${params}</div></div>`;
  }
  if(t==='plate'){
    const MG=(l&&l.pcs&&l.pcs[0]&&l.pcs[0].merged)?l.pcs[0]:null;
    const ids=MG?['sp_mB','sp_mN','sp_mtp','sp_mn','sp_pmat','sp_ped','sp_ped2','sp_w','sp_fexx']:id==='A'?['sp_pB','sp_pN','sp_ptp','sp_pmat','sp_ped','sp_ped2','sp_pn','sp_w','sp_fexx']:['sp_qB','sp_qN','sp_qtp','sp_qn','sp_w'];
    const mb=$('sp_merge')?`<div class="sp-mbtns"><button type="button" class="action-btn" data-spm="1">🔗 รวมเป็นแผ่นเดียว</button><button type="button" class="action-btn" data-spm="0">↔ แยกกลับเป็น 2 แผ่น</button><button type="button" class="action-btn" data-spm="">⚙️ อัตโนมัติ</button></div>`:'';
    return `<div class="ae-grp on"><h4>▭ ${esc(partTH(sel))}</h4><div class="ae-fs">${ids.map(k=>mirror(k)).join('')}</div>${mb}</div>
      <div class="ae-grp"><h4>🧱 คอนกรีต</h4><div class="ae-fs">${mirror('sp_fc',"f'c คอนกรีต (ksc)")}${['sp_ha','sp_cedge','sp_a2a1'].map(k=>mirror(k)).join('')}</div></div>`;
  }
  return `<p class="hint">คลิก Member หรือแผ่นยึดในผัง 2D / ภาพ 3D เพื่อเลือกชิ้นส่วนที่จะแก้</p><div class="ae-grp"><h4>📏 ระยะ/รูปแบบ</h4><div class="ae-fs">${params}</div></div>`;
}
/* ---------- v2.7 หน้าแก้ไข 3 ขั้น: ① รูปแบบ ② ค่า ③ ตรวจ / ใช้ ---------- */
const STEPS=[[1,'① เลือกรูปแบบ'],[2,'② ป้อน / แก้ค่า'],[3,'③ 🔄 ตรวจสอบ · ✔ ใช้']];
const rc=v=>v>1+1e-9?'ng':v>0.9?'w':'ok';
/* v2.8.1 รายการหน้าตัดประหยัด ±2 ทุกชนิดเหล็ก · เรียงใหญ่ → เล็ก · ดับเบิลคลิก = ใช้ + ตรวจทันที */
let secMsg=null;
function secListHtml(g,gl){
  const U=window.SupportUI; if(!U||!U.sectionList) return '';
  const L=U.sectionList(g,2); if(!L.length) return '';
  return `<div class="se-sl" data-sl-g="${esc(g)}"><h4>📋 หน้าตัดประหยัด ±2 ขนาด ทุกชนิดเหล็ก — ${esc(gl)} <span class="hint">(เรียงหน้าตัดใหญ่ → เล็ก · ดับเบิลคลิกแถว = ใช้หน้าตัดนั้นและตรวจสอบทันที)</span></h4>
   ${secMsg&&secMsg.g===g?`<p class="se-slmsg ${secMsg.ok?'ok':'ng'}" role="status">${secMsg.h}</p>`:''}
   <div class="se-slgrid">${L.map(t=>`<div class="se-slt${t.cur?' cur':''}"><b>${esc(t.label)}</b>${t.none?' <span class="se-r ng">ไม่มีขนาดที่ผ่าน</span>':''}
     <table class="sp-table se-sltbl"><thead><tr><th>หน้าตัด</th><th>kg/m</th><th>Ratio</th><th></th></tr></thead><tbody>${t.items.map(o=>`<tr tabindex="0" class="se-slr${o.cur?' cur':''}${o.best?' best':''}${o.ok?'':' ng'}" data-se-sec="${esc(g)}|${esc(t.type)}|${esc(o.sec.name)}" title="ดับเบิลคลิกเพื่อใช้ ${esc(o.sec.name)} แล้วตรวจสอบทันที${o.govern?' · วิกฤต: '+esc(o.govern):''}"><td style="text-align:left">${esc(o.sec.name)}${o.best?' <i class="se-tag b">ประหยัดสุด</i>':''}${o.cur?' <i class="se-tag c">ใช้อยู่</i>':''}</td><td>${o.sec.w.toFixed(1)}</td><td class="se-r ${rc(o.ratio)}">${f3(o.ratio)}</td><td>${o.ok?'✅':'❌'}</td></tr>`).join('')}</tbody></table></div>`).join('')}</div></div>`;
}
function useSec(s){ const a=s.split('|'), U=window.SupportUI; if(!U||!U.applyType) return false;
  U.applyType(a[0],a[1],a[2]); optCache={}; const l=L();
  const mc=l?l.mcs.filter(x=>x.m.group===a[0]):[], r=mc.length?Math.max(...mc.map(x=>x.chk.ratio)):NaN, ok=mc.length&&mc.every(x=>x.chk.ok);
  secMsg={g:a[0],ok,h:`✔ เปลี่ยนเป็น <b>${esc(a[2])}</b> แล้วตรวจใหม่ทันที → Ratio สูงสุดของกลุ่ม = ${f3(r)} ${ok?'≤ 1.0 ✅ ผ่าน':'&gt; 1.0 ❌ ไม่ผ่าน'}`};
  dirty=false; lastChk=null; updTag(); const pr=$('seProps'); if(pr) pr.dataset.k=''; refresh(); showStep(1); return ok; }
function optsHtml(){
  const l=L(), U=window.SupportUI; if(!l||!U) return '<p class="hint">กดคำนวณก่อน</p>';
  const [t,id]=(sel||'').split(':'), md=l.an.model, key=sel+'|'+JSON.stringify(U.snapshot?U.snapshot().vals:'')+'|'+((window.SupportModel&&SupportModel.cur&&SupportModel.cur.name)||'');
  if(optCache.k===key) return optCache.h;
  let h='';
  if(t==='mem'){ const m=md.members.find(x=>x.id===id); if(!m) return '';
    const T=SupportEngine.TEMPLATES[l.cfg.tpl], gl=(T.groups||{})[m.group]||m.group, op=U.typeOptions(m.group);
    h=`<h4>┃ ชนิดหน้าตัด ${esc(gl)} — หน้าตัดเบาสุดที่ผ่านของแต่ละชนิด <span class="hint">(Member กลุ่มเดียวกันใช้หน้าตัดเดียวกัน)</span></h4><div class="se-opts">${op.map(o=>`<button type="button" class="se-opt${o.cur?' cur':''}${o.ok?'':' ng'}" data-se-opt="type|${esc(o.g)}|${esc(o.type)}|${esc(o.sec?o.sec.name:'')}"><b>${esc(o.label)}</b><span>${o.sec?esc(o.sec.name):'—'}</span><span>${o.sec?o.sec.w.toFixed(1)+' kg/m':''}</span><span class="se-r ${rc(o.ratio)}">Ratio ${f3(o.ratio)} ${o.ok?'✅':'❌'}</span>${o.cur?'<i>ใช้อยู่</i>':''}</button>`).join('')}</div>`;
    h+=secListHtml(m.group,gl);
    const j=(md.joints||[]).find(x=>x.member===id||x.node===m.j||x.node===m.i);
    if(j&&window.SupportJoint) h+=`<h4>🔩 จุดต่อ ${esc(j.node)}</h4><button type="button" class="action-btn" data-sj-open="${esc(j.node)}">🔩 เลือกรูปแบบ Bolt จุดต่อ ${esc(j.node)} (popup 2 ขั้น)</button>`;
  } else if(t==='plate'){
    const op=U.plateOptions(id), C=U.mergeCompare&&U.mergeCompare();
    if(C) h+=`<h4>🔗 แผ่นยึดผนัง A + D</h4><div class="se-opts"><button type="button" class="se-opt${C.mi.on?'':' cur'}" data-spm="0"><b>แยก 2 แผ่น</b><span>${esc(C.S.txt)}</span><span>${C.S.nA} ดอก · ${C.S.kg.toFixed(2)} kg</span><span class="se-r ${rc(C.S.ratio)}">Ratio ${f3(C.S.ratio)}</span>${C.mi.overlap?'<span class="se-r ng">ซ้อนกัน</span>':''}</button><button type="button" class="se-opt${C.mi.on?' cur':''}" data-spm="1"><b>แผ่นรวมแผ่นเดียว</b><span>${esc(C.M.txt)}</span><span>${C.M.nA} ดอก · ${C.M.kg.toFixed(2)} kg</span><span class="se-r ${rc(C.M.ratio)}">Ratio ${f3(C.M.ratio)}</span></button><button type="button" class="se-opt${C.mi.mode===''?' cur':''}" data-spm=""><b>⚙️ อัตโนมัติ</b><span>รวมเมื่อแผ่นซ้อนกัน</span></button></div>`;
    h+=`<h4>⚓ จำนวน Anchor ต่อแถว (2 แถว)</h4><div class="se-opts">${op.map(o=>`<button type="button" class="se-opt${o.cur?' cur':''}${o.sOk?'':' ng'}" data-se-opt="pn|${o.id}|${o.n}"><b>${2*o.n} ดอก (${o.n}/แถว)</b><span>T<sub>u</sub> ${Math.round(o.Tanc).toLocaleString('en-US')} kg/ดอก</span><span>V<sub>u</sub> ${Math.round(o.Vanc).toLocaleString('en-US')} kg/ดอก</span><span>${o.s==null?'—':'ระยะห่าง '+o.s.toFixed(1)+' cm'+(o.sOk?'':' &lt; 6d')}</span><span class="se-r ${rc(o.ratio)}">Ratio แผ่น ${f3(o.ratio)}</span>${o.cur?'<i>ใช้อยู่</i>':''}</button>`).join('')}</div>`;
  } else {
    const T=SupportEngine.TEMPLATES;
    /* v2.9.5: ไม่แสดงการ์ดรูปแบบ T1–T6 — เปลี่ยนงาน/ชนิดผ่าน 📂 เปิดงาน (popup 2 ขั้น) */
    const SM=window.SupportModel, jn=SM&&SM.cur&&SM.cur.name;
    h=`<h4>📂 งานที่เปิดอยู่</h4><p class="oj-edline">📄 <b>${esc(jn||'ยังไม่ตั้งชื่อ / ยังไม่บันทึก')}</b> · รูปแบบ <b>${esc(l.cfg.tpl)}</b> ${esc(String((T[l.cfg.tpl]||{}).name||'').replace(/^แบบ\s*\d+\s*—\s*/,''))}</p><div class="oj-edbtn"><button type="button" class="action-btn primary" data-oj="go|new">🆕 สร้างงานใหม่</button><button type="button" class="action-btn" data-oj="go|old">📂 เปิดงานเดิม</button></div><p class="hint">หรือคลิก Member / แผ่นยึด ในรูปเพื่อเลือกรูปแบบของชิ้นนั้น</p>`;
    const GR=(T[l.cfg.tpl]||{}).groups||{}; Object.keys(GR).forEach(g=>{ h+=secListHtml(g,GR[g]); });
  }
  optCache={k:key,h}; return h;
}
function step3Html(){
  const st=state(), mine=st.rows.filter(x=>sel&&x.k===sel), show=mine.length?mine:st.rows;
  return `<h4>${mine.length?'ผลของชิ้นที่เลือก':'ผลทุกรายการ'}</h4><table class="sp-table ae-rt"><tbody>${show.map(x=>`<tr class="${x.v>1+1e-9?'bad':''}"><td style="text-align:left">${esc(x.t)}</td><td>${esc(x.c)}</td><td class="se-r ${rc(x.v)}">${f3(x.v)}</td></tr>`).join('')}</tbody></table>
   <p class="${st.ok?'ae-okmsg':'ae-bad'}">${st.ok?'✅ ผ่านทุกรายการ':'❌ ไม่ผ่าน '+st.bad.length+' รายการ'}</p>
   <div class="se-st3btn"><button type="button" class="action-btn" data-se="upd">🔄 อัปเดต / ตรวจสอบ</button><button type="button" class="action-btn" data-se="auto">⚙️ ปรับอัตโนมัติให้ผ่าน</button><button type="button" class="action-btn primary" data-se="close">✔ ใช้ในแบบและปิด</button></div>`;
}
function wrapSteps(){ return `<div class="se-steps" role="tablist">${STEPS.map(([n,t])=>`<button type="button" class="se-step" data-se-step="${n}">${t}</button>`).join('')}</div>
   <div class="se-st" data-st="1"></div><div class="se-st" data-st="2">${propsHtml()}</div><div class="se-st" data-st="3"></div>
   <div class="se-stnav"><button type="button" class="action-btn" data-se-go="-1">◀ ก่อนหน้า</button><span class="hint" id="seStHint"></span><button type="button" class="action-btn primary" data-se-go="1">ถัดไป ▶</button></div>`; }
function showStep(n){ step=Math.min(3,Math.max(1,n|0)); const pr=$('seProps'); if(!pr) return;
  pr.querySelectorAll('.se-step').forEach(b=>b.classList.toggle('active',+b.dataset.seStep===step));
  pr.querySelectorAll('.se-st').forEach(s=>{ s.hidden=+s.dataset.st!==step; });
  if(step===1){ const b=pr.querySelector('.se-st[data-st="1"]'); try{ b.innerHTML=optsHtml(); }catch(e){ console.error(e); b.innerHTML='<p class="hint">คำนวณทางเลือกไม่ได้</p>'; } }
  if(step===3){ pr.querySelector('.se-st[data-st="3"]').innerHTML=step3Html(); }
  const h=$('seStHint'); if(h) h.textContent=step===1?'เลือกการ์ดรูปแบบ แล้วกด ถัดไป':step===2?'แก้ค่า แล้วกด 🔄 หรือ ถัดไป':'กด 🔄 ตรวจ แล้ว ✔ ใช้ในแบบ';
  pr.querySelectorAll('[data-se-go]').forEach(b=>{ b.disabled=(+b.dataset.seGo<0&&step===1)||(+b.dataset.seGo>0&&step===3); }); }
function rows(){
  const l=L(); if(!l) return []; const r=[]; const [t,id]=(sel||'').split(':');
  l.mcs.forEach(x=>r.push({k:'mem:'+x.m.id,t:`Member ${x.m.id} — ${x.m.sec.name}`,c:x.chk.govern+' · '+x.chk.combo,v:x.chk.ratio}));
  l.dfs.forEach(d=>r.push({k:'defl',t:d.name,c:'L/'+l.cfg.dlim,v:d.val/d.lim}));
  l.pcs.forEach(p=>{ r.push({k:'plate:'+p.node,t:p.label,c:'แผ่น · '+p.w.combo.name,v:p.w.pc.ratio}); r.push({k:'plate:'+p.node,t:'รอยเชื่อม จุด '+p.node,c:'AISC J2.4',v:p.w.wc.ratio}); });
  l.jcs.forEach(j=>r.push({k:'joint:'+j.node,t:j.label,c:(j.chk.geo?'AISC J3 พิกัดจริง':'AISC J3')+' · '+j.chk.combo,v:j.chk.ratio}));
  const tx=h=>String(h==null?'':h).replace(/<[^>]+>/g,'');   // v2.11.1 อุปกรณ์รับท่อ + เสา คสล./ฐานราก ในผลย่อด้วย (ให้ตรงกับแถบสรุป)
  (l.dcs||[]).forEach(x=>r.push({k:'dev',t:tx(x.label),c:x.combo?'LRFD φ · '+x.combo:'NFPA 13 / AISC',v:x.ratio}));
  if(l.fnd&&window.SupportFound) SupportFound.rows(l.fnd).forEach(x=>r.push({k:'fnd',t:tx(x[0]),c:tx(x[2]),v:x[3]}));
  return r;
}
function state(){ const r=rows(); const bad=r.filter(x=>x.v>1+1e-9); return {ok:r.length>0&&!bad.length,bad,rows:r}; }

function build(){
  ed=document.createElement('div'); ed.id='seFull'; ed.className='ae-full se-full'; ed.setAttribute('role','dialog'); ed.setAttribute('aria-label','หน้าแก้ไข Support เต็มจอ');
  ed.innerHTML=`<div class="ae-head"><b>🔍 หน้าแก้ไข Support เต็มจอ</b><span class="ae-chip" id="seChip"></span><span class="ae-dcr" id="seDcr">—</span>
     <span class="ae-sp"></span><button type="button" class="action-btn" data-se="auto" data-tip="ปรับแก้อัตโนมัติ|ให้โปรแกรมหาค่าที่ไม่ได้ล็อกใหม่จนผ่านทุกข้อ แล้วอัปเดตผัง 2D/3D และ Ratio">⚙️ ปรับแก้อัตโนมัติ</button><span class="ae-upd" id="seUpd">—</span><button type="button" class="action-btn ae-updbtn" data-se="upd" data-tip="อัปเดต / ตรวจสอบ|คำนวณใหม่ด้วยค่าที่แก้ แล้วอัปเดตผัง 2D/3D และตาราง Ratio ทันที — หน้าต่างยังเปิดอยู่ แก้ต่อได้ (Ctrl+Enter)">🔄 อัปเดต / ตรวจสอบ</button><button type="button" class="action-btn primary" data-se="close" data-tip="ปิด|ปิดหน้าแก้ไข — ถ้าแก้ค่าแล้วยังไม่กดอัปเดต/ตรวจสอบ หรือยังมีรายการไม่ผ่าน จะถามก่อน (Esc)">✔ ปิด</button></div>
   <div class="ae-closebar ae-updbar" id="seUpdBar" hidden><b>✎ แก้ค่าแล้วยังไม่ได้กดอัปเดต / ตรวจสอบ</b>
     <button type="button" class="action-btn primary" data-se="updclose" data-tip="อัปเดตแล้วปิด|คำนวณและตรวจสอบใหม่ก่อน ถ้าผ่านทุกข้อจะปิดให้ ถ้าไม่ผ่านจะถามต่อ">🔄 อัปเดตแล้วปิด</button><button type="button" class="action-btn" data-se="force" data-tip="ปิดโดยไม่ตรวจ|ปิดทันที ผลที่แสดงเป็นผลคำนวณล่าสุด">ปิดโดยไม่ตรวจ</button><button type="button" class="action-btn" data-se="back" data-tip="กลับไปแก้|ซ่อนแถบเตือนแล้วแก้ค่าต่อ">กลับไปแก้</button></div>
   <div class="ae-closebar" id="seCloseBar" hidden><b>⚠️ ยังมีรายการไม่ผ่าน</b> <span id="seCloseMsg"></span>
     <button type="button" class="action-btn primary" data-se="autoclose" data-tip="ปรับอัตโนมัติแล้วปิด|ปรับค่าจนผ่าน แล้วปิดหน้าแก้ไข">⚙️ ปรับอัตโนมัติแล้วปิด</button><button type="button" class="action-btn" data-se="force" data-tip="ปิดโดยไม่ปรับ|เก็บค่าที่แก้ไว้ตามเดิม แม้ยังไม่ผ่าน">ปิดโดยไม่ปรับ</button><button type="button" class="action-btn" data-se="back" data-tip="กลับไปแก้|ซ่อนแถบเตือนแล้วแก้ค่าต่อ">กลับไปแก้</button></div>
   <div class="ae-body"><div class="ae-main" id="seMain"></div>
     <div class="ae-side"><div class="ae-3d" hidden><canvas id="se3d"></canvas><div class="ae-3dbar">${[['iso','ไอโซ'],['front','ด้านหน้า'],['top','ด้านบน'],['end','ตามแนวแขน']].map(([k,t])=>`<button type="button" class="viewbtn" data-sev="${k}">${t}</button>`).join('')}</div></div>
       <div class="ae-props" id="seProps"></div><div class="ae-ratio" id="seRatio"></div></div></div>`;
  ($('supportApp')||document.body).appendChild(ed);
  ed.addEventListener('dblclick',e=>{ const sr=e.target.closest('[data-se-sec]'); if(sr){ e.preventDefault(); useSec(sr.dataset.seSec); } });
  ed.addEventListener('keydown',e=>{ const sr=e.target.closest&&e.target.closest('[data-se-sec]'); if(sr&&e.key==='Enter'){ e.preventDefault(); useSec(sr.dataset.seSec); } });
  ed.addEventListener('click',e=>{
    const b=e.target.closest('[data-se]'); if(b){ const a=b.dataset.se;
      if(a==='auto') auto(); else if(a==='upd') upd(); else if(a==='close') close(false); else if(a==='force') close(true);
      else if(a==='updclose') upd(()=>close(false));
      else if(a==='autoclose'){ auto(); close(true); } else if(a==='back'){ $('seCloseBar').hidden=true; $('seUpdBar').hidden=true; } return; }
    const v=e.target.closest('[data-sev]'); if(v&&viewer){ viewer.setView(v.dataset.sev); return; }
    const sb=e.target.closest('[data-se-step]'); if(sb){ showStep(+sb.dataset.seStep); return; }
    const gb=e.target.closest('[data-se-go]'); if(gb){ showStep(step+(+gb.dataset.seGo)); return; }
    const ob=e.target.closest('[data-se-opt]'); if(ob){ pickOpt(ob.dataset.seOpt); return; }
    const sr=e.target.closest('[data-se-sec]'); if(sr){ ed.querySelectorAll('.se-slr.pick').forEach(x=>x.classList.remove('pick')); sr.classList.add('pick'); const h=$('seStHint'); if(h) h.textContent='ดับเบิลคลิก (หรือกด Enter) เพื่อใช้หน้าตัดนี้และตรวจสอบทันที'; return; }
    if(e.target.closest('.se-opt[data-spm]')){ optCache={}; setTimeout(()=>{ refresh(); showStep(2); },0); }
    if(e.target.closest('[data-se-load]')&&window.SupportLoads){ SupportLoads.openPop(sel.split(':')[1]); return; }
    const ee=e.target.closest('[data-se-edit]'); if(ee&&window.SupportLoads){ SupportLoads.openPop(sel.split(':')[1],+ee.dataset.seEdit); return; }
    const rr=e.target.closest('[data-se-row]'); if(rr&&/^(mem|plate):/.test(rr.dataset.seRow)) select(rr.dataset.seRow);
    if(rr&&/^joint:/.test(rr.dataset.seRow)&&window.SupportJoint) SupportJoint.open(rr.dataset.seRow.split(':')[1]);
  });
  const mark=e=>{ if(e.target.closest&&e.target.closest('.ae-props,.ae-main')&&e.target.matches&&e.target.matches('input,select,textarea')){ dirty=true; updTag(); } };
  ed.addEventListener('input',mark,true); ed.addEventListener('change',mark,true);
  ed.addEventListener('input',onMirror,true); ed.addEventListener('change',onMirror,true);
  viewer=Support3D.create($('se3d')); hook(viewer);
}
function open(part,st0){ secMsg=null;
  if(!window.Support3D||!$('spSvg')) return;
  if(!ed) build();
  if(st0) step=st0; else step=2;
  if(ed.classList.contains('open')){ if(part!==undefined) select(part); showStep(step); return; }
  const svg=$('spSvg'), card=svg.closest('.card'); moved=[...card.children].filter(c=>c.tagName!=='H2'&&c.id!=='spReact'&&!c.classList.contains('se-hint')&&!['spInTabs','spAssign','spMdlBar'].includes(c.id));
  ph=document.createComment('se-placeholder'); card.insertBefore(ph,moved[0]||null); moved.forEach(c=>$('seMain').appendChild(c));
  ed.classList.add('open'); document.documentElement.classList.add('ae-lock'); $('seCloseBar').hidden=true; $('seUpdBar').hidden=true; dirty=false; lastChk=null; updTag();
  document.addEventListener('keydown',onKey);
  select(part!==undefined?part:sel);
  setTimeout(()=>{ if(viewer) viewer.redraw(); const f=$('seProps').querySelector('.ae-grp.on input,.ae-grp.on select'); if(f) f.focus(); },30);
}
function close(force){
  if(!ed||!ed.classList.contains('open')) return;
  if(!force&&dirty){ $('seCloseBar').hidden=true; $('seUpdBar').hidden=false; return; }
  const st=state();
  if(!force&&!st.ok){ $('seUpdBar').hidden=true; $('seCloseMsg').textContent=`${st.bad.length} รายการ (สูงสุด ${st.bad.map(x=>x.t+' '+f3(x.v)).slice(0,2).join(', ')})`; $('seCloseBar').hidden=false; return; }
  if(ph&&ph.parentNode){ moved.forEach(c=>ph.parentNode.insertBefore(c,ph)); ph.remove(); } ph=null; moved=[];
  ed.classList.remove('open'); document.documentElement.classList.remove('ae-lock'); document.removeEventListener('keydown',onKey); $('seUpdBar').hidden=true; dirty=false;
  if(window.SupportUI&&SupportUI._draw) SupportUI._draw();
}
function onKey(e){
  if(e.key==='Enter'&&(e.ctrlKey||e.metaKey)&&!$('ldPop')){ e.preventDefault(); e.stopPropagation(); upd(); return; }
  if(e.key!=='Escape'||$('ldPop')) return; if(!$('seCloseBar').hidden||!$('seUpdBar').hidden){ $('seCloseBar').hidden=true; $('seUpdBar').hidden=true; return; } close(false); }
/* 🔄 อัปเดต / ตรวจสอบ — คำสั่งแยกจากปิด: คำนวณใหม่ทันที (รวมค่าที่โหมด "กดคำสั่ง" พักไว้) แล้วอัปเดตผัง/3D/Ratio โดยไม่ปิดหน้าต่าง */
function upd(then){
  const C=window.AppConsole&&AppConsole.state, done=()=>{ dirty=false; refresh(); const st=state(); lastChk={t:new Date(),ok:st.ok,n:st.rows.length,bad:st.bad.length,max:st.rows.reduce((a,b)=>Math.max(a,b.v),0)}; updTag(true); if($('seUpdBar')) $('seUpdBar').hidden=true; if(st.ok&&$('seCloseBar')) $('seCloseBar').hidden=true; if(then) then(); };
  if(C&&C.dirty&&C.dirty.size){ C.dirty.forEach(m=>{ if(m.dataset&&m.dataset.mir){ const o=$(m.dataset.mir); if(o) o.value=m.value; } }); AppConsole.run('(🔄 อัปเดต/ตรวจสอบ ในหน้าแก้ไข)'); setTimeout(done,60); return; }
  try{ if(window.SupportUI) SupportUI.compute(); }catch(e){ console.error(e); } done(); }
function updTag(flash){ const u=$('seUpd'); if(!u) return;
  if(dirty){ u.className='ae-upd dirty'; u.textContent='✎ แก้ค่าแล้ว — กด 🔄 อัปเดต / ตรวจสอบ'; return; }
  if(!lastChk){ u.className='ae-upd'; u.textContent='ยังไม่ได้กดตรวจสอบ'; return; }
  const c=lastChk, hh=c.t.toTimeString().slice(0,8);
  u.className='ae-upd '+(c.ok?'ok':'ng')+(flash?' flash':''); u.textContent=`🔄 ตรวจล่าสุด ${hh} · `+(c.ok?`✅ ผ่าน ${c.n}/${c.n} รายการ`:`❌ ไม่ผ่าน ${c.bad}/${c.n} รายการ`)+` · Ratio สูงสุด ${f3(c.max)}`;
  if(flash){ setTimeout(()=>u.classList.remove('flash'),900); } }
/* ปรับอัตโนมัติ: ปลดล็อก 🔓 เฉพาะช่องของรายการที่ไม่ผ่าน (ค่าที่ผ่านอยู่แล้วคงไว้) แล้วใช้โหมดวิเคราะห์และออกแบบ */
const LOCK_OF={'plate:A':['sp_mB','sp_mN','sp_mtp','sp_mn','sp_pB','sp_pN','sp_ptp','sp_ped','sp_ped2','sp_pn','sp_w'],'plate:D':['sp_qB','sp_qN','sp_qtp','sp_qn','sp_w'],joint:['sp_bd','sp_bn','sp_btp','sp_pf']};
const lockKey=k=>/^joint:/.test(k)?'joint':k;
function auto(){
  const U=window.SupportUI; if(U&&U._st&&U._st.lock){ state().bad.forEach(x=>(LOCK_OF[lockKey(x.k)]||[]).forEach(id=>{ delete U._st.lock[id]; })); if(window.SupportConn&&SupportConn.paintLocks) SupportConn.paintLocks(); }
  const b=document.querySelector('#supportApp .sp-mode[data-mode="design"]'); if(b) b.click(); else if(U) U.compute(); dirty=false; if(ed&&ed.classList.contains('open')) upd(); }
function refresh(){
  if(!ed||!ed.classList.contains('open')) return;
  const l=L(); $('seChip').textContent=sel?'เลือก: '+partTH(sel):'ยังไม่ได้เลือกชิ้นส่วน — คลิกที่ผัง/ภาพ 3D';
  const pr=$('seProps'), key=sel+'|'+(l?l.cfg.tpl:'')+'|'+JSON.stringify(((window.SupportLoads&&l&&SupportLoads._state().ml[l.cfg.tpl])||[]));
  if(pr.dataset.k!==key||!pr.innerHTML){ pr.innerHTML=wrapSteps(); pr.dataset.k=key; showStep(step); } else if(step!==2) showStep(step); syncMirrors();
  const st=state(), worst=st.rows.reduce((a,b)=>!a||b.v>a.v?b:a,null);
  const d=$('seDcr'); d.className='ae-dcr '+(st.ok?'ok':'ng'); d.textContent=worst?(st.ok?'✅ ':'❌ ')+'Ratio สูงสุด '+f3(worst.v):'—';
  $('seRatio').innerHTML=`<h4>📊 Ratio สด ทุกรายการ <span class="hint">(แถวสีชมพู = ชิ้นส่วนที่เลือก · คลิกแถวเพื่อเลือก)</span></h4>
   <table class="sp-table ae-rt"><thead><tr><th>รายการ</th><th>เกณฑ์/กรณีวิกฤต</th><th>Ratio</th></tr></thead><tbody>${st.rows.map(x=>`<tr data-se-row="${esc(x.k)}" class="${x.k===sel?'ae-rsel':''} ${x.v>1+1e-9?'bad':''}"><td style="text-align:left">${esc(x.t)}</td><td>${esc(x.c)}</td><td class="${x.v>1?'r-ng':x.v>0.9?'r-w':'r-ok'}">${f3(x.v)}</td></tr>`).join('')}</tbody></table>
   ${st.ok?'<p class="ae-okmsg">✅ ผ่านทุกรายการ</p>':`<div class="ae-bad"><b>❌ รายการที่ไม่ผ่าน ${st.bad.length} รายการ</b><ul>${st.bad.map(x=>`<li>${esc(x.t)}: ${f3(x.v)} &gt; 1.0</li>`).join('')}</ul><p class="hint">กด ⚙️ ปรับแก้อัตโนมัติ = โหมดวิเคราะห์และออกแบบ เลือกหน้าตัดและแผ่นยึดที่ผ่านให้</p></div>`}`;
  try{ if(viewer&&l) viewer.setScene(Support3D.buildScene(l.cfg,l.an,l.pcs||[])); if(viewer) viewer.select(sel); }catch(e){ console.error(e); }
}
function pickOpt(s){ const a=s.split('|'), U=window.SupportUI; optCache={};
  if(a[0]==='type'&&U) U.applyType(a[1],a[2],a[3]);
  else if(a[0]==='pn'&&U) U.setPlateN(a[1],+a[2]);
  else if(a[0]==='tpl'){ const b=document.querySelector(`#supportApp .sp-tpl[data-tpl="${a[1]}"]`); if(b) b.click(); sel=null; }
  dirty=false; lastChk=null; updTag(); const pr=$('seProps'); if(pr) pr.dataset.k=''; refresh(); showStep(2); }
/* หลังคำนวณใหม่ทุกครั้ง */
function hookCompute(){
  if(!window.SupportLoads||SupportLoads.__se) return; SupportLoads.__se=1;
  const pa=SupportLoads.afterCompute;
  SupportLoads.afterCompute=function(cfg,an){ const r=pa.apply(this,arguments);
    try{ wire(); if(sel){ const [t,id]=sel.split(':'); const ok=t==='mem'?an.model.members.some(m=>m.id===id):(an.model.plates||[]).some(p=>p.node===id); if(!ok){ sel=null; const s=$('spSvg'); if(s) s.classList.remove('sp-selon'); } }
      viewers().forEach(v=>{ hook(v); if(v.select&&v.selected!==sel) v.select(sel); }); setTimeout(refresh,0); }catch(e){ console.error(e); }
    return r; };
}
function init(){ hookCompute(); wire();
  document.addEventListener('click',e=>{ if(e.target.closest&&e.target.closest('[data-se-open]')) open(sel); });
  document.addEventListener('keydown',e=>{ if(e.key==='Escape'&&sel&&!(ed&&ed.classList.contains('open'))&&!$('ldPop')&&!(window.AnchorEditor&&AnchorEditor.isOpen)) select(null); });
}
hookCompute();
if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',init); else init();
window.SupportEditor={open,close,select,refresh,state,partTH,auto,upd,showStep,pickOpt,useSec,onSelect:f=>selCbs.push(f),get selJoint(){ return selJoint; },get step(){ return step; },mirror:(id,lab)=>mirror(id,lab),get dirty(){ return dirty; },get sel(){ return sel; },get isOpen(){ return !!(ed&&ed.classList.contains('open')); }};
})();
