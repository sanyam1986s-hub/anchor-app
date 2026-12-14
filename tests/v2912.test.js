// v2.9.12: f'c จากชนิดคอนกรีตของจุดยึดแต่ละจุด (ค่าเดียวทั้ง Support · หน้า Anchor · ตารางจุดต่อ · ตารางวัสดุ)
//          + ดับเบิลคลิกแท่นคอนกรีตใน 3D → popup แก้จุดยึด (ชนิด ขนาด ระยะ f'c) และรูป 3D วาดตามค่าที่แก้
const {load}=require(__dirname+'/harness2.js');
const {w,errors}=load(process.argv[2],'https://app.test/index.html'); const d=w.document;
let fails=0; const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m); if(!c) fails++;};
const sleep=ms=>new Promise(r=>setTimeout(r,ms)); const $=id=>d.getElementById(id);
const ev=(el,t)=>el.dispatchEvent(new w.Event(t,{bubbles:true}));
(async()=>{
 await sleep(700); const U=w.SupportUI, SE=w.SupportEngine, SS=w.SupportSend, AS=w.AnchorSync, DC=w.DocCenter; SS.step=0; SS.delay=0;
 ok(typeof SE.fcOf==='function'&&SE.fcOf({fc:280},{fc:240})===280&&SE.fcOf({},{fc:240})===240&&SE.fcOf({fc:0},{fc:210})===210,"SE.fcOf: ค่าจุดยึดก่อน · ว่าง = ค่าตั้งต้น");
 /* ---------- ① T1 (2 จุดยึด A, D) ---------- */
 d.querySelector('.sp-tpl[data-tpl="T1"]').click(); await sleep(250);
 const lD=d.querySelector('#spLoads .sp-ld[data-c="D"]'); if(lD){ lD.value='1000'; ev(lD,'input'); }
 U.setMounts('T1',[]); $('sp_fc').value='240'; U.compute(); await sleep(200);
 let L=U._st.last; ok(L.pcs.length>=2&&L.pcs.every(p=>p.pl.fc===240),`เริ่มต้น: ทุกจุดใช้ f'c ค่าตั้งต้น 240 (${L.pcs.map(p=>p.pl.fc).join(', ')})`);
 /* ---------- ② popup จุดยึด: ตารางชั้นคอนกรีต → f'c จุดนี้ ---------- */
 U.mountOpen(1); await sleep(60); const pop=$('spMountPop');
 const fcp=pop.querySelector('[data-mp-fcp]'), fci=pop.querySelector('[data-mp-f="fc"]');
 ok(!!fcp&&!!fci&&+fci.value===240,'popup มีชั้นคุณภาพคอนกรีต (ตาราง) + ช่อง f\'c จุดนี้ = 240');
 const o280=[...fcp.options].find(o=>+o.value===280); fcp.value=o280?o280.value:'280'; ev(fcp,'change'); await sleep(30);
 ok(+pop.querySelector('[data-mp-f="fc"]').value===280,"เลือกชั้นคอนกรีต 280 → ช่อง f'c เปลี่ยนเป็น 280");
 ok(/f'c <b>280 ksc<\/b>/.test($('spmOut').innerHTML),"พรีวิวด้านขวาแสดง f'c 280 ที่จะส่งไปหน้า Anchor");
 pop.querySelector('[data-mp-ok]').click(); await sleep(250);
 L=U._st.last; const m1=U.mountsOf('T1')[1]||{};
 ok(m1.fc===280&&$('sp_fc').value==='240',`✔ ใช้จุดยึด: เก็บ f'c 280 ไว้ที่จุดที่ 2 · ค่าตั้งต้นการ์ด 3 ยังเป็น ${$('sp_fc').value}`);
 ok(L.pcs[0].pl.fc===240&&L.pcs[1].pl.fc===280,`ตรวจแผ่นใช้ f'c รายจุด: ${L.pcs[0].node} = ${L.pcs[0].pl.fc} · ${L.pcs[1].node} = ${L.pcs[1].pl.fc}`);
 ok(/f'c <b>280 ksc<\/b>/.test(U.mountInfo(1))&&/f'c <b>240 ksc<\/b>/.test(U.mountInfo(0)),'แผง 🎯 จุดยึด: ค่าที่ส่งไป Anchor ตรงรายจุด (240 / 280)');
 /* แผง 🎯 แก้ f'c จุดแรก */
 U.mountEdit(0,{fc:'300'}); await sleep(250); L=U._st.last;
 ok(L.pcs[0].pl.fc===300&&L.pcs[1].pl.fc===280&&$('sp_fc').value==='240',`แผง 🎯 แก้ f'c จุดแรก = 300 (จุดที่ 2 คงเดิม 280, ค่าตั้งต้น 240)`);
 /* ---------- ③ ส่งไปหน้า Anchor: f'c ตามจุด ---------- */
 const G=SS.gather? SS.gather():null;
 if(G) ok(G.list[0].fc===300&&G.list[1].fc===280,`ข้อมูลส่งหน้า Anchor: f'c ${G.list.map(x=>x.fc).join(' / ')}`);
 U.loadPlate(1); await sleep(80);
 ok(+$('fc').value===280,"โหลดจุดที่ 2 ไปหน้า Anchor → ช่อง f'c หน้า Anchor = 280");
 /* ---------- ④ รายงาน: ตารางวัสดุ + ตารางจุดต่อ ใช้ค่าเดียวกัน ---------- */
 DC.open('calc'); await sleep(150); const S=DC.state; S.lvl='full'; S.calc.con={pick:'all',sel:{},lib:[]}; DC.render(); await sleep(250);
 const pl=DC.ctx().parts.pl.filter(q=>!q.gusset&&!q.steel);
 ok(pl.length>=2&&pl.some(q=>q.fc===300)&&pl.some(q=>q.fc===280),`f'c ต่างกัน → แยกเบอร์แผ่น: ${pl.map(q=>q.mark+' '+q.fc).join(' · ')}`);
 const tx=$('dcView').textContent;
 ok(/f'c300 ksc/.test(tx.replace(/\s+/g,''))||/300 ksc/.test(tx),"ตารางวัสดุ/จุดต่อมี f'c 300 ksc");
 ok(/280 ksc/.test(tx),"ตารางวัสดุ/จุดต่อมี f'c 280 ksc");
 const matTxt=[...$('dcView').querySelectorAll('table')].map(t=>t.textContent).find(t=>/ลวดเชื่อม|เหล็กรูปพรรณ/.test(t)&&/f'c/.test(t))||'';
 ok(/300/.test(matTxt)&&/280/.test(matTxt)&&!/240 ksc/.test(matTxt),"ตารางวัสดุ: f'c รายเบอร์ 280 · 300 (ไม่มีค่าตั้งต้น 240 ที่ไม่ได้ใช้)");
 DC.close&&DC.close();
 /* ---------- ⑤ ส่งรอยต่อจาก Anchor กลับ Support: f'c เก็บรายจุด ---------- */
 U.loadPlate(0); await sleep(60); w.showAppTab&&w.showAppTab('anchor'); await sleep(60);
 $('fc').value='320'; ev($('fc'),'input'); ev($('fc'),'change'); w.update&&w.update(); await sleep(200);
 AS.toSupport({k:0}); await sleep(450); L=U._st.last;
 ok(L.pcs[0].pl.fc===320&&L.pcs[1].pl.fc===280&&$('sp_fc').value==='240',`ส่งรอยต่อกลับ: จุดแรก f'c 320 · จุดที่ 2 คง 280 · ค่าตั้งต้นไม่ถูกทับ (${$('sp_fc').value})`);
 ok(!!L.pcs[0].pl.ad&&+L.pcs[0].pl.ad.fc===320,"แบบรอยต่อ (ad) f'c = f'c จุดยึด = 320 → ยังใช้แบบรอยต่อได้");
 U.mountEdit(0,{fc:'250'}); await sleep(250); L=U._st.last;
 ok(!L.pcs[0].pl.ad&&!!L.pcs[0].pl.adOld,"แก้ f'c จุดยึดภายหลัง → แบบรอยต่อเดิมไม่ตรง (ต้องออกแบบใหม่) ไม่แสดงค่าเก่าในรายงาน");
 /* ---------- ⑥ 3D: แท่นคอนกรีตตามชนิด/ขนาด + ดับเบิลคลิก → popup ---------- */
 w.showAppTab&&w.showAppTab('support'); d.querySelector('.sp-tpl[data-tpl="T6"]').click(); await sleep(250);
 U.setMounts('T6',[{type:'rcBeam',b:25,h:50}]); U.compute(); await sleep(250); L=U._st.last;
 const sc=w.Support3D.buildScene(L.cfg,L.an,L.pcs), q0=sc.mounts[0];
 ok(q0&&q0.type==='rcBeam'&&q0.b===25&&q0.h===50&&q0.fc>0,`scene.mounts[0]: คาน คสล. ${q0&&q0.b}×${q0&&q0.h} f'c ${q0&&q0.fc}`);
 d.querySelector('.sp-dg[data-dg="3D"]').click(); await sleep(250);
 const v3=U._viewer3&&U._viewer3();
 if(v3&&v3.polys){ v3.setScene(sc); const cp=v3.polys().filter(p=>p.key==='mount:0'&&p.tag==='conc'), xs=cp.flatMap(p=>p.pts.map(q=>q[0])), zs=cp.flatMap(p=>p.pts.map(q=>q[2]));
   const bw=Math.max(...xs)-Math.min(...xs), bh=Math.max(...zs)-Math.min(...zs);
   ok(cp.length>=6&&Math.abs(bw-25)<0.01&&Math.abs(bh-50)<0.01,`ภาพ 3D แท่นคอนกรีต = คาน b ${bw.toFixed(1)} × h ${bh.toFixed(1)} cm (ตามค่าที่ป้อน, key mount:0)`);
   ok(v3.labels().some(l=>/คาน คสล\. 25×50 cm.*ดับเบิลคลิกแก้/.test(l.t)),'ป้ายในภาพ 3D: คาน คสล. 25×50 cm · f\'c · (ดับเบิลคลิกแก้)');
   w.SupportEditor.select(null); await sleep(30);
   ok(typeof v3.onDbl==='function','viewer 3D มีตัวจัดการดับเบิลคลิก');
   $('spMountPop')&&($('spMountPop').hidden=true); v3.onDbl('mount:0'); await sleep(60);
   ok(!$('spMountPop').hidden&&/คาน คสล/.test($('spMountPop').textContent),'ดับเบิลคลิกแท่นคอนกรีตใน 3D → เปิด popup จุดยึด (ชนิด ตำแหน่ง ขนาด f\'c)');
   ok(!(w.SupportEditor.isOpen),'ไม่เปิดหน้าแก้ไขเต็มจอซ้อน');
   const pb=$('spMountPop').querySelector('[data-mp-f="b"]'); pb.value='30'; ev(pb,'input'); const ph=$('spMountPop').querySelector('[data-mp-f="h"]'); ph.value='60'; ev(ph,'input');
   $('spMountPop').querySelector('[data-mp-ok]').click(); await sleep(300); L=U._st.last;
   const sc2=w.Support3D.buildScene(L.cfg,L.an,L.pcs); v3.setScene(sc2); const cp2=v3.polys().filter(p=>p.key==='mount:0'&&p.tag==='conc');
   const bw2=Math.max(...cp2.flatMap(p=>p.pts.map(q=>q[0])))-Math.min(...cp2.flatMap(p=>p.pts.map(q=>q[0]))), bh2=Math.max(...cp2.flatMap(p=>p.pts.map(q=>q[2])))-Math.min(...cp2.flatMap(p=>p.pts.map(q=>q[2])));
   ok(Math.abs(bw2-30)<0.01&&Math.abs(bh2-60)<0.01&&$('spMountPop').hidden,`แก้ใน popup b 30 × h 60 → รูป 3D อัปเดต (${bw2.toFixed(1)} × ${bh2.toFixed(1)})`);
   U.setMounts('T6',[{type:'stCol'}]); U.compute(); await sleep(250); L=U._st.last; const sc3=w.Support3D.buildScene(L.cfg,L.an,L.pcs); v3.setScene(sc3);
   ok(v3.polys().filter(p=>p.key==='mount:0'&&p.tag==='conc').length>=18&&v3.labels().some(l=>/เสาเหล็ก/.test(l.t)),'จุดยึดเหล็ก (เสาเหล็ก H) วาดปีก + เอวใน 3D และดับเบิลคลิกได้');
 } else ok(false,'ไม่มี viewer 3D');
 /* 2D: ดับเบิลคลิกคอนกรีตยังเปิด popup */
 U.setMounts('T6',[{type:'rcBeam',b:25,h:50}]); U.compute(); await sleep(250);
 const hit=d.querySelector('#spSvg [data-spm-dbl="0"]'); $('spMountPop').hidden=true;
 if(hit){ hit.dispatchEvent(new w.MouseEvent('dblclick',{bubbles:true})); await sleep(60); }
 ok(!!hit&&!$('spMountPop').hidden,'ผัง 2D: ดับเบิลคลิกคอนกรีต → popup จุดยึด (เหมือนเดิม)');
 ok(/แท่นคอนกรีต/.test((d.querySelector('.se-hint')||{}).textContent||''),'คำแนะนำใต้ภาพบอกดับเบิลคลิกแท่นคอนกรีต');
 ok(!errors.length,'ไม่มี JS error'+(errors.length?': '+errors.slice(0,3).join(' | '):''));
 console.log(fails?`\n${fails} FAIL`:'\nALL PASS'); process.exit(fails?1:0);
})().catch(e=>{ console.error(e); process.exit(1); });
