/* ==========================================================================
   SUPPORT CONNECTION UI v2.2 — จุดต่อ (แผ่น A / แผ่น D / จุดต่อ B)
   • ทุกช่องเริ่มเป็น 🔓 Auto ค่ามาตรฐาน — แก้ค่าเอง = 🔒 ช่องนั้น
   • รูปมีสัญลักษณ์ระยะ (B, N, ed, ed2, s, tp, w, n, d, pf …) คลิกสัญลักษณ์ = แก้ค่านั้นทันที
   • คลิกรูป = หน้าต่างรายละเอียด 2D + 3D + ตารางค่า + ผลตรวจ แก้แล้วคำนวณใหม่ทันที
   • คลังรายละเอียดจุดต่อ: บันทึก / เรียกใช้ / ลบ / ส่งออก-นำเข้าไฟล์ JSON (localStorage spConnLib)
   ========================================================================== */
(function(){
'use strict';
const $=id=>document.getElementById(id);
const UI=()=>window.SupportUI, SE=()=>window.SupportEngine;
const LIB_KEY='spConnLib';
const f0=n=>isFinite(n)?Math.round(n).toLocaleString('en-US'):'—', f3=n=>isFinite(n)?n.toFixed(3):'—';
const TH_MON=['ม.ค.','ก.พ.','มี.ค.','เม.ย.','พ.ค.','มิ.ย.','ก.ค.','ส.ค.','ก.ย.','ต.ค.','พ.ย.','ธ.ค.'];
const thDate=()=>{ const d=new Date(); return `${d.getDate()} ${TH_MON[d.getMonth()]} ${d.getFullYear()+543}`; };

/* ---------- ตารางสัญลักษณ์ ---------- */
const SYM={
  sp_pB:['B','ความกว้างแผ่น A (แนวนอน)','cm'], sp_pN:['N','ความยาวแผ่น A (แนวแขนดัด)','cm'], sp_ptp:['t<sub>p</sub>','ความหนาแผ่น A','มม.'],
  sp_ped:['e<sub>d</sub>','ระยะขอบแผ่น → แถว Anchor (ตาม N)','cm'], sp_ped2:['e<sub>d2</sub>','ระยะขอบแผ่น → Anchor ริม (ตาม B)','cm'], sp_pn:['n<sub>r</sub>','จำนวน Anchor ต่อแถว (2 แถว)','ดอก'],
  sp_qB:['B<sub>D</sub>','ความกว้างแผ่น D','cm'], sp_qN:['N<sub>D</sub>','ความยาวแผ่น D','cm'], sp_qtp:['t<sub>pD</sub>','ความหนาแผ่น D','มม.'], sp_qn:['n<sub>rD</sub>','Anchor ต่อแถว แผ่น D','ดอก'],
  sp_mB:['B<sub>m</sub>','ความกว้างแผ่นรวม A+D','cm'], sp_mN:['N<sub>m</sub>','ความยาวแผ่นรวม A+D (แนวดิ่ง)','cm'], sp_mtp:['t<sub>pm</sub>','ความหนาแผ่นรวม A+D','มม.'], sp_mn:['n<sub>rm</sub>','Anchor ต่อแถว แผ่นรวม (2 แถว)','ดอก'],
  sp_w:['w','ขนาดรอยเชื่อม Fillet','มม.'], sp_bd:['d<sub>b</sub>','ขนาด Bolt จุดต่อ B','—'], sp_bn:['n<sub>b</sub>','จำนวน Bolt จุดต่อ B','ตัว'],
  sp_btp:['t<sub>g</sub>','หนา Gusset / End Plate','มม.'], sp_pf:['p<sub>f</sub>','ระยะ Bolt → ผิวปีก (End Plate)','cm'],
  sp_cedge:['c<sub>e</sub>','ระยะขอบคอนกรีตรอบแผ่น (ค่าหน้างาน)','cm'], sp_fc:["f'<sub>c</sub>",'กำลังคอนกรีต (ค่าหน้างาน)','ksc'], sp_ha:['h<sub>a</sub>','ความหนาผนัง/พื้น (ค่าหน้างาน)','cm'],
  sp_p_L:['L','ระยะแขน','cm'], sp_p_Lb:['L<sub>b</sub>','ระยะเสา → ปลายค้ำยัน','cm'], sp_p_EP:['EP','ระยะปลายค้ำยัน E → จุดแขวน P (L = Lb + EP)','cm'], sp_myt:['y<sub>t</sub>','ระยะกลางแผ่น A → หลังคาน คสล. (ใช้หาระยะขอบ c บน/ล่างของ Anchor)','cm'], sp_p_a:['a','ตำแหน่งแผ่นยึดบนเสา','cm'], sp_p_L1:['L1','ระยะช่วงแรก','cm'], sp_p_L2:['L2','ระยะช่วงที่สอง','cm'], sp_p_H:['H','ระยะดิ่ง','cm'],
};
const PART_F={M:['sp_mB','sp_mN','sp_mtp','sp_mn','sp_ped','sp_ped2','sp_w','sp_cedge','sp_fc','sp_ha'],A:['sp_pB','sp_pN','sp_ptp','sp_ped','sp_ped2','sp_pn','sp_w','sp_cedge','sp_fc','sp_ha'],D:['sp_qB','sp_qN','sp_qtp','sp_qn','sp_w','sp_ped','sp_ped2'],B:['sp_bd','sp_bn','sp_btp','sp_pf']};
const isAuto=id=>(UI().AUTO_F||[]).includes(id);
const lock=()=>UI()._st.lock;
const symTxt=id=>(SYM[id]||[id])[0];

/* ---------- ค่าจากช่อง ---------- */
function val(id){ const e=$(id); return e?e.value:''; }
function setField(id,v,lockIt){
  const e=$(id); if(!e) return; e.value=String(v);
  if(lockIt!==false&&isAuto(id)) lock()[id]=true;
  const ev=new Event('change',{bubbles:true}); ev.spAuto=true; e.dispatchEvent(ev);
  paintLocks();
}
/* ---------- 🔒/🔓 ---------- */
function paintLocks(){
  (UI().AUTO_F||[]).forEach(id=>{ const e=$(id); if(!e) return; const lab=e.closest('.field')&&e.closest('.field').querySelector('label'); if(!lab) return;
    let b=lab.querySelector('.sp-lk'); if(!b){ b=document.createElement('button'); b.type='button'; b.className='sp-lk'; b.dataset.f=id; lab.appendChild(b); }
    const L=!!lock()[id]; b.textContent=L?'🔒':'🔓'; b.title=L?'ล็อก: ใช้ค่าที่ป้อนเอง (กดเพื่อให้โปรแกรมกำหนดอัตโนมัติ)':'Auto: โปรแกรมกำหนดด้วยค่ามาตรฐาน (กดเพื่อล็อกค่าปัจจุบัน)';
    b.classList.toggle('on',L); e.classList.toggle('sp-autoval',!L);
    let sy=lab.querySelector('.sp-symtag'); if(!sy&&SYM[id]){ sy=document.createElement('span'); sy.className='sp-symtag'; sy.innerHTML=SYM[id][0]; lab.insertBefore(sy,lab.firstChild); } });
  const n=(UI().AUTO_F||[]).filter(id=>$(id)&&lock()[id]).length, info=$('spLockInfo');
  if(info) info.innerHTML=n?`🔒 กำหนดเอง ${n} ช่อง · ที่เหลือ 🔓 Auto ค่ามาตรฐาน`:'🔓 ทุกช่องเป็น Auto ค่ามาตรฐาน (ป้อนเฉพาะค่าหน้างาน: f\'c, h<sub>a</sub>, c<sub>e</sub>)';
}
function toggleLock(id){ const L=lock(); if(L[id]) delete L[id]; else L[id]=true; paintLocks(); UI().schedule(); }
function unlockAll(ids){ const L=lock(); (ids||UI().AUTO_F).forEach(id=>delete L[id]); paintLocks(); UI().schedule(); }

/* ---------- ข้อมูลแต่ละส่วน ---------- */
function part(k){
  const L=UI()._st.last; if(!L) return null; const cfg=L.cfg;
  if(k==='A'||k==='D'){ const i=k==='A'?0:1, pc=L.pcs[i]; if(!pc) return null;
    const fp=footprint(cfg,i); return {k,cfg,pc,P:pc.pl,mnt:pc.mnt,face:pc.face,sec:pc.sec,fp,label:pc.label,c:pc.merged?'m':(k==='A'?'p':'q'),fk:pc.merged?'M':k}; }
  const j=L.jcs[0]; if(!j) return null; return {k,cfg,j,label:j.label,sec:(L.an.model.members.find(m=>m.id===(j.type==='endplate'?'BC':'AB'))||{}).sec};
}
function footprint(cfg,i){ try{ const md=SE().buildModel(cfg), pd=md.plates[i], m=md.members.find(x=>x.id===pd.member), nd=id=>md.nodes.find(n=>n.id===id);
  const a=nd(m.i),b=nd(m.j),L=Math.hypot(b.x-a.x,b.y-a.y)||1, s=m.sec, c=pd.face==='wall'?Math.abs((b.x-a.x)/L):Math.abs((b.y-a.y)/L);
  return {dep:(s.depth||s.d||s.dia||5),wid:(s.width||s.bf||s.b||s.dia||5),stretch:1/Math.max(0.35,c)}; }catch(e){ return {dep:10,wid:10,stretch:1}; } }

let uidN=0; const uniq=svg=>{ const u='_'+(++uidN); return svg.replace(/\b(cnA|cnH)\b/g,'$1'+u); };
/* ---------- รูป 2D แผ่นยึด (สัญลักษณ์คลิกได้) ---------- */
function sym(id,txt,x,y,anchor){ return `<text x="${x}" y="${y}" class="cn-sym${lock()[id]?' lk':''}" data-f="${id}" text-anchor="${anchor||'middle'}">${txt}</text>`; }
function dimH(x1,x2,y,id,txt){ return `<line x1="${x1}" y1="${y}" x2="${x2}" y2="${y}" class="cn-dim" marker-start="url(#cnA)" marker-end="url(#cnA)"/><line x1="${x1}" y1="${y-5}" x2="${x1}" y2="${y+5}" class="cn-ext"/><line x1="${x2}" y1="${y-5}" x2="${x2}" y2="${y+5}" class="cn-ext"/>`+sym(id,txt,(x1+x2)/2,y-5); }
function dimV(x,y1,y2,id,txt,left){ return `<line x1="${x}" y1="${y1}" x2="${x}" y2="${y2}" class="cn-dim" marker-start="url(#cnA)" marker-end="url(#cnA)"/><line x1="${x-5}" y1="${y1}" x2="${x+5}" y2="${y1}" class="cn-ext"/><line x1="${x-5}" y1="${y2}" x2="${x+5}" y2="${y2}" class="cn-ext"/>`+sym(id,txt,x+(left?-6:6),(y1+y2)/2+4,left?'end':'start'); }
const DEFS='<defs><marker id="cnA" markerWidth="8" markerHeight="8" refX="4" refY="4" orient="auto-start-reverse"><path d="M0,1 L8,4 L0,7 z" fill="#3d4b5c"/></marker><pattern id="cnH" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="6" stroke="#b6c2b9" stroke-width="2"/></pattern></defs>';
function plateSVG(pt,big){
  const P=pt.P, c=pt.c, fp=pt.fp, sec=pt.sec||{};
  const ed=pt.k==='A'?P.ed:Math.min(pt.cfg.plate.ed,P.N/4), ed2=pt.k==='A'?P.ed2:Math.min(pt.cfg.plate.ed2,P.B/4);
  const W=big?560:300, Hh=big?470:270, pad=big?70:46, sc=Math.min((W-2*pad-(big?150:0))/P.B,(Hh-2*pad)/P.N);
  const x0=pad+30, y0=pad, X=u=>x0+(u+P.B/2)*sc, Y=v=>y0+(P.N/2-v)*sc;
  let g=DEFS+`<rect x="${X(-P.B/2)}" y="${Y(P.N/2)}" width="${P.B*sc}" height="${P.N*sc}" class="cn-plate" data-part="${pt.k}"/>`;
  // รอยหน้าตัดชิ้นส่วนบนแผ่น
  const minor=sec.axis==='minor', base=sec.base||sec, MG=pt.pc&&pt.pc.merged?pt.pc:null;
  if(MG){ // v2.6 แผ่นรวม: วาดรอยหน้าตัดทุกจุดยึดตามตำแหน่งจริง (y − y_c)
    MG.parts.forEach(q=>{ const v=q.y-MG.pl.yc; g+=`<rect x="${X(-q.wid/2)}" y="${Y(v+q.dep/2)}" width="${q.wid*sc}" height="${q.dep*sc}" class="cn-mem"/><rect x="${X(-q.wid/2-(pt.cfg.w||0.6))}" y="${Y(v+q.dep/2+(pt.cfg.w||0.6))}" width="${(q.wid+2*(pt.cfg.w||0.6))*sc}" height="${(q.dep+2*(pt.cfg.w||0.6))*sc}" class="cn-weld"/><text x="${X(q.wid/2)+4}" y="${Y(v)+4}" class="cn-note">${q.id}: ${(q.sec&&q.sec.name)||''}</text>`; });
  } else if((sec.type==='H'||sec.type==='C')&&window.Support3D){ Support3D.secRects(base).forEach(([u0,u1,v0,v1])=>{ // u = d, v = bf
      let a=minor?[u0,u1,v0,v1]:[v0,v1,u0*fp.stretch,u1*fp.stretch]; if(minor) a=[u0,u1,v0*fp.stretch,v1*fp.stretch];
      g+=`<rect x="${X(a[0])}" y="${Y(a[3])}" width="${(a[1]-a[0])*sc}" height="${(a[3]-a[2])*sc}" class="cn-mem"/>`; });
  } else g+=`<rect x="${X(-fp.wid/2)}" y="${Y(fp.dep*fp.stretch/2)}" width="${fp.wid*sc}" height="${fp.dep*fp.stretch*sc}" class="cn-mem" rx="${sec.type==='ROD'?fp.wid*sc/2:1}"/>`;
  // รอยเชื่อมรอบ (เส้นประ)
  const dw=fp.dep*fp.stretch/2+(pt.cfg.w||0.6), ww=fp.wid/2+(pt.cfg.w||0.6);
  if(!MG) g+=`<rect x="${X(-ww)}" y="${Y(dw)}" width="${2*ww*sc}" height="${2*dw*sc}" class="cn-weld"/>`;
  // anchors
  const rows=[P.N/2-ed,-(P.N/2-ed)], nC=Math.max(1,P.nPerRow|0), sp=P.B/2-ed2, cols=nC===1?[0]:Array.from({length:nC},(_,k)=>-sp+2*sp*k/(nC-1));
  if(P.bn&&P.bn.length) P.bn.forEach(([b,n])=>{ g+=`<circle cx="${X(b)}" cy="${Y(n)}" r="${Math.max(3.5,0.8*sc)}" class="cn-anc"/>`; });   /* v2.9.11 ผังจริงตามแบบรอยต่อจากหน้า Anchor */
  else rows.forEach(r=>cols.forEach(cx=>{ g+=`<circle cx="${X(cx)}" cy="${Y(r)}" r="${Math.max(3.5,0.8*sc)}" class="cn-anc"/>`; }));
  // มิติ
  const top=Y(P.N/2)-(big?40:26), right=X(P.B/2)+(big?40:24), left=X(-P.B/2)-(big?14:10);
  g+=dimH(X(-P.B/2),X(P.B/2),top,'sp_'+c+'B',`${symTxt('sp_'+c+'B').replace(/<[^>]+>/g,'')} = ${P.B}`);
  g+=dimV(right,Y(P.N/2),Y(-P.N/2),'sp_'+c+'N',`${symTxt('sp_'+c+'N').replace(/<[^>]+>/g,'')} = ${P.N}`);
  g+=dimV(left,Y(P.N/2),Y(rows[0]),'sp_ped',`ed = ${(+ed).toFixed(1)}`,true);
  const bot=Y(-P.N/2)+(big?26:18); g+=dimH(X(-P.B/2),X(cols[0]),bot,'sp_ped2',`ed2 = ${(+ed2).toFixed(1)}`);
  if(nC>1) g+=dimH(X(cols[0]),X(cols[1]),bot+(big?22:16),'sp_'+c+'n',`s = ${(cols[1]-cols[0]).toFixed(1)} · n<sub>r</sub>=${nC}`.replace(/<[^>]+>/g,''));
  g+=dimV(X(cols[cols.length-1])+ (big?16:10),Y(rows[0]),Y(rows[1]),'sp_'+c+'N',`g = ${(rows[0]-rows[1]).toFixed(1)}`);
  // หัวเรื่อง + ความหนา
  g+=`<text x="10" y="${big?22:16}" class="cn-ttl">${pt.label}</text>`;
  g+=sym('sp_'+c+'tp',`tp = ${(P.tp*10).toFixed(0)} มม.`,X(0),Y(-P.N/2)-6)+sym('sp_w',`w = ${((pt.cfg.w||0)*10).toFixed(0)}`,X(ww)+4,Y(dw)-4,'start');
  g+=`<text x="${X(0)}" y="${Y(0)+4}" class="cn-note" text-anchor="middle">${sec.name||''}${(sec.type==='H'||sec.type==='C')?(minor?' ⇔':' ⇕'):''}</text>`;
  // ภาพตัดด้านข้าง (หน้าต่างใหญ่)
  if(big){ const sx=W-150, tp=Math.max(6,P.tp*sc), cy=Y(0), hN=P.N*sc;
    g+=`<rect x="${sx}" y="${Y(P.N/2)-10}" width="40" height="${hN+20}" fill="url(#cnH)" stroke="#8a9a8e"/><text x="${sx+20}" y="${Y(-P.N/2)+28}" class="cn-note" text-anchor="middle">${pt.face==='wall'?'ผนัง':'พื้น'} คอนกรีต</text>`;
    g+=`<rect x="${sx+40}" y="${Y(P.N/2)}" width="${tp}" height="${hN}" class="cn-plate"/>`;
    const md=Math.min(70,fp.dep*fp.stretch*sc/2); g+=`<rect x="${sx+40+tp}" y="${cy-md}" width="70" height="${2*md}" class="cn-mem"/>`;
    g+=`<polygon points="${sx+40+tp},${cy-md} ${sx+40+tp+9},${cy-md} ${sx+40+tp},${cy-md-9}" class="cn-wtri"/><polygon points="${sx+40+tp},${cy+md} ${sx+40+tp+9},${cy+md} ${sx+40+tp},${cy+md+9}" class="cn-wtri"/>`;
    rows.forEach(r=>{ g+=`<line x1="${sx-4}" y1="${Y(r)}" x2="${sx+40+tp+10}" y2="${Y(r)}" stroke="#1F6FEB" stroke-width="3"/>`; });
    g+=sym('sp_'+c+'tp',`tp`,sx+40+tp/2,Y(P.N/2)-8)+sym('sp_w','w',sx+40+tp+16,cy-md-8,'start');
    g+=`<text x="${sx-6}" y="${Y(rows[0])-6}" class="cn-note" text-anchor="end">Anchor (ตรวจ ACI 17)</text>`;
  }
  return uniq(`<svg viewBox="0 0 ${W} ${Hh}" class="cn-svg" data-part="${pt.k}">${g}</svg>`);
}
/* ---------- รูป 2D จุดต่อ B ---------- */
function jointSVG(pt,big){
  const cfg=pt.cfg, b=cfg.bolt, db=SE().BOLT_DIA[b.d]||1.6, W=big?560:300, Hh=big?360:230, k=pt.j.type;
  let g=DEFS+`<text x="10" y="${big?22:16}" class="cn-ttl">${pt.label}</text>`;
  if(k==='gusset'){ const n=b.n, s=3*db, e=1.5*db, Lg=2*e+(n-1)*s, Hg=Math.max(4*db,10), sc=Math.min((W-140)/Lg,(Hh-110)/Hg), x0=70, y0=Hh/2-Hg*sc/2;
    g+=`<rect x="${x0-30}" y="${y0-14}" width="${Lg*sc+60}" height="12" class="cn-mem"/><text x="${x0-34}" y="${y0-4}" class="cn-note" text-anchor="end">แขน</text>`;
    g+=`<rect x="${x0}" y="${y0}" width="${Lg*sc}" height="${Hg*sc}" class="cn-plate" data-part="B"/>`;
    for(let i=0;i<n;i++){ const x=x0+(e+i*s)*sc; g+=`<circle cx="${x}" cy="${y0+Hg*sc/2}" r="${Math.max(4,db*sc/2)}" class="cn-bolt"/>`; }
    g+=`<line x1="${x0+Lg*sc*0.5}" y1="${y0+Hg*sc}" x2="${x0+Lg*sc*0.5+60}" y2="${Hh-12}" stroke="#C69214" stroke-width="10" stroke-linecap="round"/><text x="${x0+Lg*sc*0.5+70}" y="${Hh-12}" class="cn-note">Tie/ค้ำยัน</text>`;
    g+=dimH(x0,x0+e*sc,y0+Hg*sc+22,'sp_bd',`1.5d`)+(n>1?dimH(x0+e*sc,x0+(e+s)*sc,y0+Hg*sc+22,'sp_bd','3d'):'');
    g+=sym('sp_bn',`n_b = ${n}`,x0+Lg*sc/2,y0+Hg*sc/2-Math.max(8,db*sc/2+6))+sym('sp_bd',`${b.d}`,x0+Lg*sc+12,y0+Hg*sc/2+4,'start')+sym('sp_btp',`t_g = ${(b.tp*10).toFixed(0)} มม.`,x0+Lg*sc+12,y0+Hg*sc/2+22,'start');
  } else { const sec=pt.sec||{d:15,bf:7.5,tf:0.7}, d=sec.axis==='minor'?sec.bf:sec.d, bf=sec.axis==='minor'?sec.d:sec.bf, pf=b.pf, Hp=d+2*(pf+1.5*db), Bp=bf+2, sc=Math.min((Hh-80)/Hp,(W-260)/Bp), x0=110, y0=40, cx=x0+Bp*sc/2;
    g+=`<rect x="${x0}" y="${y0}" width="${Bp*sc}" height="${Hp*sc}" class="cn-plate" data-part="B"/>`;
    const yT=y0+(pf+1.5*db)*sc, yB=yT+d*sc; g+=`<rect x="${cx-bf*sc/2}" y="${yT}" width="${bf*sc}" height="${(sec.tf||0.8)*sc+2}" class="cn-mem"/><rect x="${cx-bf*sc/2}" y="${yB-(sec.tf||0.8)*sc-2}" width="${bf*sc}" height="${(sec.tf||0.8)*sc+2}" class="cn-mem"/><rect x="${cx-2}" y="${yT}" width="4" height="${d*sc}" class="cn-mem"/>`;
    const nb=b.n, perRow=2, rowsPer=Math.max(1,nb/4), gx=Math.min(bf/2-db, bf*0.3)*sc;
    for(let r=0;r<rowsPer;r++){ [yT-pf*sc-r*3*db*sc, yB+pf*sc+r*3*db*sc].forEach(y=>[-1,1].forEach(sg=>{ g+=`<circle cx="${cx+sg*Math.max(gx,14)}" cy="${y}" r="${Math.max(4,db*sc/2)}" class="cn-bolt"/>`; })); }
    g+=dimV(x0+Bp*sc+24,yT-pf*sc,yT,'sp_pf',`pf = ${pf}`)+dimV(x0+Bp*sc+24,yB,yB+pf*sc,'sp_pf',`pf = ${pf}`);
    g+=sym('sp_bn',`n_b = ${nb}`,x0-10,y0+Hp*sc/2,'end')+sym('sp_bd',b.d,x0-10,y0+Hp*sc/2+18,'end')+sym('sp_btp',`t = ${(b.tp*10).toFixed(0)} มม.`,cx,y0+Hp*sc+18);
    g+=`<text x="${cx}" y="${y0+Hp*sc/2+4}" class="cn-note" text-anchor="middle">${sec.name||''}</text>`; void perRow;
  }
  return uniq(`<svg viewBox="0 0 ${W} ${Hh}" class="cn-svg" data-part="B">${g}</svg>`);
}

/* ---------- แผงรูปในการ์ด 3 ---------- */
function ensurePanel(){
  const h=[...document.querySelectorAll('#supportApp .card h2')].find(x=>/^3\. จุดต่อ/.test(x.textContent)); if(!h) return null;
  let p=$('spConnFigs'); if(!p){ p=document.createElement('div'); p.id='spConnFigs'; p.className='cn-panel'; h.insertAdjacentElement('afterend',p); }
  return p;
}
function refresh(){
  if(!UI()||!UI()._st) return; paintLocks(); paintModelSyms();
  const p=ensurePanel(); if(!p||!UI()._st.last) return;
  const parts=['A','D','B'].map(part).filter(Boolean);
  p.innerHTML=`<div class="cn-bar"><span id="spLockInfo" class="hint"></span>
     <button type="button" class="action-btn cn-unlock">🔓 ให้โปรแกรมกำหนดทั้งหมด (ค่ามาตรฐาน)</button>
     <button type="button" class="action-btn cn-lib">📚 คลังรายละเอียดจุดต่อ (${lib().length})</button></div>
     <div class="cn-figs">${parts.map(pt=>`<figure class="cn-fig" data-part="${pt.k}" title="คลิกรูปเพื่อเปิดรายละเอียด 2D/3D และแก้ไข · คลิกสัญลักษณ์เพื่อแก้ค่านั้น">${pt.k==='B'?jointSVG(pt,false):plateSVG(pt,false)}<figcaption>${pt.k==='B'?'จุดต่อ B':'แผ่น '+pt.k} — ${okTag(pt)} · คลิกเพื่อแก้ไข</figcaption></figure>`).join('')}</div>`;
  paintLocks();
  if(modal.open) renderModal();
}
function ratioOf(pt){ return pt.k==='B'?pt.j.chk.ratio:Math.max(pt.pc.w.pc.ratio,pt.pc.w.wc.ratio); }
function okTag(pt){ const r=ratioOf(pt); return `<b class="${r<=1+1e-9?'sp-ok':'sp-ng'}">${r<=1+1e-9?'✔':'✘'} ${f3(r)}</b>`; }
/* สัญลักษณ์บนรูปแบบจำลอง (L, L1, L2, H) คลิกได้ */
function paintModelSyms(){ document.querySelectorAll('#spSvg text.sp-dim').forEach(t=>{ const m=/^(L1|L2|Lb|L|H|EP|a|yt)\s*=/.exec(t.textContent); if(m){ t.classList.add('cn-sym'); t.dataset.f=m[1]==='yt'?'sp_myt':'sp_p_'+m[1]; } }); }

/* ---------- แก้ค่าเร็ว (คลิกสัญลักษณ์) ---------- */
function quickEdit(id,anchorEl){
  const src=$(id); if(!src) return; closeQuick();
  const q=document.createElement('div'); q.className='cn-quick'; q.id='cnQuick';
  const ctl=src.tagName==='SELECT'?`<select id="cnQv">${src.innerHTML}</select>`:`<input id="cnQv" type="number" step="${src.step||'any'}" value="${src.value}">`;
  q.innerHTML=`<div class="cn-qh"><b>${(SYM[id]||[id])[0]}</b> ${(SYM[id]||['',''])[1]} ${SYM[id]&&SYM[id][2]!=='—'?'('+SYM[id][2]+')':''}</div><div class="cn-qr">${ctl}
    ${isAuto(id)?`<label class="cn-qa"><input type="checkbox" id="cnQauto" ${lock()[id]?'':'checked'}> 🔓 Auto</label>`:''}
    <button type="button" class="action-btn" id="cnQok">✔ ใช้ค่า</button><button type="button" class="viewbtn" id="cnQx">✕</button></div>`;
  document.body.appendChild(q); const r=anchorEl.getBoundingClientRect(); q.style.left=Math.max(8,r.left+window.scrollX-20)+'px'; q.style.top=(r.bottom+window.scrollY+6)+'px';
  if(src.tagName==='SELECT') $('cnQv').value=src.value;
  const apply=()=>{ const au=$('cnQauto'); if(au&&au.checked){ delete lock()[id]; paintLocks(); UI().schedule(); } else setField(id,$('cnQv').value,true); closeQuick(); };
  $('cnQok').onclick=apply; $('cnQx').onclick=closeQuick; $('cnQv').addEventListener('keydown',e=>{ if(e.key==='Enter') apply(); if(e.key==='Escape') closeQuick(); });
  $('cnQv').addEventListener('input',()=>{ const au=$('cnQauto'); if(au) au.checked=false; });
  try{ $('cnQv').focus(); }catch(e){}
}
function closeQuick(){ const q=$('cnQuick'); if(q) q.remove(); }

/* ---------- หน้าต่างรายละเอียด (Modal) ---------- */
const modal={open:false,part:'A',viewer:null};
function openModal(k){ modal.part=k; modal.open=true; let m=$('cnModal');
  if(!m){ m=document.createElement('div'); m.id='cnModal'; m.className='cn-modal'; document.body.appendChild(m);
    m.addEventListener('click',e=>{ if(e.target===m) closeModal(); }); }
  m.hidden=false; document.body.classList.add('cn-noscroll'); modal.viewer=null; renderModal(true); }
function closeModal(){ modal.open=false; const m=$('cnModal'); if(m) m.hidden=true; document.body.classList.remove('cn-noscroll'); closeQuick(); }
function fieldRow(id){
  const src=$(id); if(!src) return '';
  const ctl=src.tagName==='SELECT'?`<select data-mf="${id}">${src.innerHTML}</select>`:`<input type="number" data-mf="${id}" step="${src.step||'any'}" value="${src.value}">`;
  const L=!!lock()[id];
  return `<tr><td class="cn-s">${(SYM[id]||[id])[0]}</td><td>${(SYM[id]||['',id])[1]}</td><td>${ctl}</td><td>${(SYM[id]||['','',''])[2]}</td><td>${isAuto(id)?`<button type="button" class="sp-lk${L?' on':''}" data-f="${id}">${L?'🔒':'🔓'}</button>`:'<span class="hint">หน้างาน</span>'}</td></tr>`;
}
function checksHtml(pt){
  if(pt.k==='B'){ return `<div class="cn-res">${pt.j.chk.steps.map(s=>`<div class="sp-step ${s.ok?'':'bad'}"><div class="sp-st">${s.ok?'✔':'✘'} ${s.t}</div><div class="sp-sb">${s.h}</div></div>`).join('')}</div>`; }
  const w=pt.pc.w; return `<table class="sp-table cn-tbl"><tr><th>รายการ</th><th>อัตราส่วน</th></tr>
    <tr><td>แผ่นเหล็กรับดัด (DG1) · ${w.combo.name}</td><td class="${w.pc.ratio<=1?'sp-r-good':'sp-r-bad'}">${f3(w.pc.ratio)}</td></tr>
    <tr><td>รอยเชื่อม Fillet (AISC J2.4)</td><td class="${w.wc.ratio<=1?'sp-r-good':'sp-r-bad'}">${f3(w.wc.ratio)}</td></tr>
    <tr><td>แรงต่อ Anchor → ตรวจ ACI 17</td><td>T<sub>u</sub> ${f0(w.Tanc)} · V<sub>u</sub> ${f0(w.Vanc)} kg/ดอก</td></tr></table>
    <button type="button" class="action-btn" onclick="window.SupportSend?SupportSend.open(${pt.k==='A'?0:1}):SupportUI.sendToAnchor(${pt.k==='A'?0:1})">⚓ ส่งไปตรวจ Anchor (ACI 17)</button>`;
}
function renderModal(full){
  const m=$('cnModal'); if(!m||!modal.open) return; const pt=part(modal.part); if(!pt){ closeModal(); return; }
  const parts=['A','D','B'].filter(k=>part(k));
  const svg=pt.k==='B'?jointSVG(pt,true):plateSVG(pt,true);
  if(full||!m.querySelector('.cn-box')){
    m.innerHTML=`<div class="cn-box" role="dialog" aria-label="รายละเอียดจุดต่อ">
      <div class="cn-mh"><b>🔩 รายละเอียดจุดต่อ — ${pt.label}</b>
        <span class="cn-tabs">${parts.map(k=>`<button type="button" class="viewbtn cn-pt${k===pt.k?' active':''}" data-part="${k}">${k==='B'?'จุดต่อ B':'แผ่น '+k}</button>`).join('')}</span>
        <button type="button" class="viewbtn cn-close" title="ปิด (Esc)">✕</button></div>
      <div class="cn-mb">
        <div class="cn-col"><div class="cn-2d">${svg}</div><p class="hint">คลิกสัญลักษณ์สีน้ำเงินในรูปเพื่อแก้ค่านั้น · ตัวเอียงขีดเส้นใต้ = 🔒 ค่าที่กำหนดเอง</p>
          ${pt.k!=='B'?`<div class="cn-3dw"><canvas id="cn3d" class="cn-3d"></canvas></div>`:''}</div>
        <div class="cn-col"><h3>ค่าที่ใช้ (🔓 = Auto ค่ามาตรฐาน · 🔒 = กำหนดเอง)</h3>
          <table class="sp-table cn-ftbl"><tr><th>สัญลักษณ์</th><th>รายการ</th><th>ค่า</th><th>หน่วย</th><th></th></tr>${PART_F[pt.fk||pt.k].map(fieldRow).join('')}</table>
          <button type="button" class="viewbtn cn-unlock-p">🔓 Auto ทั้งส่วนนี้</button>
          <h3>ผลตรวจ (คำนวณใหม่ทันทีที่แก้)</h3><div id="cnChecks">${checksHtml(pt)}</div>
          <h3>📚 คลังรายละเอียดจุดต่อ</h3>
          <div class="cn-librow"><input type="text" id="cnLibName" placeholder="ชื่อรายละเอียด เช่น PL-A H150 4-M16" value="${defName(pt)}"><button type="button" class="action-btn cn-save">💾 บันทึก</button></div>
          <div id="cnLibList">${libList(pt)}</div>
          <div class="cn-librow"><button type="button" class="viewbtn cn-exp">⬇️ ส่งออกไฟล์ (.json)</button><label class="viewbtn cn-impl">⬆️ นำเข้าไฟล์<input type="file" id="cnImp" accept=".json,application/json" hidden></label></div>
        </div></div></div>`;
    $('cnImp').addEventListener('change',e=>importLib(e.target.files[0]));
  } else {
    m.querySelector('.cn-2d').innerHTML=svg; $('cnChecks').innerHTML=checksHtml(pt);
    m.querySelectorAll('[data-mf]').forEach(e=>{ if(document.activeElement!==e) e.value=val(e.dataset.mf); });
    m.querySelectorAll('.cn-ftbl .sp-lk').forEach(b=>{ const L=!!lock()[b.dataset.f]; b.textContent=L?'🔒':'🔓'; b.classList.toggle('on',L); });
    $('cnLibList').innerHTML=libList(pt);
  }
  if(pt.k!=='B'&&window.Anchor3D&&$('cn3d')){ if(!modal.viewer) modal.viewer=Anchor3D.create($('cn3d')); modal.viewer.setScene(scene3(pt)); }
}
function scene3(pt){
  const P=pt.P, cfg=pt.cfg, wall=pt.face==='wall', lay=SE().anchorLayout(pt.face,Object.assign({},P,{ed:pt.k==='A'?P.ed:Math.min(cfg.plate.ed,P.N/4),ed2:pt.k==='A'?P.ed2:Math.min(cfg.plate.ed2,P.B/4)}));
  const B=wall?P.B:P.N, N=wall?P.N:P.B, s=pt.sec||{};
  const mem=(s.type==='H'||s.type==='C'||s.type==='RHS')?{type:s.type,d:s.d,bf:s.bf,tw:s.tw,tf:s.tf,t:s.t,len:Math.max(20,s.d*1.5),axis:wall!==(s.axis==='minor')?'y':'x'}:null;
  const mc=(SE().mountConcrete&&pt.mnt)?SE().mountConcrete(pt.mnt,pt.face,P,{ha:cfg.ha,cedge:cfg.cedge}):{W:B+2*cfg.cedge,H:N+2*cfg.cedge,ha:cfg.ha};  /* v2.9.9 คอนกรีตตามชนิดจุดยึดจริง */
  return {panel:{W:mc.W,H:mc.H,ha:mc.ha},plate:{B,N,t:P.tp,cx:0,cy:0},member:mem,bolts:lay.map((b,i)=>({x:b.x,y:b.y,id:i+1})),hef:P.ad?P.ad.hef:Math.min(12,mc.ha*0.6),da:P.ad?((/(\d+(\.\d+)?)/.exec(P.ad.size)||[0,16])[1]/10):1.6,atype:P.ad?(P.ad.tk||'Adhesive'):'Adhesive',
    forces:{N:pt.pc.w.Tanc*Math.max(1,P.nPerRow),V:pt.pc.w.Vanc*2*Math.max(1,P.nPerRow),dir:((pt.pc.w.ancT||pt.pc.w).pf||{}).shearDir||'down'},title:`${pt.label} — 3D`};
}

/* ---------- คลัง ---------- */
function lib(){ try{ return JSON.parse(localStorage.getItem(LIB_KEY)||'[]'); }catch(e){ return []; } }
function saveLibArr(a){ try{ localStorage.setItem(LIB_KEY,JSON.stringify(a)); }catch(e){} }
const kindOf=k=>k==='B'?'joint':'plate';
function partVals(pt){
  if(pt.k==='B'){ const b=pt.cfg.bolt; return {d:b.d,n:b.n,tp:b.tp,pf:b.pf,grade:b.grade,type:pt.j.type}; }
  const P=pt.P; return {B:P.B,N:P.N,tp:P.tp,n:P.nPerRow,ed:pt.cfg.plate.ed,ed2:pt.cfg.plate.ed2,w:pt.cfg.w,sec:(pt.sec||{}).name||'',face:pt.face};
}
function defName(pt){ const v=partVals(pt); return pt.k==='B'?`จุดต่อ ${v.type==='endplate'?'End Plate':'Gusset'} ${v.n}-${v.d} t${(v.tp*10).toFixed(0)}`:`PL ${v.B}x${v.N}x${(v.tp*10).toFixed(0)} ${2*v.n}A ${v.sec}`; }
function libList(pt){
  const L=lib().map((x,i)=>Object.assign({i},x)).filter(x=>x.kind===kindOf(pt.k));
  if(!L.length) return '<p class="hint">ยังไม่มีรายการ — กด 💾 บันทึกเพื่อเก็บรายละเอียดนี้ไว้เรียกใช้ตอนออกแบบครั้งถัดไป</p>';
  return `<table class="sp-table cn-libt"><tr><th>ชื่อ</th><th>ค่า</th><th>บันทึก</th><th></th></tr>${L.map(x=>`<tr><td style="text-align:left">${esc(x.name)}</td><td>${esc(summ(x))}</td><td>${esc(x.date||'')}</td><td><button type="button" class="action-btn cn-use" data-i="${x.i}">เรียกใช้</button> <button type="button" class="viewbtn cn-del" data-i="${x.i}" title="ลบ">🗑</button></td></tr>`).join('')}</table>`;
}
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
function summ(x){ const v=x.vals||{}; return x.kind==='joint'?`${v.n}-${v.d}, t ${(v.tp*10).toFixed(0)} มม.${v.type==='endplate'?', pf '+v.pf:''}`:`${v.B}×${v.N}×${(v.tp*10).toFixed(0)} มม., ${2*v.n} Anchor, ed ${v.ed}/${v.ed2}, w ${(v.w*10).toFixed(0)}`; }
function saveLib(pt,name){ const a=lib(); a.push({name:(name||defName(pt)).slice(0,80),kind:kindOf(pt.k),vals:partVals(pt),from:`${pt.cfg.tpl} ${pt.label}`,date:thDate()}); saveLibArr(a); return a.length; }
function applyLib(i,k){
  const x=lib()[i]; if(!x) return false; const v=x.vals||{};
  if(x.kind==='joint'){ [['sp_bd',v.d],['sp_bn',v.n],['sp_btp',v.tp],['sp_pf',v.pf],['sp_bg',v.grade]].forEach(([id,val])=>{ if(val!==undefined&&$(id)){ $(id).value=String(val); if(isAuto(id)) lock()[id]=true; } }); }
  else { const c=k==='D'?'q':'p'; [['sp_'+c+'B',v.B],['sp_'+c+'N',v.N],['sp_'+c+'tp',v.tp],['sp_'+c+'n',v.n],['sp_w',v.w]].concat(c==='p'?[['sp_ped',v.ed],['sp_ped2',v.ed2]]:[]).forEach(([id,val])=>{ if(val!==undefined&&$(id)){ $(id).value=String(val); if(isAuto(id)) lock()[id]=true; } }); }
  paintLocks(); UI().compute(); return true;
}
function exportLib(){ const blob=new Blob([JSON.stringify({app:'Anchor-Support',type:'connection-library',ver:'2.2',items:lib()},null,1)],{type:'application/json'});
  const a=document.createElement('a'); a.href=URL.createObjectURL(blob); a.download='คลังจุดต่อ_Support.json'; document.body.appendChild(a); a.click(); a.remove(); }
function importLib(file){ if(!file) return; const r=new FileReader(); r.onload=()=>{ try{ const d=JSON.parse(r.result), items=(Array.isArray(d)?d:d.items)||[];
  const ok=items.filter(x=>x&&typeof x.name==='string'&&(x.kind==='plate'||x.kind==='joint')&&x.vals&&typeof x.vals==='object').map(x=>({name:String(x.name).slice(0,80),kind:x.kind,vals:sanitize(x.vals),from:String(x.from||'นำเข้า').slice(0,60),date:String(x.date||thDate()).slice(0,20)}));
  saveLibArr(lib().concat(ok)); renderModal(); refresh(); }catch(e){ alert('ไฟล์คลังไม่ถูกต้อง: '+e.message); } }; r.readAsText(file); }
function sanitize(v){ const o={}; Object.entries(v).forEach(([k,x])=>{ if(typeof x==='number'&&isFinite(x)) o[k]=x; else if(typeof x==='string') o[k]=x.slice(0,60); }); return o; }

/* ---------- events ---------- */
function onClick(e){
  const lk=e.target.closest('.sp-lk'); if(lk){ e.preventDefault(); e.stopPropagation(); toggleLock(lk.dataset.f); return; }
  const sy=e.target.closest('.cn-sym'); if(sy){ e.stopPropagation(); quickEdit(sy.dataset.f,sy); return; }
  if(e.target.closest('.cn-unlock')){ unlockAll(); return; }
  if(e.target.closest('.cn-lib')){ openModal('A'); setTimeout(()=>{ const l=$('cnLibName'); if(l) l.scrollIntoView&&l.scrollIntoView({block:'center'}); },30); return; }
  const fg=e.target.closest('.cn-fig'); if(fg){ openModal(fg.dataset.part); return; }
  if(!e.target.closest('#cnModal')) { if(!e.target.closest('#cnQuick')) closeQuick(); return; }
  if(e.target.closest('.cn-close')){ closeModal(); return; }
  const pb=e.target.closest('.cn-pt'); if(pb){ modal.part=pb.dataset.part; modal.viewer=null; renderModal(true); return; }
  const pt=part(modal.part);
  if(e.target.closest('.cn-unlock-p')){ unlockAll(PART_F[((part(modal.part)||{}).fk)||modal.part].filter(isAuto)); return; }
  if(e.target.closest('.cn-save')){ saveLib(pt,($('cnLibName')||{}).value); renderModal(); refresh(); return; }
  const us=e.target.closest('.cn-use'); if(us){ applyLib(+us.dataset.i,modal.part); return; }
  const dl=e.target.closest('.cn-del'); if(dl){ const a=lib(); a.splice(+dl.dataset.i,1); saveLibArr(a); renderModal(); refresh(); return; }
  if(e.target.closest('.cn-exp')){ exportLib(); return; }
}
function onModalInput(e){ const id=e.target.dataset&&e.target.dataset.mf; if(!id) return; setField(id,e.target.value,true); }
function init(){
  document.addEventListener('click',onClick,true);
  document.addEventListener('change',e=>{ if(e.target.closest&&e.target.closest('#cnModal')) onModalInput(e); });
  document.addEventListener('keydown',e=>{ if(e.key==='Escape'){ closeQuick(); if(modal.open) closeModal(); } });
  refresh();
}
window.SupportConn={init,refresh,paintLocks,openModal,closeModal,quickEdit,toggleLock,unlockAll,lib,saveLib,applyLib,exportLib,importLib,plateSVG,jointSVG,part,_modal:modal,SYM};
if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',()=>setTimeout(init,0)); else setTimeout(init,0);
})();
