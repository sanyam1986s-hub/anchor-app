/* =============================================================
   v2.12.0 🤖 Bobo AI ในโปรแกรม — Bobo ตัวเดียวกับใน LINE (worker bobo-line-bot /api/anchor/<tok>)
   - เชื่อมต่อ: LINE พิมพ์ "/anchor" → ลิงก์ ...#bobo=<tok> (เก็บใน localStorage แล้วลบออกจาก URL) หรือวางลิงก์/รหัสในแผงตั้งค่า
   - แชท: แนบ PDF / รูป + พิมพ์คำสั่ง → Bobo สั่งงานโปรแกรมผ่าน tool app_* (รันในเบราว์เซอร์นี้) + เครื่องคำนวณของ Bobo (รันบนเซิร์ฟเวอร์)
   - ประวัติแชทอยู่ในหน่วยความจำของหน้านี้ (ปิดหน้า = เริ่มใหม่) ; ไม่ส่งข้อมูลไปที่อื่นนอกจาก worker ของ Bobo
   แยกส่วน: TOOLS (นิยาม + ตัวทำงาน, ไม่ยุ่ง UI แชท) | api() (เครือข่าย) | UI แผงแชท
   API: window.BoboChat{open,close,toggle,send,connect,disconnect,reset,tools,runTool,state,API}
   ============================================================= */
(function(){
'use strict';
const API_DEF='https://bobo-line-bot.sanyam1986s.workers.dev';
const LS_TOK='boboTok', LS_API='boboApi';
const $=id=>document.getElementById(id);
const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const cssEsc=v=>(window.CSS&&window.CSS.escape)?window.CSS.escape(String(v)):String(v).replace(/["\\\[\]]/g,'\\$&');
const r3=x=>(typeof x==='number'&&isFinite(x))?+x.toFixed(3):x;
const S={tok:'',msgs:[],busy:false,files:[],info:null,err:'',abort:null,rounds:0};
const apiBase=()=>{ try{ return localStorage.getItem(LS_API)||API_DEF; }catch(e){ return API_DEF; } };

/* ---------------- สถานะโปรแกรม (อ่านอย่างเดียว) ---------------- */
function curTab(){ const s=$('supportApp'), h=$('helpApp'); if(h&&h.style.display!=='none') return 'help'; return (s&&s.style.display!=='none')?'support':'anchor'; }
function supportState(){
  const U=window.SupportUI, st=U&&U._st; if(!st) return null;
  const T=window.SupportEngine&&SupportEngine.TEMPLATES[st.tpl];
  const E=window.SupportEditor&&st.last?SupportEditor.state():null;
  const rows=E?E.rows:[], max=rows.reduce((a,b)=>Math.max(a,+b.v||0),0);
  const F=window.SupportFound?SupportFound.get():null;
  return {template:st.tpl,name:T?T.name:'',mode:st.mode,calculated:!!st.last,maxRatio:r3(max),ok:E?E.ok:null,checks:rows.length,
    failing:(E?E.bad:[]).slice(0,8).map(x=>({item:x.t,code:x.c,ratio:r3(x.v)})),
    foundation:F?{on:!!F.on,type:F.type,column:F.col&&F.col.b?`${F.col.b}×${F.col.h}`:'',soil:F.soil,qa_t_m2:F.qa}:null};
}
function anchorState(){
  const C=window.AppConsole&&AppConsole.state, A=C&&C.last; if(!A||!A.list||!A.list.length) return {calculated:false};
  const g=A.list[A.governIdx], r=g.res||{}, I=r.inputs||{};
  return {calculated:true,allOk:!!A.allOk,loadCases:A.list.length,passed:A.list.filter(x=>x.ok).length,governing:{lc:g.lc&&g.lc.name,dcr:r3(g.dcr),Nua_kg:r3(I.Nua),Vua_kg:r3(I.Vua),phiNn_kg:r3(r.phiNn),phiVn_kg:r3(r.phiVn),ratioN:r3(r.ratioN),ratioV:r3(r.ratioV),ratioNV:r3(r.ratioSum)}};
}
function appState(){ return {tab:curTab(),version:(document.title.match(/v[\d.]+/)||[''])[0],support:supportState(),anchor:anchorState()}; }
function brief(){ const s=appState(), sp=s.support; return `แท็บ ${s.tab} · ${s.version}`+(sp?` · Support ${sp.template} ratio สูงสุด ${sp.maxRatio}${sp.ok===false?' (ไม่ผ่าน)':''}`:'')+(s.anchor.calculated?` · Anchor DCR ${s.anchor.governing.dcr}`:''); }

/* ---------------- ตัวช่วยสั่งงาน ---------------- */
function showTab(t){ if(typeof window.showAppTab==='function') window.showAppTab(t); }
function runCalc(){ const tab=curTab();
  if(tab==='support'&&window.SupportUI) SupportUI.compute(); else if(tab==='anchor'&&typeof window.update==='function') window.update();
  if(window.AppConsole&&AppConsole.refresh) try{ AppConsole.refresh(); }catch(e){} }
function labelOf(el){
  const f=el.closest('.field,td,tr,label'); let t='';
  if(el.id){ const l=document.querySelector(`label[for="${cssEsc(el.id)}"]`); if(l) t=l.textContent; }
  if(!t&&f){ const l=f.querySelector('label'); t=l?l.textContent:(f.tagName==='TD'&&f.parentElement?f.parentElement.firstElementChild.textContent:''); }
  return (t||el.title||el.placeholder||el.getAttribute('aria-label')||'').replace(/\s+/g,' ').trim().slice(0,80);
}
const rootOf=t=>$(t==='support'?'supportApp':'anchorApp');
const editable=el=>el&&el.closest('#anchorApp,#supportApp')&&!el.closest('#smPop,#smLib,.ae-full')&&el.type!=='file'&&el.type!=='password'&&!el.disabled;

/* ---------------- tool ของโปรแกรม (Claude เรียกผ่าน Bobo) ---------------- */
const obj=(p,req)=>({type:'object',properties:p||{},...(req?{required:req}:{})});
const TOOLS=[
  {name:'app_get_state',description:'อ่านสถานะโปรแกรมตอนนี้: แท็บที่เปิด, รูปแบบ Support (template), ratio สูงสุด + รายการที่ไม่ผ่าน, เสา/ฐานราก, ผล Anchor (DCR, φNn, φVn) — เรียกก่อนแก้ค่าทุกครั้ง',input_schema:obj(),
   run:()=>appState()},
  {name:'app_list_templates',description:'รายการรูปแบบ Support ทั้งหมดในโปรแกรม (key เช่น T1…, ชื่อ, กลุ่ม gen/fire/steam, การยึด wall/floor/ceil)',input_schema:obj(),
   run:()=>{ const T=(window.SupportEngine&&SupportEngine.TEMPLATES)||{}; return Object.keys(T).map(k=>({key:k,name:T[k].name,group:T[k].grp,mount:T[k].mount})); }},
  {name:'app_show_tab',description:'เปิดแท็บของโปรแกรม: support = Support เหล็ก + จุดต่อ (AISC 360-22), anchor = Anchor to Concrete (ACI 318-25 บทที่ 17), help = คู่มือ',input_schema:obj({tab:{type:'string',enum:['support','anchor','help']}},['tab']),
   run:i=>{ showTab(i.tab); return {tab:curTab()}; }},
  {name:'app_set_template',description:'เลือกรูปแบบ Support (key จาก app_list_templates) แล้วคำนวณใหม่ — ค่าเดิมของแบบอื่นยังเก็บไว้',input_schema:obj({key:{type:'string'}},['key']),
   run:i=>{ const T=window.SupportEngine&&SupportEngine.TEMPLATES; if(!T||!T[i.key]) throw new Error('ไม่มีรูปแบบ '+i.key); showTab('support'); SupportUI.setTpl(i.key); runCalc(); return supportState(); }},
  {name:'app_list_inputs',description:'รายการช่องป้อนค่าในแท็บ (id, ป้ายชื่อ, ค่า, ตัวเลือก) เพื่อใช้กับ app_set_inputs ; filter = คำค้นในป้าย/ id',input_schema:obj({tab:{type:'string',enum:['support','anchor']},filter:{type:'string'},limit:{type:'integer'}},['tab']),
   run:i=>{ const R=rootOf(i.tab); if(!R) return []; const q=(i.filter||'').toLowerCase(), out=[];
     R.querySelectorAll('input[id],select[id],textarea[id]').forEach(el=>{ if(!editable(el)||el.type==='hidden') return; const lab=labelOf(el);
       if(q&&!(lab.toLowerCase().includes(q)||el.id.toLowerCase().includes(q))) return;
       const o={id:el.id,label:lab,value:el.type==='checkbox'?el.checked:el.value};
       if(el.tagName==='SELECT') o.options=[...el.options].slice(0,40).map(x=>x.value+(x.text&&x.text!==x.value?' = '+x.text.trim().slice(0,40):''));
       out.push(o); });
     return out.slice(0,Math.min(200,i.limit||120)); }},
  {name:'app_set_inputs',description:'ตั้งค่าช่องป้อนค่าตาม id (จาก app_list_inputs) เช่น {"fc":"280","hef":"12"} — select ใช้ value ของตัวเลือก, checkbox ใช้ true/false ; ตั้งเสร็จคำนวณใหม่ให้อัตโนมัติ',input_schema:obj({values:{type:'object',additionalProperties:{type:['string','number','boolean']}}},['values']),
   run:i=>{ const done=[], miss=[]; Object.entries(i.values||{}).forEach(([id,v])=>{ const el=$(id); if(!editable(el)){ miss.push(id); return; }
       if(el.type==='checkbox') el.checked=v===true||v==='true'; else if(el.tagName==='SELECT'){ const s=String(v); const o=[...el.options].find(x=>x.value===s)||[...el.options].find(x=>x.text.trim()===s); if(!o){ miss.push(id+' (ไม่มีตัวเลือก '+s+')'); return; } el.value=o.value; } else el.value=String(v);
       el.dispatchEvent(new Event('input',{bubbles:true})); el.dispatchEvent(new Event('change',{bubbles:true})); done.push(id); });
     runCalc(); return {set:done,notFound:miss,state:appState()}; }},
  {name:'app_set_loads',description:'ป้อนแรงที่จุดรับแรงของ Support (หน้า Support) หน่วย kg: D น้ำหนักคงที่, L น้ำหนักจร, H แรงราบ (+ขวา) ; point = รหัสจุด เช่น P, P2 (ดูจาก app_get_loads)',input_schema:obj({rows:{type:'array',items:obj({point:{type:'string'},D:{type:'number'},L:{type:'number'},H:{type:'number'}},['point'])}},['rows']),
   run:i=>{ showTab('support'); const miss=[]; (i.rows||[]).forEach(r=>['D','L','H'].forEach(c=>{ if(r[c]==null) return; const el=document.querySelector(`#supportApp .sp-ld[data-k="${cssEsc(String(r.point))}"][data-c="${c}"]`); if(!el){ miss.push(r.point+'.'+c); return; } el.value=+r[c]; el.dispatchEvent(new Event('input',{bubbles:true})); el.dispatchEvent(new Event('change',{bubbles:true})); }));
     runCalc(); return {notFound:miss,loads:getLoads(),state:supportState()}; }},
  {name:'app_get_loads',description:'อ่านแรงที่จุดรับแรงของ Support ปัจจุบัน (จุด, ชนิดน้ำหนัก, D/L/H kg)',input_schema:obj(),run:()=>getLoads()},
  {name:'app_run',description:'สั่งคำนวณ/ตรวจสอบแท็บที่เปิดอยู่ใหม่ แล้วคืนสถานะ',input_schema:obj(),run:()=>{ runCalc(); return appState(); }},
  {name:'app_get_results',description:'ผลตรวจละเอียด: support = ทุกรายการ (ชิ้นส่วน, เกณฑ์, ratio) ; anchor = ทุก Load Case (DCR, ผ่าน/ไม่ผ่าน, โหมดวิบัติ)',input_schema:obj({tab:{type:'string',enum:['support','anchor']},limit:{type:'integer'}}),
   run:i=>{ const t=i.tab||curTab(), n=Math.min(150,i.limit||80);
     if(t==='support'){ const E=window.SupportEditor&&SupportUI._st.last?SupportEditor.state():null; return E?{ok:E.ok,rows:E.rows.slice(0,n).map(x=>({group:x.k,item:x.t,code:x.c,ratio:r3(x.v)}))}:{calculated:false}; }
     const A=window.AppConsole&&AppConsole.state.last; if(!A) return {calculated:false};
     return {allOk:A.allOk,cases:A.list.slice(0,n).map(x=>({lc:x.lc&&x.lc.name,dcr:r3(x.dcr),ok:x.ok,ratioN:r3(x.res&&x.res.ratioN),ratioV:r3(x.res&&x.res.ratioV),tension:(x.res&&x.res.tensionModes||[]).filter(m=>!m.na).map(m=>m.label+' '+Math.round(m.val)).join(' | '),shear:(x.res&&x.res.shearModes||[]).filter(m=>!m.na).map(m=>m.label+' '+Math.round(m.val)).join(' | ')}))}; }},
  {name:'app_foundation',description:'เสา คสล. + ฐานรากของ Support ปัจจุบัน: action=design ออกแบบอัตโนมัติแล้วบันทึกกลับ Model (type spread=ฐานแผ่ / pile=ฐานเข็ม, soil = rock|hard|stiff|medium|soft, qa = t/m² ถ้ารู้ค่าจากผลเจาะสำรวจ, H = ความสูงเสา cm) ; action=off ยกเลิก ; action=open เปิดหน้าต่าง Wizard ให้ผู้ใช้ดู',
   input_schema:obj({action:{type:'string',enum:['design','off','open']},type:{type:'string',enum:['spread','pile']},soil:{type:'string'},qa:{type:'number'},H:{type:'number'}},['action']),
   run:i=>{ const SF=window.SupportFound; if(!SF) throw new Error('ไม่มีโมดูลฐานราก'); showTab('support'); if(!SupportUI._st.last) runCalc();
     if(i.action==='off'){ SF.off(); return supportState(); }
     if(i.action==='open'){ SF.open(1); return {opened:true}; }
     const F=SF.get(); F.on=true; if(i.type) F.type=i.type; if(i.soil) F.soil=i.soil; if(i.qa>0) F.qa=+i.qa; if(i.H>0) F.H=+i.H;
     Object.assign(F.col,{b:0,h:0,nb:0,db:0,s:0}); Object.assign(F.ft,{B:0}); if(F.pile) Object.assign(F.pile,{n:0}); SF.set(F);
     SF.open(1); SF.apply(); if(window.AppConsole&&AppConsole.refresh) try{ AppConsole.refresh(); }catch(e){}
     const L=SupportUI._st.last, rows=L&&L.fnd?SF.rows(L.fnd).map(x=>({item:String(x[0]).replace(/<[^>]+>/g,''),code:String(x[2]).replace(/<[^>]+>/g,''),ratio:r3(x[3])})):[];
     return {foundation:supportState().foundation,checks:rows,state:supportState()}; }},
  {name:'app_get_boq',description:'ตารางถอดปริมาณวัสดุ + ราคา (BOQ) ของ Support ปัจจุบัน จากศูนย์เอกสาร',input_schema:obj(),
   run:()=>{ const D=window.DocCenter; if(!D) throw new Error('ไม่มีศูนย์เอกสาร'); const rows=D.boqRows(); let tot=0;
     const out=rows.map(r=>{ const amt=(+r.qty||0)*(+r.price||0); tot+=amt; return {group:r.g,mark:r.mark,desc:String(r.desc).replace(/<[^>]+>/g,''),qty:r3(+r.qty),unit:r.unit,price:r.price,amount:Math.round(amt*100)/100}; });
     return {rows:out.slice(0,120),total_baht:Math.round(tot*100)/100}; }},
  {name:'app_open',description:'เปิดหน้าต่างให้ผู้ใช้ดู: docs = ศูนย์เอกสาร (รายการคำนวณ/แบบ/BOQ), help = คู่มือ, support_editor = หน้าแก้ไข Support เต็มจอ, foundation = Wizard เสา+ฐานราก',input_schema:obj({what:{type:'string',enum:['docs','help','support_editor','foundation']}},['what']),
   run:i=>{ if(i.what==='help') showTab('help'); else if(i.what==='docs'&&window.DocCenter) DocCenter.open(); else if(i.what==='support_editor'&&window.SupportEditor){ showTab('support'); SupportEditor.open(); } else if(i.what==='foundation'&&window.SupportFound){ showTab('support'); SupportFound.open(1); } else throw new Error('เปิดไม่ได้: '+i.what); close(); return {opened:i.what}; }},
];
function getLoads(){ return [...document.querySelectorAll('#spLoads tr')].map(tr=>{ const g=c=>{ const e=tr.querySelector(`.sp-ld[data-c="${c}"]`); return e?+e.value:null; }, s=tr.querySelector('select.sp-ldt'), k=(tr.querySelector('.sp-ld')||{}).dataset;
  return k&&k.k?{point:k.k,label:(tr.firstElementChild||{}).textContent,kind:s?s.value:'',D:g('D'),L:g('L'),H:g('H')}:null; }).filter(Boolean); }
const toolDefs=()=>TOOLS.map(({name,description,input_schema})=>({name,description,input_schema}));
async function runTool(name,input){ const t=TOOLS.find(x=>x.name===name); if(!t) return {text:'ไม่รู้จัก tool '+name,err:true};
  try{ const r=await t.run(input||{}); const s=JSON.stringify(r==null?{ok:true}:r); return {text:s.length>40000?s.slice(0,40000)+'…':s,err:false}; }
  catch(e){ return {text:'Error: '+(e&&e.message||e),err:true}; } }

/* ---------------- เครือข่าย ---------------- */
async function api(method,body){
  if(!S.tok) throw new Error('ยังไม่ได้เชื่อม Bobo — พิมพ์ /anchor ใน LINE แล้วแตะลิงก์ หรือวางลิงก์ใน ⚙️');
  S.abort=new AbortController();
  let r; try{ r=await fetch(`${apiBase()}/api/anchor/${S.tok}`,{method,headers:body?{'content-type':'application/json'}:{},body:body?JSON.stringify(body):undefined,signal:S.abort.signal}); }
  catch(e){ if(e&&e.name==='AbortError') throw e; S.err='เชื่อมต่อ Bobo ไม่ได้ — ตรวจอินเทอร์เน็ต แล้วลองใหม่'; paintHead(); throw new Error(S.err); }
  let j=null; try{ j=await r.json(); }catch(e){}
  if(r.status===401){ S.tok=''; S.info=null; try{ localStorage.removeItem(LS_TOK); }catch(e){} } // รหัสหมดอายุ/ผิด → ล้าง ให้ขอใหม่
  if(!r.ok||!j||!j.ok){ S.err=(j&&j.error)||`เชื่อมต่อ Bobo ไม่ได้ (HTTP ${r.status})`; paintHead(); throw new Error(S.err); }
  S.err=''; return j;
}
function parseTok(s){ const m=String(s||'').match(/(?:#bobo=|\/app\/|\/api\/anchor\/|^)([a-f0-9]{24})(?:\b|$)/i); return m?m[1].toLowerCase():''; }
async function connect(s){ const t=parseTok(s); if(!t) throw new Error('ลิงก์/รหัสไม่ถูกต้อง — ใช้ลิงก์จากคำสั่ง /anchor ใน LINE'); S.tok=t; S.err=''; S.info=null; try{ localStorage.setItem(LS_TOK,t); }catch(e){} S.info=await api('GET'); paintHead(); return S.info; }
function disconnect(){ S.tok=''; S.info=null; S.err=''; try{ localStorage.removeItem(LS_TOK); }catch(e){} paintHead(); }

/* ---------------- ไฟล์แนบ ---------------- */
const MAX_FILE=15*1024*1024;
function readB64(f){ return new Promise((ok,no)=>{ const r=new FileReader(); r.onload=()=>ok(String(r.result).split(',')[1]||''); r.onerror=()=>no(r.error); r.readAsDataURL(f); }); }
async function shrinkImage(f){ // รูปใหญ่ → ย่อด้านยาว ≤ 2000 px JPEG (API รับรูป ≤ 5 MB)
  if(f.size<=3.5*1024*1024) return {data:await readB64(f),mt:f.type};
  const url=URL.createObjectURL(f); try{ const img=await new Promise((ok,no)=>{ const i=new Image(); i.onload=()=>ok(i); i.onerror=no; i.src=url; });
    const k=Math.min(1,2000/Math.max(img.width,img.height)), c=document.createElement('canvas'); c.width=Math.round(img.width*k); c.height=Math.round(img.height*k); c.getContext('2d').drawImage(img,0,0,c.width,c.height);
    return {data:c.toDataURL('image/jpeg',0.85).split(',')[1],mt:'image/jpeg'}; } finally{ URL.revokeObjectURL(url); } }
async function addFiles(list){
  for(const f of [...list]){ const pdf=f.type==='application/pdf'||/\.pdf$/i.test(f.name), img=/^image\/(png|jpeg|webp|gif)$/.test(f.type);
    if(!pdf&&!img){ note(`⚠️ ${esc(f.name)}: รองรับเฉพาะ PDF / PNG / JPG / WEBP / GIF`); continue; }
    if(pdf&&f.size>MAX_FILE){ note(`⚠️ ${esc(f.name)} ใหญ่เกิน 15 MB — แยกหน้าแล้วแนบใหม่`); continue; }
    const x=pdf?{data:await readB64(f),mt:'application/pdf'}:await shrinkImage(f);
    S.files.push({name:f.name,mt:x.mt,data:x.data,size:Math.round(x.data.length*0.75)}); }
  paintFiles(); }

/* ---------------- วนแชท ---------------- */
async function send(text){
  text=String(text==null?(($('bbInput')||{}).value||''):text).trim();
  if(S.busy||(!text&&!S.files.length)) return;
  if(!S.tok){ open(); note('🔌 ยังไม่ได้เชื่อม Bobo — พิมพ์ <b>/anchor</b> ใน LINE แล้วแตะลิงก์ หรือกด ⚙️ วางลิงก์'); return; }
  const files=S.files.splice(0); paintFiles(); if($('bbInput')) $('bbInput').value='';
  bubble('me',esc(text||'(ไฟล์แนบ)')+(files.length?`<div class="bb-att">${files.map(f=>(f.mt==='application/pdf'?'📄 ':'🖼️ ')+esc(f.name)).join('<br>')}</div>`:''));
  const content=files.map(f=>f.mt==='application/pdf'?{type:'document',source:{type:'base64',media_type:'application/pdf',data:f.data},title:f.name}:{type:'image',source:{type:'base64',media_type:f.mt,data:f.data}});
  content.push({type:'text',text:`<สถานะโปรแกรมตอนส่ง>${brief()}</สถานะโปรแกรมตอนส่ง>\n${text||'อ่านไฟล์แนบแล้วสรุปค่าที่ใช้ออกแบบได้'}`});
  const base=S.msgs.length, prev=S.msgs[base-1];
  if(prev&&prev.role==='user') S.msgs[base-1]={role:'user',content:[...prev.content,...content]}; else S.msgs.push({role:'user',content}); // หลัง "ครบรอบ" ประวัติจบด้วยผล tool → รวมในข้อความเดียว
  setBusy(true); const wait=bubble('bot','<span class="bb-dots">Bobo กำลังคิด</span>');
  try{
    for(S.rounds=0;S.rounds<15;S.rounds++){
      const j=await api('POST',{messages:S.msgs,tools:toolDefs()});
      const app=j.appended||[]; S.msgs.push(...app);
      // แสดงข้อความทุกช่วงที่ Bobo พิมพ์ (รวมรอบที่ใช้เครื่องคำนวณฝั่งเซิร์ฟเวอร์) ; refusal / ครบรอบ ใช้ข้อความสรุปของ worker
      const said=app.filter(m=>m.role==='assistant').map(m=>(m.content||[]).filter(b=>b.type==='text').map(b=>b.text).join('\n').trim()).filter(Boolean);
      if(j.stop==='refusal'||j.stop==='turns'||!said.length){ if(j.text) bubble('bot',md(j.text)); } else said.forEach(t=>bubble('bot',md(t)));
      if(j.done){ if(j.cost) note(esc(j.cost)); break; }
      const res=[...(j.serverResults||[])];
      for(const p of j.pending||[]){ note(`⚙️ ${esc(label(p.name))}`); const r=await runTool(p.name,p.input); res.push({type:'tool_result',tool_use_id:p.id,content:r.text,is_error:r.err}); }
      S.msgs.push({role:'user',content:res});
    }
  }catch(e){
    if(e&&e.name==='AbortError') note('⏹️ หยุดแล้ว'); else bubble('bot','⚠️ '+esc(e&&e.message||e));
    if(S.msgs.length&&S.msgs[S.msgs.length-1].role==='user'){ S.msgs.length=Math.max(base,findSafeEnd()); if(prev&&prev.role==='user'&&S.msgs.length===base) S.msgs[base-1]=prev; } // คืนประวัติให้จบที่ assistant (ส่งใหม่ได้)
  }finally{ wait.remove(); setBusy(false); }
}
function findSafeEnd(){ for(let i=S.msgs.length-1;i>=0;i--){ const m=S.msgs[i]; if(m.role==='assistant'&&!m.content.some(b=>b.type==='tool_use')) return i+1; } return 0; }
function stop(){ if(S.abort) S.abort.abort(); }
function reset(){ stop(); S.msgs=[]; S.files=[]; const l=$('bbLog'); if(l) l.innerHTML=''; paintFiles(); hello(); }
const LABELS={app_get_state:'อ่านสถานะโปรแกรม',app_list_templates:'ดูรายการรูปแบบ Support',app_show_tab:'เปิดแท็บ',app_set_template:'เลือกรูปแบบ Support',app_list_inputs:'อ่านช่องป้อนค่า',app_set_inputs:'ตั้งค่าในโปรแกรม',app_set_loads:'ป้อนแรง',app_get_loads:'อ่านแรง',app_run:'คำนวณใหม่',app_get_results:'อ่านผลตรวจ',app_foundation:'ออกแบบเสา + ฐานราก',app_get_boq:'อ่าน BOQ',app_open:'เปิดหน้าต่าง'};
const label=n=>LABELS[n]||n;

/* ---------------- UI ---------------- */
function md(t){ let h=esc(t);
  h=h.replace(/```([\s\S]*?)```/g,(_,c)=>`<pre>${c.replace(/^\w*\n/,'')}</pre>`).replace(/`([^`\n]+)`/g,'<code>$1</code>').replace(/\*\*([^*\n]+)\*\*/g,'<b>$1</b>')
   .replace(/^#{1,4}\s*(.+)$/gm,'<b>$1</b>').replace(/^\s*[-•]\s+/gm,'• ').replace(/(https:\/\/[^\s<]+)/g,'<a href="$1" target="_blank" rel="noopener noreferrer">$1</a>');
  return h.replace(/\n/g,'<br>'); }
function bubble(who,html){ const l=$('bbLog'); if(!l) return document.createElement('div'); const d=document.createElement('div'); d.className='bb-msg bb-'+who; d.innerHTML=html; l.appendChild(d); l.scrollTop=l.scrollHeight; return d; }
function note(html){ return bubble('note',html); }
function hello(){ bubble('bot',`สวัสดีครับ 🤖 <b>Bobo AI</b> ตัวเดียวกับใน LINE พร้อมช่วยออกแบบในโปรแกรมนี้<br>• แนบ PDF / รูป (📎) + พิมพ์คำสั่ง เช่น <i>“อ่านแรงจากแบบที่แนบ แล้วตั้งค่า Support แบบ 4 ให้ผ่าน”</i><br>• Bobo ตั้งค่า คำนวณ อ่านผล ออกแบบฐานราก และรายงานพร้อมการแทนค่าให้ในแชทนี้`); }
function paintHead(){ const s=$('bbConn'); if(!s) return; s.className='bb-conn '+(S.info?'on':'off'); s.textContent=S.info?`● เชื่อมแล้ว · Bobo ${S.info.version}`:!S.tok?'● ยังไม่เชื่อม':S.err?'● เชื่อมไม่ได้':'● กำลังเชื่อม…'; s.title=S.err||''; }
function paintFiles(){ const b=$('bbFiles'); if(!b) return; b.innerHTML=S.files.map((f,i)=>`<span class="bb-chip">${f.mt==='application/pdf'?'📄':'🖼️'} ${esc(f.name)} <small>${(f.size/1048576).toFixed(1)} MB</small><button type="button" data-bbrm="${i}" aria-label="เอาไฟล์ออก">✕</button></span>`).join(''); b.hidden=!S.files.length; }
function setBusy(b){ S.busy=b; const p=$('bbPanel'); if(p) p.classList.toggle('busy',b); const s=$('bbSend'); if(s){ s.textContent=b?'⏹':'➤'; s.title=b?'หยุด':'ส่ง (Enter)'; } }
const STYLE=`.bb-fab{position:fixed;right:16px;bottom:calc(16px + env(safe-area-inset-bottom));z-index:100010;border:0;border-radius:999px;padding:11px 16px;font:600 14px/1 inherit;color:#fff;background:linear-gradient(135deg,#0b4d3b,#1b8a5a);box-shadow:0 6px 18px rgba(11,77,59,.35);cursor:pointer}
#bbFab:hover,#bbFab:active,#bbFab:focus{position:fixed!important;z-index:100010!important;filter:brightness(1.08);transform:none!important;color:#fff!important;background:linear-gradient(135deg,#0b4d3b,#1b8a5a)!important;border-color:transparent!important;font-weight:600!important;box-shadow:0 6px 18px rgba(11,77,59,.35)!important}#bbPanel button:hover,#bbPanel button:active{transform:none!important}
.bb-panel{position:fixed;right:16px;bottom:calc(68px + env(safe-area-inset-bottom));z-index:100020;width:min(440px,calc(100vw - 24px));height:min(640px,calc(100vh - 110px));display:none;flex-direction:column;background:#fff;border:1px solid #cfe3d8;border-radius:16px;box-shadow:0 14px 40px rgba(6,30,24,.28);overflow:hidden;color:#173;font-size:14px}
.bb-panel.open{display:flex}
.bb-hd{display:flex;align-items:center;gap:8px;padding:10px 12px;background:#0b4d3b;color:#eafff3}.bb-hd b{flex:1}.bb-hd button{background:transparent;border:0;color:#eafff3;font-size:16px;cursor:pointer;padding:2px 6px}
.bb-conn{font-size:11px;padding:2px 8px;border-radius:99px;background:rgba(255,255,255,.12)}.bb-conn.on{color:#9ff0c3}.bb-conn.off{color:#ffd59a}
.bb-set{padding:10px 12px;background:#f3faf6;border-bottom:1px solid #dcefe4;font-size:13px}.bb-set input{width:100%;box-sizing:border-box;margin:6px 0;padding:7px;border:1px solid #bcd9c9;border-radius:8px}
.bb-log{flex:1;overflow:auto;padding:10px 12px;background:#f6fbf8;display:flex;flex-direction:column;gap:8px}
.bb-msg{max-width:88%;padding:8px 11px;border-radius:12px;line-height:1.5;word-wrap:break-word;overflow-wrap:anywhere}
.bb-bot{align-self:flex-start;background:#fff;border:1px solid #dcefe4}.bb-me{align-self:flex-end;background:#d8f5e3}.bb-note{align-self:center;max-width:96%;font-size:12px;color:#466;background:transparent;padding:0 4px}
.bb-msg pre{white-space:pre-wrap;background:#f1f5f3;padding:6px;border-radius:6px;font-size:12px}.bb-att{margin-top:4px;font-size:12px;color:#365}
.bb-files{display:flex;flex-wrap:wrap;gap:6px;padding:6px 10px 0}.bb-chip{background:#eef7f2;border:1px solid #cfe3d8;border-radius:99px;padding:3px 6px 3px 9px;font-size:12px}.bb-chip button{border:0;background:transparent;cursor:pointer}
.bb-in{display:flex;gap:6px;align-items:flex-end;padding:8px 10px;border-top:1px solid #dcefe4;background:#fff}.bb-in textarea{flex:1;resize:none;max-height:120px;min-height:38px;padding:8px;border:1px solid #bcd9c9;border-radius:10px;font:inherit}
.bb-in button{border:0;border-radius:10px;min-width:38px;height:38px;cursor:pointer;background:#eef7f2;font-size:16px}.bb-in #bbSend{background:#0b4d3b;color:#fff}
.bb-dots::after{content:' …';animation:bbd 1.2s infinite steps(3)}@keyframes bbd{0%{opacity:.3}50%{opacity:1}}
@media (max-width:760px){.bb-fab{bottom:calc(84px + env(safe-area-inset-bottom));right:12px}.bb-panel{right:6px;left:6px;width:auto;bottom:calc(76px + env(safe-area-inset-bottom));height:calc(100vh - 150px)}}
@media print{.bb-fab,.bb-panel{display:none!important}}`;
function build(){
  if($('bbFab')) return;
  const st=document.createElement('style'); st.id='bbCss'; st.textContent=STYLE; document.head.appendChild(st);
  const fab=document.createElement('button'); fab.type='button'; fab.id='bbFab'; fab.className='bb-fab'; fab.textContent='🤖 Bobo AI'; fab.setAttribute('data-tip','Bobo AI|แชทสั่งงานโปรแกรมด้วยภาษาไทย แนบ PDF/รูปได้ — Bobo ตัวเดียวกับใน LINE'); fab.onclick=toggle; document.body.appendChild(fab);
  const p=document.createElement('div'); p.id='bbPanel'; p.className='bb-panel'; p.setAttribute('role','dialog'); p.setAttribute('aria-label','Bobo AI');
  p.innerHTML=`<div class="bb-hd"><b>🤖 Bobo AI</b><span id="bbConn" class="bb-conn off">● ยังไม่เชื่อม</span><button type="button" data-bb="new" title="เริ่มแชทใหม่">🆕</button><button type="button" data-bb="set" title="ตั้งค่าการเชื่อมต่อ">⚙️</button><button type="button" data-bb="close" title="ปิด">✕</button></div>
   <div class="bb-set" id="bbSet" hidden>เชื่อม Bobo: พิมพ์ <b>/anchor</b> ใน LINE (ผู้ดูแล) แล้วแตะลิงก์ — หรือวางลิงก์/รหัสที่นี่<input id="bbTok" placeholder="https://…#bobo=xxxxxxxxxxxxxxxxxxxxxxxx" autocomplete="off"><button type="button" class="action-btn primary" data-bb="conn">🔌 เชื่อม</button> <button type="button" class="action-btn" data-bb="disc">ยกเลิกการเชื่อม</button></div>
   <div class="bb-log" id="bbLog" aria-live="polite"></div><div class="bb-files" id="bbFiles" hidden></div>
   <div class="bb-in"><input type="file" id="bbFile" accept="application/pdf,image/png,image/jpeg,image/webp,image/gif" multiple hidden><button type="button" data-bb="file" title="แนบ PDF / รูป">📎</button><textarea id="bbInput" rows="1" placeholder="พิมพ์คำสั่ง เช่น ออกแบบ Support แบบ 4 รับท่อ 6&quot; ยาว 6 m"></textarea><button type="button" id="bbSend" data-bb="send" title="ส่ง (Enter)">➤</button></div>`;
  document.body.appendChild(p);
  p.addEventListener('click',async e=>{ const rm=e.target.closest('[data-bbrm]'); if(rm){ S.files.splice(+rm.dataset.bbrm,1); paintFiles(); return; }
    const b=e.target.closest('[data-bb]'); if(!b) return; const k=b.dataset.bb;
    if(k==='close') close(); else if(k==='new') reset(); else if(k==='set') $('bbSet').hidden=!$('bbSet').hidden; else if(k==='file') $('bbFile').click();
    else if(k==='send'){ if(S.busy) stop(); else send(); }
    else if(k==='disc'){ disconnect(); note('🔌 ยกเลิกการเชื่อมแล้ว'); }
    else if(k==='conn'){ try{ const i=await connect($('bbTok').value); $('bbTok').value=''; $('bbSet').hidden=true; note(`✅ เชื่อม Bobo ${esc(i.version)} แล้ว`); }catch(err){ paintHead(); note('⚠️ '+esc(err.message)); } } });
  $('bbFile').addEventListener('change',e=>{ addFiles(e.target.files).catch(err=>note('⚠️ '+esc(err.message))); e.target.value=''; });
  const ta=$('bbInput'); ta.addEventListener('keydown',e=>{ if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){ e.preventDefault(); send(); } });
  ta.addEventListener('input',()=>{ ta.style.height='auto'; ta.style.height=Math.min(120,ta.scrollHeight)+'px'; });
  p.addEventListener('dragover',e=>{ e.preventDefault(); }); p.addEventListener('drop',e=>{ e.preventDefault(); if(e.dataTransfer&&e.dataTransfer.files.length) addFiles(e.dataTransfer.files); });
  ta.addEventListener('paste',e=>{ const fs=[...(e.clipboardData&&e.clipboardData.files||[])]; if(fs.length){ e.preventDefault(); addFiles(fs); } });
  hello(); paintHead();
}
function open(){ build(); $('bbPanel').classList.add('open'); setTimeout(()=>{ const t=$('bbInput'); if(t) t.focus(); },30); }
function close(){ const p=$('bbPanel'); if(p) p.classList.remove('open'); }
function toggle(){ const p=$('bbPanel'); if(p&&p.classList.contains('open')) close(); else open(); }

function init(){
  build();
  let t=''; try{ t=localStorage.getItem(LS_TOK)||''; }catch(e){}
  const h=((location.hash.match(/bobo=([a-f0-9]{24})/i)||[])[1]||'').toLowerCase();
  if(h){ t=h; try{ history.replaceState(null,'',location.pathname+location.search); }catch(e){} }
  if(t){ S.tok=t; paintHead(); connect(t).then(i=>{ if(h){ open(); note(`✅ เชื่อม Bobo ${esc(i.version)} แล้ว — พิมพ์คำสั่งได้เลย`); } }).catch(e=>{ S.info=null; paintHead(); if(h){ open(); note('⚠️ '+esc(e.message)); } }); }
}
if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',init); else setTimeout(init,0);
window.BoboChat={open,close,toggle,send,stop,reset,connect,disconnect,tools:TOOLS,runTool,toolDefs,state:S,appState,parseTok,API:API_DEF};
})();
