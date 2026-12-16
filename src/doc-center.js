/* =====================================================================
   v2.9.2 📑 ศูนย์เอกสาร (Ribbon เมนู "เอกสาร") — แบบเดียวกับหน้าต่างพิมพ์ของ ETABS
   กดปุ่ม → popup เด้ง → สร้างเอกสารอัตโนมัติทันที → ติ๊กเลือกหัวข้อ / ปรับตัวเลือก / แก้ข้อความได้ทุกส่วน
     ① 📑 รายการคำนวณ   : แบบละเอียด / แบบสรุป (ครบทุกหัวข้อ) · ปก · สารบัญ · โครงการ · วัสดุ · ชิ้นส่วนหลัก/ย่อย
                           · น้ำหนัก · รูป 2D/3D · ผลวิเคราะห์ · ผลออกแบบ Support / Anchor · สรุป · รายการที่เขียนเพิ่ม
     ② 📐 แบบก่อสร้าง    : หมายเหตุวัสดุ · ตารางวัสดุมีเบอร์ (Mark) · รูปด้าน · รูปตัด · แบบขยายจุด · 3D แรเงา
                           ทุกแผ่นมีกรอบ + Title block · สเกลปรับได้ทีละแผ่น (อัตโนมัติ = ใหญ่ที่สุดที่พอดีกรอบ)
     ③ 💰 BOQ            : ปริมาณวัสดุจากแบบจำลอง (Mark เดียวกับแบบ) · ราคาต่อหน่วยแก้ได้ · เผื่อเศษ · ค่าแรง · VAT · CSV
   - ข้อมูลมาจากผลคำนวณล่าสุดของ Support (SupportUI._st.last) และ/หรือ Anchor (lastResult · AnchorSync.anVals)
   - ค่าที่ตั้ง + ข้อความที่แก้เก็บใน localStorage ('dcState') · พิมพ์ / PDF · บันทึกไฟล์ HTML
   ===================================================================== */
(function(){
'use strict';
const $=id=>document.getElementById(id);
const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const fx=(x,n)=>(x==null||!isFinite(x))?'-':(+x).toFixed(n==null?2:n);
const nf=(x,n)=>(x==null||!isFinite(x))?'-':(+x).toLocaleString('en-US',{minimumFractionDigits:n||0,maximumFractionDigits:n||0});
const LK='dcState';
/* v2.9.4 ค่าตั้งต้นตามผู้ใช้: ข้อมูลจาก Support + Anchor · A4 · กรอบ + Title block · ละเอียด · ติ๊กสรุปผล + หมายเหตุ */
/* v2.9.8 Title block แบบก่อสร้าง ตามไฟล์ตัวอย่าง (แถบขวาแคบ A3) — ทุกช่องป้อนค่าได้ */
const TB2F=[['company','บริษัท / ผู้จัดทำ (หัวแถบ)','text'],['addr','ที่อยู่ / โทร / เว็บไซต์ (หลายบรรทัด)','area'],['owner','OWNER : เจ้าของโครงการ','area'],['arch','ARCHITECTS : สถาปนิก (ชื่อ · ใบอนุญาต)','area'],
  ['str','STRUCTURAL ENGINEERS : วิศวกรโครงสร้าง (ชื่อ · ใบอนุญาต)','area'],['elec','ELECTRICAL ENGINEERS : วิศวกรไฟฟ้า','area'],['mech','MECHANICAL ENGINEERS : วิศวกรเครื่องกล','area'],['env','ENVIRONMENTAL ENGINEERING : วิศวกรสิ่งแวดล้อม','area'],
  ['ind','INDUSTRIAL ENGINEERING : วิศวกรอุตสาหการ','area'],['intr','INTERIOR DESIGNERS : มัณฑนากร','area'],['cont','CONTRACTOR : ผู้รับเหมา','area'],['arch2','ARCHITECTS (ที่ปรึกษา / ผู้ควบคุมงาน)','area'],
  ['proj','PROJECT NAME : ชื่อโครงการ (ว่าง = ใช้ชื่อโครงการ)','area'],['loc','LOCATION : สถานที่ก่อสร้าง','area'],['title','DRAWING TITLE : ชื่อแบบ (ว่าง = ชื่อแผ่นอัตโนมัติ)','text'],
  ['rev','ISSUED / REVISION : บรรทัดละรายการ “ครั้งที่ | รายละเอียด | โดย | วันที่”','area'],['drawn','DRAWING BY : ผู้เขียนแบบ (ว่าง = ผู้ออกแบบ)','text'],['drawnDate','DATE (ผู้เขียนแบบ)','text'],
  ['apv','APPROVED BY : ผู้อนุมัติ (ว่าง = ผู้ตรวจ)','text'],['apvDate','DATE (ผู้อนุมัติ)','text'],['job','JOB No : เลขที่งาน','text'],['prefix','DRAWING No : อักษรนำหน้าเลขแผ่น','text']];
const TB2D={style:'pdf',logo:'',company:'',addr:'',owner:'',arch:'',str:'',elec:'',mech:'',env:'',ind:'',intr:'',cont:'',arch2:'',proj:'',loc:'',title:'',rev:'0 | ออกแบบครั้งแรก (FIRST ISSUE) | - | -',drawn:'',drawnDate:'',apv:'',apvDate:'',job:'',prefix:'S-'};
const DEF={dv:294,mode:'calc',src:'both',lvl:'full',flow:'cont',tbpos:'bottom',tbo:9,frame:true,zoom:'fit',tb2:Object.assign({},TB2D),
  calc:{paper:'A4',off:{}},dwg:{paper:'A3',off:{},scale:{},dims:true,marks:true,lvl:'full'},
  boq:{paper:'A4',off:{},sets:1,waste:5,labour:30,vat:true,price:true,unit:{}},edits:{},notes:'',
  /* v2.9.8 รูปแบบตัวอักษรรายการคำนวณ: ใช้รูปแบบเดียวทั้งเล่ม · ค่าตั้งต้น สีดำ 10.5 pt */
  rs:{font:'Sarabun',fs:10.5,fg:'#000000',hc:'#000000',ok:'#1a7f37',ng:'#c0392b'}};
const FONTS=[['Sarabun','Sarabun'],['TH Sarabun New','TH Sarabun New'],['Leelawadee UI','Leelawadee UI'],['Tahoma','Tahoma'],['Arial','Arial'],['Times New Roman','Times New Roman'],['Angsana New','Angsana New'],['Cordia New','Cordia New']];
const RS_KEYS=['font','fs','fg','hc','ok','ng'];
function rsCss(){ const r=Object.assign({},DEF.rs,S.rs||{}), f=String(r.font||'Sarabun').replace(/["'<>;{}\\]/g,''), col=c=>/^#[0-9a-f]{3,8}$/i.test(c||'')?c:'#000000', fs=Math.min(20,Math.max(7,+r.fs||10.5));
  return `--dc-font:'${f}','Sarabun','TH Sarabun New','Leelawadee UI',Tahoma,sans-serif;--dc-fs:${fs}pt;--dc-fg:${col(r.fg)};--dc-hc:${col(r.hc)};--dc-ok:${col(r.ok)};--dc-ng:${col(r.ng)}`; }
function load(){ try{ const o=JSON.parse(localStorage.getItem(LK)||'null'); if(o&&typeof o==='object'){ const r=JSON.parse(JSON.stringify(DEF)); ['calc','dwg','boq'].forEach(k=>Object.assign(r[k],o[k]||{})); ['mode','src','lvl','flow','tbpos','tbo','frame','zoom','notes'].forEach(k=>{ if(k in o) r[k]=o[k]; }); r.rs=Object.assign({},DEF.rs,o.rs||{}); r.tb2=Object.assign({},TB2D,o.tb2||{}); r.edits=o.edits||{};
    if(o.dv!==294){ r.src='both'; r.lvl='full'; r.frame=true; r.calc.paper='A4'; ['sum','note'].forEach(k=>{ delete r.calc.off[k]; }); }   // ย้ายค่าเก่า → ค่าตั้งต้นใหม่ครั้งเดียว
    return r; } }catch(e){} return JSON.parse(JSON.stringify(DEF)); }
let S=load(); let saveT=0;
function save(){ clearTimeout(saveT); saveT=setTimeout(()=>{ try{ localStorage.setItem(LK,JSON.stringify(S)); }catch(e){} },120); }
const PAPER={A4:[210,297],A3:[297,420],A2:[420,594],A1:[594,841],A0:[841,1189]};   /* v2.13.3 ISO 216 เพิ่ม A1 · A0 (ใช้ในชุดแบบ) */
const SCALES=[1,2,2.5,5,10,15,20,25,30,40,50,75,100,150,200];
const SCALES_ISO=[1,2,5,10,20,50,100,200];
  /* v2.13.2: รายการสเกลรายแผ่นตามโหมด — ติ๊ก ISO = เฉพาะ ISO 5455 (1:1,2,5,10,20,50,100,200); ไม่ติ๊ก = ครบชุด · ถ้าแผ่นนั้นเคยเลือกค่านอก ISO ไว้ ให้ยังแสดงค่านั้นเพื่อไม่ให้หายเงียบ ๆ */
  const scaleList=cur=>{ const L=(S.dwg&&S.dwg.iso===false)?SCALES:SCALES_ISO; const c=Number(cur); return (c&&L.indexOf(c)<0)?L.concat([c]).sort((a,b)=>a-b):L; };   /* v2.13.1 สเกลแนะนำ ISO 5455 (1:1 · 1:2 · 1:5 · 1:10 · 1:20 · 1:50 · 1:100 · 1:200) */
const LW={thick:0.5,thin:0.25,fine:0.18};   /* v2.13.1 น้ำหนักเส้น ISO 128 (กระดาษ A3/A4: หนา 0.5 : บาง 0.25 = 2:1) */
const TXH={n:2.5,t:3.5,s:1.8};   /* v2.13.1 ความสูงตัวอักษร ISO 3098: ทั่วไป 2.5 mm · หัวข้อรูป 3.5 mm */
/* v2.13.3 มาตรฐานเขียนแบบปรับเองได้ — ISO 128-20 กลุ่มเส้น [หนา, บาง, ละเอียด] · ISO 3098 ความสูงตัวอักษร h (= ความสูงตัวพิมพ์ใหญ่, ชุด 1.8/2.5/3.5/5/7) · ISO 129-1 ปลายเส้นบอกระยะ
   ค่า 'auto' = ตามขนาดกระดาษ: A4/A3 กลุ่ม 0.5 · h 2.5 · หัวข้อ 3.5 | A2/A1/A0 กลุ่ม 0.7 · h 3.5 · หัวข้อ 5 */
const LGRP={'0.35':[0.35,0.18,0.13],'0.5':[0.5,0.25,0.18],'0.7':[0.7,0.35,0.25],'1':[1,0.5,0.35]};
const TXS=[1.8,2.5,3.5,5,7];
const CAP=0.72;   // ความสูงตัวพิมพ์ใหญ่ ≈ 0.72 × font-size → font-size = h ÷ 0.72 (DXF ใช้ความสูงตัวพิมพ์ใหญ่ = h ตรง)
const DIMS={term:'tick',gap:1,ext:2,du:'cm'};
const STD_DEF={lg:'auto',th:'auto',tt:'auto',term:'tick',gap:1,ext:2,du:'cm'};
const clampN=(v,a,b,d)=>{ v=parseFloat(v); return isFinite(v)?Math.min(b,Math.max(a,v)):d; };
function stdAuto(){ const p=(S.dwg&&S.dwg.paper)||'A3', big=/^A[0-2]$/.test(p); return {lg:big?'0.7':'0.5',th:big?3.5:2.5,tt:big?5:3.5}; }
function stdGet(){ const u=Object.assign({},STD_DEF,(S.dwg&&S.dwg.std)||{}), a=stdAuto();
  return {lg:LGRP[u.lg]?u.lg:a.lg, th:TXS.indexOf(+u.th)>=0?+u.th:a.th, tt:TXS.indexOf(+u.tt)>=0?+u.tt:a.tt, term:['tick','arrow','dot'].indexOf(u.term)>=0?u.term:'tick',
    gap:clampN(u.gap,0,3,1), ext:clampN(u.ext,1,5,2), du:u.du==='mm'?'mm':'cm', u, a}; }
function applyStd(){ const g=stdGet(), L=LGRP[g.lg]; LW.thick=L[0]; LW.thin=L[1]; LW.fine=L[2]; TXH.n=g.th; TXH.t=g.tt; TXH.s=Math.max(2.5,TXS[Math.max(0,TXS.indexOf(g.th)-1)]);   // ข้อความรอง ≥ 2.5 mm (ISO 3098)
  DIMS.term=g.term; DIMS.gap=g.gap; DIMS.ext=g.ext; DIMS.du=g.du; return g; }
function stdReset(){ Object.assign(LW,{thick:0.5,thin:0.25,fine:0.18}); Object.assign(TXH,{n:2.5,t:3.5,s:1.8}); Object.assign(DIMS,{term:'tick',gap:1,ext:2,du:'cm'}); }   // รายการคำนวณ/BOQ ใช้ค่ามาตรฐาน A4 เสมอ
const fz=(h,k)=>+(h/CAP*k).toFixed(4);   // font-size (หน่วยรูป) จากความสูงตัวอักษร ISO h (mm บนกระดาษ)
/* ความยาวขีดของเส้นตามกระดาษ (ISO 128-20 / ตรงกับ LTYPE ใน DXF): เส้นศูนย์กลาง 12-3-2-3 mm · เส้นประ 4-2 mm */
const dashOf=(cl,k)=>cl==='dc-cl'?[12,3,2,3].map(v=>+(v*k).toFixed(3)).join(' '):[4,2].map(v=>+(v*k).toFixed(3)).join(' ');
const lwSvg=(g,k)=>g.replace(/class="(dc-pl|dc-mem|dc-sec|dc-stl|dc-grout|dc-rod)"/g,(m)=>m+` stroke-width="${LW.thick*k}"`).replace(/class="(dc-cl|dc-hl|dc-thr)"/g,(m,c)=>m+` stroke-width="${LW.fine*k}"`+(c==='dc-cl'?` style="stroke-dasharray:${dashOf(c,k)}"`:''))
  .replace(/class="(dc-foot|dc-hid)"/g,(m,c)=>m+` style="stroke-dasharray:${dashOf(c,k)}"`);
const STEEL_RHO=7.85e-3;           // kg / cm³
const VER=()=>((document.querySelector('meta[name="app-version"]')||{}).content)||((window.APP_VERSION)||'');

/* ---------------- โครงสร้างหัวข้อ (ติ๊กเลือก) ---------------- */
const TREE={
 calc:[
  {id:'cover',t:'ปก (Cover)'},{id:'toc',t:'สารบัญ'},
  {id:'proj',t:'รายละเอียดโครงการ',main:1},
  {id:'code',t:'มาตรฐานและสมมติฐานการออกแบบ',main:1},
  {id:'mat',t:'คุณสมบัติวัสดุ',main:1},
  {id:'parts',t:'รายการชิ้นส่วน',main:1,kids:[{id:'parts-main',t:'ชิ้นส่วนหลัก (Member)',src:'s'},{id:'parts-sub',t:'ชิ้นส่วนย่อย (แผ่นเหล็ก · Anchor · Bolt · รอยเชื่อม)'}]},
  {id:'load',t:'น้ำหนักและแรงกระทำ',main:1,kids:[{id:'load-case',t:'Load Case และน้ำหนักที่จุด',src:'s'},{id:'load-combo',t:'Load Combination',src:'s'},{id:'load-member',t:'แรงบน Member',src:'s'},{id:'load-wt',t:'น้ำหนักโครงสร้าง (Self weight)'},{id:'load-anc',t:'แรงที่ Anchor (Load Case)',src:'a'}]},
  {id:'fig',t:'รูปแบบจำลอง',main:1,kids:[{id:'fig-2d',t:'รูป 2D แบบจำลอง (รูปด้าน · ระยะ · เบอร์)'},{id:'fig-3d',t:'รูป 3D แรเงา'},{id:'fig-diag',t:'แผนภาพผลวิเคราะห์ (ตามที่แสดงบนจอ)',src:'s'}]},
  {id:'ana',t:'ผลการวิเคราะห์โครงสร้าง',main:1,src:'s',kids:[{id:'ana-react',t:'แรงปฏิกิริยาที่จุดรองรับ'},{id:'ana-force',t:'แรงภายในสูงสุดของ Member'},{id:'ana-cmb',t:'ตารางสรุปแรงออกแบบ × Load Combination'},{id:'ana-plf',t:'แรงที่แผ่นยึด / Anchor ทุก Combination'},{id:'ana-diag',t:'แผนภาพ G · D · M · V · N ทุก Combination'},{id:'ana-defl',t:'การโก่งตัว'}]},
  {id:'des',t:'ผลการออกแบบ Support (AISC 360-22)',main:1,src:'s',kids:[{id:'des-mem',t:'Member (แรงดึง · อัด · ดัด · เฉือน · แรงร่วม)'},{id:'des-plate',t:'แผ่นยึด (Base / Wall plate)'},{id:'des-joint',t:'จุดต่อ (Bolt · Gusset · รอยเชื่อม)'},{id:'des-dev',t:'อุปกรณ์รับท่อ · เกณฑ์ NFPA 13 / MSS SP-58 (v2.10)'},{id:'des-found',t:'เสา คสล. + ฐานราก (ACI 318-25 · กฎกระทรวง 2566) v2.11'}]},
  {id:'anc',t:'ผลการออกแบบ Anchor (ACI 318-25 บทที่ 17)',main:1,src:'a',kids:[{id:'anc-in',t:'ข้อมูลออกแบบ Anchor'},{id:'anc-fig',t:'ผังแปลน Anchor 2D'},{id:'anc-res',t:'ผลตรวจทุก Load Case · เปรียบเทียบโหมด'},{id:'anc-detail',t:'รายการคำนวณ (สมการ + แทนค่า)'}]},
  {id:'con',t:'แบบขยายจุดต่อ — รายการคำนวณทีละเบอร์',main:1,kids:[{id:'con-geo',t:'ข้อมูลจุดต่อ (ขนาด · Anchor · คอนกรีต · พิกัด)'},{id:'con-fig',t:'รูปขยายจุดต่อ'},{id:'con-dir',t:'ทิศแรง Reaction → แรงบน Anchor',src:'s'},{id:'con-pl',t:'ตรวจแผ่นยึด · รอยเชื่อม · Bolt (AISC)'},{id:'con-anc',t:'Anchor ACI 318-25 บทที่ 17 (สมการ + แทนค่าเต็ม)'}]},
  {id:'sum',t:'สรุปผลการออกแบบ',main:1},
  {id:'note',t:'รายการที่เขียนเพิ่ม (หมายเหตุ)',main:1}],
 dwg:[
  {id:'s1',t:'แผ่นที่ 1 หมายเหตุทั่วไป · รายละเอียดวัสดุ · ตารางวัสดุ',kids:[{id:'s1-note',t:'หมายเหตุทั่วไป / รายละเอียดวัสดุ'},{id:'s1-tab',t:'ตารางรายการวัสดุ (เบอร์ Mark)'}]},
  {id:'s2',t:'แผ่นที่ 2 รูปด้าน (Elevation)',sc:1,kids:[{id:'s2-mk',t:'ตารางเบอร์ชิ้นส่วน + รายละเอียด (ข้างรูปด้าน)'}]},
  {id:'s3',t:'แผ่นที่ 3 รูปตัดชิ้นส่วน (Sections)',sc:1},
  {id:'s4',t:'แผ่นที่ 4 แบบขยายจุดต่อทีละเบอร์ (ตามที่เลือก · ละเอียด/สรุป)',sc:1},
  {id:'s4t',t:'แผ่น แบบขยายมาตรฐาน (Typical): Anchor · รอยเชื่อม · Bolt',sc:1},
  {id:'s5',t:'แผ่นที่ 5 รูป 3D แรเงา (Isometric)'},
  {id:'s6',t:'แผ่นที่ 6 เสา คสล. + ฐานราก (หน้าตัด · แปลน · รูปตัด · 3D)'}],
 boq:[
  {id:'b-mem',t:'1. งานเหล็กรูปพรรณ (Member)'},{id:'b-pl',t:'2. งานแผ่นเหล็ก'},{id:'b-anc',t:'3. Anchor / พุก'},
  {id:'b-bolt',t:'4. Bolt จุดต่อ'},{id:'b-weld',t:'5. งานเชื่อม'},{id:'b-paint',t:'6. งานสีกันสนิม'},{id:'b-grout',t:'7. ปูนเกราต์ (Non-shrink)'},{id:'b-dev',t:'9. อุปกรณ์รับท่อ (Pipe attachments)'},{id:'b-found',t:'10. งานเสา คสล. + ฐานราก'},{id:'b-lab',t:'8. ค่าแรงติดตั้ง'}]};
const MODES=[['calc','📑','รายการคำนวณ'],['dwg','📐','แบบก่อสร้าง'],['boq','💰','BOQ ปริมาณวัสดุ']];
const isOn=(id)=>!S[S.mode].off[id];

/* ---------------- รวบรวมข้อมูล ---------------- */
function app(){ const a=document.querySelector('.app-tab.active'); return a?a.dataset.tab:'support'; }
function projData(){ const g=id=>(($(id)||{}).value||'').trim();
  return {name:g('projName'),el:g('projElement'),no:g('projCalcNo'),des:g('projDesigner'),chk:g('projChecker'),date:g('projDate')||new Date().toLocaleDateString('th-TH')}; }
function supLast(){ const U=window.SupportUI; if(!U||!U._st) return null; if(!U._st.last){ try{ U.compute(); }catch(e){} } return U._st.last||null; }
function ancLast(){ try{ return (typeof lastResult!=='undefined'&&lastResult)?lastResult:null; }catch(e){ return null; } }
function srcOf(){ const AS=window.AnchorSync, linked=AS&&AS.linked&&AS.linked();
  let s=S.src==='auto'?(linked?'both':(app()==='anchor'?'anchor':'support')):S.src;
  if(s!=='anchor'&&!supLast()) s='anchor'; return s; }
function ancVals(){ const AS=window.AnchorSync, AP=window.AnchorPoints;
  if(AS&&AS.anVals) try{ return AS.anVals(AP&&AP.state&&AP.state.list&&AP.state.list.length?AP.state.active:0); }catch(e){}
  const g=id=>(($(id)||{}).value); return {B:+g('p3B'),N:+g('p3N'),tp:+g('p3T'),nb:document.querySelectorAll('#coordTable tbody tr').length,fc:+g('fc'),ha:+g('ha'),size:g('anchorSize'),hef:+g('hef'),type:''}; }
function ancBolts(){ const rows=[...document.querySelectorAll('#coordTable tbody tr')]; return rows.map(tr=>{ const x=tr.querySelector('.bx,[data-bx],input'), ins=tr.querySelectorAll('input'); return {x:+(ins[0]||{}).value||0,y:+(ins[1]||{}).value||0}; }); }
function ctx(){
  const src=srcOf(), L=src!=='anchor'?supLast():null, SE=window.SupportEngine||{};
  const c={src,L,SE,proj:projData(),ver:VER(),hasS:!!L,hasA:src!=='support'&&!!$('anchorSize')};
  c.A=c.hasA?ancVals():null; c.AR=c.hasA?ancLast():null; c.parts=parts(c); return c; }
const dia=sz=>{ const m=/(\d+(\.\d+)?)/.exec(sz||''); return m?(+m[1])/10:1.2; };   // M12 → 1.2 cm
function memLen(md,m){ const a=md.nodes.find(n=>n.id===m.i), b=md.nodes.find(n=>n.id===m.j); return a&&b?Math.hypot(b.x-a.x,b.y-a.y):0; }
function secPerim(s){ if(!s) return 0; if(s.type==='H') return 2*s.d+4*s.bf-2*s.tw; if(s.type==='C') return 2*s.d+4*s.bf-2*s.tw; if(s.type==='L') return 4*s.b; if(s.type==='RHS') return 4*s.d; if(s.type==='ROD') return Math.PI*(s.d||1.2); return 2*((s.d||10)+(s.bf||s.b||5)); }
const GRP={arm:'แขนยื่น',post:'เสา',brace:'ค้ำยัน / Tie',beam:'คาน'};
/* รายการชิ้นส่วนพร้อมเบอร์ (Mark) — ใช้ร่วมกันทั้งรายการคำนวณ แบบ และ BOQ */
function parts(c){
  const P={mem:[],pl:[],anc:[],bolt:[],weld:[],grout:[],dev:[]}, L=c.L, A=c.A;
  /* v2.10 อุปกรณ์รับท่อ (Hanger · U-bolt · Shoe · PTFE · Guide · Stop · Spring) */
  if(L&&L.cfg&&L.cfg.dev&&window.SupportPipe) P.dev=SupportPipe.boq(L.cfg);
  if(L){ const md=L.an.model, map={};
    md.members.forEach(m=>{ const k=m.sec.name; if(!map[k]){ map[k]={mark:'M'+(P.mem.length+1),sec:m.sec,name:k,ids:[],grp:[],len:0,lens:[]}; P.mem.push(map[k]); }
      const L1=memLen(md,m); map[k].ids.push(m.id); map[k].lens.push(L1); map[k].len+=L1; if(map[k].grp.indexOf(GRP[m.group]||m.group)<0) map[k].grp.push(GRP[m.group]||m.group); });
    P.mem.forEach(x=>{ x.w=x.sec.w||0; x.wt=x.w*x.len/100; x.paint=secPerim(x.sec)*x.len/1e4; });
    const pmap={};
    (L.pcs||[]).forEach(p=>{ const pl=p.pl, stl=!!p.sb, mn=p.mnt||{}, k=`${pl.B}x${pl.N}x${pl.tp}`+(stl?'|'+mn.type+mn.sec+mn.bd:'')+(!stl&&pl.ad?`|ad:${pl.ad.size}/${pl.ad.hef}/${pl.ad.tk}/`+JSON.stringify(pl.bn||[]):'')+(!stl?'|fc:'+fcP(c,p):''); /* v2.9.12 f'c ต่างกัน = คนละเบอร์ */ const nb=(SE_anchorLayout(c,p.face,pl)||[]).length;
      if(!pmap[k]){ pmap[k]={mark:'PL'+(P.pl.length+1),B:pl.B,N:pl.N,tp:pl.tp,ed:pl.ed,ed2:pl.ed2,nPerRow:pl.nPerRow,bn:!stl&&pl.bn?pl.bn:null,ad:!stl&&pl.ad?pl.ad:null,fc:stl?0:fcP(c,p),face:p.face,n:0,nodes:[],labels:[],nb,sec:p.sec,pcs:[],steel:stl,mnt:mn,par:!!p.par}; P.pl.push(pmap[k]); }
      pmap[k].n++; pmap[k].nodes.push(p.node); pmap[k].labels.push(p.label); pmap[k].pcs.push(p); });
    P.pl.forEach(x=>{ x.wt1=x.B*x.N*x.tp*STEEL_RHO; x.wt=x.wt1*x.n; });
    const nAnc=P.pl.filter(x=>!x.steel).reduce((s,x)=>s+x.nb*x.n,0), sz=A&&A.size||(($('anchorSize')||{}).value)||'M12', hef=A&&A.hef||+(($('hef')||{}).value)||10;
    /* v2.9.11 Anchor แยก Mark ตามแบบรอยต่อที่รับจากหน้า Anchor (ขนาด · h_ef · ชนิด ของแต่ละแผ่น) */
    const ty0=A&&A.type||(((($('anchorType')||{}).selectedOptions||[])[0]||{}).textContent||'').trim(), amap={};
    if(nAnc) P.pl.filter(x=>!x.steel&&!x.gusset).forEach(x=>{ const ad=x.ad, z=ad?ad.size:sz, h=ad?+ad.hef:+hef, ty=ad?(ad.type||ty0):ty0, kk=z+'|'+h+'|'+ty;
      if(!amap[kk]){ amap[kk]={mark:'AB'+(P.anc.length+1),size:z,hef:h,n:0,len:0,type:ty,fromA:!!ad}; P.anc.push(amap[kk]); }
      const q=amap[kk]; q.n+=x.nb*x.n; q.len=Math.max(q.len,ancLen(z,h,x)); x.am=q.mark; });   /* v2.13.4 ความยาว Anchor สูตรเดียวกับแบบขยาย Typical (h_ef + เกราต์ + แผ่น + แหวน + น็อต + 3 เกลียว) */
    const cfg=L.cfg; if(cfg.bolt&&(L.jcs||[]).length){ const nj=(L.jcs||[]).length; P.bolt.push({mark:'B1',d:cfg.bolt.d,grade:cfg.bolt.grade||'',n:(cfg.bolt.n||2)*nj,tp:cfg.bolt.tp,joints:nj,labels:L.jcs.map(j=>j.label)});
      L.jcs.forEach((j,i)=>{ if(j.type==='gusset'){ const g=cfg.bolt.geo&&cfg.bolt.geo.H?cfg.bolt.geo:null; const Bg=g&&g.B||15, Hg=g&&g.H||15; const nbg=cfg.bolt.n||2, sg=3*dia(cfg.bolt.d||'M16'), bts=g&&Array.isArray(g.pts)&&g.pts.length?g.pts.map(q=>({x:+q[0]||0,y:+q[1]||0})):Array.from({length:nbg},(_,k)=>({x:0,y:+((k-(nbg-1)/2)*sg).toFixed(2)})); /* v2.13.0 ตำแหน่ง Bolt บนแผ่นประกับ (เดิมใช้ผัง Anchor → NaN) */ P.pl.push({mark:'GP'+(i+1),B:Bg,N:Hg,tp:cfg.bolt.tp,n:1,nb:nbg,bd:cfg.bolt.d||'M16',bolts:bts,gusset:true,est:!(g),labels:[j.label+(g?'':' (ขนาดประมาณ — ตรวจตามแบบขยายจุดต่อ)')],wt1:Bg*Hg*cfg.bolt.tp*STEEL_RHO,wt:Bg*Hg*cfg.bolt.tp*STEEL_RHO}); } }); }
    /* v2.9.3 Bolt ยึดแผ่นเข้ากับคาน/เสาเหล็ก (จุดยึดเหล็ก) */
    P.pl.filter(x=>x.steel).forEach((x,i)=>{ const s2=(c.SE.SECTIONS||{})[x.mnt.sec]||{}, ts=x.mnt.type==='stBeam'&&x.face==='wall'?(s2.tw||0.6):(s2.tf||1); P.bolt.push({mark:'B'+(P.bolt.length+1),d:x.mnt.bd,grade:x.mnt.bg||'',n:x.nb*x.n,tp:x.tp,len:x.tp+ts+2.5*dia(x.mnt.bd),labels:[x.mark+' → '+(c.SE.mountName?c.SE.mountName(x.mnt):'')+' '+x.mnt.sec],mount:true}); });
    const w=cfg.w||0.3; let wl=0; (L.pcs||[]).forEach(p=>{ wl+=secPerim(p.sec); }); if(wl) P.weld.push({mark:'W1',size:w,len:wl,elec:'E70XX',where:'Member ↔ แผ่นยึด (ทุกด้านรอบหน้าตัด)'});
    P.pl.filter(x=>x.face==='floor'&&!x.steel).forEach(x=>P.grout.push({mark:'G-'+x.mark,area:x.B*x.N*x.n,th:2.5}));
  } else if(A){
    P.pl.push({mark:'PL1',B:A.B,N:A.N,tp:A.tp,n:1,nb:A.nb,face:'wall',labels:['แผ่นยึด (หน้า Anchor)'],wt1:A.B*A.N*A.tp*STEEL_RHO,wt:A.B*A.N*A.tp*STEEL_RHO,bolts:ancBolts()});
    P.anc.push({mark:'AB1',size:A.size,hef:A.hef,n:A.nb,len:ancLen(A.size,A.hef,{tp:A.tp,face:'wall'}),type:A.type});
  }
  return P;
}
/* v2.9.11 Anchor ของแผ่น (Mark ตามแบบรอยต่อ) และแถว Anchor ตามแนว N (ผังจริงจากหน้า Anchor ถ้ามี) */
function ancOf(P,p){ const x=P.pl.find(q=>q.pcs&&q.pcs.indexOf(p)>=0)||{}; return P.anc.find(a=>a.mark===x.am)||P.anc[0]||{hef:10,size:'M12'}; }
function rowsOf(pl){ if(Array.isArray(pl.bn)&&pl.bn.length) return [...new Set(pl.bn.map(q=>+(+q[1]).toFixed(2)))]; return [-(pl.N/2-pl.ed),pl.N/2-pl.ed]; }
function SE_anchorLayout(c,face,pl){ try{ return c.SE.anchorLayout(face,pl); }catch(e){ return []; } }

/* ---------------- ตัวช่วยตาราง / หัวข้อ ---------------- */
const tbl=(head,rows,cls)=>`<table class="dc-t ${cls||''}"><thead><tr>${head.map(h=>`<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.map(r=>`<tr>${r.map(x=>`<td>${x}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
const okb=ok=>ok?'<b class="dc-ok">✔ ผ่าน</b>':'<b class="dc-ng">✘ ไม่ผ่าน</b>';
const ed=(k,html,tag)=>`<${tag||'div'} class="dc-ed" data-ek="${k}">${html}</${tag||'div'}>`;
function secName(s){ return s?s.name:'-'; }

/* ---------------- รูป 2D (รูปด้าน) แบบมีสเกลจริง ---------------- */
/* k = cm (model) ต่อ 1 mm บนกระดาษ = scale/10 · ข้อความ/ลูกศรคงขนาดบนกระดาษ */
function bboxS(c,k){ const mg=Math.max(30,(k||1)*26); const md=c.L.an.model, xs=md.nodes.map(n=>n.x), ys=md.nodes.map(n=>n.y); const wall=((md.plates||[])[0]||{}).face==='wall', ceil=(md.plates||[]).some(q=>q.face==='ceil');
  const mb=window.SupportUI&&SupportUI.mountBox?SupportUI.mountBox(c.L.cfg,md):null; if(mb){ xs.push(mb[0]-(wall?26:0),mb[2]+(wall?0:26)); ys.push(mb[1]-4,mb[3]); }
  const x0=Math.min(...xs,wall?-25:Infinity), x1=Math.max(...xs), y0=Math.min(...ys,wall?Infinity:-20), y1=Math.max(...ys,ceil?20:-Infinity);
  return {x0:x0-mg,x1:x1+mg,y0:y0-mg,y1:y1+mg,wall,ceil}; }
/* v2.13.3 เส้นบอกระยะตาม ISO 129-1: เส้นช่วยเว้นจากผิวงาน (gap) และเลยเส้นบอกระยะ (ext) · ปลายขีดเฉียง 45° / ลูกศรทึบ / จุด · ตัวเลขอยู่เหนือเส้น อ่านจากล่างหรือขวา */
function dimLine(xa,ya,xb,yb,t,k,off){ const dx=xb-xa, dy=yb-ya, L=Math.hypot(dx,dy)||1, ux=dx/L, uy=dy/L, nx=-uy, ny=ux, o=off*k, sg=o<0?-1:1;
  const ax=xa+nx*o, ay=ya+ny*o, bx=xb+nx*o, by=yb+ny*o, e=DIMS.ext*k, gp=Math.min(DIMS.gap*k,Math.abs(o)*0.4);
  let tm='';
  if(DIMS.term==='arrow'){ const al=2.5*k, aw=al*0.27, inn=L>2.6*al, s2=inn?1:-1, ah=(px,py,dir)=>`<path d="M${px},${py} L${px+dir*ux*al+nx*aw},${py+dir*uy*al+ny*aw} L${px+dir*ux*al-nx*aw},${py+dir*uy*al-ny*aw}z" class="dc-dimt"/>`;
    tm=ah(ax,ay,s2)+ah(bx,by,-s2)+(inn?'':`<line x1="${ax-ux*al*2}" y1="${ay-uy*al*2}" x2="${ax}" y2="${ay}"/><line x1="${bx}" y1="${by}" x2="${bx+ux*al*2}" y2="${by+uy*al*2}"/>`); }
  else if(DIMS.term==='dot') tm=`<circle cx="${ax}" cy="${ay}" r="${0.55*k}" class="dc-dimt"/><circle cx="${bx}" cy="${by}" r="${0.55*k}" class="dc-dimt"/>`;
  else { const h2=1.5*k, vx=(ux-nx)/Math.SQRT2*h2, vy=(uy-ny)/Math.SQRT2*h2, w=+(LW.thin*1.4*k).toFixed(4);
    tm=`<line x1="${ax-vx}" y1="${ay-vy}" x2="${ax+vx}" y2="${ay+vy}" stroke-width="${w}"/><line x1="${bx-vx}" y1="${by-vy}" x2="${bx+vx}" y2="${by+vy}" stroke-width="${w}"/>`; }
  let th=Math.atan2(dy,dx)*180/Math.PI; if(th>90.001) th-=180; else if(th<=-90.001) th+=180; if(Math.abs(dx)<1e-6) th=-90;
  const r=th*Math.PI/180, upx=Math.sin(r), upy=-Math.cos(r), tg=0.9*k, mx=(ax+bx)/2+upx*tg, my=(ay+by)/2+upy*tg;
  return `<g class="dc-dim"><line x1="${xa+nx*gp*sg}" y1="${ya+ny*gp*sg}" x2="${ax+nx*e*sg}" y2="${ay+ny*e*sg}"/><line x1="${xb+nx*gp*sg}" y1="${yb+ny*gp*sg}" x2="${bx+nx*e*sg}" y2="${by+ny*e*sg}"/><line x1="${ax}" y1="${ay}" x2="${bx}" y2="${by}"/>${tm}`+
   `<text x="${mx}" y="${my}" font-size="${fz(TXH.n,k)}" text-anchor="middle"${Math.abs(th)>1e-6?` transform="rotate(${+th.toFixed(3)},${mx},${my})"`:''}>${t}</text></g>`; }
/* ระยะตามหน่วยที่ตั้ง (ค่าในแบบจำลองเป็น cm) */
const dimT=v=>DIMS.du==='mm'?fx(v*10,0):fx(v,1)+' cm';
function bubble(x,y,t,k){ const r=Math.max(3.4,TXH.n*1.45)*k; return `<g class="dc-mk"><circle cx="${x}" cy="${y}" r="${r}"/><text x="${x}" y="${y+TXH.n/2*k}" font-size="${fz(TXH.n,k)}" text-anchor="middle">${t}</text></g>`; }
function hatch(x0,y0,x1,y1,k){ let g=`<rect x="${x0}" y="${y0}" width="${x1-x0}" height="${y1-y0}" class="dc-conc"/>`; const s=3*k; for(let t=x0-(y1-y0);t<x1;t+=s){ const ax=Math.max(x0,t), ay=y1-(ax-t), bx=Math.min(x1,t+(y1-y0)), by=y1-(bx-t); if(bx>ax) g+=`<line x1="${ax}" y1="${ay}" x2="${bx}" y2="${by}" class="dc-hl"/>`; } return g; }
/* v2.9.3 ชิ้นส่วนรองรับตามชนิดจุดยึด (ผนัง/พื้น · คาน/เสา คสล. · คาน/เสาเหล็ก) — พิกัด cm ของแบบจำลอง */
function mountDoc(c,B,Y,k){ const md=c.L.an.model, cfg=c.L.cfg, SE=c.SE; let g='', strip=false; const nd=id=>md.nodes.find(n=>n.id===id);
  const ST=(x0,y0,x1,y1)=>`<rect x="${Math.min(x0,x1)}" y="${Math.min(y0,y1)}" width="${Math.abs(x1-x0)}" height="${Math.abs(y1-y0)}" class="dc-stl" fill="#dde4ec" stroke="#333"/>`, H=(x0,y0,x1,y1)=>hatch(Math.min(x0,x1),Math.min(y0,y1),Math.max(x0,x1),Math.max(y0,y1),k);
  const T=(x,y,t,an)=>`<text x="${x}" y="${y}" font-size="${fz(TXH.s,k)}"${an?` text-anchor="${an}"`:''}>${esc(t)}</text>`;
  (md.plates||[]).forEach((pl,i)=>{ const m=pl.mnt||(SE.mountOf?SE.mountOf(cfg,i):{type:'rcWall'}), n=nd(pl.node); if(!n) return; const s=(SE.SECTIONS||{})[m.sec]||{}, wall=pl.face==='wall';
    if(m.type==='rcWall'){ if(!strip){ strip=true; g+=wall?hatch(-18,Y(B.y1-10),0,Y(B.y0+10),k):pl.face==='ceil'?hatch(B.x0+10,Y(15),B.x1-10,Y(0),k)+T(B.x1-12,Y(15)-1.5*k,'ท้องพื้น คสล.','end'):hatch(B.x0+10,Y(0),B.x1-10,Y(-15),k); } return; }
    if(wall){ if(m.type==='rcBeam'){ const yt=SE.beamYt?SE.beamYt(m,(cfg.plate||{}).N):m.h/2; g+=H(n.x-m.b,Y(n.y+yt),n.x,Y(n.y+yt-m.h))+T(n.x-m.b-1*k,Y(n.y+yt-m.h)+4*k,`คาน คสล. ${m.b}×${m.h} cm`,'end'); }
      else if(m.type==='rcCol') g+=H(n.x-m.h,Y(B.y1-10),n.x,Y(B.y0+10))+T(n.x-m.h-1*k,Y(B.y0+10)+4*k,`เสา คสล. ${m.b}×${m.h} cm`,'end');
      else if(m.type==='stBeam'){ const xw=n.x-s.tw/2; g+=ST(xw-s.bf/2,Y(n.y+s.d/2),xw+s.bf/2,Y(n.y+s.d/2-s.tf))+ST(xw-s.bf/2,Y(n.y-s.d/2+s.tf),xw+s.bf/2,Y(n.y-s.d/2))+ST(n.x-s.tw,Y(n.y+s.d/2-s.tf),n.x,Y(n.y-s.d/2+s.tf))+T(xw-s.bf/2-1*k,Y(n.y-s.d/2)+4*k,'คานเหล็ก '+m.sec,'end'); }
      else g+=ST(n.x-s.d,Y(B.y1-10),n.x,Y(B.y0+10))+`<line x1="${n.x-s.tf}" y1="${Y(B.y1-10)}" x2="${n.x-s.tf}" y2="${Y(B.y0+10)}" class="dc-cl"/>`+T(n.x-s.d-1*k,Y(B.y0+10)+4*k,'เสาเหล็ก '+m.sec,'end'); }
    else if(pl.face==='ceil'){ /* v2.10.1 ติดท้องพื้น/ท้องคาน — ชิ้นรองรับอยู่ด้านบน */
      if(m.type==='rcBeam') g+=H(n.x-m.b/2,Y(n.y+m.h),n.x+m.b/2,Y(n.y))+T(n.x+m.b/2+2*k,Y(n.y+m.h/2),`คาน คสล. ${m.b}×${m.h} cm`);
      else if(m.type==='rcCol') g+=H(n.x-m.b/2,Y(B.y1-10),n.x+m.b/2,Y(n.y))+T(n.x+m.b/2+2*k,Y(B.y1-14),`เสา คสล. ${m.b}×${m.h} cm`);
      else if(m.type==='stBeam') g+=ST(n.x-s.bf/2,Y(n.y+s.tf),n.x+s.bf/2,Y(n.y))+ST(n.x-s.bf/2,Y(n.y+s.d),n.x+s.bf/2,Y(n.y+s.d-s.tf))+ST(n.x-s.tw/2,Y(n.y+s.d-s.tf),n.x+s.tw/2,Y(n.y+s.tf))+T(n.x+s.bf/2+2*k,Y(n.y+s.d/2),'คานเหล็ก '+m.sec);
      else g+=ST(n.x-s.d/2,Y(B.y1-10),n.x+s.d/2,Y(n.y))+T(n.x+s.d/2+2*k,Y(B.y1-14),'เสาเหล็ก '+m.sec); }
    else { if(m.type==='rcBeam') g+=H(n.x-m.b/2,Y(n.y),n.x+m.b/2,Y(n.y-m.h))+T(n.x+m.b/2+2*k,Y(n.y-m.h/2),`คาน คสล. ${m.b}×${m.h} cm`);
      else if(m.type==='rcCol') g+=H(n.x-m.b/2,Y(n.y),n.x+m.b/2,Y(B.y0+10))+T(n.x+m.b/2+2*k,Y(B.y0+14),`เสา คสล. ${m.b}×${m.h} cm`);
      else if(m.type==='stBeam') g+=ST(n.x-s.bf/2,Y(n.y),n.x+s.bf/2,Y(n.y-s.tf))+ST(n.x-s.bf/2,Y(n.y-s.d+s.tf),n.x+s.bf/2,Y(n.y-s.d))+ST(n.x-s.tw/2,Y(n.y-s.tf),n.x+s.tw/2,Y(n.y-s.d+s.tf))+T(n.x+s.bf/2+2*k,Y(n.y-s.d/2),'คานเหล็ก '+m.sec);
      else g+=ST(n.x-s.d/2,Y(n.y),n.x+s.d/2,Y(B.y0+10))+T(n.x+s.d/2+2*k,Y(B.y0+14),'เสาเหล็ก '+m.sec); } });
  return g; }
/* รูปด้าน Support: y ขึ้น (flip) */
function elevSvg(c,scale,opt){
  opt=opt||{}; const k=scale/10, B=bboxS(c,k), md=c.L.an.model, cfg=c.L.cfg, P=c.parts, W=B.x1-B.x0, H=B.y1-B.y0;
  const Y=y=>B.y1-y+B.y0, nd=id=>md.nodes.find(n=>n.id===id);
  let g='';
  g+=mountDoc(c,B,Y,k);
  // แผ่นยึด + Anchor (จุดยึดเหล็ก = Bolt + น็อตทั้งสองด้าน)
  (c.L.pcs||[]).forEach(p=>{ const n=p.at||nd(p.node); if(!n) return; const pl=p.pl, pm=(P.pl.find(x=>x.pcs&&x.pcs.indexOf(p)>=0)||{}).mark;
    const sb=p.sb&&p.mnt, s2=sb?((c.SE.SECTIONS||{})[p.mnt.sec]||{}):null, ts=sb?(p.mnt.type==='stBeam'&&p.face==='wall'?s2.tw:s2.tf)||1:0, db=sb?dia(p.mnt.bd):0;
    if(sb){ if(p.face==='wall'){ g+=`<rect x="0" y="${Y(n.y+pl.N/2)}" width="${pl.tp}" height="${pl.N}" class="dc-pl"/>`; [-(pl.N/2-pl.ed),pl.N/2-pl.ed].forEach(z=>{ g+=`<line x1="${-ts-1.5*db}" y1="${Y(n.y+z)}" x2="${pl.tp+1.5*db}" y2="${Y(n.y+z)}" class="dc-anc" stroke-width="${db}"/><rect x="${pl.tp}" y="${Y(n.y+z)-db}" width="${0.8*db}" height="${2*db}" class="dc-nut"/><rect x="${-ts-0.8*db}" y="${Y(n.y+z)-db}" width="${0.8*db}" height="${2*db}" class="dc-nut"/>`; }); }
      else if(p.face==='ceil'){ g+=`<rect x="${n.x-pl.N/2}" y="${Y(0)}" width="${pl.N}" height="${pl.tp}" class="dc-pl"/>`; [-(pl.N/2-pl.ed),pl.N/2-pl.ed].forEach(z=>{ g+=`<line x1="${n.x+z}" y1="${Y(ts+1.5*db)}" x2="${n.x+z}" y2="${Y(-pl.tp-1.5*db)}" class="dc-anc" stroke-width="${db}"/><rect x="${n.x+z-db}" y="${Y(-pl.tp)}" width="${2*db}" height="${0.8*db}" class="dc-nut"/><rect x="${n.x+z-db}" y="${Y(ts+0.8*db)}" width="${2*db}" height="${0.8*db}" class="dc-nut"/>`; }); }
      else { g+=`<rect x="${n.x-pl.N/2}" y="${Y(pl.tp)}" width="${pl.N}" height="${pl.tp}" class="dc-pl"/>`; [-(pl.N/2-pl.ed),pl.N/2-pl.ed].forEach(z=>{ g+=`<line x1="${n.x+z}" y1="${Y(-ts-1.5*db)}" x2="${n.x+z}" y2="${Y(pl.tp+1.5*db)}" class="dc-anc" stroke-width="${db}"/><rect x="${n.x+z-db}" y="${Y(pl.tp+0.8*db)}" width="${2*db}" height="${0.8*db}" class="dc-nut"/><rect x="${n.x+z-db}" y="${Y(-ts)}" width="${2*db}" height="${0.8*db}" class="dc-nut"/>`; }); }
      if(opt.marks&&pm) g+=bubble((p.face==='wall'?pl.tp+11*k:n.x+pl.N/2+6*k),(p.face==='wall'?Y(n.y-pl.N/2)+11*k:p.face==='ceil'?Y(-pl.tp-6*k):Y(-6*k)),pm,k); return; }
    if(p.face==='wall'){ g+=`<rect x="0" y="${Y(n.y+pl.N/2)}" width="${pl.tp}" height="${pl.N}" class="dc-pl"/>`;
      rowsOf(pl).forEach(z=>{ const a=ancOf(P,p); g+=`<line x1="${-a.hef}" y1="${Y(n.y+z)}" x2="${pl.tp+2*dia(a.size)}" y2="${Y(n.y+z)}" class="dc-anc" stroke-width="${dia(a.size)}"/>`; });
      if(opt.marks&&pm) g+=`<line x1="${pl.tp}" y1="${Y(n.y-pl.N/2)}" x2="${pl.tp+8*k}" y2="${Y(n.y-pl.N/2)+8*k}" class="dc-ld"/>`+bubble(pl.tp+11*k,Y(n.y-pl.N/2)+11*k,pm,k);
    } else if(p.face==='ceil'){ /* v2.10.1 แผ่นใต้ท้องพื้น · Anchor ฝังขึ้นในพื้น */ g+=`<rect x="${n.x-pl.N/2}" y="${Y(0)}" width="${pl.N}" height="${pl.tp}" class="dc-pl"/>`;
      rowsOf(pl).forEach(z=>{ const a=ancOf(P,p); g+=`<line x1="${n.x+z}" y1="${Y(a.hef)}" x2="${n.x+z}" y2="${Y(-pl.tp-2*dia(a.size))}" class="dc-anc dc-anc-ceil" stroke-width="${dia(a.size)}"/><rect x="${n.x+z-dia(a.size)}" y="${Y(-pl.tp)}" width="${2*dia(a.size)}" height="${0.8*dia(a.size)}" class="dc-nut"/>`; });
      if(opt.marks&&pm) g+=bubble(n.x+pl.N/2+6*k,Y(-pl.tp-6*k),pm,k);
    } else { g+=`<rect x="${n.x-pl.N/2}" y="${Y(pl.tp)}" width="${pl.N}" height="${pl.tp}" class="dc-pl"/>`;
      rowsOf(pl).forEach(z=>{ const a=ancOf(P,p); g+=`<line x1="${n.x+z}" y1="${Y(-a.hef)}" x2="${n.x+z}" y2="${Y(pl.tp+2*dia(a.size))}" class="dc-anc" stroke-width="${dia(a.size)}"/>`; });
      if(opt.marks&&pm) g+=bubble(n.x+pl.N/2+6*k,Y(-6*k),pm,k); } });
  // Member (ความลึกหน้าตัดจริง)
  const seenMk={}; /* ป้าย Mark ชิ้นเดียวกันแสดงครั้งเดียว (ไม่ทับป้ายแรง) */
  md.members.forEach(m=>{ const a=nd(m.i), b=nd(m.j), L1=Math.hypot(b.x-a.x,b.y-a.y)||1, ux=(b.x-a.x)/L1, uy=(b.y-a.y)/L1, nx=-uy, ny=ux, h=(m.sec.d||m.sec.b||2)/2;
    const pts=[[a.x+nx*h,a.y+ny*h],[b.x+nx*h,b.y+ny*h],[b.x-nx*h,b.y-ny*h],[a.x-nx*h,a.y-ny*h]];
    g+=`<polygon points="${pts.map(q=>q[0]+','+Y(q[1])).join(' ')}" class="dc-mem dc-${m.group}"/><line x1="${a.x}" y1="${Y(a.y)}" x2="${b.x}" y2="${Y(b.y)}" class="dc-cl"/>`;
    const mk=(P.mem.find(x=>x.ids.indexOf(m.id)>=0)||{}).mark;
    if(opt.marks&&mk&&!seenMk[mk]){ seenMk[mk]=1; const incl=Math.abs(ux)>1e-6&&Math.abs(uy)>1e-6, f=incl?0.3:0.5, mx=a.x+(b.x-a.x)*f, my=a.y+(b.y-a.y)*f, o=h+(incl&&opt.dims?16:9)*k; g+=`<line x1="${mx+nx*h}" y1="${Y(my+ny*h)}" x2="${mx+nx*(o-3.4*k)}" y2="${Y(my+ny*(o-3.4*k))}" class="dc-ld"/>`+bubble(mx+nx*o,Y(my+ny*o),mk,k); } });
  md.nodes.forEach(n=>{ g+=`<circle cx="${n.x}" cy="${Y(n.y)}" r="${0.6*k}" class="dc-nd"/><text x="${n.x+1.5*k}" y="${Y(n.y)-1.5*k}" font-size="${fz(TXH.s,k)}" class="dc-nt">${n.id}</text>`; });
  // ระยะ
  if(opt.dims){ /* v2.9.2: ระยะแนวนอนอยู่ใต้คาน (ติดผนัง) / เหนือโครง (ตั้งพื้น) · แนวดิ่งอยู่ด้านขวานอกแรง · ระยะเฉียงอยู่ฝั่งนอก — ไม่ทับป้าย Mark */
    const xs=[...new Set(md.nodes.map(n=>Math.round(n.x*10)/10))].sort((a,b)=>a-b), ys=[...new Set(md.nodes.map(n=>Math.round(n.y*10)/10))].sort((a,b)=>a-b);
    const hm=Math.max(2,...md.members.map(m=>(m.sec.d||m.sec.b||2)/2)), hk=hm/k;
    if(B.wall||B.ceil){ /* v2.10.1 ติดท้องพื้น: ระยะแนวนอนไว้ใต้คาน ไม่ทับพื้น */ const yb=Math.min(...md.nodes.map(n=>n.y)), yl=Y(yb-hm);
      for(let i=1;i<xs.length;i++) g+=dimLine(xs[i-1],yl,xs[i],yl,dimT(xs[i]-xs[i-1]),k,7);
      if(xs.length>2) g+=dimLine(xs[0],yl,xs[xs.length-1],yl,dimT(xs[xs.length-1]-xs[0]),k,14); }
    else { const yt=Math.max(...md.nodes.map(n=>n.y)), yl=Y(yt+hm);
      for(let i=1;i<xs.length;i++) g+=dimLine(xs[i-1],yl,xs[i],yl,dimT(xs[i]-xs[i-1]),k,-(7+14));
      if(xs.length>2) g+=dimLine(xs[0],yl,xs[xs.length-1],yl,dimT(xs[xs.length-1]-xs[0]),k,-(14+14)); }
    const xr=Math.max(...md.nodes.map(n=>n.x))+hm; for(let i=1;i<ys.length;i++) g+=dimLine(xr,Y(ys[i-1]),xr,Y(ys[i]),dimT(ys[i]-ys[i-1]),k,8);
    md.members.filter(m=>{ const a=nd(m.i),b=nd(m.j); return Math.abs(a.x-b.x)>1e-6&&Math.abs(a.y-b.y)>1e-6; }).forEach(m=>{ const a=nd(m.i),b=nd(m.j), hh=(m.sec.d||m.sec.b||2)/2/k;
      /* ด้านนอก = ฝั่ง normal ของชิ้น (ฝั่งเดียวกับป้าย Mark ที่เลื่อนไป 30%) */
      g+=dimLine(a.x,Y(a.y),b.x,Y(b.y),dimT(memLen(md,m)),k,-(hh+6)); }); }
  // แรงที่จุด (ลูกศร)
  Object.entries(md.loadNodes||{}).forEach(([key,id])=>{ const n=nd(id), q=(cfg.loads||{})[key]||{}; if(!n) return; const L1=12*k;
    g+=`<line x1="${n.x}" y1="${Y(n.y)-L1}" x2="${n.x}" y2="${Y(n.y)-1.5*k}" class="dc-ld dc-load" marker-end="url(#dcAr)"/><text x="${n.x}" y="${Y(n.y)-L1-1.2*k}" font-size="${fz(TXH.s,k)}" text-anchor="end" class="dc-lt">${key}: D ${nf(q.D)} · L ${nf(q.L)} kg</text>`; });
  return {w:W,h:H,svg:(mm)=>`<svg class="dc-svg" xmlns="http://www.w3.org/2000/svg" viewBox="${B.x0} ${Y(B.y1)} ${W} ${H}" width="${W/k}mm" height="${H/k}mm"><defs><marker id="dcAr" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto"><path d="M0,0 L6,3 L0,6 z" fill="#c0392b"/></marker></defs><g stroke-width="${LW.thin*k}">${lwSvg(g,k)}</g></svg>`};
}
/* รูปตัดหน้าตัด (หน่วย cm) */
function secSvg(s,scale){
  const k=scale/10, d=s.d||s.b||2, b=s.bf||s.b||s.d||2, tf=s.tf||s.t||0.5, tw=s.tw||s.t||0.5; let g='';
  const R=(x,y,w,h)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" class="dc-sec"/>`;
  if(s.type==='H'){ g=`<path class="dc-sec" d="M${-b/2},${-d/2}h${b}v${tf}h${-(b-tw)/2}v${d-2*tf}h${(b-tw)/2}v${tf}h${-b}v${-tf}h${(b-tw)/2}v${-(d-2*tf)}h${-(b-tw)/2}z"/>`; }
  else if(s.type==='C'){ g=`<path class="dc-sec" d="M${-b/2},${-d/2}h${b}v${tf}h${-(b-tw)}v${d-2*tf}h${b-tw}v${tf}h${-b}z"/>`; }
  else if(s.type==='L'){ const t=s.t||0.4; g=`<path class="dc-sec" d="M${-b/2},${-b/2}h${t}v${b-t}h${b-t}v${t}h${-b}z"/>`; }
  else if(s.type==='RHS'){ const t=s.t||0.3; g=`<path class="dc-sec" fill-rule="evenodd" d="M${-d/2},${-d/2}h${d}v${d}h${-d}z M${-d/2+t},${-d/2+t}v${d-2*t}h${d-2*t}v${-(d-2*t)}z"/>`; }
  else if(s.type==='ROD'){ g=`<circle class="dc-sec" cx="0" cy="0" r="${(s.d||1.2)/2}"/>`; }
  else g=R(-b/2,-d/2,b,d);
  const hh=(s.type==='L')?b:d, ww=(s.type==='RHS')?d:b, m=14*k;
  g+=`<line class="dc-cl" x1="${-ww/2-3*k}" y1="0" x2="${ww/2+3*k}" y2="0"/><line class="dc-cl" x1="0" y1="${-hh/2-3*k}" x2="0" y2="${hh/2+3*k}"/>`;
  g+=dimLine(-ww/2,hh/2,ww/2,hh/2,fx(ww*10,0)+' mm',k,7)+dimLine(ww/2,hh/2,ww/2,-hh/2,fx(hh*10,0)+' mm',k,7); /* มิติอยู่นอกหน้าตัด */
  if(s.type==='H'||s.type==='C') g+=`<text x="${-ww/2-1.5*k}" y="${-hh/2+tf}" font-size="${fz(TXH.n,k)}" text-anchor="end">t<tspan baseline-shift="sub" font-size="${fz(TXH.s*0.8,k)}">f</tspan> ${fx(tf*10,1)}</text><text x="${tw/2+1*k}" y="${-1.2*k}" font-size="${fz(TXH.n,k)}">t<tspan baseline-shift="sub" font-size="${fz(TXH.s*0.8,k)}">w</tspan> ${fx(tw*10,1)}</text>`;
  const W=ww+2*m, H=hh+2*m;
  return {w:W,h:H,svg:()=>`<svg class="dc-svg" xmlns="http://www.w3.org/2000/svg" viewBox="${-W/2} ${-H/2} ${W} ${H}" width="${W/k}mm" height="${H/k}mm"><g stroke-width="${LW.thin*k}">${lwSvg(g,k)}</g></svg>`};
}
/* แบบขยายแผ่นยึด: มุมมองหน้าแผ่น (B×N + รูเจาะ + หน้าตัด Member) และรูปตัดด้านข้าง (แผ่น + Anchor ฝัง h_ef + รอยเชื่อม) */
/* v2.13.1 สัญลักษณ์งานเชื่อม AWS A2.4: เส้นชี้ → เส้นอ้างอิง · สามเหลี่ยม Fillet ด้านลูกศร (ใต้เส้น) · วงกลม = เชื่อมรอบ · ขนาดขาเชื่อมซ้าย · หาง = ลวด */
function weldSym(px,py,dx,dy,w,k,dir){ const s=dir||1, ex=px+dx, ey=py+dy, L=18*k, rx=ex+s*L;
  return `<g class="dc-wsym"><line x1="${px}" y1="${py}" x2="${ex}" y2="${ey}" class="dc-ld"/>${(()=>{ const L0=Math.hypot(dx,dy)||1, ux=dx/L0, uy=dy/L0, h=2*k, wd=0.8*k; return `<path d="M${px},${py} L${px+ux*h-uy*wd},${py+uy*h+ux*wd} L${px+ux*h+uy*wd},${py+uy*h-ux*wd}z" class="dc-weld"/>`; })()}<line x1="${ex}" y1="${ey}" x2="${rx}" y2="${ey}" class="dc-ld"/><circle cx="${ex}" cy="${ey}" r="${1.1*k}" class="dc-ld" fill="none"/>`+
   `<path d="M${ex+s*5*k},${ey} l0,${2.2*k} l${s*2.2*k},${-2.2*k}z" class="dc-weld"/><text x="${ex+s*4.2*k}" y="${ey+2.4*k}" font-size="${fz(TXH.n,k)}" text-anchor="${s>0?'end':'start'}">${fx(w*10,0)}</text>`+
   `<path d="M${rx},${ey} l${s*1.8*k},${-1.8*k} M${rx},${ey} l${s*1.8*k},${1.8*k}" class="dc-ld"/><text x="${rx+s*2.6*k}" y="${ey+0.9*k}" font-size="${fz(TXH.n,k)}" text-anchor="${s>0?'start':'end'}">E70XX</text></g>`; }
const wshT=d=>+(Math.max(0.2,0.2*d+0.05)).toFixed(2);   // ความหนาแหวนรอง (cm) ≈ 0.2d
function plateSvg(c,x,scale){
  const k=scale/10, a=x.ad&&!x.steel?{size:x.ad.size,hef:+x.ad.hef}:(c.parts.anc.find(q=>q.mark===x.am)||c.parts.anc[0]||{size:'M12',hef:10}), da=dia(a.size), hole=(x.gusset&&x.bd?dia(x.bd):da)+0.2, B=x.B, N=x.N;
  let pts=x.bolts&&x.bolts.length?x.bolts:SE_anchorLayout(c,'wall',x); if(!pts.length) pts=[];
  let g=`<rect x="${-B/2}" y="${-N/2}" width="${B}" height="${N}" class="dc-pl"/>`;
  if(x.sec&&x.par){ const s=x.sec, b=s.bf||s.b||s.d||5; g+=`<rect x="${-b/2}" y="${-N/2-6*k}" width="${b}" height="${N+12*k}" class="dc-foot"/>`; }   // v2.9.4 เสาทาบแผ่นตลอด N
  else if(x.sec){ const s=x.sec, d=s.d||s.b||5, b=s.bf||s.b||s.d||5; g+=`<rect x="${-b/2}" y="${-d/2}" width="${b}" height="${d}" class="dc-foot"/>`; }
  pts.forEach(p=>{ g+=`<circle cx="${p.x}" cy="${-p.y}" r="${hole/2}" class="dc-hole"/><line class="dc-cl" x1="${p.x-hole}" y1="${-p.y}" x2="${p.x+hole}" y2="${-p.y}"/><line class="dc-cl" x1="${p.x}" y1="${-p.y-hole}" x2="${p.x}" y2="${-p.y+hole}"/>`; });
  g+=dimLine(-B/2,N/2,B/2,N/2,fx(B*10,0),k,8)+dimLine(B/2,N/2,B/2,-N/2,fx(N*10,0),k,8);   // v2.13.1 มิติรวมอยู่นอกแผ่น (ISO 129)
  const xs=[...new Set(pts.map(p=>+p.x.toFixed(2)))].sort((p,q)=>p-q), ys=[...new Set(pts.map(p=>+(-p.y).toFixed(2)))].sort((p,q)=>p-q);
  if(xs.length){ const ch=[-B/2,...xs,B/2]; for(let i=1;i<ch.length;i++) g+=dimLine(ch[i-1],-N/2,ch[i],-N/2,fx((ch[i]-ch[i-1])*10,0),k,-6); }
  if(ys.length){ const ch=[-N/2,...ys,N/2]; for(let i=1;i<ch.length;i++) g+=dimLine(-B/2,ch[i-1],-B/2,ch[i],fx((ch[i]-ch[i-1])*10,0),k,6); }
  /* v2.13.1 ป้ายกำกับวัสดุใต้แผ่น (ISO 3098 สูง 2.5 mm) + ระยะขอบต่ำสุด + เส้นตัด A–A */
  const wsz=(c.parts.weld[0]||{}).size||0.3, mk=(c.L&&c.L.cfg&&c.L.cfg.matKey)||'SS400', anc=!(x.steel&&x.mnt)&&!(x.gusset&&x.bd), gr0=x.face==='floor'&&!x.steel?2.5:0;
  const emin=pts.length?Math.min(...pts.map(q=>Math.min(B/2-Math.abs(q.x),N/2-Math.abs(q.y)))):0;
  const nts=[`แผ่นเหล็ก PL ${fx(x.tp*10,0)}×${fx(B*10,0)}×${fx(N*10,0)} mm ${esc(mk)}${x.n>1?' · '+x.n+' แผ่น':''}`,
    `รู Ø${fx((x.steel&&x.mnt?dia(x.mnt.bd)+0.2:hole)*10,0)} mm × ${pts.length} รู · ${esc(x.steel&&x.mnt?'Bolt '+x.mnt.bd+' + น็อต/แหวน':x.gusset&&x.bd?'Bolt '+x.bd+' + น็อต/แหวน':a.size)}${pts.length?' · ระยะขอบต่ำสุด '+fx(emin*10,0)+' mm':''}`,
    anc?`Anchor ${esc(a.size)} ฝังลึก h<tspan baseline-shift="sub" font-size="${fz(TXH.s*0.8,k)}">ef</tspan> ${fx(a.hef*10,0)} mm + แหวนรอง + น็อต`:'',
    x.sec&&!x.gusset?`เชื่อม Fillet ${fx(wsz*10,0)} mm E70XX รอบทุกด้าน (AWS D1.1)`:'',
    gr0?`Non-shrink grout หนา ${fx(gr0*10,0)} mm (≥ 500 ksc)`:''].filter(Boolean).map((t,i)=>(i+1)+'. '+t);
  nts.forEach((t,i)=>{ g+=`<text x="${-B/2}" y="${N/2+24*k+i*4.2*k}" font-size="${fz(TXH.n,k)}" class="dc-note">${t}</text>`; });
  const nH=(24+4.2*nts.length)*k, nW=-B/2+Math.max(...nts.map(t=>t.replace(/<[^>]+>/g,'').length))*TXH.n*0.52*k;
  if(pts.length){ const xc=xs.length?xs[xs.length-1]:0, cut=(y1,y2,yt,yy)=>`<line x1="${xc}" y1="${y1}" x2="${xc}" y2="${y2}" class="dc-cut" stroke-width="${LW.thick*k}"/><path d="M${xc},${yt} h${-5*k} m${1.6*k},${-1.2*k} l${-1.6*k},${1.2*k} l${1.6*k},${1.2*k}" class="dc-ld" stroke-width="${LW.thick*k}"/><text x="${xc-6.5*k}" y="${yy}" font-size="${fz(TXH.t,k)}" text-anchor="end" font-weight="700">A</text>`;
    g+=cut(-N/2-17*k,-N/2-11*k,-N/2-17*k,-N/2-16*k)+cut(N/2+12*k,N/2+17*k,N/2+17*k,N/2+18.6*k)+`<line x1="${xc}" y1="${-N/2-11*k}" x2="${xc}" y2="${N/2+12*k}" class="dc-cl" stroke-width="${LW.fine*k}" opacity=".55"/>`; }
  if(x.face==='ceil'||x.face==='floor'){ /* v2.10.1 รูปตัดข้างแนวดิ่ง: ติดท้องพื้น (คอนกรีต/เหล็กอยู่บน) · ตั้งบนพื้น (คอนกรีตอยู่ล่าง) */
    const u=x.face==='ceil'?1:-1, t=x.tp, R=(xa,ya,xb,yb,cl,ex)=>`<rect x="${Math.min(xa,xb)}" y="${Math.min(ya,yb)}" width="${Math.abs(xb-xa)}" height="${Math.abs(yb-ya)}" class="${cl}"${ex||''}/>`;
    const sx=x.steel&&x.mnt?((c.SE.SECTIONS||{})[x.mnt.sec]||{}):null, sts=sx?((x.mnt.type==='stBeam'&&x.face==='wall'?sx.tw:sx.tf)||1):0, sdb=sx?dia(x.mnt.bd):0;
    const gr=(x.face==='floor'&&!sx)?2.5:0, cx=B/2+30*k+N/2, yc=0, top=sx?sts:a.hef, yb=yc+u*gr, yp=yb+u*t;   // yc = ผิวรอยต่อ, ด้านคอนกรีต/เหล็ก = -u · v2.13.1 yb = ใต้แผ่น (มีเกราต์ 2.5 cm เมื่อตั้งบนพื้น)
    let s=(sx?R(cx-N/2-6*k,yc-u*sts,cx+N/2+6*k,yc,'dc-stl',' fill="#dde4ec" stroke="#333"')+`<text x="${cx+N/2+7*k}" y="${yc-u*sts/2}" font-size="${fz(TXH.s,k)}">${esc((c.SE.mountName?c.SE.mountName(x.mnt):'')+' '+x.mnt.sec)} (t ${fx(sts*10,1)})</text>`
      :hatch(cx-N/2-6*k,Math.min(yc,yc-u*(top+6*k)),cx+N/2+6*k,Math.max(yc,yc-u*(top+6*k)),k)+`<text x="${cx+N/2+7*k}" y="${yc-u*(top/2)}" font-size="${fz(TXH.n,k)}">${x.face==='ceil'?'ท้องพื้น คสล.':'พื้น คสล.'}</text>`)+R(cx-N/2,yb,cx+N/2,yp,'dc-pl')
      +(gr?`<path d="M${cx-N/2-gr},${yc} L${cx+N/2+gr},${yc} L${cx+N/2},${yb} L${cx-N/2},${yb}z" class="dc-grout"/><line x1="${cx-N/2-gr*0.5}" y1="${(yc+yb)/2}" x2="${cx-N/2-4*k}" y2="${yp+u*7*k}" class="dc-ld"/><text x="${cx-N/2-4.5*k}" y="${yp+u*7*k}" font-size="${fz(TXH.n,k)}" text-anchor="end">Grout ${fx(gr*10,0)} mm</text>`:'');
    [...new Set(pts.map(q=>+(-q.y).toFixed(2)))].forEach(zz=>{ const xx=cx+zz;
      if(sx){ const ws=wshT(sdb); s+=`<line x1="${xx}" y1="${yc-u*(sts+ws+1.5*sdb)}" x2="${xx}" y2="${yp+u*(ws+1.5*sdb)}" class="dc-anc" stroke-width="${sdb}"/>`+R(xx-1.1*sdb,yp,xx+1.1*sdb,yp+u*ws,'dc-wsh')+R(xx-sdb,yp+u*ws,xx+sdb,yp+u*(ws+0.8*sdb),'dc-nut')+R(xx-1.1*sdb,yc-u*sts,xx+1.1*sdb,yc-u*(sts+ws),'dc-wsh')+R(xx-sdb,yc-u*(sts+ws),xx+sdb,yc-u*(sts+ws+0.8*sdb),'dc-nut'); }
      else { const ws=wshT(da); s+=`<line x1="${xx}" y1="${yc-u*a.hef}" x2="${xx}" y2="${yp+u*(ws+2*da)}" class="dc-anc dc-anc-v" stroke-width="${da}"/>`+R(xx-1.1*da,yp,xx+1.1*da,yp+u*ws,'dc-wsh')+R(xx-da,yp+u*ws,xx+da,yp+u*(ws+0.8*da),'dc-nut'); } });
    const w=(c.parts.weld[0]||{}).size||0.3;
    if(x.sec&&x.par){ const d=x.sec.d||x.sec.b||5; s+=R(cx-N/2-8*k,yp,cx+N/2+8*k,yp+u*d,'dc-mem'); }
    else if(x.sec&&!x.gusset){ const d=x.sec.d||x.sec.b||5; s+=R(cx-d/2,yp,cx+d/2,yp+u*10*k,'dc-mem')+`<path d="M${cx-d/2},${yp} l0,${u*w} l${-w},${-u*w}z M${cx+d/2},${yp} l0,${u*w} l${w},${-u*w}z" class="dc-weld"/>`+weldSym(cx+d/2+w*0.5,yp+u*w*0.5,10*k,u*9*k,w,k); }
    s+=(sx?'':dimLine(cx-N/2-3*k,yc-u*a.hef,cx-N/2-3*k,yc,'h<tspan baseline-shift="sub">ef</tspan> '+fx(a.hef*10,0),k,u*6))+dimLine(cx+N/2,yc,cx+N/2,yp,'t '+fx(t*10,0),k,-u*6);
    s+=`<text x="${cx}" y="${Math.min(-N/2-22*k,-Math.max(top+8*k,t+gr+14*k)-10*k)+5*k}" font-size="${fz(TXH.t,k)}" text-anchor="middle" font-weight="700" text-decoration="underline">รูปตัด A–A (${x.face==='ceil'?'ติดท้องพื้น':'ตั้งบนพื้น'})</text>`;
    g+=s;
    const ext=Math.max(top+8*k,t+gr+14*k), x0=-B/2-16*k, x1=Math.max(cx+N/2+34*k,nW+4*k), y0=Math.min(-N/2-26*k,-ext-10*k), y1=Math.max(N/2+nH+3*k,ext+20*k);
    return {w:x1-x0,h:y1-y0,svg:()=>`<svg class="dc-svg" xmlns="http://www.w3.org/2000/svg" viewBox="${x0} ${y0} ${x1-x0} ${y1-y0}" width="${(x1-x0)/k}mm" height="${(y1-y0)/k}mm"><g stroke-width="${LW.thin*k}">${lwSvg(g,k)}</g></svg>`}; }
  // รูปตัดข้าง (ขวาของมุมมองหน้า)
  /* v2.13.1 แผ่นประกับ (Gusset) ยึดด้วย Bolt กับขาเหล็กฉากของชิ้นส่วนค้ำ — ไม่ใช่ฝังคอนกรีต */
  const gm=x.gusset?(c.parts.mem.find(m=>m.sec&&m.sec.type==='L')||c.parts.mem[c.parts.mem.length-1]||null):null, gsec=gm&&gm.sec||(x.gusset?{t:0.5}:null);
  const sx=x.steel&&x.mnt?((c.SE.SECTIONS||{})[x.mnt.sec]||{}):(gsec?{tf:gsec.t||gsec.tw||0.5}:null), sts=sx?((gsec?sx.tf:(x.mnt.type==='stBeam'&&x.face==='wall'?sx.tw:sx.tf))||1):0, sdb=sx?dia(gsec?(x.bd||'M16'):x.mnt.bd):0;
  const sLbl=gsec?('ขาเหล็กฉากชิ้นส่วนค้ำ'+(gm&&gm.mark?' '+gm.mark:'')+(gm&&gm.name?'':'')):((c.SE.mountName&&x.mnt?c.SE.mountName(x.mnt):'')+' '+(x.mnt&&x.mnt.sec||''));
  const ox=B/2+22*k+(sx?sts+12*k:a.hef), t=x.tp; let s=(sx?`<rect x="${ox-sts}" y="${-N/2-6*k}" width="${sts}" height="${N+12*k}" class="dc-stl" fill="#dde4ec" stroke="#333"/><text x="${ox-sts-1*k}" y="${N/2+10*k}" font-size="${fz(TXH.n,k)}" text-anchor="end">${esc(sLbl)} (t ${fx(sts*10,1)})</text>`:hatch(ox-a.hef-6*k,-N/2-6*k,ox,N/2+6*k,k))+`<rect x="${ox}" y="${-N/2}" width="${t}" height="${N}" class="dc-pl"/>`;
  [...new Set(pts.map(p=>+(-p.y).toFixed(2)))].forEach(yy=>{ s+=sx?(()=>{ const ws=wshT(sdb); return `<line x1="${ox-sts-ws-1.5*sdb}" y1="${yy}" x2="${ox+t+ws+1.5*sdb}" y2="${yy}" class="dc-anc" stroke-width="${sdb}"/><rect x="${ox+t}" y="${yy-1.1*sdb}" width="${ws}" height="${2.2*sdb}" class="dc-wsh"/><rect x="${ox+t+ws}" y="${yy-sdb}" width="${0.8*sdb}" height="${2*sdb}" class="dc-nut"/><rect x="${ox-sts-ws}" y="${yy-1.1*sdb}" width="${ws}" height="${2.2*sdb}" class="dc-wsh"/><rect x="${ox-sts-ws-1.5*sdb}" y="${yy-sdb}" width="${1.5*sdb}" height="${2*sdb}" class="dc-nut"/>`; })():(()=>{ const ws=wshT(da); return `<line x1="${ox-a.hef}" y1="${yy}" x2="${ox+t+ws+2*da}" y2="${yy}" class="dc-anc" stroke-width="${da}"/><rect x="${ox+t}" y="${yy-1.1*da}" width="${ws}" height="${2.2*da}" class="dc-wsh"/><rect x="${ox+t+ws}" y="${yy-da}" width="${0.8*da}" height="${2*da}" class="dc-nut"/>`; })(); });
  if(x.sec&&x.par){ const d=x.sec.d||x.sec.b||5, w=(c.parts.weld[0]||{}).size||0.3; s+=`<rect x="${ox+t}" y="${-N/2-8*k}" width="${d}" height="${N+16*k}" class="dc-mem"/><path d="M${ox+t},${-N/2} l${w},0 l${-w},${-w}z M${ox+t},${N/2} l${w},0 l${-w},${w}z" class="dc-weld"/>`; }
  else if(x.sec&&!x.gusset){ const s2=x.sec, d=s2.d||s2.b||5, w=(c.parts.weld[0]||{}).size||0.3; s+=`<rect x="${ox+t}" y="${-d/2}" width="${10*k}" height="${d}" class="dc-mem"/><path d="M${ox+t},${-d/2} l${w},0 l${-w},${-w}z M${ox+t},${d/2} l${w},0 l${-w},${w}z" class="dc-weld"/>`;
    s+=weldSym(ox+t+w*0.5,-d/2-w*0.5,10*k,-9*k,w,k); }   // v2.13.1 สัญลักษณ์ AWS A2.4
  s+=(sx?'':dimLine(ox-a.hef,N/2+6*k,ox,N/2+6*k,'h<tspan baseline-shift="sub">ef</tspan> '+fx(a.hef*10,0),k,6))+dimLine(ox,-N/2,ox+t,-N/2,'t '+fx(t*10,0),k,-6);
  s+=`<text x="${ox+t/2}" y="${-N/2-16*k}" font-size="${fz(TXH.t,k)}" text-anchor="middle" font-weight="700" text-decoration="underline">รูปตัด A–A</text>`;
  g+=s;
  const x0=-B/2-16*k, x1=Math.max(ox+t+40*k,nW+4*k), y0=-N/2-26*k, y1=N/2+nH+3*k;
  return {w:x1-x0,h:y1-y0,svg:()=>`<svg class="dc-svg" xmlns="http://www.w3.org/2000/svg" viewBox="${x0} ${y0} ${x1-x0} ${y1-y0}" width="${(x1-x0)/k}mm" height="${(y1-y0)/k}mm"><g stroke-width="${LW.thin*k}">${lwSvg(g,k)}</g></svg>`};
}
function autoScale(view,wmm,hmm){ const L=(S.dwg&&S.dwg.iso===false)?SCALES:SCALES_ISO; for(const s of L){ const v=view(s); if(v.w/(s/10)<=wmm&&v.h/(s/10)<=hmm) return s; } return L[L.length-1]; }

/* ---------------- รูป 3D แรเงา (offscreen canvas) ---------------- */
function img3D(c,which){
  try{ let host=$('dcOff'); if(!host){ host=document.createElement('div'); host.id='dcOff'; host.style.cssText='position:fixed;left:-10000px;top:0;width:960px;height:680px;overflow:hidden;'; document.body.appendChild(host); }
    host.innerHTML='<canvas style="width:960px;height:680px;display:block"></canvas>'; const cv=host.firstChild;
    if(which==='s'&&c.L&&window.Support3D){ const v=Support3D.create(cv); v.setScene(Support3D.buildScene(c.L.cfg,c.L.an,c.L.pcs||[])); if(v.setView) v.setView('iso'); v.redraw(); return v.toDataURL()||''; }
    if(which==='a'&&window.Anchor3D&&window.AnchorExt&&AnchorExt.scene3D&&c.AR){ const v=Anchor3D.create(cv); v.setScene(AnchorExt.scene3D(c.AR)); if(v.setView) v.setView('iso'); v.redraw&&v.redraw(); return v.toDataURL()||''; }
  }catch(e){ console.warn('dc 3D',e); } return ''; }
function img3DScene(sc){ if(!sc||!window.Anchor3D) return ''; try{ let host=$('dcOff'); if(!host){ host=document.createElement('div'); host.id='dcOff'; host.style.cssText='position:fixed;left:-10000px;top:0;width:960px;height:680px;overflow:hidden;'; document.body.appendChild(host); }
  host.innerHTML='<canvas style="width:960px;height:680px;display:block"></canvas>'; const v=Anchor3D.create(host.firstChild); v.setScene(sc); if(v.setView) v.setView('iso'); v.redraw&&v.redraw(); return v.toDataURL()||''; }catch(e){ return ''; } }
const imgOr=(u,t)=>u?`<img class="dc-img" src="${u}" alt="${esc(t)}">`:`<div class="dc-noimg">${esc(t)} — (เบราว์เซอร์นี้สร้างภาพ 3D ไม่ได้)</div>`;
function cloneSvg(sel){ const s=document.querySelector(sel); if(!s||s.style.display==='none') return ''; const c=s.cloneNode(true); c.removeAttribute('id'); c.querySelectorAll('[id]').forEach(x=>x.removeAttribute('id')); c.querySelectorAll('.ae-hit').forEach(x=>x.remove()); c.setAttribute('class','dc-clone'); return c.outerHTML; }
/* v2.9.8 วาดแผนภาพ G (รูปทรง+น้ำหนัก) · D (การโก่ง) · M · V · N ทุก combo แล้วคืนสถานะจอเดิม */
const DIAGS=[['G','รูปทรงและน้ำหนักกระทำ'],['D','การโก่งตัว (Deflection)'],['M','โมเมนต์ดัด (BMD)'],['V','แรงเฉือน (SFD)'],['N','แรงตามแนวแกน (AFD)']];
function diagAll(cbs){ const U=window.SupportUI, st=U&&U._st, svg=document.getElementById('spSvg'); if(!st||!svg||!U._draw||!cbs.length) return '';
  const d0=st.diag, c0=st.combo, dsp=svg.style.display; let h='';
  try{ cbs.forEach(cb=>{ st.combo=cb.id; let g='';
      DIAGS.forEach(([k,t])=>{ if(k==='G'&&cb!==cbs[0]) return; st.diag=k; U._draw(); svg.style.display=''; const s=cloneSvg('#spSvg'); if(s) g+=`<div class="dc-dg"><div class="dc-dgt">${esc(k==='G'?t:cb.id+' — '+t)}</div>${s}</div>`; });
      if(g) h+=`<h4>${esc(cb.id)} — ${esc(cb.name||'')}${cb.ult||cb.type==='ult'?'':' (Service)'}</h4><div class="dc-dgrid">${g}</div>`; }); }
  catch(e){ console.error(e); }
  finally{ st.diag=d0; st.combo=c0; try{ U._draw(); }catch(e){} if(d0==='3D') svg.style.display=dsp||'none'; }
  return h; }
function clonePane(sel){ const s=document.querySelector(sel); if(!s) return ''; const c=s.cloneNode(true); c.querySelectorAll('[id]').forEach(x=>x.removeAttribute('id')); c.querySelectorAll('button,input,select,.viewbar,.rt-bar,canvas,.no-print').forEach(x=>{ if(x.tagName==='INPUT'||x.tagName==='SELECT'){ const sp=document.createElement('span'); sp.textContent=x.value; x.replaceWith(sp); } else x.remove(); }); c.querySelectorAll('details').forEach(d=>d.setAttribute('open','')); c.classList.remove('rt-hide'); return c.innerHTML; }

/* ======================= ① รายการคำนวณ ======================= */
function stepsHtml(steps){ return (steps||[]).map(s=>`<div class="dc-step ${s.ok?'':(s.warnOnly?'warn':'bad')}"><div class="dc-st">${s.ok?'✔':(s.warnOnly?'⚠':'✘')} ${s.t}</div><div class="dc-sb">${s.h}</div></div>`).join(''); }
function calcSections(c){
  const L=c.L, cfg=L&&L.cfg, P=c.parts, full=S.lvl==='full', A=c.A, AR=c.AR, out=[];
  const add=(id,html)=>{ if(html) out.push({id,html}); };
  const sub=(id,t,html)=>isOn(id)&&html?`<h3 data-sid="${id}">${t}</h3>${html}`:'';
  // โครงการ
  const pj=c.proj;
  add('proj',tbl(['รายการ','รายละเอียด'],[['ชื่อโครงการ',ed('pj-name',esc(pj.name||'-'),'span')],['ชิ้นส่วนที่ออกแบบ',ed('pj-el',esc(pj.el||(L?cfg.tplName:'แผ่นยึด Anchor')),'span')],['เลขที่รายการคำนวณ',esc(pj.no||'-')],['ผู้ออกแบบ',esc(pj.des||'-')],['ผู้ตรวจสอบ',esc(pj.chk||'-')],['วันที่',esc(pj.date)],['ขอบเขต',ed('pj-scope',[c.hasS?'โครง Support เหล็กรูปพรรณ (วิเคราะห์ Direct Stiffness 2D)':'',c.hasA?'Anchor ยึดคอนกรีต':''].filter(Boolean).join(' + '),'span')],['โปรแกรม','Anchor · Support Design '+esc(c.ver)]],'dc-kv'));
  add('code',ed('code',`<ul><li>ACI 318-25 บทที่ 17 — Anchoring to Concrete (กำลังต้านทาน φ, ปฏิสัมพันธ์ T–V ข้อ 17.8)</li>${c.hasS?(()=>{ const SE2=window.SupportEngine, m=SE2?SE2.methodOf(cfg.method):'LRFD', D=SE2?SE2.DESIGN_METHODS[m]:null, A=SE2?(SE2.ANCHOR_SETS[cfg.aset]||SE2.ANCHOR_SETS.TH):null;
    return (m==='ASD89'?'<li>AISC Specification for Structural Steel Buildings — Allowable Stress Design (ASD) 1989, 9th Ed. — เหล็กรูปพรรณ (D1, E2, F1–F4, H1, H2) · แผ่นเหล็กฐาน (F2.2 + J9 + AISC DG1) · รอยเชื่อม (Table J2.5) · ใช้แรงใช้งาน (ไม่คูณ factor)</li>':m==='ASD360'?'<li>AISC 360-22 (ASD, R<sub>n</sub>/Ω) — Member (บท D, E, F, G, H) · จุดต่อ (บท J) · ใช้แรงใช้งาน ASCE 7 §2.4</li>':'<li>AISC 360-22 (LRFD) — Member รับแรงดึง/อัด/ดัด/เฉือน/แรงร่วม (บท D, E, F, G, H) · จุดต่อ (บท J)</li>')+
      (A?`<li>Anchor / จุดต่อคอนกรีต: ACI 318-25 บทที่ 17 — สมการเต็มตามมาตรฐาน · ${(window.SupportUI&&SupportUI.phiTxt)?SupportUI.phiTxt():'φ ตาม ACI 318-25 Table 17.5.3'} · ชุดแรงกำลังประลัย: ${A.name} (${A.ref})</li>`:'')+
      (m!=='LRFD'?'<li>ชุดแรงแยกกัน 2 ชุด: เหล็ก (ASD) ตรวจด้วยแรงใช้งาน · Anchor ตรวจด้วยแรงประลัยคูณ factor (ไม่ใช้ชุดใช้งานกับ ACI)</li>':'')+'<li>Load Combination ตามกฎกระทรวง / มาตรฐาน มยผ. และ ASCE 7 (ตามชุดที่เลือก)</li>'; })():''}<li>หน่วย: kg, cm, ksc (kg/cm²) เว้นแต่ระบุ</li><li>สมมติฐาน: ${c.hasS?`แบบจำลองโครงข้อแข็ง/โครงถัก 2D · จุดรองรับ ${cfg.root==='fix'?'ยึดแน่น':'หมุด'} · ${cfg.sw?'รวมน้ำหนักตัวเอง':'ไม่รวมน้ำหนักตัวเอง'} · `:''}คอนกรีต${AR&&AR.inputs.cond==='cracked'?'แตกร้าว (cracked)':'ไม่แตกร้าว'}</li></ul>`));
  // วัสดุ
  /* v2.9.4 แสดงเฉพาะวัสดุที่ใช้ออกแบบจริงจากการตั้งค่า (ไม่แสดงทั้งคลังวัสดุ) */
  { const r=[], an=P.anc[0], sel={steel:[],bolt:[],anc:null,fexx:0,fc:0};
    if(L){ const m=cfg.mat||{}, pk=cfg.pmat||'', mk=cfg.matKey||'';
      r.push(['เหล็กรูปพรรณ (Member)',esc(mk),`F<sub>y</sub> = ${nf(m.Fy)} ksc · F<sub>u</sub> = ${nf(m.Fu)} ksc · E = 2,040,000 ksc`]);
      if(P.pl.length&&pk&&pk!==mk){ const pm=(c.SE.STEEL_MAT||{})[pk]||{}; r.push(['แผ่นเหล็ก',esc(pk),`F<sub>y</sub> = ${nf(pm.Fy)} ksc · F<sub>u</sub> = ${nf(pm.Fu)} ksc`]); }
      else if(P.pl.length) r[0][0]='เหล็กรูปพรรณ / แผ่นเหล็ก';
      sel.steel=[mk].concat(P.pl.length&&pk?[pk]:[]).filter(Boolean);
      const bg=[...new Set(P.bolt.map(x=>x.grade).filter(Boolean))];
      bg.forEach(g=>{ const ds=[...new Set(P.bolt.filter(x=>x.grade===g).map(x=>x.d))].join(', '); r.push([P.bolt.some(x=>x.grade===g&&x.mount)?'Bolt ยึดแผ่นกับเหล็ก':'Bolt จุดต่อ',esc(g),`Ø ${esc(ds)}`]); }); sel.bolt=bg;
      if(P.weld.length){ const fe=cfg.FEXX||4920; r.push(['ลวดเชื่อม',fe>=4900?'E70XX':'E60XX',`F<sub>EXX</sub> = ${nf(fe)} ksc · ขาเชื่อม ${fx((cfg.w||0.3)*10,0)} mm`]); sel.fexx=fe; } }
    /* v2.9.12 f'c ตามชนิดคอนกรีตของแต่ละจุดยึด (ค่าเดียวกับตารางจุดต่อ/หน้า Anchor) · หน้า Anchor อย่างเดียว = f'c หน้า Anchor */
    const fcm=fcMarks(c);
    if(fcm.length) fcm.forEach(([v,mk])=>r.push([fcm.length>1?'คอนกรีต ('+esc(mk)+')':'คอนกรีต',"f'c",`${nf(v)} ksc (${fx(v*0.0980665,1)} MPa)`]));
    else if(an&&A&&A.fc) r.push(['คอนกรีต',"f'c",`${nf(A.fc)} ksc (${fx(A.fc*0.0980665,1)} MPa)`]);
    sel.fc=fcm.length?Math.max(...fcm.map(q=>q[0])):(an&&A&&+A.fc)||0;
    if(an){ r.push(['Anchor',esc(an.type||'-'),`${esc(an.size)} · h<sub>ef</sub> = ${fx(an.hef,1)} cm${AR?` · f<sub>ya</sub> = ${nf(AR.inputs.fya)} · f<sub>uta</sub> = ${nf(AR.inputs.futa)} ksc`:''}`]);
      if(AR) sel.anc={key:((($('steelGrade')||{}).selectedOptions||[])[0]||{}).textContent||'',fya:+AR.inputs.fya,futa:+AR.inputs.futa}; }
    add('mat',tbl(['วัสดุ','ชนิด / เกรด','คุณสมบัติ'],r)+(full&&c.SE.materialTableHTML?`<details class="dc-more" open><summary>คุณสมบัติวัสดุตามมาตรฐาน (เฉพาะที่ใช้ออกแบบ)</summary>${(()=>{ try{ return c.SE.materialTableHTML(sel); }catch(e){ return ''; } })()}</details>`:'')); }
  // ชิ้นส่วน
  { let h=sub('parts-main','ชิ้นส่วนหลัก (Member)',P.mem.length?tbl(['Mark','หน้าตัด','ตำแหน่ง','Member','ยาวรวม (m)','kg/m','น้ำหนัก (kg)'],P.mem.map(x=>[`<b>${x.mark}</b>`,esc(x.name),esc(x.grp.join(', ')),x.ids.join(', '),fx(x.len/100,2),fx(x.w,2),fx(x.wt,1)])):'');
    const sr=[]; P.pl.forEach(x=>sr.push([`<b>${x.mark}</b>`,x.gusset?'แผ่นประกับ (Gusset)':'แผ่นยึด',`${fx(x.B*10,0)} × ${fx(x.N*10,0)} × ${fx(x.tp*10,0)} mm`,x.n,fx(x.wt,2)+' kg',esc((x.labels||[]).join(' · '))]));
    P.anc.forEach(x=>sr.push([`<b>${x.mark}</b>`,'Anchor '+esc(x.type||''),`${esc(x.size)} · h<sub>ef</sub> ${fx(x.hef,1)} cm · ยาว ${fx(x.len,1)} cm`,x.n,'-','']));
    P.bolt.forEach(x=>sr.push([`<b>${x.mark}</b>`,(x.mount?'Bolt ยึดแผ่นกับเหล็ก':'Bolt จุดต่อ'),`${esc(x.d)} ${esc(x.grade)}`,x.n,'-',esc(x.labels.join(' · '))]));
    P.weld.forEach(x=>sr.push([`<b>${x.mark}</b>`,'รอยเชื่อมพอก',`ขา ${fx(x.size*10,0)} mm ${x.elec}`,fx(x.len,0)+' cm','-',esc(x.where)]));
    h+=sub('parts-sub','ชิ้นส่วนย่อย',sr.length?tbl(['Mark','รายการ','ขนาด','จำนวน','น้ำหนัก','ตำแหน่ง'],sr):''); add('parts',h); }
  // น้ำหนักและแรง
  { let h='';
    if(L){ h+=sub('load-case','Load Case และน้ำหนักที่จุด',tbl(['Case','ชื่อ','ชนิด'],(cfg.cases||[]).map(x=>[x.id,esc(x.name),x.type]))+(()=>{ const LR=(window.SupportUI&&SupportUI.ldtRows)?SupportUI.ldtRows():[], ty=k=>(LR.find(x=>x.k===k)||{type:'น้ำหนักทั่วไป'}).type; return tbl(['จุด','ชนิดน้ำหนัก','D (kg)','L (kg)','H (kg)'],Object.entries(cfg.loads||{}).map(([k,q])=>[k,esc(ty(k)),nf(q.D),nf(q.L),nf(q.H)]))+LR.filter(x=>x.txt).map(x=>`<p class="dc-ldw"><b>จุด ${esc(x.k)} — ${esc(x.type)}</b><br>${x.txt}</p>`).join('')+((window.SupportUI&&SupportUI.fpInfo)?SupportUI.fpInfo(cfg):''); })());
      h+=sub('load-combo','Load Combination',tbl(['Combo','สมการ','ชนิด','อ้างอิง'],(L.an.combos||cfg.combos||[]).filter(x=>x.on!==false).map(x=>[x.id,esc(x.name),x.ult?'Ultimate':'Service',esc(x.ref||'')])));
      if((cfg.mloads||[]).length) h+=sub('load-member','แรงบน Member',tbl(['Member','Case','ชนิด','ทิศ','ค่า','ตำแหน่ง a–b'],cfg.mloads.map(x=>[x.member,x.case||'-',x.type==='P'?'จุด':'แผ่',x.dir,nf(x.v,1)+(x.type==='P'?' kg':' kg/m'),`${x.a!=null?x.a:'-'}–${x.b!=null?x.b:'-'}`]))); }
    const wt=P.mem.reduce((s,x)=>s+x.wt,0)+P.pl.reduce((s,x)=>s+x.wt,0);
    h+=sub('load-wt','น้ำหนักโครงสร้าง (Self weight)',`<p>น้ำหนักเหล็กรวม (Member + แผ่นเหล็ก) = <b>${fx(wt,1)} kg</b>${L?(cfg.sw?' — รวมในแรงกระทำแล้ว (Case D)':' — ไม่ได้รวมในการวิเคราะห์'):''}</p>`);
    if(c.hasA) h+=sub('load-anc','แรงที่ Anchor (Load Case)',(()=>{ const rows=[...document.querySelectorAll('#lcTable tbody tr')].map(tr=>{ const q=s=>((tr.querySelector(s)||{}).value||''); return [esc(q('.lc-name')||tr.cells[1]&&tr.cells[1].textContent||''),q('.lc-Nua'),q('.lc-Vua'),q('.lc-dir')||'',q('.lc-eN')||'0',q('.lc-eV')||'0']; }); return rows.length?tbl(['Load Case','N<sub>ua</sub> (kg)','V<sub>ua</sub> (kg)','ทิศ','e<sub>N</sub>','e<sub>V</sub>'],rows):''; })());
    add('load',h); }
  // รูป
  { let h=''; if(c.hasS){ const ev=elevSvg(c,1,{}); const sc=autoScale(s=>elevSvg(c,s,{}),160,150); h+=sub('fig-2d',`รูป 2D แบบจำลอง (มาตราส่วน 1 : ${sc})`,`<div class="dc-fig">${elevSvg(c,sc,{dims:true,marks:true}).svg()}</div>`); }
    else if(c.hasA){ const x=P.pl[0]; if(x){ const sc=autoScale(s=>plateSvg(c,x,s),160,140); h+=sub('fig-2d',`แผ่นยึดและ Anchor (มาตราส่วน 1 : ${sc})`,`<div class="dc-fig">${plateSvg(c,x,sc).svg()}</div>`); } }
    if(isOn('fig-3d')){ const u=c.hasS?img3D(c,'s'):'', v=c.hasA?img3D(c,'a'):''; h+=sub('fig-3d','รูป 3D แรเงา',`<div class="dc-fig2">${c.hasS?imgOr(u,'ภาพ 3D โครง Support'):''}${c.hasA?imgOr(v,'ภาพ 3D Anchor'):''}</div>`); }
    if(c.hasS&&full) h+=sub('fig-diag','แผนภาพผลวิเคราะห์',`<div class="dc-fig">${cloneSvg('#spSvg')||'<p class="dc-muted">(แผนภาพอยู่ในโหมด 3D บนจอ — สลับเป็น 2D เพื่อพิมพ์แผนภาพ)</p>'}</div>`);
    add('fig',h); }
  // วิเคราะห์
  /* v2.9.8 รายงานละเอียด: Reaction ทุก combo · ตารางแรงออกแบบ member × combo · แรงที่แผ่นยึด/Anchor ทุก combo · แผนภาพ G/D/M/V/N ทุก combo */
  if(L){ let h=''; const cbs=(L.an.combos||[]).filter(x=>x.on!==false&&L.an.res[x.id]), isU=x=>!!(x.ult||x.type==='ult'), ult=cbs.filter(isU);
    const rx=v=>v.Rx!=null?v.Rx:(v.Fx!=null?v.Fx:(v[0]||0)), ry=v=>v.Ry!=null?v.Ry:(v.Fy!=null?v.Fy:(v[1]||0)), rm=v=>v.Mz!=null?v.Mz:(v.M!=null?v.M:(v[2]||0));
    // 1) แรงปฏิกิริยา ทุก combo + ผลรวม
    { const rr=[]; let mx=null; (full?cbs:ult).forEach(cb=>{ const R=(L.an.res[cb.id]||{}).reactions||{}; let sx=0,sy=0; Object.entries(R).forEach(([n,v])=>{ sx+=rx(v); sy+=ry(v); rr.push([cb.id+(isU(cb)?'':' <small>(S)</small>'),n,fx(rx(v),0),fx(ry(v),0),fx(rm(v)/100,1)]);
        if(isU(cb)&&(!mx||Math.hypot(rx(v),ry(v))>mx.r)) mx={r:Math.hypot(rx(v),ry(v)),n,cb:cb.id}; });
        if(Object.keys(R).length>1) rr.push([`<i>${cb.id}</i>`,'<b>Σ</b>',`<b>${fx(sx,0)}</b>`,`<b>${fx(sy,0)}</b>`,'']); });
      h+=sub('ana-react',`แรงปฏิกิริยาที่จุดรองรับ (${full?'ทุก Load Combination':'Ultimate'})`,rr.length?tbl(['Combo','จุดรองรับ','R<sub>x</sub> (kg)','R<sub>y</sub> (kg)','M<sub>z</sub> (kg-m)'],full?rr:rr.slice(0,Math.max(6,Object.keys(L.an.model.supports||{}).length*3)),'dc-react')+(mx?`<p class="dc-sm">แรงปฏิกิริยาลัพธ์สูงสุด √(R<sub>x</sub>² + R<sub>y</sub>²) = <b>${fx(mx.r,0)} kg</b> ที่จุด ${esc(mx.n)} (${esc(mx.cb)}) · S = Service combo · Σ = ผลรวมตรวจสมดุลกับน้ำหนักกระทำ</p>`:''):''); }
    // 2) แรงภายในสูงสุด (เดิม) + combo ที่ควบคุม
    const ext=(mid,cid)=>{ const r=((L.an.res[cid]||{}).members||{})[mid]; let N=0,V=0,M=0; (r&&r.pts||[]).forEach(p=>{ if(Math.abs(p.N)>Math.abs(N)) N=p.N; if(Math.abs(p.V)>Math.abs(V)) V=p.V; if(Math.abs(p.M)>Math.abs(M)) M=p.M; }); return {N,V,M}; };
    const mf=L.an.model.members.map(m=>{ const g={N:[0,''],V:[0,''],M:[0,'']}; ult.forEach(cb=>{ const e=ext(m.id,cb.id); ['N','V','M'].forEach(k=>{ if(Math.abs(e[k])>Math.abs(g[k][0])) g[k]=[e[k],cb.id]; }); });
      return [m.id,esc(m.sec.name),`${fx(g.N[0],0)} <small>${g.N[1]}</small>`,`${fx(g.V[0],0)} <small>${g.V[1]}</small>`,`${fx(g.M[0]/100,1)} <small>${g.M[1]}</small>`]; });
    h+=sub('ana-force','แรงภายในสูงสุดของ Member (ทุก Ultimate combo)',tbl(['Member','หน้าตัด','N (kg) · combo','V (kg) · combo','M (kg-m) · combo'],mf)+'<p class="dc-sm">N (+) = แรงดึง, (−) = แรงอัด · ค่าเป็นค่าสัมบูรณ์สูงสุดตลอดความยาว Member</p>');
    // 3) ตารางสรุปแรงออกแบบ member × combo พร้อม Ratio และ combo วิกฤต
    if(isOn('ana-cmb')){ const mcs=L.mcs||[], rows=[], U2=window.SupportUI, scb=(U2&&U2.US&&L.cfg)?U2.US(L.cfg):ult, MT=(window.SupportEngine&&L.cfg)?SupportEngine.DESIGN_METHODS[SupportEngine.methodOf(L.cfg.method)]:null;
      L.an.model.members.forEach(m=>{ const mc=mcs.find(x=>x.m.id===m.id), gc=mc&&mc.chk&&mc.chk.combo||''; let first=1;
        scb.forEach(cb=>{ const e=ext(m.id,cb.id), gov=gc&&String(gc).indexOf(cb.id)===0;
          rows.push([first?`<b>${m.id}</b><br><small>${esc(m.sec.name)}</small>`:'',cb.id+(gov?' ★':''),fx(e.N,0),fx(e.V,0),fx(e.M/100,1),gov&&mc?`${fx(mc.chk.ratio,3)} ${okb(mc.chk.ok)}`:'']); first=0; }); });
      h+=sub('ana-cmb','ตารางสรุปแรงออกแบบ Member ตาม Load Combination',rows.length?tbl(['Member','Combo','N (kg)','V (kg)','M (kg-m)','Ratio (combo วิกฤต)'],rows,'dc-cmb')+(U2&&U2.methodBlock&&L.cfg?U2.methodBlock(L.cfg):'')+'<p class="dc-sm">★ = Load Combination ที่ควบคุมการออกแบบ ('+(MT?MT.name.replace(/<[^>]+>/g,''):'AISC 360-22')+') · Ratio = แรงที่ต้องการ / กำลังที่ออกแบบได้ (≤ 1.00 ผ่าน)</p>':''); }
    // 4) แรงที่แผ่นยึด / Anchor แต่ละ combo
    if(isOn('ana-plf')){ let t=''; (L.pcs||[]).forEach((p,i)=>{ let r=[]; try{ r=(window.SupportUI&&SupportUI.lcRows)?SupportUI.lcRows(i):[]; }catch(e){ r=[]; } if(!r.length) return;
        const gv=r.reduce((g,x)=>Math.hypot(x.Nua,x.Vua)>Math.hypot(g.Nua,g.Vua)?x:g,r[0]);
        t+=`<h4>${esc(p.label||('แผ่นยึด '+(i+1)))}</h4>`+tbl(['Combo · จุด','N<sub>ua</sub> (kg)','V<sub>ua</sub> (kg)','ทิศแรงเฉือน','e<sub>N</sub> (cm)'],r.map(x=>[esc(x.name)+(x===gv?' ★':''),fx(x.Nua,0),fx(x.Vua,0),esc(x.dir||'-'),fx(x.eN,2)])); });
      let AL=null; try{ AL=(c.hasA&&typeof calculateAll==='function')?calculateAll():null; }catch(e){ AL=null; }
      if(AL&&AL.list&&AL.list.length) t+=`<h4>Anchor — ผลตรวจทุก Load Case (ACI 318-25)</h4>`+tbl(['Load Case','N<sub>ua</sub> (kg)','V<sub>ua</sub> (kg)','N<sub>ua</sub>/φN<sub>n</sub>','V<sub>ua</sub>/φV<sub>n</sub>','DCR','ผล'],AL.list.map((x,i)=>{ const I=x.res.inputs||{}; return [esc(I.lcName||(x.lc&&x.lc.name)||('LC'+(i+1)))+(i===AL.governIdx?' ★':''),fx(I.Nua,0),fx(I.Vua,0),fx(x.res.ratioN,3),fx(x.res.ratioV,3),fx(x.dcr,3),okb(x.ok)]; }))+'<p class="dc-sm">★ = Load Case ที่ควบคุม (DCR สูงสุด)</p>';
      h+=sub('ana-plf','แรงที่แผ่นยึดและ Anchor ตาม Load Combination',t); }
    h+=sub('ana-defl','การโก่งตัว',(L.dfs||[]).length?tbl(['ตำแหน่ง','δ (cm)','δ<sub>allow</sub> (cm)','ผล'],L.dfs.map(x=>[esc(x.name),fx(x.val,3),fx(x.lim,3),okb(x.ok)]))+(full?L.dfs.map(x=>`<p class="dc-sm">${x.h}</p>`).join(''):''):'');
    // 5) แผนภาพทุก combo
    if(full&&isOn('ana-diag')) h+=sub('ana-diag','แผนภาพผลวิเคราะห์ทุก Load Combination',diagAll(cbs));
    add('ana',h); }
  // ออกแบบ Support
  if(L){ let h=''; const mkOf=id=>(P.mem.find(x=>x.ids.indexOf(id)>=0)||{}).mark||'';
    h+=sub('des-mem','Member',tbl(['Mark','Member','หน้าตัด','Combo วิกฤต','กรณีควบคุม','Ratio','ผล'],(L.mcs||[]).map(x=>[mkOf(x.m.id),x.m.id,esc(x.chk.sec),esc(x.chk.combo||''),esc(x.chk.govern||''),fx(x.chk.ratio,3),okb(x.chk.ok)]))+(full?(L.mcs||[]).map(x=>`<div class="dc-blk"><h4>Member ${x.m.id} — ${esc(x.chk.sec)}</h4>${stepsHtml(x.chk.steps)}</div>`).join(''):''));
    const pr=(L.pcs||[]).map(p=>{ const k=p.chk||(p.w&&p.w.pc)||{}; const r=k.ratio!=null?k.ratio:(p.w&&p.w.score); return [(P.pl.find(x=>x.pcs&&x.pcs.indexOf(p)>=0)||{}).mark||'',esc(p.label),`${fx(p.pl.B*10,0)}×${fx(p.pl.N*10,0)}×${fx(p.pl.tp*10,0)}`,fx(r,3),okb(p.wOk!==false&&(k.ok!==false))]; });
    (L.pcs||[]).forEach(p=>{ if(p.sb) pr.push([(P.bolt.find(b=>b.mount&&b.labels[0].indexOf(((P.pl.find(x=>x.pcs&&x.pcs.indexOf(p)>=0)||{}).mark||'#')+' ')===0)||{}).mark||'',esc('Bolt ยึด'+(c.SE.mountName?c.SE.mountName(p.mnt):'')+' — '+p.label),`${esc(p.mnt.bd)} · ${esc(p.mnt.sec)}`,fx(p.sb.ratio,3),okb(p.sb.ok)]); });
    const mtx=p=>window.SupportUI&&SupportUI.mountTxt?`<p class="dc-sm">จุดยึด: ${SupportUI.mountTxt(p.mnt,L.cfg)}</p>`:'';
    /* v2.9.11 แบบรอยต่อคอนกรีตที่รับจากหน้า Anchor — ค่าเดียวกับรูปและแบบ */
    const adp=(L.pcs||[]).filter(p=>p.pl&&p.pl.ad&&!p.sb), adt=adp.length?`<h4>แบบรอยต่อคอนกรีตจากหน้า Anchor (ACI 318-25 บทที่ 17)</h4>`+tbl(['Mark','จุดยึด','Anchor','h<sub>ef</sub> (cm)','แผ่น B×N×t (mm)','คอนกรีต W×H · h<sub>a</sub> (cm)',"f'c (ksc)",'DCR','ผล'],adp.map(p=>{ const r=p.pl.ad, x=P.pl.find(q=>q.pcs&&q.pcs.indexOf(p)>=0)||{};
      return [(x.am||'')+(x.mark?' / '+x.mark:''),esc(p.label),`${r.n}-${esc(r.size)}<br><small>${esc(r.type||'')}</small>`,fx(r.hef,1),`${fx(r.B*10,0)}×${fx(r.N*10,0)}×${fx(r.tp*10,0)}`,`${fx(r.W,1)}×${fx(r.H,1)} · ${fx(r.ha,1)}`,fx(r.fc,0),r.res?fx(r.res.dcr,3):'-',r.res?okb(r.res.ok):'-']; }))
      +(full&&window.SupportUI&&SupportUI.adHtml?adp.map(p=>`<div class="dc-blk"><h4>${esc(p.label)} — พิกัด Anchor ตามแบบรอยต่อ</h4>${SupportUI.adHtml(p,L.cfg,true)}</div>`).join(''):''):'';
    /* v2.9.11 ทิศแรง Reaction → แรงบน Anchor (ดึงถอน/อัด/เฉือน) ทุก Combo ออกแบบ Anchor */
    const dirt=window.SupportUI&&SupportUI.dirHtml?(L.pcs||[]).filter(p=>!p.sb).map(p=>`<div class="dc-blk"><h4>${esc(p.label)} — ทิศแรงบน Anchor</h4>${SupportUI.dirHtml(p,L.cfg)}</div>`).join(''):'';
    h+=sub('des-plate','แผ่นยึด',tbl(['Mark','ตำแหน่ง','B×N×t (mm)','Ratio','ผล'],pr)+adt+dirt+(full?(L.pcs||[]).map(p=>{ const st=(p.chk&&p.chk.steps)||(p.w&&p.w.pc&&p.w.pc.steps); return (st?`<div class="dc-blk"><h4>${esc(p.label)}</h4>${p.mnt?mtx(p):''}${stepsHtml(st)}</div>`:'')+(p.sb&&p.sb.steps?`<div class="dc-blk"><h4>Bolt ยึดแผ่นกับ${esc(c.SE.mountName?c.SE.mountName(p.mnt):'เหล็ก')} ${esc(p.mnt.sec)} (AISC 360-22 J3)</h4>${stepsHtml(p.sb.steps)}</div>`:''); }).join(''):''));
    if((L.jcs||[]).length) h+=sub('des-joint','จุดต่อ',tbl(['จุดต่อ','ชนิด','P<sub>u</sub> (kg)','Combo','Ratio','ผล'],L.jcs.map(j=>[esc(j.label),j.type,fx(j.chk.Pu,0),esc(j.chk.combo||''),fx(j.chk.ratio,3),okb(j.chk.ok)]))+(full?L.jcs.map(j=>`<div class="dc-blk"><h4>${esc(j.label)}</h4>${stepsHtml(j.chk.steps)}</div>`).join(''):''));
    if((L.dcs||[]).length) h+=sub('des-dev','อุปกรณ์รับท่อ / เกณฑ์ท่อดับเพลิง–ท่อสตีม',tbl(['รายการ','ค่าออกแบบ','เกณฑ์','Ratio','ผล'],L.dcs.map(x=>[x.label,x.N!=null?`N<sub>u</sub> ${fx(x.N,0)} · H<sub>u</sub> ${fx(x.H,0)} kg`:'—',x.combo?'LRFD φ · '+esc(x.combo):'NFPA 13 / MSS SP-58 / AISC',fx(x.ratio,3),okb(x.ok)]))+(L.cfg&&L.cfg.dev?`<p class="dc-sm">วัสดุ: เหล็กเส้นแขวน ${esc(L.cfg.dev.rg)} M${L.cfg.dev.rd} · U-bolt ${esc(L.cfg.dev.ug)} · Pipe shoe ${esc(L.cfg.dev.pm)}</p>`:'')+(full?L.dcs.map(x=>`<div class="dc-blk"><h4>${x.label}</h4>${stepsHtml(x.steps)}</div>`).join(''):''));
    if(L.fnd&&window.SupportFound){ const R=L.fnd, F=R.F; h+=sub('des-found','เสา คสล. + ฐานราก (v2.11)',tbl(['รายการ','ขนาด','เกณฑ์','Ratio','ผล'],SupportFound.rows(R).map(r=>[r[0],r[1],r[2],fx(r[3],3),okb(r[3]<=1+1e-9)]))+(full?SupportFound.detail(R):'')); }   // v2.11.0
    add('des',h); }
  // Anchor
  if(c.hasA){ let h=''; const I=AR&&AR.inputs||{};
    h+=sub('anc-in','ข้อมูลออกแบบ Anchor',tbl(['รายการ','ค่า'],[['ชนิด Anchor',esc(A.type||I.atype||'-')],['ขนาด',`${esc(A.size)} (d<sub>a</sub> = ${fx(I.da,2)} cm · A<sub>se</sub> = ${fx(I.Ase,3)} cm²)`],['h<sub>ef</sub>',fx(A.hef,1)+' cm'],['จำนวน',A.nb+' ดอก'],['แผ่นเหล็ก B × N × t',`${fx(A.B,1)} × ${fx(A.N,1)} × ${fx(A.tp,2)} cm`],["f'c · h<sub>a</sub>",`${nf(A.fc)} ksc · ${fx(A.ha,1)} cm`],['ระยะขอบ c<sub>a,min</sub>',AR?fx(AR.geom.caMin,1)+' cm':'-']],'dc-kv'));
    if(isOn('anc-fig')){ const x=P.pl[P.pl.length-1]; h+=sub('anc-fig','ผังแปลน Anchor 2D',`<div class="dc-fig">${cloneSvg('#diagram')||cloneSvg('#dualPlan')||(x?plateSvg(c,x,autoScale(s=>plateSvg(c,x,s),160,140)).svg():'')}</div>`); }
    if(AR) h+=sub('anc-res','ผลตรวจ Anchor',tbl(['โหมดวิบัติ','φN<sub>n</sub> / φV<sub>n</sub> (kg)','ใช้ (kg)','Ratio'],[...(AR.tensionModes||[]).map(m=>[esc(m.name||m.t||m.key||'แรงดึง'),fx(m.phiN!=null?m.phiN:m.phi,0),fx(m.Nua!=null?m.Nua:I.Nua,0),fx(m.ratio,3)]),...(AR.shearModes||[]).map(m=>[esc(m.name||m.t||m.key||'แรงเฉือน'),fx(m.phiV!=null?m.phiV:m.phi,0),fx(m.Vua!=null?m.Vua:I.Vua,0),fx(m.ratio,3)])])+
      `<p>φN<sub>n</sub> = <b>${fx(AR.phiNn,0)}</b> kg · φV<sub>n</sub> = <b>${fx(AR.phiVn,0)}</b> kg · N<sub>ua</sub>/φN<sub>n</sub> = ${fx(AR.ratioN,3)} · V<sub>ua</sub>/φV<sub>n</sub> = ${fx(AR.ratioV,3)} · DCR = <b>${fx(AR.dcr,3)}</b> → ${okb(AR.ok)} (${esc(I.lcName||'')})</p>`+(full?clonePane('#anResBody > [data-rtpane="r1"]'):''));
    h+=sub('anc-detail','รายการคำนวณ Anchor (สมการ + แทนค่า)',full?(clonePane('#anResBody > [data-rtpane="r4"]')||'<p class="dc-muted">-</p>'):`<p class="dc-sm">แบบสรุป: แสดงค่ากำลังต้านทานในตารางข้างบน — เลือก “แบบละเอียด” เพื่อพิมพ์สมการและการแทนค่าทุกโหมด</p>`);
    add('anc',h); }
  /* v2.9.11 แบบขยายจุดต่อทีละเบอร์ */
  add('con',conCalc(c));
  // สรุป
  { const r=[]; if(L){ (L.mcs||[]).forEach(x=>r.push(['Member '+x.m.id+' ('+esc(x.chk.sec)+')',fx(x.chk.ratio,3),okb(x.chk.ok)])); (L.dcs||[]).forEach(x=>r.push([x.label,fx(x.ratio,3),okb(x.ok)])); (L.pcs||[]).forEach(p=>{ r.push([esc(p.label),'-',okb(p.wOk!==false)]); const ad=p.pl&&p.pl.ad; if(ad&&ad.res&&!p.sb) r.push(['Anchor '+ad.n+'-'+esc(ad.size)+' h<sub>ef</sub> '+fx(ad.hef,1)+' cm — '+esc(p.label)+' (แบบรอยต่อจากหน้า Anchor)',fx(ad.res.dcr,3),okb(ad.res.ok)]); }); (L.jcs||[]).forEach(j=>r.push([esc(j.label),fx(j.chk.ratio,3),okb(j.chk.ok)])); (L.dfs||[]).forEach(x=>r.push([esc(x.name),fx(x.val/x.lim,3),okb(x.ok)])); }
    if(AR) r.push(['Anchor '+esc(A.size)+' × '+A.nb+' (ACI 318-25)',fx(AR.dcr,3),okb(AR.ok)]);
    const all=r.every(x=>/dc-ok/.test(x[2]));
    add('sum',tbl(['รายการ','Ratio / DCR','ผล'],r)+`<p class="dc-verdict ${all?'ok':'ng'}">${all?'✔ ผลการออกแบบผ่านทุกรายการ':'✘ มีรายการไม่ผ่าน — ต้องปรับแก้ก่อนใช้งาน'}</p>`+ed('sum-note','<p>สรุป: ใช้ขนาดชิ้นส่วนตามตารางรายการชิ้นส่วนและแบบก่อสร้างแนบท้าย</p>')); }
  add('note',ed('note',S.notes||'<p>(พิมพ์หมายเหตุ / รายการที่เขียนเพิ่มได้ที่นี่ — เช่น ข้อกำหนดการติดตั้ง การทดสอบ Pull-out test เงื่อนไขพิเศษของหน้างาน)</p>'));
  return out;
}
/* ======================= v2.9.11 แบบขยายจุดต่อทีละเบอร์ (รายการคำนวณ + แบบก่อสร้าง) =======================
   - ทุกจุดต่อเรียงตามเบอร์ (PL1 · AB1 → PL2 … → J1 …) · ติ๊กเลือกเบอร์ · เลือกเบอร์จากข้อมูลบันทึก (💾 รอยต่อที่บันทึก)
   - แบบละเอียด: ข้อมูลจุดต่อ + รูปขยาย + ทิศแรงบน Anchor + ตรวจแผ่น/รอยเชื่อม/Bolt (AISC) + Anchor ACI 318-25 บทที่ 17 สมการ + แทนค่าเต็ม
     (คำนวณจากข้อมูลออกแบบหน้า Anchor ของจุดนั้นที่ส่งมากับแบบรอยต่อ — ครบทุกจุด ไม่ใช่เฉพาะจุดที่เปิดอยู่)
   - แบบสรุป: ตารางสรุปขนาด · ผลตรวจ · DCR ต่อเบอร์ */
const ADC={};
function ancDetail(s){ if(!s||!s.v) return null; let kk; try{ kk=JSON.stringify(s); }catch(e){ return null; } if(ADC[kk]) return ADC[kk];
  const AP=window.AnchorPoints; if(!AP||!AP.snap||!AP.restore||typeof window.update!=='function'||!$('anResBody')) return null;
  const P=AP.state||{}, busy=P.busy, cur=AP.snap(); let out=null, pv='plan'; try{ pv=(typeof currentView!=='undefined')?currentView:'plan'; }catch(e){}
  P.busy=true;
  try{ if(pv!=='plan'&&window.setView) window.setView('plan');
    AP.restore(s); window.update();
    let all=null; try{ all=typeof calculateAll==='function'?calculateAll():null; }catch(e){ all=null; }
    const g=all&&all.list&&all.list[all.governIdx];
    /* รูปจากหน้า Anchor ของจุดนี้: ผังแปลน · รูปตัด X-X · รูปตัด Y-Y (บอกระยะ ca · h_ef · ขนาดแผ่น) + 3D */
    const vw={}; let sd; try{ sd=showDims; showDims=true; }catch(e){ sd=null; }
    if(window.setView) [['plan','plan'],['sx','sectionX'],['sy','sectionY']].forEach(([k,v])=>{ try{ window.setView(v); vw[k]=cloneSvg('#diagram'); }catch(e){ vw[k]=''; } });
    try{ if(sd!=null) showDims=sd; }catch(e){}
    try{ if(g&&window.AnchorExt&&AnchorExt.scene3D) vw.d3=img3DScene(AnchorExt.scene3D(g.res)); }catch(e){ vw.d3=''; }
    out={vw,r1:clonePane('#anResBody > [data-rtpane="r1"]'),r4:clonePane('#anResBody > [data-rtpane="r4"]'),
      list:all&&all.list?all.list.map((x,i)=>{ const I=x.res.inputs||{}; return {lc:I.lcName||(x.lc&&x.lc.name)||('LC'+(i+1)),gov:i===all.governIdx,Nua:I.Nua,Vua:I.Vua,rN:x.res.ratioN,rV:x.res.ratioV,dcr:x.dcr,ok:x.ok}; }):[],
      gov:g?{lc:g.lc&&g.lc.name||'',dcr:g.dcr,phiNn:g.res.phiNn,phiVn:g.res.phiVn,rN:g.res.ratioN,rV:g.res.ratioV,ok:!!all.allOk}:null};
  }catch(e){ console.error(e); out=null; }
  finally{ try{ AP.restore(cur); if(window.setView) window.setView(pv||'plan'); window.update(); }catch(e){} P.busy=busy; }
  if(out) ADC[kk]=out; return out; }
const conOrd=m=>{ const r=/^([A-Z]+)(\d+)/.exec(m||''); return r?({PL:1,J:2,S:3}[r[1]]||4)*1e4+(+r[2]):9e4; };
function savedCons(){ const AS=window.AnchorSync, out=[]; let n=0; ((AS&&AS.lib&&AS.lib())||[]).forEach(e=>(e.items||[]).forEach((it,i)=>{ if(!it||!it.rec) return; n++;
  out.push({id:'L:'+e.id+':'+i,mark:'S'+n,ord:conOrd('S'+n),kind:'lib',t:'ข้อมูลบันทึก — '+(it.name||it.rec.label||'จุดยึด')+' ('+(e.name||'')+')',rec:it.rec,s:it.s||it.rec.s||null}); })); return out; }
function conList(c){ const P=c.parts, L=c.L, out=[];
  if(L){ P.pl.filter(x=>!x.gusset).forEach(x=>out.push({id:'p:'+x.mark,mark:x.mark+(x.am?' · '+x.am:''),ord:conOrd(x.mark),kind:'pl',t:(x.steel?'จุดยึดเหล็ก':'จุดยึดคอนกรีต')+' — '+(x.labels||[]).join(', '),x}));
    (L.jcs||[]).forEach((j,i)=>out.push({id:'j:'+i,mark:'J'+(i+1),ord:conOrd('J'+(i+1)),kind:'jt',t:'จุดต่อ Member — '+j.label,j,gp:P.pl.find(x=>x.gusset&&x.mark==='GP'+(i+1))||null})); }
  else if(c.hasA&&P.pl[0]){ const x=P.pl[0]; let s=null; try{ s=window.AnchorPoints&&AnchorPoints.snap?AnchorPoints.snap():null; }catch(e){} out.push({id:'p:'+x.mark,mark:x.mark+' · AB1',ord:conOrd(x.mark),kind:'pl',t:'แผ่นยึด (หน้า Anchor)',x,s,cur:true}); }
  return out.sort((a,b)=>a.ord-b.ord); }
/* v2.9.12 f'c ของจุดยึด: ค่าจากแบบรอยต่อหน้า Anchor (ad.fc) ถ้ามี ไม่งั้นค่าที่ป้อนในจุดยึด (ตามชนิดคอนกรีต) */
function fcP(c,p){ const pl=p.pl||{}; return +((pl.ad&&pl.ad.fc)||pl.fc||(c.SE&&c.SE.fcOf?c.SE.fcOf(p.mnt,c.L&&c.L.cfg):0)||(c.L&&c.L.cfg.fc)||240); }
function fcMarks(c){ const P=c.parts||{}, mp=new Map(); (P.pl||[]).filter(x=>!x.steel&&x.fc>0).forEach(x=>{ const k=+x.fc; if(!mp.has(k)) mp.set(k,[]); mp.get(k).push(x.mark); });
  return [...mp.entries()].sort((a,b)=>a[0]-b[0]).map(([v,ms])=>[v,ms.join(', ')]); }
function conSt(m){ const o=S[m||S.mode]; if(!o.con||typeof o.con!=='object') o.con={pick:'all',sel:{},lib:[]}; o.con.sel=o.con.sel||{}; o.con.lib=Array.isArray(o.con.lib)?o.con.lib:[]; return o.con; }
function conSel(c,m){ const st=conSt(m), all=conList(c), sv=savedCons(), lib=st.lib.map(id=>sv.find(x=>x.id===id)).filter(Boolean);
  const md=st.pick==='sel'?all.filter(x=>st.sel[x.id]):all; return md.concat(lib).sort((a,b)=>a.ord-b.ord); }
/* แผ่นเสมือนจากแบบรอยต่อที่บันทึก (ใช้วาดรูป/ตาราง) */
function recPlate(r,mark){ return {mark:mark||'PL',B:+r.B,N:+r.N,tp:+r.tp,ed:r.ed,ed2:r.ed2,nPerRow:r.nRow,bn:r.bn||null,ad:r,face:r.face||'wall',n:1,nb:r.n,labels:[r.label||''],pcs:[],sec:null}; }
function conRows(c,it){ const x=it.x||(it.rec?recPlate(it.rec,it.mark):null); if(!x) return [];
  const ad=x.ad||null, a=ad?{size:ad.size,hef:ad.hef,type:ad.type}:(c.parts.anc.find(q=>q.mark===x.am)||c.parts.anc[0]||{}), r=[];
  r.push(['แผ่นเหล็ก B × N × t',`${fx(x.B*10,0)} × ${fx(x.N*10,0)} × ${fx(x.tp*10,0)} mm`]);
  if(x.steel&&x.mnt) r.push(['ยึดกับเหล็ก',`${esc(c.SE.mountName?c.SE.mountName(x.mnt):'')} ${esc(x.mnt.sec||'')} · Bolt ${esc(x.mnt.bd||'')} ${esc(x.mnt.bg||'')} × ${x.nb} ดอก/แผ่น`]);
  else r.push(['Anchor',`${x.nb||(ad?ad.n:'-')}-${esc(a.size||'-')} · h<sub>ef</sub> ${fx(a.hef,1)} cm · ${esc(a.type||'')}`]);
  if(ad) r.push(['ระยะขอบแผ่น ed / ed2 · ระยะห่าง',`${fx(ad.ed,1)} / ${fx(ad.ed2,1)} cm · s<sub>B</sub> ${fx(ad.sb,1)} · s<sub>N</sub> ${fx(ad.sn,1)} cm`]);
  else if(!x.steel) r.push(['ระยะขอบแผ่น ed / ed2',`${fx(x.ed,1)} / ${fx(x.ed2,1)} cm · ${x.nPerRow||'-'} ดอก/แถว`]);
  if(ad) r.push(['คอนกรีต W × H · h<sub>a</sub> · f\'c',`${fx(ad.W,1)} × ${fx(ad.H,1)} · ${fx(ad.ha,1)} cm · ${nf(ad.fc)} ksc`]);
  else if(!x.steel&&c.L) r.push(['คอนกรีต f\'c',`${nf(x.fc||c.L.cfg.fc)} ksc`]);
  if(ad&&Array.isArray(ad.bn)&&ad.bn.length) r.push(['พิกัด Anchor (b, n) จากศูนย์แผ่น',ad.bn.map((q,i)=>`${i+1}: (${fx(q[0],1)}, ${fx(q[1],1)})`).join(' · ')+' cm']);
  if(x.sec) r.push(['หน้าตัดที่ยึด · รอยเชื่อม',`${esc(x.sec.name||'')} · ขา ${fx(((c.parts.weld[0]||{}).size||0.3)*10,0)} mm E70XX ทุกด้าน`]);
  if(x.n>1||(x.labels||[]).length) r.push(['จำนวน · ตำแหน่ง',`${x.n} แผ่น · ${esc((x.labels||[]).join(', '))}`]);
  return r; }
function conRes(c,it){ /* ผลตรวจรวมของเบอร์ */ const r=[];
  (it.x&&it.x.pcs||[]).forEach(p=>{ const k=p.chk||(p.w&&p.w.pc)||{}; const ra=k.ratio!=null?k.ratio:(p.w&&p.w.score); if(ra!=null) r.push(['แผ่นยึด + รอยเชื่อม '+esc(p.label)+' (AISC)',fx(ra,3),okb(p.wOk!==false&&k.ok!==false)]);
    if(p.sb) r.push(['Bolt ยึดแผ่นกับเหล็ก '+esc(p.label),fx(p.sb.ratio,3),okb(p.sb.ok)]); });
  const ad=it.x?it.x.ad:it.rec; if(ad&&ad.res) r.push(['Anchor ACI 318-25 — '+esc(ad.res.lc||''),fx(ad.res.dcr,3),okb(ad.res.ok)]);
  if(it.j) r.push(['จุดต่อ '+esc(it.j.label)+' — '+esc(it.j.chk.combo||''),fx(it.j.chk.ratio,3),okb(it.j.chk.ok)]);
  return r; }
function conCalc(c){ const its=conSel(c,'calc'), full=S.lvl==='full', L=c.L, U=window.SupportUI;
  if(!its.length) return '<p class="dc-muted">(ไม่ได้เลือกจุดต่อ — ติ๊กเลือกเบอร์ที่แถบ ⚙️ ตัวเลือก → 🔩 จุดต่อ)</p>';
  let h=`<p class="dc-sm">${full?'แบบละเอียด':'แบบสรุป'} · ${its.length} เบอร์ เรียงตามเบอร์ · ค่าในรายการนี้เป็นชุดเดียวกับรูป 2D/3D แบบก่อสร้าง และหน้า Anchor</p>`;
  if(!full){ h+=tbl(['เบอร์','จุดต่อ','ขนาด / Anchor','กรณีวิกฤต','Ratio / DCR','ผล'],its.map(it=>{ const rr=conRes(c,it), g=rr.reduce((m,x)=>(parseFloat(x[1])||0)>(parseFloat(m[1])||-1)?x:m,rr[0]||['-','-','-']), x=it.x||(it.rec?recPlate(it.rec,it.mark):null);
      return [`<b>${esc(it.mark)}</b>`,esc(it.t),x?`${fx(x.B*10,0)}×${fx(x.N*10,0)}×${fx(x.tp*10,0)} mm<br><small>${x.ad?`${x.ad.n}-${esc(x.ad.size)} h<sub>ef</sub> ${fx(x.ad.hef,1)}`:(x.steel?'Bolt '+esc((x.mnt||{}).bd||''):`${x.nb}-${esc((c.parts.anc.find(q=>q.mark===x.am)||{}).size||'')}`)}</small>`:esc(it.j?(it.j.type||''):'-'),g[0],g[1],rr.length?(rr.every(q=>/dc-ok/.test(q[2]))?okb(true):okb(false)):'-']; }));
    return h; }
  its.forEach(it=>{ h+=`<h3 data-sid="con-${esc(it.id)}">เบอร์ ${esc(it.mark)} — ${esc(it.t)}</h3>`;
    const x=conX(it), D0=conD(it);
    if(x&&isOn('con-geo')) h+=`<h4>ข้อมูลจุดต่อ</h4>`+tbl(['รายการ','ค่า'],conRows(c,it));
    if(D0&&(D0.vw.plan||D0.vw.sx)&&isOn('con-fig')) h+=`<h4>รูปขยายจุดต่อ (รูปจากหน้า Anchor)</h4><div class="dw-avg dw-av4 dc-avc">${avHtml(D0,true)}</div>`;
    else if(x&&isOn('con-fig')){ const sc=autoScale(s=>plateSvg(c,x,s),160,120); h+=`<h4>รูปขยายจุดต่อ (มาตราส่วน 1 : ${sc})</h4><div class="dc-fig">${plateSvg(c,x,sc).svg()}</div>`; }
    if(it.gp&&isOn('con-fig')){ const sc=autoScale(s=>plateSvg(c,it.gp,s),160,110); h+=`<h4>แผ่นประกับ ${esc(it.gp.mark)} (มาตราส่วน 1 : ${sc})</h4><div class="dc-fig">${plateSvg(c,it.gp,sc).svg()}</div>`; }
    const pcs=(it.x&&it.x.pcs)||[];
    if(isOn('con-dir')&&U&&U.dirHtml&&L) pcs.filter(p=>!p.sb).forEach(p=>{ h+=`<h4>${esc(p.label)} — ทิศแรง Reaction → แรงบน Anchor</h4>${U.dirHtml(p,L.cfg)}`; });
    if(isOn('con-pl')){ pcs.forEach(p=>{ const st=(p.chk&&p.chk.steps)||(p.w&&p.w.pc&&p.w.pc.steps), ws=p.w&&p.w.wc&&p.w.wc.steps;
        if(st) h+=`<h4>${esc(p.label)} — ตรวจแผ่นยึด (AISC DG1 / F2.2)</h4>${p.mnt&&U&&U.mountTxt?`<p class="dc-sm">จุดยึด: ${U.mountTxt(p.mnt,L.cfg)}</p>`:''}${stepsHtml(st)}`;
        if(ws) h+=`<h4>${esc(p.label)} — รอยเชื่อม Member ↔ แผ่น (AISC J2)</h4>${stepsHtml(ws)}`;
        if(p.sb&&p.sb.steps) h+=`<h4>${esc(p.label)} — Bolt ยึดแผ่นกับเหล็ก (AISC J3)</h4>${stepsHtml(p.sb.steps)}`; });
      if(it.j) h+=`<h4>จุดต่อ ${esc(it.j.label)} (AISC J3 · J4)</h4>`+tbl(['ชนิด','P<sub>u</sub> (kg)','Combo','Ratio','ผล'],[[esc(it.j.type),fx(it.j.chk.Pu,0),esc(it.j.chk.combo||''),fx(it.j.chk.ratio,3),okb(it.j.chk.ok)]])+stepsHtml(it.j.chk.steps); }
    if(isOn('con-anc')&&x&&!x.steel&&!it.j){ const D=D0;
      if(pcs.length&&U&&U.adHtml&&L) pcs.filter(p=>p.pl&&p.pl.ad&&!p.sb).forEach(p=>{ h+=`<h4>${esc(p.label)} — แบบรอยต่อจากหน้า Anchor</h4>${U.adHtml(p,L.cfg,true)}`; });
      if(D){ h+=`<h4>Anchor ACI 318-25 บทที่ 17 — ผลตรวจทุก Load Case</h4>`+tbl(['Load Case','N<sub>ua</sub> (kg)','V<sub>ua</sub> (kg)','N<sub>ua</sub>/φN<sub>n</sub>','V<sub>ua</sub>/φV<sub>n</sub>','DCR','ผล'],D.list.map(q=>[esc(q.lc)+(q.gov?' ★':''),fx(q.Nua,0),fx(q.Vua,0),fx(q.rN,3),fx(q.rV,3),fx(q.dcr,3),okb(q.ok)]))
          +`<h4>Anchor ACI 318-25 บทที่ 17 — สรุปกำลังต้านทาน</h4><div class="dc-pane">${D.r1||''}</div><h4>Anchor ACI 318-25 บทที่ 17 — รายการคำนวณ (สมการ + แทนค่า)</h4><div class="dc-pane">${D.r4||'<p class="dc-muted">-</p>'}</div>`; }
      else if(x.ad&&x.ad.res){ const r=x.ad.res; h+=`<h4>Anchor ACI 318-25 บทที่ 17 — ผลจากหน้า Anchor</h4>`+tbl(['รายการ','ค่า'],[['Load Case วิกฤต',esc(r.lc||'-')],['φN<sub>n</sub> · โหมด',`${fx(r.phiNn,0)} kg · ${esc(r.tm||'-')}`],['φV<sub>n</sub> · โหมด',`${fx(r.phiVn,0)} kg · ${esc(r.vm||'-')}`],['N<sub>ua</sub>/φN<sub>n</sub> · V<sub>ua</sub>/φV<sub>n</sub>',`${fx(r.rN,3)} · ${fx(r.rV,3)}`],['DCR',`${fx(r.dcr,3)} ${okb(r.ok)}`]])+'<p class="dc-sm">แบบรอยต่อนี้ส่งมาจากรุ่นก่อน v2.9.11 (ไม่มีข้อมูลสมการ) — กด 📤 ส่งรอยต่อไป Support จากหน้า Anchor อีกครั้งเพื่อให้รายการคำนวณสมการครบ</p>'; }
      else h+='<p class="dc-sm">จุดนี้ยังไม่ได้ออกแบบในหน้า Anchor — ใช้ผลตรวจแผ่นยึดของ Support ข้างบน · กด 🚀 ส่งไปออกแบบ Anchor แล้ว 📤 ส่งรอยต่อกลับ เพื่อให้มีรายการ ACI 17 เต็ม</p>'; }
    const rr=conRes(c,it); if(rr.length) h+=`<h4>สรุปผลเบอร์ ${esc(it.mark)}</h4>`+tbl(['รายการ','Ratio / DCR','ผล'],rr);
  });
  return h; }
function avHtml(D,full){ const V=D&&D.vw||{}, f=(t,h)=>h?`<div class="dw-view dw-av"><div class="dw-fig">${h}</div><div class="dw-vt"><b>${t}</b> <span>รูปจากหน้า Anchor · บอกระยะ c<sub>a</sub> · h<sub>ef</sub> · แผ่น (cm)</span></div></div>`:'';
  return f('ผังแปลน Anchor (Plan)',V.plan)+f('รูปตัด X-X',V.sx)+(full?f('รูปตัด Y-Y',V.sy)+(V.d3!=null?f('รูป 3D Anchor',imgOr(V.d3,'ภาพ 3D Anchor')):''):''); }
const conX=it=>it.x||(it.rec?recPlate(it.rec,it.mark):null);
const conD=it=>{ const x=conX(it); if(it.j||(x&&x.steel)) return null; const s=it.s||(x&&x.ad&&x.ad.s)||null; return s?ancDetail(s):null; };
function conDwg(c,aw,ah){ const its=conSel(c,'dwg'), full=(S.dwg.lvl||'full')==='full', sh=[]; if(!its.length) return sh;
  /* โครงเหล็ก: รูปด้านจากหน้า Support (ตำแหน่งเบอร์) */
  let key=null; if(c.hasS&&full){ const f=q=>elevSvg(c,q,{dims:false,marks:true}), sc=autoScale(f,aw*0.36,ah*0.42); key={sc,svg:f(sc).svg()}; }
  const one=it=>{ const x=conX(it), D=conD(it); let fig='';
    if(D&&(D.vw.plan||D.vw.sx)) fig=`<div class="dw-avg ${full?'dw-av4':'dw-av2'}">${avHtml(D,full)}</div>`;
    else { const xx=x||it.gp; if(xx){ const sc=S.dwg.scale.s4&&S.dwg.scale.s4!=='auto'?+S.dwg.scale.s4:autoScale(q=>plateSvg(c,xx,q),aw*0.56,ah*(full?0.62:0.36)); fig=view(`แบบขยาย ${esc(it.mark)}`,'1 : '+sc,plateSvg(c,xx,sc).svg()); } }
    const rows=conRows(c,it).concat(conRes(c,it).map(q=>[q[0],q[1]+' '+q[2]]));
    if(it.j){ const b=c.L.cfg.bolt||{}; rows.unshift(['ชนิดจุดต่อ',esc(it.j.type||'')],['Bolt',`${esc(b.d||'-')} ${esc(b.grade||'')} × ${b.n||2} ดอก · แผ่น t ${fx((b.tp||0)*10,0)} mm`]); }
    const kp=key?view('ตำแหน่งในโครงเหล็ก (รูปจากหน้า Support)','1 : '+key.sc,key.svg,`เบอร์ ${esc(it.mark)}: ${esc(((x&&x.labels)||[it.j?it.j.label:'']).join(', '))}`,1):'';
    return `<div class="dw-con ${full?'dw-cfull':'dw-csum'}"><div class="dw-conv">${fig}</div><div class="dw-cont"><b>เบอร์ ${esc(it.mark)} — ${esc(it.t)}</b>${tbl(['รายการ','ค่า'],full?rows:rows.filter((r,k)=>k<3||/ผ่าน/.test(r[1])),'dw-ct')}${kp}</div></div>`; };
  const per=full?1:2;
  for(let i=0;i<its.length;i+=per){ const grp=its.slice(i,i+per);
    sh.push([`แบบขยายจุดต่อ (${full?'ละเอียด':'สรุป'}) — เบอร์ ${grp.map(x=>x.mark).join(', ')}`,'ตามรูป',grp.map(one).join('')]); }
  return sh; }
function conOpts(c){ const m=S.mode; if(m!=='calc'&&m!=='dwg') return ''; const st=conSt(m), all=conList(c), sv=savedCons(), lib=st.lib.map(id=>sv.find(x=>x.id===id)).filter(Boolean);
  const opt=x=>`<option value="${esc(x.id)}">${esc(x.mark)} — ${esc(x.t).slice(0,70)}</option>`;
  return `<div class="dc-og dc-cong"><b>🔩 จุดต่อ (ทีละเบอร์)</b>
   <label><input type="radio" name="dcConPick" value="all"${st.pick!=='sel'?' checked':''}> แสดงทั้งหมด (เรียงตามเบอร์)</label><label><input type="radio" name="dcConPick" value="sel"${st.pick==='sel'?' checked':''}> เลือกเบอร์</label>
   ${m==='dwg'?`<span class="dc-conlv"><b>แบบ</b><label><input type="radio" name="dcDwgLvl" value="full"${(S.dwg.lvl||'full')==='full'?' checked':''}> 📐 ละเอียด</label><label><input type="radio" name="dcDwgLvl" value="sum"${S.dwg.lvl==='sum'?' checked':''}> 🧾 สรุป</label></span>`:''}
   <select data-dco="conpick" aria-label="เลือกเบอร์มาแสดง"><option value="">📂 เลือกเบอร์มาแสดง…</option>${all.length?`<optgroup label="จุดต่อในแบบนี้">${all.map(opt).join('')}</optgroup>`:''}${sv.length?`<optgroup label="ข้อมูลที่บันทึก (💾 รอยต่อที่บันทึก)">${sv.map(opt).join('')}</optgroup>`:''}</select>
   <div class="dc-conl">${all.map(x=>`<label class="dc-coni"><input type="checkbox" data-dccon="${esc(x.id)}"${st.pick!=='sel'||st.sel[x.id]?' checked':''}${st.pick!=='sel'?' disabled':''}> <b>${esc(x.mark)}</b> <span>${esc(x.t)}</span></label>`).join('')||'<small class="dc-muted">ยังไม่มีจุดต่อในแบบ</small>'}
   ${lib.map(x=>`<span class="dc-coni dc-conlib"><b>${esc(x.mark)}</b> <span>${esc(x.t)}</span> <button type="button" class="sm-dx" data-dca="condel" data-id="${esc(x.id)}" aria-label="เอาออก">✕</button></span>`).join('')}</div>
   <small><a href="#" data-dca="conall">ทั้งหมด</a> · <a href="#" data-dca="connone">ไม่เลือก</a></small></div>`; }
function titleFoot(c,pg,n,tag){ const pj=c.proj; return `<table class="dc-tb"><tr><td rowspan="2" class="dc-tb-l">${esc(pj.name||'โครงการ')}<br><small>${esc(pj.el||'')}</small></td><td><small>ผู้ออกแบบ</small><br>${esc(pj.des||'-')}</td><td><small>ผู้ตรวจ</small><br>${esc(pj.chk||'-')}</td><td><small>วันที่</small><br>${esc(pj.date)}</td><td rowspan="2" class="dc-tb-pg"><small>${tag||'แผ่นที่'}</small><br><b>${pg}</b> / ${n}</td></tr><tr><td colspan="3"><small>เลขที่ ${esc(pj.no||'-')} · Anchor · Support Design ${esc(c.ver)}</small></td></tr></table>`; }
function calcHtml(c){
  const secs=calcSections(c), flat=TREE.calc, title=S.lvl==='full'?'รายการคำนวณโดยละเอียด':'รายการคำนวณแบบสรุป';
  const list=flat.filter(t=>t.main&&isOn(t.id)&&secs.find(s=>s.id===t.id)); let no=0;
  const pages=[], pj=c.proj;
  if(isOn('cover')) pages.push(`<div class="dc-cover">${ed('cv-top',`<p class="dc-cvsub">รายการคำนวณทางวิศวกรรมโครงสร้าง</p><h1>${esc(title)}</h1><h2>${esc(pj.el||(c.L?c.L.cfg.tplName:'แผ่นยึดและ Anchor'))}</h2>`)}<p class="dc-cvp">${esc(pj.name||'')}</p>${tbl(['','',''],[['ผู้ออกแบบ',esc(pj.des||'-'),'ลงนาม .................................'],['ผู้ตรวจสอบ',esc(pj.chk||'-'),'ลงนาม .................................'],['วันที่',esc(pj.date),'เลขที่ '+esc(pj.no||'-')]],'dc-sig')}<p class="dc-cvstd">ACI 318-25 บทที่ 17${c.hasS?' · AISC 360-22 (LRFD)':''} · หน่วย kg · cm · ksc</p></div>`);
  if(isOn('toc')) pages.push(`<h2 class="dc-h">สารบัญ</h2><ol class="dc-toc">${list.map(t=>`<li>${esc(t.t)}${(t.kids||[]).filter(k=>isOn(k.id)).length?`<ol>${t.kids.filter(k=>isOn(k.id)&&secs.find(s=>s.id===t.id&&s.html.indexOf('data-sid="'+k.id+'"')>=0)).map(k=>`<li>${esc(k.t)}</li>`).join('')}</ol>`:''}</li>`).join('')}</ol>`);
  list.forEach(t=>{ no++; const s=secs.find(x=>x.id===t.id); pages.push(`<h2 class="dc-h" data-sid="${t.id}">${no}. ${esc(t.t)}</h2>${s.html.replace(/<h3 data-sid="([^"]+)">/g,(m,id)=>{ return m; })}`); });
  // หัวข้อย่อยเป็นเลขข้อ x.y
  let html=''; const N=pages.length, cont=S.flow!=='page'; let fl='';
  pages.forEach((p,i)=>{ let k=0, j=0, sn=0; const m=/^<h2 class="dc-h" data-sid="[^"]+">(\d+)\./.exec(p); if(m) sn=+m[1];
    /* v2.9.8 เลขหัวข้ออัตโนมัติ: บท 1 → หัวข้อ 1.1 → หัวข้อย่อย 1.1.1 */
    const body=sn?p.replace(/<h3 data-sid="([^"]+)">|<h4(\s[^>]*)?>/g,(x,id,a)=>{ if(id){ j=0; return `<h3 data-sid="${id}" class="dc-hn"><span class="dc-no">${sn}.${++k}</span> `; }
      if(!k){ k++; return `<h4${a||''} class="dc-hn"><span class="dc-no">${sn}.${k}</span> `; } return `<h4${a||''} class="dc-hn"><span class="dc-no">${sn}.${k}.${++j}</span> `; }):p;
    if(cont&&sn){ fl+=body; return; }
    html+=sheet(`<div class="dc-head"><span>${esc(title)}</span><span>${esc(pj.name||'')}</span></div><div class="dc-body">${body}</div>`,c,i+1,N,'calc'); });
  /* v2.9.8 ต่อเนื่อง: รวมทุกบทเป็นสายเดียว แล้วตัดหน้าอัตโนมัติด้วย paginate() หลังแสดงผล */
  if(fl) html+=sheet(`<div class="dc-head"><span>${esc(title)}</span><span>${esc(pj.name||'')}</span></div><div class="dc-body">${fl}</div>`,c,0,N,'calc').replace('<div class="dc-sheet ','<div data-flow="1" class="dc-sheet dc-flow ');
  return html;
}
/* v2.9.8 ตำแหน่ง Title block (ตารางรายละเอียดโครงการ) แสดงทุกแผ่น: ท้ายแผ่น · บนแผ่น · แถบขวา · แถบซ้าย + ระยะจากขอบ */
const TBPOS=[['bottom','⬇ ท้ายแผ่น'],['top','⬆ บนแผ่น'],['right','➡ แถบขวา (แบบแบบก่อสร้าง)'],['left','⬅ แถบซ้าย']];
function tbCls(){ const p=TBPOS.some(x=>x[0]===S.tbpos)?S.tbpos:'bottom'; return S.frame?` dc-tbp-${p}`:''; }
function tbCss(){ const o=Math.min(30,Math.max(3,parseFloat(S.tbo)||9)); return `--dc-tbo:${o}mm;`; }
function sheet(inner,c,pg,n,mode){ const [w,h]=paperDim(mode); return `<div class="dc-sheet dc-${mode}${S.frame?' dc-framed':''}${tbCls()} dc-rs" style="width:${w}mm;min-height:${h}mm;${rsCss()}${tbCss()}" data-pg="${pg}">${inner}${S.frame?`<div class="dc-foot">${titleFoot(c,pg,n)}</div>`:''}</div>`; }
function paperDim(mode){ const p=PAPER[S[mode].paper]||PAPER.A4; return mode==='dwg'?[p[1],p[0]]:(mode==='boq'&&S.boq.land?[p[1],p[0]]:p); }

/* ======================= ② แบบก่อสร้าง ======================= */
function notesHtml(c){ const P=c.parts, L=c.L, cfg=L&&L.cfg, m=cfg&&cfg.mat||{}, a=P.anc[0];
  const g=stdGet(), lg=LGRP[g.lg]||LGRP['0.5'];
  const li=[g.du==='mm'?`ระยะทั้งหมดเป็นมิลลิเมตร (มม.) เว้นแต่ระบุ — ห้ามวัดระยะจากแบบ`:`ระยะทั้งหมดเป็นเซนติเมตร (ซม.) ขนาดหน้าตัดเป็นมิลลิเมตร (มม.) เว้นแต่ระบุ — ห้ามวัดระยะจากแบบ`,
    L?`เหล็กรูปพรรณและแผ่นเหล็ก: ${esc(cfg.matKey||'SS400')} F<sub>y</sub> ≥ ${nf(m.Fy)} ksc · F<sub>u</sub> ≥ ${nf(m.Fu)} ksc`:'แผ่นเหล็ก: SS400 (มอก.1227) F<sub>y</sub> ≥ 2,450 ksc',
    `คอนกรีตเดิมที่ยึด: f'c ≥ ${(()=>{ const q=fcMarks(c); return q.length?q.map(([v,mk])=>nf(v)+' ksc'+(q.length>1?' ('+esc(mk)+')':'')).join(' · '):nf((c.A&&c.A.fc)||(cfg&&cfg.fc)||240)+' ksc'; })()} (ทรงกระบอก) ต้องตรวจสภาพและระยะขอบก่อนเจาะ`,
    a?`Anchor ${esc(a.type||'')}: ${esc(a.size)} ฝังลึก h<sub>ef</sub> = ${fx(a.hef,1)} cm · เจาะ ทำความสะอาดรู และติดตั้งตามคู่มือผู้ผลิต (MPII) · ทดสอบ Pull-out ตามข้อกำหนด`:'',
    P.bolt[0]?`Bolt จุดต่อ: ${esc(P.bolt[0].d)} เกรด ${esc(P.bolt[0].grade)} ขันแน่น (Snug-tight) พร้อมแหวนรอง`:'',
    P.weld[0]?`รอยเชื่อม: ลวดเชื่อม E70XX (F<sub>EXX</sub> = 4,920 ksc) ขาเชื่อม ${fx(P.weld[0].size*10,0)} mm เชื่อมรอบทุกด้าน เว้นแต่ระบุ (AWS D1.1)`:'',
    'งานสี: ขัดสนิมผิว SSPC-SP3 · รองพื้นกันสนิม Epoxy zinc 2 ชั้น · สีทับหน้า 1 ชั้น (หลังเชื่อม/ติดตั้ง ซ่อมสีรอยเชื่อม)',
    P.grout.length?'ปูนเกราต์ใต้แผ่นฐาน: Non-shrink grout กำลังอัด ≥ 500 ksc หนาไม่น้อยกว่า 2.5 cm':'',
    `มาตรฐาน: ACI 318-25 บทที่ 17${L?' · AISC 360-22 · AWS D1.1':''} · ผู้รับจ้างต้องตรวจสอบระยะหน้างานก่อนผลิต`,
    `มาตรฐานเขียนแบบ: ISO 128-20 กลุ่มเส้น ${g.lg} (${lg.map(v=>fx(v,2)).join('/')} mm) · ISO 3098 ตัวอักษร h ${fx(g.th,1)} / หัวข้อ ${fx(g.tt,1)} mm · ISO 129-1 ปลายเส้นบอกระยะ${({tick:'ขีดเฉียง 45°',arrow:'หัวลูกศรทึบ',dot:'จุด'})[g.term]} · ISO 5455 มาตราส่วน`].filter(Boolean);
  return `<h4>หมายเหตุทั่วไป / รายละเอียดวัสดุ</h4>${ed('dw-notes','<ol>'+li.map(x=>`<li>${x}</li>`).join('')+'</ol>')}`; }
function schedHtml(c){ const P=c.parts, r=[];
  P.mem.forEach(x=>r.push([`<b>${x.mark}</b>`,esc(x.name),esc(x.grp.join(', ')),x.ids.length,fx(x.len/x.ids.length,1),fx(x.wt,1)]));
  P.pl.forEach(x=>r.push([`<b>${x.mark}</b>`,`PL ${fx(x.B*10,0)}×${fx(x.N*10,0)}×${fx(x.tp*10,0)}`,x.gusset?'Gusset':'แผ่นยึด',x.n,'-',fx(x.wt,1)]));
  P.anc.forEach(x=>r.push([`<b>${x.mark}</b>`,`${esc(x.size)} L ${fx(x.len*10,0)} mm`,esc(x.type||'Anchor'),x.n,fx(x.len,1),'-']));
  P.bolt.forEach(x=>r.push([`<b>${x.mark}</b>`,`${esc(x.d)} ${esc(x.grade)}`,'Bolt + Nut + Washer',x.n,'-','-']));
  P.weld.forEach(x=>r.push([`<b>${x.mark}</b>`,`Fillet ${fx(x.size*10,0)} mm`,'E70XX',1,fx(x.len,0),'-']));
  const tot=P.mem.reduce((s,x)=>s+x.wt,0)+P.pl.reduce((s,x)=>s+x.wt,0);
  return `<h4>ตารางรายการวัสดุ (Material schedule)</h4>${tbl(['Mark','ขนาด / สเปก','รายการ','จำนวน','ยาว (cm)','น้ำหนัก (kg)'],r,'dc-sch')}<p class="dc-sm">น้ำหนักเหล็กรวม ${fx(tot,1)} kg (ไม่รวมเผื่อเศษ)</p>`; }
/* v2.9.5 ตารางเบอร์ชิ้นส่วน (Mark) + รายละเอียดจากค่าที่คำนวณได้ — วางข้างรูปด้านในแผ่นที่ 2 */
function markHtml(c){ const P=c.parts, r=[], A=c.A, gsel=$('steelGrade'), ag=gsel&&gsel.selectedOptions&&gsel.selectedOptions[0]?gsel.selectedOptions[0].textContent.trim():'';
  const mat=c.L&&c.L.cfg?String(c.L.cfg.matKey||''):'';
  P.mem.forEach(x=>r.push([`<b>${x.mark}</b>`,`${esc(x.name)}${mat?' · '+esc(mat):''}<br><small>${esc(x.grp.join(', '))} · ${x.ids.map((id,i)=>esc(id)+' '+fx(x.lens[i],1)).join(' · ')} cm</small>`,x.ids.length+' ท่อน',fx(x.wt,1)]));
  P.pl.forEach(x=>{ const anc=x.gusset?`Bolt ${x.nb} ตัว`:x.steel?`Bolt ${esc(x.mnt.bd||'')} ${esc(x.mnt.bg||'')} ${x.nb} ตัว/แผ่น`:`Anchor ${x.am?x.am+' ':''}${esc((P.anc.find(q=>q.mark===x.am)||P.anc[0]||{}).size||'')} ${x.nb} ดอก/แผ่น${x.ad?' (แบบรอยต่อจากหน้า Anchor)':''}`;
    r.push([`<b>${x.mark}</b>`,`PL ${fx(x.B*10,0)}×${fx(x.N*10,0)}×${fx(x.tp*10,0)} mm${x.gusset?' (Gusset)':''}<br><small>${anc}${(x.labels||[]).length?' · จุด '+esc(x.labels.join(', ')):''}</small>`,x.n+' แผ่น',fx(x.wt,1)]); });
  P.anc.forEach(x=>r.push([`<b>${x.mark}</b>`,`${esc(x.size)} h<sub>ef</sub> ${fx(x.hef,1)} cm · L ${fx(x.len,1)} cm<br><small>${esc(x.type||'Anchor')}${ag?' · '+esc(ag):''}</small>`,x.n+' ดอก','-']));
  P.bolt.forEach(x=>r.push([`<b>${x.mark}</b>`,`Bolt ${esc(x.d)} ${esc(x.grade)} + Nut + Washer<br><small>${esc((x.labels||[]).join(', '))}</small>`,x.n+' ชุด','-']));
  P.weld.forEach(x=>r.push([`<b>${x.mark}</b>`,`Fillet ${fx(x.size*10,0)} mm ${esc(x.elec||'E70XX')}<br><small>${esc(x.where||'')}</small>`,fx(x.len,0)+' cm','-']));
  const tot=P.mem.reduce((s,x)=>s+x.wt,0)+P.pl.reduce((s,x)=>s+x.wt,0);
  return `<div class="dw-mk" data-mk="1"><h4>ตารางเบอร์ชิ้นส่วน (Mark) — ตามค่าที่คำนวณ</h4>${tbl(['เบอร์','ขนาด / รายละเอียด','จำนวน','kg'],r,'dc-sch dw-mkt')}<p class="dc-sm">น้ำหนักเหล็กรวม ${fx(tot,1)} kg · ขนาดทั้งหมดอัปเดตตามผลออกแบบล่าสุด</p></div>`; }
function dwgSheet(c,pg,n,title,scaleTxt,content){
  const [W,H]=paperDim('dwg'), pj=c.proj;
  const tb=`<div class="dw-tb"><div class="dw-tb-c"><small>โครงการ</small>${ed('tb-proj',esc(pj.name||'-'))}</div><div class="dw-tb-c"><small>ชิ้นส่วน</small>${ed('tb-el',esc(pj.el||(c.L?c.L.cfg.tplName:'แผ่นยึด Anchor')))}</div>
   <div class="dw-tb-c dw-tb-title"><small>ชื่อแผ่น</small>${ed('tb-t'+pg,esc(title))}</div><div class="dw-tb-c"><small>มาตราส่วน</small><b>${scaleTxt}</b></div>
   <div class="dw-tb-c"><small>ออกแบบ</small>${esc(pj.des||'-')}</div><div class="dw-tb-c"><small>ตรวจ / อนุมัติ</small>${esc(pj.chk||'-')}</div><div class="dw-tb-c"><small>วันที่</small>${esc(pj.date)}</div>
   <div class="dw-tb-c"><small>แก้ไขครั้งที่</small>${ed('tb-rev'+pg,'0')}</div><div class="dw-tb-c dw-tb-no"><small>แผ่นที่</small><b>S-${String(pg).padStart(2,'0')}</b><small> ${pg} / ${n}</small></div></div>`;
  if(S.frame&&(S.tb2||{}).style!=='old') return `<div class="dc-sheet dc-dwg dc-framed dc-tb2" style="width:${W}mm;height:${H}mm;--k:${fx(W/420,4)}" data-pg="${pg}" data-title="S-${String(pg).padStart(2,'0')} ${esc(title)}"><div class="dw-area">${content}</div>${tb2Html(c,pg,n,title,scaleTxt)}</div>`;
  return `<div class="dc-sheet dc-dwg${S.frame?' dc-framed':''}" style="width:${W}mm;height:${H}mm" data-pg="${pg}" data-title="S-${String(pg).padStart(2,'0')} ${esc(title)}"><div class="dw-area">${content}</div>${S.frame?tb:''}</div>`; }
/* v2.9.8 Title block แถบขวาแคบตามไฟล์ตัวอย่าง: หัวบริษัท · OWNER · ARCHITECTS · STRUCTURAL · ELECTRICAL · MECHANICAL · ENVIRONMENTAL · INDUSTRIAL · INTERIOR · CONTRACTOR · ARCHITECTS ·
   PROJECT NAME · LOCATION · DRAWING TITLE · SCALE · ISSUED/REVISION · DRAWING BY/DATE · APPROVED BY/DATE · JOB No · DRAWING No/TOTAL — ทุกขนาดคูณ --k = กว้างกระดาษ/420 (A3 = 1) */
function tb2Html(c,pg,n,title,scaleTxt){
  const T=Object.assign({},TB2D,S.tb2||{}), pj=c.proj, L=v=>esc(v||'').replace(/\n/g,'<br>');
  const sec=(lab,body,g,cls)=>`<div class="tb2-s${cls?' '+cls:''}" style="flex:${g}"><div class="tb2-l">${lab}</div><div class="tb2-v">${body}</div></div>`;
  const lines=(v,nl)=>{ const a=String(v||'').split(/\n/); while(a.length<nl) a.push(''); return a.map(x=>`<div class="tb2-ln">${esc(x)||'&nbsp;'}</div>`).join(''); };
  const rv=String(T.rev||'').split(/\n/).filter(x=>x.trim()).map(x=>x.split('|').map(y=>y.trim())); while(rv.length<8) rv.push(['','','','']);
  const no=(T.prefix||'S-')+String(pg).padStart(2,'0');
  return `<div class="tb2">
   ${sec('',`${T.logo?`<img class="tb2-logo" src="${esc(T.logo)}" alt="">`:''}<div class="tb2-co">${L(T.company)||'&nbsp;'}</div><div class="tb2-ad">${L(T.addr)}</div>`,10.5,'tb2-hd')}
   ${sec('OWNER :',`<div class="tb2-c">${L(T.owner)}</div>`,5.5)}
   ${sec('ARCHITECTS :',lines(T.arch,6),7.4)}
   ${sec('STRUCTURAL ENGINEERS :',lines(T.str||pj.des,8),9)}
   ${sec('ELECTRICAL ENGINEERS :',lines(T.elec,3),4)}
   ${sec('MECHANICAL ENGINEERS :',lines(T.mech,3),4)}
   ${sec('ENVIRONMENTAL ENGINEERING :',lines(T.env,3),4)}
   ${sec('INDUSTRIAL ENGINEERING :',lines(T.ind,3),4)}
   ${sec('INTERIOR DESIGNERS :',lines(T.intr,3),4)}
   ${sec('CONTRACTOR',`<div class="tb2-c">${L(T.cont)}</div>`,5.8)}
   ${sec('ARCHITECTS :',lines(T.arch2,4),4.9)}
   ${sec('PROJECT NAME :',`<div class="tb2-c tb2-b">${L(T.proj||pj.name)}</div>`,5.5)}
   ${sec('LOCATION :',`<div class="tb2-c">${L(T.loc)}</div>`,5.4)}
   ${sec('DRAWING TITLE :',`<div class="tb2-c tb2-b">${ed('tb2-t'+pg,esc(T.title||title))}</div>`,5.3)}
   <div class="tb2-r"><span class="tb2-l">SCALE :</span> <b>${esc(scaleTxt)}</b></div>
   <div class="tb2-s tb2-rev" style="flex:9.6"><div class="tb2-l">ISSUED / REVISION :</div><table><tr><th>NO.</th><th>DESCRIPTION</th><th>BY</th><th>DATE</th></tr>${rv.slice(0,10).map(r=>`<tr><td>${esc(r[0]||'')}</td><td>${esc(r[1]||'')}</td><td>${esc(r[2]||'')}</td><td>${esc(r[3]||'')}</td></tr>`).join('')}</table></div>
   <div class="tb2-2"><div><span class="tb2-l">DRAWING BY :</span><b>${esc(T.drawn||pj.des||'')}</b></div><div><span class="tb2-l">DATE :</span><b>${esc(T.drawnDate||pj.date||'')}</b></div></div>
   <div class="tb2-2"><div><span class="tb2-l">APPROVED BY :</span><b>${esc(T.apv||pj.chk||'')}</b></div><div><span class="tb2-l">DATE :</span><b>${esc(T.apvDate||'')}</b></div></div>
   <div class="tb2-r"><span class="tb2-l">JOB No :</span> <b>${esc(T.job||pj.no||'')}</b></div>
   <div class="tb2-2 tb2-no"><div><span class="tb2-l">DRAWING No.</span><b>${esc(no)}</b></div><div><span class="tb2-l">TOTAL :</span><b>${n}</b></div></div>
  </div>`; }
function view(title,sc,svg,note,skip){ return `<div class="dw-view"${skip?' data-dxf="skip"':''}><div class="dw-fig">${svg}</div><div class="dw-vt"><b>${title}</b> <span>มาตราส่วน (SCALE) ${sc}</span>${note?`<br><small>${note}</small>`:''}</div></div>`; }
/* ===== v2.13.3 แบบขยายมาตรฐาน (Typical details) — ละเอียดขึ้นตามมาตรฐานเขียนแบบ ทุกค่าดึงจากผลออกแบบ (หน่วยรูป cm) ===== */
const PITCH={6:1,8:1.25,10:1.5,12:1.75,16:2,20:2.5,22:2.5,24:3,27:3,30:3.5};   // ระยะเกลียวหยาบ ISO 261 (mm)
const pitchOf=dmm=>PITCH[Math.round(dmm)]||+(0.15*dmm).toFixed(2);
/* v2.13.4 ความยาว Anchor (cm) ใช้ร่วมกัน: ตารางวัสดุ · ตารางเบอร์ · BOQ · แบบขยาย Typical */
const grOf=pl=>(pl&&pl.face==='floor'&&!pl.steel)?2.5:0;
function ancProj(d){ const ws=wshT(d), m=+(0.8*d).toFixed(2); return Math.ceil((ws+m+3*pitchOf(d*10)/10)*10-1e-9)/10; }   // ส่วนโผล่เหนือแผ่น = แหวน + น็อต + 3P ปัดขึ้น 1 mm
function ancLen(z,hef,pl){ return +((+hef||10)+grOf(pl)+((pl&&pl.tp)||1)+ancProj(dia(z))).toFixed(2); }
const stdHole=dmm=>dmm<=22?dmm+2:dmm<=24?dmm+3:dmm+3;   // AISC 360-22 Table J3.3M รูมาตรฐาน (M12 ใช้ d + 2 mm)
const r5=v=>Math.ceil(v/5-1e-9)*5;
function svgBox(g,k,x0,y0,x1,y1){ return {w:x1-x0,h:y1-y0,svg:()=>`<svg class="dc-svg" xmlns="http://www.w3.org/2000/svg" viewBox="${x0} ${y0} ${x1-x0} ${y1-y0}" width="${(x1-x0)/k}mm" height="${(y1-y0)/k}mm"><g stroke-width="${LW.thin*k}">${lwSvg(g,k)}</g></svg>`}; }
/* ป้ายชี้ (leader) แบบมีบ่า: จุดบนชิ้นงาน → ข้อความทางขวา · คืน [svg, ความกว้างข้อความโดยประมาณ] */
function leadTxt(px,py,tx,ty,t,k){ const tw=String(t).replace(/<[^>]+>/g,'').replace(/[\u0E31\u0E34-\u0E3A\u0E47-\u0E4E]/g,'').length*TXH.n/CAP*0.58*k;   // ไม่นับสระบน/ล่าง วรรณยุกต์ (ไม่กินที่)
  return [`<path d="M${px},${py} L${tx-3*k},${ty} L${tx-0.8*k},${ty}" class="dc-ld"/><circle cx="${px}" cy="${py}" r="${0.35*k}" class="dc-weld"/><text x="${tx}" y="${ty+TXH.n/2*k}" font-size="${fz(TXH.n,k)}" class="dc-note">${t}</text>`,tw]; }
function brkV(x,y0,y1,k){ const m=(y0+y1)/2, a=1.2*k; return `<path d="M${x},${y0} L${x},${m-a} L${x+a},${m-a/2} L${x-a},${m+a/2} L${x},${m+a} L${x},${y1}" class="dc-hl" fill="none"/>`; }   // เส้นตัดตอน (break line)
/* ① Anchor ทั่วไป: รูปตัดตามแนวแกน Anchor (คอนกรีตอยู่ล่าง) */
function ancTypSvg(c,a,pl,scale){
  const k=scale/10, d=dia(a.size), dmm=d*10, hef=+a.hef||10, adh=/adhesive|กาว|chemical|epoxy/i.test(a.type||''), d0=d+(dmm<=16?0.2:0.4), df=d+0.2, tp=(pl&&pl.tp)||1, gr=grOf(pl);
  const ws=wshT(d), m=+(0.8*d).toFixed(2), P=pitchOf(dmm), proj=ancProj(d), pr=+(proj-ws-m).toFixed(3), w=Math.max(6*d,6), wc=w+1.5, dep=hef+Math.max(3,0.35*hef);
  const yS=0, yP=-gr, yPt=yP-tp, yW=yPt-ws, yN=yW-m, yT=yN-pr, Ltot=hef+gr+tp+ws+m+pr;
  let g=hatch(-wc,yS,wc,dep,k)+`<rect x="${-d0/2}" y="${yS}" width="${d0}" height="${hef}" class="${adh?'dc-adh':'dc-hole'}"/><rect x="${-d0/2}" y="${yS}" width="${d0}" height="${hef}" class="dc-hid" fill="none"/>`;
  if(gr) g+=`<rect x="${-w}" y="${yP}" width="${2*w}" height="${gr}" class="dc-grout"/>`;
  g+=`<rect x="${-w}" y="${yPt}" width="${w-df/2}" height="${tp}" class="dc-pl"/><rect x="${df/2}" y="${yPt}" width="${w-df/2}" height="${tp}" class="dc-pl"/>`+brkV(-w,yPt-1.5*k,yS+1*k,k)+brkV(w,yPt-1.5*k,yS+1*k,k);
  g+=`<rect x="${-d/2}" y="${yT}" width="${d}" height="${hef-yT}" class="dc-rod"/><line x1="${-0.42*d}" y1="${yT}" x2="${-0.42*d}" y2="${hef}" class="dc-thr"/><line x1="${0.42*d}" y1="${yT}" x2="${0.42*d}" y2="${hef}" class="dc-thr"/>`;
  g+=`<rect x="${-1.1*d}" y="${yW}" width="${2.2*d}" height="${ws}" class="dc-wsh"/><rect x="${-d}" y="${yN}" width="${2*d}" height="${m}" class="dc-nut"/><line x1="0" y1="${yT-3*k}" x2="0" y2="${hef+3*k}" class="dc-cl"/>`;
  /* มิติ: ขวา = h_ef · (เกราต์) · t แผ่น · ส่วนโผล่ ; ซ้าย = ความยาวรวม L ; ล่าง = Ø รูเจาะ */
  const xr=w+1.5*k; g+=dimLine(xr,hef,xr,yS,'h<tspan baseline-shift="sub" font-size="'+fz(TXH.s*0.8,k)+'">ef</tspan> '+fx(hef*10,0),k,6);
  if(gr) g+=dimLine(xr,yS,xr,yP,fx(gr*10,0),k,6);
  g+=dimLine(xr,yP,xr,yPt,fx(tp*10,0),k,6)+dimLine(xr,yPt,xr,yT,fx((ws+m+pr)*10,0),k,6);
  g+=dimLine(-wc,yT,-wc,hef,'L '+fx(Ltot*10,0),k,-8);
  g+=dimLine(-d0/2,hef,d0/2,hef,'Ø'+fx(d0*10,0),k,5);
  const tx=xr+16*k, lp=TXH.n*1.9*k; let y=yT-2*k, mw=0; const L=(px,py,t)=>{ const r=leadTxt(px,py,tx,y,t,k); y+=lp; mw=Math.max(mw,r[1]); return r[0]; };
  g+=L(0,yT+pr*0.3,`ปลายเกลียวโผล่พ้นน็อต ≥ 3 เกลียว (3P = ${fx(3*P,1)} mm)`);
  g+=L(d,yN+m/2,`น็อต ${esc(a.size)} สูง m ≈ 0.8d = ${fx(m*10,1)} mm`);
  g+=L(1.1*d,yW+ws/2,`แหวนรอง Ø${fx(2.2*dmm,0)} × ${fx(ws*10,1)} mm`);
  g+=L(df/2+0.6*k,yPt+tp/2,`รูแผ่นเหล็ก Ø${fx(df*10,0)} mm · แผ่น t ${fx(tp*10,0)} mm`);
  if(gr) g+=L(w*0.6,yP+gr/2,`Non-shrink grout ${fx(gr*10,0)} mm (≥ 500 ksc)`);
  g+=L(d/2,hef*0.35,`Anchor ${esc(a.size)}${a.type?' '+esc(a.type):''} ยาวรวม L = ${fx(Ltot*10,0)} mm`);
  g+=L(d0/2,hef*0.7,`รูเจาะ Ø${fx(d0*10,0)} ลึก h<tspan baseline-shift="sub" font-size="${fz(TXH.s*0.8,k)}">0</tspan> ≥ ${fx(hef*10,0)} mm${adh?' · ทำความสะอาดรู เป่า–แปรง–เป่า':''}`);
  g+=L(wc*0.8,dep*0.85,`ติดตั้ง/บ่มตามคู่มือผู้ผลิต (MPII) · ACI 318-25 §26.7`);
  return svgBox(g,k,-wc-14*k,yT-8*k,tx+mw+3*k,Math.max(dep,y)+8*k); }
/* ② รอยเชื่อม Fillet ทั่วไป: รอยต่อตัว T + ขา s · คอ a = 0.707 s · ตรวจขนาดต่ำสุด/สูงสุดตาม AISC 360-22 J2.2b */
function weldMin(tmm){ return tmm<=6?3:tmm<=13?5:tmm<=19?6:8; }   // AISC 360-22 Table J2.4 (mm)
function weldTypSvg(c,w,scale){
  const k=scale/10, P=c.parts, s=+w.size||0.5, pl=P.pl.find(x=>!x.gusset)||P.pl[0]||{tp:1}, ms=(P.mem[0]||{}).sec||{}, tb=pl.tp||1, tm=ms.type==='ROD'?(ms.d||1.2):(ms.tw||ms.t||ms.tf||0.6), tmin=Math.min(tb,tm);
  const smin=weldMin(tmin*10), smax=tmin*10<6?tmin*10:tmin*10-2, sm=s*10, okMin=sm>=smin-1e-6, okMax=sm<=smax+1e-6, a=0.707*s;
  const W=Math.max(4,10*s,tm*4), Hm=Math.max(4,8*s);
  let g=`<rect x="${-W}" y="0" width="${2*W}" height="${tb}" class="dc-pl"/><rect x="${-tm/2}" y="${-Hm}" width="${tm}" height="${Hm}" class="dc-mem"/>`+brkV(-W,-0.01,tb,k)+brkV(W,-0.01,tb,k);
  g+=`<path d="M${-tm/2},0 L${-tm/2-s},0 L${-tm/2},${-s}z M${tm/2},0 L${tm/2+s},0 L${tm/2},${-s}z" class="dc-weld"/>`;
  g+=`<line x1="${tm/2}" y1="0" x2="${tm/2+s/2}" y2="${-s/2}" class="dc-ld" stroke="#c0392b"/>`;
  g+=dimLine(tm/2,0,tm/2+s,0,'s '+fx(sm,0),k,tb/k+5)+dimLine(tm/2,0,tm/2,-s,'s '+fx(sm,0),k,s/k+5);
  g+=weldSym(tm/2+s*0.35,-s*0.35,9*k,-9*k,s,k,1);
  const sb=t=>`<tspan baseline-shift="sub" font-size="${fz(TXH.s*0.8,k)}">${t}</tspan>`;
  const nts=[`Fillet s = ${fx(sm,0)} mm · คอ a = 0.707 × ${fx(sm,0)} = ${fx(a*10,1)} mm`,
    `ลวด E70XX (F${sb('EXX')} 4,920 ksc) เชื่อมรอบ · AWS D1.1`,
    `s${sb('min')} (AISC J2.4): t ${fx(tmin*10,0)} mm → ${smin} mm ; ${fx(sm,0)} ${okMin?'≥':'<'} ${smin} ${okMin?'✔ ผ่าน':'✘ ไม่ผ่าน'}`,
    `s${sb('max')} (J2.2b): ${tmin*10<6?'t < 6 → s ≤ t':'s ≤ t − 2'} = ${fx(smax,0)} mm ; ${fx(sm,0)} ${okMax?'≤':'>'} ${fx(smax,0)} ${okMax?'✔ ผ่าน':'✘ ไม่ผ่าน'}`];
  const lp=TXH.n*1.9*k; let mw=0; nts.forEach((t,i)=>{ g+=`<text x="${-W}" y="${tb+15*k+i*lp}" font-size="${fz(TXH.n,k)}" class="dc-note${/✘/.test(t)?' dc-ngt':''}">${t}</text>`; mw=Math.max(mw,String(t).replace(/<[^>]+>/g,'').replace(/[\u0E31\u0E34-\u0E3A\u0E47-\u0E4E]/g,'').length*TXH.n/CAP*0.58*k); });
  return Object.assign(svgBox(g,k,-W-4*k,-Hm-12*k,Math.max(tm/2+s+40*k,-W+mw+3*k,W+8*k),tb+15*k+nts.length*lp+2*k),{ok:okMin&&okMax}); }
/* ③ Bolt ทั่วไป: Bolt ยึดแผ่นซ้อน 2 ชั้น · ระยะจับ (grip) · ความยาว Bolt · รูมาตรฐาน */
function boltTypSvg(c,b,scale){
  const k=scale/10, P=c.parts, d=dia(b.d), dmm=d*10, gp=P.pl.find(x=>x.gusset)||P.pl[0]||{tp:0.6}, ms=(P.mem.find(m=>m.sec&&m.sec.type==='L')||P.mem[0]||{}).sec||{}, t1=gp.tp||0.6, t2=ms.t||ms.tw||ms.tf||0.6;
  const dh=stdHole(dmm)/10, hk=0.65*d, nh=0.87*d, ws=wshT(d), P2=pitchOf(dmm), pr=Math.max(3*P2/10,0.3), grip=t1+t2, Lb=r5((grip+ws+nh+pr)*10)/10, H=Math.max(5*d,4), e=Lb-grip-ws-nh;
  const ply=(x,t,cl)=>`<rect x="${x}" y="${-H/2}" width="${t}" height="${H/2-dh/2}" class="${cl}"/><rect x="${x}" y="${dh/2}" width="${t}" height="${H/2-dh/2}" class="${cl}"/>`;
  let g=ply(0,t1,'dc-pl')+ply(t1,t2,'dc-mem')+brkV(0,-H/2,-H/2+0.01,k);
  g+=`<rect x="${-hk}" y="${-0.9*d}" width="${hk}" height="${1.8*d}" class="dc-nut"/><rect x="0" y="${-d/2}" width="${Lb}" height="${d}" class="dc-rod"/>`;
  g+=`<line x1="${grip-0.2}" y1="${-0.42*d}" x2="${Lb}" y2="${-0.42*d}" class="dc-thr"/><line x1="${grip-0.2}" y1="${0.42*d}" x2="${Lb}" y2="${0.42*d}" class="dc-thr"/>`;
  g+=`<rect x="${grip}" y="${-1.1*d}" width="${ws}" height="${2.2*d}" class="dc-wsh"/><rect x="${grip+ws}" y="${-0.9*d}" width="${nh}" height="${1.8*d}" class="dc-nut"/><line x1="${-hk-3*k}" y1="0" x2="${Lb+3*k}" y2="0" class="dc-cl"/>`;
  g+=dimLine(0,-H/2,t1,-H/2,fx(t1*10,0),k,-5)+dimLine(t1,-H/2,grip,-H/2,fx(t2*10,0),k,-5);
  g+=dimLine(0,H/2,grip,H/2,'grip '+fx(grip*10,0),k,6)+dimLine(0,H/2,Lb,H/2,'L '+fx(Lb*10,0),k,14);
  const tx=Lb+16*k, lp=TXH.n*1.9*k; let y=-H/2, mw=0; const L=(px,py,t)=>{ const r=leadTxt(px,py,tx,y,t,k); y+=lp; mw=Math.max(mw,r[1]); return r[0]; };
  g+=L(Lb,0,`Bolt ${esc(b.d)} ยาว L = ${fx(Lb*10,0)} mm · ขันแน่น (Snug-tight)`);
  if(b.grade) g+=L(Lb*0.6,-d/2,`เกรด ${esc(b.grade)}`);
  g+=L(grip+ws+nh,-0.9*d,`น็อตหกเหลี่ยม + แหวนรอง F436 ด้านน็อต`);
  g+=L(t1+t2/2,dh/2+0.2*k,`รูมาตรฐาน Ø${fx(dh*10,0)} mm (AISC J3.3M)`);
  g+=L(Lb-e/2,0.42*d,`ปลายพ้นน็อต ${fx(e*10,1)} mm ≥ 0 (RCSC §2.3.2)`);
  return svgBox(g,k,-hk-8*k,-H/2-14*k,tx+mw+3*k,Math.max(H/2+20*k,y+2*k)); }
function typViews(c,aw,ah){ const P=c.parts, out=[], D=S.dwg, fix=D.scale.s4t&&D.scale.s4t!=='auto'?+D.scale.s4t:0, nA=new Set((P.anc||[]).map(a=>a.size+'|'+a.hef)).size;
  /* จัดหน้า: Anchor เต็มความกว้างแถวบน (ข้อความชี้ยาว) · รอยเชื่อม + Bolt คนละครึ่งแถวล่าง → รูปใหญ่พอดูรายละเอียดได้ */
  const rows=nA+((P.weld[0]||P.bolt[0])?1:0)||1, rh=ah/rows-20, fit=(f,w)=>fix||autoScale(f,w,rh), seen=new Set();
  (P.anc||[]).forEach(a=>{ const key=a.size+'|'+a.hef; if(seen.has(key)) return; seen.add(key); const pl=P.pl.filter(x=>x.am===a.mark&&!x.gusset).sort((u,v)=>ancLen(a.size,a.hef,v)-ancLen(a.size,a.hef,u))[0]||P.pl.find(x=>!x.gusset&&!x.steel)||P.pl[0];   // v2.13.4 ใช้แผ่นที่ให้ L ยาวสุด = ค่าในตารางวัสดุ
    const f=s=>ancTypSvg(c,a,pl,s), sc=fit(f,aw-8); out.push(`<div class="dw-span">${view(`รายละเอียด Anchor ทั่วไป ${esc(a.mark||'')} — ${esc(a.size)} h<sub>ef</sub> ${fx(a.hef*10,0)} mm`,'1 : '+sc,f(sc).svg(),'ความยาวและส่วนโผล่คำนวณจาก h<sub>ef</sub> + แผ่น + แหวน + น็อต + 3 เกลียว')}</div>`); });
  const half=(P.weld[0]&&P.bolt[0])?aw/2-8:aw-8;
  if(P.weld[0]){ const f=s=>weldTypSvg(c,P.weld[0],s), sc=fit(f,half), v=f(sc); out.push(view(`รายละเอียดรอยเชื่อม Fillet ทั่วไป ${esc(P.weld[0].mark||'')}`,'1 : '+sc,v.svg(),v.ok?'ขนาดขาเชื่อมผ่านเกณฑ์ AISC 360-22 J2.2b':'<span class="dc-ng">⚠ ขนาดขาเชื่อมไม่ผ่านเกณฑ์ AISC J2.2b — ปรับขนาดในหน้า Support</span>')); }
  if(P.bolt[0]){ const f=s=>boltTypSvg(c,P.bolt[0],s), sc=fit(f,half); out.push(view(`รายละเอียด Bolt ทั่วไป ${esc(P.bolt[0].mark||'')} — ${esc(P.bolt[0].d)}`,'1 : '+sc,f(sc).svg(),'ความยาว Bolt ปัดขึ้นทีละ 5 mm')); }
  return out; }
function dwgHtml(c){
  applyStd();   /* v2.13.3 มาตรฐานเขียนแบบ (กลุ่มเส้น · ความสูงตัวอักษร · รูปแบบเส้นบอกระยะ) ตามที่ตั้ง */
  const D=S.dwg, [W,H]=paperDim('dwg'), kk=Math.max(1,W/420), aw=W-(S.frame?95*kk:24), ah=H-(S.frame?30*kk:24), sh=[], P=c.parts;
  const scOf=(id,fn,w,h)=>{ const v=D.scale[id]; return v&&v!=='auto'?+v:autoScale(fn,w,h); };
  if(isOn('s1')) sh.push(['หมายเหตุทั่วไป · รายละเอียดวัสดุ · ตารางวัสดุ','-',`<div class="dw-cols">${isOn('s1-note')?`<div class="dw-col">${notesHtml(c)}</div>`:''}${isOn('s1-tab')?`<div class="dw-col">${schedHtml(c)}</div>`:''}</div>`]);
  if(isOn('s2')){ if(c.hasS){ const mk=isOn('s2-mk'), tw=mk?Math.min(110,aw*0.4):0, ew=aw-tw-(mk?6:0);
      const f=s=>elevSvg(c,s,{dims:D.dims,marks:D.marks}), sc=scOf('s2',f,ew-6,ah-16); const v=f(sc); const over=v.w/(sc/10)>ew||v.h/(sc/10)>ah;
      const vw=view('รูปด้าน Support','1 : '+sc,v.svg(),over?'<span class="dc-ng">⚠ รูปเกินกรอบ — ลดสเกล (เพิ่มตัวหาร)</span>':'');
      sh.push(['รูปด้าน (Elevation) · ตารางเบอร์ชิ้นส่วน','1 : '+sc,mk?`<div class="dw-elmk"><div class="dw-elv" style="width:${fx(ew,1)}mm">${vw}</div><div class="dw-elt" style="width:${fx(tw,1)}mm">${markHtml(c)}</div></div>`:vw]); }
    else if(P.pl[0]){ const x=P.pl[0], f=s=>plateSvg(c,x,s), sc=scOf('s2',f,aw-6,ah-16); sh.push(['รูปด้านแผ่นยึด','1 : '+sc,view('แผ่นยึด '+x.mark,'1 : '+sc,f(sc).svg())]); } }
  if(isOn('s3')&&P.mem.length){ const n=P.mem.length, cw=aw/Math.min(n,4)-6, chh=ah/Math.ceil(n/4)-18;
    const sc=D.scale.s3&&D.scale.s3!=='auto'?+D.scale.s3:Math.max(...P.mem.map(x=>autoScale(s=>secSvg(x.sec,s),cw,chh)));
    sh.push(['รูปตัดชิ้นส่วน (Sections)','1 : '+sc,`<div class="dw-grid">${P.mem.map(x=>view(`${x.mark} — ${esc(x.name)}`,'1 : '+sc,secSvg(x.sec,sc).svg(),`${esc(x.grp.join(', '))} · ${fx(x.w,2)} kg/m`)).join('')}</div>`]); }
  if(isOn('s4')&&conList(c).length){ conDwg(c,aw,ah).forEach(x=>sh.push(x)); }
  else if(isOn('s4')&&P.pl.length){ const pl=P.pl.filter(x=>!x.gusset), n=Math.max(1,pl.length), cw=aw/Math.min(n,2)-6, chh=ah/Math.ceil(n/2)-18;
    const sc=D.scale.s4&&D.scale.s4!=='auto'?+D.scale.s4:Math.max(...pl.map(x=>autoScale(s=>plateSvg(c,x,s),cw,chh)));
    sh.push(['แบบขยายจุดยึด · แผ่นเหล็ก (Details)','1 : '+sc,`<div class="dw-grid dw-g2">${pl.map(x=>view(`แบบขยาย ${x.mark} — ${esc((x.labels||[]).join(', '))}`,'1 : '+sc,plateSvg(c,x,sc).svg(),`แผ่น ${fx(x.B*10,0)}×${fx(x.N*10,0)}×${fx(x.tp*10,0)} mm · จำนวน ${x.n} แผ่น · Anchor ${esc((P.anc[0]||{}).size||'')} ${x.nb} ดอก/แผ่น`)).join('')}</div>`]); }
  if(isOn('s4t')){ const tv=typViews(c,aw,ah); if(tv.length){ const scs=[...new Set(tv.map(v=>(/มาตราส่วน \(SCALE\) ([^<]+)/.exec(v)||[])[1]).filter(Boolean))];
    sh.push(['แบบขยายมาตรฐาน (Typical details): Anchor · รอยเชื่อม · Bolt',scs.length===1?scs[0]:'ตามที่ระบุ',`<div class="dw-grid dw-g2">${tv.join('')}</div>`]); } }
  if(isOn('s5')){ const u=c.hasS?img3D(c,'s'):'', v=c.hasA?img3D(c,'a'):''; sh.push(['รูป 3D แรเงา (Isometric)','ไม่มีมาตราส่วน',`<div class="dw-grid dw-g2">${c.hasS?view('ภาพ 3D โครง Support','NTS',imgOr(u,'ภาพ 3D Support')):''}${c.hasA?view('ภาพ 3D Anchor','NTS',imgOr(v,'ภาพ 3D Anchor')):''}</div>`]); }
  if(isOn('s6')&&c.L&&c.L.fnd&&window.SupportFound){ const R=c.L.fnd, F=R.F; R.res.forEach((x,i)=>{ const fs=SupportFound.footSvg(F,x);   // v2.11.0
    sh.push([`เสา คสล. C${i+1} + ${F.type==='pile'?'ฐานเข็ม':'ฐานแผ่'} F${i+1}${x.g.n>1?' (×'+x.g.n+')':''}`,'NTS',`<div class="dw-grid dw-g2">${view('หน้าตัดเสา C'+(i+1),'NTS',SupportFound.colSvg(F,3),`${F.col.b}×${F.col.h} cm · ${F.col.nb} เส้น · ปลอก @ ${x.cc.s} cm · f'c ${F.fc} ksc`)}${view('แปลนฐานราก F'+(i+1),'NTS',fs.plan,'')}${view('รูปตัดฐานราก F'+(i+1),'NTS',fs.sec,`D<sub>f</sub> ${F.Df} cm · หุ้ม ${F.type==='pile'?F.pile.cov:F.ft.cov} cm`)}${view('ภาพ 3D','NTS',SupportFound.iso(F,x,35),'')}</div>`]); }); }
  return sh.map((s,i)=>dwgSheet(c,i+1,sh.length,s[0],s[1],s[2])).join('');
}

/* ======================= ③ BOQ ======================= */
const PRICE={mem:45,pl:42,anc:{M8:45,M10:60,M12:85,M16:150,M20:260,M24:420},bolt:35,weld:180,paint:120,grout:0.9};
function unitPrice(key,def){ const u=S.boq.unit[key]; return u!=null&&u!==''&&isFinite(+u)?+u:def; }
function boqRows(c){
  const P=c.parts, B=S.boq, k=Math.max(1,+B.sets||1), wf=1+(+B.waste||0)/100, rows=[];
  const row=(g,key,mark,desc,qty,unit,price)=>rows.push({g,key,mark,desc,qty,unit,price:unitPrice(key,price)});
  if(isOn('b-mem')) P.mem.forEach(x=>row('b-mem','mem:'+x.name,x.mark,`เหล็กรูปพรรณ ${x.name} (${x.grp.join(', ')}) ยาว ${fx(x.len/100,2)} m × ${fx(x.w,2)} kg/m`,x.wt*k*wf,'kg',PRICE.mem));
  if(isOn('b-pl')) P.pl.forEach(x=>row('b-pl','pl',x.mark,`แผ่นเหล็ก ${fx(x.B*10,0)}×${fx(x.N*10,0)}×${fx(x.tp*10,0)} mm ${x.gusset?'(Gusset)':''} × ${x.n} แผ่น`,x.wt*k*wf,'kg',PRICE.pl));
  if(isOn('b-anc')) P.anc.forEach(x=>row('b-anc','anc:'+x.size,x.mark,`Anchor ${x.type||''} ${x.size} h<sub>ef</sub> ${fx(x.hef,1)} cm (รวมเจาะ/กาว/น็อต/แหวน)`,x.n*k,'ชุด',PRICE.anc[x.size]||120));
  if(isOn('b-bolt')) P.bolt.forEach(x=>row('b-bolt','bolt:'+x.d,x.mark,`Bolt ${x.d} ${x.grade} + Nut + Washer`,x.n*k,'ชุด',PRICE.bolt));
  if(isOn('b-weld')) P.weld.forEach(x=>row('b-weld','weld',x.mark,`รอยเชื่อม Fillet ${fx(x.size*10,0)} mm E70XX`,x.len/100*k,'m',PRICE.weld));
  if(isOn('b-paint')){ const a=P.mem.reduce((s,x)=>s+x.paint,0)+P.pl.reduce((s,x)=>s+2*x.B*x.N*x.n/1e4,0); if(a) row('b-paint','paint','-','สีรองพื้นกันสนิม 2 ชั้น + สีทับหน้า 1 ชั้น',a*k,'m²',PRICE.paint); }
  if(isOn('b-grout')) P.grout.forEach(x=>row('b-grout','grout',x.mark,`Non-shrink grout หนา ${x.th} cm`,x.area*x.th*2.1e-3*k,'kg',PRICE.grout*40));
  if(isOn('b-dev')) (P.dev||[]).forEach((x,i)=>{ const pr=/รอยเชื่อม/.test(x.item)?PRICE.weld:/PTFE/.test(x.item)?650:/spring/i.test(x.item)?4500:/roller/i.test(x.item)?1200:/Clevis/.test(x.item)?380:/U-bolt/.test(x.item)?60:/shoe/i.test(x.item)?(x.kg||2)*PRICE.pl:/Riser clamp ข้าง/.test(x.item)?(x.kg||3)*PRICE.pl:/^Bolt/.test(x.item)?40:/ฉาก/.test(x.item)?(x.kg||1)*PRICE.pl:300;
    if(x.unit==='cm') row('b-dev','dev:weld','D'+(i+1),x.item+' — จุด '+esc(x.pt),x.qty/100*k,'m',pr); else row('b-dev','dev:'+x.item.split(' ')[0],'D'+(i+1),x.item+' — จุด '+esc(x.pt),x.qty*k,x.unit,pr); });
  if(isOn('b-found')&&c.L&&c.L.fnd&&window.SupportFound) SupportFound.boq(c.L.fnd).forEach(x=>row('b-found','fd:'+x.key,x.mark,x.desc,x.qty*k,x.unit,x.price));   // v2.11.0
  return rows;
}
function boqHtml(c){
  const B=S.boq, rows=boqRows(c), pj=c.proj, pr=!!B.price; let mat=0, html='', i=0;
  const body=rows.map(r=>{ const amt=r.qty*r.price; mat+=amt; i++;
    return `<tr><td>${i}</td><td><b>${r.mark}</b></td><td>${ed('bq-d'+i,r.desc,'span')}</td><td class="n">${fx(r.qty,r.unit==='ชุด'?0:2)}</td><td>${r.unit}</td>${pr?`<td class="n"><span class="dc-price" contenteditable="true" data-pk="${esc(r.key)}">${fx(r.price,2)}</span></td><td class="n">${nf(amt,2)}</td>`:''}</tr>`; }).join('');
  const lab=isOn('b-lab')?mat*(+B.labour||0)/100:0, sub=mat+lab, vat=B.vat?sub*0.07:0;
  const foot=pr?`<tr class="dc-sum"><td colspan="6">รวมค่าวัสดุ</td><td class="n">${nf(mat,2)}</td></tr>${isOn('b-lab')?`<tr class="dc-sum"><td colspan="6">ค่าแรงติดตั้ง ${+B.labour||0}% ของค่าวัสดุ</td><td class="n">${nf(lab,2)}</td></tr>`:''}${B.vat?`<tr class="dc-sum"><td colspan="6">VAT 7%</td><td class="n">${nf(vat,2)}</td></tr>`:''}<tr class="dc-sum dc-grand"><td colspan="6">รวมทั้งสิ้น (บาท)</td><td class="n">${nf(sub+vat,2)}</td></tr>`:'';
  html=`<h2 class="dc-h">บัญชีแสดงปริมาณวัสดุและราคา (BOQ)</h2><p class="dc-sm">${esc(pj.name||'')} · ${esc(pj.el||'')} · จำนวน ${Math.max(1,+B.sets||1)} ชุด · เผื่อเศษเหล็ก ${+B.waste||0}% · Mark ตรงกับแบบก่อสร้าง</p>
   <table class="dc-t dc-boq"><thead><tr><th>ลำดับ</th><th>Mark</th><th>รายการ</th><th>ปริมาณ</th><th>หน่วย</th>${pr?'<th>ราคา/หน่วย (บาท)</th><th>จำนวนเงิน (บาท)</th>':''}</tr></thead><tbody>${body||'<tr><td colspan="7">ไม่มีรายการ — ติ๊กเลือกหมวดด้านซ้าย</td></tr>'}</tbody><tfoot>${foot}</tfoot></table>
   ${ed('bq-note','<p class="dc-sm">หมายเหตุ: ปริมาณคำนวณจากแบบจำลอง ราคาต่อหน่วยเป็นค่าตั้งต้นโดยประมาณ — คลิกแก้ราคาในตารางได้ (โปรแกรมจำราคาไว้) ควรตรวจกับราคาตลาด/ผู้ขายก่อนใช้</p>')}`;
  return sheet(`<div class="dc-head"><span>BOQ</span><span>${esc(pj.name||'')}</span></div><div class="dc-body">${html}</div>`,c,1,1,'boq');
}
function boqCsv(){ const c=ctx(), rows=boqRows(c); const q=s=>'"'+String(s).replace(/<[^>]+>/g,'').replace(/"/g,'""')+'"';
  return '﻿'+[['ลำดับ','Mark','รายการ','ปริมาณ','หน่วย','ราคา/หน่วย','จำนวนเงิน'].map(q).join(','),...rows.map((r,i)=>[i+1,r.mark,r.desc,r.qty.toFixed(2),r.unit,r.price.toFixed(2),(r.qty*r.price).toFixed(2)].map(q).join(','))].join('\r\n'); }

/* ======================= Popup ======================= */
function treeHtml(c){
  const m=S.mode, off=S[m].off, avail=t=>!t.src||(t.src==='s'?c.hasS:c.hasA);
  const item=(t,kid)=>{ const av=avail(t), on=!off[t.id]&&av; const sc=m==='dwg'&&t.sc?`<select class="dc-sc" data-dcsc="${t.id}"><option value="auto">อัตโนมัติ</option>${scaleList(S.dwg.scale[t.id]).map(s=>`<option value="${s}"${String(S.dwg.scale[t.id])===String(s)?' selected':''}>1 : ${s}</option>`).join('')}</select>`:'';
    return `<label class="dc-ti${kid?' dc-kid':''}${av?'':' dc-na'}"><input type="checkbox" data-dct="${t.id}"${on?' checked':''}${av?'':' disabled'}> <span>${esc(t.t)}</span>${av?'':' <small>(ไม่มีข้อมูล)</small>'}</label>${sc}`; };
  return TREE[m].map(t=>`<div class="dc-tg">${item(t)}${(t.kids||[]).map(k=>item(k,1)).join('')}</div>`).join(''); }
function optsHtml(c){
  const m=S.mode, P=Object.keys(PAPER).filter(p=>m==='dwg'||!/^A[01]$/.test(p)).map(p=>`<option${S[m].paper===p?' selected':''}>${p}</option>`).join('');
  let h=`<div class="dc-og"><b>ข้อมูลจาก</b><select data-dco="src">${[['auto','อัตโนมัติ'],['support','Support'],['anchor','Anchor'],['both','Support + Anchor']].map(([v,t])=>`<option value="${v}"${S.src===v?' selected':''}>${t}</option>`).join('')}</select></div>
   <div class="dc-og"><b>กระดาษ</b><select data-dco="paper">${P}</select> <label><input type="checkbox" data-dco="frame"${S.frame?' checked':''}> กรอบ + Title block</label></div>`;
  if(m==='calc'||m==='boq') h+=`<div class="dc-og dc-tbg"><b>ตารางรายละเอียด (Title block) — ทุกแผ่น</b><select data-dco="tbpos" aria-label="ตำแหน่ง Title block"${S.frame?'':' disabled'}>${TBPOS.map(([v,t])=>`<option value="${v}"${(S.tbpos||'bottom')===v?' selected':''}>${t}</option>`).join('')}</select> <label>ห่างขอบ <input type="number" min="3" max="30" step="1" data-dco="tbo" value="${S.tbo||9}"${S.frame?'':' disabled'}> mm</label></div>`;
  if(m==='calc'||m==='boq'){ const r=Object.assign({},DEF.rs,S.rs||{}), fo=FONTS.some(f=>f[0]===r.font)?FONTS:FONTS.concat([[r.font,r.font]]);
    h+=`<div class="dc-og dc-rsg"><b>ตัวอักษร</b><select data-dcrs="font" aria-label="แบบอักษร">${fo.map(([v,t])=>`<option value="${esc(v)}"${v===r.font?' selected':''}>${esc(t)}</option>`).join('')}</select>
      <label>ขนาด <input type="number" min="7" max="20" step="0.5" data-dcrs="fs" value="${r.fs}"> pt</label>
      <label>ตัวหนังสือ <input type="color" data-dcrs="fg" value="${esc(r.fg)}"></label><label>หัวข้อ <input type="color" data-dcrs="hc" value="${esc(r.hc)}"></label>
      <label>ผ่าน <input type="color" data-dcrs="ok" value="${esc(r.ok)}"></label><label>ไม่ผ่าน <input type="color" data-dcrs="ng" value="${esc(r.ng)}"></label>
      <button type="button" class="action-btn" data-dca="rsreset" data-tip="กลับค่ามาตรฐาน|Sarabun 10.5 pt · ตัวหนังสือและหัวข้อสีดำ">↺ มาตรฐาน</button></div>`; }
  if(m==='calc') h+=`<div class="dc-og dc-lvl"><b>รูปแบบ</b><label><input type="radio" name="dcLvl" value="full"${S.lvl==='full'?' checked':''}> 📑 ละเอียด</label><label><input type="radio" name="dcLvl" value="sum"${S.lvl==='sum'?' checked':''}> 🧾 สรุป (ครบทุกหัวข้อ)</label></div>`;
  /* v2.9.8 การจัดหน้า: ต่อเนื่อง (ไม่เสียหน้ากระดาษ) / ไม่ต่อเนื่อง (ขึ้นหน้าใหม่ทุกบท) */
  if(m==='calc') h+=`<div class="dc-og dc-flowg"><b>จัดหน้า</b><label data-tip="ต่อเนื่อง|เนื้อหาต่อกันอัตโนมัติจนเต็มหน้า ไม่เว้นหน้าว่าง · ตารางยาวแยกข้ามหน้าพร้อมหัวตาราง · หัวข้อไม่ค้างท้ายหน้า"><input type="radio" name="dcFlow" value="cont"${S.flow!=='page'?' checked':''}> 📄 ต่อเนื่อง (ประหยัดกระดาษ)</label><label data-tip="ไม่ต่อเนื่อง|แต่ละบทหลักขึ้นหน้าใหม่"><input type="radio" name="dcFlow" value="page"${S.flow==='page'?' checked':''}> 📑 ไม่ต่อเนื่อง (ขึ้นหน้าใหม่ทุกบท)</label></div>`;
  if(m==='dwg') h+=`<div class="dc-og"><label><input type="checkbox" data-dco="dims"${S.dwg.dims?' checked':''}> เส้นบอกระยะ</label> <label><input type="checkbox" data-dco="marks"${S.dwg.marks?' checked':''}> เบอร์ Mark</label> <label data-tip="ใช้เฉพาะสเกลแนะนำ ISO 5455|1:1 · 1:2 · 1:5 · 1:10 · 1:20 · 1:50 · 1:100 · 1:200 (ไม่ติ๊ก = ใช้สเกลอื่นได้ เช่น 1:25 · 1:75)"><input type="checkbox" data-dco="iso"${S.dwg.iso!==false?' checked':''}> สเกลมาตรฐาน ISO</label></div><div class="dc-og"><label data-tip="หน่วยในไฟล์ DXF|ขนาดจริง = mm 1:1 วัดระยะใน CAD ได้ตรง (ตัวอักษรขยายตามสเกล) · ตามกระดาษ = mm บนแผ่นตามที่พิมพ์">DXF <select data-dco="dxf"><option value="model"${S.dwg.dxf!=='paper'?' selected':''}>ขนาดจริง (mm 1:1)</option><option value="paper"${S.dwg.dxf==='paper'?' selected':''}>ตามกระดาษ (mm)</option></select></label></div>`;
  if(m==='dwg'){ const g=stdGet(), r=Object.assign({},STD_DEF,S.dwg.std||{}), au=stdAuto(), o=(v,t,cur)=>`<option value="${v}"${String(cur)===String(v)?' selected':''}>${t}</option>`;
    h+=`<details class="dc-og dc-std"${S.dwg.stdOpen?' open':''}><summary><b>📏 มาตรฐานเขียนแบบ</b> — เส้น ${g.lg} · ตัวอักษร ${fx(g.th,1)}/${fx(g.tt,1)} mm · ${({tick:'ขีดเฉียง',arrow:'ลูกศร',dot:'จุด'})[g.term]}</summary>
      <div class="dc-stdg"><label data-tip="กลุ่มความหนาเส้น ISO 128-20|หนา (ขอบชิ้นงาน) / บาง (เส้นบอกระยะ ป้ายชี้) / บางมาก (เส้นศูนย์กลาง เส้นลาย) · อัตโนมัติ: A4–A3 = 0.5 · A2–A0 = 0.7">กลุ่มเส้น <select data-dco="std-lg">${o('auto','อัตโนมัติ ('+au.lg+')',r.lg)}${Object.keys(LGRP).map(k=>o(k,k+' ('+LGRP[k].map(v=>fx(v,2)).join('/')+')',r.lg)).join('')}</select></label>
      <label data-tip="ความสูงตัวอักษร ISO 3098 (ความสูงตัวใหญ่ h)|ขั้นมาตรฐาน 1.8 · 2.5 · 3.5 · 5 · 7 mm · ห้ามต่ำกว่า 2.5 mm สำหรับข้อความทั่วไป">ตัวอักษร <select data-dco="std-th">${o('auto','อัตโนมัติ ('+au.th+')',r.th)}${TXS.filter(v=>v>=2.5).map(v=>o(v,v+' mm',r.th)).join('')}</select></label>
      <label>หัวข้อ <select data-dco="std-tt">${o('auto','อัตโนมัติ ('+au.tt+')',r.tt)}${TXS.filter(v=>v>=3.5).map(v=>o(v,v+' mm',r.tt)).join('')}</select></label>
      <label data-tip="ปลายเส้นบอกระยะ ISO 129-1|ขีดเฉียง 45° (นิยมในงานโครงสร้าง) · หัวลูกศรทึบ · จุด">ปลายเส้นบอกระยะ <select data-dco="std-term">${o('tick','ขีดเฉียง 45°',r.term)}${o('arrow','หัวลูกศรทึบ',r.term)}${o('dot','จุด',r.term)}</select></label>
      <label data-tip="ระยะเว้นเส้นช่วยจากผิวชิ้นงาน (mm บนกระดาษ)">เว้นจากชิ้นงาน <input type="number" min="0" max="3" step="0.5" data-dco="std-gap" value="${g.gap}"> mm</label>
      <label data-tip="ความยาวเส้นช่วยที่เลยเส้นบอกระยะ (mm บนกระดาษ)">เลยเส้นบอกระยะ <input type="number" min="1" max="5" step="0.5" data-dco="std-ext" value="${g.ext}"> mm</label>
      <label>หน่วยระยะ <select data-dco="std-du">${o('cm','ซม. (cm)',r.du)}${o('mm','มม. (mm)',r.du)}</select></label>
      <button type="button" class="action-btn" data-dca="stdreset" data-tip="กลับค่าตั้งต้น|อัตโนมัติตามขนาดกระดาษ · ขีดเฉียง · เว้น 1 mm · เลย 2 mm · หน่วย cm">↺ ค่าตั้งต้น</button></div></details>`; }
  if(m==='dwg'){ const T=Object.assign({},TB2D,S.tb2||{});
    h+=`<details class="dc-og dc-tb2f"${S.tb2open?' open':''}><summary><b>📋 Title block แบบ</b> — รูปแบบ <select data-dctb="style" aria-label="รูปแบบ Title block"><option value="pdf"${T.style!=='old'?' selected':''}>แถบขวาแคบ (ตามไฟล์ตัวอย่าง)</option><option value="old"${T.style==='old'?' selected':''}>แบบเดิม (กว้าง 68 mm)</option></select> · กรอบปรับขนาดตามกระดาษอัตโนมัติ</summary>
      <div class="dc-tb2g"><label class="dc-tb2w"><span>โลโก้ (PNG/JPG ≤ 300 KB)</span><input type="file" accept="image/*" data-dctb="logo">${T.logo?' <button type="button" class="action-btn" data-dca="tb2nologo">ลบโลโก้</button>':''}</label>
      ${TB2F.map(([k,lab,ty])=>`<label class="dc-tb2w"><span>${esc(lab)}</span>${ty==='area'?`<textarea rows="${k==='rev'?3:2}" data-dctb="${k}">${esc(T[k]||'')}</textarea>`:`<input type="text" data-dctb="${k}" value="${esc(T[k]||'')}">`}</label>`).join('')}</div></details>`; }
  if(m==='boq') h+=`<div class="dc-og dc-bq"><label>จำนวนชุด <input type="number" min="1" step="1" data-dco="sets" value="${S.boq.sets}"></label><label>เผื่อเศษ % <input type="number" min="0" step="1" data-dco="waste" value="${S.boq.waste}"></label><label>ค่าแรง % <input type="number" min="0" step="5" data-dco="labour" value="${S.boq.labour}"></label><label><input type="checkbox" data-dco="price"${S.boq.price?' checked':''}> แสดงราคา</label><label><input type="checkbox" data-dco="vat"${S.boq.vat?' checked':''}> VAT 7%</label></div>`;
  return h; }
function build(){
  if($('dcPop')) return; const p=document.createElement('div'); p.id='dcPop'; p.className='dc-pop'; p.setAttribute('role','dialog'); p.setAttribute('aria-label','ศูนย์เอกสาร');
  p.innerHTML=`<div class="dc-box"><div class="dc-top"><b class="dc-ttl">📑 จัดทำเอกสาร</b><div class="dc-modes" role="tablist">${MODES.map(([k,ic,t])=>`<button type="button" class="dc-mode" data-dcm="${k}" role="tab">${ic} ${t}</button>`).join('')}</div>
     <span class="dc-sp"></span><button type="button" class="action-btn" data-dca="gen" data-tip="สร้างใหม่จากผลคำนวณล่าสุด|ข้อความที่แก้เองยังอยู่ (ล้างได้ด้วย ↺)">⚡ สร้างอัตโนมัติ</button>
     <button type="button" class="action-btn" data-dca="reset" data-tip="คืนข้อความอัตโนมัติ|ล้างข้อความที่แก้เองของเอกสารนี้">↺ คืนค่า</button>
     <button type="button" class="action-btn" data-dca="csv" data-tip="ส่งออก BOQ เป็น CSV (เปิดใน Excel)">📊 CSV</button>
     <button type="button" class="action-btn" data-dca="dxf" data-tip="ส่งออกแบบเป็น DXF (AutoCAD R12)|เปิดใน AutoCAD / BricsCAD / LibreCAD ได้ — ต้องการ DWG ให้เปิด DXF ใน AutoCAD แล้วสั่ง SAVEAS เลือก .dwg">📐 DXF</button>
     <button type="button" class="action-btn" data-dca="save" data-tip="บันทึกเอกสารเป็นไฟล์ HTML|เปิดดู/พิมพ์ภายหลังได้โดยไม่ต้องใช้โปรแกรม">💾 บันทึก</button>
     <button type="button" class="action-btn primary" data-dca="print" data-tip="พิมพ์ / บันทึก PDF|เลือกเครื่องพิมพ์ “Save as PDF” เพื่อเก็บเป็นไฟล์ PDF">🖨️ พิมพ์ / PDF</button>
     <button type="button" class="sm-dx" data-dca="close" data-tip="ปิด (Esc)">✕</button></div>
   <div class="dc-main"><aside class="dc-side"><div class="dc-sh">☑ เลือกหัวข้อ <small><a href="#" data-dca="all">ทั้งหมด</a> · <a href="#" data-dca="none">ไม่เลือก</a></small></div><div class="dc-tree" id="dcTree"></div>
     <div class="dc-sh">⚙️ ตัวเลือก</div><div class="dc-opts" id="dcOpts"></div>
     <div class="dc-sh">📋 รายละเอียดโครงการ</div><div class="dc-pj">${[['projName','ชื่อโครงการ'],['projElement','ชิ้นส่วน'],['projCalcNo','เลขที่'],['projDesigner','ผู้ออกแบบ'],['projChecker','ผู้ตรวจ'],['projDate','วันที่']].map(([id,t])=>`<label>${t}<input type="text" data-dcpj="${id}"></label>`).join('')}</div>
     <p class="hint dc-hint">✏️ คลิกข้อความในเอกสารเพื่อแก้ได้ทันที (ส่วนที่แก้มีขอบสีส้ม) · ราคา BOQ คลิกแก้ได้ · โปรแกรมจำค่าทั้งหมดไว้</p></aside>
     <div class="dc-viewwrap"><div class="dc-vbar"><span id="dcInfo"></span><span class="dc-sp"></span><label>ซูม <select data-dco="zoom"><option value="fit">พอดีจอ</option><option value="0.5">50%</option><option value="0.75">75%</option><option value="1">100%</option></select></label></div><div class="dc-view" id="dcView"></div></div></div></div>`;
  document.body.appendChild(p);
  p.addEventListener('click',onClick); p.addEventListener('change',onChange); p.addEventListener('input',onInput);
  document.addEventListener('keydown',e=>{ if(e.key==='Escape'&&p.classList.contains('open')) close(); });
  window.addEventListener('resize',()=>{ if(p.classList.contains('open')) zoom(); });
}
function onClick(e){ const a=e.target.closest('[data-dca]'), m=e.target.closest('[data-dcm]');
  if(e.target===$('dcPop')){ close(); return; }
  if(m){ setMode(m.dataset.dcm); return; }
  if(!a) return; e.preventDefault(); const k=a.dataset.dca;
  if(k==='close') close(); else if(k==='tb2nologo'){ S.tb2=Object.assign({},TB2D,S.tb2||{}); S.tb2.logo=''; S.tb2open=1; save(); render(); } else if(k==='stdreset'){ S.dwg.std={}; S.dwg.stdOpen=1; save(); render(); } else if(k==='rsreset'){ S.rs=Object.assign({},DEF.rs); save(); render(); } else if(k==='gen') render(); else if(k==='print') print(); else if(k==='save') saveFile(); else if(k==='csv') saveCsv(); else if(k==='dxf') saveDxf();
  else if(k==='reset'){ Object.keys(S.edits).filter(x=>x.indexOf(S.mode+':')===0).forEach(x=>delete S.edits[x]); if(S.mode==='calc') S.notes=''; if(S.mode==='boq') S.boq.unit={}; save(); render(); }
  else if(k==='conall'){ const st=conSt(); st.pick='all'; save(); render(); }
  else if(k==='connone'){ const st=conSt(); st.pick='sel'; st.sel={}; st.lib=[]; save(); render(); }
  else if(k==='condel'){ const st=conSt(); st.lib=st.lib.filter(x=>x!==a.dataset.id); save(); render(); }
  else if(k==='all'||k==='none'){ S[S.mode].off={}; if(k==='none') TREE[S.mode].forEach(t=>{ S[S.mode].off[t.id]=1; (t.kids||[]).forEach(x=>S[S.mode].off[x.id]=1); }); save(); render(); } }
function onChange(e){ const t=e.target;
  if(t.dataset.dcrs){ const k=t.dataset.dcrs; S.rs=Object.assign({},DEF.rs,S.rs||{}); S.rs[k]=k==='fs'?Math.min(20,Math.max(7,parseFloat(t.value)||DEF.rs.fs)):t.value; save(); render(); return; }
  if(t.dataset.dct){ const id=t.dataset.dct, on=t.checked, off=S[S.mode].off; if(on) delete off[id]; else off[id]=1;
    const par=TREE[S.mode].find(x=>x.id===id); if(par&&par.kids) par.kids.forEach(k=>{ if(on) delete off[k.id]; else off[k.id]=1; });
    const pp=TREE[S.mode].find(x=>(x.kids||[]).some(k=>k.id===id)); if(pp&&on) delete off[pp.id];
    save(); render(); return; }
  if(t.dataset.dctb){ const k=t.dataset.dctb; S.tb2=Object.assign({},TB2D,S.tb2||{}); S.tb2open=1;
    if(k==='logo'){ const f=t.files&&t.files[0]; if(!f) return; if(f.size>300*1024){ alert('โลโก้ใหญ่เกิน 300 KB — ลดขนาดรูปก่อน'); return; } const rd=new FileReader(); rd.onload=()=>{ S.tb2.logo=String(rd.result); save(); render(); }; rd.readAsDataURL(f); return; }
    S.tb2[k]=t.value; save(); render(); return; }
  if(t.dataset.dcsc){ S.dwg.scale[t.dataset.dcsc]=t.value; save(); render(); return; }
  if(t.name==='dcLvl'){ S.lvl=t.value; save(); render(); return; }
  /* v2.9.11 เลือกจุดต่อทีละเบอร์ */
  if(t.name==='dcConPick'){ const st=conSt(); st.pick=t.value==='sel'?'sel':'all'; if(st.pick==='sel'&&!Object.keys(st.sel).length&&last.c) conList(last.c).forEach(x=>st.sel[x.id]=true); save(); render(); return; }
  if(t.name==='dcDwgLvl'){ S.dwg.lvl=t.value==='sum'?'sum':'full'; save(); render(); return; }
  if(t.dataset.dccon){ const st=conSt(); if(t.checked) st.sel[t.dataset.dccon]=true; else delete st.sel[t.dataset.dccon]; save(); render(); return; }
  if(t.dataset.dco==='conpick'){ const id=t.value; if(!id) return; const st=conSt(); if(id.indexOf('L:')===0){ if(st.lib.indexOf(id)<0) st.lib.push(id); if(st.pick!=='sel'){ st.pick='sel'; st.sel={}; } } else { st.pick='sel'; st.sel={}; st.sel[id]=true; } save(); render(); return; }
  if(t.name==='dcFlow'){ S.flow=t.value==='page'?'page':'cont'; save(); render(); return; }
  const o=t.dataset.dco; if(o){ const v=t.type==='checkbox'?t.checked:t.value;
    if(o.indexOf('std-')===0){ const key=o.slice(4); S.dwg.std=Object.assign({},S.dwg.std||{}); S.dwg.std[key]=(key==='gap'||key==='ext')?parseFloat(v):v; S.dwg.stdOpen=1; save(); render(); return; }
    if(o==='src') S.src=v; else if(o==='frame') S.frame=v; else if(o==='tbpos') S.tbpos=v; else if(o==='tbo') S.tbo=Math.min(30,Math.max(3,parseFloat(v)||9)); else if(o==='zoom'){ S.zoom=v; save(); zoom(); return; } else if(o==='paper') S[S.mode].paper=v; else if(S.mode==='dwg'&&(o==='dims'||o==='marks'||o==='iso'||o==='dxf')) S.dwg[o]=v; else if(S.mode==='boq') S.boq[o]=(t.type==='number')?(+v||0):v;
    save(); render(); return; }
  if(t.dataset.dcpj){ const f=$(t.dataset.dcpj); if(f){ f.value=t.value; f.dispatchEvent(new Event('input',{bubbles:true})); f.dispatchEvent(new Event('change',{bubbles:true})); } render(); } }
let edT=0;
function onInput(e){ const t=e.target;
  const ek=t.closest&&t.closest('[data-ek]'); if(ek){ const k=S.mode+':'+ek.dataset.ek; S.edits[k]=ek.innerHTML; ek.classList.add('dc-edited'); if(ek.dataset.ek==='note') S.notes=ek.innerHTML; save(); info(); return; }
  const pk=t.closest&&t.closest('[data-pk]'); if(pk){ const v=parseFloat(pk.textContent.replace(/,/g,'')); if(isFinite(v)){ S.boq.unit[pk.dataset.pk]=v; save(); clearTimeout(edT); edT=setTimeout(()=>{ if(document.activeElement===pk){ pk.addEventListener('blur',()=>render(),{once:true}); } else render(); },500); } return; }
  if(t.dataset&&t.dataset.dcpj){ const f=$(t.dataset.dcpj); if(f){ f.value=t.value; f.dispatchEvent(new Event('input',{bubbles:true})); } } }
function setMode(m){ if(!TREE[m]) m='calc'; S.mode=m; save(); render(); }
/* ===== v2.9.8 จัดหน้าแบบต่อเนื่อง: วางเนื้อหาลงหน้ากระดาษทีละก้อนจนเต็ม =====
   - ตารางยาว → แยกแถวไปหน้าถัดไป พร้อมหัวตารางซ้ำ
   - กล่อง (div/ol/ul) ที่ยาวเกินหน้า → แยกลูกไปหน้าถัดไป · details → คลี่เป็นเนื้อหาปกติ
   - หัวข้อ (h2–h4) ที่ค้างท้ายหน้า → ยกไปหน้าถัดไปพร้อมเนื้อหา
   - วัดขนาดไม่ได้ (ซ่อนอยู่) → คงเป็นหน้าเดียวต่อเนื่อง (พิมพ์ก็ไหลต่อกัน) */
function paginate(paper,c){
  const src=paper&&paper.querySelector('.dc-sheet[data-flow]'); if(!src) return 0;
  const sb=src.querySelector(':scope>.dc-body'), head=src.querySelector(':scope>.dc-head'), foot=src.querySelector(':scope>.dc-foot'); // v2.9.11 :scope> — กันไปจับ .dc-foot ที่ซ้อนในเนื้อหา (แบบขยายจุดต่อ)
  const relabel=()=>{ const all=[...paper.children].filter(x=>x.classList.contains('dc-sheet')), N=all.length; all.forEach((x,i)=>{ x.dataset.pg=i+1; const f=x.querySelector(':scope>.dc-foot'); if(f&&c) f.innerHTML=titleFoot(c,i+1,N); }); return N; };
  if(!src.offsetHeight||!sb.offsetHeight){ src.removeAttribute('data-flow'); src.classList.add('dc-flow1'); relabel(); return 1; }
  const [,H]=paperDim('calc');
  const mk=()=>{ const x=src.cloneNode(false); x.removeAttribute('data-flow'); x.classList.remove('dc-flow'); x.classList.add('dc-fpage'); x.style.height=H+'mm'; x.style.minHeight=H+'mm';
    x.innerHTML=(head?head.outerHTML:'')+'<div class="dc-body dc-fbody"></div>'+(foot?'<div class="dc-foot"></div>':''); paper.insertBefore(x,src); return x; };
  let cur=mk(), cb=cur.querySelector('.dc-fbody'); const pages=[cur];
  const over=()=>cb.scrollHeight>cb.clientHeight+1;
  const isH=e=>e&&e.nodeType===1&&/^H[2-5]$/.test(e.tagName);
  const q=[...sb.childNodes].filter(n=>n.nodeType===1||n.textContent.trim()).map(n=>{ if(n.nodeType===1) return n; const p=document.createElement('p'); p.textContent=n.textContent; return p; });
  const splitRows=t=>{ const tb=t.tBodies&&t.tBodies[0]; if(!tb||tb.rows.length<2) return null; const r=t.cloneNode(false); if(t.tHead) r.appendChild(t.tHead.cloneNode(true)); const nb=document.createElement('tbody'); r.appendChild(nb);
    while(over()&&tb.rows.length>1) nb.insertBefore(tb.rows[tb.rows.length-1],nb.firstChild);
    if(over()||!nb.rows.length){ while(nb.rows.length) tb.appendChild(nb.rows[0]); return null; } r.classList.add('dc-tcont'); return r; };
  const splitKids=b=>{ if(b.children.length<2) return null; const r=b.cloneNode(false); r.removeAttribute('id');
    while(over()&&b.children.length>1) r.insertBefore(b.lastElementChild,r.firstChild);
    if(over()||!r.children.length){ while(r.firstChild) b.appendChild(r.firstChild); return null; } return r; };
  const canSplit=b=>b.nodeType===1&&!b.matches('.dc-fig,.dc-fig2,.dc-dg,svg,img,figure,.dc-verdict');
  let guard=0;
  while(q.length&&guard++<5000){ const b=q.shift(); cb.appendChild(b); if(!over()) continue;
    const alone=[...cb.childNodes].every(x=>x===b||isH(x));
    if(b.tagName==='DETAILS'){ const d=document.createElement('div'); d.className='dc-more dc-open'; [...b.childNodes].forEach(k=>{ if(k.tagName==='SUMMARY'){ const p=document.createElement('p'); p.className='dc-sumt'; p.innerHTML='<b>'+k.innerHTML+'</b>'; d.appendChild(p); } else d.appendChild(k); }); cb.removeChild(b); q.unshift(d); continue; }
    const only=[...b.childNodes].filter(n=>n.nodeType===1||n.textContent.trim());
    if(canSplit(b)&&b.tagName!=='TABLE'&&only.length===1&&only[0].nodeType===1&&canSplit(only[0])&&(only[0].tagName==='TABLE'||only[0].children.length>1)){ cb.removeChild(b); q.unshift(only[0]); continue; } // v2.9.8 กล่องห่อชั้นเดียว → แตกเนื้อในแทน (ไม่เหลือหน้าครึ่งว่าง)
    let rest=null; if(canSplit(b)) rest=b.tagName==='TABLE'?splitRows(b):splitKids(b);
    if(rest){ q.unshift(rest); }
    else if(alone){ if(canSplit(b)&&b.tagName!=='TABLE'&&b.children.length>1){ cb.removeChild(b); q.unshift(...b.children); continue; }
      cur.style.height='auto'; cur.classList.add('dc-tall'); }   // ก้อนเดียวใหญ่เกินหน้า (รูป) — ปล่อยให้หน้ายืด
    else { cb.removeChild(b); q.unshift(b); }
    // หัวข้อห้ามค้างท้ายหน้า
    if(!alone||rest){ const carry=[]; while(cb.children.length>1&&isH(cb.lastElementChild)) carry.unshift(cb.removeChild(cb.lastElementChild)); if(carry.length) q.unshift(...carry); }
    cur=mk(); cb=cur.querySelector('.dc-fbody'); pages.push(cur); }
  if(!cb.childNodes.length){ cur.remove(); pages.pop(); }
  /* v2.9.11 ตรวจซ้ำทุกหน้า: ถ้ายังล้น (เช่น เนื้อหายาวทีละเบอร์) → ย้ายท้ายหน้าไปต้นหน้าถัดไป (หัวข้อไม่ค้างท้ายหน้า) */
  for(let i=0;i<pages.length&&i<400;i++){ const pg=pages[i]; if(pg.classList.contains('dc-tall')) continue; const b=pg.querySelector('.dc-fbody'), ov=()=>b.scrollHeight>b.clientHeight+1, mv=[];
    while(ov()&&b.children.length>1) mv.unshift(b.removeChild(b.lastElementChild));
    if(mv.length) while(b.children.length>1&&isH(b.lastElementChild)) mv.unshift(b.removeChild(b.lastElementChild));
    if(!mv.length) continue; let nx=pages[i+1]; if(!nx){ nx=mk(); pages.push(nx); } const nb=nx.querySelector('.dc-fbody'); for(let k=mv.length-1;k>=0;k--) nb.insertBefore(mv[k],nb.firstChild); }
  src.remove(); relabel();
  return pages.length; }
let last={html:'',c:null};
function render(){
  build(); const p=$('dcPop'), c=ctx(); last.c=c;
  p.querySelectorAll('[data-dcm]').forEach(b=>{ const on=b.dataset.dcm===S.mode; b.classList.toggle('active',on); b.setAttribute('aria-selected',on); });
  p.querySelector('[data-dca="csv"]').hidden=S.mode!=='boq'; p.querySelector('[data-dca="dxf"]').hidden=S.mode!=='dwg';
  $('dcTree').innerHTML=treeHtml(c); $('dcOpts').innerHTML=optsHtml(c)+(c?conOpts(c):'');
  p.querySelectorAll('[data-dcpj]').forEach(i=>{ if(document.activeElement!==i) i.value=(($(i.dataset.dcpj)||{}).value)||''; });
  const z=p.querySelector('[data-dco="zoom"]'); if(z) z.value=S.zoom;
  if(S.mode!=='dwg') stdReset();
  let html=''; try{ html=S.mode==='dwg'?dwgHtml(c):(S.mode==='boq'?boqHtml(c):calcHtml(c)); }catch(err){ console.error(err); html=`<div class="dc-sheet"><p class="dc-ng">สร้างเอกสารไม่สำเร็จ: ${esc(err.message)}</p></div>`; }
  const v=$('dcView'); v.innerHTML=`<div class="dc-paper" id="dcPaper">${html}</div>`; last.html=html;
  v.querySelectorAll('[data-ek]').forEach(el=>{ el.setAttribute('contenteditable','true'); const k=S.mode+':'+el.dataset.ek; if(S.edits[k]!=null){ el.innerHTML=S.edits[k]; el.classList.add('dc-edited'); } });
  try{ paginate($('dcPaper'),c); }catch(err){ console.error(err); }
  if(!fontsOk&&document.fonts&&document.fonts.ready){ fontsOk=1; document.fonts.ready.then(()=>{ const p2=$('dcPop'); if(p2&&p2.classList.contains('open')&&S.mode==='calc'&&S.flow!=='page') render(); }).catch(()=>{}); }
  zoom(); info(); return c; }
let fontsOk=0;
function info(){ const c=last.c||{}; const n=Object.keys(S.edits).filter(x=>x.indexOf(S.mode+':')===0).length, pg=$('dcView')?$('dcView').querySelectorAll('.dc-sheet').length:0;
  const src={support:'Support',anchor:'Anchor',both:'Support + Anchor'}[c.src]||'-';
  if($('dcInfo')) $('dcInfo').textContent=`ข้อมูล: ${src} · ${pg} แผ่น · กระดาษ ${S[S.mode].paper}${S.mode==='calc'?(S.lvl==='full'?' · ละเอียด':' · สรุป'):''}${n?` · แก้เอง ${n} ส่วน`:''}`; }
function zoom(){ const pa=$('dcPaper'), v=$('dcView'); if(!pa||!v) return; let z=S.zoom==='fit'?0:+S.zoom;
  if(!z){ const sh=pa.querySelector('.dc-sheet'); const w=sh?sh.offsetWidth:800; z=w?Math.min(1,(v.clientWidth-24)/w):1; if(!isFinite(z)||z<=0) z=1; }
  pa.style.zoom=z; }
function open(mode){ build(); if(mode&&TREE[mode]) S.mode=mode; if(mode==='sum'){ S.mode='calc'; S.lvl='sum'; } if(mode==='calc') S.lvl=S.lvl||'full';
  $('dcPop').classList.add('open'); document.body.classList.add('dc-lock'); save(); return render(); }
function close(){ const p=$('dcPop'); if(!p) return; p.classList.remove('open'); document.body.classList.remove('dc-lock'); }
/* ---------- พิมพ์ / บันทึก ---------- */
function pageCss(){ const [w,h]=paperDim(S.mode); return `@page{size:${w}mm ${h}mm;margin:0}`; }
function docHtml(){ const pa=$('dcPaper'); const css=[...document.querySelectorAll('style')].map(s=>s.textContent).filter(t=>/\.dc-sheet/.test(t)).join('\n');
  const body=pa?pa.innerHTML.replace(/ contenteditable="true"/g,''):''; const pj=projData();
  return `<!DOCTYPE html><html lang="th"><head><meta charset="utf-8"><title>${esc((pj.name||'เอกสาร')+' — '+(MODES.find(m=>m[0]===S.mode)||[])[2])}</title><style>${css}\n${pageCss()}\nbody{margin:0;background:#888}.dc-paper{zoom:1!important;padding:10px 0}@media print{body{background:#fff}.dc-paper{padding:0}}</style></head><body><div class="dc-paper dc-standalone">${body}</div></body></html>`; }
function download(name,data,type){ try{ const b=new Blob([data],{type}); const a=document.createElement('a'); a.href=URL.createObjectURL(b); a.download=name; document.body.appendChild(a); a.click(); setTimeout(()=>{ URL.revokeObjectURL(a.href); a.remove(); },500); return true; }catch(e){ return false; } }
const fname=ext=>{ const pj=projData(); return ((pj.name||'Anchor-Support').replace(/[\\/:*?"<>|\s]+/g,'_').slice(0,40))+'_'+({calc:S.lvl==='full'?'รายการคำนวณ':'รายการคำนวณ-สรุป',dwg:'แบบก่อสร้าง',boq:'BOQ'}[S.mode])+'.'+ext; };
function saveFile(){ const h=docHtml(); download(fname('html'),h,'text/html;charset=utf-8'); return h; }
/* v2.13.1 ส่งออก DXF: รวบรวมทุกรูป (svg) ในชุดแบบก่อสร้าง พร้อมชื่อรูป สเกล และชื่อแผ่น → DxfExport.build */
function dxfViews(){ const v=$('dcView'); if(!v) return []; const out=[], seen=new Set();
  v.querySelectorAll('.dw-view').forEach(el=>{ const svg=el.querySelector(':scope>.dw-fig svg'); if(!svg) return; const sig=svg.outerHTML; if(seen.has(sig)||el.dataset.dxf==='skip') return; seen.add(sig);   /* รูปซ้ำ/รูปบอกตำแหน่ง (ซ้ำกับรูปด้าน S-02) ไม่ส่งออก */ const vt=el.querySelector(':scope>.dw-vt'), b=vt&&vt.querySelector('b'), sp=vt&&vt.querySelector('span');
    const m=/1\s*:\s*([\d.]+)/.exec(sp?sp.textContent:''), sh=el.closest('.dc-sheet'); out.push({svg,title:b?b.textContent.trim():'',scale:m?+m[1]:0,sheet:sh?(sh.dataset.title||('S-'+sh.dataset.pg)):''}); });
  return out; }
function saveDxf(){ if(S.mode!=='dwg') setMode('dwg'); if(!window.DxfExport) return ''; const vs=dxfViews(); if(!vs.length){ alert('ไม่มีรูปในชุดแบบก่อสร้างให้ส่งออก'); return ''; }
  const t=DxfExport.build(vs,{mode:S.dwg.dxf==='paper'?'paper':'model'}); download(fname('dxf'),DxfExport.toBytes(t),'application/dxf'); return t; }   // ไบต์ ANSI_874 (ไทย)
function saveCsv(){ const t=boqCsv(); download(fname('csv'),t,'text/csv;charset=utf-8'); return t; }
function print(){ const pa=$('dcPaper'); if(!pa) return; let st=$('dcPageCss'); if(!st){ st=document.createElement('style'); st.id='dcPageCss'; document.head.appendChild(st); } st.textContent=pageCss();
  document.body.classList.add('dc-printing'); const z=pa.style.zoom; pa.style.zoom=1;
  setTimeout(()=>{ try{ window.print(); }catch(e){} setTimeout(()=>{ document.body.classList.remove('dc-printing'); pa.style.zoom=z; st.textContent=''; },600); },60); }

window.DocCenter={open,close,render,setMode,ctx,parts:()=>ctx().parts,state:S,TREE,boqRows:()=>boqRows(ctx()),boqCsv,docHtml,saveFile,print,saveDxf,dxfViews,_elev:(s,o)=>elevSvg(ctx(),s,o||{}),plateSvg,autoScale,
  get isOpen(){ const p=$('dcPop'); return !!(p&&p.classList.contains('open')); }};
})();
