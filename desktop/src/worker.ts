import {parentPort,workerData} from "node:worker_threads";
import {calculateModule} from "../../src/lib/calculations";
try{
  const outputs=calculateModule(workerData.slug,workerData.inputs);
  const json=JSON.stringify(outputs,(_k,v)=>{if(typeof v==="number"&&!Number.isFinite(v))throw new Error("Résultat non fini : calcul refusé.");return v;});
  if(!json||Buffer.byteLength(json)>20_000_000)throw new Error("Résultat trop volumineux.");
  parentPort!.postMessage({ok:true,outputs:JSON.parse(json)});
}catch(e){parentPort!.postMessage({ok:false,error:e instanceof Error?e.message:"Calcul impossible"});}
