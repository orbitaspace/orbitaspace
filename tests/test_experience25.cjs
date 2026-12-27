// Real JS execution in isolated VM; UI, storage, IDB and speech interfaces simulated.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const html=fs.readFileSync('index.html','utf8'),src=fs.readFileSync('core/experience25.js','utf8');
const sidebar=html.match(/<aside id="sidebar"[\s\S]*?<\/aside>/)[0];for(const id of ['offlineStatus','updateStatus','pwaInstallButton','data-theme-choice','p231-help-nav','u24-nav-personalize'])assert(!sidebar.includes(id),id);
assert(sidebar.includes('data-view="settings"'));assert(sidebar.includes('Profile23.exitProfiles()'));assert(html.includes('onclick="HelpCenter.open()"'));assert(html.includes('href="apresentacao.html#demonstracao"'));
const escapeHTML=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
let modal,committed,applied,closed=0,rendered=0,toast=[],spoken=[],cancelled=0,failSave=false;const el={},data=new Map();
const root={dataset:{},getAttribute:()=> 'dark'};
const state={profile:{preferredName:'Ana',photo:'photo',period:'2',goals:'<objetivo>'},config:{institution:'UFRJ',courseName:'Física',dailyStudyHours:2},reloadAll:async()=>{}};
const c=vm.createContext({Utils:{escapeHTML},State:state,Profile23:{gateEnabled:true,entryAllowed:true,local:{getItem:k=>data.get(k)||null,setItem:(k,v)=>data.set(k,v)}},localStorage:{getItem(){throw Error('wrong store')},setItem(){throw Error('wrong store')}},Usability24:{read:()=>({nav:{hidden:['writing']}}),applySetup:(...a)=>{applied=a;return true}},App:{VIEW_TITLES:{},renderCurrentView(){rendered++}},Actions:{async commitProfile(p,a,b){if(failSave)throw Error('conflict');assert.equal(b,JSON.stringify([state.profile,state.config.institution,state.config.courseName,state.config.dailyStudyHours]));committed={p,a}}},window:{addEventListener(){}},document:{documentElement:root,getElementById:k=>el[k]},UI:{openModal:o=>modal=o,closeModal:()=>closed++,toast:(...a)=>toast.push(a)},HelpGuides:{guides:[{id:'intro',title:'Guia',intro:'Introdução',steps:['Etapa']}]},speechSynthesis:{getVoices:()=>[{localService:false,lang:'pt-BR'},{localService:true,lang:'en-US'},{localService:true,lang:'pt-PT'}],speak:u=>spoken.push(u),cancel:()=>cancelled++},SpeechSynthesisUtterance:function(t){this.text=t}});
vm.runInContext(src+'\nthis.x=Experience25',c);const x=c.x;
(async()=>{
 assert.equal(x.norm({contrast:'true',distinction:true}).contrast,false);
 x.init();assert.equal(root.dataset.a11yContrast,'false');x.accessibility();assert(modal.bodyHTML.includes('Contraste reforçado'));
 for(const k of ['contrast','distinction','spacing'])el['e25_a_'+k]={checked:true};x.saveAccessibility({preventDefault(){}});assert.equal(root.dataset.a11yContrast,'true');assert(data.has('orbita_a11y25'));x.resetAccessibility();assert.equal(root.dataset.a11yContrast,'false');
 for(const id of ['offlineStatus','updateStatus','pwaInstallButton'])assert.equal((x.settingsPanels().match(new RegExp('id="'+id+'"','g'))||[]).length,1);
 for(const fn of ['offlineInfo','updateInfo','install','openHelp','accessibility','setup','feedback'])assert(x.settingsPanels().includes(fn+'()'));
 const buttons=['dark','light'].map(theme=>({dataset:{themeChoice:theme},setAttribute(k,v){this[k]=v}}));x.enhance({querySelectorAll:()=>buttons});assert.equal(buttons[0]['aria-pressed'],'true');assert.equal(buttons[1]['aria-pressed'],'false');
 x.setup();assert(modal.bodyHTML.includes('UFRJ'));assert(modal.bodyHTML.includes('&lt;objetivo&gt;'));assert(modal.bodyHTML.includes('Painel Geral e Configurações'));
 for(const [k,v] of Object.entries({institution:'UFRJ',course:'Biofísica',level:'Graduação',hours:'2.5',goals:'Revisar',theme:'auto'}))el['e25_'+k]={value:v};el.e25_simple={checked:true};el.e25_save={disabled:false};
 const event={preventDefault(){},currentTarget:{reportValidity:()=>true,isConnected:true,querySelectorAll:()=>[{value:'library'},{value:'planner'}]}};
 await x.saveSetup(event);assert.equal(committed.p.photo,'photo');assert.equal(committed.p.period,'2');assert.equal(committed.p.educationLevel,'Graduação');assert.equal(committed.a.courseName,'Biofísica');assert.equal(committed.a.dailyStudyHours,2.5);assert.equal(applied[0],'auto');assert.deepEqual([...applied[1]],['library','planner']);assert.equal(rendered,1);
 failSave=true;x.setup();committed=null;applied=null;await x.saveSetup(event);assert.equal(committed,null);assert.equal(applied,null);assert.equal(toast.at(-1)[0],'conflict');assert.equal(el.e25_save.disabled,false);
 assert.throws(()=>x.setupValues({hours:17},state.config,state.profile));assert.throws(()=>x.setupValues({hours:1.2},state.config,state.profile));
 assert.equal(x.chooseVoice([{localService:false,lang:'pt-BR'}]),null);x.readGuide('intro');assert.equal(spoken.length,1);assert.equal(spoken[0].voice.localService,true);assert.equal(spoken[0].lang,'pt-PT');x.stopSpeech();assert.equal(cancelled,1);
 const f=x.makeFeedback('Sugestão','Título','Texto',{online:true,theme:'dark'});assert(f.includes('25.0'));assert(!f.includes('Ana'));assert(!f.includes('UFRJ'));assert(!x.makeFeedback('Problema','Teste','Descrição',null).includes('Versão'));
 x.feedback();assert(modal.bodyHTML.includes('Nada é enviado automaticamente'));for(const [k,v] of Object.entries({type:'Sugestão',title:'<script>',desc:'</textarea>'}))el['e25_fb_'+k]={value:v};el.e25_fb_diag={checked:false};x.previewFeedback({preventDefault(){},currentTarget:{reportValidity:()=>true}});assert(modal.bodyHTML.includes('&lt;script&gt;'));assert(modal.bodyHTML.includes('&lt;/textarea&gt;'));
 // Standalone, disposable demonstration with interactive state.
 const demo=fs.readFileSync('apresentacao.html','utf8'),js=fs.readFileSync('core/public25.js','utf8');assert(!/localStorage|indexedDB|sessionStorage|fetch\(|GoogleDrive/.test(js));assert(demo.includes('Nada é salvo no seu perfil'));
 const node=()=>({value:0,checked:false,hidden:false,handlers:{},addEventListener(k,cb){this.handlers[k]=cb},setAttribute(k,v){this[k]=v}}),task=[node(),node(),node()],nodes=Object.fromEntries(['demoProgress','demoCount','demoPages','readingProgress','demoReading','demoPosition','demoQuestion','demoAnswer','revealDemo','nextDemo','resetDemo'].map(id=>[id,node()]));
 vm.runInNewContext(js,{document:{getElementById:k=>nodes[k],querySelectorAll:()=>task}});task[0].checked=true;task[0].handlers.change();assert.equal(nodes.demoProgress.value,1);assert.equal(nodes.demoCount.textContent,'1 de 3');nodes.revealDemo.handlers.click();assert.equal(nodes.demoAnswer.hidden,false);nodes.nextDemo.handlers.click();assert.equal(nodes.demoAnswer.hidden,true);assert.equal(nodes.demoPosition.textContent,'Cartão 2 de 3');nodes.demoPages.value=12;nodes.demoPages.handlers.input();assert.equal(nodes.demoReading.textContent,'12 de 20 páginas (60%)');nodes.resetDemo.handlers.click();assert.equal(nodes.demoProgress.value,0);assert.equal(nodes.readingProgress.value,0);
 console.log('PASS: controls relocated, profile-scoped accessibility, current theme, guarded setup and retention of profile fields, conflict rejection, local-only voice, feedback preview, demo interactions.');
})().catch(e=>{console.error(e);process.exitCode=1})
// PWA status controls are inserted only when settings opens, after startup.
{
 const nodes={},listeners={},navigator={onLine:true},win={isSecureContext:false,matchMedia:()=>({matches:true}),addEventListener:(k,v)=>listeners[k]=v};
 const c=vm.createContext({window:win,navigator,document:{getElementById:k=>nodes[k],addEventListener(){}},console});
 vm.runInContext(fs.readFileSync('core/pwa.js','utf8')+'\nthis.pwa=OrbitaPWA',c);
 for(const k of ['offlineStatus','updateStatus','pwaInstallButton'])nodes[k]={};
 c.pwa.syncControls();assert.match(nodes.offlineStatus.textContent,/Online/);assert.match(nodes.updateStatus.textContent,/25.0/);assert.equal(nodes.pwaInstallButton.textContent,'Aplicativo instalado');
 navigator.onLine=false;c.pwa.syncControls();assert.match(nodes.offlineStatus.textContent,/Sem internet/);
 console.log('PASS: PWA controls rehydrate after insertion and reflect standalone/network state.');
}
