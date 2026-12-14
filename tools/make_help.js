#!/usr/bin/env node
/* สร้างภาพประกอบ + ค่าตัวอย่างจริงของคู่มือ (Help) จากโปรแกรมที่ build แล้ว
   รันตัวอย่างงานจริงผ่านเครื่องคำนวณของโปรแกรมเอง → ตัวเลขในคู่มือตรงกับโปรแกรมทุกเวอร์ชัน
   Usage: node tools/make_help.js [index.html]  → เขียน src/help-data.js */
'use strict';
const fs=require('fs'), path=require('path');
const ROOT=path.resolve(__dirname,'..');
const {load}=require(path.join(ROOT,'tests','harness2.js'));
let createCanvas=null; try{ ({createCanvas}=require('@napi-rs/canvas')); }catch(e){ try{ ({createCanvas}=require('/home/user/testenv/node_modules/@napi-rs/canvas')); }catch(e2){} }

const html=process.argv[2]||path.join(ROOT,'index.html');
const {w,errors}=load(html); const d=w.document;
const $=id=>d.getElementById(id);
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const fire=(el,t)=>el.dispatchEvent(new w.Event(t,{bubbles:true}));
const set=(id,v,ev)=>{ const e=$(id); e.value=String(v); fire(e,ev||'input'); fire(e,'change'); };
const FIG={}, EX={};
const esc=x=>String(x).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])), f0=x=>Math.round(x).toLocaleString('en-US'), f1=x=>(+x).toFixed(1), f3=x=>(+x).toFixed(3);
const clean=s=>s.replace(/\s(id|onclick)="[^"]*"/g,'').replace(/<button/g,'<button tabindex="-1" disabled');
function svgFig(id,w,keepHit){ const el=$(id); if(!el) return ''; const c=el.cloneNode(true); c.removeAttribute('id'); if(!keepHit){ c.querySelectorAll('.ae-hit').forEach(x=>x.remove()); c.classList.remove('ae-on'); } c.querySelectorAll('.ae-hit title').forEach(x=>x.remove()); c.setAttribute('class','hp-svg'+(keepHit&&el.classList.contains('ae-on')?' ae-on':'')+(keepHit&&el.classList.contains('sp-selon')?' hp-selon':'')); if(w) c.setAttribute('style','max-width:'+w+'px'); return c.outerHTML.replace(/\sid="(?!arrow|dim|cut|clip|panelGrad|cardShadow|softShadow|spHatch|spAr)[^"]*"/g,''); }
function shot(el){ return el?`<div class="hp-shot" inert>${clean(el.outerHTML)}</div>`:''; }
function gov(){ const a=w.calculateAll(); const g=a.list[a.governIdx]; return {a,g,r:g.res}; }
function modeOf(r,t){ const L=t?r.tensionModes:r.shearModes, v=t?r.phiNn:r.phiVn; return (L.find(m=>!m.na&&Math.abs(m.val-v)<1e-6)||{label:'-'}).label; }
function png3d(res,name,view){
  if(!createCanvas||!w.AnchorExt) return '';
  const sc=JSON.parse(JSON.stringify(w.AnchorExt.scene3D(res)));
  globalThis.devicePixelRatio=1; if(!globalThis.Anchor3D) require(path.join(ROOT,'src','anchor3d.js'));
  const c=createCanvas(760,500); c.clientWidth=760; c.clientHeight=500; c.style={}; c.addEventListener=()=>{};
  const v=globalThis.Anchor3D.create(c); v.setScene(sc); if(view) v.setView(view);
  const b=c.toBuffer('image/jpeg',82); return `<img class="hp-img" alt="${name}" src="data:image/jpeg;base64,${b.toString('base64')}">`;
}
function png3s(cfg,an,pcs,name,view,ov){
  if(!createCanvas) return '';
  globalThis.devicePixelRatio=1; if(!globalThis.Support3D) require(path.join(ROOT,'src','support3d.js'));
  const c=createCanvas(760,480); c.clientWidth=760; c.clientHeight=480; c.style={}; c.addEventListener=()=>{};
  const v=globalThis.Support3D.create(c); const sc=JSON.parse(JSON.stringify(globalThis.Support3D.buildScene(cfg,an,pcs))); if(ov) sc.ov=ov; v.setScene(sc); if(view) v.setView(view);
  const b=c.toBuffer('image/jpeg',82); return `<img class="hp-img" alt="${name}" src="data:image/jpeg;base64,${b.toString('base64')}">`;
}
/* ภาพจากการ์ดจุดต่อ: เปลี่ยน id marker เป็นชุดเฉพาะของคู่มือ (ไม่ชนกับโปรแกรม) แล้วลบ id อื่น */
let hpN=0;
function connFig(html){ const M={}; return html.replace(/\b(cnA|cnH)(_\d+)?\b/g,(m,a,n)=>{ const key=n||'_0'; if(!M[key]) M[key]='hp'+(++hpN)+'x'; return a+M[key]; }).replace(/\s(id)="(?!cnA|cnH)[^"]*"/g,'').replace(/\sonclick="[^"]*"/g,'').replace(/\sdata-f="[^"]*"/g,'').replace(/<button/g,'<button tabindex="-1" disabled'); }
function kpis(){ const k=$('cmdKpis'); return k?shot(k):''; }

(async()=>{
  await sleep(400);
  const C=w.AppConsole; if(C){ C.setMode('auto'); C.setStepView('free'); }
  /* ---------- default screen figures ---------- */
  FIG.kpiDefault=kpis();
  /* ================= ตัวอย่างที่ 1: แผ่นฐานเสากันสาดบนตอม่อเดิม (Chemical Anchor) ================= */
  set('projName','อาคารโรงงาน A — ต่อเติมกันสาดหน้าโหลดสินค้า'); set('projElement','แผ่นฐานเสา C1 บนตอม่อเดิม (กริด B/3)');
  set('anchorType','Adhesive','change'); set('adhesiveProduct','Hilti HIT-RE 500 V3','change');
  set('anchorSize','M16','change'); if(w.applySizePreset) w.applySizePreset();
  set('steelGrade','ISO 898-1 Class 5.6','change');
  const fp=$('fcPreset'); if(fp){ fp.value='240'; fire(fp,'change'); } else set('fc',240);
  set('concreteCond','cracked','change'); set('ha',60); set('hef',12);
  // ETABS joint reactions (tonf) pasted from Display > Show Tables > Joint Reactions
  const et='Story\tJoint Label\tUnique Name\tOutput Case\tCase Type\tFX\tFY\tFZ\tMX\tMY\tMZ\n\t\t\t\t\ttonf\ttonf\ttonf\ttonf-m\ttonf-m\ttonf-m\n'+
    'Base\t12\t45\tU1\tCombination\t0.45\t0.20\t-1.80\t0\t0\t0\nBase\t12\t45\tU2\tCombination\t-0.30\t0.55\t-0.95\t0\t0\t0\nBase\t12\t45\tU3\tCombination\t0.80\t0.10\t-2.60\t0\t0\t0\nBase\t13\t46\tU1\tCombination\t0.20\t0.10\t-0.50\t0\t0\t0';
  EX.e1_etabs=et.replace(/\t/g,'  ');
  $('etText').value=et; set('etUnit','1000','change'); $('etJoint').value='12'; $('etRun').click(); await sleep(60);
  EX.e1_etmsg=$('etMsg').textContent.trim();
  const LCs=w.getLoadCases(); EX.e1_lcs=LCs.map(l=>`<tr><td>${l.name}</td><td>${f0(l.Nua)}</td><td>${f0(l.Vua)}</td><td>${({right:'→ +X',left:'← −X',up:'↑ +Y',down:'↓ −Y'})[l.shearDir]||l.shearDir}</td></tr>`).join('');
  // edges: pedestal 40×40, column/plate centered → 20 cm each side
  ['L','R','T','B'].forEach(s=>set('ly_d'+s,20)); await sleep(30);
  w.update(); await sleep(30);
  FIG.e1_edges=svgFig('lyMini',420);
  let G=gov(); EX.e1_before=`${G.r.inputs.sizeKey} × ${G.r.inputs.n} ดอก, hef ${f1(G.r.inputs.hef)} cm → DCR ${f3(G.g.dcr)} (${G.a.allOk?'ผ่าน':'ไม่ผ่าน'})`;
  FIG.e1_check0=shot($('lyCheck'));
  // auto design (unlock layout values, keep plate offset)
  if($('lyUnlock')) $('lyUnlock').click(); set('adNmin',4);
  const r1=w.AnchorLayout.autoDesign({}); await sleep(30); w.update(); await sleep(30);
  EX.e1_autoA_dcr=f3(gov().g.dcr);
  EX.e1_auto=r1&&!r1.fail?`${r1.size} × ${r1.n} ดอก (ผัง ${r1.nx}×${r1.ny}, sx = ${f1(r1.sx)} cm, sy = ${f1(r1.sy)} cm), hef = ${f1(r1.hef)} cm, ระยะขอบแผ่น e = ${f1(r1.pe)} cm`:'ไม่พบชุดค่าที่ผ่าน — ใช้ปุ่มนำไปใช้ตามข้อเสนอ';
  // (ข) ใช้ขนาดแผ่นฐานเสาจริง 25×25 cm: พิมพ์ sx = sy = 17 cm, e = 4 cm (พิมพ์แล้ว 🔒 อัตโนมัติ) แล้วให้โปรแกรมหาเฉพาะขนาด + hef
  { const AL=w.AnchorLayout; AL.setLock('nx',true); AL.setLock('ny',true); set('ly_nx',2); set('ly_ny',2); set('ly_sx',17); set('ly_sy',17); set('ly_pe',4); AL.setLock('size',false); AL.setLock('hef',false);
    const rb=AL.autoDesign({}); await sleep(30); w.update(); await sleep(30);
    EX.e1_autoB=rb&&!rb.fail?`${rb.size} × ${rb.n} ดอก, hef = ${f1(rb.hef)} cm (sx = sy = 17 cm, แผ่น 25 × 25 cm)`:'ไม่พบชุดค่าที่ผ่าน'; }
  G=gov(); const I=G.r.inputs;
  EX.e1_size=I.sizeKey; EX.e1_n=I.n; EX.e1_hef=f1(I.hef); EX.e1_dcr=f3(G.g.dcr); EX.e1_ok=G.a.allOk?'✅ ผ่านทุก Load Case':'❌ ไม่ผ่าน'; EX.e1_lc=G.g.lc.name;
  EX.e1_phiNn=f0(G.r.phiNn); EX.e1_phiVn=f0(G.r.phiVn); EX.e1_Nua=f0(I.Nua); EX.e1_Vua=f0(I.Vua); EX.e1_tmode=modeOf(G.r,1); EX.e1_vmode=modeOf(G.r,0); EX.e1_rN=f3(G.r.ratioN); EX.e1_rV=f3(G.r.ratioV); EX.e1_rS=f3(G.r.ratioSum);
  EX.e1_panel=`${f1(I.panelW)} × ${f1(I.panelH)} × ${f1(I.ha)} cm`;
  w.AnchorLayout.setReport(true); FIG.e1_check=shot($('lyCheck')); w.AnchorLayout.setReport(false);
  if(w.setView){ w.setView('plan'); } FIG.e1_plan=svgFig('diagram',640);
  if(w.setView){ w.setView('sectionX'); FIG.e1_secX=svgFig('diagram',640); w.setView('plan'); }
  FIG.e1_3d=png3d(G.r,'ภาพ 3D ตัวอย่างที่ 1');
  FIG.e1_inter=svgFig('interactionChart',560);
  FIG.e1_verdict=shot($('verdictBanner'));
  FIG.e1_kpi=kpis();
  FIG.e1_modes=shot($('modeBars'));
  /* ---------- ตัวอย่างเครื่องมือ: ข้อเสนอแก้ไข (ขอบใกล้) ---------- */
  set('ly_dL',8); await sleep(30); w.update(); await sleep(30);
  FIG.fix_near=shot($('lyCheck'));
  /* v2.4.1 รายงานย่อ/เต็ม: ค่าจริงจากกรณีขอบซ้าย 8 cm */
  { const lb=$('lyCheck'); EX.rep_fail=lb.dataset.fail; EX.rep_pass=lb.dataset.pass; EX.rep_total=lb.dataset.total;
    EX.rep_btn=(lb.querySelector('.ly-rep')||{}).textContent||'';
    w.AnchorLayout.setReport(true); FIG.rep_full=shot(lb); EX.rep_btn_on=(lb.querySelector('.ly-rep')||{}).textContent||''; w.AnchorLayout.setReport(false); }
  const fx=w.AnchorLayout.fixes(); EX.fix_list=fx.map(f=>'<li>'+String(f.text).replace(/<(?!\/?(sub|b)>)[^>]+>/g,'')+'</li>').join('');
  set('ly_dL',20); await sleep(30);
  /* ================= ตัวอย่างที่ 2: ขาแขวนรางเคเบิล T3 ยึดผนัง → ส่งตรวจ Anchor ================= */
  w.showAppTab('support'); await sleep(200);
  /* v2.9.8: ตัวอย่าง 2–3 เขียนไว้ด้วย AISC 360-22 LRFD + ASCE 7 (ค่าเริ่มต้นใหม่คือ ASD 89 — ดูหัวข้อ 9ค.) */
  { const sm=$('sp_method'), sa=$('sp_aset'); if(sm&&sa){ sm.value='LRFD'; sa.value='ACI'; fire(sm,'change'); await sleep(200); } }
  FIG.sp_tpls=shot($('spTpls'));
  d.querySelector('.sp-tpl[data-tpl="T3"]').click(); await sleep(150);
  set('sp_p_L1',45); set('sp_p_L2',25); set('sp_p_H',45);
  const ld=[...d.querySelectorAll('.sp-ld')]; ld.forEach(i=>{ if(i.dataset.c==='D') i.value='180'; if(i.dataset.c==='L') i.value='120'; if(i.dataset.c==='H') i.value='0'; fire(i,'input'); });
  const sfc=$('sp_fcp'); if(sfc){ sfc.value='240'; fire(sfc,'change'); } set('sp_ha',20); set('sp_cedge',15);
  d.querySelector('.sp-mode[data-mode="design"]').click(); await sleep(400);
  const L=w.SupportUI._st.last; const mx=a=>a.length?Math.max(...a):0;
  EX.e2_secs=L.mcs.map(x=>`${x.m.id} = ${x.m.sec.name} (${f3(x.chk.ratio)})`).join(', ');
  EX.e2_plate=L.pcs.map(p=>`${p.label}: ${p.pl.B}×${p.pl.N}×${(p.pl.tp*10).toFixed(0)} มม. (${f3(Math.max(p.w.pc.ratio,p.w.wc.ratio))})`).join(' ; ');
  EX.e2_defl=f3(mx(L.dfs.map(x=>x.val/x.lim))); EX.e2_joint=L.jcs.length?f3(L.jcs[0].chk.ratio):'-';
  EX.e2_verdict=$('spVerdict').textContent.trim();
  EX.e2_T=f0(L.pcs[0].w.Tanc); EX.e2_V=f0(L.pcs[0].w.Vanc); EX.e2_n=2*L.pcs[0].pl.nPerRow;
  EX.e2_react=(()=>{ const r=L.an.res.U2.reactions; return Object.entries(r).map(([k,R])=>`${k}: R<sub>x</sub> = ${f0(R.Rx)} kg, R<sub>y</sub> = ${f0(R.Ry)} kg, M = ${(R.Mz/100).toFixed(1)} kg-m`).join(' ; '); })();
  FIG.e2_model=svgFig('spSvg',640);
  const dg=k=>{ const b=d.querySelector(`.sp-dg[data-dg="${k}"]`); if(b){ b.click(); return svgFig('spSvg',640); } return ''; };
  FIG.e2_V=dg('V'); FIG.e2_N=dg('N'); dg('M');
  FIG.e2_summary=shot($('spSummary'));
  FIG.e2_kpi=kpis();
  /* ---------- v2.2: การ์ด 3. จุดต่อ (Auto ค่ามาตรฐาน · 🔒 · สัญลักษณ์) ---------- */
  const v_=id=>($(id)||{}).value;
  EX.e2_autoA=`B = ${v_('sp_pB')} · N = ${v_('sp_pN')} · t<sub>p</sub> = ${v_('sp_ptp')} cm · ed = ${v_('sp_ped')} · ed2 = ${v_('sp_ped2')} cm · Anchor ${v_('sp_pn')} ดอก/แถว`;
  EX.e2_autoW=`w = ${v_('sp_w')} cm · Bolt ${v_('sp_bd')} × ${v_('sp_bn')} ตัว`;
  { const fg=$('spConnFigs'); FIG.sp_conn=fg?`<div class="hp-shot" inert>${connFig(fg.outerHTML)}</div>`:''; }
  try{ const SC=w.SupportConn; FIG.sp_plate=SC?`<div class="hp-shot" inert>${connFig(SC.plateSVG(SC.part('A'),true))}</div>`:''; FIG.sp_joint=SC&&SC.part('B')?`<div class="hp-shot" inert>${connFig(SC.jointSVG(SC.part('B'),true))}</div>`:''; }catch(e){ FIG.sp_plate=FIG.sp_plate||''; FIG.sp_joint=''; }
  FIG.sp_3d=png3s(L.cfg,L.an,L.pcs,'ภาพ 3D Support ตัวอย่างที่ 2');
  // send to anchor
  w.SupportUI.sendToAnchor(0); await sleep(250);
  ['R','T','B'].forEach(s=>set('ly_d'+s,'')); set('ly_dL',15); await sleep(30); w.update(); await sleep(30);
  let G2=gov(); EX.e2_anc0=`${G2.r.inputs.sizeKey} × ${G2.r.inputs.n} ดอก, hef ${f1(G2.r.inputs.hef)} cm → DCR ${f3(G2.g.dcr)} ${G2.a.allOk?'✅':'❌'}`;
  FIG.e2_check0=shot($('lyCheck'));
  // ระยะ Anchor ถูกกำหนดโดยแผ่นเหล็กจาก Support → ล็อก nx ny sx sy และระยะขอบแผ่น ให้โปรแกรมหาเฉพาะขนาด + hef
  const AL=w.AnchorLayout; ['nx','ny','sx','sy','pe'].forEach(k=>AL.setLock(k,true)); ['size','hef'].forEach(k=>AL.setLock(k,false));
  EX.e2_locked=['nx','ny','sx','sy','pe'].map(k=>k+' = '+($('ly_'+k)||{}).value).join(', ');
  const r2=AL.autoDesign({}); await sleep(30); w.update(); await sleep(30);
  G2=gov(); EX.e2_anc=r2&&!r2.fail?`${r2.size} × ${r2.n} ดอก (${r2.nx}×${r2.ny}, sx ${f1(r2.sx)} · sy ${f1(r2.sy)} cm), hef ${f1(r2.hef)} cm → DCR ${f3(G2.g.dcr)} ${G2.a.allOk?'✅ ผ่าน':'❌'}`:'ไม่พบชุดค่าที่ผ่าน';
  FIG.e2_plan=svgFig('diagram',600); FIG.e2_3d=png3d(G2.r,'ภาพ 3D ตัวอย่างที่ 2');
  /* v2.4: ภาพ 3D มองตรงผัง 2D (หน้าคอนกรีตตั้ง) + ค่าที่ต้องตรงกันทั้งสองภาพ */
  FIG.e2_3dplan=png3d(G2.r,'ภาพ 3D มุมตรงผัง 2D ตัวอย่างที่ 2','plan');
  { const g=G2.r.geom, I2=G2.r.inputs, DV={down:'↓ ลงล่าง (−Y)',up:'↑ ขึ้นบน (+Y)',left:'← ซ้าย (−X)',right:'→ ขวา (+X)'};
    EX.e2_edges=`ca1L = ${f1(g.ca1L)} · ca1R = ${f1(g.ca1R)} · ca2T = ${f1(g.ca2T)} · ca2B = ${f1(g.ca2B)} · ha = ${f1(I2.ha)} cm`;
    EX.e2_force=`N<sub>ua</sub> = ${f0(I2.Nua)} kg ⊙ (ตั้งฉากหน้าคอนกรีต) · V<sub>ua</sub> = ${f0(I2.Vua)} kg ${DV[I2.shearDir]||I2.shearDir}`;
    EX.e2_member=w.Anchor3D&&w.ANCHOR3D_MEMBER?w.Anchor3D.memberLabel(w.ANCHOR3D_MEMBER):'-';
    EX.e2_mount=w.ANCHOR3D_MOUNT==='floor'?'⬛ นอน (พื้น/ฐาน)':'🧱 ตั้ง (ผนัง/เสา)'; }
  w.AnchorLayout.setReport(true); FIG.e2_check=shot($('lyCheck')); w.AnchorLayout.setReport(false);
  /* ---------- v2.2: แกนหลัก/แกนรอง (ตัวอย่างที่ 2 ชิ้นแขน) ---------- */
  try{ w.showAppTab('support'); await sleep(150);
    const sel=[...d.querySelectorAll('.sp-ax')].find(e=>{ const wr=$('sp_axw_'+e.dataset.g); return wr&&wr.style.display!=='none'; });
    if(sel){ d.querySelector('.sp-mode[data-mode="check"]').click(); await sleep(250);
      const pick=id=>{ const M=w.SupportUI._st.last.mcs, m=id?M.find(x=>x.m.id===id):M.find(x=>x.m.sec.axis==='minor'); return m?{id:m.m.id,sec:m.m.sec.name,r:m.chk.ratio}:null; };
      sel.value='minor'; fire(sel,'change'); await sleep(300); const a1=pick();
      sel.value='major'; fire(sel,'change'); await sleep(300); const a0=a1&&pick(a1.id);
      EX.e2_ax=a1&&a0?`ชิ้น ${a1.id} ${a0.sec}: แกนหลัก DCR ${f3(a0.r)} → แกนรอง ${f3(a1.r)}`:'-'; }
  }catch(e){ EX.e2_ax='-'; }
  /* ---------- v2.5 ตัวอย่างที่ 3: Load Combination กฎกระทรวง 2566 + แรงบน Member (ลมยกรางเคเบิลภายนอกอาคาร) ---------- */
  try{ w.showAppTab('support'); await sleep(150);
    const SL=w.SupportLoads, UI=w.SupportUI; SL._reset();
    d.querySelector('.sp-mode[data-mode="design"]').click(); await sleep(350);
    const card=$('spLoadDefs'), tabL=k=>card.querySelector(`[data-ltab="${k}"]`).click();
    tabL('combo'); $('ld_set').value='TH2566'; fire($('ld_set'),'change'); card.querySelector('[data-lact="setrep"]').click(); await sleep(400);
    EX.e3_c0=UI._st.last.cfg.combos.map(c=>c.name).join(' · ');
    const S0=JSON.parse(JSON.stringify(SL._state()));
    S0.ml={T3:[{member:'AB',case:'W',type:'U',dir:'GY',val:40,a:0,b:'',rel:true},{member:'BC',case:'W',type:'U',dir:'GY',val:40,a:0,b:'',rel:true},{member:'AB',case:'D',type:'P',dir:'G',val:40,a:0.5,b:'',rel:true}]};
    SL._set(S0); UI.compute(); await sleep(400);
    const L3=UI._st.last; tabL('combo'); await sleep(30);
    FIG.e3_combo=shot(card);
    EX.e3_n=L3.cfg.combos.length; EX.e3_list=L3.cfg.combos.map(c=>c.name).join(' · ');
    tabL('mload'); await sleep(30); FIG.e3_mload=shot(card);
    SL.openPop('AB'); await sleep(30); FIG.e3_pop=shot($('ldPop').firstElementChild); SL.closePop();
    tabL('case'); await sleep(30); FIG.e3_case=shot(card); tabL('combo');
    const gb=d.querySelector('.sp-dg[data-dg="G"]'); if(gb) gb.click(); await sleep(60); FIG.e3_model=svgFig('spSvg',640);
    const sel=$('sp_combo'); const tw=L3.cfg.combos.find(c=>c.id==='T3'); if(tw){ sel.value='T3'; fire(sel,'change'); await sleep(60); }
    const mb=d.querySelector('.sp-dg[data-dg="M"]'); if(mb) mb.click(); await sleep(60); FIG.e3_M=svgFig('spSvg',640);
    sel.value=L3.cfg.combos[0].id; fire(sel,'change'); await sleep(30);
    EX.e3_secs=L3.mcs.map(x=>`${x.m.id} = ${x.m.sec.name} · DCR ${f3(x.chk.ratio)} (${x.chk.combo})`).join(' ; ');
    const pA=L3.pcs[0]; EX.e3_plate=`${pA.label}: ${pA.pl.B}×${pA.pl.N}×${(pA.pl.tp*10).toFixed(0)} มม. · ชุดวิกฤต ${pA.w.combo.name} · T<sub>u</sub> = ${f0(pA.w.Tanc)} kg/ดอก, V<sub>u</sub> = ${f0(pA.w.Vanc)} kg/ดอก`;
    const df=L3.dfs.reduce((a,x)=>!a||x.val/x.lim>a.val/a.lim?x:a,null); EX.e3_defl=df?`${f3(df.val/df.lim)} (${df.combo})`:'-';
    const RA=Object.keys(L3.an.res.T1.reactions)[0], sumRy=c=>Object.values(L3.an.res[c].reactions).reduce((s,R)=>s+R.Ry,0);
    const Lab=w.SupportEngine.memberLen(L3.an.model,'AB'), Lbc=w.SupportEngine.memberLen(L3.an.model,'BC');
    EX.e3_W=f1(40*(Lab+Lbc)/100); EX.e3_Lab=f1(Lab); EX.e3_Lbc=f1(Lbc);
    EX.e3_dRy=f1(sumRy('T3')-sumRy('T3−')); EX.e3_dRyHand=f1(-2*1.6*40*(Lab+Lbc)/100);
    EX.e3_T1=`ΣR<sub>y</sub>(T1) = ${f1(sumRy('T1'))} kg · ΣR<sub>y</sub>(T3: 0.9D+1.6W) = ${f1(sumRy('T3'))} kg · ΣR<sub>y</sub>(T3−: 0.9D−1.6W) = ${f1(sumRy('T3−'))} kg`;
    EX.e3_verdict=$('spVerdict').textContent.trim();
    SL._reset(); UI.compute(); await sleep(300);
  }catch(e){ console.log('e3 error',e&&e.stack); }
  /* ---------- v2.5.1 หน้าแสดงเดียว + คลิกเลือก + หน้าแก้ไขเต็มจอ (ค่าจริงจากตัวอย่างที่ 2: T3 จุด A) ---------- */
  try{ const AE=w.AnchorEditor, AL=w.AnchorLayout, SE=w.SupportEditor;
    w.showAppTab('anchor'); await sleep(150); w.update(); await sleep(80);
    FIG.ed_bar=shot(d.querySelector('#dualCard .dual-bar')); FIG.ed_tools=shot($('dualTools'));
    AE.select('bolt:0'); await sleep(30); FIG.ed_sel=svgFig('dualPlan',520,true); AE.select(null);
    AL.setDualMode('secX'); await sleep(80); FIG.ed_secX=svgFig('dualPlan',520); AL.setDualMode('both'); await sleep(60);
    const G0=gov(), I0=G0.r.inputs, b0=G0.r.geom.bolts[0], st=G0.r.tensionModes.find(m=>!m.na&&m.val>0);
    EX.ed_case=`${I0.sizeKey} × ${I0.n} ดอก · h<sub>ef</sub> ${f1(I0.hef)} cm · คอนกรีต ${f1(I0.panelW)} × ${f1(I0.panelH)} × ${f1(I0.ha)} cm`;
    EX.ed_b1=`Anchor #1 (X, Y) = (${f1(b0.x)}, ${f1(b0.y)}) cm`;
    EX.ed_dcr0=f3(G0.g.dcr); EX.ed_lc0=G0.g.lc.name;
    EX.ed_steel=st?`${st.label}: N<sub>ua</sub> / φN = ${f0(I0.Nua)} / ${f0(st.val)} = ${f3(I0.Nua/st.val)}`:'-';
    EX.ed_int=`N ${f3(G0.r.ratioN)} + V ${f3(G0.r.ratioV)} → DCR ${f3(G0.g.dcr)}`;
    AE.open('bolt:0'); await sleep(120);
    FIG.ed_head=shot($('aeFull').querySelector('.ae-head')); FIG.ed_ratio=shot($('aeRatio'));
    FIG.ed_props=shot($('aeProps'));
    // แก้ตำแหน่ง Bolt ใน popup: ย้าย Anchor #1 เข้าใกล้ขอบซ้ายเหลือ 3 cm → ไม่ผ่าน → ปิด → ถามก่อน → ปรับอัตโนมัติแล้วปิด
    const r1=d.querySelector('#coordTable tbody tr'), bx=r1.querySelector('.bx'), xNew=-I0.panelW/2+3;
    bx.value=String(xNew); fire(bx,'input'); fire(bx,'change'); await sleep(150);
    const G1=gov(), nBad=+(($('lyCheck')||{dataset:{}}).dataset.fail||0);
    EX.ed_move=`X ของ Anchor #1: ${f1(b0.x)} → ${f1(xNew)} cm (ห่างขอบซ้าย 3.0 cm)`;
    EX.ed_fail=`DCR ${f3(G1.g.dcr)} (${G1.g.lc.name}) ${G1.a.allOk?'':'❌'} · ระยะ/ผังไม่ผ่าน ${nBad} ข้อ`;
    FIG.ed_failratio=shot($('aeRatio'));
    AE.close(false); await sleep(30); FIG.ed_close=shot($('aeCloseBar')); EX.ed_closemsg=$('aeCloseMsg').textContent.trim();
    $('aeFull').querySelector('[data-ae="autoclose"]').click(); await sleep(200);
    const G2=gov(), I2=G2.r.inputs; EX.ed_auto=`${I2.sizeKey} × ${I2.n} ดอก · h<sub>ef</sub> ${f1(I2.hef)} cm → DCR ${f3(G2.g.dcr)} (${G2.g.lc.name}) ${G2.a.allOk?'✅ ผ่านทุก Load Case':'❌'}`;
    EX.ed_b1a=`Anchor #1 กลับไปที่ (${f1(G2.r.geom.bolts[0].x)}, ${f1(G2.r.geom.bolts[0].y)}) cm`;
    EX.ed_closed=$('aeFull').classList.contains('open')?'ยังเปิดอยู่':'ปิดแล้ว ค่ากลับไปที่หน้าหลัก';
    /* Support: คลิก Member = เลือก · ดับเบิลคลิก = หน้าแก้ไข */
    if(SE){ w.showAppTab('support'); await sleep(150); const L=w.SupportUI._st.last, m0=L.mcs[0];
      SE.select('mem:'+m0.m.id); await sleep(40); FIG.ed_spsel=svgFig('spSvg',640,true);
      SE.open('mem:'+m0.m.id); await sleep(120); FIG.ed_spprops=shot($('seProps')); FIG.ed_spratio=shot($('seRatio'));
      EX.ed_sp_mem=`Member ${m0.m.id} = ${m0.m.sec.name} · DCR ${f3(m0.chk.ratio)} (${m0.chk.combo})`;
      const pA=L.pcs[0]; EX.ed_sp_plate=pA?`แผ่นยึด ${pA.label}: ${pA.pl.B}×${pA.pl.N}×${(pA.pl.tp*10).toFixed(0)} มม.`:'-';
      SE.close(true); SE.select(null); await sleep(60); w.showAppTab('anchor'); await sleep(60); }
  }catch(e){ console.log('v2.5.1 fig error',e&&e.stack); }
  /* ---------- v2.5.2 จัดหน้า Support: แท็บรูปแบบ · แท็บข้อมูลออกแบบ · ผลตรวจย่อ/ละเอียด ---------- */
  try{ const SL=w.SupportLayout, SE2=w.SupportEditor, U=w.SupportUI;
    if(SL&&SE2&&U){ w.showAppTab('support'); await sleep(150); SL.setOpen(true); SL.setTab('p1'); SL.setView('brief'); await sleep(40);
      const tp=$('spTpls'), L0=U._st.last;
      FIG.sl_strip=shot(tp.parentElement); FIG.sl_inhead=shot($('spInTabs').querySelector('.sp-inhead'));
      EX.sl_tpls=[...tp.querySelectorAll('.sp-tpl')].map(b=>b.dataset.tpl).join(' · '); EX.sl_tpl=L0.cfg.tpl+' ('+(U._st.mode==='design'?'โหมดออกแบบ':'โหมดตรวจสอบ')+')';
      let st=SE2.state(); const mx=st.rows.reduce((a,x)=>x.v>a.v?x:a,st.rows[0]);
      EX.sl_rows=st.rows.length; EX.sl_max=`${mx.t} Ratio ${f3(mx.v)} (${mx.c})`;
      FIG.sl_brief=shot($('spResCard'));
      SL.setTab('p2'); await sleep(20); FIG.sl_tab2=shot($('spInTabs').querySelector('.sp-inhead')); SL.setTab('p1');
      // ตัวอย่างไม่ผ่าน: โหมดตรวจสอบ + น้ำหนักจร P1 = 6,000 kg
      d.querySelector('#supportApp .sp-mode[data-mode="check"]').click(); await sleep(150);
      const Ld=d.querySelector('.sp-ld[data-c="L"]'), v0=Ld.value; Ld.value='6000'; fire(Ld,'input'); fire(Ld,'change'); await sleep(120); U.compute(); await sleep(200);
      st=SE2.state(); EX.sl_load=`น้ำหนักจร L ที่จุดรับแรงแรก: ${f0(+v0)} → 6,000 kg (โหมดตรวจสอบ คงหน้าตัดเดิม)`;
      EX.sl_ng=st.bad.length?`❌ ไม่ผ่าน ${st.bad.length} รายการ: `+st.bad.map(x=>`${x.t} = ${f3(x.v)}`).join(' · '):'ผ่าน';
      FIG.sl_ng=shot($('spResBrief'));
      d.querySelector('#spResBrief [data-sb-auto]')&&d.querySelector('#spResBrief [data-sb-auto]').click(); await sleep(400);
      const st2=SE2.state(), L2=U._st.last, mx2=st2.rows.reduce((a,x)=>x.v>a.v?x:a,st2.rows[0]);
      EX.sl_auto=`${st2.ok?'✅ ผ่านทุกรายการ':'❌ ยังไม่ผ่าน '+st2.bad.length+' รายการ'} · ${L2.mcs.map(m=>'Member '+m.m.id+' = '+m.m.sec.name).join(' · ')} · Ratio สูงสุด ${f3(mx2.v)} (${mx2.t})`;
      FIG.sl_auto=shot($('spResBrief'));
      Ld.value=v0; fire(Ld,'input'); fire(Ld,'change'); await sleep(80); d.querySelector('#supportApp .sp-mode[data-mode="design"]').click(); await sleep(250);
      SL.setView('full'); await sleep(30); FIG.sl_react=shot($('spReact')); SL.setView('brief');
      w.showAppTab('anchor'); await sleep(60); }
  }catch(e){ console.log('v2.5.2 fig error',e&&e.stack); }
  /* ---------- v2.5.3 φ ตาม Table 17.5.3 + ตารางฝังในรูป ---------- */
  try{ const T=w.AnchorResTable; if(T){ w.showAppTab('anchor'); await sleep(60);
      const ids=['anchorType','anchorSize','steelGrade','steelDuct','anchorCat','fc','hef','panelW','panelH','ha','concreteCond','abrgInput'], keep={}; ids.forEach(i=>{ if($(i)) keep[i]=$(i).value; });
      const bx=[...d.querySelectorAll('.bx')].map(e=>e.value), by=[...d.querySelectorAll('.by')].map(e=>e.value);
      const setv=(i,v,ch)=>{ $(i).value=v; if(ch) fire($(i),'change'); };
      // ตัวอย่างจริง: Cast-in M20 F1554 Gr.36 ฝังในตอม่อ 40×40 cm (f′c 240 ksc, hef 15 cm, ha 30 cm) แรงจาก LC ในโปรแกรม
      setv('anchorType','Castin'); setv('anchorSize','M20',1); setv('steelGrade','ASTM F1554 Gr.36',1); setv('steelDuct','auto'); setv('fc',240); setv('hef',15); setv('panelW',40); setv('panelH',40); setv('ha',30); setv('concreteCond','cracked');
      const B=[[-7.5,-7.5],[7.5,-7.5],[-7.5,7.5],[7.5,7.5]]; d.querySelectorAll('.bx').forEach((e,i)=>{ e.value=i<4?B[i][0]:''; d.querySelectorAll('.by')[i].value=i<4?B[i][1]:''; });
      w.update(); await sleep(60);
      const A=w.calculateAll(), G=A.list[A.governIdx].res, S=G.steps;
      EX.p3_case='Cast-in M20 · F1554 Gr.36 · 4 ดอก @15 cm · ตอม่อ 40×40 cm · f′c 240 ksc · hef 15 cm · ha 30 cm · คอนกรีตแตกร้าว';
      EX.p3_phi=`เหล็กเหนียว φ ดึง ${S.phi.steelT.toFixed(2)} / เฉือน ${S.phi.steelV.toFixed(2)} · Breakout ดึง ${S.phi.breakoutT.toFixed(2)} · Pullout ${S.phi.pullout.toFixed(2)}`;
      EX.p3_steel=`φNsa (4 ดอก) = ${S.phi.steelT.toFixed(2)} × ${f0(S.steel.Nsa)} × 4 = ${f0(S.steel.phiNsaGrp)} kg (เดิม φ 0.65 = ${f0(0.65*S.steel.Nsa*4)} kg)`;
      EX.p3_break=`φNcbg = ${S.phi.breakoutT.toFixed(2)} × ${f0(S.breakoutT.Ncbg)} = ${f0(S.breakoutT.phiNcbg)} kg (เดิม φ 0.65 = ${f0(0.65*S.breakoutT.Ncbg)} kg) · h′ef = ${f1(S.breakoutT.hefUsed)} cm เพราะใกล้ขอบ ${S.breakoutT.nearEdgeCount} ด้าน`;
      EX.p3_pull=`A_brg M20 = 0.866×3.2² − π×2.0²/4 = ${G.inputs.Abrg} cm² → φNpn = 0.70 × 8 × ${G.inputs.Abrg} × 240 × 4 = ${f0(S.pullout.phiNpn)} kg`;
      EX.p3_dcr=`กรณีวิกฤต ${A.list[A.governIdx].lc.name}: φNn ${f0(G.phiNn)} · φVn ${f0(G.phiVn)} · DCR ${f3(A.list[A.governIdx].dcr)} → ${A.allOk?'ผ่าน':'ไม่ผ่าน'}`;
      FIG.p3_phi=shot($('phiFields'))+shot($('phiHint'));
      T.setOn(true); T.setRows(T.GROUPS.map(g=>g[0])); await sleep(30);
      FIG.p3_plan=svgFig('dualPlan',560);
      EX.p3_rows=d.querySelectorAll('#dualPlan .dt-row').length;
      const mb=d.querySelector('#dtMenu [data-dt="menu"]'); if(mb){ mb.click(); await sleep(20); FIG.p3_menu=shot($('dtMenu')); mb.click(); }
      ids.forEach(i=>{ if(keep[i]!=null) $(i).value=keep[i]; }); d.querySelectorAll('.bx').forEach((e,i)=>{ e.value=bx[i]; d.querySelectorAll('.by')[i].value=by[i]; });
      w.update(); await sleep(40); }
  }catch(e){ console.log('v2.5.3 fig error',e&&e.stack); }
  /* ---------- v2.5.4 ชุดทางเลือก Auto ±2 + แผ่นครอบ Bolt ---------- */
  try{ const AL=w.AnchorLayout; if(AL&&AL.designOptions){ w.showAppTab('anchor'); await sleep(60);
      const ids=['anchorType','anchorSize','steelGrade','fc','hef','panelW','panelH','ha','concreteCond','abrgInput','p3B','p3N','p3T'], keep={}; ids.forEach(i=>{ if($(i)) keep[i]=$(i).value; });
      const rowsB=[...d.querySelectorAll('#coordTable tbody tr')].map(tr=>[tr.querySelector('.bx').value,tr.querySelector('.by').value]);
      const lcs=[...d.querySelectorAll('#lcTable tbody tr')].map(tr=>[tr.querySelector('.lc-Nua').value,tr.querySelector('.lc-Vua').value]);
      const pc0=Object.assign({},w.ANCHOR_PLATE_C||{x:0,y:0}), mem0=w.ANCHOR3D_MEMBER, lk0=Object.assign({},AL.lock());
      const setB=pts=>{ const tb=d.querySelector('#coordTable tbody'); tb.innerHTML=''; pts.forEach(([x,y])=>tb.appendChild(w.boltRow(x,y))); w.renumberBolts(); };
      // ตัวอย่างจริง: แผ่นยึดผนัง T1 จุด A — Adhesive M12, คอนกรีต 100×95 ha 20 cm, N 3,893 / V 1,149 kg
      $('anchorType').value='Adhesive'; $('anchorSize').value='M12'; w.applySizePreset(); $('hef').value=11; $('fc').value=240; $('panelW').value=100; $('panelH').value=95; $('ha').value=20; $('concreteCond').value='cracked';
      [...d.querySelectorAll('#lcTable tbody tr')].forEach((tr,i)=>{ tr.querySelector('.lc-Nua').value=i?Math.round(3893*0.6):3893; tr.querySelector('.lc-Vua').value=i?Math.round(1149*1.2):1149; });
      w.ANCHOR_PLATE_C={x:0,y:0}; w.ANCHOR3D_MEMBER=null; setB([[-16.5,-4],[16.5,-4],[-16.5,29],[16.5,29]]); $('p3B').value=38; $('p3N').value=38; $('p3T').value=2; w.update(); await sleep(40);
      EX.p4_e0=f1(AL.plateEdgeNow()); FIG.p4_fail=shot($('lyCheck'));
      const fb=[...d.querySelectorAll('#lyCheck .ly-fix')].find(e=>/ครอบ/.test(e.textContent)); EX.p4_fixtxt=fb?fb.textContent.replace(/✔ นำไปใช้/,'').replace(/^💡\s*/,'').trim():'-';
      if(fb) fb.querySelector('.ly-apply').click(); await sleep(30);
      EX.p4_e1=f1(AL.plateEdgeNow()); EX.p4_pl1=`${$('p3B').value} × ${$('p3N').value} cm ศูนย์แผ่นย้ายไป (${w.ANCHOR_PLATE_C.x}, ${w.ANCHOR_PLATE_C.y}) cm`;
      Object.keys(lk0).forEach(k=>AL.setLock(k,false)); AL.setLock('ox',true); AL.setLock('oy',true);
      const S=AL.designOptions(); await sleep(30);
      if(S&&S.list.length){ const A=S.list.find(o=>o.auto)||S.list[0];
        EX.p4_case='Adhesive M12 เดิม 4 ดอก · คอนกรีต 100×95 cm h<sub>a</sub> 20 cm f′c 240 ksc แตกร้าว · N<sub>ua</sub> 3,893 kg · V<sub>ua</sub> 1,149 kg';
        EX.p4_n=S.list.length; EX.p4_evals=S.r.evals;
        EX.p4_auto=`${A.pat} = ${A.n} × ${A.size} h<sub>ef</sub> ${f1(A.hef)} cm · แผ่น ${f1(A.B)}×${f1(A.N)}×${A.t} cm · DCR ${f3(A.dcr)} (${A.modeN})`;
        EX.p4_list=S.list.map(o=>`${o.auto?'⭐ ':''}${o.pat} ${o.n}×${o.size} h<sub>ef</sub> ${f1(o.hef)} DCR ${f3(o.dcr)} เหล็กรวม ${o.boq.total.toFixed(1)} kg`).join(' · ');
        EX.p4_t=`t ที่ต้องการ ${A.tReq.toFixed(2)} cm — ${A.tTxt.replace(/<[^>]+>/g,'')}`;
        EX.p4_boq=`${A.n} × ${A.size} ยาว ≈ ${f1(A.boq.Lr)} cm · รูเจาะ Ø ${f1(A.boq.d0*10)} มม. ลึก ${f1(A.boq.depth)} cm · กาว ≈ ${Math.ceil(A.boq.glue)} ml · แผ่น ${A.boq.wPl.toFixed(2)} kg`;
        $('lyOpts').querySelector('.opt-card:not(.auto)')&&$('lyOpts').querySelector('.opt-card:not(.auto)').click();
        FIG.p4_cards=shot($('lyOpts'));
        const alt=S.list.find(o=>!o.auto); if(alt){ EX.p4_alt=`${alt.pat} ${alt.n}×${alt.size} h<sub>ef</sub> ${f1(alt.hef)}`; } }
      // คืนค่า
      w.AnchorLayout.options&&($('lyOpts').querySelector('[data-opt="close"]')||{click(){}}).click();
      ids.forEach(i=>{ if(keep[i]!=null) $(i).value=keep[i]; }); setB(rowsB.map(r=>[+r[0],+r[1]]));
      [...d.querySelectorAll('#lcTable tbody tr')].forEach((tr,i)=>{ if(lcs[i]){ tr.querySelector('.lc-Nua').value=lcs[i][0]; tr.querySelector('.lc-Vua').value=lcs[i][1]; } });
      w.ANCHOR_PLATE_C=pc0; w.ANCHOR3D_MEMBER=mem0; Object.keys(lk0).forEach(k=>AL.setLock(k,lk0[k])); w.update(); await sleep(40); }
  }catch(e){ console.log('v2.5.4 fig error',e&&e.stack); }
  /* ---------- v2.5.5 popup จุดต่อ Bolt 2 ขั้น + 🔄 อัปเดต/ตรวจสอบ ---------- */
  try{ const SJ=w.SupportJoint, U=w.SupportUI, SEn=w.SupportEngine, SEd=w.SupportEditor; if(SJ&&U&&SEn.jointGeoCheck){
      w.showAppTab('support'); await sleep(150); const tpl0=U._st.tpl;
      d.querySelector('.sp-tpl[data-tpl="T1"]').click(); await sleep(250);
      let L=U._st.last; const j=L.an.model.joints[0], jc0=L.jcs[0].chk;
      EX.j_case=`T1 แขนยื่นยึดผนัง + Tie ด้านบน · ${L.mcs.map(m=>'Member '+m.m.id+' = '+m.m.sec.name).join(' · ')} · จุดต่อ Tie–แขน ที่ ${j.node} (${j.member}) · ค่าเดิม ${L.cfg.bolt.n}-${L.cfg.bolt.d} หนา ${(L.cfg.bolt.tp*10).toFixed(0)} มม. แบบอย่างง่าย Ratio ${f3(jc0.ratio)}`;
      // หน้าแก้ไข Support: ปุ่ม 🔄 อัปเดต/ตรวจสอบ แยกจาก ✔ ปิด
      if(SEd){ SEd.open('mem:'+j.member); await sleep(80); const f=$('seProps').querySelector('[data-mir="sp_btp"]');
        if(f){ f.value=f.options[f.options.length-1].value; f.dispatchEvent(new w.Event('change',{bubbles:true})); await sleep(150); }
        $('seFull').querySelector('[data-se="close"]').click(); await sleep(30);
        FIG.u_dirty=shot($('seFull').querySelector('.ae-head'))+shot($('seUpdBar'));
        $('seFull').querySelector('[data-se="upd"]').click(); await sleep(250);
        FIG.u_ok=shot($('seFull').querySelector('.ae-head')); EX.u_ok=$('seUpd').textContent;
        SEd.close(true); await sleep(40); delete U._st.lock.sp_btp; U.compute(); await sleep(150); }
      L=U._st.last;
      SJ.open(j.node); await sleep(60); const pop=$('sjPop');
      FIG.j_s1=shot(pop.querySelector('.sj-box'));
      pop.querySelector('.sj-card[data-pat="L1"]').click(); await sleep(40);
      let D=SJ.draft, ck=SJ.checkOf(); const db=SEn.BOLT_DIA[D.d], dh=SEn.holeDia(db), Fu=L.cfg.mat.Fu, t=D.tp, g=SEn.BOLT_GRADES[D.grade], Ab=Math.PI*db*db/4, phiV=0.75*g.Fnv*Ab;
      let Pu=0; U._ult(L.cfg).forEach(c=>{ const r=L.an.res[c.id].members[j.member]; Pu=Math.max(Pu,Math.abs(r.Nmax),Math.abs(r.Nmin)); });
      const lcE=D.e-dh/2, lcI=D.s-dh, per=lc=>Math.min(phiV,0.75*Math.min(1.2*lc*t*Fu,2.4*db*t*Fu)), sum=D.nl>1?2*per(Math.min(lcE,lcI))+(D.nl-2)*per(lcI):per(lcE);
      EX.j_l1=`${D.pts.length}-${D.d} (d = ${db} cm, d<sub>h</sub> = ${dh} cm) · s = 3d → ${D.s} cm · e = max(e<sub>min</sub> ${SEn.BOLT_EMIN[D.d]}, 1.5d) → ${D.e} cm · แผ่น ${D.B} × ${D.H} cm · หนา ${(t*10).toFixed(0)} มม.`;
      EX.j_j33=`2.67d/s = 2.67×${db}/${D.s} = <b>${f3(2.67*db/D.s)}</b>`;
      EX.j_j34=`e<sub>min</sub>/e = ${SEn.BOLT_EMIN[D.d]}/${D.e} = <b>${f3(SEn.BOLT_EMIN[D.d]/D.e)}</b>`;
      EX.j_j310=`P<sub>u</sub> (สูงสุดทุก Combination) = ${f0(Pu)} kg · φR<sub>nv</sub> = 0.75×${g.Fnv}×${Ab.toFixed(3)} = ${f0(phiV)} kg/ดอก · ดอกปลาย l<sub>c</sub> = e − d<sub>h</sub>/2 = ${D.e} − ${(dh/2).toFixed(2)} = ${lcE.toFixed(2)} cm → φR<sub>n</sub> = 0.75×min(1.2×${lcE.toFixed(2)}×${t}×${Fu}, 2.4×${db}×${t}×${Fu}) = ${f0(0.75*Math.min(1.2*lcE*t*Fu,2.4*db*t*Fu))} kg${D.nl>1?` · ดอกใน l<sub>c</sub> = s − d<sub>h</sub> = ${lcI.toFixed(2)} cm`:''} · ΣR = Σ min(φR<sub>nv</sub>, φR<sub>n,i</sub>) = ${f0(sum)} kg → ${f0(Pu)}/${f0(sum)} = <b>${f3(Pu/sum)}</b> (โปรแกรม ${f3(ck.items.find(x=>x.k==='b').ratio)})`;
      EX.j_l1r=`Ratio สูงสุด ${f3(ck.ratio)} ${ck.ok?'✅ ผ่าน':'❌ ไม่ผ่าน'} (${ck.items.map(x=>x.k).join(', ')})`;
      FIG.j_s2=shot(pop.querySelector('.sj-box'));
      const x0=pop.querySelector('[data-x="0"]'); x0.value=String(D.B/2); x0.dispatchEvent(new w.Event('input',{bubbles:true})); await sleep(30);
      ck=SJ.checkOf(); EX.j_bad=`ย้ายดอก 1 ไป X = ${D.B/2} cm (ขอบแผ่น) → รูปแบบเปลี่ยนเป็น “กำหนดพิกัดเอง” · ดอก 1 เป็นสีแดง · J3.4 Ratio ${f3(ck.items.find(x=>x.k==='e').ratio)} ❌`;
      FIG.j_bad=shot($('sjFig'))+shot($('sjChk').querySelector('.sj-ck'));
      pop.querySelector('.sj-foot [data-sj="auto"]').click(); await sleep(40);
      D=SJ.draft; ck=SJ.checkOf(); EX.j_auto=`${D.pts.length}-${D.d} หนา ${(D.tp*10).toFixed(0)} มม. แผ่น ${D.B} × ${D.H} cm → Ratio ${f3(ck.ratio)} ${ck.ok?'✅':'❌'}`;
      pop.querySelector('.sj-foot [data-sj="upd"]').click(); await sleep(150);
      EX.j_apply=`${$('sjUpd').textContent} · สรุปใต้ช่องจุดต่อ: ${$('sjSum').textContent}`;
      FIG.j_foot=shot(pop.querySelector('.sj-foot'));
      SJ.close(true); await sleep(20);
      // End Plate (T4 เสา + แขน)
      const tE=['T4','T5'].find(k=>d.querySelector(`.sp-tpl[data-tpl="${k}"]`));
      if(tE){ d.querySelector(`.sp-tpl[data-tpl="${tE}"]`).click(); await sleep(250); const L2=U._st.last, jE=L2.an.model.joints[0], m=L2.an.model.members.find(x=>x.id===jE.member);
        SJ.open(jE.node); await sleep(40); pop.querySelector('.sj-card[data-pat="X4"]').click(); await sleep(30);
        const E=SJ.draft, ce=SJ.checkOf(), y=E.pts[0][1], sd=SEn.secDims(m.sec);
        const st=ce.steps.find(s=>/โมเมนต์/.test(s.t)); EX.je_case=`${tE} · แขน ${m.sec.name} (d = ${sd.dd} cm) · Extended 4 ดอก ${E.d} p<sub>f</sub> = ${E.pf} cm → แถว Bolt ที่ y = ±(d/2 + p<sub>f</sub>) = ±${y} cm · แผ่น ${E.B} × ${E.H} cm`;
        EX.je_tb=st?st.h:''; EX.je_r=ce.items.map(x=>`${x.t.split(' — ')[0]} ${f3(x.ratio)}`).join(' · ');
        FIG.je_s2=shot($('sjFig'));
        SJ.close(true); }
      const ge=$('sp_bgeo'); if(ge) ge.value=''; ['sp_bd','sp_bn','sp_btp','sp_pf'].forEach(k=>delete U._st.lock[k]);
      const tb=d.querySelector(`.sp-tpl[data-tpl="${tpl0}"]`); if(tb) tb.click(); await sleep(200);
      w.showAppTab('anchor'); await sleep(60); }
  }catch(e){ console.log('v2.5.5 fig error',e&&e.stack); }
  /* ---------- v2.9 Ribbon · ข้อมูลโครงการ · แท็บป้อนค่า Anchor · ผลตรวจมีแท็บ · หน้าแก้ไข 3 ขั้น ---------- */
  try{ const RB=w.Ribbon, AD=w.AnchorDock, AR=w.AnchorResults, AE=w.AnchorEditor; if(RB&&AD&&AR&&$('rbBar')){
      w.showAppTab('anchor'); await sleep(120); const t0=RB.tab;
      RB.tab='file'; FIG.rb_file=shot($('rbBar')); RB.tab='input'; FIG.rb_input=shot($('rbBar')); RB.tab='view'; FIG.rb_view=shot($('rbBar')); RB.tab=t0;
      const pv0=$('projName').value, pe0=($('projElement')||{}).value, ev=(o,t)=>o.dispatchEvent(new w.Event(t,{bubbles:true}));
      RB.act('proj'); await sleep(40); const pv='ต่อเติมกันสาดหน้าอาคาร (ตัวอย่างที่ 1)'; $('projName').value=pv; ev($('projName'),'input'); if($('projElement')){ $('projElement').value='แผ่นฐานเสา C1 บนตอม่อเดิม'; ev($('projElement'),'input'); } w.update(); await sleep(40); FIG.rb_proj=shot(d.querySelector('#rbProj .rb-dlgbox'));
      EX.rb_proj=`กด 📋 ข้อมูลโครงการ ใน Ribbon ไฟล์ → หน้าต่างเปิด · พิมพ์ชื่องาน “${pv||'-'}” → กด ✔ ตกลง → หัวรายงานแสดง “${((($('reportTitleBlock')||{}).textContent||'').replace(/\s+/g,' ').trim().slice(0,90))}…”`;
      d.querySelector('#rbProj [data-rbx]').click(); $('projName').value=pv0; ev($('projName'),'input'); if($('projElement')){ $('projElement').value=pe0; ev($('projElement'),'input'); } await sleep(20);
      AD.open('a2'); await sleep(40); FIG.an_bar=shot($('anMdlBar')); FIG.an_a2=shot($('anInTabs'));
      const G0=gov(); EX.an_in=`แท็บย่อย 2. ผัง Anchor: ขนาด ${$('ly_size').value} · h<sub>ef</sub> ${$('ly_hef').value} cm · ${$('ly_nx').value}×${$('ly_ny').value} ดอก · ระยะ ${$('ly_sx').value}×${$('ly_sy').value} cm · ขอบคอนกรีต L/R/T/B = ${['dL','dR','dT','dB'].map(k=>$('ly_'+k).value?$('ly_'+k).value+' cm':'ไกล (ไม่มีขอบ)').join(' / ')} → DCR สูงสุด ${f3(G0.g.dcr)} (${G0.g.lc.name})`;
      AE.select('bolt:0'); await sleep(40); FIG.an_as=shot($('anAssign'));
      const bx=d.querySelector('#anAssign [data-abolt="0"][data-ax="x"]'), by=d.querySelector('#anAssign [data-abolt="0"][data-ax="y"]');
      EX.an_as=`คลิก Anchor #1 ในรูปผัง → แผงเด้งมาที่แท็บ 🎯 ชิ้นที่เลือก: X = ${bx?bx.value:'-'} cm · Y = ${by?by.value:'-'} cm (แก้ที่นี่ = แก้ตารางพิกัดจริง) · ขนาด/ h<sub>ef</sub> แสดงเป็นค่าอ่านอย่างเดียว พร้อมปุ่ม ✏️ ไปแก้ที่แท็บ 2`;
      AE.select('concrete'); await sleep(30); FIG.an_asc=shot($('anAssign')); AE.select(null); AD.close();
      AR.setTab('r1'); FIG.an_res=shot(d.querySelector('#anResCard .rt-bar'));
      EX.an_res=`การ์ด 📋 ผลการตรวจสอบ มี 4 แท็บ: ✅ สรุป (${(($('verdictBanner')||{}).textContent||'').replace(/\s+/g,' ').trim().slice(0,60)}…) · 📊 เปรียบเทียบโหมด · 🔀 ปฏิสัมพันธ์ T–V · 📑 รายการคำนวณ`;
      if(AE){ const sz0=$('anchorSize').value, hf0=$('hef').value; AE.select(null); AE.open(); await sleep(60); AE.showStep(1); await sleep(60);
        FIG.ae_st1=shot($('aeProps'));
        const cards=[...$('aeProps').querySelectorAll('[data-aeopt^="size|"]')].map(b=>b.dataset.aeopt.split('|')[1]+' '+((b.textContent.match(/DCR [\d.]+/)||[''])[0])+(b.classList.contains('ng')?' ❌':' ✅'));
        EX.ae_st1=`ขั้น ① ทางเลือก ±2 (คง h<sub>ef</sub> ${hf0} cm): ${cards.join(' · ')} — การ์ดที่ใช้อยู่ = ${sz0}`;
        AE.showStep(3); await sleep(30); FIG.ae_st3=shot(d.querySelector('#aeProps [data-aest-p="3"]'));
        AE.showStep(2); AE.close(true); $('anchorSize').value=sz0; $('hef').value=hf0; ev($('anchorSize'),'change'); w.update(); await sleep(60); }
      w.showAppTab('support'); await sleep(150); RB.tab='file'; FIG.rb_sp=shot($('rbBar'));
      const SL=w.SupportLayout; if(SL){ SL.setView('calc'); await sleep(30); FIG.sp_rescalc=shot(d.querySelector('#spResCard .viewbar')||$('spResCard').firstElementChild); SL.setView('brief'); }
      RB.tab=t0; w.showAppTab('anchor'); await sleep(60); }
  }catch(e){ console.log('v2.9 fig error',e&&e.stack); }
  /* ---------- v2.9.1 ส่งค่ากลับ Anchor → Support · ซิงก์แรง · ชุดคำสั่งหน้าแก้ไข ---------- */
  try{ const AS=w.AnchorSync, SS=w.SupportSend, U=w.SupportUI, AE=w.AnchorEditor; if(AS&&SS&&U){
      const ev=(o,t)=>o.dispatchEvent(new w.Event(t,{bubbles:true})); const st0=SS.step, dl0=SS.delay; SS.step=0; SS.delay=0;
      w.showAppTab('support'); await sleep(150); const tpl0=U._st.tpl, lk0=JSON.stringify(U._st.lock);
      const tb=d.querySelector('.sp-tpl[data-tpl="T2"]'); if(tb){ tb.click(); await sleep(250);
        const p0=JSON.parse(JSON.stringify(U._st.last.pcs[0])); SS.open(0,'one'); await sleep(40); d.querySelector('#ssPop [data-ss="ok"]').click(); await sleep(200);
        const keep={B:$('p3B').value,N:$('p3N').value,T:$('p3T').value,fc:$('fc').value,lc:$('lcTable').querySelector('tbody').innerHTML};
        FIG.sy_back=shot($('ssBack'));
        AE.open(); await sleep(60); FIG.ae_cmds=shot($('aeCmds')); AE.close(true); await sleep(30);
        const wall=p0.face==='wall', B1=p0.pl.B+5, N1=p0.pl.N+5, set=(id,v)=>{ $(id).value=String(v); ev($(id),'input'); ev($(id),'change'); };
        set('p3B',wall?B1:N1); set('p3N',wall?N1:B1); set('p3T',2.0); w.update(); await sleep(60);
        const r=AS.toSupport(); await sleep(250); const q=U._st.last.pcs[0];
        FIG.sy_bar=shot($('asyBar'));
        EX.sy_back=`ตัวอย่าง T2 (${p0.label}): ส่งไป Anchor ได้แผ่น ${p0.pl.B} × ${p0.pl.N} × ${p0.pl.tp*10} มม. · ในหน้า Anchor แก้เป็น B ${B1} cm · N ${N1} cm · t 20 มม. → กด ⇄ ส่งค่ากลับ Support → Support แผ่น ${q.pl.B} × ${q.pl.N} × ${q.pl.tp*10} มม. (🔒 ล็อก) · แถบ ⇄ แสดง “${(($('asyBar').querySelector('.asy-msg')||{}).textContent||'').replace(/\s+/g,' ').trim().slice(0,110)}…”`;
        const ld=d.querySelector('.sp-ld'), rA=U.lcRows(0); if(ld){ const v0=+ld.value; ld.value=String(v0*2); ev(ld,'input'); U.compute(); await sleep(200);
          const rB=U.lcRows(0), n1=d.querySelector('#lcTable tbody tr .lc-Nua');
          EX.sy_force=`ใน Support แก้แรงแรกบน Member จาก ${v0} เป็น ${v0*2} kg → แรงที่จุดยึด ${rA[0].name}: N<sub>ua</sub> ${rA[0].Nua} → ${rB[0].Nua} kg · V<sub>ua</sub> ${rA[0].Vua} → ${rB[0].Vua} kg → ตาราง Load Case หน้า Anchor = ${n1?n1.value:'-'} kg ทันที (ซิงก์อัตโนมัติ)`;
          ld.value=String(v0); ev(ld,'input'); }
        U._st.lock=JSON.parse(lk0); { const xb=$('ssBack')&&$('ssBack').querySelector('[data-ssb="x"]'); if(xb) xb.click(); }
        const tb0=d.querySelector(`.sp-tpl[data-tpl="${tpl0}"]`); if(tb0) tb0.click(); await sleep(200);
        set('p3B',keep.B); set('p3N',keep.N); set('p3T',keep.T); set('fc',keep.fc); $('lcTable').querySelector('tbody').innerHTML=keep.lc; if(w.renumberLC) w.renumberLC(); w.update(); await sleep(60); }
      SS.step=st0; SS.delay=dl0; w.showAppTab('anchor'); await sleep(60); }
  }catch(e){ console.log('v2.9.1 fig error',e&&e.stack); }
  /* ---------- v2.9.2 📑 เอกสาร (รายการคำนวณ · แบบก่อสร้าง · BOQ) · 🔩 จัดรูปแบบ Bolt · ทางเลือกมีรูป · ปุ่มแก้ไขทันที ---------- */
  try{ const DC=w.DocCenter, U=w.SupportUI; if(DC&&U){
      w.showAppTab('support'); await sleep(150); const tpl0=U._st.tpl;
      const tb=d.querySelector('.sp-tpl[data-tpl="T1"]'); if(tb){ tb.click(); await sleep(300); }
      FIG.sp_intabs=shot(d.querySelector('#spInTabs .sp-inhead')||$('spInTabs'));
      DC.open('calc'); await sleep(120); const pop=$('dcPop');
      FIG.dc_top=shot(pop.querySelector('.dc-top')); FIG.dc_side=shot(pop.querySelector('.dc-side'));
      const sh=[...pop.querySelectorAll('#dcView .dc-sheet')], P=DC.parts();
      EX.dc_calc=`แบบ 1 (T1) แขนยื่นยึดผนัง + เหล็กยึดรั้ง: กด 📑 รายการคำนวณ → สร้างทันที ${sh.length} แผ่น A4 · ชิ้นส่วนหลัก ${P.mem.map(m=>m.mark).join(', ')} · แผ่นยึด ${(P.pl||[]).map(m=>m.mark).join(', ')||'-'} · Anchor ${(P.anc||[]).map(m=>m.mark).join(', ')||'AB1'} · ทุกแผ่นมีกรอบ + Title block`;
      pop.querySelector('[data-dcm="dwg"]')&&pop.querySelector('[data-dcm="dwg"]').click(); await sleep(150);
      const ds=[...$('dcView').querySelectorAll('.dc-sheet.dc-dwg')]; const el=ds[1]&&ds[1].querySelector('svg.dc-svg');
      if(el){ const c=el.cloneNode(true); c.setAttribute('width','100%'); c.removeAttribute('height'); c.setAttribute('style','max-width:720px;background:#fff'); FIG.dc_elev=`<div class="hp-shot" inert>${c.outerHTML}</div>`; }
      EX.dc_dwg=`ชุดแบบ ${ds.length} แผ่น A3: ① หมายเหตุทั่วไป + ตารางวัสดุมีเบอร์ (${P.mem.map(m=>m.mark+' '+m.name).join(' · ')}) ② รูปด้าน ${(/มาตราส่วน 1 : (\d+)/.exec(ds[1]?ds[1].textContent:'')||['','-'])[1]==='-'?'':'มาตราส่วน 1 : '+(/มาตราส่วน 1 : (\d+)/.exec(ds[1].textContent)||[])[1]} ③ รูปตัดทุกหน้าตัด ④ แบบขยายแผ่นยึด ⑤ รูป 3D`;
      pop.querySelector('[data-dcm="boq"]')&&pop.querySelector('[data-dcm="boq"]').click(); await sleep(150);
      const rows=DC.boqRows(); FIG.dc_boq=shot($('dcView').querySelector('table'));
      EX.dc_boq=rows.slice(0,6).map(r=>`${r.mark} ${r.qty.toFixed(1)} ${r.unit}`).join(' · ')+` · รวมทั้งสิ้น ${((($('dcView').querySelector('.dc-grand')||{}).textContent||'').match(/[\d,]+\.\d+/)||['-'])[0]} บาท (ราคาประมาณ แก้ได้)`;
      DC.close(); const tb0=d.querySelector(`.sp-tpl[data-tpl="${tpl0}"]`); if(tb0) tb0.click(); await sleep(200); }
  }catch(e){ console.log('v2.9.2 doc fig error',e&&e.stack); }
  /* ---------- v2.9.3 แบบ 6 — Support ท่อดับเพลิง ยึดข้างคานคอนกรีต (ตัวอย่างหน้างานจริงตามสเก็ตช์) ---------- */
  try{ const U=w.SupportUI, SE=w.SupportEngine; if(U&&SE&&SE.TEMPLATES.T6){
      w.showAppTab('support'); await sleep(150); const tpl0=U._st.tpl, mode0=U._st.mode;
      const aIds=['anchorType','anchorSize','steelGrade','fc','hef','panelW','panelH','ha','concreteCond','abrgInput','p3B','p3N','p3T'], aKeep={}; aIds.forEach(i=>{ if($(i)) aKeep[i]=$(i).value; });
      const aRows=[...d.querySelectorAll('#coordTable tbody tr')].map(tr=>[+tr.querySelector('.bx').value,+tr.querySelector('.by').value]);
      const aLc=$('lcTable').querySelector('tbody').innerHTML, aPc=Object.assign({},w.ANCHOR_PLATE_C||{x:0,y:0});
      const ev=(el,t)=>el.dispatchEvent(new w.Event(t,{bubbles:true}));
      d.querySelector('.sp-tpl[data-tpl="T6"]').click(); await sleep(350);
      FIG.t6_card=shot(d.querySelector('.sp-tpl[data-tpl="T6"]'));
      FIG.t6_pipe=shot($('spPipe').querySelector('.sp-pipe')||$('spPipe'));
      d.querySelector('.sp-mode[data-mode="check"]').click(); await sleep(200);
      ['arm','post','brace'].forEach(g=>{ $('sp_s_'+g).value='C-100x50x5x7.5'; ev($('sp_s_'+g),'change'); }); await sleep(400);
      const dg=d.querySelector('.sp-dg[data-dg="G"]'); if(dg){ dg.click(); await sleep(80); } FIG.t6_2d=`<div class="hp-shot" inert>${svgFig('spSvg',640)}</div>`;
      let L=U._st.last; const pw=SE.pipeWeight('6in',4.6), P=L.pcs[0], mx=L.mcs.reduce((a,b)=>b.chk.ratio>a.chk.ratio?b:a), df=L.dfs[0];
      EX.t6_case=`Support ท่อดับเพลิง 6" Sch 40 ใต้โครงหลังคา · แขวนห่างกัน 4.6 ม. · แผ่นยึดข้างคานคอนกรีต 20 × 40 cm · f'c ${L.cfg.fc} ksc · เสาสั้น BC แนบผิวคาน สูง H 30 cm · <b>แผ่นยึดอยู่บนเสา ห่างยอดเสา a = ${L.cfg.p.a} cm</b> · L<sub>b</sub> 36 · L 70 cm (ผิวคาน → จุดแขวน P = ปลายแขน) · เหล็กรางน้ำ C-100×50×5×7.5 ทุกชิ้น (แขน C–P หน้าตัด/วัสดุเดียวกัน) · แผ่น ${P.pl.B*10}×${P.pl.N*10}×${(P.pl.tp*10).toFixed(0)} มม. · Anchor ${P.pl.nPerRow*2} ดอก (2 ต่อแถว ข้างเสา)`;
      EX.t6_load=`น้ำหนักท่อ ${pw.ws.toFixed(2)} + น้ำ ${pw.ww.toFixed(2)} = ${pw.w.toFixed(2)} kg/m × 4.6 ม. → D = ${pw.D.toFixed(1)} ≈ ${Math.round(pw.D)} kg · L = 115 kg · U2: 1.2(${Math.round(pw.D)}) + 1.6(115) = ${(1.2*Math.round(pw.D)+1.6*115).toFixed(0)} kg (+ น้ำหนักเหล็กเอง) · ชิ้นส่วนแขวน (NFPA 13) ≥ 5 × ${pw.D.toFixed(1)} + 113.4 = ${(5*pw.D+113.4).toFixed(0)} kg`;
      EX.t6_res=`โมเมนต์ที่แผ่นยึด M<sub>u</sub> = ${f1(Math.abs(L.an.res[(L.cfg.combos.find(c=>c.ult)||{}).id||'U2'].reactions.A.Mz)/100)} kg-m · Member สูงสุด ${mx.m.id} ratio ${f3(mx.chk.ratio)} ✔ · ค้ำยัน BE ${f3((L.mcs.find(x=>x.m.id==='BE')||L.mcs[L.mcs.length-1]).chk.ratio)} ✔ · การโก่งตัวที่จุดแขวน ${f3(df.val)} ≤ ${f3(df.lim)} cm ✔ · รอยเชื่อม ${(L.cfg.w*10).toFixed(0)} มม. ratio ${f3(P.w.wc.ratio)} ${P.w.wc.ok?'✔':'✘'} · <b>แผ่น ${(P.pl.tp*10).toFixed(0)} มม. DG1 ratio ${f3(P.w.pc.ratio)} ${P.w.pc.ok?'✔':'✘ ไม่ผ่าน'}</b> · แรงดึง Anchor ตัวบน T<sub>u</sub> = ${Math.round(P.w.pc.Tu)} kg`;
      /* v2.9.4 ตัวอย่างจริง: เลื่อนตำแหน่งแผ่นยึด a บนเสา BC (0 = ยอดเสา, H = โคนเสา) */
      try{ const aIn=$('sp_p_a'), rows=[]; for(const av of [0,10,20,30]){ aIn.value=av; ev(aIn,'input'); ev(aIn,'change'); await sleep(450);
          const La=U._st.last, Pa=La.pcs[0], ua=(La.cfg.combos.find(c=>c.ult)||{}).id||'U2', R=La.an.res[ua].reactions.A, po=La.mcs.filter(x=>/^(BA|AC)$/.test(x.m.id));
          rows.push(`<tr><td>${av}</td><td>${La.an.model.nodes.map(n=>n.id).join(' ')}</td><td>${po.map(x=>x.m.id+' '+f3(x.chk.ratio)).join(' · ')}</td><td>${f1(Math.abs(R.Mz)/100)}</td><td>${Math.round(Pa.w.pc.Tu)}</td><td>${f3(Pa.w.pc.ratio)}</td></tr>`); }
        aIn.value=10; ev(aIn,'input'); ev(aIn,'change'); await sleep(450); L=U._st.last;
        EX.t6_pos=`<table class="hp-tbl"><tr><th>a (cm)</th><th>จุดต่อ</th><th>เสา (ratio)</th><th>M<sub>u</sub> แผ่น (kg-m)</th><th>T<sub>u</sub> Anchor (kg)</th><th>DG1 แผ่น</th></tr>${rows.join('')}</table>`;
      }catch(e){ console.log('t6 pos ex error',e&&e.stack); EX.t6_pos='-'; }
      /* v2.9.3 Popup จุดยึด — รูปจริงจากโปรแกรม + ตัวอย่างค่าจริง */
      try{ const mp=()=>$('spMountPop'), mf=(f,v)=>{ const i=mp().querySelector(`[data-mp-f="${f}"]`); if(i){ i.value=v; ev(i,'input'); } };
        FIG.mnt_bar=shot($('spMountBar'));
        d.querySelector('[data-spm-open="0"]').click(); await sleep(80); FIG.mnt_pop=shot(mp().querySelector('.spm-box')||mp());
        mp().querySelector('[data-mp-t="stBeam"]').click(); await sleep(40); FIG.mnt_pop_st=shot(mp().querySelector('.spm-box')||mp());
        mp().querySelector('[data-mp-ok]').click(); await sleep(450); let Ls=U._st.last, Ps=Ls.pcs[0], sb=Ps.sb||{};
        FIG.mnt_bolt=shot(d.querySelector('.sp-anc-st')||$('spSummary'));
        EX.mnt_steel=`เปลี่ยนจุดยึด A เป็น <b>ข้างคานเหล็ก ${Ps.mnt.sec}</b> · Bolt ${Ps.mnt.bd} ${Ps.mnt.bg} · แผ่น ${(Ps.pl.tp*10).toFixed(0)} มม. ยึดกับเอวคาน t<sub>w</sub> ${(sb.ts*10).toFixed(1)} มม. → เฉือน ${f3(sb.rV)} · ดึงร่วมเฉือน ${f3(sb.rT)} · แบกทาน ${f3(sb.rB)} · ระยะ ${f3(sb.rG)} · เอวรับดัดเฉพาะที่ ${f3(sb.rF)} → <b>ratio ${f3(sb.ratio)} ${sb.ok?'✔ ผ่าน':'✘ ไม่ผ่าน'}</b>${sb.ok?'':' — Bolt 1 ตัวต่อแถวดึงเอวคานบางให้ดัด → เพิ่ม Bolt เป็น 2 ตัวต่อแถว ยึดที่ปีกคาน หรือใส่แผ่นเสริมเอว (Stiffener)'}`;
        d.querySelector('[data-spm-open="0"]').click(); await sleep(60); mp().querySelector('[data-mp-t="rcBeam"]').click(); mp().querySelector('[data-mp-pos="top"]').click(); await sleep(30); mf('b',25); mf('h',50); await sleep(30);
        FIG.mnt_pop_top=shot(mp().querySelector('.spm-box')||mp());
        mp().querySelector('[data-mp-ok]').click(); await sleep(450); const Lt=U._st.last, Pt=Lt.pcs[0], sw=Lt.dfs.find(x=>/ยอดเสา/.test(x.name)), mxt=Lt.mcs.reduce((a,b)=>b.chk.ratio>a.chk.ratio?b:a);
        if(dg){ d.querySelector('.sp-dg[data-dg="G"]').click(); await sleep(80); } FIG.mnt_top_2d=`<div class="hp-shot" inert>${svgFig('spSvg',640)}</div>`;
        EX.mnt_top=`<b>วางบนคานคอนกรีต 25 × 50 cm</b> (เสาตั้งจาก A ขึ้นไป B แล้วยื่นแขนไปจุดแขวน P) → แผ่นยึดเป็นแผ่นฐานบนหลังคาน · h<sub>a</sub> = h = 50 cm · ระยะขอบ c = (25 − ${Pt.pl.N})/2 = ${((25-Pt.pl.N)/2).toFixed(1)} cm · Member วิกฤต ${mxt.m.id} ratio ${f3(mxt.chk.ratio)} · การเอียงตัวที่ยอดเสา ${sw?f3(sw.val)+' ≤ '+f3(sw.lim)+' cm '+(sw.ok?'✔':'✘'):'-'}`;
        U.setMounts('T6',[]); U.compute(); await sleep(400);
        d.querySelector('.sp-tpl[data-tpl="T1"]').click(); await sleep(350); d.querySelector('[data-spm-open="1"]').click(); await sleep(60);
        mp().querySelector('[data-mp-t="stCol"]').click(); await sleep(30); FIG.mnt_pop_t1=shot(mp().querySelector('.spm-box')||mp()); mp().querySelector('[data-mp-ok]').click(); await sleep(450);
        const L1=U._st.last, P1=L1.pcs[L1.pcs.length-1]; EX.mnt_t1=`แบบ 1 จุด D (ค้ำยัน) ยึดข้าง<b>เสาเหล็ก ${P1.mnt.sec}</b> ด้วย Bolt ${P1.mnt.bd} → ratio ${f3(P1.sb.ratio)} ${P1.sb.ok?'✔':'✘'} · จุด A ยังเป็นผนังคอนกรีต (ส่งตรวจ Anchor ตามเดิม)`;
        U.setMounts('T1',[]); U.compute(); await sleep(300);
        d.querySelector('.sp-tpl[data-tpl="T6"]').click(); await sleep(350); d.querySelector('.sp-mode[data-mode="check"]').click(); await sleep(200);
        ['arm','post','brace'].forEach(g=>{ $('sp_s_'+g).value='C-100x50x5x7.5'; ev($('sp_s_'+g),'change'); }); await sleep(400);
      }catch(e){ console.log('mount fig error',e&&e.stack); }
      let anc='-', anc2='-'; try{
        U.sendToAnchor(0); await sleep(300); if(w.update) w.update(); await sleep(80);
        const ca=w.calculateAll(), r=ca.list[ca.governIdx].res, I=r.inputs;
        anc=`ส่งไปหน้า Anchor: ${I.atype} ${I.sizeKey} h<sub>ef</sub> ${I.hef} cm · h<sub>a</sub> ${I.ha} cm · คอนกรีต ${I.panelW} × ${I.panelH} cm · N<sub>ua</sub> ${I.Nua} kg · V<sub>ua</sub> ${I.Vua} kg → φN<sub>n</sub> ${Math.round(r.phiNn)} kg · ratio ${f3(r.ratioN)} ${r.ok?'✔':'✘ ไม่ผ่าน'}`;
        w.showAppTab('support'); await sleep(100);
        ['sp_ptp','sp_pn','sp_pB','sp_pN'].forEach(id=>delete U._st.lock[id]); d.querySelector('.sp-mode[data-mode="design"]').click(); await sleep(900);
        const L2=U._st.last, P2=L2.pcs[0];
        U.sendToAnchor(0); await sleep(300); if(w.update) w.update(); await sleep(80);
        const ca2=w.calculateAll(), r2=ca2.list[ca2.governIdx].res;
        anc2=`โหมดวิเคราะห์และออกแบบ (ปลดล็อกแผ่น): หน้าตัด ${L2.mcs[0].m.sec.name} · แผ่น ${P2.pl.B}×${P2.pl.N} cm หนา ${(P2.pl.tp*10).toFixed(0)} มม. Anchor ${P2.pl.nPerRow*2} ดอก · DG1 ${f3(P2.w.pc.ratio)} · T<sub>u</sub> ${Math.round(P2.w.pc.Tu)} kg · Anchor ${r2.inputs.sizeKey} h<sub>ef</sub> ${r2.inputs.hef} ratio ${f3(r2.dcr)} ${r2.ok?'✔':'✘ → เพิ่มขนาด/ความลึกฝังด้วย ⚡ Auto ในหน้า Anchor'}`;
      }catch(e){ console.log('t6 anchor ex error',e&&e.stack); }
      EX.t6_anc=anc; EX.t6_design=anc2;
      w.showAppTab('anchor'); await sleep(40); if($('ssBack')) { const x=$('ssBack').querySelector('[data-ssb="x"]'); if(x) x.click(); }
      aIds.forEach(i=>{ if(aKeep[i]!=null&&$(i)) $(i).value=aKeep[i]; });
      { const tb=d.querySelector('#coordTable tbody'); tb.innerHTML=''; aRows.forEach(([x,y])=>tb.appendChild(w.boltRow(x,y))); w.renumberBolts(); }
      $('lcTable').querySelector('tbody').innerHTML=aLc; if(w.renumberLC) w.renumberLC(); w.ANCHOR_PLATE_C=aPc; w.update(); await sleep(60);
      w.showAppTab('support'); await sleep(60);
      const tb0=d.querySelector(`.sp-tpl[data-tpl="${tpl0}"]`); if(tb0) tb0.click(); await sleep(250);
      const mb=d.querySelector(`.sp-mode[data-mode="${mode0}"]`); if(mb) mb.click(); await sleep(250); w.showAppTab('anchor'); await sleep(60); }
  }catch(e){ console.log('v2.9.3 T6 fig error',e&&e.stack); }
  try{ const AL=w.AnchorLayout, AP=w.AnchorPattern, AE=w.AnchorEditor; if(AL&&AP&&AE){ w.showAppTab('anchor'); await sleep(80);
      const ids=['anchorType','anchorSize','steelGrade','fc','hef','panelW','panelH','ha','concreteCond','abrgInput','p3B','p3N','p3T','ly_dL','ly_dR','ly_dT','ly_dB'], keep={}; ids.forEach(i=>{ if($(i)) keep[i]=$(i).value; });
      const rowsB=[...d.querySelectorAll('#coordTable tbody tr')].map(tr=>[+tr.querySelector('.bx').value,+tr.querySelector('.by').value]);
      const lcs=[...d.querySelectorAll('#lcTable tbody tr')].map(tr=>[tr.querySelector('.lc-Nua').value,tr.querySelector('.lc-Vua').value]);
      const pc0=Object.assign({},w.ANCHOR_PLATE_C||{x:0,y:0}), mem0=w.ANCHOR3D_MEMBER;
      const setB=pts=>{ const tb=d.querySelector('#coordTable tbody'); tb.innerHTML=''; pts.forEach(([x,y])=>tb.appendChild(w.boltRow(x,y))); w.renumberBolts(); };
      /* ตัวอย่างหน้างาน: เสา คสล. เดิมหน้ากว้าง 20 cm ยาว 120 cm · ha 20 cm · Adhesive M12 hef 9 · f'c 240 แตกร้าว */
      $('anchorType').value='Adhesive'; $('anchorSize').value='M12'; w.applySizePreset(); $('hef').value=9; $('fc').value=240; $('concreteCond').value='cracked';
      set('panelW',20); set('panelH',120); set('ha',20);
      [...d.querySelectorAll('#lcTable tbody tr')].forEach((tr,i)=>{ tr.querySelector('.lc-Nua').value=i?300:500; tr.querySelector('.lc-Vua').value=i?250:400; });
      w.update(); await sleep(60);
      AE.open(); await sleep(60); AE.select('plate'); AP.open(); await sleep(120);
      const D=AP.data(), pass=D.list.filter(o=>o.pass), fit=D.list.filter(o=>o.fit), best=AP.best(), no=D.list.find(o=>o.key==='2x1');
      const c14=$('apPop').querySelector('.ap-card[data-apk="1x3"]'); if(c14&&!c14.disabled){ c14.click(); await sleep(40); }
      FIG.ap_pop=shot($('apPop').querySelector('.ap-box')||$('apPop'));
      EX.ap_case=`เสา คสล. เดิม หน้ากว้าง 20 cm × ยาว 120 cm · h<sub>a</sub> 20 cm · f'c 240 ksc แตกร้าว · Adhesive M12 h<sub>ef</sub> 9 cm · N<sub>ua</sub> 500 kg · V<sub>ua</sub> 400 kg`;
      EX.ap_res=`จาก 16 รูปแบบ วางได้ ${fit.length} รูปแบบ · ผ่าน ACI ${pass.length} รูปแบบ (${pass.slice(0,4).map(o=>o.key.replace('x','×')+' DCR '+f3(o.dcr)).join(' · ')||'ไม่มี'}) · 2×1 ใช้ไม่ได้: ${no?no.why.replace(/<[^>]+>/g,''):'-'}`;
      EX.ap_auto=best?`⚡ Auto เลือก ${best.key.replace('x','×')} = ${best.n} ดอก${best.nx>1?' · s<sub>x</sub> '+f1(best.sx)+' cm':''}${best.ny>1?' · s<sub>y</sub> '+f1(best.sy)+' cm':''} · แผ่นเหล็ก ${f1(best.B)} × ${f1(best.N)} cm อัตโนมัติ · DCR ${f3(best.dcr)} · คอนกรีตยังเป็น 20 × 120 × 20 cm`:'ไม่มีรูปแบบที่ผ่าน → ปุ่ม ⚡ Auto เป็นสีเทา ให้เพิ่มขนาด/h_ef ก่อน';
      if(best){ $('apAuto').click(); await sleep(150); } else AP.close();
      AE.select(null); AE.showStep(1); await sleep(100); const p1=$('aeProps').querySelector('[data-aest-p="1"]');
      const hc=p1&&[...p1.querySelectorAll('[data-aeopt^="hef|"]')].find(b=>!b.classList.contains('cur')); if(hc){ hc.click(); await sleep(40); }
      FIG.ae_optpic=shot(p1);
      /* ปุ่มแก้ไขทันที: ทำให้ไม่ผ่านด้วยระยะห่างแคบ */
      AL.usePattern(Object.assign({},AP.data().list.find(o=>o.key==='1x2'),{sy:6})); await sleep(60); AE.upd(); await sleep(150);
      const fb=[...$('aeRatio').querySelectorAll('[data-aefix]')]; FIG.ae_fixes=shot($('aeRatio').querySelector('.ae-fixes')||$('aeRatio'));
      const sp=fb.find(b=>/เพิ่มระยะห่าง/.test(b.textContent)); let s2='-';
      if(sp){ sp.click(); await sleep(250); const ys=[...d.querySelectorAll('#coordTable tbody tr')].map(r=>+r.querySelector('.by').value); s2=f1(Math.abs(ys[1]-ys[0])); }
      EX.ae_fix=`1×2 ระยะห่าง s<sub>y</sub> 6 cm → ❌ s &lt; s<sub>min</sub> · มีปุ่ม 🛠️ ${fb.length} ปุ่ม · กด "เพิ่มระยะห่าง" → s<sub>y</sub> = ${s2} cm · ผังและผลอัปเดตทันที ขึ้น ✔ นำไปใช้แล้ว · คอนกรีต ${$('panelW').value} × ${$('panelH').value} cm ไม่เปลี่ยน`;
      AE.showStep(2); await sleep(40); FIG.ae_coords=shot($('aeProps').querySelector('[data-grp="coords"]'));
      AE.close(true); await sleep(40);
      ids.forEach(i=>{ if(keep[i]!=null&&$(i)) $(i).value=keep[i]; }); setB(rowsB);
      [...d.querySelectorAll('#lcTable tbody tr')].forEach((tr,i)=>{ if(lcs[i]){ tr.querySelector('.lc-Nua').value=lcs[i][0]; tr.querySelector('.lc-Vua').value=lcs[i][1]; } });
      w.ANCHOR_PLATE_C=pc0; w.ANCHOR3D_MEMBER=mem0; w.update(); await sleep(60); }
  }catch(e){ console.log('v2.9.2 bolt fig error',e&&e.stack); }
  /* ---------- v2.8.2 แท็บ 🏗️ สร้าง/แก้ไข Model (การ์ดหัวย้ายเข้าแผง) ---------- */
  try{ const U=w.SupportUI, DK=w.SupportDock, SEd=w.SupportEditor; if(U&&DK&&$('spMdlPane')){
      w.showAppTab('support'); await sleep(150); const tpl0=U._st.tpl, mode0=U._st.mode;
      DK.open('md'); await sleep(60);
      FIG.md_bar=shot($('spMdlBar')); FIG.md_pane=shot($('spInTabs'));
      const T=w.SupportEngine.TEMPLATES, mx=()=>{ const st=SEd.state(); return st.rows.reduce((p,x)=>!p||x.v>p.v?x:p,null); };
      d.querySelector('#spMdlPane .sp-mode[data-mode="design"]').click(); await sleep(300);
      d.querySelector('#spMdlPane .sp-tpl[data-tpl="T3"]').click(); await sleep(300);
      const L=U._st.last, m3=mx();
      EX.md_case=`กดแท็บ 📝 ป้อนค่า → แท็บย่อย 0. รูปแบบ · โหมด → คลิกการ์ด “${T.T3.name}” ในแผง → รูป Model เปลี่ยนทันที: ${L.an.model.members.length} Member (${L.mcs.map(x=>x.m.id+' = '+x.m.sec.name).join(' · ')}) · Ratio สูงสุด ${f3(m3.v)} (${m3.t}) ${m3.v<=1?'✅ ผ่าน':'❌ ไม่ผ่าน'}`;
      d.querySelector('#spMdlPane .sp-mode[data-mode="check"]').click(); await sleep(300);
      const m4=mx(); EX.md_mode=`กด ✍️ ป้อนค่าเองและตรวจสอบ ในแผงเดียวกัน → คงหน้าตัดที่ป้อนไว้ ตรวจใหม่ได้ Ratio สูงสุด ${f3(m4.v)} (${m4.t}) · ข้อความใต้ปุ่มเปลี่ยนเป็นคำอธิบายโหมดตรวจสอบ`;
      EX.md_hide=`การ์ดหัว “ระบบออกแบบ Support เหล็ก” ${d.querySelector('#supportApp .card.sp-hdrgone')?'ถูกซ่อนจากหน้าหลัก':'ยังแสดง'} · หน้าหลักเหลือ: รูป Model 2D (Direct Stiffness) + การ์ดผลตรวจ + รายการคำนวณ`;
      d.querySelector(`#spMdlPane .sp-mode[data-mode="${mode0}"]`).click(); await sleep(250);
      const tb=d.querySelector(`.sp-tpl[data-tpl="${tpl0}"]`); if(tb) tb.click(); await sleep(250);
      DK.close(); w.showAppTab('anchor'); await sleep(60); }
  }catch(e){ console.log('v2.8.2 fig error',e&&e.stack); }
  /* ---------- v2.8.1 หน้าตัดประหยัด ±2 ทุกชนิดเหล็ก ---------- */
  try{ const U=w.SupportUI, SEd=w.SupportEditor; if(U&&U.sectionList&&SEd&&SEd.useSec){
      w.showAppTab('support'); await sleep(150); const tpl0=U._st.tpl;
      d.querySelector('.sp-tpl[data-tpl="T1"]').click(); await sleep(250);
      const md=d.querySelector('.sp-mode[data-mode="design"]'); if(md) md.click(); await sleep(300);
      const L=U._st.last, arm=L.an.model.members.find(m=>m.group==='arm'), t0=$('sp_t_arm').value, s0=$('sp_s_arm').value;
      SEd.open('mem:'+arm.id,1); await sleep(250);
      FIG.sl_list=shot(d.querySelector('#seFull .se-st[data-st="1"] .se-sl'));
      const SL=U.sectionList('arm',2);
      EX.sl_case=`แบบ T1 ค่าเริ่มต้น โหมดออกแบบอัตโนมัติ · ดับเบิลคลิก Member ${arm.id} (แขนยื่น) · หน้าตัดที่ใช้อยู่ ${s0}`;
      EX.sl_rows=SL.map(t=>`<b>${t.label}</b>: `+t.items.map(o=>`${o.sec.name} ${o.sec.w.toFixed(1)} kg/m Ratio ${f3(o.ratio)} ${o.ok?'✅':'❌'}${o.best?' (ประหยัดสุด)':''}`).join(' · ')).join('<br>');
      const T=SL.find(t=>t.type!==t0&&!t.none)||SL[0], pick=T.items.find(o=>o.best)||T.items[0];
      SEd.useSec(`arm|${T.type}|${pick.sec.name}`); await sleep(250);
      const msg=d.querySelector('#seFull .se-slmsg'); FIG.sl_msg=shot(msg);
      const mc=U._st.last.mcs.filter(x=>x.m.group==='arm'), gv=mc.reduce((a,b)=>!a||b.chk.ratio>a.chk.ratio?b:a,null);
      EX.sl_after=`ดับเบิลคลิก ${pick.sec.name} (${T.label}) → ใช้ทันที (เปลี่ยนเป็นโหมดตรวจตามค่าที่เลือก) · น้ำหนัก ${pick.sec.w.toFixed(1)} kg/m เทียบเดิม ${s0} · Ratio สูงสุดของกลุ่มแขน = ${f3(gv.chk.ratio)} (${gv.chk.govern}, ${gv.chk.combo}) ${gv.chk.ratio<=1?'≤ 1.0 ✅ ผ่าน':'&gt; 1.0 ❌ ไม่ผ่าน'}`;
      SEd.close(true); await sleep(60); U.applyType('arm',t0,s0); if(md) md.click(); await sleep(200);
      const tb=d.querySelector(`.sp-tpl[data-tpl="${tpl0}"]`); if(tb) tb.click(); await sleep(200);
      w.showAppTab('anchor'); await sleep(60); }
  }catch(e){ console.log('v2.8.1 fig error',e&&e.stack); }
  /* ---------- v2.8 ส่งค่าไปออกแบบ Anchor · จุดต่อในรูป · ผัง 2D/3D ---------- */
  try{ const U=w.SupportUI, SS=w.SupportSend, SEd=w.SupportEditor; if(U&&SS){
      w.showAppTab('support'); await sleep(150); const tpl0=U._st.tpl; SS.step=0; SS.delay=0;
      d.querySelector('.sp-tpl[data-tpl="T3"]').click(); await sleep(250);
      const md=d.querySelector('.sp-mode[data-mode="design"]'); if(md) md.click(); await sleep(300);
      FIG.ss_btn=shot($('spMdlBar'));
      const G=SS.gather(), cfg=G.cfg;
      EX.ss_case=`แบบ T3 ค่าเริ่มต้น โหมดออกแบบอัตโนมัติ · แผ่นยึด ${G.list.length} จุด: ${G.list.map(x=>x.label).join(' และ ')} · คอนกรีต f'c ${f0(cfg.fc)} ksc · h<sub>a</sub> ${f1(cfg.ha)} cm · ระยะขอบแผ่นถึงขอบคอนกรีต ${f1(cfg.cedge)} cm`;
      SS.open(0,'all'); await sleep(80);
      FIG.ss_pop=shot(d.querySelector('#ssPop .ss-box'));
      EX.ss_vals=G.list.map(x=>`${x.label}: แผ่น ${x.B} × ${x.N} cm × ${f0(x.tp*10)} มม. · Anchor ${x.nAll} ดอก (รับดึง ${x.nT}) · N<sub>ua</sub> = ${f0(x.Nua)} kg · V<sub>ua</sub> = ${f0(x.Vua)} kg ${SS.dirTH(x.dir)} · ต่อดอก T<sub>u</sub> ${f0(x.Tanc)} / V<sub>u</sub> ${f0(x.Vanc)} kg (${x.combo}) · คอนกรีต ${f1(x.W)} × ${f1(x.H)} cm = (${x.face==='wall'?x.B:x.N} + 2 × ${f1(x.ce)}) × (${x.face==='wall'?x.N:x.B} + 2 × ${f1(x.ce)})`).join('<br>');
      const C=SS.checks(); EX.ss_chk=C.map(c=>(c.st==='ok'?'✅ ':c.st==='warn'?'⚠️ ':'❌ ')+c.t).join(' · ');
      SS.ok(); await sleep(300);
      const AP=w.AnchorPoints&&w.AnchorPoints.state;
      EX.ss_after=`เปิดหน้า Anchor แบบทุกจุดพร้อมกัน (${AP?AP.list.length:G.list.length} จุด) · คอนกรีตกว้าง ${$('panelW').value} cm × ยาว ${$('panelH').value} cm · f'c ${$('fc').value} ksc · Load Case ${d.querySelectorAll('#lcTable tbody tr').length} ชุด · มีปุ่มลอย ↩ ย้อนกลับไป Support`;
      /* ผัง 2D/3D */
      if(w.AnchorPoints&&AP&&AP.list.length) w.AnchorPoints.select(0); await sleep(150); if(w.update) w.update(); await sleep(120);
      const dl=d.querySelector('#dualCard .dual-layers'); if(dl) FIG.d8_bar=shot(dl);
      if($('dualPlan')) FIG.d8_plan=shot($('dualPlan'));
      const res=w.calculateAll().list[w.calculateAll().governIdx].res, g=res.geom, I=res.inputs;
      EX.d8_case=`ส่งแผ่น ${G.list[0].label} มา → ผัง 2D: กว้าง ${I.panelW} cm (X) · ยาว ${I.panelH} cm (Y) · ca1L ${f1(g.ca1L)} · ca1R ${f1(g.ca1R)} · ca2T ${f1(g.ca2T)} · ca2B ${f1(g.ca2B)} cm · N<sub>ua</sub> ${f0(I.Nua)} kg (⊙ ออกหาผู้ดู) · V<sub>ua</sub> ${f0(I.Vua)} kg ทิศ ${SS.dirTH(I.shearDir)} — ภาพ 3D มุมมอง 📐 ตรงผัง 2D แสดงขนาดและทิศแรงเดียวกัน`;
      const bk=$('ssBack'); if(bk){ const b=bk.querySelector('[data-ssb="back"]'); if(b) b.click(); await sleep(150); }
      /* จุดต่อในรูป */
      const pl=d.querySelector('#spSvg [data-plate]');
      if(pl&&SEd){ SEd.open('plate:'+pl.dataset.plate,1); await sleep(150); const n1=d.querySelectorAll('#seFull .se-st[data-st="1"] .se-opt').length;
        SEd.showStep(2); await sleep(60); FIG.ss_plate=shot(d.querySelector('#seFull .se-st[data-st="2"]'));
        const v=k=>{ const e=$(k); return e?e.value:'–'; };
        EX.ss_joint=`ดับเบิลคลิกแผ่นยึด ${pl.dataset.plate} → ① การ์ดรูปแบบ ${n1} แบบ (จำนวน Anchor ต่อแถว / แผ่นแยก-รวม) → ② B ${v('sp_pB')} × N ${v('sp_pN')} cm · t ${f0(+v('sp_ptp')*10)} มม. · รอยเชื่อม w ${f0(+v('sp_w')*10)} มม. · F<sub>EXX</sub> ${v('sp_fexx')} · f'c ${v('sp_fc')} ksc · h<sub>a</sub> ${v('sp_ha')} cm → ③ 🔄 ตรวจ · ✔ ใช้ · ดับเบิลคลิก 🔩 → popup รูปแบบ Bolt`;
        SEd.close(true); await sleep(60); }
      const tb=d.querySelector(`.sp-tpl[data-tpl="${tpl0}"]`); if(tb) tb.click(); await sleep(200);
      if(w.AnchorPoints&&w.AnchorPoints.state.list.length) w.AnchorPoints.clear();
      w.showAppTab('anchor'); await sleep(60); SS.step=170; SS.delay=900; }
  }catch(e){ console.log('v2.8 fig error',e&&e.stack); }
  /* ---------- v2.7 Assign ในแท็บแบบจำลอง · หน้าแก้ไข 3 ขั้น · Model ---------- */
  try{ const U=w.SupportUI, SEd=w.SupportEditor, SM=w.SupportModel; if(U&&SM&&SEd&&U.typeOptions){
      w.showAppTab('support'); await sleep(150); const tpl0=U._st.tpl;
      try{ w.localStorage.removeItem('spModels.v1'); w.localStorage.removeItem('spJoints.v1'); }catch(e){}
      d.querySelector('.sp-tpl[data-tpl="T1"]').click(); await sleep(250); U.compute(); await sleep(150);
      let L=U._st.last; const arm=L.an.model.members.find(m=>m.group==='arm')||L.an.model.members[0];
      EX.a_case=`แบบ T1 ค่าเริ่มต้น L1 = ${$('sp_p_L1').value} cm · L2 = ${$('sp_p_L2').value} cm · H = ${$('sp_p_H').value} cm · โหมดออกแบบอัตโนมัติ · หน้าตัดแขน ${arm.sec.name}`;
      FIG.a_bar=shot($('spMdlBar'));
      SEd.select('mem:'+arm.id); await sleep(120);
      const row=SEd.state().rows.filter(x=>x.k==='mem:'+arm.id).reduce((p,x)=>!p||x.v>p.v?x:p,null);
      FIG.a_mem=shot($('spAssign'));
      EX.a_mem=`แถบ Assign “Member ${arm.id} — แขน” แสดง ชนิด ${$('sp_t_arm').value} · ขนาด ${$('sp_s_arm').value} · ${$('sp_mat').value} · Ratio วิกฤตของ Member = ${row?f3(row.v):'—'} ${row&&row.v<=1?'✅':'❌'}`;
      const TO=U.typeOptions('arm'); EX.a_types=TO.map(o=>`${o.label}: ${o.sec?o.sec.name+' '+o.sec.w.toFixed(1)+' kg/m Ratio '+f3(o.ratio)+(o.ok?' ✅':' ❌'):'ไม่มีขนาดที่ผ่าน'}${o.cur?' (ใช้อยู่)':''}`).join(' · ');
      SEd.open('mem:'+arm.id,1); await sleep(150); const p1=d.querySelector('#seFull .se-st[data-st="1"]'); FIG.a_step1=shot(p1); SEd.close(true); await sleep(60);
      const PN=L.an.model.plates.map(p=>p.node), PS=PN.map(n=>U.plateOptions(n)), PI=PS.reduce((b,P,i)=>Math.max(...P.map(o=>o.Tanc))>Math.max(...PS[b].map(o=>o.Tanc))?i:b,0), PO=PS[PI];
      EX.a_plate=`แผ่น ${PN[PI]}: `+PO.map(o=>`${o.n} ดอก/แถว → T ${f0(o.Tanc)} kg/ดอก, V ${f0(o.Vanc)} kg/ดอก${o.s!=null?', s = '+f1(o.s)+' cm'+(o.sOk?'':' ❌ < 6d'):''}, Ratio แผ่น ${f3(o.ratio)}${o.cur?' (ใช้อยู่)':''}`).join(' · ');
      SEd.select(null); await sleep(60);
      /* popup Model */
      SM.openPop(2); await sleep(150); const nm=$('smName'); nm.value='ขาแขวนรางเคเบิล ชั้น 2 แนว A'; nm.dispatchEvent(new w.Event('input',{bubbles:true}));
      FIG.mp_s2=shot(d.querySelector('#smPop .sm-box'));
      SM.popGo(3); await sleep(80); const rec=SM.saveModel(false); await sleep(80);
      const r=rec&&rec.snap.result;
      EX.mp_case=`แท็บ 📝 ป้อนค่า → 0. รูปแบบ คลิก “แบบ 1” → ป้อนค่าในแท็บ 1 → 💾 บันทึก Model ชื่อ “${rec?rec.name:''}” · L1 ${$('sp_p_L1').value} · L2 ${$('sp_p_L2').value} · H ${$('sp_p_H').value} cm · แรงปลายแขนตามตาราง Load Case`;
      EX.mp_save=r?`💾 บันทึกแล้ว → ผลล่าสุด ${r.ok?'✅ ผ่าน':'❌ ไม่ผ่าน'} ${r.n} รายการ · Ratio สูงสุด ${f3(r.max)} · เก็บ ${Object.keys(rec.snap.vals).length} ช่องค่า + ${rec.snap.ld.length} ช่องแรง`:'';
      SM.closePop(); const L1=$('sp_p_L1'), l10=L1.value; L1.value='80'; L1.dispatchEvent(new w.Event('input',{bubbles:true})); await sleep(300); U.compute(); await sleep(100);
      SM.loadModel(rec.id,true); await sleep(250);
      EX.mp_load=`แก้ L1 เป็น 80 cm (ยังไม่บันทึก) → 📂 Model ที่บันทึกไว้ → 📂 เปิดแก้ไข “${rec.name}” → L1 กลับเป็น ${$('sp_p_L1').value} cm และค่าอื่น ๆ ตามที่บันทึก`;
      SM.openLib('m'); await sleep(80); FIG.mp_lib=shot(d.querySelector('#smLib .sm-box')); SM.closeLib();
      L=U._st.last; const jt=L.an.model.joints[0]; if(jt){ SEd.select('mem:'+jt.member,jt.node); await sleep(80); const jr=SM.saveJoint('Gusset ขาแขวน T1 มาตรฐาน');
        EX.mp_joint=jr?`คลิก 🔩 ${jt.label} → 💾 บันทึกจุดต่อนี้ “${jr.name}” (${jr.sum}) → เปิด Model แบบ T3 แล้ว 📂 ใช้กับ Model นี้ → ได้ Bolt ${jr.vals.sp_bn}-${jr.vals.sp_bd} หนา ${(jr.vals.sp_btp*10).toFixed(0)} มม. 🔒`:'';
        SEd.select(null); }
      try{ w.localStorage.removeItem('spModels.v1'); w.localStorage.removeItem('spJoints.v1'); }catch(e){}
      L1.value=l10; L1.dispatchEvent(new w.Event('input',{bubbles:true})); await sleep(150);
      const tb=d.querySelector(`.sp-tpl[data-tpl="${tpl0}"]`); if(tb) tb.click(); await sleep(200);
      w.showAppTab('anchor'); await sleep(60); }
  }catch(e){ console.log('v2.7 fig error',e&&e.stack); }
  /* ---------- v2.6 แผ่นรวม A + D · ดับเบิลคลิกแก้ไขทางเลือก ---------- */
  try{ const U=w.SupportUI, SEn=w.SupportEngine; if(U&&U.mergeInfo){
      w.showAppTab('support'); await sleep(150); const tpl0=U._st.tpl;
      d.querySelector('.sp-tpl[data-tpl="T1"]').click(); await sleep(250);
      const hEl=$('sp_p_H'), h0=hEl.value, g0=U.mergeInfo().gap;
      hEl.value='20'; hEl.dispatchEvent(new w.Event('input',{bubbles:true})); await sleep(300); U.compute(); await sleep(150);
      const mi=U.mergeInfo(), L=U._st.last, p=L.pcs[0];
      if(p&&p.merged){ const c=p.w.combo, RA=L.an.res[c.id].reactions.A, RD=L.an.res[c.id].reactions.D, yc=p.pl.yc, pc=p.w.pc;
        EX.m_case=`T1 แขน ${L.mcs[0].m.sec.name} + Tie · L1 = ${$('sp_p_L1').value} cm · L2 = ${$('sp_p_L2').value} cm · ลด H จาก ${h0} เป็น <b>20 cm</b> · แผ่น A ${L.cfg.plate.B}×${L.cfg.plate.N} cm @ y = 0 · แผ่น D ${L.cfg.plate2.B}×${L.cfg.plate2.N} cm @ y = 20`;
        EX.m_gap=`เดิม H ${h0} cm: g = ${g0.toFixed(1)} cm (แยกได้) → H 20 cm: g = max(0 − ${L.cfg.plate.N}/2, 20 − ${L.cfg.plate2.N}/2) − min(0 + ${L.cfg.plate.N}/2, 20 + ${L.cfg.plate2.N}/2) = <b>${mi.gap.toFixed(1)} cm</b> → ซ้อนกัน ใช้แผ่นรวมอัตโนมัติ · ชิ้นส่วนครอบ y = ${mi.lo.toFixed(1)} ถึง ${mi.hi.toFixed(1)} cm → y<sub>c</sub> = ${yc.toFixed(2)} cm`;
        EX.m_combo=c.id+' '+(c.name||'');
        EX.m_sum=`A: R<sub>x</sub> ${f0(RA.Rx)}, R<sub>y</sub> ${f0(RA.Ry)}, M ${f0(RA.Mz||0)} · D: R<sub>x</sub> ${f0(RD.Rx)}, R<sub>y</sub> ${f0(RD.Ry)}, M ${f0(RD.Mz||0)} → P = ${f0(RA.Rx)} + (${f0(RD.Rx)}) = ${f0(p.w.pf.P)} kg · V = |${f0(RA.Ry)} + ${f0(RD.Ry)}| = ${f0(p.w.pf.V)} kg · M = |${f0((RA.Mz||0)+(RD.Mz||0))} − [(0 − ${yc.toFixed(2)})×${f0(RA.Rx)} + (20 − ${yc.toFixed(2)})×(${f0(RD.Rx)})]| = <b>${f0(p.w.pf.M)} kg·cm</b> (= H×R<sub>x</sub> = 20 × ${f0(Math.abs(RD.Rx))} แรงคู่ Tie–แขน)`;
        EX.m_res=`${p.pl.B}×${p.pl.N} cm · Anchor ${2*p.pl.nPerRow} ดอก · T<sub>u</sub> แถวดึง ${f0(pc.Tu)} kg → ${f0(p.w.Tanc)} kg/ดอก · t<sub>b</sub> ${pc.tb.toFixed(3)} cm · t<sub>t</sub> ${pc.tt.toFixed(3)} cm → t<sub>req</sub> ${pc.treq.toFixed(3)} cm ≤ ${p.pl.tp} cm (${(p.pl.tp*10).toFixed(0)} มม.) · Ratio แผ่น ${f3(pc.ratio)} · รอยเชื่อม (วิกฤตที่ ${p.w.wc.part}) ${f3(p.w.wc.ratio)} ✅`;
        const C=U.mergeCompare(); EX.m_cmp=`แยก 2 แผ่น ${C.S.txt} Ratio ${f3(C.S.ratio)} · ${C.S.nA} ดอก · ${C.S.kg.toFixed(2)} kg  |  แผ่นรวม ${C.M.txt} Ratio ${f3(C.M.ratio)} · ${C.M.nA} ดอก · ${C.M.kg.toFixed(2)} kg`;
        FIG.m_cmp=shot($('spMergeCmp')); FIG.m_plan=svgFig('spSvg',560);
        $('spMergeCmp').querySelector('[data-spm="0"]').click(); await sleep(250);
        EX.m_split=`ได้ 2 แผ่นเดิม (${U._st.last.pcs.map(x=>x.node+' '+x.pl.B+'×'+x.pl.N).join(', ')}) แต่มีคำเตือน “ซ้อนกัน ${(-mi.gap).toFixed(1)} cm” ให้ลด N หรือเพิ่ม H`;
        $('sp_merge').value=''; }
      hEl.value=h0; hEl.dispatchEvent(new w.Event('input',{bubbles:true})); await sleep(200);
      const tb=d.querySelector(`.sp-tpl[data-tpl="${tpl0}"]`); if(tb) tb.click(); await sleep(200);
      w.showAppTab('anchor'); await sleep(60); }
    const AL=w.AnchorLayout, AE=w.AnchorEditor; if(AL&&AL.editOption&&AE){ w.update(); AL.designOptions(); await sleep(30); const S=AL.options();
      if(S&&S.list.length){ const i=Math.max(0,S.list.findIndex(o=>!o.auto)), o=S.list[i];
        AL.editOption(i); await sleep(60); FIG.o_edit=shot($('aeOptBar'));
        EX.o_edit=`ดับเบิลคลิกการ์ด “${o.pat} ${o.n}×${o.size} h<sub>ef</sub> ${f1(o.hef)} DCR ${f3(o.dcr)}” → หน้าแก้ไขเปิดด้วย ${o.n} × ${o.size} · ปรับค่าแล้วกด 🔄 ดู DCR ใหม่ · กด ↩ ยกเลิก กลับเป็นแบบเดิม หรือ ✔ ใช้ในแบบ`;
        const cb=[...$('aeOptBar').querySelectorAll('[data-aeb]')].find(b=>/ยกเลิก/.test(b.textContent)); if(cb) cb.click(); await sleep(40); if(AE.isOpen) AE.close(true);
        ($('lyOpts').querySelector('[data-opt="close"]')||{click(){}}).click(); } }
  }catch(e){ console.log('v2.6 fig error',e&&e.stack); }
  /* ---------- v2.9.5 เปิดงาน popup 2 ขั้น · h_ef อัตโนมัติ · ขนาด/h_ef เป็นรายการ · ตารางเบอร์ชิ้นส่วน ---------- */
  try{ const SM=w.SupportModel, AL=w.AnchorLayout, ev=(el,t)=>el.dispatchEvent(new w.Event(t,{bubbles:true}));
    w.showAppTab('support'); await sleep(150); const U=w.SupportUI, tpl0=U._st.last.cfg.tpl;
    if(SM&&SM.jobBar){ SM.jobBar(); FIG.sj_bar=shot($('ojBar'));
      SM.openJob(); await sleep(60); FIG.sj_pop1=shot($('ojPop').querySelector('.oj-box'));
      $('ojPop').querySelector('[data-oj="mode|new"]').click(); await sleep(40); $('ojTpl').value='T6'; $('ojName').value='ฟาร์มบางปลาม้า — Support ท่อดับเพลิง จุด 1'; FIG.sj_pop2=shot($('ojPop').querySelector('.oj-box'));
      const md0=U._st.mode; $('ojPop').querySelector('[data-oj="create"]').click(); await sleep(400);
      /* popup ตั้งค่างาน 2 ขั้น (เปิดต่อจาก ✔ สร้างงาน / ดับเบิลคลิกการ์ด) */
      if(SM.openWiz&&$('swPop')&&$('swPop').classList.contains('open')){ const wz=$('swPop'); FIG.sw1=shot(wz.querySelector('.sw-box'));
        wz.querySelector('[data-sw="next"]').click(); await sleep(120); FIG.sw2=shot(wz.querySelector('.sw-box'));
        const c=U._readCfg(); EX.sw_ex=`งาน “${SM.cur.name}” (${c.tpl}) · f'c ${c.fc} ksc · h<sub>a</sub> ${c.ha} cm · ${String(($('sp_mat')||{}).value).split(' ')[0]} · แผ่น ${c.plate?c.plate.B+'×'+c.plate.N:$('sp_pB').value+'×'+$('sp_pN').value} cm · Anchor ${2*(+$('sp_pn').value)} ดอก`;
        wz.querySelector('[data-sw="done"]').click(); await sleep(300); EX.sw_done=`✔ เสร็จ → โหมด ${U._st.mode==='check'?'✍️ ป้อนค่าเองและตรวจสอบ':U._st.mode} · บันทึกงาน ${SM.list().length} งาน`;
        const mb=d.querySelector(`#supportApp .sp-mode[data-mode="${md0}"]`); if(mb) mb.click(); await sleep(150); }
      SM.openJob('old'); await sleep(60); FIG.sj_pop3=shot($('ojPop').querySelector('.oj-box')); SM.closeJob();
      const L=U._st.last; EX.sj_ex=`สร้างงาน “${SM.cur.name}” → รูปแบบ ${L.cfg.tpl} · ${L.an.model.members.length} ชิ้นส่วน · บันทึกในรายการงาน ${SM.list().length} งาน`;
      w.DocCenter.open('dwg'); await sleep(350); const mk=$('dcView').querySelector('[data-mk]'); FIG.dw_mark=mk?shot(mk):'';
      EX.dw_mark=mk?[...mk.querySelectorAll('tbody tr')].map(tr=>tr.cells[0].textContent+' = '+tr.cells[1].childNodes[0].textContent.trim()).join(' · '):'-';
      w.DocCenter.close&&w.DocCenter.close();
      /* คืนค่ารายการงาน */
      try{ w.localStorage.removeItem('spModels.v1'); }catch(e){}
      const tb=d.querySelector(`.sp-tpl[data-tpl="${tpl0}"]`); if(tb) tb.click(); await sleep(250); }
    w.showAppTab('anchor'); await sleep(100);
    if(AL&&AL.hefStd){ const keep={t:$('anchorType').value,z:$('anchorSize').value,h:$('hef').value,ha:$('ha').value};
      const rows=['M10','M12','M16','M20'].map(z=>{ const a=AL.hefStd('Adhesive',z,30), c=AL.hefStd('Castin',z,30), m=AL.hefStd('Mechanical',z,30); return `<tr><td>${z}</td><td>${a.da}</td><td>${f1(a.raw)} → <b>${f1(a.hef)}</b></td><td>${f1(c.raw)} → <b>${f1(c.hef)}</b></td><td>${f1(m.raw)} → <b>${f1(m.hef)}</b></td></tr>`; }).join('');
      EX.hef_tbl=`<table class="hp-tbl"><tr><th>ขนาด</th><th>d<sub>a</sub> (cm)</th><th>Adhesive 8d<sub>a</sub></th><th>Cast-in 12d<sub>a</sub></th><th>Mechanical 6d<sub>a</sub></th></tr>${rows}</table>`;
      const set=(id,v)=>{ $(id).value=v; ev($(id),'input'); ev($(id),'change'); };
      set('anchorType','Adhesive'); set('ha','30'); set('anchorSize','M16'); await sleep(80); FIG.hef_auto=shot($('hefStdHint')); EX.hef_ex=`M16 Adhesive h<sub>a</sub> 30 cm → h<sub>ef</sub> = ${$('hef').value} cm`;
      set('hef','15'); await sleep(40); FIG.hef_man=shot($('hefStdHint'));
      const AE=w.AnchorEditor; if(AE){ set('anchorSize','M12'); await sleep(60); AE.select(null); AE.open(); await sleep(80); $('aeProps').querySelector('[data-aest="1"]').click(); await sleep(120);
        const lst=$('aeProps').querySelector('[data-aest-p="1"] .ao-list'); FIG.ao_list=lst?shot(lst):'';
        const r=lst?[...lst.querySelectorAll('.ao-row')].map(x=>x.dataset.aeopt.split('|')[1]+' '+x.querySelector('.r-ok,.r-ng').textContent.trim()).join(' · '):'-'; EX.ao_list=r; AE.close(true); await sleep(40); }
      set('anchorType',keep.t); set('ha',keep.ha); set('anchorSize',keep.z); set('hef',keep.h); await sleep(80); }
  }catch(e){ console.log('v2.9.5 fig error',e&&e.stack); }
  /* ---------- v2.5 ป้ายคำอธิบายคำสั่ง ---------- */
  try{ const pb=[...d.querySelectorAll('button')].find(b=>/พิมพ์รายการคำนวณ Support/.test(b.textContent)); if(w.UITips&&pb){ w.UITips.scan(d); w.UITips.show(pb); const tb=$('uiTip'); FIG.tip=tb?`<div class="hp-shot" inert><div class="ui-tip" style="position:static;display:inline-block">${tb.innerHTML}</div></div>`:''; EX.tip_n=d.querySelectorAll('[data-tip]').length; w.UITips.hide(); } }catch(e){}
  /* ---------- figure: dual card / materials ---------- */
  FIG.dual=svgFig('dualPlan',520);
  { const db=d.querySelector('#dualCard .dual-bar'); FIG.dual_bar=db?shot(db):''; }
  /* v2.4: ภาษา ไทย/อังกฤษ */
  if(w.I18N){ w.I18N.set('en'); await sleep(120);
    EX.i18n_tabs=[...d.querySelectorAll('.app-tab')].map(b=>b.textContent.trim()).join(' · ');
    EX.i18n_status=(($('langStatus')||{}).textContent||'').trim(); FIG.lang_bar=shot($('langBar'));
    EX.i18n_n=w.I18N.stats.nodes; w.I18N.set('th'); await sleep(60); }
  const mt=$('matDetA'); EX.mat_rows=mt?mt.querySelectorAll('tr').length:0;
  /* v2.9.5 ปุ่มเดียวแก้ทุกปัญหา (ทำท้ายสุด เพราะเปลี่ยนค่าหน้า Anchor) */
  try{ const AE=w.AnchorEditor, AL=w.AnchorLayout, ev=(el,t)=>el.dispatchEvent(new w.Event(t,{bubbles:true})), set=(id,v)=>{ $(id).value=v; ev($(id),'input'); ev($(id),'change'); };
    if(AE&&AE.fixAll){ w.showAppTab('anchor'); await sleep(100); set('anchorType','Adhesive'); set('ha','30'); set('anchorSize','M10'); await sleep(60); set('hef','6'); await sleep(60); AL.setLock('size',true); AL.setLock('hef',true);
      [...d.querySelectorAll('#lcTable tbody tr')].forEach((r,i)=>{ r.querySelector('.lc-Nua').value=i?1100:1500; r.querySelector('.lc-Vua').value=i?700:600; ev(r.querySelector('.lc-Nua'),'input'); }); w.update&&w.update(); await sleep(100);
      AE.select(null); AE.open(); await sleep(150); const bad=$('aeRatio'); FIG.fix0=bad?shot(bad):''; const A0=w.calculateAll();
      const fb=bad&&bad.querySelector('[data-ae="fixall"]'); if(fb){ fb.click(); await sleep(400); } const A1=w.calculateAll(); FIG.fix1=shot($('aeRatio'));
      const mx=A=>Math.max(...A.list.map(x=>x.dcr)).toFixed(3); EX.fix_ex=`M10 h<sub>ef</sub> 6 cm (ล็อกขนาด/h<sub>ef</sub>) · N<sub>ua</sub> 1500/1100 kg · V<sub>ua</sub> 600/700 kg → DCR ${mx(A0)} ❌ → กดปุ่มเดียว → ${$('anchorSize').value} h<sub>ef</sub> ${$('hef').value} cm · DCR ${mx(A1)} ${A1.allOk?'✅ ผ่านทุก Load Case':'❌'}`;
      AE.close(true); }
  }catch(e){ console.log('v2.9.5 fixall fig error',e&&e.stack); }
  /* v2.9.5 ชนิดน้ำหนักต่อจุด: ท่อดับเพลิง */
  try{ const ev=(el,t)=>el.dispatchEvent(new w.Event(t,{bubbles:true})); w.showAppTab('support'); await sleep(150);
    const tb=d.querySelector('.sp-tpl[data-tpl="T1"]'); if(tb){ tb.click(); await sleep(300); }
    const sel=d.querySelector('#spLoads select.sp-ldt[data-k="P"]');
    if(sel){ sel.value='pipe'; ev(sel,'change'); await sleep(100); let tr=d.querySelector('#spLoads tr.sp-ldp[data-k="P"]'); const F=f=>d.querySelector(`#spLoads tr.sp-ldp[data-k="P"] .sp-ldf[data-f="${f}"]`);
      F('pipe').value='4in'; ev(F('pipe'),'change'); F('n').value='2'; ev(F('n'),'input'); F('span').value='4'; ev(F('span'),'input'); await sleep(400); tr=d.querySelector('#spLoads tr.sp-ldp[data-k="P"]');
      { const dt=tr.querySelector('details.sp-ptd'); if(dt){ dt.open=true; await sleep(60); FIG.ld_tbl=shot(dt); dt.open=false; await sleep(60); } }
      FIG.ld_pipe=shot($('spLoads').closest('table')); const q=w.SupportUI._st.last.cfg.loads.P;
      EX.ld_pipe=`T1 จุด P: ท่อ 4" Sch 40 × 2 ท่อ ระยะแขวน 4 ม. → ${tr.querySelector('.sp-ldw').textContent.replace(/\s+/g,' ').trim()} · เข้าการคำนวณ D ${q.D} / L ${q.L} kg`;
      { const L=w.SupportUI._st.last, f=L.cfg.fp, mc=(L.mcs||[]).map(x=>x.chk&&(x.m.id+' '+x.chk.combo+' DCR '+x.chk.ratio.toFixed(3))), lr=w.SupportUI.lcRows(0);
        EX.ld_cb=`ชุดที่เลือกอัตโนมัติ: โครงเหล็ก = ${w.SupportUI.CBSET_T.find(x=>x[0]===f.S)[1]} · แผ่นยึด/Bolt/Anchor = ${w.SupportUI.CBSET_T.find(x=>x[0]===f.B)[1]} → จุด P: NF = 5 × ${f.pts[0].W.toFixed(1)} + 113.4 = ${f.pts[0].nf.toFixed(1)} kg เทียบ 1.2D+1.6L ของท่อ = ${f.pts[0].lr.toFixed(1)} kg · Member: ${mc.slice(0,2).join(' · ')} · แรงส่งหน้า Anchor: ${lr.map(x=>x.name+' N<sub>ua</sub> '+x.Nua+' / V<sub>ua</sub> '+x.Vua+' kg').join(' · ')}`;
        FIG.ld_cb=shot(d.querySelector('#spLoads tr.sp-cbrow')); }
      const s2=d.querySelector('#spLoads select.sp-ldt[data-k="P"]'); s2.value='gen'; ev(s2,'change'); await sleep(200); }
  }catch(e){ console.log('v2.9.5 load fig error',e&&e.stack); }
  /* v2.9.5 ตัวอย่างจริง: Support แบบ 6 ค่าเริ่มต้น → 🚀 ส่งไป Anchor → 🛠️ ปุ่มเดียว → ⇄ ส่งแผ่นกลับ Support */
  try{ const SS=w.SupportSend, AE=w.AnchorEditor, U=w.SupportUI;
    if(SS&&AE&&AE.fixAll){ w.showAppTab('support'); await sleep(150); const t6=d.querySelector('.sp-tpl[data-tpl="T6"]'); if(t6) t6.click(); await sleep(300); U.compute(); await sleep(150);
      const pl=()=>['sp_pB','sp_pN','sp_ptp'].map(i=>$(i).value), p0=pl();
      SS.step=0; SS.delay=0; SS.open(0); await sleep(200); const okb=$('ssPop').querySelector('[data-ss="ok"]'); okb.click(); await sleep(700);
      const A0=w.calculateAll(), sz0=$('anchorSize').value, mx=A=>A.list.map(x=>x.lc.name.split(/[:\s]/)[0]+' '+x.dcr.toFixed(3)).join(' · ');
      AE.select&&AE.select(null); AE.open(); await sleep(200); const R=AE.fixAll(); await sleep(400); const A1=w.calculateAll(), sz1=$('anchorSize').value; AE.close(false); await sleep(300);
      w.showAppTab('support'); await sleep(200); const p1=pl();
      EX.fix6=`แบบ 6 ค่าเริ่มต้น → 🚀 ส่งไป Anchor: ${sz0} · DCR ${mx(A0)} ${A0.allOk?'✅':'❌'} → กด 🛠️ ปุ่มเดียว → ${sz1} · DCR ${mx(A1)} ${A1.allOk?'✅ ผ่านทุก Load Case':'❌'} · เปลี่ยน: ${(R.changes||[]).join(' · ')} · แผ่นในหน้า Support ${p0[0]}×${p0[1]}×${p0[2]} → <b>${p1[0]}×${p1[1]}×${p1[2]} cm</b> (⇄ ส่งกลับอัตโนมัติ)`; }
  }catch(e){ console.log('v2.9.5 fix6 fig error',e&&e.stack); }
  /* v2.9.7 ตัวอย่างจริง: แบบ 6 ยึดข้างคาน คสล. 20×40 · y_t = 15 cm · EP · สูตรในช่องตัวเลข · ✏️ กำหนดเอง */
  try{ const U=w.SupportUI, SE=w.SupportEngine, CI=w.CustomInput, ev=(el,t)=>el.dispatchEvent(new w.Event(t,{bubbles:true}));
    w.showAppTab('support'); await sleep(150); const t6=d.querySelector('.sp-tpl[data-tpl="T6"]'); if(t6) t6.click(); await sleep(300);
    U.setMounts('T6',[{type:'rcBeam',pos:'side',b:20,h:40,yt:15}]); U.compute(); await sleep(250);
    FIG.t6_yt=svgFig('spSvg',640); FIG.ep_f=shot($('spParams'));
    const L=U._st.last, m=SE.mountOf(L.cfg,0), pl=L.pcs[0].pl, mc=SE.mountConcrete(m,'wall',pl,{ha:L.cfg.ha,cedge:L.cfg.cedge});
    const p=L.cfg.p; EX.t6_geo=`a = ${p.a} · H = ${p.H} · Lb = ${p.Lb} · L = ${p.L} → EP = L − Lb = ${p.L} − ${p.Lb} = <b>${p.L-p.Lb} cm</b>`;
    U.sendToAnchor(0); await sleep(400); const B=w.getBolts(), ys=B.map(b=>b.y), H=parseFloat($('panelH').value);
    EX.t6_yt=`คาน คสล. 20×40 · แผ่น ${pl.B}×${pl.N} cm · y<sub>t</sub> = 15 cm → ${mc.h} · ส่งไปหน้า Anchor: แผงคอนกรีต ${$('panelW').value}×${H} cm · ศูนย์แผ่น y = h/2 − y<sub>t</sub> = 20 − 15 = <b>${mc.cy} cm</b> · Anchor y = ${ys.map(v=>v.toFixed(1)).join(', ')} cm → c<sub>a,บน</sub> = H/2 − y<sub>max</sub> = ${(H/2-Math.max(...ys)).toFixed(1)} cm · c<sub>a,ล่าง</sub> = H/2 + y<sub>min</sub> = ${(H/2+Math.min(...ys)).toFixed(1)} cm`;
    w.showAppTab('support'); await sleep(150);
    if(CI){ EX.expr=['2*45+10','300/2','1.2^2','(2+3)*4','40-15','7.5×2'].map(x=>`${x} = <b>${CI.evalExpr(x)}</b>`).join(' · ');
      CI.openDlg('tp',$('sp_ptp'),()=>{}); await sleep(60); const dg=$('ceDlg'); FIG.ce_dlg=dg?shot(dg.querySelector('.ce-box')):''; CI.closeDlg();
      CI.openDlg('asize',$('anchorSize'),()=>{}); await sleep(60); const dg2=$('ceDlg'); FIG.ce_asz=dg2?shot(dg2.querySelector('.ce-box')):''; CI.closeDlg();
      const sel=$('sp_ptp'); FIG.ce_sel=sel?`<div class="hp-shot" inert><ul class="hp-optl">${[...sel.options].slice(-4).map(o=>`<li>${o.textContent}</li>`).join('')}</ul></div>`:''; }
    U.mountOpen(0); await sleep(120); const mp=$('spMountPop'); FIG.mnt_pop7=mp?shot(mp.querySelector('.spm-box')):''; U.mountClose();
    U.setMounts('T6',[]); U.compute(); await sleep(150);
  }catch(e){ console.log('v2.9.7 fig error',e&&e.stack); }
  /* v2.9.8 ตัวอย่างจริง: เลือกหลายชิ้น/ลาก/Grid · วิธีออกแบบ ASD 89 (ค่าเริ่มต้น) · ชุดแรง Anchor · φ · รายการคำนวณ · Title block แบบ */
  try{ const PS=w.PartSelect, AE=w.AnchorEditor, U=w.SupportUI, SE=w.SupportEngine, DC=w.DocCenter, ev=(el,t)=>el.dispatchEvent(new w.Event(t,{bubbles:true}));
    w.showAppTab('anchor'); await sleep(250);
    if(PS){ PS.setGrid&&PS.setGrid({gx:2.5,gy:2.5,show:true,snap:true,mode:'box'}); const bb=w.getBolts().map(b=>+b.y), ym=(Math.min(...bb)+Math.max(...bb))/2; const ks=PS.boxSelect(-200,-200,200,200); await sleep(120);
      FIG.ps_bar=shot($('psBar')); const pl=$('dualPlan')&&$('dualPlan').querySelector('.ae-hit')?'dualPlan':'diagram'; FIG.ps_sel=svgFig(pl,560,true);
      EX.ps_sel=`กรอบ ▭ ลากครอบทั้งแผ่น → เลือก ${ks.length} ชิ้น (${ks.join(', ')}) · Grid X = Y = 2.5 cm · Snap เปิด`; PS.clear&&PS.clear(); }
    /* φ ของ Anchor: ACI 318-25 (ค่าเริ่มต้น) เทียบทางเลือก วสท. — ตัวอย่างค่าเริ่มต้นของโปรแกรม */
    { const ps=$('phiSrc'); if(ps){ const A0=w.calculateAll(), P0=w.eval('phiSet')($('anchorType').value);
        FIG.phi_src=shot(ps.closest('.field')); ps.value='EIT'; ev(ps,'change'); await sleep(300); const A1=w.calculateAll(), P1=w.eval('phiSet')($('anchorType').value);
        const mx=A=>Math.max(...A.list.map(x=>x.dcr)).toFixed(3);
        EX.phi=`${$('anchorType').value} ${$('anchorSize').value} h<sub>ef</sub> ${$('hef').value} cm · ACI 318-25: φ เหล็กดึง ${P0.steelT} · φ breakout ${P0.breakoutT} · φ pryout ${P0.pryout} → DCR สูงสุด <b>${mx(A0)}</b> · ทางเลือก วสท.: ${P1.steelT} · ${P1.breakoutT} · ${P1.pryout} → DCR <b>${mx(A1)}</b>`;
        ps.value='ACI25'; ev(ps,'change'); await sleep(250); } }
    /* วิธีออกแบบ: แบบ 1 ค่าเริ่มต้น ASD 89 เทียบ 360-22 LRFD */
    w.showAppTab('support'); await sleep(150); const t1=d.querySelector('.sp-tpl[data-tpl="T1"]'); if(t1){ t1.click(); await sleep(300); }
    const sm=$('sp_method'), sa=$('sp_aset'); if(sm&&sa){ sm.value='ASD89'; sa.value='TH'; ev(sm,'change'); await sleep(400); } U.compute(); await sleep(250);
    if(sm&&sa){ FIG.meth_card=shot(sm.closest('.card')?sm.closest('.field').parentNode:sm.closest('.field'));
      let L=U._st.last; const g=L.mcs.filter(x=>x.chk).sort((a,b)=>b.chk.ratio-a.chk.ratio)[0];
      const asd=`${g.m.id} ${(g.m.sec&&g.m.sec.name)||g.m.sec} · ${g.chk.combo} · ${g.chk.govern||''} = <b>${g.chk.ratio.toFixed(3)}</b>`, cbA=L.an.combos.map(c=>c.id).join(', ');
      FIG.meth_blk=`<div class="hp-shot" inert>${U.methodBlock(L.cfg)}</div>`;
      const step=(g.chk.steps||[]).slice(0,6).map(x=>x.t+(x.v?' = '+x.v:'')).join(' · ').replace(/<[^>]+>/g,'');
      sm.value='LRFD'; ev(sm,'change'); await sleep(400); L=U._st.last; const g2=L.mcs.filter(x=>x.chk).sort((a,b)=>b.chk.ratio-a.chk.ratio)[0];
      EX.meth=`แบบ 1 ค่าเริ่มต้น · ASD 89 (ชุดแรงใช้งาน + Anchor กำลังประลัย ${cbA}): ${asd} · เปลี่ยนเป็น 360-22 LRFD → ชุดแรง ${L.an.combos.map(c=>c.id).join(', ')} โหลดทันที: ${g2.m.id} · ${g2.chk.combo} = <b>${g2.chk.ratio.toFixed(3)}</b>`;
      sm.value='ASD89'; ev(sm,'change'); await sleep(400); }
    /* ตรวจมือ ASD 89 — H-200×100×5.5×8, F_y 2,400 ksc, P = 3 t, M = 600 kg-m, L = 3 m */
    { const sec=SE.SECTIONS['H-200x100x5.5x8'], r=SE.memberCheckASD89(sec,{Fy:2400,Fu:4000},{Nt:0,Nc:3000,M:60000,V:800,L:300},{kind:'frame',K:1,kLb:1,Cb:1});
      const E=2040000, Cc=Math.sqrt(2*Math.PI**2*E/2400), klr=300/sec.ry, Fa=12*Math.PI**2*E/(23*klr*klr), fa=3000/sec.A, Fb=r.phiMn/sec.Sx, fb=60000/sec.Sx;
      EX.asd89=`A = ${f1(sec.A)} cm² · r<sub>y</sub> = ${(+sec.ry).toFixed(2)} cm · KL/r = 300/${(+sec.ry).toFixed(2)} = ${f1(klr)} &gt; C<sub>c</sub> = √(2π²E/F<sub>y</sub>) = √(2π²×2,040,000/2,400) = ${f1(Cc)} → E2-2: F<sub>a</sub> = 12π²E/(23(KL/r)²) = <b>${f0(Fa)} ksc</b> · f<sub>a</sub> = 3,000/${f1(sec.A)} = ${f1(fa)} ksc · F1-8: F<sub>b</sub> = 843,700C<sub>b</sub>/(L<sub>b</sub>d/A<sub>f</sub>) ≤ 0.60F<sub>y</sub> → <b>${f0(Fb)} ksc</b> · f<sub>b</sub> = 60,000/${f1(sec.Sx)} = ${f1(fb)} ksc · f<sub>a</sub>/F<sub>a</sub> = ${(fa/Fa).toFixed(3)} &gt; 0.15 → H1-1 (C<sub>m</sub> 0.85) = <b>${r.ratio.toFixed(3)} ≤ 1.0 ✅ ผ่าน</b>`; }
    /* รายการคำนวณ: รูปแบบตัวอักษร · การจัดหน้า · Title block รายการคำนวณ · Title block แบบ */
    if(DC){ DC.open('calc'); await sleep(600); const og=k=>{ const e=d.querySelector(k); return e?e.closest('.dc-og'):null; };
      FIG.dc_rs=shot(d.querySelector('.dc-rsg')); FIG.dc_tbpos=shot(og('[data-dco="tbpos"]')); FIG.dc_flow=shot(d.querySelector('.dc-flowg'));
      const shs=[...$('dcView').querySelectorAll('.dc-sheet')]; EX.dc=`แบบ 1 ค่าเริ่มต้น → รายการคำนวณ ${shs.length} หน้า · หัวข้อ ${$('dcView').querySelectorAll('h2.dc-h').length} บท เลขอัตโนมัติ 1, 1.1, 1.1.1 · Sarabun 10.5 pt สีดำ`;
      DC.open('dwg'); await sleep(700); const T=d.querySelector('.dc-tb2f');
      const setF=async(k,v)=>{ const e=d.querySelector('.dc-tb2f [data-dctb="'+k+'"]'); if(e){ e.value=v; ev(e,'change'); await sleep(250); } };
      await setF('owner','บริษัท ตัวอย่าง จำกัด'); await setF('loc','ต.บางปลาม้า อ.บางปลาม้า จ.สุพรรณบุรี'); await setF('job','J-2569-001');
      const sh=$('dcView').querySelector('.dc-sheet.dc-tb2'), tb=sh?sh.querySelector('.tb2'):null;
      FIG.tb2=tb?`<div class="hp-shot" inert><div class="dc-dwg dc-tb2" style="position:relative;width:34mm;height:250mm;--k:1;background:#fff">${tb.outerHTML.replace('class="tb2"','class="tb2" style="top:0;right:0;bottom:0"')}</div></div>`:'';
      const f=d.querySelector('.dc-tb2f'); if(f){ f.open=true; FIG.tb2_form=shot(f); }
      EX.tb2=`กระดาษ A3 → แถบขวากว้าง 22.5 mm (k = 1.00) · A4 → k = 0.71 แถบ max(20, 22.5k) = 20 mm · ${$('dcView').querySelectorAll('.dc-sheet.dc-tb2').length} แผ่นแบบ เลขแผ่น S-01 … อัตโนมัติ`;
      await setF('owner',''); await setF('loc',''); await setF('job',''); DC.close&&DC.close(); }
    /* 9ค.8 แรงกระทำ + ผลวิเคราะห์ใน 2D/3D + ตรวจมือ (T2 คานยื่น, T5 แขนสองข้าง) */
    { w.showAppTab('support'); await sleep(200); const tb=k=>{ const b=d.querySelector('.sp-tpl[data-tpl="'+k+'"]'); if(b) b.click(); };
      tb('T2'); await sleep(300); const mb=d.querySelector('.sp-dg[data-dg="M"]'); if(mb) mb.click(); await sleep(120);
      let L=U._st.last, cid=U._st.combo, c=L.an.combos.find(x=>x.id===cid), fD=SE.comboFactor(c,'D'), fL=SE.comboFactor(c,'L'), q=L.cfg.loads.P, P=fD*q.D+fL*q.L;
      FIG.ld2d=svgFig('spSvg',640);
      FIG.ld3d=png3s(L.cfg,L.an,L.pcs,'3D แรงกระทำ + Reaction + M','front',U.overlay(L.cfg,L.an,cid,{dg:'M',loads:true,react:true}));
      const md=L.an.model, nd=id=>md.nodes.find(n=>n.id===id), arm=nd('C').x-nd('A').x, w2=L.cfg.sw?fD*md.members[0].sec.w/100:0, R=L.an.res[cid].reactions.A;
      EX.ld_t2=`T2 คานยื่น ชุด ${cid} (${fD}D + ${fL}L): P = ${fD}×${q.D} + ${fL}×${q.L} = <b>${f0(P)} kg ↓</b> ที่ปลาย C · ระยะ ${arm} cm · น้ำหนักโครง w = ${w2.toFixed(4)} kg/cm<br>`+
        `R<sub>Ay</sub> = P + wL = ${f0(P)} + ${(w2*arm).toFixed(1)} = <b>${(P+w2*arm).toFixed(1)} kg ↑</b> (โปรแกรม ${R.Ry.toFixed(1)}) · M<sub>A</sub> = P×L + wL²/2 = ${f0(P)}×${arm} + ${(w2*arm*arm/2).toFixed(0)} = <b>${f0(P*arm+w2*arm*arm/2)} kg-cm = ${((P*arm+w2*arm*arm/2)/100).toFixed(1)} kg-m</b> (โปรแกรม ${(Math.abs(R.Mz)/100).toFixed(1)} kg-m) ✔`;
      tb('T5'); await sleep(300); L=U._st.last; cid=U._st.combo; c=L.an.combos.find(x=>x.id===cid); fD=SE.comboFactor(c,'D'); fL=SE.comboFactor(c,'L');
      const q1=L.cfg.loads.P, q2=L.cfg.loads.P2, P1=fD*q1.D+fL*q1.L, P2=fD*q2.D+fL*q2.L, m5=L.an.model, n5=id=>m5.nodes.find(n=>n.id===id), a1=n5('C').x-n5('B').x, a2=n5('B').x-n5('E').x, R5=L.an.res[cid].reactions.A;
      EX.ld_t5=`T5 แขนสองข้าง: P = ${f0(P1)} kg ที่ +${a1} cm · P2 = ${f0(P2)} kg ที่ −${a2} cm → M<sub>A</sub> = ${f0(P1)}×${a1} − ${f0(P2)}×${a2} = <b>${((P1*a1-P2*a2)/100).toFixed(1)} kg-m</b> (น้ำหนักแขนสองข้างหักล้างกัน · โปรแกรม ${(Math.abs(R5.Mz)/100).toFixed(1)}) · R<sub>Ay</sub> = ${f0(P1)} + ${f0(P2)} + น้ำหนักโครง = ${R5.Ry.toFixed(1)} kg ✔`;
      tb('T2'); await sleep(200); }
    /* 9ง. v2.9.9 จุดยึดคอนกรีต (คลิกแก้ในรูป) + การดึงแรงออกแบบจากผลวิเคราะห์ (Traceability) — T1 ค่าจริงหน้างาน */
    { const tb=k=>{ const b=d.querySelector('.sp-tpl[data-tpl="'+k+'"]'); if(b) b.click(); };
      tb('T1'); await sleep(300); const keep=JSON.parse(JSON.stringify(U.mountsOf('T1')));
      U.mountEdit(0,{type:'rcCol'}); await sleep(250); U.mountEdit(0,{b:30}); await sleep(150); U.mountEdit(0,{h:30}); await sleep(300);
      let L=U._st.last; const pA=L.pcs[0], pD=L.pcs[1], mA=SE.mountConcrete(pA.mnt,pA.face,pA.pl,{ha:L.cfg.ha,cedge:L.cfg.cedge}), mD=SE.mountConcrete(pD.mnt,pD.face,pD.pl,{ha:L.cfg.ha,cedge:L.cfg.cedge}), ca=SE.mountCa(mA,pA.face,pA.pl);
      const tmp=d.createElement('div'); tmp.className='sp-assign'; tmp.innerHTML=U.mountForm(0); d.body.appendChild(tmp); FIG.mte=shot(tmp); tmp.remove();
      FIG.mt2d=svgFig('spSvg',640);
      const xm=Math.max(...SE.anchorLayout(pA.face,pA.pl).map(a=>Math.abs(a.x)));
      EX.mt_ca=`จุด A = เสา คสล. ${mA.W}×${mA.ha} cm, แผ่น B = ${pA.pl.B} cm: c = (b − B)/2 = (${mA.W} − ${pA.pl.B})/2 = ${mA.c} cm (ขอบแผ่น→ผิวเสา) · Anchor x<sub>max</sub> = ${xm} cm → <b>c<sub>a,x</sub> = b/2 − x<sub>max</sub> = ${mA.W/2} − ${xm} = ${ca.cx} cm</b> · c<sub>a,min</sub> = ${ca.min} cm · ส่งหน้า Anchor: แผงคอนกรีต ${mA.W}×${+mA.H.toFixed(1)} cm, h<sub>a</sub> = ${mA.ha} cm · จุด D (ผนัง) ยังใช้ระยะขอบ ${mD.c} cm → ${mD.W}×${mD.H} cm (ไม่ถูกทับ)`;
      U.setMounts('T1',keep); U.compute(); await sleep(300);
      /* Traceability T1 (LRFD + ชุด Anchor วสท.) */
      const ms=$('sp_method'), m0=ms.value; ms.value='LRFD'; ms.dispatchEvent(new w.Event('change',{bubbles:true})); await sleep(350);
      L=U._st.last; const UB=U.UB(L.cfg), cA=UB[0], rr=L.an.res, mc=L.mcs.find(x=>x.m.id==='DB')||L.mcs[0], cM=L.an.combos.find(c=>c.name===mc.chk.combo), rM=rr[cM.id].members[mc.m.id];
      const pd=L.pcs.find(p=>p.node==='D')||L.pcs[0], Rd=rr[(UB.find(c=>c.name===pd.w.cT.name)||cA).id].reactions[pd.node], n=pd.pl.nPerRow;
      EX.tr_t1=`<table class="hp-tbl"><tr><th>รายการ</th><th>ผลวิเคราะห์ (ชุดที่ควบคุม)</th><th>ค่าที่ใช้ออกแบบ</th></tr>`+
        `<tr><td>ค้ำ ${mc.m.id} (โครงเหล็ก)</td><td>N = +${f0(rM.Nmax)} kg (ดึง) · ${esc(mc.chk.combo)}</td><td>N<sub>t</sub> = max(0, N<sub>max</sub>) = ${f0(mc.chk.F.Nt)} kg · N<sub>c</sub> = ${f0(mc.chk.F.Nc)} → ratio ${mc.chk.ratio.toFixed(3)}</td></tr>`+
        `<tr><td>แผ่นยึด ${pd.node} (ผนัง)</td><td>R<sub>x</sub> = ${f0(Rd.Rx)} · R<sub>y</sub> = ${f0(Rd.Ry)} kg · M<sub>z</sub> = ${((Rd.Mz||0)/100).toFixed(1)} kg-m</td><td>P = R<sub>x</sub> = ${f0(pd.w.pf.P)} kg (ลบ = ถอนออกจากผนัง) · V = |R<sub>y</sub>| = ${f0(pd.w.pf.V)} kg · M = |M<sub>z</sub>|</td></tr>`+
        `<tr><td>Anchor ${2*n} ดอก ที่ ${pd.node}</td><td>T = −P = ${f0(-pd.w.pf.P)} kg (ถอนทั้ง 2 แถว) · ${esc(pd.w.cT.name)}</td><td>T<sub>u</sub> = [T/2 + M/(2f)] ÷ ${n} ดอก/แถว = <b>${f0(pd.w.Tanc)} kg/ดอก</b> · V<sub>u</sub> = V/${2*n} = <b>${f0(pd.w.Vanc)} kg/ดอก</b> → หน้า ACI 17 ทุกชุด Anchor (${UB.length} ชุด)</td></tr></table>`;
      ms.value=m0; ms.dispatchEvent(new w.Event('change',{bubbles:true})); await sleep(300); }
  }catch(e){ console.log('v2.9.8 fig error',e&&e.stack); }
  EX.gen=new Date().toISOString().slice(0,16).replace('T',' ')+' UTC';
  EX.ver=(d.querySelector('.ver-badge')||{textContent:''}).textContent.trim();
  const out='/* AUTO-GENERATED by tools/make_help.js — ภาพ/ค่าตัวอย่างจากการรันโปรแกรมจริง (อย่าแก้ด้วยมือ) */\nwindow.HELP_DATA='+JSON.stringify({fig:FIG,ex:EX}).replace(/<\/(script)/gi,'<\\/$1')+';\n';
  fs.writeFileSync(path.join(ROOT,'src','help-data.js'),out);
  console.log('help-data.js',(out.length/1024).toFixed(0)+' KB','figs',Object.keys(FIG).filter(k=>FIG[k]).length,'/',Object.keys(FIG).length,'ex',Object.keys(EX).length, '3D:',!!createCanvas);
  console.log('e1:',EX.e1_before,'→',EX.e1_auto,'DCR',EX.e1_dcr,EX.e1_ok); console.log('e2:',EX.e2_verdict,'|',EX.e2_anc0,'→',EX.e2_anc);
  if(errors.length) console.log('errors:',errors.slice(0,5).join('\n'));
  process.exit(0);
})();
