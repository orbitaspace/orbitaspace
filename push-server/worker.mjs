/* Órbita Space 22 — personal, authenticated, schedule-only Web Push service.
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
 const jwk=JSON.parse(env.VAPID_PRIVATE_JWK),body=await encryptPush(device,{orbitaPush22:true,day:job.day,job:job.id,test:job.test===1}),auth=await authorization(device.endpoint,jwk,env.VAPID_SUBJECT||'https://orbitaspace.github.io/orbitaspace/',now);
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
async function authorized(req,env){if(typeof env.PAIRING_TOKEN!=='string'||!/^[A-Za-z0-9_-]{43,128}$/.test(env.PAIRING_TOKEN))throw new HttpError(503,'Configure o segredo PAIRING_TOKEN no Worker.');const actual=req.headers.get('Authorization')||'';if(!actual.startsWith('Bearer ')||actual.length>140)return false;const [a,b]=await Promise.all([sha(actual.slice(7)),sha(env.PAIRING_TOKEN)]);let diff=0;for(let i=0;i<a.length;i++)diff|=a.charCodeAt(i)^b.charCodeAt(i);return diff===0}
async function body(req){const n=Number(req.headers.get('Content-Length')||0);if(n>262144)throw new HttpError(413,'Pedido muito grande');const reader=req.body?.getReader();if(!reader)throw new HttpError(400,'JSON ausente');let count=0;const parts=[];while(true){const {done,value}=await reader.read();if(done)break;count+=value.length;if(count>262144){await reader.cancel();throw new HttpError(413,'Pedido muito grande')}parts.push(value)}try{const b=JSON.parse(new TextDecoder().decode(cat(...parts)));if(!b||typeof b!=='object'||Array.isArray(b))throw Error();return b}catch{throw new HttpError(400,'JSON inválido')}}
export async function scheduleInfo(env){const m=await env.DB.prepare('SELECT revision,hash,updated_at,cron_at,job_count AS count FROM push_schedule WHERE id=1').first();if(!m)throw new HttpError(503,'Banco D1 ainda não preparado. Execute schema.sql.');return {...m,count:Number(m.count)}}
function timezone(v){try{if(typeof v!=='string'||v.length>80)throw Error();new Intl.DateTimeFormat('en-US',{timeZone:v});return v}catch{return 'America/Sao_Paulo'}}
export function canonicalJobs(jobs,now=Date.now()){requireValue(Array.isArray(jobs)&&jobs.length<=MAX_JOBS,'Limite de 1.200 lembretes nos próximos 90 dias.');const ids=new Set(),out=[];for(const j of jobs){requireValue(j&&typeof j.id==='string'&&/^[a-f0-9]{64}$/.test(j.id)&&!ids.has(j.id)&&validDay(j.day)&&Number.isSafeInteger(j.fire)&&Number.isSafeInteger(j.due)&&j.fire<=j.due&&j.due-j.fire<=7*DAY&&j.due>=now-2*DAY&&j.due<=now+92*DAY,'Lembrete inválido ou fora da janela.');ids.add(j.id);out.push({id:j.id,day:j.day,fire:j.fire,due:j.due})}return out.sort((a,b)=>a.id.localeCompare(b.id))}
async function syncSchedule(env,input,now){
 requireValue(Number.isSafeInteger(input.revision)&&input.revision>=0,'Revisão inválida');const jobs=canonicalJobs(input.jobs,now),serialized=JSON.stringify(jobs),hash=await sha(serialized),old=await scheduleInfo(env);
 if(old.hash===hash)return old;if(old.revision!==input.revision)throw new HttpError(409,'Agenda alterada em outro dispositivo. Sincronize os dados antes de publicar.');
 const token=crypto.randomUUID(),db=env.DB,p=(sql,...a)=>db.prepare(sql).bind(...a);
 const results=await db.batch([
 p('UPDATE push_schedule SET revision=revision+1,hash=?,token=?,updated_at=?,job_count=? WHERE id=1 AND revision=?',hash,token,now,jobs.length,input.revision),
 p("DELETE FROM push_jobs WHERE test=0 AND EXISTS(SELECT 1 FROM push_schedule WHERE id=1 AND token=?) AND id NOT IN (SELECT json_extract(value,'$.id') FROM json_each(?))",token,serialized),
 p("INSERT INTO push_jobs(id,day,fire,due,expires,target,test) SELECT json_extract(value,'$.id'),json_extract(value,'$.day'),json_extract(value,'$.fire'),json_extract(value,'$.due'),json_extract(value,'$.due')+86400000,NULL,0 FROM json_each(?) WHERE EXISTS(SELECT 1 FROM push_schedule WHERE id=1 AND token=?) ON CONFLICT(id) DO NOTHING",serialized,token)
 ]);
 if(!results[0].meta.changes){const current=await scheduleInfo(env);if(current.hash===hash)return current;throw new HttpError(409,'Agenda alterada em outro dispositivo.')}return scheduleInfo(env)
}
async function device(env,x,now){requireValue(validId(x.id),'Identificador inválido');const s=x.subscription;requireValue(s&&hostAllowed(s.endpoint)&&s.keys,'Endpoint de push não autorizado.');let pk,auth;try{pk=un64(s.keys.p256dh);auth=un64(s.keys.auth)}catch{throw new HttpError(400,'Chaves de inscrição inválidas.')}requireValue(pk.length===65&&pk[0]===4&&auth.length===16,'Chaves de inscrição inválidas.');try{await crypto.subtle.importKey('raw',pk,{name:'ECDH',namedCurve:'P-256'},false,[])}catch{throw new HttpError(400,'Chave ECDH inválida.')}
 const db=env.DB,existing=await db.prepare('SELECT id FROM push_devices WHERE id=? OR endpoint=?').bind(x.id,s.endpoint).first(),count=await db.prepare('SELECT COUNT(*) AS n FROM push_devices').first();if(!existing&&count.n>=MAX_DEVICES)throw new HttpError(409,'Limite de 12 dispositivos. Remova um aparelho antigo.');
 const name=String(x.name||'Dispositivo').trim().slice(0,70)||'Dispositivo',tz=timezone(x.timezone),start=validTime(x.quietStart)?x.quietStart:'22:00',end=validTime(x.quietEnd)?x.quietEnd:'07:00';
 await db.batch([db.prepare('DELETE FROM push_devices WHERE endpoint=? AND id<>?').bind(s.endpoint,x.id),db.prepare('INSERT INTO push_devices(id,name,endpoint,p256dh,auth,enabled,quiet,quiet_start,quiet_end,timezone,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET name=excluded.name,endpoint=excluded.endpoint,p256dh=excluded.p256dh,auth=excluded.auth,enabled=excluded.enabled,quiet=excluded.quiet,quiet_start=excluded.quiet_start,quiet_end=excluded.quiet_end,timezone=excluded.timezone,updated_at=excluded.updated_at,last_error=\'\'').bind(x.id,name,s.endpoint,s.keys.p256dh,s.keys.auth,x.enabled===false?0:1,x.quiet===true?1:0,start,end,tz,now)]);return {registered:true,enabled:x.enabled!==false}
}
async function status(env,id){const m=await scheduleInfo(env);const d=validId(id)?await env.DB.prepare('SELECT enabled,last_sent,last_error FROM push_devices WHERE id=?').bind(id).first():null;return {...m,device:d||null}}
async function queueTest(env,x,now){requireValue(validId(x.id),'Dispositivo inválido');const dev=await env.DB.prepare('SELECT enabled FROM push_devices WHERE id=?').bind(x.id).first();if(!dev?.enabled)throw new HttpError(409,'Ative as notificações neste dispositivo primeiro.');const pending=await env.DB.prepare('SELECT id,fire FROM push_jobs WHERE target=? AND test=1 AND expires>? AND NOT EXISTS(SELECT 1 FROM push_deliveries d WHERE d.job_id=push_jobs.id AND d.device_id=? AND d.state IN (\'sent\',\'failed\')) LIMIT 1').bind(x.id,now,x.id).first();if(pending)return {scheduledAt:pending.fire};const day=validDay(x.day)?x.day:new Date(now).toISOString().slice(0,10),fire=now+MIN,id='test_'+crypto.randomUUID().replace(/-/g,'');await env.DB.prepare('INSERT INTO push_jobs(id,day,fire,due,expires,target,test) VALUES(?,?,?,?,?,?,1)').bind(id,day,fire,fire,fire+15*MIN,x.id).run();return {scheduledAt:fire}}
export async function api(req,env,now=Date.now()){
 try{const o=req.headers.get('Origin');if(o&&o!==allowedOrigin(env))return response(env,403,{error:'Origem não autorizada.'});if(req.method==='OPTIONS')return response(env,204,null);if(!await authorized(req,env))return response(env,401,{error:'Código de conexão inválido.'});
 const u=new URL(req.url),path=u.pathname;if(req.method==='GET'){
 if(path==='/v1/config'){await scheduleInfo(env);return response(env,200,{version:22,publicKey:publicKey(JSON.parse(env.VAPID_PRIVATE_JWK)),limit:MAX_JOBS,horizon:90})}
 if(path==='/v1/status')return response(env,200,await status(env,u.searchParams.get('device')));
 if(path==='/v1/devices'){const r=await env.DB.prepare('SELECT id,name,enabled,updated_at,last_sent,last_error FROM push_devices ORDER BY updated_at DESC').all();return response(env,200,{devices:r.results})}
 }else if(req.method==='POST'){
 const x=await body(req);if(path==='/v1/device')return response(env,200,await device(env,x,now));
 if(path==='/v1/schedule')return response(env,200,await syncSchedule(env,x,now));
 if(path==='/v1/test')return response(env,200,await queueTest(env,x,now));
 if(path==='/v1/pause'||path==='/v1/remove'){requireValue(validId(x.id),'Identificador inválido');if(path.endsWith('remove'))await env.DB.prepare('DELETE FROM push_devices WHERE id=?').bind(x.id).run();else await env.DB.prepare('UPDATE push_devices SET enabled=0,updated_at=? WHERE id=?').bind(now,x.id).run();return response(env,200,{disabled:true})}
 }return response(env,404,{error:'Rota não encontrada.'})
 }catch(e){return response(env,e instanceof HttpError?e.status:503,{error:e instanceof HttpError?e.message:'Serviço não preparado ou temporariamente indisponível. Confira D1 e as variáveis secretas.'})}
}
export function quietAt(device,now){if(device.test||!device.quiet||device.quiet_start===device.quiet_end)return false;const p=new Intl.DateTimeFormat('en-GB',{timeZone:timezone(device.timezone),hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(new Date(now)),t=p.slice(0,5);return device.quiet_start<device.quiet_end?t>=device.quiet_start&&t<device.quiet_end:t>=device.quiet_start||t<device.quiet_end}
// A lease prevents concurrent scheduled workers from sending the same occurrence.
// Topic plus notification tag coalesces retried delivery after ambiguous network failures.
export async function tick(env,now=Date.now(),transport=fetch){
 const db=env.DB;await db.prepare('UPDATE push_schedule SET cron_at=? WHERE id=1').bind(now).run();
 await db.batch([db.prepare('DELETE FROM push_jobs WHERE expires<?').bind(now),db.prepare('DELETE FROM push_deliveries WHERE updated_at<?').bind(now-14*DAY)]);
 const rows=(await db.prepare("SELECT j.id AS job_id,j.day,j.fire,j.due,j.expires,j.test,d.id AS device_id,d.endpoint,d.p256dh,d.auth,d.quiet,d.quiet_start,d.quiet_end,d.timezone,COALESCE(l.attempts,0) AS attempts FROM push_jobs j JOIN push_devices d ON d.enabled=1 AND (j.target IS NULL OR j.target=d.id) LEFT JOIN push_deliveries l ON l.job_id=j.id AND l.device_id=d.id WHERE j.fire<=? AND j.expires>=? AND (l.state IS NULL OR (l.state NOT IN ('sent','failed') AND l.lease_until<=? AND l.next_try<=? AND l.attempts<5)) ORDER BY j.test DESC,j.fire,j.id,d.id LIMIT 4").bind(now,now,now,now).all()).results;
 let sent=0;for(const row of rows){const token=crypto.randomUUID(),claim=await db.prepare("INSERT INTO push_deliveries(device_id,job_id,state,attempts,lease_until,token,next_try,updated_at) SELECT ?,?,'sending',0,?,?,0,? WHERE EXISTS(SELECT 1 FROM push_jobs j JOIN push_devices d ON d.id=? AND d.enabled=1 WHERE j.id=? AND j.fire<=? AND j.expires>=? AND (j.target IS NULL OR j.target=d.id)) ON CONFLICT(device_id,job_id) DO UPDATE SET state='sending',lease_until=excluded.lease_until,token=excluded.token,updated_at=excluded.updated_at WHERE push_deliveries.state NOT IN ('sent','failed') AND push_deliveries.lease_until<=? AND push_deliveries.next_try<=? AND push_deliveries.attempts<5 RETURNING token").bind(row.device_id,row.job_id,now+5*MIN,token,now,row.device_id,row.job_id,now,now,now,now).first();
 if(claim?.token!==token)continue;
 if(quietAt(row,now)){await db.prepare("UPDATE push_deliveries SET state='retry',lease_until=0,next_try=?,updated_at=? WHERE device_id=? AND job_id=? AND token=?").bind(now+10*MIN,now,row.device_id,row.job_id,token).run();continue}
 // Re-check source and device after claiming: a pause or deletion can happen during the cron.
 const fresh=await db.prepare('SELECT j.*,d.endpoint,d.p256dh,d.auth FROM push_jobs j JOIN push_devices d ON d.id=? AND d.enabled=1 WHERE j.id=? AND j.expires>=? AND (j.target IS NULL OR j.target=d.id)').bind(row.device_id,row.job_id,now).first();if(!fresh){await db.prepare('DELETE FROM push_deliveries WHERE device_id=? AND job_id=? AND token=?').bind(row.device_id,row.job_id,token).run();continue}
 let result;try{result=await sendPush(fresh,fresh,env,transport,now)}catch{result={ok:false,error:'Falha de envio temporária'}}
 const attempts=row.attempts+1,final=result.ok?'sent':result.permanent||attempts>=5?'failed':'retry';
 await db.batch([db.prepare('UPDATE push_deliveries SET state=?,attempts=?,lease_until=0,next_try=?,updated_at=? WHERE device_id=? AND job_id=? AND token=?').bind(final,attempts,now+Math.min(60,2**attempts)*MIN,now,row.device_id,row.job_id,token),db.prepare("UPDATE push_devices SET last_sent=CASE WHEN ?=1 THEN ? ELSE last_sent END,last_error=?,enabled=CASE WHEN ?=1 THEN 0 ELSE enabled END WHERE id=? AND endpoint=?").bind(result.ok?1:0,now,result.ok?'':result.error||'Falha de envio',result.expired?1:0,row.device_id,fresh.endpoint)]);
 if(result.ok)sent++
 }return {checked:rows.length,sent}
}
export default {fetch(request,env){return api(request,env,Date.now())},scheduled(controller,env,ctx){ctx.waitUntil(tick(env,Date.now()))}};
