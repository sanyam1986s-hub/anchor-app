// v2.4.1: รายงานผลตรวจ Anchor แบบย่อ/เต็ม · ย่อกลับอัตโนมัติ · KPI นับข้อไม่ผ่านถูกต้อง · พิมพ์แสดงเต็ม
const {load}=require(__dirname+'/harness2.js');
const {w,errors}=load(process.argv[2],'https://app.test/index.html'); const d=w.document;
let fails=0; const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m); if(!c) fails++;};
const sleep=ms=>new Promise(r=>setTimeout(r,ms)); const $=id=>d.getElementById(id);
const fire=(el,t)=>el.dispatchEvent(new w.Event(t,{bubbles:true}));
const set=(id,v)=>{ const e=$(id); e.value=v; fire(e,'input'); fire(e,'change'); };
(async()=>{
 await sleep(400); w.showAppTab('anchor'); await sleep(60); // v2.8: หน้าแรก = Support
 const box=$('lyCheck'), AL=w.AnchorLayout;
 set('ly_dL',3); await sleep(40); w.update(); await sleep(60);
 const tot=+box.dataset.total, nf=+box.dataset.fail, np=+box.dataset.pass;
 ok(tot>0&&nf>0&&nf+np===tot,'counts on box: total '+tot+' = fail '+nf+' + pass '+np);
 const btn=()=>box.querySelector('.ly-rep');
 ok(box.classList.contains('rep-short')&&!AL.reportFull(),'default = short report');
 ok(btn()&&btn().textContent.includes('ดูรายงานเต็ม ('+tot+' ข้อ)'),'button: '+(btn()&&btn().textContent));
 const rows=()=>[...box.querySelectorAll('.ly-row')];
 ok(rows().length===nf&&rows().every(r=>r.classList.contains('bad')),'short: only failed rows shown ('+rows().length+')');
 ok(!!box.querySelector('.ly-okline')&&box.querySelector('.ly-okline').textContent.includes('ผ่าน '+np+' ข้อ'),'short: passed items folded into one line: '+(box.querySelector('.ly-okline')||{}).textContent);
 ok(box.querySelectorAll('.ly-apply').length>0,'short: fix buttons still shown');
 btn().click(); await sleep(30);
 ok(box.classList.contains('rep-full')&&rows().length===tot&&!box.querySelector('.ly-okline'),'click → full report, all '+tot+' rows');
 ok(btn().classList.contains('on')&&btn().textContent.includes('ย่อรายงาน'),'full: button becomes "🔼 ย่อรายงาน"');
 btn().click(); await sleep(30);
 ok(box.classList.contains('rep-short')&&rows().length===nf,'click again → short');
 // fix applied → auto-collapse
 btn().click(); await sleep(30);
 const ap=box.querySelector('.ly-apply'); ap.click(); await sleep(80);
 ok(!AL.reportFull()&&box.classList.contains('rep-short'),'apply fix → collapses automatically; now fail='+box.dataset.fail);
 // auto design → collapse + message
 btn().click(); await sleep(30); ok(AL.reportFull(),'opened full again');
 if($('lyUnlock')) $('lyUnlock').click();
 const r=AL.autoDesign({}); await sleep(80);
 ok(!AL.reportFull()&&box.classList.contains('rep-short'),'auto design → collapses automatically');
 ok(!!box.querySelector('.ly-msg')&&/ผลปรับอัตโนมัติ|ไม่พบชุดค่า/.test(box.textContent),'auto design message kept in short view');
 if(r&&!r.fail){ ok(+box.dataset.fail===0&&/✅ ผ่านทุกข้อ/.test(box.textContent)&&rows().length===0,'all pass: short shows header + pass line only'); }
 // KPI count = real failed count
 set('ly_dL',3); await sleep(40); w.update(); await sleep(80);
 const k=d.querySelector('#cmdKpis [data-go="lyCheck"] .k-v');
 if(k) ok(k.textContent.includes(box.dataset.fail+' ข้อ')&&+box.dataset.fail>0,'KPI "ตรวจระยะ/ผัง" = '+k.textContent+' (box fail '+box.dataset.fail+')');
 else ok(true,'KPI not shown in this layout (skip)');
 // print shows full then restores
 w.dispatchEvent(new w.Event('beforeprint')); await sleep(20);
 ok(AL.reportFull()&&rows().length===+box.dataset.total,'beforeprint → full report for printing');
 w.dispatchEvent(new w.Event('afterprint')); await sleep(20);
 ok(!AL.reportFull()&&rows().length===+box.dataset.fail,'afterprint → back to short');
 // language
 if(w.I18N){ w.I18N.set('en'); await sleep(120); ok(/Full report/.test(btn().textContent),'EN mode: button = '+btn().textContent); w.I18N.set('th'); await sleep(80); ok(/ดูรายงานเต็ม/.test(btn().textContent),'TH restored'); }
 ok(errors.length===0,'no errors'+(errors.length?': '+errors.slice(0,3).join(' | '):''));
 console.log(fails?`${fails} FAILED`:'ALL PASS'); process.exit(fails?1:0);
})();
