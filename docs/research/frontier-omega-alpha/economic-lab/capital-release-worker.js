'use strict';
importScripts('capital-release-core.js','capital-release-sample.js');
onmessage=e=>{try{const example=e.data.kind==='example';const input=example?CapitalRelease.admit(CAPITAL_RELEASE_SAMPLE.input):CapitalRelease.readFiles(e.data.instance,e.data.schedule);const output=CapitalRelease.solve(input);const proof=example?CapitalRelease.proveExample(input,CAPITAL_RELEASE_SAMPLE.certificate,CAPITAL_RELEASE_SAMPLE.exact_assignment):null;postMessage({ok:true,example,output,proof});}catch(error){postMessage({ok:false,error:String(error.message||error)});}};
