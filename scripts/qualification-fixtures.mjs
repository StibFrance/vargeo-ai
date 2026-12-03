// Fixtures synthétiques pour la recette ; aucune donnée de client ni hypothèse réelle.
import { readFile } from "node:fs/promises";
import vm from "node:vm";
import ts from "typescript";
export async function loadTs(path){
  const source=await readFile(new URL("../"+path,import.meta.url),"utf8");
  const js=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
  const mod={exports:{}};vm.runInNewContext(js,{module:mod,exports:mod.exports,console},{filename:path});return mod.exports;
}
export const {MODULES}=await loadTs("src/lib/modules.ts");
export const {calculateModule}=await loadTs("src/lib/calculations.ts");
const explicit={
  "fem-drucker-prager":{width:4,nx:4,layers:"S;2;10;0;0;10;1;0;1;2",loadStart:0,loadEnd:4,pressure:100,steps:4},
  "fem-excavation":{width:8,nx:8,layers:"S;4;30;0.25;30;100;5;20;0.6;4",excavStart:2,excavEnd:6,phases:"A;1;0\nB;2;0",substeps:3},
  strat:{horizons:"Argile;2;19;22;15;8;0.9\nMarne;3;21;28;25;20;1.8"},
  pressio:{pressio:"1;8;1.2;0.1\n2;10;1.5;0.1"},
  sensor:{series:"2026-09-01;0\n2026-09-08;0.5\n2026-09-15;1"},
  enviro:{risks:"Rejet boues;3;4;50\nPoussière;2;2;60"},
  "fem-plane-strain":{nx:10,layers:"Limon;4;15;0.3;4\nMarne;6;45;0.28;6"},
  "fem-seepage":{nx:10,layers:"Sable;4;0.0001;0.00005;4\nMarne;6;0.000001;0.000001;6"},
  "fem-load-phases":{nx:10,layers:"Limon;4;15;0.3;4\nMarne;6;45;0.28;6"}
};
export function fixture(mod){
  const inputs=Object.fromEntries(mod.fields.filter(f=>f.defaultValue!==undefined).map(f=>[f.name,f.defaultValue]));
  return {...inputs,...explicit[mod.slug]};
}
export function localFixture(mod){
  if(mod.slug==="geo-report")return {...fixture(mod),analyses:[{id:"synthetic-A",module_code:"M35",title:"Contrôle",calculation_version:"2.4.0-pre",status:"draft",created_at:"2026-12-03T00:00:00Z",standard_refs:["NF P 94-261"],inputs:{q:100},outputs:{result:1}}]};
  return fixture(mod);
}
export function assertFinite(value,path="result"){
  if(typeof value==="number"&&!Number.isFinite(value))throw new Error(path+" non fini");
  if(value&&typeof value==="object")for(const [k,v] of Object.entries(value))assertFinite(v,path+"."+k);
}
