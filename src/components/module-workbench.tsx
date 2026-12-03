"use client";
import { FormEvent, useEffect, useState } from "react";
import type { ModuleDefinition } from "@/lib/modules";
import AdvancedResultView from "@/components/advanced-result-view";

type Project={id:string;code:string;title:string};
type GeoBorehole={name:string;pressio:Array<{depth:number;em?:number|null;pl?:number|null;p0?:number|null}>};
type GeoUnit={key:string;family:string;test_count:number;borehole_count:number;Em_MPa:{median:number|null};pl_star_MPa:{median:number|null};relative_level:string;engineering_review_candidate:boolean;caution:string};
type GeoData={boreholes:GeoBorehole[];synthesis?:{units:GeoUnit[];methodology:string}};

function median(values:number[]){
  if(!values.length)return 0;
  const a=[...values].sort((x,y)=>x-y),m=Math.floor(a.length/2);
  return a.length%2?a[m]:(a[m-1]+a[m])/2;
}

export default function ModuleWorkbench({module,projects,initialProjectId=""}:{module:ModuleDefinition;projects:Project[];initialProjectId?:string}){
  const [result,setResult]=useState<unknown>(null);
  const [error,setError]=useState("");
  const [busy,setBusy]=useState(false);
  const [selectedProject,setSelectedProject]=useState(initialProjectId);
  const [geo,setGeo]=useState<GeoData|null>(null);
  const [selectedUnit,setSelectedUnit]=useState("");
  const [selectedBorehole,setSelectedBorehole]=useState("");
  const [autoDefaults,setAutoDefaults]=useState<Record<string,string|number>>({});
  const [revision,setRevision]=useState(0);
  const [autoContext,setAutoContext]=useState("");

  useEffect(()=>{ if(initialProjectId) void projectChanged(initialProjectId); },[initialProjectId]);

  async function projectChanged(id:string){
    setSelectedProject(id);
    if(module.slug!=="fonda"||!id){setGeo(null);setSelectedBorehole("");setSelectedUnit("");setAutoContext("");return;}
    const res=await fetch(`/api/projects/${id}/geodata`,{cache:"no-store"});
    const data=await res.json().catch(()=>({}));
    if(!res.ok){setAutoContext(data.error||"Données terrain indisponibles.");return;}
    setGeo(data);
    setSelectedUnit("");
    const first=data.boreholes?.[0];
    if(first) applyBorehole(first.name,data);
    else setAutoContext("Aucun sondage centralisé dans cette affaire.");
  }

  function applyUnit(key:string){
    setSelectedUnit(key);
    const u=geo?.synthesis?.units?.find(x=>x.key===key);
    if(!u)return;
    const em=u.Em_MPa?.median;
    if(em!==null&&em!==undefined){setAutoDefaults(d=>({...d,Em:Number(em.toFixed(2))}));setRevision(x=>x+1);}
    setAutoContext(`Unité ${u.family} : ${u.test_count} essai(s) sur ${u.borehole_count} sondage(s), Em médian ${em??"—"} MPa, pl* médian ${u.pl_star_MPa?.median??"—"} MPa, niveau relatif ${u.relative_level}. ${u.caution}`);
  }

  function applyBorehole(name:string,data:any=geo){
    setSelectedBorehole(name);
    const b=(data?.boreholes||[]).find((x:any)=>x.name===name);
    if(!b)return;
    const tests=(b.pressio||[]).filter((p:any)=>Number(p.em)>0&&Number(p.pl)>0);
    const ems=tests.map((p:any)=>Number(p.em));
    const plStars=tests.map((p:any)=>Math.max(Number(p.pl)-Number(p.p0||0),0)).filter((x:number)=>x>0);
    if(ems.length){
      const em=median(ems);
      setAutoDefaults(d=>({...d,Em:Number(em.toFixed(2))}));
      setRevision(x=>x+1);
      const pl=plStars.length?median(plStars):0;
      setAutoContext(`Sondage ${name} : Em médian mesuré ${em.toFixed(2)} MPa${pl? ` · pl* médian ${pl.toFixed(2)} MPa`:""}. Seul Em est prérempli car γ, φ' et c' ne sont pas déductibles automatiquement de ces essais.`);
    }else setAutoContext(`Sondage ${name} : aucun essai pressiométrique exploitable pour préremplir Em.`);
  }

  async function submit(e:FormEvent<HTMLFormElement>){
    e.preventDefault();setBusy(true);setError("");setResult(null);
    const fd=new FormData(e.currentTarget);
    const inputs:Object=Object.fromEntries(fd.entries());
    const projectId=String(fd.get("projectId")||"")||null;
    try { const res=await fetch(`/api/calc/${module.slug}`,{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({inputs,projectId})});
    const data=await res.json().catch(()=>({}));
    setBusy(false);
    if(!res.ok){setError(data.error||"Calcul impossible");return;}
    setResult(data); } catch { setError("Connexion au moteur impossible."); } finally { setBusy(false); }
  }

  return <div className="split">
    <form className="card form" onSubmit={submit}>
      <div className="field"><label>Affaire liée</label><select name="projectId" required={module.slug==="geo-report"} value={selectedProject} onChange={e=>projectChanged(e.target.value)}><option value="">Calcul non rattaché</option>{projects.map(p=><option key={p.id} value={p.id}>{p.code} — {p.title}</option>)}</select></div>
      {module.slug==="fonda"&&geo&&<><div className="field"><label>Sondage source</label><select value={selectedBorehole} onChange={e=>applyBorehole(e.target.value)}><option value="">Choisir…</option>{geo.boreholes.map(b=><option key={b.name} value={b.name}>{b.name}</option>)}</select></div>{geo.synthesis?.units?.length?<div className="field"><label>Unité géotechnique source</label><select value={selectedUnit} onChange={e=>applyUnit(e.target.value)}><option value="">Choisir une unité…</option>{geo.synthesis.units.map(u=><option key={u.key} value={u.key}>{u.family} — Em méd. {u.Em_MPa?.median??"—"} MPa · pl* méd. {u.pl_star_MPa?.median??"—"} MPa</option>)}</select></div>:null}</>}
      {autoContext&&<div className="notice">{autoContext}</div>}
      {Number(module.code.slice(1))>=10&&<div className="notice">Les valeurs préremplies sont uniquement des exemples. Remplacez-les par les données justifiées du projet avant tout usage technique.</div>}
      {module.fields.map(f=><div className="field" key={f.name}><label>{f.label}{f.unit&&<span className="unit"> · {f.unit}</span>}</label>{f.type==="textarea"?<textarea name={f.name} defaultValue={f.defaultValue} placeholder={f.placeholder} required/>:<input key={f.name+"-"+revision} name={f.name} type={f.type} defaultValue={autoDefaults[f.name]??f.defaultValue} placeholder={f.placeholder} step={f.type==="number"?"any":undefined} required/>}</div>)}
      <div className="notice">{module.caution}</div>
      {error&&<div className="danger-text">{error}</div>}
      <button className="button" disabled={busy}>{busy?"Calcul en cours…":"Calculer et tracer"}</button>
    </form>
    <section className="card"><h3>Résultat</h3><p className="muted">Les résultats sont enregistrés en statut brouillon lorsqu'une affaire est sélectionnée.</p>{result?<><AdvancedResultView slug={module.slug} result={result}/>{module.slug==="geo-report"&&typeof (result as any)?.analysisId==="string"&&<p><a className="button secondary" href={"/api/analyses/"+encodeURIComponent((result as any).analysisId)+"/note"} target="_blank" rel="noopener noreferrer">Ouvrir la note imprimable</a></p>}<details className="result"><summary>Détail des données et résultats du moteur</summary><pre>{JSON.stringify(result,null,2)}</pre></details></>:<div className="notice">Saisissez les hypothèses puis lancez le calcul. Aucune IA générative n'intervient dans les formules.</div>}</section>
  </div>;
}
