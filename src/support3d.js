/* ==========================================================================
   SUPPORT 3D VIEWER v2.2 — ภาพ 3 มิติของโครง Support (หน้าตัดจริงตามแกนหลัก/แกนรอง)
   แกนโลก: X = ตามแนวแขน (ระนาบวิเคราะห์), Z = ขึ้น, Y = ออกนอกระนาบ (ความกว้างผนัง)
   Support3D.create(canvas) → {setScene(scene), setView(v), redraw(), toDataURL()}
   Support3D.buildScene(cfg, an, pcs) → scene จากผลวิเคราะห์ SupportUI
   ========================================================================== */
(function(root){
'use strict';
const DEG=Math.PI/180;
const shade=(rgb,f,a)=>`rgba(${rgb.map(v=>Math.max(0,Math.min(255,Math.round(v*f)))).join(',')},${a})`;
let K=null; // v2.5.1 คีย์ชิ้นส่วนสำหรับเลือก (mem:T1 / plate:A)
const add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]], mul=(a,k)=>[a[0]*k,a[1]*k,a[2]*k];

/* กล่องเอียงตามแกน (O + e·s + U·u + V·v) */
function obox(polys,O,e,U,V,s0,s1,u0,u1,v0,v1,rgb,alpha,tag){
  const P=(s,u,v)=>add(add(add(O,mul(e,s)),mul(U,u)),mul(V,v));
  const c=[P(s0,u0,v0),P(s1,u0,v0),P(s1,u1,v0),P(s0,u1,v0),P(s0,u0,v1),P(s1,u0,v1),P(s1,u1,v1),P(s0,u1,v1)];
  [[0,3,2,1],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]].forEach(f=>polys.push({pts:f.map(i=>c[i]),rgb,alpha,tag,key:K}));
}
/* ชิ้นส่วนเป็นชุดสี่เหลี่ยมในหน้าตัด [u0,u1,v0,v1] — u = ทิศความลึก d, v = ทิศความกว้าง bf */
function secRects(s){
  const r=[];
  if(s.type==='H'){ const d=s.d,b=s.bf,tf=s.tf,tw=s.tw; r.push([-d/2,-d/2+tf,-b/2,b/2],[d/2-tf,d/2,-b/2,b/2],[-d/2+tf,d/2-tf,-tw/2,tw/2]); }
  else if(s.type==='C'){ const d=s.d,b=s.bf,tf=s.tf,tw=s.tw; r.push([-d/2,-d/2+tf,-b/2,b/2],[d/2-tf,d/2,-b/2,b/2],[-d/2+tf,d/2-tf,-b/2,-b/2+tw]); }
  else if(s.type==='RHS'){ const b=s.d,t=s.t; r.push([-b/2,-b/2+t,-b/2,b/2],[b/2-t,b/2,-b/2,b/2],[-b/2+t,b/2-t,-b/2,-b/2+t],[-b/2+t,b/2-t,b/2-t,b/2]); }
  else if(s.type==='L'){ const b=s.b,t=s.t; r.push([-b/2,b/2,-b/2,-b/2+t],[-b/2,-b/2+t,-b/2+t,b/2]); }
  else { const d=s.dia||s.d||1.2; r.push([-d/2,d/2,-d/2*0.42,d/2*0.42],[-d/2*0.42,d/2*0.42,-d/2,d/2]); }
  return r;
}

function buildScene(cfg,an,pcs){
  const md=an.model, nd=id=>md.nodes.find(n=>n.id===id), wall=md.plates.some(p=>p.face==='wall');
  const xs=md.nodes.map(n=>n.x), ys=md.nodes.map(n=>n.y);
  const ext={x0:Math.min(...xs),x1:Math.max(...xs),z0:Math.min(...ys),z1:Math.max(...ys)};
  const members=md.members.map(m=>({id:m.id,a:nd(m.i),b:nd(m.j),sec:m.sec,group:m.group,axis:(m.sec&&m.sec.axis)||'major'}));
  const plates=(pcs||[]).map(p=>({node:p.at||nd(p.node),face:p.face,B:p.pl.B,N:p.pl.N,tp:p.pl.tp,ed:p.pl.ed,ed2:p.pl.ed2,nPerRow:p.pl.nPerRow,bn:p.pl.bn||null,hef:p.pl.ad?p.pl.ad.hef:12,label:p.node}));
  /* v2.9.12 แท่นคอนกรีต/ชิ้นส่วนรองรับรายจุดตามชนิดจุดยึด (ผนัง/พื้น/คาน/เสา คสล. หรือเหล็ก) ขนาดตามค่าที่ป้อน → ดับเบิลคลิกเปิด popup แก้จุดยึด */
  const SE=root.SupportEngine||{};
  const mounts=(md.plates||[]).map((pl,i)=>{ const m=pl.mnt||{type:'rcWall'}, P=i===0?cfg.plate:Object.assign({},cfg.plate,cfg.plate2||{}), N=(P&&P.N)||30, sc=(SE.SECTIONS||{})[m.sec];
    return {k:i,face:pl.face,node:nd(pl.node),type:m.type||'rcWall',pos:m.pos,b:+m.b||20,h:+m.h||40,t:m.type==='rcWall'?(+m.t||+cfg.ha||20):0,
      yt:m.type==='rcBeam'&&SE.beamYt?SE.beamYt(m,N):0,sec:sc?{d:sc.d,bf:sc.bf,tw:sc.tw,tf:sc.tf,name:sc.name||m.sec}:null,fc:SE.fcOf?SE.fcOf(m,cfg):cfg.fc,name:SE.mountName?SE.mountName(m):'',rc:(!m.type||/^rc/.test(m.type))&&root.SupportRC&&root.SupportRC.rebarFor?root.SupportRC.rebarFor(pl.node,m,pl.face):null}; });
  return {wall,ext,members,plates,mounts,loads:md.loadNodes,nodes:md.nodes,title:'ภาพ 3D โครง Support — '+(cfg.tplName||cfg.tpl)};
}

/* v2.9.11 จุด Anchor บนแผ่น [b ตามแนว B, n ตามแนว N] — ผังจริงจากแบบรอยต่อหน้า Anchor หรือผัง 2 แถวมาตรฐาน */
function pts(p){ if(p.bn&&p.bn.length) return p.bn.map(q=>[+q[0],+q[1]]);
  const rows=[-(p.N/2-p.ed),p.N/2-p.ed], nC=Math.max(1,p.nPerRow|0), sp=p.B/2-p.ed2, o=[];
  rows.forEach(n=>Array.from({length:nC},(_,k)=>nC===1?0:-sp+2*sp*k/(nC-1)).forEach(b=>o.push([b,n]))); return o; }
function create(canvas){
  const ctx=canvas.getContext&&canvas.getContext('2d');
  if(!ctx){ const noop=()=>{}; return {setScene:noop,redraw:noop,setView:noop,toDataURL:()=>'',polys:()=>[]}; }
  const st={yaw:-38*DEG,el:22*DEG,zoom:1,panX:0,panY:0};
  let scene=null, polys=[], bbox=null, labels=[], drawn=[];

  /* v2.15.0 วาดเหล็กเสริมในกล่องคอนกรีต B=[x0,x1,y0,y1,z0,z1] จากข้อมูลชิ้นส่วน q.rc.m (SupportRC) */
  const RB={main:[200,32,52],tie:[230,128,22],dist:[236,150,40]};
  function rebar3(q,B){
    const r=q.rc; let m=r&&r.m; if(!m||!m.bars) return; const RC=root.SupportRC||{};
    K='rc:'+(q.node&&q.node.id!=null?q.node.id:q.k);
    const lo=[B[0],B[2],B[4]], hi=[B[1],B[3],B[5]], D=[0,1,2].map(i=>hi[i]-lo[i]);
    const box=(rg,rgb)=>obox(polys,[0,0,0],[1,0,0],[0,1,0],[0,0,1],rg[0][0],rg[0][1],rg[1][0],rg[1][1],rg[2][0],rg[2][1],rgb,1,'rebar');
    const seg=(ax,a0,a1,c,w,rgb)=>{ const rg=[0,1,2].map(i=>i===ax?[a0,a1]:[c[i]-w/2,c[i]+w/2]); box(rg,rgb); };
    const cov=Math.max(1.5,+m.cov||4), ly=li=>{ try{ return RC.layerY?RC.layerY(m,li):cov+(m.bars[li].db||1)/2; }catch(e){ return cov+1; } };
    if((m.type==='col'||m.type==='beam')&&D[2]<Math.max(D[0],D[1])*0.6&&q.face==='ceil'&&q.type!=='rcBeam'&&RC.newMember) m=RC.newMember('slab',{h:D[2]});   /* จุดยึดใต้ท้องพื้น แสดงเป็นพื้น → เหล็กตะแกรงพื้น */
    if(m.type==='slab'||m.type==='wall'){
      const th=D.indexOf(Math.min(...D)), main=th===2?0:2, dist=1;
      m.bars.forEach((L,li)=>{ if(!(L.s>0&&L.db>0)) return;
        const off=Math.min(ly(li),D[th]/2-0.3), pos=L.face==='top'?hi[th]-off:lo[th]+off, al=L.dir==='main'?main:dist, ac=al===main?dist:main;
        const w=D[ac]-2*cov; if(w<=0) return; let n=Math.floor(w/L.s)+1; const st=n>24?w/23:L.s; n=Math.min(n,24);
        const c0=lo[ac]+cov+(w-(n-1)*st)/2, db=Math.max(0.6,+L.db);
        for(let k=0;k<n;k++){ const c=[0,0,0]; c[ac]=c0+k*st; c[th]=pos; seg(al,lo[al]+cov,hi[al]-cov,c,db,L.dir==='main'?RB.main:RB.dist); } });
      return; }
    // เสา / คาน: แกนยาว = แกนที่ยาวที่สุดของกล่อง (คาน = Y · เสา = Z)
    const lg=m.type==='col'?2:(D[1]>=D[0]&&D[1]>=D[2]?1:D.indexOf(Math.max(...D)));
    const rest=[0,1,2].filter(i=>i!==lg), hA=m.type==='beam'&&rest.includes(2)?2:rest.reduce((a,i)=>Math.abs(D[i]-(+m.h||D[i]))<Math.abs(D[a]-(+m.h||D[a]))?i:a,rest[0]), bA=rest.find(i=>i!==hA);
    const sb=D[bA]/(+m.b||D[bA]), sh=D[hA]/(+m.h||D[hA]), e0=lo[lg]+cov, e1=hi[lg]-cov; if(e1<=e0) return;
    const pts=RC.barPts?RC.barPts(m):[];
    pts.forEach(p=>{ const c=[0,0,0]; c[bA]=lo[bA]+p.x*sb; c[hA]=hi[hA]-p.y*sh; seg(lg,e0,e1,c,Math.max(0.6,+p.db||1.2),RB.main); });
    const S=m.st; if(S&&S.s>0&&S.db>0){ const sd=Math.max(0.45,+S.db), cb=cov*sb, ch=cov*sh, b0=lo[bA]+cb, b1=hi[bA]-cb, h0=lo[hA]+ch, h1=hi[hA]-ch; if(b1<=b0||h1<=h0) return;
      const len=e1-e0; let n=Math.floor(len/S.s)+1; const st=n>40?len/39:S.s; n=Math.min(n,40); const a0=e0+(len-(n-1)*st)/2;
      for(let k=0;k<n;k++){ const a=a0+k*st, A=[a-sd/2,a+sd/2];
        const ring=(ax,c0,c1,fixAx,fv)=>{ const rg=[0,0,0]; rg[lg]=A; rg[ax]=[c0,c1]; rg[fixAx]=[fv-sd/2,fv+sd/2]; box(rg,RB.tie); };
        ring(bA,b0,b1,hA,h0); ring(bA,b0,b1,hA,h1); ring(hA,h0,h1,bA,b0); ring(hA,h0,h1,bA,b1); } }
  }
  function build(){
    polys=[]; labels=[]; if(!scene) return;
    const s=scene, E=s.ext, span=Math.max(40,E.x1-E.x0,E.z1-E.z0), Wy=Math.max(60,span*0.55);
    const conc=[180,186,192], steel={arm:[38,70,110],post:[30,58,96],brace:[198,146,20],rod:[92,100,112]};
    // ผนัง / พื้น
    let cb=null; const grow=(x0,x1,y0,y1,z0,z1)=>{ cb=cb?{x0:Math.min(cb.x0,x0),x1:Math.max(cb.x1,x1),y0:Math.min(cb.y0,y0),y1:Math.max(cb.y1,y1),z0:Math.min(cb.z0,z0),z1:Math.max(cb.z1,z1)}:{x0,x1,y0,y1,z0,z1}; };
    let lastB=null; const rcQ=[]; const bx=(x0,x1,y0,y1,z0,z1,rgb,al)=>{ obox(polys,[0,0,0],[1,0,0],[0,1,0],[0,0,1],x0,x1,y0,y1,z0,z1,rgb,al,'conc'); grow(x0,x1,y0,y1,z0,z1); lastB=[x0,x1,y0,y1,z0,z1]; };
    if(!(s.mounts&&s.mounts.length)){ K='mount:0';   // v2.9.9 คลิกคอนกรีตใน 3D = เลือกจุดยึด A → แก้ค่าได้
      if(s.wall) bx(-18,0,-Wy/2,Wy/2,E.z0-25,E.z1+25,conc,0.55); else bx(E.x0-35,E.x1+35,-Wy/2,Wy/2,-15,0,conc,0.55); }
    else { let slab=false; const stl=[150,162,178], zlo=E.z0-30, zhi=E.z1+30;
      s.mounts.forEach(q=>{ K='mount:'+q.k; const n=q.node; if(!n) return; const top=q.face!=='wall', b=q.b, h=q.h, S=q.sec||{d:20,bf:10,tw:0.6,tf:0.9}; let lab='', lp=null;
        /* v2.10.0 ยึดใต้พื้น/ใต้คาน (แบบ 7, 8): คอนกรีตอยู่เหนือจุดยึด */
        if(q.face==='ceil'){ if(q.type==='rcBeam'){ bx(n.x-b/2,n.x+b/2,-Wy/2,Wy/2,n.y,n.y+h,conc,0.55); lp=[n.x+b/2,-Wy/2,n.y+h]; lab=`คาน คสล. ${b}×${h} cm (ยึดใต้ท้องคาน)`; }
          else if(q.type==='stBeam'){ bx(n.x-S.bf/2,n.x+S.bf/2,-Wy/2,Wy/2,n.y,n.y+S.tf,stl,0.85); bx(n.x-S.bf/2,n.x+S.bf/2,-Wy/2,Wy/2,n.y+S.d-S.tf,n.y+S.d,stl,0.85); bx(n.x-S.tw/2,n.x+S.tw/2,-Wy/2,Wy/2,n.y+S.tf,n.y+S.d-S.tf,stl,0.85); lp=[n.x+S.bf/2,-Wy/2,n.y+S.d]; lab=`คานเหล็ก ${S.name||''} (แขวนใต้ปีก)`; }
          else { if(slab) return; slab=true; const t=Math.min(Math.max(q.t,8),80); bx(E.x0-35,E.x1+35,-Wy/2,Wy/2,n.y,n.y+t,conc,0.55); lp=[E.x0-35,-Wy/2,n.y+t]; lab=`ท้องพื้น คสล. หนา ${q.t} cm`; }
          if(lab&&lp&&q.type.startsWith('rc')&&lastB) rcQ.push({q,B:lastB});
          if(lab&&lp) labels.push({p:lp,t:lab+(q.type.startsWith('rc')||q.type==='rcWall'?` · f'c ${q.fc} ksc`:'')+' (ดับเบิลคลิกแก้)',c:'#5a6472'}); return; }
        if(q.type==='rcWall'){ if(slab) return; slab=true; const t=Math.min(Math.max(q.t,8),80);
          if(!top){ bx(n.x-t,n.x,-Wy/2,Wy/2,zlo,zhi,conc,0.55); lp=[n.x-t/2,-Wy/2,zhi]; lab=`${q.name} หนา ${q.t} cm`; } else { bx(E.x0-35,E.x1+35,-Wy/2,Wy/2,n.y-t,n.y,conc,0.55); lp=[E.x0-35,-Wy/2,n.y]; lab=`${q.name} หนา ${q.t} cm`; } }
        else if(q.type==='rcBeam'){ if(!top){ const zT=n.y+q.yt; bx(n.x-b,n.x,-Wy/2,Wy/2,zT-h,zT,conc,0.55); lp=[n.x-b/2,-Wy/2,zT-h]; } else { bx(n.x-b/2,n.x+b/2,-Wy/2,Wy/2,n.y-h,n.y,conc,0.55); lp=[n.x+b/2,-Wy/2,n.y-h]; } lab=`คาน คสล. ${b}×${h} cm`; }
        else if(q.type==='rcCol'){ if(!top){ bx(n.x-h,n.x,-b/2,b/2,Math.min(zlo,n.y-60),Math.max(zhi,n.y+60),conc,0.55); lp=[n.x-h,-b/2,Math.min(zlo,n.y-60)]; } else { bx(n.x-b/2,n.x+b/2,-h/2,h/2,n.y-80,n.y,conc,0.55); lp=[n.x+b/2,-h/2,n.y-80]; } lab=`เสา คสล. ${b}×${h} cm`; }
        else if(q.type==='stBeam'){ if(!top){ const xw=n.x-S.tw/2; bx(xw-S.bf/2,xw+S.bf/2,-Wy/2,Wy/2,n.y+S.d/2-S.tf,n.y+S.d/2,stl,0.85); bx(xw-S.bf/2,xw+S.bf/2,-Wy/2,Wy/2,n.y-S.d/2,n.y-S.d/2+S.tf,stl,0.85); bx(n.x-S.tw,n.x,-Wy/2,Wy/2,n.y-S.d/2+S.tf,n.y+S.d/2-S.tf,stl,0.85); lp=[xw,-Wy/2,n.y-S.d/2]; }
          else { bx(n.x-S.bf/2,n.x+S.bf/2,-Wy/2,Wy/2,n.y-S.tf,n.y,stl,0.85); bx(n.x-S.bf/2,n.x+S.bf/2,-Wy/2,Wy/2,n.y-S.d,n.y-S.d+S.tf,stl,0.85); bx(n.x-S.tw/2,n.x+S.tw/2,-Wy/2,Wy/2,n.y-S.d+S.tf,n.y-S.tf,stl,0.85); lp=[n.x+S.bf/2,-Wy/2,n.y-S.d]; } lab=`คานเหล็ก ${S.name||''}`; }
        else { const z0=top?n.y-80:Math.min(zlo,n.y-60), z1=top?n.y:Math.max(zhi,n.y+60);
          if(!top){ bx(n.x-S.tf,n.x,-S.bf/2,S.bf/2,z0,z1,stl,0.85); bx(n.x-S.d,n.x-S.d+S.tf,-S.bf/2,S.bf/2,z0,z1,stl,0.85); bx(n.x-S.d+S.tf,n.x-S.tf,-S.tw/2,S.tw/2,z0,z1,stl,0.85); lp=[n.x-S.d,-S.bf/2,z0]; }
          else { bx(n.x-S.d/2,n.x-S.d/2+S.tf,-S.bf/2,S.bf/2,z0,z1,stl,0.85); bx(n.x+S.d/2-S.tf,n.x+S.d/2,-S.bf/2,S.bf/2,z0,z1,stl,0.85); bx(n.x-S.d/2+S.tf,n.x+S.d/2-S.tf,-S.tw/2,S.tw/2,z0,z1,stl,0.85); lp=[n.x+S.d/2,-S.bf/2,z0]; } lab=`เสาเหล็ก ${S.name||''}`; }
        if(lab&&lp&&q.type.startsWith('rc')&&lastB) rcQ.push({q,B:lastB});
        if(lab&&lp) labels.push({p:lp,t:lab+(q.type.startsWith('rc')?` · f'c ${q.fc} ksc`:'')+' (ดับเบิลคลิกแก้)',c:'#5a6472'}); }); }
    s.cb=cb;
    /* v2.15.0 เหล็กเสริมในชิ้นส่วนรองรับ คสล. (เสา·คาน: เหล็กเมน+เหล็กปลอก · พื้น·ผนัง: ตะแกรงเหล็กบน/ล่าง) ตามที่ออกแบบใน popup — ดับเบิลคลิกเหล็ก = เปิด popup แก้ชิ้นนั้น */
    if(s.rebar!==false) rcQ.forEach(({q,B})=>{ try{ rebar3(q,B); }catch(e){} });
    // แผ่นเหล็ก + Anchor
    s.plates.forEach(p=>{
      const n=p.node, O=[n.x,0,n.y]; K='plate:'+p.label;
      if(p.face==='wall'){ // แผ่นในระนาบ Y–Z ที่ x=0..tp, B ตาม Y, N ตาม Z
        obox(polys,O,[1,0,0],[0,1,0],[0,0,1],0,p.tp,-p.B/2,p.B/2,-p.N/2,p.N/2,[120,132,148],1,'plate');
        pts(p).forEach(([y,z])=>{
          obox(polys,add(O,[0,y,z]),[1,0,0],[0,1,0],[0,0,1],-(p.hef||12),p.tp+1.6,-0.6,0.6,-0.6,0.6,[31,111,235],1,'anc');
          obox(polys,add(O,[0,y,z]),[1,0,0],[0,1,0],[0,0,1],p.tp,p.tp+0.9,-1.4,1.4,-1.4,1.4,[110,118,130],1,'nut'); });
      } else if(p.face==='ceil'){ // v2.10.0 แผ่นยึดใต้ท้องพื้น z=−tp..0 · Anchor ฝังขึ้นในพื้น
        obox(polys,O,[1,0,0],[0,1,0],[0,0,1],-p.N/2,p.N/2,-p.B/2,p.B/2,-p.tp,0,[120,132,148],1,'plate');
        pts(p).forEach(([y,x])=>{
          obox(polys,add(O,[x,y,0]),[1,0,0],[0,1,0],[0,0,1],-0.6,0.6,-0.6,0.6,-p.tp-1.6,(p.hef||12),[31,111,235],1,'anc');
          obox(polys,add(O,[x,y,0]),[1,0,0],[0,1,0],[0,0,1],-1.4,1.4,-1.4,1.4,-p.tp-0.9,-p.tp,[110,118,130],1,'nut'); });
      } else { // แผ่นฐานบนพื้น z=0..tp, N ตาม X, B ตาม Y
        obox(polys,O,[1,0,0],[0,1,0],[0,0,1],-p.N/2,p.N/2,-p.B/2,p.B/2,0,p.tp,[120,132,148],1,'plate');
        pts(p).forEach(([y,x])=>{
          obox(polys,add(O,[x,y,0]),[1,0,0],[0,1,0],[0,0,1],-0.6,0.6,-0.6,0.6,-(p.hef||12),p.tp+1.6,[31,111,235],1,'anc');
          obox(polys,add(O,[x,y,0]),[1,0,0],[0,1,0],[0,0,1],-1.4,1.4,-1.4,1.4,p.tp,p.tp+0.9,[110,118,130],1,'nut'); });
      }
    });
    // ชิ้นส่วนเหล็ก — หน้าตัดจริง หมุนตามแกนหลัก/แกนรอง
    s.members.forEach(m=>{
      const a=[m.a.x,0,m.a.y], b=[m.b.x,0,m.b.y], L=Math.hypot(b[0]-a[0],b[2]-a[2])||1, e=[(b[0]-a[0])/L,0,(b[2]-a[2])/L];
      const nIn=[-e[2],0,e[0]], nOut=[0,1,0];      // นอร์มอลในระนาบ / ออกนอกระนาบ
      const major=m.axis!=='minor';
      const U=major?nIn:nOut, V=major?nOut:nIn;  // แกนหลัก: ความลึก d อยู่ในระนาบดัด ; แกนรอง: หมุน 90°
      const rgb=steel[m.group]||steel.arm; K='mem:'+m.id;
      // ร่นปลายเล็กน้อยไม่ให้ทะลุแผ่น
      const s0=0.4, s1=L-0.4;
      secRects(m.sec).forEach(([u0,u1,v0,v1])=>obox(polys,a,e,U,V,s0,s1,u0,u1,v0,v1,rgb,1,'mem'));
      const mid=add(a,mul(e,L/2)), lift=(m.sec.d||m.sec.b||m.sec.dia||5)/2+6;
      labels.push({p:add(mid,mul(nIn,lift)),t:`${m.id}: ${m.sec.name}${(m.sec.type==='H'||m.sec.type==='C')?(major?' · แกนหลัก':' · แกนรอง'):''}`,c:'#0B2545'});
    });
    K=null;
    s.nodes.forEach(n=>labels.push({p:[n.x,0,n.y],t:n.id,c:'#C69214',node:true}));
    if(!s.ov) Object.entries(s.loads||{}).forEach(([k,id])=>{ const n=s.nodes.find(q=>q.id===id); if(n) labels.push({arrow:true,p:[n.x,0,n.y],t:k}); });
    bbox={x0:Math.min(s.wall?-18:E.x0-35,E.x0),x1:E.x1+(s.wall?10:35),y0:-Wy/2,y1:Wy/2,z0:s.wall?E.z0-25:-15,z1:E.z1+(s.wall?25:20)};
    if(s.cb){ const c=s.cb; bbox={x0:Math.min(c.x0,E.x0-5),x1:Math.max(c.x1,E.x1+10),y0:Math.min(c.y0,-Wy/2),y1:Math.max(c.y1,Wy/2),z0:Math.min(c.z0,E.z0-10),z1:Math.max(c.z1,E.z1+10)}; }
    if(s.ov){ const g=(s.ov.span||span)*0.24; bbox.x0-=g*0.4; bbox.x1+=g; bbox.z0-=g; bbox.z1+=g; }
  }
  function rot(p){ const c=Math.cos(st.yaw),s=Math.sin(st.yaw); const x1=p[0]*c-p[1]*s, y1=p[0]*s+p[1]*c;
    const ce=Math.cos(st.el), se=Math.sin(st.el); return {sx:x1, sy:p[2]*ce+y1*se, d:-y1*ce+p[2]*se}; }
  let sc=1,ox=0,oy=0;
  function fit(w,h){ const cs=[]; [bbox.x0,bbox.x1].forEach(x=>[bbox.y0,bbox.y1].forEach(y=>[bbox.z0,bbox.z1].forEach(z=>cs.push(rot([x,y,z])))));
    const X=cs.map(c=>c.sx),Y=cs.map(c=>c.sy), w0=Math.max(...X)-Math.min(...X)||1, h0=Math.max(...Y)-Math.min(...Y)||1;
    sc=Math.min((w-60)/w0,(h-60)/h0)*st.zoom; ox=w/2-sc*(Math.max(...X)+Math.min(...X))/2+st.panX; oy=h/2+sc*(Math.max(...Y)+Math.min(...Y))/2+st.panY; }
  const scr=p=>{ const r=rot(p); return [ox+sc*r.sx, oy-sc*r.sy, r.d]; };
  function halo(t,x,y,c,f){ if(typeof window!=='undefined'&&window.I18N&&window.I18N.tr) t=window.I18N.tr(t); ctx.font=f||'bold 12px Sarabun, Segoe UI, sans-serif'; ctx.lineWidth=3.5; ctx.strokeStyle='rgba(255,255,255,.92)'; ctx.strokeText(t,x,y); ctx.fillStyle=c||'#13315C'; ctx.fillText(t,x,y); }
  function draw(){
    const dpr=root.devicePixelRatio||1, w=canvas.clientWidth||640, h=canvas.clientHeight||430;
    if(canvas.width!==Math.round(w*dpr)||canvas.height!==Math.round(h*dpr)){ canvas.width=Math.round(w*dpr); canvas.height=Math.round(h*dpr); }
    ctx.setTransform(dpr,0,0,dpr,0,0);
    const g=ctx.createLinearGradient(0,0,0,h); g.addColorStop(0,'#f7fbf8'); g.addColorStop(1,'#e3efe7'); ctx.fillStyle=g; ctx.fillRect(0,0,w,h);
    if(!scene){ halo('กดคำนวณเพื่อแสดงภาพ 3D',20,30,'#c0392b'); return; }
    fit(w,h); const Ld=[0.4,-0.5,0.77];
    const items=polys.map(p=>{ const sp=p.pts.map(scr), d=sp.reduce((s,q)=>s+q[2],0)/sp.length;
      const a=p.pts[0],b=p.pts[1],c=p.pts[2], u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]], v=[c[0]-a[0],c[1]-a[1],c[2]-a[2]];
      let n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]]; const nl=Math.hypot(...n)||1;
      return {p,sp,d,lit:0.6+0.4*Math.abs((n[0]*Ld[0]+n[1]*Ld[1]+n[2]*Ld[2])/nl),L:p.tag==='conc'?0:1}; });
    items.sort((A,B)=>A.L-B.L||A.d-B.d);
    drawn=items; let MS=[]; try{ MS=api.msel||[]; }catch(_){} const SEL=st.sel||(MS.length?MS[MS.length-1]:null), PINK=[224,33,138];
    items.forEach(({p,sp,lit})=>{ ctx.beginPath(); sp.forEach((q,i)=>i?ctx.lineTo(q[0],q[1]):ctx.moveTo(q[0],q[1])); ctx.closePath();
      if(SEL){ const on=p.key===SEL||MS.includes(p.key); ctx.fillStyle=on?shade([190,24,93],0.75+0.35*lit,1):shade(p.rgb.map(v=>Math.round(v+(255-v)*0.55)),lit,p.alpha*0.2); ctx.fill();   /* v2.15.0 ชิ้นที่เลือกสีเข้มนิ่ง · ชิ้นอื่นจางเบา */
        ctx.strokeStyle=on?'#8a0f52':'rgba(60,70,80,.15)'; ctx.lineWidth=on?0.9:0.5; ctx.stroke(); return; }
      ctx.fillStyle=shade(p.rgb,lit,p.alpha); ctx.fill(); ctx.strokeStyle=p.tag==='conc'?'rgba(60,70,80,.35)':shade(p.rgb,lit*0.7,0.7); ctx.lineWidth=p.tag==='conc'?1:0.5; ctx.stroke(); });
    labels.forEach(l=>{ const q=scr(l.p);
      if(l.arrow){ ctx.strokeStyle='#c0392b'; ctx.fillStyle='#c0392b'; ctx.lineWidth=2.6; ctx.beginPath(); ctx.moveTo(q[0],q[1]-60); ctx.lineTo(q[0],q[1]-10); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(q[0],q[1]-4); ctx.lineTo(q[0]-5,q[1]-14); ctx.lineTo(q[0]+5,q[1]-14); ctx.closePath(); ctx.fill(); halo(l.t,q[0]+6,q[1]-48,'#c0392b'); }
      else if(l.node) halo(l.t,q[0]+6,q[1]+14,l.c,'bold 13px sans-serif'); else halo(l.t,q[0]+4,q[1],l.c,'bold 11px Sarabun, sans-serif'); });
    const O=[46,h-34]; [[1,0,0,'X','#c0392b'],[0,1,0,'Y','#1a7f37'],[0,0,1,'Z','#1F6FEB']].forEach(([x,y,z,t,c])=>{ const r=rot([x,y,z]); const e=[O[0]+24*r.sx,O[1]-24*r.sy];
      ctx.strokeStyle=c; ctx.lineWidth=2; ctx.beginPath(); ctx.moveTo(O[0],O[1]); ctx.lineTo(e[0],e[1]); ctx.stroke(); halo(t,e[0]+2,e[1]+4,c,'bold 11px sans-serif'); });
    if(scene.ov) drawOv(scene.ov);
    if(scene.title) halo(scene.title,12,20,'#0B2545','bold 13px Sarabun, Segoe UI, sans-serif');
    const hint=(root.matchMedia&&root.matchMedia('(pointer:coarse)').matches)?'1 นิ้วหมุน · แตะค้างแล้วลาก=เลื่อน · 2 นิ้วซูม · แตะ=เลือก':'ลากหมุน · กดค้าง/คลิกขวาแล้วลาก=เลื่อน · ล้อซูม · ดับเบิลคลิก=แก้ไข'; ctx.font='11px Sarabun, sans-serif'; halo(hint,w-12-ctx.measureText(hint).width,h-10,'#5a6472','11px Sarabun, sans-serif');
  }
  /* v2.9.8 ซ้อนผลวิเคราะห์ในระนาบดัด (y = 0): ไดอะแกรม M V N · รูปโก่ง · ลูกศรแรงตามทิศจริง + ค่า · Reaction
     พิกัดแบบจำลอง (x, y) → โลก [x, 0, y] ; ลูกศร: หาง = จุด − d·len, หัว = จุด (แรงกระทำเข้าหาจุด) */
  const W3=q=>[q[0],0,q[1]];
  function arrow3(a){ const tip=W3([a.at[0]-a.d[0]*a.len*0.06,a.at[1]-a.d[1]*a.len*0.06]), tail=W3([a.at[0]-a.d[0]*a.len,a.at[1]-a.d[1]*a.len]);
    const h=scr(tip), t=scr(tail), dx=h[0]-t[0], dy=h[1]-t[1], L=Math.hypot(dx,dy)||1, ux=dx/L, uy=dy/L, hs=a.thin?7:10;
    ctx.strokeStyle=a.col; ctx.fillStyle=a.col; ctx.lineWidth=a.thin?1.4:2.6; ctx.beginPath(); ctx.moveTo(t[0],t[1]); ctx.lineTo(h[0]-ux*hs*0.6,h[1]-uy*hs*0.6); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(h[0],h[1]); ctx.lineTo(h[0]-ux*hs-uy*hs*0.45,h[1]-uy*hs+ux*hs*0.45); ctx.lineTo(h[0]-ux*hs+uy*hs*0.45,h[1]-uy*hs-ux*hs*0.45); ctx.closePath(); ctx.fill();
    if(a.t) halo(a.t,t[0]+4,t[1]-4,a.col); return {h,t}; }
  function drawOv(o){ drawnOv=[];
    (o.dia||[]).forEach(d=>{ const q=d.pts.map(p=>scr(W3(p))); ctx.beginPath(); q.forEach((p,i)=>i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1])); ctx.closePath();
      ctx.globalAlpha=0.22; ctx.fillStyle=d.col; ctx.fill(); ctx.globalAlpha=1; ctx.strokeStyle=d.col; ctx.lineWidth=1.6; ctx.stroke(); });
    (o.dash||[]).forEach(seg=>{ const a=scr(W3(seg[0])), b=scr(W3(seg[1])); ctx.save(); ctx.setLineDash&&ctx.setLineDash([6,3]); ctx.strokeStyle='#c0392b'; ctx.lineWidth=2.4; ctx.beginPath(); ctx.moveTo(a[0],a[1]); ctx.lineTo(b[0],b[1]); ctx.stroke(); ctx.restore(); });
    (o.arrows||[]).forEach(a=>drawnOv.push(Object.assign({kind:a.kind,F:a.F,d:a.d},arrow3(a))));
    (o.labels||[]).forEach(l=>{ const q=scr(W3(l.at)); halo(l.t,q[0]+6,q[1]-6,l.col||'#0B2545'); }); }
  let drawnOv=[];
  let drag=null; canvas.style.touchAction='none'; canvas.style.cursor='grab';
  const P2=new Map(); let pinch=null;
  const pinchStart=()=>{ const a=[...P2.values()]; pinch={d:Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y)||1,cx:(a[0].x+a[1].x)/2,cy:(a[0].y+a[1].y)/2,zoom:st.zoom}; drag=null; };
  const pinchMove=()=>{ const a=[...P2.values()], d=Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y)||1, cx=(a[0].x+a[1].x)/2, cy=(a[0].y+a[1].y)/2;
    st.zoom=Math.max(0.3,Math.min(6,pinch.zoom*d/pinch.d)); st.panX+=cx-pinch.cx; st.panY+=cy-pinch.cy; pinch.cx=cx; pinch.cy=cy; draw(); };
  let holdT=0, heldPan=false; let down=null; // จุดกดล่าสุด → แยก 'คลิกเลือก' ออกจาก 'ลากหมุน'
  canvas.addEventListener('pointerdown',e=>{ down={x:e.clientX,y:e.clientY}; P2.set(e.pointerId,{x:e.clientX,y:e.clientY}); if(P2.size===2){ pinchStart(); canvas.setPointerCapture&&canvas.setPointerCapture(e.pointerId); return; } if(P2.size>2) return; drag={x:e.clientX,y:e.clientY,sx:e.clientX,sy:e.clientY,mv:false,pan:e.shiftKey||e.button===2||e.button===1}; heldPan=false; clearTimeout(holdT); /* v2.15.3 กดค้างแล้วลาก = เลื่อนรูปทั้งกรอบ (เมาส์ + นิ้ว) */ if(!drag.pan) holdT=setTimeout(()=>{ if(drag&&!drag.mv&&!drag.pan&&P2.size<2){ drag.pan=true; heldPan=true; canvas.style.cursor='move'; } },api.holdMs); canvas.setPointerCapture&&canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove',e=>{ if(P2.has(e.pointerId)) P2.set(e.pointerId,{x:e.clientX,y:e.clientY}); if(pinch&&P2.size>=2){ pinchMove(); return; } if(!drag) return; if(!drag.pan&&!drag.mv){ if(Math.hypot(e.clientX-drag.sx,e.clientY-drag.sy)<6) return; drag.mv=true; clearTimeout(holdT); } const dx=e.clientX-drag.x, dy=e.clientY-drag.y; drag.x=e.clientX; drag.y=e.clientY;
    if(drag.pan){ st.panX+=dx; st.panY+=dy; } else { st.yaw-=dx*0.008; st.el=Math.max(-10*DEG,Math.min(90*DEG,st.el+dy*0.008)); } draw(); });
  const end=e=>{ clearTimeout(holdT); if(e&&e.pointerId!=null) P2.delete(e.pointerId); if(P2.size<2) pinch=null; drag=null; }; canvas.addEventListener('pointerup',end); canvas.addEventListener('pointerleave',end); canvas.addEventListener('pointercancel',end);
  canvas.addEventListener('contextmenu',e=>e.preventDefault());
  canvas.addEventListener('wheel',e=>{ e.preventDefault(); st.zoom=Math.max(0.3,Math.min(6,st.zoom*(e.deltaY<0?1.12:1/1.12))); draw(); },{passive:false});
  /* v2.5.1 คลิก = เลือก · ดับเบิลคลิก = เปิดหน้าแก้ไข (ที่ว่าง = รีเซ็ตมุมมอง) */
  function pickAt(cx,cy){ const r=canvas.getBoundingClientRect(), x=cx-r.left, y=cy-r.top;
    // ผ่านแรก: ชิ้นทึบก่อน (คลิกทะลุคอนกรีตโปร่งใสไปถึง Bolt/แผ่นได้) · ผ่านสอง: ชิ้นโปร่งใส
    for(const solid of [true,false]) for(let k=drawn.length-1;k>=0;k--){ const it=drawn[k]; if(!it.p.key||((it.p.alpha>=0.6)!==solid)) continue; const q=it.sp; let c=false;
      for(let i=0,j=q.length-1;i<q.length;j=i++){ if(((q[i][1]>y)!==(q[j][1]>y))&&(x<(q[j][0]-q[i][0])*(y-q[i][1])/((q[j][1]-q[i][1])||1e-9)+q[i][0])) c=!c; }
      if(c) return it.p.key; } return null; }
  canvas.addEventListener('click',e=>{ if(heldPan){ heldPan=false; return; } if(!down||Math.hypot(e.clientX-down.x,e.clientY-down.y)>5) return; const k=pickAt(e.clientX,e.clientY); if(api.onPick) api.onPick(k,e); });
  canvas.addEventListener('dblclick',e=>{ const k=pickAt(e.clientX,e.clientY); if(k&&api.onDbl){ api.onDbl(k,e); return; } if(api.onDblEmpty&&api.onDblEmpty(e)) return; api.setView('iso'); });
  const api={ holdMs:320, pan(dx,dy){ st.panX+=dx; st.panY+=dy; draw(); }, get panXY(){ return [st.panX,st.panY]; },
    setScene(s){ scene=s; build(); draw(); }, redraw(){ draw(); },
    select(k){ st.sel=k||null; draw(); }, get selected(){ return st.sel||null; }, pick:pickAt, onPick:null, onDbl:null,
    setView(v){ const V={iso:[-38,22],front:[0,0],top:[0,90],side:[-90,0],end:[90,8]}[v]||[-38,22]; st.yaw=V[0]*DEG; st.el=V[1]*DEG; st.zoom=1; st.panX=0; st.panY=0; draw(); },
    toDataURL(){ return canvas.toDataURL('image/png'); }, polys:()=>polys, labels:()=>labels, overlay:()=>scene&&scene.ov, ovDrawn:()=>drawnOv, project:p=>scr(p).slice(0,2),
  };
  return api;
}
root.Support3D={create,buildScene,secRects};
})(typeof window!=='undefined'?window:globalThis);
