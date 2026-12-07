const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const css=fs.readFileSync('styles/main.css','utf8'),html=fs.readFileSync('index.html','utf8');
assert(html.includes('viewport-fit=cover'));assert(!/user-scalable=no|maximum-scale=1/.test(html));assert(css.includes('touch-action:manipulation'));assert(css.includes('pinch-zoom'));assert(css.includes('safe-area-inset-right'));assert(css.includes('orientation:landscape'));assert(css.includes('--mobile-visible-height'));
const props=new Map(),listeners={},frames=[];let active=true,pdf=false,coarse=true,focused=true;
const field={matches:()=>true,getBoundingClientRect:()=>({top:250,bottom:300})};
const overlay={classList:{contains:()=>active},contains:()=>focused,style:{setProperty:(k,v)=>props.set(k,v),removeProperty:k=>props.delete(k)}};
const body={contains:()=>true,scrollTop:0,getBoundingClientRect:()=>({top:0,bottom:260})};
const viewport={height:340,offsetTop:20,scale:1,addEventListener:(k,v)=>listeners[k]=v};
const ctx={window:{visualViewport:viewport,addEventListener(){}},document:{activeElement:field,getElementById:id=>({genericModal:overlay,genericModalBox:{classList:{contains:()=>pdf}},modalBody:body}[id]),addEventListener:(k,v)=>listeners[k]=v},matchMedia:()=>({matches:coarse}),requestAnimationFrame:f=>{frames.push(f);return frames.length}};
vm.createContext(ctx);vm.runInContext(fs.readFileSync('core/ui.js','utf8')+'\nthis.ui=UI',ctx);ctx.ui.initMobileViewport();const tick=()=>{listeners.resize();listeners.scroll();assert.equal(frames.length,1);frames.shift()()};
tick();assert.equal(props.get('--mobile-visible-height'),'340px');assert.equal(props.get('--mobile-visible-top'),'20px');assert.equal(body.scrollTop,52);
for(const mode of ['zoom','pdf','closed','desktop','blur']){viewport.scale=mode==='zoom'?2:1;pdf=mode==='pdf';active=mode!=='closed';coarse=mode!=='desktop';focused=mode!=='blur';tick();assert.equal(props.size,0,mode)}
console.log('PASS: viewport móvel simulado, foco, rolagem, zoom, PDF, fechamento e desktop; CSS/viewport estáticos');
