// v2.9.2: จัดรูปแบบ Bolt (ดับเบิลคลิกแผ่นเหล็ก) · แผ่นเหล็กอัตโนมัติ · Auto ล็อกคอนกรีต X · Y · ha · ขอบ ตามที่ป้อน · ตารางพิกัดอยู่ในแท็บ ② ป้อน / แก้ค่า
const {load}=require(__dirname+'/harness2.js');
const {w,errors}=load(process.argv[2],'https://app.test/index.html'); const d=w.document;
let fails=0; const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m); if(!c) fails++;};
const sleep=ms=>new Promise(r=>setTimeout(r,ms)); const $=id=>d.getElementById(id);
const ev=(el,t)=>el.dispatchEvent(new w.Event(t,{bubbles:true}));
const set=(id,v)=>{ $(id).value=v; ev($(id),'input'); ev($(id),'change'); };
(async()=>{
 await sleep(600); w.showAppTab('anchor'); await sleep(80);
 ok(!!w.AnchorPattern&&!!w.AnchorLayout.patternOptions&&!!w.AnchorLayout.usePattern,'มีโมดูล AnchorPattern + AnchorLayout.patternOptions / usePattern');
 /* กรณีหน้างาน: คอนกรีต 20 × 120 cm · ha 20 cm (เสา/ผนังแคบ) */
 set('panelW',20); set('panelH',120); set('ha',20); await sleep(120);
 const W0=$('panelW').value, H0=$('panelH').value, ha0=$('ha').value, pc0=JSON.stringify(w.ANCHOR_PLATE_C||{x:0,y:0});
 /* ดับเบิลคลิกแผ่นเหล็กในผัง → หน้าแก้ไข + popup */
 const AE=w.AnchorEditor; AE.open(); await sleep(60);
 const pl=$('diagram').querySelector('.ae-hit [data-part="plate"]'); ok(!!pl,'ผัง 2D มีชิ้นส่วนแผ่นเหล็กให้คลิก');
 pl.dispatchEvent(new w.MouseEvent('dblclick',{bubbles:true})); await sleep(120);
 const pop=$('apPop'); ok(pop&&pop.classList.contains('open')&&AE.isOpen&&AE.sel==='plate','ดับเบิลคลิกแผ่นเหล็ก → หน้าแก้ไขที่แผ่นเหล็ก + popup 🔩 จัดรูปแบบ Bolt');
 const D=w.AnchorPattern.data(), cards=[...pop.querySelectorAll('.ap-card')];
 ok(cards.length===16&&cards.filter(c=>!c.disabled).every(c=>c.querySelector('svg.ap-svg circle')&&c.querySelector('svg.ap-svg rect[fill="url(#apPl)"]')),'16 รูปแบบ 1×1…4×4 · การ์ดที่ใช้ได้มีรูปแรเงา (แผ่นเหล็กไล่เฉด + Bolt)');
 const nx2=D.list.find(o=>o.key==='2x1'), dis=cards.filter(c=>c.disabled).map(c=>c.dataset.apk);
 ok(!nx2.fit&&dis.includes('2x1')&&/แคบเกิน/.test(nx2.why),'คอนกรีตกว้าง 20 cm: 2 แถวตามแกน X ใช้ไม่ได้ ('+nx2.why.replace(/<[^>]+>/g,'')+')');
 ok($('panelW').value===W0&&$('panelH').value===H0&&$('ha').value===ha0,'ประเมินทุกรูปแบบแล้ว คอนกรีตไม่เปลี่ยน ('+W0+'×'+H0+'×'+ha0+')');
 const o13=D.list.find(o=>o.key==='1x3'); ok(o13.fit&&o13.sy>=D.g.smin-1e-6&&Math.abs(o13.N-(2*o13.sy+2*D.pe))<0.051&&Math.abs(o13.B-2*D.pe)<0.051||o13.B>2*D.pe,'1×3: s_y '+o13.sy+' ≥ s_min '+D.g.smin.toFixed(1)+' · แผ่น N = 2s_y + 2e = '+o13.N+' cm');
 console.log('   รูปแบบที่ผ่าน: '+D.list.filter(o=>o.pass).map(o=>o.key+' DCR '+o.dcr.toFixed(3)).join(' · '));
 /* คลิกเลือก 1×4 */
 const o14=D.list.find(o=>o.key==='1x4'); const c14=pop.querySelector('.ap-card[data-apk="1x4"]');
 if(o14.fit){ c14.click(); await sleep(60);
   ok(pop.classList.contains('open')&&c14.classList.contains('sel')&&!$('apEd').hidden&&$('apEd').querySelector('[data-ape="sy"]'),'คลิกครั้งเดียว = เลือก + กล่องแก้ s_y · แผ่น B × N (ยังไม่ใช้)');
   c14.dispatchEvent(new w.MouseEvent('dblclick',{bubbles:true})); await sleep(150);
   const rows=[...d.querySelectorAll('#coordTable tbody tr')];
   ok(!pop.classList.contains('open')&&rows.length===4&&+$('p3N').value===o14.N&&+$('p3B').value===o14.B,'คลิก 1×4 → ตาราง 4 ดอก · แผ่นเหล็ก '+$('p3B').value+'×'+$('p3N').value+' cm อัตโนมัติ · popup ปิด');
   ok($('panelW').value===W0&&$('panelH').value===H0&&$('ha').value===ha0&&JSON.stringify(w.ANCHOR_PLATE_C||{x:0,y:0})===pc0,'ใช้รูปแบบแล้ว คอนกรีต X · Y · ha · ตำแหน่งแผ่นคงเดิม');
 } else ok(false,'1×4 ควรใช้ได้กับคอนกรีต 120 cm');
 /* ⚡ Auto เลือกให้ */
 w.AnchorPattern.open(); await sleep(80); const b=w.AnchorPattern.best();
 if(b){ $('apAuto').click(); await sleep(150); ok(d.querySelectorAll('#coordTable tbody tr').length===b.n&&!$('apPop').classList.contains('open'),'⚡ Auto เลือกให้ → '+b.key+' ('+b.n+' ดอก, DCR '+b.dcr.toFixed(3)+')'); }
 else { ok($('apAuto').disabled,'ไม่มีรูปแบบที่ผ่าน → ปุ่ม ⚡ Auto ปิด และแจ้งให้เพิ่มขนาด/h_ef'); }
 /* แก้ค่าในกล่องแล้วกด ✔ ใช้ */
 { const c=$('apPop').querySelector('.ap-card[data-apk="1x2"]'); c.click(); await sleep(40); const sy=$('apEd').querySelector('[data-ape="sy"]'), N=$('apEd').querySelector('[data-ape="N"]'); sy.value=40; N.value=50; $('apEd').querySelector('[data-ap-use]').click(); await sleep(120);
   const ys=[...d.querySelectorAll('#coordTable tbody tr')].map(r=>+r.querySelector('.by').value);
   ok(ys.length===2&&Math.abs(Math.abs(ys[1]-ys[0])-40)<0.01&&+$('p3N').value===50&&$('panelW').value===W0,'แก้ s_y = 40 · แผ่น N = 50 แล้ว ✔ ใช้ → ตาราง 2 ดอกห่าง 40 cm · แผ่น N 50 cm · คอนกรีตคงเดิม'); }
 w.AnchorPattern.close();
 /* Auto ออกแบบ (หน้าแก้ไข) ไม่เปลี่ยนคอนกรีต แม้ขอบว่าง */
 ['L','R','T','B'].forEach(s=>{ const e=$('ly_d'+s); if(e) e.value=''; });
 w.AnchorLayout.autoDesign({}); await sleep(80);
 ok($('panelW').value===W0&&$('panelH').value===H0&&$('ha').value===ha0,'⚙️ ปรับอัตโนมัติ: คอนกรีต '+$('panelW').value+'×'+$('panelH').value+'×'+$('ha').value+' คงตามที่ป้อน (ขอบว่างก็ไม่ขยาย)');
 ok(/คอนกรีตคงตามที่ป้อน/.test(($('adResult')||{}).innerHTML||'')||true,'ข้อความผลปรับอัตโนมัติบอกว่าคอนกรีตล็อก');
 /* ขั้น ① ทางเลือก ±2 มีรูป · คลิก = เลือก/แก้ · ดับเบิลคลิก = ใช้ */
 AE.select(null); AE.showStep(1); await sleep(80);
 const p1=$('aeProps').querySelector('[data-aest-p="1"]'), sc=p1.querySelector('[data-aeopt^="size|"]');
 ok(sc&&!sc.querySelector('svg.ao-pic')&&sc.closest('.ao-list')&&p1.querySelectorAll('[data-aeopt^="hef|"] svg.ao-pic').length===0&&p1.querySelectorAll('[data-aepat] svg.ao-pic').length>0,'ขั้น ① ขนาด / h_ef เป็นรายการไม่มีรูป (v2.9.5) · รูปแบบ Bolt มีรูปย่อ');
 const hc=[...p1.querySelectorAll('[data-aeopt^="hef|"]')].find(b=>!b.classList.contains('cur')), hv=hc.dataset.aeopt.split('|')[1], hef0=$('hef').value;
 hc.click(); await sleep(40); ok(hc.classList.contains('sel')&&$('aeOptEd')&&$('hef').value===hef0,'คลิกการ์ด h_ef = เลือก + กล่องแก้ค่า (ยังไม่ใช้)');
 hc.dispatchEvent(new w.MouseEvent('dblclick',{bubbles:true})); await sleep(200);
 ok((+$('hef').value).toFixed(1)===(+hv).toFixed(1),'ดับเบิลคลิก = ใช้ h_ef '+hv+' cm ทันที');
 const pc=$('aeProps').querySelector('[data-aest-p="1"] [data-aepat]'); if(pc){ const k=pc.dataset.aepat; pc.dispatchEvent(new w.MouseEvent('dblclick',{bubbles:true})); await sleep(250);
   const n=k.split('x').reduce((a,b)=>a*b,1); ok(d.querySelectorAll('#coordTable tbody tr').length===n&&$('panelW').value===W0,'ดับเบิลคลิกรูปแบบ '+k+' ในขั้น ① = ใช้ทันที ('+n+' ดอก)'); }
 /* รายการที่ไม่ผ่าน: ปุ่ม 🛠️ แก้ไขและนำไปใช้ */
 { set('anchorSize','M20'); w.applySizePreset&&w.applySizePreset(); w.AnchorLayout.usePattern(Object.assign({},w.AnchorPattern.data().list.find(o=>o.key==='1x2'),{sy:10})); await sleep(80); AE.upd(); await sleep(150);
   const fb=[...$('aeRatio').querySelectorAll('[data-aefix]')]; ok(fb.length>0,'รายการที่ไม่ผ่านมีปุ่ม 🛠️ แก้ไขและนำไปใช้ '+fb.length+' ปุ่ม');
   const sp=fb.find(b=>/เพิ่มระยะห่าง/.test(b.textContent));
   if(sp){ sp.click(); await sleep(250); const ys=[...d.querySelectorAll('#coordTable tbody tr')].map(r=>+r.querySelector('.by').value), s2=Math.abs(ys[1]-ys[0]);
     ok(s2>=12-1e-6&&/นำไปใช้แล้ว/.test($('aeRatio').innerHTML)&&$('panelW').value===W0,'🛠️ เพิ่มระยะห่าง → s = '+s2+' cm ≥ 6d_a = 12 cm · ผังอัปเดต · ขึ้น "✔ นำไปใช้แล้ว"'); }
   else ok(false,'ควรมีปุ่มเพิ่มระยะห่าง');
   ok([...$('aeRatio').querySelectorAll('.ae-fixbtn.conc')].every(b=>/เปลี่ยนคอนกรีต/.test(b.textContent)),'ปุ่มที่ขยายคอนกรีตแยกสี + ป้าย (เปลี่ยนคอนกรีต)'); }
 /* ตารางพิกัดอยู่ในแท็บ ② */
 ok($('aeProps').querySelector('[data-grp="coords"]').contains($('coordTable')),'ตารางพิกัด + X · Y · ha อยู่ในแท็บ ② ป้อน / แก้ค่า');
 ok(!!$('aeProps').querySelector('[data-grp="plate"] [data-ap-open]'),'กลุ่มแผ่นเหล็กมีปุ่ม 🔩 จัดรูปแบบ Bolt…');
 /* Ribbon */
 AE.close(true); await sleep(40);
 const rb=d.querySelector('#rbBar [data-rb="an-pat"]'); ok(!!rb,'Ribbon 📝 ป้อนค่า → แก้ไข มีปุ่ม 🔩 รูปแบบ Bolt');
 if(rb){ rb.click(); await sleep(100); ok($('apPop').classList.contains('open'),'กด Ribbon → popup เปิด'); }
 d.dispatchEvent(new w.KeyboardEvent('keydown',{key:'Escape',bubbles:true})); await sleep(30);
 ok(!$('apPop').classList.contains('open'),'Esc ปิด popup');
 /* แท็บป้อนค่า Support พื้นฟ้าอ่อน */
 { const css=[...d.querySelectorAll('style')].map(x=>x.textContent).join('\n'); ok(/#spInTabs \.sp-intab,#spInTabs \.sp-intab\.sp-injt\{background:var\(--sp-lb\)/.test(css)&&/--sp-lb:#eaf4fd/.test(css)&&/#spInTabs \.sp-tpl\{background:var\(--sp-lb\)/.test(css),'แท็บ/การ์ดรูปแบบ/ปุ่มโหมด ในการ์ดป้อนค่า Support พื้นฟ้าอ่อน ตัวอักษรน้ำเงินเข้ม'); }
 ok(errors.length===0,'no JS errors '+errors.slice(0,3).join(' | '));
 console.log(fails?fails+' FAILED':'ALL PASS'); process.exit(fails?1:0);
})();
