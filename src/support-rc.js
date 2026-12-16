/* v2.15.0 ชิ้นส่วนคอนกรีตเสริมเหล็กที่รับจุดยึด Support : เสา · คาน · พื้น · ผนัง
   มาตรฐาน: ACI 318-25 (6.6.4, 7.3, 7.6, 7.7, 9.3, 9.6, 9.7, 10.6, 11.3, 11.6, 11.7, 20.5, 21.2, 22.2, 22.4, 22.5, 22.6, 22.7, 24.3, 24.4, 25.2, 25.7)
   แรงมาจาก Reaction ของ Support ที่จุดยึด (R = แรงที่จุดยึดกระทำต่อโครงสร้าง Support) → แรงที่กระทำต่อชิ้นส่วนคอนกรีต = −R
   ทุกชุดแรงประลัย (U) ของ Support + น้ำหนักตัวเอง (×γD) + น้ำหนักบรรทุกเดิมของชิ้นส่วน (wD ×γD, wL ×γL)
   หน่วย kg · cm · ksc · สมการ ACI ที่เป็น MPa แปลงด้วย √f'c(MPa) = √(0.0980665 f'c ksc)
   ค่าตั้งค่าเก็บใน <input id="sp_rc"> (JSON ต่อ Template) → บันทึก/เรียก Model พร้อม Support
   ส่วนคำนวณ (เครื่องคำนวณ) แยกจากส่วนแสดงผล (popup / SVG) — ดูหัวข้อ "เครื่องคำนวณ" และ "หน้าจอ" */
(function(){
'use strict';
const $=id=>document.getElementById(id);
const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const f0=v=>isFinite(v)?Math.round(v).toLocaleString('en-US'):'-', f1=v=>isFinite(v)?(+v).toFixed(1):'-', f2=v=>isFinite(v)?(+v).toFixed(2):'-', f3=v=>isFinite(v)?(+v).toFixed(3):'-';
const fm=v=>f0(v/100);   // kg-cm → kg-m
const MPA=0.0980665, KS=1/Math.sqrt(MPA), ES=2.04e6, GC=0.0024, sq=Math.sqrt;
const clone=o=>JSON.parse(JSON.stringify(o));
const PHI={
  aci:{n:'ACI 318-25 (ตาราง 21.2.1–21.2.2)',f:0.90,c:0.65,v:0.75},
  qc:{n:'กฎกระทรวง 2566 ข้อ 8 — มีการควบคุมคุณภาพ',f:0.90,c:0.625,v:0.85},
  noqc:{n:'กฎกระทรวง 2566 ข้อ 8 — ไม่มีการควบคุมคุณภาพ',f:0.75,c:0.60,v:0.70}};
const BARS=[0.6,0.9,1.2,1.6,2.0,2.5,2.8,3.2];
const barA=d=>Math.PI*d*d/4, bn=d=>(d<1.2?'RB':'DB')+Math.round(d*10);
const TYPES={col:{n:'เสา',ic:'▯',p:'C'},beam:{n:'คาน',ic:'▭',p:'B'},slab:{n:'พื้น',ic:'▱',p:'S'},wall:{n:'ผนัง',ic:'🧱',p:'W'}};
TYPES.sbeam={n:'คานเหล็ก',ic:'⌶',p:'SB',st:1}; TYPES.scol={n:'เสาเหล็ก',ic:'Ⅰ',p:'SC',st:1};
const COND={SS:'ปลายยึดหมุน 2 ข้าง (Simple)',FP:'ยึดแน่น 1 ข้าง + หมุน 1 ข้าง',FF:'ยึดแน่น 2 ข้าง (ต่อเนื่อง)',CT:'ยื่น (Cantilever) ยึดแน่นที่ปลาย A'};
const FACE={beam:{bot:'ล่าง',top:'บน',side:'ข้าง'},col:{bot:'ด้าน 1',top:'ด้าน 2',side:'ด้านข้าง'},slab:{bot:'ล่าง',top:'บน'},wall:{bot:'หน้า (ฝั่งจุดยึด)',top:'หลัง'}};
FACE.sbeam={bot:'ล่าง',top:'บน',side:'ข้าง'}; FACE.scol={bot:'ด้าน 1',top:'ด้าน 2',side:'ด้านข้าง'};
const ENDS={beam:['A','B'],slab:['A','B'],col:['ฐาน','บน'],wall:['ล่าง','บน'],sbeam:['A','B'],scol:['ฐาน','บน']};
const isSt=m=>!!m&&(m.type==='sbeam'||m.type==='scol');
const baseT=m=>m.type==='sbeam'?'beam':m.type==='scol'?'col':m.type;
const ST_MAT0='SS400 (มอก.1227 / JIS G3101)';
const DEF={on:true,phi:'aci',fc:240,fy:4000,fyt:2400,split:false,members:[],sig:''};
function merge(a,b){ const r=clone(a); Object.keys(b||{}).forEach(k=>{ if(b[k]!==undefined) r[k]=b[k]; }); return r; }
const tplOf=()=>window.SupportUI&&SupportUI._st?SupportUI._st.tpl:'T1';
function getAll(){ try{ return JSON.parse(($('sp_rc')||{}).value||'{}')||{}; }catch(e){ return {}; } }
function get(){ return merge(DEF,getAll()[tplOf()]||{}); }
function set(R,tpl){ const e=$('sp_rc'); if(!e) return; const o=getAll(); o[tpl||tplOf()]=R; e.value=JSON.stringify(o); }
const phiOf=R=>PHI[R.phi]||PHI.aci;
const beta1=fc=>Math.max(0.65,Math.min(0.85,0.85-0.05*(fc*MPA-28)/7));   // v2.15.1 ACI 22.2.2.4.3 (f'c เป็น MPa)
const lamS=d=>Math.min(1,sq(2/(1+0.004*d*10)));   // ACI 22.5.5.1.3 (d เป็น mm)
const SE=()=>window.SupportEngine;
const cF=(c,k)=>{ const E=SE(); if(E&&E.comboFactor) return +E.comboFactor(c,k)||0; const f=c.f||{}; return isFinite(f[k])?+f[k]:(k==='D'?(c.fD||(c.ult?1.4:1)):(k==='L'?(c.fL||0):0)); };
function combos(cfg){ const E=SE(), all=(cfg&&cfg.combos)||(E&&E.COMBOS)||[]; return all.filter(c=>c.ult); }
const integ=(f,a,b,n)=>{ if(b<=a) return 0; n=n||200; const h=(b-a)/n; let s=0; for(let i=0;i<n;i++) s+=f(a+(i+0.5)*h); return s*h; };

/* =====================================================================
   เครื่องคำนวณ (ไม่มี DOM)
   ===================================================================== */
/* ---------- ค่าตั้งต้นของชิ้นส่วนแต่ละชนิด ---------- */
function newMember(t,o){
  o=o||{}; const base={id:'',name:'',type:t,user:false,cond:'FF',orient:'par',cov:4,wD:0,wL:0,nrep:1,srep:150,pts:[],a0:null,xP:[],hzP:0,hzK:0,ez:0,imp:null};
  let m;
  if(t==='beam') m=Object.assign(base,{b:20,h:40,L:400,cond:'FF',bars:[{face:'bot',layer:1,n:2,db:1.2},{face:'top',layer:1,n:2,db:1.2}],st:{db:0.9,legs:2,s:15}});
  else if(t==='col') m=Object.assign(base,{b:30,h:30,L:300,cond:'FF',bars:[{face:'bot',layer:1,n:2,db:1.6},{face:'top',layer:1,n:2,db:1.6}],st:{db:0.9,legs:2,s:15}});
  else if(t==='slab') m=Object.assign(base,{b:100,h:12,L:300,cond:'SS',cov:2,Bs:300,wD:50,wL:200,bars:[{face:'bot',dir:'main',layer:1,db:1.2,s:20},{face:'bot',dir:'dist',layer:2,db:0.9,s:25},{face:'top',dir:'main',layer:1,db:1.2,s:20},{face:'top',dir:'dist',layer:2,db:0.9,s:25}]});
  else if(t==='sbeam') m=Object.assign(base,{sec:'H-200x100x5.5x8',mat:'',L:400,cond:'SS',Lb:'',Cb:1,bars:[],b:10,h:20});
  else if(t==='scol') m=Object.assign(base,{sec:'H-150x150x7x10',mat:'',L:300,cond:'FF',Lb:'',Cb:1,bars:[],b:15,h:15});
  else m=Object.assign(base,{b:100,h:20,L:300,cond:'SS',cov:2,Bs:300,bars:[{face:'bot',dir:'main',layer:1,db:1.2,s:20},{face:'bot',dir:'dist',layer:2,db:1.2,s:25},{face:'top',dir:'main',layer:1,db:1.2,s:20},{face:'top',dir:'dist',layer:2,db:1.2,s:25}]});
  m=Object.assign(m,o); if(isSt(m)) stDims(m); return m;
}
const strip=m=>m.type==='slab'||m.type==='wall';
/* ---------- ชิ้นส่วนรองรับที่เป็นเหล็ก (AISC 360-22) ---------- */
function secOf(m){ const E=SE(); return E&&E.SECTIONS?E.SECTIONS[m.sec]||null:null; }
function stDims(m){ const s=secOf(m); if(s){ m.b=+(+(s.bf||s.width||10)).toFixed(2); m.h=+(+(s.d||s.depth||10)).toFixed(2); } return s; }
function matOf(m,cfg){ const E=SE(), s=secOf(m), t=s?(s.tf||s.t||1):1;
  if(m.mat&&E&&E.STEEL_MAT&&E.STEEL_MAT[m.mat]) return {Fy:E.fyAt?E.fyAt(m.mat,t):E.STEEL_MAT[m.mat].Fy,Fu:E.STEEL_MAT[m.mat].Fu,n:m.mat.split(' (')[0]};
  const c=cfg&&cfg.mat; if(c&&c.Fy) return {Fy:c.Fy,Fu:c.Fu,n:'วัสดุเดียวกับ Support'};
  const d=E&&E.STEEL_MAT?E.STEEL_MAT[ST_MAT0]:null; return {Fy:d?d.Fy:2400,Fu:d?d.Fu:4000,n:'SS400'}; }
function stSections(m){ const E=SE(), s=secOf(m); if(!E||!E.sectionsOfTypes) return []; return E.sectionsOfTypes(s?[s.type]:['H']); }
/* ---------- สร้างชิ้นส่วนจากจุดยึด (อัตโนมัติ) ---------- */
function isRC(mt){ const E=SE(), T=E&&E.MOUNT_TYPES; return !!((T&&(T[(mt||{}).type]||T.rcWall))||{rc:true}).rc; }
const STM={stBeam:'sbeam',stCol:'scol'};
function rcPlates(pcs){ return (pcs||[]).filter(p=>STM[(p.mnt||{}).type]||(!p.sb&&isRC(p.mnt))); }
function sigOf(pcs){ return rcPlates(pcs).map(p=>((p.mnt||{}).type||'rcWall')+':'+p.face+':'+(p.merged&&p.nodes?p.nodes:[p.node]).join('+')).join('|'); }
function kindOf(p){ const ty=(p.mnt||{}).type||'rcWall'; if(STM[ty]) return STM[ty]; return ty==='rcCol'?'col':ty==='rcBeam'?'beam':(p.face==='wall'?'wall':'slab'); }
function autoMembers(an,pcs,split){
  const nodes=an.model.nodes, nd=id=>nodes.find(n=>n.id===id)||{x:0,y:0}, G={}, out=[];
  rcPlates(pcs).forEach((p,pi)=>{ const t=kindOf(p), key=t+'|'+p.face+(split?'|'+(p.idx!=null?p.idx:pi):''); (G[key]=G[key]||{t,face:p.face,ps:[]}).ps.push(p); });
  const cnt={};
  Object.keys(G).forEach(key=>{ const g=G[key], t=g.t, mt=g.ps[0].mnt||{}; cnt[t]=(cnt[t]||0)+1;
    const o={face:g.face,key};
    if(t==='sbeam'){ o.sec=mt.sec||'H-200x100x5.5x8'; o.orient=g.face==='wall'?'perp':'par'; }
    else if(t==='scol'){ o.sec=mt.sec||'H-150x150x7x10'; if(g.face!=='wall'){ o.cond='CT'; } }
    else if(t==='beam'){ o.b=+mt.b||20; o.h=+mt.h||40; o.orient=g.face==='wall'?'perp':'par'; }
    else if(t==='col'){ o.b=+mt.b||30; o.h=+mt.h||30; if(g.face!=='wall'){ o.cond='CT'; } }
    else { o.h=+mt.t||(t==='slab'?12:20); }
    const m=newMember(t,o); m.id=TYPES[t].p+cnt[t]; m.auto=true;
    const pts=g.ps.flatMap(p=>(p.merged&&p.nodes?p.nodes:[p.node]).map(n=>({node:n,B:+(p.pl||{}).B||20,N:+(p.pl||{}).N||20})));
    m.pts=pts; m.name=`${TYPES[t].n} ${m.id} (จุด ${pts.map(q=>q.node).join(', ')})`; place(m,nd);
    out.push(m); });
  return out;
}
/* ตำแหน่งจุดยึดตามแนวช่วง a (cm จากปลาย A / ฐาน) — ค่าตั้งต้นกึ่งกลางช่วง ตามระยะจริงระหว่างจุด */
function place(m,nd){
  const T=baseT(m), vert=T==='wall'||(T==='col'&&m.face==='wall'), coord=q=>vert?nd(q.node).y:nd(q.node).x;
  if(T==='col'&&m.face!=='wall'){ m.pts.forEach(q=>{ if(q.a==null) q.a=m.L; }); return; }
  const perp=(T==='beam'||T==='slab')&&m.orient==='perp';
  const cs=m.pts.map(coord), mn=Math.min(...cs), mx=Math.max(...cs), a0=m.a0!=null&&m.a0!==''?+m.a0:(m.L-(perp?0:(mx-mn)))/2;
  m.pts.forEach((q,i)=>{ if(q.a==null||q.auto!==false) { q.a=Math.max(0,Math.min(m.L,a0+(perp?0:cs[i]-mn))); q.auto=true; } });
}
/* ---------- ตำแหน่งเหล็กเสริม ---------- */
function layerY(m,li){ // ระยะศูนย์กลางเหล็กจากผิวด้านของมัน (cm)
  const L=m.bars[li], same=m.bars.filter(b=>b.face===L.face&&b.face!=='side');
  if(L.y!=null&&L.y!==''&&+L.y>0) return +L.y;
  if(strip(m)){ const ord=same.slice().sort((a,b)=>(a.layer||1)-(b.layer||1)); let y=m.cov; for(const b of ord){ if(b===L) return y+b.db/2; y+=b.db; } return m.cov+L.db/2; }
  const c0=m.cov+(m.st?m.st.db:0); const ord=same.slice().sort((a,b)=>(a.layer||1)-(b.layer||1)); let y=c0;
  for(const b of ord){ if(b===L) return y+b.db/2; y+=b.db+Math.max(2.5,b.db); } return c0+L.db/2;
}
/* จุดเหล็กทั้งหมดในหน้าตัด {x,y,A,li,db} — y จากผิวบน (top) · x จากขอบซ้าย · พื้น/ผนัง ต่อความกว้าง b (เฉพาะเหล็กหลัก) */
function barPts(m,bw){
  const out=[], h=m.h;
  if(strip(m)){ const B=bw||m.b||100; m.bars.forEach((L,li)=>{ if(L.dir!=='main'||!(L.s>0)||!(L.db>0)) return; const y=L.face==='top'?layerY(m,li):h-layerY(m,li); out.push({x:B/2,y,A:barA(L.db)*B/L.s,li,db:L.db,s:L.s}); }); return out; }
  const b=m.b, c0=m.cov+m.st.db; let yT=null,yB=null;
  m.bars.forEach((L,li)=>{ if(L.face==='side'||!(L.n>0)||!(L.db>0)) return; const yy=layerY(m,li), y=L.face==='top'?yy:h-yy, x0=c0+L.db/2, x1=b-x0;
    if(L.face==='top'&&(yT==null||y<yT)) yT=y; if(L.face==='bot'&&(yB==null||y>yB)) yB=y;
    for(let i=0;i<L.n;i++) out.push({x:L.n>1?x0+i*(x1-x0)/(L.n-1):b/2,y,A:barA(L.db),li,db:L.db}); });
  m.bars.forEach((L,li)=>{ if(L.face!=='side'||!(L.n>0)||!(L.db>0)) return; const t=yT!=null?yT:c0+L.db/2, bt=yB!=null?yB:h-c0-L.db/2, x0=c0+L.db/2;
    for(let i=1;i<=L.n;i++){ const y=t+i*(bt-t)/(L.n+1); out.push({x:x0,y,A:barA(L.db),li,db:L.db}); out.push({x:b-x0,y,A:barA(L.db),li,db:L.db}); } });
  return out;
}
/* ---------- แผนภาพ P–M ทั่วไป (strain compatibility ACI 22.2) — pts {d,A} d จากผิวรับแรงอัด ---------- */
function phiEps(R,P,et){ const ety=R.fy/ES; if(et<=ety) return P.c; if(et>=ety+0.003) return P.f; return P.c+(P.f-P.c)*(et-ety)/0.003; }
function pmc(R,b,h,pts){
  const fc=R.fc, fy=R.fy, P=phiOf(R), Ast=pts.reduce((s,q)=>s+q.A,0), Ag=b*h, b1=beta1(fc), dmax=pts.length?Math.max(...pts.map(q=>q.d)):h*0.9;
  const P0=0.85*fc*(Ag-Ast)+fy*Ast, cap=0.80*P.c*P0, cv=[];
  cv.push({c:0,P:-fy*Ast,M:0,phi:P.f,pP:-P.f*fy*Ast,pM:0,et:1});
  for(let i=0;i<=90;i++){ const c=Math.max(0.05,dmax)*Math.pow(10,-2+i*(3/90)), a=Math.min(b1*c,h); let Pn=0.85*fc*a*b, Mn=0.85*fc*a*b*(h/2-a/2);
    pts.forEach(q=>{ const e=0.003*(c-q.d)/c; let fs=Math.max(-fy,Math.min(fy,ES*e)); if(q.d<a) fs-=0.85*fc; Pn+=q.A*fs; Mn+=q.A*fs*(h/2-q.d); });
    const et=0.003*(dmax-c)/c, ph=phiEps(R,P,et); cv.push({c,P:Pn,M:Mn,phi:ph,pP:Math.min(ph*Pn,cap),pM:ph*Mn,et}); }
  cv.push({c:1e9,P:P0,M:0,phi:P.c,pP:cap,pM:0,et:-0.003});
  return {pts:cv,P0,cap,Ast,Ag,b1,dmax};
}
function pmRatio(cv,Pu,Mu){ Mu=Math.abs(Mu); if(Math.hypot(Pu,Mu)<1e-6) return {r:0,phiPn:0,phiMn:0,phi:0};
  let best=Infinity, at=null; const p=cv.pts;
  for(let i=0;i<p.length-1;i++){ const x1=p[i].pM,y1=p[i].pP,x2=p[i+1].pM,y2=p[i+1].pP, dx=x2-x1, dy=y2-y1, den=Mu*dy-Pu*dx; if(Math.abs(den)<1e-12) continue;
    const s=(Pu*x1-Mu*y1)/den, t=(x1*dy-y1*dx)/den; if(s>=-1e-9&&s<=1+1e-9&&t>1e-12&&t<best){ best=t; at={phiMn:x1+s*dx,phiPn:y1+s*dy,phi:p[i].phi+s*(p[i+1].phi-p[i].phi),et:p[i].et+s*(p[i+1].et-p[i].et)}; } }
  if(!at) return {r:Infinity,phiPn:0,phiMn:0,phi:0}; return Object.assign({r:1/best},at); }
/* หน้าตัด: sg=+1 อัดด้านบน (โมเมนต์บวก / ด้าน 2 · หลัง) · sg=−1 อัดด้านล่าง · lat=true ดัดรอบแกนอ่อน (ความลึก b) */
function secCurve(R,m,sg,lat,bw){
  const P=barPts(m,bw); let b=strip(m)?(bw||m.b):m.b, h=m.h, pts;
  if(lat){ pts=P.map(q=>({d:sg>0?q.x:m.b-q.x,A:q.A})); const t=b; b=h; h=t; }
  else pts=P.map(q=>({d:sg>0?q.y:m.h-q.y,A:q.A}));
  const cv=pmc(R,b,h,pts); cv.b=b; cv.h=h; cv.dt=cv.dmax; return cv;
}
function asReq(Mu,b,d,fc,fy,phi){ const Rn=Mu/(phi*b*d*d), k=1-2*Rn/(0.85*fc); if(k<0) return Infinity; return 0.85*fc/fy*(1-sq(k))*b*d; }
/* ---------- วิเคราะห์ช่วง (คานช่วงเดียว) : P จุด (ลง +) · M คู่ควบ (ทวนเข็ม +) · w แผ่ (ลง +) ---------- */
function solve(L,cond,ld){
  const Ps=ld.P||[], Ms=ld.M||[], w=+ld.w||0;
  if(cond==='CT'){
    const M=x=>{ let s=0; Ps.forEach(q=>{ if(q.a>x) s-=q.P*(q.a-x); }); Ms.forEach(q=>{ if(q.a>x) s+=q.M; }); return s-w*(L-x)*(L-x)/2; };
    const V=x=>{ let s=0; Ps.forEach(q=>{ if(q.a>x) s+=q.P; }); return s+w*(L-x); };
    return {M,V,MA:M(0),MB:0,RA:Ps.reduce((s,q)=>s+q.P,0)+w*L,RB:0}; }
  const Mss=x=>{ let s=0; Ps.forEach(q=>{ s+=x<=q.a?q.P*(L-q.a)*x/L:q.P*q.a*(L-x)/L; }); Ms.forEach(q=>{ s+=x<q.a?q.M*x/L:-q.M*(L-x)/L; }); return s+w*x*(L-x)/2; };
  const Vss=x=>{ let s=0; Ps.forEach(q=>{ s+=x<q.a?q.P*(L-q.a)/L:-q.P*q.a/L; }); Ms.forEach(q=>{ s+=q.M/L; }); return s+w*(L/2-x); };
  let MA=0,MB=0;
  if(cond==='FF'||cond==='FP'){ const IA=integ(x=>Mss(x)*(L-x),0,L,400), IB=integ(x=>Mss(x)*x,0,L,400);
    if(cond==='FF'){ const a11=L*L/3,a12=L*L/6, det=a11*a11-a12*a12; MA=(-IA*a11+IB*a12)/det; MB=(-IB*a11+IA*a12)/det; }
    else MA=-3*IA/(L*L); }
  const M=x=>Mss(x)+MA*(1-x/L)+MB*x/L, V=x=>Vss(x)+(MB-MA)/L;
  return {M,V,MA,MB,RA:V(0),RB:-V(L)};
}
function torsion(L,cond,Ts){ // แรงบิดตามแนว (ปลายยึดแน่นต่อการบิดทั้งสองข้าง ยกเว้น CT)
  if(cond==='CT') return x=>Ts.reduce((s,q)=>s+(q.a>x?q.T:0),0);
  const TA=Ts.reduce((s,q)=>s+q.T*(L-q.a)/L,0); return x=>TA-Ts.reduce((s,q)=>s+(q.a<x?q.T:0),0);
}
/* ---------- v2.15.3 แรงนอกระนาบที่จุดต่อ ----------
   คาน (แนวขนานระนาบ, ยึดผิวบน/ล่าง): H<sub>z</sub> ดัดแกนอ่อน · T = |R<sub>y</sub>|e<sub>z</sub> + H<sub>z</sub>(h/2)
   คาน (ยึดผิวข้าง): T = |R<sub>y</sub>|e<sub>z</sub> (H<sub>z</sub> ขนานแกนคาน ไม่ทำให้ดัด)
   เสา (ยึดผิวหน้า): H<sub>z</sub> ดัดแกนรอง · M<sub>y</sub> = |N|e<sub>z</sub> · T = H<sub>z</sub>(h/2) */
function oopOf(m,BT,Ry,N,h){ const hz=(+m.hzP||0)/100*Math.abs(Ry)+(+m.hzK||0), ez=+m.ez||0, o={Hz:0,Tc:0,My:0,hz,arm:h/2};
  if(BT==='beam'&&m.type!=='slab'){ if(m.face==='wall') o.Tc=Math.abs(Ry)*ez; else if(m.orient!=='perp'){ o.Hz=hz; o.Tc=Math.abs(Ry)*ez+hz*h/2; } }
  else if(BT==='col'){ o.Hz=hz; o.My=Math.abs(N)*ez; o.Tc=m.face==='wall'?hz*h/2:0; o.arm=m.face==='wall'?h/2:0; }   // เสา: แผ่นยึดข้างเสา → Hz กระทำที่ผิวเสา แขนบิด h/2
  return o; }
/* ---------- v2.15.3 นำเข้าแรงภายในจากผลวิเคราะห์โครงสร้าง (STAAD.Pro / ETABS / CSV) ----------
   วางตาราง (Tab / , / ; / ช่องว่าง) ที่มีหัวคอลัมน์ · แปลงหน่วยเป็น kg, kg-cm, cm
   ETABS "Element Forces - Frames": Station, P, V2, V3, T, M2, M3 (P ลบ = อัด)
   STAAD.Pro "Beam Force Detail" / "Beam End Forces": Dist (d), Fx, Fy, Fz, Mx, My, Mz (Fx บวก = อัด)
   ไม่มีหัวคอลัมน์ → ลำดับ x, N, V, Vz, T, My, Mz */
const IMP_U={'kN-m':{n:'kN, kN-m, m',f:101.97162,x:100},'tonf-m':{n:'tonf, tonf-m, m',f:1000,x:100},'kgf-m':{n:'kgf, kgf-m, m',f:1,x:100},'kgf-cm':{n:'kgf, kgf-cm, cm',f:1,x:1},'N-mm':{n:'N, N-mm, mm',f:0.10197162,x:0.1}};
const IMP_K={x:['station','dist','distance','d','x','loc','location','sta'],N:['p','fx','n','axial'],V:['v2','fy','vy','v','shear'],Vz:['v3','fz','vz'],T:['t','mx','torsion'],My:['m2','my'],Mz:['m3','mz','m','moment'],cs:['outputcase','case','l/c','lc','loadcase','combo','combination','load'],mem:['beam','member','frame','column','uniquename','label','element']};
function impHead(c){ return String(c).toLowerCase().replace(/\(.*?\)|\[.*?\]/g,'').replace(/\b(kn|kgf|tonf|tf|n|kg|m|mm|cm|kn-m|knm|kn·m)\b$/,'').replace(/[\s_]/g,'').replace(/kn-?m$|tonf-?m$|kgf-?m$|kgf-?cm$|n-?mm$/,''); }
function parseImp(text,o){ o=o||{}; const lines=String(text||'').split(/\r?\n/).map(l=>l.trim()).filter(l=>l&&!/^[-=*]+$/.test(l));
  if(!lines.length) return {rows:[],err:'ไม่มีข้อมูล'};
  const split=l=>l.indexOf('\t')>=0?l.split('\t'):l.indexOf(';')>=0?l.split(';'):l.indexOf(',')>=0?l.split(','):l.split(/\s{1,}/);
  const isNum=v=>/^[-+]?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?$/i.test(String(v).trim());
  let hi=-1, map=null, src=o.src||'', unit=o.unit||'';
  for(let i=0;i<Math.min(lines.length,12);i++){ const c=split(lines[i]); if(c.filter(isNum).length>=c.length/2) continue; const h=c.map(impHead), mp={};
    Object.keys(IMP_K).forEach(k=>{ let j=-1; for(const nm of IMP_K[k]){ j=h.findIndex((v,ii)=>v===nm&&!Object.values(mp).includes(ii)); if(j>=0) break; } if(j>=0) mp[k]=j; });
    if(mp.x!=null||mp.Mz!=null||mp.N!=null){ hi=i; map=mp; if(!src) src=h.some(v=>/^(m3|v2|p|station)$/.test(v))?'ETABS':h.some(v=>/^(mz|fy|fx)$/.test(v))?'STAAD':'CSV';
      if(!unit){ const t=lines[i].toLowerCase()+' '+(lines[i+1]||'').toLowerCase(); unit=/kn/.test(t)?'kN-m':/tonf|\btf\b/.test(t)?'tonf-m':/kgf-?cm|kg-cm/.test(t)?'kgf-cm':/kgf|\bkg\b/.test(t)?'kgf-m':/n-mm|\bmm\b/.test(t)?'N-mm':''; } break; } }
  if(!map){ map={x:0,N:1,V:2,Vz:3,T:4,My:5,Mz:6}; src=src||'CSV'; }
  unit=IMP_U[unit]?unit:'kN-m'; const U=IMP_U[unit], nsg=o.nsg!=null?o.nsg:(src==='ETABS'?-1:1), rows=[];
  for(let i=hi+1;i<lines.length&&rows.length<600;i++){ const c=split(lines[i]).map(v=>v.trim()); const g=k=>map[k]!=null&&isNum(c[map[k]])?+c[map[k]]:null;
    if(g('x')==null&&g('Mz')==null&&g('N')==null) continue;
    rows.push({x:(g('x')||0)*U.x,N:(g('N')||0)*U.f*nsg,V:(g('V')||0)*U.f,Vz:(g('Vz')||0)*U.f,T:(g('T')||0)*U.f*U.x,My:(g('My')||0)*U.f*U.x,Mz:(g('Mz')||0)*U.f*U.x,
      cs:map.cs!=null?String(c[map.cs]||''):'',mem:map.mem!=null?String(c[map.mem]||''):''}); }
  const keys=[...new Set(rows.map(r=>(r.mem?r.mem+' / ':'')+r.cs))];
  let sel=o.sel&&keys.includes(o.sel)?o.sel:'', best=-1; if(!sel) keys.forEach(k=>{ const v=Math.max(0,...rows.filter(r=>(r.mem?r.mem+' / ':'')+r.cs===k).map(r=>Math.abs(r.Mz)+Math.abs(r.My)*0.5+Math.abs(r.N)*1e-3)); if(v>best){ best=v; sel=k; } });
  return {src,unit,nsg,rows,keys,sel,err:rows.length?'':'อ่านแถวตัวเลขไม่ได้ — ตรวจหัวคอลัมน์/ตัวคั่น'}; }
function impRows(m){ const I=m&&m.imp; if(!I||!Array.isArray(I.rows)) return []; const k=I.sel||''; const r=I.rows.filter(q=>!k||((q.mem?q.mem+' / ':'')+(q.cs||''))===k); return r.slice().sort((a,b)=>a.x-b.x); }
function impFns(m){ const I=m&&m.imp; if(!I||I.off) return null; const r=impRows(m); if(!r.length) return null;
  const X=Math.max(...r.map(q=>q.x)), sc=X>1e-6&&Math.abs(X-m.L)>0.02*m.L?X/m.L:1, fl=I.flip?-1:1;
  const at=(k,z)=>{ const zz=z*sc; if(r.length===1||zz<=r[0].x) return r[0][k]; for(let i=1;i<r.length;i++) if(zz<=r[i].x){ const a=r[i-1],b=r[i],t=b.x-a.x>1e-9?(zz-a.x)/(b.x-a.x):1; return a[k]+(b[k]-a[k])*t; } return r[r.length-1][k]; };
  return {Mz:z=>fl*at('Mz',z),V:z=>at('V',z),T:z=>at('T',z),My:z=>at('My',z),Vz:z=>at('Vz',z),N:z=>at('N',z),Nmax:Math.max(...r.map(q=>q.N)),xs:r.map(q=>Math.min(m.L,q.x/sc)),sc,n:r.length,X,
    mx:{Mz:Math.max(...r.map(q=>Math.abs(q.Mz))),V:Math.max(...r.map(q=>Math.abs(q.V))),T:Math.max(...r.map(q=>Math.abs(q.T))),My:Math.max(...r.map(q=>Math.abs(q.My))),N:Math.max(...r.map(q=>q.N))}}; }
/* ---------- แรงจากจุดยึด → แรงบนชิ้นส่วน (ชุดแรง c) ---------- */
function memLoads(R,m,an,c,cfg){
  const res=an.res[c.id]; if(!res) return null; const nodes=an.model.nodes, nd=id=>nodes.find(n=>n.id===id)||{x:0,y:0};
  const mx=nodes.reduce((s,n)=>s+n.x,0)/Math.max(1,nodes.length), gD=cF(c,'D'), gL=cF(c,'L'), h=m.h, out={P:[],M:[],T:[],H:[],MY:[],N:0,w:0,pts:[],xp:[]};
  const BT=baseT(m), reps=(BT==='beam'&&m.orient==='perp'&&m.nrep>1)?Array.from({length:Math.min(12,m.nrep|0)},(_,i)=>i*(+m.srep||0)):[0];
  m.pts.forEach(q=>{ const Rr=res.reactions[q.node]; if(!Rr) return; const Rx=+Rr.Rx||0, Ry=+Rr.Ry||0, Mz=+Rr.Mz||0;
    const s=nd(q.node).x<=mx?1:-1, top=m.face!=='ceil', yr=top?h/2:-h/2;
    let P=0,M0=0,T=0,H=0,N=0;
    if(BT==='wall'||(BT==='col'&&m.face==='wall')){ P=-s*Rx; M0=-s*Mz-(h/2)*Ry; N=Ry; }
    else if(BT==='col'){ P=-Rx; M0=-Mz; N=Ry; }
    else if(BT==='beam'&&m.face==='wall'){ P=Ry; T=-s*Mz-(m.b/2)*Ry; H=-s*Rx; }
    else if(m.orient==='perp'){ P=Ry; T=-Mz+yr*Rx; H=-Rx; }
    else { P=Ry; M0=-Mz+yr*Rx; }
    if(m.type==='slab'&&m.orient==='perp'){ T=0; H=0; }
    /* v2.15.3 แรงนอกระนาบจากจุดต่อ: Hz = (hzP/100)|Ry| + hzK · เยื้องศูนย์ e_z ของแรงตั้งฉาก */
    const oop=oopOf(m,BT,Ry,N,h); T+=(T<0?-1:1)*oop.Tc;
    out.pts.push({node:q.node,a:q.a,Rx,Ry,Mz,P,M0,T,H,N,Hz:oop.Hz,Tc:oop.Tc,My:oop.My,hz:oop.hz,arm:oop.arm,c1:q.N||20,c2:q.B||20,Msc:Math.abs(m.type==='slab'&&m.orient==='perp'?(-Mz+yr*Rx):M0)+Math.abs(T)});
    reps.forEach(dx=>{ const a=Math.max(0,Math.min(m.L,q.a+dx)); if(P) out.P.push({a,P}); if(M0) out.M.push({a,M:M0}); if(T) out.T.push({a,T}); if(H) out.H.push({a,P:H}); if(oop.Hz) out.H.push({a,P:oop.Hz}); if(oop.My) out.MY.push({a,M:oop.My}); });
    out.N+=N*reps.length; });
  /* น้ำหนักตัวเอง + น้ำหนักบรรทุกเดิม */
  const sw=isSt(m)?((secOf(m)||{}).w||0)/100:0;   // kg/cm ของหน้าตัดเหล็ก
  if(m.type==='sbeam'){ out.w=sw*gD+((+m.wD||0)*gD+(+m.wL||0)*gL)/100; }
  else if(m.type==='scol'){ out.N+=sw*m.L*gD+(+m.wD||0)*gD+(+m.wL||0)*gL; }
  else if(m.type==='beam'){ out.w=(GC*m.b*m.h)*gD+((+m.wD||0)*gD+(+m.wL||0)*gL)/100; }
  else if(m.type==='slab'){ out.wpa=(GC*m.h)*gD+((+m.wD||0)*gD+(+m.wL||0)*gL)/1e4; }   // kg/cm² ต่อพื้นที่
  else if(m.type==='col'){ out.N+=GC*m.b*m.h*m.L*gD+(+m.wD||0)*gD+(+m.wL||0)*gL; }
  else { out.Nsw=GC*m.h*m.L*gD; }   // ผนัง: kg ต่อความกว้าง 1 cm
  /* v2.15.3 น้ำหนักบรรทุกเพิ่ม (แรงจุด D/L): คาน = แรงตั้งฉากที่ระยะ a · เสา = แรงอัดเพิ่ม */
  (m.xP||[]).forEach(q=>{ const Pu=(+q.D||0)*gD+(+q.L||0)*gL; if(!Pu) return; const a=Math.max(0,Math.min(m.L,+q.a||0)); out.xp.push({a,D:+q.D||0,L:+q.L||0,Pu});
    if(BT==='beam') out.P.push({a,P:Pu}); else if(BT==='col') out.N+=Pu; });
  out.gD=gD; out.gL=gL; return out;
}
/* ---------- ความกว้างประสิทธิผล (พื้น/ผนัง รับแรงเฉพาะจุด) ---------- */
function bEff(m,pts){
  if(!pts.length) return Math.min(+m.Bs||100,100);
  const vals=pts.map(q=>{ const a=Math.max(0,Math.min(m.L,q.a)), c=Math.min(q.c1,q.c2), x=m.cond==='CT'?m.L-a:Math.min(a,m.L-a);
    const be=m.cond==='CT'?1.2*(m.L-Math.max(0,m.L-a))+c:2.4*x*(1-x/m.L)+c; return Math.max(c+m.h,be); });
  return Math.max(20,Math.min(+m.Bs||300,...vals));
}
/* ---------- ช่วยสร้างขั้นตอน ---------- */
const stp=(t,h,b,ok,r,cmp)=>({t,h,b,ok:!!ok,r:isFinite(r)?r:(ok?0:Infinity),cmp:cmp?1:0});
const gRatio=st=>Math.max(0,...st.filter(x=>!x.cmp).map(x=>isFinite(x.r)?x.r:99));
const sqf=fc=>sq(fc);
const kOf=c=>c==='CT'?2.0:1.0;
const hminCoef=fy=>(0.4+fy*MPA/700);
function sample(m,ld){ const xs=[]; for(let i=0;i<=48;i++) xs.push(m.L*i/48); const I=impFns(m); if(I) I.xs.forEach(z=>xs.push(Math.max(0,Math.min(m.L,z)))); [...(ld.P||[]),...(ld.M||[])].forEach(q=>{ xs.push(Math.max(0,q.a-1e-6),Math.min(m.L,q.a+1e-6)); }); return xs.sort((a,b)=>a-b); }
/* ---------- ตรวจชิ้นส่วน ---------- */
function analyzeAll(R,m,cfg,an){
  const cs=[]; combos(cfg).forEach(c=>{ const ld=memLoads(R,m,an,c,cfg); if(!ld) return; cs.push({c,ld}); }); return cs;
}
function envelope(m,cs,getLd){
  let Mp={v:0},Mn={v:0},Vm={v:0},Tm={v:0},Hm={v:0}; const diag=[];
  const I=impFns(m);
  cs.forEach(x=>{ const ld=getLd(x), s0=solve(m.L,m.cond,ld), MY=x.ld.MY||[], l0=(x.ld.H.length||MY.length)?solve(m.L,m.cond,{P:x.ld.H,M:MY}):null, t0=x.ld.T.length?torsion(m.L,m.cond,x.ld.T):null;
    /* v2.15.3 รวมแรงภายในที่นำเข้าจากผลวิเคราะห์ (superposition) */
    const sol=I?Object.assign({},s0,{M:z=>s0.M(z)+I.Mz(z),V:z=>s0.V(z)+I.V(z)}):s0, lat=I&&I.mx.My>1e-9?{M:z=>(l0?l0.M(z):0)+I.My(z)}:l0, tor=I&&I.mx.T>1e-9?(z=>(t0?t0(z):0)+I.T(z)):t0;
    if(I&&!x.ld._imp){ x.ld._imp=1; if(baseT(m)==='col') x.ld.N=(+x.ld.N||0)+I.Nmax; }
    x.sol=sol; x.lat=lat; x.tor=tor; x.s0=s0; const xs=sample(m,ld); const dg={c:x.c,pts:[],lat:[],tor:[]};
    xs.forEach(z=>{ const M=sol.M(z), V=Math.abs(sol.V(Math.min(m.L-1e-6,Math.max(1e-6,z)))), T=tor?Math.abs(tor(z)):0, H=lat?Math.abs(lat.M(z)):0; dg.pts.push([z,M]); if(lat) dg.lat.push([z,lat.M(z)]); if(tor) dg.tor.push([z,tor(z)]);
      if(M>Mp.v) Mp={v:M,x:z,c:x.c,H,T}; if(M<Mn.v) Mn={v:M,x:z,c:x.c,H,T}; if(V>Vm.v) Vm={v:V,x:z,c:x.c,T}; if(T>Tm.v) Tm={v:T,x:z,c:x.c,V}; if(H>Hm.v) Hm={v:H,x:z,c:x.c}; });
    diag.push(dg); });
  return {Mp,Mn,Vm,Tm,Hm,diag};
}
function shearVc(R,b,d,rho,Nu,Ag,withAv,lam){ const fc=R.fc, ls=lamS(d);
  const vcA=0.17*KS*sqf(fc)+Math.max(-0.05*fc,(Nu||0)/(6*Ag)), vcB=0.66*KS*ls*Math.cbrt(Math.max(rho,1e-6))*sqf(fc)+(Nu||0)/(6*Ag);
  const vmax=0.42*KS*sqf(fc), vc=Math.max(0,Math.min(withAv?vcA:vcB,vmax));
  return {Vc:vc*b*d,vcA,vcB,vmax,ls,eq:withAv?'a':'b'}; }
function spacingSteps(m,out){
  const lbl=FACE[m.type]||{};
  if(strip(m)) return;
  const c0=m.cov+m.st.db, lim=m.type==='col'?Math.max(4,1.5*Math.max(...m.bars.map(b=>b.db))):null;
  m.bars.forEach((L,li)=>{ if(L.face==='side'||!(L.n>1)) return; const clr=(m.b-2*c0-L.n*L.db)/(L.n-1), need=m.type==='col'?Math.max(4,1.5*L.db):Math.max(2.5,L.db), ok=clr>=need-1e-9;
    out.push(stp(`ระยะช่องว่างเหล็ก ${lbl[L.face]||L.face} ชั้น ${L.layer||1} (ACI 318-25 ${m.type==='col'?'25.2.3':'25.2.1'})`,`${L.n}-${bn(L.db)} ในความกว้าง b = ${m.b} cm: ระยะช่องว่าง = (b − 2(c + d<sub>t</sub>) − n d<sub>b</sub>)/(n − 1) = (${m.b} − 2 × ${f2(c0)} − ${L.n} × ${L.db})/(${L.n} − 1) = <b>${f2(clr)}</b> cm ${ok?'≥':'<'} ${m.type==='col'?'max(4, 1.5d<sub>b</sub>)':'max(2.5, d<sub>b</sub>)'} = ${f2(need)} cm ${ok?'✔':'✘'}`,`ช่องว่าง ${f2(clr)} ${ok?'≥':'<'} ${f2(need)} cm`,ok,ok?need/Math.max(clr,1e-6):Math.max(1.001,need/Math.max(clr,1e-6)),1)); });
  ['bot','top'].forEach(fc=>{ const ls=m.bars.map((b,i)=>({b,i})).filter(o=>o.b.face===fc&&o.b.n>0).sort((a,b)=>(a.b.layer||1)-(b.b.layer||1)); for(let k=1;k<ls.length;k++){ const y1=layerY(m,ls[k-1].i), y2=layerY(m,ls[k].i), clr=y2-y1-(ls[k-1].b.db+ls[k].b.db)/2, ok=clr>=2.5-1e-9;
    out.push(stp(`ระยะช่องว่างระหว่างชั้นเหล็ก ${lbl[fc]} (ACI 318-25 25.2.2)`,`ชั้น ${ls[k-1].b.layer||1} ที่ ${f2(y1)} cm · ชั้น ${ls[k].b.layer||2} ที่ ${f2(y2)} cm จากผิว → ช่องว่าง = ${f2(y2-y1)} − (${ls[k-1].b.db} + ${ls[k].b.db})/2 = <b>${f2(clr)}</b> cm ${ok?'≥':'<'} 2.5 cm ${ok?'✔':'✘'}`,`ช่องว่างชั้น ${f2(clr)} cm`,ok,ok?2.5/Math.max(clr,1e-6):Math.max(1.001,2.5/Math.max(clr,1e-6)),1)); } });
}
/* --- คาน --- */
function beamCheck(R,m,cs){
  const P=phiOf(R), fc=R.fc, fy=R.fy, fyt=R.fyt, b=m.b, h=m.h, st=[], pts=barPts(m);
  const env=envelope(m,cs,x=>({P:x.ld.P,M:x.ld.M,w:x.ld.w}));
  const cvP=secCurve(R,m,1), cvN=secCurve(R,m,-1), lat=env.Hm.v>1e-6, cvL1=lat?secCurve(R,m,1,true):null, cvL2=lat?secCurve(R,m,-1,true):null;
  const Lr=m.L/(m.cond==='SS'?16:m.cond==='FP'?18.5:m.cond==='FF'?21:8), hmin=Lr*hminCoef(fy), hOk=h>=hmin-1e-9;
  st.push(stp('ความลึกคานขั้นต่ำ (ACI 318-25 ตาราง 9.3.1.1 — ไม่ต้องคำนวณการโก่งตัว)',`ℓ = ${f0(m.L)} cm · ${esc(COND[m.cond])} → ℓ/${m.cond==='SS'?16:m.cond==='FP'?18.5:m.cond==='FF'?21:8} = ${f1(Lr)} cm × (0.4 + f<sub>y</sub>/700) = ${f1(Lr)} × (0.4 + ${f0(fy*MPA)}/700) = <b>${f1(hmin)}</b> cm · h = ${h} cm ${hOk?'≥':'<'} h<sub>min</sub> ${hOk?'✔':'✘ (ต้องคำนวณการโก่งตัวตาม 24.2)'}`,`h ${h} ${hOk?'≥':'<'} ${f1(hmin)} cm`,hOk,hmin/h,1));
  const flex=(e,cv,sg)=>{ if(Math.abs(e.v)<1e-6) return null; const Mu=Math.abs(e.v), rr=pmRatio(cv,0,Mu); let rl=0, rL=null;
    if(lat&&e.H>1e-6){ rL=pmRatio(cvL1,0,e.H); const r2=pmRatio(cvL2,0,e.H); if(r2.r>rL.r) rL=r2; rl=rL.r; }
    const dd=cv.dmax, As=pts.filter(q=>sg>0?q.y>h/2:q.y<h/2).reduce((s,q)=>s+q.A,0), r=rr.r+rl;
    st.push(stp(`ดัด${sg>0?'บวก (ท้องคานรับแรงดึง)':'ลบ (หลังคานรับแรงดึง)'} (ACI 22.2–22.3 · φ ตาม ε<sub>t</sub> 21.2.2)${rL?' + ดัดแกนอ่อนจากแรงด้านข้าง':''} — ${esc(e.c.name)}`,
      `M<sub>u</sub> = <b>${fm(Mu)}</b> kg-m ที่ x = ${f0(e.x)} cm · d<sub>t</sub> = ${f2(dd)} cm · A<sub>s</sub> ด้านรับแรงดึง = ${f2(As)} cm² · β<sub>1</sub> = ${f3(cv.b1)}<br>strain compatibility (εcu = 0.003, f<sub>s</sub> = E<sub>s</sub>ε<sub>s</sub> ≤ f<sub>y</sub>, บล็อก 0.85f'c × β<sub>1</sub>c): ε<sub>t</sub> = ${f3(rr.et)} → φ = ${f3(rr.phi)} → φM<sub>n</sub> = <b>${fm(rr.phiMn)}</b> kg-m → M<sub>u</sub>/φM<sub>n</sub> = ${fm(Mu)}/${fm(rr.phiMn)} = <b>${f3(rr.r)}</b>${rL?`<br>แรงด้านข้าง (ตั้งฉากคาน) M<sub>u,y</sub> = ${fm(e.H)} kg-m · φM<sub>n,y</sub> = ${fm(rL.phiMn)} kg-m → ${f3(rL.r)} · รวมเชิงเส้น ${f3(rr.r)} + ${f3(rL.r)} = <b>${f3(r)}</b>`:''}`,
      `M<sub>u</sub> ${fm(Mu)} / φM<sub>n</sub> ${fm(rr.phiMn)} kg-m${rL?` + ด้านข้าง ${f3(rL.r)}`:''}`,r<=1+1e-9,r));
    return {Mu,rr,dd,As}; };
  const fP=flex(env.Mp,cvP,1), fN=flex(env.Mn,cvN,-1);
  /* As,min */
  const dP=cvP.dmax, AsB=pts.filter(q=>q.y>h/2).reduce((s,q)=>s+q.A,0), Amin=Math.max(0.25*KS*sqf(fc),1.4/MPA)/fy*b*dP, aOk=AsB>=Amin-1e-9||(fP&&AsB>=4/3*asReq(fP.Mu,b,dP,fc,fy,P.f));
  st.push(stp('เหล็กรับแรงดึงขั้นต่ำ (ACI 318-25 9.6.1.2)',`A<sub>s,min</sub> = max(0.25√f'c, 1.4)/f<sub>y</sub> × b d = max(${f2(0.25*KS*sqf(fc))}, ${f2(1.4/MPA)}) / ${fy} × ${b} × ${f1(dP)} = <b>${f2(Amin)}</b> cm² · A<sub>s</sub> ล่าง = ${f2(AsB)} cm² ${aOk?'✔':'✘'}`,`A<sub>s</sub> ${f2(AsB)} ${AsB>=Amin?'≥':'<'} ${f2(Amin)} cm²`,aOk,Amin/Math.max(AsB,1e-6),1));
  /* เฉือน + บิด */
  const d=Math.max(dP,0.8*h), Vu=env.Vm.v, Av=m.st.legs*barA(m.st.db), s=m.st.s, rhoW=AsB/(b*d);
  const AvMin=Math.max(0.062*KS*sqf(fc),0.35/MPA)*b*s/fyt, withAv=Av>=AvMin-1e-9, vc=shearVc(R,b,d,rhoW,0,b*h,withAv), Vc=vc.Vc, Vs=Math.min(Av*fyt*d/s,0.66*KS*sqf(fc)*b*d), phV=P.v*(Vc+Vs);
  const Tu=Math.max(env.Tm.v,env.Vm.T||0), Acp=b*h, pcp=2*(b+h), Tth=0.083*KS*sqf(fc)*Acp*Acp/pcp, torOn=Tu>P.v*Tth;
  const c1=m.cov+m.st.db/2, x1=b-2*c1, y1=h-2*c1, Aoh=x1*y1, ph=2*(x1+y1), Ao=0.85*Aoh;
  const AtS=torOn?Tu/(P.v*2*Ao*fyt):0, AvS=Math.max(0,(Vu/P.v-Vc))/(fyt*d), need=AvS+2*AtS, prov=Av/s, vr=Math.max(Vu/phV,need/Math.max(prov,1e-9));
  st.push(stp(`แรงเฉือน (ACI 318-25 22.5.1.1, 22.5.5.1 ${withAv?'(a)':'(b)'}, 22.5.8.5) — ${env.Vm.c?esc(env.Vm.c.name):'-'}`,
    `V<sub>u</sub> = <b>${f0(Vu)}</b> kg · d = ${f1(d)} cm · ${withAv?`A<sub>v</sub> ≥ A<sub>v,min</sub> → V<sub>c</sub> = 0.17λ√f'c b d = ${f2(vc.vcA)} × ${b} × ${f1(d)}`:`A<sub>v</sub> < A<sub>v,min</sub> → V<sub>c</sub> = 0.66λ<sub>s</sub>λ(ρ<sub>w</sub>)<sup>1/3</sup>√f'c b d = ${f2(vc.vcB)} × ${b} × ${f1(d)}`} = ${f0(Vc)} kg (≤ 0.42√f'c b d)<br>V<sub>s</sub> = A<sub>v</sub>f<sub>yt</sub>d/s = ${f3(Av)} × ${fyt} × ${f1(d)} / ${s} = ${f0(Vs)} kg (≤ 0.66√f'c b d) → φV<sub>n</sub> = ${P.v} × (${f0(Vc)} + ${f0(Vs)}) = <b>${f0(phV)}</b> kg → V<sub>u</sub>/φV<sub>n</sub> = <b>${f3(Vu/phV)}</b>${torOn?` · เหล็กปลอกที่ต้องการรวมบิด (A<sub>v</sub>/s + 2A<sub>t</sub>/s) = ${f3(AvS)} + 2 × ${f3(AtS)} = ${f3(need)} cm²/cm เทียบ ${f3(prov)} cm²/cm`:''} → อัตราส่วน <b>${f3(vr)}</b>`,
    `V<sub>u</sub> ${f0(Vu)} / φV<sub>n</sub> ${f0(phV)} kg`,vr<=1+1e-9,vr));
  if(Tu>1e-6){ const lim=Math.sqrt(Math.pow(Vu/(b*d),2)+Math.pow(Tu*ph/(1.7*Aoh*Aoh),2)), cap=P.v*(Vc/(b*d)+0.66*KS*sqf(fc)), tr=torOn?lim/cap:Tu/(P.v*Tth);
    const Al=AtS*ph*fyt/fy, AlMin=torOn?Math.max(0,0.42*KS*sqf(fc)*Acp/fy-Math.max(AtS,0.175/MPA*b/fyt)*ph*fyt/fy):0, Ast=pts.reduce((a,q)=>a+q.A,0), used=(fP?asReq(fP.Mu,b,fP.dd,fc,fy,P.f):0)+(fN?asReq(fN.Mu,b,fN.dd,fc,fy,P.f):0), avail=Math.max(0,Ast-used), lr=torOn?(used+Math.max(Al,AlMin))/Math.max(Ast,1e-9):0;   // v2.15.3 รวมเหล็กยืนที่ต้องใช้ (ดัด + บิด) เทียบที่ใส่จริง — เดิมหารด้วยเหล็กเหลือ 0 → อัตราส่วนล้น
    st.push(stp(`แรงบิด (ACI 318-25 22.7.4 เกณฑ์ · 22.7.6 เหล็ก · 22.7.7 ขนาดหน้าตัด) — ${env.Tm.c?esc(env.Tm.c.name):'-'}`,
      `T<sub>u</sub> = <b>${fm(Tu)}</b> kg-m · A<sub>cp</sub> = ${f0(Acp)} cm² · p<sub>cp</sub> = ${f0(pcp)} cm · T<sub>th</sub> = 0.083λ√f'c A<sub>cp</sub>²/p<sub>cp</sub> = ${fm(Tth)} kg-m · φT<sub>th</sub> = ${fm(P.v*Tth)} kg-m → ${torOn?'<b>ต้องออกแบบเหล็กรับบิด</b>':'น้อยกว่าเกณฑ์ ไม่ต้องคิดผลบิด ✔'}${torOn?`<br>A<sub>oh</sub> = ${f1(x1)} × ${f1(y1)} = ${f0(Aoh)} cm² · p<sub>h</sub> = ${f1(ph)} cm · A<sub>o</sub> = 0.85A<sub>oh</sub> = ${f0(Ao)} cm² · θ = 45°<br>A<sub>t</sub>/s = T<sub>u</sub>/(φ 2A<sub>o</sub> f<sub>yt</sub>) = ${f0(Tu)}/(${P.v} × 2 × ${f0(Ao)} × ${fyt}) = ${f3(AtS)} cm²/cm · A<sub>ℓ</sub> = (A<sub>t</sub>/s)p<sub>h</sub>f<sub>yt</sub>/f<sub>y</sub> = ${f2(Al)} cm² (≥ A<sub>ℓ,min</sub> ${f2(AlMin)}) · เหล็กยืนที่ต้องใช้รวม A<sub>s,ดัด</sub> + A<sub>ℓ</sub> = ${f2(used)} + ${f2(Math.max(Al,AlMin))} = ${f2(used+Math.max(Al,AlMin))} cm² เทียบที่ใส่ ΣA<sub>s</sub> = ${f2(Ast)} cm² → ${f3(lr)}<br>ขนาดหน้าตัด √[(V<sub>u</sub>/bd)² + (T<sub>u</sub>p<sub>h</sub>/1.7A<sub>oh</sub>²)²] = ${f2(lim)} ksc ≤ φ(V<sub>c</sub>/bd + 0.66√f'c) = ${f2(cap)} ksc → ${f3(lim/cap)}`:''} → อัตราส่วน <b>${f3(Math.max(tr,lr))}</b>`,
      `T<sub>u</sub> ${fm(Tu)} kg-m ${torOn?'ออกแบบเหล็กรับบิด':'< φT<sub>th</sub> '+fm(P.v*Tth)}`,Math.max(tr,lr)<=1+1e-9,Math.max(tr,lr))); }
  /* เหล็กปลอก */
  const vsHi=Vs>0.33*KS*sqf(fc)*b*d, smax=Math.min(vsHi?d/4:d/2,vsHi?30:60,torOn?Math.min(ph/8,30):1e9), sOk=s<=smax+1e-9, avOk=Av>=AvMin-1e-9||Vu<=0.5*P.v*Vc;
  st.push(stp('เหล็กปลอก ระยะและปริมาณขั้นต่ำ (ACI 318-25 9.7.6.2.2 · 9.6.3.4 · 9.7.6.3.3)',`${m.st.legs} ขา ${bn(m.st.db)} @ ${s} cm · s<sub>max</sub> = ${vsHi?'min(d/4, 30)':'min(d/2, 60)'}${torOn?' และ min(p<sub>h</sub>/8, 30)':''} = <b>${f1(smax)}</b> cm ${sOk?'✔':'✘'} · A<sub>v,min</sub> = max(0.062√f'c, 0.35) b s/f<sub>yt</sub> = ${f3(AvMin)} cm² · A<sub>v</sub> = ${f3(Av)} cm² ${avOk?'✔':'✘'}`,`${bn(m.st.db)}@${s} (s<sub>max</sub> ${f1(smax)})`,sOk&&avOk,Math.max(s/smax,AvMin/Av),1));
  /* ระยะเหล็กควบคุมรอยร้าว 24.3.2 */
  const bl=m.bars.find(L=>L.face==='bot'&&(L.layer||1)===1&&L.n>1);
  if(bl){ const c0=m.cov+m.st.db+bl.db/2, sc=(b-2*c0)/(bl.n-1), fs=2/3*fy*MPA, cc=m.cov+m.st.db, smx=Math.min(38*(280/fs)-2.5*cc,30*(280/fs)), ok=sc<=smx+1e-9;
    st.push(stp('ระยะเหล็กควบคุมรอยร้าว (ACI 318-25 24.3.2)',`f<sub>s</sub> = 2/3 f<sub>y</sub> = ${f0(fs)} MPa · c<sub>c</sub> = ${f1(cc)} cm → s ≤ min(38(280/f<sub>s</sub>) − 2.5c<sub>c</sub>, 30(280/f<sub>s</sub>)) = <b>${f1(smx)}</b> cm · ระยะเหล็กล่าง = ${f1(sc)} cm ${ok?'✔':'✘'}`,`s ${f1(sc)} ≤ ${f1(smx)} cm`,ok,sc/smx,1)); }
  spacingSteps(m,st);
  return {st,env,cvP,cvN,Vu,Tu,torOn};
}
/* --- พื้น (แถบรับแรงเฉพาะจุด) --- */
function slabCheck(R,m,cs){
  const P=phiOf(R), fc=R.fc, fy=R.fy, h=m.h, st=[];
  const allPts=cs.length?cs[0].ld.pts:[], be=bEff(m,allPts);
  const env=envelope(m,cs,x=>({P:x.ld.P,M:x.ld.M,w:(x.ld.wpa||0)*be}));
  const cvP=secCurve(R,m,1,false,be), cvN=secCurve(R,m,-1,false,be);
  const div=m.cond==='SS'?20:m.cond==='FP'?24:m.cond==='FF'?28:10, hmin=m.L/div*hminCoef(fy), hOk=h>=hmin-1e-9;
  st.push(stp('ความหนาพื้นทางเดียวขั้นต่ำ (ACI 318-25 ตาราง 7.3.1.1)',`ℓ/${div} × (0.4 + f<sub>y</sub>/700) = ${f0(m.L)}/${div} × ${f3(hminCoef(fy))} = <b>${f1(hmin)}</b> cm · h = ${h} cm ${hOk?'✔':'✘ (ต้องคำนวณการโก่งตัว)'}`,`h ${h} ${hOk?'≥':'<'} ${f1(hmin)} cm`,hOk,hmin/h,1));
  st.push(stp('ความกว้างประสิทธิผลรับแรงเฉพาะจุด b<sub>e</sub> (แนวทาง IS 456 ข้อ 24.3.2 · ACI 318-25 ไม่ระบุ)',`b<sub>e</sub> = ${m.cond==='CT'?'1.2a + c':'k x(1 − x/ℓ) + c, k = 2.4'} (c = ด้านแคบของแผ่นยึด, x = ระยะถึงจุดรองรับใกล้สุด) จำกัดไม่เกินความกว้างพื้นที่มี ${f0(+m.Bs||300)} cm → <b>b<sub>e</sub> = ${f0(be)} cm</b> · น้ำหนักพื้นแผ่บนแถบ w = (γ<sub>D</sub>(2,400h + w<sub>D</sub>) + γ<sub>L</sub>w<sub>L</sub>) × b<sub>e</sub>`,`b<sub>e</sub> = ${f0(be)} cm`,true,0,1));
  const fl=(e,cv,sg)=>{ if(Math.abs(e.v)<1e-6) return null; const Mu=Math.abs(e.v), rr=pmRatio(cv,0,Mu);
    st.push(stp(`ดัด${sg>0?'บวก (เหล็กล่าง)':'ลบ (เหล็กบน)'} ต่อแถบ b<sub>e</sub> (ACI 22.2–22.3) — ${esc(e.c.name)}`,`M<sub>u</sub> = <b>${fm(Mu)}</b> kg-m ที่ x = ${f0(e.x)} cm · d<sub>t</sub> = ${f2(cv.dmax)} cm · A<sub>s</sub> = ${f2(cv.Ast)} cm² ในแถบ ${f0(be)} cm · ε<sub>t</sub> = ${f3(rr.et)} → φ = ${f3(rr.phi)} · φM<sub>n</sub> = <b>${fm(rr.phiMn)}</b> kg-m → <b>${f3(rr.r)}</b>`,`M<sub>u</sub> ${fm(Mu)} / φM<sub>n</sub> ${fm(rr.phiMn)} kg-m`,rr.r<=1+1e-9,rr.r)); return rr; };
  fl(env.Mp,cvP,1); fl(env.Mn,cvN,-1);
  /* เฉือนทางเดียว */
  const mb=m.bars.filter(L=>L.face==='bot'&&L.dir==='main'), d=h-(mb.length?layerY(m,m.bars.indexOf(mb[0])):m.cov+0.6), As=barPts(m,be).filter(q=>q.y>h/2).reduce((s,q)=>s+q.A,0), vc=shearVc(R,be,d,As/(be*d),0,be*h,false), phV=P.v*vc.Vc, Vu=env.Vm.v, vr=Vu/phV;
  st.push(stp(`แรงเฉือนทางเดียว (ACI 318-25 22.5.5.1 (b) · 7.6.3.1 ไม่มีเหล็กปลอก)`,`V<sub>u</sub> = <b>${f0(Vu)}</b> kg · d = ${f1(d)} cm · λ<sub>s</sub> = √(2/(1 + 0.004d)) = ${f3(vc.ls)} · ρ<sub>w</sub> = ${f2(As)}/(${f0(be)} × ${f1(d)}) = ${(As/(be*d)).toFixed(4)} · V<sub>c</sub> = 0.66λ<sub>s</sub>(ρ<sub>w</sub>)<sup>1/3</sup>√f'c b<sub>e</sub>d = ${f0(vc.Vc)} kg → φV<sub>c</sub> = <b>${f0(phV)}</b> kg → <b>${f3(vr)}</b>`,`V<sub>u</sub> ${f0(Vu)} / φV<sub>c</sub> ${f0(phV)} kg`,vr<=1+1e-9,vr));
  punching(R,m,cs,d,st);
  stripMin(R,m,st,'slab');
  return {st,env,cvP,cvN,be,Vu};
}
/* --- เฉือนทะลุรอบแผ่นยึด (ACI 22.6) --- */
function punching(R,m,cs,d,st){
  const P=phiOf(R), fc=R.fc; let gov=null;
  cs.forEach(x=>x.ld.pts.forEach(q=>{ const Vu=Math.abs(m.type==='wall'?q.P:q.P), Msc=q.Msc;
    const b1=q.c1+d, b2=q.c2+d, b0=2*(b1+b2), bt=Math.max(q.c1,q.c2)/Math.min(q.c1,q.c2), ls=lamS(d);
    const v1=0.33*KS*ls*sqf(fc), v2=0.17*KS*(1+2/bt)*ls*sqf(fc), v3=0.083*KS*(2+40*d/b0)*ls*sqf(fc), vc=Math.min(v1,v2,v3);
    const gf=1/(1+2/3*sq(b1/b2)), gv=1-gf, Jc=d*b1*b1*b1/6+b1*d*d*d/6+d*b2*b1*b1/2, vu=Vu/(b0*d)+gv*Msc*(b1/2)/Jc, r=vu/(P.v*vc);
    if(!gov||r>gov.r) gov={x,q,Vu,Msc,b1,b2,b0,bt,ls,v1,v2,v3,vc,gv,Jc,vu,r}; }));
  if(!gov) return;
  const g=gov;
  st.push(stp(`เฉือนทะลุรอบแผ่นยึด จุด ${esc(g.q.node)} (ACI 318-25 22.6.4–22.6.5 · 8.4.4.2 โมเมนต์ไม่สมดุล) — ${esc(g.x.c.name)}`,
    `แผ่น ${f0(g.q.c1)}×${f0(g.q.c2)} cm · d = ${f1(d)} cm · หน้าตัดวิกฤตที่ d/2: b<sub>1</sub> = ${f1(g.b1)} · b<sub>2</sub> = ${f1(g.b2)} · b<sub>o</sub> = <b>${f1(g.b0)}</b> cm · β = ${f2(g.bt)} · λ<sub>s</sub> = ${f3(g.ls)}<br>v<sub>c</sub> = min(0.33, 0.17(1 + 2/β), 0.083(2 + α<sub>s</sub>d/b<sub>o</sub>)) λ<sub>s</sub>√f'c = min(${f2(g.v1)}, ${f2(g.v2)}, ${f2(g.v3)}) = <b>${f2(g.vc)}</b> ksc<br>V<sub>u</sub> = ${f0(g.Vu)} kg · M<sub>sc</sub> = ${fm(g.Msc)} kg-m · γ<sub>v</sub> = ${f3(g.gv)} · J<sub>c</sub> = ${f0(g.Jc)} cm⁴ → v<sub>u</sub> = V<sub>u</sub>/(b<sub>o</sub>d) + γ<sub>v</sub>M<sub>sc</sub>c/J<sub>c</sub> = <b>${f2(g.vu)}</b> ksc ≤ φv<sub>c</sub> = ${f2(P.v*g.vc)} ksc → <b>${f3(g.r)}</b>`,
    `v<sub>u</sub> ${f2(g.vu)} / φv<sub>c</sub> ${f2(P.v*g.vc)} ksc`,g.r<=1+1e-9,g.r));
}
/* --- เหล็กขั้นต่ำ/ระยะ พื้น-ผนัง --- */
function stripMin(R,m,st,kind){
  const h=m.h, fy=R.fy, lbl=FACE[m.type];
  const rhoOf=(face,dir)=>m.bars.filter(L=>(face==null||L.face===face)&&L.dir===dir&&L.s>0).reduce((s,L)=>s+barA(L.db)/L.s,0)/h;   // ต่อความกว้าง 1 cm
  if(kind==='slab'){ const rB=rhoOf('bot','main'), rD=rhoOf(null,'dist'), lim=0.0018, ok1=rB>=lim-1e-9, ok2=rD>=lim-1e-9;
    st.push(stp('เหล็กเสริมขั้นต่ำพื้น (ACI 318-25 7.6.1.1 · 24.4.3.2 : 0.0018A<sub>g</sub>)',`เหล็กหลักล่าง ρ = ${(rB*100).toFixed(3)}% ${ok1?'≥':'<'} 0.18% ${ok1?'✔':'✘'} · เหล็กกันร้าว (รวมบน+ล่าง) ρ = ${(rD*100).toFixed(3)}% ${ok2?'≥':'<'} 0.18% ${ok2?'✔':'✘'}`,`ρ หลัก ${(rB*100).toFixed(2)}% · กันร้าว ${(rD*100).toFixed(2)}%`,ok1&&ok2,Math.max(lim/Math.max(rB,1e-9),lim/Math.max(rD,1e-9)),1));
    m.bars.forEach(L=>{ if(!(L.s>0)) return; const sm=L.dir==='main'?Math.min(3*h,45):Math.min(5*h,45), ok=L.s<=sm+1e-9;
      st.push(stp(`ระยะเหล็ก ${lbl[L.face]} ${L.dir==='main'?'หลัก':'กันร้าว'} (ACI 318-25 ${L.dir==='main'?'7.7.2.3':'24.4.3.3'})`,`${bn(L.db)} @ ${L.s} cm ≤ ${L.dir==='main'?'min(3h, 45)':'min(5h, 45)'} = ${f1(sm)} cm ${ok?'✔':'✘'}`,`${bn(L.db)}@${L.s} ≤ ${f1(sm)}`,ok,L.s/sm,1)); });
    return; }
  const big=m.bars.some(L=>L.db>1.6), fyOk=fy*MPA>=420-1, rl=big||!fyOk?0.0015:0.0012, rt=big||!fyOk?0.0025:0.0020, rV=rhoOf(null,'main'), rH=rhoOf(null,'dist'), ok1=rV>=rl-1e-9, ok2=rH>=rt-1e-9;
  st.push(stp('เหล็กผนังขั้นต่ำ (ACI 318-25 ตาราง 11.6.1)',`เหล็กแนวตั้ง ρ<sub>ℓ</sub> = ${(rV*100).toFixed(3)}% ${ok1?'≥':'<'} ${(rl*100).toFixed(2)}% ${ok1?'✔':'✘'} · เหล็กแนวนอน ρ<sub>t</sub> = ${(rH*100).toFixed(3)}% ${ok2?'≥':'<'} ${(rt*100).toFixed(2)}% ${ok2?'✔':'✘'} (${big?'เหล็ก > DB16':fyOk?'เหล็ก ≤ DB16 และ f<sub>y</sub> ≥ 420 MPa':'f<sub>y</sub> < 420 MPa'})`,`ρ<sub>ℓ</sub> ${(rV*100).toFixed(2)}% · ρ<sub>t</sub> ${(rH*100).toFixed(2)}%`,ok1&&ok2,Math.max(rl/Math.max(rV,1e-9),rt/Math.max(rH,1e-9)),1));
  const sm=Math.min(3*h,45); m.bars.forEach(L=>{ if(!(L.s>0)) return; const ok=L.s<=sm+1e-9; st.push(stp(`ระยะเหล็กผนัง ${lbl[L.face]} ${L.dir==='main'?'แนวตั้ง':'แนวนอน'} (ACI 318-25 11.7.2.1 / 11.7.3.1)`,`${bn(L.db)} @ ${L.s} cm ≤ min(3h, 45) = ${f1(sm)} cm ${ok?'✔':'✘'}`,`${bn(L.db)}@${L.s} ≤ ${f1(sm)}`,ok,L.s/sm,1)); });
  const two=m.bars.some(L=>L.face==='bot'&&L.dir==='main')&&m.bars.some(L=>L.face==='top'&&L.dir==='main'), ok3=h<=25||two;
  st.push(stp('จำนวนชั้นเหล็กผนัง (ACI 318-25 11.7.2.3)',`h = ${h} cm ${h>25?'> 25 cm → ต้องเสริม 2 ชั้น (ด้านหน้าและหลัง)':'≤ 25 cm'} · ${two?'มีเหล็กทั้ง 2 ด้าน':'มีเหล็กด้านเดียว'} ${ok3?'✔':'✘'}`,two?'เหล็ก 2 ชั้น':'เหล็กชั้นเดียว',ok3,0,1));
}
/* --- ผนัง (แรงตั้งฉากผนังที่จุดยึด) --- */
function wallCheck(R,m,cs){
  const P=phiOf(R), fc=R.fc, fy=R.fy, h=m.h, st=[];
  const allPts=cs.length?cs[0].ld.pts:[], be=bEff(m,allPts);
  const env=envelope(m,cs,x=>({P:x.ld.P,M:x.ld.M,w:0}));
  const tmin=Math.max(10,m.L/25), tOk=h>=tmin-1e-9;
  st.push(stp('ความหนาผนังขั้นต่ำ (ACI 318-25 11.3.1.1 ผนังรับน้ำหนัก)',`h ≥ max(10 cm, ℓ<sub>u</sub>/25) = max(10, ${f0(m.L)}/25) = <b>${f1(tmin)}</b> cm · h = ${h} cm ${tOk?'✔':'✘'}`,`h ${h} ${tOk?'≥':'<'} ${f1(tmin)} cm`,tOk,tmin/h,1));
  st.push(stp('ความกว้างประสิทธิผลรับแรงเฉพาะจุด b<sub>e</sub> (แนวทาง IS 456 ข้อ 24.3.2)',`b<sub>e</sub> = 2.4x(1 − x/ℓ) + c จำกัดไม่เกินความยาวผนัง ${f0(+m.Bs||300)} cm → <b>b<sub>e</sub> = ${f0(be)} cm</b>`,`b<sub>e</sub> = ${f0(be)} cm`,true,0,1));
  const cvP=secCurve(R,m,1,false,be), cvN=secCurve(R,m,-1,false,be), Ec=15100*sq(fc), Ig=be*h*h*h/12, k=kOf(m.cond), Pc=Math.PI*Math.PI*0.4*Ec*Ig/(1+0.6)/Math.pow(k*m.L,2);
  let gov=null;
  cs.forEach(x=>{ const sol=x.sol||solve(m.L,m.cond,{P:x.ld.P,M:x.ld.M}); const Nu=Math.max(0,x.ld.N)+(x.ld.Nsw||0)*be, dl=Nu>=0.75*Pc?Infinity:Math.max(1,1/(1-Nu/(0.75*Pc)));
    sample(m,{P:x.ld.P,M:x.ld.M}).forEach(z=>{ const M=sol.M(z), Mmin=Nu*(1.5+0.03*h), Mu=Math.max(Math.abs(M),Mmin)*dl, cv=M>=0?cvN:cvP, rr=pmRatio(cv,Nu,Mu);
      if(!gov||rr.r>gov.rr.r) gov={x,z,M,Mu,Nu,dl,rr,face:M>=0?'หน้า':'หลัง',Mmin}; }); });
  if(gov){ const g=gov, ok=g.rr.r<=1+1e-9;
    st.push(stp(`แรงอัดร่วมดัดตั้งฉากผนัง (ACI 318-25 11.5.2 · 22.4 · 6.6.4 ขยายโมเมนต์ k = ${k}) — ${esc(g.x.c.name)}`,`P<sub>u</sub> = ${f0(g.Nu)} kg (แรงอัดจากจุดยึด + น้ำหนักผนังในแถบ) · M<sub>u</sub> = max(|M|, M<sub>min</sub>) × δ = max(${fm(Math.abs(g.M))}, ${fm(g.Mmin)}) × ${isFinite(g.dl)?f3(g.dl):'∞'} = <b>${fm(g.Mu)}</b> kg-m ที่ x = ${f0(g.z)} cm (ด้าน${g.face}รับแรงดึง)<br>P<sub>c</sub> = π² × 0.4E<sub>c</sub>I<sub>g</sub>/(1 + β<sub>dns</sub>)/(kℓ<sub>u</sub>)² = ${f0(Pc)} kg · φP<sub>n</sub> = ${f0(g.rr.phiPn)} kg · φM<sub>n</sub> = <b>${fm(g.rr.phiMn)}</b> kg-m (φ = ${f3(g.rr.phi)}) → <b>${f3(g.rr.r)}</b>`,`P<sub>u</sub> ${f0(g.Nu)} kg · M<sub>u</sub> ${fm(g.Mu)} / φM<sub>n</sub> ${fm(g.rr.phiMn)} kg-m`,ok,g.rr.r)); }
  const mb=m.bars.filter(L=>L.face==='bot'&&L.dir==='main'), d=h-(mb.length?layerY(m,m.bars.indexOf(mb[0])):m.cov+0.6), As=barPts(m,be).filter(q=>q.y>h/2).reduce((s,q)=>s+q.A,0), vc=shearVc(R,be,d,As/(be*d),0,be*h,false), phV=P.v*vc.Vc, Vu=env.Vm.v, vr=Vu/phV;
  st.push(stp('แรงเฉือนตั้งฉากผนัง (ACI 318-25 11.5.4 → 22.5.5.1 (b))',`V<sub>u</sub> = <b>${f0(Vu)}</b> kg · d = ${f1(d)} cm · V<sub>c</sub> = 0.66λ<sub>s</sub>(ρ<sub>w</sub>)<sup>1/3</sup>√f'c b<sub>e</sub>d = ${f0(vc.Vc)} kg → φV<sub>c</sub> = <b>${f0(phV)}</b> kg → <b>${f3(vr)}</b>`,`V<sub>u</sub> ${f0(Vu)} / φV<sub>c</sub> ${f0(phV)} kg`,vr<=1+1e-9,vr));
  punching(R,m,cs,d,st);
  stripMin(R,m,st,'wall');
  return {st,env,cvP,cvN,be,Vu};
}
/* --- เสา --- */
function colCheck(R,m,cs){
  const P=phiOf(R), fc=R.fc, fy=R.fy, fyt=R.fyt, b=m.b, h=m.h, Ag=b*h, st=[], pts=barPts(m), Ast=pts.reduce((s,q)=>s+q.A,0), rho=Ast/Ag, rOk=rho>=0.01-1e-9&&rho<=0.08+1e-9;
  st.push(stp('เหล็กยืน ρ<sub>g</sub> (ACI 318-25 10.6.1.1 : 0.01 ≤ ρ<sub>g</sub> ≤ 0.08)',`A<sub>st</sub> = ${pts.length} เส้น = ${f2(Ast)} cm² · A<sub>g</sub> = ${b} × ${h} = ${f0(Ag)} cm² → ρ<sub>g</sub> = <b>${(rho*100).toFixed(2)}%</b> ${rOk?'✔':'✘'}`,`ρ<sub>g</sub> ${(rho*100).toFixed(2)}%`,rOk,rOk?rho/0.08:Math.max(0.01/rho,rho/0.08),1));
  const env=envelope(m,cs,x=>({P:x.ld.P,M:x.ld.M,w:0}));
  const cvP=secCurve(R,m,1), cvN=secCurve(R,m,-1), Ec=15100*sq(fc), Ig=b*h*h*h/12, EI=0.4*Ec*Ig/1.6, k=kOf(m.cond), r=0.3*h, klr=k*m.L/r, Pc=Math.PI*Math.PI*EI/Math.pow(k*m.L,2), lim=m.cond==='CT'?22:34;
  let gov=null; const biax=cs.some(x=>x.lat), cvY1=biax?secCurve(R,m,1,true):null, cvY2=biax?secCurve(R,m,-1,true):null;
  const Igy=h*b*b*b/12, EIy=0.4*Ec*Igy/1.6, klry=k*m.L/(0.3*b), Pcy=Math.PI*Math.PI*EIy/Math.pow(k*m.L,2);
  cs.forEach(x=>{ const sol=x.sol, Nu=x.ld.N, dl=klr<=lim?1:(Nu>=0.75*Pc?Infinity:Math.max(1,1/(1-Math.max(0,Nu)/(0.75*Pc)))), dly=klry<=lim?1:(Nu>=0.75*Pcy?Infinity:Math.max(1,1/(1-Math.max(0,Nu)/(0.75*Pcy))));
    sample(m,{P:x.ld.P,M:x.ld.M}).forEach(z=>{ const M=sol.M(z), Mmin=Math.max(0,Nu)*(1.5+0.03*h), Mu=Math.max(Math.abs(M),Mmin)*dl, rr=pmRatio(M>=0?cvN:cvP,Nu,Mu);
      const My=x.lat?x.lat.M(z):0, Muy=Math.abs(My)*dly; let ry=null, rb=rr.r, how='';
      if(Muy>1e-6){ ry=pmRatio(My>=0?cvY2:cvY1,Nu,Muy); const P0=P.c*cvP.P0;
        if(Nu>=0.1*fc*Ag&&rr.phiPn>0&&ry.phiPn>0){ const Pni=1/(1/rr.phiPn+1/ry.phiPn-1/P0); rb=Nu/Pni; how=`Bresler (P<sub>u</sub> ≥ 0.1f'cA<sub>g</sub>): 1/φP<sub>ni</sub> = 1/φP<sub>nx</sub> + 1/φP<sub>ny</sub> − 1/φP<sub>o</sub> = 1/${f0(rr.phiPn)} + 1/${f0(ry.phiPn)} − 1/${f0(P0)} → φP<sub>ni</sub> = <b>${f0(Pni)}</b> kg → P<sub>u</sub>/φP<sub>ni</sub> = ${f0(Nu)}/${f0(Pni)} = <b>${f3(rb)}</b>`; }
        else { rb=rr.r+ry.r; how=`แรงอัดน้อย (P<sub>u</sub> < 0.1f'cA<sub>g</sub> = ${f0(0.1*fc*Ag)} kg) → M<sub>ux</sub>/φM<sub>nx</sub> + M<sub>uy</sub>/φM<sub>ny</sub> = ${f3(rr.r)} + ${f3(ry.r)} = <b>${f3(rb)}</b>`; } }
      if(!gov||rb>gov.rb) gov={x,z,M,Mu,Nu,dl,rr,Mmin,My,Muy,dly,ry,rb,how}; }); });
  st.push(stp(`ความชะลูด (ACI 318-25 6.2.5 · 6.6.4 · k = ${k})`,`kℓ<sub>u</sub>/r = ${k} × ${f0(m.L)} / (0.3 × ${h}) = <b>${f1(klr)}</b> ${klr<=lim?`≤ ${lim} → ไม่ต้องขยายโมเมนต์`:`> ${lim} → EI = 0.4E<sub>c</sub>I<sub>g</sub>/(1 + β<sub>dns</sub>) = ${(EI/1e9).toFixed(3)}×10⁹ kg-cm² · P<sub>c</sub> = π²EI/(kℓ<sub>u</sub>)² = <b>${f0(Pc)}</b> kg · δ = C<sub>m</sub>/(1 − P<sub>u</sub>/0.75P<sub>c</sub>) (C<sub>m</sub> = 1.0) = <b>${gov&&isFinite(gov.dl)?f3(gov.dl):'∞'}</b>`}`,klr<=lim?'ไม่ชะลูด':`δ = ${gov&&isFinite(gov.dl)?f3(gov.dl):'∞'}`,gov?isFinite(gov.dl)&&klr<=100:true,gov&&isFinite(gov.dl)?0:Infinity));
  if(gov){ const g=gov, ok=g.rr.r<=1+1e-9;
    st.push(stp(`แรงอัดร่วมดัด P–M (ACI 318-25 22.4 · strain compatibility 22.2) — ${esc(g.x.c.name)}`,`P<sub>u</sub> = <b>${f0(g.Nu)}</b> kg (จุดยึด + น้ำหนักเสา + น้ำหนักจากชั้นบน) · M<sub>u</sub> = max(|M|, M<sub>min</sub>) × δ = max(${fm(Math.abs(g.M))}, ${fm(g.Mmin)}) × ${isFinite(g.dl)?f3(g.dl):'∞'} = <b>${fm(g.Mu)}</b> kg-m ที่ระดับ ${f0(g.z)} cm · M<sub>min</sub> = P<sub>u</sub>(1.5 + 0.03h) (6.6.4.5.4)<br>φP<sub>n,max</sub> = 0.80φ[0.85f'c(A<sub>g</sub> − A<sub>st</sub>) + f<sub>y</sub>A<sub>st</sub>] = 0.80 × ${P.c} × [0.85 × ${fc} × (${f0(Ag)} − ${f2(Ast)}) + ${fy} × ${f2(Ast)}] = <b>${f0(cvP.cap)}</b> kg (22.4.2.1)<br>ตามแนว e = M<sub>u</sub>/P<sub>u</sub>: φP<sub>n</sub> = ${f0(g.rr.phiPn)} kg · φM<sub>n</sub> = <b>${fm(g.rr.phiMn)}</b> kg-m (φ = ${f3(g.rr.phi)}) → <b>${f3(g.rr.r)}</b>${g.ry?`<br><b>ดัด 2 แกน</b> (แรงนอกระนาบ H<sub>z</sub> / เยื้องศูนย์ e<sub>z</sub> / M<sub>y</sub> จากผลวิเคราะห์): kℓ<sub>u</sub>/r<sub>y</sub> = ${k} × ${f0(m.L)}/(0.3 × ${b}) = ${f1(klry)} → δ<sub>y</sub> = ${isFinite(g.dly)?f3(g.dly):'∞'} · M<sub>uy</sub> = |${fm(g.My)}| × ${isFinite(g.dly)?f3(g.dly):'∞'} = <b>${fm(g.Muy)}</b> kg-m · แกนรอง (ความลึก b = ${b} cm): φP<sub>ny</sub> = ${f0(g.ry.phiPn)} kg · φM<sub>ny</sub> = ${fm(g.ry.phiMn)} kg-m → ${f3(g.ry.r)}<br>${g.how} (ACI 318-25 R22.4 · วิธี Bresler)`:''}`,`P<sub>u</sub> ${f0(g.Nu)} kg · M<sub>u</sub> ${fm(g.Mu)}${g.ry?' + M<sub>uy</sub> '+fm(g.Muy):''} kg-m → ${f3(g.rb)}`,g.rb<=1+1e-9,g.rb)); }
  let Vu=0,Nu=0; cs.forEach(x=>{ sample(m,{P:x.ld.P,M:x.ld.M}).forEach(z=>{ const v=Math.abs(x.sol.V(Math.min(m.L-1e-6,Math.max(1e-6,z)))); if(v>Vu){ Vu=v; Nu=x.ld.N; } }); });
  const d=Math.max(cvP.dmax,0.8*h), vc=shearVc(R,b,d,0,Math.max(0,Nu),Ag,true), Av=m.st.legs*barA(m.st.db), s=m.st.s, Vs=Math.min(Av*fyt*d/s,0.66*KS*sqf(fc)*b*d), phV=P.v*(vc.Vc+Vs), vr=Vu/phV;
  st.push(stp('แรงเฉือนเสา (ACI 318-25 22.5.6.1 · 22.5.8.5)',`V<sub>u</sub> = <b>${f0(Vu)}</b> kg · d = ${f1(d)} cm · V<sub>c</sub> = [0.17λ√f'c + N<sub>u</sub>/(6A<sub>g</sub>)] b d = ${f2(vc.vcA)} × ${b} × ${f1(d)} = ${f0(vc.Vc)} kg · V<sub>s</sub> = ${f3(Av)} × ${fyt} × ${f1(d)} / ${s} = ${f0(Vs)} kg → φV<sub>n</sub> = <b>${f0(phV)}</b> kg → <b>${f3(vr)}</b>`,`V<sub>u</sub> ${f0(Vu)} / φV<sub>n</sub> ${f0(phV)} kg`,vr<=1+1e-9,vr));
  /* v2.15.3 แรงบิดในเสา (ACI 318-25 22.7.4.1(b) มีแรงอัด · 22.7.6 · 22.7.7) */
  const Tu=env.Tm.v; let torOn=false;
  if(Tu>1e-6){ const NuT=Math.max(0,Nu), Acp=b*h, pcp=2*(b+h), lam=KS*sqf(fc), Tth=0.083*lam*Acp*Acp/pcp*Math.sqrt(1+NuT/(0.33*Ag*lam)); torOn=Tu>P.v*Tth;
    const c1=m.cov+m.st.db/2, x1=b-2*c1, y1=h-2*c1, Aoh=x1*y1, ph=2*(x1+y1), Ao=0.85*Aoh, AtS=torOn?Tu/(P.v*2*Ao*fyt):0, AvS=Math.max(0,(Vu/P.v-vc.Vc))/(fyt*d), need=AvS+2*AtS, prov=Av/s;
    const lim2=Math.sqrt(Math.pow(Vu/(b*d),2)+Math.pow(Tu*ph/(1.7*Aoh*Aoh),2)), cap=P.v*(vc.Vc/(b*d)+0.66*KS*sqf(fc)), Al=AtS*ph*fyt/fy, tr=torOn?Math.max(lim2/cap,need/Math.max(prov,1e-9)):Tu/(P.v*Tth);
    st.push(stp(`แรงบิดเสา (ACI 318-25 22.7.4.1 · 22.7.6 · 22.7.7) — ${env.Tm.c?esc(env.Tm.c.name):'-'}`,`T<sub>u</sub> = <b>${fm(Tu)}</b> kg-m (จาก H<sub>z</sub> × h/2 ที่จุดต่อ${impFns(m)?' + ผลวิเคราะห์':''}) · A<sub>cp</sub> = ${f0(Acp)} cm² · p<sub>cp</sub> = ${f0(pcp)} cm · N<sub>u</sub> = ${f0(NuT)} kg<br>T<sub>th</sub> = 0.083λ√f'c (A<sub>cp</sub>²/p<sub>cp</sub>) √(1 + N<sub>u</sub>/(0.33A<sub>g</sub>λ√f'c)) = 0.083 × ${f2(lam)} × ${f0(Acp*Acp/pcp)} × √(1 + ${f0(NuT)}/(0.33 × ${f0(Ag)} × ${f2(lam)})) = ${fm(Tth)} kg-m · φT<sub>th</sub> = ${fm(P.v*Tth)} kg-m → ${torOn?'<b>ต้องออกแบบเหล็กรับบิด</b>':'น้อยกว่าเกณฑ์ ✔'}${torOn?`<br>A<sub>oh</sub> = ${f1(x1)} × ${f1(y1)} = ${f0(Aoh)} cm² · A<sub>o</sub> = 0.85A<sub>oh</sub> = ${f0(Ao)} cm² · p<sub>h</sub> = ${f1(ph)} cm · A<sub>t</sub>/s = T<sub>u</sub>/(φ2A<sub>o</sub>f<sub>yt</sub>) = ${f0(Tu)}/(${P.v} × 2 × ${f0(Ao)} × ${fyt}) = ${f3(AtS)} cm²/cm<br>ปลอกที่ต้องการ A<sub>v</sub>/s + 2A<sub>t</sub>/s = ${f3(AvS)} + 2 × ${f3(AtS)} = ${f3(need)} เทียบที่ใส่ ${f3(prov)} cm²/cm · A<sub>ℓ</sub> = (A<sub>t</sub>/s)p<sub>h</sub>f<sub>yt</sub>/f<sub>y</sub> = ${f2(Al)} cm² (เหล็กยืนเพิ่มกระจายรอบหน้าตัด)<br>ขนาดหน้าตัด √[(V<sub>u</sub>/bd)² + (T<sub>u</sub>p<sub>h</sub>/1.7A<sub>oh</sub>²)²] = ${f2(lim2)} ≤ φ(V<sub>c</sub>/bd + 0.66√f'c) = ${f2(cap)} ksc`:''} → อัตราส่วน <b>${f3(tr)}</b>`,`T<sub>u</sub> ${fm(Tu)} kg-m → ${f3(tr)}`,tr<=1+1e-9,tr)); }
  const dbl=Math.max(...m.bars.map(L=>L.db||0)), smax=Math.min(16*dbl,48*m.st.db,Math.min(b,h),torOn?Math.min(2*(b+h-4*m.cov)/8,30):1e9), sOk=s<=smax+1e-9;
  st.push(stp('เหล็กปลอกเสา (ACI 318-25 25.7.2.1)',`${bn(m.st.db)} @ ${s} cm · s ≤ min(16d<sub>b</sub>, 48d<sub>t</sub>, b<sub>min</sub>) = min(${f1(16*dbl)}, ${f1(48*m.st.db)}, ${Math.min(b,h)}) = <b>${f1(smax)}</b> cm ${sOk?'✔':'✘'}`,`${bn(m.st.db)}@${s} ≤ ${f1(smax)}`,sOk,s/smax,1));
  const mn=Math.min(b,h)>=20; st.push(stp('ขนาดเสาขั้นต่ำ (วสท. / แนวปฏิบัติ ≥ 20 cm)',`มิติเล็กสุด ${Math.min(b,h)} cm ${mn?'≥ 20 ✔':'< 20 ✘'}`,`b<sub>min</sub> ${Math.min(b,h)} cm`,mn,20/Math.min(b,h),1));
  spacingSteps(m,st);
  return {st,env,cvP,cvN,Vu,klr};
}
/* ---------- ตรวจชิ้นส่วนเหล็ก (AISC 360-22 LRFD) ---------- */
function steelCheck(R,m,cs,cfg){
  const E=SE(), s=stDims(m), mt=matOf(m,cfg), st=[], col=m.type==='scol';
  if(!s||!E||!E.memberCheck) return {st:[stp('ไม่พบหน้าตัดเหล็ก',esc(m.sec),'ไม่พบหน้าตัด',false,Infinity)]};
  const env=envelope(m,cs,x=>({P:x.ld.P,M:x.ld.M,w:col?0:x.ld.w}));
  let Nc=0,Nt=0; if(col) cs.forEach(x=>{ const N=+x.ld.N||0; if(N>Nc) Nc=N; if(-N>Nt) Nt=-N; });
  const Mx=Math.max(Math.abs(env.Mp.v),Math.abs(env.Mn.v)), V=env.Vm.v, Lb=+m.Lb>0?+m.Lb:m.L, K=col?kOf(m.cond):1;
  st.push(stp('ข้อมูลชิ้นส่วนเหล็ก',`${esc(s.name)} · A = ${f2(s.A)} cm² · I<sub>x</sub> = ${f0(s.Ix)} cm⁴ · Z<sub>x</sub> = ${f1(s.Zx)} cm³ · ${s.w?f1(s.w)+' kg/m · ':''}F<sub>y</sub> = ${f0(mt.Fy)} ksc · F<sub>u</sub> = ${f0(mt.Fu)} ksc (${esc(mt.n)}) · ℓ = ${f0(m.L)} cm · ${col?`K = ${K}`:`L<sub>b</sub> = ${f0(Lb)} cm · C<sub>b</sub> = ${+m.Cb||1}`}<br>แรงสูงสุดทุกชุดแรงประลัย: M<sub>u</sub> = <b>${fm(Mx)}</b> kg-m · V<sub>u</sub> = <b>${f0(V)}</b> kg${col?` · P<sub>u</sub> อัด = <b>${f0(Nc)}</b> kg · ดึง = ${f0(Nt)} kg`:''}`,`${esc(s.name)} · M<sub>u</sub> ${fm(Mx)} kg-m · V<sub>u</sub> ${f0(V)} kg${col?' · P<sub>u</sub> '+f0(Nc)+' kg':''}`,true,0,1));
  const o=E.memberCheck(s,{Fy:mt.Fy,Fu:mt.Fu},{Nt:col?Nt:0,Nc:col?Nc:0,M:Mx,V,L:m.L},{K,kLb:Lb/m.L,Cb:+m.Cb||1,kind:col?'col':'beam'});
  (o.steps||[]).forEach(x=>st.push(stp(x.t+' (AISC 360-22 LRFD)',x.h,plain(x.t),x.ok!==false,0,1)));
  (o.ratios||[]).forEach(r=>st.push(stp(`อัตราส่วน ${r[0]} (AISC 360-22)`,`${esc(r[0])} = <b>${f3(r[1])}</b> ${r[1]<=1?'≤ 1.0 ✔':'> 1.0 ✘'}`,esc(r[0]),r[1]<=1+1e-9,r[1])));
  /* ดัดแกนอ่อน + บิด (คานรับแรงตั้งฉาก / แรงบิดจากจุดยึด) */
  if((env.Hm.v>1e-6||env.Tm.v>1e-6)&&o.phiMn){
    const Fy=mt.Fy, bf=s.bf||s.width, Sy=s.Iy/(bf/2), Zy=s.Zy||Sy, phiMny=0.9*Math.min(Fy*Zy,1.6*Fy*Sy), closed=s.type==='RHS';
    const ho=s.ho||s.d, tf=s.tf||s.t||1, phiMf=0.9*Fy*tf*bf*bf/4, Ct=closed?2*(s.d-s.t)*(s.d-s.t)*s.t-4.5*(4-Math.PI)*Math.pow(s.t,3):0, phiTn=closed?0.9*0.6*Fy*Ct:0;
    let best={r:0}; const Iy=s.Iy||1, Pe1y=Math.PI*Math.PI*ES*Iy/Math.pow(K*m.L,2);
    const I=impFns(m), Ti=[]; if(I&&I.mx.T>1e-9){ const xs=I.xs; for(let i=1;i<xs.length;i++){ const dT=I.T(xs[i-1])-I.T(xs[i]); if(Math.abs(dT)>1e-9) Ti.push({a:(xs[i-1]+xs[i])/2,T:dT}); } }
    cs.forEach(x=>{ const Tq=x.ld.T.concat(Ti), fl=!closed&&Tq.length?solve(m.L,m.cond,{P:Tq.map(q=>({a:q.a,P:q.T/ho}))}):null, Pr=col?Math.max(0,+x.ld.N||0):0, Pc=col&&o.phiPc?o.phiPc:0, B1y=col?(Pr>=Pe1y?Infinity:1/(1-Pr/Pe1y)):1;
      sample(m,{P:x.ld.P,M:x.ld.M}).forEach(z=>{ const Mux=Math.abs(x.sol.M(z)), Muy=(x.lat?Math.abs(x.lat.M(z)):0)*B1y, Tu=x.tor?Math.abs(x.tor(z)):0, Mfz=fl?Math.abs(fl.M(z)):0, Hf=fl?Tq.map(q=>({a:q.a,T:q.T,H:q.T/ho})):[], Vz=closed&&o.phiVn?Math.abs(x.sol.V(Math.min(m.L-1e-6,Math.max(1e-6,z)))):0;
        const pr=Pc>0?Pr/Pc:0, mm=Mux/o.phiMn+Muy/phiMny, h1=pr>=0.2?pr+8/9*mm:pr/2+mm, tq=closed?(Tu>0.2*phiTn?Math.pow(Vz/Math.max(o.phiVn||1e9,1e-9)+Tu/Math.max(phiTn,1e-9),2):0):Mfz/phiMf, r=h1+tq;
        if(r>best.r) best={r,z,c:x.c,Mux,Muy,Mf:Mfz,Tu,Vz,Pr,Pc,pr,h1,tq,B1y,Hf}; }); });
    st.push(stp(`${col?'แรงอัด + ':''}ดัด 2 แกน + บิด (AISC 360-22 ${col?'H1-1a/b · ':'H1-1b · '}${closed?'H3-6 หน้าตัดปิด':'Design Guide 9 แบบปีกรับแรงดัดข้าง'})${best.c?' — '+esc(best.c.name):''}`,
      `ที่ x = ${f0(best.z)} cm : M<sub>ux</sub> = ${fm(best.Mux)} kg-m · M<sub>uy</sub> = ${fm(best.Muy)} kg-m${col?` (รวม B<sub>1y</sub> = 1/(1 − P<sub>r</sub>/P<sub>e1y</sub>) = 1/(1 − ${f0(best.Pr)}/${f0(Pe1y)}) = ${isFinite(best.B1y)?f3(best.B1y):'∞'} · P<sub>e1y</sub> = π²EI<sub>y</sub>/(KL)² · C<sub>m</sub> = 1.0)`:''} · φM<sub>ny</sub> = 0.90·min(F<sub>y</sub>Z<sub>y</sub>, 1.6F<sub>y</sub>S<sub>y</sub>) = ${fm(phiMny)} kg-m`+
      (col?`<br>P<sub>r</sub> = ${f0(best.Pr)} kg · φP<sub>c</sub> = ${f0(best.Pc)} kg → P<sub>r</sub>/P<sub>c</sub> = ${f3(best.pr)} ${best.pr>=0.2?'≥ 0.2 → H1-1a: P<sub>r</sub>/P<sub>c</sub> + 8/9(M<sub>rx</sub>/M<sub>cx</sub> + M<sub>ry</sub>/M<sub>cy</sub>)':'< 0.2 → H1-1b: P<sub>r</sub>/2P<sub>c</sub> + (M<sub>rx</sub>/M<sub>cx</sub> + M<sub>ry</sub>/M<sub>cy</sub>)'} = <b>${f3(best.h1)}</b>`:`<br>H1-1b: M<sub>ux</sub>/φM<sub>nx</sub> + M<sub>uy</sub>/φM<sub>ny</sub> = ${fm(best.Mux)}/${fm(o.phiMn)} + ${fm(best.Muy)}/${fm(phiMny)} = <b>${f3(best.h1)}</b>`)+
      (closed?`<br>T<sub>u</sub> = ${fm(best.Tu)} kg-m · C = 2(B−t)(H−t)t − 4.5(4−π)t³ = ${f1(Ct)} cm³ · φT<sub>n</sub> = 0.90×0.6F<sub>y</sub>C = ${fm(phiTn)} kg-m · V<sub>u</sub> = ${f0(best.Vz||0)} kg · φV<sub>n</sub> = ${f0(o.phiVn||0)} kg`
        :`<br>T<sub>u</sub> = ${fm(best.Tu)} kg-m (แรงบิดภายใน) · แรงบิดเฉพาะจุดแทนด้วยแรงข้างที่ปีก H<sub>f,i</sub> = T<sub>i</sub>/h<sub>o</sub> (h<sub>o</sub> = ${f2(ho)} cm): ${(best.Hf||[]).slice(0,6).map(q=>`${fm(Math.abs(q.T))} kg-m @ ${f0(q.a)} cm → ${f0(Math.abs(q.H))} kg`).join(' · ')||'-'}${(best.Hf||[]).length>6?' …':''} → ปีกเป็นคานรับแรงข้าง (ปลายยึดหมุน, ไม่คิดส่วนต้านบิด St. Venant — ปลอดภัย) M<sub>f</sub> = ${fm(best.Mf)} kg-m · φM<sub>f</sub> = 0.90·F<sub>y</sub>·t<sub>f</sub>b<sub>f</sub>²/4 = 0.90 × ${f0(Fy)} × ${f2(tf)} × ${f2(bf)}²/4 = ${fm(phiMf)} kg-m`)+
      `<br>รวม ${col?'H1-1':'H1-1b'} + ${closed?'(V<sub>u</sub>/φV<sub>n</sub> + T<sub>u</sub>/φT<sub>n</sub>)² (คิดเมื่อ T<sub>u</sub> > 0.2φT<sub>n</sub>)':'M<sub>f</sub>/φM<sub>f</sub>'} = ${f3(best.h1)} + ${f3(best.tq)} = <b>${f3(best.r)}</b> ${best.r<=1?'≤ 1.0 ✔':'> 1.0 ✘'}`,
      `ดัด 2 แกน + บิด ${f3(best.r)}`,best.r<=1+1e-9,best.r)); }
  return {st,env,o};
}
/* ---------- v2.15.3 ขั้นตอน "น้ำหนักบรรทุกและแรงจากจุดต่อ" (แทนค่าเต็ม) ---------- */
function loadStep(m,cs){ const BT=baseT(m); if(BT!=='beam'&&BT!=='col'||m.type==='slab') return null;
  const x=cs.slice().sort((a,b)=>{ const t=q=>q.ld.pts.reduce((s,p)=>s+Math.abs(p.Ry)+Math.abs(p.Rx),0)+(+q.ld.N||0); return t(b)-t(a); })[0]; if(!x) return null;
  const ld=x.ld, gD=ld.gD, gL=ld.gL, st=isSt(m), unit=BT==='beam'?'kg/m':'kg', I=impFns(m); let h=`ชุดแรงแสดง: <b>${esc(x.c.name)}</b> (γ<sub>D</sub> = ${gD} · γ<sub>L</sub> = ${gL}) · ${BT==='col'?'ความสูง':'ช่วง'} ℓ = <b>${f0(m.L)}</b> cm · ${esc(COND[m.cond])}`;
  if(BT==='beam'){ const sw=st?((secOf(m)||{}).w||0):GC*m.b*m.h*100; h+=`<br>น้ำหนักแผ่: w<sub>u</sub> = γ<sub>D</sub>(w<sub>sw</sub> + w<sub>D</sub>) + γ<sub>L</sub>w<sub>L</sub> = ${gD} × (${f1(sw)} + ${+m.wD||0}) + ${gL} × ${+m.wL||0} = <b>${f1(ld.w*100)}</b> kg/m${st?'':` (w<sub>sw</sub> = 2,400 × ${m.b/100} × ${m.h/100})`}`; }
  else { const sw=st?((secOf(m)||{}).w||0)*m.L/100:GC*m.b*m.h*m.L; h+=`<br>แรงอัดจากชั้นบน + น้ำหนักตัวเอง: γ<sub>D</sub>(W<sub>sw</sub> + P<sub>D</sub>) + γ<sub>L</sub>P<sub>L</sub> = ${gD} × (${f0(sw)} + ${+m.wD||0}) + ${gL} × ${+m.wL||0} = ${f0(gD*(sw+(+m.wD||0))+gL*(+m.wL||0))} kg`; }
  if(ld.xp.length) h+=`<br>น้ำหนักบรรทุกเพิ่ม (${BT==='beam'?'แรงจุดตั้งฉากคาน':'แรงอัดเพิ่ม'}): `+ld.xp.map((q,i)=>`P${i+1} @ a = ${f0(q.a)} cm: ${gD} × ${f0(q.D)} + ${gL} × ${f0(q.L)} = <b>${f0(q.Pu)}</b> kg`).join(' · ');
  ld.pts.forEach(q=>{ h+=`<br>จุดต่อ ${esc(q.node)} @ a = ${f0(q.a)} cm: R<sub>x</sub> = ${f0(q.Rx)} · R<sub>y</sub> = ${f0(q.Ry)} kg · M<sub>z</sub> = ${fm(q.Mz)} kg-m → ${BT==='col'?`P<sub>ข้าง</sub> = ${f0(q.P)} kg · M = ${fm(q.M0)} kg-m · N = ${f0(q.N)} kg`:`P = ${f0(q.P)} kg${q.M0?` · M = ${fm(q.M0)} kg-m`:''}${q.H&&!q.Hz?` · H = ${f0(q.H)} kg`:''}`}`;
    if(+m.hzP||+m.hzK) h+=` · H<sub>z</sub> = (${+m.hzP||0}/100) × |${f0(q.Ry)}| + ${+m.hzK||0} = <b>${f0(q.hz)}</b> kg${q.Hz?' (ดัดแกนอ่อน)':' (ขนานแกนชิ้นส่วน — ไม่ทำให้ดัดข้าง)'}`;
    if(q.Tc) h+=` · T<sub>ต่อ</sub> = ${BT==='col'?`H<sub>z</sub>(h/2) = ${f0(q.Hz)} × ${f1(q.arm)}`:(q.Hz?`|R<sub>y</sub>|e<sub>z</sub> + H<sub>z</sub>(h/2) = ${f0(Math.abs(q.Ry))} × ${+m.ez||0} + ${f0(q.Hz)} × ${f1(q.arm)}`:`|R<sub>y</sub>|e<sub>z</sub> = ${f0(Math.abs(q.Ry))} × ${+m.ez||0}`)} = <b>${fm(q.Tc)}</b> kg-m`;
    if(q.My) h+=` · M<sub>y</sub> = |N|e<sub>z</sub> = ${f0(Math.abs(q.N))} × ${+m.ez||0} = <b>${fm(q.My)}</b> kg-m`;
    if(q.T) h+=` · T รวม = <b>${fm(q.T)}</b> kg-m`; });
  if(I){ const im=m.imp; h+=`<br><b>แรงภายในจากผลวิเคราะห์ (${esc(im.src||'CSV')}, หน่วย ${esc((IMP_U[im.unit]||{}).n||im.unit)}${im.sel?', '+esc(im.sel):''})</b> ${I.n} ตำแหน่ง · บวกซ้อน (superposition) กับแรงจากจุดต่อทุกชุดแรง: |M<sub>z</sub>|<sub>max</sub> = ${fm(I.mx.Mz)} · |V|<sub>max</sub> = ${f0(I.mx.V)} kg · |T|<sub>max</sub> = ${fm(I.mx.T)} · |M<sub>y</sub>|<sub>max</sub> = ${fm(I.mx.My)} kg-m${BT==='col'?` · N<sub>max</sub> (อัด +) = ${f0(I.mx.N)} kg`:''}${I.sc!==1?` · ความยาวในผลวิเคราะห์ ${f0(I.X)} cm ≠ ℓ → ปรับตำแหน่งตามสัดส่วน ×${f3(1/I.sc)}`:''}${im.flip?' · กลับเครื่องหมาย M':''}`; }
  return stp('น้ำหนักบรรทุกและแรงจากจุดต่อ / ผลวิเคราะห์ (ข้อมูลนำเข้า)',h,`ℓ ${f0(m.L)} cm · ${ld.pts.length} จุดต่อ${ld.xp.length?' · แรงเพิ่ม '+ld.xp.length:''}${I?' · นำเข้า '+I.n+' แถว':''}`,true,0,1); }
/* ---------- ตรวจหนึ่งชิ้นส่วน ---------- */
function ready(m){ if(isSt(m)) return m.L>0&&!!stDims(m); return m&&m.h>0&&m.L>0&&(strip(m)||m.b>0)&&Array.isArray(m.bars)&&m.bars.length>0; }
function check(R,m,cfg,an){
  if(isSt(m)) m._cfg=cfg;
  if(!ready(m)) return {m,ok:false,ratio:Infinity,st:[stp('ข้อมูลไม่ครบ','ป้อนขนาดหน้าตัด ช่วง และเหล็กเสริม','ข้อมูลไม่ครบ',false,Infinity)],cs:[]};
  const cs=analyzeAll(R,m,cfg,an);
  if(!cs.length) return {m,ok:true,ratio:0,st:[],cs,none:true};
  let o; try{ o=isSt(m)?steelCheck(R,m,cs,cfg):m.type==='beam'?beamCheck(R,m,cs):m.type==='slab'?slabCheck(R,m,cs):m.type==='wall'?wallCheck(R,m,cs):colCheck(R,m,cs); }
  catch(e){ return {m,ok:false,ratio:Infinity,st:[stp('คำนวณไม่สำเร็จ',esc(e.message),'ผิดพลาด',false,Infinity)],cs}; }
  try{ const ls=loadStep(m,cs); if(ls) o.st.unshift(ls); }catch(e){}
  const ok=o.st.every(s=>s.ok), r=gRatio(o.st), ratio=ok?Math.min(r,1):Math.max(r,1.001), worst=o.st.filter(s=>!s.cmp).sort((a,b)=>b.r-a.r)[0]||o.st[0];
  return Object.assign(o,{m,ok,ratio,cs,gov:worst});
}
/* ---------- ออกแบบอัตโนมัติ (เหล็กก่อน แล้วจึงขยายหน้าตัด) ---------- */
function autoDesign(R,m,cfg,an){
  if(isSt(m)){ const s0=secOf(m), list=stSections(m).filter(s=>!s0||s.w>=s0.w-1e-9); if(check(R,m,cfg,an).ok) return m;
    for(const s of list){ const x=clone(m); x.sec=s.name; stDims(x); if(check(R,x,cfg,an).ok) return x; } return m; }
  const tryM=x=>{ const r=check(R,x,cfg,an); return r.ok?r:null; };
  const base=clone(m);
  for(let grow=0;grow<8;grow++){ const g=clone(base);
    if(grow){ if(g.type==='col'){ g.b+=5*grow; g.h+=5*grow; } else if(g.type==='beam') g.h+=5*grow; else g.h+=2.5*grow; }
    if(g.type==='beam'){ for(const db of [1.2,1.6,2.0,2.5]) for(let n=2;n<=6;n++){ const fits=(g.b-2*(g.cov+0.9)-n*db)/(n-1)>=Math.max(2.5,db); if(!fits) continue;
        for(const sd of [0.9,1.2]) for(const s of [20,17.5,15,12.5,10,7.5]){ const x=clone(g); x.bars=[{face:'bot',layer:1,n,db},{face:'top',layer:1,n:Math.max(2,Math.ceil(n*0.6)),db:n>2?db:1.2}]; if(x.h>=70) x.bars.push({face:'side',layer:1,n:Math.ceil((x.h-50)/30),db:1.2}); x.st={db:sd,legs:2,s}; if(tryM(x)) return x; } } }
    else if(g.type==='col'){ for(const db of [1.6,2.0,2.5,2.8]) for(let n=2;n<=5;n++) for(let sd=0;sd<=3;sd++){ const x=clone(g); x.bars=[{face:'bot',layer:1,n,db},{face:'top',layer:1,n,db}]; if(sd) x.bars.push({face:'side',layer:1,n:sd,db}); x.st={db:0.9,legs:2,s:Math.max(7.5,Math.floor(Math.min(16*db,43.2,Math.min(x.b,x.h))/2.5)*2.5)}; if(tryM(x)) return x; } }
    else { for(const db of [1.2,1.6,2.0]) for(const s of [30,25,20,17.5,15,12.5,10]){ const x=clone(g); const dd=x.type==='wall'?1.2:0.9, ds=x.type==='wall'?Math.min(25,3*x.h,45):Math.min(25,5*x.h,45);
        x.bars=[{face:'bot',dir:'main',layer:1,db,s},{face:'bot',dir:'dist',layer:2,db:dd,s:ds},{face:'top',dir:'main',layer:1,db,s},{face:'top',dir:'dist',layer:2,db:dd,s:ds}];
        if(tryM(x)) return x; } } }
  return m;
}
/* ---------- คำนวณทั้งหมด (เรียกจาก SupportUI) ---------- */
let LAST=null;
function sync(R,an,pcs){
  const sig=tplOf()+'#'+(R.split?'S':'G')+'#'+sigOf(pcs); if(R.sig===sig&&R.members.length) return false;
  const nodes=an.model.nodes, has=id=>nodes.some(n=>n.id===id), fresh=autoMembers(an,pcs,!!R.split);
  const keep=(R.members||[]).filter(m=>m.user&&m.pts.every(q=>has(q.node))), own=new Set(keep.filter(m=>m.grp).flatMap(m=>m.pts.map(q=>q.node)));
  const out=keep.slice(); fresh.forEach(m=>{ if(keep.some(k=>k.key===m.key)) return; m.pts=m.pts.filter(q=>!own.has(q.node)); if(!m.pts.length) return; if(own.size) m.name=`${TYPES[m.type].n} ${m.id} (จุด ${m.pts.map(q=>q.node).join(', ')})`; out.push(m); });
  R.members=out; R.sig=sig; return true;
}
function compute(cfg,an,pcs){
  const R=get(); if(!R.on||!an||!an.model||!pcs){ LAST=null; return null; }
  if(sync(R,an,pcs)){ R.members=R.members.map(m=>m.user?m:autoDesign(R,m,cfg,an)); set(R); }
  if(!R.members.length){ LAST=null; return null; }
  const res=R.members.map(m=>check(R,m,cfg,an));
  LAST={R,res,cfg,an}; return LAST;
}

/* =====================================================================
   รายการ / รายการคำนวณ (ย่อ + ละเอียด)
   ===================================================================== */
function sizeTxt(m){ if(isSt(m)) return `${esc(m.sec)} · ℓ ${f0(m.L)} cm${+m.Lb>0?' · L<sub>b</sub> '+f0(m.Lb):''}${m.mat?' · '+esc(String(m.mat).split(' (')[0]):''}`; if(strip(m)){ const t=L=>`${bn(L.db)}@${L.s}`, g=f=>m.bars.filter(L=>L.face===f&&L.dir==='main').map(t).join('+')||'-';
    return `h ${m.h} cm · ${FACE[m.type].bot} ${g('bot')} · ${FACE[m.type].top} ${g('top')}`; }
  const g=f=>m.bars.filter(L=>L.face===f&&L.n>0).map(L=>`${L.n}-${bn(L.db)}`).join('+');
  return `${m.b}×${m.h} cm · ${FACE[m.type].bot} ${g('bot')||'-'} · ${FACE[m.type].top} ${g('top')||'-'}${g('side')?' · ข้าง '+g('side')+' ต่อด้าน':''} · ${bn(m.st.db)}@${m.st.s}`; }
const plain=s=>String(s||'').replace(/<[^>]+>/g,'').replace(/\s*\((ACI|AISC)[^)]*\)/,'');
function rows(R){ if(!R) return []; return R.res.map((x,i)=>[`${isSt(x.m)?'ชิ้นส่วนรองรับเหล็ก':'ชิ้นส่วน คสล.'} ${esc(x.m.name||x.m.id)} — ${TYPES[x.m.type].n} <button type="button" class="rc-ed" data-rc-open="${i}" title="แก้ขนาด/เหล็กเสริม/หน้าตัด">✏️</button>`,sizeTxt(x.m),(isSt(x.m)?'AISC 360-22 · ':'ACI 318-25 · ')+esc(plain(x.gov?x.gov.t:'')).slice(0,60),x.none?0:x.ratio]); }
function stepsHtml(st,mode){ return st.map(s=>mode==='brief'
  ?`<div class="sp-step rc-brief ${s.ok?'':'bad'}"><span>${s.ok?'✔':'✘'} ${s.t.replace(/ — .*$/,'')}</span><span>${s.b||''}</span><b>${s.cmp?(s.ok?'OK':'NG'):f3(s.r)}</b></div>`
  :`<div class="sp-step ${s.ok?'':'bad'}"><div class="sp-st">${s.ok?'✔':'✘'} ${s.t}</div><div class="sp-sb">${s.h}</div></div>`).join(''); }
function briefTable(R){ return `<table class="rc-tb"><tr><th>ชิ้นส่วน</th><th>หน้าตัด · เหล็กเสริม</th><th>รายการที่วิกฤต</th><th>Ratio</th><th>ผล</th></tr>${R.res.map(x=>`<tr><td>${esc(x.m.name||x.m.id)}</td><td>${sizeTxt(x.m)}</td><td>${x.gov?plain(x.gov.t):'-'}</td><td>${x.none?'-':f3(x.ratio)}</td><td class="${x.ok?'ok':'ng'}">${x.ok?'✔ ผ่าน':'✘ ไม่ผ่าน'}</td></tr>`).join('')}</table>`; }
function detail(R){ if(!R) return ''; const P=phiOf(R.R), ok=R.res.every(x=>x.ok);
  return `<details open><summary>ซ. ชิ้นส่วนรองรับจุดยึด — คสล. เสา · คาน · พื้น · ผนัง (ACI 318-25) · เหล็ก คาน · เสา (AISC 360-22) · ${R.R.split?'แยกทีละจุดยึด':'รวมตามชนิด'} : ${ok?'<b class="ok">✔ ผ่าน</b>':'<b class="ng">✘ ไม่ผ่าน</b>'}</summary>
   <div class="sp-sb">f'c = ${R.R.fc} ksc · f<sub>y</sub> = ${R.R.fy} ksc · f<sub>yt</sub> = ${R.R.fyt} ksc · φ: ${esc(P.n)} (ดัด ${P.f} · อัด ${P.c} · เฉือน/บิด ${P.v}) · แรงที่กระทำต่อชิ้นส่วน = −R ของ Support ทุกชุดแรงประลัย + น้ำหนักตัวเอง + น้ำหนักบรรทุกเดิม (w<sub>D</sub>, w<sub>L</sub>)</div>
   <h4>แบบย่อ</h4>${briefTable(R)}
   <h4>แบบละเอียด</h4>${R.res.map(x=>`<details class="rc-det"><summary>${esc(x.m.name||x.m.id)} — ${x.ok?'<b class="ok">✔</b>':'<b class="ng">✘</b>'} ${x.none?'':f3(x.ratio)}</summary><div class="rc-figs">${secSvg(x.m)}${elevSvg(x.m,x)}${loadSecSvg(x.m,x)}</div>${memInfo(x.m)}${stepsHtml(x.st)}</details>`).join('')}</details>`; }
function memInfo(m){ if(isSt(m)){ const s=secOf(m)||{}; return `<div class="sp-sb">${TYPES[m.type].n} ${esc(m.sec)} (${f1(s.w)} kg/m) · ${m.type==='scol'?'ความสูง':'ช่วง'} ℓ = ${f0(m.L)} cm · ${esc(COND[m.cond])}${m.type==='sbeam'?` · แนวช่วง ${m.orient==='perp'?'ตั้งฉากกับระนาบ Support':'ขนานระนาบ Support'}`:''} · จุดยึด ${m.pts.map(q=>`${esc(q.node)} @ ${f0(q.a)} cm`).join(', ')}${(+m.wD||+m.wL)?` · w<sub>D</sub> = ${m.wD} · w<sub>L</sub> = ${m.wL} ${m.type==='sbeam'?'kg/m':'kg'}`:''}</div>`; } return `<div class="sp-sb">${TYPES[m.type].n} · ${strip(m)?`หนา h = ${m.h} cm`:`b × h = ${m.b} × ${m.h} cm`} · ${m.type==='col'||m.type==='wall'?'ความสูง':'ช่วง'} ℓ = ${f0(m.L)} cm · ${esc(COND[m.cond])}${m.type==='beam'||m.type==='slab'?` · แนวช่วง ${m.orient==='perp'?'ตั้งฉากกับระนาบ Support':'ขนานระนาบ Support'}`:''} · ระยะหุ้ม ${m.cov} cm · จุดยึด ${m.pts.map(q=>`${esc(q.node)} @ ${f0(q.a)} cm`).join(', ')}${(+m.wD||+m.wL)?` · w<sub>D</sub> = ${m.wD} · w<sub>L</sub> = ${m.wL} ${m.type==='beam'?'kg/m':m.type==='col'?'kg (จากชั้นบน)':'kg/m²'}`:''}${m.type==='beam'&&m.orient==='perp'&&m.nrep>1?` · Support ซ้ำ ${m.nrep} ชุด @ ${m.srep} cm`:''}</div>`; }
/* =====================================================================
   รูป SVG : หน้าตัด (คลิกเหล็กได้) · รูปด้าน (แรง + เหล็กเมน + เหล็กปลอก + แผนภาพโมเมนต์)
   ===================================================================== */
const COL=['#c0392b','#2c6fbb','#16a085','#8e44ad','#d35400','#7f8c8d','#b7950b','#1abc9c'];
function secSvg(m,sel){
  if(isSt(m)){ const s=secOf(m)||{d:20,bf:10,tw:0.6,tf:0.9,type:'H'}, d=s.d||s.depth||20, bf=s.bf||s.width||10, k=Math.min(8,150/Math.max(d,bf)), W=bf*k+80, H=d*k+40, x0=40, y0=14, tf=(s.tf||s.t||0.8)*k, tw=(s.tw||s.t||0.6)*k;
    let g=s.type==='RHS'?`<rect class="rc-stS" x="${x0}" y="${y0}" width="${bf*k}" height="${d*k}"/><rect fill="#fbfdfc" x="${x0+tf}" y="${y0+tf}" width="${bf*k-2*tf}" height="${d*k-2*tf}"/>`
      :`<path class="rc-stS" d="M${x0} ${y0}h${bf*k}v${tf}h${-(bf*k-tw)/2}v${d*k-2*tf}h${(bf*k-tw)/2}v${tf}h${-bf*k}v${-tf}h${(bf*k-tw)/2}v${-(d*k-2*tf)}h${-(bf*k-tw)/2}z"/>`;
    g+=`<text class="rc-t" x="${x0+bf*k/2}" y="${y0+d*k+16}" text-anchor="middle">${esc(m.sec)}</text>`;
    return `<svg class="rc-svg rc-sec" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="หน้าตัด ${esc(m.id)}">${g}</svg>`; }
  if(strip(m)){ const B=100, k=Math.min(3,260/B), H=Math.max(30,m.h*k), W=B*k+70, Ht=H+50, x0=40, y0=18, ky=H/m.h; let g=`<rect class="rc-conc" x="${x0}" y="${y0}" width="${B*k}" height="${H}"/>`;
    m.bars.forEach((L,li)=>{ if(!(L.s>0)) return; const yy=layerY(m,li), y=L.face==='top'?y0+yy*ky:y0+H-yy*ky, on=sel===li?' on':'';
      if(L.dir==='main'){ const n=Math.floor(B/L.s); for(let i=0;i<=n;i++){ const x=x0+(L.s/2+i*L.s)*k; if(x>x0+B*k) break; g+=`<circle class="rc-b${on}" data-li="${li}" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${Math.max(2.2,L.db/2*k).toFixed(1)}" fill="${COL[li%8]}"/>`; } }
      else g+=`<line class="rc-bl${on}" data-li="${li}" x1="${x0+3}" y1="${y.toFixed(1)}" x2="${x0+B*k-3}" y2="${y.toFixed(1)}" stroke="${COL[li%8]}" stroke-width="${Math.max(2,L.db*k*0.6).toFixed(1)}"/>`; });
    g+=`<text class="rc-t" x="${x0+B*k/2}" y="${y0+H+16}" text-anchor="middle">แถบ 100 cm · h = ${m.h} cm</text><text class="rc-t" x="${x0-4}" y="${y0+H}" text-anchor="end">${FACE[m.type].bot.replace(/ \(.*/,'')}</text><text class="rc-t" x="${x0-4}" y="${y0+9}" text-anchor="end">${FACE[m.type].top}</text>`;
    return `<svg class="rc-svg rc-sec" viewBox="0 0 ${W} ${Ht}" width="${W}" height="${Ht}" role="img" aria-label="หน้าตัด ${esc(m.id)}">${g}</svg>`; }
  const k=Math.min(5,200/Math.max(m.b,m.h)), W=m.b*k+70, H=m.h*k+46, x0=40, y0=16, c=m.cov*k, sdb=m.st.db*k;
  let g=`<rect class="rc-conc" x="${x0}" y="${y0}" width="${m.b*k}" height="${m.h*k}"/><rect class="rc-tie" x="${(x0+c+sdb/2).toFixed(1)}" y="${(y0+c+sdb/2).toFixed(1)}" width="${(m.b*k-2*c-sdb).toFixed(1)}" height="${(m.h*k-2*c-sdb).toFixed(1)}" rx="${(sdb*2).toFixed(1)}" stroke-width="${Math.max(1.2,sdb).toFixed(1)}"/>`;
  barPts(m).forEach(q=>{ const on=sel===q.li?' on':''; g+=`<circle class="rc-b${on}" data-li="${q.li}" cx="${(x0+q.x*k).toFixed(1)}" cy="${(y0+q.y*k).toFixed(1)}" r="${Math.max(2.4,q.db/2*k).toFixed(1)}" fill="${COL[q.li%8]}"><title>${bn(q.db)} ชั้นที่ ${q.li+1}</title></circle>`; });
  g+=`<text class="rc-t" x="${x0+m.b*k/2}" y="${y0+m.h*k+16}" text-anchor="middle">b = ${m.b} cm</text><text class="rc-t" x="${x0+m.b*k+6}" y="${y0+m.h*k/2}">h = ${m.h}</text><text class="rc-t" x="${x0+m.b*k/2}" y="${y0+m.h*k+30}" text-anchor="middle">ปลอก ${bn(m.st.db)}@${m.st.s} · ${m.st.legs} ขา</text>`;
  return `<svg class="rc-svg rc-sec" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="หน้าตัด ${esc(m.id)}">${g}</svg>`;
}
function elevSvg(m,x){
  const W=560, x0=44, Lp=W-90, kx=Lp/m.L, BT=baseT(m), ext=!strip(m), hh=Math.max(18,Math.min(56,m.h*kx*(strip(m)?3:1.5))), y0=ext?92:46, ky=hh/m.h, E=ENDS[m.type];
  const ld=x&&x.cs&&x.cs[0]?x.cs[0].ld:null, xps=(m.xP||[]).filter(q=>(+q.D||0)||(+q.L||0)), hz=(+m.hzP||0)||(+m.hzK||0), ez=+m.ez||0;
  let g=`<rect class="${isSt(m)?'rc-stS':'rc-conc'}" x="${x0}" y="${y0}" width="${Lp}" height="${hh.toFixed(1)}"/>`;
  const sup=(xx,end)=>{ const cd=m.cond, fix=cd==='FF'||(cd==='FP'&&end==='A')||(cd==='CT'&&end==='A'), free=cd==='CT'&&end==='B';
    if(free) return ''; if(fix) return `<rect class="rc-fix" x="${end==='A'?xx-8:xx}" y="${y0-12}" width="8" height="${hh+24}"/>`;
    return `<path class="rc-pin" d="M${xx} ${y0+hh} l-7 12 h14 z"/>`; };
  g+=sup(x0,'A')+sup(x0+Lp,'B');
  m.bars.forEach((L,li)=>{ if(L.face==='side') return; if(strip(m)&&L.dir!=='main') return; const yy=layerY(m,li), y=L.face==='top'?y0+yy*ky:y0+hh-yy*ky; if(!((L.n>0)||(L.s>0))) return;
    g+=`<line class="rc-bl" data-li="${li}" x1="${x0+3}" y1="${y.toFixed(1)}" x2="${x0+Lp-3}" y2="${y.toFixed(1)}" stroke="${COL[li%8]}" stroke-width="2"/>`; });
  if(strip(m)) m.bars.forEach((L,li)=>{ if(L.dir!=='dist'||!(L.s>0)) return; const yy=layerY(m,li), y=L.face==='top'?y0+yy*ky:y0+hh-yy*ky; for(let s=L.s/2;s<m.L;s+=L.s) g+=`<circle cx="${(x0+s*kx).toFixed(1)}" cy="${y.toFixed(1)}" r="1.6" fill="${COL[li%8]}"/>`; });
  if(m.st&&m.st.s>0) for(let s=m.st.s/2;s<m.L;s+=m.st.s) g+=`<line class="rc-stl" x1="${(x0+s*kx).toFixed(1)}" y1="${y0+2}" x2="${(x0+s*kx).toFixed(1)}" y2="${(y0+hh-2).toFixed(1)}"/>`;
  /* v2.15.3 น้ำหนักแผ่ w (คาน) */
  if(ext&&BT==='beam'){ const sw=isSt(m)?((secOf(m)||{}).w||0):GC*m.b*m.h*100; g+=`<line class="rc-wl" x1="${x0}" y1="${y0-16}" x2="${x0+Lp}" y2="${y0-16}"/>`;
    for(let i=0;i<=16;i++){ const xx=x0+Lp*i/16; g+=`<line class="rc-wl" x1="${xx.toFixed(1)}" y1="${y0-16}" x2="${xx.toFixed(1)}" y2="${y0-2}" marker-end="url(#rcArW)"/>`; }
    g+=`<text class="rc-t" x="${x0+Lp}" y="${y0-19}" text-anchor="end" fill="#16a085">w: น้ำหนักตัวเอง ${f0(sw)} + w<tspan font-size="7">D</tspan> ${+m.wD||0} · w<tspan font-size="7">L</tspan> ${+m.wL||0} kg/m</text>`; }
  if(ext&&BT==='col'&&((+m.wD||0)||(+m.wL||0)||xps.length)){ const tot=xps.reduce((s,q)=>s+(+q.D||0)+(+q.L||0),0); g+=`<line class="rc-xl" x1="${x0+Lp+40}" y1="${y0+hh/2}" x2="${x0+Lp+3}" y2="${y0+hh/2}" marker-end="url(#rcArX)"/><text class="rc-t" x="${x0+Lp+42}" y="${y0+hh/2-6}" text-anchor="end" fill="#8e44ad">P<tspan font-size="7">D</tspan>+P<tspan font-size="7">L</tspan> ${f0((+m.wD||0)+(+m.wL||0)+tot)} kg</text>`; }
  /* แรงจุดเพิ่ม (คาน) */
  if(BT==='beam') xps.forEach((q,i)=>{ const xx=x0+Math.max(0,Math.min(m.L,+q.a||0))*kx; g+=`<line class="rc-xl" stroke-dasharray="4 2" x1="${xx}" y1="${y0-44}" x2="${xx}" y2="${y0-3}" marker-end="url(#rcArX)"/><text class="rc-t" x="${xx+3}" y="${y0-46}" fill="#8e44ad">P${i+1} ${f0(+q.D||0)}/${f0(+q.L||0)}</text>`; });
  /* จุดต่อ + แรงนอกระนาบ + แรงบิด */
  m.pts.forEach(q=>{ const xx=x0+q.a*kx; g+=`<line class="rc-ld" x1="${xx}" y1="${y0-30}" x2="${xx}" y2="${y0-3}" marker-end="url(#rcAr)"/><text class="rc-t" x="${xx}" y="${y0-33}" text-anchor="middle">จุด ${esc(q.node)}</text>`;
    if(ext&&hz){ g+=`<circle class="rc-hz" cx="${xx+11}" cy="${y0-22}" r="5"/><circle cx="${xx+11}" cy="${y0-22}" r="1.6" fill="#d35400"/><text class="rc-t" x="${xx+18}" y="${y0-19}" fill="#d35400">H<tspan font-size="7">z</tspan></text>`; }
    if(ext&&(hz||ez||(ld&&ld.pts.some(p=>p.node===q.node&&p.T)))){ const cy=y0+hh/2; g+=`<path class="rc-tq" d="M${xx-9} ${cy-7} A 11 9 0 1 0 ${xx+9} ${cy-7}" marker-end="url(#rcArT)"/><text class="rc-t" x="${xx+12}" y="${cy+14}" fill="#b7950b">T</text>`; } });
  /* แนวบอกระยะ (dimension chain) */
  if(ext){ const ps=[0,m.L].concat(m.pts.map(q=>+q.a||0),BT==='beam'?xps.map(q=>+q.a||0):[]).map(v=>Math.max(0,Math.min(m.L,v))).sort((a,b)=>a-b).filter((v,i,a)=>i===0||v-a[i-1]>0.5), dy=12;
    g+=`<line class="rc-dim" x1="${x0}" y1="${dy}" x2="${x0+Lp}" y2="${dy}"/>`; ps.forEach(v=>{ const xx=x0+v*kx; g+=`<line class="rc-dim" x1="${xx}" y1="${dy-4}" x2="${xx}" y2="${dy+4}"/>`; });
    for(let i=1;i<ps.length;i++){ const mid=x0+(ps[i-1]+ps[i])/2*kx; g+=`<text class="rc-t" x="${mid.toFixed(1)}" y="${dy-3}" text-anchor="middle">${f0(ps[i]-ps[i-1])}</text>`; } }
  g+=`<text class="rc-t" x="${x0}" y="${y0+hh+26}">${E[0]}</text><text class="rc-t" x="${x0+Lp}" y="${y0+hh+26}" text-anchor="end">${E[1]}</text><text class="rc-t" x="${x0+Lp/2}" y="${y0+hh+26}" text-anchor="middle">ℓ = ${f0(m.L)} cm${BT==='col'||m.type==='wall'?' (แสดงแนวนอน ฐาน ➜ บน)':''}${impFns(m)?' · + แรงจากผลวิเคราะห์':''}</text>`;
  /* แผนภาพโมเมนต์ (ซองทุกชุดแรง) + ดัดข้าง M_y + แรงบิด T */
  let by=y0+hh+46; const diag=(key,cls,lab,unit)=>{ const D=x&&x.env&&x.env.diag||[]; const all=D.flatMap(d=>(d[key]||[]).map(p=>Math.abs(p[1]))); if(!all.length) return; const A=30, mx=Math.max(...all,1e-9); if(mx<1e-6) return;
    g+=`<line class="rc-ax" x1="${x0}" y1="${by}" x2="${x0+Lp}" y2="${by}"/>`;
    D.forEach((d,i)=>{ if(!(d[key]||[]).length) return; g+=`<polyline class="${cls}" points="${d[key].map(p=>`${(x0+p[0]*kx).toFixed(1)},${(by+p[1]/mx*A).toFixed(1)}`).join(' ')}" style="opacity:${i?0.45:1}"/>`; });
    g+=`<text class="rc-t" x="${x0+Lp+4}" y="${by+4}">${lab}</text><text class="rc-t" x="${x0}" y="${by+A+14}">${lab} max ${fm(mx)} ${unit}</text>`; by+=A+30; };
  if(x&&x.env&&x.env.diag&&x.env.diag.length){ diag('pts','rc-md','M','kg-m (ค่าบวกวาดด้านล่าง)'); diag('lat','rc-my','M<tspan font-size="7">y</tspan> ดัดข้าง','kg-m'); diag('tor','rc-tg2','T บิด','kg-m'); }
  const Ht=Math.max(y0+hh+40,by-38)+8;
  return `<svg class="rc-svg rc-elev" viewBox="0 0 ${W} ${Ht}" width="${W}" height="${Ht}" role="img" aria-label="รูปด้าน ${esc(m.id)}"><defs><marker id="rcAr" viewBox="0 0 10 10" refX="5" refY="9" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0 L5 10 L10 0 z" fill="#c0392b"/></marker><marker id="rcArW" viewBox="0 0 10 10" refX="5" refY="9" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0 0 L5 10 L10 0 z" fill="#16a085"/></marker><marker id="rcArX" viewBox="0 0 10 10" refX="5" refY="9" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0 L5 10 L10 0 z" fill="#8e44ad"/></marker><marker id="rcArT" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="#b7950b"/></marker></defs>${g}</svg>`;
}
/* v2.15.3 รูปหน้าตัดแสดงแรงที่จุดต่อ: R_y (เยื้อง e_z) · H_z นอกระนาบ · แรงบิด T */
function loadSecSvg(m,x){ if(strip(m)) return ''; const BT=baseT(m), b=m.b||10, h=m.h||10, k=Math.min(4.5,150/Math.max(b,h)), W=b*k+170, H=h*k+92, cx=70+b*k/2, top=46, cy=top+h*k/2, ez=+m.ez||0, hzOn=(+m.hzP||0)||(+m.hzK||0);
  const ld=x&&x.cs&&x.cs.length?x.cs.map(c=>c.ld).filter(Boolean):[], pt=ld.flatMap(l=>l.pts).sort((a,b)=>Math.abs(b.Tc||0)+Math.abs(b.Ry)-Math.abs(a.Tc||0)-Math.abs(a.Ry))[0];
  let g=isSt(m)?`<rect class="rc-stS" x="${cx-b*k/2}" y="${top}" width="${b*k}" height="${h*k}" fill-opacity=".25"/>`:`<rect class="rc-conc" x="${cx-b*k/2}" y="${top}" width="${b*k}" height="${h*k}"/>`;
  g+=`<line class="rc-dim" x1="${cx}" y1="${top-8}" x2="${cx}" y2="${top+h*k+8}" stroke-dasharray="3 2"/><circle cx="${cx}" cy="${cy}" r="2.5" fill="#333"/>`;
  const py=BT==='col'?cy:(m.face==='ceil'?top+h*k:top), plate=BT==='col'?`<rect x="${cx-b*k/2-5}" y="${cy-14}" width="5" height="28" fill="#555"/>`:`<rect x="${cx+ez*k-16}" y="${m.face==='ceil'?py:py-5}" width="32" height="5" fill="#555"/>`; g+=plate;
  if(BT==='col'){ g+=`<circle cx="${cx-b*k/2+ez*k}" cy="${cy}" r="6" class="rc-hz" style="stroke:#c0392b"/><circle cx="${cx-b*k/2+ez*k}" cy="${cy}" r="2" fill="#c0392b"/><text class="rc-t" x="${cx-b*k/2+ez*k+8}" y="${cy-8}" fill="#c0392b">N</text>`; }
  else { const ax=cx+ez*k; g+=`<line class="rc-ld" x1="${ax}" y1="${m.face==='ceil'?py+34:py-34}" x2="${ax}" y2="${m.face==='ceil'?py+6:py-6}" marker-end="url(#rsAr)"/><text class="rc-t" x="${ax+4}" y="${m.face==='ceil'?py+40:py-36}" fill="#c0392b">R<tspan font-size="7">y</tspan>${pt?' '+f0(Math.abs(pt.Ry))+' kg':''}</text>`;
    if(ez) g+=`<line class="rc-dim" x1="${cx}" y1="${top+h*k+16}" x2="${ax}" y2="${top+h*k+16}"/><text class="rc-t" x="${(cx+ax)/2}" y="${top+h*k+28}" text-anchor="middle">e<tspan font-size="7">z</tspan> = ${ez} cm</text>`; }
  if(hzOn){ const hy=BT==='col'?cy+20:py, hx=BT==='col'?cx-b*k/2-4:cx-b*k/2-46; g+=`<line class="rc-hz" x1="${hx}" y1="${hy}" x2="${hx+40}" y2="${hy}" marker-end="url(#rsArH)" style="stroke:#d35400"/><text class="rc-t" x="${hx}" y="${hy-5}" fill="#d35400">H<tspan font-size="7">z</tspan>${pt?' '+f0(pt.hz)+' kg':''}</text>`;
    g+=`<line class="rc-dim" x1="${cx+b*k/2+14}" y1="${cy}" x2="${cx+b*k/2+14}" y2="${BT==='col'?cy:py}"/><text class="rc-t" x="${cx+b*k/2+18}" y="${(cy+(BT==='col'?cy:py))/2+4}">h/2 = ${f1(h/2)}</text>`; }
  if(pt&&pt.T) g+=`<path class="rc-tq" d="M${cx-16} ${cy+10} A 20 16 0 1 1 ${cx+16} ${cy+10}" marker-end="url(#rsArT)"/><text class="rc-t" x="${cx+20}" y="${cy+20}" fill="#b7950b">T ${fm(Math.abs(pt.T))} kg-m</text>`;
  g+=`<text class="rc-t" x="${cx}" y="${H-6}" text-anchor="middle">หน้าตัดที่จุดต่อ${pt?' '+esc(pt.node):''} · ${isSt(m)?esc(m.sec):b+'×'+h+' cm'}</text>`;
  return `<svg class="rc-svg rc-lsec" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="หน้าตัดแสดงแรงที่จุดต่อ ${esc(m.id)}"><defs><marker id="rsAr" viewBox="0 0 10 10" refX="5" refY="9" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0 L5 10 L10 0 z" fill="#c0392b"/></marker><marker id="rsArH" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="#d35400"/></marker><marker id="rsArT" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="#b7950b"/></marker></defs>${g}</svg>`; }
/* =====================================================================
   หน้าจอ: popup คลิกชิ้นส่วน → แก้หน้าตัด · ชั้นเหล็ก · ตำแหน่ง → ผลตรวจทันที
   ===================================================================== */
const W={R:null,i:0,li:null,mode:'brief',hist:[],fut:[],sel:[],msg:'',unit:'kN-m'};
function css(){ if($('rcCss')) return; const s=document.createElement('style'); s.id='rcCss'; s.textContent=`
.rc-pop{position:fixed;inset:0;z-index:9000;background:rgba(15,30,25,.45);display:none;align-items:flex-start;justify-content:center;overflow:auto;padding:20px 8px}
.rc-pop.open{display:flex}.rc-box{background:var(--card,#fff);color:inherit;border-radius:14px;max-width:1180px;width:100%;box-shadow:0 12px 40px rgba(0,0,0,.25);padding:14px 16px}
.rc-hd{display:flex;gap:10px;align-items:center;justify-content:space-between}.rc-hd h2{margin:0;font-size:1.12rem}
.rc-main{display:grid;grid-template-columns:260px 1fr;gap:12px;margin-top:10px}@media(max-width:760px){.rc-main{grid-template-columns:1fr}}
.rc-list{display:flex;flex-direction:column;gap:6px;max-height:70vh;overflow:auto}.rc-card{display:flex;gap:8px;align-items:center;border:1px solid #cfe1d9;border-radius:10px;padding:6px;cursor:pointer;background:#f8fcfa;text-align:left;font:inherit}
.rc-card.on{border-color:#167a5a;box-shadow:0 0 0 2px rgba(22,122,90,.25)}.rc-card svg{width:56px;height:auto;flex:none}.rc-card small{display:block;color:#567}
.rc-badge{display:inline-block;padding:1px 7px;border-radius:999px;font-size:.78rem}.rc-badge.ok{background:#dff3e8;color:#11663f}.rc-badge.ng{background:#fde3df;color:#a32a1a}
.rc-add{display:flex;flex-wrap:wrap;gap:4px}.rc-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:6px 10px}.rc-grid label{display:flex;flex-direction:column;font-size:.82rem;gap:2px}
.rc-grid input,.rc-grid select,.rc-bt input,.rc-bt select{font:inherit;padding:3px 5px;max-width:100%}
.rc-bt{width:100%;border-collapse:collapse;font-size:.85rem;margin:6px 0}.rc-bt td,.rc-bt th{border-bottom:1px solid #e3ece8;padding:3px 4px;text-align:left}.rc-bt tr.on{background:#fff4d6}.rc-bt input{width:64px}
.rc-figs{display:flex;flex-wrap:wrap;gap:10px;align-items:flex-start;margin:8px 0}.rc-svg{background:#fbfdfc;border:1px solid #d5e5de;border-radius:8px;max-width:100%;height:auto}
.rc-conc{fill:#d9dcd6;stroke:#555;stroke-width:1}.rc-stS{fill:#9fb3c8;stroke:#2c3e50;stroke-width:1}.rc-chk{margin:0 4px 0 0}.rc-msg{background:#fff4d6;border:1px solid #e7c56b;border-radius:8px;padding:4px 8px;margin:6px 0}.rc-mg{display:flex;gap:4px;flex-wrap:wrap;margin:6px 0}.rc-tie{fill:none;stroke:#555}.rc-b{stroke:#222;stroke-width:.6;cursor:pointer}.rc-b.on,.rc-bl.on{stroke:#f1c40f;stroke-width:3}.rc-bl{cursor:pointer}
.rc-stl{stroke:#7b7b7b;stroke-width:.8}.rc-ld{stroke:#c0392b;stroke-width:2}.rc-fix{fill:#9aa;stroke:#555}.rc-pin{fill:#9aa;stroke:#555}.rc-t{font-size:10px;fill:#333}.rc-ax{stroke:#888}.rc-md{fill:none;stroke:#2c6fbb;stroke-width:1.5}
.rc-brief{display:grid;grid-template-columns:1.4fr 1.2fr 60px;gap:6px;align-items:center}.rc-tb{border-collapse:collapse;width:100%;font-size:.85rem}.rc-tb td,.rc-tb th{border:1px solid #dde7e2;padding:3px 5px}.rc-tb .ok{color:#11663f}.rc-tb .ng{color:#a32a1a}
.rc-tg{display:inline-flex;border:1px solid #9bc4b4;border-radius:999px;overflow:hidden}.rc-tg button{border:0;background:#fff;padding:3px 10px;cursor:pointer;font:inherit}.rc-tg button.on{background:#167a5a;color:#fff}
.rc-foot{display:flex;gap:8px;justify-content:flex-end;margin-top:10px;flex-wrap:wrap}.rc-btn{border:1px solid #167a5a;background:#fff;color:#167a5a;border-radius:10px;padding:5px 11px;cursor:pointer;font:inherit}.rc-btn.pri{background:#167a5a;color:#fff}.rc-btn.dg{border-color:#a32a1a;color:#a32a1a}
.rc-ed{border:0;background:none;cursor:pointer;padding:0 2px;font-size:1rem}
.rc-lp{border:1px solid #cfe1d9;border-radius:10px;padding:6px 10px;margin:8px 0;background:#f8fcfa}.rc-lp summary{cursor:pointer;font-weight:600}.rc-lp h5{margin:8px 0 4px;font-size:.88rem}
.rc-lp textarea{width:100%;box-sizing:border-box;font:12px/1.35 ui-monospace,Consolas,monospace;min-height:64px}.rc-lp .hint{font-size:.78rem;color:#567;margin:2px 0}.rc-imp{max-height:220px;overflow:auto}
.rc-xl{stroke:#8e44ad;stroke-width:1.8}.rc-wl{stroke:#16a085;stroke-width:1}.rc-dim{stroke:#555;stroke-width:.8}.rc-hz{fill:none;stroke:#d35400;stroke-width:1.6}.rc-tq{fill:none;stroke:#b7950b;stroke-width:1.6}.rc-my{fill:none;stroke:#d35400;stroke-width:1.4}.rc-tg2{fill:none;stroke:#b7950b;stroke-width:1.4}.rc-sec h4,.rc-pane h4{margin:8px 0 4px}`; document.head.appendChild(s); }
function cur(){ const U=window.SupportUI; if(!U||!U._st) return null; if(!U._st.last) try{ U.compute(); }catch(e){} return U._st.last; }
const opt=(arr,v)=>arr.map(o=>`<option value="${esc(o[0])}"${String(o[0])===String(v)?' selected':''}>${esc(o[1])}</option>`).join('');
const num=(k,lab,v,step,ext)=>`<label>${lab}<input type="number" data-rcf="${k}" value="${v==null?'':v}" step="${step||1}" ${ext||''}></label>`;
const sel=(k,lab,arr,v)=>`<label>${lab}<select data-rcf="${k}">${opt(arr,v)}</select></label>`;
function liveRes(){ const L=cur(); if(!L||!W.R) return []; return W.R.members.map(m=>check(W.R,m,L.cfg,L.an)); }
function draw(){ const box=$('rcBody'); if(!box) return; const L=cur(), R=W.R, res=liveRes(); if(W.i>=R.members.length) W.i=Math.max(0,R.members.length-1);
  const order=res.map((x,i)=>({x,i})).sort((a,b)=>(b.x.ratio||0)-(a.x.ratio||0));
  let list=`<div class="rc-add">${Object.keys(TYPES).map(t=>`<button type="button" class="rc-btn" data-rca="add" data-t="${t}">➕ ${TYPES[t].n}</button>`).join('')}</div><button type="button" class="rc-btn" data-rca="autoall">⚙️ ออกแบบอัตโนมัติทุกชิ้น</button>
    <div class="rc-mg"><button type="button" class="rc-btn" data-rca="merge" title="ติ๊กชิ้นส่วนชนิดเดียวกันตั้งแต่ 2 ชิ้น แล้วรวมเป็นชิ้นเดียว — แรงจากทุกจุดยึดรวมกันออกแบบ">🔗 รวมชิ้นที่ติ๊ก (${W.sel.length})</button><button type="button" class="rc-btn" data-rca="split" title="แยกชิ้นส่วนที่เลือกเป็นชิ้นละ 1 จุดยึด — คำนวณและออกแบบแยกกัน">✂️ แยกทีละจุด (ชิ้นนี้)</button></div>
    ${W.msg?`<div class="rc-msg" role="status">${W.msg}</div>`:''}
    <div class="rc-list">${order.map(o=>`<div class="rc-row" style="display:flex;align-items:center"><input type="checkbox" class="rc-chk" data-rcsel="${o.i}" ${W.sel.includes(o.i)?'checked':''} aria-label="เลือก ${esc(o.x.m.id)} เพื่อรวม"><button type="button" class="rc-card ${o.i===W.i?'on':''}" data-rci="${o.i}" style="flex:1">${secSvg(o.x.m)}<span><b>${TYPES[o.x.m.type].ic} ${esc(o.x.m.name||o.x.m.id)}</b><small>${isSt(o.x.m)?esc(o.x.m.sec):strip(o.x.m)?'h '+o.x.m.h+' cm':o.x.m.b+'×'+o.x.m.h+' cm'} · ${o.x.m.pts.length} จุด</small><span class="rc-badge ${o.x.ok?'ok':'ng'}">${o.x.none?'ไม่มีแรง':(o.x.ok?'✔ ':'✘ ')+f3(o.x.ratio)}</span></span></button></div>`).join('')||'<p class="hint">ยังไม่มีชิ้นส่วน — กด ➕ เพื่อเพิ่ม</p>'}</div>`;
  const m=R.members[W.i], x=res[W.i]; let pane='';
  if(m){ const t=m.type, nodes=(L&&L.an?L.an.model.nodes:[]).map(n=>[n.id,'จุด '+n.id]);
    pane=`<div class="rc-pane"><h4>${TYPES[t].ic} ${esc(m.name||m.id)} <span class="rc-badge ${x&&x.ok?'ok':'ng'}">${x?(x.ok?'✔ ผ่าน ':'✘ ไม่ผ่าน ')+f3(x.ratio):''}</span></h4>
     ${isSt(m)?stPane(m,L):`<div class="rc-grid"><label>ชื่อ<input type="text" data-rcf="name" value="${esc(m.name)}"></label>
      ${strip(m)?'':num('b','b กว้าง (cm)',m.b,5)}${num('h',strip(m)?'h หนา (cm)':'h ลึก (cm)',m.h,strip(m)?1:5)}${num('L',t==='col'||t==='wall'?'ความสูง ℓ (cm)':'ช่วง ℓ (cm)',m.L,10)}
      ${sel('cond','จุดรองรับปลาย',Object.keys(COND).map(k=>[k,COND[k]]),m.cond)}
      ${t==='beam'||t==='slab'?sel('orient','แนวช่วงเทียบระนาบ Support',[['par','ขนานระนาบ (แรงหลายจุดตามช่วง)'],['perp','ตั้งฉากระนาบ']],m.orient):''}
      ${num('cov','ระยะหุ้ม (cm)',m.cov,0.5)}${strip(m)?num('Bs',t==='wall'?'ความยาวผนัง (cm)':'ความกว้างพื้นที่มี (cm)',m.Bs,10):''}
      ${num('wD',t==='beam'?'w<sub>D</sub> เดิม (kg/m)':t==='col'?'P<sub>D</sub> จากชั้นบน (kg)':'w<sub>D</sub> เดิม (kg/m²)',m.wD,10)}${num('wL',t==='beam'?'w<sub>L</sub> (kg/m)':t==='col'?'P<sub>L</sub> จากชั้นบน (kg)':'w<sub>L</sub> (kg/m²)',m.wL,10)}
      ${t==='beam'&&m.orient==='perp'?num('nrep','จำนวน Support ซ้ำตามคาน',m.nrep,1,'min="1" max="12"')+num('srep','ระยะ Support ซ้ำ (cm)',m.srep,10):''}</div>`}
     ${strip(m)?'':loadPane(m)}
     <h4>จุดยึดบนชิ้นส่วน (ระยะ a จากปลาย ${ENDS[t][0]})</h4><table class="rc-bt"><tr><th>จุดยึด</th><th>a (cm)</th><th>แผ่น B×N</th><th></th></tr>${m.pts.map((q,pi)=>`<tr><td><select data-rcp="${pi}.node">${opt(nodes,q.node)}</select></td><td><input type="number" data-rcp="${pi}.a" value="${f1(q.a)}" step="5"></td><td>${q.B}×${q.N}</td><td><button type="button" class="rc-btn dg" data-rca="delpt" data-pi="${pi}">🗑</button></td></tr>`).join('')}</table><button type="button" class="rc-btn" data-rca="addpt">➕ จุดยึด</button>
     ${isSt(m)?'':`<h4>เหล็กเสริม (คลิกเหล็กในรูปเพื่อเลือกชั้น) · ระยะ y = ศูนย์กลางเหล็กจากผิว (ว่าง = อัตโนมัติ)</h4>
     <table class="rc-bt"><tr><th>ด้าน</th>${strip(m)?'<th>ทิศ</th>':''}<th>ชั้น</th><th>${strip(m)?'@ s (cm)':'จำนวน'}</th><th>ขนาด</th><th>y (cm)</th><th></th></tr>
      ${m.bars.map((B,li)=>`<tr class="${W.li===li?'on':''}" data-rcrow="${li}"><td><span style="color:${COL[li%8]}">●</span> <select data-rcb="${li}.face">${opt(Object.entries(FACE[t]),B.face)}</select></td>${strip(m)?`<td><select data-rcb="${li}.dir">${opt([['main',t==='wall'?'หลัก (แนวตั้ง)':'หลัก (ตามช่วง)'],['dist',t==='wall'?'แนวนอน':'กันร้าว']],B.dir)}</select></td>`:''}<td><select data-rcb="${li}.layer">${opt([[1,'1 (นอก)'],[2,'2'],[3,'3']],B.layer||1)}</select></td>
       <td><input type="number" data-rcb="${li}.${strip(m)?'s':'n'}" value="${strip(m)?B.s:B.n}" step="${strip(m)?2.5:1}" min="${strip(m)?5:0}"></td><td><select data-rcb="${li}.db">${opt(BARS.map(d=>[d,bn(d)]),B.db)}</select></td><td><input type="number" data-rcb="${li}.y" value="${B.y!=null&&B.y!==''?B.y:''}" placeholder="${f2(layerY(m,li))}" step="0.5"></td><td><button type="button" class="rc-btn dg" data-rca="delbar" data-li="${li}">🗑</button></td></tr>`).join('')}</table>
     <button type="button" class="rc-btn" data-rca="addbar">➕ ชั้นเหล็ก</button>
     ${strip(m)?'':`<div class="rc-grid" style="margin-top:6px"><label>เหล็กปลอก<select data-rcs="db">${opt(BARS.filter(d=>d<=1.6).map(d=>[d,bn(d)]),m.st.db)}</select></label><label>จำนวนขา<input type="number" data-rcs="legs" value="${m.st.legs}" min="2" step="1"></label><label>ระยะ s (cm)<input type="number" data-rcs="s" value="${m.st.s}" step="2.5" min="5"></label></div>`}`}
     <div class="rc-figs">${secSvg(m,W.li)}${elevSvg(m,x)}${loadSecSvg(m,x)}</div>
     <h4>ผลตรวจอัตโนมัติ <span class="rc-tg"><button type="button" data-rcmode="brief" class="${W.mode==='brief'?'on':''}">แบบย่อ</button><button type="button" data-rcmode="full" class="${W.mode==='full'?'on':''}">แบบละเอียด</button></span></h4>
     ${x?(x.none?'<p class="hint">ชิ้นส่วนนี้ยังไม่มีแรงจากจุดยึด (ตรวจหมายเลขจุดยึด)</p>':stepsHtml(x.st,W.mode)):''}
     <div class="rc-foot" style="justify-content:flex-start"><button type="button" class="rc-btn" data-rca="auto">⚙️ ออกแบบอัตโนมัติ (ชิ้นนี้)</button><button type="button" class="rc-btn dg" data-rca="delm">🗑 ลบชิ้นส่วนนี้</button></div></div>`; }
  box.innerHTML=`<div class="rc-main"><div>${list}</div>${pane}</div>`;
  const u=$('rcUndo'), r=$('rcRedo'); if(u) u.disabled=!W.hist.length; if(r) r.disabled=!W.fut.length;
}
/* v2.15.3 แผงน้ำหนักบรรทุกเพิ่ม · แรงนอกระนาบจากจุดต่อ · แรงจากผลวิเคราะห์ (คาน/เสา คสล. และเหล็ก) */
function loadPane(m){ const BT=baseT(m), im=m.imp, rr=im?impRows(m):[], idx=im?rr.map(q=>im.rows.indexOf(q)):[];
  return `<details class="rc-lp" open><summary>➕ น้ำหนักบรรทุกเพิ่ม · แรงนอกระนาบจากจุดต่อ (บิด/ดัดข้าง) · แรงจากผลวิเคราะห์โครงสร้าง</summary>
   <h5>แรงนอกระนาบที่จุดต่อ (ทุกจุดยึดของชิ้นนี้)</h5><div class="rc-grid">${num('hzP','H<sub>z</sub> นอกระนาบ (% ของ |R<sub>y</sub>|)',+m.hzP||0,5,'min="0"')}${num('hzK','H<sub>z</sub> เพิ่ม (kg ประลัย)',+m.hzK||0,10,'min="0"')}${num('ez',BT==='col'?'e<sub>z</sub> เยื้องศูนย์ของ N (cm)':'e<sub>z</sub> เยื้องศูนย์ของ R<sub>y</sub> (cm)',+m.ez||0,1,'min="0"')}</div>
   <p class="hint">${BT==='col'?'เสา: H<sub>z</sub> → ดัดแกนรอง + บิด T = H<sub>z</sub>·h/2 · M<sub>y</sub> = |N|·e<sub>z</sub> → ตรวจดัด 2 แกน':'คาน: H<sub>z</sub> → ดัดด้านข้าง (แกนอ่อน) · บิด T = |R<sub>y</sub>|·e<sub>z</sub> + H<sub>z</sub>·h/2'}</p>
   <h5>${BT==='col'?'แรงอัดเพิ่ม (เช่น คาน/พื้นที่ต่อเข้าเสา)':'น้ำหนักบรรทุกจุดเพิ่มบนคาน'} — ใช้ค่าใช้งาน D / L (คูณ γ ตามชุดแรง)</h5>
   <table class="rc-bt"><tr><th>#</th><th>a (cm)</th><th>D (kg)</th><th>L (kg)</th><th></th></tr>${(m.xP||[]).map((q,i)=>`<tr><td>P${i+1}</td><td><input type="number" data-rcxp="${i}.a" value="${q.a}" step="5"></td><td><input type="number" data-rcxp="${i}.D" value="${q.D}" step="50"></td><td><input type="number" data-rcxp="${i}.L" value="${q.L}" step="50"></td><td><button type="button" class="rc-btn dg" data-rca="delxp" data-xi="${i}">🗑</button></td></tr>`).join('')}</table>
   <button type="button" class="rc-btn" data-rca="addxp">➕ ${BT==='col'?'แรงอัดเพิ่ม':'แรงจุดเพิ่ม'}</button>
   <h5>แรงภายในจากผลวิเคราะห์ (STAAD.Pro / ETABS / CSV) — บวกซ้อนกับแรงจากจุดต่อ</h5>
   <p class="hint">ETABS: Display ▸ Show Tables ▸ Analysis Results ▸ Element Output ▸ Frame Output ▸ <b>Element Forces - Frames</b> (Station, P, V2, V3, T, M2, M3) · STAAD.Pro: Postprocessing ▸ Beam ▸ <b>Beam Force Detail</b> / Beam End Forces (Dist/d, Fx, Fy, Fz, Mx, My, Mz) · หรือไฟล์ CSV — คัดลอกทั้งตารางพร้อมหัวคอลัมน์ แล้ววาง</p>
   <textarea id="rcImpTx" placeholder="Station	P	V2	V3	T	M2	M3&#10;0	-12.5	18.2	0.4	0.35	0.2	-14.8&#10;2	-12.5	2.1	0.4	0.35	0.6	9.6&#10;4	-12.5	-14.0	0.4	0.35	1.0	-12.1">${esc(im&&im.raw||'')}</textarea>
   <div class="rc-grid"><label>หน่วยในตาราง<select data-rcio="unit">${opt(Object.keys(IMP_U).map(k=>[k,IMP_U[k].n]),im?im.unit:'kN-m')}</select></label><label>หรือเปิดไฟล์ .csv/.txt<input type="file" accept=".csv,.txt,.tsv" data-rcimf="1"></label></div>
   <div class="rc-mg" style="margin:6px 0"><button type="button" class="rc-btn" data-rca="impparse">📥 อ่านตาราง</button>${im?`<button type="button" class="rc-btn dg" data-rca="impclr">🗑 ล้างค่านำเข้า</button>`:''}<button type="button" class="rc-btn" data-rca="addim">➕ ป้อนแถวเอง</button></div>
   ${im?`<div class="rc-grid"><label>ชุดแรง / ชิ้นส่วนในตาราง<select data-rcio="sel">${opt((im.keys||[]).map(k=>[k,k||'(ทั้งหมด)']),im.sel||'')}</select></label><label><span><input type="checkbox" data-rcio="flip" ${im.flip?'checked':''}> กลับเครื่องหมาย M<sub>z</sub> (บวก = ท้องรับดึง)</span></label><label><span><input type="checkbox" data-rcio="off" ${im.off?'checked':''}> ไม่ใช้ค่านำเข้า (ชั่วคราว)</span></label></div>
   <p class="hint">อ่านได้ ${im.rows.length} แถว · แหล่ง ${esc(im.src||'-')} · ${im.src==='ETABS'?'P ลบ = อัด → N = −P':'Fx บวก = อัด'} · แสดงเป็น kg, kg-m, cm · แก้ค่าในตารางได้</p>
   <div class="rc-imp"><table class="rc-bt"><tr><th>x (cm)</th><th>N อัด+ (kg)</th><th>V (kg)</th><th>T (kg-m)</th><th>M<sub>y</sub> (kg-m)</th><th>M<sub>z</sub> (kg-m)</th><th></th></tr>${rr.map((q,j)=>{ const i=idx[j], c=(k,v,stp)=>`<td><input type="number" data-rcim="${i}.${k}" value="${f1(v)}" step="${stp}"></td>`; return `<tr>${c('x',q.x,10)}${c('N',q.N,100)}${c('V',q.V,100)}${c('T',q.T/100,10)}${c('My',q.My/100,10)}${c('Mz',q.Mz/100,10)}<td><button type="button" class="rc-btn dg" data-rca="delim" data-ii="${i}">🗑</button></td></tr>`; }).join('')}</table></div>`:''}
  </details>`; }
function stPane(m,L){ const E=SE(), list=stSections(m).map(x=>[x.name,`${x.name} (${f1(x.w)} kg/m)`]), mats=[['','วัสดุเดียวกับ Support']].concat(E&&E.STEEL_MAT?Object.keys(E.STEEL_MAT).filter(k=>!/SR24/.test(k)).map(k=>[k,k.split(' (')[0]]):[]);
  const types=[['H','H-beam'],['C','รางน้ำ C'],['RHS','ท่อเหลี่ยม']].filter(t=>E&&E.sectionsOfTypes&&E.sectionsOfTypes([t[0]]).length), s0=secOf(m)||{};
  return `<div class="rc-grid"><label>ชื่อ<input type="text" data-rcf="name" value="${esc(m.name)}"></label>
    <label>ชนิดหน้าตัด<select data-rcst="1">${opt(types,s0.type||'H')}</select></label>${sel('sec','หน้าตัดเหล็ก',list,m.sec)}${sel('mat','วัสดุ',mats,m.mat||'')}
    ${num('L',m.type==='scol'?'ความสูง ℓ (cm)':'ช่วง ℓ (cm)',m.L,10)}${sel('cond','จุดรองรับปลาย',Object.keys(COND).map(k=>[k,COND[k]]),m.cond)}
    ${m.type==='sbeam'?sel('orient','แนวช่วงเทียบระนาบ Support',[['par','ขนานระนาบ (แรงหลายจุดตามช่วง)'],['perp','ตั้งฉากระนาบ']],m.orient)+num('Lb','L<sub>b</sub> ค้ำด้านข้าง (cm, ว่าง = ℓ)',m.Lb,10)+num('Cb','C<sub>b</sub>',m.Cb,0.05):''}
    ${num('wD',m.type==='sbeam'?'w<sub>D</sub> เดิม (kg/m)':'P<sub>D</sub> จากชั้นบน (kg)',m.wD,10)}${num('wL',m.type==='sbeam'?'w<sub>L</sub> (kg/m)':'P<sub>L</sub> จากชั้นบน (kg)',m.wL,10)}</div>`; }
/* รวม / แยก ชิ้นส่วนรองรับ */
function nodeXY(L){ return id=>(L&&L.an?L.an.model.nodes.find(n=>n.id===id):null)||{x:0,y:0}; }
function redesign(m,L){ if(!L) return m; const x=check(W.R,m,L.cfg,L.an); return x.ok?m:Object.assign(autoDesign(W.R,m,L.cfg,L.an),{user:true,grp:m.grp}); }
function mergeSel(L){ const R=W.R, ids=W.sel.filter(i=>R.members[i]).sort((a,b)=>a-b);
  if(ids.length<2){ W.msg='ติ๊กชิ้นส่วนที่จะรวมอย่างน้อย 2 ชิ้นก่อนครับ'; return; }
  const ms=ids.map(i=>R.members[i]), t=ms[0].type; if(ms.some(m=>m.type!==t)){ W.msg=`รวมได้เฉพาะชิ้นส่วนชนิดเดียวกัน (${ms.map(m=>TYPES[m.type].n).join(' / ')})`; return; }
  const nm=clone(ms[0]); nm.pts=[]; ms.forEach(m=>m.pts.forEach(q=>{ if(!nm.pts.some(p=>p.node===q.node)) nm.pts.push(Object.assign(clone(q),{a:null,auto:true})); }));
  nm.a0=null; nm.user=true; nm.grp=true; nm.key='g'+ms.map(m=>m.id).join('+'); nm.name=`${TYPES[t].n} ${nm.id} (รวม จุด ${nm.pts.map(q=>q.node).join(', ')})`; place(nm,nodeXY(L));
  R.members=R.members.filter((m,i)=>!ids.includes(i)); R.members.splice(ids[0],0,redesign(nm,L)); W.i=ids[0]; W.sel=[];
  W.msg=`🔗 รวม ${ms.map(m=>m.id).join(' + ')} เป็นชิ้นเดียวแล้ว — แรงจาก ${nm.pts.length} จุดยึดคำนวณรวมกัน`; }
function splitCur(L){ const R=W.R, m=R.members[W.i]; if(!m) return; if(m.pts.length<2){ W.msg=`${esc(m.id)} มีจุดยึดเดียว ไม่ต้องแยก`; return; }
  const out=m.pts.map((q,k)=>{ const x=clone(m); x.pts=[Object.assign(clone(q),{a:null,auto:true})]; x.a0=null; x.id=m.id.replace(/\*$/,'')+'-'+(k+1); x.key='s'+m.id+'#'+q.node; x.user=true; x.grp=true; x.name=`${TYPES[m.type].n} ${x.id} (จุด ${q.node})`; place(x,nodeXY(L)); return redesign(x,L); });
  R.members.splice(W.i,1,...out); W.sel=[]; W.msg=`✂️ แยก ${esc(m.id)} เป็น ${out.length} ชิ้น — คำนวณและออกแบบแยกกัน`; }
function regroup(L){ const R=W.R; R.members=R.members.filter(m=>m.user&&!m.grp); R.sig=''; if(L){ sync(R,L.an,L.pcs||[]); R.members=R.members.map(m=>m.user?m:autoDesign(R,m,L.cfg,L.an)); } W.i=0; W.sel=[];
  W.msg=R.split?'✂️ จัดชิ้นส่วนใหม่: แยกทีละจุดยึด (ทุกแผ่น/แผ่นที่รวมแล้ว = 1 ชิ้น)':'🔗 จัดชิ้นส่วนใหม่: รวมจุดยึดตามชนิดและผิวที่ยึด'; }
function snap(){ W.hist.push(JSON.stringify(W.R)); if(W.hist.length>60) W.hist.shift(); W.fut=[]; }
function touch(){ const m=W.R.members[W.i]; if(m) m.user=true; }
function impLoad(m,raw,unit){ const r=parseImp(raw,{unit}); if(!r.rows.length){ W.msg='⚠️ '+(r.err||'อ่านตารางไม่ได้'); return; }
  const old=m.imp||{}; m.imp={raw:String(raw).slice(0,60000),unit:r.unit,src:r.src,nsg:r.nsg,rows:r.rows,keys:r.keys,sel:r.sel,flip:!!old.flip,off:false};
  const X=Math.max(...impRows(m).map(q=>q.x)); let msg=`📥 อ่านแรงจาก ${r.src} ${r.rows.length} แถว (หน่วย ${IMP_U[r.unit].n})${r.keys.length>1?' · เลือกชุดแรง '+esc(r.sel)+' (|M| มากสุด)':''}`;
  if(X>1&&Math.abs(X-m.L)>0.02*m.L){ msg+=` · ปรับ ℓ จาก ${f0(m.L)} เป็น ${f0(X)} cm ตามผลวิเคราะห์`; m.L=Math.round(X); const L2=cur(); if(L2) place(m,id=>L2.an.model.nodes.find(n=>n.id===id)||{x:0,y:0}); }
  W.msg=msg; }
function setP(o,p,v){ const a=p.split('.'); let t=o; while(a.length>1) t=t[a.shift()]; t[a[0]]=v; }
const val=i=>i.type==='checkbox'?i.checked:(i.type==='number'?(i.value===''?'':+i.value):(/^-?[\d.]+$/.test(i.value)?+i.value:i.value));
/* v2.15.0 ข้อมูลเหล็กเสริมสำหรับภาพ 3D ของจุดยึด (node) — ชิ้นส่วนที่ออกแบบแล้ว หรือค่าตั้งต้นตามชนิดจุดยึด */
function rebarFor(node,mnt,face){
  const R=LAST?LAST.R:get(), ms=(R&&R.members)||[], i=ms.findIndex(m=>!isSt(m)&&(m.pts||[]).some(q=>q.node===node));
  if(i>=0) return {i,m:ms[i]};
  const ty=(mnt||{}).type||'rcWall'; if(STM[ty]) return null; const t=kindOf({mnt:mnt||{},face}), o={face};
  if(t==='beam'||t==='col'){ o.b=+mnt.b||(t==='col'?30:20); o.h=+mnt.h||(t==='col'?30:40); } else o.h=+(mnt||{}).t||(t==='slab'?12:20);
  return {i:-1,m:newMember(t,o)};
}
/* v2.15.0 ดับเบิลคลิกเหล็กเสริมใน 3D → เปิด popup ที่ชิ้นส่วนของจุดยึดนั้น */
function openNode(node){ const L=cur(); if(!L) return open(0); const R=get(); R.on=true; sync(R,L.an,L.pcs||[]); let ms=R.members; if(!ms.length&&(L.pcs||[]).length) ms=autoMembers(L.an,L.pcs);
  const i=ms.findIndex(m=>(m.pts||[]).some(q=>String(q.node)===String(node))); open(i<0?0:i); }
function open(i){ css(); const L=cur(); if(!L) return; const R=get(); R.on=true; sync(R,L.an,L.pcs||[]); if(!R.members.length&&(L.pcs||[]).length){ R.members=autoMembers(L.an,L.pcs); }
  W.R=R; W.i=Math.max(0,Math.min(R.members.length-1,+i||0)); W.li=null; W.hist=[]; W.fut=[]; W.sel=[]; W.msg='';
  let p=$('rcPop'); if(!p){ p=document.createElement('div'); p.id='rcPop'; p.className='rc-pop'; p.setAttribute('role','dialog'); p.setAttribute('aria-modal','true'); p.setAttribute('aria-label','ชิ้นส่วน คสล.');
    p.innerHTML=`<div class="rc-box"><div class="rc-hd"><h2>🧱 ชิ้นส่วนรองรับจุดยึด — คสล. เสา · คาน · พื้น · ผนัง (ACI 318-25) · เหล็ก คาน · เสา (AISC 360-22)</h2><button type="button" class="rc-btn" data-rca="close" aria-label="ปิด">✕</button></div>
      <div class="rc-grid" id="rcGlob"></div><div id="rcBody"></div>
      <div class="rc-foot"><button type="button" class="rc-btn" id="rcUndo" data-rca="undo">↶ ย้อนหลัง</button><button type="button" class="rc-btn" id="rcRedo" data-rca="redo">↷ ไปต่อ</button><button type="button" class="rc-btn" data-rca="close">✕ ยกเลิก</button><button type="button" class="rc-btn pri" data-rca="ok">✔ ตกลง</button></div></div>`;
    document.body.appendChild(p);
    p.addEventListener('click',e=>{ const c=e.target.closest('[data-rci]'); if(c){ W.i=+c.dataset.rci; W.li=null; draw(); return; }
      const b=e.target.closest('[data-li]'); if(b&&!e.target.closest('[data-rca]')&&b.tagName!=='BUTTON'){ W.li=+b.dataset.li; draw(); const row=p.querySelector(`[data-rcrow="${W.li}"]`); if(row&&row.scrollIntoView) row.scrollIntoView({block:'nearest'}); return; }
      const md=e.target.closest('[data-rcmode]'); if(md){ W.mode=md.dataset.rcmode; draw(); return; }
      const a=e.target.closest('[data-rca]'); if(!a) return; act(a.dataset.rca,a); });
    p.addEventListener('change',e=>{ const t=e.target, m=W.R.members[W.i];
      if(t.dataset.rcimf&&m&&t.files&&t.files[0]&&typeof FileReader!=='undefined'){ const fr=new FileReader(); fr.onload=()=>{ snap(); touch(); impLoad(m,String(fr.result||''),(m.imp&&m.imp.unit)||W.unit); draw(); }; fr.readAsText(t.files[0]); return; }
      if(t.dataset.rcg){ snap(); if(t.dataset.rcg==='split'){ W.R.split=t.value==='1'; regroup(cur()); } else W.R[t.dataset.rcg]=val(t); globals(); draw(); return; }
      if(t.dataset.rcsel!=null){ const i=+t.dataset.rcsel; W.sel=t.checked?W.sel.concat(i).filter((v,k,a)=>a.indexOf(v)===k):W.sel.filter(v=>v!==i); W.msg=''; draw(); return; }
      if(t.dataset.rcst&&m){ snap(); touch(); const E=SE(), l=E&&E.sectionsOfTypes?E.sectionsOfTypes([t.value]):[]; if(l.length){ m.sec=l[0].name; stDims(m); } draw(); return; }
      if(!m) return; snap(); touch();
      if(t.dataset.rcf){ setP(m,t.dataset.rcf,t.dataset.rcf==='mat'||t.dataset.rcf==='sec'?t.value:val(t)); if(isSt(m)) stDims(m); if(t.dataset.rcf==='L'||t.dataset.rcf==='orient'){ const L2=cur(); if(L2) place(m,id=>L2.an.model.nodes.find(n=>n.id===id)||{x:0,y:0}); } }
      else if(t.dataset.rcb){ const [li,k]=t.dataset.rcb.split('.'); m.bars[+li][k]=k==='face'||k==='dir'?t.value:(t.value===''?(k==='y'?null:0):+t.value); W.li=+li; }
      else if(t.dataset.rcs){ m.st[t.dataset.rcs]=+t.value; }
      else if(t.dataset.rcp){ const [pi,k]=t.dataset.rcp.split('.'); if(k==='a'){ m.pts[+pi].a=+t.value; m.pts[+pi].auto=false; } else m.pts[+pi][k]=t.value; }
      else if(t.dataset.rcxp){ const [i,k]=t.dataset.rcxp.split('.'); if(m.xP&&m.xP[+i]) m.xP[+i][k]=+t.value||0; }
      else if(t.dataset.rcim&&m.imp){ const [i,k]=t.dataset.rcim.split('.'), r=m.imp.rows[+i]; if(r) r[k]=(+t.value||0)*(k==='T'||k==='My'||k==='Mz'?100:1); }
      else if(t.dataset.rcio){ const k=t.dataset.rcio; if(k==='unit'){ if(m.imp&&m.imp.raw) impLoad(m,m.imp.raw,t.value); else W.unit=t.value; } else if(m.imp){ m.imp[k]=t.type==='checkbox'?t.checked:t.value; } }
      draw(); });
    p.addEventListener('keydown',e=>{ if(e.key==='Escape') close(); }); }
  globals(); p.classList.add('open'); draw(); }
function globals(){ const g=$('rcGlob'); if(!g) return; const R=W.R;
  g.innerHTML=`<label>f'c คอนกรีต (ksc)<input type="number" data-rcg="fc" value="${R.fc}" step="10"></label><label>f<sub>y</sub> เหล็กเมน (ksc)<input type="number" data-rcg="fy" value="${R.fy}" step="100"></label><label>f<sub>yt</sub> เหล็กปลอก (ksc)<input type="number" data-rcg="fyt" value="${R.fyt}" step="100"></label><label>ค่า φ<select data-rcg="phi">${opt(Object.keys(PHI).map(k=>[k,PHI[k].n]),R.phi)}</select></label><label>จัดชิ้นส่วนรองรับอัตโนมัติ<select data-rcg="split">${opt([['0','🔗 รวมตามชนิด + ผิวที่ยึด'],['1','✂️ แยกทีละจุดยึด']],R.split?'1':'0')}</select></label>`; }
function act(k,a){ const R=W.R, m=R.members[W.i], L=cur();
  if(k==='close') return close(); if(k==='ok') return apply();
  if(k==='undo'){ if(W.hist.length){ W.fut.push(JSON.stringify(R)); W.R=JSON.parse(W.hist.pop()); } globals(); return draw(); }
  if(k==='redo'){ if(W.fut.length){ W.hist.push(JSON.stringify(R)); W.R=JSON.parse(W.fut.pop()); } globals(); return draw(); }
  snap();
  W.msg='';
  if(k==='merge') mergeSel(L);
  else if(k==='split') splitCur(L);
  else if(k==='add'){ const t=a.dataset.t, n=R.members.filter(x=>x.type===t).length+1, nm=newMember(t,{user:true,face:t==='wall'||t==='col'||t==='scol'?'wall':'floor'}); nm.id=TYPES[t].p+n+'*'; nm.name=`${TYPES[t].n} ${nm.id}`; nm.key='u'+Date.now();
    const pc=(L&&L.pcs||[]).find(p=>!p.sb); if(pc){ nm.pts=[{node:pc.node,a:nm.L/2,B:+pc.pl.B||20,N:+pc.pl.N||20,auto:false}]; } R.members.push(nm); W.i=R.members.length-1; }
  else if(k==='delm'&&m){ R.members.splice(W.i,1); W.i=Math.max(0,W.i-1); }
  else if(k==='auto'&&m&&L){ R.members[W.i]=Object.assign(autoDesign(R,Object.assign(m,{bars:m.bars}),L.cfg,L.an),{user:true}); }
  else if(k==='autoall'&&L){ R.members=R.members.map(x=>Object.assign(autoDesign(R,x,L.cfg,L.an),{user:x.user})); }
  else if(k==='addbar'&&m&&!isSt(m)){ touch(); m.bars.push(strip(m)?{face:'bot',dir:'main',layer:2,db:1.2,s:20}:{face:'bot',layer:2,n:2,db:1.6}); W.li=m.bars.length-1; }
  else if(k==='delbar'&&m){ touch(); m.bars.splice(+a.dataset.li,1); W.li=null; }
  else if(k==='addpt'&&m&&L){ touch(); const n=L.an.model.nodes[0]; m.pts.push({node:n?n.id:'',a:m.L/2,B:20,N:20,auto:false}); }
  else if(k==='delpt'&&m){ touch(); m.pts.splice(+a.dataset.pi,1); }
  else if(k==='addxp'&&m){ touch(); m.xP=m.xP||[]; m.xP.push({a:Math.round(m.L/2),D:0,L:0}); }
  else if(k==='delxp'&&m&&m.xP){ touch(); m.xP.splice(+a.dataset.xi,1); }
  else if(k==='impparse'&&m){ touch(); const tx=$('rcImpTx'); impLoad(m,tx?tx.value:'',(m.imp&&m.imp.unit)||W.unit); }
  else if(k==='impclr'&&m){ touch(); m.imp=null; W.msg='ล้างแรงจากผลวิเคราะห์แล้ว'; }
  else if(k==='addim'&&m){ touch(); if(!m.imp) m.imp={raw:'',unit:W.unit||'kN-m',src:'ป้อนเอง',nsg:1,rows:[],keys:[''],sel:'',flip:false,off:false}; const k2=m.imp.sel||'', pr=k2.split(' / '), last=impRows(m).slice(-1)[0];
    m.imp.rows.push({x:last?Math.min(m.L,last.x+m.L/4):0,N:0,V:0,Vz:0,T:0,My:0,Mz:0,cs:pr.length>1?pr[1]:pr[0],mem:pr.length>1?pr[0]:''}); }
  else if(k==='delim'&&m&&m.imp){ touch(); m.imp.rows.splice(+a.dataset.ii,1); }
  draw(); }
function close(){ const p=$('rcPop'); if(p) p.classList.remove('open'); }
function apply(){ const R=W.R; set(R); close(); const U=window.SupportUI; if(U&&U.compute) U.compute(); }
function off(){ const R=get(); R.on=false; set(R); const U=window.SupportUI; if(U&&U.compute) U.compute(); }
function mountBtn(){ const bar=$('spMdlBar'); if(!bar||$('rcBtn')) return; css(); const b=document.createElement('button'); b.type='button'; b.id='rcBtn'; b.className='ss-btn rc-open';
  b.setAttribute('data-tip','ชิ้นส่วน คสล. ที่รับจุดยึด|เสา · คาน · พื้น · ผนัง รับแรงจากจุดยึดอัตโนมัติ · คลิกชิ้นส่วนเพื่อแก้หน้าตัด ชั้นเหล็ก และตำแหน่ง · ตรวจ ACI 318-25 ทุกชิ้น · รายการคำนวณย่อ/ละเอียด');
  b.innerHTML='<span class="ss-bi">🧱</span><span><b>ชิ้นส่วนรองรับ</b><small>คสล.·เหล็ก · รวม/แยก</small></span>'; b.addEventListener('click',()=>open(0));
  const s=$('fdBtn')||$('ssBtn'); bar.insertBefore(b,s?s.nextSibling:bar.firstChild); }
if(typeof document!=='undefined') document.addEventListener('click',e=>{ const b=e.target.closest&&e.target.closest('[data-rc-open]'); if(!b||e.target.closest('#rcPop')) return; e.preventDefault(); open(+b.dataset.rcOpen); });
window.SupportRC={rebarFor,openNode,isSt,steelCheck,secOf,stDims,mergeSel,splitCur,regroup,sync,get,set,compute,rows,detail,open,close,apply,off,mountBtn,last:()=>LAST,check,autoDesign,autoMembers,newMember,solve,torsion,barPts,layerY,pmc,pmRatio,secSvg,elevSvg,bEff,memLoads,sizeTxt,briefTable,stepsHtml,PHI,TYPES,_W:W,css,parseImp,impFns,impRows,impLoad,oopOf,loadStep,loadPane,loadSecSvg,IMP_U};
})();
