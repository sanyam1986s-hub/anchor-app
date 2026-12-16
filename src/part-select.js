/* ==========================================================================
   PART SELECT v1.0 (v2.9.8) — เลือกชิ้นส่วนหลายชิ้น + ลากย้าย + Grid จุด
   ใช้ได้กับ: ผังแปลน Anchor (#diagram, #dualPlan) · รูป 2D Support (#spSvg) · ภาพ 3D ทั้งสองหน้า (Ctrl+คลิก)
   - คลิก = เลือกชิ้นเดียว · Ctrl/⌘/Shift + คลิก = เพิ่ม/ถอดออกจากชุดที่เลือก
   - คลิกค้าง (≥ 0.45 วินาที) = เลือกชิ้นนั้น พร้อมลากย้าย
   - ลากบนพื้นที่ว่าง / คอนกรีต / แผ่นที่ยังไม่ได้เลือก = กรอบเลือก (▭) หรือ Lasso อิสระ (➰ หรือกด Alt ค้าง)
   - ลาก Bolt / แผ่นเหล็กที่เลือก = ย้ายตำแหน่ง X, Y อิสระ · Snap ตาม Grid จุด (ระยะ X, Y แยกกัน · เปิด/ปิดแสดง · เปิด/ปิด Snap)
   - คีย์ลัด (เมื่อมีชิ้นที่เลือกในผัง Anchor): ลูกศร = ย้ายทีละช่อง Grid · Delete = ลบ Bolt · Ctrl+A = เลือก Bolt ทั้งหมด · Esc = ล้าง
   คำนวณ: ตำแหน่งใหม่ = ตำแหน่งเดิม + Δ แล้วปัดเข้า Grid: x' = x₀ + round((x − x₀)/g_x)·g_x (x₀ = ศูนย์แผ่นสำหรับ Bolt, ศูนย์คอนกรีตสำหรับแผ่น)
   ใช้: window.PartSelect.{keys,set,toggle,clear,has,boxSelect,lassoSelect,moveBy,dragTo,snap,setGrid,grid,addBolt,delBolts,applySection}
   ========================================================================== */
(function(){
'use strict';
const $=id=>document.getElementById(id);
const LS={get:(k,d)=>{ try{ const v=localStorage.getItem(k); return v==null?d:JSON.parse(v); }catch(e){ return d; } },set:(k,v)=>{ try{ localStorage.setItem(k,JSON.stringify(v)); }catch(e){} }};
const r3=v=>Math.round(v*1000)/1000;
const G=Object.assign({gx:2.5,gy:2.5,show:true,snap:true,mode:'box'},LS.get('ps_grid_v1',{}));
const SETS={an:[],sp:[]};          // ชุดที่เลือก (ลำดับ = ลำดับที่เลือก ตัวสุดท้าย = ตัวหลัก)
let busy=0, eatUntil=0, lastApp='an';

/* ---------------- ชุดที่เลือก ---------------- */
function keys(app){ return SETS[app||'an'].slice(); }
function has(k,app){ return SETS[app||'an'].includes(k); }
function editorOf(app){ return app==='sp'?window.SupportEditor:window.AnchorEditor; }
function sync(app){ const ed=editorOf(app), S=SETS[app]; busy++;
  try{ const prim=S.length?S[S.length-1]:null; if(ed&&ed.select&&ed.sel!==prim) ed.select(prim); else repaint(app); }finally{ busy--; } repaint(app); bar(); }
function set(list,app){ app=app||'an'; SETS[app]=[...new Set((list||[]).filter(Boolean))]; lastApp=app; sync(app); }
function toggle(k,app){ app=app||'an'; if(!k) return; const S=SETS[app], i=S.indexOf(k); if(i>=0) S.splice(i,1); else S.push(k); lastApp=app; sync(app); }
function clear(app){ set([],app); }
function add(list,app){ app=app||'an'; set(SETS[app].concat(list),app); }

/* เมื่อหน้าอื่นเลือกชิ้นเดียว (คลิกปกติ / 3D / ตาราง) → ชุดที่เลือก = ชิ้นนั้น */
document.addEventListener('ae-select',e=>{ if(busy) return; const k=e.detail; SETS.an=k?(SETS.an.includes(k)?SETS.an.filter(x=>x!==k).concat(k):[k]):[]; repaint('an'); bar(); });
function hookSp(){ const ed=window.SupportEditor; if(!ed||!ed.onSelect||ed.__ps) return; ed.__ps=1;
  ed.onSelect(k=>{ if(busy) return; SETS.sp=k?(SETS.sp.includes(k)?SETS.sp.filter(x=>x!==k).concat(k):[k]):[]; repaint('sp'); }); }

/* ---------------- วาด: ไฮไลต์หลายชิ้น + Grid จุด ---------------- */
function spBar(){ const s=$('spSvg'); if(!s) return; let b=$('psSpBar');
  if(!b){ b=document.createElement('div'); b.id='psSpBar'; b.className='ps-spbar'; b.hidden=true; s.parentNode.insertBefore(b,s);
    b.addEventListener('click',e=>{ const t=e.target.closest('[data-psp]'); if(!t) return; if(t.dataset.psp==='sec'){ const n=applySection(); const m=b.querySelector('.ps-msg'); if(m) m.textContent=n?'ใช้หน้าตัดเดียวกันแล้ว '+n+' กลุ่ม':'ชิ้นที่เลือกใช้หน้าตัดกลุ่มเดียวกันอยู่แล้ว'; } else clear('sp'); }); }
  const S=SETS.sp, nm=S.filter(k=>/^mem:/.test(k)).length; b.hidden=S.length<2;
  if(!b.hidden) b.innerHTML=`<b>เลือก ${S.length} ชิ้น</b><span class="hint">${S.map(k=>k.replace(/^mem:/,'Member ').replace(/^plate:/,'แผ่น ').replace(/^mount:/,'จุดยึด ')).join(' · ')}</span>${nm>=2?'<button type="button" class="action-btn" data-psp="sec" data-tip="ใช้หน้าตัดเดียวกัน|ทุก Member ที่เลือกใช้ชนิด/ขนาดหน้าตัดเดียวกับชิ้นที่เลือกล่าสุด">🧩 ใช้หน้าตัดเดียวกัน</button>':''}<button type="button" class="action-btn" data-psp="clr">✖ ล้าง</button><span class="ps-msg"></span>`; }
function repaint(app){
  if(app==='sp'){ spBar(); const s=$('spSvg'); if(s){ s.querySelectorAll('.sp-mhit,.sp-phit,[data-spm-dbl]').forEach(el=>el.classList.toggle('ps-msel',SETS.sp.includes(keyOf(el,'sp')))); s.classList.toggle('sp-selon',SETS.sp.length>0); }
    v3('sp'); return; }
  ['diagram','dualPlan'].forEach(id=>{ const s=$(id); if(!s) return; s.querySelectorAll('.ae-hit [data-part]').forEach(el=>el.classList.toggle('ps-msel',SETS.an.includes(el.dataset.part))); });
  v3('an');
}
function v3(app){ const vs=[]; try{ if(app==='an'){ if(window.AnchorExt&&AnchorExt.viewer3D) vs.push(AnchorExt.viewer3D()); if(window.AnchorLayout&&AnchorLayout.dualViewer) vs.push(AnchorLayout.dualViewer()); }
  else if(window.SupportUI&&SupportUI._viewer3) vs.push(SupportUI._viewer3()); }catch(e){}
  vs.filter(Boolean).forEach(v=>{ v.msel=SETS[app].slice(); if(v.select) v.select(v.selected||null); }); }
/* เรียกจาก AnchorEditor.hitLayer หลังวาดชั้นคลิก: map = {W,H,sc} พิกัด cm → svg: X = 250 + x·sc, Y = 250 − y·sc */
function decorate(svg){ const m=svg&&svg.__aeMap; if(!m) return; svg.querySelectorAll('.ps-grid').forEach(x=>x.remove());
  svg.querySelectorAll('.ae-hit [data-part]').forEach(el=>el.classList.toggle('ps-msel',SETS.an.includes(el.dataset.part)));
  if(!G.show) return; const {W,H,sc}=m, o=gridOrigin('bolt:0'), X=x=>250+x*sc, Y=y=>250-y*sc;
  const gx=Math.max(0.1,G.gx), gy=Math.max(0.1,G.gy), nx=Math.ceil(W/gx)+2, ny=Math.ceil(H/gy)+2;
  if(nx*ny>9000) return;   // grid ละเอียดเกินไป ไม่วาด (ยัง snap ได้)
  let g='<g class="ps-grid" pointer-events="none">';
  const x0=o.x-Math.floor((o.x+W/2)/gx)*gx, y0=o.y-Math.floor((o.y+H/2)/gy)*gy;
  for(let x=x0;x<=W/2+1e-6;x+=gx) for(let y=y0;y<=H/2+1e-6;y+=gy) g+=`<circle cx="${X(x).toFixed(1)}" cy="${Y(y).toFixed(1)}" r="${Math.abs(x-o.x)<1e-6&&Math.abs(y-o.y)<1e-6?1.9:1.1}"/>`;
  g+='</g>'; const hit=svg.querySelector('.ae-hit'); if(hit) hit.insertAdjacentHTML('beforebegin',g); else svg.insertAdjacentHTML('beforeend',g); }

/* ---------------- Grid / Snap ---------------- */
function setGrid(o){ Object.assign(G,o||{}); G.gx=+G.gx>0?+G.gx:2.5; G.gy=+G.gy>0?+G.gy:2.5; LS.set('ps_grid_v1',G); paintAll(); bar(); }
function plateC(){ try{ const r=(typeof lastResult!=='undefined')?lastResult:null, p=r&&window.AnchorExt&&AnchorExt.plateGeom?AnchorExt.plateGeom(r):null; if(p) return {x:+p.cx||0,y:+p.cy||0}; }catch(e){} const pc=window.ANCHOR_PLATE_C; return pc?{x:+pc.x||0,y:+pc.y||0}:{x:0,y:0}; }
/* จุดกำเนิด Grid คงที่ (ไม่ขยับตาม Bolt): ศูนย์แผ่นที่ส่งมาจาก Support (ANCHOR_PLATE_C) หรือศูนย์คอนกรีต (0,0) */
function gridOrigin(k){ const pc=window.ANCHOR_PLATE_C; return (k==='plate'||!pc)?{x:0,y:0}:{x:+pc.x||0,y:+pc.y||0}; }
function snap(x,y,k){ if(!G.snap) return {x:r3(x),y:r3(y)}; const o=gridOrigin(k||'bolt:0');
  return {x:r3(o.x+Math.round((x-o.x)/G.gx)*G.gx), y:r3(o.y+Math.round((y-o.y)/G.gy)*G.gy)}; }

/* ---------------- Bolt / แผ่น: อ่าน-เขียนตารางพิกัด ---------------- */
function rows(){ return [...document.querySelectorAll('#coordTable tbody tr')]; }
function bolts(){ return rows().map(tr=>({x:parseFloat(tr.querySelector('.bx').value)||0,y:parseFloat(tr.querySelector('.by').value)||0})); }
function writeBolts(B){ const R=rows(); B.forEach((b,i)=>{ const tr=R[i]; if(!tr) return; tr.querySelector('.bx').value=r3(b.x); tr.querySelector('.by').value=r3(b.y); }); recalc(); }
function recalc(){ try{ if(typeof update==='function') update(); }catch(e){ console.error(e); } setTimeout(paintAll,0); }
function paintAll(){ try{ if(window.AnchorEditor&&AnchorEditor.select) { busy++; try{ AnchorEditor.select(AnchorEditor.sel); }finally{ busy--; } } }catch(e){} repaint('an'); }
function selBolts(){ return SETS.an.filter(k=>/^bolt:\d+$/.test(k)).map(k=>+k.split(':')[1]); }
/* ย้ายชุดที่เลือกด้วย Δ (cm) · แผ่นอยู่ในชุด = ย้ายแผ่น + Bolt ทุกดอกไปด้วย */
function moveBy(dx,dy){ dx=+dx||0; dy=+dy||0; if(!dx&&!dy) return false; const B=bolts(); if(!B.length) return false;
  const plate=SETS.an.includes('plate'), idx=plate?B.map((_,i)=>i):selBolts(); if(!idx.length) return false;
  idx.forEach(i=>{ B[i].x+=dx; B[i].y+=dy; });
  if(plate){ const pc=window.ANCHOR_PLATE_C; if(pc) window.ANCHOR_PLATE_C={x:r3((+pc.x||0)+dx),y:r3((+pc.y||0)+dy)}; }
  writeBolts(B); return true; }
/* ลากชิ้น k ไปที่ (x,y) cm → snap แล้วย้ายทั้งชุดด้วย Δ เดียวกัน */
function dragTo(k,x,y){ const p=posOf(k); if(!p) return false; const s=snap(x,y,k); return moveBy(s.x-p.x,s.y-p.y); }
function posOf(k){ if(k==='plate') return plateC(); const m=/^bolt:(\d+)$/.exec(k||''); if(!m) return null; return bolts()[+m[1]]||null; }
function addBolt(x,y){ const R=rows(); if(R.length>=16){ msg('สูงสุด 16 ดอก'); return null; }
  let p; if(isFinite(x)&&isFinite(y)) p=snap(x,y,'bolt:0');
  else { const o=gridOrigin('bolt:0'), B=bolts(), free=q=>!B.some(b=>Math.hypot(b.x-q.x,b.y-q.y)<0.5*Math.min(G.gx,G.gy));
    for(let r=0;r<30&&!p;r++) for(let i=-r;i<=r&&!p;i++) for(let j=-r;j<=r&&!p;j++){ if(Math.max(Math.abs(i),Math.abs(j))!==r) continue; const q={x:r3(o.x+i*G.gx),y:r3(o.y+j*G.gy)}; if(free(q)) p=q; } }
  if(!p||typeof boltRow!=='function') return null; const tb=document.querySelector('#coordTable tbody'); tb.appendChild(boltRow(p.x,p.y)); if(typeof renumberBolts==='function') renumberBolts();
  const k='bolt:'+(rows().length-1); recalc(); set([k],'an'); return k; }
function delBolts(){ const idx=selBolts().sort((a,b)=>b-a), R=rows(); if(!idx.length) return 0; if(R.length-idx.length<1){ msg('ต้องเหลือ Bolt อย่างน้อย 1 ดอก'); return 0; }
  idx.forEach(i=>R[i]&&R[i].remove()); if(typeof renumberBolts==='function') renumberBolts(); SETS.an=[]; recalc(); sync('an'); return idx.length; }
function selectAllBolts(){ set(rows().map((_,i)=>'bolt:'+i),'an'); }

/* ---------------- Support: ใช้หน้าตัดเดียวกันทุก Member ที่เลือก ---------------- */
function memGroup(id){ const l=window.SupportUI&&SupportUI._st&&SupportUI._st.last, m=l&&l.an.model.members.find(x=>x.id===id); return m&&m.group; }
function applySection(){ const ms=SETS.sp.filter(k=>/^mem:/.test(k)).map(k=>k.slice(4)); if(ms.length<2) return 0;
  const g0=memGroup(ms[ms.length-1]), t0=$('sp_t_'+g0), s0=$('sp_s_'+g0); if(!t0||!s0) return 0; let n=0;
  [...new Set(ms.slice(0,-1).map(memGroup))].filter(g=>g&&g!==g0).forEach(g=>{ const t=$('sp_t_'+g), s=$('sp_s_'+g); if(!t||!s) return;
    if(t.value!==t0.value){ t.value=t0.value; t.dispatchEvent(new Event('change',{bubbles:true})); }
    if(![...s.options].some(o=>o.value===s0.value)&&window.SupportUI&&SupportUI.ensureOpt) SupportUI.ensureOpt(s,s0.value);
    s.value=s0.value; s.dispatchEvent(new Event('change',{bubbles:true})); n++; });
  return n; }

/* ---------------- ตัวชี้: คลิกค้าง · ลากย้าย · กรอบ/Lasso ---------------- */
const CFG={
  an:{hit:'.ae-hit [data-part]',bg:k=>k==='concrete'||k==='plate',move:k=>k==='plate'||/^bolt:/.test(k)},
  sp:{hit:'.sp-mhit,.sp-phit,[data-spm-dbl]',bg:()=>false,move:()=>false}};
function keyOf(el,app){ if(!el) return null; if(app==='an') return el.dataset.part||null;
  if(el.classList.contains('sp-mhit')) return 'mem:'+el.dataset.mem; if(el.classList.contains('sp-phit')) return 'plate:'+el.dataset.plate;
  if(el.dataset&&el.dataset.spmDbl!=null) return 'mount:'+el.dataset.spmDbl; return null; }
function appOf(svg){ return svg&&svg.id==='spSvg'?'sp':'an'; }
function toUser(svg,e){ try{ const m=svg.getScreenCTM&&svg.getScreenCTM(); if(m&&svg.createSVGPoint){ const p=svg.createSVGPoint(); p.x=e.clientX; p.y=e.clientY; const q=p.matrixTransform(m.inverse()); return {x:q.x,y:q.y}; } }catch(_){}
  const r=svg.getBoundingClientRect(), vb=(svg.getAttribute('viewBox')||'0 0 500 500').split(/[\s,]+/).map(Number), k=Math.max(vb[2]/(r.width||vb[2]),vb[3]/(r.height||vb[3]));
  return {x:vb[0]+(e.clientX-r.left)*k, y:vb[1]+(e.clientY-r.top)*k}; }
function centerOf(el){ try{ if(el.getBBox){ const b=el.getBBox(); if(b&&(b.width||b.height)) return {x:b.x+b.width/2,y:b.y+b.height/2}; } }catch(_){}
  const a=n=>parseFloat(el.getAttribute(n))||0, t=el.tagName.toLowerCase();
  if(t==='circle'||t==='ellipse') return {x:a('cx'),y:a('cy')}; if(t==='line') return {x:(a('x1')+a('x2'))/2,y:(a('y1')+a('y2'))/2};
  if(t==='rect') return {x:a('x')+a('width')/2,y:a('y')+a('height')/2};
  const n=(el.getAttribute('d')||el.getAttribute('points')||'').match(/-?\d+(\.\d+)?/g); if(n&&n.length>=2){ let sx=0,sy=0,c=0; for(let i=0;i+1<n.length;i+=2){ sx+=+n[i]; sy+=+n[i+1]; c++; } return {x:sx/c,y:sy/c}; }
  const g=el.querySelector&&el.querySelector('circle,rect,line'); return g?centerOf(g):null; }
function inPoly(p,P){ let c=false; for(let i=0,j=P.length-1;i<P.length;j=i++){ const a=P[i], b=P[j]; if(((a.y>p.y)!==(b.y>p.y))&&(p.x<(b.x-a.x)*(p.y-a.y)/(b.y-a.y)+a.x)) c=!c; } return c; }
/* เลือกด้วยกรอบ/Lasso ในพิกัด svg — ชิ้นถูกเลือกเมื่อจุดศูนย์กลางอยู่ในขอบเขต · คอนกรีตต้องอยู่ทั้งก้อน */
function hitsIn(svg,test){ const app=appOf(svg), out=[]; svg.querySelectorAll(CFG[app].hit).forEach(el=>{ const k=keyOf(el,app); if(!k||out.includes(k)) return;
  if(k==='concrete'){ const a=n=>parseFloat(el.getAttribute(n))||0, c=[[a('x'),a('y')],[a('x')+a('width'),a('y')],[a('x'),a('y')+a('height')],[a('x')+a('width'),a('y')+a('height')]]; if(c.every(([x,y])=>test({x,y}))) out.push(k); return; }
  const c=centerOf(el); if(c&&test(c)) out.push(k); }); return out; }
function boxSelectSvg(svg,a,b,addMode){ const x0=Math.min(a.x,b.x), x1=Math.max(a.x,b.x), y0=Math.min(a.y,b.y), y1=Math.max(a.y,b.y);
  const ks=hitsIn(svg,p=>p.x>=x0&&p.x<=x1&&p.y>=y0&&p.y<=y1), app=appOf(svg); if(addMode) add(ks,app); else set(ks,app); return ks; }
function lassoSelectSvg(svg,P,addMode){ const ks=hitsIn(svg,p=>inPoly(p,P)), app=appOf(svg); if(addMode) add(ks,app); else set(ks,app); return ks; }
/* API ในหน่วย cm (ผังแปลน Anchor) */
function cm2u(svg,p){ const m=svg.__aeMap; return {x:250+p.x*m.sc,y:250-p.y*m.sc}; }
function planSvg(){ const a=$('dualPlan'), b=$('diagram'); return (a&&a.__aeMap&&a.querySelector('.ae-hit'))?a:b; }
function boxSelect(x0,y0,x1,y1,addMode){ const s=planSvg(); if(!s||!s.__aeMap) return []; return boxSelectSvg(s,cm2u(s,{x:x0,y:y0}),cm2u(s,{x:x1,y:y1}),addMode); }
function lassoSelect(P,addMode){ const s=planSvg(); if(!s||!s.__aeMap) return []; return lassoSelectSvg(s,P.map(p=>cm2u(s,{x:p[0]!=null?p[0]:p.x,y:p[1]!=null?p[1]:p.y})),addMode); }

let D=null;   // สถานะตัวชี้ปัจจุบัน
const NS='http://www.w3.org/2000/svg';
/* v2.15.3 เลื่อนรูป 2D ทั้งกรอบ: กดค้าง (ไม่ขยับ) แล้วลาก · ปุ่มกลางเมาส์ลาก · โหมด ✋ · นิ้วลาก — เลื่อนด้วย CSS translate จึงคงอยู่แม้ภาพวาดใหม่ */
const PAN=new WeakMap();
function panOf(svg){ return PAN.get(svg)||{x:0,y:0}; }
function vbArr(v){ const a=String(v||'').trim().split(/[\s,]+/).map(Number); return a.length===4&&a.every(isFinite)?a:null; }
function pzScale(svg,b){ let w=0,h=0; try{ const r=svg.getBoundingClientRect(); w=r.width; h=r.height; }catch(_){} return (w>0&&h>0)?Math.max(b[2]/w,b[3]/h):1; }
/* เลื่อนด้วย viewBox (ภาพอยู่ในกรอบเดิม ไม่ทับแถบเครื่องมือ) · จำ viewBox ฐานไว้ที่ svg.__pzBase — โค้ดอื่นที่เขียน viewBox ใหม่ → รับเป็นฐานใหม่แล้วเลื่อนต่อ */
function panApply(svg){ const p=panOf(svg), on=Math.abs(p.x)+Math.abs(p.y)>0.5;
  if(svg.__pzBase==null) svg.__pzBase=svg.getAttribute('viewBox');
  const b=vbArr(svg.__pzBase);
  if(b){ const k=pzScale(svg,b), v=on?`${(b[0]-p.x*k).toFixed(2)} ${(b[1]-p.y*k).toFixed(2)} ${b[2]} ${b[3]}`:svg.__pzBase; svg.__pzOwn=v; if(svg.getAttribute('viewBox')!==v) svg.setAttribute('viewBox',v); }
  if(!svg.__pzObs&&typeof MutationObserver!=='undefined'){ svg.__pzObs=new MutationObserver(()=>{ const cur=svg.getAttribute('viewBox'); if(cur===svg.__pzOwn) return; svg.__pzBase=cur; const q=panOf(svg); if(Math.abs(q.x)+Math.abs(q.y)>0.5) panApply(svg); }); svg.__pzObs.observe(svg,{attributes:true,attributeFilter:['viewBox']}); }
  svg.classList.toggle('pz-on',on);
  const h=svg.parentElement; if(h){ let bt=h.querySelector(':scope > .pz-reset');
    if(on&&!bt){ try{ if(getComputedStyle(h).position==='static') h.style.position='relative'; }catch(_){}
      bt=document.createElement('button'); bt.type='button'; bt.className='pz-reset'; bt.textContent='⟲ จัดรูปกลับที่เดิม'; bt.title='เลื่อนรูปกลับตำแหน่งเดิม'; bt.addEventListener('click',ev=>{ ev.stopPropagation(); panReset(svg); }); h.appendChild(bt); }
    else if(!on&&bt) bt.remove(); } }
function pzBase(svg){ return svg&&svg.__pzBase!=null?svg.__pzBase:(svg?svg.getAttribute('viewBox'):null); }
function panBy(svg,dx,dy){ if(!svg) return; const p=panOf(svg); p.x+=dx; p.y+=dy; PAN.set(svg,p); panApply(svg); return [p.x,p.y]; }
function panReset(svg){ if(!svg) return; PAN.set(svg,{x:0,y:0}); panApply(svg); }
function down(e){ const svg=e.currentTarget, app=appOf(svg), C=CFG[app]; lastApp=app;
  if(e.button===1){ e.preventDefault&&e.preventDefault(); D={svg,app,k:null,mode:'pan',c0:{x:e.clientX,y:e.clientY},last:{x:e.clientX,y:e.clientY},pts:[],pid:e.pointerId}; svg.classList.add('ps-busy'); try{ svg.setPointerCapture&&svg.setPointerCapture(e.pointerId); }catch(_){} return; }
  if(e.button>0) return;
  const h=e.target.closest&&e.target.closest(CFG[app].hit), k=keyOf(h,app), add_=e.ctrlKey||e.metaKey||e.shiftKey;
  const touch=e.pointerType==='touch';
  D={svg,app,k,add:add_,p0:toUser(svg,e),c0:{x:e.clientX,y:e.clientY},last:{x:e.clientX,y:e.clientY},mode:null,pts:[],lasso:e.altKey?G.mode!=='lasso':G.mode==='lasso',held:false,touch,forcePan:G.mode==='pan'||(touch&&G.mode!=='lasso')};
  if(k&&C.move(k)&&(has(k,app)||!C.bg(k))&&!D.forcePan) D.canMove=true;
  const movable=k&&C.move(k)&&(has(k,app)||!C.bg(k));
  D.t=setTimeout(()=>{ if(!D||D.mode) return; D.held=true;
    if(movable&&(D.canMove||touch)){ D.canMove=true; D.forcePan=false; if(D.add){ if(!has(k,app)) add([k],app); } else if(!has(k,app)) set([k],app); eatUntil=Date.now()+700; svg.classList.add('ps-hold'); }
    else { D.panReady=true; svg.classList.add('ps-panready'); } },movable?450:PartSelect.holdMs);
  D.pid=e.pointerId; }   // v2.9.9 ไม่จับ pointer ตอนกด (Chrome จะส่ง click ไปที่ svg แทนชิ้นส่วน → คลิกเลือกไม่ติด) — จับเมื่อเริ่มลากเท่านั้น
function move(e){ if(!D||D.svg!==e.currentTarget) return; const p=toUser(D.svg,e);
  if(!D.mode){ if(Math.hypot(e.clientX-D.c0.x,e.clientY-D.c0.y)<5) return; clearTimeout(D.t);
    if(D.panReady||D.forcePan){ D.mode='pan'; }
    else if(D.canMove){ D.mode='drag'; if(!has(D.k,D.app)){ if(D.add) add([D.k],D.app); else set([D.k],D.app); } }
    else { D.mode=D.lasso?'lasso':'box'; D.el=document.createElementNS(NS,D.lasso?'polygon':'rect'); D.el.setAttribute('class','ps-band'); D.svg.appendChild(D.el); }
    D.svg.classList.add('ps-busy'); if(D.svg.setPointerCapture&&D.pid!=null){ try{ D.svg.setPointerCapture(D.pid); }catch(_){} } }
  e.preventDefault&&e.preventDefault();
  if(D.mode==='pan'){ panBy(D.svg,e.clientX-D.last.x,e.clientY-D.last.y); D.last={x:e.clientX,y:e.clientY}; tip(D.svg,''); return; }
  if(D.mode==='drag'){ const m=D.svg.__aeMap; if(!m) return; const p0=posOf(D.k); if(!p0) return;
    const s=snap(p0.x+(p.x-D.p0.x)/m.sc,p0.y-(p.y-D.p0.y)/m.sc,D.k); D.to=s; const du=(s.x-p0.x)*m.sc, dv=-(s.y-p0.y)*m.sc;
    D.svg.querySelectorAll('.ae-hit [data-part]').forEach(el=>{ const kk=el.dataset.part; const on=SETS.an.includes('plate')?(kk==='plate'||/^bolt:/.test(kk)):SETS.an.includes(kk)&&/^bolt:/.test(kk); if(on) el.setAttribute('transform',`translate(${du.toFixed(2)},${dv.toFixed(2)})`); });
    tip(D.svg,`${D.k==='plate'?'แผ่น':'Bolt #'+(+D.k.split(':')[1]+1)} → X ${s.x} · Y ${s.y} cm (Δ ${r3(s.x-p0.x)}, ${r3(s.y-p0.y)})`); }
  else if(D.mode==='box'){ const x=Math.min(p.x,D.p0.x), y=Math.min(p.y,D.p0.y); D.el.setAttribute('x',x); D.el.setAttribute('y',y); D.el.setAttribute('width',Math.abs(p.x-D.p0.x)); D.el.setAttribute('height',Math.abs(p.y-D.p0.y)); D.p1=p; }
  else if(D.mode==='lasso'){ D.pts.push(p); D.el.setAttribute('points',[D.p0].concat(D.pts).map(q=>q.x.toFixed(1)+','+q.y.toFixed(1)).join(' ')); } }
function up(e){ if(!D) return; const d=D; D=null; clearTimeout(d.t); d.svg.classList.remove('ps-busy','ps-hold','ps-panready');
  if(!d.mode&&d.panReady&&d.k){ if(d.add){ if(!has(d.k,d.app)) add([d.k],d.app); } else if(!has(d.k,d.app)) set([d.k],d.app); eatUntil=Date.now()+700; } if(d.el) d.el.remove(); tip(d.svg,'');
  if(d.mode) eatUntil=Date.now()+400;
  if(d.mode==='drag'){ d.svg.querySelectorAll('.ae-hit [transform]').forEach(el=>el.removeAttribute('transform')); if(d.to) dragTo(d.k,d.to.x,d.to.y); }
  else if(d.mode==='box'&&d.p1) boxSelectSvg(d.svg,d.p0,d.p1,d.add);
  else if(d.mode==='lasso'&&d.pts.length>2) lassoSelectSvg(d.svg,[d.p0].concat(d.pts),d.add); }
function tip(svg,t){ let el=svg.querySelector('.ps-tip'); if(!t){ if(el) el.remove(); return; } if(!el){ el=document.createElementNS(NS,'text'); el.setAttribute('class','ps-tip'); el.setAttribute('x','10'); el.setAttribute('y','18'); svg.appendChild(el); } el.textContent=t; }
/* เรียกจากตัวจัดการคลิกของหน้าแก้ไข: คืน true = กินคลิกนี้แล้ว */
function onClick(e,k,app){ app=app||'an'; lastApp=app; if(e.type!=='click') return false;
  if(Date.now()<eatUntil){ eatUntil=0; return true; }
  if(e.ctrlKey||e.metaKey||e.shiftKey){ if(k) toggle(k,app); return true; }
  return false; }
function wire(svg){ if(!svg||svg.dataset.ps) return; svg.dataset.ps='1'; svg.addEventListener('pointerdown',down); svg.addEventListener('pointermove',move); svg.addEventListener('pointerup',up); svg.addEventListener('pointercancel',up); svg.style.touchAction='pinch-zoom'; svg.addEventListener('auxclick',e=>{ if(e.button===1) e.preventDefault(); }); }

/* ---------------- แถบคำสั่ง (ผัง Anchor) ---------------- */
function msg(t){ const m=$('psMsg'); if(m){ m.textContent=t; clearTimeout(msg.t); msg.t=setTimeout(()=>{ if(m.textContent===t) m.textContent=''; },3500); } }
function bar(){ const host=$('dualTools'); if(!host) return; let b=$('psBar');
  if(!b){ b=document.createElement('div'); b.id='psBar'; b.className='ps-bar'; b.setAttribute('role','toolbar'); b.setAttribute('aria-label','เครื่องมือเลือก/ย้ายชิ้นส่วน');
    b.innerHTML=`<span class="ps-g"><button type="button" data-ps="mode|pan" data-tip="เลื่อนรูป (Pan)|ลากเพื่อเลื่อนรูปทั้งกรอบ · ทุกโหมด: กดค้างที่พื้นที่ว่าง/คอนกรีต ~0.3 วิ แล้วลาก หรือกดล้อเมาส์ลาก = เลื่อนรูป">✋ เลื่อน</button><button type="button" data-ps="pzreset" data-tip="จัดรูปกลับที่เดิม|ยกเลิกการเลื่อนรูปทั้งผัง 2D">⟲</button><button type="button" data-ps="mode|box" data-tip="เลือกด้วยกรอบ|ลากบนพื้นที่ว่าง = กรอบสี่เหลี่ยม เลือกทุกชิ้นที่อยู่ในกรอบ · Ctrl ค้าง = เพิ่มเข้าชุด">▭ กรอบ</button><button type="button" data-ps="mode|lasso" data-tip="เลือกแบบอิสระ (Lasso)|ลากวาดเส้นรอบชิ้นส่วนที่ต้องการ · หรือกด Alt ค้างขณะลาก">➰ อิสระ</button></span>
      <span class="ps-g"><label class="ps-ck" data-tip="แสดง Grid จุด|จุดตามระยะ Grid X, Y นับจากศูนย์แผ่น"><input type="checkbox" id="psShow"> ⠿ Grid</label><label>X <input type="number" id="psGx" step="0.5" min="0.1"> </label><label>Y <input type="number" id="psGy" step="0.5" min="0.1"> cm</label><label class="ps-ck" data-tip="Snap|ลากย้ายแล้วตำแหน่งปัดเข้าจุด Grid ที่ใกล้ที่สุด"><input type="checkbox" id="psSnap"> 🧲 Snap</label></span>
      <span class="ps-g"><b id="psCnt"></b><button type="button" data-ps="all" data-tip="เลือก Bolt ทั้งหมด (Ctrl+A)">⊞ ทั้งหมด</button><button type="button" data-ps="add" data-tip="เพิ่ม Bolt|ที่จุด Grid ว่างใกล้ศูนย์แผ่นที่สุด">➕ Bolt</button><button type="button" data-ps="del" data-tip="ลบ Bolt ที่เลือก (Delete)">🗑 ลบ</button><button type="button" data-ps="clr" data-tip="ล้างการเลือก (Esc)">✖</button></span>
      <span class="ps-g"><label>ΔX <input type="number" id="psDx" step="0.5" value="0"></label><label>ΔY <input type="number" id="psDy" step="0.5" value="0"></label><button type="button" data-ps="mv" data-tip="ย้ายชิ้นที่เลือกตามระยะ ΔX, ΔY (cm) · พิมพ์สูตรได้">↔ ย้าย</button></span>
      <span class="ps-msg" id="psMsg" role="status"></span>`;
    host.appendChild(b);
    b.addEventListener('click',e=>{ const t=e.target.closest('[data-ps]'); if(!t) return; const [a,v]=t.dataset.ps.split('|');
      if(a==='mode') setGrid({mode:v}); else if(a==='all') selectAllBolts(); else if(a==='add'){ const k=addBolt(); if(k) msg('เพิ่ม Bolt #'+(+k.split(':')[1]+1)); }
      else if(a==='del'){ const n=delBolts(); if(n) msg('ลบ Bolt '+n+' ดอก'); } else if(a==='clr') clear('an'); else if(a==='pzreset'){ ['diagram','dualPlan'].forEach(id=>panReset($(id))); msg('จัดรูปกลับที่เดิมแล้ว'); }
      else if(a==='mv'){ if(!moveBy(parseFloat($('psDx').value),parseFloat($('psDy').value))) msg('เลือก Bolt หรือแผ่นก่อน แล้วป้อน ΔX / ΔY'); } });
    b.addEventListener('change',e=>{ const t=e.target; if(t.id==='psShow') setGrid({show:t.checked}); else if(t.id==='psSnap') setGrid({snap:t.checked}); else if(t.id==='psGx') setGrid({gx:parseFloat(t.value)}); else if(t.id==='psGy') setGrid({gy:parseFloat(t.value)}); }); }
  else if(b.parentNode!==host) host.appendChild(b);
  const sv=(id,v)=>{ const el=$(id); if(el&&el!==document.activeElement) el.value=v; };
  $('psShow').checked=!!G.show; $('psSnap').checked=!!G.snap; sv('psGx',G.gx); sv('psGy',G.gy);
  b.querySelectorAll('[data-ps^="mode|"]').forEach(x=>x.classList.toggle('on',x.dataset.ps==='mode|'+G.mode));
  const nb=selBolts().length, n=SETS.an.length; $('psCnt').textContent=n?`เลือก ${n} ชิ้น${nb?` (Bolt ${nb})`:''}`:'ยังไม่เลือก'; }

/* ---------------- คีย์ลัด ---------------- */
document.addEventListener('keydown',e=>{ const t=e.target; if(t&&t.closest&&t.closest('input,select,textarea,[contenteditable="true"]')) return;
  if(lastApp!=='an') return; const an=$('anchorApp'); if(an&&(an.hidden||getComputedStyle(an).display==='none')&&!(window.AnchorEditor&&AnchorEditor.isOpen)) return;
  if((e.ctrlKey||e.metaKey)&&(e.key==='a'||e.key==='A')&&$('dualPlan')){ e.preventDefault(); selectAllBolts(); return; }
  if(!SETS.an.length) return;
  const st={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,1],ArrowDown:[0,-1]}[e.key];
  if(st){ e.preventDefault(); const f=e.shiftKey?5:1; moveBy(st[0]*G.gx*f,st[1]*G.gy*f); return; }
  if(e.key==='Delete'||e.key==='Backspace'){ if(selBolts().length){ e.preventDefault(); delBolts(); } return; }
  if(e.key==='Escape') clear('an'); });

function init(){ ['diagram','dualPlan','spSvg'].forEach(id=>wire($(id))); hookSp(); bar(); }
if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',()=>setTimeout(init,0)); else setTimeout(init,0);
setInterval(()=>{ ['diagram','dualPlan','spSvg'].forEach(id=>wire($(id))); hookSp(); if(!$('psBar')) bar(); },1500);

window.PartSelect={keys,set,toggle,clear,has,add,boxSelect,lassoSelect,boxSelectSvg,lassoSelectSvg,moveBy,dragTo,snap,setGrid,get grid(){ return Object.assign({},G); },addBolt,delBolts,selectAllBolts,applySection,onClick,decorate,repaint,init,_down:down,_move:move,_up:up,holdMs:320,panBy,panReset,panOf,pzBase};
})();
