import {test} from "node:test";
import assert from "node:assert/strict";
import "fake-indexeddb/auto";
import {createRequire} from "node:module";
import {build} from "esbuild";
const require=createRequire(import.meta.url),{openStore,MODULES}=require("../src/generated/store.cjs");
const compiled=await build({entryPoints:["../src/lib/calculations.ts"],bundle:true,write:false,platform:"node",format:"cjs"});
const {calculateModule}=requireFromText(compiled.outputFiles[0].text);
function requireFromText(text){const mod={exports:{}};new Function("module","exports",text)(mod,mod.exports);return mod.exports;}
test("53 moteurs, stockage IndexedDB, M50, intégrité, isolation et sauvegarde",async()=>{
 const name="vargeo-test-"+crypto.randomUUID(),s=await openStore(name);
 try{
 const a=await s.createProject("A","Test"),b=await s.createProject("B","Second");assert.equal(MODULES.length,53);await assert.rejects(s.createProject("A","Doublon"));
 const examples={strat:{horizons:"Argile;2;19;22;15;8;0.9\nMarne;3;21;28;25;20;1.8"},pressio:{pressio:"1;8;1.2;0.1\n2;10;1.5;0.1"},sensor:{series:"2026-09-01;0\n2026-09-08;0.5\n2026-09-15;1"},enviro:{risks:"Rejet boues;3;4;50\nPoussière;2;2;60"}};
 const saved=[];
 for(const m of MODULES.filter(m=>m.code!=="M50")){
  const inputs={...Object.fromEntries(m.fields.map(f=>[f.name,String(f.defaultValue??"")])),...examples[m.slug]},p=await s.prepare(m.slug,inputs,a.id),r=await s.save(a.id,m,p.inputs,calculateModule(m.slug,p.calculationInputs));
  assert.equal(r.module_code,m.code);assert.equal(r.status,"draft");assert.equal((await s.analysis(r.id)).sha256,r.sha256);saved.push(r);
 }
 const m=MODULES.find(m=>m.code==="M50"),p=await s.prepare(m.slug,{title:"<script>test</script>",selection:saved[0].id},a.id),r=await s.save(a.id,m,p.inputs,calculateModule(m.slug,p.calculationInputs));
 assert.equal((await s.history(a.id)).length,53);assert.equal(r.outputs.analysis_count,1);assert.ok((await s.noteHtml(r.id)).includes("&lt;script&gt;"));await assert.rejects(s.prepare(m.slug,{title:"Autre",selection:saved[0].id},b.id),/introuvable/);
 const copy=JSON.parse(await s.backup());assert.equal(copy.analyses.length,53);assert.equal(copy.projects.length,2);
 s.close();const re=await openStore(name);try{assert.equal((await re.history(a.id)).length,53);}finally{re.close();}
 }finally{s.close();}
});
