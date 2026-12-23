/* Órbita Space 23 — invite-based multi-tenant Web Push service.
 * Single-file Cloudflare Workers ES module. No libraries or real credentials embedded.
 * Web Push encryption RFC 8291/8188 and VAPID RFC 8292. */
const enc=new TextEncoder(),DAY=86400000,MIN=60000,MAX_JOBS=1200,MAX_DEVICES=12;
const text=s=>enc.encode(s);
export function b64(bytes){let s='';for(const b of bytes)s+=String.fromCharCode(b);return btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/g,'')}
export function un64(s){if(typeof s!=='string'||!/^[A-Za-z0-9_-]+$/.test(s))throw Error('Base64url inválido');const v=atob(s.replace(/-/g,'+').replace(/_/g,'/').padEnd(Math.ceil(s.length/4)*4,'='));return Uint8Array.from(v,c=>c.charCodeAt(0))}
function cat(...a){const x=new Uint8Array(a.reduce((n,b)=>n+b.length,0));let p=0;for(const b of a){x.set(b,p);p+=b.length}return x}
export async function sha(s){return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',text(s))),x=>x.toString(16).padStart(2,'0')).join('')}
export function hostAllowed(raw){try{const u=new URL(raw),h=u.hostname.toLowerCase();return u.protocol==='https:'&&!u.username&&!u.password&&!u.port&&!u.hash&&u.pathname.length>1&&raw.length<=2500&&(h==='fcm.googleapis.com'||h==='updates.push.services.mozilla.com'||h==='push.services.mozilla.com'||h==='web.push.apple.com'||h.endsWith('.push.apple.com')||h.endsWith('.notify.windows.com')||h==='notify.windows.com')}catch{return false}}
export function publicKey(jwk){const x=un64(jwk.x),y=un64(jwk.y);if(jwk.kty!=='EC'||jwk.crv!=='P-256'||x.length!==32||y.length!==32||un64(jwk.d).length!==32)throw Error('Chave VAPID inválida');return b64(cat(Uint8Array.of(4),x,y))}
const hkdf=async(ikm,salt,info,bits)=>new Uint8Array(await crypto.subtle.deriveBits({name:'HKDF',hash:'SHA-256',salt,info},await crypto.subtle.importKey('raw',ikm,'HKDF',false,['deriveBits']),bits));
export async function encryptPush(subscription,payload){
 const ua=un64(subscription.p256dh),auth=un64(subscription.auth);if(ua.length!==65||ua[0]!==4||auth.length!==16)throw Error('Chave de inscrição inválida');
 const server=await crypto.subtle.generateKey({name:'ECDH',namedCurve:'P-256'},true,['deriveBits']),as=new Uint8Array(await crypto.subtle.exportKey('raw',server.publicKey)),uk=await crypto.subtle.importKey('raw',ua,{name:'ECDH',namedCurve:'P-256'},false,[]);
 const shared=new Uint8Array(await crypto.subtle.deriveBits({name:'ECDH',public:uk},server.privateKey,256)),salt=crypto.getRandomValues(new Uint8Array(16)),ikm=await hkdf(shared,auth,cat(text('WebPush: info\0'),ua,as),256);
 const [cek,nonce]=await Promise.all([hkdf(ikm,salt,text('Content-Encoding: aes128gcm\0'),128),hkdf(ikm,salt,text('Content-Encoding: nonce\0'),96)]);
 const plain=cat(text(JSON.stringify(payload)),Uint8Array.of(2));if(plain.length+16>=4096)throw Error('Aviso excede o limite');
 const encrypted=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv:nonce,tagLength:128},await crypto.subtle.importKey('raw',cek,'AES-GCM',false,['encrypt']),plain));
 const rs=new Uint8Array(4);new DataView(rs.buffer).setUint32(0,4096);return cat(salt,rs,Uint8Array.of(as.length),as,encrypted)
}
let signingCache;
export async function authorization(endpoint,jwk,subject,now=Date.now()){
 const pub=publicKey(jwk);if(!signingCache||signingCache.d!==jwk.d){signingCache={d:jwk.d,key:await crypto.subtle.importKey('jwk',{...jwk,key_ops:['sign']},{name:'ECDSA',namedCurve:'P-256'},false,['sign'])}}
 const head=b64(text(JSON.stringify({typ:'JWT',alg:'ES256'}))),body=b64(text(JSON.stringify({aud:new URL(endpoint).origin,exp:Math.floor(now/1000)+12*3600,sub:subject}))),unsigned=head+'.'+body;
 const sig=new Uint8Array(await crypto.subtle.sign({name:'ECDSA',hash:'SHA-256'},signingCache.key,text(unsigned)));return 'vapid t='+unsigned+'.'+b64(sig)+', k='+pub
}
export async function sendPush(device,job,env,transport=fetch,now=Date.now()){
 if(!hostAllowed(device.endpoint))return {ok:false,permanent:true,error:'endpoint inválido'};
 const jwk=JSON.parse(env.VAPID_PRIVATE_JWK),body=await encryptPush(device,{orbitaPush22:true,day:job.day,job:job.id,test:job.test===1,device:device.id}),auth=await authorization(device.endpoint,jwk,env.VAPID_SUBJECT||'https://orbitaspace.github.io/orbitaspace/',now);
 const result=await transport(device.endpoint,{method:'POST',headers:{Authorization:auth,'Content-Encoding':'aes128gcm','Content-Type':'application/octet-stream',TTL:String(Math.max(0,Math.min(86400,Math.ceil((job.expires-now)/1000)))),Urgency:'high',Topic:job.id.replace(/[^A-Za-z0-9_-]/g,'').slice(0,32)},body,redirect:'error',signal:AbortSignal.timeout(15000)});
 if(result.ok)return {ok:true};const status=result.status;try{await result.body?.cancel()}catch{}
 return {ok:false,expired:status===404||status===410,permanent:status>=400&&status<500&&![408,425,429].includes(status),error:'Serviço push HTTP '+status}
}
class HttpError extends Error{constructor(status,message){super(message);this.status=status}}
const requireValue=(cond,msg)=>{if(!cond)throw new HttpError(400,msg)};
const validId=s=>typeof s==='string'&&/^[a-f0-9]{32}$/.test(s),validDay=s=>typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&!Number.isNaN(Date.parse(s))&&new Date(s+'T12:00:00Z').toISOString().slice(0,10)===s;
const validTime=s=>typeof s==='string'&&/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(s);
const allowedOrigin=env=>env.ALLOWED_ORIGIN||'https://orbitaspace.github.io';
function response(env,status,body){return new Response(body===null?null:JSON.stringify(body),{status,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','Access-Control-Allow-Origin':allowedOrigin(env),'Access-Control-Allow-Headers':'Authorization, Content-Type','Access-Control-Allow-Methods':'GET, POST, OPTIONS','Vary':'Origin','X-Content-Type-Options':'nosniff'}})}
async function body(req){const n=Number(req.headers.get('Content-Length')||0);if(n>262144)throw new HttpError(413,'Pedido muito grande');const reader=req.body?.getReader();if(!reader)throw new HttpError(400,'JSON ausente');let count=0;const parts=[];while(true){const {done,value}=await reader.read();if(done)break;count+=value.length;if(count>262144){await reader.cancel();throw new HttpError(413,'Pedido muito grande')}parts.push(value)}try{const b=JSON.parse(new TextDecoder().decode(cat(...parts)));if(!b||typeof b!=='object'||Array.isArray(b))throw Error();return b}catch{throw new HttpError(400,'JSON inválido')}}
function timezone(v){try{if(typeof v!=='string'||v.length>80)throw Error();new Intl.DateTimeFormat('en-US',{timeZone:v});return v}catch{return 'America/Sao_Paulo'}}
export function canonicalJobs(jobs,now=Date.now()){requireValue(Array.isArray(jobs)&&jobs.length<=MAX_JOBS,'Limite de 1.200 lembretes nos próximos 90 dias.');const ids=new Set(),out=[];for(const j of jobs){requireValue(j&&typeof j.id==='string'&&/^[a-f0-9]{64}$/.test(j.id)&&!ids.has(j.id)&&validDay(j.day)&&Number.isSafeInteger(j.fire)&&Number.isSafeInteger(j.due)&&j.fire<=j.due&&j.due-j.fire<=7*DAY&&j.due>=now-2*DAY&&j.due<=now+92*DAY,'Lembrete inválido ou fora da janela.');ids.add(j.id);out.push({id:j.id,day:j.day,fire:j.fire,due:j.due})}return out.sort((a,b)=>a.id.localeCompare(b.id))}
export function quietAt(device,now){if(device.test||!device.quiet||device.quiet_start===device.quiet_end)return false;const p=new Intl.DateTimeFormat('en-GB',{timeZone:timezone(device.timezone),hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(new Date(now)),t=p.slice(0,5);return device.quiet_start<device.quiet_end?t>=device.quiet_start&&t<device.quiet_end:t>=device.quiet_start||t<device.quiet_end}

// Account scope is derived ONLY from an authenticated server-side token hash.
// All reads and mutations use the account_id; a token never selects an arbitrary account.
async function account(req,env){const h=req.headers.get('Authorization')||'';if(!/^Bearer [A-Za-z0-9_-]{43,128}$/.test(h))throw new HttpError(401,'Código de conexão inválido.');const a=await env.DB.prepare('SELECT id FROM accounts23 WHERE token_hash=? AND enabled=1').bind(await sha(h.slice(7))).first();if(!a)throw new HttpError(401,'Código indisponível ou revogado.');return a.id}
async function info(db,a){const o=await db.prepare('SELECT revision,hash,updated_at,job_count AS count,(SELECT last_run FROM cron23 WHERE id=1) AS cron_at FROM accounts23 WHERE id=? AND enabled=1').bind(a).first();if(!o)throw new HttpError(401,'Conta desativada.');return o}
async function schedule(db,a,x,now){
 requireValue(Number.isSafeInteger(x.revision)&&x.revision>=0,'Revisão inválida');
 const rows=canonicalJobs(x.jobs,now),raw=JSON.stringify(rows),hash=await sha(raw),old=await info(db,a);
 if(old.hash===hash)return old;if(old.revision!==x.revision)throw new HttpError(409,'Agenda mudou em outro aparelho. Sincronize antes de publicar.');
 const token=crypto.randomUUID(),q=(s,...args)=>db.prepare(s).bind(...args);
 const out=await db.batch([
  q('UPDATE accounts23 SET revision=revision+1,hash=?,write_token=?,updated_at=?,job_count=? WHERE id=? AND enabled=1 AND revision=?',hash,token,now,rows.length,a,x.revision),
  q("DELETE FROM jobs23 WHERE account_id=? AND test=0 AND EXISTS(SELECT 1 FROM accounts23 WHERE id=? AND enabled=1 AND write_token=?) AND id NOT IN(SELECT json_extract(value,'$.id') FROM json_each(?))",a,a,token,raw),
  q("INSERT INTO jobs23(account_id,id,day,fire,due,expires,target,test) SELECT ?,json_extract(value,'$.id'),json_extract(value,'$.day'),json_extract(value,'$.fire'),json_extract(value,'$.due'),json_extract(value,'$.due')+86400000,NULL,0 FROM json_each(?) WHERE EXISTS(SELECT 1 FROM accounts23 WHERE id=? AND enabled=1 AND write_token=?) ON CONFLICT(account_id,id) DO NOTHING",a,raw,a,token)]);
 const current=await info(db,a);if(!out[0].meta.changes&&current.hash!==hash)throw new HttpError(409,'Agenda mudou em outro aparelho.');return current
}
async function registration(db,a,x,now){
 requireValue(validId(x.id),'Dispositivo inválido');const s=x.subscription;requireValue(s&&hostAllowed(s.endpoint)&&s.keys,'Endpoint inválido.');
 try{const pk=un64(s.keys.p256dh),auth=un64(s.keys.auth);if(pk.length!==65||pk[0]!==4||auth.length!==16)throw Error();await crypto.subtle.importKey('raw',pk,{name:'ECDH',namedCurve:'P-256'},false,[])}catch{throw new HttpError(400,'Inscrição inválida.')}
 // Globally unique endpoint, never remove or overwrite another account's subscription.
 const name=String(x.name||'Dispositivo').trim().slice(0,70)||'Dispositivo',start=validTime(x.quietStart)?x.quietStart:'22:00',end=validTime(x.quietEnd)?x.quietEnd:'07:00';
 const q=(s,...args)=>db.prepare(s).bind(...args);
 const result=await db.batch([
  q('DELETE FROM devices23 WHERE account_id=? AND endpoint=? AND id<>? AND EXISTS(SELECT 1 FROM accounts23 WHERE id=? AND enabled=1)',a,s.endpoint,x.id,a),
  q("INSERT INTO devices23(account_id,id,name,endpoint,p256dh,auth,enabled,quiet,quiet_start,quiet_end,timezone,updated_at) SELECT ?,?,?,?,?,?,?,?,?,?,?,? WHERE EXISTS(SELECT 1 FROM accounts23 WHERE id=? AND enabled=1) AND NOT EXISTS(SELECT 1 FROM devices23 WHERE endpoint=? AND account_id<>?) AND (EXISTS(SELECT 1 FROM devices23 WHERE account_id=? AND id=?) OR (SELECT COUNT(*) FROM devices23 WHERE account_id=?)<12) ON CONFLICT(account_id,id) DO UPDATE SET name=excluded.name,endpoint=excluded.endpoint,p256dh=excluded.p256dh,auth=excluded.auth,enabled=excluded.enabled,quiet=excluded.quiet,quiet_start=excluded.quiet_start,quiet_end=excluded.quiet_end,timezone=excluded.timezone,updated_at=excluded.updated_at,last_error=''",a,x.id,name,s.endpoint,s.keys.p256dh,s.keys.auth,x.enabled===false?0:1,x.quiet===true?1:0,start,end,timezone(x.timezone),now,a,s.endpoint,a,a,x.id,a)
 ]);
 if(!result[1].meta.changes)throw new HttpError(409,'Não foi possível registrar: limite ou inscrição indisponível. Desative o espaço anterior.');return {registered:true,enabled:x.enabled!==false}
}
async function testJob(db,a,x,now){
 requireValue(validId(x.id),'Dispositivo inválido');const d=await db.prepare('SELECT enabled FROM devices23 WHERE account_id=? AND id=?').bind(a,x.id).first();if(!d?.enabled)throw new HttpError(409,'Ative neste aparelho.');
 const day=validDay(x.day)?x.day:new Date(now).toISOString().slice(0,10),fire=now+MIN,id='test_'+crypto.randomUUID().replace(/-/g,'');
 const r=await db.prepare("INSERT INTO jobs23(account_id,id,day,fire,due,expires,target,test) SELECT ?,?,?,?,?,?,?,1 WHERE EXISTS(SELECT 1 FROM accounts23 WHERE id=? AND enabled=1) AND EXISTS(SELECT 1 FROM devices23 WHERE account_id=? AND id=? AND enabled=1) AND NOT EXISTS(SELECT 1 FROM jobs23 WHERE account_id=? AND target=? AND test=1 AND fire>?)").bind(a,id,day,fire,fire,fire+15*MIN,x.id,a,a,x.id,a,x.id,now-5*MIN).run();
 if(!r.meta.changes)throw new HttpError(429,'Aguarde cinco minutos antes de agendar novo teste.');return {scheduledAt:fire}
}
export async function api(req,env,now=Date.now()){
 try{const o=req.headers.get('Origin');if(o&&o!==allowedOrigin(env))return response(env,403,{error:'Origem não autorizada.'});if(req.method==='OPTIONS')return response(env,204,null);const a=await account(req,env),db=env.DB,u=new URL(req.url),p=u.pathname;
 if(req.method==='GET'){
  if(p==='/v1/config')return response(env,200,{version:23,publicKey:publicKey(JSON.parse(env.VAPID_PRIVATE_JWK)),limit:1200,horizon:90});
  if(p==='/v1/status'){const d=u.searchParams.get('device');const m=await info(db,a);return response(env,200,{...m,device:validId(d)?(await db.prepare('SELECT enabled,last_sent,last_error FROM devices23 WHERE account_id=? AND id=?').bind(a,d).first())||null:null})}
  if(p==='/v1/devices')return response(env,200,{devices:(await db.prepare('SELECT id,name,enabled,updated_at,last_sent,last_error FROM devices23 WHERE account_id=? ORDER BY updated_at DESC').bind(a).all()).results});
 }else if(req.method==='POST'){
  const x=await body(req);if(p==='/v1/schedule')return response(env,200,await schedule(db,a,x,now));if(p==='/v1/device')return response(env,200,await registration(db,a,x,now));if(p==='/v1/test')return response(env,200,await testJob(db,a,x,now));
  if(p==='/v1/pause'||p==='/v1/remove'){requireValue(validId(x.id),'Dispositivo inválido');if(p.endsWith('remove'))await db.prepare('DELETE FROM devices23 WHERE account_id=? AND id=?').bind(a,x.id).run();else await db.prepare('UPDATE devices23 SET enabled=0,updated_at=? WHERE account_id=? AND id=?').bind(now,a,x.id).run();return response(env,200,{disabled:true})}
 }return response(env,404,{error:'Rota não encontrada.'})
 }catch(e){return response(env,e instanceof HttpError?e.status:503,{error:e instanceof HttpError?e.message:'Serviço temporariamente indisponível.'})}
}
export async function tick(env,now=Date.now(),transport=fetch){
 const db=env.DB;await db.batch([db.prepare('UPDATE cron23 SET last_run=? WHERE id=1').bind(now),db.prepare('DELETE FROM jobs23 WHERE expires<?').bind(now),db.prepare('DELETE FROM deliveries23 WHERE updated_at<?').bind(now-14*DAY)]);
 // All joins include the tenant key. The global cap keeps free-tier usage bounded.
 const due=(await db.prepare("SELECT j.account_id,j.id AS job_id,j.day,j.fire,j.due,j.expires,j.test,d.id AS device_id,d.quiet,d.quiet_start,d.quiet_end,d.timezone,COALESCE(l.attempts,0) AS attempts FROM jobs23 j JOIN accounts23 a ON a.id=j.account_id AND a.enabled=1 JOIN devices23 d ON d.account_id=j.account_id AND d.enabled=1 AND (j.target IS NULL OR j.target=d.id) LEFT JOIN deliveries23 l ON l.account_id=j.account_id AND l.job_id=j.id AND l.device_id=d.id WHERE j.fire<=? AND j.expires>=? AND (l.state IS NULL OR (l.state NOT IN ('sent','failed') AND l.lease_until<=? AND l.next_try<=? AND l.attempts<5)) ORDER BY j.fire,j.account_id,j.id,d.id LIMIT 4").bind(now,now,now,now).all()).results;
 let sent=0;for(const row of due){const a=row.account_id,d=row.device_id,j=row.job_id,token=crypto.randomUUID();
  const claim=await db.prepare("INSERT INTO deliveries23(account_id,device_id,job_id,state,attempts,lease_until,token,next_try,updated_at) SELECT ?,?,?,'sending',0,?,?,0,? WHERE EXISTS(SELECT 1 FROM accounts23 WHERE id=? AND enabled=1) AND EXISTS(SELECT 1 FROM jobs23 WHERE account_id=? AND id=? AND expires>=?) AND EXISTS(SELECT 1 FROM devices23 WHERE account_id=? AND id=? AND enabled=1) ON CONFLICT(account_id,device_id,job_id) DO UPDATE SET state='sending',lease_until=excluded.lease_until,token=excluded.token,updated_at=excluded.updated_at WHERE deliveries23.state NOT IN ('sent','failed') AND deliveries23.lease_until<=? AND deliveries23.next_try<=? AND deliveries23.attempts<5 RETURNING token").bind(a,d,j,now+5*MIN,token,now,a,a,j,now,a,d,now,now).first();
  if(claim?.token!==token)continue;
  if(quietAt(row,now)){await db.prepare("UPDATE deliveries23 SET state='retry',lease_until=0,next_try=?,updated_at=? WHERE account_id=? AND device_id=? AND job_id=? AND token=?").bind(now+10*MIN,now,a,d,j,token).run();continue}
  const fresh=await db.prepare('SELECT j.*,d.id AS device_id,d.endpoint,d.p256dh,d.auth FROM jobs23 j JOIN accounts23 a ON a.id=j.account_id AND a.enabled=1 JOIN devices23 d ON d.account_id=j.account_id AND d.id=? AND d.enabled=1 WHERE j.account_id=? AND j.id=? AND j.expires>=? AND (j.target IS NULL OR j.target=d.id)').bind(d,a,j,now).first();
  if(!fresh){await db.prepare('DELETE FROM deliveries23 WHERE account_id=? AND device_id=? AND job_id=? AND token=?').bind(a,d,j,token).run();continue}
  let r;try{r=await sendPush({...fresh,id:d},fresh,env,transport,now)}catch{r={ok:false,error:'Falha temporária'}}const n=row.attempts+1;
  await db.batch([db.prepare('UPDATE deliveries23 SET state=?,attempts=?,lease_until=0,next_try=?,updated_at=? WHERE account_id=? AND device_id=? AND job_id=? AND token=?').bind(r.ok?'sent':r.permanent||n>=5?'failed':'retry',n,now+Math.min(60,2**n)*MIN,now,a,d,j,token),db.prepare("UPDATE devices23 SET last_sent=CASE WHEN ?=1 THEN ? ELSE last_sent END,last_error=?,enabled=CASE WHEN ?=1 THEN 0 ELSE enabled END WHERE account_id=? AND id=? AND endpoint=?").bind(r.ok?1:0,now,r.ok?'':r.error||'Falha',r.expired?1:0,a,d,fresh.endpoint)]);if(r.ok)sent++
 }return {checked:due.length,sent}
}
export default {fetch(req,env){return api(req,env,Date.now())},scheduled(controller,env,ctx){ctx.waitUntil(tick(env,Date.now()))}};
