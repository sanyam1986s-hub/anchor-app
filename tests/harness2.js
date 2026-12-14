const fs=require('fs');const {JSDOM,VirtualConsole}=(()=>{try{return require('jsdom')}catch(e){return require('/home/user/testenv/node_modules/jsdom')}})();
function load(path,url){
  const html=fs.readFileSync(path,'utf8'); const errors=[]; const vc=new VirtualConsole();
  vc.on('jsdomError',e=>errors.push('jsdomError: '+(e.message||e)+(e.detail?(' '+(e.detail.stack||e.detail)).slice(0,600):'')));
  vc.on('error',e=>errors.push('console.error: '+(e&&e.stack||e)));
  const ops={count:0,fills:0,texts:[]};
  const dom=new JSDOM(html,{url:url||undefined,runScripts:'dangerously',pretendToBeVisual:true,virtualConsole:vc,
    beforeParse(w){if(!process.env.ZERO_LOADS) w.__SP_DEMO_LOADS=1; w.alert=m=>errors.push('alert: '+m);w.matchMedia=()=>({matches:false,addListener(){},removeListener(){}});w.URL.createObjectURL=()=>'blob:x';w.print=()=>{};w.scrollTo=()=>{};
      const ctx=new Proxy({},{get(t,k){ if(k==='measureText') return s=>({width:String(s).length*6}); if(k==='createLinearGradient') return ()=>({addColorStop(){}});
        if(k==='fill') return ()=>{ops.fills++;ops.count++;}; if(k==='fillText') return (s)=>{ops.texts.push(String(s));ops.count++;};
        if(k in t) return t[k]; return ()=>{ops.count++;}; }, set(t,k,v){t[k]=v;return true;}});
      w.HTMLCanvasElement.prototype.getContext=()=>ctx; w.HTMLCanvasElement.prototype.toDataURL=()=>'data:image/png;base64,AA';
      w.Element.prototype.setPointerCapture=()=>{}; w.Element.prototype.scrollIntoView=function(){ (w.__scrolled=w.__scrolled||[]).push(this.id||this.className); }; w.performance=w.performance||{now:()=>Date.now()};
    }});
  return {w:dom.window,errors,ops};
}
module.exports={load};
