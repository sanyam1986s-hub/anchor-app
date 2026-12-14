/* v2.9.7 custom-input.js — (1) ช่องตัวเลขทุกช่อง "ทดเลขได้": + − × ÷ ^ และวงเล็บ  (2) ✏️ กำหนดเอง… ในทุกรายการที่เป็นตัวเลือกคงที่
   (1) ตัวคำนวณสูตรแบบปลอดภัย (เขียน parser เอง ไม่ใช้ eval/Function) — คำนวณเมื่อกด Enter หรือออกจากช่อง
       สูตรผิด → แจ้ง "สูตรไม่ถูกต้อง" และคืนค่าเดิม · ระหว่างพิมพ์สูตรจะแสดงผลลัพธ์ "= …" ใต้ช่อง
   (2) หน้าตัดเหล็ก · Bolt · ความหนาแผ่น · ขนาดรอยเชื่อม · จำนวน · วัสดุเหล็ก · เกรด Bolt · ลวดเชื่อม · ขนาด Anchor
       ค่าที่กำหนดเองเก็บใน localStorage ('ce_custom_v1') และเพิ่มเข้าตารางของโปรแกรม (ใช้คำนวณจริง) */
(function(){
'use strict';
const SE=window.SupportEngine||{};
const $=id=>document.getElementById(id);
const esc=t=>String(t).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const r3=v=>+(+v).toFixed(3), r2=v=>+(+v).toFixed(2);

/* ===================== (1) ตัวคำนวณสูตร ===================== */
function norm(s){ return String(s==null?'':s).replace(/[×xX✕]/g,'*').replace(/[÷:]/g,'/').replace(/\*\*/g,'^').replace(/[−–—]/g,'-').replace(/,/g,'').replace(/\s+/g,''); }
/* expr := term (± term)* ; term := unary (*|/ unary)* ; unary := ±unary | power ; power := prim ('^' unary)? ; prim := number | (expr) */
function evalExpr(src){
  const s=norm(src); let i=0;
  if(!s) throw new Error('empty');
  const peek=()=>s[i];
  function num(){ const m=/^(\d+\.?\d*|\.\d+)(e[+-]?\d+)?/i.exec(s.slice(i)); if(!m) throw new Error('num'); i+=m[0].length; return parseFloat(m[0]); }
  function prim(){ if(peek()==='('){ i++; const v=expr(); if(peek()!==')') throw new Error(')'); i++; return v; } return num(); }
  function power(){ const b=prim(); if(peek()==='^'){ i++; return Math.pow(b,unary()); } return b; }
  function unary(){ if(peek()==='-'){ i++; return -unary(); } if(peek()==='+'){ i++; return unary(); } return power(); }
  function term(){ let v=unary(); while(peek()==='*'||peek()==='/'){ const op=s[i++], w=unary(); v=op==='*'?v*w:v/w; } return v; }
  function expr(){ let v=term(); while(peek()==='+'||peek()==='-'){ const op=s[i++], w=term(); v=op==='+'?v+w:v-w; } return v; }
  const v=expr(); if(i!==s.length) throw new Error('junk'); if(!isFinite(v)) throw new Error('inf'); return v;
}
/* เป็นสูตรหรือไม่: มีเครื่องหมายคำนวณหลังอักษรตัวแรก (ไม่นับ e± ของเลขยกกำลังสิบ) หรือมีวงเล็บ */
function isExpr(v){ const s=norm(v); if(!s) return false; if(/[()^*/]/.test(s)) return true; return /[+-]/.test(s.slice(1).replace(/\de[+-]/ig,'')); }
function fmt(v){ return String(+(+v).toPrecision(10)); }

let tip=null, tipT=null;
function showTip(el,html,bad){ if(!tip){ tip=document.createElement('div'); tip.id='ceTip'; tip.className='ce-tip'; document.body.appendChild(tip); }
  tip.innerHTML=html; tip.classList.toggle('bad',!!bad); tip.hidden=false; const r=el.getBoundingClientRect?el.getBoundingClientRect():{left:0,bottom:0};
  tip.style.left=Math.max(4,r.left+(window.scrollX||0))+'px'; tip.style.top=(r.bottom+(window.scrollY||0)+3)+'px';
  clearTimeout(tipT); if(bad) tipT=setTimeout(hideTip,2600); }
function hideTip(){ if(tip) tip.hidden=true; }

let internal=false;
const fire=(el,t)=>{ internal=true; try{ el.dispatchEvent(new Event(t,{bubbles:true})); } finally{ internal=false; } };
const isNum=el=>el&&el.tagName==='INPUT'&&(el.type==='number'||el.hasAttribute('data-ce-num'));
/* คำนวณสูตรในช่อง: true = มีการแทนค่า · false = ไม่ใช่สูตร · null = สูตรผิด (คืนค่าเดิมแล้ว) */
function commit(el,silent){
  const v=el.value; if(!isExpr(v)) return false;
  try{ const x=evalExpr(v); el.value=fmt(x); el.dataset.ceLast=v; if(!silent){ showTip(el,`${esc(v)} = <b>${fmt(x)}</b>`); clearTimeout(tipT); tipT=setTimeout(hideTip,1600); } fire(el,'input'); fire(el,'change'); return true; }
  catch(e){ el.value=el.dataset.ceOld!=null?el.dataset.ceOld:''; showTip(el,`⚠ สูตรไม่ถูกต้อง: <b>${esc(v)}</b> — ใช้ได้ + − × ÷ ^ ( ) · คืนค่าเดิม ${esc(el.value||'—')}`,true); return null; }
}
document.addEventListener('focusin',e=>{ const el=e.target; if(!el||el.tagName!=='INPUT'||el.type!=='number'||el.readOnly||el.disabled) return;
  el.dataset.ceOld=el.value; el.setAttribute('data-ce-num','1');
  try{ const sel=el.value.length; el.type='text'; el.setAttribute('inputmode','text'); el.setSelectionRange&&el.setSelectionRange(0,sel); }catch(_){}
},true);
document.addEventListener('input',e=>{ if(internal) return; const el=e.target; if(!isNum(el)) return; const v=el.value;
  if(isExpr(v)){ e.stopImmediatePropagation(); try{ showTip(el,`${esc(v)} = <b>${fmt(evalExpr(v))}</b> · Enter เพื่อใช้ค่า`); }catch(_){ showTip(el,`${esc(v)} = …`); } }
  else hideTip();
},true);
document.addEventListener('change',e=>{ if(internal) return; const el=e.target; if(!isNum(el)) return; if(isExpr(el.value)){ e.stopImmediatePropagation(); commit(el); } },true);
document.addEventListener('keydown',e=>{ const el=e.target; if(!el||!el.hasAttribute||!el.hasAttribute('data-ce-num')) return;
  if(e.key==='Enter'){ commit(el); return; }
  if(e.key==='Escape'&&el.dataset.ceOld!=null&&isExpr(el.value)){ el.value=el.dataset.ceOld; hideTip(); return; }
  if((e.key==='ArrowUp'||e.key==='ArrowDown')&&!isExpr(el.value)){ e.preventDefault(); const st=parseFloat(el.step)||1, v=parseFloat(el.value)||0, mn=parseFloat(el.min), mx=parseFloat(el.max);
    let n=v+(e.key==='ArrowUp'?st:-st); if(isFinite(mn)) n=Math.max(mn,n); if(isFinite(mx)) n=Math.min(mx,n); el.value=fmt(r3(n)); fire(el,'input'); fire(el,'change'); }
},true);
document.addEventListener('focusout',e=>{ const el=e.target; if(!el||!el.hasAttribute||!el.hasAttribute('data-ce-num')) return;
  if(isExpr(el.value)) commit(el);
  else if(el.value!==''&&!isFinite(+norm(el.value))){ el.value=el.dataset.ceOld||''; showTip(el,'⚠ ค่าไม่ใช่ตัวเลข — คืนค่าเดิม',true); }
  try{ el.type='number'; el.removeAttribute('inputmode'); }catch(_){}
  el.removeAttribute('data-ce-num'); setTimeout(()=>{ if(!document.activeElement||document.activeElement.tagName!=='INPUT') { if(tip&&!tip.classList.contains('bad')) hideTip(); } },400);
},true);

/* ===================== (2) ✏️ กำหนดเอง… ===================== */
const CUS='__cus', LS='ce_custom_v1';
const PITCH={6:1,8:1.25,10:1.5,12:1.75,14:2,16:2,18:2.5,20:2.5,22:2.5,24:3,27:3,30:3.5,33:3.5,36:4,39:4,42:4.5,45:4.5,48:5,52:5,56:5.5,60:5.5,64:6};
let REG={}; try{ REG=JSON.parse(localStorage.getItem(LS)||'{}')||{}; }catch(_){ REG={}; }
const save=()=>{ try{ localStorage.setItem(LS,JSON.stringify(REG)); }catch(_){} };
const list=k=>(REG[k]=REG[k]||[]);
const sortNum=a=>a.sort((x,y)=>x-y);

/* ตัวเลือกแต่ละชนิด: sel = selector ของ select · opts() = รายการตัวเลือกที่กำหนดเอง [value,text] · dlg = ช่องในหน้าต่าง · add(v) = ลงทะเบียน → value */
const SECF={H:[['d','ความลึก d','มม.',300],['bf','ปีกกว้าง b<sub>f</sub>','มม.',150],['tw','เอวหนา t<sub>w</sub>','มม.',6.5],['tf','ปีกหนา t<sub>f</sub>','มม.',9]],
  C:[['d','ความลึก d','มม.',150],['bf','ปีกกว้าง b<sub>f</sub>','มม.',75],['tw','เอวหนา t<sub>w</sub>','มม.',6.5],['tf','ปีกหนา t<sub>f</sub>','มม.',10]],
  L:[['b','ขากว้าง b','มม.',65],['t','หนา t','มม.',6]], RHS:[['b','ด้านกว้าง b','มม.',100],['t','หนา t','มม.',3.2]], ROD:[['d','เส้นผ่านศูนย์กลาง d','มม.',20]]};
function secRow(type,v){ const n=x=>fmt(x);
  if(type==='H'||type==='C') return [`${type}-${n(v.d)}x${n(v.bf)}x${n(v.tw)}x${n(v.tf)} ✏️`,type,+v.d,+v.bf,+v.tw,+v.tf];
  if(type==='L') return [`L-${n(v.b)}x${n(v.b)}x${n(v.t)} ✏️`,'L',+v.b,+v.t];
  if(type==='RHS') return [`□-${n(v.b)}x${n(v.b)}x${n(v.t)} ✏️`,'RHS',+v.b,+v.t];
  return [`RB-${n(v.d)} ✏️`,'ROD',+v.d]; }
function secCheck(type,v){ if(Object.values(v).some(x=>!(+x>0))) return 'ทุกค่าต้องมากกว่า 0';
  if((type==='H'||type==='C')&&(2*v.tf>=v.d||v.tw>=v.bf)) return 'ต้องได้ 2t_f < d และ t_w < b_f';
  if((type==='L'||type==='RHS')&&2*v.t>=v.b) return 'ต้องได้ 2t < b'; return ''; }
function secAdd(row){ if(!SE.SECTIONS||!SE.sectionProps) return; SE.SECTIONS[row[0]]=SE.sectionProps(row); }
const secType=sel=>{ if(sel.dataset.mpF==='sec') return 'H'; const g=(sel.id||'').replace(/^sp_s_/,''), t=$('sp_t_'+g); return t?t.value:'H'; };

const KINDS={
  sec:{sel:'select[id^="sp_s_"],select[data-mp-f="sec"]', name:'หน้าตัดเหล็ก',
    opts:sel=>{ const ty=secType(sel); return list('sec').filter(r=>r[1]===ty).map(r=>{ const s=(SE.SECTIONS||{})[r[0]]; return [r[0],`${r[0]}${s&&s.w?` (${s.w.toFixed(1)} kg/m)`:''}`]; }); },
    dlg:sel=>{ const ty=secType(sel); return {title:`✏️ หน้าตัด ${ty} กำหนดเอง`,f:SECF[ty]||SECF.H,note:`ชนิดหน้าตัด ${ty} (ตามช่อง "ชนิดหน้าตัด") · ค่าคุณสมบัติ A, I, S, Z, r คำนวณจากมิติ (มม.) อัตโนมัติ`}; },
    add:(v,sel)=>{ const ty=secType(sel), e=secCheck(ty,v); if(e) throw new Error(e); const row=secRow(ty,v), L=list('sec'); if(!L.some(r=>r[0]===row[0])) L.push(row); secAdd(row); return row[0]; } },
  bolt:{sel:'#sp_bd,select[data-mp-f="bd"],select[data-f="d"]', name:'ขนาด Bolt',
    opts:()=>list('bolt').map(d=>['M'+d,'M'+d+' ✏️']), dlg:()=>({title:'✏️ ขนาด Bolt กำหนดเอง',f:[['d','เส้นผ่านศูนย์กลาง d','มม.',27]],note:'ระยะขอบต่ำสุด ≈ 1.25d (AISC Table J3.4) · ใช้ร่วมกับเกรด Bolt ที่เลือก'}),
    add:v=>{ const d=Math.round(+v.d*10)/10; if(!(d>=5&&d<=100)) throw new Error('d ต้องอยู่ระหว่าง 5–100 มม.'); const L=list('bolt'); if(!L.includes(d)) L.push(d); sortNum(L); boltAdd(d); return 'M'+fmt(d); } },
  tp:{sel:'#sp_ptp,#sp_qtp,#sp_mtp,#sp_btp,select[data-f="tp"]', name:'ความหนาแผ่น',
    opts:()=>list('tp').map(t=>[String(r3(t/10)),fmt(t)+' มม. ✏️']), dlg:()=>({title:'✏️ ความหนาแผ่นเหล็กกำหนดเอง',f:[['t','ความหนา t','มม.',30]],note:'เพิ่มเข้าตารางความหนาที่ใช้ตรวจและออกแบบอัตโนมัติ'}),
    add:v=>{ const t=+v.t; if(!(t>=2&&t<=200)) throw new Error('t ต้องอยู่ระหว่าง 2–200 มม.'); const L=list('tp'); if(!L.includes(t)) L.push(t); sortNum(L); arrAdd(SE.PLATE_T,r3(t/10)); return String(r3(t/10)); } },
  weld:{sel:'#sp_w,select[data-f="w"]', name:'ขนาดรอยเชื่อม',
    opts:()=>list('weld').map(t=>[String(r3(t/10)),fmt(t)+' มม. ✏️']), dlg:()=>({title:'✏️ ขนาดรอยเชื่อม Fillet กำหนดเอง',f:[['w','ขาเชื่อม w','มม.',7]],note:'ตรวจขนาดต่ำสุด/สูงสุดตาม AISC J2.2b ในรายการคำนวณ'}),
    add:v=>{ const w=+v.w; if(!(w>=2&&w<=40)) throw new Error('w ต้องอยู่ระหว่าง 2–40 มม.'); const L=list('weld'); if(!L.includes(w)) L.push(w); sortNum(L); arrAdd(SE.WELD_W,r3(w/10)); return String(r3(w/10)); } },
  cnt:{sel:'#sp_pn,#sp_qn,#sp_mn,#sp_bn', name:'จำนวน',
    opts:()=>list('cnt').map(n=>[String(n),String(n)+' ✏️']), dlg:()=>({title:'✏️ จำนวน Anchor/Bolt ต่อแถว กำหนดเอง',f:[['n','จำนวนต่อแถว','ดอก',5]],note:'จำนวนต่อแถว (2 แถว) — ระยะห่างจัดเท่ากันตามความกว้างแผ่น'}),
    add:v=>{ const n=Math.round(+v.n); if(!(n>=1&&n<=10)) throw new Error('จำนวนต้องอยู่ระหว่าง 1–10'); const L=list('cnt'); if(!L.includes(n)) L.push(n); sortNum(L); return String(n); } },
  mat:{sel:'#sp_mat', name:'วัสดุเหล็ก',
    opts:()=>list('mat').map(m=>[m.k,m.k]), dlg:()=>({title:'✏️ วัสดุเหล็กรูปพรรณกำหนดเอง',f:[['k','ชื่อวัสดุ','',"เหล็กตามผู้ผลิต",'text'],['Fy','กำลังคราก F<sub>y</sub>','ksc',2450],['Fu','กำลังดึงประลัย F<sub>u</sub>','ksc',4000]],note:'ใช้ F<sub>y</sub> เท่ากันทุกความหนา'}),
    add:v=>{ const Fy=+v.Fy, Fu=+v.Fu; if(!(Fy>0&&Fu>=Fy)) throw new Error('ต้องได้ 0 < Fy ≤ Fu'); const k=String(v.k||'').trim()||`กำหนดเอง Fy ${Fy}`; const key=k+' ✏️';
      const L=list('mat').filter(m=>m.k!==key); L.push({k:key,Fy,Fu}); REG.mat=L; matAdd({k:key,Fy,Fu}); return key; } },
  bgrade:{sel:'#sp_bg,select[data-mp-f="bg"],select[data-f="grade"]', name:'เกรด Bolt',
    opts:()=>list('bgrade').map(m=>[m.k,m.k]), dlg:()=>({title:'✏️ เกรด Bolt กำหนดเอง (AISC Table J3.2)',f:[['k','ชื่อเกรด','',"Bolt ตามผู้ผลิต",'text'],['Fu','F<sub>u</sub>','ksc',8440],['Fnt','F<sub>nt</sub> (ว่าง = 0.75F<sub>u</sub>)','ksc',''],['Fnv','F<sub>nv</sub> (ว่าง = 0.45F<sub>u</sub>)','ksc','']],note:'0.45F<sub>u</sub> = เกลียวอยู่ในระนาบเฉือน (N) · 0.563F<sub>u</sub> = ไม่อยู่ (X)'}),
    add:v=>{ const Fu=+v.Fu; if(!(Fu>0)) throw new Error('Fu ต้องมากกว่า 0'); const Fnt=+v.Fnt>0?+v.Fnt:Math.round(0.75*Fu), Fnv=+v.Fnv>0?+v.Fnv:Math.round(0.45*Fu);
      const key=(String(v.k||'').trim()||`กำหนดเอง Fu ${Fu}`)+' ✏️'; const L=list('bgrade').filter(m=>m.k!==key); L.push({k:key,Fu,Fnt,Fnv}); REG.bgrade=L; if(SE.BOLT_GRADES) SE.BOLT_GRADES[key]={Fnt,Fnv,Fu}; return key; } },
  fexx:{sel:'#sp_fexx', name:'ลวดเชื่อม',
    opts:()=>list('fexx').map(v=>[String(v),`กำหนดเอง FEXX ${v} ksc ✏️`]), dlg:()=>({title:'✏️ ลวดเชื่อมกำหนดเอง',f:[['v','กำลังลวดเชื่อม F<sub>EXX</sub>','ksc',4920]],note:'กำลังรอยเชื่อม φR<sub>n</sub> = 0.75×0.6F<sub>EXX</sub>×0.707w (AISC J2.4)'}),
    add:v=>{ const x=+v.v; if(!(x>=2000&&x<=10000)) throw new Error('FEXX ต้องอยู่ระหว่าง 2,000–10,000 ksc'); const L=list('fexx'); if(!L.includes(x)) L.push(x); sortNum(L); if(SE.ELECTRODES) SE.ELECTRODES[`กำหนดเอง FEXX ${x} ksc ✏️`]=x; return String(x); } },
  asize:{sel:'#anchorSize,#ly_size,select[data-mir="anchorSize"],select[data-aoe="v"][data-ce-asize]', name:'ขนาด Anchor',
    opts:()=>[], dlg:()=>({title:'✏️ ขนาด Anchor กำหนดเอง (ACI 318-25 บทที่ 17)',f:[['d','เส้นผ่านศูนย์กลาง d<sub>a</sub>','มม.',30],['p','ระยะเกลียว p (ว่าง = ISO หยาบ)','มม.',''],['Ase','A<sub>se,N</sub> (ว่าง = π/4(d − 0.9382p)²)','cm²',''],['Abrg','A<sub>brg</sub> (ว่าง = 0.866s² − πd²/4)','cm²',''],['s','น็อต: ระยะข้ามแบน s (ว่าง ≈ 1.5d)','มม.','']],
      note:'ค่าตั้งต้นตาม ISO 898-1 / ISO 4032 · แก้ A<sub>se</sub>, A<sub>brg</sub> ตามผู้ผลิตได้'}),
    add:v=>{ const d=+v.d; if(!(d>=6&&d<=80)) throw new Error('d ต้องอยู่ระหว่าง 6–80 มม.'); const p=+v.p>0?+v.p:(PITCH[d]||r2(0.12*d)), s=+v.s>0?+v.s:Math.round(1.5*d);
      if(p>=d/2) throw new Error('ระยะเกลียว p มากเกินไป'); const Ase=+v.Ase>0?+v.Ase:r3(Math.PI/4*Math.pow(d-0.9382*p,2)/100), Abrg=+v.Abrg>0?+v.Abrg:r2((0.866*s*s-Math.PI*d*d/4)/100);
      if(!(Abrg>0)) throw new Error('A_brg ต้องมากกว่า 0'); const key='M'+fmt(d), o={k:key,da:r3(d/10),Ase,Abrg,sNut:r2(s/10)}; REG.asize=list('asize').filter(m=>m.k!==key).concat([o]); sizeAdd(o); return key; } }
};
function arrAdd(a,v){ if(!Array.isArray(a)||a.includes(v)) return; a.push(v); a.sort((x,y)=>x-y); }
function boltAdd(d){ const k='M'+fmt(d); if(SE.BOLT_DIA) SE.BOLT_DIA[k]=r3(d/10); if(SE.BOLT_EMIN) SE.BOLT_EMIN[k]=r2(1.25*d/10); }
function matAdd(m){ if(!SE.STEEL_MAT) return; SE.STEEL_MAT[m.k]={Fy:m.Fy,Fu:m.Fu,Fy40:m.Fy,Fy100:m.Fy,std:'กำหนดเอง',grp:'กำหนดเอง',unit:'ksc',raw:[m.Fy,m.Fy,m.Fy,m.Fu],use:'ค่าที่ผู้ใช้กำหนด'}; }
function sizeAdd(o){ if(typeof ANCHOR_SIZES==='undefined') return; const A=ANCHOR_SIZES; A[o.k]={da:o.da,Ase:o.Ase,Abrg:o.Abrg,sNut:o.sNut,custom:true};
  const ent=Object.entries(A).sort((a,b)=>a[1].da-b[1].da); Object.keys(A).forEach(k=>delete A[k]); ent.forEach(([k,v])=>{ A[k]=v; });
  ['anchorSize','ly_size','adMin','adMax'].forEach(id=>{ const e=$(id); if(!e||e.tagName!=='SELECT') return; const cur=e.value; e.innerHTML=Object.keys(A).map(k=>`<option value="${k}">${k}${A[k].custom?' ✏️':''}</option>`).join(''); if(A[cur]) e.value=cur; }); }
/* นำค่าที่เคยกำหนดไว้กลับเข้าตารางโปรแกรม (ก่อนสร้างหน้าจอ) */
function applyAll(){ list('sec').forEach(secAdd); list('bolt').forEach(boltAdd); list('tp').forEach(t=>arrAdd(SE.PLATE_T,r3(t/10))); list('weld').forEach(w=>arrAdd(SE.WELD_W,r3(w/10)));
  list('mat').forEach(matAdd); list('bgrade').forEach(m=>{ if(SE.BOLT_GRADES) SE.BOLT_GRADES[m.k]={Fnt:m.Fnt,Fnv:m.Fnv,Fu:m.Fu}; }); list('fexx').forEach(x=>{ if(SE.ELECTRODES) SE.ELECTRODES[`กำหนดเอง FEXX ${x} ksc ✏️`]=x; });
  list('asize').forEach(sizeAdd); }
try{ applyAll(); }catch(e){ console.warn('custom-input applyAll',e); }

const kindOf=sel=>{ for(const k in KINDS) if(sel.matches(KINDS[k].sel)) return k; return null; };
const realOf=sel=>sel.dataset&&sel.dataset.mir?($(sel.dataset.mir)||sel):sel;
/* เติมตัวเลือก "✏️ กำหนดเอง…" + ค่าที่กำหนดไว้ ให้ทุก select ที่เป็นรายการคงที่ */
function scan(){ const all=Object.values(KINDS).map(k=>k.sel).join(',');
  document.querySelectorAll(all).forEach(sel=>{ if(!sel.options||!sel.options.length) return; const k=kindOf(realOf(sel))||kindOf(sel); if(!k) return;
    const have=new Set([...sel.options].map(o=>o.value)); let cus=[...sel.options].find(o=>o.value===CUS);
    KINDS[k].opts(realOf(sel)).forEach(([v,t])=>{ if(have.has(v)) return; const o=document.createElement('option'); o.value=v; o.textContent=t; sel.insertBefore(o,cus||null); have.add(v); });
    if(!cus){ cus=document.createElement('option'); cus.value=CUS; cus.textContent='✏️ กำหนดเอง…'; cus.className='ce-cus'; sel.appendChild(cus); }
    else if(cus!==sel.options[sel.options.length-1]) sel.appendChild(cus);
    if(sel.value===CUS&&sel.dataset.cePrev) sel.value=sel.dataset.cePrev; }); }
let scanT=null; const scanSoon=()=>{ if(scanT) return; scanT=setTimeout(()=>{ scanT=null; try{ scan(); }catch(e){} },30); };
if(window.MutationObserver&&document.body) new MutationObserver(scanSoon).observe(document.body,{childList:true,subtree:true});
scanSoon();

/* จำค่าเดิมก่อนเลือก (เพื่อคืนค่าเมื่อกดยกเลิก) */
['focusin','pointerdown','mousedown'].forEach(t=>document.addEventListener(t,e=>{ const s=e.target&&e.target.closest&&e.target.closest('select'); if(s&&s.value!==CUS) s.dataset.cePrev=s.value; },true));
document.addEventListener('change',e=>{ const sel=e.target; if(!sel||sel.tagName!=='SELECT'||sel.value!==CUS) return;
  e.stopImmediatePropagation(); const prev=sel.dataset.cePrev||((sel.options[0]||{}).value); sel.value=prev; const real=realOf(sel), k=kindOf(real)||kindOf(sel); if(!k) return;
  openDlg(k,real,val=>{ scan(); [real,sel].forEach(s=>{ if(![...s.options].some(o=>o.value===val)){ const o=document.createElement('option'); o.value=val; o.textContent=val+' ✏️'; s.insertBefore(o,s.querySelector(`option[value="${CUS}"]`)); } s.value=val; s.dataset.cePrev=val; });
    fire(real,'input'); fire(real,'change'); if(sel!==real) fire(sel,'change'); });
},true);

/* หน้าต่างป้อนค่ากำหนดเอง */
function openDlg(k,sel,done){ const K=KINDS[k], D=K.dlg(sel); closeDlg();
  const w=document.createElement('div'); w.id='ceDlg'; w.className='ce-dlg';
  w.innerHTML=`<div class="ce-box" role="dialog" aria-label="${esc(D.title)}"><div class="ce-hd"><b>${D.title}</b><button type="button" class="ce-x" data-ce="x" aria-label="ปิด">✕</button></div>
    <div class="ce-bd">${D.f.map(([f,lab,u,def,ty])=>`<label class="ce-f"><span>${lab}${u?` <i>${u}</i>`:''}</span><input ${ty==='text'?'type="text"':'type="number" step="any"'} data-cf="${f}" value="${esc(def)}"></label>`).join('')}
    <p class="hint">${D.note||''} · ช่องตัวเลขพิมพ์สูตรได้ เช่น 2*45+10</p><p class="ce-err" hidden></p></div>
    <div class="ce-ft"><button type="button" class="action-btn" data-ce="x">ยกเลิก</button><button type="button" class="action-btn primary" data-ce="ok">✔ เพิ่ม + ใช้ค่านี้</button></div></div>`;
  document.body.appendChild(w);
  const ok=()=>{ const v={}; w.querySelectorAll('[data-cf]').forEach(i=>{ let x=i.value; if(i.type!=='text'&&isExpr(x)){ try{ x=fmt(evalExpr(x)); }catch(_){ } } v[i.dataset.cf]=i.type==='text'?x:(x===''?'':+x); });
    try{ const val=K.add(v,sel); save(); closeDlg(); done(val); }catch(err){ const e=w.querySelector('.ce-err'); e.hidden=false; e.textContent='⚠ '+err.message; } };
  w.addEventListener('click',e=>{ const b=e.target.closest('[data-ce]'); if(!b){ if(e.target===w) closeDlg(); return; } if(b.dataset.ce==='ok') ok(); else closeDlg(); });
  w.addEventListener('keydown',e=>{ if(e.key==='Enter'&&e.target.matches('[data-cf]')) setTimeout(ok,0); if(e.key==='Escape') closeDlg(); });
  const f=w.querySelector('[data-cf]'); try{ f&&f.focus(); }catch(_){}
}
function closeDlg(){ const w=$('ceDlg'); if(w) w.remove(); }

window.CustomInput={evalExpr,isExpr,commit,scan,openDlg,closeDlg,add:(k,v,sel)=>{ const r=KINDS[k].add(v,sel||document.querySelector(KINDS[k].sel)); save(); scan(); return r; },reg:()=>REG,KINDS,
  _reset:()=>{ REG={}; save(); }};
})();
