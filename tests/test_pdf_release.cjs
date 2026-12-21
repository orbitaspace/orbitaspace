const assert=require('node:assert/strict'),fs=require('node:fs');
const expected='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/';
for(const f of ['index.html','sw.js','modules/pdf-reader.js','modules/library-research.js']){
 const urls=[...fs.readFileSync(f,'utf8').matchAll(/https:\/\/cdnjs\.cloudflare\.com\/ajax\/libs\/pdf\.js\/[^/'"\s]+\//g)].map(x=>x[0]);
 assert(urls.length,f);assert(urls.every(u=>u===expected),f);
}
console.log('PASS: PDF.js release pinned consistently in HTML, worker and reader');
