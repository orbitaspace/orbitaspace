// Safe, bounded subset of TeX emitted by the visual equation editor -> native OMML.
const WordMath={
 symbols:{alpha:'α',beta:'β',gamma:'γ',delta:'δ',epsilon:'ε',theta:'θ',lambda:'λ',mu:'μ',pi:'π',rho:'ρ',sigma:'σ',phi:'φ',omega:'ω',Delta:'Δ',Omega:'Ω',partial:'∂',nabla:'∇',infty:'∞',times:'×',cdot:'·',div:'÷',pm:'±',le:'≤',leq:'≤',ge:'≥',geq:'≥',neq:'≠',approx:'≈',to:'→',rightarrow:'→',sum:'∑',int:'∫',prod:'∏',lim:'lim',ln:'ln',log:'log',sin:'sin',cos:'cos',tan:'tan',square:'□'},
 run(t){return '<m:r><m:t xml:space="preserve">'+WritingExport.xml(t)+'</m:t></m:r>'},
 wrap(k,v){return '<m:'+k+'>'+v+'</m:'+k+'>'},
 convert(formula){const source=String(formula||'').trim();if(!source)return {xml:this.run(''),fallback:false};try{if(source.length>8000)throw Error('Limite');let i=0,nodes=0;const self=this,r=t=>self.run(t),w=(k,v)=>self.wrap(k,v);
 const space=()=>{while(/\s/.test(source[i]||'')&&i<source.length)i++};
 const group=(depth)=>{space();if(source[i]!=='{')throw Error('Grupo esperado');i++;const t=seq('}',depth+1);if(source[i++]!=='}')throw Error('Grupo incompleto');return t};
 const part=(depth)=>{space();return source[i]==='{'?group(depth):atom(depth+1)};
 const cmd=()=>{i++;const m=/^[a-zA-Z]+/.exec(source.slice(i));if(m){i+=m[0].length;return m[0]}return source[i++]||''};
 const atom=(depth)=>{if(depth>40||++nodes>5000||i>=source.length)throw Error('Expressão inválida');const c=source[i];if(c==='{')return group(depth);if(c!=='\\'){if('}^_&'.includes(c))throw Error('Estrutura não suportada');i++;return r(c)}
 const name=cmd();if(Object.hasOwn(self.symbols,name))return r(self.symbols[name]);if([',',';','!',' '].includes(name))return r(' ');if(['{','}','_','%','#','$','&','|'].includes(name))return r(name);
 if(name==='frac'||name==='dfrac'||name==='tfrac')return w('f',w('num',part(depth))+w('den',part(depth)));
 if(name==='sqrt'){space();let degree='';if(source[i]==='['){i++;degree=seq(']',depth+1);if(source[i++]!==']')throw Error('Raiz incompleta')}return w('rad','<m:radPr><m:degHide m:val="'+(degree?'0':'1')+'"/></m:radPr>'+w('deg',degree)+w('e',part(depth)))}
 if(['mathrm','mathbf','mathit','text','operatorname'].includes(name))return group(depth);
 if(name==='vec'||name==='bar'||name==='hat'){const char=name==='vec'?'⃗':name==='bar'?'̅':'̂';return w('acc','<m:accPr><m:chr m:val="'+char+'"/></m:accPr>'+w('e',part(depth)))}
 if(name==='left'){const left=source[i++];if(!['|','(','['].includes(left))throw Error('Delimitador não suportado');const expr=seq('\\right',depth+1);if(!source.startsWith('\\right',i))throw Error('Delimitador incompleto');i+=6;const right=source[i++];if(!['|',')',']'].includes(right))throw Error('Delimitador inválido');return w('d','<m:dPr><m:begChr m:val="'+left+'"/><m:endChr m:val="'+right+'"/></m:dPr>'+w('e',expr))}
 if(name==='begin'){const m=/^\{(pmatrix|bmatrix|matrix)\}/.exec(source.slice(i));if(!m)throw Error('Ambiente não suportado');i+=m[0].length;const env=m[1],rows=[];let row=[];for(;;){row.push(seq(['&','\\\\','\\end{'+env+'}'],depth+1));if(source[i]==='&'){i++;continue}rows.push(row);row=[];if(source.startsWith('\\\\',i)){i+=2;continue}const end='\\end{'+env+'}';if(!source.startsWith(end,i))throw Error('Matriz incompleta');i+=end.length;break}if(rows.length>20||rows.some(x=>x.length!==rows[0].length||x.length>20))throw Error('Matriz inválida');let matrix=w('m',rows.map(x=>w('mr',x.map(y=>w('e',y)).join(''))).join(''));if(env!=='matrix')matrix=w('d','<m:dPr><m:begChr m:val="'+(env==='pmatrix'?'(':'[')+'"/><m:endChr m:val="'+(env==='pmatrix'?')':']')+'"/></m:dPr>'+w('e',matrix));return matrix}
 throw Error('Comando não suportado: '+name)};
 const seq=(stop,depth)=>{if(depth>40)throw Error('Expressão muito aninhada');let out='';const ends=Array.isArray(stop)?stop:stop?[stop]:[];while(i<source.length&&!ends.some(x=>source.startsWith(x,i))){let base=atom(depth);let sub=null,sup=null;while(source[i]==='_'||source[i]==='^'){const c=source[i++],v=part(depth);if(c==='_'){if(sub!==null)throw Error('Índice duplicado');sub=v}else{if(sup!==null)throw Error('Expoente duplicado');sup=v}}if(sub!==null&&sup!==null)base=w('sSubSup',w('e',base)+w('sub',sub)+w('sup',sup));else if(sub!==null)base=w('sSub',w('e',base)+w('sub',sub));else if(sup!==null)base=w('sSup',w('e',base)+w('sup',sup));out+=base}return out};
 const xml=seq(null,0);if(i!==source.length)throw Error('Expressão incompleta');return {xml,fallback:false}
 }catch{return {xml:this.run(source),fallback:true}}},
 paragraph(formula){const result=this.convert(formula);if(result.fallback)return WritingExport.p('Equação (fonte editável, conversão não suportada): '+formula,'','center');return '<w:p><w:pPr><w:jc w:val="center"/></w:pPr><m:oMath>'+result.xml+'</m:oMath></w:p>'}
};
const AcademicLayout={
 values:{standard:{name:'Padrão',top:1417,right:1417,bottom:1417,left:1417,line:360},abnt:{name:'Acadêmico — margens 3/2 cm',top:1701,right:1134,bottom:1134,left:1701,line:360},compact:{name:'Compacto — margens 2 cm',top:1134,right:1134,bottom:1134,left:1134,line:276}},
 get(d){return this.values[d.layout]||this.values.standard},
 margins(d){const a=this.get(d);return '<w:pgMar w:top="'+a.top+'" w:right="'+a.right+'" w:bottom="'+a.bottom+'" w:left="'+a.left+'" w:header="708" w:footer="708" w:gutter="0"/>'},
 printCSS(d){const a=this.get(d),v=n=>(n/567).toFixed(1)+'cm';return '@page{size:A4;margin:'+[a.top,a.right,a.bottom,a.left].map(v).join(' ')+'}#swPrint{line-height:'+(a.line/240)+'}'}
};
