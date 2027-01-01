const fs=require('fs'),path=require('path'),crypto=require('crypto');
const target=path.resolve(process.argv[2]||path.join(__dirname,'../../docs/research/infinite-evolution/index.html'));
process.chdir(__dirname);
const read=f=>fs.readFileSync(f,'utf8'),bin=f=>fs.readFileSync('assets/'+f).toString('base64');
const html=read('frame.html').replace('/*game*/',()=>['../infinite-evolution/src/economy','../infinite-evolution/src/genome','orbit','school','sky','storage','art','game'].map(f=>read(f+'.js')).join('\n')).replaceAll(/@(leaf.mp3|sky.webp)@/g,(_,f)=>bin(f));
fs.writeFileSync(target,html);console.log(crypto.createHash('sha256').update(html).digest('hex'),Buffer.byteLength(html))
