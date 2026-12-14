const {load}=require(__dirname+'/harness2.js');
const {w,errors}=load(process.argv[2]); const d=w.document;
let fails=0; const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m); if(!c) fails++;};
const fire=(el,t)=>el.dispatchEvent(new w.Event(t,{bubbles:true}));
const sleep=ms=>new Promise(r=>setTimeout(r,ms)); const $=id=>d.getElementById(id);
(async()=>{
 await sleep(300); w.showAppTab('anchor'); await sleep(120); const C=w.AppConsole; // v2.8: หน้าแรก = Support
 ok(d.body.classList.contains('theme-sci'),'Sci-Green theme default');
 ok(!!$('cmdBar')&&d.querySelectorAll('.wz-tab').length===3,'command bar + 3 step tabs');
 let k=d.querySelectorAll('#cmdKpis .kpi'); ok(k.length===8,'anchor KPI cards: '+k.length);
 console.log('   KPIs:',[...k].map(x=>x.querySelector('.k-l').textContent+'='+x.querySelector('.k-v').textContent).join(' | '));
 console.log('   status:',$('cmdStatusT').textContent.slice(0,120));
 ok(/DCR 2\.037/.test($('cmdStatusT').textContent),'status shows governing DCR');
 const dk=[...k].find(x=>x.dataset.go==='interactionCard'); w.__scrolled=[]; dk.click(); ok(w.__scrolled.includes('interactionCard')&&$('interactionCard').classList.contains('cmd-flash'),'KPI click scrolls+flashes detail card');
 ok(!!$('etabsImp').closest('.card').querySelector('#lcTable'),'ETABS import moved next to Load Cases');
 // step view
 d.querySelector('#cmdView [data-v="step"]').click();
 const vis=s=>C.cardsOf('anchor')[s].filter(c=>!c.classList.contains('wz-hide')&&!c.closest('.wz-hide')).length;
 const shown=id=>!$(id).classList.contains('wz-hide')&&!$(id).closest('.wz-hide');
 // v2.9: แท็บป้อนค่าอยู่ในการ์ดรูป (#dualCard ขั้น 2 + แสดงขั้น 1) · ผลตรวจ = การ์ดเดียวมีแท็บ (#anResCard ขั้น 3)
 ok(vis(1)>0&&shown('dualCard')&&!shown('anResCard')&&vis(3)===0,'step view: step 1 = ป้อนค่า (การ์ดรูป + แท็บป้อนค่า) ('+vis(1)+' cards)');
 $('wzNext').click(); ok(vis(2)>0&&vis(1)===0,'Next → step 2 ('+$('wzPos').textContent+')');
 d.querySelector('.wz-tab[data-s="3"]').click(); ok(vis(3)>=1&&shown('anResCard')&&!shown('dualCard')&&$('anResBody').querySelectorAll(':scope>.rt-pane').length===4,'tab 3 → results card with 4 tabs ('+vis(3)+' cards)');
 ok($('wzNext').disabled,'Next disabled at step 3');
 const kd=[...d.querySelectorAll('#cmdKpis .kpi')].find(x=>x.dataset.go==='coordTable'); kd.click(); ok(vis(1)>0&&vis(3)===0,'KPI jumps to its step (Anchor → step 1)');
 d.querySelector('#cmdView [data-v="free"]').click(); ok(vis(1)>0&&vis(2)>0&&vis(3)>0,'free view shows all');
 // manual mode
 d.querySelector('#cmdMode [data-m="manual"]').click();
 const before=w.AppConsole.state.last.list[w.AppConsole.state.last.governIdx].dcr;
 const hef=$('hef'); hef.value='14'; fire(hef,'input'); fire(hef,'change'); await sleep(50);
 ok(hef.classList.contains('cmd-dirty-f')&&/แก้ไขแล้ว 1 ช่อง/.test($('cmdStatusT').textContent),'manual: edit held, status dirty');
 ok(Math.abs(w.AppConsole.state.last.list[w.AppConsole.state.last.governIdx].dcr-before)<1e-9,'manual: not recomputed yet');
 ok($('lyLive').disabled,'manual: live auto-design disabled');
 d.dispatchEvent(new w.KeyboardEvent('keydown',{key:'Enter',ctrlKey:true,bubbles:true})); await sleep(60);
 const after=w.AppConsole.state.last.list[w.AppConsole.state.last.governIdx].dcr;
 ok(after<before&&!hef.classList.contains('cmd-dirty-f'),'Ctrl+Enter runs calc: DCR '+before.toFixed(3)+' → '+after.toFixed(3));
 const sel=$('anchorSize'); sel.value='M16'; fire(sel,'change'); await sleep(30);
 ok(w.AppConsole.state.last.list[0].res.inputs.sizeKey==='M16','manual: dropdown still applies immediately');
 d.querySelector('#cmdMode [data-m="auto"]').click(); hef.value='12'; fire(hef,'input'); await sleep(30);
 ok(+w.AppConsole.state.last.list[0].res.inputs.hef===12,'auto mode recomputes on input');
 // auto design command
 $('cmdAuto').click(); await sleep(400); console.log('   log0:',$('cmdLog').textContent.slice(0,200));
 ok(/ออกแบบอัตโนมัติ/.test($('cmdLog').textContent),'auto design command logged');
 // theme toggle
 $('cmdTheme').click(); ok(!d.body.classList.contains('theme-sci'),'theme toggle → classic'); $('cmdTheme').click(); ok(d.body.classList.contains('theme-sci'),'theme toggle → sci');
 // support tab
 w.showAppTab('support'); await sleep(400);
 k=d.querySelectorAll('#cmdKpis .kpi'); console.log('   SP KPIs:',[...k].map(x=>x.querySelector('.k-l').textContent+'='+x.querySelector('.k-v').textContent).join(' | '));
 ok(k.length>=7,'support KPI cards '+k.length);
 ok($('wzNav').parentElement.id==='supportApp','step nav moved to support tab');
 d.querySelector('#cmdView [data-v="step"]').click();
 const svis=s=>C.cardsOf('support')[s].filter(c=>!c.classList.contains('wz-hide')&&!c.closest('.wz-hide')).length;
 ok(svis(1)>=2&&svis(2)===0&&svis(3)===0,'support step 1 ('+svis(1)+' cards)');
 const pk=[...k].find(x=>x.dataset.go==='sp-d-defl'); pk.click(); ok(!$('spResCard').classList.contains('wz-hide')&&w.SupportLayout.view==='calc'&&[...d.querySelectorAll('#spDetail details')].some(x=>x.open&&/^ค\./.test(x.querySelector('summary').textContent.trim())),'support KPI opens deflection detail');
 d.querySelector('#cmdMode [data-m="manual"]').click();
 const L1=d.querySelector('#supportApp input[type=number]'); const v0=$('spVerdict').textContent; L1.value=String(+L1.value*3); fire(L1,'input'); await sleep(300);
 ok($('spVerdict').textContent===v0,'support manual: held'); $('cmdRun').click(); await sleep(300);
 ok($('spVerdict').textContent!==v0||/คำนวณ Support/.test($('cmdLog').textContent),'support run recomputes');
 d.querySelector('#cmdMode [data-m="auto"]').click(); d.querySelector('#cmdView [data-v="free"]').click();
 // ---- Help / คู่มือ ----
 ok(!!d.querySelector('.app-tab[data-tab="help"]')&&!!$('helpTpl'),'help tab button + manual template');
 const dupIds=()=>{ const ids=[...d.querySelectorAll('[id]')].map(e=>e.id); return [...new Set(ids.filter((x,i)=>ids.indexOf(x)!==i))]; }; const dup0=dupIds();
 ok(!dup0.some(x=>/^(arrowhead|dimArrow|softShadow)$/.test(x))||!$('dualPlan'),'dual plan view has its own marker ids ('+dup0.join(',')+')');
 w.showAppTab('help'); await sleep(50);
 ok($('helpApp').style.display===''&&$('anchorApp').style.display==='none'&&$('supportApp').style.display==='none','help tab shows only manual');
 const hb=$('hpBody'); ok(!!hb&&hb.querySelectorAll('.hp-sec').length>=13,'manual sections: '+(hb?hb.querySelectorAll('.hp-sec').length:0));
 ok(!/\{\{(FIG|EX):/.test(hb.innerHTML)&&!hb.querySelector('.hp-miss'),'all figure/value placeholders filled');
ok(hb.querySelector('#hp-a1 table.hp-mini').querySelectorAll('tr').length>=4,'ETABS load-case table filled inside table');
 ok(hb.querySelectorAll('.hp-fig svg, .hp-fig img, .hp-fig .hp-shot').length>=20,'figures rendered: '+hb.querySelectorAll('.hp-fig svg, .hp-fig img, .hp-fig .hp-shot').length);
 const ver=(d.querySelector('.ver-badge')||{}).textContent.replace(/^v/,''); ok(!!hb.querySelector('.hp-ver[data-ver="'+ver+'"]'),'changelog has v'+ver);
 const dup1=dupIds().filter(x=>!dup0.includes(x)); ok(!dup1.length,'manual adds no duplicate ids '+dup1.slice(0,5).join(','));
 ok($('hpTocList').querySelectorAll('a').length===hb.querySelectorAll('.hp-sec').length,'TOC lists every section');
 $('hpSearch').value='ETABS'; fire($('hpSearch'),'input'); const hvis=[...hb.querySelectorAll('.hp-sec')].filter(x=>x.style.display!=='none').length; ok(hvis>=2&&hvis<13,'search filters sections ('+hvis+')');
 $('hpSearch').value=''; fire($('hpSearch'),'input');
 ok(/1\.0|0\.9/.test(hb.querySelector('#hp-ex1').textContent)&&/DCR/.test(hb.querySelector('#hp-ex1').textContent),'example 1 shows real DCR');
 $('cmdHelp')&&w.showAppTab('anchor'); await sleep(50); ok($('anchorApp').style.display===''&&$('helpApp').style.display==='none'&&!d.body.classList.contains('in-help'),'back to anchor hides manual');
 $('cmdHelp').click(); await sleep(30); ok($('helpApp').style.display==='','📖 command opens manual'); w.showAppTab('anchor');
 console.log('errors:',errors.length?errors.slice(0,5).join('\n'):'none');
 console.log(fails?'FAILURES '+fails:'ALL PASS'); process.exit(fails?1:0);
})();
