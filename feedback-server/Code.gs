/* Optional relay. Deploy as a Web App under the developer's Google account.
   Fixed recipient; no inbox access, no Drive access, no public arbitrary mail relay. */
var ORBITA_RECIPIENT='iimunizz002@gmail.com';
var ORBITA_MAX_DAY=25, ORBITA_MAX_MINUTE=3;
function resultPage(message,ok){
 return HtmlService.createHtmlOutput('<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Órbita Space · Feedback</title><body style="background:#101010;color:#f3efff;font:16px/1.6 system-ui;padding:30px;max-width:640px;margin:auto"><h1>Órbita Space</h1><h2>'+(ok?'Solicitação processada':'Não foi possível confirmar o envio')+'</h2><p>'+message+'</p><p>Você pode fechar esta janela e voltar à plataforma.</p></body></html>').setTitle('Órbita Space · Feedback');
}
function doGet(){return resultPage('Use a área de sugestões da Órbita Space para revisar e enviar sua mensagem. Nenhum e-mail foi enviado nesta visita.',false)}
function validateFeedback(p){
 if(!p||p.website)return null;
 var ticket=String(p.ticket||''),subject=String(p.subject||'').replace(/[\r\n\u0000-\u001f\u007f]+/g,' ').trim(),body=String(p.body||'').trim(),reply=String(p.reply||'').trim();
 if(!/^[A-Za-z0-9_-]{12,80}$/.test(ticket)||!subject||subject.length>180||!body||body.length>5500||reply.length>254)return null;
 if(reply&&!/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(reply))return null;
 return {ticket:ticket,subject:subject.startsWith('[Órbita Space]')?subject:'[Órbita Space] '+subject,body:body,reply:reply};
}
function doPost(e){
 var p=validateFeedback(e&&e.parameter);
 if(!p)return resultPage('Mensagem inválida. Revise os campos e tente novamente pelo formulário do aplicativo.',false);
 var lock=LockService.getScriptLock();
 if(!lock.tryLock(1500))return resultPage('Serviço ocupado. Aguarde e tente pelo aplicativo de e-mail se necessário.',false);
 try{
  var props=PropertiesService.getScriptProperties(),now=Date.now(),day=new Date(now).toISOString().slice(0,10),state;
  try{state=JSON.parse(props.getProperty('orbita_feedback_rate')||'null')}catch(_){return resultPage('Serviço temporariamente indisponível. Use o e-mail tradicional.',false)}
  if(!state||state.day!==day)state={day:day,count:0,recent:[],tickets:{}};
  if(Object.prototype.hasOwnProperty.call(state.tickets,p.ticket)){
   return resultPage(state.tickets[p.ticket]==='sent'?'Esta solicitação já foi aceita pelo serviço de e-mail; não será duplicada.':'Já houve uma tentativa para esta solicitação. Se necessário, confirme com o desenvolvedor antes de reenviar.',state.tickets[p.ticket]==='sent');
  }
  state.recent=state.recent.filter(function(t){return now-t<60000});
  if(state.count>=ORBITA_MAX_DAY||state.recent.length>=ORBITA_MAX_MINUTE||MailApp.getRemainingDailyQuota()<1)return resultPage('Limite temporário atingido. Use o aplicativo de e-mail ou Gmail.',false);
  // Reserve before sending. An uncertain result is not silently retried.
  state.count++;state.recent.push(now);state.tickets[p.ticket]='pending';props.setProperty('orbita_feedback_rate',JSON.stringify(state));
  var message={to:ORBITA_RECIPIENT,subject:p.subject,body:p.body+'\n\nProtocolo: '+p.ticket,name:'Órbita Space'};
  if(p.reply)message.replyTo=p.reply;
  try{MailApp.sendEmail(message)}catch(_){return resultPage('O Google não confirmou o envio. Não será tentado novamente automaticamente. Use seu e-mail se necessário.',false)}
  state.tickets[p.ticket]='sent';
  try{props.setProperty('orbita_feedback_rate',JSON.stringify(state))}catch(_){/* reservation persists; duplicates blocked */}
  return resultPage('O Google aceitou a mensagem para envio ao desenvolvedor. A entrega na caixa de entrada depende do serviço de e-mail.',true);
 }catch(_){return resultPage('Serviço indisponível. Use o aplicativo de e-mail ou Gmail.',false)}
 finally{lock.releaseLock()}
}
