/* ==========================================================================
   MOBILE + APP v2.3 — ใช้งานบนโทรศัพท์ และติดตั้งเป็นแอป (PWA) Android / iPhone
   - แถบเมนูล่าง (Bottom navigation) แบบแอป: Anchor · Support · คู่มือ · ติดตั้ง/เมนู
   - ลงทะเบียน Service Worker (sw.js) → ใช้งานออฟไลน์ได้หลังเปิดครั้งแรก + แจ้งเมื่อมีเวอร์ชันใหม่
   - ปุ่ม 📲 ติดตั้งแอป: Android = หน้าต่างติดตั้งของ Chrome · iPhone/iPad = แผ่นคำแนะนำ “เพิ่มไปยังหน้าจอโฮม”
   - ลิงก์ #anchor / #support / #help เปิดแท็บนั้นตรง (ใช้กับทางลัดของแอป)
   อาศัย: showAppTab (anchor-ext.js / help.js)
   API: window.MobileApp{platform, isStandalone, openInstall, closeSheet, sync, LIVE_URL}
   ========================================================================== */
(function(){
'use strict';
const LIVE_URL='https://sanyam1986s-hub.github.io/anchor-app/';
const $=id=>document.getElementById(id);
const ua=()=>navigator.userAgent||'';

/* ---------- ตรวจแพลตฟอร์ม (ตรรกะแยกจาก UI เพื่อทดสอบได้) ---------- */
function platform(u,touch){
  u=u==null?ua():u; touch=touch==null?(navigator.maxTouchPoints||0):touch;
  const ios=/iPhone|iPad|iPod/.test(u)||(/Macintosh/.test(u)&&touch>1);   // iPadOS 13+ แสดงตัวเป็น Mac
  const android=/Android/i.test(u);
  const iosOther=ios&&/CriOS|FxiOS|EdgiOS|OPiOS|GSA\//.test(u);            // Chrome/Firefox/Edge บน iOS
  const inApp=/Line\/|FBAN|FBAV|Instagram|MicroMessenger/i.test(u);        // เบราว์เซอร์ในแอป LINE/Facebook
  return {ios,android,iosOther,inApp,mobile:ios||android||/Mobi/i.test(u)};
}
function isStandalone(){
  return !!((window.matchMedia&&window.matchMedia('(display-mode: standalone)').matches)||navigator.standalone===true);
}
const isWeb=()=>/^https?:$/.test(location.protocol);

/* ---------- Bottom navigation ---------- */
const TABS=[['support','🏗️','Support'],['anchor','⚓','Anchor'],['help','📖','คู่มือ']];
function buildNav(){
  if($('mbNav')) return;
  const nav=document.createElement('nav'); nav.id='mbNav'; nav.className='mb-nav'; nav.setAttribute('aria-label','เมนูหลัก');
  nav.innerHTML=TABS.map(([k,i,t])=>`<button type="button" class="mb-tab" data-tab="${k}"><span class="mb-i">${i}</span><span class="mb-t">${t}</span></button>`).join('')+
    `<button type="button" class="mb-tab mb-more" id="mbMore"><span class="mb-i">📲</span><span class="mb-t">${isStandalone()?'เมนู':'ติดตั้งแอป'}</span></button>`;
  document.body.appendChild(nav);
  nav.addEventListener('click',e=>{ const b=e.target.closest('.mb-tab'); if(!b) return;
    if(b.id==='mbMore'){ openInstall(); return; }
    if(typeof window.showAppTab==='function') window.showAppTab(b.dataset.tab);
    window.scrollTo({top:0,behavior:'smooth'}); });
}
function current(){ const a=document.querySelector('.app-tab.active'); return a?a.dataset.tab:'anchor'; }
function sync(){ const c=current(); document.querySelectorAll('#mbNav .mb-tab[data-tab]').forEach(b=>b.classList.toggle('on',b.dataset.tab===c)); }
function hookTabs(){
  const prev=window.showAppTab; if(typeof prev!=='function'||prev._mb) return;
  const fn=function(name){ const r=prev.apply(this,arguments); try{ sync(); if(isWeb()&&history.replaceState) history.replaceState(null,'','#'+name); }catch(e){} return r; };
  Object.keys(prev).forEach(k=>{ fn[k]=prev[k]; }); fn._mb=1; window.showAppTab=fn;
}

/* ---------- แผ่นติดตั้ง / เมนู ---------- */
let deferred=null;
function sheetHTML(){
  const P=platform(), app=isStandalone();
  let body='';
  if(app){
    body=`<p class="mb-ok">✅ คุณกำลังใช้งานแบบแอปที่ติดตั้งแล้ว</p>
      <button type="button" class="mb-act" data-act="reload">🔄 ตรวจหาเวอร์ชันใหม่ (โหลดใหม่)</button>
      <button type="button" class="mb-act" data-act="share">🔗 แชร์ลิงก์โปรแกรม</button>`;
  }else if(!isWeb()){
    body=`<p>ไฟล์นี้เปิดจากเครื่อง (ออฟไลน์) จึงติดตั้งเป็นแอปไม่ได้ เปิดจากลิงก์เว็บก่อน แล้วกด 📲 อีกครั้ง:</p>
      <p class="mb-url">${LIVE_URL}</p><button type="button" class="mb-act" data-act="copy">📋 คัดลอกลิงก์</button>`;
  }else if(P.inApp){
    body=`<p>คุณเปิดผ่านเบราว์เซอร์ในแอป (เช่น LINE) ซึ่งติดตั้งไม่ได้</p>
      <ol class="mb-steps"><li>แตะเมนู <b>⋯</b> มุมขวา</li><li>เลือก <b>เปิดในเบราว์เซอร์</b> (${P.ios?'Safari':'Chrome'})</li><li>แตะ 📲 <b>ติดตั้งแอป</b> อีกครั้ง</li></ol>`;
  }else if(P.ios){
    body=`<ol class="mb-steps">
      <li>แตะปุ่ม <b>แชร์</b> <span class="mb-key">⬆︎</span> ${P.iosOther?'(มุมขวาบน/ล่าง ของ Chrome)':'(แถบล่างของ Safari)'}</li>
      <li>เลื่อนลง แตะ <b>เพิ่มไปยังหน้าจอโฮม</b> <span class="mb-key">⊞</span></li>
      <li>แตะ <b>เพิ่ม</b> มุมขวาบน → ไอคอน “Anchor Design” จะอยู่บนหน้าจอโฮม</li></ol>
      <p class="mb-note">ใช้ได้บน iPhone / iPad (iOS 16.4+ ใช้ได้ทั้ง Safari และ Chrome) · เปิดครั้งแรกขณะต่อเน็ต แล้วใช้ออฟไลน์ได้</p>`;
  }else{
    body=deferred?`<p>กดปุ่มด้านล่าง แล้วเลือก <b>ติดตั้ง</b></p><button type="button" class="mb-act mb-pri" data-act="prompt">📲 ติดตั้งแอปนี้</button>`:
      `<ol class="mb-steps"><li>แตะเมนู <b>⋮</b> มุมขวาบนของ Chrome</li><li>เลือก <b>ติดตั้งแอป</b> หรือ <b>เพิ่มลงในหน้าจอหลัก</b></li><li>แตะ <b>ติดตั้ง</b> → ไอคอน “Anchor Design” อยู่ในหน้าจอหลักและลิ้นชักแอป</li></ol>
      <p class="mb-note">Samsung Internet: เมนู ≡ → เพิ่มหน้าไปที่ → หน้าจอหลัก · คอมพิวเตอร์: ไอคอน ⊕ ในช่องที่อยู่ของ Chrome/Edge</p>`;
  }
  return `<div class="mb-sheet" role="dialog" aria-modal="true" aria-label="ติดตั้งแอป">
    <div class="mb-grab"></div><div class="mb-head"><b>${app?'เมนูแอป':'📲 ติดตั้งเป็นแอปบนโทรศัพท์'}</b><button type="button" class="mb-x" data-act="close" aria-label="ปิด">✕</button></div>
    <div class="mb-body">${body}</div></div>`;
}
function openInstall(){
  closeSheet();
  if(deferred&&!platform().ios&&isWeb()&&!isStandalone()){ doPrompt(); return; }
  const ov=document.createElement('div'); ov.id='mbSheet'; ov.className='mb-ov'; ov.innerHTML=sheetHTML();
  ov.addEventListener('click',e=>{ if(e.target===ov){ closeSheet(); return; } const a=e.target.closest('[data-act]'); if(!a) return; act(a.dataset.act); });
  document.body.appendChild(ov); requestAnimationFrame(()=>ov.classList.add('open'));
}
function closeSheet(){ const s=$('mbSheet'); if(s) s.remove(); }
function act(a){
  if(a==='close') closeSheet();
  else if(a==='prompt') doPrompt();
  else if(a==='reload'){ if(navigator.serviceWorker&&navigator.serviceWorker.getRegistration) navigator.serviceWorker.getRegistration().then(r=>r&&r.update()).finally(()=>location.reload()); else location.reload(); }
  else if(a==='share'){ if(navigator.share) navigator.share({title:'Anchor & Support Design',url:LIVE_URL}).catch(()=>{}); else copy(); }
  else if(a==='copy') copy();
}
function copy(){ const done=()=>toast('คัดลอกลิงก์แล้ว'); if(navigator.clipboard&&navigator.clipboard.writeText) navigator.clipboard.writeText(LIVE_URL).then(done,()=>toast(LIVE_URL)); else toast(LIVE_URL); }
function doPrompt(){
  if(!deferred){ openInstall(); return; }
  closeSheet(); deferred.prompt();
  (deferred.userChoice||Promise.resolve()).then(c=>{ if(c&&c.outcome==='accepted') toast('กำลังติดตั้งแอป…'); deferred=null; showBtns(); });
}
function showBtns(){
  const b=$('installBtn'); if(b) b.style.display=isStandalone()?'none':'flex';
  const m=$('mbMore'); if(m) m.querySelector('.mb-t').textContent=isStandalone()?'เมนู':'ติดตั้งแอป';
}

/* ---------- toast ---------- */
function toast(msg,btn,onBtn){
  let t=$('mbToast'); if(t) t.remove();
  t=document.createElement('div'); t.id='mbToast'; t.className='mb-toast'; t.textContent=msg;
  if(btn){ const b=document.createElement('button'); b.type='button'; b.textContent=btn; b.onclick=()=>{ t.remove(); onBtn&&onBtn(); }; t.appendChild(b); }
  document.body.appendChild(t); if(!btn) setTimeout(()=>t.remove(),3500);
}

/* ---------- Service Worker ---------- */
/* v2.13.7 ใช้งานได้ทั้งออนไลน์/ออฟไลน์ + อัปเดตเองทุกครั้งที่ขึ้นเวอร์ชันใหม่
   - เปิดโปรแกรมขณะมีเน็ต: หน้าโปรแกรมโหลดจากเว็บก่อนเสมอ (ได้เวอร์ชันล่าสุด) แล้วเก็บไว้ใช้ออฟไลน์
   - เปิดค้างไว้: ตรวจเวอร์ชันใหม่ทุก 30 นาที · เมื่อกลับมาที่แอป · เมื่อเน็ตกลับมา
   - พบเวอร์ชันใหม่: ถ้ายังไม่ได้เริ่มป้อนค่า → อัปเดตและโหลดใหม่ทันที · ถ้ากำลังทำงานอยู่ → แจ้ง (กด อัปเดตเลย) ไม่ล้างค่าที่ป้อนค้างไว้
   - ออฟไลน์: แจ้ง 📴 และใช้ฉบับที่เก็บในเครื่องต่อได้ทุกเมนู (โปรแกรมเป็นไฟล์เดียว ไม่มีไฟล์ภายนอก) */
const appVer=()=>((document.querySelector('meta[name="app-version"]')||{}).content)||window.APP_VERSION||((document.title.match(/v(\d+\.\d+\.\d+)/)||[])[1])||'';
let touched=false;
function netBadge(){ let b=document.getElementById('netBadge'); if(!b){ b=document.createElement('div'); b.id='netBadge'; b.className='net-badge'; document.body.appendChild(b); }
  const off=navigator.onLine===false; b.textContent=off?'📴 ออฟไลน์ — ใช้ฉบับในเครื่อง v'+appVer():''; b.style.display=off?'':'none'; return b; }
function registerSW(){
  if(!isWeb()||!('serviceWorker' in navigator)) return;
  let reloading=false;
  ['input','change'].forEach(ev=>document.addEventListener(ev,e=>{ if(e.target&&e.target.closest&&!e.target.closest('#spGallery,#mbToast')) touched=true; },true));
  const apply=nw=>{ try{ sessionStorage.setItem('swUpd',appVer()); }catch(e){} nw.postMessage({type:'skip'}); };
  const offer=nw=>{ if(!nw) return; if(!touched) return apply(nw);
    toast('มีเวอร์ชันใหม่ของโปรแกรม (ค่าที่ป้อนค้างไว้ยังอยู่จนกว่าจะกดอัปเดต)','อัปเดตเลย',()=>apply(nw)); };
  navigator.serviceWorker.register('sw.js',{updateViaCache:'none'}).then(reg=>{
    if(reg.waiting&&navigator.serviceWorker.controller) offer(reg.waiting);
    reg.addEventListener('updatefound',()=>{ const nw=reg.installing; if(!nw) return;
      nw.addEventListener('statechange',()=>{ if(nw.state==='installed'&&navigator.serviceWorker.controller) offer(nw); }); });
    const chk=()=>{ if(navigator.onLine!==false) reg.update().catch(()=>{}); };
    chk(); setInterval(chk,30*60*1000);
    document.addEventListener('visibilitychange',()=>{ if(document.visibilityState==='visible') chk(); });
    window.addEventListener('online',chk);
  }).catch(()=>{});
  /* v2.14.1: SW ใหม่ทำงานเองทันที (skipWaiting) → controllerchange: ยังไม่ป้อนค่า = โหลดใหม่ทันที · ป้อนค่าค้าง = แจ้งให้กด "อัปเดตเลย" */
  const hadCtl=!!navigator.serviceWorker.controller;
  const reloadNow=()=>{ if(reloading) return; reloading=true; try{ sessionStorage.setItem('swUpd',appVer()); }catch(e){} location.reload(); };
  navigator.serviceWorker.addEventListener('controllerchange',()=>{ if(!hadCtl||reloading) return;
    if(!touched) return reloadNow();
    toast('มีเวอร์ชันใหม่ของโปรแกรม (ค่าที่ป้อนค้างไว้ยังอยู่จนกว่าจะกดอัปเดต)','อัปเดตเลย',reloadNow); });
}
/* v2.14.2 ตรวจเวอร์ชันกับเว็บทุกครั้งที่เปิด/กลับมาที่แอป (กันกรณีเครื่องยังค้างหน้าเก่า)
   - เปิดจากเว็บ: เว็บใหม่กว่า → ล้างแคช + ถอด Service Worker เก่า แล้วโหลดใหม่ทันที (ถ้ายังไม่ป้อนค่า) หรือแจ้งให้กด "อัปเดตเลย"
   - เปิดจากไฟล์ในเครื่อง (D:/Drive): แจ้งว่าไฟล์นี้เป็นเวอร์ชันเก่า พร้อมปุ่มเปิดเวอร์ชันล่าสุดบนเว็บ */
const vNum=v=>String(v||'').split('.').map(x=>parseInt(x,10)||0);
const vNewer=(a,b)=>{ const x=vNum(a),y=vNum(b); for(let i=0;i<3;i++){ if((x[i]||0)!==(y[i]||0)) return (x[i]||0)>(y[i]||0); } return false; };
function hardRefresh(to){ try{ sessionStorage.setItem('swUpd',appVer()); sessionStorage.setItem('verHeal',to); }catch(e){}
  const go=()=>{ const u=new URL(location.href); u.searchParams.set('v',to); location.replace(u.toString()); };
  Promise.all([ (window.caches&&caches.keys?caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('anchor-design-')).map(k=>caches.delete(k)))):Promise.resolve()),
    (navigator.serviceWorker&&navigator.serviceWorker.getRegistrations?navigator.serviceWorker.getRegistrations().then(rs=>Promise.all(rs.map(r=>r.unregister()))):Promise.resolve()) ]).catch(()=>{}).then(go,go); }
function verCheck(){ if(navigator.onLine===false||typeof fetch!=='function') return;
  const web=/^https?:$/.test(location.protocol), url=(web?'version.json':LIVE_URL+'version.json')+'?t='+Date.now();
  fetch(url,{cache:'no-store'}).then(r=>r.ok?r.json():null).then(j=>{ const nv=j&&j.version, cur=appVer(); if(!nv||!cur||!vNewer(nv,cur)) return;
    if(!web) return toast('ไฟล์นี้เป็น v'+cur+' · เวอร์ชันล่าสุดบนเว็บคือ v'+nv,'เปิดเวอร์ชันล่าสุด',()=>window.open(LIVE_URL+'?v='+nv,'_blank'));
    let tried=''; try{ tried=sessionStorage.getItem('verHeal')||''; }catch(e){} if(tried===nv) return;
    if(!touched) return hardRefresh(nv);
    toast('มีเวอร์ชันใหม่ v'+nv+' (ค่าที่ป้อนค้างไว้ยังอยู่จนกว่าจะกดอัปเดต)','อัปเดตเลย',()=>hardRefresh(nv)); }).catch(()=>{}); }
function netWatch(){ netBadge();
  window.addEventListener('offline',()=>{ netBadge(); toast('📴 ออฟไลน์ — ใช้งานต่อได้จากฉบับที่เก็บในเครื่อง'); });
  window.addEventListener('online',()=>{ netBadge(); toast('🌐 กลับมาออนไลน์ — กำลังตรวจหาเวอร์ชันใหม่'); });
  let old=''; try{ old=sessionStorage.getItem('swUpd')||''; sessionStorage.removeItem('swUpd'); }catch(e){}
  if(old) setTimeout(()=>toast('✅ อัปเดตโปรแกรมเป็นเวอร์ชันล่าสุด v'+appVer()+' แล้ว'),600); }

/* ---------- init ---------- */
function init(){
  const P=platform();
  document.documentElement.classList.toggle('is-touch',matchMediaSafe('(pointer:coarse)')||P.mobile);
  document.documentElement.classList.toggle('is-ios',P.ios);
  document.documentElement.classList.toggle('is-app',isStandalone());
  buildNav(); hookTabs(); sync();
  // ปุ่ม 📲 เดิมบนแถบเครื่องมือ: ใช้แผ่นติดตั้งแทน alert และแสดงเสมอ (ยกเว้นเปิดเป็นแอปแล้ว)
  window.installApp=openInstall; showBtns();
  const h=(location.hash||'').slice(1); if(TABS.some(t=>t[0]===h)&&typeof window.showAppTab==='function') window.showAppTab(h);
  document.addEventListener('keydown',e=>{ if(e.key==='Escape') closeSheet(); });
  registerSW(); try{ netWatch(); }catch(e){}
  try{ setTimeout(verCheck,1500); document.addEventListener('visibilitychange',()=>{ if(document.visibilityState==='visible') verCheck(); }); }catch(e){}
}
function matchMediaSafe(q){ try{ return !!(window.matchMedia&&window.matchMedia(q).matches); }catch(e){ return false; } }
window.addEventListener('beforeinstallprompt',e=>{ e.preventDefault(); deferred=e; showBtns(); });
window.addEventListener('appinstalled',()=>{ deferred=null; document.documentElement.classList.add('is-app'); showBtns(); toast('ติดตั้งแอปเรียบร้อย ✅'); });

window.MobileApp={platform,isStandalone,openInstall,closeSheet,sync,toast,LIVE_URL,netBadge,appVer,verCheck,vNewer};
if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',init); else init();
})();
