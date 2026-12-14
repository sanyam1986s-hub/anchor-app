// v2.5.3: ตรวจค่าทุกโหมดเทียบคำนวณมือ (อิสระจากโปรแกรม — คิดในหน่วย psi · in · lb ตามสมการต้นฉบับ ACI 318-25 แล้วแปลงกลับเป็น kg)
// + ตรวจ AISC 360-22 (F2 / E3 / G2) ของเครื่องคำนวณชิ้นส่วน Support
const {load}=require(__dirname+'/harness2.js');
const {w,errors}=load(process.argv[2],'https://app.test/index.html'); const d=w.document;
let fails=0; const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m); if(!c) fails++;};
const $=id=>d.getElementById(id); const ev=(el,t)=>el.dispatchEvent(new w.Event(t,{bubbles:true}));
const PSI=14.2233, IN=1/2.54, KG=0.453592;               // ksc→psi · cm→in · lb→kg
const near=(a,b,tol=0.005)=>(a==null&&b==null)||(a!=null&&b!=null&&Math.abs(a-b)<=tol*Math.max(1,Math.abs(b)));

/* ---------------- คำนวณมือ (อิสระ) ---------------- */
function hand(c){
  const n=c.bolts.length, xs=c.bolts.map(b=>b[0]), ys=c.bolts.map(b=>b[1]);
  const xmin=Math.min(...xs),xmax=Math.max(...xs),ymin=Math.min(...ys),ymax=Math.max(...ys);
  const eL=c.W/2+xmin,eR=c.W/2-xmax,eB=c.H/2+ymin,eT=c.H/2-ymax, cmin=Math.min(eL,eR,eB,eT);
  const ci=c.atype==='Castin', unc=c.cond!=='cracked';
  // φ — ACI Table 17.5.3
  const pc={1:0.65,2:0.55,3:0.45}[c.cat||1];
  const f={sT:c.duct?0.75:0.65, sV:c.duct?0.65:0.60, cT:ci?0.70:pc, V:0.70};
  const out={};
  // 17.6.1.2 / 17.7.1.2 เหล็ก: futa ≤ min(1.9fya, 125 ksi)
  const fu=Math.min(c.futa,1.9*c.fya,125000/PSI);
  out.steelT=f.sT*n*c.Ase*fu; out.steelV=f.sV*n*0.6*c.Ase*fu;
  // 17.6.2 Breakout ดึง (psi, in)
  const sx=gap(xs), sy=gap(ys), s=Math.max(sx,sy);
  let hef=c.hef; const ne=[eL,eR,eB,eT].filter(v=>v<1.5*c.hef);
  if(ne.length>=3) hef=Math.min(hef,Math.max(Math.max(...ne)/1.5,s/3));
  const kc=ci?24:17, Nb=kc*Math.sqrt(c.fc*PSI)*Math.pow(hef*IN,1.5)*KG;
  const L=1.5*hef, ANc=Math.min((Math.min(eL,L)+xmax-xmin+Math.min(eR,L))*(Math.min(eB,L)+ymax-ymin+Math.min(eT,L)),n*9*hef*hef);
  const ped=Math.min(1,0.7+0.3*cmin/L), pcN=unc?(ci?1.25:1.4):1;
  const cac=ci?null:(c.atype==='Adhesive'?2:4)*c.hef;
  const pcp=(!ci&&unc&&cmin<cac)?Math.min(1,Math.max(cmin/cac,L/cac)):1;
  const Ncbg=ANc/(9*hef*hef)*ped*pcN*pcp*Nb; out.breakT=f.cT*Ncbg;
  // 17.6.5 Bond (Adhesive)
  let Nag=null;
  if(c.atype==='Adhesive'){
    const tau=unc?c.tauU:c.tauC, da=c.da*IN, cNa=10*da*Math.sqrt(c.tauU*PSI/1100)/IN;  // cm
    const Nba=1.0*tau*PSI*Math.PI*da*(c.hef*IN)*KG;
    const ANao=4*cNa*cNa, ANa=Math.min((Math.min(eL,cNa)+xmax-xmin+Math.min(eR,cNa))*(Math.min(eB,cNa)+ymax-ymin+Math.min(eT,cNa)),n*ANao);
    const pe=Math.min(1,0.7+0.3*cmin/cNa), pp=(unc&&cmin<cac)?Math.min(1,Math.max(cmin/cac,cNa/cac)):1;
    Nag=ANa/ANao*pe*pp*Nba; out.bond=pc*Nag;
  } else out.bond=null;
  // 17.6.3 Pullout
  if(ci) out.pull=f.cT*n*(unc?1.4:1)*8*c.Abrg*c.fc;
  else if(c.atype==='Mechanical') out.pull=f.cT*n*c.Np;
  else out.pull=null;
  // 17.6.4 Side-face blowout (Cast-in เท่านั้น, ca1 < 0.4hef)
  out.blow=null;
  if(ci){ [[eL,ys,[eB,eT]],[eR,ys,[eB,eT]],[eB,xs,[eL,eR]],[eT,xs,[eL,eR]]].forEach(([ca1,co,sd],i)=>{
    if(!(ca1<0.4*c.hef)) return;
    const row=c.bolts.filter(b=>i===0?b[0]<=xmin+0.01:i===1?b[0]>=xmax-0.01:i===2?b[1]<=ymin+0.01:b[1]>=ymax-0.01);
    const along=row.map(b=>i<2?b[1]:b[0]), sr=row.length>1?Math.max(...along)-Math.min(...along):0;
    let Nsb=160*(ca1*IN)*Math.sqrt(c.Abrg*IN*IN)*Math.sqrt(c.fc*PSI)*KG;
    const r=Math.min(...sd)/ca1; if(r<3) Nsb*=(1+Math.max(1,r))/4;
    const g=(row.length>1&&sr<6*ca1)?(1+sr/(6*ca1))*Nsb:row.length*Nsb;
    const v=0.70*g*n/row.length; if(out.blow==null||v<out.blow) out.blow=v; }); }
  // 17.7.2 Breakout เฉือน (แรงลง: ขอบล่าง แถวใกล้ — สมมติฐานปลอดภัย)
  let ca1=eB; const s1=eL,s2=eR,par=xmax-xmin;
  if(c.ha<1.5*ca1&&s1<1.5*ca1&&s2<1.5*ca1){ const cp=Math.max(Math.max(s1,s2)/1.5,c.ha/1.5,sx/3); if(cp<ca1) ca1=cp; }
  const le=Math.min(c.hef,8*c.da);
  const Vb=Math.min(7*Math.pow(le/c.da,0.2)*Math.sqrt(c.da*IN),9)*Math.sqrt(c.fc*PSI)*Math.pow(ca1*IN,1.5)*KG;
  const LV=1.5*ca1, AVc=Math.min((Math.min(s1,LV)+par+Math.min(s2,LV))*Math.min(LV,c.ha),n*4.5*ca1*ca1);
  const Vcbg=AVc/(4.5*ca1*ca1)*(0.7+0.3*Math.min(s1,s2,LV)/LV)*(unc?1.4:1)*(c.ha<LV?Math.sqrt(LV/c.ha):1)*Vb;
  out.breakV=0.70*Vcbg;
  // 17.7.3 Pryout: kcp = 2 (hef ≥ 2.5 in)
  const Ncp=c.atype==='Adhesive'?Math.min(Nag,Ncbg):Ncbg; out.pry=0.70*(c.hef>=6.35?2:1)*Ncp;
  // 17.8 Interaction
  const pN=Math.min(...[out.steelT,out.bond,out.pull,out.breakT,out.blow].filter(v=>v!=null));
  const pV=Math.min(out.steelV,out.breakV,out.pry), rN=c.N/pN, rV=c.V/pV;
  out.dcr=rN<=0.2?rV:rV<=0.2?rN:(rN+rV)/1.2; out.phiNn=pN; out.phiVn=pV;
  return out;
}
function gap(a){ const u=[...new Set(a.map(v=>Math.round(v*1000)/1000))].sort((p,q)=>p-q); let m=0; for(let i=1;i<u.length;i++) m=Math.max(m,u[i]-u[i-1]); return m; }

/* ---------------- ตั้งค่าโปรแกรมตามกรณี ---------------- */
function setCase(c){
  const set=(id,v)=>{ if($(id)){ $(id).value=v; } };
  set('anchorType',c.atype); set('anchorSize',c.size); ev($('anchorSize'),'change');
  set('steelGrade',c.grade); ev($('steelGrade'),'change');
  set('steelDuct',c.ductSel||'auto'); set('anchorCat',String(c.cat||1));
  set('fc',c.fc); set('hef',c.hef); set('panelW',c.W); set('panelH',c.H); set('ha',c.ha); set('concreteCond',c.cond);
  if(c.atype==='Adhesive'){ set('tauUncr',c.tauU); set('tauCr',c.tauC); set('tauWet',c.tauU/2); }
  const bx=[...d.querySelectorAll('.bx')], by=[...d.querySelectorAll('.by')];
  bx.forEach((e,i)=>{ e.value=i<c.bolts.length?c.bolts[i][0]:''; by[i].value=i<c.bolts.length?c.bolts[i][1]:''; });
  w.update();
  const G=w.STEEL_GRADES?null:null;
  const z=w.eval('ANCHOR_SIZES')[c.size]; c.da=z.da; c.Ase=z.Ase; c.Abrg=z.Abrg;
  const g=w.eval('STEEL_GRADES')[c.grade]; c.fya=g.fya; c.futa=g.futa; c.duct=c.ductSel==='duct'?true:c.ductSel==='brit'?false:!!g.duct;
  if(c.atype==='Mechanical'){ const m=w.eval('MECH_PULLOUT')[c.size]; c.Np=c.cond==='cracked'?m.cr:m.uncr; }
  return w.calculate({name:'v',Nua:c.N,Vua:c.V,shearDir:'down',eN:0,eV:0});
}
const sq=(s)=>[[-s,-s],[s,-s],[-s,s],[s,s]];
const CASES=[
  {name:'Adhesive M12 แตกร้าว 2×2 @10 cm',atype:'Adhesive',size:'M12',grade:'กำหนดเลือกเอง',fc:210,hef:9,W:100,H:100,ha:30,cond:'cracked',tauU:88,tauC:44.2,bolts:sq(5),N:1500,V:1500},
  {name:'Adhesive M16 ไม่แตกร้าว · Category 2 · F1554 Gr.36 (เหนียว)',atype:'Adhesive',size:'M16',grade:'ASTM F1554 Gr.36',cat:2,fc:280,hef:12,W:60,H:60,ha:40,cond:'uncr_dry',tauU:100,tauC:55,bolts:sq(7.5),N:3000,V:1000},
  {name:'Cast-in M20 ใกล้ขอบ 3 ด้าน (h′ef) แผง 40×40',atype:'Castin',size:'M20',grade:'กำหนดเลือกเอง',fc:240,hef:15,W:40,H:40,ha:30,cond:'cracked',bolts:sq(7.5),N:1500,V:1500},
  {name:'Cast-in M16 ชิดขอบซ้าย 5 cm (Side-face blowout) ไม่แตกร้าว',atype:'Castin',size:'M16',grade:'SS400 Threaded Rod',fc:240,hef:20,W:200,H:200,ha:60,cond:'uncr_dry',bolts:[[-95,-10],[-95,10]],N:4000,V:800},
  {name:'Cast-in M24 แผ่นบาง ha = 12 (ψh,V · c′a1) Class 8.8 บังคับเหนียว',atype:'Castin',size:'M24',grade:'Class 8.8 (≈A325)',ductSel:'duct',fc:320,hef:20,W:60,H:40,ha:12,cond:'cracked',bolts:[[-10,-5],[10,-5]],N:2000,V:2500},
  {name:'Mechanical M12 ไม่แตกร้าว · Category 3 (ψcp,N · cac = 4hef)',atype:'Mechanical',size:'M12',grade:'Class 4.6 (ASTM A307)',cat:3,fc:210,hef:7,W:50,H:50,ha:30,cond:'uncr_dry',bolts:sq(6),N:2500,V:600},
  {name:'Adhesive M10 ดอกเดี่ยว กลางแผง (ไม่มีผลขอบ)',atype:'Adhesive',size:'M10',grade:'Class 5.8',fc:250,hef:10,W:200,H:200,ha:50,cond:'cracked',tauU:90,tauC:45,bolts:[[0,0]],N:800,V:200},
];
const KEYS=[['steelT','Steel (T)','T'],['bond','Bond (T)','T'],['pull','Pullout (T)','T'],['breakT','Breakout (T)','T'],['blow','Side-Face Blowout (T)','T'],['steelV','Steel (V)','V'],['breakV','Breakout (V)','V'],['pry','Pryout (V)','V']];
let nChk=0;
CASES.forEach(c=>{
  const r=setCase(c), h=hand(c);
  const mv=(lab,t)=>{ const m=(t==='T'?r.tensionModes:r.shearModes).find(x=>x.label===lab); return (!m||m.na||m.val==null)?null:m.val; };
  const bad=[]; KEYS.forEach(([k,lab,t])=>{ nChk++; if(!near(mv(lab,t),h[k])) bad.push(`${lab}: โปรแกรม ${mv(lab,t)==null?'N/A':Math.round(mv(lab,t))} / มือ ${h[k]==null?'N/A':Math.round(h[k])}`); });
  nChk++; if(!near(r.dcr,h.dcr,0.005)) bad.push(`DCR ${r.dcr.toFixed(3)} / ${h.dcr.toFixed(3)}`);
  ok(!bad.length,`${c.name}: φNn ${Math.round(h.phiNn)} · φVn ${Math.round(h.phiVn)} · DCR ${h.dcr.toFixed(3)} ตรงคำนวณมือ 8 โหมด`+(bad.length?' — '+bad.join(' | '):''));
});
console.log(`  (ตรวจ ${nChk} ค่า)`);
/* φ ตาม Table 17.5.3 */
setCase(CASES[1]); let P=w.calculate({name:'x',Nua:1,Vua:1,shearDir:'down',eN:0,eV:0}).steps.phi;
ok(P.duct&&P.steelT===0.75&&P.steelV===0.65&&P.bond===0.55&&P.breakoutT===0.55&&P.breakoutV===0.70,'φ: F1554 Gr.36 เหนียว 0.75/0.65 · Category 2 = 0.55 · Breakout เฉือน 0.70');
setCase(CASES[2]); P=w.calculate({name:'x',Nua:1,Vua:1,shearDir:'down',eN:0,eV:0}).steps.phi;
ok(!P.duct&&P.steelT===0.65&&P.breakoutT===0.70&&P.pullout===0.70&&P.cat===null&&$('anchorCat').disabled,'φ: Cast-in Breakout/Pullout 0.70 · ไม่ทราบเกรด = เปราะ 0.65 · ช่อง Category ปิดเมื่อเป็น Cast-in');
ok(/Table 17\.5\.3/.test($('phiHint').textContent)&&/เปราะ/.test($('phiHint').textContent),'ข้อความ φ ที่ใช้จริงแสดงใต้ช่องเลือก: '+$('phiHint').textContent.slice(0,70)+'…');
setCase(Object.assign({},CASES[0],{atype:'Mechanical',bolts:[[-48,-5],[-48,5]],hef:20}));
ok(!w.calculate({name:'x',Nua:1,Vua:1,shearDir:'down',eN:0,eV:0}).steps.blowout.blowApplicable,'Side-face blowout ไม่ใช้กับ Mechanical (ACI 17.6.4 — Headed anchor เท่านั้น)');
/* A_brg = 0.866 s² − π d²/4 */
const AS=w.eval('ANCHOR_SIZES'); const abad=Object.entries(AS).filter(([k,z])=>Math.abs(0.866*z.sNut*z.sNut-Math.PI*z.da*z.da/4-z.Abrg)>0.06);
ok(!abad.length&&AS.M12.Abrg<AS.M16.Abrg,'A_brg ทุกขนาด = 0.866·s² − π·d²/4 (M12 3.06 < M16 4.30)'+(abad.length?' '+abad.map(a=>a[0]):''));
/* รายงานใช้ φ จริง */
setCase(CASES[1]); w.update(); const rep=($('detailOut')||$('detail')||d.body).textContent;
ok(/0\.75×/.test(rep)&&/Category 2/.test(rep)&&/0\.55×/.test(rep),'รายการคำนวณแสดง φ จริง (0.75 เหล็กเหนียว · Category 2 0.55)');

/* ---------------- AISC 360-22 ชิ้นส่วน Support ---------------- */
const SE=w.SupportEngine;
{ const sec=SE.SECTIONS['H-200x100x5.5x8'], mat={Fy:2400,Fu:4000}, E=2040000;
  // คำนวณมือจากมิติแผ่น (ไม่รวมรัศมีโค้ง — ค่าปลอดภัย): d 20, bf 10, tw 0.55, tf 0.8 cm
  const d=20,bf=10,tw=0.55,tf=0.8,h=d-2*tf,ho=d-tf;
  const A=2*bf*tf+h*tw, Ix=(bf*d**3-(bf-tw)*h**3)/12, Zx=bf*tf*(d-tf)+tw*h*h/4, Sx=Ix/(d/2), Iy=2*tf*bf**3/12+h*tw**3/12, ry=Math.sqrt(Iy/A);
  const J=(2*bf*tf**3+ho*tw**3)/3, Cw=Iy*ho*ho/4, rts=Math.sqrt(Math.sqrt(Iy*Cw)/Sx);
  ok(near(sec.A,A,0.001)&&near(sec.Zx,Zx,0.001)&&near(sec.Ix,Ix,0.001)&&near(sec.ry,ry,0.001),`AISC หน้าตัด H-200x100x5.5x8: A ${A.toFixed(2)} cm² · Ix ${Ix.toFixed(0)} cm⁴ · Zx ${Zx.toFixed(1)} cm³ · ry ${ry.toFixed(2)} cm ตรงคำนวณมือ`);
  // F2-1 (Lb ≤ Lp) : φMn = 0.9 Fy Zx
  const Lp=1.76*ry*Math.sqrt(E/mat.Fy); let o=SE.memberCheck(sec,mat,{Nt:0,Nc:0,M:100000,V:1000,L:Lp*0.8},{K:1,kLb:1,Cb:1,kind:'beam'});
  ok(near(o.phiMn,0.9*mat.Fy*Zx,0.002),`AISC F2-1 (Lb ${(Lp*0.8).toFixed(0)} ≤ Lp ${Lp.toFixed(0)} cm): φMn = 0.9×${mat.Fy}×${Zx.toFixed(1)} = ${(0.9*mat.Fy*Zx/100).toFixed(0)} kg-m · โปรแกรม ${(o.phiMn/100).toFixed(0)}`);
  // F2-2 / F2-3 (Lb > Lp)
  const jc=J/(Sx*ho), Lr=1.95*rts*E/(0.7*mat.Fy)*Math.sqrt(jc+Math.sqrt(jc*jc+6.76*(0.7*mat.Fy/E)**2)), Mp=mat.Fy*Zx;
  [ (Lp+Lr)/2, Lr*1.5 ].forEach(Lb=>{
    let Mn; if(Lb<=Lr) Mn=Math.min(Mp,Mp-(Mp-0.7*mat.Fy*Sx)*(Lb-Lp)/(Lr-Lp)); else { const Fcr=Math.PI**2*E/(Lb/rts)**2*Math.sqrt(1+0.078*jc*(Lb/rts)**2); Mn=Math.min(Mp,Fcr*Sx); }
    const r=SE.memberCheck(sec,mat,{Nt:0,Nc:0,M:100000,V:1000,L:Lb},{K:1,kLb:1,Cb:1,kind:'beam'});
    ok(near(r.phiMn,0.9*Mn,0.002),`AISC ${Lb<=Lr?'F2-2 Inelastic':'F2-3/F2-4 Elastic'} LTB Lb ${Lb.toFixed(0)} cm (Lr ${Lr.toFixed(0)}): φMn ${(0.9*Mn/100).toFixed(0)} kg-m · โปรแกรม ${(r.phiMn/100).toFixed(0)}`);
  });
  // G2.1(a): h/tw ≤ 2.24√(E/Fy) → φv = 1.0, Cv1 = 1.0, Aw = d·tw
  ok(near(o.phiVn,1.0*0.6*mat.Fy*d*tw,0.002),`AISC G2.1(a): h/tw ${(h/tw).toFixed(1)} ≤ ${(2.24*Math.sqrt(E/mat.Fy)).toFixed(1)} → φVn = 1.0×0.6×${mat.Fy}×${d}×${tw} = ${(0.6*mat.Fy*d*tw).toFixed(0)} kg`);
  // E3: KL/r ด้วย ry
  [150,400].forEach(L=>{ const KLr=L/ry, Fe=Math.PI**2*E/KLr**2, Fcr=KLr<=4.71*Math.sqrt(E/mat.Fy)?Math.pow(0.658,mat.Fy/Fe)*mat.Fy:0.877*Fe;
    const r=SE.memberCheck(sec,mat,{Nt:0,Nc:5000,M:0,V:0,L},{K:1,kLb:1,Cb:1,kind:'truss'});
    ok(near(r.phiPc,0.9*Fcr*A,0.002),`AISC E3 L ${L} cm KL/r ${KLr.toFixed(0)}: Fcr ${Fcr.toFixed(0)} ksc → φPn ${(0.9*Fcr*A).toFixed(0)} kg · โปรแกรม ${r.phiPc.toFixed(0)}`); });
  // H1-1a: Pr/Pc ≥ 0.2 → Pr/Pc + 8/9·Mr/Mc (Cm = 1, B1)
  const L=200, r=SE.memberCheck(sec,mat,{Nt:0,Nc:8000,M:150000,V:500,L},{K:1,kLb:1,Cb:1,kind:'beam'});
  const Pe=Math.PI**2*E*Ix/L**2, B1=Math.max(1,1/(1-8000/Pe)), a=8000/r.phiPc, hi=a>=0.2?a+8/9*150000*B1/r.phiMn:a/2+150000*B1/r.phiMn;
  const got=(r.ratios.find(x=>/H1-1/.test(x[0]))||[])[1];
  ok(near(got,hi,0.002),`AISC H1-1a: Pr/Pc ${a.toFixed(3)} + 8/9·B1·Mr/Mc (B1 ${B1.toFixed(3)}) = ${hi.toFixed(3)} · โปรแกรม ${got&&got.toFixed(3)}`);
}
/* ---------------- ตาราง Design input + ผลตรวจ ฝังในรูป ---------------- */
{ setCase(CASES[0]); const T=w.AnchorResTable, svg=$('dualPlan');
  ok(!!T&&!!svg.querySelector('#dtSvg'),'ตารางฝังเป็น SVG ในผังแปลน 2D (ส่วนหนึ่งของรูป ไม่ใช่กล่องลอย)');
  const vb=svg.getAttribute('viewBox').split(' ').map(Number), vb0=svg.dataset.vb0.split(' ').map(Number);
  ok(vb[3]>vb0[3]&&vb[2]===vb0[2],`ขยาย viewBox ลงล่างเพื่อวางตาราง (${vb0[3]} → ${vb[3]}) ไม่ทับภาพ`);
  const rowsTxt=[...svg.querySelectorAll('.dt-row')].map(g=>g.textContent);
  ok(rowsTxt.some(t=>/Adhesive M12/.test(t))&&rowsTxt.some(t=>/hef 9 cm/.test(t))&&rowsTxt.some(t=>/φ เหล็ก/.test(t)),'มีแถว Design input (Anchor · คอนกรีต · แผง · φ)');
  const r0=w.calculateAll(); const gv=r0.list[r0.governIdx].res;
  ok(rowsTxt.some(t=>t.includes(Math.round(gv.phiNn).toLocaleString('en-US'))),'แถวสรุปแสดง φNn ของกรณีวิกฤต '+Math.round(gv.phiNn));
  $('hef').value=12; ev($('hef'),'input'); w.update();
  ok([...svg.querySelectorAll('.dt-row')].some(g=>/hef 12 cm/.test(g.textContent)),'แก้ hef → ตัวเลขในรูปอัปเดตทันที (hef 12 cm)');
  const n0=svg.querySelectorAll('.dt-row').length; svg.querySelector('.dt-row[data-key="pry"] .dt-x').dispatchEvent(new w.MouseEvent('click',{bubbles:true}));
  ok(svg.querySelectorAll('.dt-row').length===n0-1&&!T.rows.includes('pry'),'✕ ลบแถว Pryout ออกจากตาราง ('+n0+' → '+(n0-1)+')');
  T.setRows(T.GROUPS.map(g=>g[0])); ok(svg.querySelectorAll('.dt-row[data-key="pry"]').length===1,'เพิ่มแถวกลับจากเมนู ☰ แถว');
  const pane=$('dualTbl'); ok(!pane,'ไม่มีกล่องลอยแปะทับภาพ');
  svg.querySelector('.dt-row[data-key="breakT"]').dispatchEvent(new w.MouseEvent('dblclick',{bubbles:true}));
  const op=[...d.querySelectorAll('#detailSteps details')].find(x=>x.open&&/^6\./.test(x.querySelector('summary').textContent.trim()));
  ok(!!op,'ดับเบิลคลิกแถว Breakout (T) → เปิดข้อ 6 ในรายการคำนวณ');
  const lcRow=svg.querySelector('.dt-row[data-key="lc"]'); lcRow.dispatchEvent(new w.MouseEvent('dblclick',{bubbles:true}));
  ok($('detailLCSelect').value===lcRow.getAttribute('data-lc'),'ดับเบิลคลิกแถว Load Case → เลือก Load Case นั้นในรายการคำนวณ');
  const V3=w.AnchorLayout.dualViewer(); ok(V3&&typeof V3.overlay==='function'&&typeof V3.onOverlayDbl==='function','ภาพ 3D: วาดตารางลง canvas + ดับเบิลคลิกแถวในภาพ 3D');
  T.setOn(false); ok(!svg.querySelector('#dtSvg')&&svg.getAttribute('viewBox')===svg.dataset.vb0,'ปิดตาราง → ภาพกลับขนาดเดิม'); T.setOn(true);
}
const errs=errors.filter(e=>!/getContext|Not implemented/.test(String(e)));
ok(!errs.length,'ไม่มี JS error'+(errs.length?': '+errs.slice(0,3).join(' | '):''));
console.log(fails?`\n${fails} FAILED`:'\nALL PASS'); process.exit(fails?1:0);
