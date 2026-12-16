/* ===================================================================
   v2.13.1 DXF Export — แปลงรูปในชุดแบบก่อสร้าง (SVG) เป็นไฟล์ DXF (AutoCAD R12 / AC1009 ASCII)
   - ตรรกะล้วน: รับ element SVG → entity DXF (LINE · POLYLINE · CIRCLE · TEXT) ไม่ยุ่งกับ state ของโปรแกรม
   - mode 'model' (ค่าเริ่ม): หน่วย mm ขนาดจริง 1:1 (แบบจำลองเป็น cm × 10) → วัดระยะใน CAD ได้ตรง
     ตัวอักษรสูง = ความสูงบนกระดาษ × ตัวหารสเกล (เช่น 2.5 mm ที่ 1:10 → 25 mm)
   - mode 'paper': หน่วย mm บนกระดาษตามที่พิมพ์ (ตามสเกลของแต่ละรูป)
   - Layer ตามชนิดเส้น (ISO 128): S-PLATE/S-MEMBER หนา 0.50 · S-DIM/S-TEXT/S-CENTER บาง 0.25/0.18
   - v2.13.3: ความสูงตัวอักษรตามมาตรฐานที่ตั้งในแผง “มาตรฐานเขียนแบบ” (ISO 3098 h ≥ 2.5 mm บนกระดาษ) · layer ใหม่ของแบบขยายมาตรฐาน (เหล็กเส้น/เกลียว → S-ANCHOR · รูเจาะ → S-HIDDEN · กาว → S-CONC)
   - DWG: เบราว์เซอร์สร้าง DWG เองไม่ได้ (รูปแบบปิดของ Autodesk) → เปิด DXF ใน AutoCAD แล้ว SAVEAS เป็น DWG
   =================================================================== */
(function(){
'use strict';
/* ---------- Layer: [ชื่อ, สี ACI, Linetype, น้ำหนักเส้นที่แนะนำตอนพิมพ์ (mm)] ---------- */
const LAYERS=[
  ['S-PLATE',4,'CONTINUOUS',0.50],['S-MEMBER',5,'CONTINUOUS',0.50],['S-HIDDEN',8,'DASHED',0.25],
  ['S-ANCHOR',6,'CONTINUOUS',0.35],['S-NUT',2,'CONTINUOUS',0.25],['S-HOLE',3,'CONTINUOUS',0.25],
  ['S-CENTER',1,'CENTER',0.18],['S-CUT',7,'CONTINUOUS',0.50],['S-WELD',6,'CONTINUOUS',0.35],
  ['S-CONC',8,'CONTINUOUS',0.18],['S-DIM',7,'CONTINUOUS',0.25],['S-LEADER',7,'CONTINUOUS',0.25],
  ['S-TEXT',3,'CONTINUOUS',0.25],['S-MARK',2,'CONTINUOUS',0.25],['S-LOAD',1,'CONTINUOUS',0.25],
  ['S-DETAIL',7,'CONTINUOUS',0.25],['S-TITLE',2,'CONTINUOUS',0.35]];
/* class ของ SVG → layer (ตรวจจาก element ขึ้นไปหา parent) */
const CLS=[[/\bdc-dim\b/,'S-DIM'],[/\bdc-wsym\b/,'S-WELD'],[/\bdc-mk\b/,'S-MARK'],[/\bdc-pl\b/,'S-PLATE'],[/\bdc-(mem|sec|stl|brace)\b/,'S-MEMBER'],
  [/\bdc-foot\b/,'S-HIDDEN'],[/\bdc-(anc|rod|thr)\b/,'S-ANCHOR'],[/\bdc-hid\b/,'S-HIDDEN'],[/\bdc-adh\b/,'S-CONC'],[/\bdc-(nut|wsh)\b/,'S-NUT'],[/\bdc-hole\b/,'S-HOLE'],[/\bdc-cl\b/,'S-CENTER'],
  [/\bdc-cut\b/,'S-CUT'],[/\bdc-weld\b/,'S-WELD'],[/\bdc-(conc|hl|grout)\b/,'S-CONC'],[/\bdc-ld\b/,'S-LEADER'],[/\bdc-(load|lt)\b/,'S-LOAD']];
const SKIP=/^(defs|marker|clippath|style|title|desc|image|foreignobject|use|pattern|mask|symbol|metadata|script)$/i;

/* ---------- เมทริกซ์ 2D [a,b,c,d,e,f] ---------- */
const mul=(m,n)=>[m[0]*n[0]+m[2]*n[1],m[1]*n[0]+m[3]*n[1],m[0]*n[2]+m[2]*n[3],m[1]*n[2]+m[3]*n[3],m[0]*n[4]+m[2]*n[5]+m[4],m[1]*n[4]+m[3]*n[5]+m[5]];
const I=[1,0,0,1,0,0];
const ap=(m,x,y)=>[m[0]*x+m[2]*y+m[4],m[1]*x+m[3]*y+m[5]];
function parseTransform(t){ let m=I.slice(); if(!t) return m; const re=/(matrix|translate|scale|rotate|skewX|skewY)\s*\(([^)]*)\)/g; let r;
  while((r=re.exec(t))){ const v=(r[2].match(/[-+]?(?:\d*\.\d+|\d+\.?)(?:e[-+]?\d+)?/gi)||[]).map(Number); let n=I;
    if(r[1]==='matrix'&&v.length>=6) n=v.slice(0,6);
    else if(r[1]==='translate') n=[1,0,0,1,v[0]||0,v[1]||0];
    else if(r[1]==='scale') n=[v[0]==null?1:v[0],0,0,v[1]==null?(v[0]==null?1:v[0]):v[1],0,0];
    else if(r[1]==='rotate'){ const a=(v[0]||0)*Math.PI/180, cs=Math.cos(a), sn=Math.sin(a), cx=v[1]||0, cy=v[2]||0; n=mul(mul([1,0,0,1,cx,cy],[cs,sn,-sn,cs,0,0]),[1,0,0,1,-cx,-cy]); }
    else if(r[1]==='skewX') n=[1,0,Math.tan((v[0]||0)*Math.PI/180),1,0,0];
    else if(r[1]==='skewY') n=[1,Math.tan((v[0]||0)*Math.PI/180),0,1,0,0];
    m=mul(m,n); } return m; }

/* ---------- Path → รายการเส้นหลายเหลี่ยม (โค้ง/อาร์คแบ่งเป็นช่วงย่อย) ---------- */
function parsePath(d){ const tok=String(d||'').match(/[a-df-z]|[-+]?(?:\d*\.\d+|\d+\.?)(?:e[-+]?\d+)?/gi)||[]; const out=[]; let i=0, cmd='', x=0, y=0, sx=0, sy=0, cur=null, lc=null, lq=null;
  const num=()=>+tok[i++], isN=()=>i<tok.length&&!/^[a-df-z]$/i.test(tok[i]);
  const start=()=>{ cur={pts:[[x,y]],closed:false}; out.push(cur); }, to=(nx,ny)=>{ if(!cur) start(); cur.pts.push([nx,ny]); x=nx; y=ny; };
  const cubic=(x1,y1,x2,y2,ex,ey)=>{ const x0=x,y0=y; for(let s=1;s<=10;s++){ const t=s/10, u=1-t; to(u*u*u*x0+3*u*u*t*x1+3*u*t*t*x2+t*t*t*ex,u*u*u*y0+3*u*u*t*y1+3*u*t*t*y2+t*t*t*ey); } lc=[x2,y2]; };
  const quad=(x1,y1,ex,ey)=>{ const x0=x,y0=y; for(let s=1;s<=8;s++){ const t=s/8, u=1-t; to(u*u*x0+2*u*t*x1+t*t*ex,u*u*y0+2*u*t*y1+t*t*ey); } lq=[x1,y1]; };
  const arc=(rx,ry,phi,fa,fs,ex,ey)=>{ const x0=x,y0=y; if(!rx||!ry){ to(ex,ey); return; } rx=Math.abs(rx); ry=Math.abs(ry); const p=phi*Math.PI/180, cp=Math.cos(p), spn=Math.sin(p);
    const dx=(x0-ex)/2, dy=(y0-ey)/2, x1=cp*dx+spn*dy, y1=-spn*dx+cp*dy; let L=x1*x1/(rx*rx)+y1*y1/(ry*ry); if(L>1){ rx*=Math.sqrt(L); ry*=Math.sqrt(L); }
    const nu=rx*rx*ry*ry-rx*rx*y1*y1-ry*ry*x1*x1, de=rx*rx*y1*y1+ry*ry*x1*x1, co=(fa===fs?-1:1)*Math.sqrt(Math.max(0,nu/(de||1)));
    const cxp=co*rx*y1/ry, cyp=-co*ry*x1/rx, cx=cp*cxp-spn*cyp+(x0+ex)/2, cy=spn*cxp+cp*cyp+(y0+ey)/2;
    const ang=(ux,uy,vx,vy)=>{ const a=Math.atan2(ux*vy-uy*vx,ux*vx+uy*vy); return a; };
    const t1=ang(1,0,(x1-cxp)/rx,(y1-cyp)/ry); let dt=ang((x1-cxp)/rx,(y1-cyp)/ry,(-x1-cxp)/rx,(-y1-cyp)/ry);
    if(!fs&&dt>0) dt-=2*Math.PI; else if(fs&&dt<0) dt+=2*Math.PI;
    const n=Math.max(4,Math.ceil(Math.abs(dt)/(Math.PI/18)));
    for(let s=1;s<=n;s++){ const t=t1+dt*s/n, px=rx*Math.cos(t), py=ry*Math.sin(t); s===n?to(ex,ey):to(cp*px-spn*py+cx,spn*px+cp*py+cy); } };
  while(i<tok.length){ if(/^[a-df-z]$/i.test(tok[i])) cmd=tok[i++]; else if(!cmd) break;
    const rel=cmd===cmd.toLowerCase(), C=cmd.toUpperCase(), ox=rel?x:0, oy=rel?y:0;
    if(C==='Z'){ if(cur){ cur.closed=true; } x=sx; y=sy; cur=null; continue; }
    if(!isN()) { i++; continue; }
    if(C==='M'){ x=num()+ox; y=num()+oy; sx=x; sy=y; start(); cmd=rel?'l':'L'; lc=lq=null; continue; }
    if(C==='L'){ to(num()+ox,num()+oy); }
    else if(C==='H'){ to(num()+ox,y); }
    else if(C==='V'){ to(x,num()+oy); }
    else if(C==='C'){ const a=num()+ox,b=num()+oy,c=num()+ox,e=num()+oy,f=num()+ox,g=num()+oy; cubic(a,b,c,e,f,g); continue; }
    else if(C==='S'){ const r=lc?[2*x-lc[0],2*y-lc[1]]:[x,y]; const c=num()+ox,e=num()+oy,f=num()+ox,g=num()+oy; cubic(r[0],r[1],c,e,f,g); continue; }
    else if(C==='Q'){ const a=num()+ox,b=num()+oy,f=num()+ox,g=num()+oy; quad(a,b,f,g); continue; }
    else if(C==='T'){ const r=lq?[2*x-lq[0],2*y-lq[1]]:[x,y]; const f=num()+ox,g=num()+oy; quad(r[0],r[1],f,g); continue; }
    else if(C==='A'){ const rx=num(),ry=num(),ph=num(),fa=num(),fs=num(),ex=num()+ox,ey=num()+oy; arc(rx,ry,ph,fa?1:0,fs?1:0,ex,ey); }
    else i++;
    lc=lq=null; }
  return out.filter(p=>p.pts.length>1); }

/* ---------- ข้อความ: ไฟล์ใช้ Code page ANSI_874 (TIS-620) → อักษรไทยเก็บเป็นไบต์ไทยตรง ๆ (AutoCAD/BricsCAD/LibreCAD อ่านได้)
   สัญลักษณ์ที่ไม่มีใน TIS-620: Ø → %%c (รหัส AutoCAD) · ° → %%d · ± → %%p · × → x · ≥ → >= · ≤ → <= · · → - ; อื่น ๆ → \U+XXXX ---------- */
const SYM={'\u00d8':'%%c','\u2300':'%%c','\u00b0':'%%d','\u00b1':'%%p','\u00d7':'x','\u2265':'>=','\u2264':'<=','\u00b7':'-','\u2022':'-','\u2013':'-','\u2014':'-','\u2192':'->','\u2190':'<-','\u03c6':'phi','\u03d5':'phi','\u2248':'~','\u00a0':' '};
function enc(s){ let o=''; for(const ch of String(s)){ const c=ch.codePointAt(0); if(SYM[ch]!=null) o+=SYM[ch]; else if(c<32) o+=' '; else if(c<128||(c>=0x0E01&&c<=0x0E5B)) o+=ch; else if(c<0x10000) o+='\\U+'+c.toString(16).toUpperCase().padStart(4,'0'); else o+='?'; } return o.replace(/\s+/g,' ').trim(); }
/* สตริง DXF → ไบต์ ANSI_874: ASCII ตรง · ไทย U+0E01–0E5B → 0xA1–0xFB */
function toBytes(str){ const b=new Uint8Array(str.length); let n=0; for(let i=0;i<str.length;i++){ const c=str.charCodeAt(i); b[n++]=c<128?c:(c>=0x0E01&&c<=0x0E5B?c-0x0E01+0xA1:63); } return b.subarray(0,n); }
const n4=v=>{ const r=Math.round(v*1e4)/1e4; return Object.is(r,-0)?'0':String(r); };
const attr=(el,a)=>{ for(let e=el;e&&e.getAttribute;e=e.parentNode){ const v=e.getAttribute(a); if(v!=null&&v!=='') return v; if(e.tagName&&e.tagName.toLowerCase()==='svg') break; } return null; };
function layerOf(el){ for(let e=el;e&&e.getAttribute;e=e.parentNode){ const c=e.getAttribute('class')||''; for(const [re,ly] of CLS) if(re.test(c)) return ly; if(e.tagName&&e.tagName.toLowerCase()==='svg') break; } return el.tagName&&el.tagName.toLowerCase()==='text'?'S-TEXT':'S-DETAIL'; }

/* ---------- SVG หนึ่งรูป → primitive (พิกัด mm, แกน y ชี้ขึ้น) ---------- */
function svgPrims(svg,sf,defFs){ const P=[];
  const walk=(el,M)=>{ for(const ch of Array.from(el.children||[])){ const tg=(ch.tagName||'').toLowerCase(); if(SKIP.test(tg)) continue;
      if(ch.getAttribute('display')==='none'||ch.getAttribute('visibility')==='hidden'||(ch.style&&ch.style.display==='none')) continue;
      const m=mul(M,parseTransform(ch.getAttribute('transform'))), g=k=>+ch.getAttribute(k)||0, T=(x,y)=>{ const q=ap(m,x,y); return [q[0]*sf,-q[1]*sf]; }, sc=Math.sqrt(Math.abs(m[0]*m[3]-m[1]*m[2]))||1, ly=layerOf(ch);
      if(tg==='g'||tg==='a') walk(ch,m);
      else if(tg==='line') P.push({t:'L',p:[T(g('x1'),g('y1')),T(g('x2'),g('y2'))],ly});
      else if(tg==='rect'){ const x=g('x'),y=g('y'),w=g('width'),h=g('height'); if(w>0&&h>0) P.push({t:'P',p:[T(x,y),T(x+w,y),T(x+w,y+h),T(x,y+h)],c:1,ly}); }
      else if(tg==='circle'){ const r=g('r'); if(r>0) P.push({t:'C',p:T(g('cx'),g('cy')),r:r*sc*sf,ly}); }
      else if(tg==='ellipse'){ const rx=g('rx'),ry=g('ry'),cx=g('cx'),cy=g('cy'); if(rx>0&&ry>0){ const q=[]; for(let s=0;s<36;s++){ const a=s*Math.PI/18; q.push(T(cx+rx*Math.cos(a),cy+ry*Math.sin(a))); } P.push({t:'P',p:q,c:1,ly}); } }
      else if(tg==='polyline'||tg==='polygon'){ const v=(ch.getAttribute('points')||'').match(/[-+]?(?:\d*\.\d+|\d+\.?)(?:e[-+]?\d+)?/gi)||[], q=[]; for(let s=0;s+1<v.length;s+=2) q.push(T(+v[s],+v[s+1])); if(q.length>1) P.push({t:'P',p:q,c:tg==='polygon'?1:0,ly}); }
      else if(tg==='path') parsePath(ch.getAttribute('d')).forEach(pl=>P.push({t:'P',p:pl.pts.map(q=>T(q[0],q[1])),c:pl.closed?1:0,ly}));
      else if(tg==='text'){ const s=(ch.textContent||'').replace(/\s+/g,' ').trim(); if(!s) continue;
        const fs=parseFloat(attr(ch,'font-size'))||defFs, an=attr(ch,'text-anchor'), q=T(g('x'),g('y'));
        P.push({t:'T',p:q,h:fs*sc*sf*0.72,rot:-Math.atan2(m[1],m[0])*180/Math.PI,j:an==='middle'?1:an==='end'?2:0,s,ly:ly==='S-DETAIL'?'S-TEXT':ly}); } } };   // 0.72 ≈ ความสูงตัวพิมพ์ใหญ่/ขนาดฟอนต์
  walk(svg,I); return P; }
const bbox=P=>{ let a=[1e18,1e18,-1e18,-1e18]; const add=(x,y)=>{ if(isFinite(x)&&isFinite(y)){ a[0]=Math.min(a[0],x); a[1]=Math.min(a[1],y); a[2]=Math.max(a[2],x); a[3]=Math.max(a[3],y); } };
  P.forEach(o=>{ if(o.t==='C'){ add(o.p[0]-o.r,o.p[1]-o.r); add(o.p[0]+o.r,o.p[1]+o.r); } else if(o.t==='T'){ add(o.p[0],o.p[1]); add(o.p[0]+(o.j===2?-1:o.j===1?-0.5:1)*o.s.length*o.h*0.6,o.p[1]+o.h); } else o.p.forEach(q=>add(q[0],q[1])); });
  return a[0]>a[2]?[0,0,0,0]:a; };

/* ---------- ประกอบไฟล์ DXF ----------
   views: [{svg, title, scale (ตัวหาร หรือ 0 = NTS), sheet}] · opts: {mode:'model'|'paper', name} */
function build(views,opts){ opts=opts||{}; const model=opts.mode!=='paper'; const ents=[]; let cy=0, rowH=0, cx=0, sheet=null, ltsc=[];
  const vb=svg=>{ const v=((svg.__pzBase!=null?svg.__pzBase:svg.getAttribute('viewBox'))||'').split(/[\s,]+/).map(Number); return v.length===4&&v.every(isFinite)?v:null; };
  const mmW=svg=>{ const w=svg.getAttribute('width')||''; return /mm$/.test(w)?parseFloat(w):(/^[\d.]+$/.test(w)?parseFloat(w)*0.2646:0); };
  views.forEach((V,vi)=>{ const svg=V.svg, v=vb(svg); if(!v||!(v[2]>0)) return; const pw=mmW(svg)||150, isDc=/\bdc-svg\b/.test(svg.getAttribute('class')||'')&&V.scale>0;
    const paper=pw/v[2];                       // mm บนกระดาษ ต่อ 1 หน่วย SVG
    const sf=model?(isDc?10:paper*10):paper;   // model: หน่วย SVG ของแบบ = cm → ×10 = mm · NTS วางเหมือนสเกล 1:10
    const den=model?(isDc?V.scale:10):1;        // ตัวคูณความสูงตัวอักษรในแบบจำลอง
    const P=svgPrims(svg,sf,2.5/paper); if(!P.length) return; const b=bbox(P), w=b[2]-b[0], h=b[3]-b[1], gap=model?Math.max(150,0.12*w):12;
    if(V.sheet!==sheet){ if(sheet!==null){ cy-=rowH+(model?600:40); } cx=0; rowH=0; sheet=V.sheet;
      ents.push({t:'T',p:[0,cy+(model?250:18)],h:model?70:5,rot:0,j:0,s:V.sheet||'',ly:'S-TITLE'}); }
    const dx=cx-b[0], dy=cy-b[3]; P.forEach(o=>{ if(o.t==='C'||o.t==='T') o.p=[o.p[0]+dx,o.p[1]+dy]; else o.p=o.p.map(q=>[q[0]+dx,q[1]+dy]); ents.push(o); });
    const th=3.5*den; ents.push({t:'T',p:[cx+w/2,cy-h-th*1.8],h:th,rot:0,j:1,s:(V.title||('รูปที่ '+(vi+1)))+'  SCALE '+(V.scale>0?'1:'+V.scale:'NTS'),ly:'S-TITLE'});
    if(V.scale>0) ltsc.push(model?V.scale:1);
    cx+=w+gap; rowH=Math.max(rowH,h+th*3); });
  const all=bbox(ents), lts=ltsc.length?ltsc.sort((a,b)=>a-b)[Math.floor(ltsc.length/2)]:1;
  const o=[]; const add=(c,v)=>{ o.push(String(c)); o.push(String(v)); };
  add(0,'SECTION'); add(2,'HEADER'); add(9,'$ACADVER'); add(1,'AC1009'); add(9,'$DWGCODEPAGE'); add(3,'ANSI_874'); add(9,'$INSBASE'); add(10,0); add(20,0); add(30,0);
  add(9,'$EXTMIN'); add(10,n4(all[0])); add(20,n4(all[1])); add(30,0); add(9,'$EXTMAX'); add(10,n4(all[2])); add(20,n4(all[3])); add(30,0);
  add(9,'$LTSCALE'); add(40,lts); add(9,'$MEASUREMENT'); add(70,1); add(9,'$INSUNITS'); add(70,4); add(0,'ENDSEC');
  add(0,'SECTION'); add(2,'TABLES');
  add(0,'TABLE'); add(2,'LTYPE'); add(70,3);
  [['CONTINUOUS','Solid line',[]],['CENTER','Center ____ _ ____',[12,-3,2,-3]],['DASHED','Dashed __ __ __',[4,-2]]].forEach(([nm,ds,pt])=>{ add(0,'LTYPE'); add(2,nm); add(70,0); add(3,ds); add(72,65); add(73,pt.length); add(40,pt.reduce((s,q)=>s+Math.abs(q),0)); pt.forEach(q=>add(49,q)); });
  add(0,'ENDTAB');
  add(0,'TABLE'); add(2,'LAYER'); add(70,LAYERS.length+1); add(0,'LAYER'); add(2,'0'); add(70,0); add(62,7); add(6,'CONTINUOUS');
  LAYERS.forEach(([nm,col,lt])=>{ add(0,'LAYER'); add(2,nm); add(70,0); add(62,col); add(6,lt); }); add(0,'ENDTAB');
  add(0,'TABLE'); add(2,'STYLE'); add(70,1); add(0,'STYLE'); add(2,'STANDARD'); add(70,0); add(40,0); add(41,1); add(50,0); add(71,0); add(42,2.5); add(3,'tahoma.ttf'); add(4,''); add(0,'ENDTAB');
  add(0,'ENDSEC');
  add(0,'SECTION'); add(2,'ENTITIES'); let cnt=0;
  ents.forEach(e=>{ if(e.t==='L'){ add(0,'LINE'); add(8,e.ly); add(10,n4(e.p[0][0])); add(20,n4(e.p[0][1])); add(30,0); add(11,n4(e.p[1][0])); add(21,n4(e.p[1][1])); add(31,0); cnt++; }
    else if(e.t==='C'){ add(0,'CIRCLE'); add(8,e.ly); add(10,n4(e.p[0])); add(20,n4(e.p[1])); add(30,0); add(40,n4(e.r)); cnt++; }
    else if(e.t==='P'){ add(0,'POLYLINE'); add(8,e.ly); add(66,1); add(10,0); add(20,0); add(30,0); add(70,e.c?1:0); e.p.forEach(q=>{ add(0,'VERTEX'); add(8,e.ly); add(10,n4(q[0])); add(20,n4(q[1])); add(30,0); }); add(0,'SEQEND'); add(8,e.ly); cnt++; }
    else if(e.t==='T'){ const s=enc(e.s); if(!s) return; add(0,'TEXT'); add(8,e.ly); add(10,n4(e.p[0])); add(20,n4(e.p[1])); add(30,0); add(40,n4(Math.max(0.1,e.h))); add(1,s); if(Math.abs(e.rot)>1e-6) add(50,n4(e.rot)); add(7,'STANDARD'); if(e.j){ add(72,e.j); add(11,n4(e.p[0])); add(21,n4(e.p[1])); add(31,0); } cnt++; } });
  add(0,'ENDSEC'); add(0,'EOF');
  build.last={entities:cnt,layers:LAYERS.map(x=>x[0]),bbox:all,ltscale:lts,mode:model?'model':'paper'};
  return o.join('\r\n')+'\r\n'; }

window.DxfExport={build,parsePath,parseTransform,enc,toBytes,LAYERS,svgPrims};
})();
