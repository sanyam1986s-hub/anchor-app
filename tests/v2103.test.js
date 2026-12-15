// v2.10.3: แผ่นตั้งต้นแบบ 7/8 = 15×20 cm (Anchor ห่าง 10 cm ≥ 6d_a) · popup ส่งค่าแสดง "ยึดท้องพื้น" + ตรวจระยะห่าง Anchor ACI 17.9.2
const {load}=require(__dirname+'/harness2.js');
const {w}=load(process.argv[2],'https://app.test/index.html'); const d=w.document;
let fails=0; const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m); if(!c) fails++;};
const sleep=ms=>new Promise(r=>setTimeout(r,ms)); const $=id=>d.getElementById(id);
(async()=>{
 await sleep(800); const U=w.SupportUI, SE=w.SupportEngine, SS=w.SupportSend; SS.step=0; SS.delay=0;
 for(const t of ['T7','T8']){ d.querySelector(`.sp-tpl[data-tpl="${t}"]`).click(); await sleep(300); const L=U._st.last, p=L.pcs[0];
   const pts=SE.anchorLayout(p.face,p.pl), s=Math.hypot(pts[0].x-pts[1].x,pts[0].y-pts[1].y);
   ok(p.pl.B===15&&p.pl.N===20&&pts.length===2&&Math.abs(s-10)<1e-9,`${t}: แผ่น A ตั้งต้น ${p.pl.B}×${p.pl.N} cm · Anchor 2 ดอก ห่าง s = N − 2ed = 20 − 2×5 = ${s} cm`);
   ok(s>=6*1.2-1e-9,`${t}: s = ${s} cm ≥ s_min = 6d_a = 6×1.2 = 7.2 cm (M12, ACI 17.9.2)`);
   ok(/ผ่าน/.test($('spVerdict').textContent)&&!/ไม่ผ่าน/.test($('spVerdict').textContent),`${t}: ผลออกแบบยังผ่าน — ${$('spVerdict').textContent.slice(0,60)}`); }
 d.querySelector('.sp-tpl[data-tpl="T7"]').click(); await sleep(300);
 $('anchorType').value='Adhesive'; $('anchorSize').value='M12';
 SS.open(0,'all'); await sleep(80); const P=$('ssPop');
 const inst=[...P.querySelectorAll('.ss-tbl tbody tr')].find(r=>/การติดตั้ง/.test(r.cells[0].textContent));
 ok(inst&&[...inst.cells].slice(1).every(c=>/ท้องพื้น/.test(c.textContent)),'popup ส่งค่า: การติดตั้ง = '+(inst&&inst.cells[1].textContent));
 let ci=[...P.querySelectorAll('.ss-ci')].map(e=>e.textContent); const sp=ci.find(t=>/ระยะห่าง Anchor/.test(t));
 ok(ci.length===7&&sp&&/✅/.test(sp)&&/7\.2/.test(sp),'ตรวจระยะห่าง Anchor ผ่าน: '+(sp||'').trim().slice(0,90));
 ok(!P.querySelector('[data-ss="ok"]').disabled,'ปุ่ม ✔ ตกลง ใช้ได้');
 P.querySelector('[data-ss="back"]').click(); await sleep(40);
 // แผ่นเล็ก 15×15 → ระยะห่าง 5 cm < 7.2 → ⚠
 $('sp_pN').value=15; $('sp_pN').dispatchEvent(new w.Event('change',{bubbles:true})); U.compute(); await sleep(300);
 ok(U._st.last.pcs[0].pl.N===15,'ตั้ง N = 15 cm');
 SS.open(0,'one'); await sleep(80);
 ci=[...$('ssPop').querySelectorAll('.ss-ci')]; const e2=ci.find(e=>/ระยะห่าง Anchor/.test(e.textContent));
 ok(e2&&e2.classList.contains('warn')&&/5\.0 cm/.test(e2.textContent)&&/7\.2/.test(e2.textContent),'N = 15 → ⚠ '+(e2&&e2.textContent.trim().slice(0,110)));
 ok(!$('ssPop').querySelector('[data-ss="ok"]').disabled,'เป็นข้อสังเกต (⚠) ยังส่งได้ ไปแก้ด้วย ⚙️ ออกแบบอัตโนมัติในหน้า Anchor');
 const g=SS._ancSpacing(SS.gather().list); ok(g&&g.bad.length===1&&Math.abs(g.bad[0].g.smin-7.2)<1e-9,'ฟังก์ชันตรวจ: จุดไม่ผ่าน 1 จุด s_min = 7.2 cm');
 $('anchorType').value='Castin'; const g2=SS._ancSpacing(SS.gather().list); ok(g2&&g2.bad.length===0&&Math.abs(g2.ok[0].g.smin-4.8)<1e-9,'Cast-in: s_min = 4d_a = 4×1.2 = 4.8 cm → s = 5.0 cm ผ่าน');
 console.log(fails?`\n${fails} FAIL`:'\nALL PASS'); process.exit(fails?1:0);
})();
