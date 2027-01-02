const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {read,replace,section,sky,paint}=require('./common.cjs');
process.chdir(__dirname);
const out=path.resolve('../../../docs/research/infinite-evolution/living-singularity/atlas.html');
let html=section(read('../frame.html'),'<aside>','<div id="stage">',read('page.html'));
html=replace(html,'GAME Ω X · The Living Singularity','GAME Ω X · Star Atlas / Atlas stellaire');
html=replace(html,'</style>',read('atlas.css')+'</style>');
const code=[sky,read('../tape.js'),read('routes.js'),read('chart.js'),paint,read('ui.js')].join('\n');
html=replace(html,'/*__CODE__*/',code);
html=replace(html,'__FILM__',read('../film.json').trim());
for(const [key,name] of [['__MUSIC__','orbit.mp3'],['__ART__','fan.webp']])html=replace(html,key,fs.readFileSync('../'+name).toString('base64'));
if(process.argv.includes('--check'))require('node:assert/strict').equal(html===fs.readFileSync(out,'utf8'),true,'Rebuild Star Atlas');
else {fs.mkdirSync(path.dirname(out),{recursive:true});fs.writeFileSync(out,html)}
console.log(crypto.createHash('sha256').update(html).digest('hex'))
