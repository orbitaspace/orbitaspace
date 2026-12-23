/* Thin wrapper over the unmodified Hunspell-asm 4.0.2 WASM distribution.
   Runs in a dedicated Worker. No remote services. */
const OrbitaHunspell = {
 runtime:null, pending:null, handle:0, lang:null, paths:null,
 async init(factory){
  if(this.runtime)return true;
  if(!this.pending)this.pending=new Promise((resolve,reject)=>{
   let instance;try{instance=factory({onRuntimeInitialized:()=>{queueMicrotask(()=>{this.runtime=instance;resolve(true)})},onAbort:reason=>reject(Error(String(reason))),printErr:()=>{}})}catch(e){reject(e)}
  }).catch(e=>{this.pending=null;throw e});
  await this.pending;return true;
 },
 async load(lang,aff,dic,factory){
  if(!['pt-BR','en-US'].includes(lang))throw Error('Idioma inválido.');
  if(this.lang===lang&&this.handle)return;
  await this.init(factory);const m=this.runtime,create=m.cwrap('Hunspell_create','number',['string','string']),destroy=m.cwrap('Hunspell_destroy',null,['number']);
  if(this.handle){destroy(this.handle);this.handle=0}if(this.paths){for(const p of this.paths)try{m.FS.unlink(p)}catch{}}
  this.lang=null;this.paths=['/orbita_'+lang+'.aff','/orbita_'+lang+'.dic'];
  // Some source dictionaries include a UTF-8 BOM; Hunspell reads the original bytes.
  m.FS.writeFile(this.paths[0],aff);m.FS.writeFile(this.paths[1],dic);
  this.handle=create(...this.paths);
  if(!this.handle)throw Error('Não foi possível inicializar o dicionário.');
  this.lang=lang;
  this.spellFn=m.cwrap('Hunspell_spell','number',['number','string']);this.suggestFn=m.cwrap('Hunspell_suggest','number',['number','number','string']);this.freeFn=m.cwrap('Hunspell_free_list',null,['number','number','number']);
 },
 spell(word){if(!this.handle)throw Error('Dicionário indisponível.');return !!this.spellFn(this.handle,String(word).normalize('NFC'))},
 suggest(word){if(!this.handle)throw Error('Dicionário indisponível.');const m=this.runtime,ptr=m._malloc(4);if(!ptr)throw Error('Memória insuficiente.');m.HEAPU32[ptr>>2]=0;let n=0;try{n=this.suggestFn(this.handle,ptr,String(word).normalize('NFC'));const list=m.getValue(ptr,'*'),out=[];for(let i=0;i<Math.min(n,12);i++){const p=m.getValue(list+i*4,'*');if(p){const value=m.UTF8ToString(p);if(value.length<=100&&!out.includes(value))out.push(value)}}return out}finally{if(n>0)this.freeFn(this.handle,ptr,n);m._free(ptr)}}
};
if(typeof module==='object'&&module.exports)module.exports=OrbitaHunspell;
