/* สร้างไอคอนแอป (PWA/iPhone) — Usage: node tools/make_icons.js icons */
let createCanvas; try{ ({createCanvas}=require('@napi-rs/canvas')); }catch(e){ ({createCanvas}=require('/home/user/testenv/node_modules/@napi-rs/canvas')); }
const fs=require('fs'), out=process.argv[2];
function draw(S,round){
  const c=createCanvas(S,S), g=c.getContext('2d'), k=S/512;
  if(round){ const r=110*k; g.beginPath(); g.moveTo(r,0); g.arcTo(S,0,S,S,r); g.arcTo(S,S,0,S,r); g.arcTo(0,S,0,0,r); g.arcTo(0,0,S,0,r); g.closePath(); g.clip(); }
  let bg=g.createLinearGradient(0,0,S,S); bg.addColorStop(0,'#0f6b4c'); bg.addColorStop(1,'#06342a'); g.fillStyle=bg; g.fillRect(0,0,S,S);
  // grid
  g.strokeStyle='rgba(255,255,255,.06)'; g.lineWidth=2*k; for(let i=0;i<=512;i+=32){ g.beginPath(); g.moveTo(i*k,0); g.lineTo(i*k,S); g.stroke(); g.beginPath(); g.moveTo(0,i*k); g.lineTo(S,i*k); g.stroke(); }
  const P=(x,y)=>[x*k,y*k];
  const poly=(pts,fill)=>{ g.beginPath(); pts.forEach((p,i)=>{ const [x,y]=P(...p); i?g.lineTo(x,y):g.moveTo(x,y); }); g.closePath(); g.fillStyle=fill; g.fill(); };
  // concrete block (isometric) — inside safe zone (~ 100..412)
  poly([[110,300],[256,230],[402,300],[256,370]],'#e9efe9');      // top
  poly([[110,300],[256,370],[256,430],[110,360]],'#b9c5bd');      // left
  poly([[256,370],[402,300],[402,360],[256,430]],'#94a69a');      // right
  // base plate on top
  poly([[170,300],[256,258],[342,300],[256,342]],'#2f3f4a');
  poly([[170,300],[256,342],[256,352],[170,310]],'#1c272e'); poly([[256,342],[342,300],[342,310],[256,352]],'#141c21');
  const nut=([x,y])=>{ g.beginPath(); g.ellipse(x*k,(y-6)*k,11*k,6*k,0,0,7); g.fillStyle='#3ddc84'; g.fill(); g.fillStyle='#1f9d5c'; g.fillRect((x-11)*k,(y-6)*k,22*k,8*k); g.beginPath(); g.ellipse(x*k,(y-10)*k,11*k,6*k,0,0,7); g.fillStyle='#7ff0b1'; g.fill(); };
  nut([256,272]);
  // steel column (H) rising
  poly([[236,300],[256,290],[276,300],[256,310]],'#c69214');
  poly([[236,300],[256,310],[256,120],[236,110]],'#e8b23d'); poly([[256,310],[276,300],[276,100],[256,120]],'#a77a0c');
  poly([[236,110],[256,120],[276,100],[256,90]],'#f5d27a');
  // bracket arm
  poly([[256,150],[276,140],[372,188],[352,198]],'#f0c24e'); poly([[256,150],[352,198],[352,214],[256,166]],'#c9971c');
  // anchors (nuts) green
  [[198,300],[314,300],[256,328]].forEach(nut);
  return c;
}
const save=(S,round,name)=>fs.writeFileSync(out+'/'+name,draw(S,round).toBuffer('image/png'));
save(192,true,'icon-192.png'); save(512,true,'icon-512.png'); save(512,false,'icon-maskable-512.png'); save(180,false,'apple-touch-icon.png'); save(64,true,'favicon-64.png');
