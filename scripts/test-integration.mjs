// Tests réels HTTP + PostgreSQL sur serveur et base jetables, jamais en production.
import assert from "node:assert/strict";
import {spawn,execFileSync} from "node:child_process";
import {randomBytes,scryptSync} from "node:crypto";
import {readFile,readdir} from "node:fs/promises";
import pg from "pg";
import {MODULES,fixture,assertFinite} from "./qualification-fixtures.mjs";
const conn=process.env.DATABASE_URL;if(process.env.VARGEO_TEST_ISOLATED!=="1"||!conn)throw new Error("Base de recette isolée obligatoire.");
const url=new URL(conn);if(!["127.0.0.1","localhost"].includes(url.hostname)||url.pathname!=="/vargeo_ci")throw new Error("Refus de toute base autre que PostgreSQL local vargeo_ci.");
if(process.env.DATABASE_URL_UNPOOLED&&process.env.DATABASE_URL_UNPOOLED!==conn)throw new Error("Connexion de migration non isolée.");
const {Client}=pg;
const migrate=async(connection)=>{
  execFileSync(process.execPath,["scripts/migrate.mjs"],{stdio:"inherit",env:{...process.env,DATABASE_URL:connection,DATABASE_URL_UNPOOLED:connection}});
};
const client=new Client({connectionString:conn,ssl:false});await client.connect();
let server;
try{
  const fresh=await client.query("SELECT to_regclass('public.analyses') AS t");assert.equal(fresh.rows[0].t,null,"Base non vide : refus");
  // Upgrade path: preserve an M9 record while migrating from initial schema.
  const upgradeUrl=new URL(conn);upgradeUrl.pathname="/vargeo_upgrade";
  await client.query("CREATE DATABASE vargeo_upgrade");
  const upgrade=new Client({connectionString:upgradeUrl.toString(),ssl:false});await upgrade.connect();
  try{
    await upgrade.query(await readFile(new URL("../db/001_init.sql",import.meta.url),"utf8"));
    await upgrade.query("CREATE TABLE schema_migrations(filename text PRIMARY KEY, applied_at timestamptz NOT NULL DEFAULT now())");
    await upgrade.query("INSERT INTO schema_migrations(filename) VALUES('001_init.sql')");
    const legacy=(await upgrade.query("INSERT INTO analyses(module_code,title,inputs,outputs) VALUES('M9','LEGACY','{}','{\"sentinel\":123}') RETURNING id")).rows[0].id;
    await migrate(upgradeUrl.toString());await migrate(upgradeUrl.toString());
    const preserved=(await upgrade.query("SELECT outputs FROM analyses WHERE id=$1",[legacy])).rows[0];assert.equal(preserved.outputs.sentinel,123);
    await upgrade.query("INSERT INTO analyses(module_code,title,inputs,outputs) VALUES('M52','TEST-52','{}','{}')");
    await upgrade.query("INSERT INTO analyses(module_code,title,inputs,outputs) VALUES('M53','TEST','{}','{}')");
    await assert.rejects(upgrade.query("INSERT INTO analyses(module_code,title,inputs,outputs) VALUES('M54','TEST','{}','{}')"),/check constraint/i);
  }finally{await upgrade.end();}
  console.log("Upgrade M9→M53 et conservation des analyses : OK");
  await migrate(conn);await migrate(conn);
  const migrationCount=(await readdir(new URL("../db/",import.meta.url))).filter(x=>/^\d+.*\.sql$/.test(x)).length;
  assert.equal(Number((await client.query("SELECT count(*) n FROM schema_migrations")).rows[0].n),migrationCount);
  console.log("Migrations à neuf + idempotence : "+migrationCount+" fichiers OK");
  const orgA=(await client.query("INSERT INTO organizations(name,slug) VALUES('Test A','test-a') RETURNING id")).rows[0].id;
  const orgB=(await client.query("INSERT INTO organizations(name,slug) VALUES('Test B','test-b') RETURNING id")).rows[0].id;
  const password=randomBytes(16).toString("hex");
  async function createUser(org,role,email){const salt=randomBytes(16),hash="scrypt$"+salt.toString("hex")+"$"+scryptSync(password,salt,64).toString("hex");return (await client.query("INSERT INTO users(organization_id,email,name,password_hash,role,is_active) VALUES($1,$2,$3,$4,$5,true) RETURNING id",[org,email,email,hash,role])).rows[0].id;}
  const engId=await createUser(orgA,"engineer","engineer@example.invalid");const techId=await createUser(orgA,"technician","tech@example.invalid");const clientId=await createUser(orgA,"client","client@example.invalid");await createUser(orgB,"engineer","other@example.invalid");
  const port=3030,base="http://127.0.0.1:"+port;
  server=spawn(process.execPath,["node_modules/next/dist/bin/next","start","--hostname","127.0.0.1","--port",String(port)],{stdio:"inherit",env:{...process.env,AUTH_SECRET:randomBytes(48).toString("hex"),AI_GATEWAY_BASE_URL:"",AI_GATEWAY_API_KEY:"",AI_MODEL:""}});
  const sleep=ms=>new Promise(r=>setTimeout(r,ms));
  let ready=false;for(let i=0;i<80;i++){try{const r=await fetch(base+"/api/health",{signal:AbortSignal.timeout(1000)});if(r.ok){ready=true;break;}}catch{}if(server.exitCode!==null)break;await sleep(250);}
  assert.ok(ready,"Serveur/DB non disponibles");
  async function request(path,{method="GET",cookie="",body,expected=200}={}){
    const headers={};if(cookie)headers.cookie=cookie;if(body!==undefined)headers["content-type"]="application/json";
    const r=await fetch(base+path,{method,headers,body:body===undefined?undefined:JSON.stringify(body),redirect:"manual",signal:AbortSignal.timeout(90000)});
    assert.equal(r.status,expected,path+" "+r.status+" : "+(r.status!==expected?await r.clone().text():""));
    return r;
  }
  async function login(email){const r=await request("/api/auth/login",{method:"POST",body:{email,password}});const cookie=r.headers.get("set-cookie");assert.ok(cookie?.includes("HttpOnly")&&cookie.includes("Secure"));return cookie.split(";")[0];}
  const eng=await login("engineer@example.invalid"),tech=await login("tech@example.invalid"),customer=await login("client@example.invalid"),other=await login("other@example.invalid");
  await request("/api/auth/login",{method:"POST",body:{email:"engineer@example.invalid",password:"bad"},expected:401});
  async function createProject(cookie,code){return (await(await request("/api/affaires",{method:"POST",cookie,body:{code,title:"Recette "+code,missionType:"G2 PRO"},expected:201})).json()).id;}
  const project=await createProject(eng,"CI-ALL"),second=await createProject(eng,"CI-DOCX"),foreign=await createProject(other,"CI-FOREIGN");
  await client.query("INSERT INTO project_members(project_id,user_id) VALUES($1,$2)",[project,clientId]);
  const valid=fixture(MODULES[0]),calcPath="/api/calc/"+MODULES[0].slug;
  await request(calcPath,{method:"POST",body:{inputs:valid},expected:401});
  await request(calcPath,{method:"POST",cookie:customer,body:{inputs:valid,projectId:project},expected:403});
  await request(calcPath,{method:"POST",cookie:eng,body:{inputs:valid,projectId:foreign},expected:403});
  await request(calcPath,{method:"POST",cookie:eng,body:{inputs:{},projectId:project},expected:400});
  await request("/api/calc/unknown",{method:"POST",cookie:eng,body:{inputs:{}},expected:404});
  const ids=new Map();
  for(const m of MODULES.filter(m=>m.code!=="M50")){
    const result=await(await request("/api/calc/"+m.slug,{method:"POST",cookie:eng,body:{inputs:fixture(m),projectId:project}})).json();
    assert.equal(result.module,m.code);assert.ok(result.analysisId);assertFinite(result.outputs);ids.set(m.code,result.analysisId);
    const stored=(await client.query("SELECT module_code,calculation_version,status,outputs FROM analyses WHERE id=$1",[result.analysisId])).rows[0];
    assert.equal(stored.module_code,m.code);assert.equal(stored.status,"draft");assert.equal(stored.calculation_version,result.calculationVersion);assert.deepEqual(stored.outputs,result.outputs);
    console.log("HTTP+DB "+m.code+" OK");
  }
  // Foreign calculation, selection isolation, and note constructed exclusively server-side.
  const outside=await(await request(calcPath,{method:"POST",cookie:other,body:{inputs:valid,projectId:foreign}})).json();
  await request("/api/calc/geo-report",{method:"POST",cookie:eng,body:{inputs:{title:"Test",selection:outside.analysisId},projectId:project},expected:403});
  await request("/api/calc/geo-report",{method:"POST",cookie:eng,body:{inputs:{title:"Test",selection:"ALL"}},expected:400});
  const note=await(await request("/api/calc/geo-report",{method:"POST",cookie:eng,body:{projectId:project,inputs:{title:"<script>test</script>",selection:ids.get("M30")+";"+ids.get("M49"),analyses:[{id:"forged"}]}}})).json();
  ids.set("M50",note.analysisId);assert.equal(note.outputs.analysis_count,2);assert.ok(note.outputs.entries.every(e=>[ids.get("M30"),ids.get("M49")].includes(e.id)));
  const noteDb=(await client.query("SELECT status,inputs,outputs FROM analyses WHERE id=$1",[note.analysisId])).rows[0];assert.equal(noteDb.status,"draft");assert.equal(noteDb.inputs.analyses,undefined);assert.deepEqual(noteDb.outputs,note.outputs);
  const htmlResp=await request("/api/analyses/"+note.analysisId+"/note",{cookie:eng});assert.ok(htmlResp.headers.get("content-security-policy")?.includes("default-src 'none'"));const html=await htmlResp.text();assert.ok(html.includes("&lt;script&gt;")&&!html.includes("<script>")&&html.includes("<svg")&&html.includes("non certifiée"));
  await request("/api/analyses/"+note.analysisId+"/note",{cookie:other,expected:404});
  await request("/api/analyses/"+note.analysisId+"/note",{cookie:customer,expected:403});
  await request("/api/analyses/"+note.analysisId+"/note",{expected:401});
  console.log("HTTP+DB M50, sélection serveur, HTML sécurisé et cloisonnement OK");
  assert.equal(ids.size,53);
  const distinct=(await client.query("SELECT count(DISTINCT module_code) n FROM analyses WHERE project_id=$1",[project])).rows[0].n;assert.equal(Number(distinct),53);
  const audit=(await client.query("SELECT count(*) n FROM audit_log WHERE organization_id=$1 AND action='calculate' AND entity_id=ANY($2::text[])",[orgA,[...ids.values()]])).rows[0].n;assert.equal(Number(audit),53);
  // Technician can create a case, but only engineer can validate.
  const techCalc=await(await request(calcPath,{method:"POST",cookie:tech,body:{inputs:valid,projectId:second}})).json();
  await request("/api/analyses/"+techCalc.analysisId+"/validate",{method:"POST",cookie:tech,expected:403});
  await request("/api/analyses/"+techCalc.analysisId+"/validate",{method:"POST",cookie:other,expected:404});
  await request("/api/analyses/"+techCalc.analysisId+"/validate",{method:"POST",cookie:eng});
  const row=(await client.query("SELECT status,validated_by FROM analyses WHERE id=$1",[techCalc.analysisId])).rows[0];assert.equal(row.status,"validated");assert.equal(row.validated_by,engId);
  const rep=await(await request("/api/reports",{method:"POST",cookie:eng,body:{projectId:second,missionType:"Note technique"}})).json();
  const doc=await request("/api/reports/"+rep.id+"/docx",{cookie:eng});const bytes=Buffer.from(await doc.arrayBuffer());assert.equal(bytes.subarray(0,2).toString(),"PK");assert.ok(bytes.length>1000);
  await request("/api/reports/"+rep.id+"/docx",{cookie:other,expected:404});
  const report=(await client.query("SELECT content FROM report_versions WHERE report_id=$1",[rep.id])).rows[0].content;
  const section=report.sections.find(s=>s.key==="calculations");assert.equal(section.content[0].analysis_id,techCalc.analysisId);assert.equal(section.content[0].calculation_version,"2.5.1-pre");
  await request("/api/auth/logout",{method:"POST",cookie:tech,expected:303});
  await request(calcPath,{method:"POST",cookie:tech,body:{inputs:valid},expected:401});
  console.log("Intégration : 53/53 modules, migrations, audit, rôles, cloisonnement, validation, note M50, rapport et DOCX, déconnexion OK");
}finally{
  if(server)server.kill("SIGTERM");
  await client.end();
}
