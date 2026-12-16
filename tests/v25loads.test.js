// v2.5: Load Case / Load Combination (ASCE 7 · กฎกระทรวง 2566) / แรงบน Member แบบ ETABS + ไอคอนและป้ายคำอธิบายคำสั่ง
const {load}=require(__dirname+'/harness2.js');
const {w,errors}=load(process.argv[2],'https://app.test/index.html'); const d=w.document;
let fails=0; const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m); if(!c) fails++;};
const sleep=ms=>new Promise(r=>setTimeout(r,ms)); const $=id=>d.getElementById(id);
const fire=(el,t)=>el.dispatchEvent(new w.Event(t,{bubbles:true}));
const set=(id,v)=>{ const e=$(id); e.value=v; fire(e,'input'); fire(e,'change'); };
const near=(a,b,t)=>Math.abs(a-b)<=(t||1e-6)*Math.max(1,Math.abs(b));
(async()=>{
 await sleep(400);
 /* v2.9.8: ทดสอบนี้เขียนสำหรับ AISC 360-22 LRFD + ASCE 7 (ค่าเริ่มต้นใหม่คือ ASD 89 + กฎกระทรวง) */ { const _m=w.document.getElementById('sp_method'), _a=w.document.getElementById('sp_aset'); if(_m&&_a){ _m.value='LRFD'; _a.value='ACI'; _m.dispatchEvent(new w.Event('change',{bubbles:true})); await new Promise(r=>setTimeout(r,300)); } }
 const SE=w.SupportEngine, SL=w.SupportLoads, UI=w.SupportUI;
 ok(!!SL&&!!w.UITips,'modules SupportLoads + UITips loaded');
 /* ---- engine: fixed-end forces vs hand calc ---- */
 const sec=SE.SECTIONS[Object.keys(SE.SECTIONS)[0]];
 const mdl={nodes:[{id:'A',x:0,y:0},{id:'B',x:100,y:0}],members:[{id:'AB',i:'A',j:'B',sec,kind:'frame',E:2.04e6}],supports:{A:[1,1,1],B:[1,1,1]},loadNodes:{}};
 const r=SE.analyze(mdl,{nodal:[],udl:[],mload:[{member:'AB',type:'P',dir:'G',v:1000,a:30}]});
 // fixed-fixed point load P=1000 at a=30, b=70, L=100: RA = Pb²(3a+b)/L³ = 784 ; MA = Pab²/L² = 14700
 ok(near(r.reactions.A.Ry,784,1e-3),'fixed-fixed point load RA = Pb²(3a+b)/L³ = 784 kg ('+r.reactions.A.Ry.toFixed(1)+')');
 ok(near(Math.abs(r.reactions.A.Mz),14700,1e-3),'MA = Pab²/L² = 14700 kg-cm ('+Math.abs(r.reactions.A.Mz).toFixed(0)+')');
 const cm={nodes:[{id:'A',x:0,y:0},{id:'B',x:100,y:0}],members:[{id:'AB',i:'A',j:'B',sec,kind:'frame',E:2.04e6}],supports:{A:[1,1,1]},loadNodes:{}};
 const r2=SE.analyze(cm,{nodal:[],udl:[],mload:[{member:'AB',type:'U',dir:'G',v:10,a:50,b:100}]});
 ok(near(r2.reactions.A.Ry,500,1e-3)&&near(Math.abs(r2.reactions.A.Mz),37500,1e-3),'cantilever partial UDL w=10 kg/cm on 50–100: Ry = 500 kg, M = 500×75 = 37500 kg-cm');
 /* ---- combos ---- */
 const asce=SE.expandCombos(SE.COMBO_SETS['ASCE7-LRFD'].list,{hasLoad:()=>false});
 ok(asce.map(c=>c.id).join()==='U1,U2,S','ASCE LRFD with no W/E → U1, U2, S (same as v2.4)');
 const th=SE.expandCombos(SE.COMBO_SETS['TH2566'].list,{hasLoad:k=>k==='W'});
 ok(th.some(c=>c.id==='T2')&&th.some(c=>c.id==='T2−'&&c.f.W===-1.6)&&!th.some(c=>c.id==='T4'),'TH 2566 with W: T2 and mirror T2− (W×−1.6), E combos skipped');
 ok(SE.comboName(th.find(c=>c.id==='T2'))==='T2: 1.05D+1.275L+1.6W','combo name T2 = 0.75(1.4D+1.7L)+1.6W → '+SE.comboName(th.find(c=>c.id==='T2')));
 /* ---- UI: Support tab, card mounted ---- */
 SL._reset(); w.showAppTab('support'); await sleep(200);
 d.querySelector('.sp-tpl[data-tpl="T3"]').click(); await sleep(300);
 { const _b3=d.querySelector('.sp-dg[data-dg="3D"]'); if(w.SupportUI&&w.SupportUI._st&&w.SupportUI._st.diag==='3D'&&_b3){ _b3.click(); await sleep(250); } }
 const card=$('spLoadDefs');
 ok(card&&card.classList.contains('sp-ldcard')&&/1ก\. Load Case/.test(card.textContent),'card 1ก. mounted');
 const base=UI._st.last; const u2=base.an.res.U2.reactions;
 ok(base.an.combos.map(c=>c.id).join()==='U1,U2,S','default combos U1,U2,S');
 const tab=k=>{ card.querySelector(`[data-ltab="${k}"]`).click(); };
 // set TH2566 replace
 tab('combo'); $('ld_set').value='TH2566'; fire($('ld_set'),'change'); card.querySelector('[data-lact="setrep"]').click(); await sleep(400);
 let L=UI._st.last;
 ok(L.cfg.combos.map(c=>c.id).join()==='T1,TS1','TH set without W/E loads → T1 (1.4D+1.7L) + TS1 (D+L): '+L.cfg.combos.map(c=>c.id).join());
 ok($('sp_combo').value==='T1'&&[...$('sp_combo').options].length===2,'combo selector rebuilt → '+$('sp_combo').value);
 const T1R=L.an.res.T1.reactions, RA=Object.keys(T1R)[0];
 ok(near(T1R[RA].Ry/u2[RA].Ry,1,0.25),'T1 reactions computed ('+T1R[RA].Ry.toFixed(0)+' kg)');
 // undo
 card.querySelector('[data-lact="undo"]').click(); await sleep(400);
 ok(UI._st.last.cfg.combos.map(c=>c.id).join()==='U1,U2,S','↶ undo → back to ASCE set');
 card.querySelector('[data-lact="setrep"]').click(); await sleep(300);
 // member load via table
 tab('mload'); card.querySelector('[data-lact="maddU"]').click(); await sleep(400);
 const row=()=>SL._state().ml.T3; ok(row().length===1&&row()[0].type==='U','table: add UDL row');
 const val=card.querySelector('[data-mf="val"]'); val.value='0'; fire(val,'change'); await sleep(50);
 const cs=card.querySelector('[data-mf="case"]'); cs.value='W'; fire(cs,'change');
 const dr=card.querySelector('[data-mf="dir"]'); dr.value='GY'; fire(dr,'change');
 const v2=card.querySelector('[data-mf="val"]'); v2.value='40'; fire(v2,'change'); await sleep(400);
 L=UI._st.last; const ids=L.cfg.combos.map(c=>c.id);
 ok(row()[0].case==='W'&&row()[0].dir==='GY'&&row()[0].val===40,'table edit: W, GY, 40 kg/m');
 ok(ids.includes('T2')&&ids.includes('T2−')&&ids.includes('T3')&&ids.includes('TS3−'),'W load present → wind combos ± active: '+ids.join(','));
 // uplift check: T3 = 0.9D+1.6W with W up should reduce vertical reaction vs T1
 const sumRy=c=>Object.values(L.an.res[c].reactions).reduce((s,R)=>s+R.Ry,0);
 const Lm=SE.memberLen(L.an.model,row()[0].member);
 ok(near(sumRy('T3')-sumRy('T3−'),-2*1.6*40*Lm/100,1e-3),'ΣRy(T3) − ΣRy(T3−) = −2×1.6×40×'+(Lm/100).toFixed(2)+' m = '+(sumRy('T3')-sumRy('T3−')).toFixed(1)+' kg');
 // SVG: arrows + hit lines
 d.querySelector('.sp-dg[data-dg="G"]').click(); await sleep(50);
 ok($('spSvg').querySelectorAll('.sp-mloads line').length>=3&&$('spSvg').querySelectorAll('.sp-mhit').length===L.an.model.members.length,'2D shows load arrows + clickable member lines');
 // popup: click member
 const mem=L.an.model.members[0].id;
 fire($('spSvg').querySelector(`.sp-mhit[data-mem="${mem}"]`),'click'); await sleep(30);
 ok(!$('ldPop')&&w.SupportEditor&&w.SupportEditor.sel==='mem:'+mem,'v2.5.1: single click member → selects '+mem+' (popup opens from the editor / table)');
 w.SupportEditor.select(null); SL.openPop(mem); await sleep(30);
 ok(!!$('ldPop')&&$('ldPop').textContent.includes('แรงบน Member '+mem),'member load popup opens for '+mem);
 $('lp_case').value='D'; $('lp_type').value='P'; fire($('lp_type'),'change'); $('lp_val').value='60'; $('lp_a').value='0.5';
 $('ldPop').querySelector('[data-pact="apply"]').click(); await sleep(350);
 const nOn=()=>row().filter(m=>m.member===mem).length; const n1=nOn();
 ok(!!$('ldPop')&&row().some(m=>m.member===mem&&m.case==='D'&&m.type==='P'&&m.val===60),'นำไปใช้ (Add) → P 60 kg added, popup stays open');
 ok($('lp_exist').querySelectorAll('tr').length===n1,'existing list shows '+n1+' load(s) on '+mem);
 // replace existing D on member
 $('lp_val').value='80'; d.querySelector('input[name="lp_mode"][value="replace"]').checked=true; $('ldPop').querySelector('[data-pact="apply"]').click(); await sleep(350);
 ok(row().filter(m=>m.member===mem&&m.case==='D').length===1&&row().find(m=>m.member===mem&&m.case==='D').val===80,'Replace existing → only one D load = 80');
 // delete existing D
 d.querySelector('input[name="lp_mode"][value="delete"]').checked=true; $('ldPop').querySelector('[data-pact="ok"]').click(); await sleep(350);
 ok(!$('ldPop')&&!row().some(m=>m.member===mem&&m.case==='D'),'Delete existing (✔ ตกลง) → D loads removed, popup closed');
 // edit through ✏️ and delete row with undo
 tab('mload'); card.querySelector('[data-lact="medit"]').click(); await sleep(30);
 ok(!!$('lp_edit')&&$('lp_val').value==='40','✏️ opens popup prefilled (40)');
 $('lp_val').value='55'; $('ldPop').querySelector('[data-pact="ok"]').click(); await sleep(350);
 ok(row()[0].val===55&&row().length===1,'edit saved (55), no duplicate row');
 card.querySelector('[data-lact="mdel"]').click(); await sleep(300); ok(row().length===0,'🗑 delete row');
 card.querySelector('[data-lact="undo"]').click(); await sleep(300); ok(row().length===1&&row()[0].val===55,'↶ undo restores row');
 // Esc closes popup
 SL.openPop(mem); fire(d,'keydown'); const ke=new w.KeyboardEvent('keydown',{key:'Escape'}); d.dispatchEvent(ke); ok(!$('ldPop'),'Esc closes popup');
 // case tab: add + delete with cascade
 tab('case'); card.querySelector('[data-lact="cadd"]').click(); await sleep(200);
 ok(SL._state().cases.length===5,'add Load Case → 5 cases');
 const ci=SL._state().cases.findIndex(c=>c.id==='W'); card.querySelector(`[data-lact="cdel"][data-i="${ci}"]`).click(); await sleep(350);
 ok(!SL._state().cases.some(c=>c.id==='W')&&row().length===0&&!SL._state().combos.some(c=>c.f&&'W' in c.f),'delete case W → its member loads and factors removed');
 card.querySelector('[data-lact="undo"]').click(); await sleep(300);
 ok(SL._state().cases.some(c=>c.id==='W')&&row().length===1,'↶ undo restores case W + load');
 // combo editing: factor + disable + add
 tab('combo'); const fi=card.querySelector('.ld-f[data-k="L"][data-i="0"]'); fi.value='1.6'; fire(fi,'change'); await sleep(300);
 ok(SL._state().combos[0].f.L===1.6,'edit factor in table (T1 L = 1.6)');
 const on=card.querySelector('[data-of="on"][data-i="1"]'); const id1=SL._state().combos[1].id; on.checked=false; fire(on,'change'); await sleep(300);
 ok(!UI._st.last.cfg.combos.some(c=>c.id===id1),'untick "ใช้" → combo '+id1+' not used');
 card.querySelector('[data-lact="oadd"]').click(); await sleep(300); ok(SL._state().combos.some(c=>/^C\d+$/.test(c.id)),'➕ add combination');
 // persistence
 const saved=JSON.parse(w.localStorage.getItem('spLoadDefs_v25')||'{}'); ok(saved.set==='TH2566'&&saved.ml&&saved.ml.T3.length===1,'saved in localStorage');
 // deflection uses worst service combo
 ok(UI._st.last.dfs.every(x=>x.combo),'deflection checks report governing service combo: '+(UI._st.last.dfs[0]||{}).combo);
 /* ---- tooltips + icons ---- */
 w.UITips.scan(d); await sleep(20);
 const tipped=[...d.querySelectorAll('[data-tip]')];
 ok(tipped.length>=30,'buttons with tooltip: '+tipped.length);
 const pb=[...d.querySelectorAll('button')].find(b=>/พิมพ์รายการคำนวณ Support/.test(b.textContent));
 ok(pb&&/^พิมพ์รายการคำนวณ\|/.test(pb.dataset.tip),'print button tooltip: '+(pb&&pb.dataset.tip));
 w.UITips.show(pb); const tb=$('uiTip'); ok(tb&&!tb.hidden&&tb.textContent.includes('พิมพ์รายการคำนวณ')&&tb.textContent.includes('PDF'),'tooltip shows name + usage: '+(tb&&tb.textContent)); w.UITips.hide(); ok(tb.hidden,'tooltip hides');
 const iso=[...d.querySelectorAll('.sp-3dv')].find(b=>b.dataset.v==='top'); ok(iso&&/^⬇ ด้านบน/.test(iso.textContent.trim()),'view button gets icon: '+(iso&&iso.textContent));
 ok(!d.querySelector('button[title][data-tip]'),'no native title doubled with tooltip');
 // reset for other runs
 SL._reset();
 const ne=errors.filter(e=>!/Not implemented|getContext|canvas/i.test(e)); ok(ne.length===0,'no JS errors '+ne.slice(0,3).join(' | '));
 console.log(fails?`${fails} FAILED`:'ALL PASS'); process.exit(fails?1:0);
})();
