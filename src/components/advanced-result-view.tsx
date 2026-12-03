"use client";
import type {ReactNode} from "react";
type P={x:number;y:number};
type Series={label:string;color:string;points:P[]};
const f=(v:number)=>v.toLocaleString("fr-FR",{maximumFractionDigits:3});
function points(rows:unknown,x:string,y:string):P[]{
  return Array.isArray(rows)?rows.flatMap(row=>row&&Number.isFinite(row[x])&&Number.isFinite(row[y])?[{x:row[x],y:row[y]}]:[]):[];
}
function Plot({series,xLabel,yLabel,reverseY=false,equalScale=false,children}:{series:Series[];xLabel:string;yLabel:string;reverseY?:boolean;equalScale?:boolean;children?:ReactNode}){
  const all=series.flatMap(s=>s.points);if(!all.length)return null;
  let xmin=Math.min(...all.map(p=>p.x)),xmax=Math.max(...all.map(p=>p.x)),ymin=Math.min(...all.map(p=>p.y)),ymax=Math.max(...all.map(p=>p.y));
  if(xmin===xmax){xmin-=1;xmax+=1;}if(ymin===ymax){ymin-=1;ymax+=1;}
  const W=580,H=330,l=64,t=18,w=W-l-20,h=H-t-64;
  if(equalScale){const s=Math.min(w/(xmax-xmin),h/(ymax-ymin)),mx=(xmax+xmin)/2,my=(ymax+ymin)/2;xmin=mx-w/(2*s);xmax=mx+w/(2*s);ymin=my-h/(2*s);ymax=my+h/(2*s);}
  const X=(x:number)=>l+(x-xmin)/(xmax-xmin)*w,Y=(y:number)=>t+(reverseY?(y-ymin)/(ymax-ymin):(ymax-y)/(ymax-ymin))*h;
  return <div style={{margin:"12px 0"}}><svg viewBox="0 0 580 330" width="100%" role="img" aria-label={yLabel+" en fonction de "+xLabel} style={{background:"#fff",border:"1px solid #dce5ef",borderRadius:8}}>
    {[0,1,2,3,4].map(i=>{const x=xmin+(xmax-xmin)*i/4,y=ymin+(ymax-ymin)*i/4;return <g key={i}><line x1={X(x)} x2={X(x)} y1={t} y2={t+h} stroke="#e2e8f0"/><line x1={l} x2={l+w} y1={Y(y)} y2={Y(y)} stroke="#e2e8f0"/><text x={X(x)} y={t+h+17} fontSize={10} textAnchor="middle" fill="#334155">{f(x)}</text><text x={l-6} y={Y(y)+3} fontSize={10} textAnchor="end" fill="#334155">{f(y)}</text></g>;})}
    <rect x={l} y={t} width={w} height={h} fill="none" stroke="#64748b"/>
    {series.map(s=><polyline key={s.label} points={s.points.map(p=>X(p.x)+","+Y(p.y)).join(" ")} fill="none" stroke={s.color} strokeWidth={2.2} strokeLinejoin="round"/>)}
    <text x={l+w/2} y={H-12} textAnchor="middle" fontSize={12} fill="#334155">{xLabel}</text><text x={14} y={t+h/2} transform={"rotate(-90 14 "+(t+h/2)+")"} textAnchor="middle" fontSize={11} fill="#334155">{yLabel}</text>
  </svg><div className="toolbar">{series.map(s=><span className="badge" key={s.label}><span style={{color:s.color}}>● </span>{s.label}</span>)}</div>{children}</div>;
}
function Metric({label,value,unit}:{label:string;value:unknown;unit?:string}){
  return <div className="card" style={{padding:12}}><div className="muted">{label}</div><strong style={{fontSize:20}}>{typeof value==="number"&&Number.isFinite(value)?f(value):"—"} {unit}</strong></div>;
}
export default function AdvancedResultView({slug,result}:{slug:string;result:unknown}){
  const envelope=result as {outputs?:Record<string,any>};const o=envelope?.outputs;if(!o)return null;
  const metric=(label:string,key:string,unit?:string)=><Metric key={key} label={label} value={o[key]} unit={unit}/>;
  if(slug==="slope-search"){
    const terrain=points(o.terrain,"x","y"),arc=points(o.critical_surface?.arc,"x","y");
    const water=Number.isFinite(o.water_elevation_m)&&arc.length&&o.water_elevation_m>=Math.min(...arc.map(p=>p.y))?[{label:"Nappe",color:"#0284c7",points:[{x:terrain[0].x,y:o.water_elevation_m},{x:terrain[terrain.length-1].x,y:o.water_elevation_m}]}]:[];
    return <><div className="grid grid-3">{metric("Bishop — minimum testé","minimum_tested_bishop")}{metric("Fellenius — même surface","fellenius_same_surface")}{metric("Surfaces convergées","converged_surface_count")}</div><Plot series={[{label:"Terrain",color:"#334155",points:terrain},{label:"Surface retenue",color:"#dc2626",points:arc},...water]} xLabel="Abscisse (m)" yLabel="Altitude (m)" equalScale/><p className="muted">Minimum du maillage testé, non minimum global garanti.</p></>;
  }
  if(slug==="gabion-wall"){
    const geometry=Array.isArray(o.geometry)?o.geometry:[],series=geometry.map((s:any,i:number)=>({label:"Lit "+(i+1),color:"#475569",points:[{x:s.x_m,y:s.y_m},{x:s.x_m+s.width_m,y:s.y_m},{x:s.x_m+s.width_m,y:s.y_m+s.height_m},{x:s.x_m,y:s.y_m+s.height_m},{x:s.x_m,y:s.y_m}]}));
    return <><div className="grid grid-3">{metric("Glissement — ratio global","sliding_ratio")}{metric("Renversement — ratio global","overturning_moment_ratio")}{metric("Contact maximal","q_max_kPa","kPa")}</div><Plot series={series} xLabel="Distance au pied (m)" yLabel="Hauteur (m)" equalScale/><Plot series={[{label:"Poussée totale",color:"#dc2626",points:points(o.pressure_diagram,"active_total_kPa","depth_m")}]} xLabel="Pression (kPa)" yLabel="Profondeur (m)" reverseY/><p className="muted">Contact intégral : {o.full_contact?"oui":"non"}. Contrôle interne et stabilité globale à réaliser.</p></>;
  }
  if(slug==="elastic-screen")return <><div className="grid grid-3">{metric("Déplacement nodal maximal","maximum_nodal_displacement_mm","mm")}{metric("Moment nodal maximal","maximum_nodal_moment_kNm","kN·m")}{metric("Effort tranchant nodal maximal","maximum_nodal_shear_kN","kN")}</div><Plot series={[{label:"Déplacement",color:"#2563eb",points:points(o.displacements,"displacement_mm","depth_m")}]} xLabel="Déplacement (mm)" yLabel="Profondeur (m)" reverseY/><Plot series={[{label:"Moment",color:"#dc2626",points:points(o.moment_diagram,"moment_kNm","depth_m")}]} xLabel="Moment (kN·m)" yLabel="Profondeur (m)" reverseY/><Plot series={[{label:"Effort tranchant",color:"#0f766e",points:points(o.moment_diagram,"shear_kN","depth_m")}]} xLabel="Effort (kN)" yLabel="Profondeur (m)" reverseY/><p className="muted">Pied encastré imposé ; valeurs nodales, non dimensionnement de fiche.</p></>;
  if(slug==="earth-pressure")return <Plot series={[{label:"Active",color:"#dc2626",points:points(o.diagram,"active_total_kPa","depth_m")},{label:"Au repos",color:"#64748b",points:points(o.diagram,"at_rest_total_kPa","depth_m")},{label:"Passive théorique",color:"#0f766e",points:points(o.diagram,"passive_total_kPa","depth_m")}]} xLabel="Pression (kPa)" yLabel="Profondeur (m)" reverseY/>;
  if(slug==="settlement-trough")return <Plot series={[{label:"Tassement",color:"#2563eb",points:points(o.profile,"offset_m","settlement_mm")}]} xLabel="Distance transversale (m)" yLabel="Tassement (mm)" reverseY/>;
  return null;
}
