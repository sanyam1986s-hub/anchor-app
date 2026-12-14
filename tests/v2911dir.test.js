// v2.9.11 ตรวจทิศแรง: Reaction (จุดยึด → โครงสร้าง) → แรงบน Anchor/คอนกรีต (โครงสร้าง → จุดยึด = −R)
// คำนวณมือ (สมดุลสถิต) เทียบโปรแกรม ทุกแบบ T1–T6 + เคสดึงล้วน / ดันล้วน / แรงราบ
const S=require('../src/support-engine.js');
let fails=0; const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m); if(!c) fails++;};
const near=(a,b,t=0.01)=>Math.abs(a-b)<=t*Math.max(1,Math.abs(b));
const H150=S.SECTIONS['H-150x75x5x7'], L50=S.SECTIONS['L-50x50x5'], L65=S.SECTIONS['L-65x65x6'], C100=S.SECTIONS['C-100x50x5x7.5']||H150;
const pl={B:20,N:25,tp:1.2,ed:4,ed2:4,nPerRow:2,Fy:2450,fc:240,A2A1:4,method:'LRFD',sec:H150};
const rows=[];
function run(tpl,p,root,secs,lc,node,face,hand,tag){
  const m=S.buildModel({tpl,p,root,secs}), r=S.analyze(m,lc), R=r.reactions[node], f=S.plateForces(face,R), c=S.plateCheck(pl,f);
  /* แรงที่โครงสร้างกระทำต่อจุดยึด (Anchor/คอนกรีต) = −R */
  const act={x:-R.Rx,y:-R.Ry};
  const nIn=face==='wall'?-act.x:-act.y;   // + = ดันเข้าคอนกรีต (ผนังอยู่ซ้าย x<0 · พื้นอยู่ล่าง y<0)
  ok(near(R.Rx,hand.Rx,0.02)&&near(R.Ry,hand.Ry,0.02)&&(hand.Mz==null||near(R.Mz,hand.Mz,0.02)),`${tag}: Reaction ที่ ${node} — มือ Rx ${hand.Rx} Ry ${hand.Ry}${hand.Mz!=null?' Mz '+hand.Mz:''} · โปรแกรม Rx ${R.Rx.toFixed(0)} Ry ${R.Ry.toFixed(0)} Mz ${R.Mz.toFixed(0)}`);
  ok(Math.abs(f.P-nIn)<1e-6,`${tag}: P โปรแกรม ${f.P.toFixed(0)} = แรงตั้งฉากที่โครงสร้างดันเข้าคอนกรีต ${nIn.toFixed(0)} kg (${nIn>=0?'อัด C':'ดึงถอน T'})`);
  if(hand.T!=null) ok((hand.T>0)===(f.P<0),`${tag}: มือ ${hand.T>0?'ดึงถอน':'อัด'} · โปรแกรม ${f.P<0?'ดึงถอน':'อัด'}`);
  if(hand.vd) ok(f.shearDir===hand.vd,`${tag}: ทิศเฉือนบน Anchor มือ ${hand.vd} · โปรแกรม ${f.shearDir}`);
  if(hand.ts) ok(f.tensionSide===hand.ts||(c.both),`${tag}: แถว Anchor ที่รับแรงดึงจากโมเมนต์ มือ ${hand.ts} · โปรแกรม ${f.tensionSide}`);
  rows.push({tag,node,face,R,f,c}); return {R,f,c};
}
// T1 (แขนสลัก + Tie บน) L1 60 L2 30 H 50 · P 1000 ลงที่ C
// ΣM_A: Tv·60 = 1000·90 → Tv = 1500 ; Th = 1500·60/50 = 1800 ; Tie ดึง D เข้าหา B (+x,−y) → R_D = (−1800, +1500) ; R_A = (+1800, −500)
run('T1',{L1:60,L2:30,H:50},'pin',{arm:H150,brace:L50},{nodal:[{node:'C',Fy:-1000}]},'D','wall',{Rx:-1800,Ry:1500,T:1,vd:'down'},'T1 จุด D (Tie)');
run('T1',{L1:60,L2:30,H:50},'pin',{arm:H150,brace:L50},{nodal:[{node:'C',Fy:-1000}]},'A','wall',{Rx:1800,Ry:-500,Mz:0,T:-1,vd:'up'},'T1 จุด A (แขน)');
// T2 Cantilever L 100 · P 1000 ลง → R = (0, +1000, +100000) · แถวบนรับแรงดึง · เฉือนลง
const t2=run('T2',{L:100},null,{arm:H150},{nodal:[{node:'C',Fy:-1000}]},'A','wall',{Rx:0,Ry:1000,Mz:100000,vd:'down',ts:'top'},'T2 จุด A');
{ const fr=pl.N/2-pl.ed, kk=fr+pl.N/2, qmax=t2.c.fpmax*pl.B, Y=kk-Math.sqrt(kk*kk-2*(0*fr+100000)/qmax), T=qmax*Y-0;
  ok(near(t2.c.Tu,T,0.001),`T2 มือ DG1: f ${fr} · Y ${Y.toFixed(2)} · T = q·Y − P = ${T.toFixed(0)} kg ; โปรแกรม ${t2.c.Tu.toFixed(0)} kg (แถวบน)`); }
// เคสดึงล้วน: T2 แรงราบ +1000 (ดึงออกจากผนัง) → R = (−1000,0,0) → P = −1000 ดึงถอน · Anchor 2 แถว แถวละ 500
const pull=run('T2',{L:100},null,{arm:H150},{nodal:[{node:'C',Fx:1000}]},'A','wall',{Rx:-1000,Ry:0,Mz:0,T:1},'ดึงล้วน (T2 H +1000)');
ok(pull.c.both&&near(pull.c.Tall,1000)&&near(pull.c.Tu,500),`ดึงล้วน: แรงดึงรวม ${pull.c.Tall.toFixed(0)} kg · แถวละ ${pull.c.Tu.toFixed(0)} kg (มือ 1000 / 500)`);
// เคสดันล้วน: T2 แรงราบ −1000 (ดันเข้าผนัง) → P = +1000 อัด · Anchor ไม่รับแรงดึง
const push=run('T2',{L:100},null,{arm:H150},{nodal:[{node:'C',Fx:-1000}]},'A','wall',{Rx:1000,Ry:0,Mz:0,T:-1},'ดันล้วน (T2 H −1000)');
ok(!(push.c.Tu>0)&&!push.c.both,`ดันล้วน: Anchor ไม่รับแรงดึง (T_u = ${push.c.Tu}) · ทั้งหมดแบกทานคอนกรีต`);
// T3 (แขนสลัก + ค้ำล่าง) L1 50 L2 30 H 50 · ค้ำยันอัด ดัน D เข้าผนัง → R_D = (+1600, +1600) ; R_A = (−1600, −600)
run('T3',{L1:50,L2:30,H:50},'pin',{arm:H150,brace:L65},{nodal:[{node:'C',Fy:-1000}]},'D','wall',{Rx:1600,Ry:1600,T:-1,vd:'down'},'T3 จุด D (ค้ำยัน)');
run('T3',{L1:50,L2:30,H:50},'pin',{arm:H150,brace:L65},{nodal:[{node:'C',Fy:-1000}]},'A','wall',{Rx:-1600,Ry:-600,T:1,vd:'up'},'T3 จุด A (แขน)');
// T4 เสา Γ H 150 L 60 · P 1000 ลง + H +500 ขวา → R = (−500, +1000, 60000+75000) · อัด 1000 · เฉือนบน Anchor ไปทางขวา · ฝั่งซ้ายรับแรงดึง
run('T4',{H:150,L:60},'fix',{post:H150,arm:H150},{nodal:[{node:'C',Fy:-1000,Fx:500}]},'A','floor',{Rx:-500,Ry:1000,Mz:135000,T:-1,vd:'right',ts:'left'},'T4 ฐาน A');
// ดึงล้วนบนพื้น: T4 แรงยก +1000 ที่ B (แนวเสา) → P = −1000 · ดันล้วน: −1000 → อัด
const up4=run('T4',{H:150,L:60},'fix',{post:H150,arm:H150},{nodal:[{node:'B',Fy:1000}]},'A','floor',{Rx:0,Ry:-1000,Mz:0,T:1},'ดึงล้วนบนพื้น (T4 ยก +1000)');
ok(up4.c.both&&near(up4.c.Tall,1000),`ดึงล้วนบนพื้น: แรงดึงรวม ${up4.c.Tall.toFixed(0)} kg`);
// T5 รูป T สมดุล L1 = L2 = 50 · P = P2 = 1000 → R = (0, 2000, 0) · อัดล้วน
const t5=run('T5',{H:150,L1:50,L2:50},'fix',{post:H150,arm:H150},{nodal:[{node:'C',Fy:-1000},{node:'E',Fy:-1000}]},'A','floor',{Rx:0,Ry:2000,Mz:0,T:-1},'T5 สมดุล');
ok(!(t5.c.Tu>0),'T5 สมดุล: Anchor ไม่รับแรงดึง');
// T5 ไม่สมดุล: P 1000 ที่ C (ขวา) อย่างเดียว → Mz = +50000 → ฝั่งซ้ายดึง
run('T5',{H:150,L1:50,L2:50},'fix',{post:H150,arm:H150},{nodal:[{node:'C',Fy:-1000}]},'A','floor',{Rx:0,Ry:1000,Mz:50000,T:-1,ts:'left'},'T5 แขนขวาอย่างเดียว');
// T6 ยึดข้างคาน (ผนัง) a 10 H 30 Lb 40 L 60 · P 1000 ลงที่ P(60) → R_A = (0, 1000, 60000) · แถวบนดึง · เฉือนลง
run('T6',{a:10,H:30,Lb:40,L:60,e:0},null,{arm:C100,post:C100,brace:C100},{nodal:[{node:'P',Fy:-1000}]},'A','wall',{Rx:0,Ry:1000,Mz:60000,vd:'down',ts:'top'},'T6 ข้างคาน A');
// T6 วางบนคาน (พื้น)
{ const m=S.buildModel({tpl:'T6',p:{a:10,H:30,Lb:40,L:60,e:0},secs:{arm:C100,post:C100,brace:C100},mounts:[{type:'rcBeam',pos:'top',b:20,h:40}]});
  ok(m.plates[0].face==='floor','T6 วางบนคาน = แผ่นแนวนอน (floor)');
  const r=S.analyze(m,{nodal:[{node:'P',Fy:-1000}]}), R=r.reactions.A, f=S.plateForces('floor',R);
  ok(near(R.Ry,1000)&&near(R.Mz,60000)&&f.P>0&&f.tensionSide==='left',`T6 บนคาน: R (${R.Rx.toFixed(0)}, ${R.Ry.toFixed(0)}, ${R.Mz.toFixed(0)}) → อัด ${f.P.toFixed(0)} · ฝั่งดึง ${f.tensionSide} (ฝั่งตรงข้ามแขน)`); }
// โมเมนต์: แผ่นผนังรับ M ล้วน → แถวที่รับแรงดึงตรงกับทิศ M
{ const f1=S.plateForces('wall',{Rx:0,Ry:0,Mz:50000}), f2=S.plateForces('wall',{Rx:0,Ry:0,Mz:-50000});
  ok(f1.tensionSide==='top'&&f2.tensionSide==='bottom','ผนัง: Mz(R) +↺ → แถวบนดึง · −↻ → แถวล่างดึง');
  const a=S.tensionAnchors('wall',pl,'top'); ok(a.length===2&&a.every(q=>q.y>0),'tensionAnchors(top) = 2 ดอกแถวบน (y > 0)'); }
console.log('\nตาราง: จุด | Rx Ry Mz (Reaction) | แรงบน Anchor P(+อัด/−ดึง) V ทิศ | Tu แถว');
rows.forEach(x=>console.log(`${x.tag} | ${x.R.Rx.toFixed(0)} ${x.R.Ry.toFixed(0)} ${x.R.Mz.toFixed(0)} | ${x.f.P.toFixed(0)} ${x.f.V.toFixed(0)} ${x.f.shearDir} | ${isFinite(x.c.Tu)?x.c.Tu.toFixed(0):'-'} ${x.c.both?'ทั้ง 2 แถว':x.f.tensionSide}`));
console.log(fails?`\n${fails} FAIL`:'\nALL PASS'); process.exit(fails?1:0);
