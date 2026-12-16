// v2.13.5: หน้า 🖼️ เลือกรูปแบบ Support ขั้นที่ 1/2 — การ์ดกลุ่มไม่แสดงรูปย่อย (sg-mini/svg) · ขั้นที่ 2/2 ยังมีรูปแต่ละแบบ
const {load}=require(__dirname+'/harness2.js');
const {w,errors}=load(process.argv[2],'https://app.test/index.html'); const d=w.document;
let fails=0; const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m); if(!c) fails++;};
const sleep=ms=>new Promise(r=>setTimeout(r,ms)); const $=id=>d.getElementById(id);
(async()=>{
 await sleep(900); w.showAppTab('support'); await sleep(100);
 ok((m=>m&&(+m[1]*1e6+ +m[2]*1e3+ +m[3])>=2013005)(d.title.match(/v?(\d+)\.(\d+)\.(\d+)/)),'ชื่อหน้าเป็น v2.13.5 ขึ้นไป: '+d.title);
 $('sgTabBtn').click(); await sleep(60); const gb=$('spGallery');
 const grp=[...gb.querySelectorAll('[data-grp]')];
 ok(grp.length>=3,'ขั้นที่ 1: การ์ดกลุ่ม 3 กลุ่ม');
 ok(grp.every(c=>c.querySelectorAll('svg').length===0)&&!gb.querySelector('.sg-mini'),'ขั้นที่ 1: การ์ดกลุ่มไม่มีรูปย่อย (svg = '+grp.map(c=>c.querySelectorAll('svg').length).join('/')+')');
 ok(grp.every(c=>c.querySelector('.sg-g')&&c.querySelector('b')&&/\d+ แบบ:/.test(c.querySelector('small').textContent)),'ขั้นที่ 1: ยังมีไอคอน ชื่อกลุ่ม และรายการเลขแบบ');
 ok(/แบบ 6 · แบบ 7 · แบบ 8 · แบบ 10 · แบบ 11 · แบบ 12/.test(gb.querySelector('[data-grp="fire"]').textContent),'การ์ดดับเพลิงแสดงรายการแบบ 6–12 ครบ');
 for(const [g,n] of [['gen',5],['fire',6],['steam',3]]){ gb.querySelector(`[data-grp="${g}"]`).click(); await sleep(30);
  ok(gb.querySelectorAll('[data-tpl]').length===n&&gb.querySelectorAll('[data-tpl] svg').length===n,`ขั้นที่ 2 กลุ่ม ${g}: การ์ด ${n} แบบ พร้อมรูปครบ`);
  $('sgBack').click(); await sleep(20); }
 ok(gb.querySelectorAll('[data-grp] svg').length===0,'กลับมาขั้นที่ 1 อีกครั้ง: ยังไม่มีรูปย่อย');
 $('sgClose').click(); ok(gb.style.display==='none','ปิด Gallery ได้');
 ok(!errors.filter(e=>!/favicon|sw\.js|serviceWorker/i.test(e)).length,'ไม่มี error ในหน้า: '+errors.slice(0,3).join(' | '));
 console.log(fails?`\n${fails} FAIL`:'\nALL PASS'); w.close(); process.exit(fails?1:0);
})();
