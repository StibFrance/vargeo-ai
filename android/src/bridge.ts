import {MODULES,VERSION,openStore,json} from "./store";
declare const __VARGEO_WORKER_SOURCE__:string;
const native=(window as any).VarGeoNative;
let counter=0;
const waiting=new Map<number,{resolve:(v:any)=>void;reject:(e:Error)=>void;timer:ReturnType<typeof setTimeout>}>();
if(native)native.onmessage=(event:MessageEvent)=>{
 try{const m=JSON.parse(event.data),p=waiting.get(m.id);if(!p)return;waiting.delete(m.id);clearTimeout(p.timer);m.ok?p.resolve(m.result):p.reject(Error(String(m.error||"Opération impossible")));}catch{}
};
function call(method:string,data:Record<string,unknown>={},timeout=15000){
 return new Promise<any>((resolve,reject)=>{
  if(!native){reject(Error("Android System WebView doit être mis à jour."));return;}
  const id=++counter,timer=setTimeout(()=>{waiting.delete(id);reject(Error("Opération interrompue ou délai dépassé."));},timeout);
  waiting.set(id,{resolve,reject,timer});
  try{native.postMessage(JSON.stringify({id,method,data}));}catch(e){clearTimeout(timer);waiting.delete(id);reject(e);}
 });
}
const store=openStore();
let busy=false;
function engine(slug:string,inputs:Record<string,unknown>){
 return new Promise<Record<string,any>>((resolve,reject)=>{
  const url=URL.createObjectURL(new Blob([__VARGEO_WORKER_SOURCE__],{type:"text/javascript"}));
  let w:Worker;
  try{w=new Worker(url);}catch(e){URL.revokeObjectURL(url);reject(e);return;}
  let finished=false;const complete=(err:Error|null,output?:Record<string,any>)=>{if(finished)return;finished=true;clearTimeout(timer);w.terminate();URL.revokeObjectURL(url);err?reject(err):resolve(output!);};
  const timer=setTimeout(()=>complete(Error("Temps de calcul dépassé (120 s). Réduire le maillage ou les phases.")),120000);
  w.onmessage=e=>e.data?.ok?complete(null,e.data.outputs):complete(Error(String(e.data?.error||"Calcul impossible")));
  w.onerror=()=>complete(Error("Moteur de calcul interrompu."));
  w.postMessage({slug,inputs});
 });
}
(window as any).vargeoDesktop=Object.freeze({
 platform:"android",catalog:async()=>({version:VERSION,modules:MODULES}),
 projects:async()=>(await store).projects(),createProject:async(c:string,t:string)=>(await store).createProject(c,t),
 history:async(id:string)=>(await store).history(id),analysis:async(id:string)=>(await store).analysis(id),
 calculate:async(slug:string,inputs:unknown,id:string)=>{
  if(busy)throw Error("Un calcul est déjà en cours.");busy=true;
  try{const s=await store,p=await s.prepare(slug,inputs,id),result=await engine(slug,p.calculationInputs);return await s.save(id,p.mod,p.inputs,result);}finally{busy=false;}
 },
 exportJson:async(id:string)=>{const a=await(await store).analysis(id);return call("export",{name:a.module_code+"-"+id.slice(0,8)+".json",mime:"application/json",text:json(a)},300000);},
 exportNote:async(id:string)=>call("export",{name:"VarGeo-note-"+id.slice(0,8)+".html",mime:"text/html",text:await(await store).noteHtml(id)},300000),
 exportPdf:async(id:string)=>call("print",{text:await(await store).noteHtml(id)},30000),
 backup:async()=>call("export",{name:"VarGeo-sauvegarde-"+new Date().toISOString().slice(0,10)+".json",mime:"application/json",text:await(await store).backup()},300000),
 openPortal:()=>call("portal"),cloudStatus:()=>call("cloud-status"),cloudAsk:(text:string)=>call("cloud-ask",{text},300000),cloudLogout:()=>call("cloud-logout")
});
