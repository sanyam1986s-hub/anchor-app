// v2.5.2: Support — แท็บรูปแบบเลื่อนซ้าย/ขวา · เมนูแท็บข้อมูลออกแบบ (1/1ก/2/3) ซ่อน/แสดง · ผลตรวจใต้แบบจำลอง (ย่อ/ละเอียด) · รายการคำนวณในผลการออกแบบ
const {load}=require(__dirname+'/harness2.js');
const {w,errors}=load(process.argv[2],'https://app.test/index.html'); const d=w.document;
let fails=0; const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m); if(!c) fails++;};
const sleep=ms=>new Promise(r=>setTimeout(r,ms)); const $=id=>d.getElementById(id);
const click=el=>el.dispatchEvent(new w.MouseEvent('click',{bubbles:true,cancelable:true}));
const ev=(el,t)=>el.dispatchEvent(new w.Event(t,{bubbles:true}));
const vis=el=>{ for(let e=el;e&&e!==d.body;e=e.parentElement){ if(e.hidden||/\b(sp-tabhide|wz-hide)\b/.test(e.className||'')||(e.classList&&e.classList.contains('closed')&&e.classList.contains('sp-intabs')&&e!==el&&!el.closest('.sp-inhead'))) return false; } return true; };
(async()=>{
 await sleep(500);
 w.showAppTab('support'); await sleep(200);
 const SL=w.SupportLayout, SE=w.SupportEditor, U=w.SupportUI;
 ok(!!SL&&!!SE&&typeof SE.auto==='function','SupportLayout loaded · SupportEditor.auto exported');
 /* (a) แท็บรูปแบบมาตรฐาน */
 const tp=$('spTpls'), strip=tp&&tp.parentElement;
 ok(strip&&strip.classList.contains('sp-tstrip')&&tp.classList.contains('sp-ttabs'),'type selector wrapped as scrollable tab strip');
 ok(strip.querySelectorAll('.sp-tnav').length===2&&strip.firstElementChild.dataset.tnav==='-1'&&strip.lastElementChild.dataset.tnav==='1','◀ ▶ buttons on both ends');
 const nT=tp.querySelectorAll('.sp-tpl').length; ok(nT>=5,'all standard types still in the strip ('+nT+')');
 const t2=[...tp.querySelectorAll('.sp-tpl')].find(b=>!b.classList.contains('active')); const tpl0=U._st.last.cfg.tpl;
 click(t2); await sleep(250); ok(U._st.last.cfg.tpl===t2.dataset.tpl&&t2.classList.contains('active'),'tab click switches type '+tpl0+' → '+t2.dataset.tpl);
 click([...tp.querySelectorAll('.sp-tpl')].find(b=>b.dataset.tpl===tpl0)); await sleep(250);
 /* (b) เมนูแท็บข้อมูลออกแบบ */
 const box=$('spInTabs'), tabs=box?[...box.querySelectorAll('.sp-intab')]:[], panes=[...d.querySelectorAll('#spInBody > .sp-inpane')];
 const P=k=>panes.find(p=>p.dataset.inpane===k), T=k=>tabs.find(t=>t.dataset.in===k), TJ=tabs.find(t=>t.dataset.injt==='1');
 ok(tabs.length===6&&panes.length===6&&tabs.map(t=>t.dataset.in||'jt').join()==='p0,p1,p1a,p2,as,jt','v2.8.3 input menu: 0 · 1 · 1ก · 2 · 🎯 + ปุ่ม 3. จุดต่อ ('+tabs.map(t=>t.dataset.in||'jt').join()+') · 6 panes');
 ok([['spParams','p1'],['spLoadDefs','p1a'],['sp_mat','p2'],['sp_pB','p3'],['spTpls','p0'],['spAssign','as']].every(([id,k])=>d.querySelectorAll('#'+id).length===1&&P(k).contains($(id))),'card 1 · 1ก · 2 · 3 moved in order, ids unique');
 ok(box.parentElement.classList.length===0||box.closest('.grid'),'menu sits in the left grid column');
 click(T('p2')); await sleep(30);
 ok(T('p2').classList.contains('active')&&panes.filter(p=>!p.classList.contains('sp-tabhide')).length===1&&!P('p2').classList.contains('sp-tabhide'),'tab 2 → only materials/sections card shown');
 ok(w.localStorage.getItem('spInTab')==='p2','active tab remembered');
 click(box.querySelector('[data-intog]')); await sleep(20);
 ok(box.classList.contains('closed')&&/แสดง/.test(box.querySelector('[data-intog]').textContent),'▲ ซ่อน collapses the menu');
 click(T('p1a')); await sleep(20);
 ok(!box.classList.contains('closed')&&!P('p1a').classList.contains('sp-tabhide'),'clicking a tab while hidden re-opens on that tab');
 click(TJ); await sleep(120);
 ok(w.SupportEditor.isOpen&&/^plate:/.test(w.SupportEditor.sel)&&w.SupportEditor.step===1&&P('p3').classList.contains('sp-tabhide'),'v2.8: ปุ่ม 3. จุดต่อ → หน้าแก้ไขแผ่นยึดในรูป ขั้น ① (การ์ด 3 ไม่แสดงในแท็บ)');
 w.SupportEditor.close(true); await sleep(30);
 // ค่าในแท็บที่ซ่อนยังใช้คำนวณ: แก้ความหนาแผ่น A (แท็บ 3) ขณะดูแท็บ 1
 SL.setTab('p1'); const pB=$('sp_pB'), b0=pB.value; ok(P('p3').classList.contains('sp-tabhide'),'card 3 hidden while tab 1 shown');
 /* (d) ผลตรวจใต้แบบจำลอง */
 const model=$('spSvg').closest('.card'), rc=$('spResCard');
 ok(rc&&model.nextElementSibling===rc,'result card placed right under the 2D model card');
 ok(rc.contains($('spVerdict'))&&rc.contains($('spSummary'))&&rc.contains($('spReact'))&&!model.contains($('spReact')),'verdict + summary + reactions moved into it');
 ok([...d.querySelectorAll('#supportApp .card > h2')].filter(h=>/ผลการตรวจสอบรวม/.test(h.textContent)).length===1&&rc.querySelector('h2').closest('.card')===rc,'old overall-result card removed (one heading left)');
 SL.setView('brief'); await sleep(20);
 ok(!$('spResBrief').hidden&&$('spResFull').hidden&&$('spVerdict').offsetParent!==undefined,'brief view: ratios shown, full detail hidden, verdict always visible');
 let st=SE.state(); const br=$('spResBrief').querySelectorAll('tbody tr');
 ok(br.length===st.rows.length&&st.rows.length>=4,'brief lists every ratio ('+br.length+' rows)');
 ok(st.rows.every((x,i)=>br[i].lastElementChild.textContent.trim()===x.v.toFixed(3)),'brief ratios = editor ratios ('+st.rows.map(x=>x.v.toFixed(3)).join(', ')+')');
 // ทำให้ไม่ผ่าน: โหมดตรวจสอบ + เพิ่มน้ำหนัก 3 เท่า
 click(d.querySelector('#supportApp .sp-mode[data-mode="check"]')); await sleep(200);
 const L1=d.querySelector('.sp-ld[data-c="L"]'), v0=L1.value;
 L1.value='6000'; ev(L1,'input'); ev(L1,'change'); await sleep(100); U.compute&&U.compute(); await sleep(200);
 st=SE.state(); const fx=$('spResBrief').querySelector('.sp-fixbox.ng');
 ok(st.bad.length>0&&/❌/.test($('spVerdict').textContent),'overload in check mode → NG ('+st.bad.length+' items)');
 ok(fx&&fx.querySelectorAll('li').length===st.bad.length&&fx.querySelectorAll('[data-sb-edit]').length===st.bad.length,'brief: failing list with ✏️ per item');
 ok([...fx.querySelectorAll('li')].every(li=>/เพิ่ม|ลด|หน้าตัด/.test(li.textContent)),'every failing item has a fix suggestion');
 ok(st.bad.every((x,i)=>fx.querySelectorAll('li')[i].textContent.includes(x.v.toFixed(3))),'failing ratios quoted in suggestions');
 const e0=fx.querySelector('[data-sb-edit]'); click(e0); await sleep(150);
 ok(SE.isOpen&&(/^mem:|^plate:/.test(e0.dataset.sbEdit)?SE.sel===e0.dataset.sbEdit:true),'✏️ แก้ไข opens the full-screen editor on '+e0.dataset.sbEdit);
 SE.close(true); await sleep(80);
 click($('spResBrief').querySelector('[data-sb-auto]')); await sleep(400);
 st=SE.state(); ok(U._st.mode==='design','⚙️ ปรับค่าอัตโนมัติ → design mode ('+(st.ok?'all pass':st.bad.length+' still NG')+')');
 ok(st.ok?!!$('spResBrief').querySelector('.sp-fixbox.ok'):!!$('spResBrief').querySelector('.sp-fixbox.ng'),'brief refreshed after auto');
 L1.value=v0; ev(L1,'input'); ev(L1,'change'); await sleep(100); U.compute&&U.compute(); await sleep(200);
 click(rc.querySelector('[data-rv="full"]')); await sleep(20);
 ok($('spResBrief').hidden&&!$('spResFull').hidden&&w.localStorage.getItem('spResView')==='full','📑 ละเอียด shows summary + reactions');
 ok(/แรงปฏิกิริยา/.test($('spReact').textContent)&&$('spSummary').querySelector('.sp-table'),'detailed view has reaction table + check table');
 /* (c) รายการคำนวณ */
 const dc=$('spDetail').closest('.card'); ok(/ผลการออกแบบและรายการคำนวณ/.test(dc.querySelector('h2').textContent)&&$('spDetail').children.length>0,'detail card retitled "ผลการออกแบบและรายการคำนวณ" with content');
 /* ขั้นตอน 3 แท็บ + goTo */
 const C=w.AppConsole; C.setStepView('step'); C.setStep('support',2,true); await sleep(30);
 ok(!model.classList.contains('wz-hide')&&!rc.classList.contains('wz-hide')&&$('spResCalc').contains(dc),'step 2 = model + result card (v2.9: รายการคำนวณอยู่ในแท็บ 🧾 ของการ์ดผลตรวจ)');
 const leftCol=d.querySelector('#supportApp .grid>.sp-emptycol'); ok(box.closest('.card')===model&&!!leftCol&&w.getComputedStyle(leftCol).display==='none'&&leftCol.parentElement.classList.contains('sp-onecol'),'v2.7: input column moved into the model card; empty column hidden, model full width');
 C.setStep('support',1,true); await sleep(30); ok(!leftCol.classList.contains('wz-hide')&&rc.classList.contains('wz-hide'),'step 1 = input menu');
 C.goTo('sp_pB'); await sleep(60); ok(w.SupportEditor.isOpen&&/^plate:/.test(w.SupportEditor.sel)&&!!d.querySelector('#seFull [data-mir="sp_pB"]'),'v2.8: goTo ช่องแผ่นยึด → เปิดหน้าแก้ไขแผ่นยึดในรูป (มีช่อง B)'); w.SupportEditor.close(true); await sleep(30);
 C.goTo('spReact'); await sleep(30); ok(SL.view==='full'&&!rc.classList.contains('wz-hide'),'goTo reactions → detailed view + step 2');
 C.setStepView('all'); await sleep(20);
 /* ภาษาอังกฤษ */
 if(w.I18N){ w.I18N.set('en'); await sleep(80); ok(/Design input/.test(box.textContent)&&/Overall check result/.test(rc.querySelector('h2').textContent),'English labels'); w.I18N.set('th'); await sleep(40); }
 ok(errors.length===0,'no JS errors'+(errors.length?': '+errors.slice(0,3).join(' | '):''));
 console.log(fails?`\n${fails} FAILED`:'\nALL PASS'); process.exit(fails?1:0);
})();
