/* ==========================================================================
   ANCHOR 3D VIEWER v1.0 — ภาพ 3 มิติ แผ่นเหล็ก / Anchor / คอนกรีต (Canvas 2D ไม่ใช้ไลบรารีภายนอก)
   ใช้ซ้ำได้ในแอปอื่น: Anchor3D.create(canvas) → viewer.setScene(scene)
   scene = {
     panel:{W,H,ha},                         // คอนกรีต (cm) ศูนย์กลางที่ (0,0) ผิวบน z=0
     plate:{B,N,t,cx,cy}|null,                // แผ่นเหล็ก (B ตามแกน X, N ตามแกน Y)
     member:{type:'H'|'RHS'|'PIPE', d,bf,tw,tf, len, axis:'x'|'y'}|null, // ท่อนเหล็กบนแผ่น
     bolts:[{x,y,id}], hef, da, atype:'Adhesive'|'Castin'|'Mechanical', color:'#hex',
     forces:{N,V,dir:'left'|'right'|'up'|'down'}, title
   }
   ========================================================================== */
(function(root){
'use strict';
const DEG=Math.PI/180;
function hexRgb(h){ h=h.replace('#',''); if(h.length===3) h=h.split('').map(c=>c+c).join(''); const n=parseInt(h,16); return [(n>>16)&255,(n>>8)&255,n&255]; }
function shade(rgb,f,a){ const c=rgb.map(v=>Math.max(0,Math.min(255,Math.round(v*f)))); return `rgba(${c[0]},${c[1]},${c[2]},${a})`; }

function create(canvas, opts){
  opts=opts||{};
  const ctx=canvas.getContext&&canvas.getContext('2d');
  if(!ctx){ const noop=()=>{}; return {setScene:noop,redraw:noop,setView:noop,toggle:()=>true,toDataURL:()=>'',get show(){return {};}}; }
  const st={yaw:-35*DEG, el:28*DEG, zoom:1, panX:0, panY:0, show:{concrete:true, cone:true, dims:true, forces:true, labels:true, xray:true}};
  let scene=null, polys=[], bbox=null;

  /* ---------- geometry builders ---------- */
  function box(x0,x1,y0,y1,z0,z1,rgb,alpha,tag,stroke){
    const P=[[x0,y0,z0],[x1,y0,z0],[x1,y1,z0],[x0,y1,z0],[x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1]];
    const F=[[0,3,2,1],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]];
    F.forEach(f=>polys.push({pts:f.map(i=>P[i]),rgb,alpha,tag,stroke}));
  }
  function cyl(cx,cy,z0,z1,r,rgb,alpha,tag,nseg){
    nseg=nseg||12; const ring=(z)=>Array.from({length:nseg},(_,k)=>[cx+r*Math.cos(2*Math.PI*k/nseg),cy+r*Math.sin(2*Math.PI*k/nseg),z]);
    const a=ring(z0),b=ring(z1);
    for(let k=0;k<nseg;k++){ const k2=(k+1)%nseg; polys.push({pts:[a[k],a[k2],b[k2],b[k]],rgb,alpha,tag,stroke:false}); }
    polys.push({pts:a.slice().reverse(),rgb,alpha,tag}); polys.push({pts:b,rgb,alpha,tag});
  }
  function hexPrism(cx,cy,z0,z1,r,rgb,tag){ cyl(cx,cy,z0,z1,r,rgb,1,tag,6); }
  function extrude(outline,z0,z1,rgb,alpha,tag){ // outline: [[x,y]] convex pieces only
    const n=outline.length;
    for(let k=0;k<n;k++){ const p=outline[k],q=outline[(k+1)%n]; polys.push({pts:[[p[0],p[1],z0],[q[0],q[1],z0],[q[0],q[1],z1],[p[0],p[1],z1]],rgb,alpha,tag}); }
    polys.push({pts:outline.map(p=>[p[0],p[1],z0]).reverse(),rgb,alpha,tag}); polys.push({pts:outline.map(p=>[p[0],p[1],z1]),rgb,alpha,tag});
  }

  function build(){
    polys=[]; if(!scene) return;
    const s=scene, P=s.panel, W=P.W, H=P.H, ha=P.ha, hef=s.hef||10, da=s.da||1.6;
    const steel=[96,112,132], conc=[176,180,186];
    const acol=hexRgb(s.color||'#1F6FEB');
    // concrete block
    if(st.show.concrete) box(-W/2,W/2,-H/2,H/2,-ha,0,conc,st.show.xray?0.28:1,'concrete',true);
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
    if(pl){ const cx=pl.cx||0, cy=pl.cy||0; box(cx-pl.B/2,cx+pl.B/2,cy-pl.N/2,cy+pl.N/2,0,pl.t,steel,1,'plate',true); ztop=pl.t; }
    // member stub
    const m=s.member;
    if(m && pl){
      const cx=pl.cx||0, cy=pl.cy||0, z0=ztop, z1=ztop+(m.len||Math.max(20,m.d*1.4)); const ax=m.axis==='y';
      const R=(x0,x1,y0,y1)=> ax?[[cy+y0,cx+x0],[cy+y1,cx+x0],[cy+y1,cx+x1],[cy+y0,cx+x1]].map(p=>[p[1],p[0]]):[[cx+x0,cy+y0],[cx+x1,cy+y0],[cx+x1,cy+y1],[cx+x0,cy+y1]];
      const mc=[70,88,110];
      if(m.type==='H'||m.type==='C'){
        const d=m.d,bf=m.bf,tw=m.tw||0.6,tf=m.tf||0.9;
        // d along X (strong axis bending about Y), flanges parallel to Y
        if(m.type==='H'){ extrude(R(-d/2,-d/2+tf,-bf/2,bf/2),z0,z1,mc,1,'member'); extrude(R(d/2-tf,d/2,-bf/2,bf/2),z0,z1,mc,1,'member'); extrude(R(-d/2+tf,d/2-tf,-tw/2,tw/2),z0,z1,mc,1,'member'); }
        else { extrude(R(-d/2,-d/2+tf,-bf/2,bf/2),z0,z1,mc,1,'member'); extrude(R(d/2-tf,d/2,-bf/2,bf/2),z0,z1,mc,1,'member'); extrude(R(-d/2+tf,d/2-tf,-bf/2,-bf/2+tw),z0,z1,mc,1,'member'); }
      } else if(m.type==='RHS'){ const b=m.d,t=m.t||0.45;
        extrude(R(-b/2,b/2,-b/2,-b/2+t),z0,z1,mc,1,'member'); extrude(R(-b/2,b/2,b/2-t,b/2),z0,z1,mc,1,'member');
        extrude(R(-b/2,-b/2+t,-b/2+t,b/2-t),z0,z1,mc,1,'member'); extrude(R(b/2-t,b/2,-b/2+t,b/2-t),z0,z1,mc,1,'member');
      } else { cyl(cx,cy,z0,z1,(m.d||10)/2,mc,1,'member',20); }
    }
    // anchors
    s.bolts.forEach(b=>{
      const r=da/2, zb=-hef;
      cyl(b.x,b.y,zb,0,r,acol,1,'anchorB',10); cyl(b.x,b.y,0,ztop+1.4*da,r,acol,1,'anchor',10);
      if(s.atype==='Castin'){ hexPrism(b.x,b.y,zb-0.65*da,zb,0.95*da,acol,'anchorB'); }
      else if(s.atype==='Mechanical'){ cyl(b.x,b.y,zb,zb+Math.min(3*da,hef*0.35),r*1.25,acol.map(v=>v*0.8),1,'anchorB',10); }
      else { cyl(b.x,b.y,zb,-0.3,r*1.35,[150,160,175],0.45,'adhesive',10); }
      // washer + nut above plate
      cyl(b.x,b.y,ztop,ztop+0.25*da,1.0*da,[150,158,168],1,'nut',14);
      hexPrism(b.x,b.y,ztop+0.25*da,ztop+1.05*da,0.85*da,[120,128,140],'nut');
    });
    // bbox for fit
    const zt=ztop+(m&&pl?(m.len||Math.max(20,m.d*1.4)):Math.max(5,hef*0.3));
    bbox={x0:-W/2,x1:W/2,y0:-H/2,y1:H/2,z0:-ha,z1:zt};
  }

  /* ---------- projection ---------- */
  function rot(p){ const c=Math.cos(st.yaw),s=Math.sin(st.yaw); const x1=p[0]*c-p[1]*s, y1=p[0]*s+p[1]*c;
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
  function halo(text,x,y,color,font){ ctx.font=font||'bold 12px Sarabun, Segoe UI, sans-serif'; ctx.lineWidth=3.5; ctx.strokeStyle='rgba(255,255,255,.92)'; ctx.strokeText(text,x,y); ctx.fillStyle=color||'#13315C'; ctx.fillText(text,x,y); }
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
    const v=[-Math.sin(st.yaw)*Math.cos(st.el),-Math.cos(st.yaw)*Math.cos(st.el),Math.sin(st.el)];
    const P0=scene.panel, bc=[0,0,-P0.ha/2];
    const layer=it=>{ const t=it.p.tag;
      if(t==='concrete'){ const c=it.p.pts.reduce((a,q)=>[a[0]+q[0]/4,a[1]+q[1]/4,a[2]+q[2]/4],[0,0,0]); const o=[c[0]-bc[0],c[1]-bc[1],c[2]-bc[2]]; return (o[0]*v[0]+o[1]*v[1]+o[2]*v[2])>0?2:0; }
      if(t==='anchorB'||t==='adhesive'||t==='cone') return 1; return 3; };
    items.forEach(it=>it.L=layer(it));
    items.sort((A,B)=>A.L-B.L||A.d-B.d);
    items.forEach(({p,sp,lit})=>{
      ctx.beginPath(); sp.forEach((q,i)=>i?ctx.lineTo(q[0],q[1]):ctx.moveTo(q[0],q[1])); ctx.closePath();
      ctx.fillStyle=shade(p.rgb,lit,p.alpha); ctx.fill();
      if(p.stroke){ ctx.strokeStyle=typeof p.stroke==='string'?p.stroke:'rgba(40,55,75,.55)'; ctx.lineWidth=p.tag==='concrete'?1.1:0.8; ctx.stroke(); }
      else if(p.alpha>=1){ ctx.strokeStyle=shade(p.rgb,lit*0.8,0.5); ctx.lineWidth=0.4; ctx.stroke(); }
    });
    const s=scene, P=s.panel, pl=s.plate, ztop=pl?pl.t:0;
    // labels on anchors
    if(st.show.labels) s.bolts.forEach(b=>{ const q=scr([b.x,b.y,ztop+1.6*(s.da||1.6)]); halo(String(b.id||''),q[0]+5,q[1]-4,'#0B2545','bold 11px Sarabun, sans-serif'); });
    // dimensions
    if(st.show.dims){
      dimLine([-P.W/2,-P.H/2,-P.ha],[P.W/2,-P.H/2,-P.ha],`กว้าง ${P.W} cm`,[0,16]);
      dimLine([P.W/2,-P.H/2,-P.ha],[P.W/2,P.H/2,-P.ha],`ยาว ${P.H} cm`,[8,14]);
      dimLine([-P.W/2,-P.H/2,0],[-P.W/2,-P.H/2,-P.ha],`ha ${P.ha} cm`,[-70,0]);
      if(s.bolts.length){ const b=s.bolts[0]; dimLine([b.x,b.y,0],[b.x,b.y,-s.hef],`hef ${s.hef} cm`,[8,0]); }
      if(pl) halo(`แผ่นเหล็ก ${pl.B}×${pl.N}×${(pl.t*10).toFixed(0)} มม.`, ...(q=>[q[0]+6,q[1]-6])(scr([pl.cx-pl.B/2,pl.cy+pl.N/2,pl.t])),'#3b4a5e');
    }
    // forces
    if(st.show.forces && s.forces){
      const cx=pl?pl.cx:0, cy=pl?pl.cy:0, zt=(bbox.z1)+2, Lr=Math.max(P.W,P.H)*0.28;
      if(s.forces.N>0) arrow([cx,cy,zt],[cx,cy,zt+Lr],'#c0392b',`Nua = ${Math.round(s.forces.N).toLocaleString()} kg`);
      if(s.forces.V>0){ const d={right:[1,0],left:[-1,0],up:[0,1],down:[0,-1]}[s.forces.dir]||[1,0];
        const z=ztop+1; arrow([cx,cy,z],[cx+d[0]*Lr,cy+d[1]*Lr,z],'#1F6FEB',`Vua = ${Math.round(s.forces.V).toLocaleString()} kg`); }
    }
    // axis triad
    const O=[54,h-40], ax=[[1,0,0,'X','#c0392b'],[0,1,0,'Y','#1a7f37'],[0,0,1,'Z','#1F6FEB']];
    ax.forEach(([x,y,z,t,c])=>{ const r=rot([x,y,z]); const e=[O[0]+26*r.sx,O[1]-26*r.sy]; ctx.strokeStyle=c; ctx.lineWidth=2; ctx.beginPath(); ctx.moveTo(O[0],O[1]); ctx.lineTo(e[0],e[1]); ctx.stroke(); halo(t,e[0]+2,e[1]+4,c,'bold 11px sans-serif'); });
    if(s.title) halo(s.title,12,20,'#0B2545','bold 13px Sarabun, Segoe UI, sans-serif');
    { const hint=(typeof matchMedia==='function'&&matchMedia('(pointer:coarse)').matches)?'1 นิ้วหมุน · 2 นิ้วซูม/เลื่อน · แตะ 2 ครั้งรีเซ็ต':'ลากเมาส์เพื่อหมุน · ล้อเมาส์ซูม · Shift+ลากเลื่อน · ดับเบิลคลิกรีเซ็ต'; halo(hint,w-12-ctx.measureText(hint).width,h-10,'#5a6472','11px Sarabun, sans-serif'); }
  }

  /* ---------- interaction ---------- */
  let drag=null;
  canvas.style.touchAction='none'; canvas.style.cursor='grab';
  const P2=new Map(); let pinch=null;
  const pinchStart=()=>{ const a=[...P2.values()]; pinch={d:Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y)||1,cx:(a[0].x+a[1].x)/2,cy:(a[0].y+a[1].y)/2,zoom:st.zoom}; drag=null; };
  const pinchMove=()=>{ const a=[...P2.values()], d=Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y)||1, cx=(a[0].x+a[1].x)/2, cy=(a[0].y+a[1].y)/2;
    st.zoom=Math.max(0.3,Math.min(6,pinch.zoom*d/pinch.d)); st.panX+=cx-pinch.cx; st.panY+=cy-pinch.cy; pinch.cx=cx; pinch.cy=cy; draw(); };
  canvas.addEventListener('pointerdown',e=>{ P2.set(e.pointerId,{x:e.clientX,y:e.clientY}); if(P2.size===2){ pinchStart(); canvas.setPointerCapture&&canvas.setPointerCapture(e.pointerId); return; } if(P2.size>2) return; drag={x:e.clientX,y:e.clientY,pan:e.shiftKey||e.button===2}; canvas.setPointerCapture&&canvas.setPointerCapture(e.pointerId); canvas.style.cursor='grabbing'; });
  canvas.addEventListener('pointermove',e=>{ if(P2.has(e.pointerId)) P2.set(e.pointerId,{x:e.clientX,y:e.clientY}); if(pinch&&P2.size>=2){ pinchMove(); return; } if(!drag) return; const dx=e.clientX-drag.x, dy=e.clientY-drag.y; drag.x=e.clientX; drag.y=e.clientY;
    if(drag.pan){ st.panX+=dx; st.panY+=dy; } else { st.yaw-=dx*0.008; st.el=Math.max(-5*DEG,Math.min(90*DEG,st.el+dy*0.008)); } draw(); });
  const end=e=>{ if(e&&e.pointerId!=null) P2.delete(e.pointerId); if(P2.size<2) pinch=null; drag=null; canvas.style.cursor='grab'; };
  canvas.addEventListener('pointerup',end); canvas.addEventListener('pointerleave',end); canvas.addEventListener('pointercancel',end);
  canvas.addEventListener('contextmenu',e=>e.preventDefault());
  canvas.addEventListener('wheel',e=>{ e.preventDefault(); st.zoom=Math.max(0.3,Math.min(6,st.zoom*(e.deltaY<0?1.12:1/1.12))); draw(); },{passive:false});
  canvas.addEventListener('dblclick',()=>{ api.setView('iso'); });

  const api={
    setScene(sc){ scene=sc; build(); draw(); },
    redraw(){ draw(); },
    setView(v){ const V={iso:[-35,28],top:[0,90],front:[0,0],side:[-90,0],back:[180,20]}[v]||[-35,28]; st.yaw=V[0]*DEG; st.el=V[1]*DEG; st.zoom=1; st.panX=0; st.panY=0; draw(); },
    toggle(k){ st.show[k]=!st.show[k]; build(); draw(); return st.show[k]; },
    get show(){ return Object.assign({},st.show); },
    toDataURL(){ return canvas.toDataURL('image/png'); },
    _state:st,
  };
  return api;
}
root.Anchor3D={create};
})(typeof window!=='undefined'?window:globalThis);
