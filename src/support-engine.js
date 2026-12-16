/* ==========================================================================
   SUPPORT ENGINE v1.1 — โมดูลออกแบบ Support เหล็ก (คำนวณล้วน ไม่มี UI)
   --------------------------------------------------------------------------
   หน่วย: kg, cm (โมเมนต์ kg-cm ภายใน, แสดงผล kg-m)
   - Section database + section properties (คำนวณจากมิติ ไม่รวมรัศมีโค้ง → ค่าเผื่อปลอดภัยเล็กน้อย)
   - 2D frame/truss direct-stiffness solver (3 DOF/node)
   - Templates ตามสเก็ตช์ผู้ใช้: T1 แขน+Tie บน, T2 Cantilever, T3 แขน+ค้ำล่าง, T4 เสา Γ, T5 เสา T, T6 ท่อดับเพลิง (แขน+เสาสั้น+ค้ำยัน ยึดข้างคานคอนกรีต, v2.9.3)
   - AISC 360-22 LRFD: D2, E3, F2/F3/F7, G2/G4, H1-1 (+B1)
   - AISC DG1 base/wall plate, AISC J2 fillet weld, J3 bolts (end-plate / gusset)
   Calculation logic only — UI lives in support-ui.js
   ========================================================================== */
(function(root){
'use strict';

const E = 2040000;            // ksc
const G = 784000;             // ksc
const RHO = 7.85e-3;          // kg/cm³

/* ---------------- Materials ---------------- */
/* ---------------- ตารางวัสดุตามมาตรฐานที่ใช้ในประเทศไทย (v2.1) ----------------
   ค่ากำลังตามมาตรฐาน (MPa หรือ ksi) แปลงเป็น ksc: 1 MPa = 10.197 ksc, 1 ksi = 70.307 ksc (ปัดเป็น 10 ksc)
   Fy ขึ้นกับความหนา: t ≤ 16 มม. / 16 < t ≤ 40 มม. / t > 40 มม. (JIS G3101, G3106 ที่ มอก.1227 อ้างอิง)        */
const MPA=10.197, KSI=70.307, r10=v=>Math.round(v/10)*10;
// [ชื่อ, มาตรฐาน, กลุ่ม, หน่วย, Fy(t≤16), Fy(16–40), Fy(>40), Fu, การใช้งาน]
const STEEL_TABLE = [
  ['SS400 (มอก.1227 / JIS G3101)','มอก. 1227 / JIS G3101','รีดร้อน','MPa',245,235,215,400,'เหล็กรูปพรรณ H, I, C, L และแผ่นเหล็กทั่วไป'],
  ['SS490 (มอก.1227 / JIS G3101)','มอก. 1227 / JIS G3101','รีดร้อน','MPa',285,275,255,490,'โครงสร้างทั่วไปกำลังสูงขึ้น (ไม่เน้นงานเชื่อม)'],
  ['SS540 (มอก.1227 / JIS G3101)','มอก. 1227 / JIS G3101','รีดร้อน','MPa',400,390,390,540,'กำลังสูง ไม่แนะนำงานเชื่อม (t ≤ 40 มม.)'],
  ['SM400 (มอก.1227 / JIS G3106)','มอก. 1227 / JIS G3106','รีดร้อน (เชื่อมได้)','MPa',245,235,215,400,'โครงสร้างงานเชื่อม'],
  ['SM490 (มอก.1227 / JIS G3106)','มอก. 1227 / JIS G3106','รีดร้อน (เชื่อมได้)','MPa',325,315,295,490,'โครงสร้างงานเชื่อม กำลังสูง'],
  ['SM490Y (มอก.1227 / JIS G3106)','มอก. 1227 / JIS G3106','รีดร้อน (เชื่อมได้)','MPa',365,355,335,490,''],
  ['SM520 (มอก.1227 / JIS G3106)','มอก. 1227 / JIS G3106','รีดร้อน (เชื่อมได้)','MPa',365,355,335,520,''],
  ['SM570 (มอก.1227 / JIS G3106)','มอก. 1227 / JIS G3106','รีดร้อน (เชื่อมได้)','MPa',460,450,430,570,''],
  ['SSC400 (มอก.1228 ขึ้นรูปเย็น / JIS G3350)','มอก. 1228 / JIS G3350','ขึ้นรูปเย็น','MPa',245,245,245,400,'เหล็กรูปพรรณขึ้นรูปเย็น (C, Lip channel)'],
  ['STK400 (ท่อกลม มอก.107 / JIS G3444)','มอก. 107 / JIS G3444','ท่อ','MPa',235,235,235,400,'ท่อกลมโครงสร้าง'],
  ['STK490 (ท่อกลม มอก.107 / JIS G3444)','มอก. 107 / JIS G3444','ท่อ','MPa',315,315,315,490,''],
  ['STK500 (ท่อกลม / JIS G3444)','JIS G3444','ท่อ','MPa',355,355,355,500,''],
  ['STKR400 (ท่อเหลี่ยม มอก.107 / JIS G3466)','มอก. 107 / JIS G3466','ท่อ','MPa',245,245,245,400,'ท่อเหลี่ยม/สี่เหลี่ยมผืนผ้า'],
  ['STKR490 (ท่อเหลี่ยม มอก.107 / JIS G3466)','มอก. 107 / JIS G3466','ท่อ','MPa',325,325,325,490,''],
  ['ASTM A36','ASTM A36','ASTM','ksi',36,36,36,58,'เหล็กรูปพรรณ/แผ่น (นำเข้า)'],
  ['ASTM A572 Gr.50','ASTM A572','ASTM','ksi',50,50,50,65,''],
  ['ASTM A992','ASTM A992','ASTM','ksi',50,50,50,65,'W-shape'],
  ['ASTM A500 Gr.B (HSS เหลี่ยม)','ASTM A500','ASTM','ksi',46,46,46,58,'HSS'],
  ['ASTM A53 Gr.B (ท่อ)','ASTM A53','ASTM','ksi',35,35,35,60,''],
  ['SR24 (เหล็กเส้นกลม มอก.20)','มอก. 20','เหล็กเส้น','ksc',2400,2400,2400,3900,'เหล็กเส้นกลม/เหล็กยึด'],
];
const STEEL_MAT = {};
STEEL_TABLE.forEach(([k,std,grp,u,f1,f2,f3,fu,use])=>{ const c=u==='MPa'?MPA:u==='ksi'?KSI:1;
  STEEL_MAT[k]={Fy:r10(f1*c), Fu:r10(fu*c), Fy40:r10(f2*c), Fy100:r10(f3*c), std, grp, unit:u, raw:[f1,f2,f3,fu], use}; });
// Fy ตามความหนา (t เป็น cm)
function fyAt(key,t){ const m=STEEL_MAT[key]||STEEL_MAT['SS400 (มอก.1227 / JIS G3101)']; const mm=(t||0)*10; return mm<=16?m.Fy:(mm<=40?m.Fy40:m.Fy100); }
// AISC 360-22 Table J3.2: Fnt = 0.75Fu, Fnv = 0.45Fu (N) / 0.563Fu (X)  (ค่า ASTM ตามตาราง ksi → ksc ×70.307)
const BOLT_GRADES = {
  'ASTM A307 / Class 4.6':        {Fnt:3164, Fnv:1898, Fu:4220},
  'ASTM F3125 A325 / 8.8 (N)':    {Fnt:6328, Fnv:3797, Fu:8440},
  'ASTM F3125 A325 / 8.8 (X)':    {Fnt:6328, Fnv:4781, Fu:8440},
  'ASTM F3125 A490 / 10.9 (N)':   {Fnt:7945, Fnv:4781, Fu:10550},
};
[['ISO 898-1 / JIS B1180 Class 4.6',400],['ISO 898-1 / JIS B1180 Class 5.6',500],['ISO 898-1 / JIS B1180 Class 8.8',800],['ISO 898-1 / JIS B1180 Class 10.9',1040],['JIS B1186 F10T (แรงยึดสูง)',1000]]
  .forEach(([k,fu])=>{ const Fu=fu*MPA;
    BOLT_GRADES[k+' (N)']={Fnt:r10(0.75*Fu), Fnv:r10(0.45*Fu), Fu:r10(Fu)};
    if(fu>=800) BOLT_GRADES[k+' (X)']={Fnt:r10(0.75*Fu), Fnv:r10(0.563*Fu), Fu:r10(Fu)}; });
// ลวดเชื่อม: FEXX (ksc)
const ELECTRODES = {'E70XX (FEXX 4,920 ksc)':4920, 'E60XX (FEXX 4,220 ksc)':4220,
  'E4303/E4316 (มอก.49 / JIS Z3211, 430 MPa = 4,380 ksc)':r10(430*MPA), 'E4916 (JIS Z3211, 490 MPa = 5,000 ksc)':r10(490*MPA),
  'E80XX (AWS A5.5, 80 ksi = 5,620 ksc)':r10(80*KSI)};
// คอนกรีต: f'c ทรงกระบอก (ksc) ↔ กำลังลูกบาศก์ 15 ซม. โดยประมาณ (ใช้ค่าตามข้อกำหนดโครงการ/ผลทดสอบเป็นหลัก)
const CONCRETE_TH = [[180,210],[210,240],[240,280],[280,320],[300,350],[320,380],[350,400],[400,450]];
// วัสดุ Anchor (fya / futa ksc) สำหรับแท็บ Anchor ACI 17
const ANCHOR_MAT_TH = [
  ['JIS B1220 ABR400 / ABM400 (Anchor bolt)','JIS B1220','MPa',235,400],
  ['JIS B1220 ABR490 / ABM490 (Anchor bolt)','JIS B1220','MPa',325,490],
  ['SS400 เกลียวตลอด (มอก.1227)','มอก. 1227','MPa',245,400],
  ['ISO 898-1 Class 5.6','ISO 898-1','MPa',300,500],
  ['ASTM A193 B7 (แท่งเกลียว Chemical anchor)','ASTM A193','ksi',105,125],
  ['SR24 เหล็กเส้นกลม (มอก.20)','มอก. 20','ksc',2400,3900],
  ['SD30 เหล็กข้ออ้อย (มอก.24)','มอก. 24','ksc',3000,4900],
  ['SD40 เหล็กข้ออ้อย (มอก.24)','มอก. 24','ksc',4000,5700],
  ['SD50 เหล็กข้ออ้อย (มอก.24)','มอก. 24','ksc',5000,6300],
].map(([k,std,u,fy,fu])=>{ const c=u==='MPa'?MPA:u==='ksi'?KSI:1; return {key:k,std,unit:u,raw:[fy,fu],fya:r10(fy*c),futa:r10(fu*c)}; });
/* materialTableHTML(sel) — ไม่ส่ง sel = ตารางอ้างอิงทั้งคลัง (หน้า Support)
   v2.9.4: ส่ง sel = เฉพาะวัสดุที่ใช้ออกแบบจริงจากการตั้งค่า (รายการคำนวณ) {steel:[key], bolt:[grade], anc:{key,fya,futa}, fexx, fc} */
function materialTableHTML(sel){
  const n=v=>Number(v).toLocaleString('en-US'), S=sel||null; let k=0, h='<div class="mat-tbl">';
  const hd=t=>`<h4>${++k}) ${t}</h4>`;
  const st=STEEL_TABLE.filter(([key])=>!S||(S.steel||[]).includes(key));
  if(st.length){ h+=hd('เหล็กรูปพรรณและแผ่นเหล็ก (ksc = MPa × 10.197 · ksi × 70.307)')+'<table class="sp-table"><tr><th>วัสดุ</th><th>มาตรฐาน</th><th>F<sub>y</sub> t≤16 มม.</th><th>F<sub>y</sub> 16–40</th><th>F<sub>y</sub> &gt;40</th><th>F<sub>u</sub></th><th>การใช้งาน</th></tr>';
    st.forEach(([key,std,,u,a,b,c,fu,use])=>{ const m=STEEL_MAT[key]; h+=`<tr><td>${key.split(' (')[0]}</td><td>${std}</td><td>${n(m.Fy)}<br><span class="hint">${a} ${u}</span></td><td>${n(m.Fy40)}</td><td>${n(m.Fy100)}</td><td>${n(m.Fu)}<br><span class="hint">${fu} ${u}</span></td><td>${use}</td></tr>`; }); h+='</table>'; }
  const bg=Object.entries(BOLT_GRADES).filter(([g])=>!S||(S.bolt||[]).includes(g));
  if(bg.length){ h+=hd('Bolt (AISC J3.2: F<sub>nt</sub> = 0.75F<sub>u</sub>, F<sub>nv</sub> = 0.45F<sub>u</sub> (N) / 0.563F<sub>u</sub> (X))')+'<table class="sp-table"><tr><th>เกรด</th><th>F<sub>u</sub></th><th>F<sub>nt</sub></th><th>F<sub>nv</sub></th></tr>';
    bg.forEach(([g,v])=>{ h+=`<tr><td>${g}</td><td>${n(v.Fu)}</td><td>${n(v.Fnt)}</td><td>${n(v.Fnv)}</td></tr>`; }); h+='</table>'; }
  const am=ANCHOR_MAT_TH.filter(a=>!S||(S.anc&&(a.key===S.anc.key||(Math.abs(a.fya-S.anc.fya)<=10&&Math.abs(a.futa-S.anc.futa)<=10))));
  if(am.length){ h+=hd('Anchor (ACI 17: f<sub>uta</sub> ≤ min(1.9f<sub>ya</sub>, 8,790 ksc))')+'<table class="sp-table"><tr><th>วัสดุ</th><th>มาตรฐาน</th><th>f<sub>ya</sub></th><th>f<sub>uta</sub></th></tr>';
    am.forEach(a=>{ h+=`<tr><td>${a.key}</td><td>${a.std}</td><td>${n(a.fya)}<br><span class="hint">${a.raw[0]} ${a.unit}</span></td><td>${n(a.futa)}<br><span class="hint">${a.raw[1]} ${a.unit}</span></td></tr>`; }); h+='</table>'; }
  else if(S&&S.anc){ h+=hd('Anchor (ACI 17)')+`<table class="sp-table"><tr><th>วัสดุ</th><th>f<sub>ya</sub></th><th>f<sub>uta</sub></th></tr><tr><td>${S.anc.key||'ตามที่ตั้งค่า'}</td><td>${n(S.anc.fya)}</td><td>${n(S.anc.futa)}</td></tr></table>`; }
  const el=Object.entries(ELECTRODES).filter(([,v])=>!S||(S.fexx&&Math.abs(v-S.fexx)<1));
  if(el.length){ h+=hd('ลวดเชื่อม')+'<table class="sp-table"><tr><th>ลวดเชื่อม</th><th>F<sub>EXX</sub> (ksc)</th></tr>'; el.forEach(([key,v])=>{ h+=`<tr><td>${key.split(' (')[0]}</td><td>${n(v)}</td></tr>`; }); h+='</table>'; }
  const cr=!S?CONCRETE_TH:(S.fc>0?[[S.fc,(CONCRETE_TH.find(([c])=>c===S.fc)||[0,r10(S.fc*1.15)])[1]]]:[]);
  if(cr.length){ h+=hd('คอนกรีต (f\'c ทรงกระบอก ↔ ลูกบาศก์ 15 ซม. โดยประมาณ)')+'<table class="sp-table"><tr><th>f\'c ทรงกระบอก (ksc)</th><th>≈ ลูกบาศก์ (ksc)</th><th>E<sub>c</sub> = 15,100√f\'c (ksc)</th></tr>';
    cr.forEach(([c,q])=>{ h+=`<tr><td>${c}</td><td>${q}</td><td>${n(r10(15100*Math.sqrt(c)))}</td></tr>`; }); h+='</table>'; }
  h+=`<p class="hint">${S?'แสดงเฉพาะวัสดุที่ใช้ออกแบบจริงตามการตั้งค่า · ':''}หมายเหตุ: ใช้ค่าต่ำสุดตามมาตรฐาน · ตรวจกับเอกสาร มอก. ฉบับล่าสุดและใบรับรองวัสดุ (Mill certificate) ของโครงการ · เหล็กข้ออ้อยใช้เป็น Anchor ให้ตรวจ A<sub>se</sub> ตามพื้นที่หน้าตัดระบุ</p></div>`;
  return h;
}
const BOLT_DIA = {M12:1.2, M16:1.6, M20:2.0, M22:2.2, M24:2.4};
const PLATE_T = [0.6,0.8,0.9,1.0,1.2,1.6,1.9,2.0,2.2,2.5,2.8,3.2,3.6,4.0,5.0];   // cm
const WELD_W  = [0.3,0.4,0.5,0.6,0.8,1.0,1.2];                                   // cm

/* ---------------- Section database (mm) ---------------- */
const SECTION_DIMS = [
  // H-beam (JIS G3192): d, bf, tw, tf
  ['H-100x50x5x7','H',100,50,5,7],['H-100x100x6x8','H',100,100,6,8],['H-125x60x6x8','H',125,60,6,8],
  ['H-125x125x6.5x9','H',125,125,6.5,9],['H-150x75x5x7','H',150,75,5,7],['H-150x100x6x9','H',148,100,6,9],
  ['H-150x150x7x10','H',150,150,7,10],['H-175x90x5x8','H',175,90,5,8],['H-175x175x7.5x11','H',175,175,7.5,11],
  ['H-200x100x5.5x8','H',200,100,5.5,8],['H-200x150x6x9','H',194,150,6,9],['H-200x200x8x12','H',200,200,8,12],
  ['H-250x125x6x9','H',250,125,6,9],['H-250x250x9x14','H',250,250,9,14],['H-300x150x6.5x9','H',300,150,6.5,9],
  ['H-300x300x10x15','H',300,300,10,15],['H-350x175x7x11','H',350,175,7,11],['H-400x200x8x13','H',400,200,8,13],
  // Channel (JIS): d, bf, tw, tf
  ['C-75x40x5x7','C',75,40,5,7],['C-100x50x5x7.5','C',100,50,5,7.5],['C-125x65x6x8','C',125,65,6,8],
  ['C-150x75x6.5x10','C',150,75,6.5,10],['C-180x75x7x10.5','C',180,75,7,10.5],['C-200x80x7.5x11','C',200,80,7.5,11],
  ['C-250x90x9x13','C',250,90,9,13],
  // Square tube (STKR): b, t
  ['□-50x50x2.3','RHS',50,2.3],['□-50x50x3.2','RHS',50,3.2],['□-75x75x3.2','RHS',75,3.2],['□-100x100x3.2','RHS',100,3.2],
  ['□-100x100x4.5','RHS',100,4.5],['□-125x125x4.5','RHS',125,4.5],['□-150x150x4.5','RHS',150,4.5],['□-150x150x6','RHS',150,6],
  ['□-200x200x6','RHS',200,6],['□-200x200x9','RHS',200,9],
  // Equal angle: b, t
  ['L-40x40x4','L',40,4],['L-50x50x5','L',50,5],['L-65x65x6','L',65,6],['L-75x75x6','L',75,6],['L-75x75x9','L',75,9],
  ['L-90x90x10','L',90,10],['L-100x100x10','L',100,10],
  // Round bar / threaded rod (tension only): dia
  ['RB-12','ROD',12],['RB-16','ROD',16],['RB-20','ROD',20],['RB-25','ROD',25],
];

function rectProps(rects){ // rects: [x0,y0,w,h] in cm → A, centroid, Ix, Iy, Ixy about centroid
  let A=0,Sx=0,Sy=0; rects.forEach(([x,y,w,h])=>{const a=w*h;A+=a;Sx+=a*(x+w/2);Sy+=a*(y+h/2);});
  const xc=Sx/A, yc=Sy/A; let Ix=0,Iy=0,Ixy=0;
  rects.forEach(([x,y,w,h])=>{const a=w*h,dx=x+w/2-xc,dy=y+h/2-yc;Ix+=w*h*h*h/12+a*dy*dy;Iy+=h*w*w*w/12+a*dx*dx;Ixy+=a*dx*dy;});
  return {A,xc,yc,Ix,Iy,Ixy};
}

function sectionProps(row){
  const [name,type]=row; const p={name,type};
  if(type==='H'||type==='C'){
    const d=row[2]/10,bf=row[3]/10,tw=row[4]/10,tf=row[5]/10, h=d-2*tf, ho=d-tf;
    Object.assign(p,{d,bf,tw,tf,h,ho});
    p.A = 2*bf*tf + h*tw;
    p.Ix = (bf*d**3 - (bf-tw)*h**3)/12;
    p.Zx = bf*tf*(d-tf) + tw*h*h/4;
    p.J = (2*bf*tf**3 + ho*tw**3)/3;
    if(type==='H'){
      p.Iy = 2*tf*bf**3/12 + h*tw**3/12;
      p.Zy = tf*bf*bf/2 + h*tw*tw/4;
      p.Cw = p.Iy*ho*ho/4; p.c = 1.0;
    } else {
      const xb=(2*bf*tf*(bf/2) + h*tw*(tw/2))/p.A;
      p.xbar=xb;
      p.Iy = 2*(tf*bf**3/12 + bf*tf*(bf/2-xb)**2) + h*tw**3/12 + h*tw*(xb-tw/2)**2;
      const bp=bf-tw/2; p.Cw = tf*bp**3*ho*ho/12*(3*bp*tf+2*ho*tw)/(6*bp*tf+ho*tw);
      p.c = (ho/2)*Math.sqrt(p.Iy/p.Cw);
      p.Zy = null;
    }
    p.Sx = p.Ix/(d/2); p.rx=Math.sqrt(p.Ix/p.A); p.ry=Math.sqrt(p.Iy/p.A);
    p.rts = Math.sqrt(Math.sqrt(p.Iy*p.Cw)/p.Sx);
    p.rmin = p.ry; p.Aw = d*tw; p.depth=d; p.width=bf;
  } else if(type==='RHS'){
    const b=row[2]/10,t=row[3]/10, bi=b-2*t;
    Object.assign(p,{d:b,bf:b,t});
    p.A = b*b-bi*bi; p.Ix=p.Iy=(b**4-bi**4)/12; p.Zx=p.Zy=(b**3-bi**3)/4; p.Sx=p.Ix/(b/2);
    p.J = t*(b-t)**3; p.rx=p.ry=p.rmin=Math.sqrt(p.Ix/p.A);
    p.hw = b-3*t; p.Aw = 2*p.hw*t; p.depth=b; p.width=b;
  } else if(type==='L'){
    const b=row[2]/10,t=row[3]/10; Object.assign(p,{b,t,d:b,bf:b});
    const r=rectProps([[0,0,b,t],[0,t,t,b-t]]);
    p.A=r.A; p.Ix=p.Iy=r.Ix;
    p.Imin=(r.Ix+r.Iy)/2-Math.sqrt(((r.Ix-r.Iy)/2)**2+r.Ixy**2);
    p.rx=p.ry=Math.sqrt(r.Ix/p.A); p.rmin=Math.sqrt(p.Imin/p.A); p.depth=b; p.width=b;
  } else if(type==='ROD'){
    const dd=row[2]/10; Object.assign(p,{dia:dd,d:dd,bf:dd});
    p.A=Math.PI*dd*dd/4; p.Ix=p.Iy=Math.PI*dd**4/64; p.rx=p.ry=p.rmin=dd/4; p.depth=dd; p.width=dd;
  }
  p.w = p.A*RHO*100;  // kg/m
  return p;
}
const SECTIONS = {}; SECTION_DIMS.forEach(r=>{ SECTIONS[r[0]] = sectionProps(r); });
/* v2.2: การวางหน้าตัด — 'major' ดัดรอบแกนหลัก (x-x, ค่าเดิม) | 'minor' ดัดรอบแกนรอง (y-y)
   คืนหน้าตัดที่หมุนแล้ว: Ix/Sx/Zx = ค่ารอบแกนที่รับดัดในระนาบวิเคราะห์ ; depth/width = มิติในระนาบ/นอกระนาบ (ใช้กับแผ่นเหล็ก DG1)
   หน้าตัดสมมาตร (□, L ด้านเท่า, เหล็กเส้น) คืนค่าเดิม */
function plasticZyC(sec){ // Zy ของรางน้ำ (C) — หาแกนสมดุลพลาสติกเชิงตัวเลข
  const {bf,tf,tw,h}=sec, rects=[[0,tf*2,bf],[0,h,tw]]; // [x0, ความสูงรวมของแถบ, ความกว้าง x]
  const A=sec.A, n=400, dx=bf/n; let acc=0, xp=0;
  for(let i=0;i<n;i++){ const x=(i+0.5)*dx; const hh=2*tf+(x<tw?h:0); acc+=hh*dx; if(acc>=A/2){ xp=x; break; } }
  let Z=0; for(let i=0;i<n;i++){ const x=(i+0.5)*dx; const hh=2*tf+(x<tw?h:0); Z+=hh*dx*Math.abs(x-xp); }
  return Z;
}
function orientSec(sec, axis){
  if(!sec||axis!=='minor'||!(sec.type==='H'||sec.type==='C')) return sec;
  if(sec._minor) return sec._minor;
  const c=sec.type==='H'?sec.bf/2:sec.bf-sec.xbar;
  const Sy=sec.Iy/c, Zy=sec.type==='H'?sec.Zy:plasticZyC(sec);
  const o=Object.assign({},sec,{axis:'minor',base:sec,Ix:sec.Iy,Iy:sec.Ix,Sx:Sy,Zx:Zy,Sy:sec.Sx,Zy:sec.Zx,rx:sec.ry,depth:sec.bf,width:sec.d,_minor:undefined});
  Object.defineProperty(sec,'_minor',{value:o,enumerable:false});
  return o;
}
function sectionsOfTypes(types){ return Object.values(SECTIONS).filter(s=>types.includes(s.type)).sort((a,b)=>a.w-b.w); }

/* ---------------- Linear solver ---------------- */
function solveLinear(K, F){
  const n=F.length, A=K.map((r,i)=>r.concat([F[i]]));
  for(let c=0;c<n;c++){
    let piv=c; for(let r=c+1;r<n;r++) if(Math.abs(A[r][c])>Math.abs(A[piv][c])) piv=r;
    if(Math.abs(A[piv][c])<1e-12) throw new Error('โครงสร้างไม่เสถียร (Unstable / singular stiffness)');
    [A[c],A[piv]]=[A[piv],A[c]];
    for(let r=c+1;r<n;r++){ const f=A[r][c]/A[c][c]; if(f) for(let k=c;k<=n;k++) A[r][k]-=f*A[c][k]; }
  }
  const x=new Array(n).fill(0);
  for(let r=n-1;r>=0;r--){ let s=A[r][n]; for(let k=r+1;k<n;k++) s-=A[r][k]*x[k]; x[r]=s/A[r][r]; }
  return x;
}

/* ---------------- 2D frame analysis ----------------
   model = {nodes:[{id,x,y}], members:[{id,i,j,sec,kind:'frame'|'truss',group}],
            supports:{nodeId:[ux,uy,rz]}, }
   loadCase = {nodal:[{node,Fx,Fy,Mz}], udl:[{member,wy}], mload:[...] }  (wy global, kg/cm, − = ลง)
   v2.5 mload = {member, type:'P'|'U', dir:'G'|'GX'|'GY'|'L1'|'L2', v, a, b}
     type P: v = แรง (kg) ที่ระยะ a (cm จากปลาย i) · type U: v = แรงแผ่ (kg/cm) ช่วง a..b (cm)
     dir G = แรงโน้มถ่วง (+ ลง), GX = แกน X โลก (+ ขวา), GY = แกน Y โลก (+ ขึ้น),
         L1 = ตามแกนชิ้นส่วน (+ จาก i ไป j), L2 = ตั้งฉากแกนชิ้นส่วน (+ ตามแกน y เฉพาะที่ = หมุน +90° จากแกน i→j)
     แรงยึดปลาย (Fixed-end) ของแรงจุด: M_i = P a b²/L², M_j = −P a² b/L², R_i = P b²(3a+b)/L³, R_j = P a²(a+3b)/L³
     แรงแผ่บางช่วง = อินทิเกรตสูตรแรงจุดด้วย Gauss 2 จุด (ฟังก์ชันกำลังสาม → ได้ค่าแม่นตรง) */
function analyze(model, lc){
  const idx={}; model.nodes.forEach((nd,k)=>idx[nd.id]=k);
  const nN=model.nodes.length, ndof=3*nN;
  const K=Array.from({length:ndof},()=>new Array(ndof).fill(0)); const F=new Array(ndof).fill(0);
  const hasFrame=new Array(nN).fill(false);
  const mem=model.members.map(m=>{
    const a=model.nodes[idx[m.i]], b=model.nodes[idx[m.j]];
    const dx=b.x-a.x, dy=b.y-a.y, L=Math.hypot(dx,dy), c=dx/L, s=dy/L;
    const A=m.sec.A, I=(m.kind==='truss')?0:m.sec.Ix;
    if(m.kind!=='truss'){ hasFrame[idx[m.i]]=true; hasFrame[idx[m.j]]=true; }
    const EA=E*A/L, k12=12*E*I/L**3, k6=6*E*I/L**2, k4=4*E*I/L, k2=2*E*I/L;
    const kl=[[EA,0,0,-EA,0,0],[0,k12,k6,0,-k12,k6],[0,k6,k4,0,-k6,k2],[-EA,0,0,EA,0,0],[0,-k12,-k6,0,k12,-k6],[0,k6,k2,0,-k6,k4]];
    const T=[[c,s,0,0,0,0],[-s,c,0,0,0,0],[0,0,1,0,0,0],[0,0,0,c,s,0],[0,0,0,-s,c,0],[0,0,0,0,0,1]];
    const dofs=[3*idx[m.i],3*idx[m.i]+1,3*idx[m.i]+2,3*idx[m.j],3*idx[m.j]+1,3*idx[m.j]+2];
    // kg = Tᵀ kl T
    const kg=Array.from({length:6},()=>new Array(6).fill(0));
    for(let p=0;p<6;p++)for(let q=0;q<6;q++){let v=0;for(let r=0;r<6;r++)for(let t=0;t<6;t++)v+=T[r][p]*kl[r][t]*T[t][q];kg[p][q]=v;}
    for(let p=0;p<6;p++)for(let q=0;q<6;q++)K[dofs[p]][dofs[q]]+=kg[p][q];
    return {m,L,c,s,kl,T,dofs,px:0,py:0,eq:[0,0,0,0,0,0],ld:[]};
  });
  // member loads → local components (px ตามแกน, py ตั้งฉาก) + แรงยึดปลายเทียบเท่า
  const toLocal=(me,dir,v)=>{ let gx=0,gy=0;
    if(dir==='L1') return [v,0]; if(dir==='L2') return [0,v];
    if(dir==='GX') gx=v; else if(dir==='GY') gy=v; else gy=-v;   // 'G' = แรงโน้มถ่วง + ลง
    return [me.c*gx+me.s*gy, -me.s*gx+me.c*gy]; };
  const ptEq=(L,a,px,py,truss)=>{ const b=L-a;
    return truss?[px*b/L, py*b/L, 0, px*a/L, py*a/L, 0]
      :[px*b/L, py*b*b*(3*a+b)/L**3, py*a*b*b/(L*L), px*a/L, py*a*a*(a+3*b)/L**3, -py*a*a*b/(L*L)]; };
  const addLoad=(me,type,dir,v,a,b)=>{
    const L=me.L, truss=me.m.kind==='truss'; a=Math.min(L,Math.max(0,a||0));
    const [px,py]=toLocal(me,dir,v); let eq;
    if(type==='P'){ eq=ptEq(L,a,px,py,truss); me.ld.push({type:'P',a,px,py}); }
    else { b=Math.min(L,Math.max(a,(b===undefined||b===null)?L:b)); if(b-a<1e-9) return;
      const m=(a+b)/2, h=(b-a)/2, g=h/Math.sqrt(3), e1=ptEq(L,m-g,px,py,truss), e2=ptEq(L,m+g,px,py,truss);
      eq=e1.map((v1,k)=>(v1+e2[k])*h); me.ld.push({type:'U',a,b,px,py}); }
    for(let k=0;k<6;k++) me.eq[k]+=eq[k];
  };
  (lc.udl||[]).forEach(u=>{ const me=mem.find(z=>z.m.id===u.member); if(!me) return; addLoad(me,'U','GY',u.wy,0,me.L); });
  (lc.mload||[]).forEach(u=>{ const me=mem.find(z=>z.m.id===u.member); if(!me||!u.v) return; addLoad(me,u.type==='P'?'P':'U',u.dir||'G',u.v,u.a,u.b); });
  mem.forEach(me=>{ for(let p=0;p<6;p++){ let v=0; for(let r=0;r<6;r++) v+=me.T[r][p]*me.eq[r]; F[me.dofs[p]]+=v; } });
  (lc.nodal||[]).forEach(f=>{ const k=idx[f.node]; F[3*k]+=f.Fx||0; F[3*k+1]+=f.Fy||0; F[3*k+2]+=f.Mz||0; });
  // restraints (rotation of nodes with only truss members is restrained to avoid singularity)
  const fixed=new Array(ndof).fill(false);
  Object.entries(model.supports).forEach(([id,r])=>{ const k=idx[id]; r.forEach((v,d)=>{ if(v) fixed[3*k+d]=true; }); });
  hasFrame.forEach((h,k)=>{ if(!h) fixed[3*k+2]=true; });
  const free=[]; for(let d=0;d<ndof;d++) if(!fixed[d]) free.push(d);
  const Kff=free.map(r=>free.map(c=>K[r][c])), Ff=free.map(r=>F[r]);
  const uf=solveLinear(Kff,Ff); const u=new Array(ndof).fill(0); free.forEach((d,k)=>u[d]=uf[k]);
  // reactions R = K u − F at restrained dofs (only real supports reported)
  const reactions={};
  Object.keys(model.supports).forEach(id=>{ const k=idx[id]; const R=[0,0,0];
    for(let d=0;d<3;d++){ const g=3*k+d; let v=-F[g]; for(let q=0;q<ndof;q++) v+=K[g][q]*u[q]; R[d]=model.supports[id][d]?v:0; }
    reactions[id]={Rx:R[0],Ry:R[1],Mz:R[2]}; });
  // member end forces (local) & internal diagrams
  const members={};
  mem.forEach(me=>{
    const dg=me.dofs.map(d=>u[d]); const dl=me.T.map(row=>row.reduce((s,v,q)=>s+v*dg[q],0));
    const f=me.kl.map(row=>row.reduce((s,v,q)=>s+v*dl[q],0)).map((v,k)=>v-me.eq[k]);
    const nS=24, pts=[]; let Mmax=0,Vmax=0,Nmax=-1e30,Nmin=1e30;
    // จุดคำนวณ: แบ่ง 24 ช่วง + ตำแหน่งแรงจุด (ซ้าย/ขวา) และขอบแรงแผ่
    const xs=[]; for(let k=0;k<=nS;k++) xs.push(me.L*k/nS);
    me.ld.forEach(l=>{ if(l.type==='P'){ xs.push(l.a); if(l.a<me.L) xs.push(Math.min(me.L,l.a+1e-6)); } else { xs.push(l.a,l.b); } });
    const xu=[...new Set(xs.map(x=>+x.toFixed(7)))].sort((p,q)=>p-q);
    const truss=me.m.kind==='truss';
    xu.forEach(x=>{
      let N=-f[0], V=f[1], M=truss?0:(f[1]*x-f[2]);
      me.ld.forEach(l=>{
        if(l.type==='P'){ if(x>l.a+1e-9){ N-=l.px; V+=l.py; if(!truss) M+=l.py*(x-l.a); } }
        else { const sg=Math.min(Math.max(x-l.a,0),l.b-l.a); if(sg>0){ N-=l.px*sg; V+=l.py*sg; if(!truss) M+=l.py*sg*(x-l.a-sg/2); } }
      });
      pts.push({x,N,V,M}); if(Math.abs(M)>Math.abs(Mmax)) Mmax=M; if(Math.abs(V)>Math.abs(Vmax)) Vmax=V; Nmax=Math.max(Nmax,N); Nmin=Math.min(Nmin,N); });
    members[me.m.id]={id:me.m.id,L:me.L,c:me.c,s:me.s,f,pts,Mmax,Vmax:(me.m.kind==='truss')?0:Vmax,Nmax,Nmin,
      Mi:-f[2], Mj:f[5], kind:me.m.kind};
  });
  const disp={}; model.nodes.forEach((nd,k)=>disp[nd.id]={ux:u[3*k],uy:u[3*k+1],rz:u[3*k+2]});
  return {disp,reactions,members};
}

/* ---------------- Templates (geometry from user sketch) ---------------- */
const TEMPLATES = {
  T1:{grp:'gen',name:'แบบ 1 — แขนยื่นยึดผนัง + เหล็กยึดรั้ง (Tie) ด้านบน', mount:'wall',
      params:[['L1','ระยะผนัง → จุดต่อ Tie (L1)',60],['L2','ระยะจุดต่อ Tie → จุดรับแรง (L2)',30],['H','ระยะดิ่งระหว่างจุดยึดบน–ล่าง (H)',50]],
      groups:{arm:'แขน (Arm)',brace:'เหล็กยึดรั้ง (Tie)'}, rootOpt:true, rootDefault:'pin'},
  T2:{grp:'gen',name:'แบบ 2 — แขนยื่นยึดผนัง (Cantilever)', mount:'wall',
      params:[['L','ความยาวแขนยื่น (L)',60]], groups:{arm:'แขน (Arm)'}, rootOpt:false, rootDefault:'fix'},
  T3:{grp:'gen',name:'แบบ 3 — แขนยื่น + ค้ำยัน (Knee Brace) ด้านล่าง', mount:'wall',
      params:[['L1','ระยะผนัง → จุดต่อค้ำยัน (L1)',50],['L2','ระยะจุดต่อค้ำยัน → จุดรับแรง (L2)',30],['H','ระยะดิ่งจุดยึดค้ำยันใต้แขน (H)',50]],
      groups:{arm:'แขน (Arm)',brace:'ค้ำยัน (Strut)'}, rootOpt:true, rootDefault:'fix'},
  T4:{grp:'gen',name:'แบบ 4 — เสาตั้งพื้น + แขนยื่น (รูป Γ)', mount:'floor',
      params:[['H','ความสูงเสา (H)',150],['L','ความยาวแขนยื่น (L)',60]], groups:{post:'เสา (Post)',arm:'แขน (Arm)'}, rootOpt:true, rootDefault:'fix'},
  T5:{grp:'gen',name:'แบบ 5 — เสาตั้งพื้นรูปตัว T (แขนสองข้าง)', mount:'floor',
      params:[['H','ความสูงเสา (H)',150],['L1','แขนซ้าย (L1)',50],['L2','แขนขวา (L2)',50]], groups:{post:'เสา (Post)',arm:'แขน (Arm)'}, rootOpt:true, rootDefault:'fix'},
  /* v2.9.3 แบบ 6 ตามสเก็ตช์ผู้ใช้ "Support ท่อดับเพลิงหลังโครงหลังคา" — ผู้ใช้ยืนยันว่ายึดกับคานคอนกรีต (คานปูน):
     แผ่นยึดข้างคาน คสล. ด้วย Anchor (ตรวจ ACI 318-25 บทที่ 17) (A) → แขนบนสั้น AB → เสาสั้น BC (ลึก H) → แขนล่าง C–E–P–T (P = จุดแขวนท่อ, ระยะจากผนัง L ปรับได้)
     + ค้ำยันเฉียง BE · เชื่อมในโรงงานทุกจุด (โครงแข็ง) · หน้าตัดตั้งต้นเหล็กรางน้ำ C-100×50×5×7.5 · แผ่น 15×15×0.6 cm */
  /* v2.9.4 ผู้ใช้สั่งตัดแขนบน AB → แผ่นยึดเชื่อมติดเสา BC โดยตรง (เสาวางชิดผิวคาน) และกำหนดตำแหน่งแผ่นบนเสาได้ (a = ยอดเสา B → กึ่งกลางแผ่น A) */
  T6:{grp:'fire',name:'แบบ 6 — ท่อดับเพลิง: เสาสั้นยึดข้างคานคอนกรีต + แขนยื่น + ค้ำยัน', mount:'wall',
      params:[['a','ตำแหน่งแผ่นยึด: ยอดเสา B → กึ่งกลางแผ่น A (a)',10,0],['H','ความลึกเสาสั้น (H)',30],['Lb','ระยะเสาสั้น → ปลายค้ำยัน (Lb)',36],['L','ระยะผิวคาน → จุดแขวนท่อ = ปลายแขน (L)',70]],
      groups:{arm:'แขนยื่นถึงจุดแขวน P (หน้าตัด/วัสดุเดียวกันตลอด)',post:'เสาสั้น (Post)',brace:'ค้ำยันเฉียง (Brace)'}, rootOpt:false, rootDefault:'fix',
      defSec:{arm:'C-100x50x5x7.5',post:'C-100x50x5x7.5',brace:'C-100x50x5x7.5'},
      plateDef:{sp_pB:25,sp_pN:20,sp_ptp:0.9,sp_pn:2,sp_ha:20,sp_cedge:10}, pipe:true, mountPos:true, mountDef:[{type:'rcBeam',b:20,h:40}]},
  /* v2.10.0 แบบ 7 — Trapeze hanger ท่อดับเพลิง/ท่อทั่วไป (NFPA 13 · MSS SP-58): เหล็กเส้นเกลียว 2 เส้นแขวนจากใต้พื้น/คาน คสล. (แผ่นยึดใต้พื้น face 'ceil' → Anchor รับแรงดึง)
     + คานเหล็ก C/L/H รับท่อ 1–2 ท่อ · เหล็กแขวนรับแรงดึงอย่างเดียว (truss) · จุด B มีจุดค้ำกันโยกด้านข้าง (ระบบ sway brace แบบ 8) */
  /* v2.10.3 แผ่นตั้งต้น 15×20 cm: Anchor 2 ดอกห่าง 10 cm ≥ s_min = 6d_a (M12 = 7.2 cm, ACI 318-25 ตาราง 17.9.2(a)) — เดิม 15×15 ห่างเพียง 5 cm */
  T7:{grp:'fire',name:'แบบ 7 — Trapeze hanger: เหล็กแขวน 2 เส้นจากใต้พื้น + คานรับท่อ', mount:'ceil',
      params:[['S','ระยะห่างเหล็กแขวน ซ้าย–ขวา (S)',80],['H','ความยาวเหล็กแขวน ใต้พื้น → คาน (H)',60],['a1','เหล็กแขวนซ้าย → ท่อ 1 (a1)',25],['a2','เหล็กแขวนซ้าย → ท่อ 2 (a2)',55]],
      groups:{arm:'คาน Trapeze (รับท่อ)',rod:'เหล็กแขวน (Hanger rod)'}, rootOpt:false, rootDefault:'pin',
      defSec:{arm:'C-100x50x5x7.5',rod:'RB-12'}, loadKeys:[['P','P1 (ท่อ 1, จุด P)'],['P2','P2 (ท่อ 2, จุด Q)']],
      plateDef:{sp_pB:15,sp_pN:20,sp_ptp:0.9,sp_pn:1,sp_ha:15,sp_cedge:20}, pipe:true, nfTrap:true, mountDef:[{type:'rcWall'},{type:'rcWall'}]},
  /* v2.10.0 แบบ 8 — Seismic sway brace (NFPA 13 บทค้ำยันแผ่นดินไหว): เหล็กแขวนดิ่ง A–P + ค้ำยันเฉียง D–P ขึ้นไปยึดใต้พื้น
     แรงราบ F_pw = C_p·W_p (W_p = 1.15 × ท่อเต็มน้ำในระยะอิทธิพล) · มุมค้ำยันจากแนวดิ่ง ≥ 30° · l/r ≤ 300 */
  T8:{grp:'fire',name:'แบบ 8 — Sway brace: เหล็กแขวน + ค้ำยันเฉียงกันแผ่นดินไหว (NFPA 13)', mount:'ceil',
      params:[['H','ความยาวเหล็กแขวน ใต้พื้น → ท่อ (H)',60],['Lb','ระยะราบ เหล็กแขวน → จุดยึดค้ำยัน (Lb)',60]],
      groups:{rod:'เหล็กแขวน (Hanger rod)',brace:'ค้ำยันเฉียง (Sway brace)'}, rootOpt:false, rootDefault:'pin',
      defSec:{rod:'RB-12',brace:'L-50x50x5'}, loadKeys:[['P','P (จุดยึดท่อ, จุด P)']],
      plateDef:{sp_pB:15,sp_pN:20,sp_ptp:0.9,sp_pn:1,sp_ha:15,sp_cedge:20}, pipe:true, sway:true, mountDef:[{type:'rcWall'},{type:'rcWall'}]},
  /* v2.10.0 แบบ 9 — Pipe rack โครงรูป ∏ (ท่อสตีม/ท่อร้อน): เสา 2 ต้น + คาน · ท่อวางบนคาน 3 ตำแหน่ง · แรงราบในระนาบ = แรงกันข้าง (guide)/แรงเสียดทาน
     แรงตามแนวท่อ (นอกระนาบ) ตรวจเสาดัดแกนรองแยก (support-pipe.js) */
  T9:{grp:'steam',name:'แบบ 9 — Pipe rack รูป ∏: เสา 2 ต้น + คาน (ท่อสตีม/ท่อร้อน)', mount:'floor',
      params:[['H','ความสูงเสา (H)',150],['S','ระยะห่างเสา (S)',120],['a1','เสาซ้าย → ท่อ 1 (a1)',30],['a2','เสาซ้าย → ท่อ 2 (a2)',60],['a3','เสาซ้าย → ท่อ 3 (a3)',90]],
      groups:{post:'เสา (Post)',arm:'คาน (Beam)'}, rootOpt:true, rootDefault:'fix',
      defSec:{post:'H-150x150x7x10',arm:'H-150x75x5x7'}, loadKeys:[['P','P1 (ท่อ 1)'],['P2','P2 (ท่อ 2)'],['P3','P3 (ท่อ 3)']],
      steam:true, mountDef:[{type:'rcWall'},{type:'rcWall'}]},
  /* v2.13.0 รูปแบบที่ก่อสร้างจริง (MSS SP-58 / NFPA 13) — ชุดเพิ่มงานท่อดับเพลิงและท่อสตีม */
  /* แบบ 10 — Wall bracket + ค้ำยัน (MSS SP-58 Type 32/33 ใช้คู่ Clevis/U-bolt) : เรขาคณิตเดียวกับแบบ 3 (base) แต่เป็นงานท่อ (มีชนิดท่อ + อุปกรณ์) หน้าตัดตั้งต้นเหล็กฉาก */
  T10:{grp:'fire',name:'แบบ 10 — Wall bracket ท่อดับเพลิง: แขนยื่นยึดผนัง/เสา + ค้ำยันเฉียง (MSS Type 32/33)', mount:'wall', base:'T3',
      params:[['L1','ระยะผนัง → จุดต่อค้ำยัน (L1)',40],['L2','ระยะจุดต่อค้ำยัน → ศูนย์ท่อ (L2)',10],['H','ระยะดิ่งจุดยึดค้ำยันใต้แขน (H)',40]],
      groups:{arm:'แขน (Bracket arm)',brace:'ค้ำยัน (Knee brace)'}, rootOpt:true, rootDefault:'fix',
      defSec:{arm:'L-65x65x6',brace:'L-50x50x5'}, plateDef:{sp_pB:15,sp_pN:20,sp_ptp:0.9,sp_pn:1,sp_ha:15,sp_cedge:20}, pipe:true, mountDef:[{type:'rcWall'},{type:'rcWall'}]},
  /* แบบ 11 — Clevis hanger แขวนเดี่ยว (MSS Type 1 + เหล็กเกลียว) จากใต้พื้น/ท้องคาน : เหล็กแขวนรับดึงอย่างเดียว · แรงราบที่ท่อให้ระบบ Sway brace (แบบ 8) รับ (จุด P ค้ำข้าง) */
  T11:{grp:'fire',name:'แบบ 11 — Clevis hanger แขวนเดี่ยว: เหล็กเกลียว 1 เส้นจากใต้พื้น (MSS Type 1 · NFPA 13)', mount:'ceil',
      params:[['H','ความยาวเหล็กแขวน ใต้พื้น → ศูนย์ท่อ (H)',50]],
      groups:{rod:'เหล็กแขวน (Hanger rod)'}, rootOpt:false, rootDefault:'pin',
      defSec:{rod:'RB-12'}, loadKeys:[['P','P (ท่อ, จุด P)']],
      plateDef:{sp_pB:15,sp_pN:15,sp_ptp:0.9,sp_pn:1,sp_ha:15,sp_cedge:20}, pipe:true, mountDef:[{type:'rcWall'}]},
  /* แบบ 12 — Riser clamp (MSS Type 8/42) วางบนพื้นรอบช่องเปิด : เหล็ก Clamp คู่ (คิด 1 ข้าง) ช่วง S วางบนแผ่นรองที่ A, D · ท่อ Riser ที่กึ่งกลาง (P) */
  T12:{grp:'fire',name:'แบบ 12 — Riser clamp ท่อยืน: เหล็ก Clamp วางบนพื้น 2 ข้างช่องเปิด (MSS Type 8/42)', mount:'floor',
      params:[['S','ระยะห่างจุดวาง Clamp ซ้าย–ขวา (S)',40]],
      groups:{arm:'เหล็ก Riser clamp (คิด 1 ข้าง)'}, rootOpt:false, rootDefault:'pin',
      defSec:{arm:'L-65x65x6'}, loadKeys:[['P','P (ท่อยืน ต่อ Clamp 1 ข้าง = ½ น้ำหนัก, จุด P)']],
      plateDef:{sp_pB:15,sp_pN:15,sp_ptp:0.9,sp_pn:1,sp_ha:15,sp_cedge:15}, pipe:true, mountDef:[{type:'rcWall'},{type:'rcWall'}]},
  /* แบบ 13 — Pipe rack 2 ชั้น (Two-tier rack) ท่อสตีม/ท่อร้อน : เสา 2 ต้น + คานล่างที่ H1 + คานบนที่ H · ท่อชั้นล่าง 1 ท่อ ชั้นบน 2 ท่อ */
  T13:{grp:'steam',name:'แบบ 13 — Pipe rack 2 ชั้น: เสา 2 ต้น + คาน 2 ระดับ (ท่อสตีม/ท่อร้อน)', mount:'floor',
      params:[['H','ความสูงเสา = คานบน (H)',200],['H1','ความสูงคานล่าง (H1)',100],['S','ระยะห่างเสา (S)',120],['a1','เสาซ้าย → ท่อชั้นล่าง (a1)',60],['a2','เสาซ้าย → ท่อบน 1 (a2)',40],['a3','เสาซ้าย → ท่อบน 2 (a3)',80]],
      groups:{post:'เสา (Post)',arm:'คาน 2 ชั้น (Beam)'}, rootOpt:true, rootDefault:'fix',
      defSec:{post:'H-150x150x7x10',arm:'H-150x75x5x7'}, loadKeys:[['P','P1 (ท่อชั้นล่าง)'],['P2','P2 (ท่อชั้นบน 1)'],['P3','P3 (ท่อชั้นบน 2)']],
      steam:true, mountDef:[{type:'rcWall'},{type:'rcWall'}]},
  /* แบบ 14 — Spring hanger trapeze ท่อสตีม (MSS Type 51/52 Variable spring) : เรขาคณิตเดียวกับแบบ 7 (base) · อุปกรณ์ตั้งต้น = Spring + ตรวจ variability ≤ 25 % */
  T14:{grp:'steam',name:'แบบ 14 — Spring hanger trapeze ท่อสตีม: สปริงแขวน 2 ชุด + คานรับท่อ (MSS Type 51/52)', mount:'ceil', base:'T7',
      params:[['S','ระยะห่างสปริงแขวน ซ้าย–ขวา (S)',100],['H','ระยะใต้พื้น → คาน (H)',80],['a1','สปริงซ้าย → ท่อ 1 (a1)',35],['a2','สปริงซ้าย → ท่อ 2 (a2)',65]],
      groups:{arm:'คาน Trapeze (รับท่อ)',rod:'เหล็กแขวน + สปริง (Hanger rod)'}, rootOpt:false, rootDefault:'pin',
      defSec:{arm:'C-125x65x6x8',rod:'RB-16'}, loadKeys:[['P','P1 (ท่อ 1, จุด P)'],['P2','P2 (ท่อ 2, จุด Q)']],
      plateDef:{sp_pB:15,sp_pN:20,sp_ptp:1.2,sp_pn:1,sp_ha:15,sp_cedge:20}, steam:true, mountDef:[{type:'rcWall'},{type:'rcWall'}]},
  /* ===== v2.14.0 กลุ่ม 💧 งานท่อน้ำประปา — รูปแบบที่ใช้ในงานประปาอาคารในไทย (ข้อกำหนดงานระบบประปา หมวดการแขวนโยงท่อ §20 · MSS SP-58)
     ทุกแบบใช้เรขาคณิต/โมเดลของแบบเดิม (base) · น้ำหนัก = ท่อเหล็กเต็มน้ำ × ระยะแขวน (ไม่ใช้ชุด NFPA 13) · water:true */
  T15:{grp:'water',name:'แบบ 15 — ท่อประปาริมผนัง: แขนยื่นเหล็กราง C + แคลมป์/ยูโบลท์ (MSS Type 24/26)', mount:'wall', base:'T2',
      params:[['L','ระยะผิวผนัง → ศูนย์ท่อ (L)',20]], groups:{arm:'แขน (Bracket arm)'}, rootOpt:false, rootDefault:'fix',
      defSec:{arm:'C-75x40x5x7'}, plateDef:{sp_pB:12,sp_pN:15,sp_ptp:0.6,sp_pn:1,sp_ha:15,sp_cedge:15}, pipe:true, water:true, dev:'ubolt', mountDef:[{type:'rcWall'}]},
  T16:{grp:'water',name:'แบบ 16 — ท่อประปาแขวนเดี่ยว: Clevis/Swing hanger + เหล็กเกลียวจากใต้พื้น (MSS Type 1 · §20.4)', mount:'ceil', base:'T11',
      params:[['H','ความยาวเหล็กแขวน ใต้พื้น → ศูนย์ท่อ (H)',40]], groups:{rod:'เหล็กแขวน (Hanger rod)'}, rootOpt:false, rootDefault:'pin',
      defSec:{rod:'RB-12'}, loadKeys:[['P','P (ท่อ, จุด P)']], plateDef:{sp_pB:12,sp_pN:12,sp_ptp:0.6,sp_pn:1,sp_ha:12,sp_cedge:20}, pipe:true, water:true, dev:'hanger', mountDef:[{type:'rcWall'}]},
  T17:{grp:'water',name:'แบบ 17 — สาแหรก (Trapeze) + ชะเนาะ: ท่อประปาหลายเส้นขนาน แขวนใต้พื้น (§20)', mount:'ceil', base:'T7',
      params:[['S','ระยะห่างเหล็กแขวน ซ้าย–ขวา (S)',60],['H','ความยาวเหล็กแขวน ใต้พื้น → คาน (H)',50],['a1','เหล็กแขวนซ้าย → ท่อ 1 (a1)',18],['a2','เหล็กแขวนซ้าย → ท่อ 2 (a2)',42]],
      groups:{arm:'คานสาแหรก (รับท่อ)',rod:'เหล็กแขวน + ชะเนาะ (Hanger rod)'}, rootOpt:false, rootDefault:'pin',
      defSec:{arm:'C-75x40x5x7',rod:'RB-12'}, loadKeys:[['P','P1 (ท่อ 1, จุด P)'],['P2','P2 (ท่อ 2, จุด Q)']],
      plateDef:{sp_pB:12,sp_pN:15,sp_ptp:0.6,sp_pn:1,sp_ha:12,sp_cedge:20}, pipe:true, water:true, dev:'ubolt', mountDef:[{type:'rcWall'},{type:'rcWall'}]},
  T18:{grp:'water',name:'แบบ 18 — Riser clamp ท่อประปายืน: Clamp วางบนพื้นทุกชั้น (§20.1 · MSS Type 8/42)', mount:'floor', base:'T12',
      params:[['S','ระยะห่างจุดวาง Clamp ซ้าย–ขวา (S)',30]], groups:{arm:'เหล็ก Riser clamp (คิด 1 ข้าง)'}, rootOpt:false, rootDefault:'pin',
      defSec:{arm:'C-75x40x5x7'}, loadKeys:[['P','P (ท่อยืน ต่อ Clamp 1 ข้าง = ½ น้ำหนัก, จุด P)']],
      plateDef:{sp_pB:12,sp_pN:12,sp_ptp:0.6,sp_pn:1,sp_ha:12,sp_cedge:15}, pipe:true, water:true, mountDef:[{type:'rcWall'},{type:'rcWall'}]},
  T19:{grp:'water',name:'แบบ 19 — Pipe stand ท่อประปา/ท่อปั๊มบนพื้น/ดาดฟ้า: เสาท่อเหลี่ยม + แขนรูป Γ (MSS Type 38)', mount:'floor', base:'T4',
      params:[['H','ความสูงเสา พื้น → ใต้ท่อ (H)',60],['L','ความยาวแขนยื่น → ศูนย์ท่อ (L)',25]], groups:{post:'เสา (Post)',arm:'แขน (Arm)'}, rootOpt:true, rootDefault:'fix',
      defSec:{post:'□-75x75x3.2',arm:'□-50x50x3.2'}, plateDef:{sp_pB:15,sp_pN:15,sp_ptp:0.9,sp_pn:1,sp_ha:15,sp_cedge:15}, pipe:true, water:true, dev:'ubolt', mountDef:[{type:'rcWall'}]},
  T20:{grp:'water',name:'แบบ 20 — ท่อเมนประปาขนาดใหญ่ริมผนัง: แขนยื่น + ค้ำยันเฉียง (MSS Type 33)', mount:'wall', base:'T3',
      params:[['L1','ระยะผนัง → จุดต่อค้ำยัน (L1)',35],['L2','ระยะจุดต่อค้ำยัน → ศูนย์ท่อ (L2)',10],['H','ระยะดิ่งจุดยึดค้ำยันใต้แขน (H)',35]],
      groups:{arm:'แขน (Bracket arm)',brace:'ค้ำยัน (Knee brace)'}, rootOpt:true, rootDefault:'fix',
      defSec:{arm:'C-100x50x5x7.5',brace:'L-50x50x5'}, plateDef:{sp_pB:15,sp_pN:20,sp_ptp:0.9,sp_pn:1,sp_ha:15,sp_cedge:20}, pipe:true, water:true, dev:'ubolt', mountDef:[{type:'rcWall'},{type:'rcWall'}]},
  /* ===== v2.14.0 กลุ่ม 🏭 Pipe Rack — โครงรับท่อในโรงงาน/อาคาร (Process Industry Practices PIP STC01015 · ASCE 7 · AISC 360-22)
     ท่อวางบนคานพร้อม Shoe/Guide/Stop (MSS SP-58 Type 35/36/37) · แรงเสียดทาน μ = 0.3 (เหล็ก–เหล็ก) / 0.1 (PTFE) · rack:true */
  T21:{grp:'rack',name:'แบบ 21 — Pipe rack เสาเดี่ยวแขนยื่นข้างเดียว (Cantilever / Γ rack)', mount:'floor', base:'T4',
      params:[['H','ความสูงเสา = ระดับคานรับท่อ (H)',250],['L','ความยาวแขนยื่น (L)',90]], groups:{post:'เสา (Post)',arm:'แขนรับท่อ (Arm)'}, rootOpt:true, rootDefault:'fix',
      defSec:{post:'H-150x150x7x10',arm:'H-150x75x5x7'}, plateDef:{sp_pB:30,sp_pN:30,sp_ptp:1.6,sp_pn:2,sp_ha:40,sp_cedge:25}, rack:true, dev:'rack', mountDef:[{type:'rcWall'}]},
  T22:{grp:'rack',name:'แบบ 22 — Pipe rack เสาเดี่ยวรูป T (แขนสองข้าง · T-post rack)', mount:'floor', base:'T5',
      params:[['H','ความสูงเสา = ระดับคานรับท่อ (H)',250],['L1','แขนซ้าย (L1)',75],['L2','แขนขวา (L2)',75]], groups:{post:'เสา (Post)',arm:'แขนรับท่อ (Arm)'}, rootOpt:true, rootDefault:'fix',
      defSec:{post:'H-150x150x7x10',arm:'H-150x75x5x7'}, plateDef:{sp_pB:30,sp_pN:30,sp_ptp:1.6,sp_pn:2,sp_ha:40,sp_cedge:25}, rack:true, dev:'rack', mountDef:[{type:'rcWall'}]},
  T23:{grp:'rack',name:'แบบ 23 — Pipe rack โครง ∏ ชั้นเดียว (Portal rack ท่อน้ำ/ลม/ไอน้ำในโรงงาน)', mount:'floor', base:'T9',
      params:[['H','ความสูงเสา = ระดับคาน (H)',300],['S','ระยะห่างเสา (S)',200],['a1','เสาซ้าย → ท่อ 1 (a1)',50],['a2','เสาซ้าย → ท่อ 2 (a2)',100],['a3','เสาซ้าย → ท่อ 3 (a3)',150]],
      groups:{post:'เสา (Post)',arm:'คาน (Beam)'}, rootOpt:true, rootDefault:'fix',
      defSec:{post:'H-150x150x7x10',arm:'H-150x75x5x7'}, loadKeys:[['P','P1 (ท่อ 1)'],['P2','P2 (ท่อ 2)'],['P3','P3 (ท่อ 3)']], rack:true, dev:'rack', mountDef:[{type:'rcWall'},{type:'rcWall'}]},
  T24:{grp:'rack',name:'แบบ 24 — Pipe rack โครง ∏ 2 ชั้น (Double-tier · ท่อ + รางสายไฟ)', mount:'floor', base:'T13',
      params:[['H','ความสูงเสา = คานบน (H)',400],['H1','ความสูงคานล่าง (H1)',300],['S','ระยะห่างเสา (S)',200],['a1','เสาซ้าย → ท่อชั้นล่าง (a1)',100],['a2','เสาซ้าย → ท่อ/รางบน 1 (a2)',60],['a3','เสาซ้าย → ท่อ/รางบน 2 (a3)',140]],
      groups:{post:'เสา (Post)',arm:'คาน 2 ชั้น (Beam)'}, rootOpt:true, rootDefault:'fix',
      defSec:{post:'H-200x200x8x12',arm:'H-150x75x5x7'}, loadKeys:[['P','P1 (ท่อชั้นล่าง)'],['P2','P2 (ชั้นบน 1)'],['P3','P3 (ชั้นบน 2)']], rack:true, dev:'rack', mountDef:[{type:'rcWall'},{type:'rcWall'}]},
  T25:{grp:'rack',name:'แบบ 25 — Pipe rack ยึดผนัง/เสาอาคาร: แขนยื่น + ค้ำยัน (Wall-mounted rack)', mount:'wall', base:'T3',
      params:[['L1','ระยะผนัง → จุดต่อค้ำยัน (L1)',60],['L2','ระยะจุดต่อค้ำยัน → ปลายแขน (L2)',30],['H','ระยะดิ่งจุดยึดค้ำยันใต้แขน (H)',60]],
      groups:{arm:'แขนรับท่อ (Arm)',brace:'ค้ำยัน (Strut)'}, rootOpt:true, rootDefault:'fix',
      defSec:{arm:'C-125x65x6x8',brace:'L-65x65x6'}, plateDef:{sp_pB:20,sp_pN:25,sp_ptp:1.2,sp_pn:2,sp_ha:20,sp_cedge:20}, rack:true, dev:'rack', mountDef:[{type:'rcWall'},{type:'rcWall'}]},
};
/* v2.13.0 แบบที่ใช้เรขาคณิตเดียวกับแบบเดิม (base) — โมเดล/การแอ่น/มิติใช้ของแบบ base · การตรวจเฉพาะ (NFPA/อุปกรณ์) แยกตามแบบจริง */
const baseTpl=t=>(TEMPLATES[t]&&TEMPLATES[t].base)||t;
function t13Geo(p){ const S=Math.max(20,+p.S||120), H=Math.max(40,+p.H||200), H1=Math.min(Math.max(10,+p.H1||H/2),H-10), cl=v=>Math.min(Math.max(1,+v||1),S-1);
  const a1=cl(p.a1); let a2=cl(p.a2), a3=cl(p.a3); if(a3<a2+1){ const t=a2; a2=Math.min(a2,a3); a3=Math.max(t,a3); if(a3<a2+1) a3=Math.min(a2+1,S-1); } return {S,H,H1,a1,a2,a3}; }
/* v2.10.0 กลุ่มรูปแบบ (หน้ารวมรูปแบบตอนเปิดโปรแกรม) */
const TPL_GROUPS=[{k:'gen',n:'งานทั่วไป — แขนยื่น / เสาตั้ง',ic:'🏗️'},{k:'fire',n:'งานท่อดับเพลิง (NFPA 13)',ic:'🧯'},{k:'steam',n:'งานท่อสตีม / ท่อร้อน (MSS SP-58)',ic:'♨️'},{k:'water',n:'งานท่อน้ำประปา (ข้อกำหนดงานประปา §20 · MSS SP-58)',ic:'💧'},{k:'rack',n:'Pipe Rack — โครงรับท่อในโรงงาน (PIP STC01015 · AISC 360-22)',ic:'🏭'}];
/* แผ่นยึดแนวนอน (พื้น/ใต้พื้น) — 'ceil' ใช้เรขาคณิตเหมือน 'floor' แต่แรงอัด/ดึงกลับทิศ */
const faceH=f=>f==='floor'||f==='ceil';
function t7Geo(p){ const S=Math.max(10,p.S), H=Math.max(5,p.H); let a1=Math.min(Math.max(1,p.a1),S-2), a2=Math.min(Math.max(a1+1,p.a2),S-1); return {S,H,a1,a2}; }
function t9Geo(p){ const S=Math.max(20,p.S), H=Math.max(20,p.H); const a=[p.a1,p.a2,p.a3].map(v=>Math.min(Math.max(1,+v||1),S-1)).sort((x,y)=>x-y); for(let i=1;i<3;i++) if(a[i]<a[i-1]+1) a[i]=Math.min(a[i-1]+1,S-1); return {S,H,a}; }
/* v2.9.3 ระยะจริงของแบบ 6 (บังคับให้ a < E < P : ค้ำยันลงก่อนจุดแขวน) */
function t6Geo(p,top){ const a=Math.max(1,p.a);
  if(top){ const L=Math.max(p.L,4), xE=Math.min(Math.max(1,p.Lb),L-2); return {a,H:Math.max(1,p.H),L,xE,e:0}; }
  /* v2.9.4 ยึดข้าง: เสา BC ชิดผิวคาน (x = 0) · แผ่นยึด A อยู่บนเสาที่ระยะ a จากยอด B (0 ≤ a ≤ H) */
  const H=Math.max(1,p.H), aS=Math.min(Math.max(0,+p.a||0),H), L=Math.max(p.L,4), xE=Math.min(Math.max(1,p.Lb),L-2); return {a:aS,H,L,xE,e:0}; }   // v2.9.4 ผู้ใช้สั่งตัด PT → P = ปลายแขน
/* v2.9.3 Bolt ยึดแผ่นเข้ากับคาน/เสาเหล็ก (ต่อ 1 ดอก) — AISC 360-22 J3.6 · J3.7 · J3.11 + ความหนาชิ้นส่วนรับแรงดึงเฉพาะที่ (AISC Manual Part 9, ไม่คิด prying)
   o = {Tb,Vb (kg/ดอก), d:'M12', grade, tp (แผ่น cm), sec (หน้าตัดคาน/เสา), pos, Fu, pl:{B,N,ed,ed2,nPerRow}} */
function steelBoltCheck(o){
  const db=BOLT_DIA[o.d], g=BOLT_GRADES[o.grade], s=o.sec, steps=[], Ab=Math.PI*db*db/4;
  const web=o.type==='stBeam'&&o.pos!=='top', ts=web?s.tw:s.tf, tmin=Math.min(o.tp,ts), Fu=o.Fu;
  const phiRnv=0.75*g.Fnv*Ab, frv=o.Vb/Ab, Fnt2=Math.min(g.Fnt,Math.max(0,1.3*g.Fnt-g.Fnt/(0.75*g.Fnv)*frv)), phiRnt=0.75*Fnt2*Ab;
  const rV=o.Vb/phiRnv, rT=o.Tb/phiRnt;
  steps.push({t:'Bolt รับแรงเฉือน — AISC J3.6',h:`A<sub>b</sub> = π×${db}²/4 = ${Ab.toFixed(3)} cm² ; φR<sub>n</sub> = 0.75×F<sub>nv</sub>×A<sub>b</sub> = 0.75×${g.Fnv}×${Ab.toFixed(3)} = ${phiRnv.toFixed(0)} kg ; V<sub>u</sub> = ${o.Vb.toFixed(0)} kg/ดอก → <b>${rV.toFixed(3)}</b>`,ok:rV<=1});
  steps.push({t:'Bolt รับแรงดึงร่วมแรงเฉือน — AISC J3.7',h:`f<sub>rv</sub> = ${o.Vb.toFixed(0)}/${Ab.toFixed(3)} = ${frv.toFixed(0)} ksc ; F'<sub>nt</sub> = 1.3F<sub>nt</sub> − F<sub>nt</sub>/(φF<sub>nv</sub>)·f<sub>rv</sub> = 1.3×${g.Fnt} − ${g.Fnt}/(0.75×${g.Fnv})×${frv.toFixed(0)} = ${Fnt2.toFixed(0)} ksc (≤ F<sub>nt</sub>) ; φR<sub>n</sub> = 0.75×${Fnt2.toFixed(0)}×${Ab.toFixed(3)} = ${phiRnt.toFixed(0)} kg ; T<sub>u</sub> = ${o.Tb.toFixed(0)} kg/ดอก → <b>${rT.toFixed(3)}</b>`,ok:rT<=1});
  const phiRnb=0.75*2.4*db*tmin*Fu, rB=o.Vb/phiRnb;
  steps.push({t:'แรงแบกทานที่รู — AISC J3.11',h:`t = min(แผ่น ${(o.tp*10).toFixed(0)}, ${web?'เอว t<sub>w</sub>':'ปีก t<sub>f</sub>'} ${(ts*10).toFixed(1)}) = ${(tmin*10).toFixed(1)} มม. ; φR<sub>n</sub> = 0.75×2.4×${db}×${tmin.toFixed(2)}×${Fu} = ${phiRnb.toFixed(0)} kg → <b>${rB.toFixed(3)}</b>`,ok:rB<=1});
  // ระยะ b' จากแนว Bolt ถึงจุดรองรับแข็ง (เอว/ปีก) และความกว้างรับแรง p ต่อดอก
  const pl=o.pl, nC=Math.max(1,pl.nPerRow|0); let bp, p, geo='', rG=0;
  if(web){ const hc=s.d-2*s.tf, yb=pl.N/2-pl.ed; bp=hc/2-yb-db/2; p=nC>1?(pl.B-2*pl.ed2)/(nC-1):Math.min(pl.B,4*db);
    geo=`แผ่นติดเอวคาน: ระยะใส h−2t<sub>f</sub> = ${hc.toFixed(1)} cm ≥ ระยะแถว Bolt + 2×1.25d = ${(2*yb+2.5*db).toFixed(1)} cm`; rG=(2*yb+2.5*db)/hc; }
  else { const top=o.pos==='top', g2=top?pl.N-2*pl.ed:(nC>1?pl.B-2*pl.ed2:0); bp=g2/2-s.tw/2-db/2; p=top?(nC>1?(pl.B-2*pl.ed2)/(nC-1):Math.min(pl.B,4*db)):Math.min(pl.N/2,4*db);
    const need=g2+2*1.25*db; geo=g2>0?`gauge g = ${g2.toFixed(1)} cm · ความกว้างปีกต้อง ≥ g + 2×1.25d = ${need.toFixed(1)} cm ; b<sub>f</sub> = ${s.bf.toFixed(1)} cm`:'Bolt 1 ดอกต่อแถวอยู่แนวเอว เจาะไม่ได้ → ต้องใช้ ≥ 2 ดอกต่อแถว (คร่อมเอว)';
    rG=g2>0?need/s.bf:9.99; if(g2>0&&bp<db) rG=Math.max(rG,(s.tw/2+db/2+db)/(g2/2)); }
  steps.push({t:'ระยะ Bolt บนชิ้นส่วนเหล็ก (AISC J3.4/ตาราง J3.4 ระยะขอบ ≈ 1.25d)',h:geo+` → <b>${rG.toFixed(3)}</b>`,ok:rG<=1});
  let rF=0; if(bp>0&&o.Tb>0){ const treq=Math.sqrt(4.44*o.Tb*bp/(p*Fu)); rF=treq/ts;
    steps.push({t:`ความหนา${web?'เอว':'ปีก'}รับแรงดึงเฉพาะที่ (AISC Manual Part 9, ไม่คิด prying)`,h:`b' = ${bp.toFixed(2)} cm ; p = ${p.toFixed(1)} cm ; t<sub>req</sub> = √(4.44·T·b'/(p·F<sub>u</sub>)) = √(4.44×${o.Tb.toFixed(0)}×${bp.toFixed(2)}/(${p.toFixed(1)}×${Fu})) = ${(treq*10).toFixed(1)} มม. ≤ ${(ts*10).toFixed(1)} มม. → <b>${rF.toFixed(3)}</b>`,ok:rF<=1}); }
  const ratio=Math.max(rV,rT,rB,rG,rF); return {steps,ratio,ok:ratio<=1,rV,rT,rB,rG,rF,ts};
}

/* build model: cfg = {tpl, p:{L1..}, root:'fix'|'pin', secs:{arm,post,brace}} */
function buildModel(cfg){
  const t=baseTpl(cfg.tpl), p=cfg.p, S=cfg.secs, root=cfg.root||TEMPLATES[cfg.tpl].rootDefault;
  const R=root==='fix'?[1,1,1]:[1,1,0];
  let nodes=[],members=[],supports={},loadNodes={},plates=[],joints=[];
  if(t==='T1'){
    nodes=[{id:'A',x:0,y:0},{id:'B',x:p.L1,y:0},{id:'C',x:p.L1+p.L2,y:0},{id:'D',x:0,y:p.H}];
    members=[{id:'AB',i:'A',j:'B',sec:S.arm,kind:'frame',group:'arm'},{id:'BC',i:'B',j:'C',sec:S.arm,kind:'frame',group:'arm'},{id:'DB',i:'D',j:'B',sec:S.brace,kind:'truss',group:'brace'}];
    supports={A:R,D:[1,1,0]}; loadNodes={P:'C'};
    plates=[{node:'A',member:'AB',face:'wall',label:'แผ่นยึดผนัง ที่จุด A (แขน)'},{node:'D',member:'DB',face:'wall',label:'แผ่นยึดผนัง ที่จุด D (Tie)'}];
    joints=[{type:'gusset',node:'B',member:'DB',label:'จุดต่อ Tie–แขน ที่ B'}];
  } else if(t==='T2'){
    nodes=[{id:'A',x:0,y:0},{id:'C',x:p.L,y:0}];
    members=[{id:'AC',i:'A',j:'C',sec:S.arm,kind:'frame',group:'arm'}];
    supports={A:[1,1,1]}; loadNodes={P:'C'};
    plates=[{node:'A',member:'AC',face:'wall',label:'แผ่นยึดผนัง ที่จุด A'}];
  } else if(t==='T3'){
    nodes=[{id:'A',x:0,y:0},{id:'B',x:p.L1,y:0},{id:'C',x:p.L1+p.L2,y:0},{id:'D',x:0,y:-p.H}];
    members=[{id:'AB',i:'A',j:'B',sec:S.arm,kind:'frame',group:'arm'},{id:'BC',i:'B',j:'C',sec:S.arm,kind:'frame',group:'arm'},{id:'DB',i:'D',j:'B',sec:S.brace,kind:'truss',group:'brace'}];
    supports={A:R,D:[1,1,0]}; loadNodes={P:'C'};
    plates=[{node:'A',member:'AB',face:'wall',label:'แผ่นยึดผนัง ที่จุด A (แขน)'},{node:'D',member:'DB',face:'wall',label:'แผ่นยึดผนัง ที่จุด D (ค้ำยัน)'}];
    joints=[{type:'gusset',node:'B',member:'DB',label:'จุดต่อค้ำยัน–แขน ที่ B'}];
  } else if(t==='T4'){
    nodes=[{id:'A',x:0,y:0},{id:'B',x:0,y:p.H},{id:'C',x:p.L,y:p.H}];
    members=[{id:'AB',i:'A',j:'B',sec:S.post,kind:'frame',group:'post'},{id:'BC',i:'B',j:'C',sec:S.arm,kind:'frame',group:'arm'}];
    supports={A:R}; loadNodes={P:'C'};
    plates=[{node:'A',member:'AB',face:'floor',label:'แผ่นฐานเสา (Base Plate) ที่จุด A'}];
    joints=[{type:'endplate',node:'B',member:'BC',label:'จุดต่อแขน–เสา (End Plate) ที่ B'}];
  } else if(t==='T5'){
    nodes=[{id:'A',x:0,y:0},{id:'B',x:0,y:p.H},{id:'C',x:p.L2,y:p.H},{id:'E',x:-p.L1,y:p.H}];
    members=[{id:'AB',i:'A',j:'B',sec:S.post,kind:'frame',group:'post'},{id:'BC',i:'B',j:'C',sec:S.arm,kind:'frame',group:'arm'},{id:'BE',i:'B',j:'E',sec:S.arm,kind:'frame',group:'arm'}];
    supports={A:R}; loadNodes={P:'C',P2:'E'};
    plates=[{node:'A',member:'AB',face:'floor',label:'แผ่นฐานเสา (Base Plate) ที่จุด A'}];
    joints=[{type:'endplate',node:'B',member:'BC',label:'จุดต่อแขนขวา–เสา (End Plate) ที่ B'}];
  } else if(t==='T6' && mountOf(cfg,0).pos==='top'){
    /* v2.9.3 วางบนคาน/บนเสา: แผ่นยึดบนผิวบน (A) → เสาตั้ง A–C–B (C = จุดยึดค้ำยันที่ระดับ a, B = ยอดเสา a+H) → แขน B–E–P–T + ค้ำยัน CE */
    const g=t6Geo(p,true), yt=g.a+g.H;
    nodes=[{id:'A',x:0,y:0},{id:'C',x:0,y:g.a},{id:'B',x:0,y:yt},{id:'E',x:g.xE,y:yt},{id:'P',x:g.L,y:yt}];
    members=[{id:'AC',i:'A',j:'C',sec:S.post,kind:'frame',group:'post'},{id:'CB',i:'C',j:'B',sec:S.post,kind:'frame',group:'post'},
      {id:'BE',i:'B',j:'E',sec:S.arm,kind:'frame',group:'arm'},{id:'EP',i:'E',j:'P',sec:S.arm,kind:'frame',group:'arm'},
      {id:'CE',i:'C',j:'E',sec:S.brace,kind:'truss',group:'brace'}];
    if(g.e>0){ nodes.push({id:'T',x:g.L+g.e,y:yt}); members.push({id:'PT',i:'P',j:'T',sec:S.arm,kind:'frame',group:'arm'}); }
    supports={A:[1,1,1]}; loadNodes={P:'P'};
    plates=[{node:'A',member:'AC',face:'floor',label:'แผ่นยึดบนคานคอนกรีต (Anchor) ที่จุด A'}];
  } else if(t==='T6'){
    /* v2.9.4 ไม่มีแขนบน AB: เสา B–A–C ชิดผิวคาน · แผ่นยึด A เชื่อมติดข้างเสา (ชิ้นส่วนขนานแผ่น) · ถ้า a = 0 แผ่นอยู่ที่ยอดเสา, a = H อยู่ที่โคนเสา */
    const g=t6Geo(p), up=g.a>1e-6, dn=g.a<g.H-1e-6, nT=up?'B':'A', nB=dn?'C':'A';
    nodes=[]; if(up) nodes.push({id:'B',x:0,y:0}); nodes.push({id:'A',x:0,y:-g.a}); if(dn) nodes.push({id:'C',x:0,y:-g.H});
    nodes.push({id:'E',x:g.xE,y:-g.H},{id:'P',x:g.L,y:-g.H});
    members=[]; if(up) members.push({id:'BA',i:'B',j:'A',sec:S.post,kind:'frame',group:'post'}); if(dn) members.push({id:'AC',i:'A',j:'C',sec:S.post,kind:'frame',group:'post'});
    members.push({id:nB+'E',i:nB,j:'E',sec:S.arm,kind:'frame',group:'arm'},{id:'EP',i:'E',j:'P',sec:S.arm,kind:'frame',group:'arm'},{id:nT+'E',i:nT,j:'E',sec:S.brace,kind:'truss',group:'brace'});
    if(g.e>0){ nodes.push({id:'T',x:g.L+g.e,y:-g.H}); members.push({id:'PT',i:'P',j:'T',sec:S.arm,kind:'frame',group:'arm'}); }
    supports={A:[1,1,1]}; loadNodes={P:'P'};
    plates=[{node:'A',member:dn?'AC':'BA',face:'wall',par:true,label:'แผ่นยึดข้างคานคอนกรีต (Anchor) ที่จุด A'}];
  } else if(t==='T7'){
    /* v2.10.0 Trapeze: A, D = จุดยึดใต้พื้น · B–P–Q–C = คานรับท่อ (โครงแข็ง) · AB, DC = เหล็กแขวน (รับดึง) · B ค้ำกันโยกด้านข้าง (ux) */
    const g=t7Geo(p);
    nodes=[{id:'A',x:0,y:0},{id:'D',x:g.S,y:0},{id:'B',x:0,y:-g.H},{id:'P',x:g.a1,y:-g.H},{id:'Q',x:g.a2,y:-g.H},{id:'C',x:g.S,y:-g.H}];
    members=[{id:'AB',i:'A',j:'B',sec:S.rod,kind:'truss',group:'rod'},{id:'DC',i:'D',j:'C',sec:S.rod,kind:'truss',group:'rod'},
      {id:'BP',i:'B',j:'P',sec:S.arm,kind:'frame',group:'arm'},{id:'PQ',i:'P',j:'Q',sec:S.arm,kind:'frame',group:'arm'},{id:'QC',i:'Q',j:'C',sec:S.arm,kind:'frame',group:'arm'}];
    supports={A:[1,1,0],D:[1,1,0],B:[1,0,0]}; loadNodes={P:'P',P2:'Q'};
    plates=[{node:'A',member:'AB',face:'ceil',label:'แผ่นยึดใต้พื้น (เหล็กแขวนซ้าย) ที่จุด A'},{node:'D',member:'DC',face:'ceil',label:'แผ่นยึดใต้พื้น (เหล็กแขวนขวา) ที่จุด D'}];
  } else if(t==='T8'){
    /* v2.10.0 Sway brace: A = ยึดเหล็กแขวน, D = ยึดค้ำยัน (ใต้พื้น) · P = จุดยึดท่อ */
    const H=Math.max(5,p.H), Lb=Math.max(2,p.Lb);
    nodes=[{id:'A',x:0,y:0},{id:'D',x:Lb,y:0},{id:'P',x:0,y:-H}];
    members=[{id:'AP',i:'A',j:'P',sec:S.rod,kind:'truss',group:'rod'},{id:'DP',i:'D',j:'P',sec:S.brace,kind:'truss',group:'brace'}];
    supports={A:[1,1,0],D:[1,1,0]}; loadNodes={P:'P'};
    plates=[{node:'A',member:'AP',face:'ceil',label:'แผ่นยึดใต้พื้น (เหล็กแขวน) ที่จุด A'},{node:'D',member:'DP',face:'ceil',label:'แผ่นยึดใต้พื้น (ค้ำยัน) ที่จุด D'}];
  } else if(t==='T9'){
    /* v2.10.0 Pipe rack ∏: เสา AB, DC + คาน B–P–Q–R–C · ฐานเสา A, D */
    const g=t9Geo(p), y=g.H, [x1,x2,x3]=g.a;
    nodes=[{id:'A',x:0,y:0},{id:'B',x:0,y},{id:'P',x:x1,y},{id:'Q',x:x2,y},{id:'R',x:x3,y},{id:'C',x:g.S,y},{id:'D',x:g.S,y:0}];
    members=[{id:'AB',i:'A',j:'B',sec:S.post,kind:'frame',group:'post'},{id:'DC',i:'D',j:'C',sec:S.post,kind:'frame',group:'post'},
      {id:'BP',i:'B',j:'P',sec:S.arm,kind:'frame',group:'arm'},{id:'PQ',i:'P',j:'Q',sec:S.arm,kind:'frame',group:'arm'},{id:'QR',i:'Q',j:'R',sec:S.arm,kind:'frame',group:'arm'},{id:'RC',i:'R',j:'C',sec:S.arm,kind:'frame',group:'arm'}];
    supports={A:R,D:R}; loadNodes={P:'P',P2:'Q',P3:'R'};
    plates=[{node:'A',member:'AB',face:'floor',label:'แผ่นฐานเสา (Base Plate) ที่จุด A'},{node:'D',member:'DC',face:'floor',label:'แผ่นฐานเสา (Base Plate) ที่จุด D'}];
    joints=[{type:'endplate',node:'B',member:'BP',label:'จุดต่อคาน–เสา (End Plate) ที่ B'}];
  } else if(t==='T11'){
    /* v2.13.0 Clevis hanger เดี่ยว: A = จุดยึดใต้พื้น · P = ศูนย์ท่อ (ค้ำข้าง ux โดยระบบ Sway brace) · AP = เหล็กเกลียวรับดึง */
    const H=Math.max(5,+p.H||50);
    nodes=[{id:'A',x:0,y:0},{id:'P',x:0,y:-H}];
    members=[{id:'AP',i:'A',j:'P',sec:S.rod,kind:'truss',group:'rod'}];
    supports={A:[1,1,0],P:[1,0,0]}; loadNodes={P:'P'};
    plates=[{node:'A',member:'AP',face:'ceil',label:'แผ่นยึดใต้พื้น (เหล็กแขวน) ที่จุด A'}];
  } else if(t==='T12'){
    /* v2.13.0 Riser clamp: เหล็ก Clamp A–P–D วางบนแผ่นรองบนพื้น (A ยึด Anchor กันเลื่อน, D วางเลื่อนได้) · ท่อยืนที่กึ่งกลาง P */
    const Sp=Math.max(10,+p.S||40);
    nodes=[{id:'A',x:0,y:0},{id:'P',x:Sp/2,y:0},{id:'D',x:Sp,y:0}];
    members=[{id:'AP',i:'A',j:'P',sec:S.arm,kind:'frame',group:'arm'},{id:'PD',i:'P',j:'D',sec:S.arm,kind:'frame',group:'arm'}];
    supports={A:[1,1,0],D:[0,1,0]}; loadNodes={P:'P'};
    plates=[{node:'A',member:'AP',face:'floor',par:true,label:'แผ่นรอง Clamp บนพื้นคอนกรีต ที่จุด A'},{node:'D',member:'PD',face:'floor',par:true,label:'แผ่นรอง Clamp บนพื้นคอนกรีต ที่จุด D'}];
  } else if(t==='T13'){
    /* v2.13.0 Pipe rack 2 ชั้น: เสา A–E–B, D–F–C · คานล่าง E–P–F (ท่อ 1) · คานบน B–Q–R–C (ท่อ 2, 3) */
    const g=t13Geo(p);
    nodes=[{id:'A',x:0,y:0},{id:'E',x:0,y:g.H1},{id:'B',x:0,y:g.H},{id:'P',x:g.a1,y:g.H1},{id:'Q',x:g.a2,y:g.H},{id:'R',x:g.a3,y:g.H},{id:'F',x:g.S,y:g.H1},{id:'C',x:g.S,y:g.H},{id:'D',x:g.S,y:0}];
    members=[{id:'AE',i:'A',j:'E',sec:S.post,kind:'frame',group:'post'},{id:'EB',i:'E',j:'B',sec:S.post,kind:'frame',group:'post'},
      {id:'DF',i:'D',j:'F',sec:S.post,kind:'frame',group:'post'},{id:'FC',i:'F',j:'C',sec:S.post,kind:'frame',group:'post'},
      {id:'EP',i:'E',j:'P',sec:S.arm,kind:'frame',group:'arm'},{id:'PF',i:'P',j:'F',sec:S.arm,kind:'frame',group:'arm'},
      {id:'BQ',i:'B',j:'Q',sec:S.arm,kind:'frame',group:'arm'},{id:'QR',i:'Q',j:'R',sec:S.arm,kind:'frame',group:'arm'},{id:'RC',i:'R',j:'C',sec:S.arm,kind:'frame',group:'arm'}];
    supports={A:R,D:R}; loadNodes={P:'P',P2:'Q',P3:'R'};
    plates=[{node:'A',member:'AE',face:'floor',label:'แผ่นฐานเสา (Base Plate) ที่จุด A'},{node:'D',member:'DF',face:'floor',label:'แผ่นฐานเสา (Base Plate) ที่จุด D'}];
    joints=[{type:'endplate',node:'B',member:'BQ',label:'จุดต่อคานบน–เสา (End Plate) ที่ B'}];
  }
  plates.forEach((pl,k)=>{ const m=mountOf(cfg,k); pl.mnt=m; pl.label=mountLabel(pl.label,m,pl.face,pl.node); });
  return {tpl:cfg.tpl,base:t,nodes,members,supports,loadNodes,plates,joints,root};
}
/* v2.9.3 จุดยึด (Mount) ต่อแผ่นยึด: ชนิดโครงสร้างที่ยึด + ตำแหน่ง + หน้าตัด
   type: rcWall ผนัง/พื้นคอนกรีต · rcBeam คานคอนกรีต · rcCol เสาคอนกรีต · stBeam คานเหล็ก · stCol เสาเหล็ก
   pos : side ยึดข้าง · top วางบน (แบบ 6 เลือกได้ — แบบอื่นตามผิวแผ่น wall=side, floor=top)
   RC: b × h (cm) · ผนัง t = h_a · เหล็ก: sec (H), Bolt d/grade */
const MOUNT_TYPES={rcWall:{n:'ผนังคอนกรีต',nTop:'พื้นคอนกรีต',rc:true,ic:'🧱'},rcBeam:{n:'คานคอนกรีต',rc:true,ic:'▭'},rcCol:{n:'เสาคอนกรีต',rc:true,ic:'▯'},
  stBeam:{n:'คานเหล็ก',rc:false,ic:'Ⅰ'},stCol:{n:'เสาเหล็ก',rc:false,ic:'Ⅰ'}};
const MOUNT_DEF={rcWall:{},rcBeam:{b:20,h:40},rcCol:{b:40,h:40},stBeam:{sec:'H-200x100x5.5x8',bd:'M16',bg:'ASTM F3125 A325 / 8.8 (N)'},stCol:{sec:'H-150x150x7x10',bd:'M16',bg:'ASTM F3125 A325 / 8.8 (N)'}};
function defaultMount(t,k,face){ const T=TEMPLATES[t]||{}; const d=T.mountDef&&T.mountDef[k]; return Object.assign({type:'rcWall',pos:faceH(face)?'top':'side'},d||{}); }
function mountOf(cfg,k){ const T=TEMPLATES[cfg.tpl]||{}, face=(k===0||T.mount!=='wall')?T.mount:'wall'; const d=defaultMount(cfg.tpl,k,face), u=(cfg.mounts||[])[k]||{}, ty=u.type||d.type, m=Object.assign({},MOUNT_DEF[ty]||{},ty===d.type?d:{pos:d.pos},u,{type:ty});
  if(!T.mountPos) m.pos=faceH(face)?'top':'side'; if(face==='ceil') m.ceil=true; if(!MOUNT_TYPES[m.type]) m.type='rcWall'; return m; }
/* v2.9.12 f'c ของจุดยึดคอนกรีตแต่ละจุด (ตามชนิดคอนกรีตที่ป้อนในจุดยึด) — ว่าง = ค่าตั้งต้นการ์ด 3 (sp_fc) · ใช้ค่าเดียวนี้ทั้งตรวจแผ่น หน้า Anchor ตารางจุดต่อ และตารางวัสดุ */
function fcOf(m,cfg){ const v=+((m||{}).fc); return v>0?v:+((cfg||{}).fc||240); }
function mountName(m){ const T=MOUNT_TYPES[m.type]||MOUNT_TYPES.rcWall; return m.pos==='top'&&m.type==='rcWall'?(m.ceil?'ใต้พื้นคอนกรีต':T.nTop):T.n; }
function mountLabel(label,m,face,node){
  if(!m||(m.type==='rcWall'&&!/คาน|เสา/.test(label))) return label;
  const rc=(MOUNT_TYPES[m.type]||{}).rc, nm=mountName(m), tag=rc?' (Anchor)':' (Bolt)', suf=(label.match(/\s(\([^()]*\))$/)||[])[1]||'';
  if(/^แผ่นฐานเสา/.test(label)) return 'แผ่นฐานเสา (Base Plate) บน'+nm+tag+' ที่จุด '+node;
  return 'แผ่นยึด'+(face==='ceil'?(m.type==='rcWall'?'':'ใต้'):(m.pos==='top'?'บน':'ข้าง'))+nm+tag+' ที่จุด '+node+(suf&&!/Anchor|Bolt/.test(suf)?' '+suf:'');
}
/* แผ่นยึด → คอนกรีตที่ส่งไปตรวจ Anchor (ACI 318-25 บทที่ 17): h_a, ขนาดคอนกรีตรอบแผ่น W (ทิศ X ของหน้า Anchor) × H (ทิศ Y), ระยะขอบ c
   pl = {B,N} ; face 'wall' → X = B, Y = N ; 'floor' → X = N, Y = B ; base = {ha, cedge} ค่าจากช่องผนัง/พื้น */
/* v2.9.7 ระยะกลางแผ่น → หลังคาน (คานคอนกรีต ยึดข้าง) : ว่าง = h/2 · จำกัดให้แผ่นอยู่ในความลึกคาน N/2 ≤ y_t ≤ h − N/2 */
function beamYt(m,N){ const h=+m.h||40, n=Math.min(+N||0,h), v=+m.yt; return Math.min(Math.max(isFinite(v)&&m.yt!==''&&m.yt!=null?v:h/2,n/2),h-n/2); }
/* v2.9.9 ระยะขอบจริงของ Anchor (ศูนย์ดอก → ผิวคอนกรีต) ที่หน้า Anchor ใช้ตรวจ ACI 318-25 บทที่ 17 (c_a,min) — ไม่ใช่ระยะขอบแผ่น */
function mountCa(mc,face,pl){ let an=[]; try{ an=anchorLayout(face,pl); }catch(e){} if(!an.length) return null; const cy=isFinite(mc.cy)?mc.cy:0, cx0=isFinite(mc.cx)?mc.cx:0, r=v=>+(+v).toFixed(1);
  const xm=Math.max(...an.map(a=>Math.max(a.x+cx0,-(a.x+cx0)))), yT=Math.max(...an.map(a=>a.y+cy)), yB=Math.min(...an.map(a=>a.y+cy));
  const cx=mc.W/2-xm, ct=mc.H/2-yT, cb=mc.H/2+yB, min=Math.min(cx,ct,cb);
  return {cx,ct,cb,min,n:an.length,h:`ระยะศูนย์ Anchor → ผิวคอนกรีต (ใช้ตรวจ ACI 17): c<sub>a,x</sub> = W/2 − x<sub>max</sub> = ${r(mc.W/2)} − ${r(xm)} = <b>${r(cx)} cm</b> · c<sub>a,บน</sub> = ${r(mc.H/2)} − ${r(yT)} = <b>${r(ct)} cm</b> · c<sub>a,ล่าง</sub> = ${r(mc.H/2)} − ${r(-yB)} = <b>${r(cb)} cm</b> → c<sub>a,min</sub> = <b>${r(min)} cm</b> (${an.length} ดอก)`}; }
/* v2.9.11 คอนกรีตตามแบบรอยต่อจากหน้า Anchor (m.ax = {W,H,ha,cy}) → ใช้ขนาดเดียวกับที่ตรวจ ACI 17 ในหน้า Anchor ทุกค่า */
function mountConcrete(m,face,pl,base){
  const r=mountConcrete0(m,face,pl,base), ax=m&&m.ax; if(!ax||!(ax.W>0&&ax.H>0&&ax.ha>0)) return r;
  const f=v=>+(+v).toFixed(1);
  return Object.assign({},r,{W:+ax.W,H:+ax.H,ha:+ax.ha,cy:isFinite(ax.cy)?+ax.cy:r.cy,cx:isFinite(ax.cx)?+ax.cx:0,ax:true,h:r.h+` · <b>ขนาดคอนกรีตตามแบบรอยต่อจากหน้า Anchor: W ${f(ax.W)} × H ${f(ax.H)} cm · h<sub>a</sub> ${f(ax.ha)} cm</b>`});
}
function mountConcrete0(m,face,pl,base){
  const X=face==='wall'?pl.B:pl.N, Y=face==='wall'?pl.N:pl.B, ce=base.cedge, r=v=>+(+v).toFixed(1);
  if(!m||m.type==='rcWall') return {ha:base.ha,W:X+2*ce,H:Y+2*ce,c:ce,h:`h<sub>a</sub> = ความหนา${faceH(face)?'พื้น':'ผนัง'} ${base.ha} cm · ขอบรอบแผ่น c = ${ce} cm → คอนกรีต ${r(X+2*ce)} × ${r(Y+2*ce)} cm`};
  const b=+m.b||20, h=+m.h||40;
  if(m.type==='rcBeam'&&m.pos!=='top'){ /* v2.9.7 y_t = ระยะกลางแผ่น A → หลังคาน (ป้อน/แก้ได้) · ค่าตั้งต้น h/2 = แผ่นอยู่กึ่งกลางความลึกคาน */
    const yt=beamYt(m,Y), cT=Math.max(0,yt-Y/2), cB=Math.max(0,h-yt-Y/2), c=Math.min(cT,cB), L=Math.max(c,h), cy=+(h/2-yt).toFixed(2);
    return {ha:b,W:X+2*L,H:h,c,cT,cB,cy,yt,h:`ข้างคาน: h<sub>a</sub> = b = ${b} cm · y<sub>t</sub> (กลางแผ่น → หลังคาน) = ${r(yt)} cm · c<sub>บน</sub> = y<sub>t</sub> − N/2 = ${r(yt)} − ${r(Y/2)} = ${r(cT)} cm · c<sub>ล่าง</sub> = h − y<sub>t</sub> − N/2 = ${h} − ${r(yt)} − ${r(Y/2)} = ${r(cB)} cm · คอนกรีต (แนวคานต่อเนื่อง ${r(X+2*L)}) × h ${h} cm`}; }
  if(m.type==='rcCol'&&m.pos!=='top'){ const c=Math.max(0,(b-X)/2), L=Math.max(c,b); return {ha:h,W:b,H:Y+2*L,c,h:`ข้างเสา: h<sub>a</sub> = ความลึกเสา h = ${h} cm · c = (b − B)/2 = (${b} − ${X})/2 = ${r(c)} cm · คอนกรีต b ${b} × (แนวเสาต่อเนื่อง ${r(Y+2*L)}) cm`}; }
  if(m.type==='rcBeam'){ const c=Math.max(0,(b-X)/2), L=Math.max(c,h); return {ha:h,W:b,H:Y+2*L,c,h:`บนคาน: h<sub>a</sub> = ความลึกคาน h = ${h} cm · c = (b − ${face==='floor'?'N':'B'})/2 = (${b} − ${X})/2 = ${r(c)} cm · คอนกรีต b ${b} × (แนวคานต่อเนื่อง ${r(Y+2*L)}) cm`}; }
  { const c=Math.max(0,Math.min((b-X)/2,(h-Y)/2)); return {ha:Math.max(100,2*Math.max(b,h)),W:b,H:h,c,h:`บนหัวเสา: หน้าเสา ${b} × ${h} cm · c<sub>min</sub> = min((${b} − ${X})/2, (${h} − ${Y})/2) = ${r(c)} cm · h<sub>a</sub> = ความยาวเสาต่อเนื่อง (ใช้ ${Math.max(100,2*Math.max(b,h))} cm)`}; }
}

/* load combinations (ASCE 7 / มยผ. LRFD): U1 = 1.4D, U2 = 1.2D + 1.6L ; S = D + L (ใช้งาน)
   loads = {P:{D,L,H}, P2:{D,L,H}}  (D,L = แรงดิ่งลง kg, H = แรงราบ +ขวา kg จัดเป็นแรงจร) ; selfWeight bool */
const COMBOS = [ {id:'U1',name:'U1: 1.4D',fD:1.4,fL:0,ult:true}, {id:'U2',name:'U2: 1.2D+1.6L',fD:1.2,fL:1.6,ult:true}, {id:'S',name:'S: D+L (ใช้งาน)',fD:1.0,fL:1.0,ult:false} ];

/* ---------------- v2.5 Load Case (Load Pattern) + Load Combination ----------------
   ชนิด Load Case: dead / live / wind / seismic / other
   แรงที่จุดรับแรง (ตารางเดิม): D → case D, L → case L, H (แรงราบ) → case L (คงพฤติกรรมเดิม)
   Self-weight → case D */
const CASE_TYPES={dead:'Dead (น้ำหนักคงที่)',live:'Live (น้ำหนักจร)',wind:'Wind (แรงลม)',seismic:'Seismic (แผ่นดินไหว)',other:'Other (อื่น ๆ)'};
const LOAD_CASES=[ {id:'D',name:'Dead — น้ำหนักคงที่ + น้ำหนักตัวเอง',type:'dead',fixed:true}, {id:'L',name:'Live — น้ำหนักจร',type:'live',fixed:true},
  {id:'W',name:'Wind — แรงลม (มยผ. 1311 / ASCE 7)',type:'wind'}, {id:'E',name:'Seismic — แผ่นดินไหว (มยผ. 1301/1302)',type:'seismic'} ];
const C_=(id,f,type,ref)=>({id,f,type,ref});
/* ชุดผสมแรงสำเร็จรูป (เลือกเป็นกลุ่ม) — type ult = กำลังประลัย (ใช้ออกแบบหน้าตัด/จุดต่อ/Anchor), serv = ใช้งาน (ตรวจการโก่งตัว) */
const COMBO_SETS={
  'ASCE7-LRFD':{name:'ASCE 7-22 LRFD §2.3.1 (กำลัง) + D+L ใช้งาน',ref:'ASCE/SEI 7-22 §2.3.1',list:[
    C_('U1',{D:1.4},'ult','2.3.1(1)'), C_('U2',{D:1.2,L:1.6},'ult','2.3.1(2)'), C_('U3',{D:1.2,W:0.5},'ult','2.3.1(3) (L หรือ 0.5W)'),
    C_('U4',{D:1.2,W:1.0,L:1.0},'ult','2.3.1(4)'), C_('U5',{D:0.9,W:1.0},'ult','2.3.1(5)'),
    C_('U6',{D:1.2,E:1.0,L:1.0},'ult','2.3.6(6) (ไม่รวม Ev)'), C_('U7',{D:0.9,E:1.0},'ult','2.3.6(7) (ไม่รวม Ev)'),
    C_('S',{D:1.0,L:1.0},'serv','ใช้งาน (ตรวจการโก่งตัว)') ]},
  'ASCE7-ASD':{name:'ASCE 7-22 ASD §2.4.1 (ใช้งาน — ตรวจการโก่งตัว)',ref:'ASCE/SEI 7-22 §2.4.1',list:[
    C_('A1',{D:1.0},'serv','2.4.1(1)'), C_('A2',{D:1.0,L:1.0},'serv','2.4.1(2)'), C_('A3',{D:1.0,W:0.6},'serv','2.4.1(5)'),
    C_('A4',{D:1.0,L:0.75,W:0.45},'serv','2.4.1(6a) D+0.75L+0.75(0.6W)'), C_('A5',{D:0.6,W:0.6},'serv','2.4.1(7)'),
    C_('A6',{D:1.0,E:0.7},'serv','2.4.5(8)'), C_('A7',{D:1.0,L:0.75,E:0.525},'serv','2.4.5(9)'), C_('A8',{D:0.6,E:0.7},'serv','2.4.5(10)') ]},
  'ASCE7-ASDU':{name:'ASCE 7-22 §2.3 กำลัง (Anchor) + §2.4 ใช้งาน (เหล็ก ASD)',ref:'ASCE/SEI 7-22 §2.3.1 + §2.4.1',list:null},
  'TH2566':{name:'กฎกระทรวง พ.ศ. 2566 — ข้อ 7 กำลังประลัย + ข้อ 6 ใช้งาน',ref:'กฎกระทรวงกำหนดการรับน้ำหนัก ความต้านทาน ความคงทนของอาคาร พ.ศ. 2566 ข้อ 6–7',list:[
    C_('T1',{D:1.4,L:1.7},'ult','ข้อ 7(1) 1.4D+1.7L'), C_('T2',{D:1.05,L:1.275,W:1.6},'ult','ข้อ 7(2) 0.75(1.4D+1.7L)+1.6W'),
    C_('T3',{D:0.9,W:1.6},'ult','ข้อ 7(2) 0.9D+1.6W'), C_('T4',{D:1.05,L:1.275,E:1.0},'ult','ข้อ 7(3) 0.75(1.4D+1.7L)+1.0E'),
    C_('T5',{D:0.9,E:1.0},'ult','ข้อ 7(3) 0.9D+1.0E'),
    C_('TS1',{D:1.0,L:1.0},'serv','ข้อ 6(1) D+L'), C_('TS2',{D:1.0,L:0.75,W:0.75},'serv','ข้อ 6(2) D+0.75(L+W)'), C_('TS3',{D:0.6,W:1.0},'serv','ข้อ 6(2) 0.6D+W'),
    C_('TS4',{D:1.0,E:0.7},'serv','ข้อ 6(3) D+0.7E'), C_('TS5',{D:1.0,L:0.75,E:0.525},'serv','ข้อ 6(3) D+0.525E+0.75L'), C_('TS6',{D:0.6,E:0.7},'serv','ข้อ 6(3) 0.6D+0.7E') ]},
};
COMBO_SETS['ASCE7-ASDU'].list=COMBO_SETS['ASCE7-LRFD'].list.filter(c=>c.type!=='serv').concat(COMBO_SETS['ASCE7-ASD'].list);
const fmtF=v=>(+v.toFixed(3)).toString();
/* ชื่อชุดผสมจากตัวคูณ เช่น "U2: 1.2D+1.6L" (serv เติม "(ใช้งาน)") */
function comboName(c){ const t=Object.entries(c.f||{}).filter(([,v])=>v).map(([k,v],i)=>(v<0?'−':(i?'+':''))+(Math.abs(v)===1?'':fmtF(Math.abs(v)))+k).join('');
  return c.id+': '+(t||'0')+(c.type==='serv'?' (ใช้งาน)':''); }
function comboFactor(c,k){ if(c.f) return c.f[k]||0; return k==='D'?(c.fD||0):(k==='L'?(c.fL||0):0); }
/* ขยายชุดผสม: (1) ข้ามชุดที่อ้าง Load Case ด้านข้าง/อื่น ๆ ที่ไม่มีแรง (2) สร้าง ± ของ W/E อัตโนมัติ (แบบ ETABS) */
function expandCombos(list,opt){
  opt=opt||{}; const has=opt.hasLoad||(()=>true), cases=opt.cases||LOAD_CASES, rev=opt.rev!==false;
  const typ=id=>(cases.find(c=>c.id===id)||{}).type||'other';
  const out=[];
  list.filter(c=>c.on!==false).forEach(c=>{
    const used=Object.entries(c.f||{}).filter(([,v])=>v).map(([k])=>k);
    if(used.some(k=>!cases.find(x=>x.id===k))) return;
    if(used.some(k=>!(typ(k)==='dead'||typ(k)==='live')&&!has(k))) return;
    const base=Object.assign({},c,{f:Object.assign({},c.f)}); base.ult=c.type!=='serv'; base.name=c.name||comboName(base);
    base.fD=comboFactor(base,'D'); base.fL=comboFactor(base,'L'); out.push(base);
    const lat=used.filter(k=>typ(k)==='wind'||typ(k)==='seismic');
    if(rev&&lat.length){ const m=Object.assign({},base,{id:c.id+'−',f:Object.assign({},c.f)}); lat.forEach(k=>m.f[k]=-c.f[k]); m.name=comboName(m); m.mirror=c.id; out.push(m); }
  });
  return out;
}
/* member load (หน่วยผู้ใช้) → mload ของ analyze: P kg, U kg/m → kg/cm ; ระยะ rel (0–1) หรือ cm */
function memberLen(model,id){ const m=model.members.find(x=>x.id===id); if(!m) return 0; const a=model.nodes.find(n=>n.id===m.i), b=model.nodes.find(n=>n.id===m.j); return Math.hypot(b.x-a.x,b.y-a.y); }
function mloadToAnalysis(model,ml,k){
  const L=memberLen(model,ml.member); if(!L) return null;
  const pos=v=>ml.rel?(+v||0)*L:(+v||0);
  const a=pos(ml.a), b=ml.type==='U'?(ml.b===''||ml.b===undefined||ml.b===null?L:pos(ml.b)):undefined;
  return {member:ml.member,type:ml.type==='P'?'P':'U',dir:ml.dir||'G',v:k*(+ml.val||0)/(ml.type==='P'?1:100),a,b};
}
function makeLoadCase(model, loads, combo, selfWeight, ext){
  const nodal=[], udl=[], mload=[]; const fD=comboFactor(combo,'D'), fL=comboFactor(combo,'L');
  Object.entries(model.loadNodes).forEach(([key,node])=>{ const q=loads[key]||{D:0,L:0,H:0};
    /* v2.10.0 HF = แรงราบจากอุปกรณ์รับท่อ (แรงเสียดทาน μN / แรงกันข้าง guide) คูณตัวคูณ D (แปรตามน้ำหนักใช้งาน) · HE = แรงแผ่นดินไหวท่อ F_pw (Load Case E) · HW = ลม (W) */
    nodal.push({node, Fx:fL*(q.H||0)+fD*(q.HF||0)+comboFactor(combo,'E')*(q.HE||0)+comboFactor(combo,'W')*(q.HW||0), Fy:-(fD*(q.D||0)+fL*(q.L||0)), Mz:0}); });
  if(selfWeight) model.members.forEach(m=>udl.push({member:m.id, wy:-fD*m.sec.w/100}));
  ((ext&&ext.mloads)||[]).forEach(ml=>{ const k=comboFactor(combo,ml.case); if(!k) return; const x=mloadToAnalysis(model,ml,k); if(x) mload.push(x); });
  return {nodal,udl,mload};
}

/* ---------------- AISC 360-22 member checks (LRFD) ---------------- */
function memberCheck(sec, mat, F, opt){
  // F: {Nt (max tension ≥0), Nc (max compression ≥0), M (abs max kg-cm), V (abs max), L}
  // opt: {K, kLb, Cb, kind}
  const Fy=mat.Fy, Fu=mat.Fu, L=F.L, out={steps:[],sec:sec.name};
  const K=opt.K||1, Lb=(opt.kLb||1)*L, Cb=opt.Cb||1;
  const r=[];   // ratios
  // ---- D2 tension
  if(F.Nt>0){
    let phiPn=0.9*Fy*sec.A, txt=`φP<sub>n</sub> = 0.90·F<sub>y</sub>·A<sub>g</sub> = 0.90×${Fy}×${sec.A.toFixed(2)} = ${phiPn.toFixed(0)} kg (D2-1)`;
    if(sec.type==='ROD'){ const pr=0.75*0.75*Fu*sec.A; txt+=`<br>เกลียว: φR<sub>n</sub> = 0.75×0.75F<sub>u</sub>·A<sub>b</sub> = 0.75×0.75×${Fu}×${sec.A.toFixed(2)} = ${pr.toFixed(0)} kg (J3.6, Table J3.2)`; phiPn=Math.min(phiPn,pr); }
    const rat=F.Nt/phiPn; r.push(['แรงดึง (D2)',rat]); out.phiPt=phiPn;
    out.steps.push({t:'แรงดึง — AISC D2',h:`${txt}<br>P<sub>u</sub>/φP<sub>n</sub> = ${F.Nt.toFixed(0)}/${phiPn.toFixed(0)} = <b>${rat.toFixed(3)}</b>`,ok:rat<=1});
    if(sec.type!=='ROD'){ const sl=L/sec.rmin; out.steps.push({t:'ความชะลูดแรงดึง (D1 แนะนำ ≤300)',h:`L/r<sub>min</sub> = ${L.toFixed(1)}/${sec.rmin.toFixed(2)} = <b>${sl.toFixed(0)}</b>`,ok:sl<=300,warnOnly:true}); }
  }
  // ---- E3 compression
  let phiPc=null, Pe=null;
  if(F.Nc>0){
    if(sec.type==='ROD'){ r.push(['แรงอัด (เหล็กเส้นรับอัดไม่ได้)',99]); out.steps.push({t:'แรงอัด',h:'เหล็กเส้น/Tie Rod รับแรงอัดไม่ได้ → ต้องเปลี่ยนเป็นหน้าตัดรับแรงอัด',ok:false}); }
    else{
      const rr=(sec.type==='H'||sec.type==='C')?sec.ry:sec.rmin, KLr=K*L/rr;
      const Fe=Math.PI**2*E/KLr**2, lim=4.71*Math.sqrt(E/Fy);
      const Fcr = KLr<=lim ? Math.pow(0.658,Fy/Fe)*Fy : 0.877*Fe;
      phiPc=0.9*Fcr*sec.A; const rat=F.Nc/phiPc; r.push(['แรงอัด (E3)',rat]); out.phiPc=phiPc;
      const Ip=(sec.type==='L')?sec.Imin:sec.Ix; Pe=Math.PI**2*E*Ip/(K*L)**2;
      out.steps.push({t:'แรงอัด — AISC E3 (Flexural Buckling)',h:
        `KL/r = ${K}×${L.toFixed(1)}/${rr.toFixed(2)} = ${KLr.toFixed(1)} ${KLr<=200?'≤ 200':'<b class="fail">&gt; 200</b>'} (r ${sec.type==='H'||sec.type==='C'?'แกนอ่อน r<sub>y</sub>':'น้อยสุด'})<br>`+
        `F<sub>e</sub> = π²E/(KL/r)² = π²×${E}/${KLr.toFixed(1)}² = ${Fe.toFixed(0)} ksc ; 4.71√(E/F<sub>y</sub>) = ${lim.toFixed(1)}<br>`+
        (KLr<=lim?`F<sub>cr</sub> = 0.658<sup>F<sub>y</sub>/F<sub>e</sub></sup>·F<sub>y</sub> = 0.658<sup>${(Fy/Fe).toFixed(3)}</sup>×${Fy} = ${Fcr.toFixed(0)} ksc (E3-2)`:`F<sub>cr</sub> = 0.877F<sub>e</sub> = ${Fcr.toFixed(0)} ksc (E3-3)`)+
        `<br>φP<sub>n</sub> = 0.90×${Fcr.toFixed(0)}×${sec.A.toFixed(2)} = ${phiPc.toFixed(0)} kg → P<sub>u</sub>/φP<sub>n</sub> = ${F.Nc.toFixed(0)}/${phiPc.toFixed(0)} = <b>${rat.toFixed(3)}</b>`+
        (sec.type==='L'?'<br><i>หมายเหตุ: ใช้ r<sub>z</sub> น้อยสุด (ค่าเผื่อปลอดภัย แทน E5 Single Angle)</i>':''),ok:rat<=1});
      // slender element note (Table B4.1a)
      let slender=false, sl='';
      if(sec.type==='H'||sec.type==='C'){ const lf=(sec.type==='H'?sec.bf/2:sec.bf)/sec.tf, lw=sec.h/sec.tw; slender = lf>0.56*Math.sqrt(E/Fy)||lw>1.49*Math.sqrt(E/Fy); sl=`b/t = ${lf.toFixed(1)} (≤${(0.56*Math.sqrt(E/Fy)).toFixed(1)}), h/t<sub>w</sub> = ${lw.toFixed(1)} (≤${(1.49*Math.sqrt(E/Fy)).toFixed(1)})`; }
      if(sec.type==='RHS'){ const l=(sec.d-3*sec.t)/sec.t; slender=l>1.40*Math.sqrt(E/Fy); sl=`b/t = ${l.toFixed(1)} (≤${(1.40*Math.sqrt(E/Fy)).toFixed(1)})`; }
      if(sec.type==='L'){ const l=sec.b/sec.t; slender=l>0.45*Math.sqrt(E/Fy); sl=`b/t = ${l.toFixed(1)} (≤${(0.45*Math.sqrt(E/Fy)).toFixed(1)})`; }
      out.steps.push({t:'ชิ้นส่วนบาง (Table B4.1a, แรงอัด)',h:sl+(slender?' → <b class="fail">Slender element: ต้องลดกำลังตาม E7 — เลือกหน้าตัดอื่น</b>':' → Nonslender'),ok:!slender});
      if(slender) r.push(['Slender element (E7)',1.01]);
    }
  }
  // ---- Flexure
  let phiMn=null;
  if(opt.kind!=='truss' && F.M>0){
    const Mp=Fy*sec.Zx; let Mn, h='';
    if((sec.type==='H'||sec.type==='C')&&sec.axis==='minor'){
      // AISC F6 — I-shape / Channel ดัดรอบแกนรอง: ไม่มี LTB ; Mp = min(FyZy, 1.6FySy) ; FLB (F6-2)
      const Mp6=Math.min(Fy*sec.Zx,1.6*Fy*sec.Sx), lam=(sec.type==='H'?sec.bf/2:sec.bf)/sec.tf, lp=0.38*Math.sqrt(E/Fy), lr=1.0*Math.sqrt(E/Fy);
      let Mf=Mp6, hf=`≤ λ<sub>p</sub> = ${lp.toFixed(1)} → Compact`;
      if(lam>lp&&lam<=lr){ Mf=Mp6-(Mp6-0.7*Fy*sec.Sx)*(lam-lp)/(lr-lp); hf=`λ<sub>p</sub> &lt; λ ≤ λ<sub>r</sub> → Noncompact (F6-2) M<sub>n</sub> = ${(Mf/100).toFixed(0)} kg-m`; }
      else if(lam>lr){ const Fcr=0.69*E/lam**2; Mf=Fcr*sec.Sx; hf=`&gt; λ<sub>r</sub> → Slender (F6-3) F<sub>cr</sub> = 0.69E/λ² = ${Fcr.toFixed(0)} ksc`; }
      Mn=Math.min(Mp6,Mf);
      h=`<b>วางหน้าตัดดัดรอบแกนรอง (y-y)</b> — AISC F6 (ไม่เกิด LTB)<br>M<sub>p</sub> = min(F<sub>y</sub>Z<sub>y</sub>, 1.6F<sub>y</sub>S<sub>y</sub>) = min(${Fy}×${sec.Zx.toFixed(2)}, 1.6×${Fy}×${sec.Sx.toFixed(2)}) = ${(Mp6/100).toFixed(0)} kg-m (F6-1)<br>`+
        `Flange b/t = ${lam.toFixed(1)} ${hf}`;
    } else if(sec.type==='H'||sec.type==='C'){
      const lam=(sec.type==='H'?sec.bf/2:sec.bf)/sec.tf, lp=0.38*Math.sqrt(E/Fy), lr=1.0*Math.sqrt(E/Fy);
      const Lp=1.76*sec.ry*Math.sqrt(E/Fy);
      const jc=sec.J*sec.c/(sec.Sx*sec.ho);
      const Lr=1.95*sec.rts*E/(0.7*Fy)*Math.sqrt(jc+Math.sqrt(jc*jc+6.76*(0.7*Fy/E)**2));
      let Mltb;
      if(Lb<=Lp) Mltb=Mp;
      else if(Lb<=Lr) Mltb=Math.min(Mp, Cb*(Mp-(Mp-0.7*Fy*sec.Sx)*(Lb-Lp)/(Lr-Lp)));
      else { const Fcr=Cb*Math.PI**2*E/(Lb/sec.rts)**2*Math.sqrt(1+0.078*jc*(Lb/sec.rts)**2); Mltb=Math.min(Mp,Fcr*sec.Sx); }
      let Mflb=Mp; if(lam>lp && sec.type==='H') Mflb = Mp-(Mp-0.7*Fy*sec.Sx)*(lam-lp)/(lr-lp);
      Mn=Math.min(Mltb,Mflb);
      h=`M<sub>p</sub> = F<sub>y</sub>Z<sub>x</sub> = ${Fy}×${sec.Zx.toFixed(1)} = ${(Mp/100).toFixed(0)} kg-m (F2-1)<br>`+
        `L<sub>b</sub> = ${Lb.toFixed(1)} cm, L<sub>p</sub> = 1.76r<sub>y</sub>√(E/F<sub>y</sub>) = ${Lp.toFixed(1)} cm, L<sub>r</sub> = ${Lr.toFixed(1)} cm (F2-5, F2-6), C<sub>b</sub> = ${Cb}<br>`+
        `${Lb<=Lp?'L<sub>b</sub> ≤ L<sub>p</sub> → ไม่เกิด LTB':(Lb<=Lr?'L<sub>p</sub> &lt; L<sub>b</sub> ≤ L<sub>r</sub> → Inelastic LTB (F2-2)':'L<sub>b</sub> &gt; L<sub>r</sub> → Elastic LTB (F2-3, F2-4)')} → M<sub>n,LTB</sub> = ${(Mltb/100).toFixed(0)} kg-m<br>`+
        `Flange b/t = ${lam.toFixed(1)} ${lam<=lp?'≤ λ<sub>p</sub>='+lp.toFixed(1)+' (Compact)':'&gt; λ<sub>p</sub> → F3 Noncompact flange: M<sub>n</sub> = '+(Mflb/100).toFixed(0)+' kg-m'}`;
    } else if(sec.type==='RHS'){
      const bt=(sec.d-3*sec.t)/sec.t, lp=1.12*Math.sqrt(E/Fy);
      Mn = bt<=lp ? Mp : Math.min(Mp, Mp-(Mp-Fy*sec.Sx)*(3.57*bt*Math.sqrt(Fy/E)-4.0));
      h=`M<sub>p</sub> = F<sub>y</sub>Z = ${Fy}×${sec.Zx.toFixed(1)} = ${(Mp/100).toFixed(0)} kg-m ; b/t = ${bt.toFixed(1)} ${bt<=lp?'≤ 1.12√(E/F<sub>y</sub>)='+lp.toFixed(1)+' Compact (F7-1, ไม่มี LTB สำหรับท่อเหลี่ยมจัตุรัส)':'&gt; λ<sub>p</sub> → F7-2'}`;
    } else { Mn=Fy*(sec.Sx||sec.Ix/(sec.d/2)); h='หน้าตัดนี้ไม่เหมาะรับโมเมนต์ — ใช้ M<sub>n</sub> = F<sub>y</sub>S (ประมาณ)'; }
    phiMn=0.9*Mn; out.phiMn=phiMn;
    const rat=F.M/phiMn; r.push(['ดัด (F2/F7)',rat]);
    out.steps.push({t:'แรงดัด — AISC F2/F3/F7',h:h+`<br>φM<sub>n</sub> = 0.90×${(Mn/100).toFixed(0)} = ${(phiMn/100).toFixed(0)} kg-m → M<sub>u</sub>/φM<sub>n</sub> = ${(F.M/100).toFixed(0)}/${(phiMn/100).toFixed(0)} = <b>${rat.toFixed(3)}</b>`,ok:rat<=1});
    // ---- shear
    let phiVn, hv;
    if((sec.type==='H'||sec.type==='C')&&sec.axis==='minor'){
      // AISC G6 — แรงเฉือนแกนรอง: A_w = 2·b_f·t_f, k_v = 1.2
      const bt=(sec.type==='H'?sec.bf/2:sec.bf)/sec.tf, l2=1.10*Math.sqrt(1.2*E/Fy), l3=1.37*Math.sqrt(1.2*E/Fy), Cv=bt<=l2?1:(bt<=l3?l2/bt:1.51*1.2*E/(bt*bt*Fy)), Aw=2*sec.bf*sec.tf;
      phiVn=0.9*0.6*Fy*Aw*Cv; hv=`แกนรอง (G6): A<sub>w</sub> = 2b<sub>f</sub>t<sub>f</sub> = 2×${sec.bf.toFixed(1)}×${sec.tf} = ${Aw.toFixed(2)} cm², C<sub>v2</sub> = ${Cv.toFixed(3)}<br>φV<sub>n</sub> = 0.90×0.6×${Fy}×${Aw.toFixed(2)}×${Cv.toFixed(3)} = ${phiVn.toFixed(0)} kg`;
    } else if(sec.type==='H'||sec.type==='C'){
      const htw=sec.h/sec.tw, lim=2.24*Math.sqrt(E/Fy);
      if(htw<=lim && sec.type==='H'){ phiVn=1.0*0.6*Fy*sec.Aw; hv=`h/t<sub>w</sub> = ${htw.toFixed(1)} ≤ 2.24√(E/F<sub>y</sub>) = ${lim.toFixed(1)} → φ<sub>v</sub>=1.00, C<sub>v1</sub>=1.0 (G2.1a)`; }
      else { const kv=5.34, l2=1.10*Math.sqrt(kv*E/Fy); const Cv=htw<=l2?1:l2/htw; phiVn=0.9*0.6*Fy*sec.Aw*Cv; hv=`φ<sub>v</sub>=0.90, k<sub>v</sub>=5.34, C<sub>v1</sub>=${Cv.toFixed(3)} (G2.1b)`; }
      hv+=`<br>φV<sub>n</sub> = φ×0.6F<sub>y</sub>·d·t<sub>w</sub> = 0.6×${Fy}×${sec.d.toFixed(1)}×${sec.tw} ×φC<sub>v1</sub> = ${phiVn.toFixed(0)} kg`;
    } else if(sec.type==='RHS'){
      const ht=sec.hw/sec.t, l2=1.10*Math.sqrt(5*E/Fy), l3=1.37*Math.sqrt(5*E/Fy), Cv=ht<=l2?1:(ht<=l3?l2/ht:1.51*5*E/(ht*ht*Fy));   // v2.15.1 G2-9…G2-11
      phiVn=0.9*0.6*Fy*sec.Aw*Cv; hv=`h/t = ${ht.toFixed(1)}, C<sub>v2</sub>=${Cv.toFixed(3)} ; A<sub>w</sub> = 2ht = ${sec.Aw.toFixed(2)} cm² (G4)<br>φV<sub>n</sub> = 0.90×0.6×${Fy}×${sec.Aw.toFixed(2)}×${Cv.toFixed(3)} = ${phiVn.toFixed(0)} kg`;
    } else { phiVn=0.9*0.6*Fy*sec.A*0.5; hv=`ประมาณ φV<sub>n</sub> = 0.9×0.6F<sub>y</sub>×A/2 = ${phiVn.toFixed(0)} kg`; }
    const rv=F.V/phiVn; r.push(['เฉือน (G2/G4)',rv]); out.phiVn=phiVn;
    out.steps.push({t:'แรงเฉือน — AISC G2/G4',h:hv+` → V<sub>u</sub>/φV<sub>n</sub> = ${F.V.toFixed(0)}/${phiVn.toFixed(0)} = <b>${rv.toFixed(3)}</b>`,ok:rv<=1});
    // ---- H1-1 interaction with B1
    const Pr=F.Nc>0?F.Nc:F.Nt, Pc=F.Nc>0?phiPc:(out.phiPt||1);
    if(Pr>0 && Pc){
      let B1=1, hb='';
      if(F.Nc>0 && Pe){ B1=Math.max(1, 1.0/(1-F.Nc/Pe)); hb=`B<sub>1</sub> = C<sub>m</sub>/(1−P<sub>r</sub>/P<sub>e1</sub>) = 1.0/(1−${F.Nc.toFixed(0)}/${Pe.toFixed(0)}) = ${B1.toFixed(3)} (App.8, C<sub>m</sub>=1.0 ค่าเผื่อปลอดภัย)<br>`;
        if(F.Nc>=Pe){ B1=99; hb='<b class="fail">P<sub>r</sub> ≥ P<sub>e1</sub> — ไม่เสถียร</b><br>'; } }
      const Mr=F.M*B1, a=Pr/Pc, b=Mr/phiMn;
      const ri = a>=0.2 ? a+8/9*b : a/2+b;
      r.push(['แรงร่วม (H1-1)',ri]);
      out.steps.push({t:'แรงร่วมแรงอัด/ดึง + ดัด — AISC H1-1',h:hb+`P<sub>r</sub>/P<sub>c</sub> = ${Pr.toFixed(0)}/${Pc.toFixed(0)} = ${a.toFixed(3)} ${a>=0.2?'≥ 0.2 → (H1-1a) P<sub>r</sub>/P<sub>c</sub> + 8/9·M<sub>r</sub>/M<sub>c</sub>':'&lt; 0.2 → (H1-1b) P<sub>r</sub>/2P<sub>c</sub> + M<sub>r</sub>/M<sub>c</sub>'}<br>= ${a.toFixed(3)}${a>=0.2?' + 8/9×':'/2 + '}${(Mr/100).toFixed(0)}/${(phiMn/100).toFixed(0)} = <b>${ri.toFixed(3)}</b>`,ok:ri<=1});
    }
  }
  out.ratios=r; let g=['-',0]; r.forEach(x=>{ if(x[1]>g[1]) g=x; });
  out.govern=g[0]; out.ratio=g[1]; out.ok=g[1]<=1;
  return out;
}

/* ---------------- v2.9.8 AISC ASD 1989 (9th ed.) — Allowable Stress Design ----------------
   ใช้กับแรงใช้งาน (Service / ไม่คูณ factor) · หน่วย kg, cm, ksc · สูตรต้นฉบับเป็น ksi/in → แปลงด้วย 1 ksi = 70.307 ksc
   D1 (F_t), E2 (F_a), F1/F2/F3 (F_b), F4 (F_v), H1/H2 (แรงร่วม), J2.5 (รอยเชื่อม) */
const DESIGN_METHODS={
  ASD89:{name:'AISC ASD 1989 (9th Ed.) — หน่วยแรงที่ยอมให้',short:'ASD 89',set:'TH2566',
    note:'เหล็กรูปพรรณ / แผ่นเหล็ก / รอยเชื่อม ใช้ Load Combination ใช้งาน (ไม่คูณ factor) · Anchor ใช้ ACI 318-25 กำลังประลัย (คูณ factor) แยกชุด'},
  ASD360:{name:'AISC 360-22 ASD — R<sub>n</sub>/Ω',short:'360-22 ASD',set:'ASCE7-ASDU',
    note:'เหล็ก ใช้ ASCE 7 §2.4 (ใช้งาน) · R<sub>n</sub>/Ω (φΩ = 1.5) · Anchor ใช้ ASCE 7 §2.3 กำลังประลัย แยกชุด'},
  LRFD:{name:'AISC 360-22 LRFD — φR<sub>n</sub>',short:'360-22 LRFD',set:'ASCE7-LRFD',
    note:'เหล็กและ Anchor ใช้ Load Combination กำลังประลัย (คูณ factor) ชุดเดียวกัน'}};
const methodOf=cfg=>{ const m=cfg&&(cfg.method||cfg); return DESIGN_METHODS[m]?m:'ASD89'; };
function memberCheckASD89(sec, mat, F, opt){
  const Fy=mat.Fy, Fu=mat.Fu, L=F.L, out={steps:[],sec:sec.name,method:'ASD89'}, fyk=Fy/KSI, sfy=Math.sqrt(fyk);
  const K=opt.K||1, Lb=(opt.kLb||1)*L, Cb=opt.Cb||1, r=[], f0=v=>Math.round(v).toLocaleString('en-US');
  out.steps.push({t:'วิธีออกแบบ — AISC ASD 1989 (Allowable Stress Design)',h:`ใช้แรงใช้งาน (ไม่คูณ factor) · F<sub>y</sub> = ${f0(Fy)} ksc (${fyk.toFixed(1)} ksi) · F<sub>u</sub> = ${f0(Fu)} ksc · E = ${f0(E)} ksc · ตรวจ f ≤ F (หน่วยแรงที่เกิด ≤ หน่วยแรงที่ยอมให้)`,ok:true});
  // ---- D1 tension
  let Ft=0.60*Fy;
  if(F.Nt>0){
    const fa=F.Nt/sec.A; let h=`F<sub>t</sub> = 0.60F<sub>y</sub> = 0.60×${f0(Fy)} = ${f0(0.60*Fy)} ksc (D1, หน้าตัดเต็ม A<sub>g</sub>) ; 0.50F<sub>u</sub> = ${f0(0.50*Fu)} ksc (D1, A<sub>e</sub> = A<sub>g</sub> รอยเชื่อมรอบ U = 1.0)`;
    Ft=Math.min(0.60*Fy,0.50*Fu);
    if(sec.type==='ROD'){ Ft=Math.min(Ft,0.33*Fu); h+=`<br>เหล็กเส้นเกลียว: F<sub>t</sub> = 0.33F<sub>u</sub> = ${f0(0.33*Fu)} ksc (Table J3.2, พื้นที่เกลียวระบุ)`; }
    const rat=fa/Ft; r.push(['แรงดึง (D1)',rat]); out.phiPt=Ft*sec.A;
    out.steps.push({t:'แรงดึง — AISC ASD 89 D1',h:h+`<br>f<sub>t</sub> = T/A = ${f0(F.Nt)}/${sec.A.toFixed(2)} = ${fa.toFixed(1)} ksc ; F<sub>t</sub> = ${f0(Ft)} ksc → f<sub>t</sub>/F<sub>t</sub> = <b>${rat.toFixed(3)}</b> (T<sub>allow</sub> = ${f0(Ft*sec.A)} kg)`,ok:rat<=1});
    if(sec.type!=='ROD'){ const sl=L/sec.rmin; out.steps.push({t:'ความชะลูดแรงดึง (B7 แนะนำ ≤ 300)',h:`L/r<sub>min</sub> = ${L.toFixed(1)}/${sec.rmin.toFixed(2)} = <b>${sl.toFixed(0)}</b>`,ok:sl<=300,warnOnly:true}); }
  }
  // ---- E2 compression
  let Fa=null, fa=0, Fe2=null;
  if(F.Nc>0){
    if(sec.type==='ROD'){ r.push(['แรงอัด (เหล็กเส้นรับอัดไม่ได้)',99]); out.steps.push({t:'แรงอัด',h:'เหล็กเส้น/Tie Rod รับแรงอัดไม่ได้ → ต้องเปลี่ยนเป็นหน้าตัดรับแรงอัด',ok:false}); }
    else{
      const rr=(sec.type==='H'||sec.type==='C')?sec.ry:sec.rmin, KLr=K*L/rr, Cc=Math.sqrt(2*Math.PI**2*E/Fy);
      if(KLr<=Cc){ const q=KLr/Cc, FS=5/3+3/8*q-q**3/8; Fa=(1-q*q/2)*Fy/FS;
        out.steps.push({t:'แรงอัด — AISC ASD 89 E2',h:`KL/r = ${K}×${L.toFixed(1)}/${rr.toFixed(2)} = ${KLr.toFixed(1)} ${KLr<=200?'≤ 200 (B7)':'<b class="fail">&gt; 200</b>'} ; C<sub>c</sub> = √(2π²E/F<sub>y</sub>) = ${Cc.toFixed(1)}<br>`+
          `KL/r ≤ C<sub>c</sub> → F.S. = 5/3 + 3/8(KL/r)/C<sub>c</sub> − 1/8(KL/r)³/C<sub>c</sub>³ = ${FS.toFixed(3)}<br>F<sub>a</sub> = [1 − (KL/r)²/(2C<sub>c</sub>²)]F<sub>y</sub>/F.S. = [1 − ${(q*q/2).toFixed(4)}]×${f0(Fy)}/${FS.toFixed(3)} = <b>${f0(Fa)} ksc</b> (E2-1)`,ok:KLr<=200}); }
      else { Fa=12*Math.PI**2*E/(23*KLr**2);
        out.steps.push({t:'แรงอัด — AISC ASD 89 E2',h:`KL/r = ${KLr.toFixed(1)} &gt; C<sub>c</sub> = ${Cc.toFixed(1)} → F<sub>a</sub> = 12π²E/(23(KL/r)²) = <b>${f0(Fa)} ksc</b> (E2-2)${KLr>200?' <b class="fail">KL/r &gt; 200</b>':''}`,ok:KLr<=200}); }
      fa=F.Nc/sec.A; const rat=fa/Fa; r.push(['แรงอัด (E2)',rat]); out.phiPc=Fa*sec.A;
      out.steps.push({t:'หน่วยแรงอัด',h:`f<sub>a</sub> = P/A = ${f0(F.Nc)}/${sec.A.toFixed(2)} = ${fa.toFixed(1)} ksc → f<sub>a</sub>/F<sub>a</sub> = ${fa.toFixed(1)}/${Fa.toFixed(1)} = <b>${rat.toFixed(3)}</b> (P<sub>allow</sub> = ${f0(Fa*sec.A)} kg)`,ok:rat<=1});
      if(KLr>200) r.push(['KL/r > 200',1.01]);
      // B5 slender elements (Table B5.1)
      let slender=false, sl='';
      if(sec.type==='H'||sec.type==='C'){ const lf=(sec.type==='H'?sec.bf/2:sec.bf)/sec.tf, lw=sec.h/sec.tw; slender=lf>95/sfy||lw>253/sfy; sl=`b/t = ${lf.toFixed(1)} (≤ 95/√F<sub>y</sub> = ${(95/sfy).toFixed(1)}), h/t<sub>w</sub> = ${lw.toFixed(1)} (≤ 253/√F<sub>y</sub> = ${(253/sfy).toFixed(1)})`; }
      if(sec.type==='RHS'){ const l=(sec.d-3*sec.t)/sec.t; slender=l>238/sfy; sl=`b/t = ${l.toFixed(1)} (≤ 238/√F<sub>y</sub> = ${(238/sfy).toFixed(1)})`; }
      if(sec.type==='L'){ const l=sec.b/sec.t; slender=l>76/sfy; sl=`b/t = ${l.toFixed(1)} (≤ 76/√F<sub>y</sub> = ${(76/sfy).toFixed(1)})`; }
      if(sl){ out.steps.push({t:'ชิ้นส่วนบาง — Table B5.1 (แรงอัด)',h:sl+(slender?' → <b class="fail">Slender element: ต้องใช้ Q (Appendix B5) — เลือกหน้าตัดอื่น</b>':' → ไม่บาง'),ok:!slender}); if(slender) r.push(['Slender element (B5)',1.01]); }
      const rb=sec.rx||Math.sqrt(sec.Ix/sec.A), klb=K*L/rb; Fe2=12*Math.PI**2*E/(23*klb**2);
    }
  }
  // ---- F flexure + F4 shear
  if(opt.kind!=='truss' && F.M>0){
    const S=sec.Sx||sec.Ix/(sec.d/2), fb=F.M/S; let Fb=0.60*Fy, h='';
    if((sec.type==='H'||sec.type==='C')&&sec.axis==='minor'){
      const bt=(sec.type==='H'?sec.bf/2:sec.bf)/sec.tf;
      if(sec.type==='C'){ Fb=0.60*Fy; h=`รางน้ำดัดรอบแกนรอง → F<sub>b</sub> = 0.60F<sub>y</sub> = ${f0(Fb)} ksc (F2.2)`; }
      else if(bt<=65/sfy){ Fb=0.75*Fy; h=`ดัดรอบแกนรอง, b<sub>f</sub>/2t<sub>f</sub> = ${bt.toFixed(1)} ≤ 65/√F<sub>y</sub> = ${(65/sfy).toFixed(1)} (Compact) → F<sub>b</sub> = 0.75F<sub>y</sub> = ${f0(Fb)} ksc (F2-1)`; }
      else if(bt<=95/sfy){ Fb=Fy*(1.075-0.005*bt*sfy); h=`ดัดรอบแกนรอง, Noncompact flange → F<sub>b</sub> = F<sub>y</sub>[1.075 − 0.005(b<sub>f</sub>/2t<sub>f</sub>)√F<sub>y</sub>] = ${f0(Fb)} ksc (F2-3)`; }
      else { Fb=0.60*Fy; h=`ดัดรอบแกนรอง, b<sub>f</sub>/2t<sub>f</sub> &gt; 95/√F<sub>y</sub> → F<sub>b</sub> = 0.60F<sub>y</sub> = ${f0(Fb)} ksc`; }
    } else if(sec.type==='H'||sec.type==='C'){
      const bf=sec.bf, tf=sec.tf, d=sec.d, Af=bf*tf, bt=(sec.type==='H'?bf/2:bf)/tf, dAf=d/Af;
      const Lc=Math.min(76*bf/sfy, 20000/(dAf*fyk));
      const Aeq=Af+(d-2*tf)*sec.tw/6, rT=Math.sqrt((tf*bf**3/12)/Aeq), lr=Lb/rT;
      let Fbmax, hc;
      if(sec.type==='H'&&bt<=65/sfy&&Lb<=Lc){ Fbmax=0.66*Fy; hc=`b<sub>f</sub>/2t<sub>f</sub> = ${bt.toFixed(1)} ≤ 65/√F<sub>y</sub> = ${(65/sfy).toFixed(1)} (Compact) และ L<sub>b</sub> ≤ L<sub>c</sub> → F<sub>b</sub> = 0.66F<sub>y</sub> = ${f0(0.66*Fy)} ksc (F1-1)`; }
      else if(sec.type==='H'&&bt<=95/sfy&&Lb<=Lc){ Fbmax=Fy*(0.79-0.002*bt*sfy); hc=`Noncompact flange (b<sub>f</sub>/2t<sub>f</sub> = ${bt.toFixed(1)}) และ L<sub>b</sub> ≤ L<sub>c</sub> → F<sub>b</sub> = F<sub>y</sub>[0.79 − 0.002(b<sub>f</sub>/2t<sub>f</sub>)√F<sub>y</sub>] = ${f0(Fbmax)} ksc (F1-3)`; }
      else { Fbmax=0.60*Fy; hc=sec.type==='C'?`รางน้ำ (ไม่สมมาตรรอบแกนรอง) → F<sub>b,max</sub> = 0.60F<sub>y</sub> = ${f0(Fbmax)} ksc (F1.3)`:`L<sub>b</sub> &gt; L<sub>c</sub> หรือ Noncompact → F<sub>b,max</sub> = 0.60F<sub>y</sub> = ${f0(Fbmax)} ksc`; }
      Fb=Fbmax;
      h=`L<sub>b</sub> = ${Lb.toFixed(1)} cm ; L<sub>c</sub> = min(76b<sub>f</sub>/√F<sub>y</sub>, 20,000/((d/A<sub>f</sub>)F<sub>y</sub>)) = min(${(76*bf/sfy).toFixed(1)}, ${(20000/(dAf*fyk)).toFixed(1)}) = ${Lc.toFixed(1)} cm (F<sub>y</sub> ksi)<br>`+hc;
      if(Lb>Lc){
        const l1=Math.sqrt(102000*Cb/fyk), l2=Math.sqrt(510000*Cb/fyk); let Fa1, h1;
        if(sec.type==='C'){ Fa1=0; h1='รางน้ำ: ใช้เฉพาะ F1-8'; }
        else if(lr<=l1){ Fa1=0.60*Fy; h1=`l/r<sub>T</sub> = ${lr.toFixed(1)} ≤ √(102×10³C<sub>b</sub>/F<sub>y</sub>) = ${l1.toFixed(1)} → 0.60F<sub>y</sub>`; }
        else if(lr<=l2){ Fa1=(2/3-fyk*lr*lr/(1530000*Cb))*Fy; h1=`${l1.toFixed(1)} &lt; l/r<sub>T</sub> = ${lr.toFixed(1)} ≤ ${l2.toFixed(1)} → F<sub>b</sub> = [2/3 − F<sub>y</sub>(l/r<sub>T</sub>)²/(1,530×10³C<sub>b</sub>)]F<sub>y</sub> = ${f0(Fa1)} ksc (F1-6)`; }
        else { Fa1=170000*Cb/lr**2*KSI; h1=`l/r<sub>T</sub> = ${lr.toFixed(1)} &gt; ${l2.toFixed(1)} → F<sub>b</sub> = 170×10³C<sub>b</sub>/(l/r<sub>T</sub>)² = ${f0(Fa1)} ksc (F1-7)`; }
        const Fb8=12000*Cb/(Lb*dAf)*KSI;
        Fb=Math.min(Fbmax,Math.max(Fa1,Fb8));
        h+=`<br>L<sub>b</sub> &gt; L<sub>c</sub> → ตรวจการโก่งเดาะด้านข้าง: r<sub>T</sub> = ${rT.toFixed(2)} cm (ปีกรับแรงอัด + 1/3 เอวรับอัด) ; C<sub>b</sub> = ${Cb}<br>${h1}<br>`+
           `F<sub>b</sub> = 12×10³C<sub>b</sub>/(l·d/A<sub>f</sub>) = 12,000×${Cb}/(${Lb.toFixed(1)}×${dAf.toFixed(3)}) ksi = ${f0(Fb8)} ksc (F1-8)<br>F<sub>b</sub> = max(F1-6/7, F1-8) ≤ ${f0(Fbmax)} → <b>${f0(Fb)} ksc</b>`;
      }
    } else if(sec.type==='RHS'){
      const bt=(sec.d-3*sec.t)/sec.t; Fb=bt<=190/sfy?0.66*Fy:0.60*Fy;
      h=`ท่อเหลี่ยม b/t = ${bt.toFixed(1)} ${bt<=190/sfy?`≤ 190/√F<sub>y</sub> = ${(190/sfy).toFixed(1)} (Compact) → F<sub>b</sub> = 0.66F<sub>y</sub>`:`&gt; 190/√F<sub>y</sub> → F<sub>b</sub> = 0.60F<sub>y</sub>`} = ${f0(Fb)} ksc (F3-1) — ไม่เกิด LTB`;
    } else { Fb=0.60*Fy; h=`หน้าตัดอื่น (ฉาก/เหล็กเส้น) → F<sub>b</sub> = 0.60F<sub>y</sub> = ${f0(Fb)} ksc (F2.2 / F3.3)`; }
    const rat=fb/Fb; r.push(['ดัด (F1/F2/F3)',rat]); out.phiMn=Fb*S;
    out.steps.push({t:'แรงดัด — AISC ASD 89 F1/F2/F3',h:h+`<br>f<sub>b</sub> = M/S = ${f0(F.M)}/${S.toFixed(2)} = ${fb.toFixed(1)} ksc → f<sub>b</sub>/F<sub>b</sub> = <b>${rat.toFixed(3)}</b> (M<sub>allow</sub> = ${(Fb*S/100).toFixed(0)} kg-m)`,ok:rat<=1});
    // F4 shear
    let Aw, ht, hv;
    if((sec.type==='H'||sec.type==='C')&&sec.axis==='minor'){ Aw=2*sec.bf*sec.tf; ht=(sec.type==='H'?sec.bf/2:sec.bf)/sec.tf; hv=`แกนรอง: A<sub>w</sub> = 2b<sub>f</sub>t<sub>f</sub> = ${Aw.toFixed(2)} cm²`; }
    else if(sec.type==='H'||sec.type==='C'){ Aw=sec.d*sec.tw; ht=sec.h/sec.tw; hv=`A<sub>w</sub> = d·t<sub>w</sub> = ${sec.d.toFixed(1)}×${sec.tw} = ${Aw.toFixed(2)} cm²`; }
    else if(sec.type==='RHS'){ Aw=sec.Aw; ht=sec.hw/sec.t; hv=`A<sub>w</sub> = 2ht = ${Aw.toFixed(2)} cm²`; }
    else { Aw=sec.A/2; ht=0; hv=`A<sub>w</sub> ≈ A/2 = ${Aw.toFixed(2)} cm²`; }
    let Fv=0.40*Fy;
    if(ht>380/sfy){ const kv=5.34, Cv0=45000*kv/(fyk*ht*ht), Cv=Cv0<0.8?Cv0:190/ht*Math.sqrt(kv/fyk); Fv=Math.min(0.40*Fy,Fy*Cv/2.89); hv+=` ; h/t = ${ht.toFixed(1)} &gt; 380/√F<sub>y</sub> = ${(380/sfy).toFixed(1)} → C<sub>v</sub> = ${Cv.toFixed(3)}, F<sub>v</sub> = F<sub>y</sub>C<sub>v</sub>/2.89 = ${f0(Fv)} ksc (F4-2)`; }
    else hv+=` ; h/t = ${ht.toFixed(1)} ≤ 380/√F<sub>y</sub> = ${(380/sfy).toFixed(1)} → F<sub>v</sub> = 0.40F<sub>y</sub> = ${f0(Fv)} ksc (F4-1)`;
    const fv=F.V/Aw, rv=fv/Fv; r.push(['เฉือน (F4)',rv]); out.phiVn=Fv*Aw;
    out.steps.push({t:'แรงเฉือน — AISC ASD 89 F4',h:hv+`<br>f<sub>v</sub> = V/A<sub>w</sub> = ${f0(F.V)}/${Aw.toFixed(2)} = ${fv.toFixed(1)} ksc → f<sub>v</sub>/F<sub>v</sub> = <b>${rv.toFixed(3)}</b>`,ok:rv<=1});
    // H1 / H2 interaction
    if(F.Nc>0&&Fa){ const a=fa/Fa, Cm=0.85;
      if(a>0.15){ if(fa>=Fe2){ r.push(['แรงร่วม (H1-1)',99]); out.steps.push({t:'แรงร่วม — AISC ASD 89 H1',h:`f<sub>a</sub> ≥ F′<sub>e</sub> = ${Fe2.toFixed(0)} ksc → <b class="fail">ไม่เสถียร</b>`,ok:false}); }
        else { const i1=a+Cm*fb/((1-fa/Fe2)*Fb), i2=fa/(0.60*Fy)+fb/Fb; r.push(['แรงร่วม (H1-1)',i1]); r.push(['แรงร่วม (H1-2)',i2]);
          out.steps.push({t:'แรงอัดร่วมดัด — AISC ASD 89 H1-1, H1-2',h:`f<sub>a</sub>/F<sub>a</sub> = ${a.toFixed(3)} &gt; 0.15 ; F′<sub>e</sub> = 12π²E/(23(KL<sub>b</sub>/r<sub>b</sub>)²) = ${f0(Fe2)} ksc ; C<sub>m</sub> = 0.85 (โครงเซ)<br>`+
            `(H1-1) f<sub>a</sub>/F<sub>a</sub> + C<sub>m</sub>f<sub>b</sub>/[(1 − f<sub>a</sub>/F′<sub>e</sub>)F<sub>b</sub>] = ${a.toFixed(3)} + 0.85×${fb.toFixed(1)}/[(1 − ${(fa/Fe2).toFixed(3)})×${Fb.toFixed(1)}] = <b>${i1.toFixed(3)}</b><br>`+
            `(H1-2) f<sub>a</sub>/0.60F<sub>y</sub> + f<sub>b</sub>/F<sub>b</sub> = ${(fa/(0.60*Fy)).toFixed(3)} + ${(fb/Fb).toFixed(3)} = <b>${i2.toFixed(3)}</b>`,ok:Math.max(i1,i2)<=1}); } }
      else { const i3=a+fb/Fb; r.push(['แรงร่วม (H1-3)',i3]); out.steps.push({t:'แรงอัดร่วมดัด — AISC ASD 89 H1-3',h:`f<sub>a</sub>/F<sub>a</sub> = ${a.toFixed(3)} ≤ 0.15 → f<sub>a</sub>/F<sub>a</sub> + f<sub>b</sub>/F<sub>b</sub> = ${a.toFixed(3)} + ${(fb/Fb).toFixed(3)} = <b>${i3.toFixed(3)}</b>`,ok:i3<=1}); } }
    else if(F.Nt>0){ const i=F.Nt/sec.A/Ft+fb/Fb; r.push(['แรงร่วม (H2-1)',i]); out.steps.push({t:'แรงดึงร่วมดัด — AISC ASD 89 H2-1',h:`f<sub>a</sub>/F<sub>t</sub> + f<sub>b</sub>/F<sub>b</sub> = ${(F.Nt/sec.A/Ft).toFixed(3)} + ${(fb/Fb).toFixed(3)} = <b>${i.toFixed(3)}</b>`,ok:i<=1}); }
  }
  out.ratios=r; let g=['-',0]; r.forEach(x=>{ if(x[1]>g[1]) g=x; });
  out.govern=g[0]; out.ratio=g[1]; out.ok=g[1]<=1; return out;
}
/* v2.9.8 ชุด Load Combination ตามวิธีออกแบบ (เหล็ก) + ชุดออกแบบ Anchor/จุดต่อคอนกรีต — ติดป้าย grp ('S' เหล็ก, 'A' Anchor) */
const ANCHOR_SETS={
  TH:{name:'กำลังประลัย วสท./กฎกระทรวง พ.ศ. 2566 (1.4D+1.7L …)',ref:'กฎกระทรวงกำหนดการรับน้ำหนัก ความต้านทาน ความคงทนของอาคาร พ.ศ. 2566 ข้อ 7 (สอดคล้อง วสท. 011008)',src:'TH2566'},
  ACI:{name:'ACI 318-25 §5.3.1 (1.2D+1.6L … = ASCE 7-22 §2.3)',ref:'ACI 318-25 Table 5.3.1 / ASCE/SEI 7-22 §2.3.1',src:'ASCE7-LRFD'},
  NFPA:{name:'NFPA 13 (ท่อดับเพลิง — ใช้ชุดจากการ์ดท่อดับเพลิง)',ref:'NFPA 13 §18.5 / §9.3 (ใช้ชุดแรงท่อดับเพลิง)',src:'TH2566'}};
const STEEL_SRC={ASD89:{k:'TH2566',t:'serv'},ASD360:{k:'ASCE7-ASD',t:'serv'},LRFD:{k:'ASCE7-LRFD',t:'all'}};
function methodCombos(method,aset){
  const m=methodOf(method), a=ANCHOR_SETS[aset]?aset:'TH', out=[], put=(c,g)=>{ const x=out.find(o=>o.id===c.id); if(x){ if(x.grp.indexOf(g)<0) x.grp+=g; return; } out.push(Object.assign({},c,{f:Object.assign({},c.f),grp:g,on:true})); };
  const S=STEEL_SRC[m]; COMBO_SETS[S.k].list.forEach(c=>{ if(S.t==='all'||c.type===S.t) put(c,'S'); });
  COMBO_SETS[ANCHOR_SETS[a].src].list.forEach(c=>{ if(c.type!=='serv') put(c,'A'); });
  return out;
}
const methodSetKey=(m,a)=>'M:'+methodOf(m)+':'+(ANCHOR_SETS[a]?a:'TH');
Object.keys(DESIGN_METHODS).forEach(m=>Object.keys(ANCHOR_SETS).forEach(a=>{ if(a==='NFPA') return; COMBO_SETS[methodSetKey(m,a)]={name:`⚙ ${DESIGN_METHODS[m].short} (เหล็ก) + Anchor ${a==='TH'?'วสท./กฎกระทรวง 2566':'ACI 318-25'}`,ref:'',list:methodCombos(m,a)}; }));
/* ดิสแพตช์ตามวิธีออกแบบ · ASD 360-22: ตรวจ 1.5·แรงใช้งาน ≤ φR_n ⇔ แรงใช้งาน ≤ R_n/Ω (φΩ = 1.5 ทุกสถานะขีดจำกัด D, E, F, G, J) */
const ASD_HEAD=k=>({t:'วิธีออกแบบ — AISC 360-22 ASD (R<sub>n</sub>/Ω)',h:`ใช้แรงใช้งาน (ASCE 7 §2.4) · R<sub>a</sub> ≤ R<sub>n</sub>/Ω ⇔ 1.5R<sub>a</sub> ≤ φR<sub>n</sub> เพราะ φΩ = 0.90×1.67 = 1.00×1.50 = 0.75×2.00 = 1.5 → สมการถัดไปแสดง ${k} = 1.5 × แรงใช้งาน`,ok:true});
const scaleF=(F,s)=>{ const o=Object.assign({},F); ['Nt','Nc','M','V','P'].forEach(k=>{ if(typeof o[k]==='number') o[k]*=s; }); return o; };
function memberDesign(method,sec,mat,F,opt){
  const m=methodOf(method);
  if(m==='ASD89') return memberCheckASD89(sec,mat,F,opt);
  if(m==='ASD360'){ const o=memberCheck(sec,mat,scaleF(F,1.5),opt); o.steps.unshift(ASD_HEAD('P<sub>u</sub>, M<sub>u</sub>, V<sub>u</sub>')); ['phiPt','phiPc','phiMn','phiVn'].forEach(k=>{ if(o[k]) o[k]/=1.5; }); o.method='ASD360'; return o; }
  const o=memberCheck(sec,mat,F,opt); o.method='LRFD'; return o; }

/* ---------------- Plate on concrete — AISC Design Guide 1 (3rd ed.) + J8 ----------------
   pl = {B, N, tp, Fy, fc, A2A1, ed (edge→anchor row along N), ed2 (edge→outer anchor across B), nPerRow, sec}
   f  = {P (+ = อัดเข้าคอนกรีต), M (≥0, kg-cm), V (≥0)} */
const STD_CNUT=4;   // cm ระยะว่างน็อต/ประแจจากผิวชิ้นส่วน
/* v2.9.8 ค่าตามวิธีออกแบบสำหรับแผ่นเหล็กฐาน (AISC DG1) :
   LRFD  φ=0.90  → t = 1.5·l√(f_p/F_y)        ; φ_c f_p = 0.65×0.85f'c√(A2/A1)
   ASD360 Ω=1.67 → t = l√(2·1.67·f_p/F_y)=1.83l√(f_p/F_y) ; f_p = 0.85f'c√(A2/A1)/2.31
   ASD89 F_b=0.75F_y (F2.2) → t = l√(3f_p/F_b)=2.00l√(f_p/F_y) ; F_p = 0.35f'c√(A2/A1) ≤ 0.70f'c (J9) */
function plateMeth(m){ m=methodOf(m);
  if(m==='ASD89') return {m,c1:2.0,c2:2.83,fp:(fc,r)=>Math.min(0.35*fc*r,0.70*fc),
    fpTxt:(fc,r,v)=>`F<sub>p</sub> = 0.35f'c√(A<sub>2</sub>/A<sub>1</sub>) = 0.35×${fc}×${r.toFixed(2)} = ${v.toFixed(1)} ksc (≤ 0.70f'c) — AISC ASD 89 J9`,
    tTxt:'t = l√(3f<sub>p</sub>/F<sub>b</sub>), F<sub>b</sub> = 0.75F<sub>y</sub> (ASD 89 F2.2) = 2.00·l·√(f<sub>p</sub>/F<sub>y</sub>)',ref:'ASD 89 F2.2 + DG1',P:'P',lab:'แรงใช้งาน'};
  if(m==='ASD360') return {m,c1:1.83,c2:2.58,fp:(fc,r)=>0.85*fc*r/2.31,
    fpTxt:(fc,r,v)=>`f<sub>p,max</sub> = 0.85f'c√(A<sub>2</sub>/A<sub>1</sub>)/Ω<sub>c</sub> = 0.85×${fc}×${r.toFixed(2)}/2.31 = ${v.toFixed(1)} ksc — AISC 360-22 J8 (Ω<sub>c</sub> = 2.31)`,
    tTxt:'t = l√(2Ω f<sub>p</sub>/F<sub>y</sub>), Ω = 1.67 → 1.83·l·√(f<sub>p</sub>/F<sub>y</sub>)',ref:'DG1 (ASD Ω = 1.67)',P:'P<sub>a</sub>',lab:'แรงใช้งาน'};
  return {m,c1:1.5,c2:2.11,fp:(fc,r)=>0.65*0.85*fc*r,
    fpTxt:(fc,r,v)=>`φ<sub>c</sub>f<sub>p,max</sub> = 0.65×0.85f'c×√(A<sub>2</sub>/A<sub>1</sub>) = 0.65×0.85×${fc}×${r.toFixed(2)} = ${v.toFixed(1)} ksc (≤ 0.65×1.7f'c) — AISC J8`,
    tTxt:'t = l√(2f<sub>p</sub>/(φF<sub>y</sub>)), φ = 0.90 → 1.5·l·√(f<sub>p</sub>/F<sub>y</sub>)',ref:'DG1 (LRFD φ = 0.90)',P:'P<sub>u</sub>',lab:'แรงประลัย'};
}
function plateCheck(pl, f){
  const PM=plateMeth(pl.method);
  const steps=[]; const B=pl.B, N=pl.N, Fy=pl.Fy;
  const sqrtA=Math.min(2, Math.sqrt(Math.max(1,pl.A2A1||1)));
  const fpmax=PM.fp(pl.fc,sqrtA), qmax=fpmax*B;
  steps.push({t:'กำลังแบกทานคอนกรีต — '+(PM.m==='ASD89'?'AISC ASD 89 J9':'AISC 360-22 J8')+' ('+PM.lab+')',h:`${PM.fpTxt(pl.fc,sqrtA,fpmax)} ; q<sub>max</sub> = f<sub>p</sub>·B = ${fpmax.toFixed(1)}×${B} = ${qmax.toFixed(1)} kg/cm`,ok:true});
  const P=f.P, M=Math.abs(f.M), fr=N/2-pl.ed;   // fr = ระยะศูนย์กลางแผ่น → แถว anchor
  let Y=0, q=0, Tu=0, Tall=0, mode='', ok=true, both=false, eN=0;
  if(P>0 && M/P <= N/2-P/(2*qmax)){
    const e=M/P; Y=N-2*e; q=P/Y; mode='small';
    steps.push({t:'กรณีโมเมนต์น้อย (DG1 §3.3)',h:`e = M<sub>u</sub>/P<sub>u</sub> = ${(M/100).toFixed(1)}×100/${P.toFixed(0)} = ${e.toFixed(2)} cm ≤ e<sub>crit</sub> = N/2 − P<sub>u</sub>/(2q<sub>max</sub>) = ${(N/2-P/(2*qmax)).toFixed(2)} cm<br>Y = N − 2e = ${N} − 2×${e.toFixed(2)} = ${Y.toFixed(2)} cm ; q = P<sub>u</sub>/Y = ${q.toFixed(1)} kg/cm → f<sub>p</sub> = q/B = ${(q/B).toFixed(1)} ksc ≤ ${fpmax.toFixed(1)} → ไม่มีแรงดึงใน Anchor`,ok:q<=qmax+1e-6});
  } else if(P<0 && M<=(-P)*fr){
    // uplift: both rows in tension (rigid plate, two rows)
    const T=-P, Tt=T/2+M/(2*fr), Tc=T/2-M/(2*fr); Tu=Tt; Tall=T; both=true; eN=M/T; mode='uplift';
    steps.push({t:'กรณีแรงถอน (Uplift) — Anchor รับแรงดึงทั้งสองแถว',h:`T = ${T.toFixed(0)} kg ; แถวดึงมาก T<sub>1</sub> = T/2 + M/(2f) = ${T.toFixed(0)}/2 + ${M.toFixed(0)}/(2×${fr.toFixed(2)}) = ${Tt.toFixed(0)} kg ; แถวที่ 2 = ${Tc.toFixed(0)} kg ; e'<sub>N</sub> = M/T = ${eN.toFixed(2)} cm`,ok:true});
  } else {
    const kk=fr+N/2, disc=kk*kk-2*(P*fr+M)/qmax; mode='large';
    if(disc<0){ ok=false; steps.push({t:'กรณีโมเมนต์มาก (DG1 §3.4)',h:`(f+N/2)² − 2(P<sub>u</sub>f+M<sub>u</sub>)/q<sub>max</sub> = ${disc.toFixed(1)} &lt; 0 → <b class="fail">แผ่นเล็กเกินไป ต้องขยาย N หรือ B</b>`,ok:false}); Y=N; Tu=NaN; }
    else{ Y=kk-Math.sqrt(disc); Tu=qmax*Y-P; q=qmax;
      steps.push({t:'กรณีโมเมนต์มาก (DG1 §3.4)',h:`f = N/2 − ระยะขอบ = ${N}/2 − ${pl.ed} = ${fr.toFixed(2)} cm<br>Y = (f+N/2) − √[(f+N/2)² − 2(P<sub>u</sub>f + M<sub>u</sub>)/q<sub>max</sub>] = ${kk.toFixed(2)} − √(${(kk*kk).toFixed(1)} − 2×(${P.toFixed(0)}×${fr.toFixed(2)} + ${M.toFixed(0)})/${qmax.toFixed(1)}) = ${Y.toFixed(2)} cm<br>T<sub>u</sub> = q<sub>max</sub>Y − P<sub>u</sub> = ${qmax.toFixed(1)}×${Y.toFixed(2)} − (${P.toFixed(0)}) = <b>${Tu.toFixed(0)} kg</b> (รวมแถว Anchor ด้านดึง)`,ok:true}); }
    Tall=Tu;
  }
  // plate thickness
  const s=pl.sec||{type:'H',d:10,bf:10,tf:1};
  /* v2.9.4 ชิ้นส่วนขนานแผ่น (เสาเชื่อมทาบแผ่นตลอดความยาว N): แผ่นถูกเสาค้ำตลอด N → ยื่นเฉพาะด้านข้าง n = (B − 0.95b)/2 */
  const dd=pl.par?N/0.95:(s.depth||s.d), bb=s.width||s.bf;
  const m=(N-0.95*dd)/2, n=(s.type==='H'||s.type==='C')&&!pl.par?(B-0.8*bb)/2:(B-0.95*bb)/2;
  const ln=(s.type==='H'||s.type==='C')&&!pl.par&&dd>0&&bb>0?Math.sqrt(dd*bb)/4:0;   // v2.15.1 DG1 Eq.3.1.3: λn′ = λ√(d·b_f)/4 (λ = 1 ค่าเผื่อปลอดภัย)
  const l=Math.max(m,n,ln,0.1);
  let tb=0, ht='';
  if(Y>0 && q>0){ const fp=q/B; tb = Y>=l ? PM.c1*l*Math.sqrt(fp/Fy) : PM.c2*Math.sqrt(fp*Y*(l-Y/2)/Fy);
    ht=`m = (N−0.95d)/2 = (${N}−0.95×${dd.toFixed(1)})/2 = ${m.toFixed(2)} ; n = ${n.toFixed(2)}${ln>0?` ; λn′ = √(d·b<sub>f</sub>)/4 = √(${dd.toFixed(1)}×${bb.toFixed(1)})/4 = ${ln.toFixed(2)} (λ = 1)`:''} → l = max = ${l.toFixed(2)} cm ; f<sub>p</sub> = ${fp.toFixed(1)} ksc<br>`+
       (Y>=l?`Y ≥ l → ${PM.tTxt}<br>t<sub>p,req</sub> = ${PM.c1}×${l.toFixed(2)}×√(${fp.toFixed(1)}/${Fy}) = ${tb.toFixed(2)} cm (DG1 3.3.14a, ${PM.ref})`:`Y &lt; l → t<sub>p,req</sub> = ${PM.c2}√(f<sub>p</sub>Y(l−Y/2)/F<sub>y</sub>) = ${tb.toFixed(2)} cm (DG1 3.4.7b, ${PM.ref})`); }
  const flange=(s.type==='H'||s.type==='C')?(s.tf||0):(s.t||0);
  const x=pl.par?((pl.nPerRow>1?B/2-pl.ed2:0)-bb/2):(fr-dd/2+flange/2); let tt=0;
  const Tplate=both?Tu:Tu;
  if(pl.par&&Tplate>0){ if(x<STD_CNUT){ ok=false; ht+=`<br>ด้านแรงดึง: Anchor อยู่ห่างขอบเสาเพียง x = ${x.toFixed(2)} cm (&lt; ${STD_CNUT} cm ใส่น็อตไม่ได้/ชนเสา) → <b class="fail">ต้องใช้ Anchor ≥ 2 ดอกต่อแถว และ B ≥ b + 2(${STD_CNUT} + ระยะขอบ)</b>`; }
    if(x>0){ const b1=Math.min(N/2,2*x), be=2*b1; tt=PM.c2*Math.sqrt(Tplate*x/(be*Fy)); ht+=`<br>ด้านแรงดึง (แผ่นยื่นสองข้างเสา, Anchor ข้างละแถว): x = (B/2 − ระยะขอบ) − b/2 = (${B}/2 − ${pl.ed2}) − ${bb.toFixed(1)}/2 = ${x.toFixed(2)} cm ; ความกว้างรับต่อข้าง b<sub>1</sub> = min(N/2, 2x) = ${b1.toFixed(1)} cm → b<sub>eff</sub> = 2b<sub>1</sub> = ${be.toFixed(1)} cm<br>t<sub>p,req</sub> = ${PM.c2}√(T x/(b<sub>eff</sub>F<sub>y</sub>)) = ${PM.c2}√(${Tplate.toFixed(0)}×${x.toFixed(2)}/(${be.toFixed(1)}×${Fy})) = ${tt.toFixed(2)} cm (DG1 3.4.8)`; } }
  else if(Tplate>0 && x>0){ tt=PM.c2*Math.sqrt(Tplate*x/(B*Fy)); ht+=`<br>ด้านแรงดึง: x = f − d/2 + t<sub>f</sub>/2 = ${x.toFixed(2)} cm → t<sub>p,req</sub> = ${PM.c2}√(T x/(B·F<sub>y</sub>)) = ${PM.c2}√(${Tplate.toFixed(0)}×${x.toFixed(2)}/(${B}×${Fy})) = ${tt.toFixed(2)} cm (DG1 3.4.8)`; }
  else if(Tplate>0){ ht+='<br>ด้านแรงดึง: x ≤ 0 (Anchor อยู่ภายในหน้าตัด) → ไม่ควบคุม'; }
  const treq=Math.max(tb,tt);
  steps.push({t:'ความหนาแผ่นเหล็ก — AISC DG1',h:ht+`<br>t<sub>p,req</sub> = ${treq.toFixed(2)} cm ; t<sub>p</sub> = ${pl.tp} cm → <b>${(treq/pl.tp).toFixed(3)}</b>`,ok:pl.tp>=treq-1e-9});
  const ratio = Math.max(treq/pl.tp, ok?0:9);
  return {steps,mode,Y,q,Tu:isNaN(Tu)?Infinity:Tu,Tall,both,eN,treq,fpmax,qmax,fr,ok:ok&&pl.tp>=treq-1e-9,ratio};
}

/* plate forces from support reaction (reaction acting on the structure) */
function plateForces(face, R){
  if(face==='wall'){   // ผนังอยู่ซ้าย (x=0) โครงสร้างอยู่ทางขวา ; แกนแผ่น = แนวดิ่ง
    return {P:R.Rx, M:Math.abs(R.Mz), V:Math.abs(R.Ry), Vsign:R.Ry, tensionSide:(R.Mz>=0?'top':'bottom'), shearDir:(R.Ry>=0?'down':'up')};
  }
  if(face==='ceil'){   // v2.10.0 แผ่นยึดใต้พื้น/ใต้คาน: โครงห้อยลง → R<sub>y</sub> ขึ้น = ดึงถอน Anchor (P < 0) · โมเมนต์กลับด้าน (สะท้อนแกนดิ่ง)
    return {P:-R.Ry, M:Math.abs(R.Mz), V:Math.abs(R.Rx), Vsign:R.Rx, tensionSide:(R.Mz>=0?'right':'left'), shearDir:(R.Rx>=0?'left':'right'), ceil:true};
  }
  return {P:R.Ry, M:Math.abs(R.Mz), V:Math.abs(R.Rx), Vsign:R.Rx, tensionSide:(R.Mz>=0?'left':'right'), shearDir:(R.Rx>=0?'left':'right')};
}

/* anchor layout in ACI-17 module coordinates (plate centred at 0,0) */
function anchorLayout(face, pl){
  /* v2.9.11 ผัง Anchor ตามแบบรอยต่อที่ส่งมาจากหน้า Anchor: pl.bn = [[b,n],…] พิกัดบนแผ่น (b ตามแนว B, n ตามแนว N, ศูนย์กลางแผ่น = 0,0) */
  if(Array.isArray(pl.bn)&&pl.bn.length) return pl.bn.map(([b,n])=>face==='wall'?{x:+b,y:+n}:{x:+n,y:+b});
  const rowOff=pl.N/2-pl.ed, nC=Math.max(1,pl.nPerRow|0), span=pl.B/2-pl.ed2;
  const cols=nC===1?[0]:Array.from({length:nC},(_,k)=>-span+2*span*k/(nC-1));
  const pts=[]; [-rowOff,rowOff].forEach(r=>cols.forEach(c=> pts.push(face==='wall'?{x:c,y:r}:{x:r,y:c})));
  return pts;
}
function tensionAnchors(face, pl, tensionSide){
  const all=anchorLayout(face,pl);
  if(face==='wall') return all.filter(p=> tensionSide==='top'? p.y>0 : p.y<0);
  return all.filter(p=> tensionSide==='left'? p.x<0 : p.x>0);
}

/* ---------------- v2.6 แผ่นยึดผนัง 2 จุดซ้อน/ชิดกัน → แผ่นเดียว (Rigid plate: สมดุลแรง + AISC DG1) ----------------
   แกน y = แนวดิ่งบนผนัง (y ของแบบจำลอง) ; แผ่นแยกวางกึ่งกลางที่จุดยึดแต่ละจุด */
function plateGap(yA,NA,yD,ND){ return Math.max(yA-NA/2,yD-ND/2)-Math.min(yA+NA/2,yD+ND/2); } // + = ช่องว่างระหว่างขอบแผ่น, − = ซ้อนกัน
/* รวมแรงปฏิกิริยาหลายจุดไปที่ศูนย์กลางแผ่น yc : ΣRx, ΣRy, Mz = ΣMz,i − Σ(y_i − yc)·Rx,i (r × F, ทวนเข็มเป็นบวก) */
function mergeForces(parts,yc){ let Rx=0,Ry=0,Mz=0; parts.forEach(p=>{ Rx+=p.R.Rx; Ry+=p.R.Ry; Mz+=(p.R.Mz||0)-(p.y-yc)*p.R.Rx; }); return {Rx,Ry,Mz}; }
/* pl = {B,N,tp,Fy,fc,A2A1,ed,ed2,nPerRow,yc}; parts = [{id,y,R,dep,wid,sec}] (dep = ความลึกรอยหน้าตัดบนแผ่นตามแนว y) */
function mergedPlateCheck(pl,parts){
  const yc=pl.yc||0, R=mergeForces(parts,yc), f=plateForces('wall',R), B=pl.B, N=pl.N, Fy=pl.Fy;
  const f0=v=>Math.round(v).toLocaleString('en-US'), f2=v=>(+v).toFixed(2);
  const eq={t:'สมดุลแรงของแผ่นรวม (แผ่นเหล็กแข็งแผ่นเดียว) — ย้ายแรงทุกจุดไปศูนย์กลางแผ่น',h:
    parts.map(p=>`จุด ${p.id} (y = ${f2(p.y)} cm, e = y − y<sub>c</sub> = ${f2(p.y-yc)} cm): R<sub>x</sub> = ${f0(p.R.Rx)} kg, R<sub>y</sub> = ${f0(p.R.Ry)} kg, M = ${f0(p.R.Mz||0)} kg-cm`).join('<br>')+
    `<br>ΣR<sub>x</sub> = ${f0(R.Rx)} kg → P<sub>u</sub> = ${f0(f.P)} kg ${f.P>=0?'(อัดเข้าคอนกรีต)':'(ถอนออก)'} ; ΣR<sub>y</sub> = V<sub>u</sub> = ${f0(f.V)} kg<br>`+
    `M<sub>u</sub> = ΣM<sub>i</sub> − Σ e<sub>i</sub>·R<sub>x,i</sub> = ${parts.map(p=>`${f0(p.R.Mz||0)} − (${f2(p.y-yc)})(${f0(p.R.Rx)})`).join(' + ')} = <b>${f0(R.Mz)} kg-cm</b> → ด้านดึง: ${f.tensionSide==='top'?'บน':'ล่าง'}`,ok:true};
  // ส่วนแรงแบกทาน/แรงดึง Anchor: DG1 กับแผ่น B×N (หน้าตัดสมมุติเล็กมาก ใช้เฉพาะสมดุล ไม่ใช้ส่วนความหนา)
  const g=plateCheck(Object.assign({},pl,{sec:{type:'PL',d:0.01,bf:0.01,t:0}}),f), steps=[eq].concat(g.steps.slice(0,-1));
  const top=f.tensionSide==='top', yEdge=top?yc-N/2:yc+N/2, sgn=top?-1:1, rowOff=N/2-pl.ed;
  const isI=s=>s&&(s.type==='H'||s.type==='C'), tfOf=s=>isI(s)?(s.tf||0):(s.t||0);
  let tb=0, tt=0, h='';
  if(g.Y>0&&g.q>0){
    let best=null; parts.forEach(p=>{ const m=Math.max(0,(yEdge-(p.y+sgn*0.95*p.dep/2))*sgn), n=Math.max(0,isI(p.sec)?(B-0.8*p.wid)/2:(B-0.95*p.wid)/2); if(!best||m<best.m) best={p,m,n}; });
    const l=Math.max(best.m,best.n,0.1), fp=g.q/B;
    const PM=plateMeth(pl.method); tb=g.Y>=l?PM.c1*l*Math.sqrt(fp/Fy):PM.c2*Math.sqrt(fp*g.Y*(l-g.Y/2)/Fy);
    h+=`ด้านแบกทาน (ขอบ${top?'ล่าง':'บน'} y = ${f2(yEdge)} cm): ชิ้นส่วนใกล้ขอบที่สุด = จุด ${best.p.id} → m = ระยะขอบ → 0.95d = ${f2(best.m)} cm ; n = ${f2(best.n)} cm → l = ${f2(l)} cm ; f<sub>p</sub> = q/B = ${fp.toFixed(1)} ksc<br>`+
       (g.Y>=l?`Y ≥ l → t<sub>p,req</sub> = ${PM.c1}·l·√(f<sub>p</sub>/F<sub>y</sub>) = ${PM.c1}×${f2(l)}×√(${fp.toFixed(1)}/${Fy}) = ${tb.toFixed(2)} cm (DG1 3.3.14a)`:`Y &lt; l → t<sub>p,req</sub> = ${PM.c2}√(f<sub>p</sub>Y(l−Y/2)/F<sub>y</sub>) = ${tb.toFixed(2)} cm (DG1 3.4.7b)`);
  }
  const PM2=plateMeth(pl.method);
  const rows=g.both?[[yc+rowOff,top?g.Tu:g.Tall-g.Tu],[yc-rowOff,top?g.Tall-g.Tu:g.Tu]]:(isFinite(g.Tu)&&g.Tu>0?[[top?yc+rowOff:yc-rowOff,g.Tu]]:[]);
  rows.forEach(([yr,T])=>{ if(!(T>0)) return; let b=null; parts.forEach(p=>{ const x=Math.abs(yr-p.y)-p.dep/2+tfOf(p.sec)/2; if(!b||x<b.x) b={p,x}; });
    if(b.x>0){ const t=PM2.c2*Math.sqrt(T*b.x/(B*Fy)); tt=Math.max(tt,t); h+=`${h?'<br>':''}แถว Anchor ดึงที่ y = ${f2(yr)} cm (T = ${f0(T)} kg): ผิวชิ้นส่วนใกล้สุด = จุด ${b.p.id} → x = |y<sub>แถว</sub> − y<sub>${b.p.id}</sub>| − d/2 + t<sub>f</sub>/2 = ${f2(b.x)} cm → t<sub>p,req</sub> = 2.11√(T·x/(B·F<sub>y</sub>)) = 2.11√(${f0(T)}×${f2(b.x)}/(${B}×${Fy})) = ${t.toFixed(2)} cm (DG1 3.4.8)`; }
    else h+=`${h?'<br>':''}แถว Anchor ดึงที่ y = ${f2(yr)} cm อยู่ในหน้าตัดจุด ${b.p.id} → ไม่ควบคุม`; });
  const treq=Math.max(tb,tt);
  steps.push({t:'ความหนาแผ่นรวม — AISC DG1 (Cantilever จากผิวชิ้นส่วนที่ใกล้ที่สุด)',h:(h||'ไม่มีแรงแบกทาน/แรงดึงที่ควบคุม')+`<br>t<sub>p,req</sub> = ${treq.toFixed(2)} cm ; t<sub>p</sub> = ${pl.tp} cm → <b>${(treq/pl.tp).toFixed(3)}</b>`,ok:pl.tp>=treq-1e-9});
  const ok=isFinite(g.Tu)&&pl.tp>=treq-1e-9;
  return Object.assign({},g,{steps,treq,tb,tt,R,pf:f,merged:true,ok,ratio:Math.max(treq/pl.tp,isFinite(g.Tu)?0:9)});
}

/* ---------------- Fillet weld member→plate — AISC J2.4 (elastic line method) ---------------- */
const WELD_MIN = t => t<=0.6?0.3:(t<=1.3?0.5:(t<=1.9?0.6:0.8));   // Table J2.4 (cm)
function weldCheck(sec, w, FEXX, f, tPlate, LwTruss, meth){
  const WM=methodOf(meth||'LRFD'), phiRn=(WM==='LRFD'?0.75:0.50)*0.60*FEXX*0.707*w;     // kg/cm
  let Lw, Sw, Lv, h='';
  if(sec.par){ const Lp=sec.Lp||20; Lw=2*Lp; Lv=Lw; Sw=2*Lp*Lp/6;
    h=`รอยเชื่อมเสาทาบแผ่น (2 แนวตามขอบปีกเสา ยาวเท่าแผ่น N): L<sub>w</sub> = 2×${Lp} = ${Lw.toFixed(1)} cm ; S<sub>w</sub> = 2N²/6 = ${Sw.toFixed(1)} cm² ; เส้นรับเฉือน = ${Lv.toFixed(1)} cm`; }
  else if((sec.type==='H'||sec.type==='C')&&sec.axis==='minor'){
    const hw=sec.d-2*sec.tf; Lw=2*sec.bf+2*(sec.bf-sec.tw)+2*hw; Lv=2*sec.bf;
    const Iw=2*sec.bf**3/12+2*(sec.bf-sec.tw)**3/12+2*hw*(sec.tw/2)**2; Sw=Iw/(sec.bf/2);
    h=`รอยเชื่อมรอบหน้าตัด (ดัดรอบแกนรอง): L<sub>w</sub> = ${Lw.toFixed(1)} cm ; S<sub>w,y</sub> = ${Sw.toFixed(1)} cm² ; เส้นรับเฉือน (ปีก) = 2b<sub>f</sub> = ${Lv.toFixed(1)} cm`;
  } else if(sec.type==='H'||sec.type==='C'){
    const hw=sec.d-2*sec.tf; Lw=2*sec.bf+2*(sec.bf-sec.tw)+2*hw; Lv=2*hw;
    const Iw=2*sec.bf*(sec.d/2)**2+2*(sec.bf-sec.tw)*(sec.d/2-sec.tf)**2+2*hw**3/12; Sw=Iw/(sec.d/2);
    h=`รอยเชื่อมรอบหน้าตัด: L<sub>w</sub> = 2b<sub>f</sub> + 2(b<sub>f</sub>−t<sub>w</sub>) + 2h = ${Lw.toFixed(1)} cm ; S<sub>w</sub> = ${Sw.toFixed(1)} cm² ; เส้นรับเฉือน (เอว) = ${Lv.toFixed(1)} cm`;
  } else if(sec.type==='RHS'){
    const b=sec.d; Lw=4*b; Lv=2*b; const Iw=2*b*(b/2)**2+2*b**3/12; Sw=Iw/(b/2);
    h=`รอยเชื่อมรอบท่อ: L<sub>w</sub> = 4b = ${Lw.toFixed(1)} cm ; S<sub>w</sub> = ${Sw.toFixed(1)} cm² ; เส้นรับเฉือน = 2b = ${Lv.toFixed(1)} cm`;
  } else { Lw=LwTruss||20; Lv=Lw; Sw=Infinity; h=`ชิ้นส่วนรับแรงตามแนวแกน: ความยาวรอยเชื่อมรวม L<sub>w</sub> = ${Lw.toFixed(1)} cm`; }
  const fa=Math.abs(f.P)/Lw, fb=isFinite(Sw)?Math.abs(f.M)/Sw:0, fv=Math.abs(f.V)/Lv;
  const fr=Math.sqrt((fa+fb)**2+fv**2), rat=fr/phiRn;
  const tmin=Math.min(tPlate, (sec.tf||sec.t||sec.tw||1));
  const wmin=WELD_MIN(Math.min(tPlate, sec.type==='H'||sec.type==='C'?Math.max(sec.tf,sec.tw):(sec.t||1)));
  const steps=[{t:'รอยเชื่อม Fillet — AISC J2.4',h:h+`<br>f<sub>a</sub> = P/L<sub>w</sub> = ${fa.toFixed(1)}, f<sub>b</sub> = M/S<sub>w</sub> = ${fb.toFixed(1)}, f<sub>v</sub> = V/L<sub>v</sub> = ${fv.toFixed(1)} kg/cm → f<sub>r</sub> = √((f<sub>a</sub>+f<sub>b</sub>)² + f<sub>v</sub>²) = ${fr.toFixed(1)} kg/cm<br>`+
    (WM==='ASD89'?`F<sub>v</sub> = 0.30F<sub>EXX</sub> (ASD 89 Table J2.5) → R<sub>allow</sub> = 0.30×${FEXX}×0.707×${w} = ${phiRn.toFixed(1)} kg/cm (แรงใช้งาน)`:WM==='ASD360'?`R<sub>n</sub>/Ω = 0.60F<sub>EXX</sub>×0.707w/2.00 = 0.60×${FEXX}×0.707×${w}/2.00 = ${phiRn.toFixed(1)} kg/cm (J2.4, Ω = 2.00)`:`φR<sub>n</sub> = 0.75×0.60F<sub>EXX</sub>×0.707w = 0.75×0.60×${FEXX}×0.707×${w} = ${phiRn.toFixed(1)} kg/cm`)+` → <b>${rat.toFixed(3)}</b>`,ok:rat<=1},
    {t:'ขนาดรอยเชื่อมต่ำสุด — Table J2.4',h:`w = ${(w*10).toFixed(0)} mm ≥ w<sub>min</sub> = ${(wmin*10).toFixed(0)} mm`,ok:w>=wmin-1e-9}];
  return {steps,ratio:Math.max(rat, w>=wmin-1e-9?0:1.01),ok:rat<=1&&w>=wmin-1e-9,phiRn,fr,wmin,tmin};
}

/* ---------------- Bolts — AISC J3 ---------------- */
function boltBasic(db, grade, t, Fu){
  const Ab=Math.PI*db*db/4, g=BOLT_GRADES[grade];
  return {Ab, phiRnv:0.75*g.Fnv*Ab, phiRnt:0.75*g.Fnt*Ab, phiRnb:0.75*2.4*db*t*Fu, Fnt:g.Fnt, Fnv:g.Fnv};
}
// pinned gusset/clip connection for tie/brace (bolts in single shear)
function gussetCheck(j, Pu){
  const b=boltBasic(j.db, j.grade, j.tg, j.Fu), n=j.nb;
  const vb=Math.abs(Pu)/n, rs=vb/b.phiRnv, rb=vb/b.phiRnb;
  const steps=[{t:'Bolt รับแรงเฉือน (Single Shear) — AISC J3.6',h:`A<sub>b</sub> = π×${j.db}²/4 = ${b.Ab.toFixed(3)} cm² ; φR<sub>n</sub> = 0.75×F<sub>nv</sub>×A<sub>b</sub> = 0.75×${b.Fnv}×${b.Ab.toFixed(3)} = ${b.phiRnv.toFixed(0)} kg/ตัว<br>แรงต่อ Bolt = ${Math.abs(Pu).toFixed(0)}/${n} = ${vb.toFixed(0)} kg → <b>${rs.toFixed(3)}</b>`,ok:rs<=1},
    {t:'แรงแบกทานรู Bolt — AISC J3.11',h:`φR<sub>n</sub> = 0.75×2.4·d·t·F<sub>u</sub> = 0.75×2.4×${j.db}×${j.tg}×${j.Fu} = ${b.phiRnb.toFixed(0)} kg/ตัว → <b>${rb.toFixed(3)}</b> <i>(ตรวจ block shear/ระยะขอบเพิ่มเติมตาม J4.3, J3.4)</i>`,ok:rb<=1}];
  return {steps,ratio:Math.max(rs,rb),ok:rs<=1&&rb<=1};
}
// extended end-plate (simplified): bolts in 2 columns, nbt in tension zone, nb total
function endPlateCheck(j, sec, f){
  const b=boltBasic(j.db, j.grade, j.tp, j.Fu);
  const dm=sec.axis==='minor'?Math.max(1,sec.bf-2*j.db):sec.d-(sec.tf||sec.t||0);   // แกนรอง: แขนโมเมนต์ ≈ ระยะแถว Bolt ข้ามปีก
  const Tb=Math.abs(f.M)/dm/j.nbt + Math.max(0,f.N)/j.nb;
  const frv=Math.abs(f.V)/j.nb/b.Ab;
  const Fntp=Math.min(b.Fnt, 1.3*b.Fnt - b.Fnt/(0.75*b.Fnv)*frv);
  const phiT=0.75*Fntp*b.Ab, rt=Tb/phiT, rv=(Math.abs(f.V)/j.nb)/b.phiRnv, rb=(Math.abs(f.V)/j.nb)/b.phiRnb;
  const bp=j.pf-j.db/2, tmin=Math.sqrt(4*Tb*2*bp/(0.9*j.p*j.Fu));   // 2 bolts per row → tributary p, T per row = 2Tb
  const steps=[
    {t:'แรงดึงใน Bolt จากโมเมนต์',h:`d<sub>m</sub> = d − t<sub>f</sub> = ${dm.toFixed(2)} cm ; T<sub>b</sub> = M/(d<sub>m</sub>·n<sub>t</sub>) + N<sub>t</sub>/n = ${(Math.abs(f.M)/100).toFixed(0)}×100/(${dm.toFixed(2)}×${j.nbt}) + ${Math.max(0,f.N).toFixed(0)}/${j.nb} = ${Tb.toFixed(0)} kg/ตัว`,ok:true},
    {t:'Bolt รับแรงดึงร่วมแรงเฉือน — AISC J3.7',h:`f<sub>rv</sub> = V/(n·A<sub>b</sub>) = ${frv.toFixed(0)} ksc ; F'<sub>nt</sub> = 1.3F<sub>nt</sub> − F<sub>nt</sub>/(φF<sub>nv</sub>)·f<sub>rv</sub> ≤ F<sub>nt</sub> = ${Fntp.toFixed(0)} ksc<br>φR<sub>n</sub> = 0.75×${Fntp.toFixed(0)}×${b.Ab.toFixed(3)} = ${phiT.toFixed(0)} kg → <b>${rt.toFixed(3)}</b>`,ok:rt<=1},
    {t:'Bolt รับแรงเฉือน / แบกทาน — J3.6, J3.11',h:`V/ตัว = ${(Math.abs(f.V)/j.nb).toFixed(0)} kg ; φR<sub>nv</sub> = ${b.phiRnv.toFixed(0)} → ${rv.toFixed(3)} ; φR<sub>nb</sub> = ${b.phiRnb.toFixed(0)} → <b>${Math.max(rv,rb).toFixed(3)}</b>`,ok:rv<=1&&rb<=1},
    {t:'ความหนา End Plate (T-stub ไม่คิด Prying, AISC Manual Part 9)',h:`b' = p<sub>f</sub> − d<sub>b</sub>/2 = ${bp.toFixed(2)} cm ; t<sub>min</sub> = √(4T·b'/(φ·p·F<sub>u</sub>)) = √(4×${(2*Tb).toFixed(0)}×${bp.toFixed(2)}/(0.9×${j.p}×${j.Fu})) = ${tmin.toFixed(2)} cm ; t<sub>p</sub> = ${j.tp} → <b>${(tmin/j.tp).toFixed(3)}</b>`,ok:j.tp>=tmin}];
  const ratio=Math.max(rt,rv,rb,tmin/j.tp);
  return {steps,ratio,ok:ratio<=1,Tb,tmin};
}

/* ---------------- v2.5.5 Bolt pattern (พิกัดจริง) — AISC 360-22 J3.3 / J3.4 / J3.5 / J3.6 / J3.7 / J3.10 ----------------
   พิกัดแผ่นเฉพาะที่: x = ขวาง, y = ตามแนวแรง (Gusset) หรือ ตามความลึกหน้าตัด (End Plate, + = ฝั่งดึง) · หน่วย cm, kg */
const BOLT_EMIN={M12:1.8,M16:2.2,M20:2.6,M22:2.8,M24:3.0};            // AISC Table J3.4M (mm → cm)
const holeDia=db=>+(db+(db<=2.4?0.2:0.3)).toFixed(2);                    // AISC Table J3.3M รูมาตรฐาน
const up05g=x=>Math.ceil(x*2-1e-9)/2;
const JOINT_PATTERNS={
  gusset:[{k:'L1',t:'1 แนว ตามแรง',h:'Bolt เรียงแนวเดียวตามแนวแรงในชิ้นส่วน (ฉาก/แผ่นแคบ)'},
          {k:'L2',t:'2 แนว ขนาน',h:'Bolt 2 แนวคู่กัน (Gusset/ปีกกว้าง)'},
          {k:'G',t:'ตาราง แถว × แนว',h:'กำหนดจำนวนแนวขวางและจำนวนตามแรงเอง'},
          {k:'C',t:'กำหนดพิกัดเอง',h:'ป้อน/แก้พิกัด X/Y ของแต่ละดอกในตาราง'},
          {k:'std',t:'อย่างง่าย (เดิม)',h:'นับจำนวน Bolt อย่างเดียว ไม่ตรวจระยะ'}],
  endplate:[{k:'X4',t:'Extended 4 ดอก',h:'แถวนอกปีกบน/ล่าง แถวละ 2 ดอก (4E)'},
          {k:'X8',t:'Extended 8 ดอก',h:'แถวนอก + แถวในของปีกทั้งสองฝั่ง (8ES)'},
          {k:'F4',t:'Flush 4 ดอก',h:'แผ่นเสมอปีก แถวในปีกบน/ล่าง'},
          {k:'F6',t:'Flush 6 ดอก',h:'Flush + แถวกลางรับเฉือน'},
          {k:'C',t:'กำหนดพิกัดเอง',h:'ป้อน/แก้พิกัด X/Y ของแต่ละดอกในตาราง'},
          {k:'std',t:'อย่างง่าย (เดิม)',h:'นับจำนวน Bolt อย่างเดียว ไม่ตรวจระยะ'}]};
function secDims(sec){ const minor=sec&&sec.axis==='minor';
  const dd=sec?(minor?(sec.bf||sec.d):(sec.d||sec.b||sec.dia||10)):10, tf=sec?(minor?(sec.tw||sec.t||0.5):(sec.tf||sec.t||0.5)):0.5, bf=sec?(minor?(sec.d||sec.bf):(sec.bf||sec.b||sec.d||10)):10;
  return {dd,tf,bf}; }
/* สร้างพิกัดจากรูปแบบ — p = {pat, d, nl, nc, s, g, e, es, pf} */
function jointPattern(type,p,sec){
  const db=BOLT_DIA[p.d]||1.6, emin=BOLT_EMIN[p.d]||1.25*db;
  const g={pat:p.pat,d:p.d,nl:Math.max(1,Math.round(p.nl||2)),nc:Math.max(1,Math.round(p.nc||1)),
    s:+p.s||up05g(3*db), g:+p.g||up05g(3*db), e:+p.e||up05g(Math.max(emin,1.5*db)), es:+p.es||up05g(Math.max(emin,1.5*db)), pf:+p.pf||4};
  let pts=[];
  if(p.pat==='C'&&Array.isArray(p.pts)&&p.pts.length){ pts=p.pts.map(q=>[+q[0]||0,+q[1]||0]); g.B=+p.B||10; g.H=+p.H||10; g.pts=pts; return g; }
  if(type==='gusset'){
    if(p.pat==='L1') g.nc=1; if(p.pat==='L2') g.nc=2;
    for(let c=0;c<g.nc;c++) for(let k=0;k<g.nl;k++) pts.push([+((c-(g.nc-1)/2)*g.g).toFixed(2), +((k-(g.nl-1)/2)*g.s).toFixed(2)]);
    g.B=up05g((g.nc-1)*g.g+2*g.es); g.H=up05g((g.nl-1)*g.s+2*g.e);
  }else{
    const {dd,tf,bf}=secDims(sec), yo=dd/2+g.pf, yi=dd/2-tf-g.pf, x=g.g/2;
    const rows=p.pat==='X8'?[yo,yi,-yi,-yo]:p.pat==='F4'?[yi,-yi]:p.pat==='F6'?[yi,0,-yi]:[yo,-yo];
    rows.forEach(y=>{ pts.push([-x,+y.toFixed(2)],[x,+y.toFixed(2)]); });
    g.nc=2; g.nl=rows.length;
    const ymax=Math.max(...rows.map(Math.abs));
    g.B=up05g(Math.max(bf,g.g+2*g.es)); g.H=up05g(Math.max(dd,2*(ymax+g.e)));
  }
  g.pts=pts; return g;
}
function jointGeoCheck(type,j,geo,f,sec){
  const db=j.db, dh=holeDia(db), t=j.t, Fu=j.Fu, b=boltBasic(db,j.grade,t,Fu), P=geo.pts||[], n=P.length, B=geo.B, H=geo.H;
  const dn=Object.keys(BOLT_DIA).find(k=>BOLT_DIA[k]===db)||'', emin=BOLT_EMIN[dn]||1.25*db;
  const steps=[], items=[], f2=x=>(+x).toFixed(2), f0=x=>(+x).toFixed(0), f3=x=>(+x).toFixed(3);
  const add=(k,t2,h,ratio)=>{ const r=isFinite(ratio)?Math.max(0,ratio):9.99; items.push({k,t:t2,ratio:r,ok:r<=1+1e-9}); steps.push({t:t2,h:h+` → <b>${f3(r)}</b> ${r<=1+1e-9?'✅ ผ่าน':'❌ ไม่ผ่าน'}`,ok:r<=1+1e-9}); };
  if(!n){ add('n','จำนวน Bolt','ยังไม่มี Bolt ในตาราง',9.99); return {steps,items,ratio:9.99,ok:false,n:0}; }
  // ระยะห่าง/ระยะขอบ
  let smin=Infinity, nnMax=0; const nn=P.map((p,i)=>{ let m=Infinity; P.forEach((q,k)=>{ if(k!==i){ const dd=Math.hypot(p[0]-q[0],p[1]-q[1]); m=Math.min(m,dd); smin=Math.min(smin,dd); } }); return m; });
  if(n>1) nnMax=Math.max(...nn);
  const ed=P.map(p=>Math.min(B/2-Math.abs(p[0]),H/2-Math.abs(p[1]))), eAct=Math.min(...ed), eMaxAct=Math.max(...ed);
  const sReq=2.67*db, sMaxL=Math.min(24*t,30), eMaxL=Math.min(12*t,15);
  if(n>1) add('s','ระยะห่าง Bolt ต่ำสุด — AISC J3.3',`s<sub>min</sub> ≥ 2⅔d = 2.67×${f2(db)} = ${f2(sReq)} cm (แนะนำ 3d = ${f2(3*db)}) ; s จริง = ${f2(smin)} cm ; ${f2(sReq)}/${f2(smin)}`,smin>0?sReq/smin:9.99);
  add('e','ระยะขอบต่ำสุด — AISC J3.4 (Table J3.4M)',`แผ่น ${f2(B)} × ${f2(H)} cm ; e<sub>min</sub> (${dn}) = ${f2(emin)} cm ; e จริง (ดอกที่ชิดขอบสุด) = ${f2(eAct)} cm ; ${f2(emin)}/${f2(eAct)}`,eAct>0?emin/eAct:9.99);
  add('smax','ระยะห่าง/ขอบสูงสุด — AISC J3.5',`s ≤ min(24t, 30) = ${f2(sMaxL)} cm${n>1?` (ห่างดอกข้างเคียงมากสุด ${f2(nnMax)})`:''} ; ขอบ ≤ min(12t, 15) = ${f2(eMaxL)} cm (จริง ${f2(eMaxAct)})`,Math.max(n>1?nnMax/sMaxL:0,eMaxAct/eMaxL));
  // l_c ต่อดอก (ทั้งสองทิศตามแนวแรง ใช้ค่าน้อย — แรงกลับทิศได้)
  const lcOf=p=>{ let up=H/2-p[1]-dh/2, dn2=H/2+p[1]-dh/2;
    P.forEach(q=>{ if(Math.abs(q[0]-p[0])<1e-6){ const dy=q[1]-p[1]; if(dy>1e-6) up=Math.min(up,dy-dh); if(dy<-1e-6) dn2=Math.min(dn2,-dy-dh); } });
    return Math.max(0,Math.min(up,dn2)); };
  const lc=P.map(lcOf), rb=lc.map(l=>0.75*Math.min(1.2*l*t*Fu,2.4*db*t*Fu)), per=rb.map(r=>Math.min(b.phiRnv,r)), sum=per.reduce((a,c)=>a+c,0);
  const lcMin=Math.min(...lc), iMin=lc.indexOf(lcMin);
  const bearTxt=`d<sub>h</sub> = ${f2(dh)} cm (Table J3.3M) ; l<sub>c</sub> น้อยสุด = ${f2(lcMin)} cm (ดอกที่ ${iMin+1}) ; φR<sub>n</sub> = 0.75×min(1.2·l<sub>c</sub>·t·F<sub>u</sub>, 2.4·d·t·F<sub>u</sub>) = 0.75×min(1.2×${f2(lcMin)}×${t}×${Fu}, 2.4×${f2(db)}×${t}×${Fu}) = ${f0(rb[iMin])} kg ; ΣR = Σ min(φR<sub>nv</sub>, φR<sub>n,i</sub>) = ${f0(sum)} kg`;
  if(type==='gusset'){
    const Pu=Math.abs(f.Pu||0);
    add('v','Bolt รับแรงเฉือน (Single Shear) — AISC J3.6',`A<sub>b</sub> = π×${f2(db)}²/4 = ${f3(b.Ab)} cm² ; φR<sub>nv</sub> = 0.75×${b.Fnv}×${f3(b.Ab)} = ${f0(b.phiRnv)} kg/ดอก ; P<sub>u</sub>/n = ${f0(Pu)}/${n} = ${f0(Pu/n)} kg`,(Pu/n)/b.phiRnv);
    add('b','แบกทาน/ฉีกขาดรอบรู ทั้งกลุ่ม — AISC J3.10',bearTxt+` ; P<sub>u</sub> = ${f0(Pu)} kg ; ${f0(Pu)}/${f0(sum)}`,sum>0?Pu/sum:9.99);
  }else{
    const ys=P.map(p=>p[1]), yb=ys.reduce((a,c)=>a+c,0)/n, Iy=ys.reduce((a,y)=>a+(y-yb)**2,0), ymax=Math.max(...ys.map(y=>y-yb));
    const M=Math.abs(f.M||0), N=Math.max(0,f.N||0), V=Math.abs(f.V||0);
    const Tb=(Iy>1e-9?M*ymax/Iy:(M>0?Infinity:0))+N/n, frv=V/n/b.Ab;
    const Fntp=Math.min(b.Fnt,1.3*b.Fnt-b.Fnt/(0.75*b.Fnv)*frv), phiT=0.75*Fntp*b.Ab;
    steps.push({t:'แรงดึงใน Bolt จากโมเมนต์ (กลุ่ม Bolt แบบยืดหยุ่น)',h:`ȳ = ${f2(yb)} cm ; Σ(y−ȳ)² = ${f2(Iy)} cm² ; y<sub>max</sub> = ${f2(ymax)} cm<br>T<sub>b</sub> = M·y<sub>max</sub>/Σ(y−ȳ)² + N/n = ${f0(M/100)}×100×${f2(ymax)}/${f2(Iy)} + ${f0(N)}/${n} = ${isFinite(Tb)?f0(Tb):'∞ (Bolt แถวเดียวรับโมเมนต์ไม่ได้)'} kg/ดอก`,ok:isFinite(Tb)});
    add('t','Bolt รับแรงดึงร่วมแรงเฉือน — AISC J3.7',`f<sub>rv</sub> = V/(n·A<sub>b</sub>) = ${f0(frv)} ksc ; F'<sub>nt</sub> = 1.3F<sub>nt</sub> − F<sub>nt</sub>/(φF<sub>nv</sub>)·f<sub>rv</sub> ≤ F<sub>nt</sub> = ${f0(Fntp)} ksc ; φR<sub>n</sub> = 0.75×${f0(Fntp)}×${f3(b.Ab)} = ${f0(phiT)} kg ; ${isFinite(Tb)?f0(Tb):'∞'}/${f0(phiT)}`,Tb/phiT);
    add('b','Bolt เฉือน + แบกทาน/ฉีกขาด ทั้งกลุ่ม — AISC J3.6, J3.10',bearTxt+` ; V<sub>u</sub> = ${f0(V)} kg ; ${f0(V)}/${f0(sum)}`,sum>0?V/sum:(V>0?9.99:0));
    // ความหนา End Plate — T-stub ไม่คิด Prying (AISC Manual Eq. 9-30a)
    const {dd,tf}=secDims(sec), yfl=dd/2-tf/2, tens=P.filter(p=>p[1]-yb>1e-6);
    if(tens.length&&isFinite(Tb)){
      const bp=Math.max(0.5*db,Math.min(...tens.map(p=>Math.abs(Math.abs(p[1]-yb)-yfl)))-db/2);
      const nRow=Math.max(1,P.filter(p=>Math.abs(p[1]-Math.max(...ys))<1e-6).length), pw=B/nRow;
      const tmin=Math.sqrt(4*Tb*bp/(0.9*pw*Fu));
      add('tp','ความหนา End Plate (T-stub ไม่คิด Prying — AISC Manual Eq. 9-30a)',`b' = |y<sub>bolt</sub> − y<sub>ปีก</sub>| − d/2 = ${f2(bp)} cm ; p = B/${nRow} = ${f2(pw)} cm ; t<sub>min</sub> = √(4T·b'/(φ·p·F<sub>u</sub>)) = √(4×${f0(Tb)}×${f2(bp)}/(0.9×${f2(pw)}×${Fu})) = ${f2(tmin)} cm ; t = ${t} cm ; ${f2(tmin)}/${t}`,tmin/t);
    }
  }
  const ratio=Math.max(...items.map(x=>x.ratio));
  const ratioF=Math.max(0,...items.filter(x=>['v','b','t','tp'].includes(x.k)).map(x=>x.ratio));   // ส่วนที่ขึ้นกับแรง — ใช้เลือกกรณีวิกฤตเมื่อ Ratio รวมเท่ากัน (ระยะไม่ขึ้นกับแรง)
  return {steps,items,ratio,ratioF,ok:ratio<=1+1e-9,n,dh,emin,smin,eAct,lc};
}

/* ---------------- ACI 17.8 interaction (for separate tension/shear groups) ---------------- */
function aciInteraction(rN, rV){
  if(rN<=0.2) return {ok:rV<=1, dcr:rV, rule:'N/φN ≤ 0.2 → ตรวจ V/φV ≤ 1.0'};
  if(rV<=0.2) return {ok:rN<=1, dcr:rN, rule:'V/φV ≤ 0.2 → ตรวจ N/φN ≤ 1.0'};
  return {ok:rN+rV<=1.2, dcr:(rN+rV)/1.2, rule:'N/φN + V/φV ≤ 1.2'};
}

/* v2.9.5 ตารางท่อเหล็กมาตรฐาน ASME B36.10M / B36.19M (หน่วย SI) — ที่มา: The Engineering ToolBox "ASME/ANSI B36.10/19 Carbon, Alloy and Stainless
   Steel Pipes – Dimensions (Metric Units)" engineeringtoolbox.com/asme-steel-pipes-sizes-d_42.html
   แถว: [ชื่อ, OD มม., {sch:[t มม., น้ำหนักท่อเปล่า kg/m]}, ระยะแขวนสูงสุด ม. (NFPA 13 ตารางระยะแขวนท่อเหล็ก: 1"–1¼" 12 ft, ≥1½" 15 ft)]
   Sch 10 = 10S (ผนังบาง ASTM A135/A795 ที่ NFPA 13 ยอมให้) · Sch 40 = STD · Sch 80 = XS · น้ำ = π/4·ID²·1000 kg/m (ID = OD − 2t) */
const PIPE_TBL=[
  ['1"',33.401,{'10':[2.769,2.086],'40':[3.378,2.494],'80':[4.547,3.227]},3.7],
  ['1¼"',42.164,{'10':[2.769,2.683],'40':[3.556,3.377],'80':[4.851,4.452]},3.7],
  ['1½"',48.26,{'10':[2.769,3.098],'40':[3.683,4.038],'80':[5.08,5.395]},4.6],
  ['2"',60.325,{'10':[2.769,3.920],'40':[3.912,5.428],'80':[5.537,7.461]},4.6],
  ['2½"',73.025,{'10':[3.048,5.246],'40':[5.156,8.607],'80':[7.01,11.382]},4.6],
  ['3"',88.9,{'10':[3.048,6.436],'40':[5.486,11.255],'80':[7.62,15.233]},4.6],
  ['4"',114.3,{'10':[3.048,8.340],'40':[6.02,16.033],'80':[8.56,22.262]},4.6],
  ['5"',141.3,{'10':[3.404,11.545],'40':[6.553,21.718],'80':[9.525,30.871]},4.6],
  ['6"',168.275,{'10':[3.404,13.804],'40':[7.112,28.191],'80':[10.973,42.454]},4.6],
  ['8"',219.075,{'10':[3.759,19.907],'40':[8.179,42.425],'80':[12.7,64.464]},4.6]];
const PIPE_SRC='ASME B36.10M / B36.19M (ตาราง SI จาก The Engineering ToolBox: engineeringtoolbox.com/asme-steel-pipes-sizes-d_42.html) · ระยะแขวนสูงสุด NFPA 13';
/* รูปแบบเดิม [ชื่อ, OD, t Sch40, ระยะแขวน] ใช้กับ dropdown เดิม */
const PIPES=PIPE_TBL.map(r=>[r[0],r[1],r[2]['40'][0],r[3]]);
const PIPE_SCH={'10':PIPE_TBL.map(r=>r[2]['10'][0]),'40':PIPE_TBL.map(r=>r[2]['40'][0]),'80':PIPE_TBL.map(r=>r[2]['80'][0])};
function pipeWeight(name,span,sch){
  const k=x=>x[0].replace('"','in'), i0=PIPE_TBL.findIndex(x=>x[0]===name||k(x)===name), r=PIPE_TBL[i0<0?PIPE_TBL.findIndex(x=>x[0]==='6"'):i0], sc=r[2][sch]?String(sch):'40', OD=r[1], t=r[2][sc][0], ID=OD-2*t;
  const ws=r[2][sc][1], ww=Math.PI/4*ID*ID*1e-3, w=ws+ww, s=span>0?span:r[3];
  return {name:r[0],sch:sc,OD,t,ID,ws,ww,w,span:s,D:w*s,smax:r[3],src:PIPE_SRC};
}
const API={TPL_GROUPS,faceH,t7Geo,t9Geo,t13Geo,baseTpl,fcOf,mountCa,beamYt,PIPES,PIPE_TBL,PIPE_SRC,PIPE_SCH,pipeWeight,t6Geo,MOUNT_TYPES,MOUNT_DEF,mountOf,mountName,mountConcrete,steelBoltCheck,orientSec,E,STEEL_MAT,STEEL_TABLE,fyAt,CONCRETE_TH,ANCHOR_MAT_TH,materialTableHTML,BOLT_GRADES,BOLT_DIA,ELECTRODES,PLATE_T,WELD_W,SECTIONS,sectionsOfTypes,sectionProps,
  DESIGN_METHODS,ANCHOR_SETS,methodCombos,methodSetKey,methodOf,memberCheckASD89,memberDesign,plateMeth,analyze,TEMPLATES,buildModel,COMBOS,makeLoadCase,CASE_TYPES,LOAD_CASES,COMBO_SETS,comboName,comboFactor,expandCombos,memberLen,mloadToAnalysis,memberCheck,plateCheck,plateForces,anchorLayout,tensionAnchors,
  weldCheck,WELD_MIN,gussetCheck,endPlateCheck,boltBasic,aciInteraction,solveLinear,BOLT_EMIN,holeDia,JOINT_PATTERNS,jointPattern,jointGeoCheck,secDims,plateGap,mergeForces,mergedPlateCheck};
root.SupportEngine=API;
if(typeof module!=='undefined' && module.exports) module.exports=API;
})(typeof window!=='undefined'?window:globalThis);
