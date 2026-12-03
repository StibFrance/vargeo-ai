"use strict";
const {DatabaseSync}=require("node:sqlite");
const {randomUUID,createHash}=require("node:crypto");
const {MODULES,getModuleBySlug,renderGeoNote}=require("./generated/engine.cjs");
const hash=s=>createHash("sha256").update(s).digest("hex");
const clean=(v,label,max)=>{if(typeof v!=="string"||!v.trim()||v.trim().length>max)throw Error(label+" obligatoire ("+max+" caractères maximum).");return v.trim();};
const uuid=v=>{if(typeof v!=="string"||!/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(v))throw Error("Identifiant invalide.");return v;};
const json=v=>JSON.stringify(v,(_k,x)=>{if(typeof x==="number"&&!Number.isFinite(x))throw Error("Valeur non finie.");return x;});
const VERSION="3.0.0-desktop";
function openStore(file){
  const db=new DatabaseSync(file,{timeout:5000,enableForeignKeyConstraints:true});
  db.exec("PRAGMA journal_mode=WAL; PRAGMA synchronous=FULL; PRAGMA foreign_keys=ON;");
  const schema=Number(db.prepare("PRAGMA user_version").get().user_version);
  if(schema>1){db.close();throw Error("Base locale issue d'une version plus récente.");}
  db.exec("BEGIN; CREATE TABLE IF NOT EXISTS projects(id TEXT PRIMARY KEY, code TEXT NOT NULL UNIQUE, title TEXT NOT NULL, created_at TEXT NOT NULL); CREATE TABLE IF NOT EXISTS analyses(id TEXT PRIMARY KEY, project_id TEXT NOT NULL REFERENCES projects(id), module_code TEXT NOT NULL, slug TEXT NOT NULL, title TEXT NOT NULL, calculation_version TEXT NOT NULL, status TEXT NOT NULL CHECK(status='draft'), created_at TEXT NOT NULL, standard_refs TEXT NOT NULL, inputs TEXT NOT NULL, outputs TEXT NOT NULL, sha256 TEXT NOT NULL); CREATE INDEX IF NOT EXISTS analyses_project ON analyses(project_id,created_at); PRAGMA user_version=1; COMMIT;");
  const getProject=id=>{const p=db.prepare("SELECT * FROM projects WHERE id=?").get(uuid(id));if(!p)throw Error("Affaire locale inconnue.");return p;};
  const getAnalysis=(id,projectId)=>{
    const a=db.prepare("SELECT * FROM analyses WHERE id=?").get(uuid(id));
    if(!a||projectId&&a.project_id!==uuid(projectId))throw Error("Calcul local introuvable dans cette affaire.");
    const expected=hash(json([a.id,a.project_id,a.module_code,a.slug,a.title,a.calculation_version,a.status,a.created_at,a.standard_refs,a.inputs,a.outputs]));
    if(expected!==a.sha256)throw Error("Intégrité du calcul local non vérifiée.");
    return {...a,standard_refs:JSON.parse(a.standard_refs),inputs:JSON.parse(a.inputs),outputs:JSON.parse(a.outputs)};
  };
  return {
    close(){db.close();},
    projects(){return db.prepare("SELECT * FROM projects ORDER BY created_at DESC,id").all();},
    createProject(code,title){const id=randomUUID();db.prepare("INSERT INTO projects VALUES(?,?,?,?)").run(id,clean(code,"Référence",80),clean(title,"Titre",240),new Date().toISOString());return getProject(id);},
    getProject,
    listAnalyses(projectId){getProject(projectId);return db.prepare("SELECT id,project_id,module_code,slug,title,calculation_version,status,created_at,sha256 FROM analyses WHERE project_id=? ORDER BY created_at DESC,id DESC").all(projectId);},
    getAnalysis,
    prepare(slug,raw,projectId){
      getProject(projectId);
      const mod=getModuleBySlug(slug);if(!mod)throw Error("Module inconnu.");
      if(!raw||typeof raw!=="object"||Array.isArray(raw))throw Error("Entrées invalides.");
      const inputs=Object.fromEntries(mod.fields.map(f=>{const v=raw[f.name];if(typeof v!=="number"&&typeof v!=="string"||typeof v==="string"&&v.length>100000||typeof v==="number"&&!Number.isFinite(v))throw Error(f.label+" : valeur invalide.");return [f.name,v];}));
      if(Buffer.byteLength(json(inputs))>500000)throw Error("Entrées trop volumineuses.");
      let calculationInputs=inputs;
      if(slug==="geo-report"){
        const selection=String(inputs.selection||"").trim(),all=selection.toUpperCase()==="ALL";
        const ids=all?db.prepare("SELECT id FROM analyses WHERE project_id=? AND module_code<>'M50' ORDER BY created_at DESC,id DESC LIMIT 20").all(projectId).map(a=>a.id):selection.split(";").map(s=>uuid(s.trim()));
        if(ids.length<1||ids.length>20||new Set(ids).size!==ids.length)throw Error("Sélection : 1 à 20 calculs distincts.");
        const analyses=ids.map(id=>getAnalysis(id,projectId));
        if(analyses.some(a=>a.module_code==="M50"))throw Error("Une note ne peut inclure une autre note.");
        calculationInputs={...inputs,analyses};
      }
      return {mod,inputs,calculationInputs};
    },
    save(projectId,mod,inputs,outputs){
      getProject(projectId);
      const id=randomUUID(),created=new Date().toISOString(),title=mod.code+" "+mod.title,refs=json(mod.standards),ins=json(inputs),outs=json(outputs);
      if(Buffer.byteLength(outs)>20000000)throw Error("Résultat trop volumineux.");
      const row=[id,projectId,mod.code,mod.slug,title,VERSION,"draft",created,refs,ins,outs];
      db.prepare("INSERT INTO analyses VALUES(?,?,?,?,?,?,?,?,?,?,?,?)").run(...row,hash(json(row)));
      return getAnalysis(id,projectId);
    },
    noteHtml(id){const a=getAnalysis(id);if(a.module_code!=="M50")throw Error("Créer d'abord une note M50.");return renderGeoNote(getProject(a.project_id),a.outputs,a.id,a.created_at);},
    backup(target){db.prepare("VACUUM INTO ?").run(target);},
  };
}
module.exports={openStore,VERSION,MODULES};
