'use strict';
const fs=require('node:fs'), path=require('node:path');
const dest=path.resolve(process.argv[2]||path.join(__dirname,'index.html'));
process.chdir(__dirname);
const str=f=>fs.readFileSync(f,'utf8'),data=f=>fs.readFileSync('assets/'+f).toString('base64');
const txt=fs.readdirSync('licenses').filter(f=>f.endsWith('.txt')).sort().map(f=>str('licenses/'+f)).join('\n\n').replaceAll('&','&amp;').replaceAll('<','&lt;');
let html=str('src/frame.html').replace('/*STYLE*/',()=>str('src/sky.css'))
.replace('/*NOTICES*/',()=>txt)
.replace('/*GAME*/',()=>['economy','flight','field','pixel','bloom','glow','rivals','encounters','weave','arcade','art','guide','compat','portable','logbook'].map(k=>str('src/'+k+'.js')).join('\n'))
.replace(/@FILE:([\w.-]+)@/g,(_,k)=>data(k))
.replace(/@RUNTIME:([\w.-]+)@/g,(_,k)=>str('assets/'+k));
fs.writeFileSync(dest,html);
console.log(require('node:crypto').createHash('sha256').update(html).digest('hex'),Buffer.byteLength(html),'bytes');
