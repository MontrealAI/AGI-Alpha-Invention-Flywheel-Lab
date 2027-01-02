const fs=require('node:fs'),path=require('node:path');
const read=p=>fs.readFileSync(path.join(__dirname,p),'utf8');
function replace(s,a,b){
 const i=s.indexOf(a);if(i<0||i!==s.lastIndexOf(a))throw Error('Expected exactly one '+a);
 return s.slice(0,i)+b+s.slice(i+a.length)
}
function section(s,a,b,v){
 const i=s.indexOf(a),j=s.indexOf(b,i+1);
 if(i<0||j<=i)throw Error('Bad boundaries '+a+' … '+b);
 return replace(s,s.slice(i,j),v+'\n')
}
const sky=Function(read('hooks.js')+'\nreturn extendSky')()(read('../sky.js'),replace);
const G=Function('module',sky+'\nreturn Sky()')(undefined),X=require('../tape')(G),A=require('./routes')(G,X);
module.exports={read,replace,section,sky,G,X,A};
const paint=Function(read('hooks.js')+'\nreturn extendPaint')()(read('../paint.js'),replace);
module.exports.paint=paint;
