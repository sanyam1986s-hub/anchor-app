// v2.4: การ์ด 2D/3D เลือกโหมด · ทิศแรง/ระยะขอบ/แกน ตรงกัน 2D↔3D · แนวเอวเหล็ก · hover ชมพู · สลับภาษา TH/EN
const {load}=require(__dirname+'/harness2.js');
const fs=require('fs');
const {w,errors,ops}=load(process.argv[2],'https://app.test/index.html'); const d=w.document;
let fails=0; const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m); if(!c) fails++;};
const sleep=ms=>new Promise(r=>setTimeout(r,ms)); const $=id=>d.getElementById(id);
const fire=(el,t)=>el.dispatchEvent(new w.Event(t,{bubbles:true}));
(async()=>{
 await sleep(400);
 /* ---------- 1. mode selector ---------- */
 const btns=[...d.querySelectorAll('#dualCard .dual-mode')];
 ok(btns.length===6&&btns.every(b=>b.classList.contains('viewbtn')),'dual card has 6 mode buttons (2D · section X · section Y · 3D · 2D+3D · hide) (viewbar style like Support): '+btns.map(b=>b.textContent).join(' | '));
 ok(d.querySelector('#dualCard .dual-mode.active').dataset.dm==='3d','default mode = 3D (v2.15.0 เปิดเป็น 3D ก่อน)');
 const click=m=>d.querySelector(`#dualCard .dual-mode[data-dm="${m}"]`).click();
 click('2d'); await sleep(60);
 ok(!$('dualP2').hidden&&$('dualP3').hidden&&$('dualGrid').classList.contains('one'),'mode 2D → plan only, one column');
 click('3d'); await sleep(60);
 ok($('dualP2').hidden&&!$('dualP3').hidden&&$('dualGrid').classList.contains('one'),'mode 3D → 3D only, one column');
 click('off'); await sleep(60); ok($('dualGrid').style.display==='none','mode off hides the card body');
 click('both'); await sleep(60); ok(!$('dualP2').hidden&&!$('dualP3').hidden&&!$('dualGrid').classList.contains('one'),'mode 2D+3D → both');
 ok(w.localStorage.getItem('anchorDualMode')==='both','mode remembered');
 ok(!!d.querySelector('#dualCard [data-dv="plan"]')&&!!d.querySelector('#dualCard [data-mount="wall"]')&&!!d.querySelector('#dualCard [data-mount="floor"]'),'3D bar: match-2D view + concrete face vertical/horizontal');
 /* ---------- 2. send T3 point A (wall) → scene vs 2D ---------- */
 w.showAppTab('support'); await sleep(80);
 d.querySelector('.sp-tpl[data-tpl="T3"]').click(); await sleep(150);
 d.querySelector('.sp-mode[data-mode="design"]').click(); await sleep(300);
 w.SupportUI.sendToAnchor(0); await sleep(300);
 if(w.setView) w.setView('plan'); w.update(); await sleep(80);
 const res=w.calculateAll().list[w.calculateAll().governIdx].res;
 const sc=w.AnchorExt.scene3D(res);
 ok(sc.mount==='wall'&&w.ANCHOR3D_MOUNT==='wall','support wall plate → concrete face vertical (mount wall)');
 ok(['ca1L','ca1R','ca2T','ca2B'].every(k=>Math.abs(sc.edges[k]-res.geom[k])<1e-9),'3D edges = 2D edges: '+['ca1L','ca1R','ca2T','ca2B'].map(k=>k+'='+(+sc.edges[k]).toFixed(1)).join(' '));
 const bcx=res.geom.bolts.reduce((s,b)=>s+b.x,0)/res.geom.bolts.length, bcy=res.geom.bolts.reduce((s,b)=>s+b.y,0)/res.geom.bolts.length;
 ok(Math.abs(sc.forces.cx-bcx)<1e-9&&Math.abs(sc.forces.cy-bcy)<1e-9,'3D force origin = 2D bolt-group centroid ('+bcx.toFixed(2)+', '+bcy.toFixed(2)+')');
 ok(sc.forces.dir===res.inputs.shearDir&&sc.forces.V===res.inputs.Vua&&sc.forces.N===res.inputs.Nua,'3D V direction/values = 2D ('+sc.forces.dir+', V '+Math.round(sc.forces.V)+', N '+Math.round(sc.forces.N)+')');
 // projection: plan view of 3D maps world X→screen right, Y→screen up, N(+z)→toward viewer
 const cv=d.createElement('canvas'); d.body.appendChild(cv); const V=w.Anchor3D.create(cv); V.setScene(JSON.parse(JSON.stringify(sc))); V.setView('plan');
 const o=V.project([0,0,0]), px=V.project([10,0,0]), py=V.project([0,10,0]), pz=V.project([0,0,10]);
 ok(px[0]>o[0]+1&&Math.abs(px[1]-o[1])<0.5,'3D plan view: +X → screen right (same as 2D)');
 ok(py[1]<o[1]-1&&Math.abs(py[0]-o[0])<0.5,'3D plan view: +Y → screen up (same as 2D)');
 ok(Math.hypot(pz[0]-o[0],pz[1]-o[1])<0.5,'3D plan view: N (+Z) points at viewer → drawn ⊙ like 2D');
 ok(ops.texts.some(t=>/Nua = .*⊙/.test(t)),'3D shows "Nua … ⊙" symbol in plan view');
 ok(['ca1L=','ca1R=','ca2T=','ca2B='].every(k=>ops.texts.some(t=>t.startsWith(k))),'3D draws ca1L / ca1R / ca2T / ca2B dimension labels');
 // 2D: same down arrow → screen; V arrow vector in 3D plan view has same sign as 2D
 const DV={down:[0,1],up:[0,-1],left:[-1,0],right:[1,0]}[sc.forces.dir]; const a0=V.project([bcx,bcy,1]), a1=V.project([bcx+({right:1,left:-1}[sc.forces.dir]||0)*10,bcy+({up:1,down:-1}[sc.forces.dir]||0)*10,1]);
 ok(Math.sign(Math.round(a1[0]-a0[0]))===Math.sign(DV[0])&&Math.sign(Math.round(a1[1]-a0[1]))===Math.sign(DV[1]),'V arrow points the same way on screen in 2D and 3D ('+sc.forces.dir+')');
 // floor mount: plan view = top view, axes still X right / Y up
 w.AnchorExt.setMount('floor'); await sleep(60); const sc2=w.AnchorExt.scene3D(res); V.setScene(JSON.parse(JSON.stringify(sc2))); V.setView('plan');
 const q=V.project([0,0,0]), qx=V.project([10,0,0]), qy=V.project([0,10,0]);
 ok(sc2.mount==='floor'&&qx[0]>q[0]+1&&qy[1]<q[1]-1,'floor mount: plan view (top) keeps X right / Y up');
 w.AnchorExt.setMount('wall'); await sleep(40);
 /* ---------- 3. steel member axis ---------- */
 const m=w.ANCHOR3D_MEMBER; ok(!!m,'member sent from Support: '+(m&&w.Anchor3D.memberLabel(m)));
 const fpY=w.Anchor3D.memberFootprint(Object.assign({},m,{axis:'y'})), fpX=w.Anchor3D.memberFootprint(Object.assign({},m,{axis:'x'}));
 const span=(fp,i)=>{ const v=fp.rects.flat().map(p=>p[i]); return Math.max(...v)-Math.min(...v); };
 ok(Math.abs(span(fpY,1)-m.d)<1e-9&&Math.abs(span(fpY,0)-m.bf)<1e-9,'axis y → depth d along Y, flange bf along X');
 ok(Math.abs(span(fpX,0)-m.d)<1e-9&&Math.abs(span(fpX,1)-m.bf)<1e-9,'axis x → depth d along X (fix: v2.3 drew both the same)');
 const st=$('diagram').querySelector('.plan-steel'); ok(!!st&&st.querySelectorAll('polygon').length===fpY.rects.length,'2D plan draws plate + member section ('+(st?st.querySelectorAll('polygon').length:0)+' parts)');
 ok(!!$('dualPlan').querySelector('.plan-steel'),'dual card plan shows plate + member too');
 const wl=st&&st.querySelector('line'); ok(!!wl&&(m.axis==='y'?Math.abs(+wl.getAttribute('x1')-+wl.getAttribute('x2'))<0.01:Math.abs(+wl.getAttribute('y1')-+wl.getAttribute('y2'))<0.01),'2D web line runs along axis '+(m&&m.axis.toUpperCase())+' (same as 3D)');
 /* ---------- 4. hover pink + bigger ---------- */
 const css=[...d.querySelectorAll('style')].map(s=>s.textContent).join('\n');
 ok(/button:not\(:disabled\):not\(\.kpi\):hover,[\s\S]*?color:var\(--pink\)!important[\s\S]*?scale\(1\.08\)/.test(css),'hover: text pink + scale 1.08');
 ok(/\.app-tab\.active,[^{]*\{[^}]*color:var\(--pink-l\)!important[^}]*scale\(1\.06\)/.test(css),'selected tab/button: pink text + bigger');
 /* ---------- 5. language ---------- */
 const lb=$('langBar'); ok(!!lb&&lb.querySelectorAll('.lang-btn').length===2&&/🇹🇭/.test(lb.textContent)&&/🇬🇧/.test(lb.textContent),'language bar with 🇹🇭 / 🇬🇧 flags');
 ok(/ภาษาไทย/.test($('langStatus').textContent),'status shows Thai: '+$('langStatus').textContent.trim());
 const tab0=d.querySelector('.app-tab[data-tab="support"]').textContent;
 const inp=$('hef').value;
 lb.querySelector('[data-lang="en"]').click(); await sleep(150);
 ok(w.I18N.lang==='en'&&d.documentElement.lang==='en','EN mode on');
 ok(/English mode/.test($('langStatus').textContent)&&w.I18N.stats.nodes>100,'status: '+$('langStatus').textContent.trim());
 ok(/Steel Support/.test(d.querySelector('.app-tab[data-tab="support"]').textContent),'tab translated: '+d.querySelector('.app-tab[data-tab="support"]').textContent.trim());
 ok(/2D plan/.test(d.querySelector('#dualCard .dual-mode[data-dm="2d"]').textContent),'dual buttons translated');
 ok($('hef').value===inp,'input values unchanged');
 w.update(); await sleep(150);
 ok(!/ลงล่าง/.test($('diagram').textContent),'re-rendered 2D plan translated automatically (MutationObserver)');
 ok(!!d.querySelector('#helpApp')===false||!/User Manual/.test(($('helpApp')||{}).textContent||''),'manual body left in Thai');
 ops.texts.length=0; V.setScene(JSON.parse(JSON.stringify(sc))); ok(ops.texts.some(t=>/^Width /.test(t)),'3D canvas labels translated (Width …)');
 lb.querySelector('[data-lang="th"]').click(); await sleep(150);
 ok(d.querySelector('.app-tab[data-tab="support"]').textContent===tab0&&/ภาษาไทย/.test($('langStatus').textContent),'back to Thai restores original text');
 ok(w.localStorage.getItem('appLang')==='th','language remembered');
 const ids=[...d.querySelectorAll('[id]')].map(e=>e.id), dup=ids.filter((x,i)=>ids.indexOf(x)!==i&&!/^(afd|aff|afb|afh|afhr|iaArr)$/.test(x)); ok(!dup.length,'no new duplicate ids (core report markers excluded, same as v2.3)'+(dup.length?': '+dup.slice(0,5):''));
 ok(!errors.length,'no runtime errors'+(errors.length?': '+errors.slice(0,3).join(' | '):''));
 console.log(fails?`\n${fails} FAILED`:'\nALL PASS'); process.exit(fails?1:0);
})();
