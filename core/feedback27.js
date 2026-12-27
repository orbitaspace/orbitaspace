/* Feedback 27: fixed recipient; user chooses mail client, Gmail or optional configured relay. */
const Feedback27=(()=>{
 const recipient='iimunizz002@gmail.com',types=['Sugestão','Reclamação','Problema','Dúvida'];
 const esc=v=>Utils.escapeHTML(String(v??''));
 let current=null,endpoint='',lastClick=0;
 function validEndpoint(value){try{const u=new URL(value);return u.origin==='https://script.google.com'&&/^\/macros\/s\/[A-Za-z0-9_-]{20,200}\/exec$/.test(u.pathname)&&!u.search&&!u.hash&&!u.username&&!u.password?u.href:''}catch{return ''}}
 const cleanTitle=v=>String(v??'').replace(/[\r\n\u0000-\u001f\u007f]+/g,' ').trim().slice(0,120);
 function encode(v){return new URLSearchParams([['x',String(v)]]).toString().slice(2).replace(/\+/g,'%20')}
 function prepare(type,title,body,reply=''){
  const kind=types.includes(type)?type:'Sugestão',ticket=(globalThis.crypto?.randomUUID?.()||Utils.uuid()).replace(/[^A-Za-z0-9_-]/g,'').slice(0,80);
  current={ticket,subject:'[Órbita Space] '+kind+' — '+cleanTitle(title),body:String(body??'').slice(0,5500),reply:String(reply??'').trim().slice(0,254)};
  endpoint='';lastClick=0;return {...current}
 }
 function links(payload){return {mail:'mailto:'+recipient+'?subject='+encode(payload.subject)+'&body='+encode(payload.body),gmail:'https://mail.google.com/mail/?view=cm&fs=1&to='+encode(recipient)+'&su='+encode(payload.subject)+'&body='+encode(payload.body)}}
 function actions(payload){const a=links(payload);return `<section class="f27-feedback"><h3>Escolha como enviar</h3><p>O destinatário e o texto já estarão preenchidos. No aplicativo de e-mail ou no Gmail, confirme o envio. Caso o texto seja longo, use Copiar mensagem e cole no e-mail.</p><div class="learning-actions"><a class="btn btn-primary" href="${esc(a.mail)}">Abrir aplicativo de e-mail</a><a class="btn btn-secondary" target="_blank" rel="noopener noreferrer" href="${esc(a.gmail)}">Abrir Gmail</a></div><p id="f27RelayStatus" role="status">Verificando se o envio direto está configurado…</p><button id="f27Send" class="btn btn-primary" type="button" hidden onclick="Feedback27.sendDirect()">Enviar diretamente ao desenvolvedor</button></section>`}
 async function loadEndpoint(payload){
  const ticket=payload.ticket;
  let result='',timer,controller;
  try{
   if(navigator.onLine){const url=new URL('feedback-endpoint.json',document.baseURI);controller=new AbortController();timer=setTimeout(()=>controller.abort(),8000);const res=await fetch(url,{cache:'no-store',credentials:'omit',redirect:'error',signal:controller.signal});if(res.ok){const data=await res.json();result=validEndpoint(data?.endpoint)}}
  }catch{}finally{if(timer)clearTimeout(timer)}
  if(current?.ticket!==ticket)return;
  endpoint=result;const status=document.getElementById('f27RelayStatus'),b=document.getElementById('f27Send');
  if(status)status.textContent=endpoint?'Envio direto disponível. O Google processará somente a mensagem revisada; uma nova página exibirá o resultado.':navigator.onLine?'Envio direto ainda não configurado. Use um dos métodos acima.':'Sem internet. Você pode copiar a mensagem e enviar quando estiver conectado.';
  if(b)b.hidden=!endpoint;
 }
 function sendDirect(){
  if(!current||!validEndpoint(endpoint)||!navigator.onLine)return UI.toast('Envio direto indisponível. Use seu aplicativo de e-mail.','warning');
  if(Date.now()-lastClick<10000&&lastClick)return UI.toast('Aguarde o resultado da janela de envio.','warning');
  if(!confirm('Enviar esta mensagem revisada ao desenvolvedor por meio do Google?'))return;
  // Native POST opens an explicit result page; no opaque fetch or false success.
  const form=document.createElement('form');form.method='POST';form.action=endpoint;form.target='_blank';form.setAttribute('rel','noopener noreferrer');form.hidden=true;
  for(const [name,value] of Object.entries({...current,website:''})){const input=document.createElement('input');input.type='hidden';input.name=name;input.value=value;form.appendChild(input)}
  document.body.appendChild(form);lastClick=Date.now();try{form.submit();UI.toast('Confira o resultado na nova janela. O envio ainda não foi confirmado.','info')}catch{lastClick=0;UI.toast('Não foi possível abrir o serviço. Use o e-mail.','warning')}finally{form.remove()}
 }
 return {recipient,prepare,links,actions,loadEndpoint,sendDirect,validEndpoint,cleanTitle};
})();
