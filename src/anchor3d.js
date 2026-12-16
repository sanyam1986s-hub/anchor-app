/* ==========================================================================
   ANCHOR 3D VIEWER v1.0 — ภาพ 3 มิติ แผ่นเหล็ก / Anchor / คอนกรีต (Canvas 2D ไม่ใช้ไลบรารีภายนอก)
   ใช้ซ้ำได้ในแอปอื่น: Anchor3D.create(canvas) → viewer.setScene(scene)
   scene = {
     panel:{W,H,ha},                         // คอนกรีต (cm) ศูนย์กลางที่ (0,0) ผิวบน z=0
     plate:{B,N,t,cx,cy}|null,                // แผ่นเหล็ก (B ตามแกน X, N ตามแกน Y)
     member:{type:'H'|'RHS'|'PIPE', d,bf,tw,tf, len, axis:'x'|'y'}|null, // ท่อนเหล็กบนแผ่น
     bolts:[{x,y,id}], hef, da, atype:'Adhesive'|'Castin'|'Mechanical', color:'#hex',
     forces:{N,V,dir:'left'|'right'|'up'|'down', cx,cy, all:[{dir,V,name}]}, title,
     edges:{ca1L,ca1R,ca2T,ca2B,xmin,xmax,ymin,ymax}|null,   // ระยะขอบ (เหมือนผัง 2D)
     mount:'wall'|'floor'   // v2.4 wall = หน้าคอนกรีตตั้ง หันเข้าหาผู้ดู (X ขวา Y ขึ้น เหมือนผังแปลน 2D), floor = หน้าคอนกรีตนอน
   }
   ========================================================================== */
(function(root){
'use strict';
const DEG=Math.PI/180;
function hexRgb(h){ h=h.replace('#',''); if(h.length===3) h=h.split('').map(c=>c+c).join(''); const n=parseInt(h,16); return [(n>>16)&255,(n>>8)&255,n&255]; }
function shade(rgb,f,a){ const c=rgb.map(v=>Math.max(0,Math.min(255,Math.round(v*f)))); return `rgba(${c[0]},${c[1]},${c[2]},${a})`; }

/* v2.4: รูปตัดของท่อนเหล็กบนแผ่น (ใช้ร่วมกันทั้งผัง 2D และภาพ 3D → ทิศแกนเหล็กตรงกัน)
   axis:'x' → ความลึก d ตามแกน X (เอวขนาน X) · axis:'y' → ความลึก d ตามแกน Y (เอวขนาน Y) */
function memberFootprint(m,cx,cy){
  cx=cx||0; cy=cy||0; if(!m) return {rects:[],circle:null,web:null};
  const ax=m.axis==='y';
  const R=(x0,x1,y0,y1)=> ax?[[cx+y0,cy+x0],[cx+y0,cy+x1],[cx+y1,cy+x1],[cx+y1,cy+x0]]:[[cx+x0,cy+y0],[cx+x1,cy+y0],[cx+x1,cy+y1],[cx+x0,cy+y1]];
  const rects=[];
  if(m.type==='H'||m.type==='C'){
    const d=m.d,bf=m.bf,tw=m.tw||0.6,tf=m.tf||0.9;
    rects.push(R(-d/2,-d/2+tf,-bf/2,bf/2),R(d/2-tf,d/2,-bf/2,bf/2));
    rects.push(m.type==='H'?R(-d/2+tf,d/2-tf,-tw/2,tw/2):R(-d/2+tf,d/2-tf,-bf/2,-bf/2+tw));
  } else if(m.type==='RHS'){ const b=m.d,t=m.t||0.45;
    rects.push(R(-b/2,b/2,-b/2,-b/2+t),R(-b/2,b/2,b/2-t,b/2),R(-b/2,-b/2+t,-b/2+t,b/2-t),R(b/2-t,b/2,-b/2+t,b/2-t));
  } else return {rects:[],circle:{r:(m.d||10)/2},web:null};
  // แนวเอว (ระนาบดัดแกนหลัก) = ทิศความลึก d
  return {rects,circle:null,web:ax?'y':'x',d:m.d};
}
function memberLabel(m){ if(!m) return ''; if(m.type==='PIPE'||m.type==='CHS') return `ท่อกลม Ø${m.d} cm`;
  const w=m.axis==='y'?'Y':'X'; return `${m.type==='H'?'H':m.type==='C'?'C':'RHS'}-${(m.d*10).toFixed(0)}×${((m.bf||m.d)*10).toFixed(0)} · เอว (Web) ตามแกน ${w}`; }

function create(canvas, opts){
  opts=opts||{};
  const ctx=canvas.getContext&&canvas.getContext('2d');
  if(!ctx){ const noop=()=>{}; return {setScene:noop,redraw:noop,setView:noop,toggle:()=>true,toDataURL:()=>'',get show(){return {};}}; }
  const st={yaw:-35*DEG, el:28*DEG, zoom:1, panX:0, panY:0, show:{concrete:true, cone:true, dims:true, forces:true, labels:true, xray:true}, mount:'wall'};
  let scene=null, polys=[], bbox=null, K=null, drawn=[];   // v2.5.1 K = ชิ้นส่วนที่กำลังสร้าง (ใช้เลือก/ไฮไลต์)

  /* ---------- geometry builders ---------- */
  function box(x0,x1,y0,y1,z0,z1,rgb,alpha,tag,stroke){
    const P=[[x0,y0,z0],[x1,y0,z0],[x1,y1,z0],[x0,y1,z0],[x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1]];
    const F=[[0,3,2,1],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]];
    F.forEach(f=>polys.push({pts:f.map(i=>P[i]),rgb,alpha,tag,stroke,key:K}));
  }
  function cyl(cx,cy,z0,z1,r,rgb,alpha,tag,nseg){
    nseg=nseg||12; const ring=(z)=>Array.from({length:nseg},(_,k)=>[cx+r*Math.cos(2*Math.PI*k/nseg),cy+r*Math.sin(2*Math.PI*k/nseg),z]);
    const a=ring(z0),b=ring(z1);
    for(let k=0;k<nseg;k++){ const k2=(k+1)%nseg; polys.push({pts:[a[k],a[k2],b[k2],b[k]],rgb,alpha,tag,stroke:false,key:K}); }
    polys.push({pts:a.slice().reverse(),rgb,alpha,tag,key:K}); polys.push({pts:b,rgb,alpha,tag,key:K});
  }
  function hexPrism(cx,cy,z0,z1,r,rgb,tag){ cyl(cx,cy,z0,z1,r,rgb,1,tag,6); }
  function extrude(outline,z0,z1,rgb,alpha,tag){ // outline: [[x,y]] convex pieces only
    const n=outline.length;
    for(let k=0;k<n;k++){ const p=outline[k],q=outline[(k+1)%n]; polys.push({pts:[[p[0],p[1],z0],[q[0],q[1],z0],[q[0],q[1],z1],[p[0],p[1],z1]],rgb,alpha,tag,key:K}); }
    polys.push({pts:outline.map(p=>[p[0],p[1],z0]).reverse(),rgb,alpha,tag,key:K}); polys.push({pts:outline.map(p=>[p[0],p[1],z1]),rgb,alpha,tag,key:K});
  }

  function build(){
    polys=[]; K=null; if(!scene) return;
    const s=scene, P=s.panel, W=P.W, H=P.H, ha=P.ha, hef=s.hef||10, da=s.da||1.6;
    const steel=[96,112,132], conc=[176,180,186];
    const acol=hexRgb(s.color||'#1F6FEB');
    // concrete block
    K='concrete'; if(st.show.concrete) box(-W/2,W/2,-H/2,H/2,-ha,0,conc,st.show.xray?0.28:1,'concrete',true); K=null;
    // breakout prisms (tension, 1.5hef) clipped to panel
    if(st.show.cone && (s.forces?.N||0)>0){
      const c=1.5*hef;
      s.bolts.forEach(b=>{
        const x0=Math.max(-W/2,b.x-c), x1=Math.min(W/2,b.x+c), y0=Math.max(-H/2,b.y-c), y1=Math.min(H/2,b.y+c);
        const r=da*0.8, z=-Math.min(hef,ha-0.01);
        const top=[[x0,y0,0.02],[x1,y0,0.02],[x1,y1,0.02],[x0,y1,0.02]];
        const bot=[[b.x-r,b.y-r,z],[b.x+r,b.y-r,z],[b.x+r,b.y+r,z],[b.x-r,b.y+r,z]];
        for(let k=0;k<4;k++){ const k2=(k+1)%4; polys.push({pts:[top[k],top[k2],bot[k2],bot[k]],rgb:[214,64,52],alpha:0.13,tag:'cone',stroke:'rgba(192,57,43,.35)'}); }
        polys.push({pts:top,rgb:[214,64,52],alpha:0.10,tag:'cone',stroke:'rgba(192,57,43,.55)'});
      });
    }
    // plate
    const pl=s.plate; let ztop=0;
    K='plate'; if(pl){ const cx=pl.cx||0, cy=pl.cy||0; box(cx-pl.B/2,cx+pl.B/2,cy-pl.N/2,cy+pl.N/2,0,pl.t,steel,1,'plate',true); ztop=pl.t; }
    // member stub
    K='member'; const m=s.member;
    if(m && pl){
      const cx=pl.cx||0, cy=pl.cy||0, z0=ztop, z1=ztop+(m.len||Math.max(20,m.d*1.4));
      const mc=[70,88,110], fp=memberFootprint(m,cx,cy);
      if(fp.circle) cyl(cx,cy,z0,z1,fp.circle.r,mc,1,'member',20);
      else fp.rects.forEach(r=>extrude(r,z0,z1,mc,1,'member'));
    }
    // anchors
    s.bolts.forEach((b,bi)=>{ K='bolt:'+bi;
      const r=da/2, zb=-hef;
      cyl(b.x,b.y,zb,0,r,acol,1,'anchorB',10); cyl(b.x,b.y,0,ztop+1.4*da,r,acol,1,'anchor',10);
      if(s.atype==='Castin'){ hexPrism(b.x,b.y,zb-0.65*da,zb,0.95*da,acol,'anchorB'); }
      else if(s.atype==='Mechanical'){ cyl(b.x,b.y,zb,zb+Math.min(3*da,hef*0.35),r*1.25,acol.map(v=>v*0.8),1,'anchorB',10); }
      else { cyl(b.x,b.y,zb,-0.3,r*1.35,[150,160,175],0.45,'adhesive',10); }
      // washer + nut above plate
      cyl(b.x,b.y,ztop,ztop+0.25*da,1.0*da,[150,158,168],1,'nut',14);
      hexPrism(b.x,b.y,ztop+0.25*da,ztop+1.05*da,0.85*da,[120,128,140],'nut');
    });
    K=null;
    // bbox for fit
    const zt=ztop+(m&&pl?(m.len||Math.max(20,m.d*1.4)):Math.max(5,hef*0.3));
    bbox={x0:-W/2,x1:W/2,y0:-H/2,y1:H/2,z0:-ha,z1:zt};
  }

  /* ---------- projection ---------- */
  // v2.4 mount: wall → หมุนให้หน้าคอนกรีต (z=0) ตั้งและหันเข้าหาผู้ดู: (x,y,z) → (x,−z,y) — X ขวา, Y ขึ้น, N (+z) พุ่งออกหาผู้ดู เหมือนผัง 2D
  const MT=p=>st.mount==='wall'?[p[0],-p[2],p[1]]:st.mount==='ceil'?[p[0],-p[1],-p[2]]:p;   // v2.10.1 ceil = ท้องพื้น: หมุน 180° รอบแกน X (คอนกรีตอยู่บน แผ่นห้อยใต้)
  function rot(p){ p=MT(p); const c=Math.cos(st.yaw),s=Math.sin(st.yaw); const x1=p[0]*c-p[1]*s, y1=p[0]*s+p[1]*c;
    const ce=Math.cos(st.el), se=Math.sin(st.el); return {sx:x1, sy:p[2]*ce+y1*se, d:-y1*ce+p[2]*se}; }
  let scale=1, ox=0, oy=0;
  function fit(w,h){
    if(!bbox) return; const corners=[];
    [bbox.x0,bbox.x1].forEach(x=>[bbox.y0,bbox.y1].forEach(y=>[bbox.z0,bbox.z1].forEach(z=>corners.push(rot([x,y,z])))));
    const xs=corners.map(c=>c.sx), ys=corners.map(c=>c.sy);
    const w0=Math.max(...xs)-Math.min(...xs)||1, h0=Math.max(...ys)-Math.min(...ys)||1;
    scale=Math.min((w-90)/w0,(h-90)/h0)*st.zoom;
    ox=w/2-scale*(Math.max(...xs)+Math.min(...xs))/2+st.panX; oy=h/2+scale*(Math.max(...ys)+Math.min(...ys))/2+st.panY;
  }
  const scr=p=>{ const r=rot(p); return [ox+scale*r.sx, oy-scale*r.sy, r.d]; };

  function arrow(p0,p1,color,label){
    const a=scr(p0),b=scr(p1); ctx.strokeStyle=color; ctx.fillStyle=color; ctx.lineWidth=3;
    ctx.beginPath(); ctx.moveTo(a[0],a[1]); ctx.lineTo(b[0],b[1]); ctx.stroke();
    const ang=Math.atan2(b[1]-a[1],b[0]-a[0]), hl=12;
    ctx.beginPath(); ctx.moveTo(b[0],b[1]); ctx.lineTo(b[0]-hl*Math.cos(ang-0.4),b[1]-hl*Math.sin(ang-0.4)); ctx.lineTo(b[0]-hl*Math.cos(ang+0.4),b[1]-hl*Math.sin(ang+0.4)); ctx.closePath(); ctx.fill();
    if(label){ ctx.font='bold 13px Sarabun, Segoe UI, sans-serif'; const tx=b[0]+8*Math.cos(ang)+4, ty=b[1]+8*Math.sin(ang)+4; halo(label,tx,ty,color); }
  }
  /* v2.14.6 กระพริบชิ้นที่เลือก: สีชมพูเข้ม #8a0f52 ↔ ชมพูอ่อน #f9a8d4 */
  /* v2.15.0 ยกเลิกการกระพริบ (เปิดได้ด้วย api.blink=true): ชิ้นที่เลือก = ชมพูเข้มทึบ #be185d · ชิ้นอื่นจางเบา (ผสมขาว 55% + โปร่ง) */
  const SEL_RGB=[190,24,93], FADE=c=>c.map(v=>Math.round(v+(255-v)*0.55));
  const BLINK_MIX=k=>[Math.round(219+(249-219)*k),Math.round(39+(168-39)*k),Math.round(119+(212-119)*k)];
  function selLabel(key,w,h){ const raw=api.selInfo(key); if(!raw) return; const L=String(raw).split('\n').filter(Boolean); if(!L.length) return;
    const pts=[]; drawn.forEach(it=>{ if(it.p.key===key) it.sp.forEach(q=>pts.push(q)); }); if(!pts.length) return;
    const cx=pts.reduce((a,q)=>a+q[0],0)/pts.length, ymin=Math.min(...pts.map(q=>q[1]));
    ctx.font='bold 12px Sarabun, Segoe UI, sans-serif'; const tr=t=>(root.I18N&&root.I18N.tr)?root.I18N.tr(t):t;
    const TL=L.map(tr), bw=Math.max(...TL.map(t=>ctx.measureText(t).width))+16, bh=TL.length*16+8;
    let x=Math.min(Math.max(6,cx-bw/2),w-bw-6), y=ymin-bh-12; if(y<26) y=Math.min(h-bh-6,Math.max(...pts.map(q=>q[1]))+12);
    const k=api.blinkOn?api._bk:0, C=BLINK_MIX(k), dark=k<0.5;
    ctx.save(); ctx.fillStyle=`rgba(${C[0]},${C[1]},${C[2]},.94)`; ctx.strokeStyle='#8a0f52'; ctx.lineWidth=1.2;
    const r=7; ctx.beginPath(); ctx.moveTo(x+r,y); ctx.lineTo(x+bw-r,y); ctx.quadraticCurveTo(x+bw,y,x+bw,y+r); ctx.lineTo(x+bw,y+bh-r); ctx.quadraticCurveTo(x+bw,y+bh,x+bw-r,y+bh); ctx.lineTo(x+r,y+bh); ctx.quadraticCurveTo(x,y+bh,x,y+bh-r); ctx.lineTo(x,y+r); ctx.quadraticCurveTo(x,y,x+r,y); ctx.closePath(); ctx.fill(); ctx.stroke();
    { const up=y+bh<=ymin, ay=up?y+bh:y, tx=Math.min(Math.max(cx,x+10),x+bw-10); ctx.beginPath(); ctx.moveTo(tx-6,ay); ctx.lineTo(tx+6,ay); ctx.lineTo(tx,up?ay+8:ay-8); ctx.closePath(); ctx.fill(); }
    ctx.fillStyle=dark?'#fff':'#4a0629'; TL.forEach((t,i)=>ctx.fillText(t,x+8,y+17+i*16)); ctx.restore(); api._lblShown=TL; }
  let bkT0=0, bkLast=0, bkRun=false;
  const RAF=root.requestAnimationFrame?root.requestAnimationFrame.bind(root):(f=>setTimeout(()=>f(Date.now()),60));
  const reduced=()=>{ try{ return !!(root.matchMedia&&root.matchMedia('(prefers-reduced-motion: reduce)').matches); }catch(e){ return false; } };
  function blinkTick(t){ if(!api.blinkOn||!st.sel||!canvas.isConnected){ bkRun=false; api._bk=0; return; }
    if(t-bkLast>=60){ bkLast=t; api._bk=(1-Math.cos(2*Math.PI*((t-bkT0)%1200)/1200))/2; if(canvas.offsetParent!==null||!canvas.clientWidth) draw(); }
    RAF(blinkTick); }
  function blinkStart(){ api._bk=0; if(bkRun||!api.blinkOn||!st.sel) return; bkRun=true; bkT0=bkLast=0; RAF(t=>{ bkT0=t; bkLast=t-60; blinkTick(t); }); }
  function halo(text,x,y,color,font){ if(root.I18N&&root.I18N.tr) text=root.I18N.tr(text); ctx.font=font||'bold 12px Sarabun, Segoe UI, sans-serif'; ctx.lineWidth=3.5; ctx.strokeStyle='rgba(255,255,255,.92)'; ctx.strokeText(text,x,y); ctx.fillStyle=color||'#13315C'; ctx.fillText(text,x,y); }
  function dimLine(p0,p1,text,off){
    const a=scr(p0),b=scr(p1); ctx.strokeStyle='#13315C'; ctx.lineWidth=1; ctx.setLineDash([4,3]);
    ctx.beginPath(); ctx.moveTo(a[0],a[1]); ctx.lineTo(b[0],b[1]); ctx.stroke(); ctx.setLineDash([]);
    [a,b].forEach(p=>{ ctx.beginPath(); ctx.arc(p[0],p[1],2.2,0,7); ctx.fillStyle='#13315C'; ctx.fill(); });
    halo(text,(a[0]+b[0])/2+(off||[6,-6])[0],(a[1]+b[1])/2+(off||[6,-6])[1]);
  }

  function draw(){
    const dpr=root.devicePixelRatio||1, w=canvas.clientWidth||600, h=canvas.clientHeight||Math.round(w*0.78);
    if(canvas.width!==Math.round(w*dpr)||canvas.height!==Math.round(h*dpr)){ canvas.width=Math.round(w*dpr); canvas.height=Math.round(h*dpr); }
    ctx.setTransform(dpr,0,0,dpr,0,0);
    const g=ctx.createLinearGradient(0,0,0,h); g.addColorStop(0,'#fbfcfe'); g.addColorStop(1,'#e9eef5'); ctx.fillStyle=g; ctx.fillRect(0,0,w,h);
    if(!scene){ halo('ไม่มีข้อมูลสำหรับแสดงภาพ 3D',20,30,'#c0392b'); return; }
    fit(w,h);
    const L=[0.35,-0.55,0.76];
    const items=polys.map(p=>{ const sp=p.pts.map(scr); const d=sp.reduce((s,q)=>s+q[2],0)/sp.length;
      // world normal for lighting
      const a=p.pts[0],b=p.pts[1],c=p.pts[2]; const u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]], v=[c[0]-a[0],c[1]-a[1],c[2]-a[2]];
      let n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]]; const nl=Math.hypot(...n)||1; n=n.map(x=>x/nl);
      const lit=0.62+0.38*Math.abs(n[0]*L[0]+n[1]*L[1]+n[2]*L[2]);
      return {p,sp,d,lit}; });
    // layered painter: concrete back faces → embedded parts → concrete front faces → parts above surface
    let v=[-Math.sin(st.yaw)*Math.cos(st.el),-Math.cos(st.yaw)*Math.cos(st.el),Math.sin(st.el)];
    if(st.mount==='wall') v=[v[0],v[2],-v[1]]; else if(st.mount==='ceil') v=[v[0],-v[1],-v[2]]; // กลับเป็นพิกัดโลกเดิม
    const P0=scene.panel, bc=[0,0,-P0.ha/2];
    const layer=it=>{ const t=it.p.tag;
      if(t==='concrete'){ const c=it.p.pts.reduce((a,q)=>[a[0]+q[0]/4,a[1]+q[1]/4,a[2]+q[2]/4],[0,0,0]); const o=[c[0]-bc[0],c[1]-bc[1],c[2]-bc[2]]; return (o[0]*v[0]+o[1]*v[1]+o[2]*v[2])>0?2:0; }
      if(t==='anchorB'||t==='adhesive'||t==='cone') return 1; return 3; };
    items.forEach(it=>it.L=layer(it));
    items.sort((A,B)=>A.L-B.L||A.d-B.d);
    drawn=items; let MS=[]; try{ MS=api.msel||[]; }catch(_){} const SEL=st.sel||(MS.length?MS[MS.length-1]:null), PINK=[224,33,138];
    items.forEach(({p,sp,lit})=>{
      ctx.beginPath(); sp.forEach((q,i)=>i?ctx.lineTo(q[0],q[1]):ctx.moveTo(q[0],q[1])); ctx.closePath();
      // v2.5.1 เลือกชิ้นส่วน: ตัวที่เลือก = ชมพูทึบ · ตัวอื่นจางลง
      if(SEL){ const on=p.key===SEL||MS.includes(p.key);
        /* v2.14.6 ชิ้นที่เลือกกระพริบ เข้ม → อ่อน → เข้ม (BK = 0 เข้ม … 1 อ่อน) */
        const BK=(on&&p.key===SEL&&api.blinkOn)?api._bk:0, C=on?BLINK_MIX(BK):null;
        ctx.fillStyle=on?shade(api.blinkOn?C:SEL_RGB,0.75+0.35*lit,1):shade(FADE(p.rgb),lit,p.alpha*0.2); ctx.fill();   /* v2.15.0 ไม่กระพริบ: ชิ้นที่เลือกสีเข้มนิ่ง · ชิ้นอื่นจางเบา */
        if(on){ ctx.strokeStyle='#8a0f52'; ctx.lineWidth=0.9; ctx.stroke(); } return; }
      ctx.fillStyle=shade(p.rgb,lit,p.alpha); ctx.fill();
      if(p.stroke){ ctx.strokeStyle=typeof p.stroke==='string'?p.stroke:'rgba(40,55,75,.55)'; ctx.lineWidth=p.tag==='concrete'?1.1:0.8; ctx.stroke(); }
      else if(p.alpha>=1){ ctx.strokeStyle=shade(p.rgb,lit*0.8,0.5); ctx.lineWidth=0.4; ctx.stroke(); }
    });
    const s=scene, P=s.panel, pl=s.plate, ztop=pl?pl.t:0;
    // labels on anchors
    if(st.show.labels) s.bolts.forEach(b=>{ const q=scr([b.x,b.y,ztop+1.6*(s.da||1.6)]); halo(String(b.id||''),q[0]+5,q[1]-4,'#0B2545','bold 11px Sarabun, sans-serif'); });
    // dimensions — v2.4: วางบนหน้าคอนกรีต (z=0) ตำแหน่งเดียวกับผัง 2D (ca1L/ca1R เหนือขอบบน, ca2T/ca2B ขวาของขอบขวา)
    if(st.show.dims){
      const o=Math.max(P.W,P.H)*0.07, E=s.edges;
      dimLine([-P.W/2,-P.H/2-o,0],[P.W/2,-P.H/2-o,0],`กว้าง ${P.W} cm (X)`,[-30,18]);
      dimLine([-P.W/2-o,-P.H/2,0],[-P.W/2-o,P.H/2,0],`ยาว ${P.H} cm (Y)`,[-92,0]);
      dimLine([-P.W/2,-P.H/2,0],[-P.W/2,-P.H/2,-P.ha],`ha ${P.ha} cm`,[-70,0]);
      if(E){
        dimLine([-P.W/2,P.H/2+o,0],[E.xmin,P.H/2+o,0],`ca1L=${(+E.ca1L).toFixed(1)}`,[-28,-8]);
        dimLine([E.xmax,P.H/2+o,0],[P.W/2,P.H/2+o,0],`ca1R=${(+E.ca1R).toFixed(1)}`,[-28,-8]);
        dimLine([P.W/2+o,P.H/2,0],[P.W/2+o,E.ymax,0],`ca2T=${(+E.ca2T).toFixed(1)}`,[8,4]);
        dimLine([P.W/2+o,E.ymin,0],[P.W/2+o,-P.H/2,0],`ca2B=${(+E.ca2B).toFixed(1)}`,[8,4]);
      }
      if(s.bolts.length){ const b=s.bolts[0]; dimLine([b.x,b.y,0],[b.x,b.y,-s.hef],`hef ${s.hef} cm`,[8,0]); }
      if(pl) halo(`แผ่นเหล็ก ${pl.B}×${pl.N}×${(pl.t*10).toFixed(0)} มม.`, ...(q=>[q[0]+6,q[1]-6])(scr([pl.cx-pl.B/2,pl.cy+pl.N/2,pl.t])),'#3b4a5e');
      if(s.member&&pl){ const mz=pl.t+(s.member.len||Math.max(20,s.member.d*1.4)); const q=scr([pl.cx+pl.B/2,pl.cy-pl.N/2,mz]); halo(memberLabel(s.member),q[0]+6,q[1]+14,'#46586e','bold 11px Sarabun, sans-serif'); }
    }
    // เส้นศูนย์กลาง X-X / Y-Y บนหน้าคอนกรีต (เหมือนผัง 2D)
    if(st.show.dims||st.show.labels){
      const e=Math.max(P.W,P.H)*0.04;
      [[[-P.W/2-e,0,0.03],[P.W/2+e,0,0.03],'X'],[[0,-P.H/2-e,0.03],[0,P.H/2+e,0.03],'Y']].forEach(([p0,p1,t])=>{
        const a=scr(p0),b=scr(p1); ctx.strokeStyle='rgba(192,57,43,.8)'; ctx.lineWidth=1.1; ctx.setLineDash([9,3,2,3]); ctx.beginPath(); ctx.moveTo(a[0],a[1]); ctx.lineTo(b[0],b[1]); ctx.stroke(); ctx.setLineDash([]);
        [a,b].forEach(q=>halo(t,q[0]+(t==='X'?(q===a?-14:5):-4),q[1]+(t==='Y'?(q===a?14:-5):4),'#111','bold 13px sans-serif'));
      });
    }
    // forces — v2.4: จุดเริ่ม = ศูนย์ถ่วงกลุ่ม Anchor, ความยาว 0.32·max(W,H) เหมือนผัง 2D
    if(st.show.forces && s.forces){
      const F=s.forces, cx=F.cx!=null?F.cx:(pl?pl.cx:0), cy=F.cy!=null?F.cy:(pl?pl.cy:0), Lr=Math.max(P.W,P.H)*0.32, DV={right:[1,0],left:[-1,0],up:[0,1],down:[0,-1]};
      const zt=ztop+0.5;
      if(F.N>0){ const a=scr([cx,cy,zt]), b=scr([cx,cy,zt+Lr]); const lab=`Nua = ${Math.round(F.N).toLocaleString()} kg`;
        if(Math.hypot(b[0]-a[0],b[1]-a[1])<14){ // มองตรงหน้า → สัญลักษณ์ ⊙ (พุ่งออกหาผู้ดู) เหมือนผัง 2D
          ctx.strokeStyle='#c0392b'; ctx.lineWidth=2; ctx.beginPath(); ctx.arc(a[0],a[1],9,0,7); ctx.stroke(); ctx.fillStyle='#c0392b'; ctx.beginPath(); ctx.arc(a[0],a[1],2.4,0,7); ctx.fill(); halo(lab+' ⊙',a[0]+13,a[1]-10,'#c0392b','bold 13px Sarabun, Segoe UI, sans-serif');
        } else arrow([cx,cy,zt],[cx,cy,zt+Lr],'#c0392b',lab); }
      if(F.all&&F.all.length) F.all.forEach((x,i)=>{ const d=DV[x.dir]||[1,0], L=Lr*(0.72+0.13*(i%3)); arrow([cx,cy,zt],[cx+d[0]*L,cy+d[1]*L,zt],'#1F6FEB',x.name); });
      else if(F.V>0){ const d=DV[F.dir]||[1,0];
        arrow([cx,cy,zt],[cx+d[0]*Lr,cy+d[1]*Lr,zt],'#1F6FEB',`Vua = ${Math.round(F.V).toLocaleString()} kg`); }
    }
    // axis triad
    const O=[54,h-40], ax=[[1,0,0,'X','#c0392b'],[0,1,0,'Y','#1a7f37'],[0,0,1,'Z (N)','#1F6FEB']];
    ax.forEach(([x,y,z,t,c])=>{ const r=rot([x,y,z]); const e=[O[0]+26*r.sx,O[1]-26*r.sy]; ctx.strokeStyle=c; ctx.lineWidth=2; ctx.beginPath(); ctx.moveTo(O[0],O[1]); ctx.lineTo(e[0],e[1]); ctx.stroke(); halo(t,e[0]+2,e[1]+4,c,'bold 11px sans-serif'); });
    if(s.title) halo(s.title,12,20,'#0B2545','bold 13px Sarabun, Segoe UI, sans-serif');
    { const hint=(typeof matchMedia==='function'&&matchMedia('(pointer:coarse)').matches)?'1 นิ้วหมุน · แตะค้างแล้วลาก=เลื่อน · 2 นิ้วซูม · แตะ=เลือก':'ลากหมุน · กดค้าง/คลิกขวาแล้วลาก=เลื่อน · ล้อซูม · ดับเบิลคลิก=แก้ไข'; halo(hint,w-12-ctx.measureText(hint).width,h-10,'#5a6472','11px Sarabun, sans-serif'); }
    /* v2.14.6 ป้ายค่าชิ้นที่เลือก (กระพริบพร้อมชิ้นส่วน) — ข้อความจาก api.selInfo(key) */
    if(SEL&&api.selInfo){ try{ selLabel(SEL,w,h); }catch(e){ console.error(e); } }
    // v2.5.3: ตารางฝังในภาพ (Design input + ผลตรวจ) — วาดลงบน canvas เป็นส่วนหนึ่งของภาพ
    try{ if(api.overlay) api._ovRows=api.overlay(ctx,w,h)||[]; }catch(e){ if(!(e instanceof ReferenceError)) console.error(e); }
  }

  /* ---------- interaction ---------- */
  let drag=null;
  canvas.style.touchAction='none'; canvas.style.cursor='grab';
  const P2=new Map(); let pinch=null;
  const pinchStart=()=>{ const a=[...P2.values()]; pinch={d:Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y)||1,cx:(a[0].x+a[1].x)/2,cy:(a[0].y+a[1].y)/2,zoom:st.zoom}; drag=null; };
  const pinchMove=()=>{ const a=[...P2.values()], d=Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y)||1, cx=(a[0].x+a[1].x)/2, cy=(a[0].y+a[1].y)/2;
    st.zoom=Math.max(0.3,Math.min(6,pinch.zoom*d/pinch.d)); st.panX+=cx-pinch.cx; st.panY+=cy-pinch.cy; pinch.cx=cx; pinch.cy=cy; draw(); };
  let holdT=0, heldPan=false; let down=null; // จุดกดล่าสุด → แยก 'คลิกเลือก' ออกจาก 'ลากหมุน'
  canvas.addEventListener('pointerdown',e=>{ down={x:e.clientX,y:e.clientY}; P2.set(e.pointerId,{x:e.clientX,y:e.clientY}); if(P2.size===2){ pinchStart(); canvas.setPointerCapture&&canvas.setPointerCapture(e.pointerId); return; } if(P2.size>2) return; drag={x:e.clientX,y:e.clientY,sx:e.clientX,sy:e.clientY,mv:false,pan:e.shiftKey||e.button===2||e.button===1}; heldPan=false; clearTimeout(holdT); /* v2.15.3 กดค้างแล้วลาก = เลื่อนรูปทั้งกรอบ (เมาส์ + นิ้ว) */ if(!drag.pan) holdT=setTimeout(()=>{ if(drag&&!drag.mv&&!drag.pan&&P2.size<2){ drag.pan=true; heldPan=true; canvas.style.cursor='move'; } },api.holdMs); canvas.setPointerCapture&&canvas.setPointerCapture(e.pointerId); canvas.style.cursor='grabbing'; });
  canvas.addEventListener('pointermove',e=>{ if(P2.has(e.pointerId)) P2.set(e.pointerId,{x:e.clientX,y:e.clientY}); if(pinch&&P2.size>=2){ pinchMove(); return; } if(!drag) return; if(!drag.pan&&!drag.mv){ if(Math.hypot(e.clientX-drag.sx,e.clientY-drag.sy)<6) return; drag.mv=true; clearTimeout(holdT); } const dx=e.clientX-drag.x, dy=e.clientY-drag.y; drag.x=e.clientX; drag.y=e.clientY;
    if(drag.pan){ st.panX+=dx; st.panY+=dy; } else { st.yaw-=dx*0.008; st.el=Math.max(-5*DEG,Math.min(90*DEG,st.el+dy*0.008)); } draw(); });
  const end=e=>{ clearTimeout(holdT); if(e&&e.pointerId!=null) P2.delete(e.pointerId); if(P2.size<2) pinch=null; drag=null; canvas.style.cursor='grab'; };
  canvas.addEventListener('pointerup',end); canvas.addEventListener('pointerleave',end); canvas.addEventListener('pointercancel',end);
  canvas.addEventListener('contextmenu',e=>e.preventDefault());
  canvas.addEventListener('wheel',e=>{ e.preventDefault(); st.zoom=Math.max(0.3,Math.min(6,st.zoom*(e.deltaY<0?1.12:1/1.12))); draw(); },{passive:false});
  /* v2.5.1 คลิก = เลือกชิ้นส่วน · ดับเบิลคลิก = เปิดหน้าแก้ไข (ที่ว่าง = รีเซ็ตมุมมอง) */
  function pickAt(cx,cy){ const r=canvas.getBoundingClientRect(), x=cx-r.left, y=cy-r.top;
    // ผ่านแรก: ชิ้นทึบก่อน (คลิกทะลุคอนกรีตโปร่งใสไปถึง Bolt/แผ่นได้) · ผ่านสอง: ชิ้นโปร่งใส
    for(const solid of [true,false]) for(let k=drawn.length-1;k>=0;k--){ const it=drawn[k]; if(!it.p.key||((it.p.alpha>=0.6)!==solid)) continue; const q=it.sp; let c=false;
      for(let i=0,j=q.length-1;i<q.length;j=i++){ if(((q[i][1]>y)!==(q[j][1]>y))&&(x<(q[j][0]-q[i][0])*(y-q[i][1])/((q[j][1]-q[i][1])||1e-9)+q[i][0])) c=!c; }
      if(c) return it.p.key; } return null; }
  canvas.addEventListener('click',e=>{ if(heldPan){ heldPan=false; return; } if(!down||Math.hypot(e.clientX-down.x,e.clientY-down.y)>5) return; const k=pickAt(e.clientX,e.clientY); if(api.onPick) api.onPick(k,e); });
  canvas.addEventListener('dblclick',e=>{ { const r=canvas.getBoundingClientRect(), x=e.clientX-r.left, y=e.clientY-r.top; const hit=(api._ovRows||[]).find(q=>x>=q.x&&x<=q.x+q.w&&y>=q.y&&y<=q.y+q.h); if(hit&&api.onOverlayDbl){ api.onOverlayDbl(hit,e); return; } }
    const k=pickAt(e.clientX,e.clientY); if(k&&api.onDbl){ api.onDbl(k,e); return; } if(api.onDblEmpty&&api.onDblEmpty(e)) return; api.setView('iso'); });

  const api={ holdMs:320, pan(dx,dy){ st.panX+=dx; st.panY+=dy; draw(); }, get panXY(){ return [st.panX,st.panY]; },
    setScene(sc){ scene=sc; if(sc){ const m=sc.mount==='floor'||sc.mount==='ceil'?sc.mount:'wall'; if(m!==st.mount){ st.mount=m; } } build(); draw(); },
    redraw(){ draw(); },
    overlay:null, onOverlayDbl:null, _ovRows:[],
    select(k){ st.sel=k||null; api._lblShown=null; draw(); if(st.sel) blinkStart(); },
    selInfo:null, _bk:0, _lblShown:null, get blinkOn(){ return api.blink===true&&!reduced()&&!!st.sel; }, get blinking(){ return bkRun; }, get selected(){ return st.sel||null; }, pick:pickAt, onPick:null, onDbl:null,
    // plan = มองตั้งฉากหน้าคอนกรีต (ตรงกับผัง 2D): wall → ด้านหน้า, floor → ด้านบน
    setView(v){ if(v==='plan') v=st.mount==='wall'?'front':st.mount==='ceil'?'bottom':'top'; if(st.mount==='ceil'&&v==='iso') v='isoU'; const V={iso:[-35,28],isoU:[-35,-28],bottom:[0,-90],top:[0,90],front:[0,0],side:[-90,0],back:[180,20]}[v]||[-35,28]; st.yaw=V[0]*DEG; st.el=V[1]*DEG; st.zoom=1; st.panX=0; st.panY=0; draw(); },
    toggle(k){ st.show[k]=!st.show[k]; build(); draw(); return st.show[k]; },
    get show(){ return Object.assign({},st.show); },
    get mount(){ return st.mount; },
    project:p=>scr(p).slice(0,2),
    toDataURL(){ return canvas.toDataURL('image/png'); },
    _state:st,
  };
  return api;
}
root.Anchor3D={create,memberFootprint,memberLabel};
})(typeof window!=='undefined'?window:globalThis);
