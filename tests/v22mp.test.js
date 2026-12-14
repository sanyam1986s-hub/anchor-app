// v2.2: หลายจุดยึดจาก Support → Anchor (ส่งพร้อมกัน แก้แยกจุด ดูทีละจุด/พร้อมกัน)
const {load}=require(__dirname+'/harness2.js');
const {w,errors}=load(process.argv[2]); const d=w.document;
let fails=0; const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m); if(!c) fails++;};
const fire=(el,t)=>el.dispatchEvent(new w.Event(t,{bubbles:true}));
const sleep=ms=>new Promise(r=>setTimeout(r,ms)); const $=id=>d.getElementById(id);
const bolts=()=>[...d.querySelectorAll('#coordTable tbody tr')].map(tr=>tr.querySelector('.bx').value+','+tr.querySelector('.by').value).join(' ');
(async()=>{
 await sleep(300); const AP=w.AnchorPoints;
 w.showAppTab('support'); await sleep(50);
 d.querySelector('.sp-tpl[data-tpl="T3"]').click(); await sleep(200);
 d.querySelector('.sp-mode[data-mode="design"]').click(); await sleep(250);
 const pcs=w.SupportUI._st.last.pcs; ok(pcs.length===2,'T3 has 2 anchor plates: '+pcs.map(p=>p.label).join(' | '));
 ok(!!d.querySelector('.sp-anc-all button'),'support shows "send all points" button');
 w.SupportSend.step=0; w.SupportSend.delay=0;
 d.querySelector('.sp-anc-all button').click(); await sleep(60);
 ok(w.SupportSend.isOpen&&w.SupportSend.state.view==='all','v2.8: ปุ่มส่งทุกจุด → popup ตรวจค่าก่อนส่ง');
 d.querySelector('#ssPop [data-ss="ok"]').click(); await sleep(300);
 const P=AP.state;
 ok(P.list.length===2&&P.view==='all','2 points loaded, view = all');
 ok($('anchorApp').style.display===''&&$('anchorApp').classList.contains('ap-all'),'anchor tab in all-points view');
 ok(d.querySelectorAll('#apBar .ap-chip[data-pt]').length===2,'2 point chips');
 const th=[...d.querySelectorAll('.ap-tbl tr:first-child th')].map(x=>x.textContent); ok(th.length===3,'compare table columns: '+th.join(' | '));
 ok(d.querySelectorAll('#apAll .ap-pt').length===2&&d.querySelectorAll('#apAll .ap-pt svg.ap-plan').length===2,'2 point cards each with plan SVG');
 ok(!!P.list[0].scene&&!!P.list[1].scene,'3D scene for each point');
 const s0=P.list[0].sum, s1=P.list[1].sum; console.log('   A:',JSON.stringify({n:s0.n,Nua:s0.Nua,Vua:s0.Vua,dcr:+s0.dcr.toFixed(3),ly:s0.layout.txt}),'\n   D:',JSON.stringify({n:s1.n,Nua:s1.Nua,Vua:s1.Vua,dcr:+s1.dcr.toFixed(3),ly:s1.layout.txt}));
 ok(s0.n!==s1.n||s0.Vua!==s1.Vua,'points carry their own bolts/forces');
 const ids=[...d.querySelectorAll('[id]')].map(e=>e.id); ok(!ids.some(x=>/^ap\d+_arrowhead$/.test(x)&&ids.indexOf(x)!==ids.lastIndexOf(x)),'scoped SVG ids per point');
 // select point D
 d.querySelector('#apBar .ap-chip[data-pt="1"]').click(); await sleep(100);
 ok(P.view==='one'&&P.active===1&&!$('anchorApp').classList.contains('ap-all'),'chip → edit point D alone');
 const bD=bolts(); ok(bD===P.list[1].s.bolts.map(b=>b.join(',')).join(' '),'coord table shows point D bolts: '+bD);
 // edit point D bolt spacing
 const x0=d.querySelector('#coordTable tbody tr .bx'); x0.value=String(+x0.value-3); fire(x0,'input'); await sleep(250);
 const bD2=bolts(); ok(bD2!==bD,'edited D bolt coordinate');
 d.querySelector('#apBar .ap-chip[data-pt="0"]').click(); await sleep(100);
 ok(bolts()===P.list[0].s.bolts.map(b=>b.join(',')).join(' ')&&bolts()!==bD2,'point A keeps its own bolts');
 d.querySelector('#apBar .ap-chip[data-pt="1"]').click(); await sleep(100);
 ok(bolts()===bD2,'point D edit kept after switching');
 // auto all
 d.querySelector('#apAuto').click(); await sleep(300);
 ok(P.list.every(p=>p.sum&&isFinite(p.sum.dcr)),'auto-design all points: '+P.list.map(p=>p.sum.size+'×'+p.sum.n+' hef '+p.sum.hef+' DCR '+p.sum.dcr.toFixed(3)).join(' | '));
 ok(P.list.every(p=>p.sum.ok),'all points pass after auto');
 // single send button still sends all, opens that point
 w.showAppTab('support'); await sleep(50);
 d.querySelectorAll('.sp-anc:not(.sp-anc-all) button:not([data-spm-open])')[1].click(); await sleep(60); d.querySelector('#ssPop [data-ss="ok"]').click(); await sleep(300);
 ok(P.list.length===2&&P.view==='one'&&P.active===1,'per-plate button sends all, opens point D');
 // close multi
 d.querySelector('#apClose').click(); await sleep(100); ok(!P.list.length&&$('apBar').style.display==='none','close multi-point mode');
 console.log('errors:',errors.length?errors.slice(0,5).join('\n'):'none');
 console.log(fails?'FAILURES '+fails:'ALL PASS'); process.exit(fails?1:0);
})();
