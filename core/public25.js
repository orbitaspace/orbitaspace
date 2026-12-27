/* Public demonstration: examples only, no account, persistence, or network. */
(()=>{
 const $=id=>document.getElementById(id),tasks=[...document.querySelectorAll('[data-demo-task]')];
 const cards=[['O que é uma hipótese científica?','Uma explicação provisória que pode ser examinada por meio de evidências.'],['Qual é a unidade SI de energia?','Joule (J).'],['O que é uma variável independente?','A variável que é modificada para observar seus efeitos.']];
 let index=0,revealed=false;
 function progress(){const n=tasks.filter(x=>x.checked).length;$('demoProgress').value=n;$('demoCount').textContent=n+' de '+tasks.length}
 function reading(){const n=Number($('demoPages').value);$('readingProgress').value=n;$('demoReading').textContent=n+' de 20 páginas ('+n*5+'%)'}
 function card(){const c=cards[index];$('demoPosition').textContent='Cartão '+(index+1)+' de '+cards.length;$('demoQuestion').textContent=c[0];$('demoAnswer').textContent=c[1];$('demoAnswer').hidden=!revealed;$('revealDemo').textContent=revealed?'Ocultar resposta':'Revelar resposta';$('revealDemo').setAttribute('aria-expanded',String(revealed))}
 tasks.forEach(t=>t.addEventListener('change',progress));$('demoPages').addEventListener('input',reading);$('revealDemo').addEventListener('click',()=>{revealed=!revealed;card()});$('nextDemo').addEventListener('click',()=>{index=(index+1)%cards.length;revealed=false;card()});$('resetDemo').addEventListener('click',()=>{tasks.forEach(t=>t.checked=false);$('demoPages').value=0;index=0;revealed=false;progress();reading();card()});progress();reading();card();
})();
