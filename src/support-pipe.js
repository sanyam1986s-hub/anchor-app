/* ==========================================================================
   SUPPORT PIPE v1.0 (v2.10.0) — อุปกรณ์รับท่อ · วัสดุที่เลือกได้ · Spring hanger · NFPA 13 Trapeze/Sway · Pipe rack นอกระนาบ
   ส่วนคำนวณล้วน (ไม่มี DOM) → ใช้ร่วมกับ support-ui.js (UI) และ doc-center.js (รายงาน/BOQ)
   หน่วย: kg, cm, ksc · ขนาดเกลียว/U-bolt เป็น มม.
   อ้างอิง (ค่าเริ่มต้นทั้งหมดแก้ได้ — ตรวจเทียบฉบับมาตรฐานที่ใช้จริง):
   - AISC 360-22 J3.6/J3.7 (เกลียว/Bolt), J2.4 (รอยเชื่อม), F11 (แผ่นดัด), H1 (แรงรวม)
   - NFPA 13 §17.1 ชิ้นส่วนแขวน ≥ 5W + 250 lb · Trapeze S ต้องการ (15 ksi, W + 250 lb กลางช่วง) · §18.5 Sway brace Fpw = Cp·Wp, Wp = 1.15W
   - MSS SP-58 ชนิดอุปกรณ์ / Spring: variability ≤ 25 %
   - สัมประสิทธิ์แรงเสียดทาน: CS–CS 0.3, CS–PTFE 0.2, SS–PTFE 0.1, PTFE–PTFE 0.1–0.15, Roller 0.05, Graphite 0.1, CS–คอนกรีต 0.6
   ========================================================================== */
(function(){
'use strict';
const SE=()=>window.SupportEngine;
const BT=t=>{ const e=SE(); return e&&e.baseTpl?e.baseTpl(t):t; };
const f0=v=>(+v).toFixed(0), f1=v=>(+v).toFixed(1), f2=v=>(+v).toFixed(2), f3=v=>(+v).toFixed(3);
const KSI=70.307, LB=0.45359;

/* ---------------- ตารางวัสดุ (เลือกได้ทุกตัว) ---------------- */
const ROD_GRADES={
  'ASTM A36 (เหล็กเส้นกลึงเกลียว)':{Fy:2530,Fu:4080,note:'Fu 58 ksi'},
  'ASTM A307 Gr.A (เกลียวตลอด)':{Fy:0,Fu:4220,note:'Fu 60 ksi'},
  'SS400 (มอก. 1227 / JIS G3101)':{Fy:2450,Fu:4100,note:'Fu 400 MPa'},
  'ISO 898-1 Class 4.6':{Fy:2450,Fu:4080,note:'Fu 400 MPa'},
  'ASTM A193 B7 (ท่อร้อน ≤ 400 °C)':{Fy:7380,Fu:8790,note:'Fu 125 ksi'},
  'ASTM F593 SS304 (สแตนเลส)':{Fy:4220,Fu:6330,note:'Fu 90 ksi'}
};
const ROD_DIA=[10,12,16,20,24];   // มม. (M10 ≈ 3/8", M12 ≈ 1/2", M16 ≈ 5/8", M20 ≈ 3/4", M24 ≈ 7/8")
const FRICTION={
  'CS-CS':{mu:0.30,n:'เหล็กบนเหล็ก (CS–CS)'},
  'CS-PTFE':{mu:0.20,n:'เหล็กบน PTFE (CS–PTFE)'},
  'SS-PTFE':{mu:0.10,n:'สแตนเลสขัดเงาบน PTFE (SS–PTFE)'},
  'PTFE-PTFE':{mu:0.12,n:'PTFE บน PTFE'},
  'GRAPHITE':{mu:0.10,n:'แผ่น Graphite'},
  'ROLLER':{mu:0.05,n:'ลูกกลิ้ง (Roller)'},
  'CS-CONC':{mu:0.60,n:'เหล็กบนคอนกรีต'}
};
const PTFE_TYPES={
  'virgin':{n:'PTFE บริสุทธิ์ (Virgin)',fb:70},
  'gf25':{n:'PTFE ผสมใยแก้ว 25 % (Glass-filled)',fb:140},
  'bonded':{n:'PTFE บนแผ่นเหล็ก (Bonded, ผลิตภัณฑ์)',fb:105}
};
const DEVICES=[
  ['none','— ไม่ใช้อุปกรณ์ (แรงตามตาราง)'],
  ['hanger','Clevis hanger + เกลียวแขวน (MSS Type 1)'],
  ['ubolt','U-bolt ยึดท่อบนคาน (MSS Type 24)'],
  ['rest','Pipe shoe วางเลื่อน (T-shoe / Rest)'],
  ['ptfe','Pipe shoe + แผ่น PTFE เลื่อน (Slide plate)'],
  ['roller','Pipe roller (MSS Type 41/44)'],
  ['guide','Guide — กันข้าง (เหล็กฉาก 2 ข้าง)'],
  ['stop','Line stop / Anchor — กันตามแนวท่อ'],
  ['spring','Variable spring hanger (MSS Type 51)']
];
const DEV_NAME=k=>(DEVICES.find(d=>d[0]===k)||DEVICES[0])[1];

/* ค่าเริ่มต้นต่อจุด/ต่อแบบ — แบบ 1–6 = none (ผลเดิมไม่เปลี่ยน) */
const PT_DEF={t:'none',fr:'CS-CS',ptfe:'gf25',pB:10,pN:15,gf:0.3,Fa:0,hs:10,Ls:30,tw:0.9,w:0.6,hg:10,Lg:15,gt:0.6,gb:5,rate:0,up:0,uD:12,sk:50,sD:1.5,smin:0,smax:0};
function defaults(tpl){
  const T=(SE().TEMPLATES||{})[tpl]||{}, pts={};
  const keys=(T.loadKeys||[['P']]).map(x=>x[0]);
  keys.forEach((k,i)=>{ let t='none';
    if(T.dev==='rack') t=['rest','guide','stop'][i]||'rest'; else if(T.dev) t=T.dev; /* v2.14.0 แบบประปา/Pipe rack กำหนดอุปกรณ์ในแม่แบบ */
    else if(tpl==='T7'||tpl==='T10') t='ubolt'; else if(tpl==='T8'||BT(tpl)==='T11') t='hanger'; else if(BT(tpl)==='T9'||BT(tpl)==='T13') t=['rest','guide','stop'][i]||'rest'; else if(tpl==='T14') t='spring';
    /* v2.13.0 แบบ 14 สปริงท่อสตีม: ค่าตั้งต้น k = 15 kg/cm, Δ = 1.0 cm (ขึ้นเมื่อร้อน) — แก้ตาม Catalog ผู้ผลิตได้ */
    pts[k]=Object.assign({},PT_DEF,{t},tpl==='T14'?{sk:15,sD:1.0}:{}); });
  return {rg:'ASTM A36 (เหล็กเส้นกลึงเกลียว)',rd:12,ug:'ASTM A36 (เหล็กเส้นกลึงเกลียว)',pm:'SS400 (มอก.1227 / JIS G3101)',
    sway:tpl==='T8',Cp:0.5,Lz:12.2,wz:0,dz:0,oop:BT(tpl)==='T9'||BT(tpl)==='T13',pts};
}
function merge(tpl,o){ const d=defaults(tpl), r=Object.assign({},d,o||{}); r.pts={};
  Object.keys(d.pts).forEach(k=>{ r.pts[k]=Object.assign({},d.pts[k],((o||{}).pts||{})[k]||{}); }); return r; }

/* ---------------- กำลังเกลียว (AISC J3.6, Table J3.2) ---------------- */
function rodCap(dmm,grade){ const g=ROD_GRADES[grade]||ROD_GRADES['ASTM A36 (เหล็กเส้นกลึงเกลียว)'], Ab=Math.PI/4*Math.pow(dmm/10,2);
  return {Ab,Fu:g.Fu,Fnt:0.75*g.Fu,Fnv:0.45*g.Fu,Rn:0.75*g.Fu*Ab,phiRn:0.75*0.75*g.Fu*Ab,phiRv:0.75*0.45*g.Fu*Ab}; }
/* NFPA 13 ขนาดเกลียวแขวนขั้นต่ำตามขนาดท่อ (นิ้ว): ≤ 4" → 3/8" · 5–8" → 1/2" · 10–12" → 5/8" */
function nfpaRodMin(inch){ return inch<=4?10:(inch<=8?12:16); }   // NFPA 13 Table 17.4 (หน่วยเมตริก 10/12/16 มม. = 3/8", 1/2", 5/8")
const nomWater=p=>{ const m=String(p||'').match(/(\d+)\s*([¼½¾])?/); return m?(+m[1]+({'¼':.25,'½':.5,'¾':.75}[m[2]]||0)):0; };
const inchOf=p=>{ const m=String(p||'').match(/([\d.]+)(?:\s*-\s*(\d)\/(\d))?/); if(!m) return 4; let v=parseFloat(m[1]); if(/1-1\/4|1¼/.test(p)) v=1.25; if(/1-1\/2|1½/.test(p)) v=1.5; if(/2-1\/2|2½/.test(p)) v=2.5; return v; };

/* ---------------- แรงต่อจุด (ประลัย) จากชุดแรง ----------------
   pt: {D,L,H,HF,HE}  combos: รายการชุดที่ใช้ตรวจ (กำลังประลัย) · คืนค่ามากสุดของ N (ลง) และ H (ราบ) */
function ptForces(q,combos,cf){ let best=null;
  (combos||[]).forEach(c=>{ const fD=cf(c,'D'), fL=cf(c,'L'), fE=cf(c,'E');
    const N=fD*(q.D||0)+fL*(q.L||0), H=Math.abs(fL*(q.H||0)+fD*(q.HF||0)+fE*(q.HE||0)), E=Math.abs(fE*(q.HE||0));
    if(!best||N+H>best.N+best.H) best={N,H,E,c}; });
  return best||{N:0,H:0,E:0,c:{name:'—'}}; }

/* ---------------- Spring hanger (MSS SP-58 / ผู้ผลิต) ----------------
   W_cold = W_hot + k·Δ (Δ = ระยะเคลื่อนตัวจากเย็น→ร้อน, + ขึ้น) · variability = k|Δ|/W_hot ≤ 25 % */
function springCalc(Wh,o){ const k=+o.sk||0, dl=+o.sD||0, Wc=Wh+k*dl, varb=Wh>0?Math.abs(k*dl)/Wh:0, lo=Math.min(Wc,Wh), hi=Math.max(Wc,Wh);
  const inR=!(+o.smax>0)||(lo>=(+o.smin||0)&&hi<=+o.smax);
  return {k,dl,Wh,Wc,varb,inR,Wd:hi,ok:varb<=0.25&&inR}; }

/* ---------------- แรงเพิ่มจากอุปกรณ์ (ใส่ใน loads ก่อนวิเคราะห์) ----------------
   HF = แรงกันข้างของ Guide (ในระนาบ) = gf × N_D (คูณตัวคูณ D) · HE = Fpw (แผ่นดินไหว Sway) ระดับกำลัง = Fpw/0.7
   Fz (นอกระนาบ ตามแนวท่อ) = μN (rest/ptfe/roller/guide) หรือ แรง Anchor Fa (stop) → ใช้ตรวจเสา Pipe rack นอกระนาบ */
function swayCalc(dev,q,pw){ const W=(+dev.wz>0)?+dev.wz:((pw&&pw.w)?pw.w*(+dev.Lz||0):(q.D||0)), Wp=1.15*W, Fpw=(+dev.Cp||0)*Wp;
  return {W,Wp,Fpw,Fe:Fpw/0.7,src:(+dev.wz>0)?'ป้อนเอง':((pw&&pw.w)?`${f2(pw.w)} kg/m × ${dev.Lz} m`:'D ที่จุด')}; }
function applyDevices(tpl,dev,loads,pwOf){
  const out=JSON.parse(JSON.stringify(loads||{})), info={};
  Object.entries(dev.pts||{}).forEach(([k,o],i)=>{ const q=out[k]=out[k]||{D:0,L:0,H:0}; const t=o.t; const r={t};
    if(t==='spring'){ const s=springCalc(q.D||0,o); r.spring=s; if(s.Wd>(q.D||0)){ r.Dorig=q.D; q.D=+s.Wd.toFixed(2); } }
    const mu=t==='roller'?FRICTION.ROLLER.mu:(t==='ptfe'?FRICTION[o.fr==='SS-PTFE'||o.fr==='PTFE-PTFE'?o.fr:'CS-PTFE'].mu:((FRICTION[o.fr]||FRICTION['CS-CS']).mu));
    if(t==='rest'||t==='ptfe'||t==='roller'||t==='guide') r.Fz=mu*(q.D||0), r.mu=mu;
    if(t==='stop') r.Fz=Math.max(+o.Fa||0,((FRICTION[o.fr]||FRICTION['CS-CS']).mu)*(q.D||0)), r.mu=(FRICTION[o.fr]||FRICTION['CS-CS']).mu;
    if(t==='guide'||t==='stop'){ q.HF=(q.HF||0)+(+o.gf||0)*(q.D||0); r.HF=(+o.gf||0)*(q.D||0); }
    info[k]=r; });
  let sway=null;
  if(dev.sway){ const kk=Object.keys(out)[0]; if(kk){ const pw=pwOf?pwOf(kk):null; sway=swayCalc(dev,out[kk],pw); out[kk].HE=(out[kk].HE||0)+sway.Fe; } }
  return {loads:out,info,sway}; }

/* ---------------- ตรวจอุปกรณ์ต่อจุด ---------------- */
function devChecks(cfg,an,ctx){
  const dev=cfg.dev, out=[]; if(!dev) return out;
  const E=SE(), cf=E.comboFactor, combos=ctx.ult, nfOn=cfg.fp&&cfg.fp.on;
  const pm=E.STEEL_MAT[dev.pm]||cfg.mat, FEXX=cfg.FEXX||4920;
  Object.entries(dev.pts||{}).forEach(([k,o])=>{ if(!o||o.t==='none') return;
    const q=cfg.loads[k]||{D:0,L:0,H:0}, F=ptForces(q,combos,cf), Nu=F.N, Hu=F.H, inf=(cfg.devInfo||{})[k]||{};
    const nfp=nfOn?(cfg.fp.pts||[]).find(x=>x.k===k):null, W=nfp?nfp.W:(q.D||0), Pnf=5*W+113.4;
    const Fz=inf.Fz||0, Fzu=1.2*Fz, steps=[]; let ratio=0; const add=(t,h,r,warn)=>{ steps.push({t,h,ok:r<=1+1e-9,r,warn}); if(!warn) ratio=Math.max(ratio,r); };
    const lab=`${DEV_NAME(o.t)} — จุด ${k}`;
    const pin=ctx.pipeOf?ctx.pipeOf(k):null, inch=pin?inchOf(pin):null;
    if(o.t==='hanger'||o.t==='spring'){
      const rc=rodCap(+dev.rd,dev.rg); const Pd=o.t==='spring'&&inf.spring?Math.max(Nu,1.2*inf.spring.Wd):Nu;
      add('เกลียวแขวน — แรงดึงประลัย (AISC J3.6)',`A<sub>b</sub> = π/4·(${f1(dev.rd/10)})² = ${f3(rc.Ab)} cm² · ${dev.rg} F<sub>u</sub> = ${rc.Fu} ksc<br>φR<sub>n</sub> = 0.75 × 0.75F<sub>u</sub>·A<sub>b</sub> = 0.75 × 0.75 × ${rc.Fu} × ${f3(rc.Ab)} = ${f0(rc.phiRn)} kg<br>T<sub>u</sub> = ${f1(Pd)} kg (${F.c.name}) → T<sub>u</sub>/φR<sub>n</sub> = ${f1(Pd)}/${f0(rc.phiRn)} = <b>${f3(Pd/rc.phiRn)}</b>`,Pd/rc.phiRn);
      const wat=!!(((E.TEMPLATES||{})[cfg.tpl]||{}).water);
      if(wat){ const din=inch||nomWater(pin), rmin=din<=3?9.5:din<=5?12.7:din<=6?15.9:19.1, rl=din<=3?'3/8"':din<=5?'1/2"':din<=6?'5/8"':'3/4"';
        if(din) add('ข้อกำหนดงานระบบประปา §20.4 — ขนาดเหล็กแขวนขั้นต่ำตามขนาดท่อ',`ท่อ ${din}" → เหล็กแขวน ≥ ${rl} (Ø ${rmin} มม.: ≤ 3" = 3/8" · 4–5" = 1/2" · 6" = 5/8" · 8–12" = 3/4") ; ใช้ M${dev.rd} → <b>${f3(rmin/(+dev.rd))}</b>`,rmin/(+dev.rd)); }
      else add('NFPA 13 — ชิ้นส่วนแขวน ≥ 5W + 250 lb (เทียบกำลังประลัยระบุ R<sub>n</sub>)',`5W + 113.4 = 5 × ${f1(W)} + 113.4 = ${f1(Pnf)} kg ; R<sub>n</sub> = 0.75F<sub>u</sub>A<sub>b</sub> = ${f0(rc.Rn)} kg → <b>${f3(Pnf/rc.Rn)}</b>`,Pnf/rc.Rn);
      if(inch&&!wat){ const dmin=nfpaRodMin(inch); add('NFPA 13 — ขนาดเกลียวขั้นต่ำตามขนาดท่อ',`ท่อ ${inch}" → เกลียว ≥ M${dmin} (≤ 4" = 3/8" · 5–8" = 1/2" · 10–12" = 5/8") ; ใช้ M${dev.rd} → ${dev.rd>=dmin?'ผ่าน':'ไม่ผ่าน — เพิ่มขนาดเกลียว'}`,dev.rd>=dmin?0:2); }
      if(+o.rate>0) add('พิกัดรับน้ำหนัก Clevis/Spring จากผู้ผลิต',`W<sub>ใช้งาน</sub> = D + L = ${f1((q.D||0)+(q.L||0))} kg ≤ พิกัด ${o.rate} kg → <b>${f3(((q.D||0)+(q.L||0))/o.rate)}</b>`,((q.D||0)+(q.L||0))/o.rate);
    }
    if(o.t==='spring'&&inf.spring){ const s=inf.spring;
      add('Spring — ค่าแปรผันน้ำหนัก (MSS SP-58 ≤ 25 %)',`W<sub>hot</sub> = ${f1(s.Wh)} kg · k = ${s.k} kg/cm · Δ = ${s.dl} cm (เย็น→ร้อน, + ขึ้น)<br>W<sub>cold</sub> = W<sub>hot</sub> + k·Δ = ${f1(s.Wh)} + ${s.k} × ${s.dl} = <b>${f1(s.Wc)} kg</b><br>Variability = k|Δ|/W<sub>hot</sub> = ${f1(Math.abs(s.k*s.dl))}/${f1(s.Wh)} = <b>${(s.varb*100).toFixed(1)} %</b> ${s.varb<=0.25?'≤ 25 % ✔':'> 25 % → แนะนำ Constant spring hanger'}<br>แรงออกแบบโครง = max(W<sub>cold</sub>, W<sub>hot</sub>) = ${f1(s.Wd)} kg (ใช้แทน D ที่จุด ${k})`,s.varb/0.25);
      if(+o.smax>0) add('Spring — อยู่ในช่วงทำงานของสปริง',`ช่วงทำงาน ${o.smin}–${o.smax} kg ; W<sub>cold</sub> ${f1(s.Wc)} · W<sub>hot</sub> ${f1(s.Wh)} → ${s.inR?'อยู่ในช่วง ✔':'นอกช่วง ✘ เลือกเบอร์สปริงใหม่'}`,s.inR?0:2); }
    if(o.t==='ubolt'){ const rc=rodCap(+o.uD,dev.ug), up=Math.max(0,+o.up||0)*1.6, T=up/2, V=Hu/2, frv=V/rc.phiRv;
      const Fnt2=Math.min(rc.Fnt,1.3*rc.Fnt-(rc.Fnt/(0.75*rc.Fnv))*(V/rc.Ab)), phiRt=0.75*Math.max(0,Fnt2)*rc.Ab, frt=T>0?T/Math.max(1e-9,phiRt):0;
      add('U-bolt — เฉือนต่อขา (กันท่อเลื่อนข้าง)',`V = H<sub>u</sub>/2 = ${f1(Hu)}/2 = ${f1(V)} kg · M${o.uD} ${dev.ug}: φR<sub>nv</sub> = 0.75 × 0.45F<sub>u</sub>·A<sub>b</sub> = 0.75 × ${f0(0.45*rc.Fu)} × ${f3(rc.Ab)} = ${f0(rc.phiRv)} kg → <b>${f3(frv)}</b>`,frv);
      add('U-bolt — แรงดึงต่อขา + แรงรวม (AISC J3.7)',`แรงยก (ป้อน) × 1.6 = ${f1(up)} kg → T = ${f1(T)} kg/ขา · F'<sub>nt</sub> = 1.3F<sub>nt</sub> − F<sub>nt</sub>/(φF<sub>nv</sub>)·f<sub>rv</sub> ≤ F<sub>nt</sub> = ${f0(Fnt2)} ksc · φR<sub>n</sub> = ${f0(phiRt)} kg → <b>${f3(frt)}</b>`,frt);
      if(nfOn) add('NFPA 13 — U-bolt ที่รับน้ำหนักท่อ ≥ 5W + 250 lb',`5W + 113.4 = ${f1(Pnf)} kg ; 2 ขา R<sub>n</sub> = 2 × 0.75F<sub>u</sub>A<sub>b</sub> = ${f0(2*rc.Rn)} kg → <b>${f3(Pnf/(2*rc.Rn))}</b>`,Pnf/(2*rc.Rn)); }
    if(o.t==='rest'||o.t==='ptfe'||o.t==='roller'||o.t==='guide'||o.t==='stop'){
      const Fx=o.t==='stop'?Math.max(1.2*(+o.Fa||0),Fzu):Fzu, hs=+o.hs, Ls=+o.Ls, tw=+o.tw, w=+o.w;
      const Fy=E.fyAt?E.fyAt(dev.pm,tw):pm.Fy;
      /* Shoe web: แรงราบตามแนวท่อ Fx ที่ฐานแผ่น → ดัดในระนาบ web ; แรงกันข้าง Hu → ดัดนอกระนาบ web (แผ่น Ls × tw) */
      const Zw=Ls*tw*tw/4, Mw=Hu*hs, rw=Mw/(0.9*Fy*Zw);
      add('Pipe shoe — web ดัดจากแรงกันข้าง (AISC F11)',`M = H<sub>u</sub>·h<sub>s</sub> = ${f1(Hu)} × ${hs} = ${f0(Mw)} kg-cm · Z = L<sub>s</sub>t<sub>w</sub>²/4 = ${Ls}×${tw}²/4 = ${f2(Zw)} cm³<br>φM<sub>n</sub> = 0.9F<sub>y</sub>Z = 0.9 × ${Fy} × ${f2(Zw)} = ${f0(0.9*Fy*Zw)} kg-cm → <b>${f3(rw)}</b>`,rw);
      const Lw=2*Ls, Sw=Ls*Ls/3, Mx=Fx*hs, fw=Math.sqrt(Math.pow(Nu/Lw,2)+Math.pow(Fx/Lw+Mx/Sw,2)+Math.pow(Hu/Lw,2)), Rw=0.75*0.6*FEXX*0.707*w, rwd=fw/Rw;
      add('Pipe shoe — รอยเชื่อม web กับท่อ (AISC J2.4)',`L<sub>w</sub> = 2L<sub>s</sub> = ${Lw} cm · S<sub>w</sub> = L<sub>s</sub>²/3 = ${f1(Sw)} cm² · F<sub>ตามท่อ</sub> = ${f1(Fx)} kg (1.2μN${o.t==='stop'?' หรือ 1.2F<sub>a</sub>':''}) · M = F·h<sub>s</sub> = ${f0(Mx)} kg-cm<br>f = √[(N/L<sub>w</sub>)² + (F/L<sub>w</sub> + M/S<sub>w</sub>)² + (H/L<sub>w</sub>)²] = √[(${f1(Nu/Lw)})² + (${f1(Fx/Lw+Mx/Sw)})² + (${f1(Hu/Lw)})²] = ${f1(fw)} kg/cm<br>φR<sub>n</sub> = 0.75 × 0.6F<sub>EXX</sub> × 0.707w = 0.75 × 0.6 × ${FEXX} × 0.707 × ${w} = ${f1(Rw)} kg/cm → <b>${f3(rwd)}</b>`,rwd);
      if(o.t==='ptfe'){ const P=PTFE_TYPES[o.ptfe]||PTFE_TYPES.gf25, A=(+o.pB)*(+o.pN), sb=((q.D||0)+(q.L||0))/A;
        add('แผ่น PTFE — หน่วยแรงแบกทาน (ใช้งาน)',`A = ${o.pB} × ${o.pN} = ${A} cm² · σ = (D + L)/A = ${f1((q.D||0)+(q.L||0))}/${A} = ${f2(sb)} ksc ≤ ${P.n} ${P.fb} ksc → <b>${f3(sb/P.fb)}</b>`,sb/P.fb); }
      if(o.t==='roller'&&+o.rate>0) add('Roller — พิกัดรับน้ำหนักจากผู้ผลิต',`D + L = ${f1((q.D||0)+(q.L||0))} kg ≤ ${o.rate} kg → <b>${f3(((q.D||0)+(q.L||0))/o.rate)}</b>`,((q.D||0)+(q.L||0))/o.rate);
      if(o.t==='guide'||o.t==='stop'){ const hg=+o.hg, Lg=+o.Lg, tg=+o.gt, bg=+o.gb, Fg=Hu, Fyg=E.fyAt?E.fyAt(dev.pm,tg):pm.Fy;
        const Zg=Lg*tg*tg/4, Mg=Fg*hg, rg=Mg/(0.9*Fyg*Zg), fwg=Math.sqrt(Math.pow(Fg/(2*Lg),2)+Math.pow(Mg/(bg*Lg),2)), rwg=fwg/Rw;
        add(`${o.t==='guide'?'Guide':'Stop'} — ขาเหล็กฉากดัด (กว้าง L<sub>g</sub> ${Lg} cm หนา ${(tg*10).toFixed(0)} มม.)`,`F<sub>g</sub> = ${f1(Fg)} kg (= ตัวคูณ × ${o.gf} × D ในระนาบ) · M = F<sub>g</sub>·h<sub>g</sub> = ${f1(Fg)} × ${hg} = ${f0(Mg)} kg-cm<br>Z = L<sub>g</sub>t²/4 = ${f2(Zg)} cm³ · φM<sub>n</sub> = 0.9 × ${Fyg} × ${f2(Zg)} = ${f0(0.9*Fyg*Zg)} kg-cm → <b>${f3(rg)}</b>`,rg);
        add(`${o.t==='guide'?'Guide':'Stop'} — รอยเชื่อมขาฉากกับปีกคาน (2 แนวห่าง b = ${bg} cm)`,`f = √[(F/2L<sub>g</sub>)² + (M/(b·L<sub>g</sub>))²] = √[(${f1(Fg/(2*Lg))})² + (${f1(Mg/(bg*Lg))})²] = ${f1(fwg)} kg/cm ≤ φR<sub>n</sub> ${f1(Rw)} kg/cm → <b>${f3(rwg)}</b>`,rwg); }
      add('แรงตามแนวท่อ (นอกระนาบ) ส่งต่อโครง',`${o.t==='stop'?`F<sub>a</sub> (ป้อน) = ${o.Fa} kg · `:''}μ = ${inf.mu??'—'} (${(FRICTION[o.fr]||{}).n||'—'}) → F<sub>z</sub> = ${o.t==='stop'?'max(F<sub>a</sub>, μN)':'μ·N'} = ${f1(Fz)} kg (ใช้งาน) · ประลัย 1.2F<sub>z</sub> = ${f1(Fzu)} kg`,0,true);
    }
    out.push({k,t:o.t,label:lab,ratio,ok:ratio<=1+1e-9,steps,N:Nu,H:Hu,combo:F.c.name,Fz});
  });
  return out;
}

/* ---------------- ตรวจเฉพาะแบบ: NFPA Trapeze (แบบ 7) · Sway (แบบ 8) · Pipe rack นอกระนาบ (แบบ 9) ---------------- */
function tplChecks(cfg,an,ctx){
  const E=SE(), out=[], t=cfg.tpl, p=cfg.p, dev=cfg.dev||{};
  if(t==='T7'){ const sec=cfg.secs.arm, nfp=(cfg.fp&&cfg.fp.on)?cfg.fp.pts:null, W=nfp&&nfp.length?nfp.reduce((s,x)=>s+x.W,0):Object.values(cfg.loads).reduce((s,q)=>s+(q.D||0),0);
    const P=W+113.4, M=P*p.S/4, Fb=15*KSI, Sreq=M/Fb, Sx=sec.Sx||(sec.Ix/(sec.d/2)), r=Sreq/Sx;
    out.push({label:'Trapeze — S ต้องการตาม NFPA 13 §17.1.4',ratio:r,ok:r<=1,steps:[{t:'NFPA 13 Trapeze hanger',h:`W (ท่อเต็มน้ำรวมทุกท่อ) = ${f1(W)} kg · P = W + 250 lb = ${f1(W)} + 113.4 = ${f1(P)} kg ที่กลางช่วง<br>M = P·S/4 = ${f1(P)} × ${p.S}/4 = ${f0(M)} kg-cm · F<sub>b</sub> = 15 ksi = ${f0(Fb)} ksc<br>S<sub>req</sub> = M/F<sub>b</sub> = ${f0(M)}/${f0(Fb)} = ${f2(Sreq)} cm³ ≤ S<sub>x</sub> ${esc(sec.name)} = ${f2(Sx)} cm³ → <b>${f3(r)}</b>`,ok:r<=1}]}); }
  if(t==='T8'||(t==='T7'&&dev.sway)){ const sw=cfg.sway||{}; const H=p.H, Lb=t==='T8'?p.Lb:p.S, th=Math.atan(Lb/H)*180/Math.PI;
    const st=[{t:'แรงแผ่นดินไหวท่อ NFPA 13 §18.5.9',h:`W (ท่อเต็มน้ำในโซนรับแรง ${sw.src||''}) = ${f1(sw.W||0)} kg · W<sub>p</sub> = 1.15W = ${f1(sw.Wp||0)} kg<br>F<sub>pw</sub> = C<sub>p</sub>·W<sub>p</sub> = ${dev.Cp} × ${f1(sw.Wp||0)} = <b>${f1(sw.Fpw||0)} kg</b> (ระดับ ASD) → Load case E = F<sub>pw</sub>/0.7 = ${f1(sw.Fe||0)} kg (ชุด LRFD 1.0E · ASD 0.7E)`,ok:true}];
    const ang=t==='T8'?th:90, rA=ang>=30?0:2; st.push({t:'มุมค้ำยันจากแนวดิ่ง ≥ 30°',h:`θ = atan(L<sub>b</sub>/H) = atan(${Lb}/${H}) = ${f1(th)}° ${th>=30?'≥ 30° ✔':'< 30° ✘ เพิ่ม L<sub>b</sub>'}`,ok:th>=30});
    let rl=0; if(t==='T8'){ const sec=cfg.secs.brace, L=Math.hypot(H,Lb), rr=sec.rmin||sec.ry||sec.rx||1, s=L/rr; rl=s/300; st.push({t:'ความชะลูดค้ำยัน l/r ≤ 300 (NFPA 13 Table 18.5.11.9)',h:`l = √(H² + L<sub>b</sub>²) = ${f1(L)} cm · r<sub>min</sub> ${esc(sec.name)} = ${f2(rr)} cm → l/r = ${f0(s)} ≤ 300 → <b>${f3(rl)}</b>`,ok:rl<=1});
      const up=(sw.Fe||0)*H/Lb, Dn=((cfg.loads||{}).P||{}).D||0; st.push({t:'แรงยกที่เหล็กแขวนจากค้ำยัน (กรณี E ทิศกลับ)',h:`แรงดิ่งจากค้ำยัน = E·H/L<sub>b</sub> = ${f1(sw.Fe||0)} × ${H}/${Lb} = ${f1(up)} kg เทียบน้ำหนักลง D = ${f1(Dn)} kg → ${up>0.9*Dn?'⚠ เหล็กแขวนอาจรับแรงอัด: ใช้ Rod stiffener หรือเปลี่ยนเหล็กแขวนเป็นเหล็กฉาก (Rigid hanger) — ตารางชิ้นส่วนตรวจให้แล้ว':'เหล็กแขวนยังรับแรงดึง ✔'}`,ok:true});
      st.push({t:'แรงในค้ำยัน',h:`F<sub>brace</sub> = F<sub>pw</sub>/sin θ = ${f1(sw.Fpw||0)}/sin ${f1(th)}° = ${f1((sw.Fpw||0)/Math.sin(th*Math.PI/180))} kg (ASD) — ตรวจหน้าตัดในตารางชิ้นส่วน (ชุดที่มี E)`,ok:true});
      st.push({t:'ระยะห่าง Sway brace (NFPA 13 §18.5.5/§18.5.6)',h:`ค้ำยันทางขวาง ≤ 40 ft (12.2 m) · ทางยาว ≤ 80 ft (24.4 m) · โซนรับแรงที่ใช้ L<sub>z</sub> = ${dev.Lz} m ${dev.Lz>12.2?'⚠ เกิน 12.2 m (ทางขวาง)':'✔'}`,ok:dev.Lz<=12.2}); }
    const r=Math.max(rA,rl,t==='T8'&&dev.Lz>12.2?1.01:0); out.push({label:'Sway brace — NFPA 13 (มุม · l/r · ระยะ)',ratio:r,ok:r<=1,steps:st}); }
  if((BT(t)==='T9'||BT(t)==='T13')&&dev.oop){ const Fz=Object.values(cfg.devInfo||{}).reduce((s,x)=>s+(x.Fz||0),0), asd=cfg.method&&cfg.method!=='LRFD', Fzu=(asd?1:1.2)*Fz, H=p.H, fix=cfg.root==='fix';
    const sec=E.orientSec(cfg.secs.post,'minor'), mat=cfg.mat, mc=ctx.mcs.filter(x=>x.m.group==='post'), Nc=Math.max(0,...mc.map(x=>(x.chk&&x.chk.F&&x.chk.F.Nc)||0)), V=Fzu/2, M=V*H;
    const st=[{t:'แรงตามแนวท่อรวม (นอกระนาบ 2D)',h:`ΣF<sub>z</sub> = ${Object.entries(cfg.devInfo||{}).map(([k,x])=>k+' '+f1(x.Fz||0)).join(' + ')||'0'} = ${f1(Fz)} kg (ใช้งาน) → ${asd?'ASD ใช้ค่าใช้งาน':'ประลัย 1.2ΣF<sub>z</sub>'} = ${f1(Fzu)} kg แบ่ง 2 เสา: V = ${f1(V)} kg/เสา`,ok:true}];
    let r=0; if(!fix){ r=Fzu>0.5?9.99:0; st.push({t:'ฐานเสายึดหมุน — ต้องมีค้ำยันตามยาว',h:Fzu>0.5?'ฐานเสาเป็น Pin: เสารับแรงนอกระนาบไม่ได้ → ต้องใส่ค้ำยันตามยาว (Longitudinal bracing) หรือเปลี่ยนฐานเป็นยึดแน่น':'ไม่มีแรงนอกระนาบ',ok:!(Fzu>0.5)}); }
    else { const k=E.memberDesign(cfg.method||'LRFD',sec,Object.assign({},mat,{Fy:E.fyAt(cfg.matKey,Math.max(sec.tf||0,sec.tw||0,sec.t||0))}),{Nt:0,Nc,M,V,L:H},{kind:'frame',K:2.1,kLb:1,Cb:1}); r=k.ratio;
      st.push({t:'เสาคานยื่นนอกระนาบ (แกนรอง, K = 2.1)',h:`M<sub>y</sub> = V·H = ${f1(V)} × ${H} = ${f0(M)} kg-cm · P<sub>c</sub> (จากระนาบ) = ${f0(Nc)} kg<br>${(k.steps||[]).map(s=>'<b>'+s.t+'</b>: '+s.h).join('<br>')}<br>อัตราส่วน (${k.govern}) = <b>${f3(r)}</b> · หมายเหตุ: รวมกับแรงในระนาบแบบ H1 ด้วยผลรวมอัตราส่วนดัดสองแกน (ด้านล่าง)`,ok:r<=1});
      const inR=Math.max(0,...mc.map(x=>x.chk.ratio)), tot=inR+(k.phiMn?M/k.phiMn:0); st.push({t:'แรงรวมสองแกน (อนุรักษ์)',h:`R<sub>ในระนาบ</sub> + M<sub>y</sub>/φM<sub>ny</sub> = ${f3(inR)} + ${f0(M)}/${f0(k.phiMn||1)} = <b>${f3(tot)}</b>`,ok:tot<=1}); r=Math.max(r,tot);
      st.push({t:'แรงเฉือนเพิ่มที่ฐาน/Anchor',h:`V<sub>z</sub> = ${f1(V)} kg/ฐาน และ M<sub>y</sub> = ${f0(M)} kg-cm (แกนตั้งฉาก) — รวมกับ V<sub>x</sub> ในระนาบ: V = √(V<sub>x</sub>² + V<sub>z</sub>²) ตรวจต่อในหน้า Anchor`,ok:true}); }
    out.push({label:'Pipe rack — เสารับแรงตามแนวท่อ (นอกระนาบ)',ratio:r,ok:r<=1,steps:st}); }
  /* v2.13.0 เกณฑ์เฉพาะแบบ 11–13 (รูปแบบก่อสร้างจริง) */
  const pod=k=>{ const n=ctx.pipeOf?ctx.pipeOf(k):null; return n?E.pipeWeight(n,1):null; };
  if(BT(t)==='T11'){ const q=(cfg.loads||{}).P||{}, hz=Math.abs(q.H||0)+Math.abs(q.HF||0)+Math.abs(q.HE||0), pw=pod('P');
    const wt=!!((E.TEMPLATES||{})[t]||{}).water;
    out.push({label:wt?'Clevis/Swing hanger เดี่ยว — รับน้ำหนักท่ออย่างเดียว แรงราบให้จุดยึดข้าง/Guide รับ (ข้อกำหนดงานประปา §20.4)':'Clevis hanger เดี่ยว — แรงราบต้องให้ Sway brace รับ (NFPA 13 §18.5)',ratio:0,ok:true,steps:[{t:'เหล็กแขวนรับแรงดึงอย่างเดียว',h:`เหล็กเกลียวแขวนเดี่ยวรับแรงราบไม่ได้ (ปลายเป็นหมุด) — แรงราบที่ท่อ ΣH = ${f1(hz)} kg (ใช้งาน) ${wt?'ให้จุดยึดท่อข้างผนัง/Guide หรือ Hanger แบบมีค้ำ (แบบ 15/17) รับ · ห้ามแขวนด้วยโซ่/ลวด และห้ามแขวนจากท่ออื่น (§20.5)':'ให้ส่งเข้าระบบ Sway brace (ใช้แบบ 8 ออกแบบที่ตำแหน่งค้ำ)'} · แบบนี้จึงกำหนดจุด P ค้ำข้างในโมเดล${pw?(wt?` · ท่อ ${pw.name}: ระยะแขวนท่อเหล็กแนวนอน ≤ 2.0 m (§20.2.1)`:` · ท่อ ${pw.name} ระยะแขวนสูงสุด ${pw.smax} m (NFPA 13 ตาราง 17.4.2.1(a))`):''}`,ok:true}]}); }
  if(BT(t)==='T12'){ const pw=pod('P'), OD=pw?pw.OD/10:16.83, Smin=OD+2*5, r=Smin/Math.max(1,p.S), q=(cfg.loads||{}).P||{}, W=2*((q.D||0)+(q.L||0));
    const wt2=!!((E.TEMPLATES||{})[t]||{}).water;
    out.push({label:'Riser clamp — ระยะวางพ้นท่อ + น้ำหนักท่อยืน (MSS Type 8 · '+(wt2?'ข้อกำหนดงานประปา §20.1':'NFPA 13 §17.4.5')+')',ratio:r,ok:r<=1,steps:[
      {t:'ระยะช่วง Clamp ต้องคร่อมท่อ + ระยะ Bolt รัดท่อ',h:`S<sub>min</sub> = OD + 2 × 5 cm = ${f1(OD)} + 10 = ${f1(Smin)} cm ; S = ${p.S} cm → <b>${f3(r)}</b> ${r<=1?'✔':'✘ เพิ่ม S'}`,ok:r<=1},
      {t:'น้ำหนักท่อยืนต่อ Clamp 1 ชุด (คู่)',h:`ป้อน P ต่อ Clamp 1 ข้าง = ½ น้ำหนักท่อยืน → น้ำหนักรวมที่ Clamp รับ W = 2 × (D + L) = 2 × (${f1(q.D||0)} + ${f1(q.L||0)}) = ${f1(W)} kg · ${wt2?'ข้อกำหนดงานประปา §20.1: ท่อเหล็ก ≥ 3" ยึดอย่างน้อย 1 จุดต่อครึ่งความยาวท่อ · ≤ 2½" ยึดทุก ≤ 1.20 m · ท่อ PVC ยึดทุก 1.00 m และทุกข้อต่อ':'NFPA 13: ท่อยืนต้องมี Riser clamp ที่ชั้นล่างสุดและทุกชั้น (ระยะ ≤ 7.6 m)'}`,ok:true}]}); }
  if(BT(t)==='T13'){ const g=E.t13Geo(p), pw=pod('P'), OD=pw?pw.OD/10:16.83, hs=+((((dev.pts||{}).P)||{}).hs)||0, d=(cfg.secs.arm&&(cfg.secs.arm.d||cfg.secs.arm.depth))||15, need=OD+hs+d+5, cl=g.H-g.H1, r=need/Math.max(1,cl);
    out.push({label:'Pipe rack 2 ชั้น — ช่องว่างระหว่างชั้น (ท่อล่าง + Shoe + คานบน)',ratio:r,ok:r<=1,steps:[{t:'ระยะดิ่งระหว่างคานล่าง–คานบน',h:`ต้องการ = OD ท่อชั้นล่าง + Shoe + ความลึกคานบน + ระยะทำงาน 5 cm = ${f1(OD)} + ${f1(hs)} + ${f1(d)} + 5 = ${f1(need)} cm ; H − H1 = ${g.H} − ${g.H1} = ${f1(cl)} cm → <b>${f3(r)}</b> ${r<=1?'✔':'✘ เพิ่ม H หรือลด H1'}`,ok:r<=1}]}); }
  return out;
}
const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

/* ---------------- BOQ อุปกรณ์ ---------------- */
function boq(cfg){ const dev=cfg.dev, rows=[]; if(!dev) return rows;
  Object.entries(dev.pts||{}).forEach(([k,o])=>{ if(!o||o.t==='none') return;
    if(o.t==='hanger'||o.t==='spring') rows.push({item:(o.t==='spring'?'Variable spring hanger + ':'Clevis hanger + ')+`เกลียวแขวน M${dev.rd} (${dev.rg.split(' (')[0]})`,pt:k,qty:1,unit:'ชุด'});
    if(o.t==='ubolt') rows.push({item:`U-bolt M${o.uD} (${dev.ug.split(' (')[0]}) + น็อต 4 ตัว`,pt:k,qty:1,unit:'ชุด'});
    if(['rest','ptfe','roller','guide','stop'].indexOf(o.t)>=0){ rows.push({item:`Pipe shoe สูง ${o.hs} cm ยาว ${o.Ls} cm web ${(o.tw*10).toFixed(0)} มม. (${dev.pm.split(' (')[0]})`,pt:k,qty:1,unit:'ชุด',kg:+(2*o.Ls*o.hs*o.tw*0.00785).toFixed(2)});
      if(o.t==='ptfe') rows.push({item:`แผ่น PTFE ${o.pB}×${o.pN} cm (${(PTFE_TYPES[o.ptfe]||{}).n||''}) + แผ่นสแตนเลส`,pt:k,qty:1,unit:'ชุด'});
      if(o.t==='roller') rows.push({item:'Pipe roller ตามพิกัดผู้ผลิต',pt:k,qty:1,unit:'ชุด'});
      if(o.t==='guide'||o.t==='stop') rows.push({item:`เหล็กฉาก ${o.t==='guide'?'Guide':'Stop'} สูง ${o.hg} cm ยาว ${o.Lg} cm หนา ${(o.gt*10).toFixed(0)} มม.`,pt:k,qty:2,unit:'ชิ้น',kg:+(2*o.Lg*(o.hg+o.gb)*o.gt*0.00785).toFixed(2)}); }
    rows.push({item:`รอยเชื่อม Fillet ${(o.w*10).toFixed(0)} มม. (อุปกรณ์)`,pt:k,qty:+(o.t==='ubolt'||o.t==='hanger'||o.t==='spring'?0:2*o.Ls+(o.t==='guide'||o.t==='stop'?4*o.Lg:0)).toFixed(0),unit:'cm'});
  });
  /* v2.13.0 แบบ 12: Clamp เป็นคู่ (โมเดลคิด 1 ข้าง) → เพิ่มข้างที่ 2 + Bolt รัดท่อ */
  if(BT(cfg.tpl)==='T12'){ const sc=(cfg.secs||{}).arm||{}, S=+((cfg.p||{}).S)||40; rows.push({item:`เหล็ก Riser clamp ข้างที่ 2 ${sc.name||''} ยาว ${S} cm (เท่าข้างที่ 1)`,pt:'P',qty:1,unit:'ชิ้น',kg:sc.w?+(sc.w*S/100).toFixed(2):undefined},{item:'Bolt + น็อต รัด Riser clamp เข้าท่อ (2 ตำแหน่ง)',pt:'P',qty:2,unit:'ชุด'}); }
  return rows.filter(r=>r.qty>0); }

window.SupportPipe={ROD_GRADES,ROD_DIA,FRICTION,PTFE_TYPES,DEVICES,DEV_NAME,PT_DEF,defaults,merge,rodCap,nfpaRodMin,inchOf,springCalc,swayCalc,applyDevices,devChecks,tplChecks,boq,ptForces};
})();
