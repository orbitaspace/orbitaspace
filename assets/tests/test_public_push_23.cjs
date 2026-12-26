const assert=require('node:assert/strict'),fs=require('node:fs'),{DatabaseSync}=require('node:sqlite'),nodeCrypto=require('node:crypto');
(async()=>{
 const W=await import('../push-public/worker.mjs'),db=new DatabaseSync(':memory:');db.exec(fs.readFileSync('push-public/schema.sql','utf8'));
 const D1={prepare(sql){let args=[];return {bind(...v){args=v;return this},async first(){return db.prepare(sql).get(...args)||null},async all(){return {results:db.prepare(sql).all(...args)}},async run(){return {meta:{changes:Number(db.prepare(sql).run(...args).changes)}}}}},async batch(stmts){db.exec('BEGIN');try{const out=[];for(const s of stmts)out.push(await s.run());db.exec('COMMIT');return out}catch(e){db.exec('ROLLBACK');throw e}}};
 const sign=await crypto.subtle.generateKey({name:'ECDSA',namedCurve:'P-256'},true,['sign','verify']),jwk=await crypto.subtle.exportKey('jwk',sign.privateKey),env={DB:D1,VAPID_PRIVATE_JWK:JSON.stringify(jwk),ALLOWED_ORIGIN:'https://orbitaspace.github.io'},now=Date.parse('2026-12-23T12:00:00Z'),day='2026-12-23',a='a'.repeat(32),b='b'.repeat(32),id='f'.repeat(32),id2='e'.repeat(32);
 const A=W.b64(crypto.getRandomValues(new Uint8Array(32))),B=W.b64(crypto.getRandomValues(new Uint8Array(32)));
 for(const [i,t] of [[a,A],[b,B]])db.prepare('INSERT INTO accounts23(id,token_hash) VALUES(?,?)').run(i,await W.sha(t));
 const call=async(t,p,x=null,origin=env.ALLOWED_ORIGIN,n=now)=>{const r=await W.api(new Request('https://example.workers.dev'+p,{method:x===null?'GET':'POST',headers:{Authorization:'Bearer '+t,Origin:origin,'Content-Type':'application/json'},body:x===null?undefined:JSON.stringify(x)}),env,n);return [r.status,await r.json()]};
 assert.equal((await call('wrong','/v1/config'))[0],401);assert.equal((await call(A,'/v1/config',null,'https://evil.invalid'))[0],403);assert.equal((await call(A,'/v1/config'))[1].version,23);
 const recv=nodeCrypto.createECDH('prime256v1');recv.generateKeys();const auth=nodeCrypto.randomBytes(16),sub=endpoint=>({endpoint,keys:{p256dh:W.b64(recv.getPublicKey()),auth:W.b64(auth)}}),epA='https://fcm.googleapis.com/fcm/send/a',epB='https://web.push.apple.com/b';
 assert.equal((await call(A,'/v1/device',{id,name:'A',subscription:sub(epA)}))[0],200);
 assert.equal((await call(B,'/v1/device',{id,name:'B',subscription:sub(epB)}))[0],200);
 assert.equal((await call(B,'/v1/device',{id:id2,name:'attack',subscription:sub(epA)}))[0],409);assert.equal((await call(B,'/v1/device',{id:id2,subscription:sub('https://evil.invalid/abc')}))[0],400);
 assert.deepEqual((await call(A,'/v1/devices'))[1].devices.map(x=>x.name),['A']);assert.deepEqual((await call(B,'/v1/devices'))[1].devices.map(x=>x.name),['B']);
 const job={id:'1'.repeat(64),day,fire:now-1000,due:now+3600000};
 assert.equal((await call(A,'/v1/schedule',{revision:0,jobs:[job]}))[1].count,1);
 assert.equal((await call(B,'/v1/status?device='+id))[1].count,0);
 assert.equal((await call(B,'/v1/schedule',{revision:0,jobs:[job]}))[1].count,1); // same job ID in different tenants
 assert.equal((await call(A,'/v1/schedule',{revision:0,jobs:[]}))[0],409);
 const deliveries=[];const transport=async(ep,opt)=>{assert.equal(opt.redirect,'error');const payload=Buffer.from(opt.body),salt=payload.subarray(0,16),pkLen=payload[20],pk=payload.subarray(21,21+pkLen),shared=recv.computeSecret(pk),hk=(ikm,s,i,len)=>Buffer.from(nodeCrypto.hkdfSync('sha256',ikm,s,i,len)),ikm=hk(shared,auth,Buffer.concat([Buffer.from('WebPush: info\0'),recv.getPublicKey(),pk]),32),cek=hk(ikm,salt,Buffer.from('Content-Encoding: aes128gcm\0'),16),nonce=hk(ikm,salt,Buffer.from('Content-Encoding: nonce\0'),12),ct=payload.subarray(21+pkLen),dec=nodeCrypto.createDecipheriv('aes-128-gcm',cek,nonce);dec.setAuthTag(ct.subarray(-16));const plain=Buffer.concat([dec.update(ct.subarray(0,-16)),dec.final()]);assert.equal(plain.at(-1),2);deliveries.push([ep,JSON.parse(plain.subarray(0,-1).toString())]);return new Response(null,{status:201})};
 assert.equal((await W.tick(env,now,transport)).sent,2);assert.equal(deliveries.length,2);assert(deliveries.every(x=>x[1].job===job.id&&x[1].device===id));assert.equal((await W.tick(env,now+1000,transport)).sent,0);
 assert.equal((await call(B,'/v1/pause',{id}))[0],200);assert.equal((await call(A,'/v1/status?device='+id))[1].device.enabled,1);assert.equal((await call(B,'/v1/status?device='+id))[1].device.enabled,0);
 assert.equal((await call(B,'/v1/schedule',{revision:1,jobs:[]}))[0],200);assert.equal((await call(A,'/v1/status'))[1].count,1);
 assert.equal((await call(A,'/v1/test',{id,day}))[0],200);assert.equal((await call(A,'/v1/test',{id,day}))[0],429);assert.equal((await W.tick(env,now+60000,transport)).sent,1);assert.equal(deliveries.at(-1)[0],epA);assert(deliveries.at(-1)[1].test);
 db.prepare('UPDATE accounts23 SET enabled=0 WHERE id=?').run(a);assert.equal((await call(A,'/v1/status'))[0],401);assert.equal((await call(B,'/v1/status'))[0],200);
 db.prepare('DELETE FROM accounts23 WHERE id=?').run(a);for(const t of ['devices23','jobs23','deliveries23'])assert.equal(db.prepare('SELECT COUNT(*) n FROM '+t+' WHERE account_id=?').get(a).n,0);assert.equal((await call(B,'/v1/devices'))[1].devices.length,1);
 console.log('PASS: SQLite real, convite/hash, CORS, tenants isolados (mesmos IDs), endpoint global exclusivo, CAS, status, agenda, pausa, teste rate-limited, revogação/cascata, envio criptografado de dois usuários com decriptação independente; transporte simulado.');
})().catch(e=>{console.error(e);process.exitCode=1});
