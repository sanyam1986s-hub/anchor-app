// v2.3: หน้าจอโทรศัพท์ + ติดตั้งเป็นแอป (PWA Android / iPhone) + 3D สองนิ้ว
const fs=require('fs'), path=require('path'), vm=require('vm');
const ROOT=path.resolve(__dirname,'..');
const {load}=require(__dirname+'/harness2.js');
let fails=0; const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m); if(!c) fails++;};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const html=process.argv[2]||path.join(ROOT,'index.html');
(async()=>{
 /* ---------- ไฟล์ PWA ---------- */
 const src=fs.readFileSync(html,'utf8');
 ok(/<link rel="manifest" href="manifest\.webmanifest">/.test(src),'manifest linked as a real file (installable)');
 ok(/viewport-fit=cover/.test(src),'viewport-fit=cover (iPhone notch / safe area)');
 ok(/<meta name="apple-mobile-web-app-capable" content="yes">/.test(src)&&/rel="apple-touch-icon" sizes="180x180" href="data:image\/png/.test(src),'iOS home-screen meta + 180px icon embedded');
 const man=JSON.parse(fs.readFileSync(path.join(ROOT,'manifest.webmanifest'),'utf8'));
 ok(man.display==='standalone'&&man.start_url&&man.scope==='./'&&man.short_name,'manifest: standalone, start_url, scope');
 const iconFiles=man.icons.map(i=>i.src);
 ok(man.icons.some(i=>i.sizes==='192x192')&&man.icons.some(i=>i.sizes==='512x512'&&i.purpose==='maskable'),'manifest icons 192 + 512 maskable');
 ok(iconFiles.every(f=>fs.existsSync(path.join(ROOT,f))),'all icon files exist: '+iconFiles.join(', '));
 const png=f=>{ const b=fs.readFileSync(path.join(ROOT,f)); return b.readUInt32BE(16)+'x'+b.readUInt32BE(20); };
 ok(png('icons/icon-512.png')==='512x512'&&png('icons/icon-192.png')==='192x192'&&png('icons/apple-touch-icon.png')==='180x180','icon pixel sizes match');
 ok(man.shortcuts.length===3&&man.shortcuts.every(s=>/#(anchor|support|help)$/.test(s.url)),'app shortcuts Anchor / Support / คู่มือ');
 const ver=(src.match(/class="ver-badge">v([\d.]+)</)||[])[1];
 const sw=fs.readFileSync(path.join(ROOT,'sw.js'),'utf8');
 ok(ver&&sw.includes("'anchor-design-v"+ver+"'")&&man.version===ver,'sw.js cache + manifest carry version v'+ver);
 try{ new vm.Script(sw); ok(true,'sw.js parses'); }catch(e){ ok(false,'sw.js parses: '+e.message); }
 // จำลอง Service Worker: ติดตั้ง → เก็บไฟล์หลัก · นำทางออฟไลน์ → ได้ index.html จากที่เก็บ
 { const L={}, store={}, cache={addAll:a=>{ a.forEach(k=>store[k]='cached:'+k); return Promise.resolve(); }, put:(k,v)=>{ store[typeof k==='string'?k:k.url]=v; return Promise.resolve(); }};
   const ctx={self:{location:{origin:'https://x.test'},addEventListener:(t,f)=>L[t]=f,clients:{claim:()=>Promise.resolve()},skipWaiting:()=>0},
     caches:{open:()=>Promise.resolve(cache),keys:()=>Promise.resolve(['anchor-design-v0.9','other']),delete:k=>{ ctx.deleted=k; return Promise.resolve(true); },match:k=>Promise.resolve(store[typeof k==='string'?k:k.url])},
     fetch:()=>Promise.reject(new Error('offline')),URL,Promise};
   vm.runInNewContext(sw,ctx);
   let p; L.install({waitUntil:x=>p=x}); await p;
   ok(store['./index.html']&&store['./manifest.webmanifest']&&store['./icons/icon-512.png'],'SW install caches index, manifest, icons');
   L.activate({waitUntil:x=>p=x}); await p; ok(ctx.deleted==='anchor-design-v0.9','SW activate removes old version cache only');
   let resp; L.fetch({request:{method:'GET',url:'https://x.test/',mode:'navigate'},respondWith:x=>resp=x}); ok((await resp)==='cached:./index.html','offline: app opens from cache');
   resp=null; L.fetch({request:{method:'GET',url:'https://cdn.other.test/a.js',mode:'cors'},respondWith:x=>resp=x}); ok(resp===null,'SW ignores other origins');
 }

 /* ---------- หน้าเว็บ (https) ---------- */
 const {w,errors}=load(html,'https://example.test/anchor-app/#support'); const d=w.document, $=id=>d.getElementById(id);
 await sleep(400);
 const M=w.MobileApp; ok(!!M,'MobileApp loaded');
 const nav=$('mbNav'); ok(nav&&nav.querySelectorAll('.mb-tab').length===4,'bottom nav: Anchor · Support · คู่มือ · ติดตั้งแอป');
 ok(d.querySelector('.app-tab.active').dataset.tab==='support','#support link opens Support tab');
 ok(nav.querySelector('.mb-tab.on').dataset.tab==='support','bottom nav highlights Support');
 nav.querySelector('.mb-tab[data-tab="help"]').click(); await sleep(80);
 ok(d.querySelector('.app-tab.active').dataset.tab==='help'&&nav.querySelector('.mb-tab.on').dataset.tab==='help','bottom nav → คู่มือ');
 ok(w.location.hash==='#help','hash follows tab (#help)');
 w.showAppTab('anchor'); await sleep(50); ok(nav.querySelector('.mb-tab.on').dataset.tab==='anchor','top/other tab changes sync bottom nav');
 ok($('installBtn').style.display==='flex','📲 install button shown (not yet installed)');
 // แพลตฟอร์ม
 const iPhone='Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Mobile/15E148 Safari/604.1';
 const iPadOS='Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Safari/605.1.15';
 const android='Mozilla/5.0 (Linux; Android 14; SM-S918B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36';
 const line='Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Line/14.3.0';
 ok(M.platform(iPhone,5).ios&&!M.platform(iPhone,5).android,'detect iPhone Safari');
 ok(M.platform(iPadOS,5).ios&&!M.platform(iPadOS,0).ios,'detect iPadOS (Mac UA + touch) but not a real Mac');
 ok(M.platform(android,5).android&&!M.platform(android,5).ios,'detect Android Chrome');
 ok(M.platform(line,5).inApp,'detect LINE in-app browser');
 // แผ่นติดตั้ง iPhone
 const setUA=u=>Object.defineProperty(w.navigator,'userAgent',{get:()=>u,configurable:true});
 setUA(iPhone); $('installBtn').click(); await sleep(30);
 let sh=$('mbSheet'); ok(sh&&/เพิ่มไปยังหน้าจอโฮม/.test(sh.textContent)&&/แชร์/.test(sh.textContent),'iPhone: Share → เพิ่มไปยังหน้าจอโฮม steps');
 sh.querySelector('[data-act="close"]').click(); ok(!$('mbSheet'),'sheet closes (✕)');
 setUA(line); nav.querySelector('#mbMore').click(); await sleep(30);
 ok(/เปิดในเบราว์เซอร์/.test($('mbSheet').textContent),'LINE in-app: tells to open in Safari/Chrome');
 d.dispatchEvent(new w.KeyboardEvent('keydown',{key:'Escape'})); ok(!$('mbSheet'),'Esc closes sheet');
 setUA(android); nav.querySelector('#mbMore').click(); await sleep(30);
 ok(/ติดตั้งแอป/.test($('mbSheet').textContent)&&/⋮/.test($('mbSheet').textContent),'Android without prompt: Chrome ⋮ → ติดตั้งแอป steps');
 M.closeSheet();
 // Android: beforeinstallprompt → ปุ่มเรียกหน้าต่างติดตั้งของ Chrome
 let prompted=0; const ev=new w.Event('beforeinstallprompt'); ev.prompt=()=>{ prompted++; }; ev.userChoice=Promise.resolve({outcome:'accepted'});
 w.dispatchEvent(ev); await sleep(10);
 $('installBtn').click(); await sleep(30); ok(prompted===1&&!$('mbSheet'),'Android: 📲 opens Chrome install prompt');
 w.dispatchEvent(new w.Event('appinstalled')); await sleep(10);
 ok(d.documentElement.classList.contains('is-app')&&/ติดตั้งแอปเรียบร้อย/.test(($('mbToast')||{}).textContent||''),'appinstalled → app mode + toast');
 ok(errors.length===0,'no page errors'+(errors.length?': '+errors.slice(0,3).join(' | '):''));

 /* ---------- ไฟล์ออฟไลน์ (เปิดจากเครื่อง) ---------- */
 const off=load(html); await sleep(300);
 off.w.MobileApp.openInstall(); const s2=off.w.document.getElementById('mbSheet');
 ok(s2&&s2.textContent.includes(off.w.MobileApp.LIVE_URL),'offline file: explains to open the web link to install');

 /* ---------- CSS มือถือ ---------- */
 const css=fs.readFileSync(path.join(ROOT,'src','mobile.css'),'utf8');
 ok(/@media \(max-width:760px\)[\s\S]*\.app-tabs\{display:none!important;\}[\s\S]*\.mb-nav\{display:flex/.test(css),'≤760px: top tabs → bottom app nav');
 ok(/font-size:16px!important/.test(css)&&/min-height:44px/.test(css),'inputs 16px (no iOS zoom) + 44px touch targets');
 ok(/env\(safe-area-inset-bottom\)/.test(css),'safe-area insets for iPhone home bar');
 ok(src.includes(css.slice(0,200)),'mobile.css built into index.html');

 /* ---------- 3D: นิ้วเดียวหมุน · สองนิ้วซูม ---------- */
 let createCanvas; try{ ({createCanvas}=require('@napi-rs/canvas')); }catch(e){ ({createCanvas}=require('/home/user/testenv/node_modules/@napi-rs/canvas')); }
 globalThis.devicePixelRatio=1; delete globalThis.Support3D; require(path.join(ROOT,'src','support3d.js'));
 const c=createCanvas(600,400), H={}; c.clientWidth=600; c.clientHeight=400; c.style={}; c.addEventListener=(t,f)=>H[t]=f; c.setPointerCapture=()=>{};
 const v=globalThis.Support3D.create(c);
 const scene=w.Support3D.buildScene; w.showAppTab('support'); await sleep(50);
 d.querySelector('.sp-tpl[data-tpl="T3"]').click(); await sleep(300);
 const L=w.SupportUI._st.last; v.setScene(JSON.parse(JSON.stringify(scene(L.cfg,L.an,L.pcs))));
 const spread=()=>{ const xs=v.labels().map(l=>v.project(l.p)[0]); return Math.max(...xs)-Math.min(...xs); };
 const s0=spread();
 const pe=(t,id,x,y)=>H[t]({pointerId:id,clientX:x,clientY:y,button:0,shiftKey:false,preventDefault(){}});
 pe('pointerdown',1,250,200); pe('pointerdown',2,350,200); pe('pointermove',2,450,200); pe('pointerup',2,450,200); pe('pointerup',1,250,200);
 const s1=spread(); ok(isFinite(s0)&&s1>s0*1.5,`2-finger pinch zooms in (${s0.toFixed(0)} → ${s1.toFixed(0)} px)`);
 v.setView('iso'); const s2b=spread(); pe('pointerdown',1,300,200); pe('pointermove',1,360,200); pe('pointerup',1,360,200);
 ok(Math.abs(spread()-s2b)>1,'1-finger drag rotates');

 console.log(fails?`FAILURES ${fails}`:'ALL PASS'); process.exit(fails?1:0);
})().catch(e=>{ console.error(e); process.exit(1); });
