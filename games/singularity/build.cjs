const fs=require('node:fs'),path=require('node:path');
process.chdir(__dirname);
const read=f=>fs.readFileSync(f,'utf8');
const src=['physics.js','engine.js','paint.js','assist.js','app.js'].map(read).join('\n');
const html=read('frame.html').replace('/*__CODE__*/',()=>src)
 .replace('__NIGHT__',()=>fs.readFileSync('night.webp').toString('base64'))
 .replace('__PULSE__',()=>fs.readFileSync('pulse.mp3').toString('base64'));
const out=path.resolve('../../docs/research/infinite-evolution/singularity/index.html');
if(process.argv.includes('--check'))require('node:assert/strict').equal(read(out)===html,true,'Rebuild standalone HTML');
else{fs.mkdirSync(path.dirname(out),{recursive:true});fs.writeFileSync(out,html)}
console.log(require('node:crypto').createHash('sha256').update(html).digest('hex'),out);
