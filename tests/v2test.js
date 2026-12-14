const {load}=require(__dirname+"/harness2.js");
const {w,errors,ops}=load(process.argv[2]); const d=w.document;
let fails=0; const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m); if(!c) fails++;};
const fire=(el,t)=>el.dispatchEvent(new w.Event(t,{bubbles:true}));
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
 await sleep(300);
 /* v2.9.8: ทดสอบนี้เขียนสำหรับ AISC 360-22 LRFD + ASCE 7 (ค่าเริ่มต้นใหม่คือ ASD 89 + กฎกระทรวง) */ { const _m=w.document.getElementById('sp_method'), _a=w.document.getElementById('sp_aset'); if(_m&&_a){ _m.value='LRFD'; _a.value='ACI'; _m.dispatchEvent(new w.Event('change',{bubbles:true})); await new Promise(r=>setTimeout(r,300)); } }
 ok(!!d.getElementById('anchorApp')&&!!d.getElementById('supportApp'),'containers exist');
 const VB=(d.querySelector('.ver-badge')||{textContent:''}).textContent; ok(/^v\d+\.\d+(\.\d+)?$/.test(VB)&&d.querySelector('h1').textContent.includes(VB),'version label in h1 '+VB);
 ok(d.title.includes(VB),'title version');
 // anchor tab baseline still works
 const all=w.calculateAll(); ok(all&&all.list.length>0,'anchor calculateAll works, DCR '+(all&&all.govern.dcr.toFixed(3)));
 // 3D view
 w.setView('3d'); await sleep(50);
 ok(d.getElementById('a3dWrap').style.display==='' && d.getElementById('diagram').style.display==='none','3D view shown, svg hidden');
 ok(ops.fills>50,'3D drew polygons: '+ops.fills);
 ok(ops.texts.some(t=>t.includes('hef')),'3D dimension labels drawn');
 d.querySelector('[data-t="cone"]').click(); d.querySelector('[data-v="top"]').click(); d.querySelector('[data-png]')&&true;
 w.setView('plan'); ok(d.getElementById('diagram').style.display==='','back to plan view');
 // auto design anchor
 d.querySelector('[data-amode="design"]').click(); d.getElementById('adRun').click(); await sleep(50);
 const res=d.getElementById('adResult').textContent; console.log('   auto-design:',res.slice(0,160));
 const all2=w.calculateAll(); ok(/ผลปรับอัตโนมัติ/.test(res)? all2.allOk : true,'auto-design result consistent: allOk='+all2.allOk+' size '+d.getElementById('anchorSize').value+' hef '+d.getElementById('hef').value);
 // auto design with moderate loads must pass
 d.querySelectorAll('.lc-Nua').forEach(i=>i.value='600'); d.querySelectorAll('.lc-Vua').forEach(i=>i.value='300'); d.getElementById('adRun').click(); await sleep(50);
 const r2=d.getElementById('adResult').textContent; console.log('   auto-design 2:',r2.slice(0,120)); ok(/ผลปรับอัตโนมัติ/.test(r2)&&w.calculateAll().allOk,'auto-design finds passing anchor');
 // ETABS import
 d.getElementById('etText').value='Story\tJoint Label\tUnique Name\tOutput Case\tCase Type\tFX\tFY\tFZ\tMX\tMY\tMZ\n\t\t\t\t\ttonf\ttonf\ttonf\ttonf-m\ttonf-m\ttonf-m\nBase\t12\t45\tU1\tCombination\t0.35\t-0.12\t-1.25\t0\t0\t0\nBase\t12\t45\tU2\tCombination\t-0.10\t0.60\t2.40\t0\t0\t0\nBase\t13\t46\tU1\tCombination\t0.2\t0.1\t-0.5\t0\t0\t0';
 d.getElementById('etJoint').value='12'; d.getElementById('etRun').click(); await sleep(30);
 const L=w.getLoadCases(); console.log('   etabs:',d.getElementById('etMsg').textContent, JSON.stringify(L.map(l=>[l.name,l.Nua,l.Vua,l.shearDir])));
 ok(L.length===2&&L[0].Nua===1250&&L[0].Vua===370&&L[0].shearDir==='right'&&L[1].Nua===0&&L[1].shearDir==='up','ETABS import parsed & converted');
 // support tab
 w.showAppTab('support'); await sleep(400);
 ok(d.getElementById('supportApp').style.display==='','support tab visible');
 const tpls=['T1','T2','T3','T4','T5'];
 for(const t of tpls){
   for(const mode of ['design','check']){
     d.querySelector(`.sp-tpl[data-tpl="${t}"]`).click(); await sleep(10);
     d.querySelector(`.sp-mode[data-mode="${mode}"]`).click(); await sleep(10);
     const v=d.getElementById('spVerdict').textContent;
     const rows=d.querySelectorAll('#spSummary tbody tr').length;
     const svg=d.getElementById('spSvg').innerHTML.length;
     ok(rows>=3 && svg>500 && !/⚠ /.test(v.slice(0,2)), `${t} ${mode}: ${v.slice(0,70)} | rows ${rows}`);
     if(mode==='design') ok(/✅/.test(v),`${t} design passes all`);
   }
 }
 // diagrams
 for(const k of ['G','D','M','V','N']){ d.querySelector(`.sp-dg[data-dg="${k}"]`).click(); ok(d.getElementById('spSvg').innerHTML.includes(k==='D'?'δy':'<line'),'diagram '+k); }
 // check mode with intentionally small section must fail
 d.querySelector('.sp-tpl[data-tpl="T2"]').click(); d.querySelector('.sp-mode[data-mode="check"]').click(); await sleep(10);
 const s=d.getElementById('sp_s_arm'); s.value='H-100x50x5x7'; d.querySelector('.sp-ld[data-c="L"]').value='3000'; fire(s,'change'); await sleep(250);
 ok(/❌/.test(d.getElementById('spVerdict').textContent),'check mode detects NG: '+d.getElementById('spVerdict').textContent.slice(0,60));
 // send to anchor
 d.querySelector('.sp-ld[data-c="L"]').value='500'; fire(d.querySelector('.sp-ld[data-c="L"]'),'input'); await sleep(250);
 w.SupportUI.sendToAnchor(0); await sleep(100);
 ok(d.getElementById('anchorApp').style.display==='','switched to anchor tab');
 const bolts=w.getBolts(), lcs=w.getLoadCases(); ok(bolts.length===2 && lcs.length===2,'anchor tab got '+bolts.length+' tension anchors & '+lcs.length+' LCs: '+JSON.stringify(lcs.map(l=>[l.Nua,l.Vua,l.shearDir])));
 ok(d.getElementById('p3B').value!=='' && ops.fills>0,'3D plate set from support');
 // print support
 w.showAppTab('support'); w.SupportUI.print(); await sleep(100); ok(true,'print call ok');
 console.log('errors:',errors.length?errors:'none'); if(errors.length) fails++;
 console.log(fails?'FAILURES '+fails:'ALL PASS'); process.exit(fails?1:0);
})();
