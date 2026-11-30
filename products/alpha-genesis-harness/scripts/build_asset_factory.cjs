/* SPDX-License-Identifier: Apache-2.0 */
// Build a portable opportunity demonstration from the actual local product source.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {execFileSync}=require('node:child_process');
const product=path.resolve(__dirname,'..'),app=path.join(product,'app');
const F=require(path.join(app,'asset-factory-core.js'));
const target=path.resolve(process.argv[2]||path.join(process.cwd(),'frontier-asset-factory'));
fs.mkdirSync(target,{recursive:true});
const hash=x=>crypto.createHash('sha256').update(x).digest('hex');
const names=['asset-factory.html','asset-factory.css','asset-factory.js','asset-factory-core.js','engine.js'];
const sources=Object.fromEntries(names.map(n=>[n,fs.readFileSync(path.join(app,n),'utf8')]));
let html=sources['asset-factory.html'];
html=html.replace("script-src 'self'; style-src 'self';","script-src 'unsafe-inline'; style-src 'unsafe-inline';");
html=html.replace('<link rel="stylesheet" href="asset-factory.css">','<style>'+sources['asset-factory.css']+'</style>');
for(const name of ['engine.js','asset-factory-core.js','asset-factory.js'])
  html=html.replace('<script defer src="'+name+'"></script>','<script defer>'+sources[name].replace(/<\/script/gi,'<\\/script')+'</script>');
// Inline classic scripts ignore defer. Move them after the document so that
// the exact same interaction code sees the already constructed interface.
const scripts=[];
html=html.replace(/<script defer>[\s\S]*?<\/script>/g,s=>{scripts.push(s.replace('<script defer>','<script>'));return '';});
html=html.replace('</body>',scripts.join('\n')+'\n</body>');
html=html.replace(/href="index.html"/g,'href="#"');
fs.writeFileSync(path.join(target,'FRONTIER-OMEGA-OPPORTUNITY.html'),html);
const input={...F.DEFAULT_INPUT};
const recipes=[F.generateEnclosure(input).recipe,F.generateEnclosure({...input,width:450,height:600,depth:300}).recipe,F.generateEnclosure({...input,width:800,height:1000,depth:500}).recipe];
const orders=recipes.map((r,i)=>({id:'ORDER-0'+(i+1),recipeId:r.id,quantity:[4,6,8][i],dueDay:i+1}));
fs.writeFileSync(path.join(target,'Enclosure-Studio.html'),F.exportProductHtml('enclosure',{input,language:'en'}));
fs.writeFileSync(path.join(target,'Shop-Capacity-Planner.html'),F.exportProductHtml('planner',{recipes,orders,capacities:F.DEFAULT_CAPACITIES,language:'en'}));
fs.writeFileSync(path.join(target,'Example-Manufacturing-Recipe.json'),JSON.stringify(recipes[0],null,2)+'\n');
fs.writeFileSync(path.join(target,'Example-Enclosure.obj'),F.enclosureObj(recipes[0]));
fs.writeFileSync(path.join(target,'Example-Panel-Drawings.svg'),F.enclosureSvg(recipes[0]));
fs.writeFileSync(path.join(target,'Example-Capacity-Comparison.json'),JSON.stringify(F.compareCapacity(recipes,orders,F.DEFAULT_CAPACITIES,{...F.DEFAULT_CAPACITIES,assemblyMinutesPerDay:240}),null,2)+'\n');
for(const name of ['LICENSE','NOTICE'])fs.copyFileSync(path.join(product,name),path.join(target,name));
const sourceDir=path.join(target,'source');fs.mkdirSync(sourceDir,{recursive:true});
for(const name of names)fs.writeFileSync(path.join(sourceDir,name),sources[name]);
const readme=[
'FRONTIER Ω — THE ASSET FACTORY / LA FABRIQUE D’ACTIFS','',
'OPEN FIRST: FRONTIER-OMEGA-OPPORTUNITY.html',
'Double-click this file in a current desktop browser. The complete demonstration is self-contained. No installation, server, account, API or model is needed. Use FR / EN to switch languages.','',
'A three-minute demonstration',
'1. Change the enclosure dimensions and quantity. Geometry, parts, estimate and manufacturing recipe are computed together.',
'2. Choose “Carry this recipe into Product 02”. The same exported recipe is validated and used by a different software product: the capacity planner.',
'3. Reset the example. With 120 assembly minutes/day, the three illustrative orders finish on day 5 and all miss their due dates. Choose “Explore more assembly capacity”: 240 minutes/day completes all three by day 3, on time. These are computed scenario results, not measured shop performance.',
'4. Download either independent product, a recipe, 3D OBJ, panel SVG, cut list, schedule or the canonical HARNESS portfolio. Files stay on your device.','',
'Independent products',
'Enclosure-Studio.html — editable design parameters, material/operation assumptions, readable BOM and estimates, recipe/geometry exports.',
'Shop-Capacity-Planner.html — normal order rows, recipe import, capacity changes, readable schedule and saved configurations.',
'Both applications work independently after download. Example inputs and shared source are included.','',
'What the demonstration establishes',
'Functioning productive software, explicit retained knowledge and a distinct successor that actually consumes it. The opportunity judgment is to own a factory for tailored operational software as frontier AI construction capabilities improve. The products were constructed with frontier coding assistance. This is a finite demonstration, not autonomous invention of arbitrary new applications or learned-model improvement.',
'All monetary values, orders, capacities and operation times are editable illustrative assumptions. The six-panel design is conceptual; joining details, tolerances, loads, thermal behavior and fabrication approval are outside its scope. Existing design-automation and production-planning products are strong alternatives. No financial transaction, realized profit, exclusive intellectual property or guaranteed commercial advantage is claimed.','',
'À OUVRIR EN PREMIER : FRONTIER-OMEGA-OPPORTUNITY.html',
'Double-cliquez sur ce fichier dans un navigateur de bureau récent. La démonstration complète est autonome. Aucune installation, aucun serveur, compte, modèle ou API n’est nécessaire. Le bouton FR / EN change la langue.','',
'Démonstration en trois minutes',
'1. Modifiez les dimensions et la quantité du coffret. Géométrie, pièces, estimation et recette sont recalculées.',
'2. Transférez la recette au produit 02. Le planificateur importe cette même recette et utilise réellement ses besoins de production.',
'3. Réinitialisez le scénario. Avec 120 minutes d’assemblage par jour, les trois commandes illustratives finissent au jour 5, en retard. Avec 240 minutes, elles finissent au jour 3, toutes à temps. Il s’agit de résultats calculés pour un scénario.',
'4. Téléchargez les logiciels indépendants, les recettes, modèles 3D, dessins, listes de coupe, calendriers et portefeuille HARNESS. Les fichiers restent sur votre appareil.','',
'Les logiciels ont été construits avec une assistance de programmation IA de pointe. La réutilisation du code et des recettes est réelle. L’invention autonome ouverte, la fabrication physique et les résultats commerciaux ne sont pas établis par cet exemple.','',
'Sources and license / Sources et licence',
'OMNI: https://arxiv.org/html/2306.01711v3',
'Current opportunity rationale and source: https://github.com/MontrealAI/AGI-Alpha-Invention-Flywheel-Lab/pull/630',
'New product code: Apache License 2.0; see LICENSE and NOTICE. The open license permits reuse and does not confer exclusivity.',
'© 2026 Vincent Boucher / MONTREAL.AI / QUÉBEC.AI',''
].join('\n');
fs.writeFileSync(path.join(target,'START-HERE.txt'),readme);
let revision=null,dirty=null;
try{revision=execFileSync('git',['rev-parse','HEAD'],{cwd:product}).toString().trim();dirty=Boolean(execFileSync('git',['status','--porcelain','--','app','scripts/build_asset_factory.cjs'],{cwd:product}).toString().trim());}catch{}
const files={};
function scan(dir,prefix=''){for(const ent of fs.readdirSync(dir,{withFileTypes:true})){if(ent.name==='MANIFEST.json')continue;const rel=prefix+ent.name;if(ent.isDirectory())scan(path.join(dir,ent.name),rel+'/');else {const b=fs.readFileSync(path.join(dir,ent.name));files[rel]={bytes:b.length,sha256:hash(b)};}}}
scan(target);
const manifest={schema:'frontier/asset-factory-package-v1',sourceRevision:revision,workingTreeInputs:dirty,sources:Object.fromEntries(names.map(n=>[n,hash(sources[n])])),files,scope:'Portable opportunity demonstration; not a production release or verified commercial operation.'};
fs.writeFileSync(path.join(target,'MANIFEST.json'),JSON.stringify(manifest,null,2)+'\n');
console.log(JSON.stringify({output:target,sourceRevision:revision,workingTreeInputs:dirty,files:Object.keys(files).length,mainSha256:files['FRONTIER-OMEGA-OPPORTUNITY.html'].sha256},null,2));
