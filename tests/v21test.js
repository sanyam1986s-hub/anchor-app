const {load}=require(__dirname+"/harness2.js");
const {w,errors,ops}=load(process.argv[2]); const d=w.document;
let fails=0; const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m); if(!c) fails++;};
const fire=(el,t)=>el.dispatchEvent(new w.Event(t,{bubbles:true}));
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const $=id=>d.getElementById(id), AL=()=>w.AnchorLayout;
const setIn=(id,v)=>{ const e=$(id); e.value=String(v); fire(e,'input'); fire(e,'change'); };
const chk=()=>$('lyCheck').textContent;
(async()=>{
 await sleep(300);
 // --- UI present
 ok(!!$('lyPanel')&&d.querySelectorAll('.ly-lk').length===10,'layout panel with 10 lock buttons');
 ok(['L','R','T','B'].every(s=>!!$('ly_d'+s)),'4 concrete edge inputs');
 ok(!!$('dualCard')&&!!$('dualPlan')&&!!$('dualCanvas'),'dual 2D+3D card present');
 w.update(); await sleep(30);
 ok($('dualPlan').innerHTML.length>500,'dual plan SVG filled ('+$('dualPlan').innerHTML.length+' chars)');
 const f0=ops.fills; w.update(); ok(ops.fills>f0+30,'dual 3D draws on update (+'+(ops.fills-f0)+' polys)');
 w.setView('sectionX'); ok($('dualPlan').innerHTML.includes('ca1L')||$('dualPlan').innerHTML.length>500,'dual still shows plan while main shows section'); w.setView('plan');
 ok($('ly_nx').value==='2'&&$('ly_sx').value==='15','grid inferred from default bolts: nx '+$('ly_nx').value+' sx '+$('ly_sx').value);
 console.log('   initial check:',chk().slice(0,140));
 // --- per-side concrete edge
 setIn('ly_dL',10); await sleep(20);
 const W=+$('panelW').value, pc=w.ANCHOR_PLATE_C; ok(Math.abs(W-27.5)<0.01&&Math.abs(pc.x-(-3.75))<0.01,'edge L=10 → panel W '+W+' plate center x '+pc.x);
 const b=w.getBolts(); ok(Math.abs(Math.min(...b.map(q=>q.x))-(-W/2+10-7.5))<0.01,'bolts follow plate center');
 ok(/❌ ขอบซ้าย/.test(chk()),'left edge failure listed: '+(chk().match(/❌ ขอบซ้าย[^💡]*/)||[''])[0].slice(0,90));
 let fx=AL().fixes(); console.log('   fixes:',fx.map(f=>f.text.replace(/<[^>]+>/g,'')).join(' | ').slice(0,300));
 const iEdge=fx.findIndex(f=>/ขยายขอบคอนกรีตด้านซ้าย/.test(f.text)); ok(iEdge>=0,'fix offered: enlarge left edge');
 AL().applyFix(iEdge); await sleep(20);
 ok(!/❌ ขอบซ้าย/.test(chk()),'after apply: left edge passes, dL='+$('ly_dL').value);
 // shift-group fix
 setIn('ly_dL',10); await sleep(20); fx=AL().fixes(); const iSh=fx.findIndex(f=>/เลื่อนกลุ่ม/.test(f.text));
 if(iSh>=0){ AL().applyFix(iSh); ok(!/❌ ขอบซ้าย/.test(chk()),'shift-group fix clears left edge (ox '+$('ly_ox').value+')'); } else ok(true,'no shift fix needed');
 // auto layout respecting edges
 $('ly_dL').value=''; setIn('ly_dL',''); setIn('ly_dR',17.5);
 // --- hef limit fix (adhesive, ha=35 → ha/1.5=23.3)
 setIn('ha',20); setIn('hef',16); await sleep(20);
 ok(/❌ hef/.test(chk().replace(/<[^>]+>/g,'')),'hef > ha/1.5 flagged');
 fx=AL().fixes(); const iH=fx.findIndex(f=>/ลด h<sub>ef<\/sub>/.test(f.text)); ok(iH>=0,'fix offered: reduce hef'); AL().applyFix(iH);
 ok(+$('hef').value<=20/1.5+1e-6,'hef reduced to '+$('hef').value);
 setIn('ha',35);
 // --- strength failure with suggestions
 d.querySelectorAll('.lc-Nua').forEach(i=>i.value='1500'); d.querySelectorAll('.lc-Vua').forEach(i=>i.value='800'); $('anchorSize').value='M12'; w.applySizePreset(); $('hef').value='8'; w.update();
 console.log('   strength:',chk().slice(0,40), (chk().match(/กำลัง ACI 17[^💡]*/)||[''])[0].slice(0,220));
 fx=AL().fixes(); console.log('   strength fixes:',fx.map(f=>f.text.replace(/<[^>]+>/g,'')).join(' | ').slice(0,300));
 ok(/❌ กำลัง ACI 17/.test(chk())&&/φNn|φN/.test(chk()),'strength failure detailed per LC');
 const iS=fx.findIndex(f=>/เพิ่ม h<sub>ef<\/sub> เป็น|เปลี่ยนขนาดเป็น/.test(f.text)); ok(iS>=0,'strength fix offered'); AL().applyFix(iS);
 ok(w.calculateAll().allOk,'after strength fix: all LCs pass (size '+$('anchorSize').value+' hef '+$('hef').value+')');
 // --- locks + auto design
 AL().setLock('nx',false); AL().setLock('ny',false); AL().setLock('sx',false); AL().setLock('sy',false); AL().setLock('size',false); AL().setLock('hef',false); AL().setLock('pe',false);
 setIn('ly_nx',3); setIn('ly_ny',2); ok(AL().lock().nx&&AL().lock().ny,'typing nx/ny locks them');
 d.querySelectorAll('.lc-Nua').forEach(i=>i.value='4000'); d.querySelectorAll('.lc-Vua').forEach(i=>i.value='1500');
 setIn('ly_dL',40); setIn('ly_dR',40); setIn('ly_dT',30); setIn('ly_dB',30);
 const r=AL().autoDesign({}); console.log('   auto (3x2 locked):',JSON.stringify(r)); ok(r&&!r.fail&&r.nx===3&&r.ny===2&&w.calculateAll().allOk,'auto design keeps locked 3×2 and passes');
 ok(/✅ ผ่านทุกข้อ/.test(chk()),'instant check all pass after auto: '+chk().slice(0,120));
 ok(Math.abs(+$('panelW').value-80)<0.01&&Math.abs(+$('panelH').value-60)<0.01,'concrete from edges 80×60: '+$('panelW').value+'×'+$('panelH').value);
 // unlock all & redesign → cheaper or equal
 $('lyUnlock').click(); const r2=AL().autoDesign({}); console.log('   auto (unlocked):',JSON.stringify(r2)); ok(r2&&!r2.fail&&w.calculateAll().allOk,'auto design (unlocked) passes');
 // --- live mode
 $('lyLive').checked=true; const lc=d.querySelector('.lc-Nua'); lc.value='7000'; fire(lc,'input'); await sleep(900);
 ok(w.calculateAll().allOk&&/ผลปรับอัตโนมัติ/.test(chk()),'live mode re-designed after load change: '+$('anchorSize').value+' n='+w.getBolts().length+' hef '+$('hef').value);
 $('lyLive').checked=false;
 // --- custom layout: edit a coordinate
 const bx=d.querySelector('.bx'); bx.value=String(+bx.value+1.3); fire(bx,'input'); await sleep(20);
 ok(AL().isCustom()&&$('lyGrid').style.display==='','custom layout detected');
 const nb=w.getBolts().length, r3=AL().autoDesign({}); ok(w.getBolts().length===nb&&Math.abs(w.getBolts()[0].x-(+bx.value))<0.01,'auto design keeps custom coordinates: '+JSON.stringify(r3));
 $('lyGrid').click(); ok(!AL().isCustom(),'back to grid');
 // --- materials
 const sg=$('steelGrade'); ok([...sg.options].some(o=>/JIS B1220 ABR400/.test(o.value))&&[...sg.options].some(o=>/SD40/.test(o.value)),'anchor grades include JIS B1220 & SD40');
 sg.value='JIS B1220 ABR400 / ABM400 (Anchor bolt)'; fire(sg,'change'); ok($('fyaInput').value==='2400'&&$('futaInput').value==='4080','ABR400 fya/futa 2400/4080');
 const fp=$('fcPreset'); fp.value='280'; fire(fp,'change'); ok($('fc').value==='280','fc preset sets f\'c 280');
 ok(!!$('matDetA')&&$('matDetA').querySelectorAll('tr').length>40,'material table in anchor tab ('+$('matDetA').querySelectorAll('tr').length+' rows)');
 const SE=w.SupportEngine; ok(SE.fyAt('SS400 (มอก.1227 / JIS G3101)',1.6)===2500&&SE.fyAt('SS400 (มอก.1227 / JIS G3101)',2.5)===2400&&SE.fyAt('SS400 (มอก.1227 / JIS G3101)',5)===2190,'SS400 Fy by thickness 2500/2400/2190');
 ok(SE.STEEL_MAT['SM490 (มอก.1227 / JIS G3106)'].Fy===3310&&SE.STEEL_MAT['ASTM A36'].Fy===2530,'SM490 3310, A36 2530 ksc');
 w.showAppTab('support'); await sleep(20); ok(!!$('sp_pmat')&&/Fy/.test($('sp_pfy').value),'support plate material + Fy display: '+$('sp_pfy').value);
 const pm=$('sp_pmat'); pm.value='SM490 (มอก.1227 / JIS G3106)'; fire(pm,'change'); await sleep(400); ok(/SM490/.test($('supportApp').textContent),'support uses plate material');
 const fcp=$('sp_fcp'); fcp.value='320'; fire(fcp,'change'); ok($('sp_fc').value==='320','support fc preset');
 console.log('errors:',errors.length?errors.slice(0,5).join('\n'):'none');
 console.log(fails?'FAILURES '+fails:'ALL PASS'); process.exit(fails?1:0);
})();
