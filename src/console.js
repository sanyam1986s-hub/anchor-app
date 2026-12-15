/* ==========================================================================
   v2.2 — แผงคำสั่ง + สถานะ + ค่าสรุป (KPI) + แท็บ 3 ขั้นตอน + ธีม
   - ธีม Sci-tech สีเขียวอ่อน (ค่าเริ่มต้น) ↔ ธีมเดิม (กรมท่า/ทอง)
   - โหมดคำนวณ: ⚡ อัตโนมัติ (คำนวณทันทีเมื่อแก้ค่า) / ▶ กดคำสั่ง (แก้หลายช่องแล้วกด ▶ คำนวณ หรือ Ctrl+Enter)
   - ไฟสถานะ + บันทึกการทำงาน (Log) + การ์ดค่าสรุป กดแล้วเลื่อนไปดูรายละเอียด
   - แท็บ 3 ขั้นตอน: ① ป้อนข้อมูล ② วิเคราะห์/ออกแบบ ③ ผลลัพธ์/รายงาน
     มุมมอง 🧭 แบบลำดับขั้นตอน (แสดงทีละขั้น + ถัดไป/ย้อนกลับ) หรือ 🗂️ แบบอิสระ (เห็นทุกส่วน กดแท็บเพื่อกระโดดไป)
   อาศัย: update, calculateAll, renderTitleBlock, setView, showAppTab, AnchorLayout, SupportUI
   ========================================================================== */
(function(){
'use strict';
const $=id=>document.getElementById(id);
const LS={get(k,d){try{const v=localStorage.getItem(k);return v===null?d:v;}catch(e){return d;}},set(k,v){try{localStorage.setItem(k,v);}catch(e){}}};
const f0=x=>Math.round(x).toLocaleString('en-US'), f3=x=>(+x).toFixed(3);
const esc=s=>String(s).replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]));
const now=()=>{const d=new Date();return [d.getHours(),d.getMinutes(),d.getSeconds()].map(x=>String(x).padStart(2,'0')).join(':');};

const S={mode:LS.get('anchorCalcMode','auto'), view:LS.get('anchorStepView','free'), theme:LS.get('anchorTheme','sci'),
  step:{anchor:1,support:1}, dirty:new Set(), log:[], lastMs:0, last:null};
const curTab=()=>{ const s=$('supportApp'), h=$('helpApp'); if(h&&h.style.display!=='none') return 'help'; return (s&&s.style.display!=='none')?'support':'anchor'; };

/* ---------------- theme ---------------- */
function applyTheme(t){ S.theme=t; document.body.classList.toggle('theme-sci',t==='sci'); LS.set('anchorTheme',t);
  const m=document.querySelector('meta[name="theme-color"]'); if(m) m.content=t==='sci'?'#0b5a43':'#0B2545';
  const b=$('cmdTheme'); if(b) b.textContent=t==='sci'?'🎨 ธีม: Sci-Green':'🎨 ธีม: คลาสสิก'; }

/* ---------------- log + status ---------------- */
function log(msg,kind){ S.log.unshift({t:now(),msg,kind:kind||''}); if(S.log.length>60) S.log.length=60;
  const L=$('cmdLog'); if(L) L.innerHTML=S.log.map(e=>`<div class="${e.kind?'e-'+e.kind:''}"><span class="t">${e.t}</span>${e.msg}</div>`).join('');
  const c=$('cmdLogN'); if(c) c.textContent=S.log.length; }
function status(state,text){ const d=$('cmdDot'), t=$('cmdStatusT'); if(!d) return; d.className='cmd-dot '+(state||''); t.innerHTML=text; }
function setStatusFromResult(){
  if(S.dirty.size){ status('dirty',`✎ แก้ไขแล้ว ${S.dirty.size} ช่อง — รอคำสั่ง <b>▶ คำนวณ</b> (Ctrl+Enter)`); return; }
  const tab=curTab(); let ok=null, txt='';
  if(tab==='anchor'&&S.last){ ok=S.last.allOk; txt=ok?`✅ Anchor ผ่านทุก Load Case — DCR สูงสุด ${f3(S.last.list[S.last.governIdx].dcr)}`:`❌ Anchor ไม่ผ่าน — DCR ${f3(S.last.list[S.last.governIdx].dcr)} (${esc(S.last.list[S.last.governIdx].lc.name)})`; }
  else if(tab==='support'){ const v=$('spVerdict'); ok=v&&/\bok\b/.test(v.className); txt=v?v.textContent.trim().slice(0,90):''; }
  else { status('', '📖 คู่มือการใช้งาน'); return; }
  status(ok?'':'ng', `${txt} · <span style="color:var(--gray);font-weight:500">คำนวณเสร็จ ${now()}${S.lastMs?` (${S.lastMs.toFixed(0)} ms)`:''} · โหมด${S.mode==='auto'?'อัตโนมัติ':'กดคำสั่ง'}</span>`);
}

/* ---------------- calc hooks ---------------- */
let t0=0;
function hook(){
  const cA=window.calculateAll;
  if(cA&&!cA._cmd){ const w=function(){ t0=performance.now(); const r=cA.apply(this,arguments); S.last=r; return r; }; w._cmd=1; window.calculateAll=w; }
  const rT=window.renderTitleBlock;
  if(rT&&!rT._cmd){ const w=function(){ const snap=S.last; const r=rT.apply(this,arguments); S.last=snap; S.lastMs=performance.now()-t0; clearDirty(); afterCalc(); return r; }; w._cmd=1; window.renderTitleBlock=w; }
  const AL=window.AnchorLayout;
  if(AL&&!AL._cmd){ AL._cmd=1;
    const ad=AL.autoDesign; AL.autoDesign=function(o){ const r=ad.call(AL,o);
      if(r&&!r.fail) log(`⚙️ ออกแบบอัตโนมัติ: ${r.size} × ${r.n} ดอก (${r.nx}×${r.ny}) hef ${(+r.hef).toFixed(1)} cm · DCR ${f3(r.dcr)} · ทดลอง ${r.evals} แบบ`);
      else log('⚙️ ออกแบบอัตโนมัติ: ไม่พบชุดค่าที่ผ่านทุกข้อภายใต้ค่าที่ล็อกไว้ — ดูรายการแก้ไข','ng'); return r; };
    const af=AL.applyFix; AL.applyFix=function(i){ const f=(AL.fixes()||[])[i]; const r=af.call(AL,i); if(f) log('✔ นำไปใช้: '+String(f.text).replace(/<[^>]+>/g,'')); return r; };
  }
  const SU=window.SupportUI;
  if(SU&&!SU._cmd){ SU._cmd=1; const sa=SU.sendToAnchor; SU.sendToAnchor=function(i){ const r=sa.apply(SU,arguments); log('⚓ ส่งแรงจาก Support ไปตรวจ Anchor (แผ่นที่ '+(i+1)+')'); setTimeout(()=>{ refreshSteps(); refreshKPI(); },50); return r; }; }
  const v=$('spVerdict'); if(v&&!v._cmdObs){ v._cmdObs=1; new MutationObserver(()=>{ if(curTab()==='support'){ clearDirty(); afterCalc(); } }).observe(v,{childList:true,characterData:true,subtree:true}); }
}
function afterCalc(){ refreshKPI(); refreshSteps(); setStatusFromResult(); }
function clearDirty(){ S.dirty.forEach(el=>el.classList&&el.classList.remove('cmd-dirty-f')); S.dirty.clear(); const r=$('cmdRun'); if(r) r.classList.remove('need'); }

/* ---------------- manual mode: hold number edits until ▶ คำนวณ ---------------- */
function isHeld(el){
  if(S.mode!=='manual'||!el||!el.matches) return false;
  if(!el.closest('#anchorApp,#supportApp')) return false;
  if(!el.matches('input[type=number],input[data-ce-num],.coord-table input')) return false;
  if(/^(ly_|p3)/.test(el.id||'')||el.closest('#etabsImp,#printOptions,#lyPanel')) return false;
  return true;
}
function onHold(e){ if(!isHeld(e.target)) return; e.stopImmediatePropagation();
  if(!S.dirty.has(e.target)){ S.dirty.add(e.target); e.target.classList.add('cmd-dirty-f'); }
  const r=$('cmdRun'); if(r) r.classList.add('need'); setStatusFromResult(); }
function run(src){
  const tab=curTab(); clearDirty();
  status('busy','⚙️ กำลังคำนวณ…');
  setTimeout(()=>{
    try{
      if(tab==='support'&&window.SupportUI){ const a=performance.now(); SupportUI.compute(); S.lastMs=performance.now()-a; log('▶ คำนวณ Support '+(src||'')+` (${S.lastMs.toFixed(0)} ms)`); afterCalc(); }
      else if(tab==='anchor'&&typeof window.update==='function'){ window.update(); const g=S.last&&S.last.list[S.last.governIdx];
        log(`▶ คำนวณ Anchor ${src||''}— ${S.last?S.last.list.length:0} Load Case · DCR สูงสุด ${g?f3(g.dcr):'-'} ${S.last&&S.last.allOk?'✅':'❌'} (${S.lastMs.toFixed(0)} ms)`, S.last&&!S.last.allOk?'warn':''); }
    }catch(err){ log('⚠ '+esc(err.message),'ng'); status('ng','⚠ '+esc(err.message)); }
  },15);
}
function setMode(m){ S.mode=m; LS.set('anchorCalcMode',m);
  document.querySelectorAll('#cmdMode button').forEach(b=>b.classList.toggle('on',b.dataset.m===m));
  const lv=$('lyLive'); if(lv){ if(m==='manual'){ lv.checked=false; lv.disabled=true; } else lv.disabled=false; }
  log(m==='auto'?'⚡ โหมดอัตโนมัติ — คำนวณใหม่ทันทีเมื่อแก้ค่า':'▶ โหมดกดคำสั่ง — แก้ค่าได้หลายช่อง แล้วกด ▶ คำนวณ (Ctrl+Enter)');
  if(m==='auto'&&S.dirty.size) run('(กลับเป็นอัตโนมัติ)'); else setStatusFromResult(); }
function autoCmd(){ const tab=curTab(); status('busy','⚙️ กำลังออกแบบอัตโนมัติ…');
  setTimeout(()=>{ try{
    if(tab==='support'){ const b=document.querySelector('.sp-mode[data-mode="design"]'); if(b){ b.click(); log('⚙️ Support: วิเคราะห์และออกแบบอัตโนมัติ (เลือกหน้าตัด แผ่นเหล็ก รอยเชื่อม Bolt)'); } }
    else if(window.AnchorLayout){ clearDirty(); AnchorLayout.autoDesign({}); }
    afterCalc(); }catch(e){ log('⚠ '+esc(e.message),'ng'); } },20); }

/* ---------------- KPI cards ---------------- */
function kpi(l,v,s,cls,target,step){ return `<button type="button" class="kpi ${cls||''}" data-go="${target}" data-step="${step||''}" title="กดเพื่อดูรายละเอียด"><span class="k-go">↗</span><span class="k-l">${l}</span><span class="k-v">${v}</span><span class="k-s">${s||''}</span></button>`; }
function refreshKPI(){
  const box=$('cmdKpis'); if(!box) return; const tab=curTab(); let h='';
  /* v2.9.2: หน้า Anchor ไม่แสดงแถบการ์ดสรุป (ผลเต็มอยู่ในการ์ดผลตรวจ) — ยังสร้างไว้ให้คู่มือ/ลิงก์ภายในใช้ */
  box.classList.toggle('kpi-off',tab==='anchor');
  if(tab==='anchor'&&S.last&&S.last.list.length){
    const A=S.last, g=A.list[A.governIdx], r=g.res, I=r.inputs;
    const tm=r.tensionModes.find(m=>!m.na&&Math.abs(m.val-r.phiNn)<1e-6)||{label:'-'}, sm=r.shearModes.find(m=>!m.na&&Math.abs(m.val-r.phiVn)<1e-6)||{label:'-'};
    const ly=$('lyCheck'), nBad=ly?+(ly.dataset.fail||0):0, nOk=ly?+(ly.dataset.pass||0):0;
    h+=kpi('สถานะรวม Anchor',A.allOk?'✅ ผ่าน':'❌ ไม่ผ่าน',`${A.list.filter(x=>x.ok).length}/${A.list.length} Load Case ผ่าน`,A.allOk?'ok':'ng','verdictBanner',3);
    h+=kpi('DCR สูงสุด (วิกฤต)',f3(g.dcr),esc(g.lc.name),g.dcr<=1?'ok':'ng','lcSummary',3);
    h+=kpi('φNn แรงดึง',f0(r.phiNn)+' kg',`Nua ${f0(I.Nua)} · ${esc(tm.label)} · ${f3(r.ratioN)}`,r.ratioN<=1?'ok':'ng','modeBars',3);
    h+=kpi('φVn แรงเฉือน',f0(r.phiVn)+' kg',`Vua ${f0(I.Vua)} · ${esc(sm.label)} · ${f3(r.ratioV)}`,r.ratioV<=1?'ok':'ng','modeBars',3);
    h+=kpi('ปฏิสัมพันธ์ N+V',f3(r.ratioSum),'ACI 17.8 (≤ 1.2 / ≤ 1.0)',g.ok?'ok':'ng','interactionCard',3);
    h+=kpi('Anchor',`${I.sizeKey} × ${I.n}`,`${I.atype} · hef ${(+I.hef).toFixed(1)} cm`,'','coordTable',1);
    h+=kpi('ตรวจระยะ/ผัง (ACI 17.9)',nBad?`❌ ${nBad} ข้อ`:`✅ ${nOk} ข้อ`,nBad?'กดดูข้อเสนอแก้ไข + ปุ่มนำไปใช้':'ระยะห่าง ระยะขอบ hef แผ่นเหล็ก',nBad?'ng':'ok','lyCheck',2);
    h+=kpi('คอนกรีต',`${(+I.panelW).toFixed(0)}×${(+I.panelH).toFixed(0)}×${(+I.ha).toFixed(0)}`,`f'c ${I.fc} ksc · cm`,'','diagram',1);
  } else if(tab==='support'&&window.SupportUI&&SupportUI._st&&SupportUI._st.last){
    const L=SupportUI._st.last, cfg=L.cfg, SE=window.SupportEngine, mx=a=>a.length?Math.max(...a):0;
    const rm=mx(L.mcs.map(x=>x.chk.ratio)), rd=mx(L.dfs.map(x=>x.val/x.lim)), rp=mx(L.pcs.map(p=>Math.max(p.w.pc.ratio,p.w.wc.ratio))), rj=mx(L.jcs.map(j=>j.chk.ratio));
    const rv=mx((L.dcs||[]).map(x=>x.ratio)), F=L.fnd&&window.SupportFound?SupportFound.rows(L.fnd):[], rf=mx(F.map(x=>x[3]));   // v2.11.1
    const all=Math.max(rm,rd,rp,rj,rv,rf), ok=all<=1+1e-9, c=x=>x<=1+1e-9?'ok':'ng';
    h+=kpi('สถานะรวม Support',ok?'✅ ผ่าน':'❌ ไม่ผ่าน',`อัตราส่วนสูงสุด ${f3(all)}`,ok?'ok':'ng','spVerdict',3);
    h+=kpi('รูปแบบ',cfg.tpl,esc(SE.TEMPLATES[cfg.tpl].name.replace(/^แบบ \d — /,'')),'','spTpls',1);
    h+=kpi('ชิ้นส่วนเหล็ก',f3(rm),L.mcs.map(x=>x.m.sec.name).join(' · '),c(rm),'sp-d-member',3);
    h+=kpi('การโก่งตัว (D+L)',f3(rd),'L/'+cfg.dlim,c(rd),'sp-d-defl',3);
    h+=kpi('แผ่นเหล็ก + รอยเชื่อม',f3(rp),L.pcs.map(p=>`${p.pl.B}×${p.pl.N}×${(p.pl.tp*10).toFixed(0)}มม.`).join(' · '),c(rp),'sp-d-plate',3);
    if(L.jcs.length) h+=kpi('จุดต่อ Bolt',f3(rj),`${cfg.bolt.n}-${cfg.bolt.d}`,c(rj),'sp-d-joint',3);
    if(L.dcs&&L.dcs.length) h+=kpi('อุปกรณ์รับท่อ',f3(rv),L.dcs.length+' รายการ · NFPA 13 / AISC',c(rv),'spDetail',3);
    if(F.length){ const fc=L.fnd.F; h+=kpi('เสา คสล. + ฐานราก',f3(rf),`${fc.col.b}×${fc.col.h} · ${fc.type==='pile'?'ฐานเข็ม':'ฐานแผ่'}`,c(rf),'fdBtn',3); }
    const p0=L.pcs[0]; if(p0) h+=kpi('แรงต่อ Anchor',`${f0(p0.w.Tanc)} / ${f0(p0.w.Vanc)}`,'Tu / Vu kg/ดอก → ส่งไปตรวจ ACI 17','','sp-anc',3);
    h+=kpi('วิเคราะห์ 2D',cfg.root==='fix'?'Fixed':'Pinned','จุด A · ไดอะแกรม M V N','','spSvg',2);
  }
  box.innerHTML=h;
}
function findTarget(key){
  if(key==='sp-anc') return document.querySelector('.sp-anc');
  const m={'sp-d-member':'ข.','sp-d-defl':'ค.','sp-d-plate':'ง.','sp-d-joint':'จ.'}[key];
  if(m){ const d=[...document.querySelectorAll('#spDetail details')].find(x=>x.querySelector('summary').textContent.trim().startsWith(m)); if(d){ d.open=true; return d; } }
  return $(key);
}
function goTo(key,step){
  const tab=curTab(); if(step&&S.view==='step') setStep(tab,+step,true);
  // v2.5.1: การ์ดพิกัด Bolt ถูกรวมเข้าหน้าแสดงเดียว → ตาราง = popup แก้ไข, ผัง = การ์ด 2D/3D
  if(window.AnchorEditor&&tab==='anchor'){ if(key==='coordTable'){ AnchorEditor.open('bolt:0'); return; } if(key==='diagram'&&document.getElementById('dualCard')) key='dualCard'; }
  const el=findTarget(key); if(!el) return;
  // v2.5.2: เปิดแท็บข้อมูล / มุมมองผลตรวจที่มีเป้าหมายอยู่ก่อนเลื่อนไปหา
  if(window.SupportDock&&SupportDock.reveal) SupportDock.reveal(el); // v2.8.2: แผงเด้งในแถบ Model
  if(window.SupportLayout){ const pn=el.closest('.sp-inpane'); if(pn) SupportLayout.setTab(pn.dataset.inpane); if(el.closest('#spResFull')) SupportLayout.setView('full'); if(el.closest('#spResCalc')) SupportLayout.setView('calc'); }
  if(window.AnchorDock&&AnchorDock.reveal) AnchorDock.reveal(el); if(window.AnchorResults&&AnchorResults.reveal) AnchorResults.reveal(el); // v2.9
  const card=el.closest('.card')||el;
  const wc=card.dataset.wzStep?card:((card.parentElement&&card.parentElement.closest('[data-wz-step]'))||card); // v2.9: การ์ดย่อย → ใช้ขั้นของการ์ดแม่
  if(S.view==='step'&&wc.dataset.wzStep&&+wc.dataset.wzStep!==(S.step[tab]||1)&&+(wc.dataset.wzAlso||0)!==(S.step[tab]||1)) setStep(tab,+wc.dataset.wzStep,true); if(card.closest('details')) card.closest('details').open=true;
  el.scrollIntoView({behavior:'smooth',block:'center'});
  card.classList.remove('cmd-flash'); void card.offsetWidth; card.classList.add('cmd-flash');
}

/* ---------------- 3-step tabs ---------------- */
const STEPS=[['1','ป้อนข้อมูล','วัสดุ · ขนาด · ระยะ · แรง'],['2','วิเคราะห์ / ออกแบบ','อัตโนมัติ · จัดเรียง · ตรวจระยะ · 2D/3D'],['3','ผลลัพธ์ / รายงาน','สรุปผล · รายการคำนวณ · พิมพ์']];
function cardsOf(tab){
  const out={1:[],2:[],3:[]};
  if(tab==='anchor'){
    const root=$('anchorApp'); if(!root) return out;
    root.querySelectorAll('.card').forEach(c=>{
      if(c.closest('#apAll')) return; // การ์ดเปรียบเทียบหลายจุด แสดงเสมอ
      if(c.closest('#rbProj')){ c.classList.remove('wz-hide'); return; } // v2.9: ข้อมูลโครงการอยู่ในหน้าต่างของ Ribbon
      if(c.parentElement&&c.parentElement.closest('.card')){ c.classList.remove('wz-hide'); return; } // v2.9: การ์ดย่อยในแท็บป้อนค่า/ผลตรวจ แสดงตามการ์ดแม่
      let s=1;
      if(c.id==='dualCard'){ s=2; c.dataset.wzAlso='1'; } // v2.9: แท็บป้อนค่าอยู่ในการ์ดรูป → แสดงทั้งขั้น 1 และ 2
      else if(c.id==='anchorModeCard') s=2;
      else if(c.querySelector('#verdictBanner,#modeBars')||c.id==='interactionCard'||c.id==='detailCard') s=3;
      out[s].push(c); });
  } else {
    const root=$('supportApp'); if(!root) return out;
    root.querySelectorAll('.card').forEach(c=>{
      if(c.parentElement&&c.parentElement.closest('.card')){ c.classList.remove('wz-hide'); return; } // v2.9: การ์ดย่อยแสดงตามการ์ดแม่
      let s=1;
      if(c.querySelector('#spSvg')){ c.dataset.wzAlso='2'; } // v2.7: ข้อมูลออกแบบอยู่ในการ์ดแบบจำลอง → แสดงทั้งขั้น 1 และ 2
      else if(c.id==='spResCard'){ s=2; c.dataset.wzAlso='3'; } // v2.5.2: ผลตรวจรวมอยู่ใต้แบบจำลอง 2D · v2.9 รวมรายการคำนวณ → แสดงขั้น 2 และ 3
      else if(c.querySelector('#spVerdict,#spDetail')) s=3;
      out[s].push(c); });
  }
  return out;
}
function stepInfo(tab,s){
  if(tab==='anchor'&&S.last){ const A=S.last, I=A.list.length?A.list[A.governIdx].res.inputs:null;
    if(s===1) return I?`${I.sizeKey} × ${I.n} · ${A.list.length} LC`:'';
    if(s===2){ const ly=$('lyCheck'); const n=ly?+(ly.dataset.fail||0):0; return n?`❌ ${n} ข้อ`:'✅ ระยะผ่าน'; }
    if(s===3) return A.allOk?'✅ ผ่าน':'❌ ไม่ผ่าน'; }
  if(tab==='support'&&window.SupportUI&&SupportUI._st&&SupportUI._st.last){ const L=SupportUI._st.last;
    if(s===1) return L.cfg.tpl+' · '+(SupportUI._st.mode==='design'?'ออกแบบ':'ตรวจสอบ');
    if(s===2) return '3 ชุดแรง U1 U2 S';
    if(s===3){ const v=$('spVerdict'); return v&&/\bok\b/.test(v.className)?'✅ ผ่าน':'❌ ไม่ผ่าน'; } }
  return '';
}
function refreshSteps(){
  const tab=curTab(), bar=$('cmdSteps'); if(!bar) return;
  if(tab==='help'){ bar.style.display='none'; return; } bar.style.display='';
  const cur=S.step[tab]||1;
  bar.querySelectorAll('.wz-tab').forEach(b=>{ const s=+b.dataset.s; b.classList.toggle('on',s===cur&&S.view==='step'); b.querySelector('.wz-i').textContent=stepInfo(tab,s); });
  const groups=cardsOf(tab);
  [1,2,3].forEach(s=>groups[s].forEach(c=>{ c.classList.toggle('wz-hide',S.view==='step'&&s!==cur&&+(c.dataset.wzAlso||0)!==cur); c.dataset.wzStep=s; }));
  // hide empty grid columns in step view
  document.querySelectorAll('#anchorApp .grid>div,#supportApp .grid>div').forEach(col=>{ const cs=[...col.querySelectorAll(':scope>.card,:scope>.sp-intabs>.sp-inbody>.card')]; col.classList.toggle('wz-hide',S.view==='step'&&cs.length>0&&cs.every(c=>c.classList.contains('wz-hide'))); });
  document.querySelectorAll('#anchorApp .grid,#supportApp .grid').forEach(g=>{ const vis=[...g.children].filter(c=>!c.classList.contains('wz-hide')).length; g.classList.toggle('wz-one',S.view==='step'&&vis===1); });
  const nav=$('wzNav'); if(nav){ nav.style.display=S.view==='step'?'':'none';
    $('wzPrev').disabled=cur<=1; $('wzNext').disabled=cur>=3;
    $('wzPos').textContent=`ขั้นตอนที่ ${cur} / 3 — ${STEPS[cur-1][1]}`;
    const host=tab==='anchor'?$('anchorApp'):$('supportApp'); if(host&&nav.parentElement!==host) host.appendChild(nav); }
}
function setStep(tab,s,quiet){ S.step[tab]=Math.max(1,Math.min(3,s)); refreshSteps();
  if(!quiet){ const first=cardsOf(tab)[S.step[tab]][0]; if(first) first.scrollIntoView({behavior:'smooth',block:'start'}); log(`🧭 ขั้นตอนที่ ${S.step[tab]}: ${STEPS[S.step[tab]-1][1]}`); }
  if(tab==='anchor'&&typeof window.update==='function') setTimeout(()=>{ if(S.mode==='auto'&&!S.dirty.size) window.update(); },30); }
function setStepView(v){ S.view=v; LS.set('anchorStepView',v); document.querySelectorAll('#cmdView button').forEach(b=>b.classList.toggle('on',b.dataset.v===v)); refreshSteps();
  log(v==='step'?'🧭 มุมมองแบบลำดับขั้นตอน — แสดงทีละขั้น ใช้ปุ่ม ถัดไป ▶ / ◀ ย้อนกลับ':'🗂️ มุมมองแบบอิสระ — เห็นทุกส่วน กดแท็บขั้นตอนเพื่อกระโดดไป'); }

/* ---------------- build UI ---------------- */
function inject(){
  if($('cmdBar')) return;
  // move ETABS import next to Load Cases (step 1: ป้อนข้อมูล)
  const et=$('etabsImp'), lcCard=$('lcTable')&&$('lcTable').closest('.card'); if(et&&lcCard) lcCard.appendChild(et);
  const bar=document.createElement('div'); bar.id='cmdBar'; bar.className='cmdbar';
  bar.innerHTML=`
   <div class="cmd-row wz-row" id="cmdSteps">
     ${STEPS.map(([n,t,s])=>`<button type="button" class="wz-tab" data-s="${n}"><span class="wz-n">${n}</span><span class="wz-t">${t}<small>${s}</small></span><span class="wz-i"></span></button>`).join('<span class="wz-arr">›</span>')}
     <span class="cmd-seg" id="cmdView" title="รูปแบบการแสดงขั้นตอน"><button type="button" data-v="step">🧭 ลำดับขั้นตอน</button><button type="button" data-v="free">🗂️ อิสระ</button></span>
   </div>
   <div class="cmd-row" style="margin-top:8px">
     <span class="cmd-status"><span class="cmd-dot" id="cmdDot"></span><span id="cmdStatusT">พร้อมทำงาน</span></span>
     <span class="cmd-seg" id="cmdMode" title="โหมดการคำนวณ"><button type="button" data-m="auto">⚡ อัตโนมัติ</button><button type="button" data-m="manual">▶ กดคำสั่ง</button></span>
     <button type="button" class="cmd-btn primary" id="cmdRun" title="คำนวณ/ตรวจสอบใหม่ (Ctrl+Enter)">▶ คำนวณ</button>
     <button type="button" class="cmd-btn" id="cmdAuto" title="ให้โปรแกรมหาค่าที่ผ่านทุกข้อ">⚙️ ออกแบบอัตโนมัติ</button>
     <button type="button" class="cmd-btn" id="cmd3d">🧊 3D</button>
     <button type="button" class="cmd-btn" id="cmdPrint">🖨️ พิมพ์</button>
     <button type="button" class="cmd-btn" id="cmdHelp">📖 คู่มือ</button>
     <button type="button" class="cmd-btn" id="cmdKpiT">📊 ค่าสรุป</button>
     <button type="button" class="cmd-btn" id="cmdLogT">📜 Log <span id="cmdLogN">0</span></button>
     <button type="button" class="cmd-btn" id="cmdTheme">🎨 ธีม</button>
   </div>
   <div class="cmd-kpis" id="cmdKpis"></div>
   <div class="cmd-log" id="cmdLog"></div>`;
  const nav=document.querySelector('.app-tabs'); if(nav) nav.after(bar); else document.body.prepend(bar);
  const wz=document.createElement('div'); wz.id='wzNav'; wz.className='wz-nav';
  wz.innerHTML=`<button type="button" class="cmd-btn" id="wzPrev">◀ ย้อนกลับ</button><span id="wzPos"></span><button type="button" class="cmd-btn primary" id="wzNext">ถัดไป ▶</button>`;
  ($('anchorApp')||document.body).appendChild(wz);

  bar.addEventListener('click',e=>{
    const k=e.target.closest('.kpi'); if(k){ goTo(k.dataset.go,k.dataset.step); return; }
    const st=e.target.closest('.wz-tab'); if(st){ const tab=curTab(), s=+st.dataset.s;
      if(S.view==='step') setStep(tab,s); else { S.step[tab]=s; const first=cardsOf(tab)[s][0]; if(first){ first.scrollIntoView({behavior:'smooth',block:'start'}); first.classList.remove('cmd-flash'); void first.offsetWidth; first.classList.add('cmd-flash'); } bar.querySelectorAll('.wz-tab').forEach(b=>b.classList.toggle('on',b===st)); }
      return; }
    const vb=e.target.closest('#cmdView button'); if(vb){ setStepView(vb.dataset.v); return; }
    const mb=e.target.closest('#cmdMode button'); if(mb){ setMode(mb.dataset.m); return; }
    const id=(e.target.closest('button')||{}).id;
    if(id==='cmdRun') run('(กดคำสั่ง) ');
    else if(id==='cmdAuto') autoCmd();
    else if(id==='cmd3d'){ if(curTab()!=='anchor') showAppTab('anchor'); if(S.view==='step') setStep('anchor',1,true); if(window.AnchorLayout&&AnchorLayout.setDualMode&&$('dualCard')){ AnchorLayout.setDualMode('3d'); $('dualCard').scrollIntoView({behavior:'smooth',block:'start'}); } else { if(window.setView) window.setView('3d'); const d=$('diagram')||$('a3dWrap'); if(d) d.closest('.card').scrollIntoView({behavior:'smooth',block:'start'}); } log('🧊 แสดงภาพ 3D'); }
    else if(id==='cmdPrint'){ const tab=curTab(); if(tab==='support'&&window.SupportUI) SupportUI.print(); else if(window.togglePrintOptions){ if(S.view==='step') setStep('anchor',3,true); togglePrintOptions(); window.scrollTo({top:0,behavior:'smooth'}); } log('🖨️ พิมพ์รายการคำนวณ'); }
    else if(id==='cmdHelp'){ showAppTab('help'); }
    else if(id==='cmdKpiT'){ const k=$('cmdKpis'); const hid=k.style.display==='none'; k.style.display=hid?'':'none'; LS.set('anchorKpiHide',hid?'0':'1'); }
    else if(id==='cmdLogT') $('cmdLog').classList.toggle('open');
    else if(id==='cmdTheme'){ applyTheme(S.theme==='sci'?'classic':'sci'); log('🎨 เปลี่ยนธีมเป็น '+(S.theme==='sci'?'Sci-Green':'คลาสสิก')); }
  });
  wz.addEventListener('click',e=>{ const id=(e.target.closest('button')||{}).id; const tab=curTab();
    if(id==='wzPrev') setStep(tab,(S.step[tab]||1)-1); if(id==='wzNext') setStep(tab,(S.step[tab]||1)+1); });
  if(LS.get('anchorKpiHide','0')==='1') $('cmdKpis').style.display='none';
  window.addEventListener('input',onHold,true); window.addEventListener('change',onHold,true);
  document.addEventListener('keydown',e=>{ if((e.ctrlKey||e.metaKey)&&e.key==='Enter'){ e.preventDefault(); run('(Ctrl+Enter) '); } });
  // tab switch → refresh
  const sat=window.showAppTab; window.showAppTab=function(n){ sat(n); const wzn=$('wzNav'); if(wzn){ const host=n==='support'?$('supportApp'):$('anchorApp'); if(host) host.appendChild(wzn); }
    if(n==='support'&&!S._spHooked){ S._spHooked=1; hook(); } afterCalc(); };
  // ETABS import log
  const er=$('etRun'); if(er) er.addEventListener('click',()=>setTimeout(()=>{ const m=$('etMsg'); log('📥 นำเข้าแรงจาก ETABS: '+(m?m.textContent.trim().slice(0,120):'')); },60));
  document.querySelectorAll('.sp-mode').forEach(b=>b.addEventListener('click',()=>log(b.dataset.mode==='design'?'🔧 Support: โหมดวิเคราะห์และออกแบบ':'✍️ Support: โหมดป้อนค่าเองและตรวจสอบ')));
}

function init(){
  applyTheme(S.theme); inject(); hook();
  document.querySelectorAll('#cmdView button').forEach(b=>b.classList.toggle('on',b.dataset.v===S.view));
  document.querySelectorAll('#cmdMode button').forEach(b=>b.classList.toggle('on',b.dataset.m===S.mode));
  if(S.mode==='manual'){ const lv=$('lyLive'); if(lv){ lv.checked=false; lv.disabled=true; } }
  log('พร้อมทำงาน — v'+(document.querySelector('.ver-badge')||{textContent:''}).textContent.replace(/^v/,'')+' · โหมด'+(S.mode==='auto'?'อัตโนมัติ':'กดคำสั่ง')+' · มุมมอง'+(S.view==='step'?'ลำดับขั้นตอน':'อิสระ'));
  if(typeof window.update==='function') window.update(); else afterCalc();
}
window.AppConsole={init,run,setMode,setStepView,setStep,goTo,applyTheme,log,state:S,refresh:afterCalc,cardsOf};
init();
})();
