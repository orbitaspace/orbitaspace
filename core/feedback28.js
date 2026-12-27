/* Feedback 28: authenticated-by-origin + random challenge receipt from a
   developer-configured Apps Script web app. No message is sent by a probe. */
const Feedback28=(()=>{
 const production='https://orbitaspace.github.io',waitMs=22000;
 const esc=v=>Utils.escapeHTML(String(v??''));
 let current=null,endpoint='',ready=false,operation=null,attempted=false,sequence=0,receiptState='idle',lastSubmitted=null;
 const node=id=>document.getElementById(id);
 const random=()=>Array.from(crypto.getRandomValues(new Uint8Array(24)),b=>b.toString(16).padStart(2,'0')).join('');
 function originOK(value){try{const u=new URL(value);return u.protocol==='https:'&&u.origin===value&&!u.port&&(u.hostname==='script.google.com'||u.hostname==='script.googleusercontent.com'||/^[a-z0-9-]+-script\.googleusercontent\.com$/.test(u.hostname))}catch{return false}}
 function status(text,state='info'){const el=node('f28Status');if(el){el.textContent=text;el.dataset.state=state}}
 function buttons(){const test=node('f28Test'),send=node('f28Send'),retry=node('f28Retry');if(test)test.disabled=!!operation||!endpoint||!navigator.onLine||attempted;if(send)send.disabled=!!operation||!endpoint||!ready||!navigator.onLine||attempted;if(retry)retry.hidden=!!operation||attempted||!navigator.onLine}
 function closeOperation(){if(!operation)return;const old=operation;operation=null;clearTimeout(old.timer);old.frame.remove();return old}
 function prepare(type,title,body,reply){
  if(operation?.kind==='send')throw Error('Aguarde a confirmação do envio anterior.');
  closeOperation();sequence++;endpoint='';ready=false;attempted=false;receiptState='idle';
  const p=Feedback27.prepare(type,title,body,reply);
  // A new preview of the same message within this page keeps its protocol.
  if(lastSubmitted&&lastSubmitted.subject===p.subject&&lastSubmitted.body===p.body&&lastSubmitted.reply===p.reply){p.ticket=lastSubmitted.ticket;attempted=true;receiptState=lastSubmitted.state}
  current=p;return {...p}
 }
 function actions(payload){const a=Feedback27.links(payload);return `<section class="f27-feedback f28-feedback"><h3>Enviar ao desenvolvedor</h3><p>O texto revisado será enviado somente após sua confirmação. A transmissão direta requer um serviço Google ativado pelo responsável pelo site.</p><p id="f28Status" role="status" aria-live="polite">Verificando configuração pública…</p><div class="learning-actions"><button id="f28Test" class="btn btn-secondary" type="button" disabled onclick="Feedback28.probe()">Testar conexão</button><button id="f28Send" class="btn btn-primary" type="button" disabled onclick="Feedback28.sendDirect()">Enviar direto</button><button id="f28Retry" class="btn btn-secondary" type="button" hidden onclick="Feedback28.refresh()">Verificar configuração</button></div><details><summary>Outras formas de enviar</summary><p>Use o aplicativo de e-mail ou Gmail, confira o destinatário e confirme. Mensagens longas podem precisar ser copiadas manualmente.</p><div class="learning-actions"><a class="btn btn-secondary" href="${esc(a.mail)}">Abrir aplicativo de e-mail</a><a class="btn btn-secondary" target="_blank" rel="noopener noreferrer" href="${esc(a.gmail)}">Abrir Gmail</a></div></details><small>Destino: ${esc(Feedback27.recipient)} · Protocolo: ${esc(payload.ticket)}</small></section>`}
 async function loadEndpoint(payload=current){
  if(!payload||payload.ticket!==current?.ticket||operation)return;
  if(attempted){status(receiptState==='accepted'?'Solicitação já aceita pelo serviço. Não reenvie.':'Houve uma tentativa para esta mensagem; confirme o recebimento antes de reenviar.',receiptState==='accepted'?'success':'warning');buttons();return}
  const seq=++sequence;ready=false;endpoint='';buttons();status('Verificando configuração pública…');
  let timer,controller;
  try{
   if(!navigator.onLine){status('Sem internet. Copie ou baixe a mensagem para enviar depois.','warning');return}
   if(location.origin!==production){status('O envio direto está disponível somente no endereço publicado da Órbita Space.','warning');return}
   controller=new AbortController();timer=setTimeout(()=>controller.abort(),8000);
   const res=await fetch(new URL('feedback-endpoint.json',document.baseURI),{cache:'no-store',credentials:'omit',redirect:'error',signal:controller.signal});
   if(seq!==sequence)return;
   if(!res.ok){status('Arquivo de configuração indisponível (HTTP '+res.status+'). Use o Gmail ou informe ao desenvolvedor.','warning');return}
   const data=await res.json();if(seq!==sequence)return;
   endpoint=Feedback27.validEndpoint(data?.endpoint);
   if(!data?.endpoint){status('Envio direto ainda não ativado. O desenvolvedor precisa publicar o Apps Script e configurar o endereço.','warning');return}
   if(!endpoint){status('Endereço do serviço inválido. O desenvolvedor deve conferir o arquivo de configuração.','warning');return}
   status('Endereço configurado. Teste a conexão para confirmar que o serviço da Fase 28 está acessível.');
  }catch{if(seq===sequence)status('Falha ao ler a configuração. Verifique a internet e tente novamente.','warning')}
  finally{if(timer)clearTimeout(timer);if(seq===sequence)buttons()}
 }
 function refresh(){return loadEndpoint()}
 function begin(kind){
  if(operation||!current||!navigator.onLine||location.origin!==production||!Feedback27.validEndpoint(endpoint)||attempted)return null;
  const challenge=random(),frame=document.createElement('iframe');frame.name='orbita-feedback-'+challenge;frame.title='Confirmação do serviço de feedback';frame.hidden=true;frame.setAttribute('aria-hidden','true');frame.referrerPolicy='no-referrer';
  const op={kind,challenge,ticket:current.ticket,frame,timer:null};operation=op;document.body.append(frame);
  op.timer=setTimeout(()=>{if(operation!==op)return;closeOperation();ready=false;if(kind==='send'){receiptState='uncertain';if(lastSubmitted)lastSubmitted.state=receiptState;status('O serviço não confirmou a resposta. O e-mail pode ter sido aceito. Não reenvie antes de verificar com o desenvolvedor.','warning')}else status('Sem resposta do serviço. Confira implantação pública, versão 28 do código, permissões e bloqueios do navegador.','warning');buttons()},waitMs);
  buttons();return op
 }
 function probe(){
  ready=false;const op=begin('probe');if(!op)return;
  status('Testando acesso ao serviço Google, sem enviar e-mail…');
  const u=new URL(endpoint);u.searchParams.set('probe',op.challenge);u.searchParams.set('ticket',op.ticket);op.frame.src=u.href
 }
 function sendDirect(){
  if(!ready||operation||attempted||!current||!navigator.onLine)return;
  if(!confirm('Enviar esta mensagem revisada ao desenvolvedor?'))return;
  const op=begin('send');if(!op)return;
  const form=document.createElement('form');form.method='POST';form.action=endpoint;form.target=op.frame.name;form.hidden=true;
  for(const [name,value] of Object.entries({...current,challenge:op.challenge,website:''})){const n=document.createElement('input');n.type='hidden';n.name=name;n.value=value;form.appendChild(n)}
  document.body.append(form);attempted=true;receiptState='pending';lastSubmitted={...current,state:receiptState};buttons();status('Enviando ao Google… Aguarde a confirmação.');
  try{form.submit()}catch{closeOperation();receiptState='uncertain';lastSubmitted.state=receiptState;status('Não foi possível confirmar o envio. Verifique o recebimento antes de tentar novamente.','warning');buttons()}finally{form.remove()}
 }
 function receive(event){
  const op=operation,d=event.data;if(!op||!originOK(event.origin)||!d||d.orbitaFeedback28!==true||d.challenge!==op.challenge||d.ticket!==op.ticket||d.kind!==op.kind)return false;
  // HTML Service wraps its content in a nested iframe. The random challenge
  // binds the response to this request even when event.source is nested.
  if(op.kind==='probe'){
   if(d.status!=='ready')return false;
   closeOperation();ready=true;status('Conexão confirmada com o serviço da Fase 28. Você já pode enviar.','success');buttons();return true
  }
  if(!['accepted','duplicate','uncertain','invalid','busy','limit','unavailable'].includes(d.status))return false;
  closeOperation();
  const accepted=['accepted','duplicate'].includes(d.status);
  receiptState=accepted?'accepted':d.status;lastSubmitted.state=receiptState;
  if(['invalid','busy','limit'].includes(d.status)){attempted=false;lastSubmitted=null;ready=true;status(d.status==='limit'?'Limite de envio atingido. Aguarde ou use o Gmail.':d.status==='busy'?'Serviço ocupado; você pode tentar novamente.':'Mensagem recusada; revise os campos.','warning')}
  else status(accepted?'O Google aceitou a mensagem para envio ao desenvolvedor. A entrega na caixa de entrada ainda depende do serviço de e-mail.':'Não foi possível confirmar o envio. Verifique o recebimento antes de repetir.',accepted?'success':'warning');
  buttons();return true
 }
 window.addEventListener('message',receive);
 window.addEventListener('offline',()=>{ready=false;if(!operation)status('Sem internet. Copie ou baixe a mensagem.','warning');buttons()});
 window.addEventListener('online',()=>{buttons();if(current&&!attempted&&!operation&&node('f28Status'))void loadEndpoint()});
 return {prepare,actions,loadEndpoint,refresh,probe,sendDirect,originOK,receive,get busy(){return operation?.kind==='send'},get receipt(){return receiptState}}
})();
