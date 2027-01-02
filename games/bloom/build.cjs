const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
process.chdir(__dirname);
const read=f=>fs.readFileSync(f,'utf8'),out=path.resolve('../../docs/research/infinite-evolution/bloom/index.html');
function build(model=2){
 let code='const prior='+read('prior.json').trim()+', scouts='+read('scouts.json').trim()+';\n'+['engine.js','minds.js','tape.js','sketch.js','app.js'].map(read).join('\n');
 if(model!==2)code=code.replace(/play\(\);\s*$/,'play('+model+');');
 let html=read('frame.html').replace('/*SOURCE*/',()=>code);
 for(const [id,name] of [['__ART__','bloom.webp'],['__SONG__','garden.mp3']])html=html.replace(id,()=>fs.readFileSync(name).toString('base64'));
 return html
}
if(require.main===module){
 const html=build(),art=path.join(path.dirname(out),'bloom.webp');
 if(process.argv.includes('--check')){
  const assert=require('node:assert/strict');assert.equal(html===read(out),true,'Rebuild Bloom');assert(fs.readFileSync(art).equals(fs.readFileSync('bloom.webp')))
 }else if(process.argv.includes('--lab')){
  for(let i=0;i<3;i++)fs.writeFileSync('prototype-'+i+'.html',build(i))
 }else{
  fs.mkdirSync(path.dirname(out),{recursive:true});fs.writeFileSync(out,html);fs.copyFileSync('bloom.webp',art)
 }
 console.log(crypto.createHash('sha256').update(html).digest('hex'))
}
module.exports=build;
