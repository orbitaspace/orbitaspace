const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const html=fs.readFileSync('index.html','utf8'),css=fs.readFileSync('styles/main.css','utf8');
assert(html.includes('aria-labelledby="modalTitle"'));assert(html.includes('aria-live="polite"'));assert(html.includes('href="#viewContainer"'));assert(css.includes(':focus-visible'));assert(css.includes('prefers-reduced-motion'));
let fields=[{value:'old'}],closed=0,allowed=false;const ctx={document:{querySelectorAll:()=>fields,getElementById:()=>({classList:{contains:()=>false}})},confirm:()=>allowed};vm.createContext(ctx);vm.runInContext(fs.readFileSync('core/ui.js','utf8')+'\nthis.UI=UI;',ctx);const u=ctx.UI;u.closeModal=()=>closed++;u.modalBaseline=JSON.stringify(u.modalFields());fields[0].value='new';u.requestCloseModal();assert.equal(closed,0);allowed=true;u.requestCloseModal();assert.equal(closed,1);
function lum(h){return h.match(/../g).map(x=>parseInt(x,16)/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4).reduce((a,x,i)=>a+x*[.2126,.7152,.0722][i],0)}
for(const [a,b] of [['191a35','ffffff'],['595b73','f0f0fa'],['ffffff','5840c5'],['f4f5ff','151e34'],['aab6d0','1c2741'],['ffffff','7254cf']]){const l=[lum(a),lum(b)].sort((a,b)=>b-a);assert((l[0]+.05)/(l[1]+.05)>=4.5,`${a}/${b}`)}
console.log('PASS: landmarks, labels, live region, focus CSS, discard guard, six contrast pairs');
