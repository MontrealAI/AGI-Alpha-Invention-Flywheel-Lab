const fs=require('node:fs'),path=require('node:path');
process.chdir(__dirname);
const read=f=>fs.readFileSync(f,'utf8');
const src=['engine.js','tape.js','fork.js','paint.js','app.js'].map(read).join('\n');
const html=read('frame.html').replace('/*__CODE__*/',()=>src)
 .replace('__FEATURE__',()=>read('film.json').trim())
 .replace('__NIGHT__',()=>fs.readFileSync('cosmos.webp').toString('base64'))
 .replace('__PULSE__',()=>fs.readFileSync('chase.mp3').toString('base64'));
const out=path.resolve('../../docs/research/infinite-evolution/star-thief/index.html');
if(process.argv.includes('--check'))require('node:assert/strict').equal(read(out)===html,true,'Rebuild standalone HTML');
else{fs.mkdirSync(path.dirname(out),{recursive:true});fs.writeFileSync(out,html)}
console.log(require('node:crypto').createHash('sha256').update(html).digest('hex'),out);
