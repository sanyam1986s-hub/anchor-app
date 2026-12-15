/* ==========================================================================
   SUPPORT LOADS v1.0 (v2.5) — Load Case · Load Combination · แรงบน Member แบบ ETABS
   - Load Case (Load Pattern): D, L (คงที่) + W ลม, E แผ่นดินไหว, อื่น ๆ — เพิ่ม/แก้/ลบได้
   - Load Combination: เลือกเป็นชุดสำเร็จรูป ASCE 7-22 LRFD / ASD หรือ กฎกระทรวง พ.ศ. 2566
     ใช้ชุดนี้ (แทนที่) หรือ ต่อท้าย · สร้าง ± ของ W/E อัตโนมัติ · แก้ตัวคูณรายแถว · คัดลอก/ลบ
   - แรงบน Member: แรงจุด P (kg) และแรงแผ่สม่ำเสมอ U (kg/m) บางช่วง a–b
     ทิศ G (แรงโน้มถ่วง +ลง) / GX / GY (แกนโลก) / 1 (ตามแกน Member) / 2 (ตั้งฉาก Member)
     ระยะแบบสัมพัทธ์ (0–1 ของความยาว) หรือ ระยะจริง (cm จากปลาย i)
   - ป้อนได้ 2 ทาง: ตาราง และ กดที่ Member ในรูป 2D → หน้าต่างป้อนแรง
     ตัวเลือกแบบ ETABS: เพิ่มต่อจากเดิม / แทนที่ของเดิม (Case เดียวกัน) / ลบของเดิม
   - ลบแล้วย้อนกลับได้ (↶) ไม่ใช้ confirm()
   ใช้ซ้ำ: SupportLoads.part(tpl) → {cases, combos(ขยายแล้ว), mloads}
           SupportLoads.svg(cfg,model,X,Y,comboId) → สัญลักษณ์แรง + เส้นกดเลือก Member
   ========================================================================== */
(function(){
'use strict';
const SE=window.SupportEngine; if(!SE) return;
const KEY='spLoadDefs_v25';
const $=id=>document.getElementById(id);
const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const clone=o=>JSON.parse(JSON.stringify(o));
const DIRS=[['G','G — แรงโน้มถ่วง (+ลง)'],['GX','GX — แกนโลก X (+ขวา)'],['GY','GY — แกนโลก Y (+ขึ้น)'],['L1','1 — ตามแกน Member (i→j)'],['L2','2 — ตั้งฉาก Member']];
const TYPES=[['P','แรงจุด (Point) kg'],['U','แรงแผ่สม่ำเสมอ (Uniform) kg/m']];
const MODES=[['add','เพิ่มต่อจากเดิม (Add to existing)'],['replace','แทนที่ของเดิม (Replace existing)'],['delete','ลบของเดิม (Delete existing)']];
const CASE_COL={dead:'#6b7a8f',live:'#1f6feb',wind:'#0f9d58',seismic:'#c0392b',other:'#8e44ad'};

/* ---------------- state ---------------- */
function fresh(){ const _m=(document.getElementById('sp_method')||{}).value||'ASD89', _a=(document.getElementById('sp_aset')||{}).value||'TH', _k='M:'+_m+':'+_a; const K0=SE.COMBO_SETS[_k]?_k:(SE.COMBO_SETS['M:ASD89:TH']?'M:ASD89:TH':'ASCE7-LRFD'); return {v:1,set:K0,rev:true,cases:clone(SE.LOAD_CASES),combos:clone(SE.COMBO_SETS[K0].list).map(c=>Object.assign(c,{on:true})),ml:{}}; }
let S=load(), undo=[], tab='combo', model=null, tpl='T1';
function load(){ try{ const o=JSON.parse(localStorage.getItem(KEY)||'null'); if(o&&o.v===1&&Array.isArray(o.cases)&&Array.isArray(o.combos)) return Object.assign(fresh(),o); }catch(e){} return fresh(); }
function save(){ try{ localStorage.setItem(KEY,JSON.stringify(S)); }catch(e){} }
function snap(){ undo.push(JSON.stringify(S)); if(undo.length>30) undo.shift(); }
function changed(redraw){ save(); if(redraw!==false) render(); if(window.SupportUI) SupportUI.schedule(); }
const MLs=()=>(S.ml[tpl]=S.ml[tpl]||[]);
const caseOf=id=>S.cases.find(c=>c.id===id);

/* ---------------- part for analysis ---------------- */
function part(t,ext){
  tpl=t||tpl;
  const ml=(S.ml[tpl]||[]).filter(m=>caseOf(m.case)&&(+m.val||0)!==0);
  /* v2.10.0 แรงจุดแบบ E (Sway Fpw) / W ที่จุดรับท่อ เปิดชุดผสมที่มี E/W ด้วย */
  const has=k=>ml.some(m=>m.case===k)||!!(ext&&ext[k]);
  let combos=SE.expandCombos(S.combos,{cases:S.cases,hasLoad:has,rev:S.rev});
  // ต้องมีชุดกำลังประลัยและชุดใช้งานอย่างน้อยอย่างละ 1 ชุด
  if(!combos.some(c=>c.ult)) combos.unshift(...SE.expandCombos([{id:'U2',f:{D:1.2,L:1.6},type:'ult',ref:'ASCE 7 2.3.1(2) (เติมให้อัตโนมัติ)'}],{cases:S.cases}));
  if(!combos.some(c=>!c.ult)) combos.push(...SE.expandCombos([{id:'S',f:{D:1,L:1},type:'serv',ref:'D+L (เติมให้อัตโนมัติ)'}],{cases:S.cases}));
  return {cases:S.cases,combos,mloads:ml};
}

/* ---------------- drawing on the 2D model ---------------- */
function worldDir(dir,m,md){ const a=md.nodes.find(n=>n.id===m.i), b=md.nodes.find(n=>n.id===m.j); const L=Math.hypot(b.x-a.x,b.y-a.y)||1, c=(b.x-a.x)/L, s=(b.y-a.y)/L;
  return dir==='G'?[0,-1]:dir==='GX'?[1,0]:dir==='GY'?[0,1]:dir==='L1'?[c,s]:[-s,c]; }
function svg(cfg,md,X,Y,comboId){
  let g='<g class="sp-mloads">';
  const nd=id=>md.nodes.find(n=>n.id===id);
  const list=(S.ml[cfg.tpl]||[]).filter(m=>caseOf(m.case));
  list.forEach((ml,k)=>{
    const m=md.members.find(x=>x.id===ml.member); if(!m) return;
    const a=nd(m.i), b=nd(m.j), L=Math.hypot(b.x-a.x,b.y-a.y); if(!L) return;
    const col=CASE_COL[(caseOf(ml.case)||{}).type]||'#555', v=+ml.val||0; if(!v) return;
    let [dx,dy]=worldDir(ml.dir||'G',m,md); if(v<0){ dx=-dx; dy=-dy; }
    const sx=dx, sy=-dy;   // screen direction
    const at=x=>{ const t=x/L; return [X(a.x+(b.x-a.x)*t), Y(a.y+(b.y-a.y)*t)]; };
    const pos=q=>ml.rel?(+q||0)*L:(+q||0);
    const unit=ml.type==='P'?'kg':'kg/m';
    if(ml.type==='P'){
      const [px,py]=at(Math.min(L,Math.max(0,pos(ml.a))));
      g+=`<line x1="${px-sx*44}" y1="${py-sy*44}" x2="${px-sx*4}" y2="${py-sy*4}" stroke="${col}" stroke-width="2.2" marker-end="url(#spAr_${(caseOf(ml.case)||{}).type||'other'})"/>`;
      /* v2.9.7 ป้ายแรงจุดบน Member วางด้านซ้ายลูกศรแนวดิ่ง (ไม่ทับป้ายแรงที่ node เช่น P = … kg ทางขวา) */ const vtl=Math.abs(sx)<0.3;
      g+=`<text x="${vtl?px-6:px-sx*50}" y="${vtl?py-sy*30:py-sy*50-3}" class="sp-mlt" fill="${col}" text-anchor="${vtl?'end':'middle'}">${esc(ml.case)} ${Math.abs(v)} ${unit}</text>`;
    }else{
      const xa=Math.max(0,pos(ml.a)), xb=Math.min(L,ml.b===''||ml.b==null?L:pos(ml.b)); if(xb<=xa) return;
      const n=Math.max(2,Math.round((xb-xa)/L*7)); let top='';
      for(let i=0;i<=n;i++){ const [px,py]=at(xa+(xb-xa)*i/n); g+=`<line x1="${px-sx*26}" y1="${py-sy*26}" x2="${px-sx*4}" y2="${py-sy*4}" stroke="${col}" stroke-width="1.4" marker-end="url(#spAr_${(caseOf(ml.case)||{}).type||'other'})"/>`; top+=(i?'L':'M')+(px-sx*26)+','+(py-sy*26); }
      g+=`<path d="${top}" stroke="${col}" stroke-width="1.6" fill="none"/>`;
      const [mx,my]=at((xa+xb)/2); g+=`<text x="${mx-sx*34}" y="${my-sy*34-2}" class="sp-mlt" fill="${col}" text-anchor="middle">${esc(ml.case)} ${Math.abs(v)} ${unit}</text>`;
    }
  });
  g+='</g><defs>'+Object.entries(CASE_COL).map(([k,c])=>`<marker id="spAr_${k}" markerWidth="7" markerHeight="7" refX="6" refY="3.5" orient="auto"><path d="M0,0 L7,3.5 L0,7 z" fill="${c}"/></marker>`).join('')+'</defs>';
  // v2.5.1 ชิ้นส่วนที่เลือก (ชมพูทึบ) + เส้นโปร่งใสสำหรับคลิกเลือก Member / แผ่นยึด
  const SEL=window.SupportEditor?SupportEditor.sel:null, ED=!!window.SupportEditor, MS=window.PartSelect?PartSelect.keys('sp'):[], isS=k=>SEL===k||MS.includes(k);
  md.members.forEach(m=>{ if(!isS('mem:'+m.id)) return; const a=nd(m.i), b=nd(m.j);
    g+=`<line class="sp-hsel" x1="${X(a.x)}" y1="${Y(a.y)}" x2="${X(b.x)}" y2="${Y(b.y)}" stroke="#e0218a" stroke-width="10" stroke-linecap="round"/>`; });
  const LL=window.SupportUI&&SupportUI._st&&SupportUI._st.last, MG=LL&&LL.pcs&&LL.pcs[0]&&LL.pcs[0].merged?LL.pcs[0]:null;
  if(MG){ const on=isS('plate:'+MG.node), y1=Y(MG.pl.yc+MG.pl.N/2), y2=Y(MG.pl.yc-MG.pl.N/2), yt=Math.min(y1,y2), hh=Math.max(20,Math.abs(y2-y1));
    g+=`<rect class="sp-phit sp-pmerge${on?' sp-hsel':''}" data-plate="${esc(MG.node)}" x="${X(0)-14}" y="${yt}" width="14" height="${hh}" rx="2" fill="${on?'#e0218a':'rgba(111,66,193,.30)'}" stroke="${on?'#8a0f52':'#6f42c1'}" stroke-width="1.4"><title>${esc(MG.label)} ${MG.pl.B}×${MG.pl.N}×${(MG.pl.tp*10).toFixed(0)} มม. — คลิก = เลือก · ดับเบิลคลิก = แก้ไขเต็มจอ</title></rect><text x="${X(0)-18}" y="${yt+hh/2}" class="sp-mid" text-anchor="end">🔗 แผ่นรวม</text>`; }
  (md.plates||[]).forEach(p=>{ if(MG) return; const n=nd(p.node); if(!n) return; const wl=p.face==='wall', w=wl?12:44, h=wl?44:12, x=X(n.x)-(wl?w:w/2), y=Y(n.y)-(wl?h/2:0);
    const on=isS('plate:'+p.node);
    g+=`<rect class="sp-phit${on?' sp-hsel':''}" data-plate="${esc(p.node)}" x="${x}" y="${y}" width="${w}" height="${h}" rx="2" fill="${on?'#e0218a':'rgba(96,112,132,.28)'}" stroke="${on?'#8a0f52':'#46586e'}" stroke-width="1.2"><title>${esc(p.label||('แผ่นยึดจุด '+p.node))} — คลิก = เลือก · ดับเบิลคลิก = แก้ไขเต็มจอ</title></rect>`; });
    // v2.5.5 สัญลักษณ์จุดต่อ Bolt — ดับเบิลคลิก = popup รูปแบบ Bolt
  (md.joints||[]).forEach(j=>{ const n=nd(j.node); if(!n||!window.SupportJoint) return; const cx=X(n.x)+16, cy=Y(n.y)-18;
    g+=`<g class="sp-jhit" data-joint="${esc(j.node)}"><circle cx="${cx}" cy="${cy}" r="11" fill="#fff6d6" stroke="#b7791f" stroke-width="1.6"/><polygon points="${[0,1,2,3,4,5].map(k=>`${cx+6*Math.cos(k*Math.PI/3)},${cy+6*Math.sin(k*Math.PI/3)}`).join(' ')}" fill="#7a5a12"/><circle cx="${cx}" cy="${cy}" r="2.4" fill="#fff6d6"/><title>จุดต่อ Bolt ที่ ${esc(j.node)} — ดับเบิลคลิก = เลือกรูปแบบ Bolt / ป้อน/แก้ค่าและพิกัด (popup 2 ขั้น)</title></g>`; });
  md.members.forEach(m=>{ const a=nd(m.i), b=nd(m.j);
    g+=`<line class="sp-mhit" data-mem="${esc(m.id)}" x1="${X(a.x)}" y1="${Y(a.y)}" x2="${X(b.x)}" y2="${Y(b.y)}" stroke="transparent" stroke-width="18"><title>Member ${esc(m.id)} — ${ED?'คลิก = เลือก · ดับเบิลคลิก = แก้ไขเต็มจอ (หน้าตัด + แรงบน Member)':'กดเพื่อป้อนแรงบน Member'}</title></line>`;
    g+=`<text x="${(X(a.x)+X(b.x))/2+8}" y="${(Y(a.y)+Y(b.y))/2+16}" class="sp-mid">${esc(m.id)}</text>`; });
  return g;
}

/* ---------------- card ---------------- */
function members(){ return model?model.members.map(m=>m.id):[]; }
function mount(){
  const host=$('spLoadDefs'); if(!host||host.dataset.on) return !!host;
  host.dataset.on='1'; host.className='card sp-ldcard';
  host.addEventListener('click',onClick); host.addEventListener('change',onEdit);
  host.addEventListener('input',e=>{ e.stopPropagation(); });
  const svgEl=$('spSvg'); if(svgEl&&!svgEl.dataset.mhit){ svgEl.dataset.mhit='1'; svgEl.addEventListener('click',e=>{ if(window.SupportEditor) return; const h=e.target.closest('.sp-mhit'); if(h) openPop(h.dataset.mem); }); }
  return true;
}
function caseOpts(sel){ return S.cases.map(c=>`<option value="${esc(c.id)}" ${c.id===sel?'selected':''}>${esc(c.id)}</option>`).join(''); }
function opt(list,sel){ return list.map(([v,t])=>`<option value="${v}" ${String(v)===String(sel)?'selected':''}>${t}</option>`).join(''); }
function render(){
  const host=$('spLoadDefs'); if(!host) return;
  const tabs=[['combo','🧮 Load Combination'],['case','🗂️ Load Case'],['mload','➡️ แรงบน Member']];
  let h=`<h2>1ก. Load Case · Load Combination · แรงบน Member (แบบ ETABS)</h2>
  <div class="ld-tabs">${tabs.map(([k,t])=>`<button type="button" class="viewbtn ld-tab ${tab===k?'active':''}" data-ltab="${k}">${t}</button>`).join('')}
   <button type="button" class="viewbtn ld-undo" data-lact="undo" ${undo.length?'':'disabled'} data-tip="ย้อนกลับ (Undo)|ยกเลิกการแก้/ลบครั้งล่าสุดในการ์ดนี้">↶ ย้อนกลับ</button></div>`;
  if(tab==='case') h+=caseTab(); else if(tab==='mload') h+=mlTab(); else h+=comboTab();
  host.innerHTML=h;
}
function caseTab(){
  return `<table class="sp-table ld-t"><thead><tr><th>ชื่อ Case</th><th>คำอธิบาย</th><th>ชนิด</th><th></th></tr></thead><tbody>${S.cases.map((c,i)=>`<tr>
   <td>${c.fixed?`<b>${esc(c.id)}</b>`:`<input class="ld-in" data-cf="id" data-i="${i}" value="${esc(c.id)}" size="4">`}</td>
   <td><input class="ld-in" data-cf="name" data-i="${i}" value="${esc(c.name)}"></td>
   <td>${c.fixed?esc(SE.CASE_TYPES[c.type]):`<select class="ld-in" data-cf="type" data-i="${i}">${opt(Object.entries(SE.CASE_TYPES),c.type)}</select>`}</td>
   <td>${c.fixed?'<span class="hint">คงที่</span>':`<button type="button" class="ld-ib" data-lact="cdel" data-i="${i}" data-tip="ลบ Load Case|ลบ Case นี้ พร้อมตัวคูณในชุดผสมและแรงบน Member ที่ใช้ Case นี้ (กด ↶ เพื่อย้อนกลับ)">🗑</button>`}</td></tr>`).join('')}</tbody></table>
   <button type="button" class="action-btn" data-lact="cadd" data-tip="เพิ่ม Load Case|สร้าง Case ใหม่ เช่น W2 ลมด้านข้าง หรือ T อุณหภูมิ แล้วนำไปใช้ในชุดผสมและแรงบน Member">➕ เพิ่ม Load Case</button>
   <p class="hint">D = น้ำหนักคงที่ (รวมน้ำหนักตัวเอง และค่า D ในตารางจุดรับแรง) · L = น้ำหนักจร (รวมค่า L และ H ในตาราง) · Case ชนิด Wind/Seismic จะสร้างชุดผสม ± ให้อัตโนมัติ และชุดที่อ้าง Case ที่ยังไม่มีแรงจะถูกข้าม</p>`;
}
function comboTab(){
  const cs=S.cases.map(c=>c.id), act=part(tpl).combos;
  return `<div class="row3 ld-setrow">
   <div class="field"><label>ชุด Load Combination สำเร็จรูป</label><select id="ld_set">${opt(Object.entries(SE.COMBO_SETS).map(([k,v])=>[k,v.name]),S.set)}</select></div>
   <div class="field ld-btns"><label>&nbsp;</label><span><button type="button" class="action-btn" data-lact="setrep" data-tip="ใช้ชุดนี้ (แทนที่)|ล้างชุดผสมเดิมทั้งหมด แล้วใช้ชุดที่เลือก (กด ↶ เพื่อย้อนกลับ)">📥 ใช้ชุดนี้ (แทนที่)</button>
   <button type="button" class="action-btn" data-lact="setadd" data-tip="ต่อท้ายชุดเดิม|เพิ่มชุดที่เลือกต่อท้าย ชื่อที่ซ้ำจะถูกข้าม">➕ ต่อท้าย</button></span></div>
   <div class="field"><label><input type="checkbox" id="ld_rev" ${S.rev?'checked':''}> สร้าง ± ของ W / E อัตโนมัติ</label><span class="hint">แรงลม/แผ่นดินไหวกลับทิศได้ (แบบ ETABS)</span></div></div>
  <div class="ld-scroll"><table class="sp-table ld-t"><thead><tr><th>ใช้</th><th>ชื่อ</th><th>ประเภท</th>${cs.map(c=>`<th>${esc(c)}</th>`).join('')}<th>สูตร</th><th>อ้างอิง</th><th></th></tr></thead><tbody>
  ${S.combos.map((c,i)=>`<tr class="${c.on===false?'ld-off':''}"><td><input type="checkbox" class="ld-in" data-of="on" data-i="${i}" ${c.on===false?'':'checked'}></td>
   <td><input class="ld-in" data-of="id" data-i="${i}" value="${esc(c.id)}" size="4"></td>
   <td><select class="ld-in" data-of="type" data-i="${i}">${opt([['ult','กำลังประลัย'],['serv','ใช้งาน']],c.type)}</select></td>
   ${cs.map(k=>`<td><input type="number" step="0.05" class="ld-in ld-f" data-of="f" data-k="${esc(k)}" data-i="${i}" value="${(c.f&&c.f[k])||''}"></td>`).join('')}
   <td class="ld-form">${esc(SE.comboName(Object.assign({},c,{f:c.f||{}})).replace(/^[^:]*:\s*/,''))}</td><td class="hint">${esc(c.ref||'')}</td>
   <td><button type="button" class="ld-ib" data-lact="odup" data-i="${i}" data-tip="คัดลอกชุดผสม|สร้างแถวใหม่จากแถวนี้ แล้วแก้ตัวคูณได้">⧉</button><button type="button" class="ld-ib" data-lact="odel" data-i="${i}" data-tip="ลบชุดผสม|ลบแถวนี้ (กด ↶ เพื่อย้อนกลับ)">🗑</button></td></tr>`).join('')}
  </tbody></table></div>
  <button type="button" class="action-btn" data-lact="oadd" data-tip="เพิ่ม Load Combination|เพิ่มแถวใหม่ ตั้งชื่อ ประเภท และตัวคูณของแต่ละ Load Case">➕ เพิ่ม Combination</button>
  <div class="ld-act"><b>ชุดที่ใช้คำนวณจริง (${act.length} ชุด):</b> ${act.map(c=>`<span class="ld-chip ${c.ult?'u':'s'}">${esc(c.name)}</span>`).join(' ')}</div>
  <p class="hint">กำลังประลัย → ใช้ออกแบบหน้าตัด จุดต่อ แผ่นเหล็ก และส่งแรงไป Anchor · ใช้งาน → ตรวจการโก่งตัว (ใช้ค่ามากสุดของทุกชุด) · ตัวคูณติดลบ = กลับทิศแรงของ Case นั้น</p>`;
}
function mlTab(){
  const ms=members(), list=MLs();
  return `<p class="hint">แบบ ${esc(tpl)} · Member: ${ms.map(m=>`<button type="button" class="viewbtn ld-mbtn" data-lact="pop" data-m="${esc(m)}" data-tip="ป้อนแรงบน Member ${esc(m)}|เปิดหน้าต่างป้อนแรงจุด/แรงแผ่ พร้อมเลือก เพิ่ม / แทนที่ / ลบของเดิม">${esc(m)}</button>`).join(' ')} — หรือกดที่เส้น Member ในรูป 2D</p>
  <div class="ld-scroll"><table class="sp-table ld-t"><thead><tr><th>Member</th><th>Case</th><th>ชนิด</th><th>ทิศ</th><th>ค่า</th><th>a</th><th>b</th><th>ระยะ</th><th></th></tr></thead><tbody>
  ${list.length?list.map((m,i)=>`<tr><td><select class="ld-in" data-mf="member" data-i="${i}">${opt(ms.map(x=>[x,x]).concat(ms.includes(m.member)?[]:[[m.member,m.member+' (ไม่มีในแบบนี้)']]),m.member)}</select></td>
   <td><select class="ld-in" data-mf="case" data-i="${i}">${caseOpts(m.case)}</select></td>
   <td><select class="ld-in" data-mf="type" data-i="${i}">${opt([['P','P จุด'],['U','U แผ่']],m.type)}</select></td>
   <td><select class="ld-in" data-mf="dir" data-i="${i}">${opt(DIRS.map(([k])=>[k,k==='L1'?'1':k==='L2'?'2':k]),m.dir)}</select></td>
   <td><input type="number" class="ld-in" data-mf="val" data-i="${i}" value="${esc(m.val)}" step="10"> <span class="hint">${m.type==='P'?'kg':'kg/m'}</span></td>
   <td><input type="number" class="ld-in" data-mf="a" data-i="${i}" value="${esc(m.a)}" step="${m.rel?0.05:5}"></td>
   <td>${m.type==='U'?`<input type="number" class="ld-in" data-mf="b" data-i="${i}" value="${esc(m.b)}" step="${m.rel?0.05:5}">`:'—'}</td>
   <td><select class="ld-in" data-mf="rel" data-i="${i}">${opt([['1','สัมพัทธ์ 0–1'],['0','cm']],m.rel?'1':'0')}</select></td>
   <td><button type="button" class="ld-ib" data-lact="medit" data-i="${i}" data-tip="แก้ไขในหน้าต่าง|เปิดหน้าต่างป้อนแรงของแถวนี้">✏️</button><button type="button" class="ld-ib" data-lact="mdel" data-i="${i}" data-tip="ลบแรง|ลบแถวนี้ (กด ↶ เพื่อย้อนกลับ)">🗑</button></td></tr>`).join(''):`<tr><td colspan="9" class="hint">ยังไม่มีแรงบน Member — กดปุ่มด้านล่าง หรือกดที่เส้น Member ในรูป</td></tr>`}
  </tbody></table></div>
  <button type="button" class="action-btn" data-lact="maddP" data-tip="เพิ่มแรงจุด|เพิ่มแรงจุด P (kg) บน Member ที่ระยะ a">➕ แรงจุด (P)</button>
  <button type="button" class="action-btn" data-lact="maddU" data-tip="เพิ่มแรงแผ่สม่ำเสมอ|เพิ่มแรง U (kg/m) จากระยะ a ถึง b บน Member">➕ แรงแผ่สม่ำเสมอ (U)</button>
  <p class="hint">ทิศ: G = แรงโน้มถ่วง ค่าบวกชี้ลง · GX/GY = แกนโลก (+ขวา/+ขึ้น) · 1 = ตามแกน Member จาก i ไป j · 2 = ตั้งฉาก Member · ระยะ a, b วัดจากปลาย i (ตัวแรกของชื่อ Member) · แรงจุด P ใช้เฉพาะ a · แรงแผ่ b ว่าง = ถึงปลาย j</p>`;
}
function newMl(type,m){ return {member:m||members()[0]||'AB',case:S.cases.find(c=>c.id==='L')?'L':S.cases[0].id,type,dir:'G',val:type==='P'?100:50,a:type==='P'?0.5:0,b:type==='P'?'':1,rel:true}; }

function onClick(e){
  const t=e.target.closest('[data-ltab],[data-lact]'); if(!t) return; e.stopPropagation();
  if(t.dataset.ltab){ tab=t.dataset.ltab; render(); return; }
  const a=t.dataset.lact, i=+t.dataset.i;
  if(a==='undo'){ if(!undo.length) return; S=JSON.parse(undo.pop()); changed(); return; }
  if(a==='pop'){ openPop(t.dataset.m); return; }
  if(a==='medit'){ const m=MLs()[i]; if(m) openPop(m.member,i); return; }
  snap();
  if(a==='cadd'){ let n=1; while(caseOf('W'+(n+1))||caseOf('X'+n)) n++; const id=caseOf('W')?'W'+(n+1):'W'; S.cases.push({id,name:'Case ใหม่',type:'wind'}); }
  else if(a==='cdel'){ const id=S.cases[i].id; S.cases.splice(i,1); S.combos.forEach(c=>{ if(c.f) delete c.f[id]; }); Object.values(S.ml).forEach(l=>{ for(let k=l.length-1;k>=0;k--) if(l[k].case===id) l.splice(k,1); }); }
  else if(a==='setrep'){ S.set=$('ld_set').value; S.combos=clone(SE.COMBO_SETS[S.set].list).map(c=>Object.assign(c,{on:true})); }
  else if(a==='setadd'){ const k=$('ld_set').value; clone(SE.COMBO_SETS[k].list).forEach(c=>{ if(!S.combos.some(x=>x.id===c.id)) S.combos.push(Object.assign(c,{on:true})); }); }
  else if(a==='oadd'){ let n=S.combos.length+1; while(S.combos.some(c=>c.id==='C'+n)) n++; S.combos.push({id:'C'+n,f:{D:1.2,L:1.6},type:'ult',ref:'ผู้ใช้กำหนด',on:true}); }
  else if(a==='odup'){ const c=clone(S.combos[i]); let id=c.id+'b'; while(S.combos.some(x=>x.id===id)) id+='b'; c.id=id; c.ref='คัดลอกจาก '+S.combos[i].id; S.combos.splice(i+1,0,c); }
  else if(a==='odel'){ S.combos.splice(i,1); }
  else if(a==='maddP'||a==='maddU'){ MLs().push(newMl(a==='maddP'?'P':'U')); }
  else if(a==='mdel'){ MLs().splice(i,1); }
  else { undo.pop(); return; }
  changed();
}
function onEdit(e){
  const el=e.target; e.stopPropagation();
  if(el.id==='ld_set'){ S.set=el.value; save(); return; }
  if(el.id==='ld_rev'){ S.rev=el.checked; changed(); return; }
  const i=+el.dataset.i; if(!el.classList.contains('ld-in')) return;
  snap();
  if(el.dataset.cf){ const c=S.cases[i], f=el.dataset.cf;
    if(f==='id'){ const nid=el.value.trim().replace(/[^\w+\-]/g,''); if(!nid||caseOf(nid)){ undo.pop(); render(); return; } const old=c.id; c.id=nid;
      S.combos.forEach(o=>{ if(o.f&&old in o.f){ o.f[nid]=o.f[old]; delete o.f[old]; } }); Object.values(S.ml).forEach(l=>l.forEach(m=>{ if(m.case===old) m.case=nid; })); }
    else c[f]=el.value; }
  else if(el.dataset.of){ const c=S.combos[i], f=el.dataset.of;
    if(f==='on') c.on=el.checked; else if(f==='f'){ c.f=c.f||{}; const v=parseFloat(el.value); if(isFinite(v)&&v) c.f[el.dataset.k]=v; else delete c.f[el.dataset.k]; }
    else if(f==='id'){ const v=el.value.trim(); if(!v||S.combos.some((x,k)=>k!==i&&x.id===v)){ undo.pop(); render(); return; } c.id=v; } else c[f]=el.value; }
  else if(el.dataset.mf){ const m=MLs()[i], f=el.dataset.mf;
    if(f==='rel'){ const L=SE.memberLen(model||{members:[],nodes:[]},m.member)||0, r=el.value==='1';
      if(L&&r!==!!m.rel){ const cv=v=>v===''||v==null?v:+(r?(+v)/L:(+v)*L).toFixed(r?3:1); m.a=cv(m.a); m.b=cv(m.b); } m.rel=r; }
    else if(f==='val'||f==='a'||f==='b'){ m[f]=el.value===''?'':parseFloat(el.value)||0; } else m[f]=el.value; }
  changed();
}

/* ---------------- popup (กดที่ Member) ---------------- */
let pop=null;
function openPop(mem,editIdx){
  closePop(); tab='mload';
  const L=model?SE.memberLen(model,mem):0;
  const d=editIdx!=null?clone(MLs()[editIdx]):newMl('U',mem);
  pop=document.createElement('div'); pop.className='ld-pop-back i18n-host'; pop.id='ldPop';
  pop.innerHTML=`<div class="ld-pop" role="dialog" aria-label="ป้อนแรงบน Member">
   <div class="ld-ph"><b>➡️ แรงบน Member ${esc(mem)}</b> <span class="hint">ยาว ${L?L.toFixed(1):'—'} cm</span><button type="button" class="ld-x" data-pact="close" title="ปิด">✕</button></div>
   <div class="ld-pg">
    <label>Load Case<select id="lp_case">${caseOpts(d.case)}</select></label>
    <label>ชนิดแรง<select id="lp_type">${opt(TYPES,d.type)}</select></label>
    <label>ทิศทาง<select id="lp_dir">${opt(DIRS,d.dir)}</select></label>
    <label>ค่าแรง <span id="lp_unit">${d.type==='P'?'kg':'kg/m'}</span><input type="number" id="lp_val" value="${esc(d.val)}" step="10"></label>
    <label>ระยะวัดแบบ<select id="lp_rel">${opt([['1','สัมพัทธ์ (0–1 ของความยาว)'],['0','ระยะจริง (cm จากปลาย i)']],d.rel?'1':'0')}</select></label>
    <label>ระยะ a<input type="number" id="lp_a" value="${esc(d.a)}" step="0.05"></label>
    <label id="lp_bw">ระยะ b (ว่าง = ถึงปลาย j)<input type="number" id="lp_b" value="${esc(d.b)}" step="0.05"></label>
   </div>
   <div class="ld-modes">${editIdx!=null?`<span class="hint">กำลังแก้แถวที่ ${editIdx+1}</span><input type="hidden" id="lp_edit" value="${editIdx}">`:MODES.map(([k,t],j)=>`<label><input type="radio" name="lp_mode" value="${k}" ${j?'':'checked'}> ${t}</label>`).join('')}</div>
   <div class="ld-exist" id="lp_exist"></div>
   <div class="ld-pb"><button type="button" class="action-btn primary" data-pact="ok" data-tip="ตกลง|บันทึกแรงตามตัวเลือก แล้วปิดหน้าต่าง">✔ ตกลง</button>
    <button type="button" class="action-btn" data-pact="apply" data-tip="นำไปใช้|บันทึกและคำนวณใหม่ โดยหน้าต่างยังเปิดอยู่ เพื่อป้อนแรงถัดไป">นำไปใช้</button>
    <button type="button" class="action-btn" data-pact="close">ปิด</button></div></div>`;
  document.body.appendChild(pop);
  pop.dataset.mem=mem;
  const sync=()=>{ const P=$('lp_type').value==='P'; $('lp_bw').style.display=P?'none':''; $('lp_unit').textContent=P?'kg':'kg/m'; const st=$('lp_rel').value==='1'?0.05:5; $('lp_a').step=st; $('lp_b').step=st; };
  pop.addEventListener('change',sync); sync(); listExist();
  pop.addEventListener('click',e=>{
    if(e.target===pop){ closePop(); return; }
    const b=e.target.closest('[data-pact]'); if(!b) return; const a=b.dataset.pact;
    if(a==='close') closePop();
    else if(a==='ok'||a==='apply'){ applyPop(); if(a==='ok') closePop(); else { listExist(); const ed=$('lp_edit'); if(ed){ ed.remove(); } } }
    else if(a==='edel'){ snap(); MLs().splice(+b.dataset.i,1); changed(); listExist(); }
    else if(a==='eedit'){ openPop(mem,+b.dataset.i); }
  });
  document.addEventListener('keydown',escKey);
  setTimeout(()=>{ const v=$('lp_val'); if(v) v.focus(); },30);
}
function escKey(e){ if(e.key==='Escape') closePop(); }
function closePop(){ if(pop){ pop.remove(); pop=null; document.removeEventListener('keydown',escKey); } }
function listExist(){
  const box=$('lp_exist'); if(!box||!pop) return; const mem=pop.dataset.mem;
  const rows=MLs().map((m,i)=>[m,i]).filter(([m])=>m.member===mem);
  box.innerHTML=`<b>แรงที่มีอยู่บน ${esc(mem)} (${rows.length})</b>`+(rows.length?`<table class="sp-table ld-t"><tbody>${rows.map(([m,i])=>`<tr><td>${esc(m.case)}</td><td>${m.type==='P'?'P':'U'}</td><td>${esc(m.dir)}</td><td>${esc(m.val)} ${m.type==='P'?'kg':'kg/m'}</td><td>a ${esc(m.a)}${m.type==='U'?' – b '+esc(m.b===''?'ปลาย j':m.b):''} ${m.rel?'(สัมพัทธ์)':'cm'}</td>
    <td><button type="button" class="ld-ib" data-pact="eedit" data-i="${i}" title="แก้ไข">✏️</button><button type="button" class="ld-ib" data-pact="edel" data-i="${i}" title="ลบ">🗑</button></td></tr>`).join('')}</tbody></table>`:' <span class="hint">— ยังไม่มี</span>');
}
function applyPop(){
  const mem=pop.dataset.mem, rd=id=>$(id).value;
  const d={member:mem,case:rd('lp_case'),type:rd('lp_type'),dir:rd('lp_dir'),val:parseFloat(rd('lp_val'))||0,a:parseFloat(rd('lp_a'))||0,b:rd('lp_b')===''?'':parseFloat(rd('lp_b'))||0,rel:rd('lp_rel')==='1'};
  if(d.type==='P') d.b='';
  snap(); const list=MLs(), ed=$('lp_edit');
  if(ed){ list[+ed.value]=d; }
  else { const mode=(pop.querySelector('input[name="lp_mode"]:checked')||{}).value||'add';
    if(mode!=='add') for(let k=list.length-1;k>=0;k--) if(list[k].member===mem&&list[k].case===d.case) list.splice(k,1);
    if(mode!=='delete'&&d.val) list.push(d); }
  changed();
}

/* ---------------- hooks from SupportUI ---------------- */
function afterCompute(cfg,an){ model=an.model; tpl=cfg.tpl; if(mount()) render(); }

window.SupportLoads={part,svg,afterCompute,openPop,closePop,render,_state:()=>S,_reset:()=>{ S=fresh(); undo=[]; save(); },_set:o=>{ S=Object.assign(fresh(),o); save(); },undo:()=>{ if(undo.length){ S=JSON.parse(undo.pop()); changed(); } }};
})();
