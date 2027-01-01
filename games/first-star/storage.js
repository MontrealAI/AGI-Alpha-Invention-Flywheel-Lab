// Living, Stellar and NOVA slots are strictly read-only. A snapshot is taken before any archive launch.
const Vault=(()=>{
 const key='first-star-omega-v1',old='infinite-evolution-living';
 const digest=x=>{let h=2166136261;for(let i=0;i<x.length;i++)h=Math.imul(h^x.charCodeAt(i),16777619);return (h>>>0).toString(16)};
 const pack=s=>{const body=JSON.stringify(s);return JSON.stringify({body,check:digest(body)})};
 function unpack(bytes){
  try{const {body,check}=JSON.parse(bytes);if(check!==digest(body))return null;
   const state=JSON.parse(body);if(Sky.valid(state))return state
  }catch{}return null
 }
 function open(){
  let raw=null,live=null,ok=true,reason='',state=null,ledger=null,store;
  function stop(msg){ok=false;reason=msg;return false}
  function backup(k,v){
   if(v===null)return true;
   const b=k+'-preserved-'+digest(v);
   if(store.getItem(b)===null)store.setItem(b,v);
   return store.getItem(b)===v&&store.getItem(k)===v
  }
  try{
   store=localStorage;raw=store.getItem(key);state=unpack(raw);
   live=store.getItem(old);
   if(live!==null){
    try{const x=JSON.parse(live);if(Econ.valid(x?.e))ledger=x.e}catch{}
   }
   if(raw!==null&&!state&&!backup(key,raw))stop('backup')
  }catch{stop('storage')}
  return {state,live,ledger,get ok(){return ok},get reason(){return reason},
   preserve(){try{return store&&backup(old,store.getItem(old))}catch{return false}},
   write(s){
    try{
     if(!ok)return false;
     if(store.getItem(key)!==raw)return stop('conflict');
     const next=pack(s);if(!unpack(next))return stop('invalid');
     store.setItem(key,next);
     if(store.getItem(key)!==next)return stop('conflict');
     raw=next;return true
    }catch{return stop('storage')}
   }}
 }
 return {pack,unpack,open,key}
})();
