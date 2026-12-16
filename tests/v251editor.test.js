// v2.5.1: เลือกชิ้นส่วน (คลิก = ชมพูทึบ ตัวอื่นจาง) · ดับเบิลคลิก = หน้าแก้ไขเต็มจอ · Ratio สด · ปรับอัตโนมัติก่อนปิด (Anchor + Support)
const {load}=require(__dirname+'/harness2.js');
const {w,errors}=load(process.argv[2],'https://app.test/index.html'); const d=w.document;
let fails=0; const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m); if(!c) fails++;};
const sleep=ms=>new Promise(r=>setTimeout(r,ms)); const $=id=>d.getElementById(id);
const fire=(el,t,o)=>el.dispatchEvent(new w.MouseEvent(t,Object.assign({bubbles:true,cancelable:true},o||{})));
const ev=(el,t)=>el.dispatchEvent(new w.Event(t,{bubbles:true}));
const key=k=>d.dispatchEvent(new w.KeyboardEvent('keydown',{key:k,bubbles:true}));
/* canvas 2D ปลอม (jsdom ไม่มี) — บันทึกสีที่ระบายเพื่อตรวจการไฮไลต์ */
function fakeCanvas(){ const c=d.createElement('canvas'); const fills=[];
  const ctx=new Proxy({},{get:(o,k)=>k in o?o[k]:(k==='createLinearGradient'?()=>({addColorStop(){}}):k==='measureText'?()=>({width:40}):()=>{}),set:(o,k,v)=>{ if(k==='fillStyle') fills.push(v); o[k]=v; return true; }});
  c.getContext=()=>ctx; Object.defineProperty(c,'clientWidth',{value:640}); Object.defineProperty(c,'clientHeight',{value:430}); d.body.appendChild(c); return {c,fills}; }
function scan(v){ const found={}; for(let y=2;y<430;y+=3) for(let x=2;x<640;x+=3){ const k=v.pick(x,y); if(k&&!found[k]) found[k]=[x,y]; } return found; }
const pinkish=s=>{ const m=/rgba\((\d+),(\d+),(\d+),1\)/.exec(s); return m&&+m[1]>130&&+m[2]<70&&+m[3]>55&&+m[1]>+m[3]; };   /* v2.15.0 ชิ้นที่เลือก = ชมพูเข้ม #be185d (ไม่กระพริบ) */
(async()=>{
 await sleep(500);
 const AE=w.AnchorEditor, SE=w.SupportEditor;
 ok(!!AE&&!!SE,'modules AnchorEditor + SupportEditor loaded');
 w.update(); await sleep(60);
 /* ---------- Anchor: ชั้นคลิกเลือกบนผัง 2D ---------- */
 const res=w.calculateAll().govern, nB=res.geom.bolts.length;
 const hit=$('diagram').querySelector('.ae-hit');
 ok(hit&&hit.querySelector('[data-part="concrete"]')&&hit.querySelector('[data-part="plate"]')&&hit.querySelectorAll('[data-part^="bolt:"]').length===nB,'plan 2D hit layer: concrete + plate + '+nB+' bolts');
 ok(!!$('dualPlan').querySelector('.ae-hit [data-part="bolt:0"]'),'2D+3D card plan also clickable');
 // ตำแหน่งวงกลม Bolt ตรงกับผังเดิม: cx = 250 + x·scale
 const I=res.inputs, sc=Math.min(380/I.panelW,380/I.panelH), b0=hit.querySelector('[data-part="bolt:0"]');
 ok(Math.abs(+b0.getAttribute('cx')-(250+res.geom.bolts[0].x*sc))<1e-6&&Math.abs(+b0.getAttribute('cy')-(250-res.geom.bolts[0].y*sc))<1e-6,`bolt #1 hit at (${(+b0.getAttribute('cx')).toFixed(2)}, ${(+b0.getAttribute('cy')).toFixed(2)}) = 250 + x·${sc.toFixed(3)}`);
 const open=[...d.querySelectorAll('.ae-open-btn')];
 ok(open.length>=2&&open.some(b=>b.closest('#dualCard'))&&open.some(b=>b.closest('.card')&&b.closest('.card').contains($('diagram'))),'pink "เปิดหน้าแก้ไขเต็มจอ" button on plan card and 2D/3D card ('+open.length+')');
 fire($('diagram').querySelector('[data-part="bolt:1"]'),'click'); await sleep(20);
 ok(AE.sel==='bolt:1','single click bolt #2 → selected');
 ok($('diagram').classList.contains('ae-on')&&$('diagram').querySelector('[data-part="bolt:1"]').classList.contains('ae-sel')&&$('dualPlan').querySelector('[data-part="bolt:1"]').classList.contains('ae-sel'),'selected = solid pink (.ae-sel) on both plans, others dimmed (.ae-on)');
 const v3=w.AnchorExt.viewer3D(), dv=w.AnchorLayout.dualViewer();
 ok(typeof v3.onPick==='function'&&typeof dv.onPick==='function'&&typeof dv.onDbl==='function','3D viewers wired to the same selection');
 fire($('diagram'),'click'); await sleep(10);
 ok(AE.sel===null&&!$('diagram').classList.contains('ae-on'),'click empty area → selection cleared');
 fire($('diagram').querySelector('[data-part="plate"]'),'click'); key('Escape'); await sleep(10);
 ok(AE.sel===null,'Esc clears selection');
 /* ---------- v2.5.1: รวม 2 การ์ดเป็นหน้าแสดงเดียว + ปุ่มแก้ไขตำแหน่ง Bolt (popup) ---------- */
 const bc=$('boltCard');
 ok(bc&&bc.classList.contains('ae-src')&&bc.contains($('coordTable')),'bolt layout card merged: kept for calc/print but hidden (.ae-src)');
 const css=[...d.querySelectorAll('style')].map(x=>x.textContent).join('');
 ok(/#anchorApp \.card\.ae-src\{display:none!important\}/.test(css),'hidden by CSS (display:none !important), printed again via @media print');
 ok(['diagForceSel','forceValBtn','labelModeBtn','dimToggleBtn'].every(id=>$('dualCard').contains($(id))),/* v2.14.8: ช่องติกอยู่แถบล่างรูป #aChk ในการ์ดเดียวกัน */'force select / force values / labels / dims moved to the single view card');
 ok($('dualCard').contains($('geomSummary')),'geometry summary shown under the single view');
 const dm=m=>d.querySelector(`#dualCard .dual-mode[data-dm="${m}"]`);
 dm('secX').click(); await sleep(60);
 ok($('dualPlan').dataset.view==='sectionX'&&!$('dualP2').hidden&&$('dualP3').hidden&&/รูปตัด X-X/.test(d.querySelector('#dualP2 .dual-cap').textContent)&&w.eval('currentView')==='plan','mode Section X-X → section drawn in the single view (main view untouched)');
 ok(!$('dualPlan').querySelector('.ae-hit'),'no click layer on a section (plan only)');
 dm('secY').click(); await sleep(60); ok($('dualPlan').dataset.view==='sectionY'&&$('dualPlan').innerHTML.length>500,'mode Section Y-Y ('+$('dualPlan').innerHTML.length+' chars)');
 dm('both').click(); await sleep(60); ok($('dualPlan').dataset.view==='plan'&&!!$('dualPlan').querySelector('.ae-hit [data-part="bolt:0"]'),'back to 2D + 3D → plan with click layer');
 const bb=$('dualTools').querySelector('[data-ae-open="bolt"]'); ok(!!bb&&/แก้ไขตำแหน่ง Bolt/.test(bb.textContent),'pink "📍 แก้ไขตำแหน่ง Bolt" button on the single view');
 bb.click(); await sleep(80);
 ok($('aeFull').classList.contains('open')&&$('aeProps').contains($('coordTable'))&&AE.sel==='bolt:0'&&d.querySelector('#coordTable tbody tr.ae-row'),'bolt button → popup with coordinate table, bolt #1 row focused');
 { const gp=$('aeProps').querySelector('.ae-grp[data-grp="coords"]'), p2=$('aeProps').querySelector('[data-aest-p="2"]');
   ok(gp&&gp.contains($('coordTable'))&&gp.contains($('panelW'))&&gp.contains($('ha'))&&p2.contains(gp)&&!p2.hidden&&gp.classList.contains('on')&&$('aeMain').querySelector('.plan-flex.ae-nocoord')&&!$('aeMain').querySelector('.coord-side'),'v2.9.2: Anchor coordinate table + X/Y/ha sit in tab ② ป้อน / แก้ค่า (group 📍 highlighted), plan gets full width'); }
 ok(['diagForceSel','dimToggleBtn'].every(id=>$('aeMain').querySelector('.diagram-side').contains($(id))),'display toggles follow into the popup'); /* v2.14.8: ติกอยู่ใต้รูป · ตัวเลือกอยู่แผงขวา */
 AE.close(true); await sleep(40);
 ok(bc.querySelector('.plan-flex > .coord-side + .diagram-side')&&!bc.querySelector('.plan-flex.ae-nocoord'),'v2.9.2: close → coordinate panel back beside the plan in the hidden card (print layout unchanged)');
 ok(!$('aeFull').classList.contains('open')&&bc.contains($('coordTable'))&&$('dualCard').contains($('dimToggleBtn'))&&$('dualCard').contains($('geomSummary')),'close → table back in hidden card, toggles back on the single view');
 const kc=[...d.querySelectorAll('#cmdKpis .kpi')].find(x=>x.dataset.go==='coordTable');
 if(kc){ kc.click(); await sleep(60); ok($('aeFull').classList.contains('open'),'KPI "Anchor" → opens the bolt popup'); AE.close(true); await sleep(30); }
 AE.select(null);
 /* ---------- Anchor: ดับเบิลคลิก → หน้าแก้ไขเต็มจอ ---------- */
 const origCard=$('diagram').closest('.card');
 fire($('diagram').querySelector('[data-part="bolt:2"]'),'click'); fire($('diagram').querySelector('[data-part="bolt:2"]'),'dblclick'); await sleep(80);
 const ae=$('aeFull');
 ok(ae&&ae.classList.contains('open')&&$('aeProps').contains($('coordTable'))&&$('aeMain').contains($('diagram')),'double-click bolt #3 → full-screen editor with bolt table + 2D plan');
 ok(AE.sel==='bolt:2'&&$('aeChip').textContent.includes('Anchor #3'),'editor focused on: '+$('aeChip').textContent);
 const rows=[...d.querySelectorAll('#coordTable tbody tr')];
 ok(rows[2].classList.contains('ae-row')&&rows.filter(r=>r.classList.contains('ae-row')).length===1,'bolt #3 row highlighted pink in the table');
 ok(ae.querySelector('.ae-grp.on[data-grp="bolt"]'),'Anchor field group highlighted');
 // Ratio สดตรงกับผลคำนวณ: Steel (T) = Nua/φNsa
 let A=w.calculateAll(), g=A.list[A.governIdx], st=g.res.tensionModes[0], q=(g.res.inputs.Nua/st.val).toFixed(3);
 const rt=$('aeRatio').textContent;
 ok(rt.includes(q)&&rt.includes(g.dcr.toFixed(3)),`ratio panel: Steel (T) Nua/φNsa = ${g.res.inputs.Nua}/${st.val.toFixed(0)} = ${q} · DCR ${g.dcr.toFixed(3)}`);
 ok($('aeRatio').querySelectorAll('.ae-rt tbody tr').length>=5,'ratio table lists each ACI 17 mode + interaction');
 // แก้ค่าในหน้าแก้ไข → ผังและ Ratio อัปเดตทันที
 const pw0=+$('panelW').value; $('panelW').value=pw0+20; ev($('panelW'),'input'); await sleep(80);
 const I2=w.calculateAll().govern.inputs, sc2=Math.min(380/I2.panelW,380/I2.panelH), cr=$('diagram').querySelector('.ae-hit [data-part="concrete"]');
 ok(I2.panelW===pw0+20&&Math.abs(+cr.getAttribute('width')-I2.panelW*sc2)<1e-6,'edit panel width in editor → plan redrawn ('+I2.panelW+' cm)');
 const hm=ae.querySelector('[data-mir="hef"]'); const h0=+$('hef').value; hm.value=(h0+1).toFixed(1); ev(hm,'input'); ev(hm,'change'); await sleep(80);
 A=w.calculateAll();
 ok(+$('hef').value===h0+1&&A.govern.inputs.hef===h0+1&&$('aeRatio').textContent.includes('hef '+(h0+1).toFixed(1)),'mirror field hef '+h0+' → '+(h0+1)+' writes the real input and recalculates');
 // ทำให้ไม่ผ่าน → ปิด → ถามก่อน
 hm.value='4'; ev(hm,'input'); ev(hm,'change'); await sleep(80);
 ok(!AE.state().ok,'hef 4 cm → not passing ('+AE.state().msg+')');
 ae.querySelector('[data-ae="close"]').click(); await sleep(20);
 ok(ae.classList.contains('open')&&!$('aeUpdBar').hidden&&$('aeCloseBar').hidden&&/แก้ค่าแล้ว/.test($('aeUpd').textContent),'v2.5.5: close after editing without 🔄 → asks "อัปเดตแล้วปิด / ปิดโดยไม่ตรวจ / กลับไปแก้" first');
 ae.querySelector('[data-ae="upd"]').click(); await sleep(40);
 ok(ae.classList.contains('open')&&$('aeUpdBar').hidden&&/ไม่ผ่าน/.test($('aeUpd').textContent)&&!AE.dirty,'🔄 อัปเดต / ตรวจสอบ → recomputed, editor stays open, status "'+$('aeUpd').textContent+'"');
 ae.querySelector('[data-ae="close"]').click(); await sleep(20);
 ok(ae.classList.contains('open')&&!$('aeCloseBar').hidden&&$('aeCloseMsg').textContent.length>5,'close while failing → asks: auto-adjust & close / close anyway / back');
 ae.querySelector('[data-ae="back"]').click(); ok($('aeCloseBar').hidden&&ae.classList.contains('open'),'"กลับไปแก้" keeps editor open');
 key('Escape'); await sleep(10); ok(!$('aeCloseBar').hidden&&ae.classList.contains('open'),'Esc while failing → same question');
 ae.querySelector('[data-ae="force"]').click(); await sleep(60);
 ok(!ae.classList.contains('open')&&origCard.contains($('coordTable'))&&origCard.contains($('diagram'))&&+$('hef').value===4,'"ปิดโดยไม่ปรับ" → editor closed, table + plan back in the card, value kept');
 // ปรับอัตโนมัติก่อนปิด
 AE.open('plate'); await sleep(60);
 ok(ae.querySelector('.ae-grp.on[data-grp="plate"]')&&$('aeChip').textContent.includes('แผ่นเหล็ก'),'open("plate") focuses the steel-plate fields');
 let calls=0; const AL=w.AnchorLayout, ad=AL.autoDesign; AL.autoDesign=o=>{ calls++; return ad(o); };
 ok(AL.lock&&AL.lock().hef,'hef edited by hand is 🔒 locked');
 ae.querySelector('[data-ae="close"]').click(); await sleep(20);
 ae.querySelector('[data-ae="autoclose"]').click(); await sleep(150);
 AL.autoDesign=ad;
 ok(calls>=1&&!ae.classList.contains('open')&&!AL.lock().hef,'"ปรับอัตโนมัติแล้วปิด" → auto design ('+calls+' run, locked hef released because it failed), editor closed');
 ok(AE.state().ok,'after auto-adjust all checks pass: DCR '+w.calculateAll().list.map(x=>x.dcr.toFixed(3)).join(', ')+' · hef '+$('hef').value);
 ok(!d.querySelector('.ae-row'),'table highlight cleared after close');
 /* ---------- Anchor 3D: คลิกเลือก / ดับเบิลคลิก ---------- */
 const F=fakeCanvas(); const V=w.Anchor3D.create(F.c); V.setScene(w.AnchorExt.scene3D(w.calculateAll().govern)); V.setView('plan');
 const fk=scan(V);
 ok(fk['bolt:0']&&fk['plate']&&fk['concrete'],'3D pick finds parts: '+Object.keys(fk).sort().join(', '));
 let picked=null, dbl=null; V.onPick=k=>picked=k; V.onDbl=k=>dbl=k;
 const [px,py]=fk['bolt:0']; fire(F.c,'pointerdown',{clientX:px,clientY:py}); fire(F.c,'click',{clientX:px,clientY:py}); fire(F.c,'dblclick',{clientX:px,clientY:py});
 ok(picked==='bolt:0'&&dbl==='bolt:0','3D click → onPick(bolt:0), double-click → onDbl(bolt:0)');
 F.fills.length=0; V.select('bolt:0');
 ok(V.selected==='bolt:0'&&F.fills.some(pinkish)&&F.fills.some(s=>/,0\.\d+\)$/.test(s)),'3D selected part painted solid pink, others transparent/dimmed');
 /* ---------- Support ---------- */
 w.showAppTab('support'); await sleep(150);
 d.querySelector('.sp-tpl[data-tpl="T3"]').click(); await sleep(300);
 const _b3=d.querySelector('.sp-dg[data-dg="3D"]'); if(w.SupportUI&&w.SupportUI._st&&w.SupportUI._st.diag==='3D'&&_b3){ _b3.click(); await sleep(250); } /* v2.15.0: เปิดเป็น 3D ก่อน → กลับ 2D สำหรับเทสต์เดิม */
 const UI=w.SupportUI, sv=$('spSvg');
 ok(sv.querySelectorAll('.sp-phit').length===2&&sv.querySelector('.sp-phit[data-plate="A"]')&&sv.querySelector('.sp-phit[data-plate="D"]'),'T3: plates A and D clickable in 2D');
 const mem=UI._st.last.an.model.members.find(m=>m.group==='arm').id;
 fire(sv.querySelector(`.sp-mhit[data-mem="${mem}"]`),'click'); await sleep(30);
 ok(SE.sel==='mem:'+mem&&!$('ldPop'),'single click member '+mem+' → selected (no popup)');
 ok(sv.classList.contains('sp-selon')&&sv.querySelectorAll('.sp-hsel').length===1,'selected member drawn solid pink, rest dimmed');
 fire(sv.querySelector('.sp-phit[data-plate="D"]'),'click'); await sleep(30);
 ok(SE.sel==='plate:D'&&sv.querySelector('.sp-phit[data-plate="D"]').classList.contains('sp-hsel'),'click plate D → selected pink');
 const sButtons=[...d.querySelectorAll('#supportApp .ae-open-btn')]; ok(sButtons.length===0&&!!d.querySelector('[data-rb="sp-full"],#rb-sp-full,[data-id="sp-full"]'),'v2.14.1: no full-screen button in Support card header (ribbon 🔍 + double-click still open it)');
 fire(sv.querySelector(`.sp-mhit[data-mem="${mem}"]`),'dblclick'); await sleep(80);
 const se=$('seFull');
 ok(se&&se.classList.contains('open')&&$('seMain').contains(sv)&&SE.sel==='mem:'+mem,'double-click member → Support full-screen editor focused on '+mem);
 const grp=UI._st.last.an.model.members.find(m=>m.id===mem).group, sm=se.querySelector(`[data-mir="sp_s_${grp}"]`);
 ok(sm&&se.querySelector(`[data-mir="sp_t_${grp}"]`),'member fields: section type + size ('+grp+')');
 ok(se.querySelector('tr.ae-rsel')&&se.querySelector('tr.ae-rsel').textContent.includes('Member '+mem),'ratio table highlights the selected member');
 const mc0=UI._st.last.mcs.find(x=>x.m.id===mem);
 const opts=[...sm.options].map(o=>o.value), i0=opts.indexOf(sm.value), small=opts[i0>=3?i0-3:Math.min(opts.length-1,i0+3)];
 {
 sm.value=small; ev(sm,'change'); await sleep(400);
 const mc1=UI._st.last.mcs.find(x=>x.m.id===mem);
 ok($(`sp_s_${grp}`).value===small&&mc1.m.sec.name===small&&(i0>=3?mc1.chk.ratio>mc0.chk.ratio:mc1.chk.ratio<mc0.chk.ratio),`change size in editor ${mc0.m.sec.name} → ${small}: ratio ${mc0.chk.ratio.toFixed(3)} → ${mc1.chk.ratio.toFixed(3)}`);
 ok(UI._st.mode==='check'&&$('seRatio').textContent.includes(mc1.chk.ratio.toFixed(3)),'manual size → check mode · live ratio shown'); }
 se.querySelector('[data-se-load]').click(); await sleep(30);
 ok($('ldPop')&&$('ldPop').textContent.includes('แรงบน Member '+mem),'"แรงบน Member" button opens the load popup above the editor');
 key('Escape'); await sleep(20);
 ok(!$('ldPop')&&se.classList.contains('open'),'Esc closes only the popup, editor stays');
 // แผ่นยึด
 se.querySelector('tr[data-se-row="plate:A"]').click(); await sleep(30);
 ok(SE.sel==='plate:A'&&se.querySelector('[data-mir="sp_pB"]')&&se.querySelector('[data-mir="sp_ptp"]'),'click plate row → plate A fields (B, N, t, edges, anchors)');
 // ทำให้ไม่ผ่าน แล้วปรับอัตโนมัติก่อนปิด
 const big=opts[opts.length-1]; const st0=SE.state();
 const tp=se.querySelector('[data-mir="sp_ptp"]'); tp.value=tp.options[0].value; ev(tp,'change'); await sleep(400);
 const sf=SE.state(); ok(!sf.ok&&UI._st.lock.sp_ptp,'thin plate t = '+(tp.value*10)+' mm → '+sf.bad.length+' item(s) fail');
 se.querySelector('[data-se="close"]').click(); await sleep(20);
 ok(!$('seUpdBar').hidden&&$('seCloseBar').hidden&&SE.dirty,'v2.5.5: close after editing → asks to 🔄 update/check first');
 se.querySelector('[data-se="upd"]').click(); await sleep(60);
 ok($('seUpdBar').hidden&&!SE.dirty&&/ไม่ผ่าน/.test($('seUpd').textContent)&&se.classList.contains('open'),'🔄 อัปเดต / ตรวจสอบ → stays open, status "'+$('seUpd').textContent+'"');
 se.querySelector('[data-se="close"]').click(); await sleep(20);
 ok(!$('seCloseBar').hidden&&se.classList.contains('open'),'close while failing → asks first');
 se.querySelector('[data-se="autoclose"]').click(); await sleep(500);
 const card=sv.closest('.card');
 ok(!se.classList.contains('open')&&card&&card.querySelector('h2').textContent.includes('แบบจำลอง')&&UI._st.mode==='design','auto-adjust & close → design mode, editor closed, model back in its card');
 const sa=SE.state(); ok(sa.ok,'after auto-adjust (failing plate fields unlocked): '+(sa.ok?'all pass':'still failing: '+sa.bad.map(x=>x.t+' '+x.v.toFixed(3)).join(', ')));
 /* Support 3D pick */
 const F2=fakeCanvas(); const V2=w.Support3D.create(F2.c); const l=UI._st.last; V2.setScene(w.Support3D.buildScene(l.cfg,l.an,l.pcs)); V2.setView('front');
 const fk2=scan(V2); ok(fk2['mem:'+mem]&&fk2['plate:A'],'Support 3D pick finds: '+Object.keys(fk2).sort().join(', '));
 F2.fills.length=0; V2.select('mem:'+mem); ok(F2.fills.some(pinkish),'Support 3D selected member painted pink');
 ok(typeof UI._viewer3()==='object'||UI._viewer3()===null,'support viewer accessor');
 SE.select(null); ok(!sv.classList.contains('sp-selon'),'clear support selection');
 w.SupportLoads._reset();
 const ne=errors.filter(e=>!/Not implemented|getContext|canvas/i.test(e)); ok(ne.length===0,'no JS errors '+ne.slice(0,3).join(' | '));
 console.log(fails?`${fails} FAILED`:'ALL PASS'); process.exit(fails?1:0);
})();
