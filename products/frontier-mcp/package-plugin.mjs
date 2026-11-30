/* SPDX-License-Identifier: Apache-2.0 */
import {build} from 'esbuild';
import {readFile,writeFile,mkdir,cp,rm,stat} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import path from 'node:path';

const root=fileURLToPath(new URL('./',import.meta.url));
const dist=path.join(root,'dist','marketplace'),plugin=path.join(dist,'plugins','frontier-omega'),runtime=path.join(plugin,'server');
await rm(dist,{recursive:true,force:true});
await mkdir(path.join(dist,'.agents','plugins'),{recursive:true});
await cp(path.join(root,'plugin'),plugin,{recursive:true});
await mkdir(runtime,{recursive:true});
await build({entryPoints:[path.join(root,'server.mjs')],outfile:path.join(runtime,'index.mjs'),bundle:true,platform:'node',target:'node22',format:'esm',packages:'external',logLevel:'warning'});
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
