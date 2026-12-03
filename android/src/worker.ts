import {calculateModule} from "../../src/lib/calculations";
const scope=self as unknown as {onmessage:(e:MessageEvent)=>void;postMessage:(v:unknown)=>void};
scope.onmessage=e=>{
 try{
  const outputs=calculateModule(e.data.slug,e.data.inputs),json=JSON.stringify(outputs,(_k,v)=>{if(typeof v==="number"&&!Number.isFinite(v))throw Error("Résultat non fini : calcul refusé.");return v;});
  if(!json||new TextEncoder().encode(json).length>8000000)throw Error("Résultat trop volumineux pour la tablette.");
  scope.postMessage({ok:true,outputs:JSON.parse(json)});
 }catch(e){scope.postMessage({ok:false,error:e instanceof Error?e.message:"Calcul impossible"});}
};
