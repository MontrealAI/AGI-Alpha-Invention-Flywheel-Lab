const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
process.chdir(__dirname);
const read=f=>fs.readFileSync(f,'utf8'),out=path.resolve('../../docs/research/infinite-evolution/first-spark/index.html');
const src=['spark.js','tape.js','bloom.js','app.js'].map(read).join('\n');
let html=read('frame.html').replace('/*__CODE__*/',()=>src).replace('__FILM__',()=>read('film.json').trim());
for(const [key,name] of [['__MUSIC__','light.mp3'],['__EN__','en.webp'],['__FR__','fr.webp']])html=html.replace(key,()=>fs.readFileSync(name).toString('base64'));
if(process.argv.includes('--check'))require('node:assert/strict').equal(html===read(out),true,'Rebuild IX');
else {fs.mkdirSync(path.dirname(out),{recursive:true});fs.writeFileSync(out,html)}
console.log(crypto.createHash('sha256').update(html).digest('hex'))
