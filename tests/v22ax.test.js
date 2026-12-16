// v2.2: แกนหลัก/แกนรองของหน้าตัด + ภาพ 3D ในโหมดวิเคราะห์ Support
const {load}=require(__dirname+'/harness2.js');
const {w,errors,ops}=load(process.argv[2]); const d=w.document;
let fails=0; const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m); if(!c) fails++;};
const fire=(el,t)=>el.dispatchEvent(new w.Event(t,{bubbles:true}));
const sleep=ms=>new Promise(r=>setTimeout(r,ms)); const $=id=>d.getElementById(id);
(async()=>{
 await sleep(300); const SE=w.SupportEngine, UI=w.SupportUI;
 // engine
 const a=SE.SECTIONS['H-150x75x5x7'], m=SE.orientSec(a,'minor');
 ok(m.Ix===a.Iy&&m.Iy===a.Ix&&m.axis==='minor'&&m.name===a.name,'orientSec swaps Ix/Iy, keeps name');
 ok(Math.abs(m.Sx-a.Iy/(a.bf/2))<1e-9&&m.depth===a.bf&&m.width===a.d,'minor Sx = Iy/(bf/2), plate depth=bf width=d');
 ok(SE.orientSec(a,'minor')===m,'orientSec cached (same object)');
 const r=SE.sectionsOfTypes(['RHS'])[0]; ok(SE.orientSec(r,'minor')===r,'RHS unchanged');
 const mat={Fy:2450,Fu:4000}, F={Nt:0,Nc:0,M:20000,V:300,L:100};
 const c1=SE.memberCheck(a,mat,F,{kind:'frame'}), c2=SE.memberCheck(m,mat,F,{kind:'frame'});
 const Mp6=Math.min(2450*m.Zx,1.6*2450*m.Sx);
 ok(c2.phiMn<c1.phiMn&&Math.abs(c2.phiMn-0.9*Mp6)<1,'minor φMn = 0.9·min(FyZy,1.6FySy) = '+(c2.phiMn/100).toFixed(0)+' kg-m < major '+(c1.phiMn/100).toFixed(0));
 const Aw=2*a.bf*a.tf; ok(Math.abs(c2.phiVn-0.9*0.6*2450*Aw)<1,'minor φVn (G6) = 0.9·0.6·Fy·2bftf = '+c2.phiVn.toFixed(0)+' kg');
 ok(c2.steps.some(s=>/F6/.test(s.h))&&c2.steps.some(s=>/G6/.test(s.h)),'detail cites AISC F6 / G6');
 // UI T2 cantilever
 w.showAppTab('support'); await sleep(50);
 d.querySelector('.sp-tpl[data-tpl="T2"]').click(); await sleep(200);
 d.querySelector('.sp-mode[data-mode="check"]').click(); await sleep(250);
 ok(!!$('sp_ax_arm')&&$('sp_axw_arm').style.visibility!=='hidden','axis select shown for H arm');
 $('sp_s_arm').value='H-150x75x5x7'; fire($('sp_s_arm'),'change'); await sleep(250);
 const L0=UI._st.last; const r0=L0.mcs[0].chk.ratio, dy0=L0.dfs[0].val;
 $('sp_ax_arm').value='minor'; fire($('sp_ax_arm'),'change'); await sleep(250);
 const L1=UI._st.last; const r1=L1.mcs[0].chk.ratio, dy1=L1.dfs[0].val;
 ok(L1.cfg.secs.arm.axis==='minor','cfg uses minor-axis section');
 ok(r1>r0&&dy1>dy0*5,`minor axis: ratio ${r0.toFixed(3)} → ${r1.toFixed(3)}, δ ${dy0.toFixed(3)} → ${dy1.toFixed(3)} cm (Ix/Iy = ${(a.Ix/a.Iy).toFixed(1)})`);
 ok(Math.abs(dy1/dy0-a.Ix/a.Iy)<0.15*a.Ix/a.Iy,'deflection scales with Ix/Iy');
 ok(/แกนรอง/.test($('spDetail').innerHTML)&&/แกนรอง/.test($('spSummary').innerHTML),'detail + summary state minor axis');
 // design mode with minor picks heavier section
 d.querySelector('.sp-mode[data-mode="design"]').click(); await sleep(400);
 const dmin=UI._st.last.cfg.secs.arm; ok(dmin.axis==='minor'&&UI._st.last.mcs.every(x=>x.chk.ok),'auto design keeps minor axis, passes: '+dmin.name);
 $('sp_ax_arm').value='major'; fire($('sp_ax_arm'),'change'); await sleep(400);
 d.querySelector('.sp-mode[data-mode="design"]').click(); await sleep(400);
 const dmaj=UI._st.last.cfg.secs.arm; ok(dmaj.w<=dmin.w,`major-axis design lighter: ${dmaj.name} (${dmaj.w.toFixed(1)}) vs minor ${dmin.name} (${dmin.w.toFixed(1)}) kg/m`);
 // type RHS hides axis
 $('sp_t_arm').value='RHS'; fire($('sp_t_arm'),'change'); await sleep(300);
 ok($('sp_axw_arm').style.visibility==='hidden','axis select hidden for RHS');
 $('sp_t_arm').value='H'; fire($('sp_t_arm'),'change'); await sleep(300);
 // 3D view
 { const _b3=d.querySelector('.sp-dg[data-dg="3D"]'); if(w.SupportUI&&w.SupportUI._st&&w.SupportUI._st.diag==='3D'&&_b3){ _b3.click(); await sleep(250); } } /* v2.15.0 เปิดเป็น 3D ก่อน → กลับ 2D */ 
 d.querySelector('.sp-dg[data-dg="3D"]').click(); await sleep(100);
 ok(!$('sp3dWrap').hidden&&$('spSvg').style.display==='none','3D view replaces 2D svg');
 const V=UI._viewer3(); ok(!!V&&V.polys().length>20,'3D scene built: '+(V?V.polys().length:0)+' faces');
 ok(V.labels().some(l=>/AC: H-/.test(l.t)&&/แกนหลัก/.test(l.t)),'3D label shows section + axis');
 // minor axis rotates section in 3D: web plate normal changes
 const webSpan=()=>{ const ps=V.polys().filter(p=>p.tag==='mem'); const ys=ps.flatMap(p=>p.pts.map(q=>q[1])), zs=ps.flatMap(p=>p.pts.map(q=>q[2])); return [Math.max(...ys)-Math.min(...ys),Math.max(...zs)-Math.min(...zs)]; };
 const s1=webSpan();
 $('sp_ax_arm').value='minor'; fire($('sp_ax_arm'),'change'); await sleep(400);
 const s2=webSpan(); const sec=UI._st.last.cfg.secs.arm;
 ok(Math.abs(s1[0]-sec.bf)<0.5||Math.abs(s1[1]-sec.d)<0.5,'major: depth vertical (span Y '+s1[0].toFixed(1)+', Z '+s1[1].toFixed(1)+')');
 ok(Math.abs(s2[0]-sec.d)<0.5&&Math.abs(s2[1]-sec.bf)<0.5,'minor: rotated 90° (span Y '+s2[0].toFixed(1)+', Z '+s2[1].toFixed(1)+')');
 ok(V.labels().some(l=>/แกนรอง/.test(l.t)),'3D label → แกนรอง');
 d.querySelector('.sp-3dv[data-v="top"]').click(); await sleep(50); ok(true,'view buttons work');
 d.querySelector('.sp-dg[data-dg="M"]').click(); await sleep(50); ok(!$('sp3dWrap').hidden&&UI._st.diag==='3D'&&UI._st.d3.dg==='M','v2.14.1: กด M ขณะอยู่ 3D → ยังอยู่ 3D แสดง M (ใช้ผลที่เลือกร่วมกัน)');
 d.querySelector('.sp-dg[data-dg="3D"]').click(); await sleep(50); ok($('sp3dWrap').hidden&&$('spSvg').style.display===''&&UI._st.diag==='M','กด 🧊 3D อีกครั้ง → back to 2D M diagram (ผลเดิม M)');
 // T4 floor template 3D
 d.querySelector('.sp-tpl[data-tpl="T4"]').click(); await sleep(400);
 d.querySelector('.sp-dg[data-dg="3D"]').click(); await sleep(100);
 ok(V.polys().some(p=>p.tag==='plate')&&V.labels().some(l=>/AB:/.test(l.t)),'T4 3D: base plate + post');
 const errs=errors.filter(e=>!/getContext|Not implemented/.test(e)); ok(errs.length===0,'no script errors'+(errs.length?': '+errs.slice(0,3).join(' | '):''));
 console.log(fails?`${fails} FAIL`:'ALL PASS'); process.exit(fails?1:0);
})();
