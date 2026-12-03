import {MODULES,getModuleBySlug} from "../../src/lib/modules";
import {renderGeoNote} from "../../src/lib/geo-note";
export {MODULES};
export const VERSION="3.0.0-android";
export type Project={id:string;code:string;title:string;created_at:string};
export type Analysis={id:string;project_id:string;module_code:string;slug:string;title:string;calculation_version:string;status:"draft";created_at:string;standard_refs:string[];inputs:Record<string,unknown>;outputs:Record<string,any>;sha256:string};
export const json=(v:unknown)=>JSON.stringify(v,(_k,x)=>{if(typeof x==="number"&&!Number.isFinite(x))throw Error("Valeur non finie.");return x;});
const size=(s:string)=>new TextEncoder().encode(s).length;
const uuid=(id:unknown)=>{if(typeof id!=="string"||!/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(id))throw Error("Identifiant invalide.");return id;};
const clean=(v:unknown,label:string,max:number)=>{if(typeof v!=="string"||!v.trim()||v.trim().length>max)throw Error(label+" obligatoire ("+max+" caractères maximum).");return v.trim();};
const req=<T>(r:IDBRequest<T>)=>new Promise<T>((resolve,reject)=>{r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error??Error("Stockage local indisponible."));});
const done=(t:IDBTransaction)=>new Promise<void>((resolve,reject)=>{t.oncomplete=()=>resolve();t.onabort=()=>reject(t.error??Error("Écriture locale interrompue."));t.onerror=()=>reject(t.error??Error("Écriture locale impossible."));});
const order=<T extends {created_at:string;id:string}>(rows:T[])=>rows.sort((a,b)=>b.created_at.localeCompare(a.created_at)||b.id.localeCompare(a.id));
async function digest(a:Omit<Analysis,"sha256">){
 const data=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(json([a.id,a.project_id,a.module_code,a.slug,a.title,a.calculation_version,a.status,a.created_at,a.standard_refs,a.inputs,a.outputs])));
 return Array.from(new Uint8Array(data),v=>v.toString(16).padStart(2,"0")).join("");
}
export async function openStore(name="vargeo-tablet-v3"){
 const opening=indexedDB.open(name,1);
 opening.onupgradeneeded=()=>{const db=opening.result;const p=db.createObjectStore("projects",{keyPath:"id"});p.createIndex("code","code",{unique:true});const a=db.createObjectStore("analyses",{keyPath:"id"});a.createIndex("project_id","project_id");};
 const db=await req(opening);
 db.onversionchange=()=>db.close();
 async function read<T>(store:string,key:string):Promise<T|undefined>{return req(db.transaction(store).objectStore(store).get(key));}
 async function put(store:string,value:unknown){const t=db.transaction(store,"readwrite"),end=done(t);try{await Promise.all([req(t.objectStore(store).add(value)),end]);}catch(e){try{t.abort();}catch{}throw e;}}
 async function projects(){return order(await req<Project[]>(db.transaction("projects").objectStore("projects").getAll()));}
 async function project(id:string){const p=await read<Project>("projects",uuid(id));if(!p)throw Error("Affaire locale inconnue.");return p;}
 async function analysis(id:string,projectId?:string){
  const a=await read<Analysis>("analyses",uuid(id));
  if(!a||projectId&&a.project_id!==uuid(projectId))throw Error("Calcul local introuvable dans cette affaire.");
  if(await digest(a)!==a.sha256)throw Error("Intégrité du calcul local non vérifiée.");
  return a;
 }
 async function history(id:string){
  await project(id);const index=db.transaction("analyses").objectStore("analyses").index("project_id");
  const rows=await new Promise<Omit<Analysis,"inputs"|"outputs"|"standard_refs">[]>((resolve,reject)=>{
   const list:Omit<Analysis,"inputs"|"outputs"|"standard_refs">[]=[],cursor=index.openCursor(IDBKeyRange.only(id));cursor.onerror=()=>reject(cursor.error);cursor.onsuccess=()=>{const c=cursor.result;if(!c){resolve(list);return;}const {inputs,outputs,standard_refs,...a}=c.value as Analysis;list.push(a);c.continue();};
  });return order(rows);
 }
 return {
  close:()=>db.close(),projects,project,analysis,history,
  async createProject(code:string,title:string){const p:Project={id:crypto.randomUUID(),code:clean(code,"Référence",80),title:clean(title,"Titre",240),created_at:new Date().toISOString()};await put("projects",p);return p;},
  async prepare(slug:string,raw:unknown,id:string){
   await project(id);const mod=getModuleBySlug(slug);if(!mod)throw Error("Module inconnu.");
   if(!raw||typeof raw!=="object"||Array.isArray(raw))throw Error("Entrées invalides.");
   const values=raw as Record<string,unknown>,inputs=Object.fromEntries(mod.fields.map(f=>{const v=values[f.name];if(typeof v!=="number"&&typeof v!=="string"||typeof v==="string"&&v.length>100000||typeof v==="number"&&!Number.isFinite(v))throw Error(f.label+" : valeur invalide.");return [f.name,v];}));
   if(size(json(inputs))>500000)throw Error("Entrées trop volumineuses.");
   let calculationInputs:Record<string,unknown>=inputs;
   if(slug==="geo-report"){
    const selection=String(inputs.selection||"").trim(),ids=selection.toUpperCase()==="ALL"?(await history(id)).filter(a=>a.module_code!=="M50").slice(0,20).map(a=>a.id):selection.split(";").map(s=>uuid(s.trim()));
    if(!ids.length||ids.length>20||new Set(ids).size!==ids.length)throw Error("Sélection : 1 à 20 calculs distincts.");
    const analyses=await Promise.all(ids.map(a=>analysis(a,id)));
    if(analyses.some(a=>a.module_code==="M50"))throw Error("Une note ne peut inclure une autre note.");
    calculationInputs={...inputs,analyses};
   }
   return {mod,inputs,calculationInputs};
  },
  async save(id:string,mod:NonNullable<ReturnType<typeof getModuleBySlug>>,inputs:Record<string,unknown>,outputs:Record<string,any>){
   await project(id);if(size(json(outputs))>8000000)throw Error("Résultat trop volumineux pour la tablette.");
   const a:Omit<Analysis,"sha256">={id:crypto.randomUUID(),project_id:id,module_code:mod.code,slug:mod.slug,title:mod.code+" "+mod.title,calculation_version:VERSION,status:"draft",created_at:new Date().toISOString(),standard_refs:mod.standards,inputs,outputs};
   const row={...a,sha256:await digest(a)};await put("analyses",row);return row;
  },
  async noteHtml(id:string){const a=await analysis(id);if(a.module_code!=="M50")throw Error("Créer d'abord une note M50.");return renderGeoNote(await project(a.project_id),a.outputs,a.id,a.created_at);},
  async backup(){
   const t=db.transaction(["projects","analyses"],"readonly"),end=done(t);
   const [ps,as]=await Promise.all([req<Project[]>(t.objectStore("projects").getAll()),req<Analysis[]>(t.objectStore("analyses").getAll()),end]);
   for(const a of as)if(await digest(a)!==a.sha256)throw Error("Intégrité du calcul local non vérifiée.");
   const result=json({format:"vargeo-tablet-backup-v1",version:VERSION,created_at:new Date().toISOString(),projects:ps,analyses:as});
   if(size(result)>12000000)throw Error("Sauvegarde supérieure à 12 Mo : exporter les calculs individuellement.");
   return result;
  },
 };
}
