'use strict';
const w=WORDS[document.documentElement.lang==='fr'?'fr':'en'],$=id=>document.getElementById(id);
let worker=null,last=null,selected=null,readEpoch=0;
for(const n of document.querySelectorAll('[data-word]'))n.textContent=w[n.dataset.word];
function show(id,value){$(id).textContent=String(value);}
function clear(){last=null;selected=null;$('result').hidden=true;$('option-result').textContent='';$('save-option').disabled=true;$('save-result').disabled=true;}
function idle(){worker=null;$('run-example').disabled=false;$('run-own').disabled=false;$('stop').disabled=true;}
function start(payload){readEpoch++;if(worker)worker.terminate();clear();show('status',w.loading);$('run-example').disabled=true;$('run-own').disabled=true;$('stop').disabled=false;try{const active=new Worker('capital-release-worker.js');worker=active;active.onmessage=e=>{if(worker!==active)return;active.terminate();idle();if(!e.data.ok){show('status',w.failed+' '+e.data.error);return;}last=e.data;render();};active.onerror=()=>{if(worker!==active)return;active.terminate();idle();show('status',w.failed+' Worker unavailable.');};active.postMessage(payload);}catch(err){idle();show('status',w.failed+' '+err.message);}}
function render(){const r=last.output,a=r.original.used,b=r.control.summary.used,c=r.candidate.summary.used;show('initial',a);show('greedy',b);show('candidate',c);show('released',a-c);show('proof',last.proof?w.proofNote+' '+last.proof.alternatives+' · '+last.proof.minimum:w.noProof);
  const s=$('machine');s.replaceChildren();for(const m of r.candidate.active){const opt=document.createElement('option');opt.value=String(m);opt.textContent=String(m);s.append(opt);}
  $('result').hidden=false;$('save-result').disabled=false;show('status',w.done);inspect();
}
function inspect(){if(!last)return;selected=last.output.successor.single_machine_outage_options.find(o=>o.unavailable===Number($('machine').value))||null;show('option-result',selected?w.feasible+' '+selected.used:w.none);$('save-option').disabled=!selected;}
function save(name,data){const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)+'\n'],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);}
$('run-example').onclick=()=>start({kind:'example'});
$('stop').onclick=()=>{readEpoch++;if(worker)worker.terminate();idle();clear();show('status',w.cancelled);};
$('run-own').onclick=async()=>{const epoch=++readEpoch;if(worker)worker.terminate();idle();clear();const a=$('instance').files[0],b=$('schedule').files[0];if(!a||!b){show('status',w.errorSelect);return;}if(a.size>200000||b.size>200000){show('status',w.failed+' Input file too large.');return;}show('status',w.loading);$('run-example').disabled=true;$('run-own').disabled=true;$('stop').disabled=false;try{const [instance,schedule]=await Promise.all([a.text(),b.text()]);if(epoch!==readEpoch)return;start({kind:'own',instance,schedule});}catch(err){if(epoch!==readEpoch)return;idle();clear();show('status',w.failed+' '+err.message);}};
$('check-option').onclick=inspect;$('machine').onchange=inspect;
$('save-result').onclick=()=>{if(last)save('CAPITAL-RELEASE-result.json',{schema:'frontier/capital-release-browser-result/v1',scope:'Fixed-start bounded search, not commercial qualification.',source:last.example?'Behnke46 derived pinned benchmark':'operator-supplied inputs',...last});};
$('save-option').onclick=()=>{if(selected)save('CAPITAL-RELEASE-option.json',{scope:'Single withdrawal witness; not simultaneous with other options.',...selected});};
