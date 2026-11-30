/* SPDX-License-Identifier: Apache-2.0 */
import {build} from 'esbuild';
import {readFile,writeFile,mkdir,cp,rm,stat} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import path from 'node:path';

const root=fileURLToPath(new URL('./',import.meta.url));
const dist=path.join(root,'dist','marketplace'),plugin=path.join(dist,'plugins','frontier-omega'),runtime=path.join(plugin,'server');
await rm(dist,{recursive:true,force:true});
await mkdir(path.join(dist,'.agents','plugins'),{recursive:true});
await cp(path.join(root,'plugin'),plugin,{recursive:true});
await mkdir(runtime,{recursive:true});
// The Pages builder generates harness-engine.js from a pinned historical blob.
 // Resolve that exact engine during bundling, without editing the source tree.
const repoRoot=path.resolve(root,'../..');
const builder=await readFile(path.join(repoRoot,'scripts/frontier_member_value.py'),'utf8');
const pin=builder.match(/^HARNESS_PIN = '([a-f0-9]{40})'$/m)?.[1];
if(!pin)throw Error('Cannot resolve the canonical HARNESS engine pin');
const engine=execFileSync('git',['cat-file','blob',pin+':products/alpha-genesis-harness/app/engine.js'],{cwd:repoRoot});
const engineDigest=createHash('sha256').update(engine).digest('hex');
await build({entryPoints:[path.join(root,'server.mjs')],outfile:path.join(runtime,'index.mjs'),bundle:true,platform:'node',target:'node22',format:'esm',packages:'external',logLevel:'warning',legalComments:'eof',plugins:[{
 name:'canonical-pages-harness',
 setup(b){
  b.onResolve({filter:/^\.\/harness-engine\.js$/},args=>{
   if(path.resolve(args.importer)!==path.join(repoRoot,'docs/research/frontier-omega-alpha/foundry-core.mjs'))return;
   return {path:'harness-engine.cjs',namespace:'canonical-harness'};
  });
  b.onLoad({filter:/.*/,namespace:'canonical-harness'},()=>({contents:engine.toString('utf8'),loader:'js'}));
 }
}]});
await writeFile(path.join(runtime,'engine-provenance.json'),JSON.stringify({sourceCommit:pin,sourcePath:'products/alpha-genesis-harness/app/engine.js',sha256:engineDigest},null,2)+'\n');
// Install only pinned runtime dependencies in the package. The lockfile is
// derived from the qualified checkout; no package installation at plugin launch.
const pkg=JSON.parse(await readFile(path.join(root,'package.json'),'utf8'));
const lock=JSON.parse(await readFile(path.join(root,'package-lock.json'),'utf8'));
// Keep the manifest and lockfile consistent; npm ci --omit=dev excludes development packages.
await writeFile(path.join(runtime,'package.json'),JSON.stringify(pkg,null,2)+'\n');
await writeFile(path.join(runtime,'package-lock.json'),JSON.stringify(lock,null,2)+'\n');
execFileSync(process.platform==='win32'?'npm.cmd':'npm',['ci','--omit=dev','--ignore-scripts','--no-audit','--no-fund'],{cwd:runtime,stdio:'inherit'});
await writeFile(path.join(dist,'.agents','plugins','marketplace.json'),JSON.stringify({name:'montreal-ai-frontier',interface:{displayName:'MONTREAL.AI — Independent Plugin Marketplace'},plugins:[{name:'frontier-omega',source:{source:'local',path:'./plugins/frontier-omega'},policy:{installation:'AVAILABLE',authentication:'ON_INSTALL'},category:'Productivity'}]},null,2)+'\n');
await cp(path.join(root,'README.md'),path.join(dist,'README.md'));
await stat(path.join(runtime,'index.mjs'));
console.log('Desktop marketplace staged at '+dist);
