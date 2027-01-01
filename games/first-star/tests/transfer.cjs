// Every arm sees the same targets and clips. Each probe calls the production scorer exactly once.
const O=require('../orbit'),S=require('../school'),{list,T,pt,rng}=O;
const arms=['family','replay','reset','direct','pair','uniform','fixedMargin','noSplice','blank'];
const out={protocol:'96 families, 8 serial training skies, 4 unseen transfer skies per checkpoint. One score per probe. Same family + geometry + probe budget within block.',data:[],summary:{}};
function world(seed,g){
 const rand=rng(seed*997+g*11021),c={x:0,y:0,r:100,need:2,fruit:[],red:[],id:seed+'.'+g};
 const axis=(seed%13)*T/13+(rand()-.5)*1.2,base=.82+rand()*.37;
 for(let k=-1;k<=1;k++)c.fruit.push(pt(c,axis+k*.84,100*(base+rand()*.19-.09)));
 c.red.push(pt(c,axis+2.1+rand()*.5,70+rand()*32));
 if(g>=100&&g%2===0)c.red.push(pt(c,axis-1.67,75+rand()*35));
 return c
}
for(const budget of [5,10])for(let seed=3081;seed<3177;seed++){
 const first=world(seed,0),p=O.sweep(first,0,T).map(q=>pt(first,O.angle(first,q),100+23*Math.cos(O.angle(first,q)*2+seed)));
 const root={...S.base(),...O.imprint(p,first),id:1};
 for(const arm of arms){
  let a=root,b={...S.base(),ring:root.ring.slice(4).concat(root.ring.slice(0,4))};
  for(let g=0;g<=8;g++){
   const search=(k)=>S.plan(world(seed,k),[],arm==='fixedMargin'?{...a,margin:.115}:a,b,seed+k,budget,arm==='fixedMargin'?'family':arm);
   if([0,4,8].includes(g)){
    const results=list(4,i=>search(100+i));const sum=results.reduce((z,n)=>z+n.value,0)/4;
    const key=budget+'-'+g+'-'+arm;
    const block=out.summary[key]??={mean:0,clears:0};
    block.mean+=sum/96;block.clears+=results.filter(n=>!n.error).length;
    out.data.push([seed,budget,g,arm,Math.round(sum*10000)/10000])
   }
   if(g===8)break;
   const trial=search(g+1);
   const child=S.teach(world(seed,g+1),trial.path,trial,a,b,g+2,1,'scout');
   if(!trial.error&&child&&!['replay','reset','direct','blank'].includes(arm)){b=a;a=child}
  }
 }
}
for(const a of Object.values(out.summary))a.mean=Math.round(a.mean*1000)/1000;
console.log(JSON.stringify(out))
