/* Dedicated local worker: spelling text never leaves this process. */
importScripts('hunspell-asm.js','engine-wrapper.js');
let chain=Promise.resolve();
const files={'pt-BR':'pt_BR','en-US':'en_US'};
async function bytes(path){const r=await fetch(new URL(path,self.location.href),{cache:'force-cache'});if(!r.ok)throw Error('Recurso local indisponível: '+path);return new Uint8Array(await r.arrayBuffer())}
async function handle({id,lang,action,words}){
 try{
  const name=files[lang];if(!name)throw Error('Idioma inválido.');
  if(OrbitaHunspell.lang!==lang){const [aff,dic]=await Promise.all([bytes(name+'.aff'),bytes(name+'.dic')]);await OrbitaHunspell.load(lang,aff,dic,Module)}
  if(action==='load'){postMessage({id,ok:true});return}
  if(!['check','suggest'].includes(action)||!Array.isArray(words)||words.length>(action==='suggest'?12:1000)||words.some(w=>typeof w!=='string'||w.length>100||w.includes('\0')))throw Error('Solicitação inválida.');
  const data=words.map(w=>action==='check'?OrbitaHunspell.spell(w):OrbitaHunspell.suggest(w));
  postMessage({id,ok:true,data});
 }catch(e){postMessage({id,ok:false,error:String(e?.message||e)})}
}
self.onmessage=e=>{chain=chain.then(()=>handle(e.data)).catch(()=>{})};
