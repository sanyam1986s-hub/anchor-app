const S=require('../src/support-engine.js');
let fails=0; const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m); if(!c) fails++;};
const near=(a,b,t=0.01)=>Math.abs(a-b)<=t*Math.max(1,Math.abs(b));
// T2 cantilever L=100, P=1000 kg
const sec=S.SECTIONS['H-150x75x5x7'];
ok(near(sec.Ix,(7.5*15**3-(7.5-0.5)*13.6**3)/12),'H150 Ix '+sec.Ix.toFixed(1));
let m=S.buildModel({tpl:'T2',p:{L:100},secs:{arm:sec}});
let r=S.analyze(m,{nodal:[{node:'C',Fy:-1000}]});
ok(near(r.reactions.A.Ry,1000),'T2 Ry='+r.reactions.A.Ry.toFixed(2));
ok(near(r.reactions.A.Mz,100000),'T2 Mz='+r.reactions.A.Mz.toFixed(0));
ok(near(r.disp.C.uy,-1000*100**3/(3*S.E*sec.Ix)),'T2 tip defl '+r.disp.C.uy.toFixed(4));
ok(near(Math.abs(r.members.AC.Mmax),100000),'T2 Mmax');
// T1: arm pinned at A, tie D(0,H)->B(L1,0); P at C
m=S.buildModel({tpl:'T1',p:{L1:60,L2:30,H:50},root:'pin',secs:{arm:sec,brace:S.SECTIONS['L-50x50x5']}});
r=S.analyze(m,{nodal:[{node:'C',Fy:-1000}]});
// statics: moment about A: T_v*60 = 1000*90 → Tv=1500; T = 1500*hyp/50
const hyp=Math.hypot(60,50), T=1500*hyp/50;
ok(near(r.members.DB.Nmax,T,0.02),'T1 tie force '+r.members.DB.Nmax.toFixed(0)+' vs '+T.toFixed(0));
ok(near(r.reactions.D.Ry,1500,0.02)&&near(r.reactions.A.Ry,-500,0.03),'T1 Ry D='+r.reactions.D.Ry.toFixed(0)+' A='+r.reactions.A.Ry.toFixed(0));
ok(near(Math.abs(r.members.BC.Mmax),30000),'T1 M at B');
// T3 knee brace: strut compression
m=S.buildModel({tpl:'T3',p:{L1:50,L2:30,H:50},root:'pin',secs:{arm:sec,brace:S.SECTIONS['L-65x65x6']}});
r=S.analyze(m,{nodal:[{node:'C',Fy:-1000}]});
ok(near(r.members.DB.Nmin,-1000*80/50*Math.SQRT2,0.02),'T3 strut '+r.members.DB.Nmin.toFixed(0));
// UDL fixed-end check: cantilever with self weight
m=S.buildModel({tpl:'T2',p:{L:200},secs:{arm:sec}});
r=S.analyze(m,{udl:[{member:'AC',wy:-0.1}]});
ok(near(r.reactions.A.Mz,0.1*200*200/2),'UDL cant M '+r.reactions.A.Mz.toFixed(0));
// member check
const mc=S.memberCheck(sec,S.STEEL_MAT['SS400 (มอก.1227 / JIS G3101)'],{Nt:0,Nc:0,M:100000,V:1000,L:100},{kind:'frame',kLb:2,Cb:1});
console.log(' member ratio',mc.ratio.toFixed(3),mc.govern, 'phiMn kg-m',(mc.phiMn/100).toFixed(0));
ok(mc.phiMn>0&&mc.phiMn<=0.9*2450*sec.Zx+1,'phiMn<=phiMp');
// plate
const pc=S.plateCheck({B:20,N:30,tp:1.6,Fy:2450,fc:240,A2A1:1,ed:5,ed2:5,nPerRow:2,sec},{P:0,M:100000,V:1000});
console.log(' plate',pc.mode,'Tu',pc.Tu.toFixed(0),'treq',pc.treq.toFixed(2));
ok(pc.Tu>0,'plate tension>0');
// statics check of large-moment: T + P = q Y, moment about anchor
const fr=pc.fr; ok(near(pc.qmax*pc.Y*(fr+15-pc.Y/2), 100000+0*fr,0.01),'plate moment equilibrium');
const w=S.weldCheck(sec,0.6,4920,{P:0,M:100000,V:1000},1.6); console.log(' weld',w.ratio.toFixed(3));
const ep=S.endPlateCheck({db:1.6,grade:'ASTM F3125 A325 / 8.8 (N)',tp:1.6,Fu:4100,nb:4,nbt:2,pf:4,p:7.5},sec,{M:100000,V:1000,N:0});
console.log(' endplate',ep.ratio.toFixed(3));
console.log(fails?'FAILURES '+fails:'ALL PASS'); process.exit(fails?1:0);
