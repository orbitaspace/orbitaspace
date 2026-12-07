const fs=require('fs'),vm=require('vm'),assert=require('assert');
const ctx=vm.createContext({console});
for(const f of ['services/backup.js','services/integrity.js'])vm.runInContext(fs.readFileSync(f,'utf8'),ctx);
vm.runInContext(`
const assert=(v,m)=>{if(!v)throw Error(m)};
const fixture=()=>({meta:[],semesters:[{id:'s'}],subjects:[{id:'d',semesterId:'s',topics:[{id:'t'}]}],contents:[{id:'c',subjectId:'d',topicId:'t',bookIds:['b']}],books:[{id:'b',subjectIds:['d'],topicIds:['t'],contentIds:['c']}],bookBlobs:[{id:'b'}],notes:[{id:'n',bookIds:['b']}],grades:[],attendance:[],projects:[]});
let d=fixture();Integrity.plan(d,'books','b');assert(!d.books.length&&!d.bookBlobs.length&&!d.contents[0].bookIds.length&&!d.notes[0].bookIds.length,'book');assert(!Integrity.issues(d).length,'links');
d=fixture();try{Integrity.plan(d,'subjects','d');throw Error('unexpected')}catch(e){assert(e.message.includes('obrigatórios'),'subject guard')};assert(d.subjects.length===1,'subject retained');
try{Integrity.plan(d,'semesters','s');throw Error('unexpected')}catch(e){assert(e.message.includes('Transfira'),'semester guard')};
Integrity.plan(d,'subjects','d','t');assert(!d.contents[0].topicId&&!d.books[0].topicIds.length,'topic');
Integrity.plan(d,'contents','c');assert(!d.books[0].contentIds.length,'content');Integrity.plan(d,'subjects','d');assert(!d.books[0].subjectIds.length,'subject unlink');Integrity.plan(d,'semesters','s');assert(!Integrity.issues(d).length,'valid');
d=fixture();d.contents[0].bookIds.push('missing');try{Integrity.assertUpload(d);throw Error('unexpected')}catch(e){assert(e.message.includes('Corrija'),'upload guard')};Integrity.cleanPlan(d);assert(!Integrity.issues(d).length,'clean');
d.contents[0].subjectId='missing';Integrity.cleanPlan(d);assert(d.contents[0].subjectId==='missing'&&Integrity.issues(d).length,'required retained');
console.log('PASS: book, subject guard, semester guard, topic, content, unlink, upload guard, optional repair, required preservation');`,ctx);
