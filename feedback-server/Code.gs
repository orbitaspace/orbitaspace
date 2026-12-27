/* Phase 28 relay, optional. Fixed recipient and production origin. No inbox or Drive access. */
var ORBITA_RECIPIENT='iimunizz002@gmail.com', ORBITA_ORIGIN='https://orbitaspace.github.io';
var ORBITA_MAX_DAY=25, ORBITA_MAX_MINUTE=3;
function receiptParams(p,kind){
 var challenge=String(p&&p[kind==='probe'?'probe':'challenge']||''),ticket=String(p&&p.ticket||'');
 if(!/^[a-f0-9]{48}$/.test(challenge)||!/^[A-Za-z0-9_-]{12,80}$/.test(ticket))return null;
 return {orbitaFeedback28:true,kind:kind,challenge:challenge,ticket:ticket};
}
function resultPage(message,ok,receipt,status){
 // No user content or actionable controls in this embeddable result.
 var script=receipt?'<script>window.top.postMessage('+JSON.stringify(Object.assign({},receipt,{status:status}))+','+JSON.stringify(ORBITA_ORIGIN)+');</script>':'';
 var page=HtmlService.createHtmlOutput('<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Órbita Space · Feedback</title><body style="background:#101010;color:#f3efff;font:16px/1.6 system-ui;padding:30px;max-width:640px;margin:auto"><h1>Órbita Space</h1><h2>'+(ok?'Solicitação processada':'Não foi possível confirmar o envio')+'</h2><p>'+message+'</p><p>Você pode fechar esta janela e voltar à plataforma.</p>'+script+'</body></html>').setTitle('Órbita Space · Feedback');
 return receipt?page.setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL):page;
}
function doGet(e){
 var receipt=receiptParams(e&&e.parameter,'probe');
 if(receipt)return resultPage('Conexão com o relay 28 confirmada. Nenhum e-mail foi enviado.',true,receipt,'ready');
 return resultPage('Serviço de feedback 28. Use a área de sugestões da Órbita Space. Nenhum e-mail foi enviado nesta visita.',false)
}
function validateFeedback(p){
 if(!p||p.website)return null;
 var ticket=String(p.ticket||''),subject=String(p.subject||'').replace(/[\r\n\u0000-\u001f\u007f]+/g,' ').trim(),body=String(p.body||'').trim(),reply=String(p.reply||'').trim();
 if(!/^[A-Za-z0-9_-]{12,80}$/.test(ticket)||!subject||subject.length>180||!body||body.length>5500||reply.length>254)return null;
 if(reply&&!/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(reply))return null;
 return {ticket:ticket,subject:subject.startsWith('[Órbita Space]')?subject:'[Órbita Space] '+subject,body:body,reply:reply};
}
function doPost(e){
 var params=e&&e.parameter,receipt=receiptParams(params,'send'),p=validateFeedback(params);
 var result=function(message,ok,status){return resultPage(message,ok,receipt,status)};
 if(!p)return result('Mensagem inválida. Revise os campos e tente novamente pelo formulário do aplicativo.',false,'invalid');
 var lock=LockService.getScriptLock();
 if(!lock.tryLock(1500))return result('Serviço ocupado. Aguarde e tente pelo aplicativo de e-mail se necessário.',false,'busy');
 try{
  var props=PropertiesService.getScriptProperties(),now=Date.now(),day=new Date(now).toISOString().slice(0,10),state;
  // Keep compatibility with 27 plus seven UTC dates of bounded deduplication.
  var prefix='orbita_feedback_day_',key=prefix+day,legacy=JSON.parse(props.getProperty('orbita_feedback_rate')||'null');
  var days=[];
  for(var i=0;i<7;i++)days.push(new Date(now-i*86400000).toISOString().slice(0,10));
  for(var j=0;j<days.length;j++){
   var old=JSON.parse(props.getProperty(prefix+days[j])||'null');
   if(!old&&legacy&&legacy.day===days[j])old=legacy;
   if(j===0)state=old;
   if(old&&old.tickets&&Object.prototype.hasOwnProperty.call(old.tickets,p.ticket))return result(old.tickets[p.ticket]==='sent'?'Esta solicitação já foi aceita pelo serviço de e-mail; não será duplicada.':'Já houve uma tentativa para esta solicitação. Se necessário, confirme com o desenvolvedor antes de reenviar.',old.tickets[p.ticket]==='sent',old.tickets[p.ticket]==='sent'?'duplicate':'uncertain');
  }
  if(!state)state={day:day,count:0,recent:[],tickets:{}};
  if(state.day!==day||!Number.isInteger(state.count)||!Array.isArray(state.recent)||!state.tickets)throw Error('Estado inválido');
  state.recent=state.recent.filter(function(t){return now-t<60000});
  if(state.count>=ORBITA_MAX_DAY||state.recent.length>=ORBITA_MAX_MINUTE||MailApp.getRemainingDailyQuota()<1)return result('Limite temporário atingido. Use o aplicativo de e-mail ou Gmail.',false,'limit');
  // Only our expired keys; never delete other project configuration.
  if(props.getKeys&&props.deleteProperty)for(var k of props.getKeys())if(k.startsWith(prefix)&&/^\d{4}-\d{2}-\d{2}$/.test(k.slice(prefix.length))&&!days.includes(k.slice(prefix.length)))props.deleteProperty(k);
  state.count++;state.recent.push(now);state.tickets[p.ticket]='pending';props.setProperty(key,JSON.stringify(state));
  var message={to:ORBITA_RECIPIENT,subject:p.subject,body:p.body+'\n\nProtocolo: '+p.ticket,name:'Órbita Space'};
  if(p.reply)message.replyTo=p.reply;
  try{MailApp.sendEmail(message)}catch(_){return result('O Google não confirmou o envio. Não será tentado novamente automaticamente.',false,'uncertain')}
  state.tickets[p.ticket]='sent';
  try{props.setProperty(key,JSON.stringify(state))}catch(_){/* reservation persists; duplicates blocked */}
  return result('O Google aceitou a mensagem para envio ao desenvolvedor. A entrega na caixa de entrada depende do serviço de e-mail.',true,'accepted');
 }catch(_){return result('Serviço indisponível. Use o aplicativo de e-mail ou Gmail.',false,'unavailable')}
 finally{lock.releaseLock()}
}
