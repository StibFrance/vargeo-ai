import {test} from "node:test";
import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {mkdtemp,rm} from "node:fs/promises";
import {tmpdir} from "node:os";
import path from "node:path";
const require=createRequire(import.meta.url),{openStore,MODULES}=require("../src/local-store.cjs"),{calculateModule}=require("../src/generated/engine.cjs"),{createCloudBridge,isPortal}=require("../src/cloud.cjs");
test("53 modules exacts, SQLite, historique, note et sauvegarde",async()=>{
 const folder=await mkdtemp(path.join(tmpdir(),"vargeo-local-"));let s;
 try{const file=path.join(folder,"test.sqlite");s=openStore(file);assert.equal(MODULES.length,53);const a=s.createProject("A","Test"),b=s.createProject("B","Second");
 const examples={strat:{horizons:"Argile;2;19;22;15;8;0.9\nMarne;3;21;28;25;20;1.8"},pressio:{pressio:"1;8;1.2;0.1\n2;10;1.5;0.1"},sensor:{series:"2026-09-01;0\n2026-09-08;0.5\n2026-09-15;1"},enviro:{risks:"Rejet boues;3;4;50\nPoussière;2;2;60"}};
 const saved=[];for(const m of MODULES.filter(m=>m.code!=="M50")){const raw={...Object.fromEntries(m.fields.map(f=>[f.name,String(f.defaultValue??"")])),...examples[m.slug]};const p=s.prepare(m.slug,raw,a.id);const r=s.save(a.id,m,p.inputs,calculateModule(m.slug,p.calculationInputs));assert.equal(r.module_code,m.code);assert.equal(r.status,"draft");saved.push(r);}
 const m=MODULES.find(m=>m.code==="M50"),p=s.prepare(m.slug,{title:"<script>test</script>",selection:saved[0].id},a.id),r=s.save(a.id,m,p.inputs,calculateModule(m.slug,p.calculationInputs));assert.equal(s.listAnalyses(a.id).length,53);assert.equal(r.outputs.analysis_count,1);assert.ok(s.noteHtml(r.id).includes("&lt;script&gt;"));assert.throws(()=>s.prepare(m.slug,{title:"Autre",selection:saved[0].id},b.id),/introuvable/);
 const copy=path.join(folder,"backup.sqlite");s.backup(copy);s.close();s=openStore(file);assert.equal(s.listAnalyses(a.id).length,53);const restored=openStore(copy);try{assert.equal(restored.listAnalyses(a.id).length,53);}finally{restored.close();}
 }finally{s?.close();await rm(folder,{recursive:true,force:true});}
});
test("passerelle : hôtes exacts, cookie non exposé, contexte explicite et redirection refusée",async()=>{
 assert.ok(isPortal("https://vargeo.ai/login"));assert.equal(isPortal("https://fake.vercel.app"),false);assert.equal(isPortal("https://vargeo.ai.evil.com"),false);assert.equal(isPortal("http://vargeo.ai"),false);
 const calls=[],cookies={get:async()=>[{value:"test_token_123456789012345",secure:true,httpOnly:true,path:"/"}],remove:async()=>{}};
 const bridge=createCloudBridge({cookies,request:async(url,options)=>{calls.push({url,options});return Response.json(url.endsWith("/status")?{configured:true,model:"gpt-6.2-sol",provider:"openai-responses",limits:{maxQuestionChars:6000}}:{answer:"Réponse simulée",status:"completed",runId:"TEST",sources:[]});}});
 assert.equal((await bridge.status()).model,"gpt-6.2-sol");const result=await bridge.ask("Question explicite");assert.equal(result.answer,"Réponse simulée");assert.equal(calls[1].url,"https://vargeo.ai/api/ai");assert.deepEqual(JSON.parse(calls[1].options.body),{projectId:null,question:"Question explicite"});assert.equal(calls[1].options.redirect,"manual");assert.ok(!JSON.stringify(result).includes("test_token"));
 await assert.rejects(bridge.ask("x".repeat(6001)),/6000/);const unauth=createCloudBridge({cookies:{get:async()=>[]},request:async()=>{throw Error("Ne doit pas appeler le réseau");}});assert.equal((await unauth.status()).connected,false);await assert.rejects(unauth.ask("test"),/Connectez/);
 const redirect=createCloudBridge({cookies,request:async()=>new Response(null,{status:303,headers:{location:"https://evil.invalid"}})});await assert.rejects(redirect.ask("test"),/Session expirée/);
});
