/* =====================================================================
   v2.9 ผลตรวจ Anchor เป็นการ์ดเดียวมีแท็บ (แบบเดียวกับ Support)
   ✅ สรุปผลตรวจ · 📊 เปรียบเทียบกำลังแต่ละโหมด · 🔀 ปฏิสัมพันธ์ T–V · 📑 รายการคำนวณ
   - การ์ดเดิมย้ายเข้าเป็นแผงของแท็บ (id เดิมทุกตัว) · พิมพ์ = แสดงทุกแผงตามตัวเลือกพิมพ์เดิม
   ===================================================================== */
(function(){
'use strict';
const $=id=>document.getElementById(id);
const LS={get:(k,d)=>{ try{ const v=localStorage.getItem(k); return v==null?d:v; }catch(e){ return d; } },set:(k,v)=>{ try{ localStorage.setItem(k,v); }catch(e){} }};
const TABS=[['r1','✅','สรุปผลตรวจ — ทุก Load Case','#verdictBanner'],['r2','📊','เปรียบเทียบกำลังแต่ละโหมด','#modeBars'],['r3','🔀','ปฏิสัมพันธ์แรงดึง–แรงเฉือน','#interactionCard'],['r4','📑','รายการคำนวณโดยละเอียด','#detailCard']];
let tab=LS.get('anResTab','r1');
function cardOf(sel){ const el=document.querySelector('#anchorApp '+sel); return el&&(el.classList.contains('card')?el:el.closest('.card')); }
/* คอลัมน์เดิมที่ว่างแล้ว → ซ่อน (คอลัมน์ที่เหลือแต่การ์ดต้นฉบับซ่อน .ae-src ซ่อนเฉพาะบนจอ — ตอนพิมพ์ยังพิมพ์ผัง/รูปตัดได้) */
function emptyCols(){ document.querySelectorAll('#anchorApp .grid>div').forEach(col=>{ const ch=[...col.children];
  if(!ch.length) col.classList.add('sp-emptycol'); else if(ch.every(x=>x.classList.contains('ae-src'))) col.classList.add('an-emptycol'); });
  const g=document.querySelector('#anchorApp .grid'); if(g) g.classList.add('sp-onecol'); }
function build(){
  if($('anResCard')) return true; const dc=$('dualCard'); if(!dc) return false;
  const cards=TABS.map(t=>cardOf(t[3])); if(cards.some(c=>!c)) return false;
  const rc=document.createElement('div'); rc.className='card an-rescard'; rc.id='anResCard';
  rc.innerHTML=`<h2>📋 ผลการตรวจสอบ · รายงาน — Anchor to Concrete</h2>
    <div class="viewbar rt-bar" role="tablist">${TABS.map(([k,ic,t])=>`<button type="button" class="viewbtn" role="tab" data-rt="${k}" data-tip="${t}|แสดงเฉพาะส่วนนี้ของผลตรวจ — สั่งพิมพ์จะพิมพ์ทุกส่วนตามตัวเลือกพิมพ์">${ic} ${t}</button>`).join('')}</div>
    <div class="rt-body" id="anResBody"></div>`;
  dc.after(rc); const body=$('anResBody');
  cards.forEach((c,i)=>{ c.dataset.rtpane=TABS[i][0]; c.classList.add('rt-pane'); body.appendChild(c); });
  emptyCols();
  rc.addEventListener('click',e=>{ const b=e.target.closest('[data-rt]'); if(b) setTab(b.dataset.rt); });
  setTab(tab,true); return true;
}
function setTab(k,quiet){ if(!TABS.some(t=>t[0]===k)) k='r1'; tab=k; if(!quiet) LS.set('anResTab',k);
  document.querySelectorAll('#anResCard [data-rt]').forEach(b=>{ const on=b.dataset.rt===k; b.classList.toggle('active',on); b.setAttribute('aria-selected',on); });
  document.querySelectorAll('#anResBody > .rt-pane').forEach(c=>c.classList.toggle('rt-hide',c.dataset.rtpane!==k));
  if(k==='r3'||k==='r2') setTimeout(()=>{ try{ window.dispatchEvent(new Event('resize')); }catch(e){} },0); }
function reveal(el){ if(!el||!el.closest) return false; const p=el.closest('#anResBody > .rt-pane'); if(!p) return false; setTab(p.dataset.rtpane,true); return true; }
function init(){ if(!build()){ let n=0; const t=setInterval(()=>{ if(build()||++n>40) clearInterval(t); },100); } }
window.AnchorResults={setTab,reveal,build,get tab(){ return tab; }};
if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',()=>setTimeout(init,0)); else setTimeout(init,0);
})();
