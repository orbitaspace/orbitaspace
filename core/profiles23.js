/* Fase 23 — local workspaces, fixed identity per document. The legacy names
   remain unchanged. No authentication claim: shared-device users need
   separate browser/OS profiles for an actual security boundary. */
(() => {
 if(typeof window==='undefined'||!window.localStorage||!window.sessionStorage||typeof location==='undefined'||typeof history==='undefined')return;
 const LEGACY='legacy', REG='orbita23_profiles_registry', LAST='orbita23_last_profile', PREFIX='orbita23_profile:', PUSH='orbita23_push_owner', OWNER_HINT='orbita23_push_owner_hint', ID=/^[a-f0-9]{32}$/;
 const native=window.localStorage, session=window.sessionStorage;
 const valid=id=>id===LEGACY||typeof id==='string'&&ID.test(id);
 const initial=[{id:LEGACY,name:'Meu espaço original',createdAt:0,drive:'',status:'active'}];
 function list(){const unique=new Map(initial.map(x=>[x.id,{...x}]));for(let i=0;i<native.length;i++){const k=native.key(i);if(!k?.startsWith(REG+':'))continue;let x;try{x=JSON.parse(native.getItem(k))}catch{}if(x&&valid(x.id)&&k===REG+':'+x.id&&typeof x.name==='string'&&x.name.trim())unique.set(x.id,{id:x.id,name:x.name.trim().slice(0,60),createdAt:Number(x.createdAt)||0,drive:typeof x.drive==='string'?x.drive.slice(0,200):'',driveName:typeof x.driveName==='string'?x.driveName.slice(0,100):'',status:x.id===LEGACY?'active':(['archived','deleting','importing'].includes(x.status)?x.status:'active')})}return [...unique.values()].sort((a,b)=>a.createdAt-b.createdAt)}
 const put=x=>native.setItem(REG+':'+x.id,JSON.stringify(x));
 // Local entry gate: the PIN is a convenience barrier, not encryption or authentication.
 const gateEnabled=!!document.getElementById('profileGate233'),PIN='orbita233_pin:',CARD='orbita233_card:',ATTEMPT='orbita233_attempt:',TICKET='orbita233_entry_ticket',ITERATIONS=210000;
 const pinRaw=p=>native.getItem(PIN+p),hasPin=p=>pinRaw(p)!==null;
 const validPin=v=>typeof v==='string'&&/^\d{4}$/.test(v);
 const safePhoto=v=>typeof v==='string'&&v.length<=180000&&/^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(v)?v:'';
 const hex=bytes=>Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('');
 const randomHex=n=>hex(crypto.getRandomValues(new Uint8Array(n)));
 function credential(p){let r;try{r=JSON.parse(pinRaw(p))}catch{}if(!r||r.v!==1||r.iterations!==ITERATIONS||!(/^[a-f0-9]{32}$/.test(r.salt))||!(/^[a-f0-9]{64}$/.test(r.hash)))throw Error('O PIN deste perfil está indisponível. Não foi possível liberar o acesso.');return r}
 async function derive(pin,salt){
  if(!validPin(pin)||!crypto?.subtle)throw Error('PIN inválido ou recurso criptográfico indisponível. Use a plataforma em HTTPS.');
  const key=await crypto.subtle.importKey('raw',new TextEncoder().encode(pin),'PBKDF2',false,['deriveBits']);
  return hex(new Uint8Array(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',iterations:ITERATIONS,salt:Uint8Array.from(salt.match(/../g),b=>parseInt(b,16))},key,256)));
 }
 async function newCredential(pin){const salt=randomHex(16);return JSON.stringify({v:1,iterations:ITERATIONS,salt,hash:await derive(pin,salt)})}
 const equalHex=(a,b)=>{let n=a.length^b.length;for(let i=0;i<a.length;i++)n|=a.charCodeAt(i)^b.charCodeAt(i);return n===0};
 async function verifyPin(p,pin){
  if(!hasPin(p))return true;
  const check=async()=>{
   const raw=pinRaw(p);if(raw===null)return true;
   let a={count:0,until:0};try{const old=JSON.parse(native.getItem(ATTEMPT+p)||'{}');a={count:Math.max(0,Math.min(99,Number(old.count)||0)),until:Math.max(0,Number(old.until)||0)}}catch{}
   if(Date.now()<a.until)throw Error('Muitas tentativas. Aguarde '+Math.ceil((a.until-Date.now())/1000)+' segundos.');
   if(!validPin(pin))throw Error('Informe o PIN de quatro dígitos.');
   const c=credential(p),h=await derive(pin,c.salt);
   if(raw!==pinRaw(p))throw Error('O PIN mudou. Tente novamente.');
   if(equalHex(h,c.hash)){native.removeItem(ATTEMPT+p);return true}
   a.count++;a.until=a.count%5===0?Date.now()+Math.min(900000,30000*2**Math.min(5,Math.floor(a.count/5)-1)):0;
   native.setItem(ATTEMPT+p,JSON.stringify(a));throw Error(a.until?'PIN incorreto. Aguarde '+Math.ceil((a.until-Date.now())/1000)+' segundos.':'PIN incorreto. Tente novamente.');
  };
  return navigator.locks?.request?navigator.locks.request('orbita233-pin:'+p,{mode:'exclusive'},check):check();
 }
 const url=new URL(location.href), explicit=url.searchParams.get('orbitaProfile'), known=id=>list().some(x=>x.id===id&&x.status==='active');
 // Single-use launch ticket; a copied profile URL or reload cannot skip selection.
 let ticket=null;try{if(gateEnabled){ticket=JSON.parse(session.getItem(TICKET)||'null');session.removeItem(TICKET)}}catch{}
 const entryAllowed=!gateEnabled||!!(ticket&&known(explicit)&&ticket.p===explicit&&ticket.nonce===url.searchParams.get('orbitaEntry')&&/^[a-f0-9]{32}$/.test(ticket.nonce)&&ticket.until>=Date.now()&&ticket.until<=Date.now()+30000&&ticket.seal===pinRaw(explicit));
 url.searchParams.delete('orbitaEntry');
 let chosen=gateEnabled&&!entryAllowed?LEGACY:explicit===null?native.getItem(LAST)||LEGACY:explicit;
 const invalidRoute=explicit!==null&&!known(explicit);
 if(!known(chosen))chosen=LEGACY;
 const id=chosen,prefix=id===LEGACY?'':PREFIX+id+':';
 if(gateEnabled&&entryAllowed){window.addEventListener('pagehide',e=>{if(e.persisted)document.body.classList.add('profile-locked')});window.addEventListener('pageshow',e=>{if(e.persisted){document.body.classList.add('profile-locked');location.reload()}})}
 if(entryAllowed&&!invalidRoute){url.searchParams.set('orbitaProfile',id);history.replaceState(history.state,'',url.href);native.setItem(LAST,id)}
 else if(gateEnabled)history.replaceState(history.state,'',url.href);
 function scope(storage){const visible=k=>entryAllowed&&typeof k==='string'&&(prefix?k.startsWith(prefix):!k.startsWith(PREFIX)&&!k.startsWith(REG+':')&&!k.startsWith(PIN)&&!k.startsWith(CARD)&&!k.startsWith(ATTEMPT)&&!k.startsWith(MODE)&&!k.startsWith(REC)&&![REG,LAST,OWNER_HINT,TICKET].includes(k));const keys=()=>Array.from({length:storage.length},(_,i)=>storage.key(i)).filter(visible);const keyOf=k=>prefix+String(k);return {getItem:k=>entryAllowed?storage.getItem(keyOf(k)):null,setItem:(k,v)=>{if(entryAllowed)storage.setItem(keyOf(k),v)},removeItem:k=>{if(entryAllowed)storage.removeItem(keyOf(k))},key:i=>{const k=keys()[i];return k===undefined?null:k.slice(prefix.length)},get length(){return keys().length}}}
 function clearPreferences(){for(const st of [local,scopedSession]){const keys=Array.from({length:st.length},(_,i)=>st.key(i)).filter(k=>id!==LEGACY||/^orbita[_-]/.test(k||''));for(const k of keys)if(k!==null)st.removeItem(k)}}
 function dbName(name,p=id){if(!valid(p))throw Error('Perfil inválido');return p===LEGACY?name:name+'__profile_'+p}
 function route(p){if(!known(p))throw Error('Perfil desconhecido.');const u=new URL(location.href);u.searchParams.delete('calendarDay');u.searchParams.set('orbitaProfile',p);u.hash='';return u.href}
 function canSwitch(){return entryAllowed&&!managementBusy && !(globalThis.BackupManager?.restoring||globalThis.BackupManager?.exporting||globalThis.BackupManager?.resetting||(typeof BackupManager!=='undefined'&&(BackupManager.restoring||BackupManager.exporting||BackupManager.resetting))||(typeof GoogleDrive!=='undefined'&&(GoogleDrive.busy||GoogleDrive.syncBusy||GoogleDrive.storageBusy))||(typeof WebPush22!=='undefined'&&WebPush22.busy)||(typeof Actions!=='undefined'&&Actions.profileSaving)||(typeof WritingImport!=='undefined'&&WritingImport.busy)||(typeof ScientificWriting!=='undefined'&&ScientificWriting.session?.dirty)||(typeof Stopwatch!=='undefined'&&Stopwatch.running)||(typeof StudyStation!=='undefined'&&StudyStation.draft?.running)||(typeof Flashcards!=='undefined'&&Flashcards.session&&!Flashcards.session.paused)||(typeof Exercises!=='undefined'&&Exercises.draft))}
 function esc(v){return Utils.escapeHTML(String(v??''))}
 async function switchTo(p){if(p===id&&!invalidRoute&&!accessBlocked){UI.closeModal();return}if(!known(p))return UI.toast('Perfil não encontrado.','warning');if(!canSwitch())return UI.toast('Conclua operações, salve ou pause sessões e edições antes de trocar de espaço.','warning');if(!confirm('Abrir outro espaço local? Os dados deste perfil permanecerão neste navegador.'))return;native.setItem(LAST,p);if(gateEnabled&&location.replace)location.replace(route(p));else location.assign(route(p))}
 function create(ev){ev.preventDefault();const name=String(new FormData(ev.currentTarget).get('name')||'').trim().slice(0,60);if(!name)return; if(!canSwitch())return UI.toast('Conclua as operações antes de criar o perfil.','warning');try{const rows=list();if(rows.length>=20)return UI.toast('Limite de 20 espaços locais. Use outro perfil de navegador.','warning');const p={id:Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join(''),name,createdAt:Date.now(),drive:''};put(p);native.setItem(LAST,p.id);location.assign(route(p.id))}catch{UI.toast('Não foi possível criar com segurança. Nenhum dado anterior foi removido.','warning')}}
 function rename(ev){ev.preventDefault();const name=String(new FormData(ev.currentTarget).get('name')||'').trim().slice(0,60);if(!name)return;if(!entryAllowed||invalidRoute||accessBlocked||!known(id)||managementBusy)return UI.toast('Abra um espaço ativo antes de renomear.','warning');try{put({...list().find(x=>x.id===id),name});manage();paint()}catch{UI.toast('Não foi possível salvar o nome.','warning')}}
 async function bindDrive(account,accountName=''){if(!entryAllowed||invalidRoute||accessBlocked||!known(id))throw Error('Espaço indisponível.');if(typeof account!=='string'||!account||account.length>200)throw Error('Não foi possível confirmar a identidade da conta Google.');const p=list().find(x=>x.id===id);const db=await new Promise((resolve,reject)=>{const r=indexedDB.open('orbita23_drive_bindings',1);r.onupgradeneeded=()=>r.result.createObjectStore('binding');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);r.onblocked=()=>reject(Error('Registro de contas bloqueado.'))});
 try{await new Promise((resolve,reject)=>{const tx=db.transaction('binding','readwrite'),s=tx.objectStore('binding'),a=s.get('account:'+account),b=s.get('profile:'+id);let n=0,err;tx.oncomplete=resolve;tx.onabort=()=>reject(err||tx.error||Error('Vínculo cancelado.'));const check=()=>{if(++n!==2)return;if(b.result&&b.result!==account||p.drive&&p.drive!==account){err=Error('Este espaço está vinculado a outra conta Google. Use outro espaço local.');tx.abort();return}if(a.result&&a.result!==id||list().some(x=>x.id!==id&&x.drive===account)){err=Error('Esta conta Google já está vinculada a outro espaço local. Selecione o espaço correspondente.');tx.abort();return}s.put(id,'account:'+account);s.put(account,'profile:'+id)};a.onsuccess=b.onsuccess=check})}finally{db.close()}if(p.drive!==account||p.driveName!==accountName)put({...list().find(x=>x.id===id),drive:account,driveName:String(accountName||'').slice(0,100)});return true}
 function readCard(p){try{const x=JSON.parse(native.getItem(CARD+p)||'null');if(x&&typeof x.name==='string')return {name:x.name.trim().slice(0,60),photo:safePhoto(x.photo),seed:x.seed===true}}catch{}return null}
 function writeCard(p,name,photo='',seed=false){const data=JSON.stringify({name:String(name||'').trim().slice(0,60),photo:safePhoto(photo),seed});if(native.getItem(CARD+p)!==data)native.setItem(CARD+p,data)}
 function cardName(row){return readCard(row.id)?.name||row.name}
 function photoMarkup(row){const v=readCard(row.id),name=cardName(row),initials=name.trim().split(/\s+/).slice(0,2).map(x=>Array.from(x)[0]||'').join('').toUpperCase();return '<span class="p233-avatar" aria-hidden="true">'+(v?.photo?'<img src="'+v.photo+'" alt="">':esc(initials||'E'))+'</span>'}
 function publicIdentity(profile,config,fallback){const alias=config?.studentAlias,clean=v=>typeof v==='string'?v.trim():'';return [clean(profile?.preferredName),clean(profile?.fullName),typeof alias==='string'&&alias!=='Estudante'?alias.trim():'',fallback].find(x=>x)||'Estudante'}
 function syncCard(){
  if(!entryAllowed||!gateEnabled||!known(id)||typeof State==='undefined')return;
  const row=list().find(x=>x.id===id),old=readCard(id);if(old?.seed&&!State.profile)return;
  try{writeCard(id,publicIdentity(State.profile,State.config,row.name),State.profile?.photo)}catch{} // academic data unaffected by quota
 }
 async function seedProfile(){
  const old=readCard(id);if(!entryAllowed||!old?.seed||State.profile)return;
  try{await new Promise((resolve,reject)=>{const tx=DB.db.transaction('meta','readwrite'),s=tx.objectStore('meta'),q=s.get('student_profile');q.onsuccess=()=>{if(!q.result)s.put({id:'student_profile',preferredName:old.name,photo:old.photo})};tx.oncomplete=resolve;tx.onabort=()=>reject(tx.error||Error('Perfil não salvo'))});await State.reloadAll()}catch{UI.toast('A foto da entrada foi preservada. Você pode editar o perfil depois.','warning')}
 }
 // Read just the two legacy identity records, once, for existing unprotected
 // cards. Do not initialize databases, run migrations, or read study records.
 async function migrateCard(row){
  if(readCard(row.id)||hasPin(row.id)||row.status!=='active'||typeof indexedDB==='undefined')return;
  const record=await new Promise(resolve=>{let cancelled=false,settled=false,timer;const done=v=>{if(settled)return;settled=true;clearTimeout(timer);resolve(v)};timer=setTimeout(()=>{cancelled=true;done(null)},1500);
   try{const q=indexedDB.open(dbName('orbita_Universal_DB',row.id));q.onupgradeneeded=()=>{q.transaction.abort();done(null)};q.onerror=q.onblocked=()=>done(null);q.onsuccess=()=>{const db=q.result;if(cancelled||settled||!db.objectStoreNames.contains('meta')){db.close();done(null);return}try{const tx=db.transaction('meta','readonly'),s=tx.objectStore('meta'),a=s.get('student_profile'),b=s.get('course_config');tx.oncomplete=()=>{db.close();done({profile:a.result,config:b.result})};tx.onabort=tx.onerror=()=>{db.close();done(null)}}catch{db.close();done(null)}}}catch{done(null)}
  });
  if(record&&known(row.id)&&!hasPin(row.id)&&!readCard(row.id))try{writeCard(row.id,publicIdentity(record.profile,record.config,row.name),record.profile?.photo)}catch{}
 }
 const gateHost=()=>document.getElementById('profileGateContent'),gateMessage=()=>document.getElementById('profileGateMessage');
 let gatePage='list',gateBusy=false,pendingProfile=explicit,pendingDay=url.searchParams.get('calendarDay');
 function gateError(message){const el=gateMessage();if(el)el.textContent=message||''}
 function renderGate(){
  if(!gateEnabled||entryAllowed)return;
  gatePage='list';const el=gateHost();if(!el)return;
  const rows=list(),active=rows.filter(x=>x.status==='active');
  const buttons=active.map(row=>'<div class="p234-profile-wrap"><button type="button" class="p233-profile'+(row.id===pendingProfile?' p233-highlight':'')+'" data-p23="'+esc(row.id)+'" onclick="Profile23.choose(this.dataset.p23)">'+photoMarkup(row)+'<strong>'+esc(cardName(row))+'</strong>'+(cardName(row)!==row.name?'<span class="p233-space-label">'+esc(row.name)+'</span>':'')+'<span class="p233-meta">'+(hasPin(row.id)?'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 1 1 8 0v3"/></svg> PIN '+(accessMode(row.id)==='shared'?'compartilhado':'ativo'):'Acesso sem PIN')+'</span></button>'+(row.drive?'<button type="button" class="p234-refresh" data-p23="'+esc(row.id)+'" onclick="Profile23.refreshAccess(this.dataset.p23)">Atualizar acesso</button>':'')+'</div>').join('');
  const pending=active.find(x=>x.id===pendingProfile);
  el.innerHTML='<div class="p233-heading"><h1 id="profileGateTitle" tabindex="-1">Quem vai estudar?</h1><p>Escolha seu perfil para continuar para seu espaço acadêmico.</p></div>'+(pendingDay&&pending?'<p class="p233-notice">Há um lembrete de calendário para '+esc(cardName(pending))+'. Selecione esse perfil para conferi-lo.</p>':'')+'<div class="p233-profiles">'+buttons+'<button type="button" class="p233-profile p233-create" onclick="Profile23.createScreen()"><span class="p233-avatar">+</span><strong>Criar perfil</strong><span class="p233-meta">Novo espaço independente</span></button><button type="button" class="p233-profile p233-create" onclick="Profile23.connectExisting()"><span class="p233-avatar" aria-hidden="true">↓</span><strong>Conectar perfil existente</strong><span class="p233-meta">Recuperar pelo Google Drive</span></button></div>'+(rows.some(x=>x.status!=='active')?'<p class="p233-hint">Espaços arquivados, em importação ou em exclusão podem ser gerenciados dentro de um perfil ativo. Para retomar uma importação, conecte novamente a mesma conta Google.</p>':'');
  gateError('');
 }
 function startGate(){
  if(entryAllowed)return;
  document.body.classList.add('profile-locked');
  document.documentElement.setAttribute('data-theme',window.matchMedia?.('(prefers-color-scheme: dark)').matches?'dark':'light');
  renderGate();
  if(pendingProfile&&!known(pendingProfile))gateError('O espaço indicado não está disponível. Selecione outro perfil.');
  Promise.allSettled(list().map(migrateCard)).then(()=>{if(gatePage==='list'&&!gateBusy)renderGate()});
  navigator.serviceWorker?.addEventListener('message',e=>{if(e.data?.type==='ORB_CALENDAR_OPEN'&&known(e.data.profile||LEGACY)){pendingProfile=e.data.profile||LEGACY;pendingDay=e.data.day;if(gatePage==='list'&&!gateBusy)renderGate()}});
  window.addEventListener('storage',e=>{if(gatePage==='list'&&!gateBusy&&e.key&&(e.key.startsWith(REG+':')||e.key.startsWith(CARD)||e.key.startsWith(PIN)))renderGate()});
 }
 function entryLink(p,seal){
  if(!known(p)||pinRaw(p)!==seal)throw Error('O perfil ou PIN mudou. Tente novamente.');
  const next=new URL(location.href),nonce=randomHex(16);
  next.searchParams.set('orbitaProfile',p);next.searchParams.set('orbitaEntry',nonce);
  if(p===pendingProfile&&/^\d{4}-\d{2}-\d{2}$/.test(pendingDay||''))next.searchParams.set('calendarDay',pendingDay);else next.searchParams.delete('calendarDay');
  next.hash='';session.setItem(TICKET,JSON.stringify({p,nonce,until:Date.now()+30000,seal}));location.replace?location.replace(next.href):location.assign(next.href);
 }
 async function choose(p){
  if(!gateEnabled||entryAllowed||gateBusy||!known(p))return;
  if(!hasPin(p)){try{gateBusy=true;entryLink(p,null)}catch(e){gateBusy=false;gateError('Não foi possível abrir o perfil. Confira o armazenamento local.')}return}
  gatePage='pin';const row=list().find(x=>x.id===p);gateHost().innerHTML='<div class="p233-pinbox">'+photoMarkup(row)+'<h1>'+esc(cardName(row))+'</h1><p>Digite seu PIN para entrar neste espaço.</p><form data-p23="'+esc(p)+'" onsubmit="Profile23.enterPin(event)" class="p233-form"><label for="p233Pin">PIN de quatro dígitos</label><input id="p233Pin" name="pin" type="password" inputmode="numeric" pattern="[0-9]{4}" maxlength="4" autocomplete="off" required><button type="submit" class="btn btn-primary">Entrar</button><button type="button" class="btn btn-secondary" onclick="Profile23.backGate()">Voltar aos perfis</button></form><button type="button" class="btn btn-secondary" data-p23="'+esc(p)+'" onclick="Profile23.recoverScreen(this.dataset.p23)">Esqueci meu PIN</button>'+(row.drive?'<button type="button" class="btn btn-secondary" data-p23="'+esc(p)+'" onclick="Profile23.refreshAccess(this.dataset.p23)">Atualizar acesso pelo Drive</button>':'')+'<p class="p233-hint">O PIN é uma proteção local de conveniência.</p></div>';
  gateError('');document.getElementById('p233Pin')?.focus();
 }
 async function enterPin(ev){ev.preventDefault();if(gateBusy||entryAllowed||gatePage!=='pin')return;const p=ev.currentTarget.dataset.p23,form=new FormData(ev.currentTarget);gateBusy=true;
  try{if(!known(p))throw Error('Perfil indisponível.');const seal=pinRaw(p);await verifyPin(p,form.get('pin'));if(!known(p))throw Error('Perfil indisponível.');entryLink(p,seal)}
  catch(e){gateBusy=false;gateError(e.message);const input=document.getElementById('p233Pin');if(input){input.value='';input.focus()}}
 }
 function backGate(){if(!gateBusy)renderGate()}
 function createScreen(){if(!gateEnabled||entryAllowed||gateBusy)return;gatePage='create';gateHost().innerHTML='<div class="p233-pinbox"><h1>Criar perfil</h1><p>Seu próprio espaço, com dados e Google Drive independentes.</p><form class="p233-form" onsubmit="Profile23.createFromGate(event)"><label>Nome para exibir<input name="name" required maxlength="60" autocomplete="off"></label><label>Foto (opcional)<input name="photo" type="file" accept="image/jpeg,image/png,image/webp"></label><label>PIN opcional de quatro dígitos<input name="pin" type="password" inputmode="numeric" maxlength="4" pattern="[0-9]{4}" autocomplete="new-password"></label><label>Repita o PIN (se informado)<input name="repeat" type="password" inputmode="numeric" maxlength="4" pattern="[0-9]{4}" autocomplete="new-password"></label><button class="btn btn-primary" type="submit">Criar e entrar</button><button type="button" class="btn btn-secondary" onclick="Profile23.backGate()">Voltar aos perfis</button></form><p class="p233-hint">Sem PIN se os dois campos estiverem vazios. A foto e o nome ficam visíveis antes da entrada.</p></div>';gateError('')}
 async function createFromGate(ev){
  ev.preventDefault();if(gateBusy||entryAllowed||gatePage!=='create')return;
  const form=new FormData(ev.currentTarget),name=String(form.get('name')||'').trim().slice(0,60),pin=String(form.get('pin')||''),repeat=String(form.get('repeat')||'');let p,committed=false;gateBusy=true;
  try{if(!name)throw Error('Informe o nome.');if(list().length>=20)throw Error('Limite de 20 espaços locais.');if((pin||repeat)&&(!validPin(pin)||pin!==repeat))throw Error('Os PINs devem ser iguais e conter quatro dígitos.');
   const file=form.get('photo'),photo=file?.size?await Actions.compressProfilePhoto(file):'',credential=pin?await newCredential(pin):null;
   p=randomHex(16);if(list().some(x=>x.id===p))throw Error('Identificador já existente. Tente novamente.');
   // Publish the registry row only after its optional PIN and display card exist.
   if(credential)native.setItem(PIN+p,credential);native.setItem(MODE+p,credential?'local':'none');writeCard(p,name,photo,true);put({id:p,name,createdAt:Date.now(),drive:'',status:'active'});committed=true;entryLink(p,credential);
  }catch(e){if(p&&!committed){native.removeItem(PIN+p);native.removeItem(CARD+p)}gateBusy=false;gateError(e.message||'Não foi possível criar o perfil.')}
 }
 function exitProfiles(){if(!canSwitch())return UI.toast('Salve edições, finalize ou pause as sessões antes de bloquear o espaço.','warning');const u=new URL(location.href);u.searchParams.delete('orbitaProfile');u.searchParams.delete('orbitaEntry');u.searchParams.delete('calendarDay');u.hash='';session.removeItem(TICKET);if(location.replace)location.replace(u.href);else location.assign(u.href)}
 function pinSettings(){if(!entryAllowed||!known(id)||accessBlocked)return;
  if(accessMode(id)==='shared')return portableSettings();
  const enabled=hasPin(id);
  UI.openModal({title:enabled?'Alterar ou remover PIN':'Proteger este perfil com PIN',bodyHTML:'<form class="p23-stack" onsubmit="Profile23.savePin(event)"><p>PIN opcional para evitar acessos casuais neste dispositivo. Não criptografa os arquivos nem protege contra quem controla o navegador. Nome e foto continuam visíveis.</p>'+(enabled?'<label class="form-group">PIN atual<input name="old" class="form-control" type="password" inputmode="numeric" maxlength="4" pattern="[0-9]{4}" required autocomplete="off"></label>':'')+'<label class="form-group">Novo PIN<input name="pin" class="form-control" type="password" inputmode="numeric" maxlength="4" pattern="[0-9]{4}" autocomplete="new-password"></label><label class="form-group">Confirme o novo PIN<input name="repeat" class="form-control" type="password" inputmode="numeric" maxlength="4" pattern="[0-9]{4}" autocomplete="new-password"></label><p>Guarde o PIN e gere um código de recuperação. Para compartilhar o PIN ou definir a preferência em outros navegadores, use Portabilidade do PIN no Drive.</p><div class="p232-actions"><button class="btn btn-primary" type="submit" name="action" value="save">Salvar PIN</button>'+(enabled?'<button class="btn btn-secondary" type="submit" name="action" value="remove">Remover PIN</button>':'')+'</div></form>'})
 }
 async function savePin(ev){ev.preventDefault();if(!entryAllowed||!known(id)||managementBusy||accessBlocked)return;if(accessMode(id)==='shared')return portableSettings();const f=new FormData(ev.currentTarget),remove=ev.submitter?.value==='remove',pin=String(f.get('pin')||''),repeat=String(f.get('repeat')||'');managementBusy=true;
  try{if(!remove&&(!validPin(pin)||pin!==repeat))throw Error('Os dois PINs novos devem ser iguais, com quatro dígitos.');const previous=pinRaw(id);await verifyPin(id,f.get('old'));const next=remove?null:await newCredential(pin);if(pinRaw(id)!==previous)throw Error('O PIN mudou em outra janela. Abra novamente.');if(next===null){native.removeItem(PIN+id);native.removeItem(REC+id)}else native.setItem(PIN+id,next);native.setItem(MODE+id,next?'local':'none');native.removeItem(ATTEMPT+id);UI.closeModal();App.renderCurrentView();if(next&&!native.getItem(REC+id))showRecovery(await makeRecovery(id));else UI.toast(remove?'PIN removido.':'PIN salvo. Será solicitado na próxima entrada.','success')}
  catch(e){UI.toast(e.message||'Não foi possível salvar o PIN.','warning')}finally{managementBusy=false}
 }
 // Portable access metadata is local except when explicitly published to the
 // user's own private Drive. Recovery codes never leave this browser.
 const MODE='orbita234_mode:',REC='orbita234_recovery:';
 const accessMode=p=>native.getItem(MODE+p)==='shared'&&hasPin(p)?'shared':hasPin(p)?'local':'none';
 const hashText=async v=>hex(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(v))));
 function recoveryMask(code){return code.match(/.{1,4}/g).join('-').toUpperCase()}
 function normalizeCode(value){return String(value||'').trim().replace(/-/g,'').toLowerCase()}
 async function makeRecovery(p){const code=randomHex(16);native.setItem(REC+p,await hashText(p+':'+code));return recoveryMask(code)}
 function showRecovery(code){UI.openModal({title:'Código de recuperação',bodyHTML:'<div class="p23-stack"><p>Guarde este código fora do dispositivo. Ele é mostrado uma única vez, funciona offline neste navegador e não é sincronizado com o Drive. Gere outro se perder o código.</p><div class="p234-code" tabindex="0">'+esc(code)+'</div><p>A recuperação não apaga seus dados. Se o PIN estava compartilhado, a recuperação offline cria um PIN local; publique novamente o PIN compartilhado quando estiver online.</p></div>',footerHTML:'<button class="btn btn-primary" onclick="UI.closeModal()">Guardei o código</button>'})}
 function recoverySettings(){
  if(!entryAllowed||!known(id)||!hasPin(id))return UI.toast('Configure um PIN antes de gerar seu código.','warning');
  UI.openModal({title:'Gerar código de recuperação',bodyHTML:'<form class="p23-stack" onsubmit="Profile23.generateRecovery(event)"><p>'+ (native.getItem(REC+id)?'Gerar outro código invalida o anterior.':'Crie um código único para recuperar seu PIN offline.')+'</p><label class="form-group">PIN atual<input name="pin" type="password" class="form-control" inputmode="numeric" maxlength="4" pattern="[0-9]{4}" required autocomplete="off"></label><button class="btn btn-primary">Gerar código</button></form>'})
 }
 async function generateRecovery(ev){ev.preventDefault();if(!entryAllowed||!known(id)||!hasPin(id)||managementBusy)return;managementBusy=true;try{await verifyPin(id,new FormData(ev.currentTarget).get('pin'));showRecovery(await makeRecovery(id))}catch(e){UI.toast(e.message,'warning')}finally{managementBusy=false}}
 async function assertBoundAccount(p,account){
  const row=list().find(x=>x.id===p);if(!row||!row.drive||row.drive!==account)throw Error('Esta não é a conta Google vinculada a esse perfil.');
  const db=await openShared('orbita23_drive_bindings','binding');
  try{await new Promise((resolve,reject)=>{const tx=db.transaction('binding','readonly'),s=tx.objectStore('binding'),a=s.get('profile:'+p),b=s.get('account:'+account);tx.oncomplete=()=>a.result===account&&b.result===p?resolve():reject(Error('Vínculo local do Drive não confirmado.'));tx.onabort=()=>reject(tx.error||Error('Vínculo local indisponível.'))})}finally{db.close()}
 }
 function reserveBinding(p,account){return new Promise(async(resolve,reject)=>{let db;try{db=await openShared('orbita23_drive_bindings','binding');await new Promise((ok,no)=>{const tx=db.transaction('binding','readwrite'),s=tx.objectStore('binding'),a=s.get('account:'+account),b=s.get('profile:'+p);let count=0,reason;tx.oncomplete=ok;tx.onabort=()=>no(reason||tx.error||Error('Vínculo cancelado.'));const check=()=>{if(++count!==2)return;if((a.result&&a.result!==p)||(b.result&&b.result!==account)){reason=Error('Conta já vinculada a outro espaço local.');tx.abort();return}s.put(p,'account:'+account);s.put(account,'profile:'+p)};a.onsuccess=b.onsuccess=check});resolve()}catch(e){reject(e)}finally{db?.close()}})}
 function portableSettings(){
  if(!entryAllowed||!known(id)||accessBlocked)return;
  UI.openModal({title:'Portabilidade do PIN · Google Drive',bodyHTML:'<form class="p23-stack" onsubmit="Profile23.savePortable(event)"><p>Publique a preferência na sua conta Google vinculada. Não são enviados dados acadêmicos por esta ação. Para dispositivos já conectados, use Atualizar acesso na tela do PIN; offline, vale a configuração local mais recente.</p><label class="form-group">Preferência de acesso<select name="mode" class="form-control"><option value="shared" '+(accessMode(id)==='shared'?'selected':'')+'>PIN compartilhado</option><option value="local" '+(accessMode(id)==='local'?'selected':'')+'>PIN por dispositivo</option><option value="none" '+(accessMode(id)==='none'?'selected':'')+'>Sem PIN</option></select></label>'+(hasPin(id)?'<label class="form-group">PIN atual<input name="old" type="password" class="form-control" inputmode="numeric" pattern="[0-9]{4}" maxlength="4" required autocomplete="off"></label>':'')+'<label class="form-group">Novo PIN (deixe vazio para manter o atual)<input name="pin" type="password" class="form-control" inputmode="numeric" pattern="[0-9]{4}" maxlength="4" autocomplete="new-password"></label><label class="form-group">Repita o novo PIN<input name="repeat" type="password" class="form-control" inputmode="numeric" pattern="[0-9]{4}" maxlength="4" autocomplete="new-password"></label><p>Somente o modo compartilhado envia o verificador derivado do PIN, não o PIN legível. Quatro dígitos oferecem proteção casual, não criptografia dos dados. A conta Google vinculada também pode recuperar o acesso.</p><button class="btn btn-primary">Autorizar Google e publicar</button></form>'})
 }
 async function savePortable(ev){
  ev.preventDefault();if(!entryAllowed||!known(id)||managementBusy)return;
  const f=new FormData(ev.currentTarget),mode=f.get('mode'),pin=String(f.get('pin')||''),repeat=String(f.get('repeat')||''),previous=pinRaw(id);
  if(!['shared','local','none'].includes(mode)||mode!=='none'&&((pin||repeat)&&(!validPin(pin)||pin!==repeat)||!pin&&!previous))return UI.toast('Informe e repita um PIN de quatro dígitos ou mantenha o atual.','warning');
  if(!list().find(x=>x.id===id)?.drive)return UI.toast('Conecte sua conta Google neste perfil e prepare o Drive primeiro.','warning');
  managementBusy=true;
  try{const authorization=GoogleDrive.authorizePortable();const session=await authorization;await assertBoundAccount(id,session.user.permissionId);await verifyPin(id,f.get('old'));
   const next=mode==='none'?null:pin?await newCredential(pin):previous;
   if(pinRaw(id)!==previous)throw Error('O PIN mudou. Abra novamente.');
   const remote=await session.read(false);
   if(!confirm('Publicar a preferência '+(mode==='shared'?'PIN compartilhado':mode==='local'?'PIN por dispositivo':'Sem PIN')+' na conta '+session.user.displayName+'? Os arquivos acadêmicos não serão alterados.'))return;
   await session.publish(mode,next?JSON.parse(next):null,remote.accessId);
   if(pinRaw(id)!==previous)throw Error('A política foi publicada, mas o PIN local mudou. Atualize o acesso pelo Drive.');
   if(next===null){native.removeItem(PIN+id);native.removeItem(REC+id)}else native.setItem(PIN+id,next);
   native.setItem(MODE+id,mode);native.removeItem(ATTEMPT+id);UI.closeModal();App.renderCurrentView();if(next&&!native.getItem(REC+id))showRecovery(await makeRecovery(id));else UI.toast('Preferência publicada. Outros navegadores podem atualizar o acesso pelo Google.','success')
  }catch(e){UI.toast(e.message,'warning')}finally{managementBusy=false}
 }
 let cloudSession=null,cloudPreview=null;
 async function connectExisting(){
  if(!gateEnabled||entryAllowed||gateBusy)return;
  gateBusy=true;gatePage='cloud';cloudSession=cloudPreview=null;
  gateHost().innerHTML='<div class="p233-pinbox"><h1>Conectar perfil existente</h1><p>Autorize sua conta Google. A Órbita vai procurar sua cópia acadêmica privada e apresentar uma prévia.</p></div>';gateError('');
  try{cloudSession=await GoogleDrive.authorizePortable();cloudPreview=await cloudSession.read(true);showCloudPreview()}
  catch(e){cloudSession=cloudPreview=null;gatePage='list';renderGate();gateError(e.message)}finally{gateBusy=false}
 }
 function showCloudPreview(){
  const r=cloudPreview;if(!r)return;
  const existing=list().find(x=>x.drive===r.user.permissionId&&x.status!=='importing');
  if(existing){cloudSession=cloudPreview=null;renderGate();gateError('Esta conta já está vinculada ao espaço '+existing.name+'. Abra esse perfil ou recupere o acesso.');return}
  const p=r.data.meta.find(x=>x.id==='student_profile'),c=r.data.meta.find(x=>x.id==='course_config'),name=publicIdentity(p,c,r.user.displayName||'Meu espaço'),photo=safePhoto(p?.photo),mode=r.policy?.mode||'unpublished';
  const notice=mode==='shared'?'Digite o PIN compartilhado do perfil.':mode==='local'?'Crie um PIN local para este navegador.':mode==='none'?'A preferência publicada é sem PIN.':'O navegador original ainda não publicou uma preferência de acesso. Você pode escolher um PIN local ou deixar sem PIN.';
  const fields=mode==='none'?'':mode==='shared'?'<label>PIN compartilhado<input name="pin" type="password" inputmode="numeric" pattern="[0-9]{4}" maxlength="4" required autocomplete="off"></label>':'<label>PIN deste navegador'+(mode==='unpublished'?' (opcional)':'')+'<input name="pin" type="password" inputmode="numeric" pattern="[0-9]{4}" maxlength="4" '+(mode==='local'?'required':'')+' autocomplete="new-password"></label><label>Repita o PIN<input name="repeat" type="password" inputmode="numeric" pattern="[0-9]{4}" maxlength="4" autocomplete="new-password"></label>';
  gatePage='cloud-preview';
  const prepared={...r.data,bookBlobs:[],books:r.data.books.map(b=>({...b,hasBinary:false,fileSize:0}))},warnings=BackupManager.inspect(prepared);
  gateHost().innerHTML='<div class="p233-pinbox p234-preview">'+(photo?'<span class="p233-avatar"><img src="'+photo+'" alt=""></span>':'')+'<h1>'+esc(name)+'</h1><p>Conta Google: '+esc(r.user.displayName||'Conta confirmada')+'</p><p>Cópia: '+esc(r.snapshotDate||r.snapshotName)+'</p><div class="p234-preview-stats"><span><strong>'+r.data.subjects.length+'</strong>Disciplinas</span><span><strong>'+r.data.contents.length+'</strong>Conteúdos</span><span><strong>'+r.data.books.length+'</strong>Livros</span></div>'+(warnings.length?'<p class="p233-notice">'+warnings.length+' vínculos acadêmicos com avisos na cópia de origem. Os registros serão mantidos; confira a integridade depois.</p>':'')+'<p>'+notice+' PDFs são referências e podem ser recuperados individualmente. Nenhum arquivo do Drive será alterado.</p><form class="p233-form" onsubmit="Profile23.importExisting(event)">'+fields+'<button class="btn btn-primary">Conectar e recuperar perfil</button><button type="button" class="btn btn-secondary" onclick="Profile23.cancelCloud()">Cancelar</button></form></div>';
 }
 function cancelCloud(){if(gateBusy)return;cloudSession=cloudPreview=null;renderGate()}
 async function writeNewAcademic(p,data){
  const prepared={...data,bookBlobs:[],books:data.books.map(b=>({...b,hasBinary:false,fileSize:0})),meta:data.meta.map(m=>{const y={...m};delete y.gDriveSyncEnabled;return y})};BackupManager.validate(prepared);
  return new Promise((resolve,reject)=>{
   const r=indexedDB.open(dbName(DB.NAME,p),DB.VERSION);let created=false,reason;
   r.onupgradeneeded=e=>{try{if(e.oldVersion!==0||r.result.objectStoreNames.length)throw Error('Banco já existente. Nenhum registro foi sobrescrito.');created=true;for(const n of DB.STORES){const st=r.result.createObjectStore(n,{keyPath:'id'});for(const item of prepared[n])st.add(item)}}catch(e){reason=e;r.transaction.abort()}};
   r.onerror=()=>reject(reason||r.error||Error('Falha de importação.'));r.onblocked=()=>reject(Error('Banco local ocupado.'));
   r.onsuccess=()=>{r.result.close();created?resolve():reject(Error('Já existe um banco com esse identificador. Nenhum registro sobrescrito.'))};
  })
 }
 async function importExisting(ev){
  ev.preventDefault();if(gateBusy||entryAllowed||gatePage!=='cloud-preview'||!cloudPreview||!cloudSession)return;
  const f=new FormData(ev.currentTarget),pin=String(f.get('pin')||''),repeat=String(f.get('repeat')||''),r=cloudPreview,mode=r.policy?.mode||'unpublished';
  gateBusy=true;
  try{
   let next=null,chosenMode='none';
   if(mode==='shared'){
    const c=r.policy.verifier,k=ATTEMPT+'import:'+r.user.permissionId;let a={count:0,until:0};
    try{const v=JSON.parse(native.getItem(k)||'{}');a={count:Math.max(0,Math.min(99,Number(v.count)||0)),until:Number(v.until)||0}}catch{}
    if(Date.now()<a.until)throw Error('Muitas tentativas. Aguarde '+Math.ceil((a.until-Date.now())/1000)+' segundos.');
    if(!validPin(pin))throw Error('Informe quatro dígitos.');
    if(!equalHex(await derive(pin,c.salt),c.hash)){a.count++;a.until=a.count%5===0?Date.now()+30000:0;native.setItem(k,JSON.stringify(a));throw Error('PIN compartilhado incorreto.'+(a.until?' Aguarde 30 segundos.':''))}
    native.removeItem(k);next=JSON.stringify(c);chosenMode='shared'
   }
   else if(mode==='local'||mode==='unpublished'&&(pin||repeat)){if(!validPin(pin)||pin!==repeat)throw Error('Informe e repita os quatro dígitos.');next=await newCredential(pin);chosenMode='local'}
   const latest=await cloudSession.read(true);if(latest.snapshotId!==r.snapshotId||latest.accessId!==r.accessId||latest.root!==r.root||latest.user.permissionId!==r.user.permissionId){cloudPreview=latest;showCloudPreview();throw Error('O Drive mudou. Confira a nova prévia e confirme novamente.')}
   if(!locks()?.request)throw Error('Use um navegador atualizado com bloqueios seguros para recuperar um perfil.');
   await locks().request('orbita234-import:'+r.user.permissionId,{mode:'exclusive',ifAvailable:true},async lock=>{
    if(!lock)throw Error('Já existe importação desta conta em andamento. Feche a outra janela.');
    const prior=list().find(x=>x.drive===r.user.permissionId);
    if(prior&&prior.status!=='importing')throw Error('Conta já vinculada a outro espaço local.');
    if(!prior&&list().length>=20)throw Error('Limite de 20 espaços locais.');
    const p=prior?.id||randomHex(16),profile=latest.data.meta.find(x=>x.id==='student_profile'),config=latest.data.meta.find(x=>x.id==='course_config'),name=publicIdentity(profile,config,r.user.displayName||'Meu espaço').slice(0,60);
    if(!prior&&list().some(x=>x.id===p))throw Error('Identificador já existente.');
    const row={id:p,name,createdAt:prior?.createdAt||Date.now(),drive:r.user.permissionId,driveName:r.user.displayName,status:'importing'};
    if(!prior)put(row);await reserveBinding(p,r.user.permissionId);
    // Only an inaccessible, explicitly pending import can be retried.
    if(prior)await deleteDB(dbName(DB.NAME,p));
    await writeNewAcademic(p,latest.data);
    writeCard(p,name,profile?.photo);if(next)native.setItem(PIN+p,next);else native.removeItem(PIN+p);native.setItem(MODE+p,chosenMode);
    const hash=await hashText(GoogleDrive.normalized(latest.data));native.setItem(PREFIX+p+':orbita-sync37:'+latest.root,JSON.stringify({id:latest.snapshotId,hash}));
    put({...row,status:'active'});cloudSession=cloudPreview=null;
    entryLink(p,next);
   });
  }catch(e){gateBusy=false;gateError(e.message||'Recuperação interrompida. Retome a conexão pela tela inicial.')}
 }
 function recoverScreen(p){
  if(!gateEnabled||entryAllowed||gateBusy||!known(p)||!hasPin(p))return;
  gatePage='recover';const row=list().find(x=>x.id===p);
  gateHost().innerHTML='<div class="p233-pinbox"><h1>Recuperar acesso</h1><p>'+esc(cardName(row))+'</p><form class="p233-form" data-p23="'+esc(p)+'" onsubmit="Profile23.recoverPin(event)"><label>Método<select name="method"><option value="code">Código de recuperação (offline)</option>'+(row.drive?'<option value="google">Conta Google vinculada (online)</option>':'')+'</select></label><label>Código (se escolher recuperação offline)<input name="code" autocomplete="off" maxlength="40"></label><label>Novo PIN<input name="pin" type="password" inputmode="numeric" pattern="[0-9]{4}" maxlength="4" required autocomplete="new-password"></label><label>Repita o novo PIN<input name="repeat" type="password" inputmode="numeric" pattern="[0-9]{4}" maxlength="4" required autocomplete="new-password"></label><p class="p233-hint">Recuperação pelo código cria PIN local neste navegador; a recuperação Google pode atualizar o PIN compartilhado. Nenhum dado acadêmico será removido.</p><button class="btn btn-primary">Recuperar PIN</button><button type="button" class="btn btn-secondary" onclick="Profile23.backGate()">Voltar aos perfis</button></form></div>';gateError('');
 }
 async function recoverPin(ev){
  ev.preventDefault();if(gateBusy||entryAllowed||gatePage!=='recover')return;
  const p=ev.currentTarget.dataset.p23,f=new FormData(ev.currentTarget),pin=String(f.get('pin')||''),repeat=String(f.get('repeat')||''),method=f.get('method');
  if(!known(p)||!hasPin(p)||!validPin(pin)||pin!==repeat||!['code','google'].includes(method))return gateError('Informe e repita um PIN válido de quatro dígitos.');
  const previous=pinRaw(p);gateBusy=true;
  try{
   let session=null,codeSeal=null;
   if(method==='google'){
    session=await GoogleDrive.authorizePortable();await assertBoundAccount(p,session.user.permissionId);
   }else{const code=normalizeCode(f.get('code'));codeSeal=native.getItem(REC+p);if(!/^[a-f0-9]{32}$/.test(code)||!codeSeal||!equalHex(await hashText(p+':'+code),codeSeal))throw Error('Código de recuperação inválido, ausente ou já utilizado.')}
   const next=await newCredential(pin);let mode='local';
   if(session&&accessMode(p)==='shared'){
    const r=await session.read(false);if(r.policy?.mode==='shared'){if(!confirm('Atualizar também o PIN compartilhado desta conta no Drive?'))throw Error('Recuperação cancelada.');await session.publish('shared',JSON.parse(next),r.accessId);mode='shared'}
   }
   const commit=()=>{if(pinRaw(p)!==previous||method==='code'&&native.getItem(REC+p)!==codeSeal)throw Error('O acesso mudou em outra janela. Tente novamente.');native.setItem(PIN+p,next);native.setItem(MODE+p,mode);native.removeItem(REC+p);native.removeItem(ATTEMPT+p)};if(locks()?.request)await locks().request('orbita233-pin:'+p,{mode:'exclusive'},commit);else commit();
   gateBusy=false;renderGate();gateError('PIN redefinido. Selecione o perfil e entre. Gere um novo código de recuperação após entrar.');
  }catch(e){gateBusy=false;gateError(e.message||'Recuperação não concluída.')}
 }
 async function refreshAccess(p){
  if(!gateEnabled||entryAllowed||gateBusy||!known(p))return;gateBusy=true;
  try{const session=await GoogleDrive.authorizePortable();await assertBoundAccount(p,session.user.permissionId);const r=await session.read(false);
   if(!r.policy)throw Error('Nenhuma preferência foi publicada no Drive. Configure-a no perfil original.');
   const previous=pinRaw(p);
   if(r.policy.mode==='shared'){if(!confirm('Atualizar o PIN local com o verificador compartilhado desta conta Google?'))return;}
   else if(r.policy.mode==='none'){if(!confirm('A preferência publicada é sem PIN. Remover a proteção local neste navegador?'))return;}
   else{if(previous&&accessMode(p)==='local')throw Error('Este perfil já possui PIN local. Altere-o dentro do perfil ou recupere pelo Google.');throw Error(previous?'A preferência do Drive é PIN por dispositivo. Use Esqueci meu PIN para configurar outro.':'A preferência do Drive é PIN por dispositivo. Entre no perfil e configure o PIN em Meu Espaço.')}
   const commit=()=>{if(previous!==pinRaw(p)||!known(p))throw Error('O acesso mudou em outra janela. Tente novamente.');
    if(r.policy.mode==='shared'){native.setItem(PIN+p,JSON.stringify(r.policy.verifier));native.setItem(MODE+p,'shared')}
    else{native.removeItem(PIN+p);native.setItem(MODE+p,'none')}
    native.removeItem(ATTEMPT+p);if(previous!==pinRaw(p))native.removeItem(REC+p);
   };if(locks()?.request)await locks().request('orbita233-pin:'+p,{mode:'exclusive'},commit);else commit();
   renderGate();gateError('Preferência de acesso atualizada. Selecione o perfil para entrar.');
  }catch(e){gateError(e.message)}finally{gateBusy=false}
 }
 // A shared lifetime lock covers each open space. Destructive operations use
 // the same lock exclusively; release occurs when the document is destroyed.
 const lockName=p=>'orbita23-space:'+p;
 const locks=()=>typeof navigator!=='undefined'?navigator.locks:null;
 let managementBusy=false,accessBlocked=false;
 function acquire(){
  if(!entryAllowed||invalidRoute||!known(id))return Promise.resolve(false);
  if(!locks()?.request)return Promise.resolve(true); // normal read/use still works
  return new Promise(resolve=>{
   try{locks().request(lockName(id),{mode:'shared',ifAvailable:true},lock=>{
    if(!lock||!known(id)){resolve(false);return}
    resolve(true);return new Promise(()=>{}); // held for the document lifetime
   }).catch(()=>resolve(false))}catch{resolve(false)}
  })
 }
 function blocked(){if(gateEnabled){exitProfiles();return}accessBlocked=true;UI.openModal({title:'Espaço indisponível',bodyHTML:'<p>Este espaço está arquivado, em exclusão ou ocupado por uma operação de gerenciamento. Nenhum banco foi aberto.</p><button type="button" class="btn btn-primary" onclick="Profile23.manage()">Gerenciar espaços</button>'})}
 function target(p){return valid(p)&&p!==LEGACY&&p!==id?list().find(x=>x.id===p):null}
 function noOtherWindows(){return new Promise((resolve,reject)=>{
  const controller=typeof navigator!=='undefined'&&navigator.serviceWorker?.controller;
  if(!controller||typeof MessageChannel==='undefined')return reject(Error('Instale a atualização 25.0 e reabra a plataforma antes de excluir.'));
  const channel=new MessageChannel();let timer;
  const finish=(error)=>{clearTimeout(timer);channel.port1.close();error?reject(error):resolve(true)};
  channel.port1.onmessage=e=>finish(e.data?.version==='25.0'&&e.data?.safe===true?null:Error('Feche todas as outras abas e janelas da Órbita Space e confira se a versão 25.0 está instalada.'));
  timer=setTimeout(()=>finish(Error('Não foi possível conferir as outras janelas. Nenhum novo passo de exclusão foi iniciado.')),4000);
  try{controller.postMessage({type:'ORB_PROFILE_MANAGEMENT_CHECK'},[channel.port2])}catch(e){finish(e)}
 })}
 function openShared(name,store){return new Promise((resolve,reject)=>{
  const r=indexedDB.open(name,1);let rejected=false;
  r.onupgradeneeded=()=>r.result.createObjectStore(store);
  r.onsuccess=()=>{if(rejected)r.result.close();else resolve(r.result)};
  r.onerror=()=>reject(r.error);
  r.onblocked=()=>{rejected=true;reject(Error('Registro compartilhado ocupado. Feche as outras janelas.'))};
 })}
 async function assertNoPush(p){
  let v;try{v=JSON.parse(native.getItem(PREFIX+p+':orbita_webpush_private_22')||'{}')}catch{throw Error('Preferências de notificação ilegíveis. Confira-as no espaço antes de continuar.')}
  if(v?.active||v?.pendingPause||native.getItem(OWNER_HINT)===p)throw Error('Abra esse espaço e desative o Web Push, confirmando a desativação, antes de arquivar ou excluir.');
  const db=await openShared(PUSH,'owner');try{const active=await new Promise((resolve,reject)=>{const r=db.transaction('owner','readonly').objectStore('owner').get('current');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)});if(active?.profile===p)throw Error('O Web Push deste espaço ainda está vinculado. Desative-o no próprio espaço antes de continuar.')}finally{db.close()}
 }
 async function releaseDrive(p){
  const db=await openShared('orbita23_drive_bindings','binding');
  try{await new Promise((resolve,reject)=>{
   const tx=db.transaction('binding','readwrite'),s=tx.objectStore('binding'),r=s.get('profile:'+p.id);
   tx.oncomplete=resolve;tx.onabort=()=>reject(tx.error||Error('Não foi possível liberar o vínculo local do Drive.'));
   r.onsuccess=()=>{const accounts=[...new Set([r.result,p.drive].filter(x=>typeof x==='string'&&x))];s.delete('profile:'+p.id);for(const a of accounts){const q=s.get('account:'+a);q.onsuccess=()=>{if(q.result===p.id)s.delete('account:'+a)}}};
  })}finally{db.close()}
 }
 const profileDatabases=['orbita_Universal_DB','orbita_writing_sources_19','orbita-calendar-popup-ledger-21','orbita_pdf_index_18'];
 function deleteDB(name){return new Promise((resolve,reject)=>{
  const r=indexedDB.deleteDatabase(name);
  r.onsuccess=()=>resolve();r.onerror=()=>reject(r.error||Error('Falha ao apagar armazenamento local.'));
  r.onblocked=()=>reject(Error('Um banco ainda está aberto. A exclusão ficou pendente; feche outras janelas e retome.'));
 })}
 function removeKeys(storage,p){const pre=PREFIX+p+':';for(const k of Array.from({length:storage.length},(_,i)=>storage.key(i)))if(k?.startsWith(pre))storage.removeItem(k)}
 async function closeTargetNotifications(p){try{const r=await navigator.serviceWorker.getRegistration();if(r?.getNotifications)for(const n of await r.getNotifications())if(n.data?.profile===p)n.close()}catch{}}
 async function guardedChange(p,fn){
  if(managementBusy||!canSwitch())return UI.toast('Conclua as operações e sessões antes de gerenciar espaços.','warning');
  if(!target(p))return UI.toast('O espaço original e o espaço ativo não podem ser arquivados ou excluídos. Abra outro espaço primeiro.','warning');
  if(!locks()?.request)return UI.toast('Este navegador não disponibiliza bloqueios seguros entre abas. Use um navegador atualizado para gerenciar espaços.','warning');
  managementBusy=true;
  try{await locks().request(lockName(p),{mode:'exclusive',ifAvailable:true},async lock=>{
   if(!lock)throw Error('Este espaço está aberto em outra aba. Feche-a antes de continuar.');
   const row=target(p);if(!row)throw Error('Espaço não encontrado.');
   await fn(row);
  });manage();paint()}
  catch(e){manage();UI.toast(e.message||'Operação interrompida. Confira o estado do espaço.','warning')}
  finally{managementBusy=false}
 }
 async function archive(p,reactivate=false,pin=null){
  const row=target(p);if(!row||row.status==='deleting')return UI.toast('Selecione um espaço inativo disponível.','warning');
  if(reactivate?row.status!=='archived':row.status!=='active')return;
  if(hasPin(p)&&pin===null){UI.openModal({title:reactivate?'Reativar perfil protegido':'Arquivar perfil protegido',bodyHTML:'<form class="p23-stack" data-p23="'+esc(p)+'" data-reactivate="'+reactivate+'" onsubmit="Profile23.archivePin(event)"><p>Confirme o PIN do espaço '+esc(row.name)+'.</p><label class="form-group">PIN<input name="pin" type="password" class="form-control" inputmode="numeric" pattern="[0-9]{4}" maxlength="4" required autocomplete="off"></label><button class="btn btn-primary" type="submit">Confirmar</button></form>'});return}
  if(!reactivate&&!confirm('Arquivar este espaço? Os dados serão mantidos e ele poderá ser reativado.'))return;
  return guardedChange(p,async x=>{
   if(reactivate?x.status!=='archived':x.status!=='active')throw Error('O estado do espaço mudou. Confira novamente.');
   await verifyPin(p,pin);
   if(!reactivate){await noOtherWindows();await assertNoPush(p);await closeTargetNotifications(p)}
   put({...x,status:reactivate?'active':'archived'});
   UI.toast(reactivate?'Espaço reativado.':'Espaço arquivado sem apagar dados.','success');
  })
 }
 function archivePin(ev){ev.preventDefault();return archive(ev.currentTarget.dataset.p23,ev.currentTarget.dataset.reactivate==='true',new FormData(ev.currentTarget).get('pin'))}
 function confirmDelete(p){
  const x=target(p);if(!x)return UI.toast('Abra outro espaço antes de excluir. O original é protegido.','warning');
  UI.openModal({title:x.status==='deleting'?'Retomar exclusão local':'Excluir espaço local',bodyHTML:'<div class="p23-stack"><div class="p232-danger"><strong>'+esc(x.name)+'</strong><p>'+(x.status==='deleting'?'A exclusão já foi iniciada. Alguns dados podem ter sido removidos. Não é possível reativar este espaço; conclua a limpeza.':'Esta ação é definitiva neste navegador: dados acadêmicos, PDFs locais, originais importados, históricos e preferências deste espaço serão apagados. Outros espaços e arquivos já enviados ao Google Drive não serão apagados.')+'</p></div><p>Antes de excluir, abra o espaço e use o botão de backup ZIP em Gerenciar espaços. Salve também os originais importados, se precisar. Desative o Web Push dele e confirme a desativação. Feche todas as outras abas da Órbita.</p><form class="p23-stack" data-p23="'+esc(p)+'" onsubmit="Profile23.deleteSpace(event)"><label class="form-group">Digite exatamente o nome do espaço<input name="spaceName" class="form-control" required autocomplete="off" maxlength="60" placeholder="Nome do espaço"></label>'+(hasPin(p)?'<label class="form-group">PIN do espaço<input name="pin" type="password" class="form-control" inputmode="numeric" pattern="[0-9]{4}" maxlength="4" required autocomplete="off"></label>':'')+'<label class="p232-confirm"><input type="checkbox" name="accept" required> Conferi o backup ou aceito perder os dados locais deste espaço.</label><div class="p232-actions"><button type="button" class="btn btn-secondary" onclick="Profile23.manage()">Cancelar</button><button type="submit" class="btn btn-danger">Confirmar exclusão definitiva</button></div></form></div>'})
 }
 async function deleteSpace(ev){
  ev.preventDefault();const p=ev.currentTarget.dataset.p23,row=target(p),form=new FormData(ev.currentTarget);
  if(!row||form.get('spaceName')!==row.name||form.get('accept')!=='on')return UI.toast('Digite o nome exato do espaço e confirme a ciência sobre o backup.','warning');
  return guardedChange(p,async x=>{
   if(x.name!==row.name)throw Error('O nome foi alterado. Confirme novamente.');
   await verifyPin(p,form.get('pin'));
   await noOtherWindows();await assertNoPush(p);
   // Persist the irreversible state before starting any database deletion.
   // On errors or interruptions a retry is safe; never reactivate a partial deletion.
   if(x.status!=='deleting')put({...x,status:'deleting'});
   await closeTargetNotifications(p);
   for(const n of profileDatabases)await deleteDB(dbName(n,p));
   await releaseDrive(x);
   removeKeys(native,p);removeKeys(session,p);
   if(native.getItem(LAST)===p)native.setItem(LAST,id);
   native.removeItem(REG+':'+p);native.removeItem(PIN+p);native.removeItem(CARD+p);native.removeItem(ATTEMPT+p);native.removeItem(MODE+p);native.removeItem(REC+p);
   UI.toast('Espaço local excluído. Outros espaços e os arquivos do Drive foram preservados.','success');
  })
 }
 async function backupCurrent(originals=false){
  if(invalidRoute||accessBlocked||managementBusy||!canSwitch())return UI.toast('Abra o espaço e finalize as operações antes de fazer o backup.','warning');
  if(!originals){if(typeof BackupManager==='undefined'||typeof JSZip==='undefined')return UI.toast('Backup ZIP indisponível. Confira a preparação offline.','warning');return BackupManager.exportZIP()}
  managementBusy=true;
  try{if(typeof WritingSource==='undefined'||typeof JSZip==='undefined')throw Error('Exportação de originais indisponível.');
   const rows=await WritingSource.op('readonly',s=>s.getAll());if(!rows.length)return UI.toast('Não há originais importados guardados neste espaço.','info');
   const zip=new JSZip();let i=0;for(const x of rows){if(!(x.file instanceof Blob))throw Error('Original local ilegível. Confira seus arquivos antes de excluir.');const safe=String(x.name||'original').replace(/[\\/\u0000-\u001f:*?"<>|]/g,'_').slice(0,160);zip.file(String(++i).padStart(4,'0')+'-'+safe,x.file)}
   BackupManager.triggerDownload(await zip.generateAsync({type:'blob'}),'orbita-originais-'+Utils.todayISO()+'.zip');UI.toast('ZIP de originais gerado. Confira o download; guarde os arquivos separadamente do backup acadêmico.','success');
  }catch(e){UI.toast(e.message,'warning')}finally{managementBusy=false}
 }

 function manage(){
  if(gateEnabled&&!entryAllowed)return renderGate();
  const current=entryAllowed&&!invalidRoute&&!accessBlocked&&known(id),name=list().find(x=>x.id===id)?.name||'Meu espaço';
  const btn=(label,action,x,cls='btn-secondary',disabled=false)=>'<button type="button" class="btn '+cls+' btn-sm" data-p23="'+esc(x.id)+'" onclick="'+action+'" '+(disabled?'disabled':'')+'>'+label+'</button>';
  const rows=list().map(x=>{
   const active=current&&x.id===id,protectedSpace=x.id===LEGACY,locked=x.id===id;
   const status=protectedSpace?'Espaço original · protegido':x.status==='deleting'?'Exclusão pendente':x.status==='importing'?'Importação pendente':x.status==='archived'?'Arquivado':active?'Espaço em uso':'Espaço local';
   const open=x.status==='active'?btn(active?'Em uso':'Abrir','Profile23.switchTo(this.dataset.p23)',x,'btn-secondary',active):'';
   const archiveBtn=!protectedSpace&&['active','archived'].includes(x.status)&&!locked?btn(x.status==='archived'?'Reativar':'Arquivar','Profile23.archive(this.dataset.p23,'+(x.status==='archived')+')',x):'';
   const del=!protectedSpace&&!locked?btn(x.status==='deleting'?'Retomar exclusão':'Excluir','Profile23.confirmDelete(this.dataset.p23)',x,'btn-danger'):'';
   const backup=active?'<button type="button" class="btn btn-secondary btn-sm" onclick="Profile23.pinSettings()">'+(hasPin(id)?'Alterar PIN':'Criar PIN')+'</button><button type="button" class="btn btn-secondary btn-sm" onclick="Profile23.backupCurrent()">Backup ZIP</button><button type="button" class="btn btn-secondary btn-sm" onclick="Profile23.backupCurrent(true)">Salvar originais importados</button>':'';
   return '<article class="p23-row p232-row"><div class="p233-row-identity">'+photoMarkup(x)+'</div><div class="p232-label"><strong>'+esc(cardName(x))+'</strong><small>'+status+(active?' · ativo':'')+(hasPin(x.id)?' · PIN ativo':'')+'</small></div><div class="p232-actions">'+open+backup+archiveBtn+del+'</div></article>';
  }).join('');
  UI.openModal({title:'Gerenciar espaços locais',xl:true,bodyHTML:'<div class="p23-stack"><p>Os espaços usam bancos e preferências separados neste navegador. Para privacidade em equipamento compartilhado, use perfis de navegador ou do sistema separados.</p><div class="p232-note"><strong>Arquivar ou excluir</strong><p>Arquivar mantém seus dados. Excluir apaga somente os dados locais do espaço selecionado. Faça o backup no espaço de origem, confirme o download e depois abra outro espaço. O espaço original é protegido; arquivos na nuvem são preservados.</p></div>'+rows+(current?'<form onsubmit="Profile23.rename(event)" class="p23-form"><label>Nome deste espaço<input class="form-control" name="name" required maxlength="60" value="'+esc(name)+'"></label><button class="btn btn-secondary">Renomear</button></form>':'')+'<form onsubmit="Profile23.create(event)" class="p23-form"><label>Novo espaço independente<input class="form-control" name="name" required maxlength="60" placeholder="Seu nome ou curso"></label><button class="btn btn-primary">Criar e abrir</button></form><p>Para transferir dados, restaure o backup apenas após conferir o espaço de destino. O ZIP acadêmico inclui os PDFs locais; os originais importados são exportados separadamente e não são restaurados automaticamente.</p></div>'})
 }
 function paint(){const el=document.getElementById('profile23Active');if(el)el.textContent=list().find(x=>x.id===id)?.name||'Meu espaço'}
 function panel(){return '<section class="card p23-stack"><h3 class="card-title">Seu espaço e acesso</h3><p><strong>'+esc(list().find(x=>x.id===id)?.name||'Meu espaço')+'</strong> · dados locais independentes</p><p>Google Drive: '+esc(list().find(x=>x.id===id)?.driveName||(list().find(x=>x.id===id)?.drive?'Conta própria vinculada':'Nenhuma conta vinculada'))+'. Cada espaço conecta sua própria conta.</p><div class="al-actions"><button class="btn btn-secondary" onclick="Profile23.exitProfiles()">Bloquear / trocar perfil</button><button class="btn btn-secondary" onclick="Profile23.pinSettings()">'+(hasPin(id)?'Alterar / remover PIN':'Criar PIN opcional')+'</button><button class="btn btn-secondary" onclick="App.navigate(\'settings\')">Conectar meu Google Drive</button><button class="btn btn-secondary" onclick="Profile23.portableSettings()">Portabilidade do PIN no Drive</button>'+(hasPin(id)?'<button class="btn btn-secondary" onclick="Profile23.recoverySettings()">Código de recuperação</button>':'')+'<button class="btn btn-primary" onclick="Profile23.manage()">Gerenciar espaços</button><button class="btn btn-secondary" onclick="Profile23.resumeTour()">Primeiros passos</button><button class="btn btn-secondary" onclick="Profile23.share()">Compartilhar plataforma</button><button class="btn btn-secondary" onclick="Profile23.legal(\'privacy\')">Privacidade</button><button class="btn btn-secondary" onclick="Profile23.legal(\'terms\')">Termos de uso</button></div></section>'}
 // Tour is read-only, optional, and scoped to the active profile.
 const tourPages=[
  {title:'Organize sua graduação',lead:'A estrutura acadêmica conecta todo o restante da plataforma. Comece pelo seu curso e pelas disciplinas.',example:'Exemplo: crie o semestre 2027.1, adicione Biofísica, cadastre o conteúdo Membranas celulares e associe suas atividades.',cards:[
   ['profile','Meu Espaço','Informe seu curso, instituição, objetivos e personalize o tema.'],
   ['curriculum','Grade & Semestres','Crie semestres e disciplinas; organize tópicos em cada disciplina.'],
   ['contents','Conteúdos & Atividades','Cadastre assuntos, conceitos, materiais e tarefas; marque o progresso durante o estudo.'],
   ['dashboard','Painel Geral','Selecione um semestre e acompanhe atividades, revisões e indicadores do dia.']]},
  {title:'Planeje seu dia e estude',lead:'Transforme a grade em uma rotina de estudo, com registros do que foi realmente realizado.',example:'Exemplo: planeje uma sessão de Física às 14h, inicie um Pomodoro, anote sua aprendizagem ao terminar e programe uma revisão.',cards:[
   ['agenda','Agenda & Planejamento','Crie compromissos e tarefas com data, horário, disciplina e antecedência.'],
   ['station','Estação de estudos','Escolha o objetivo, conteúdo e materiais; use o cronômetro ou Pomodoro e registre a sessão.'],
   ['reviews','Central de revisões','Agende uma revisão de conteúdo e, ao concluir, avalie sua compreensão.'],
   ['calendarPopups','Lembretes importantes','Marque apenas os prazos que deseja lembrar. Ative avisos locais ou configure Web Push opcional.']]},
  {title:'Pratique e consolide o conhecimento',lead:'Use metodologias de revisão e exercícios para reconhecer o que já domina e o que precisa estudar novamente.',example:'Exemplo: após estudar Lei de Coulomb, crie cartões de fórmulas, resolva questões, registre um erro e consulte o domínio do conteúdo.',cards:[
   ['flashcards','Flashcards','Crie baralhos e cartões; revise, revele a resposta e avalie a dificuldade para agendar as próximas revisões.'],
   ['exercises','Exercícios e simulados','Monte questões, pratique, consulte resultados e registre dificuldades no caderno de erros.'],
   ['mastery','Central de domínio','Confira as evidências de aprendizagem e identifique os assuntos que ainda precisam de atenção.'],
   ['map','Mapa do conhecimento','Explore relações entre disciplinas e conteúdos, pré-requisitos e percursos de estudo.']]},
  {title:'Construa seu acervo acadêmico',lead:'Reúna suas leituras e anotações para consultar materiais durante os estudos.',example:'Exemplo: adicione um livro de Biologia, abra seu PDF, marque uma página e registre um fichamento vinculado à disciplina.',cards:[
   ['library','Biblioteca & PDFs','Cadastre livros e outras referências, anexe os PDFs disponíveis e vincule materiais aos conteúdos.'],
   ['pdf','Leitor PDF','Leia dentro da plataforma, faça anotações e acompanhe seu progresso de leitura.'],
   ['notebook','Caderno & Referências','Crie notas, fichamentos, resumos e fórmulas relacionados aos seus estudos.']]},
  {title:'Produza trabalhos e pesquisas',lead:'Use as ferramentas de produção acadêmica junto de seus conteúdos, referências e projetos.',example:'Exemplo: organize um projeto de iniciação científica, registre o método, consulte resultados e prepare um relatório com suas referências.',cards:[
   ['projects','Projetos & Pesquisas','Cadastre projetos, objetivos, etapas, prazos e atividades associadas.'],
   ['research','Pesquisa & Laboratório','Organize protocolos, dados, registros e materiais da sua investigação.'],
   ['writing','Escrita científica','Crie documentos, importe materiais e revise ortografia e pontuação; confira as sugestões.'],
   ['tools','Ferramentas acadêmicas','Use o editor matemático, cálculos, conversões e análises disponíveis.']]},
  {title:'Acompanhe sua evolução',lead:'Consulte seus próprios registros para ajustar metas, dificuldades e planejamento. Os indicadores dependem dos dados que você registrou.',example:'Exemplo: ao final da semana, confira o tempo de estudo, compare com suas metas e ajuste a próxima semana conforme os resultados.',cards:[
   ['reports','Relatórios','Consulte gráficos de progresso, tempo, metas e desempenho acadêmico reunidos na mesma área.'],
   ['grades','Notas & Avaliações','Registre provas e trabalhos, pesos e notas; acompanhe seu desempenho.'],
   ['attendance','Frequência & Faltas','Registre comparecimentos e faltas para acompanhar cada disciplina.'],
   ['automation','Automação acadêmica','Analise as sugestões de prioridades e planejamento com base nos registros do seu espaço.']]},
  {title:'Proteja seus dados e use em seus aparelhos',lead:'Você controla seu espaço acadêmico. A sincronização é opcional; a plataforma não exige conta para uso local.',example:'Exemplo: exporte um backup ZIP antes de uma atualização, depois conecte seu Drive pessoal se quiser sincronizar os dados acadêmicos.',cards:[
   ['public23','Espaços locais','Crie espaços separados para organizar os dados. Em computador compartilhado, use perfis de navegador separados para privacidade.'],
   ['sync','Google Drive','Autorize sua própria conta e prepare a pasta privada. Confira a sincronização antes de usar em outro aparelho.'],
   ['backup','Backup e restauração','Exporte JSON ou ZIP com seus registros e PDFs locais. Confirme o espaço antes de restaurar.'],
   ['offline','Instalação e offline','Instale no computador, celular ou tablet. Abra online primeiro, aguarde o preparo dos recursos e use offline quando estiver pronto.']]}
 ];
 const tourKey='orbita23_tour_progress';
 function rememberTour(n){try{local.setItem(tourKey,String(n))}catch{}}
 function helpCallout(){return '<aside class="p231-help-callout"><span class="p231-help-icon" aria-hidden="true">?</span><div><strong>Precisa de ajuda?</strong><p>Use <b>Central de Ajuda</b> em Configurações ou o botão <b>?</b> no cabeçalho. Há guias passo a passo, busca por assunto e atalhos para as funções. Você pode rever este tour a qualquer momento.</p></div><button type="button" class="btn btn-secondary" onclick="Profile23.openHelp()">Abrir Central de Ajuda</button></aside>'}
 function openHelp(guide=''){
  if(invalidRoute||accessBlocked)return manage();
  const modal=document.getElementById('genericModal');
  if(modal?.classList.contains('active'))UI.closeModal();
  if(typeof UI.toggleSidebar==='function')UI.toggleSidebar(false);
  if(typeof HelpCenter==='undefined')return UI.toast('A Central de Ajuda ainda não foi carregada.','warning');
  HelpCenter.open();if(guide&&typeof HelpCenter.focusGuide==='function')HelpCenter.focusGuide(guide);
 }
 function tour(n=0){
  if(!Number.isInteger(n)||n<0||n>tourPages.length)return;
  if(invalidRoute||accessBlocked)return manage();
  rememberTour(n);
  const total=tourPages.length+1,step=n+1,first=n===0,last=n===tourPages.length;
  const progress='<div class="p231-progress"><span>Etapa '+step+' de '+total+'</span><progress max="'+total+'" value="'+step+'" aria-label="Progresso do tour"></progress></div>';
  const footer='<div class="p231-footer"><div class="p231-footer-secondary">'+(first?'<button type="button" class="btn btn-secondary" onclick="Profile23.manage()">Usar outro espaço</button>':'<button type="button" class="btn btn-secondary" onclick="Profile23.tour('+(n-1)+')">Voltar</button>')+'<button type="button" class="btn btn-secondary" onclick="Profile23.finishTour(false)">Pular tour</button></div><button type="button" class="btn btn-primary" onclick="'+(last?'Profile23.finishTour(true)':'Profile23.tour('+(n+1)+')')+'">'+(first?'Conhecer as funções':last?'Começar a usar a Órbita':'Próxima etapa')+'</button></div>';
  const body=first?
   '<div class="p23-intro"><img src="assets/icons/orbita-192.png" alt=""><div><h2 id="p231Title" tabindex="-1">Seu universo acadêmico, em um só lugar.</h2><p>Organize sua graduação, pratique, revise e acompanhe seu progresso. Você pode usar a Órbita sem criar uma conta.</p></div></div><section class="p231-start"><h3>Como começar</h3><button type="button" class="btn btn-primary" onclick="Experience25.setup()">Configurar meu percurso</button><p>Este guia mostra como as principais funções trabalham juntas. Você pode avançar no seu ritmo, abrir os guias detalhados ou começar diretamente.</p><div class="p231-flow"><button type="button" onclick="Profile23.tour(1)"><strong>Organize</strong><span>Semestres, disciplinas e conteúdos</span></button><button type="button" onclick="Profile23.tour(2)"><strong>Estude</strong><span>Agenda, sessões e revisões</span></button><button type="button" onclick="Profile23.tour(3)"><strong>Pratique</strong><span>Flashcards, exercícios e domínio</span></button><button type="button" onclick="Profile23.tour(6)"><strong>Acompanhe</strong><span>Relatórios, notas e metas</span></button></div></section>'+helpCallout()+'<p class="p23-note">Seus dados permanecem neste espaço local. <button type="button" class="btn btn-secondary btn-sm" onclick="Profile23.legal(\'privacy\')">Privacidade</button> <button type="button" class="btn btn-secondary btn-sm" onclick="Profile23.legal(\'terms\')">Termos</button></p>':
   (()=>{const p=tourPages[n-1];return '<section class="p231-step"><h2 id="p231Title" tabindex="-1">'+esc(p.title)+'</h2><p>'+esc(p.lead)+'</p><div class="p231-cards">'+p.cards.map(([g,t,d])=>'<article class="p231-card"><h3>'+esc(t)+'</h3><p>'+esc(d)+'</p><button type="button" class="btn btn-secondary btn-sm" data-guide="'+esc(g)+'" onclick="Profile23.openHelp(this.dataset.guide)">Ver guia</button></article>').join('')+'</div><div class="p231-example"><strong>Na prática</strong><p>'+esc(p.example)+'</p></div>'+(last?'<div class="p231-install"><button type="button" class="btn btn-secondary" onclick="Profile23.install()">Como instalar em meus aparelhos</button></div>':'')+'</section>'+helpCallout()})();
  UI.openModal({title:first?'Bem-vindo à Órbita Space':'Primeiros passos · Tour da Órbita',xl:true,bodyHTML:'<div class="p23-welcome p231-tour">'+progress+body+'</div>',footerHTML:footer});
  const modalBody=document.getElementById('modalBody');if(modalBody)modalBody.scrollTop=0;
  document.getElementById('p231Title')?.focus?.({preventScroll:true});
 }
 function resumeTour(){let n=0;try{const saved=Number(local.getItem(tourKey));if(Number.isInteger(saved)&&saved>=0&&saved<=tourPages.length)n=saved}catch{}tour(n)}
 function finishTour(completed=false){if(completed)rememberTour(-1);UI.closeModal()}
 function welcome(force=false){if(!force&&local.getItem('orbita23_welcome'))return;local.setItem('orbita23_welcome','1');tour(0)}
 function go(view){UI.closeModal();App.navigate(view)}
 function install(){UI.openModal({title:'Instalar a Órbita Space',bodyHTML:'<div class="p23-stack"><strong>iPhone ou iPad</strong><p>Abra no Safari, toque em Compartilhar → Adicionar à Tela de Início e abra pelo ícone. Para Web Push, use iOS/iPadOS 16.4 ou posterior.</p><strong>Android e tablet</strong><p>No Chrome, abra o menu e escolha Instalar aplicativo ou Adicionar à tela inicial.</p><strong>Computador</strong><p>No Edge ou Chrome, use a opção de instalar o aplicativo na barra de endereço ou menu. A versão web também funciona.</p><p>Abra a versão online primeiro e aguarde a preparação offline. Confira seus dados antes de ativar a sincronização.</p><button class="btn btn-secondary" onclick="Profile23.resumeTour()">Voltar aos primeiros passos</button></div>'})}
 function legal(which){const p=which==='privacy';UI.openModal({title:p?'Política de privacidade':'Termos de uso',bodyHTML:p?'<p>Os dados acadêmicos, PDFs e preferências permanecem no espaço local. O Drive é opcional e usa autorização da sua conta; arquivos selecionados podem ser transferidos a ela. Web Push opcional envia horários, identificadores, nome do aparelho e dados de inscrição ao servidor escolhido. O operador desse servidor pode acessar esses metadados. Não envie segredos ou documentos de terceiros sem permissão.</p><p>Recursos de terceiros (hospedagem, fontes, Google e provedor de push) têm suas próprias práticas. Exporte ou apague os dados do espaço pelas configurações, revogue o Drive na conta Google e desative as notificações. O PIN opcional é uma barreira local de conveniência, não criptografia nem autenticação. Nome e foto ficam visíveis na entrada. A recuperação usa código local ou conta Google vinculada. Somente o modo compartilhado publica um verificador derivado no Drive privado, nunca o PIN em texto simples.</p><p><a href="privacidade.html" target="_blank" rel="noopener">Ler política completa</a></p>':'<p>Ferramenta de organização e apoio acadêmico. Você conserva a responsabilidade pelo conteúdo, direitos de arquivos importados, validação de cálculos, referências e atividades. Sem garantia de disponibilidade contínua ou entrega de lembretes. Mantenha backups.</p><p><a href="termos.html" target="_blank" rel="noopener">Ler termos completos</a></p>',footerHTML:'<button class="btn btn-primary" onclick="UI.closeModal()">Fechar</button>'})}
 async function share(){const link='https://orbitaspace.github.io/orbitaspace/';try{if(navigator.share){await navigator.share({title:'Órbita Space',url:link});return}await navigator.clipboard.writeText(link);UI.toast('Link público copiado.','success')}catch(e){if(e.name!=='AbortError')UI.openModal({title:'Compartilhar Órbita Space',bodyHTML:'<p>Copie somente este endereço público (sem dados ou código privado):</p><input class="form-control" readonly value="'+link+'">'})}}
 const local=scope(native), scopedSession=scope(session);
 // Atomic ownership of the single Web Push registration for this origin.
 async function owner(op,device=''){const db=await new Promise((resolve,reject)=>{const r=indexedDB.open(PUSH,1);r.onupgradeneeded=()=>r.result.createObjectStore('owner');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);r.onblocked=()=>reject(Error('Registro de notificações bloqueado'))});try{return await new Promise((resolve,reject)=>{const tx=db.transaction('owner','readwrite'),s=tx.objectStore('owner'),r=s.get('current');let result=false;tx.oncomplete=()=>{try{if(result&&op==='claim')native.setItem(OWNER_HINT,id);if(result&&op==='release'&&native.getItem(OWNER_HINT)===id)native.removeItem(OWNER_HINT)}catch{}resolve(result)};tx.onabort=()=>reject(tx.error);r.onsuccess=()=>{const old=r.result;let legacyActive=false;try{const c=JSON.parse(native.getItem('orbita_webpush_private_22')||'{}');legacyActive=c.active===true||c.pendingPause===true}catch{}if(op==='claim'){if(old&&old.profile!==id||id!==LEGACY&&legacyActive&&!old)return;s.put({profile:id,device},'current');result=true}else if(op==='release'){if(old?.profile===id)s.delete('current');result=true}else result=old?.profile===id}})}finally{db.close()}}
 function boot(){paint();if(invalidRoute){const archived=list().find(x=>x.id===explicit);UI.openModal({title:archived?'Espaço indisponível':'Espaço não encontrado',bodyHTML:'<p>'+(archived?'O espaço está arquivado ou com exclusão pendente. Nenhum registro foi aberto. Consulte o gerenciador.':'O endereço indicava um espaço que não existe neste dispositivo. Nenhum registro foi aberto. Escolha um espaço conhecido.')+'</p><button class="btn btn-primary" onclick="Profile23.manage()">Escolher espaço</button>'});return}const count=['subjects','semesters','contents','books','notes','projects','planning','studySessions','flashCards','grades'].some(k=>State[k]?.length);if(count&&!local.getItem('orbita23_welcome'))local.setItem('orbita23_welcome','1');if(!count)welcome(false)}
 globalThis.Profile23={id,accessMode,connectExisting,cancelCloud,importExisting,portableSettings,savePortable,recoverScreen,recoverPin,recoverySettings,generateRecovery,refreshAccess,gateEnabled,entryAllowed,startGate,choose,enterPin,backGate,createScreen,createFromGate,exitProfiles,pinSettings,savePin,archivePin,syncCard,seedProfile,local,session:scopedSession,dbName,list,known,invalidRoute,acquire,blocked,route,manage,archive,confirmDelete,deleteSpace,backupCurrent,switchTo,create,rename,paint,panel,welcome,tour,resumeTour,finishTour,openHelp,go,install,legal,share,boot,bindDrive,owner,clearPreferences,pushOwned:()=>native.getItem(OWNER_HINT)===id,keyName:k=>prefix+k,ownsEvent:k=>k===prefix+'orbita_webpush_private_22'};
})();
