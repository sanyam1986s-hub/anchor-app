/* v2.11.0 เสา คสล. + ฐานราก (ฐานแผ่ / ฐานเข็ม) รองรับ Support ทุกกลุ่ม
   มาตรฐาน: ACI 318-25 (22.2, 22.4, 22.5, 22.6, 22.8, 6.6.4, 10.6, 10.7, 13.2–13.4, 25.4.9, 25.7.2) + วสท. + กฎกระทรวง พ.ศ. 2566
   (กฎกระทรวงกำหนดการออกแบบโครงสร้างอาคาร ข้อ 7–8 : ชุดแรง 1.4D+1.7L และ φ ; กฎกระทรวงฐานราก : หน่วยแรงแบกทานดิน / แรงฝืดเข็ม / ระยะเข็ม / ความหนาฐาน)
   หน่วย kg · cm · ksc (kg/cm²) · สมการ ACI ที่เป็น MPa แปลงด้วย √f'c(MPa) = √(0.0980665 f'c ksc)
   แรงมาจาก Reaction ของ Support ที่จุดยึด (R = แรงที่จุดยึดกระทำต่อโครงสร้าง) → แรงที่กระทำต่อเสา = −R
   ค่าตั้งค่าเก็บใน <input id="sp_found"> (JSON) → บันทึก/เรียก Model พร้อม Support */
(function(){
'use strict';
const $=id=>document.getElementById(id);
const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const f0=v=>isFinite(v)?Math.round(v).toLocaleString('en-US'):'-', f1=v=>isFinite(v)?(+v).toFixed(1):'-', f2=v=>isFinite(v)?(+v).toFixed(2):'-', f3=v=>isFinite(v)?(+v).toFixed(3):'-';
const MPA=0.0980665, KS=1/Math.sqrt(MPA), ES=2.04e6, GC=0.0024;   // ksc→MPa · coef√MPa→ksc · Es (ksc) · คอนกรีต 2,400 kg/m³ = 0.0024 kg/cm³
const sq=Math.sqrt;
/* ---------- ค่าตามมาตรฐาน / กฎหมาย ---------- */
const PHI={
  aci:{n:'ACI 318-25 (ตาราง 21.2.1–21.2.2)',f:0.90,c:0.65,v:0.75,b:0.65},
  qc:{n:'กฎกระทรวง 2566 ข้อ 8 — มีการควบคุมคุณภาพ',f:0.90,c:0.625,v:0.85,b:0.70},
  noqc:{n:'กฎกระทรวง 2566 ข้อ 8 — ไม่มีการควบคุมคุณภาพ',f:0.75,c:0.60,v:0.70,b:0.60}};
const SOIL=[['rock','หิน',25],['hard','กรวดแน่น / ดินเหนียวแข็งมาก',20],['stiff','ดินเหนียวแข็ง / ทรายแน่น',10],['med','ดินเหนียวปานกลาง / ทรายหลวม',5],['soft','ดินเหนียวอ่อน',2],['user','ป้อนเอง (ผลเจาะสำรวจดิน)',0]];
const PILES={I18:{n:'เข็ม I-18 (คอนกรีตอัดแรง)',w:18,per:72,Qa:15000},I22:{n:'เข็ม I-22 (คอนกรีตอัดแรง)',w:22,per:88,Qa:25000},I26:{n:'เข็ม I-26 (คอนกรีตอัดแรง)',w:26,per:104,Qa:35000},
  S30:{n:'เข็มสี่เหลี่ยมตัน 30×30',w:30,per:120,Qa:40000},M21:{n:'ไมโครไพล์ Ø21 cm',w:21,round:true,per:66,Qa:12000},B60:{n:'เข็มเจาะ Ø60 cm',w:60,round:true,per:188.5,Qa:80000}};
const BARS=[0.9,1.2,1.6,2.0,2.5,2.8,3.2];
const barA=d=>Math.PI*d*d/4, bn=d=>(d<1.2?'RB':'DB')+Math.round(d*10);
const NB={4:[2,2],6:[2,3],8:[3,3],10:[3,4],12:[4,4],16:[5,5]};
const LAYOUT={1:[[0,0]],2:[[-.5,0],[.5,0]],3:[[0,1/sq(3)],[-.5,-.5/sq(3)],[.5,-.5/sq(3)]],4:[[-.5,-.5],[.5,-.5],[-.5,.5],[.5,.5]],
  5:[[0,0],[-1/sq(2),-1/sq(2)],[1/sq(2),-1/sq(2)],[-1/sq(2),1/sq(2)],[1/sq(2),1/sq(2)]],6:[[-1,-.5],[0,-.5],[1,-.5],[-1,.5],[0,.5],[1,.5]]};
const DEF={on:false,type:'spread',H:300,phi:'aci',fc:240,fy:4000,fyt:2400,e:0,
  col:{b:0,h:0,nb:0,db:0,dt:0.9,s:0,cov:4},
  soil:'stiff',qa:10,gs:1.8,Df:150,
  ft:{B:0,L:0,t:0,db:0,cov:7.5},
  pile:{k:'I22',qsrc:'user',Qa:0,Lp:18,Qt:0,n:0,s:0,t:0,db:0,cov:7.5}};
const gRatio=st=>Math.max(0,...st.filter(x=>!x.cmp).map(x=>isFinite(x.r)?x.r:99));
const clone=o=>JSON.parse(JSON.stringify(o));
function merge(a,b){ const r=clone(a); Object.keys(b||{}).forEach(k=>{ if(b[k]&&typeof b[k]==='object'&&!Array.isArray(b[k])&&r[k]&&typeof r[k]==='object') r[k]=Object.assign(r[k],b[k]); else if(b[k]!==undefined) r[k]=b[k]; }); return r; }
function get(){ let o={}; try{ o=JSON.parse(($('sp_found')||{}).value||'{}')||{}; }catch(e){ o={}; } const t=window.SupportUI&&SupportUI._st?SupportUI._st.tpl:'T1'; return merge(DEF,o[t]||{}); }
function set(F,tpl){ const e=$('sp_found'); if(!e) return; let o={}; try{ o=JSON.parse(e.value||'{}')||{}; }catch(_){ o={}; } const t=tpl||(window.SupportUI&&SupportUI._st?SupportUI._st.tpl:'T1'); o[t]=F; e.value=JSON.stringify(o); }
const phiOf=F=>PHI[F.phi]||PHI.aci;
const beta1=fc=>Math.max(0.65,Math.min(0.85,0.85-0.05*(fc*0.0980665-28)/7));   // v2.15.1 ACI 22.2.2.4.3 (f'c เป็น MPa)
const lamS=d=>Math.min(1,sq(2/(1+0.004*d*10)));   // ACI 22.5.5.1.3 / 22.6.5.2 (d เป็น mm)
const qaOf=F=>{ const s=SOIL.find(x=>x[0]===F.soil); return s&&s[0]!=='user'?s[2]:(+F.qa||0); };   // t/m²
const pileQa=F=>{ const P=PILES[F.pile.k]||PILES.I22; if(F.pile.qsrc==='law'){ const L=Math.max(0,+F.pile.Lp||0); const fr=Math.min(L,10)*500+(L>10?(()=>{ const y=Math.min(L,15)-10; return 500*y+80*y*y; })():0)+(L>15?(L-15)*1300:0); return {Qa:fr*P.per/100,law:true,fr,L,per:P.per}; } return {Qa:+F.pile.Qa||P.Qa,law:false}; };
/* ---------- แรงจาก Support → เสา ---------- */
function combos(cfg){ const SE=window.SupportEngine, all=(cfg&&cfg.combos)||(SE&&SE.COMBOS)||[]; const ult=all.filter(c=>c.ult), srv=all.filter(c=>!c.ult); return {ult,srv}; }
const dF=c=>{ const f=c.f||c.fac||c.factors||{}; return isFinite(f.D)?+f.D:(c.ult?1.4:1); };
function groups(cfg,an,pcs,F){
  const nodes=an.model.nodes, nd=id=>nodes.find(n=>n.id===id)||{x:0,y:0}, pl=(pcs||[]).filter(p=>!p.sb), out=[];
  if(!pl.length) return out;
  const wall=pl.filter(p=>p.face==='wall'), oth=pl.filter(p=>p.face!=='wall');
  if(wall.length){ const wn=wall.flatMap(p=>(p.merged&&p.nodes?p.nodes:[p.node]).map(n=>({p,node:n}))), top=Math.max(...wn.map(q=>nd(q.node).y));
    out.push({key:'W',name:'เสาคู่ผนัง (จุดยึด '+wn.map(q=>q.node).join(', ')+')',n:1,face:'wall',pts:wn.map(q=>Object.assign(q,{z:F.H-(top-nd(q.node).y)}))}); }
  if(oth.length) out.push({key:'P',name:'เสาใต้จุดยึด '+oth.map(p=>p.node).join(', ')+(oth.length>1?' (ออกแบบค่าวิกฤต · ใช้ '+oth.length+' ต้น)':''),n:oth.length,face:oth[0].face,each:true,pts:oth.map(p=>({p,node:p.node,z:F.H}))});
  return out;
}
/* แรงภายในเสาที่ระดับ z (จากหลังฐานราก) ของชุดแรง c : P อัด (+) · V · M (kg-cm) */
function secForce(F,g,an,c,z,pts,colW){
  let P=0,V=0,M=0; pts.forEach(q=>{ if(q.z<z-1e-9) return; const R=an.res[c.id].reactions[q.node]||{Rx:0,Ry:0,Mz:0};
    const x=g.face==='wall'?F.colH/2:(g.face==='ceil'?(+F.e||0):0), Fx=-R.Rx, Fy=-R.Ry;
    P+=R.Ry; V+=Fx; M+=x*Fy-(q.z-z)*Fx-R.Mz; });
  const sw=colW*(F.H-z)/F.H*dF(c); return {P:P+sw,V,M,sw};
}
function caseSet(cfg,an,g,F,ptsList){
  const C=combos(cfg), colW=GC*F.colB*F.colH*F.H, out=[];
  ptsList.forEach(pts=>{ [...C.ult,...C.srv].forEach(c=>{ if(!an.res[c.id]) return;
    const zs=[0,...pts.map(q=>Math.max(0,Math.min(F.H,q.z)))].filter((v,i,a)=>a.indexOf(v)===i);
    const secs=zs.map(z=>Object.assign({z},secForce(F,g,an,c,z,pts,colW)));
    out.push({c,ult:!!c.ult,node:pts.map(q=>q.node).join(','),base:secs[0],secs}); }); });
  return out;
}
/* ---------- เสา: P–M strain compatibility ---------- */
function layers(col){ const [nx,ny]=NB[col.nb]||NB[4], d0=col.cov+col.dt+col.db/2, L=[];
  for(let j=0;j<ny;j++){ const d=ny>1?d0+j*(col.h-2*d0)/(ny-1):col.h/2; L.push({d,n:(j===0||j===ny-1)?nx:2}); } return L; }
function phiEps(F,et){ const P=phiOf(F), ety=F.fy/ES; if(et<=ety) return P.c; if(et>=ety+0.003) return P.f; return P.c+(P.f-P.c)*(et-ety)/0.003; }
function pmCurve(F,col){ const b=col.b,h=col.h,fc=F.fc,fy=F.fy,L=layers(col),As=barA(col.db), Ast=L.reduce((s,l)=>s+l.n*As,0), Ag=b*h, b1=beta1(fc), dmax=Math.max(...L.map(l=>l.d));
  const P0=0.85*fc*(Ag-Ast)+fy*Ast, phiC=phiOf(F).c, cap=0.80*phiC*P0, pts=[];
  pts.push({c:0,P:-fy*Ast,M:0,phi:phiOf(F).f,pP:-phiOf(F).f*fy*Ast,pM:0,et:1});
  for(let i=0;i<=80;i++){ const c=dmax*Math.pow(10,-1.6+i*(2.6/80)); const a=Math.min(b1*c,h); let Pn=0.85*fc*a*b, Mn=0.85*fc*a*b*(h/2-a/2);
    L.forEach(l=>{ const e=0.003*(c-l.d)/c; let fs=Math.max(-fy,Math.min(fy,ES*e)); if(l.d<a) fs-=0.85*fc; Pn+=l.n*As*fs; Mn+=l.n*As*fs*(h/2-l.d); });
    const et=0.003*(dmax-c)/c, ph=phiEps(F,et); pts.push({c,P:Pn,M:Mn,phi:ph,pP:Math.min(ph*Pn,cap),pM:ph*Mn,et}); }
  pts.push({c:1e9,P:P0,M:0,phi:phiC,pP:cap,pM:0,et:-0.003});
  return {pts,P0,cap,Ast,Ag,rho:Ast/Ag,b1,L};
}
function pmRatio(cv,Pu,Mu){ Mu=Math.abs(Mu); if(Math.hypot(Pu,Mu)<1e-6) return {r:0,phiPn:0,phiMn:0};
  let best=Infinity, at=null; const p=cv.pts;
  for(let i=0;i<p.length-1;i++){ const x1=p[i].pM,y1=p[i].pP,x2=p[i+1].pM,y2=p[i+1].pP, dx=x2-x1, dy=y2-y1, den=Mu*dy-Pu*dx; if(Math.abs(den)<1e-12) continue;
    const s=(Pu*x1-Mu*y1)/den, t=(x1*dy-y1*dx)/den; if(s>=-1e-9&&s<=1+1e-9&&t>1e-12&&t<best){ best=t; at={phiMn:x1+s*dx,phiPn:y1+s*dy,phi:p[i].phi+s*(p[i+1].phi-p[i].phi)}; } }
  if(!at) return {r:Infinity,phiPn:0,phiMn:0}; return Object.assign({r:1/best},at); }
function colCheck(F,g,cs){
  const col={b:F.colB,h:F.colH,nb:F.col.nb,db:F.col.db,dt:F.col.dt,cov:F.col.cov}, cv=pmCurve(F,col), P=phiOf(F), steps=[], fc=F.fc, b=col.b, h=col.h, Ag=b*h;
  const ult=cs.filter(x=>x.ult); let gov=null;
  const Ec=15100*sq(fc), Ig=b*h*h*h/12, EI=0.4*Ec*Ig/(1+0.6), k=2.0, lu=F.H, r=0.3*h, klr=k*lu/r, Pc=Math.PI*Math.PI*EI/Math.pow(k*lu,2);
  ult.forEach(x=>x.secs.forEach(s=>{ const Pu=s.P, base=s.z===0; let M=Math.abs(s.M), dl=1, Mmin=Math.max(0,Pu)*(1.5+0.03*h);
    if(base&&klr>22&&Pu>0){ dl=Pu>=0.75*Pc?Infinity:1/(1-Pu/(0.75*Pc)); }
    const Mu=Math.max(M,Mmin)*Math.max(1,dl), rr=pmRatio(cv,Pu,Mu), o={x,s,Pu,Mu,M,Mmin,dl,rr};
    if(!gov||rr.r>gov.rr.r) gov=o; }));
  if(!gov) return {ok:true,ratio:0,steps,cv,col};
  const rho=cv.rho, rOk=rho>=0.01-1e-9&&rho<=0.08+1e-9;
  steps.push({t:'เหล็กยืน ρ<sub>g</sub> (ACI 318-25 10.6.1.1 : 0.01 ≤ ρ<sub>g</sub> ≤ 0.08)',h:`A<sub>st</sub> = ${col.nb} × ${f3(barA(col.db))} = ${f2(cv.Ast)} cm² · A<sub>g</sub> = ${b} × ${h} = ${f0(Ag)} cm² → ρ<sub>g</sub> = ${f2(cv.Ast)} / ${f0(Ag)} = <b>${(rho*100).toFixed(2)}%</b> ${rOk?'✔':'✘'}`,ok:rOk,cmp:1,r:rOk?rho/0.08:Math.max(0.01/rho,rho/0.08)});
  steps.push({t:'ความชะลูด (ACI 6.6.4 เสายื่นจากฐาน k = 2.0)',h:`kl<sub>u</sub>/r = 2.0 × ${f1(lu)} / (0.3 × ${h}) = <b>${f1(klr)}</b> ${klr<=22?'≤ 22 → ไม่ต้องขยายโมเมนต์':`> 22 → E<sub>c</sub> = 15,100√${fc} = ${f0(Ec)} ksc · EI = 0.4E<sub>c</sub>I<sub>g</sub>/(1+β<sub>dns</sub>) = 0.4 × ${f0(Ec)} × ${f0(Ig)} / 1.6 = ${(EI/1e9).toFixed(3)}×10⁹ kg-cm² · P<sub>c</sub> = π²EI/(kl<sub>u</sub>)² = <b>${f0(Pc)}</b> kg · δ<sub>s</sub> = 1/(1 − P<sub>u</sub>/0.75P<sub>c</sub>) = 1/(1 − ${f0(Math.max(0,gov.Pu))}/${f0(0.75*Pc)}) = <b>${isFinite(gov.dl)?f3(gov.dl):'∞'}</b>`}`,ok:isFinite(gov.dl)&&klr<=100,r:isFinite(gov.dl)?0:Infinity});
  const ph=gov.rr, ok=gov.rr.r<=1+1e-9;
  steps.push({t:`แรงอัดร่วมดัด P–M (ACI 22.4 · strain compatibility 22.2) — ${esc(gov.x.c.name)} · ${gov.s.z===0?'โคนเสา (หลังฐานราก)':'ระดับ z = '+f1(gov.s.z)+' cm'}`,h:`P<sub>u</sub> = ${f0(gov.Pu)} kg (รวมน้ำหนักเสา ${f0(gov.s.sw)} kg) · M<sub>u</sub> = max(|M|, M<sub>min</sub>) × δ = max(${f0(gov.M/100)}, ${f0(gov.Mmin/100)}) × ${isFinite(gov.dl)?f3(Math.max(1,gov.dl)):'∞'} = <b>${f0(gov.Mu/100)}</b> kg-m · M<sub>min</sub> = P<sub>u</sub>(1.5 + 0.03h) = ${f0(Math.max(0,gov.Pu))} × (1.5 + 0.03 × ${h}) (ACI 6.6.4.5.4)<br>
    β<sub>1</sub> = ${f3(cv.b1)} · φP<sub>n,max</sub> = 0.80φ[0.85f'c(A<sub>g</sub> − A<sub>st</sub>) + f<sub>y</sub>A<sub>st</sub>] = 0.80 × ${P.c} × [0.85 × ${fc} × (${f0(Ag)} − ${f2(cv.Ast)}) + ${F.fy} × ${f2(cv.Ast)}] = <b>${f0(cv.cap)}</b> kg (ACI 22.4.2.1)<br>
    ตามแนวเส้นแรง e = M<sub>u</sub>/P<sub>u</sub>: φP<sub>n</sub> = <b>${f0(ph.phiPn)}</b> kg · φM<sub>n</sub> = <b>${f0(ph.phiMn/100)}</b> kg-m (φ = ${f3(ph.phi)} ตาม ε<sub>t</sub>, ${esc(P.n)}) → อัตราส่วน = <b>${f3(ph.r)}</b>`,ok,r:ph.r});
  /* เฉือน */
  let Vu=0, Nu=0; ult.forEach(x=>x.secs.forEach(s=>{ if(Math.abs(s.V)>Vu){ Vu=Math.abs(s.V); Nu=s.P; } }));
  const d=h-col.cov-col.dt-col.db/2, Vc=Math.max(0,(0.17*KS*sq(fc)+Math.max(0,Nu)/(6*Ag)))*b*d, smax=Math.min(16*col.db,48*col.dt,Math.min(b,h)), s=F.col.s>0?F.col.s:Math.max(5,Math.floor(smax/2.5)*2.5), Av=2*barA(col.dt), Vs=Av*F.fyt*d/s, phV=P.v*(Vc+Vs), vr=Vu/phV;
  steps.push({t:'แรงเฉือนเสา (ACI 22.5.5.1 + 22.5.8.5)',h:`V<sub>u</sub> = <b>${f0(Vu)}</b> kg · d = ${f1(d)} cm · V<sub>c</sub> = [0.17λ√f'c (= ${f3(0.17*KS)}√f'c ksc) + N<sub>u</sub>/(6A<sub>g</sub>)]b d = [${f3(0.17*KS)}√${fc} + ${f0(Math.max(0,Nu))}/(6 × ${f0(Ag)})] × ${b} × ${f1(d)} = ${f0(Vc)} kg · V<sub>s</sub> = A<sub>v</sub>f<sub>yt</sub>d/s = ${f3(Av)} × ${F.fyt} × ${f1(d)} / ${s} = ${f0(Vs)} kg → φV<sub>n</sub> = ${P.v} × ${f0(Vc+Vs)} = <b>${f0(phV)}</b> kg → อัตราส่วน <b>${f3(vr)}</b>`,ok:vr<=1+1e-9,r:vr});
  const sOk=s<=smax+1e-9;
  steps.push({t:'เหล็กปลอก (ACI 25.7.2.1)',h:`${bn(col.dt)} @ ${s} cm · s ≤ min(16d<sub>b</sub>, 48d<sub>t</sub>, b<sub>min</sub>) = min(${f1(16*col.db)}, ${f1(48*col.dt)}, ${Math.min(b,h)}) = <b>${f1(smax)}</b> cm ${sOk?'✔':'✘'}`,ok:sOk,cmp:1,r:s/smax});
  const lawMin=Math.min(b,h)>=20;
  steps.push({t:'ขนาดเสาขั้นต่ำ (วสท. / แนวปฏิบัติ ≥ 20 cm)',h:`มิติเล็กสุด ${Math.min(b,h)} cm ${lawMin?'≥ 20 ✔':'< 20 ✘'}`,ok:lawMin,cmp:1,r:lawMin?20/Math.min(b,h):2});
  const ratio=gRatio(steps), allOk=steps.every(x=>x.ok);
  return {ok:allOk,ratio:allOk?Math.min(ratio,1):Math.max(ratio,1.001),pm:ph.r,vr,cv,col,gov,steps,s,Vu,Pc,klr};
}
/* ---------- ฐานแผ่ (Spread footing) ---------- */
function qLine(Pu,Mu,B,L){ const e=Math.abs(Mu)/Math.max(Pu,1e-9), A=B*L;
  if(Pu<=0) return {bad:true,e:Infinity,q:()=>0,qmax:Infinity};
  if(e<=L/6) return {e,tri:false,qmax:Pu/A*(1+6*e/L),qmin:Pu/A*(1-6*e/L),q:x=>Pu/A+Math.abs(Mu)*x/(B*L*L*L/12)};
  if(e>=L/2) return {bad:true,e,qmax:Infinity,q:()=>0};
  const Lc=3*(L/2-e), qm=2*Pu/(B*Lc); return {e,tri:true,Lc,qmax:qm,qmin:0,q:x=>x<L/2-Lc?0:qm*(x-(L/2-Lc))/Lc}; }
const integ=(f,a,b,n)=>{ if(b<=a) return 0; n=n||80; const h=(b-a)/n; let s=0; for(let i=0;i<n;i++){ const x=a+(i+0.5)*h; s+=f(x); } return s*h; };
function asReq(Mu,b,d,fc,fy,phi){ const Rn=Mu/(phi*b*d*d), k=1-2*Rn/(0.85*fc); if(k<0) return Infinity; return 0.85*fc/fy*(1-sq(k))*b*d; }
function spread(F,g,cs,cc){
  const T=F.ft, B=T.B, L=T.L, t=T.t, db=T.db, cov=T.cov, fc=F.fc, fy=F.fy, P=phiOf(F), c1=F.colH, c2=F.colB, steps=[], qa=qaOf(F), gs=F.gs/1000, Df=F.Df;
  const W=GC*B*L*t+gs*B*L*Math.max(0,Df-t), srv=cs.filter(x=>!x.ult), ult=cs.filter(x=>x.ult), useS=srv.length?srv:ult;
  let worst=null; useS.forEach(x=>{ const fac=srv.length?1:1/1.5, N=x.base.P*fac+W, M=Math.abs(x.base.M)*fac, ql=qLine(N,M,B,L); if(!worst||ql.qmax>worst.ql.qmax) worst={x,N,M,ql,fac}; });
  const qak=qa*0.1, br=worst.ql.qmax/qak;
  steps.push({t:'หน่วยแรงแบกทานดิน (น้ำหนักใช้งาน · กฎกระทรวงฐานราก 2566)',h:`${srv.length?esc(worst.x.c.name):'ไม่มีชุดใช้งาน → ใช้แรงประลัย ÷ 1.5'} · น้ำหนักฐาน + ดินถม W = 0.0024 × ${B} × ${L} × ${t} + ${F.gs}×10⁻³ × ${B} × ${L} × (${Df} − ${t}) = ${f0(W)} kg · N = ${f0(worst.N-W)} + ${f0(W)} = <b>${f0(worst.N)}</b> kg · M = ${f0(worst.M/100)} kg-m · e = M/N = ${f1(worst.ql.e)} cm ${worst.ql.tri?'> L/6 → แรงดันสามเหลี่ยม q<sub>max</sub> = 2N/[3B(L/2 − e)]':'≤ L/6 → q<sub>max</sub> = N/(BL)·(1 + 6e/L)'} = <b>${f3(worst.ql.qmax)}</b> ksc (${f2(worst.ql.qmax*10)} t/m²) ≤ q<sub>a</sub> = ${qa} t/m² = ${f2(qak)} ksc (${esc((SOIL.find(s=>s[0]===F.soil)||[])[1]||'')}) → อัตราส่วน <b>${f3(br)}</b>`,ok:br<=1+1e-9&&!worst.ql.bad,r:worst.ql.bad?Infinity:br});
  const fsOt=worst.M>1?worst.N*L/2/worst.M:Infinity;
  steps.push({t:'เสถียรภาพการพลิกคว่ำ (FS ≥ 1.5)',h:`FS = N(L/2)/M = ${f0(worst.N)} × ${f1(L/2)} / ${f0(worst.M)} = <b>${isFinite(fsOt)?f2(fsOt):'∞'}</b>`,ok:fsOt>=1.5,r:isFinite(fsOt)?1.5/fsOt:0});
  /* แรงประลัย: แรงดันสุทธิ (ไม่รวมน้ำหนักฐาน) */
  let gu=null; ult.forEach(x=>{ const ql=qLine(x.base.P,x.base.M,B,L); const k=ql.bad?Infinity:ql.qmax; if(!gu||k>gu.k) gu={x,ql,k,Pu:x.base.P,Mu:Math.abs(x.base.M)}; });
  const dL=t-cov-db/2, dB=t-cov-1.5*db, dav=(dL+dB)/2, ql=gu.ql, q=ql.q;
  const MuL=B*integ(x=>q(x)*(x-c1/2),c1/2,L/2), MuB=gu.Pu/(B*L)*L*Math.pow(B/2-c2/2,2)/2;
  const AsL=Math.max(asReq(MuL,B,dL,fc,fy,P.f),0.0018*B*t), AsB=Math.max(asReq(MuB,L,dB,fc,fy,P.f),0.0018*L*t);
  const nL=Math.max(2,Math.ceil(AsL/barA(db))), nB=Math.max(2,Math.ceil(AsB/barA(db))), sL=(B-2*cov)/(nL-1), sB=(L-2*cov)/(nB-1), smax=Math.min(3*t,45);
  const rf=isFinite(AsL)&&isFinite(AsB)&&sL<=smax+1e-9&&sB<=smax+1e-9;
  steps.push({t:'โมเมนต์ดัดที่หน้าเสา + เหล็กเสริม (ACI 13.2.7.1 · 22.2 · As,min = 0.0018A<sub>g</sub> ตาม 7.6.1.1/8.6.1.1)',h:`${esc(gu.x.c.name)}: q<sub>u,max</sub> = <b>${f3(ql.qmax)}</b> ksc (P<sub>u</sub> = ${f0(gu.Pu)} kg, M<sub>u</sub> = ${f0(gu.Mu/100)} kg-m)<br>
    ทิศ L: M<sub>u</sub> = B∫q(x)(x − c<sub>1</sub>/2)dx = <b>${f0(MuL/100)}</b> kg-m · d = ${f1(dL)} cm · A<sub>s</sub> = max(ρbd, 0.0018 × ${B} × ${t}) = ${f2(AsL)} cm² → <b>${nL}-${bn(db)} @ ${f1(sL)} cm</b><br>
    ทิศ B: M<sub>u</sub> = q<sub>avg</sub>L(B/2 − c<sub>2</sub>/2)²/2 = <b>${f0(MuB/100)}</b> kg-m · d = ${f1(dB)} cm · A<sub>s</sub> = ${f2(AsB)} cm² → <b>${nB}-${bn(db)} @ ${f1(sB)} cm</b> · s ≤ min(3t, 45) = ${f1(smax)} cm ${rf?'✔':'✘'}`,ok:rf,r:rf?Math.max(sL,sB)/smax:Infinity});
  /* เฉือนทางเดียว */
  const rw=Math.min(0.02,nL*barA(db)/(B*dL)), Vu1=B*integ(q,c1/2+dL,L/2), Vc1=Math.min(0.66*Math.pow(rw,1/3),0.42)*KS*sq(fc)*B*dL, r1=Vu1/(P.v*Vc1);
  steps.push({t:'แรงเฉือนทางเดียวที่ระยะ d จากหน้าเสา (ACI 22.5.5.1(c) · λ<sub>s</sub> = 1 ตาม 13.2.6.2)',h:`V<sub>u</sub> = B∫<sub>c1/2+d</sub><sup>L/2</sup> q dx = <b>${f0(Vu1)}</b> kg · ρ<sub>w</sub> = ${f3(rw*100)}% · V<sub>c</sub> = 0.66λ<sub>s</sub>(ρ<sub>w</sub>)<sup>1/3</sup>√f'c b d = 0.66 × 1 × ${f3(Math.pow(rw,1/3))} × 3.193√${fc} × ${B} × ${f1(dL)} = ${f0(Vc1)} kg → φV<sub>c</sub> = ${P.v} × ${f0(Vc1)} = <b>${f0(P.v*Vc1)}</b> kg → อัตราส่วน <b>${f3(r1)}</b>`,ok:r1<=1+1e-9,r:r1});
  /* เฉือนทะลุ */
  const b1=c1+dav, b2=c2+dav, bo=2*(b1+b2), Vu2=gu.Pu*(1-b1*b2/(B*L)), gf=1/(1+(2/3)*sq(b1/b2)), gv=1-gf, Jc=dav*b1*b1*b1/6+b1*dav*dav*dav/6+dav*b2*b1*b1/2, beta=Math.max(c1,c2)/Math.min(c1,c2), ls=lamS(dav);
  const vcM=Math.min(0.33,0.17*(1+2/beta),0.083*(2+40*dav/bo))*ls, vc=vcM*KS*sq(fc), vu=Vu2/(bo*dav)+gv*gu.Mu*(b1/2)/Jc, r2=vu/(P.v*vc);
  steps.push({t:'แรงเฉือนทะลุ (ACI 22.6.5 + 8.4.4.2 ถ่ายโมเมนต์)',h:`b<sub>o</sub> = 2[(${c1} + ${f1(dav)}) + (${c2} + ${f1(dav)})] = ${f1(bo)} cm · V<sub>u</sub> = P<sub>u</sub>[1 − b<sub>1</sub>b<sub>2</sub>/(BL)] = <b>${f0(Vu2)}</b> kg · γ<sub>v</sub> = ${f3(gv)} · J<sub>c</sub> = ${f0(Jc)} cm⁴<br>
    v<sub>u</sub> = V<sub>u</sub>/(b<sub>o</sub>d) + γ<sub>v</sub>M<sub>u</sub>c/J<sub>c</sub> = ${f0(Vu2)}/(${f1(bo)} × ${f1(dav)}) + ${f3(gv)} × ${f0(gu.Mu)} × ${f1(b1/2)}/${f0(Jc)} = <b>${f2(vu)}</b> ksc<br>
    λ<sub>s</sub> = √(2/(1 + 0.004d)) = ${f3(ls)} · v<sub>c</sub> = λ<sub>s</sub>·min(0.33, 0.17(1 + 2/β), 0.083(2 + α<sub>s</sub>d/b<sub>o</sub>))√f'c = ${f3(vcM)} × 3.193√${fc} = ${f2(vc)} ksc → φv<sub>c</sub> = <b>${f2(P.v*vc)}</b> ksc → อัตราส่วน <b>${f3(r2)}</b>`,ok:r2<=1+1e-9,r:r2});
  /* แบกทาน + ระยะฝังเหล็กเสา */
  const A1=c1*c2, k2=Math.min(2,sq(B*L/A1)), phB=P.b*0.85*fc*A1*k2, r3=Math.max(0,gu.Pu)/phB;
  steps.push({t:'แรงแบกทานใต้เสา (ACI 22.8.3)',h:`φB<sub>n</sub> = φ0.85f'c A<sub>1</sub>√(A<sub>2</sub>/A<sub>1</sub>) = ${P.b} × 0.85 × ${fc} × ${f0(A1)} × ${f2(k2)} = <b>${f0(phB)}</b> kg ≥ P<sub>u</sub> = ${f0(gu.Pu)} kg → อัตราส่วน <b>${f3(r3)}</b>`,ok:r3<=1+1e-9,r:r3});
  steps.push(...ldcStep(F,cc,t-cov-2*db));
  steps.push(...lawFoot(F,t,20,'ฐานแผ่'));
  const ratio=gRatio(steps), ok=steps.every(x=>x.ok);
  return {ok,ratio:ok?Math.min(ratio,1):Math.max(ratio,1.001),steps,B,L,t,db,nL,nB,sL,sB,dL,dB,qmax:worst.ql.qmax,br,AsL,AsB,W};
}
function ldcStep(F,cc,avail){ const db=F.col.db, fyM=F.fy*MPA, fcM=F.fc*MPA, ldc=Math.max(0.24*fyM/sq(fcM),0.043*fyM)*db, ok=avail>=ldc-1e-9;
  return [{t:'ระยะฝังเหล็กเสาในฐานราก (ACI 25.4.9.2 · l<sub>dc</sub> แรงอัด)',h:`l<sub>dc</sub> = max(0.24f<sub>y</sub>/(λ√f'c), 0.043f<sub>y</sub>)d<sub>b</sub> = max(0.24 × ${f0(fyM)}/√${f1(fcM)}, 0.043 × ${f0(fyM)}) × ${db} = <b>${f1(ldc)}</b> cm ≤ ระยะที่มี ${f1(avail)} cm ${ok?'✔':'✘ (เพิ่มความหนาฐาน/ใช้ขอหัก)'}`,ok,r:ldc/Math.max(avail,1)}]; }
function lawFoot(F,t,tmin,nm){ const o1=t>=tmin, o2=F.Df>=100; return [{t:`ข้อกำหนดกฎกระทรวงฐานราก 2566 — ${nm}`,h:`ความหนา t = ${t} cm ${o1?'≥':'<'} ${tmin} cm ${o1?'✔':'✘'} · ระดับฐานจากผิวดิน D<sub>f</sub> = ${F.Df} cm ${o2?'≥':'<'} 100 cm ${o2?'✔':'✘'}`,ok:o1&&o2,cmp:1,r:o1&&o2?Math.max(tmin/t,100/F.Df):Infinity}]; }
/* ---------- ฐานเข็ม (Pile cap) ---------- */
function capGeo(F,n){ const PL=PILES[F.pile.k]||PILES.I22, w=PL.w, s=Math.max(3*w,+F.pile.s||0), ec=Math.max(w,w/2+15), xy=LAYOUT[n].map(p=>[p[0]*s,p[1]*s]);
  const xs=xy.map(p=>p[0]), ys=xy.map(p=>p[1]), Lx=Math.max(F.colH+30,Math.max(...xs)-Math.min(...xs)+2*ec), By=Math.max(F.colB+30,Math.max(...ys)-Math.min(...ys)+2*ec);
  return {PL,w,s,ec,xy,Lx,By}; }
function pileR(N,M,xy,dev){ const n=xy.length, sx=xy.reduce((a,p)=>a+p[0]*p[0],0), sy=xy.reduce((a,p)=>a+p[1]*p[1],0);
  return xy.map(p=>{ let r=N/n; if(sx>1e-9) r+=(M+(dev?N*dev:0))*p[0]/sx; else if(Math.abs(M)>Math.max(1,Math.abs(N))*1.0) r=Infinity; if(dev&&sy>1e-9) r+=N*dev*Math.abs(p[1])/sy; return r; }); }
function pileCap(F,g,cs,cc){
  const Pi=F.pile, n=Pi.n, G=capGeo(F,n), t=Pi.t, db=Pi.db, cov=Pi.cov, fc=F.fc, fy=F.fy, P=phiOf(F), c1=F.colH, c2=F.colB, steps=[], gs=F.gs/1000, Q=pileQa(F), Qa=Q.Qa, Qt=+Pi.Qt||0;
  const W=GC*G.Lx*G.By*t+gs*G.Lx*G.By*Math.max(0,F.Df-t), srv=cs.filter(x=>!x.ult), ult=cs.filter(x=>x.ult), useS=srv.length?srv:ult;
  let w0=null; useS.forEach(x=>{ const fac=srv.length?1:1/1.5, N=x.base.P*fac+W, M=Math.abs(x.base.M)*fac, R=pileR(N,M,G.xy,0), Rd=pileR(N,M,G.xy,7.5), mx=Math.max(...R), mxd=Math.max(...Rd), mn=Math.min(...R);
    if(!w0||mxd>w0.mxd) w0={x,N,M,R,Rd,mx,mxd,mn}; });
  const r1=w0.mx/Qa, r1d=w0.mxd/Qa, up=w0.mn<-1e-6, ru=up?(Qt>0?-w0.mn/Qt:Infinity):0;
  steps.push({t:'กำลังรับน้ำหนักเข็ม (น้ำหนักใช้งาน)',h:`${esc(G.PL.n)} · ${n} ต้น @ ${f1(G.s)} cm (≥ 3 × ${G.w} = ${3*G.w} cm ✔) · ${Q.law?`Q<sub>a</sub> ตามแรงฝืดกฎกระทรวง (ไม่มีผลเจาะดิน): ∫f<sub>s</sub>dz = ${f0(Q.fr)} kg/m (ยาว ${Q.L} m: 0–10 m 500 kg/m², 10–15 m 500 + 160y, > 15 m 1,300 kg/m²) × เส้นรอบรูป ${f2(Q.per/100)} m = `:'Q<sub>a</sub> (ป้อน/ผลทดสอบเข็ม) = '}<b>${f0(Qa)}</b> kg/ต้น<br>
    ฐาน ${f0(G.Lx)} × ${f0(G.By)} × ${t} cm + ดินถม W = ${f0(W)} kg · ${srv.length?esc(w0.x.c.name):'แรงประลัย ÷ 1.5'}: N = <b>${f0(w0.N)}</b> kg · M = ${f0(w0.M/100)} kg-m → R<sub>i</sub> = N/n ± Mx<sub>i</sub>/Σx² = ${w0.R.map(f0).join(', ')} kg → R<sub>max</sub> = <b>${f0(w0.mx)}</b> kg → อัตราส่วน <b>${isFinite(r1)?f3(r1):'∞'}</b>${isFinite(w0.mx)?'':' — เข็มต้นเดียวรับโมเมนต์ไม่ได้ (เพิ่มจำนวนเข็ม หรือทำคานยึดหัวเข็ม 2 ทิศ)'}`,ok:r1<=1+1e-9,r:r1});
  steps.push({t:'เผื่อเข็มเยื้องศูนย์ 75 mm (กฎกระทรวงฐานราก)',h:`เพิ่ม e = 7.5 cm ทั้ง 2 ทิศ → R<sub>max</sub> = <b>${isFinite(w0.mxd)?f0(w0.mxd):'∞ (ต้องมีคานยึดหัวเข็ม)'}</b> kg ≤ Q<sub>a</sub> = ${f0(Qa)} kg → อัตราส่วน <b>${isFinite(r1d)?f3(r1d):'∞'}</b>`,ok:r1d<=1+1e-9,r:r1d});
  steps.push({t:'แรงถอนในเข็ม',h:up?`R<sub>min</sub> = ${f0(w0.mn)} kg (ถอน) ${Qt>0?`≤ Q<sub>t</sub> = ${f0(Qt)} kg`:'— ยังไม่ได้ป้อนกำลังรับแรงถอน Q<sub>t</sub> → เพิ่มจำนวนเข็ม/น้ำหนักฐาน'}`:`R<sub>min</sub> = ${f0(w0.mn)} kg ≥ 0 — ไม่มีแรงถอน ✔`,ok:ru<=1+1e-9,r:ru});
  /* แรงประลัยในเข็ม */
  let gu=null; ult.forEach(x=>{ const Wu=W*dF(x.c), N=x.base.P+Wu, R=pileR(N,Math.abs(x.base.M),G.xy,0).map(v=>v-Wu/n); const mx=Math.max(...R.map(v=>isFinite(v)?v:1e12)); if(!gu||mx>gu.mx) gu={x,R,mx,Pu:x.base.P,Mu:Math.abs(x.base.M)}; });
  const d=t-cov-db-7.5, dp=G.w, frac=u=>Math.max(0,Math.min(1,(u+dp/2)/dp));   // ACI 13.4.2.5
  const side=(ax,face)=>{ let M=0,V=0; G.xy.forEach((p,i)=>{ const u=Math.abs(p[ax]); const R=gu.R[i]; if(u>face) M+=R*(u-face); V+=frac(u-(face+d))*R; }); return {M,V}; };
  const sx=side(0,c1/2), sy=side(1,c2/2), MuX=Math.max(0,sx.M), MuY=Math.max(0,sy.M);
  const AsX=Math.max(asReq(MuX,G.By,d,fc,fy,P.f),0.0018*G.By*t), AsY=Math.max(asReq(MuY,G.Lx,d-db,fc,fy,P.f),0.0018*G.Lx*t);
  const nX=Math.max(3,Math.ceil(AsX/barA(db))), nY=Math.max(3,Math.ceil(AsY/barA(db))), sX=(G.By-2*cov)/(nX-1), sY=(G.Lx-2*cov)/(nY-1), smax=Math.min(3*t,45), rf=isFinite(AsX)&&isFinite(AsY)&&sX<=smax+1e-9&&sY<=smax+1e-9;
  steps.push({t:'โมเมนต์ดัดที่หน้าเสา + เหล็กเสริม (ACI 13.2.7.1 · 13.4.2)',h:`${esc(gu.x.c.name)}: แรงประลัยสุทธิในเข็ม R<sub>u</sub> = ${gu.R.map(f0).join(', ')} kg · d = t − ${cov} − ${db} − 7.5 (หัวเข็มฝัง) = ${f1(d)} cm<br>
    ทิศ X: M<sub>u</sub> = ΣR<sub>u</sub>(x<sub>i</sub> − c<sub>1</sub>/2) = <b>${f0(MuX/100)}</b> kg-m → A<sub>s</sub> = ${f2(AsX)} cm² → <b>${nX}-${bn(db)} @ ${f1(sX)} cm</b> · ทิศ Y: M<sub>u</sub> = <b>${f0(MuY/100)}</b> kg-m → A<sub>s</sub> = ${f2(AsY)} cm² → <b>${nY}-${bn(db)} @ ${f1(sY)} cm</b> (A<sub>s,min</sub> = 0.0018bt)`,ok:rf,r:rf?Math.max(sX,sY)/smax:Infinity});
  const rw=Math.min(0.02,nX*barA(db)/(G.By*d)), Vu1=Math.max(sx.V,sy.V), bw=sx.V>=sy.V?G.By:G.Lx, Vc1=Math.min(0.66*Math.pow(rw,1/3),0.42)*KS*sq(fc)*bw*d, rv1=Vu1/(P.v*Vc1);
  steps.push({t:'แรงเฉือนทางเดียว (ACI 13.4.2.5 แรงเข็มคิดตามตำแหน่งเทียบหน้าตัดวิกฤต)',h:`V<sub>u</sub> = Σ(สัดส่วน × R<sub>u</sub>) = <b>${f0(Vu1)}</b> kg · φV<sub>c</sub> = ${P.v} × 0.66(ρ<sub>w</sub>)<sup>1/3</sup> × 3.193√${fc} × ${f0(bw)} × ${f1(d)} = <b>${f0(P.v*Vc1)}</b> kg → อัตราส่วน <b>${f3(rv1)}</b>`,ok:rv1<=1+1e-9,r:rv1});
  const b1=c1+d, b2=c2+d, bo=2*(b1+b2), inside=G.xy.reduce((a,p,i)=>a+(Math.abs(p[0])<b1/2&&Math.abs(p[1])<b2/2?gu.R[i]:0),0), Vu2=Math.max(0,gu.Pu-inside), beta=Math.max(c1,c2)/Math.min(c1,c2), ls=lamS(d);
  const vcM=Math.min(0.33,0.17*(1+2/beta),0.083*(2+40*d/bo))*ls, vc=vcM*KS*sq(fc), vu=Vu2/(bo*d), rv2=n>1?vu/(P.v*vc):0;
  steps.push({t:'แรงเฉือนทะลุรอบเสา (ACI 22.6.5)',h:n>1?`b<sub>o</sub> = ${f1(bo)} cm · V<sub>u</sub> = P<sub>u</sub> − R<sub>u</sub>ในเส้นรอบรูป = ${f0(gu.Pu)} − ${f0(inside)} = <b>${f0(Vu2)}</b> kg · v<sub>u</sub> = ${f2(vu)} ksc · φv<sub>c</sub> = ${P.v} × ${f3(vcM)} × 3.193√${fc} = <b>${f2(P.v*vc)}</b> ksc → อัตราส่วน <b>${f3(rv2)}</b>`:'เข็มต้นเดียวอยู่ใต้เสา — แรงถ่ายตรงลงเข็ม ไม่มีเฉือนทะลุรอบเสา',ok:rv2<=1+1e-9,r:rv2});
  const A1=c1*c2, phB=P.b*0.85*fc*A1*Math.min(2,sq(G.Lx*G.By/A1)), r3=Math.max(0,gu.Pu)/phB;
  steps.push({t:'แรงแบกทานใต้เสา (ACI 22.8.3)',h:`φB<sub>n</sub> = ${P.b} × 0.85 × ${fc} × ${f0(A1)} × ${f2(Math.min(2,sq(G.Lx*G.By/A1)))} = <b>${f0(phB)}</b> kg ≥ P<sub>u</sub> = ${f0(gu.Pu)} kg → <b>${f3(r3)}</b>`,ok:r3<=1+1e-9,r:r3});
  steps.push(...ldcStep(F,cc,t-cov-2*db-7.5));
  const tmin=Pi.qsrc==='law'?20:35; steps.push(...lawFoot(F,t,tmin,'ฐานเข็ม (เข็มรับแรงฝืด ≥ 20 cm · อื่น ๆ ≥ 35 cm)'));
  const ratio=gRatio(steps), ok=steps.every(x=>x.ok);
  return {ok,ratio:ok?Math.min(ratio,1):Math.max(ratio,1.001),steps,G,n,t,db,nX,nY,sX,sY,d,Qa,Rmax:w0.mx,W};
}
/* ---------- ออกแบบ / ตรวจ ---------- */
function prep(F,g,pcs){ const p=g.pts[0].p, pl=p.pl||{}; const need=g.face==='floor'?[(+pl.B||20)+10,(+pl.N||20)+10]:(g.face==='wall'?[(+pl.B||20)+10,20]:[20,20]);
  return need; }
function run(F,g,cfg,an){
  const sets=g.each?g.pts.map(q=>[q]):[g.pts]; let best=null;
  sets.forEach(pts=>{ const gg=Object.assign({},g,{pts}); const cs=caseSet(cfg,an,gg,F,[pts]); const cc=colCheck(F,gg,cs); const fd=F.type==='pile'?pileCap(F,gg,cs,cc):spread(F,gg,cs,cc);
    const r=Math.max(cc.ratio,fd.ratio); if(!best||r>best.r) best={r,cs,cc,fd,pts,node:pts.map(q=>q.node).join(',')}; });
  return best;
}
function sizes(F){ F.colB=+F.col.b; F.colH=+F.col.h; return F; }
function autoDesign(cfg,an,pcs,F0){
  const F=clone(F0||get()); const G=groups(cfg,an,pcs,F); if(!G.length) return F; const log=[];
  G.slice(0,1).forEach(g=>{ const need=prep(F,g,pcs); let done=false;
    for(let a=Math.max(20,Math.ceil(Math.max(...need)/5)*5);a<=120&&!done;a+=5){ F.col.b=Math.max(a,Math.ceil(need[0]/5)*5); F.col.h=Math.max(a,Math.ceil(need[1]/5)*5);
      for(const [nb,db] of [[4,1.2],[4,1.6],[6,1.6],[8,1.6],[8,2.0],[12,2.0],[12,2.5],[16,2.5]]){ F.col.nb=nb; F.col.db=db; F.col.dt=db>2.0?1.2:0.9; F.col.s=0; sizes(F);
        const Ag=F.col.b*F.col.h, rho=nb*barA(db)/Ag; if(rho<0.01-1e-9) continue; if(rho>0.08) break;
        F.ft={B:100,L:100,t:30,db:1.2,cov:7.5}; F.pile=Object.assign({},F.pile,{n:2,t:50,db:1.6});
        const b=run(F,g,cfg,an); if(b.cc.ok){ done=true; break; } } }
    log.push('เสา '+F.col.b+'×'+F.col.h+' cm · '+F.col.nb+'-'+bn(F.col.db));
    sizes(F);
    if(F.type==='spread'){ let ok=false; const c=Math.max(F.col.b,F.col.h);
      for(let B=Math.max(60,Math.ceil((c+40)/10)*10);B<=600&&!ok;B+=10){ for(const k of [1,1.25,1.5]){ const L=Math.ceil(B*k/10)*10; for(let t=Math.max(25,F.Df>=100?25:25);t<=Math.min(150,L);t+=5){ for(const db of [1.2,1.6,2.0,2.5]){ F.ft={B,L,t,db,cov:7.5};
          const b=run(F,g,cfg,an); if(b.fd.ok){ ok=true; break; } } if(ok) break; } if(ok) break; } }
      log.push('ฐานแผ่ '+F.ft.B+'×'+F.ft.L+'×'+F.ft.t+' cm · '+bn(F.ft.db)); }
    else { let ok=false;
      for(const n of [1,2,3,4,5,6]){ for(let t=(F.pile.qsrc==='law'?30:40);t<=150;t+=5){ for(const db of [1.6,2.0,2.5]){ F.pile.n=n; F.pile.t=t; F.pile.db=db; const b=run(F,g,cfg,an); if(b.fd.ok){ ok=true; break; } } if(ok) break; } if(ok) break; }
      log.push('ฐานเข็ม '+F.pile.n+' ต้น '+(PILES[F.pile.k]||{}).n+' · หนา '+F.pile.t+' cm'); } });
  F.log=log; return F;
}
function ready(F){ return F.col.b>0&&F.col.h>0&&F.col.nb>0&&F.col.db>0&&(F.type==='pile'?F.pile.n>0&&F.pile.t>0&&F.pile.db>0:F.ft.B>0&&F.ft.L>0&&F.ft.t>0&&F.ft.db>0); }
let LAST=null;
function compute(cfg,an,pcs){
  let F=get(); if(!F.on||!an||!pcs) { LAST=null; return null; } css();
  if(!ready(F)){ F=autoDesign(cfg,an,pcs,F); set(F); }
  sizes(F); const G=groups(cfg,an,pcs,F); if(!G.length){ LAST=null; return null; }
  const res=G.map(g=>Object.assign({g},run(F,g,cfg,an)));
  LAST={F,res,cfg}; return LAST;
}
function fnm(F){ return F.type==='pile'?`ฐานเข็ม ${F.pile.n} ต้น`:'ฐานแผ่'; }
function rows(R){ if(!R) return []; const F=R.F, out=[];
  R.res.forEach((x,i)=>{ const k=R.res.length>1?(i+1):'', nm=`C${k||1}`, cc=x.cc, fd=x.fd, gp=x.g.n>1?` (×${x.g.n})`:'';
    out.push([`เสา คสล. ${nm}${gp} — ${esc(x.g.name)} · P–M`,`${F.col.b}×${F.col.h} cm · ${F.col.nb}-${bn(F.col.db)} · ${bn(F.col.dt)}@${cc.s}`,'ACI 318-25 22.4 · '+esc(cc.gov?cc.gov.x.c.name:''),cc.pm||0]);
    out.push([`เสา คสล. ${nm} — เฉือน · เหล็กปลอก · ρ<sub>g</sub>`,`V<sub>u</sub> ${f0(cc.Vu)} kg`,'ACI 22.5 · 25.7.2 · 10.6.1',(cc.steps.every(s=>s.ok)?Math.min(1,cc.vr):Math.max(1.001,cc.vr))]);
    if(F.type==='pile') out.push([`${fnm(F)} F${k||1}${gp} — เข็ม · ดัด · เฉือน · ระยะฝัง`,`${f0(fd.G.Lx)}×${f0(fd.G.By)}×${fd.t} cm · ${esc((PILES[F.pile.k]||{}).n)}`,'กฎกระทรวงฐานราก 2566 · ACI 13.4',fd.ratio]);
    else out.push([`${fnm(F)} F${k||1}${gp} — ดินแบกทาน · ดัด · เฉือน · ระยะฝัง`,`${fd.B}×${fd.L}×${fd.t} cm · q<sub>max</sub> ${f2(fd.qmax*10)} t/m²`,'กฎกระทรวงฐานราก 2566 · ACI 13.2',fd.ratio]); });
  return out; }
function stepsHtml(st){ return st.map(s=>`<div class="sp-step ${s.ok?'':'bad'}"><div class="sp-st">${s.ok?'✔':'✘'} ${s.t}</div><div class="sp-sb">${s.h}</div></div>`).join(''); }
function detail(R){ if(!R) return ''; const F=R.F, P=phiOf(F);
  return `<details open><summary>ช. เสา คสล. + ${fnm(F)} (v2.11 · ACI 318-25 + กฎกระทรวง 2566) : ${R.res.every(x=>x.cc.ok&&x.fd.ok)?'<b class="ok">✔ ผ่าน</b>':'<b class="ng">✘ ไม่ผ่าน</b>'}</summary>
   <div class="sp-sb">ความสูงเสา H = ${F.H} cm (หลังฐานรากถึงจุดยึดบนสุด) · f'c = ${F.fc} ksc · f<sub>y</sub> = ${F.fy} ksc (เหล็กยืน) · f<sub>yt</sub> = ${F.fyt} ksc (ปลอก) · φ: ${esc(P.n)} (ดัด ${P.f} · เสาปลอกเดี่ยว ${P.c} · เฉือน ${P.v} · แบกทาน ${P.b}) · ดิน ${esc((SOIL.find(s=>s[0]===F.soil)||[])[1]||'')} q<sub>a</sub> = ${qaOf(F)} t/m² · γ<sub>ดิน</sub> = ${F.gs} t/m³ · D<sub>f</sub> = ${F.Df} cm<br>แรงที่กระทำต่อเสา = −R (Reaction ของ Support) · ผนัง: แผ่นยึดอยู่ที่ผิวเสา (x = h/2) · ท้องพื้น: ระยะเยื้อง e = ${F.e} cm · ชุดแรงประลัย/ใช้งานเดียวกับ Support</div>
   ${R.res.map((x,i)=>`<div class="sp-blk"><h4>${esc(x.g.name)}${x.g.n>1?` — ค่าวิกฤตที่จุด ${esc(x.node)}`:''}</h4>${foundSvgs(F,x,true)}<div class="sp-st">➜ เสา C${i+1} ${F.col.b}×${F.col.h} cm · ${F.col.nb}-${bn(F.col.db)} · ปลอก ${bn(F.col.dt)} @ ${x.cc.s} cm</div>${stepsHtml(x.cc.steps)}<div class="sp-st">➜ ${fnm(F)} F${i+1}</div>${stepsHtml(x.fd.steps)}</div>`).join('')}</details>`; }
/* ---------- รูป SVG (2D หน้าตัดเสา · P–M · แปลน/รูปตัดฐาน · 3D หมุนได้) ---------- */
function colSvg(F,k){ k=k||4; const b=F.col.b,h=F.col.h,L=layers({b,h,nb:F.col.nb,db:F.col.db,dt:F.col.dt,cov:F.col.cov}), W=b*k+60, H=h*k+50, x0=30, y0=20, c=F.col.cov*k;
  let g=`<rect x="${x0}" y="${y0}" width="${b*k}" height="${h*k}" class="fd-conc"/><rect x="${x0+c}" y="${y0+c}" width="${b*k-2*c}" height="${h*k-2*c}" rx="${2*k}" class="fd-tie"/>`;
  L.forEach(l=>{ const xs=l.n===2?[F.col.cov+F.col.dt+F.col.db/2,b-(F.col.cov+F.col.dt+F.col.db/2)]:Array.from({length:l.n},(_,i)=>(F.col.cov+F.col.dt+F.col.db/2)+i*(b-2*(F.col.cov+F.col.dt+F.col.db/2))/(l.n-1));
    xs.forEach(x=>{ g+=`<circle cx="${x0+x*k}" cy="${y0+l.d*k}" r="${Math.max(2.5,F.col.db/2*k)}" class="fd-bar"/>`; }); });
  g+=`<text x="${x0+b*k/2}" y="${y0+h*k+18}" text-anchor="middle" class="fd-t">b = ${b} cm</text><text x="${x0-8}" y="${y0+h*k/2}" text-anchor="middle" class="fd-t" transform="rotate(-90 ${x0-8} ${y0+h*k/2})">h = ${h} cm</text>`;
  return `<svg class="fd-svg" viewBox="0 0 ${W} ${H+10}" width="${W}" height="${H+10}"><title>หน้าตัดเสา</title>${g}<text x="${W/2}" y="12" text-anchor="middle" class="fd-th">${F.col.nb}-${bn(F.col.db)} · ${bn(F.col.dt)}</text></svg>`; }
function pmSvg(F,x){ const cv=x.cc.cv, W=300, H=230, m=36, pts=cv.pts, Mx=Math.max(...pts.map(p=>p.pM),Math.abs(x.cc.gov?x.cc.gov.Mu:0))*1.1||1, Pmin=Math.min(...pts.map(p=>p.pP)), Pmx=Math.max(cv.cap,x.cc.gov?x.cc.gov.Pu:0)*1.1;
  const X=v=>m+v/Mx*(W-m-10), Y=v=>H-m-(v-Pmin)/(Pmx-Pmin)*(H-m-14);
  const path=pts.map((p,i)=>(i?'L':'M')+X(p.pM).toFixed(1)+' '+Y(p.pP).toFixed(1)).join(' ');
  let dots=''; x.cs.filter(c=>c.ult).forEach(c=>c.secs.forEach(s=>{ dots+=`<circle cx="${X(Math.abs(s.M)).toFixed(1)}" cy="${Y(s.P).toFixed(1)}" r="3" class="fd-pt"/>`; }));
  const gv=x.cc.gov; if(gv) dots+=`<circle cx="${X(gv.Mu).toFixed(1)}" cy="${Y(gv.Pu).toFixed(1)}" r="4.5" class="fd-gov"/>`;
  return `<svg class="fd-svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}"><title>แผนภาพ P–M</title><line x1="${m}" y1="${Y(0)}" x2="${W-6}" y2="${Y(0)}" class="fd-ax"/><line x1="${m}" y1="10" x2="${m}" y2="${H-m+4}" class="fd-ax"/>
   <path d="${path}" class="fd-pm"/>${dots}<text x="${W-8}" y="${Y(0)-4}" text-anchor="end" class="fd-t">φM<tspan baseline-shift="sub" font-size="8">n</tspan> (kg-m) ≤ ${f0(Mx/100)}</text><text x="${m+4}" y="18" class="fd-t">φP<tspan baseline-shift="sub" font-size="8">n</tspan> (kg) ≤ ${f0(cv.cap)}</text>
   <text x="${W/2}" y="${H-6}" text-anchor="middle" class="fd-t">● แรงทุกชุด · ◉ วิกฤต อัตราส่วน ${f3(x.cc.pm)}</text></svg>`; }
function footSvg(F,x,k){ const pile=F.type==='pile', fd=x.fd, Lx=pile?fd.G.Lx:fd.L, By=pile?fd.G.By:fd.B, t=fd.t; k=k||Math.min(2.2,260/Math.max(Lx,By));
  const W=Lx*k+70, Hp=By*k+40, x0=35, y0=22; let g=`<rect x="${x0}" y="${y0}" width="${Lx*k}" height="${By*k}" class="fd-conc"/>`;
  g+=`<rect x="${x0+(Lx-F.col.h)/2*k}" y="${y0+(By-F.col.b)/2*k}" width="${F.col.h*k}" height="${F.col.b*k}" class="fd-col"/>`;
  if(pile) fd.G.xy.forEach((p,i)=>{ const cx=x0+(Lx/2+p[0])*k, cy=y0+(By/2-p[1])*k, w=fd.G.w*k; g+=(fd.G.PL.round?`<circle cx="${cx}" cy="${cy}" r="${w/2}" class="fd-pile"/>`:`<rect x="${cx-w/2}" y="${cy-w/2}" width="${w}" height="${w}" class="fd-pile"/>`)+`<text x="${cx}" y="${cy+3}" text-anchor="middle" class="fd-t">${i+1}</text>`; });
  g+=`<text x="${x0+Lx*k/2}" y="${y0+By*k+16}" text-anchor="middle" class="fd-t">${f0(Lx)} cm (ทิศโมเมนต์)</text><text x="${x0+Lx*k+12}" y="${y0+By*k/2}" class="fd-t" transform="rotate(90 ${x0+Lx*k+12} ${y0+By*k/2})" text-anchor="middle">${f0(By)} cm</text>`;
  const plan=`<svg class="fd-svg" viewBox="0 0 ${W} ${Hp}" width="${W}" height="${Hp}"><title>แปลนฐานราก</title><text x="${W/2}" y="13" text-anchor="middle" class="fd-th">แปลน ${pile?`ฐานเข็ม ${fd.n} ต้น`:'ฐานแผ่'}</text>${g}</svg>`;
  const Hs=(t+F.col.b*0+60)*k+60, sy0=30, ytop=sy0+50*k; let s=`<rect x="${x0}" y="${ytop}" width="${Lx*k}" height="${t*k}" class="fd-conc"/><rect x="${x0+(Lx-F.col.h)/2*k}" y="${sy0}" width="${F.col.h*k}" height="${50*k}" class="fd-col"/>`;
  s+=`<line x1="${x0+F.ft.cov*k}" y1="${ytop+(t-(pile?F.pile.cov+7.5:F.ft.cov))*k}" x2="${x0+(Lx-(pile?F.pile.cov:F.ft.cov))*k}" y2="${ytop+(t-(pile?F.pile.cov+7.5:F.ft.cov))*k}" class="fd-rb"/>`;
  if(pile) fd.G.xy.filter((p,i,a)=>a.findIndex(q=>Math.abs(q[0]-p[0])<1e-6)===i).forEach(p=>{ const cx=x0+(Lx/2+p[0])*k, w=fd.G.w*k; s+=`<rect x="${cx-w/2}" y="${ytop+(t-7.5)*k}" width="${w}" height="${45*k}" class="fd-pile"/>`; });
  s+=`<line x1="${x0-10}" y1="${sy0+20*k}" x2="${x0+Lx*k+10}" y2="${sy0+20*k}" class="fd-gl"/><text x="${x0}" y="${sy0+20*k-4}" class="fd-t">▽ ผิวดิน (D<tspan baseline-shift="sub" font-size="8">f</tspan> = ${F.Df} cm)</text><text x="${x0+Lx*k+4}" y="${ytop+t*k/2+4}" class="fd-t">t = ${t}</text>`;
  const sec=`<svg class="fd-svg" viewBox="0 0 ${W} ${Hs}" width="${W}" height="${Hs}"><title>รูปตัดฐานราก</title><text x="${W/2}" y="13" text-anchor="middle" class="fd-th">รูปตัด ${pile?`${fd.nX}-${bn(fd.db)} × ${fd.nY}-${bn(fd.db)}`:`${fd.nL}-${bn(fd.db)} × ${fd.nB}-${bn(fd.db)}`}</text>${s}</svg>`;
  return {plan,sec}; }
function iso(F,x,rot){ const pile=F.type==='pile', fd=x.fd, Lx=pile?fd.G.Lx:fd.L, By=pile?fd.G.By:fd.B, t=fd.t, H=F.H, a=(rot==null?35:rot)*Math.PI/180, ca=Math.cos(a), sa=Math.sin(a), sc=150/Math.max(H+t+60,Lx,By);
  const P=(x,y,z)=>[(x*ca-y*sa)*sc,(-(x*sa+y*ca)*0.5-z)*sc], depth=(x,y,z)=>x*sa+y*ca-z*0.01, boxes=[];
  const box=(x0,x1,y0,y1,z0,z1,cl)=>boxes.push({x0,x1,y0,y1,z0,z1,cl});
  box(-Lx/2,Lx/2,-By/2,By/2,-t,0,'fd-c3'); box(-F.col.h/2,F.col.h/2,-F.col.b/2,F.col.b/2,0,H,'fd-col3');
  if(pile) fd.G.xy.forEach(p=>box(p[0]-fd.G.w/2,p[0]+fd.G.w/2,p[1]-fd.G.w/2,p[1]+fd.G.w/2,-t-60,-t,'fd-p3'));
  let faces=[]; boxes.forEach(b=>{ const v=[[b.x0,b.y0],[b.x1,b.y0],[b.x1,b.y1],[b.x0,b.y1]];
    faces.push({d:depth((b.x0+b.x1)/2,(b.y0+b.y1)/2,b.z1)-1e3,p:v.map(q=>P(q[0],q[1],b.z1)),cl:b.cl+' top'});
    for(let i=0;i<4;i++){ const A=v[i],B=v[(i+1)%4], nx=(B[1]-A[1]), ny=-(B[0]-A[0]); if(nx*(-sa)+ny*(-ca)<0) continue; faces.push({d:depth((A[0]+B[0])/2,(A[1]+B[1])/2,(b.z0+b.z1)/2),p:[P(A[0],A[1],b.z0),P(B[0],B[1],b.z0),P(B[0],B[1],b.z1),P(A[0],A[1],b.z1)],cl:b.cl+(i%2?' s1':' s2')}); } });
  faces.sort((u,v)=>v.d-u.d); const all=faces.flatMap(f=>f.p), xs=all.map(p=>p[0]), ys=all.map(p=>p[1]), mnx=Math.min(...xs)-10, mny=Math.min(...ys)-10, W=Math.max(...xs)-mnx+10, Hh=Math.max(...ys)-mny+10;
  return `<svg class="fd-svg fd-3d" viewBox="${mnx.toFixed(1)} ${mny.toFixed(1)} ${W.toFixed(1)} ${Hh.toFixed(1)}" width="${Math.round(W*1.4)}" height="${Math.round(Hh*1.4)}"><title>ภาพ 3D เสา + ฐานราก</title>${faces.map(f=>`<polygon points="${f.p.map(q=>q[0].toFixed(1)+','+q[1].toFixed(1)).join(' ')}" class="${f.cl}"/>`).join('')}</svg>`; }
function foundSvgs(F,x,small){ const fs=footSvg(F,x); return `<div class="fd-figs">${colSvg(F,small?3:4)}${pmSvg(F,x)}${fs.plan}${fs.sec}${iso(F,x,35)}</div>`; }
/* ---------- BOQ ---------- */
function boq(R){ if(!R) return []; const F=R.F, out=[]; const st=d=>barA(d)*0.785;   // kg/m = A(cm²)×0.785
  R.res.forEach((x,i)=>{ const n=x.g.n, c=F.col, H=F.H/100, fd=x.fd, pile=F.type==='pile', Lx=(pile?fd.G.Lx:fd.L)/100, By=(pile?fd.G.By:fd.B)/100, t=fd.t/100, Df=F.Df/100, k=i+1;
    const Vc=c.b*c.h/1e4*(H+Df-t), Vf=Lx*By*t, ldc=0.5, lb=c.nb*(H+Df-t+ldc+0.3)*st(c.db), per=2*(c.b+c.h-8*c.cov/2)/100+0.2, nt=Math.ceil((H+Df-t)*100/x.cc.s)+1, tb=nt*per*st(c.dt);
    const fb=pile?(fd.nX*(By*0+Lx)+fd.nY*By)*st(fd.db)+(fd.nX*0.6+fd.nY*0.6)*st(fd.db):(fd.nL*Lx+fd.nB*By+(fd.nL+fd.nB)*0.3)*st(fd.db);
    out.push({mark:'C'+k,key:'conc',desc:`คอนกรีตเสา ${c.b}×${c.h} cm ยาว ${f2(H+Df-t)} m (f'c ${F.fc} ksc) × ${n} ต้น`,qty:Vc*n,unit:'m³',price:2600});
    out.push({mark:'F'+k,key:'conc',desc:`คอนกรีต${fnm(F)} ${f0(Lx*100)}×${f0(By*100)}×${f0(t*100)} cm (f'c ${F.fc} ksc) × ${n}`,qty:Vf*n,unit:'m³',price:2600});
    out.push({mark:'C'+k,key:'rebar',desc:`เหล็กเสริมเสา ${c.nb}-${bn(c.db)} + ปลอก ${bn(c.dt)} @ ${x.cc.s} cm`,qty:(lb+tb)*n*1.05,unit:'kg',price:28});
    out.push({mark:'F'+k,key:'rebar',desc:`เหล็กเสริม${fnm(F)} ${bn(fd.db)} 2 ทิศ`,qty:fb*n*1.05,unit:'kg',price:28});
    out.push({mark:'C'+k,key:'form',desc:'ไม้แบบเสา + ข้างฐานราก',qty:(2*(c.b+c.h)/100*(H+Df-t)+2*(Lx+By)*t)*n,unit:'m²',price:350});
    out.push({mark:'F'+k,key:'exc',desc:`ขุดดิน + ถมกลับ (ลึก ${f2(Df)} m เผื่อข้างละ 0.3 m)`,qty:(Lx+0.6)*(By+0.6)*Df*n,unit:'m³',price:180});
    out.push({mark:'F'+k,key:'lean',desc:'คอนกรีตหยาบรองพื้นหนา 5 cm + ทรายอัดแน่น 5 cm',qty:Lx*By*0.05*n,unit:'m³',price:1900});
    if(pile){ const PL=fd.G.PL; out.push({mark:'P'+k,key:'pile:'+F.pile.k,desc:`${PL.n} ยาว ${F.pile.Lp} m (Q<sub>a</sub> ${f0(fd.Qa)} kg/ต้น) รวมตอก/ตัดหัวเข็ม`,qty:fd.n*n,unit:'ต้น',price:PL.w>=30?9000:PL.w>=26?6500:PL.w>=22?4800:3600}); } });
  return out; }
/* ---------- ส่งกลับ Model: จุดยึดเป็นเสาคอนกรีต b×h ---------- */
function applyMounts(F){ const U=window.SupportUI; if(!U||!U._st||!U._st.last) return; const L=U._st.last, arr=(U.mountsOf?U.mountsOf():[]).slice();
  (L.pcs||[]).forEach((p,i)=>{ if(p.sb||p.face==='ceil') return; i=p.idx!=null?p.idx:i; arr[i]=Object.assign({},arr[i]||{},{type:'rcCol',b:F.col.b,h:F.col.h,pos:p.face==='wall'?'side':'top'}); });
  if(U.setMounts) U.setMounts(U._st.tpl,arr); }
/* ---------- Wizard 3 ขั้น ---------- */
const W={step:1,F:null,rot:35};
function css(){ if($('fdCss')) return; const s=document.createElement('style'); s.id='fdCss'; s.textContent=`
.fd-pop{position:fixed;inset:0;z-index:9000;background:rgba(15,30,25,.45);display:none;align-items:flex-start;justify-content:center;overflow:auto;padding:24px 8px}
.fd-pop.open{display:flex}.fd-box{background:var(--card,#fff);color:inherit;border-radius:14px;max-width:1080px;width:100%;box-shadow:0 12px 40px rgba(0,0,0,.25);padding:16px 18px}
.fd-hd{display:flex;gap:10px;align-items:center;justify-content:space-between}.fd-hd h2{margin:0;font-size:1.15rem}
.fd-steps{display:flex;gap:6px;margin:10px 0}.fd-steps button{flex:1;border:1px solid #9bc4b4;background:#eef7f3;border-radius:10px;padding:7px;cursor:pointer;font:inherit}.fd-steps button.on{background:#167a5a;color:#fff;border-color:#167a5a}
.fd-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(170px,1fr));gap:8px 12px}.fd-grid label{display:flex;flex-direction:column;font-size:.85rem;gap:2px}.fd-grid input,.fd-grid select{font:inherit;padding:4px 6px}
.fd-figs{display:flex;flex-wrap:wrap;gap:10px;align-items:flex-start;margin:8px 0}.fd-svg{background:#fbfdfc;border:1px solid #d5e5de;border-radius:8px;max-width:100%;height:auto}
.fd-conc,.fd-c3{fill:#d9dcd6;stroke:#555;stroke-width:1}.fd-col,.fd-col3{fill:#b9c3c9;stroke:#333;stroke-width:1}.fd-tie{fill:none;stroke:#c0392b;stroke-width:1.4}.fd-bar{fill:#c0392b}.fd-pile,.fd-p3{fill:#e8e0c8;stroke:#776;stroke-width:1}
.fd-c3.top{fill:#e6e8e2}.fd-c3.s1{fill:#c9ccc5}.fd-c3.s2{fill:#b5b9b1}.fd-col3.top{fill:#d3dbe0}.fd-col3.s1{fill:#a9b4bb}.fd-col3.s2{fill:#909ca4}.fd-p3.s1{fill:#d6ceb5}.fd-p3.s2{fill:#c2b99f}
.fd-t{font-size:10px;fill:#333}.fd-th{font-size:11px;font-weight:700;fill:#145}.fd-ax{stroke:#888;stroke-width:1}.fd-pm{fill:rgba(22,122,90,.12);stroke:#167a5a;stroke-width:1.6}.fd-pt{fill:#2c6fbb}.fd-gov{fill:none;stroke:#c0392b;stroke-width:2}
.fd-rb{stroke:#c0392b;stroke-width:2}.fd-gl{stroke:#7a5b2e;stroke-dasharray:6 3}.fd-res{margin-top:6px}.fd-foot{display:flex;gap:8px;justify-content:flex-end;margin-top:12px;flex-wrap:wrap}
.fd-badge{display:inline-block;padding:2px 8px;border-radius:999px;font-size:.8rem}.fd-badge.ok{background:#dff3e8;color:#11663f}.fd-badge.ng{background:#fde3df;color:#a32a1a}
.dc-sheet .fd-svg,.fd-svg{max-width:100%}
.fd-btn{border:1px solid #167a5a;background:#fff;color:#167a5a;border-radius:10px;padding:6px 12px;cursor:pointer;font:inherit}.fd-btn.pri{background:#167a5a;color:#fff}`; document.head.appendChild(s); }
const opt=(arr,v)=>arr.map(o=>`<option value="${esc(o[0])}"${String(o[0])===String(v)?' selected':''}>${esc(o[1])}</option>`).join('');
function cur(){ const U=window.SupportUI; if(!U||!U._st) return null; if(!U._st.last) try{ U.compute(); }catch(e){} return U._st.last; }
function wizRes(){ const L=cur(); if(!L) return null; const F=sizes(clone(W.F)); if(!ready(F)) return null; const G=groups(L.cfg,L.an,L.pcs,F); if(!G.length) return null; return {F,res:G.map(g=>Object.assign({g},run(F,g,L.cfg,L.an)))}; }
function inp(id,lab,v,step,extra){ return `<label>${lab}<input type="number" data-fd="${id}" value="${v}" step="${step||1}" ${extra||''}></label>`; }
function sel(id,lab,arr,v){ return `<label>${lab}<select data-fd="${id}">${opt(arr,v)}</select></label>`; }
function draw(){ const box=$('fdBody'); if(!box) return; const F=W.F, L=cur(); let h='';
  document.querySelectorAll('#fdPop .fd-steps button').forEach(b=>b.classList.toggle('on',+b.dataset.st===W.step));
  if(W.step===1){ h=`<p class="hint">ขั้นที่ 1/3 — เงื่อนไขรองรับ วัสดุ และเกณฑ์ (ใช้ได้กับ Support ทุกกลุ่ม: ผนัง · บนพื้น · แขวนใต้พื้น)</p><div class="fd-grid">
    <label><span><input type="checkbox" data-fd="on" ${F.on?'checked':''}> รองรับด้วยเสา คสล. + ฐานราก</span></label>
    ${sel('type','ชนิดฐานราก',[['spread','ฐานแผ่ (Spread footing)'],['pile','ฐานเข็ม (Pile cap)']],F.type)}
    ${inp('H','ความสูงเสา H (หลังฐาน → จุดยึดบนสุด) cm',F.H,10)}${inp('Df','ระดับใต้ฐานจากผิวดิน D<sub>f</sub> cm',F.Df,10)}
    ${sel('phi','ค่า φ / เกณฑ์',Object.keys(PHI).map(k=>[k,PHI[k].n]),F.phi)}${inp('fc',"f'c คอนกรีต (ksc)",F.fc,10)}${inp('fy','f<sub>y</sub> เหล็กยืน (ksc) SD40 = 4000',F.fy,100)}${inp('fyt','f<sub>yt</sub> เหล็กปลอก (ksc) SR24 = 2400',F.fyt,100)}
    ${inp('e','ระยะเยื้องจุดแขวน e (แบบแขวนใต้พื้น) cm',F.e,1)}${sel('soil','ชนิดดิน (หน่วยแรงแบกทานตามกฎกระทรวง)',SOIL.map(s=>[s[0],s[1]+(s[2]?` — ${s[2]} t/m²`:'')]),F.soil)}
    ${F.soil==='user'?inp('qa','q<sub>a</sub> จากผลเจาะดิน (t/m²)',F.qa,0.5):''}${inp('gs','γ ดินถม (t/m³)',F.gs,0.1)}</div>
    <p class="hint">ค่า φ ตามกฎกระทรวง 2566 ใช้กับชุดแรง 1.4D+1.7L (ข้อ 7) · ACI 318-25 ใช้ φ ตามตาราง 21.2 · หน่วยแรงแบกทานดินเมื่อไม่มีผลเจาะสำรวจตามกฎกระทรวงฐานราก</p>`; }
  else { const R=wizRes(); const x=R&&R.res[0];
    if(W.step===2) h=`<p class="hint">ขั้นที่ 2/3 — เสา คสล. (ป้อนเอง หรือกด ⚙️ ออกแบบอัตโนมัติ) · รูปหน้าตัด + แผนภาพ P–M พร้อมจุดแรงทุกชุด</p><div class="fd-grid">
      ${inp('col.b','b (cm)',F.col.b,5)}${inp('col.h','h (cm) — ทิศโมเมนต์',F.col.h,5)}${sel('col.nb','จำนวนเหล็กยืน',Object.keys(NB).map(k=>[k,k+' เส้น']),F.col.nb)}${sel('col.db','ขนาดเหล็กยืน',BARS.filter(d=>d>=1.2).map(d=>[d,bn(d)]),F.col.db)}
      ${sel('col.dt','เหล็กปลอก',[[0.6,'RB6'],[0.9,'RB9'],[1.2,'DB12']],F.col.dt)}${inp('col.s','ระยะปลอก s (0 = อัตโนมัติ) cm',F.col.s,2.5)}${inp('col.cov','ระยะหุ้ม (cm)',F.col.cov,0.5)}</div>
      ${x?`<div class="fd-figs">${colSvg(R.F,4)}${pmSvg(R.F,x)}</div><div class="fd-res">${R.res.map(y=>`<b>${esc(y.g.name)}</b> <span class="fd-badge ${y.cc.ok?'ok':'ng'}">${y.cc.ok?'✔ ผ่าน':'✘ ไม่ผ่าน'} ${f3(y.cc.ratio)}</span>${stepsHtml(y.cc.steps)}`).join('')}</div>`:'<p class="hint">ป้อนขนาดเสาให้ครบ หรือกด ⚙️ ออกแบบอัตโนมัติ</p>'}`;
    else { const pile=F.type==='pile', fs=x?footSvg(R.F,x):null;
      h=`<p class="hint">ขั้นที่ 3/3 — ${pile?'ฐานเข็ม (Pile cap)':'ฐานแผ่ (Spread footing)'} · แปลน / รูปตัด / ภาพ 3D (ลากแถบเพื่อหมุน)</p><div class="fd-grid">
      ${pile?`${sel('pile.k','ชนิดเข็ม',Object.keys(PILES).map(k=>[k,PILES[k].n]),F.pile.k)}${sel('pile.qsrc','ที่มา Q<sub>a</sub>',[['user','ป้อนเอง / ผลทดสอบ'],['law','แรงฝืดตามกฎกระทรวง (ดินเหนียว)']],F.pile.qsrc)}
        ${F.pile.qsrc==='law'?inp('pile.Lp','ความยาวเข็ม (m)',F.pile.Lp,1):inp('pile.Qa','Q<sub>a</sub> ต่อต้น (kg) 0 = ค่าแนะนำ',F.pile.Qa,500)}${inp('pile.Qt','Q<sub>t</sub> รับแรงถอน (kg)',F.pile.Qt,100)}
        ${sel('pile.n','จำนวนเข็ม',[1,2,3,4,5,6].map(n=>[n,n+' ต้น']),F.pile.n)}${inp('pile.s','ระยะเข็ม s (0 = 3×ขนาด) cm',F.pile.s,5)}${inp('pile.t','ความหนาฐาน t (cm)',F.pile.t,5)}${sel('pile.db','เหล็กเสริมฐาน',BARS.filter(d=>d>=1.2).map(d=>[d,bn(d)]),F.pile.db)}`
       :`${inp('ft.B','B (cm) ตั้งฉากทิศโมเมนต์',F.ft.B,10)}${inp('ft.L','L (cm) ทิศโมเมนต์',F.ft.L,10)}${inp('ft.t','ความหนา t (cm)',F.ft.t,5)}${sel('ft.db','เหล็กเสริมฐาน',BARS.filter(d=>d>=1.2).map(d=>[d,bn(d)]),F.ft.db)}`}</div>
      ${x?`<div class="fd-figs">${fs.plan}${fs.sec}<div>${iso(R.F,x,W.rot)}<br><label class="hint">หมุนภาพ 3D <input type="range" min="0" max="360" value="${W.rot}" data-fdrot="1"></label></div></div>
      <div class="fd-res">${R.res.map(y=>`<b>${esc(y.g.name)}</b> <span class="fd-badge ${y.fd.ok?'ok':'ng'}">${y.fd.ok?'✔ ผ่าน':'✘ ไม่ผ่าน'} ${f3(y.fd.ratio)}</span>${stepsHtml(y.fd.steps)}`).join('')}</div>`:'<p class="hint">ป้อนขนาดให้ครบ หรือกด ⚙️ ออกแบบอัตโนมัติ</p>'}`; } }
  box.innerHTML=h;
}
function setPath(o,p,v){ const a=p.split('.'); let t=o; while(a.length>1) t=t[a.shift()]; t[a[0]]=v; }
function open(st){ css(); const L=cur(); if(!L){ return; } W.F=get(); if(!W.F.on) W.F.on=true; if(!ready(W.F)){ W.F=autoDesign(L.cfg,L.an,L.pcs,W.F); W.F.on=true; } W.step=st||1;
  let p=$('fdPop'); if(!p){ p=document.createElement('div'); p.id='fdPop'; p.className='fd-pop'; p.setAttribute('role','dialog'); p.setAttribute('aria-modal','true'); p.setAttribute('aria-label','เสา คสล. + ฐานราก');
    p.innerHTML=`<div class="fd-box"><div class="fd-hd"><h2>🏛️ รองรับด้วยเสา คสล. + ฐานราก (v2.11)</h2><button type="button" class="fd-btn" data-fda="close">✕</button></div>
     <div class="fd-steps"><button type="button" data-st="1">① เงื่อนไข · วัสดุ · เกณฑ์</button><button type="button" data-st="2">② เสา คสล.</button><button type="button" data-st="3">③ ฐานราก</button></div>
     <div id="fdBody"></div><div class="fd-foot"><button type="button" class="fd-btn" data-fda="auto">⚙️ ออกแบบอัตโนมัติ</button><button type="button" class="fd-btn" data-fda="prev">◀ ย้อน</button><button type="button" class="fd-btn" data-fda="next">ถัดไป ▶</button><button type="button" class="fd-btn pri" data-fda="ok">✔ บันทึกและส่งกลับ Model</button></div></div>`;
    document.body.appendChild(p);
    p.addEventListener('click',e=>{ const s=e.target.closest('[data-st]'); if(s){ W.step=+s.dataset.st; draw(); return; } const a=e.target.closest('[data-fda]'); if(!a) return; const k=a.dataset.fda;
      if(k==='close') close(); else if(k==='prev'){ W.step=Math.max(1,W.step-1); draw(); } else if(k==='next'){ W.step=Math.min(3,W.step+1); draw(); }
      else if(k==='auto'){ const L2=cur(); if(L2){ const on=W.F.on; W.F=autoDesign(L2.cfg,L2.an,L2.pcs,Object.assign(W.F,{col:Object.assign(W.F.col,{b:0,h:0,nb:0,db:0,s:0}),ft:Object.assign(W.F.ft,{B:0}),pile:Object.assign(W.F.pile,{n:0})})); W.F.on=on; draw(); } }
      else if(k==='ok') apply(); });
    p.addEventListener('change',e=>{ const i=e.target.closest('[data-fd]'); if(!i) return; const k=i.dataset.fd; let v=i.type==='checkbox'?i.checked:(i.tagName==='SELECT'&&!/^[\d.]+$/.test(i.value)?i.value:(isFinite(+i.value)&&i.value!==''?+i.value:i.value)); setPath(W.F,k,v); draw(); });
    p.addEventListener('input',e=>{ const r=e.target.closest('[data-fdrot]'); if(!r) return; W.rot=+r.value; const s=p.querySelector('.fd-3d'); const R=wizRes(); if(s&&R&&R.res[0]){ const d=document.createElement('div'); d.innerHTML=iso(R.F,R.res[0],W.rot); s.replaceWith(d.firstChild); } });
    p.addEventListener('keydown',e=>{ if(e.key==='Escape') close(); }); }
  p.classList.add('open'); draw(); }
function close(){ const p=$('fdPop'); if(p) p.classList.remove('open'); }
function apply(){ const F=W.F; delete F.colB; delete F.colH; delete F.log; set(F); if(F.on) applyMounts(F); close(); const U=window.SupportUI; if(U&&U.compute) U.compute(); }
function off(){ const F=get(); F.on=false; set(F); const U=window.SupportUI; if(U&&U.compute) U.compute(); }
function mountBtn(){ const bar=$('spMdlBar'); if(!bar||$('fdBtn')) return; const b=document.createElement('button'); b.type='button'; b.id='fdBtn'; b.className='ss-btn fd-open';
  b.setAttribute('data-tip','เสา คสล. + ฐานราก|ตั้งค่า 3 ขั้น: เงื่อนไข → เสา คสล. (P–M) → ฐานแผ่ / ฐานเข็ม · ออกแบบอัตโนมัติและแก้ได้ · ส่งกลับ Model ให้รายการคำนวณ แบบ และ BOQ');
  b.innerHTML='<span class="ss-bi">🏛️</span><span><b>เสา คสล. + ฐานราก</b><small>ACI 318-25 · กฎกระทรวง 2566</small></span>'; b.addEventListener('click',()=>open(1));
  const s=$('ssBtn'); bar.insertBefore(b,s?s.nextSibling:bar.firstChild); }
window.SupportFound={get,set,compute,rows,detail,boq,autoDesign,open,close,apply,off,mountBtn,last:()=>LAST,PHI,SOIL,PILES,pmCurve,pmRatio,colCheck,spread,pileCap,groups,caseSet,foundSvgs,colSvg,pmSvg,footSvg,iso,qaOf,pileQa,DEF,_W:W,css};
})();
