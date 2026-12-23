const assert=require('node:assert/strict'),fs=require('node:fs');
const dir='assets/vendor/pdfjs-3.11.174/';
assert(fs.readFileSync(dir+'pdf.min.js','utf8').includes('3.11.174'));assert(fs.readFileSync(dir+'pdf.worker.min.js','utf8').includes('3.11.174'));
for(const f of ['index.html','sw.js','modules/pdf-reader.js','modules/library-research.js','modules/writing-import.js']){const s=fs.readFileSync(f,'utf8');assert(s.includes(dir),f);assert(!s.includes('3.11.274'),f);}
console.log('PASS: PDF.js 3.11.174 e worker locais, versão compatível e sem dependência obrigatória de CDN');
