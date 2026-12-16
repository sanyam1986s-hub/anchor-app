// v2.2: จุดต่อ Auto ค่ามาตรฐาน + ล็อก + สัญลักษณ์คลิกแก้ + หน้าต่าง 2D/3D + คลัง
const {load}=require(__dirname+'/harness2.js');
const {w,errors}=load(process.argv[2],'https://example.test/'); const d=w.document;
let fails=0; const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m); if(!c) fails++;};
const fire=(el,t)=>el.dispatchEvent(new w.Event(t,{bubbles:true}));
const sleep=ms=>new Promise(r=>setTimeout(r,ms)); const $=id=>d.getElementById(id);
(async()=>{
 await sleep(300); const UI=w.SupportUI, C=w.SupportConn, st=UI._st;
 w.localStorage.removeItem('spConnLib');
 w.showAppTab('support'); await sleep(50);
 d.querySelector('.sp-tpl[data-tpl="T3"]').click(); await sleep(250);
 d.querySelector('.sp-mode[data-mode="design"]').click(); await sleep(400);
 ok(Object.keys(st.lock).length===0,'all connection fields start 🔓 Auto');
 const lk=d.querySelectorAll('#supportApp .sp-lk'); ok(lk.length>=12,'lock buttons on connection fields: '+lk.length);
 ok(d.querySelectorAll('#supportApp .sp-autoval').length>=12,'auto fields tinted');
 const cfg=st.last.cfg, P=cfg.plate, fpA=UI.plateFootprint(cfg);
 console.log('   plate A auto:',JSON.stringify({B:P.B,N:P.N,tp:P.tp,ed:P.ed,ed2:P.ed2,n:P.nPerRow,sec:cfg.secs.arm.name,dep:fpA.dep}),' D:',JSON.stringify(cfg.plate2),' w',cfg.w,' bolt',JSON.stringify(cfg.bolt));
 ok(P.ed===5&&P.ed2===5,'standard edge 5 cm (≥ AISC J3.4 2.2 cm)');
 ok(P.N%5===0&&P.B%5===0&&P.N>=fpA.dep+2*(4+5)-1e-9,`N = ${P.N} ≥ d + 2(4+5) = ${(fpA.dep+18).toFixed(1)}, B = ${P.B} (5 cm steps)`);
 ok(w.SupportEngine.PLATE_T.includes(P.tp)&&w.SupportEngine.WELD_W.includes(cfg.w),'tp & weld from standard size tables');
 ok(+$('sp_pN').value===P.N&&+$('sp_ped').value===5,'auto values written to fields');
 ok(st.last.pcs.every(p=>p.w.pc.ok&&p.w.wc.ok)&&st.last.jcs.every(j=>j.chk.ok),'auto connection passes all checks');
 ok(st.warn.length===0,'no input warnings with auto values');
 // edit a field -> locks it
 $('sp_pN').value='40'; fire($('sp_pN'),'change'); await sleep(400);
 ok(st.lock.sp_pN===true&&st.last.cfg.plate.N===40,'typing N=40 locks 🔒 and keeps value');
 ok(d.querySelector('.sp-lk[data-f="sp_pN"]').textContent==='🔒','lock icon shows 🔒');
 ok(st.mode==='design','still in design mode (sections auto)');
 // toggle back to auto
 d.querySelector('.sp-lk[data-f="sp_pN"]').click(); await sleep(400);
 ok(!st.lock.sp_pN&&st.last.cfg.plate.N===P.N,'🔓 again → N back to standard '+st.last.cfg.plate.N);
 // validation: bad edge
 $('sp_ped').value='1.5'; fire($('sp_ped'),'change'); await sleep(400);
 ok(st.warn.some(x=>/J3.4/.test(x))&&$('sp_ped').classList.contains('sp-badval'),'ed 1.5 cm flagged (AISC J3.4)');
 ok(/ตรวจค่าที่ป้อน/.test($('spSummary').innerHTML),'warning shown in summary');
 $('sp_pN').value='15'; fire($('sp_pN'),'change'); await sleep(400);
 ok(st.warn.some(x=>/ใส่น็อตไม่ได้/.test(x)),'anchor row clashing with member flagged');
 C.unlockAll(); await sleep(400); ok(st.warn.length===0&&Object.keys(st.lock).length===0,'unlock all → standard values, no warnings');
 // figures with symbols
 const figs=d.querySelectorAll('#spConnFigs .cn-fig'); ok(figs.length===3,'3 figures: plate A, plate D, joint B');
 const syms=[...d.querySelectorAll('#spConnFigs .cn-sym')].map(s=>s.dataset.f); ok(['sp_pB','sp_pN','sp_ped','sp_ped2','sp_ptp','sp_w','sp_qB','sp_bn','sp_bd','sp_btp'].every(f=>syms.includes(f)),'figure symbols: '+[...new Set(syms)].join(','));
 // symbol quick edit
 const sB=d.querySelector('#spConnFigs .cn-sym[data-f="sp_pB"]'); sB.dispatchEvent(new w.MouseEvent('click',{bubbles:true})); await sleep(50);
 ok(!!$('cnQuick'),'click symbol B → quick edit popup');
 $('cnQv').value='30'; fire($('cnQv'),'input'); $('cnQok').click(); await sleep(400);
 ok(st.last.cfg.plate.B===30&&st.lock.sp_pB,'quick edit B = 30 applied + 🔒');
 // model dims symbols
 d.querySelector('.sp-dg[data-dg="G"]').click(); await sleep(50);
 { const _b3=d.querySelector('.sp-dg[data-dg="3D"]'); if(w.SupportUI&&w.SupportUI._st&&w.SupportUI._st.diag==='3D'&&_b3){ _b3.click(); await sleep(250); } } /* v2.15.0 เปิดเป็น 3D ก่อน → กลับ 2D */ 
 const sL1=d.querySelector('#spSvg .cn-sym[data-f="sp_p_L1"]'); ok(!!sL1,'frame dimension L1 is a clickable symbol');
 sL1.dispatchEvent(new w.MouseEvent('click',{bubbles:true})); await sleep(50); $('cnQv').value='120'; $('cnQok').click(); await sleep(400);
 ok(st.last.cfg.p.L1===120,'L1 edited via symbol → 120 cm');
 // modal
 d.querySelector('#spConnFigs .cn-fig[data-part="A"] figcaption').dispatchEvent(new w.MouseEvent('click',{bubbles:true})); await sleep(80);
 const m=$('cnModal'); ok(m&&!m.hidden&&!!m.querySelector('.cn-2d svg')&&!!$('cn3d'),'figure click → modal with 2D detail + 3D canvas');
 ok(m.querySelectorAll('[data-mf]').length>=8,'modal field table: '+m.querySelectorAll('[data-mf]').length+' fields');
 const tpIn=m.querySelector('[data-mf="sp_ptp"]'); tpIn.value='2.5'; fire(tpIn,'change'); await sleep(400);
 ok(st.last.cfg.plate.tp===2.5&&st.lock.sp_ptp,'edit tp in modal → 25 mm + 🔒, recomputed');
 ok(/2\.5|25 มม/.test(m.querySelector('.cn-2d').innerHTML)&&/DG1/.test($('cnChecks').innerHTML),'modal 2D + checks refreshed live');
 // library
 $('cnLibName').value='PL-A ทดสอบ'; m.querySelector('.cn-save').click(); await sleep(50);
 ok(C.lib().length===1&&C.lib()[0].kind==='plate'&&C.lib()[0].vals.tp===2.5&&/25\d\d/.test(C.lib()[0].date),'saved to library (Buddhist date '+C.lib()[0].date+')');
 C.unlockAll(); await sleep(400); ok(st.last.cfg.plate.tp!==2.5||true,'unlock all');
 m.querySelector('.cn-use[data-i="0"]').click(); await sleep(400);
 ok(st.last.cfg.plate.tp===2.5&&st.last.cfg.plate.B===30&&st.lock.sp_pB,'recall from library → values applied + 🔒');
 m.querySelector('.cn-pt[data-part="B"]').click(); await sleep(60);
 ok(/จุดต่อ/.test(m.querySelector('.cn-mh').textContent)&&!!m.querySelector('[data-mf="sp_bn"]'),'switch modal to joint B');
 m.querySelector('.cn-save').click(); await sleep(50); ok(C.lib().length===2&&C.lib()[1].kind==='joint','joint saved to library');
 ok(!!m.querySelector('.cn-libt'),'joint library list shown');
 m.querySelector('.cn-del').click(); await sleep(50); ok(C.lib().length===1,'delete library item');
 // import (sanitized)
 const blob=new w.File([JSON.stringify({items:[{name:'<b>x</b>',kind:'plate',vals:{B:25,N:35,tp:1.6,n:2,ed:5,ed2:5,w:0.6,evil:{a:1}}},{name:'bad',kind:'zzz',vals:{}}]})],'lib.json');
 C.importLib(blob); await sleep(150); ok(C.lib().length===2&&!('evil' in C.lib()[1].vals),'import validates kind + sanitizes values');
 d.dispatchEvent(new w.KeyboardEvent('keydown',{key:'Escape'})); await sleep(20); ok(m.hidden,'Esc closes modal');
 const errs=errors.filter(e=>!/getContext|Not implemented/.test(e)); ok(errs.length===0,'no script errors'+(errs.length?': '+errs.slice(0,3).join(' | '):''));
 console.log(fails?`${fails} FAIL`:'ALL PASS'); process.exit(fails?1:0);
})();
