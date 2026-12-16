/* Service Worker — Anchor & Support Design v__VER__ (สร้างโดย tools/build.py ห้ามแก้ sw.js ด้วยมือ)
   - หน้าโปรแกรม (index.html): เน็ตก่อน → ถ้าออฟไลน์ใช้ฉบับที่เก็บไว้ (ได้เวอร์ชันล่าสุดเสมอเมื่อมีเน็ต)
   - v2.13.7 หน้าโปรแกรมขอแบบ no-cache (ตรวจกับเว็บทุกครั้ง ไม่ติดแคช 10 นาทีของ GitHub Pages) · หน้าไม่สำเร็จ (เช่น 404) ไม่เขียนทับฉบับในเครื่อง
   - v2.14.1 ติดตั้งแล้วทำงานทันที (skipWaiting) + ลบแคชเวอร์ชันเก่า + ยึดทุกหน้า (clients.claim) → หน้าที่เปิดอยู่โหลดใหม่เป็นเวอร์ชันล่าสุดเอง ไม่ต้องรอกดปุ่ม
   - ไฟล์อื่นในโดเมนเดียวกัน (manifest/ไอคอน): ใช้ที่เก็บไว้ก่อน แล้วอัปเดตเบื้องหลัง */
const CACHE='anchor-design-v__VER__';
const CORE=['./index.html','./manifest.webmanifest','./icons/icon-192.png','./icons/icon-512.png','./icons/icon-maskable-512.png','./icons/apple-touch-icon.png'];
self.addEventListener('install',e=>{ self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(c=>c.addAll(CORE.map(u=>typeof Request==='function'?new Request(u,{cache:'no-cache'}):u))).catch(()=>{})); });
self.addEventListener('activate',e=>{ e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('anchor-design-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())); });
self.addEventListener('message',e=>{ if(e.data&&e.data.type==='skip') self.skipWaiting(); });
self.addEventListener('fetch',e=>{
  const r=e.request; if(r.method!=='GET') return;
  const u=new URL(r.url); if(u.origin!==self.location.origin) return;
  if(r.mode==='navigate'){
    e.respondWith(fetch(r.url,{cache:'no-cache',credentials:'same-origin'}).then(res=>{ if(res&&res.ok){ const cp=res.clone(); caches.open(CACHE).then(c=>c.put('./index.html',cp)); } return res; })
      .catch(()=>caches.match('./index.html').then(m=>m||caches.match('./'))));
    return;
  }
  e.respondWith(caches.match(r).then(m=>{ const net=fetch(r).then(res=>{ if(res&&res.ok){ const cp=res.clone(); caches.open(CACHE).then(c=>c.put(r,cp)); } return res; }).catch(()=>m); return m||net; }));
});
