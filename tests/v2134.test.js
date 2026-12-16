// v2.13.4: ความยาว Anchor ในตารางวัสดุ / ตารางเบอร์ / BOQ = ค่าในแบบขยาย Typical (h_ef + เกราต์ + แผ่น + แหวน + น็อต + 3 เกลียว)
//          เดิมตารางใช้ h_ef + t + 3d (ไม่รวมเกราต์) → แบบ 12: ตาราง 13.5 cm แต่ Typical 142 mm
const {load}=require(__dirname+'/harness2.js');
const {w,errors}=load(process.argv[2],'https://app.test/index.html'); const d=w.document;
let fails=0; const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m); if(!c) fails++;};
const sleep=ms=>new Promise(r=>setTimeout(r,ms)); const $=id=>d.getElementById(id);
// ค่าคาดหวัง (mm): M12 → แหวน 2.9 + น็อต 9.6 + 3P 5.25 = 17.75 → ปัดขึ้น 18 ; แบบ 12 มีเกราต์ 25 (แผ่นบนพื้น)
const EXP={T10:90+9+18, T12:90+25+9+18, T14:90+12+18};
(async()=>{
 await sleep(900); const DC=w.DocCenter;
 for(const t of ['T10','T11','T12','T14','T1','T6']){
  d.querySelector(`.sp-tpl[data-tpl="${t}"]`).click(); await sleep(450); DC.open(); DC.setMode('dwg'); await sleep(400);
  const v=$('dcView'), sh=[...v.querySelectorAll('.dc-sheet')], all=v.textContent;
  const typ=sh.find(s=>/Typical/.test(s.dataset.title||'')), tt=typ?typ.textContent:'';
  const mT=[...tt.matchAll(/ยาวรวม L = (\d+) mm/g)].map(m=>+m[1]);
  const mS=[...all.matchAll(/AB\d\s*M\d+ L (\d+) mm/g)].map(m=>+m[1]);          // ตารางวัสดุ
  const mB=[...all.matchAll(/hef [\d.]+ cm · L ([\d.]+) cm/g)].map(m=>Math.round(+m[1]*10));   // ตารางเบอร์ (cm → mm)
  if(!mT.length){ ok(!/AB\d/.test(all),t+': ไม่มี Anchor จึงไม่มีรูป Anchor Typical'); continue; }
  ok(mS.length>0&&mS.every(x=>mT.includes(x)),t+': ตารางวัสดุ L ('+mS.join(',')+' mm) = Typical ('+mT.join(',')+' mm)');
  ok(mB.length>0&&mB.every(x=>mT.includes(x)),t+': ตารางเบอร์ L ('+mB.join(',')+' mm) = Typical');
  if(EXP[t]) ok(mT.includes(EXP[t]),t+': L = '+EXP[t]+' mm ตามสูตร h_ef + เกราต์ + t + ส่วนโผล่ 18');
  ok(!/NaN|undefined|Infinity/.test(v.innerHTML),t+': ชุดแบบไม่มี NaN/undefined');
  DC.setMode('boq'); await sleep(300); const bq=$('dcView').textContent;
  ok(!/NaN|undefined/.test(bq)&&/รวมทั้งสิ้น/.test(bq),t+': BOQ สร้างได้ ไม่มี NaN');
  DC.close&&DC.close(); await sleep(100);
 }
 ok(!errors.filter(e=>!/favicon|sw\.js|serviceWorker/i.test(e)).length,'ไม่มี error ในหน้า: '+errors.slice(0,3).join(' | '));
 console.log(fails?`\n${fails} FAIL`:'\nALL PASS'); w.close(); process.exit(fails?1:0);
})();
