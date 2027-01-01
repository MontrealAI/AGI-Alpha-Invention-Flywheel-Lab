const {sweep,rng,T,sense,pt,angle,d}=require('../orbit'), c={x:400,y:400,r:110},rand=rng(916);
const report={};
for(const [name,turn,noise] of [['closed',1,.09],['almost',.91,.07],['arc',.47,.06],['flick',.1,.1],['spiral',1.8,.07]]){
 let group=report[name]={strict:0,magnet:0,relay:0};
 for(let i=0;i<100;i++){let p=sweep(c,rand()*T,T*(turn+(rand()-.5)*.085),110,36).map(q=>pt(c,angle(c,q),110*(1+noise*(rand()*2-1))));
 for(const k in group)group[k]+=Number(!sense(p,c,k).error)}
}
console.log(JSON.stringify(report,null,2))
