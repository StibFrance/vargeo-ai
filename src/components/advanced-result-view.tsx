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
  if(slug==="elastic-screen"||slug==="supported-screen")return <><div className="grid grid-3">{metric("Déplacement nodal maximal","maximum_nodal_displacement_mm","mm")}{metric("Moment nodal maximal","maximum_nodal_moment_kNm","kN·m")}{metric("Effort tranchant nodal maximal","maximum_nodal_shear_kN","kN")}</div><Plot series={[{label:"Déplacement",color:"#2563eb",points:points(o.displacements,"displacement_mm","depth_m")}]} xLabel="Déplacement (mm)" yLabel="Profondeur (m)" reverseY/><Plot series={[{label:"Moment",color:"#dc2626",points:points(o.moment_diagram,"moment_kNm","depth_m")}]} xLabel="Moment (kN·m)" yLabel="Profondeur (m)" reverseY/><Plot series={[{label:"Effort tranchant",color:"#0f766e",points:points(o.moment_diagram,"shear_kN","depth_m")}]} xLabel="Effort (kN)" yLabel="Profondeur (m)" reverseY/>{slug==="supported-screen"&&Array.isArray(o.support_reactions)&&<div><h4>Réactions des appuis équivalents</h4>{o.support_reactions.map((s:any)=><p key={s.name}>{s.name} · z={f(s.depth_m)} m · R={f(s.reaction_kN)} kN</p>)}</div>}<p className="muted">Pied encastré imposé ; valeurs nodales, non dimensionnement de fiche.</p></>;
  if(slug==="micropile-pro")return <><div className="grid grid-3">{metric("Résistance géotechnique compression","compression_geotechnical_Rd_kN","kN")}{metric("Résistance géotechnique traction","tension_geotechnical_Rd_kN","kN")}{metric("Charge critique Euler idéale","euler_ideal_critical_load_kN","kN")}</div><p className="muted">Flambement de calcul non vérifié. Résistances de calcul à justifier.</p></>;
  if(slug==="pile-group"){
    const rows=Array.isArray(o.piles)?o.piles:[];if(!rows.length)return null;
    const maxX=Math.max(1,...rows.map((p:any)=>Math.abs(p.x_m))),maxY=Math.max(1,...rows.map((p:any)=>Math.abs(p.y_m))),scale=Math.min(190/maxX,105/maxY);
    return <><div className="grid grid-3">{metric("Compression maximale","maximum_compression_kN","kN")}{metric("Traction maximale","maximum_tension_kN","kN")}{metric("Pieux avec résistance insuffisante","insufficient_pile_count")}</div><svg viewBox="0 0 480 290" width="100%" role="img" aria-label="Plan de répartition des efforts axiaux" style={{background:"#fff",border:"1px solid #dce5ef",borderRadius:8}}><line x1="25" x2="455" y1="145" y2="145" stroke="#94a3b8"/><line x1="240" x2="240" y1="15" y2="270" stroke="#94a3b8"/><text x="452" y="139" fill="#334155" fontSize="11">x</text><text x="245" y="20" fill="#334155" fontSize="11">y</text>{rows.map((p:any)=><g key={p.name}><circle cx={240+p.x_m*scale} cy={145-p.y_m*scale} r="9" fill={p.resistance_screen_insufficient?"#dc2626":p.axial_force_kN<0?"#a855f7":"#2563eb"}/><text x={240+p.x_m*scale} y={145-p.y_m*scale-13} textAnchor="middle" fill="#334155" fontSize="10">{p.name} · {f(p.axial_force_kN)} kN</text></g>)}</svg><p className="muted">Compression positive, traction négative. Rouge : résistance renseignée insuffisante.</p></>;
  }
  if(slug==="soil-nail")return <><div className="grid grid-3">{metric("Scellement Rd","bond_Rd_kN","kN")}{metric("Résistance gouvernante","governing_Rd_kN","kN")}{metric("Taux de mobilisation","utilization")}</div><p className="muted">Stabilité globale non vérifiée.</p></>;
  if(slug==="rigid-raft"){
    const cells=Array.isArray(o.cells)?o.cells:[],nx=Number(o.nx),ny=Number(o.ny);if(!cells.length||nx<1||ny<1)return null;
    const B=Number(o.width_m),L=Number(o.length_m),scale=Math.min(440/B,230/L),w=B*scale,h=L*scale,l=(500-w)/2,t=16,maximum=Math.max(1,Number(o.maximum_cell_pressure_kPa));
    return <><div className="grid grid-3">{metric("Pression maximale cellules","maximum_cell_pressure_kPa","kPa")}{metric("Pression maximale aux coins","maximum_corner_pressure_kPa","kPa")}{metric("Fraction de cellules en contact","contact_fraction_cells")}</div><svg viewBox="0 0 500 285" width="100%" role="img" aria-label="Carte de pression du radier rigide" style={{background:"#fff",border:"1px solid #dce5ef",borderRadius:8}}>{cells.map((p:any)=>{const v=Math.max(0,Math.min(1,p.pressure_kPa/maximum));return <rect key={p.ix+"-"+p.iy} x={l+p.ix*w/nx} y={t+(ny-1-p.iy)*h/ny} width={w/nx+.1} height={h/ny+.1} fill={p.in_contact?"hsl("+(220-220*v)+",72%,52%)":"#e2e8f0"}><title>{f(p.pressure_kPa)} kPa</title></rect>;})}<rect x={l} y={t} width={w} height={h} fill="none" stroke="#334155"/><text x="250" y={t+h+18} fontSize="11" fill="#334155" textAnchor="middle">{f(B)} m × {f(L)} m</text><text x="250" y="276" fontSize="10" fill="#334155" textAnchor="middle">Gris : hors contact · bleu à rouge : 0 à {f(maximum)} kPa</text></svg><p className="muted">Carte discrète de contact ; radier supposé infiniment rigide.</p></>;
  }
  if(slug==="cpt-pro")return <><div className="grid grid-3">{metric("Mesures","measurement_count")}{metric("Mesures CPTu","cptu_count")}{metric("Mesures signalées","flagged_count")}</div><Plot series={[{label:"qc",color:"#64748b",points:points(o.records,"qc_MPa","depth_m")},{label:"qt (ou approximation qc)",color:"#2563eb",points:points(o.records,"qt_MPa","depth_m")}]} xLabel="Résistance de pointe (MPa)" yLabel="Profondeur (m)" reverseY/><Plot series={[{label:"fs",color:"#0f766e",points:points(o.records,"fs_kPa","depth_m")}]} xLabel="Frottement latéral (kPa)" yLabel="Profondeur (m)" reverseY/><Plot series={[{label:"Ic (normalisation linéaire)",color:"#a855f7",points:points(o.records,"Ic_linear_normalization","depth_m")}]} xLabel="Indice Ic (n=1)" yLabel="Profondeur (m)" reverseY/><p className="muted">Les indices non disponibles restent absents. Aucune classification lithologique automatique.</p></>;
  if(slug==="earth-pressure")return <Plot series={[{label:"Active",color:"#dc2626",points:points(o.diagram,"active_total_kPa","depth_m")},{label:"Au repos",color:"#64748b",points:points(o.diagram,"at_rest_total_kPa","depth_m")},{label:"Passive théorique",color:"#0f766e",points:points(o.diagram,"passive_total_kPa","depth_m")}]} xLabel="Pression (kPa)" yLabel="Profondeur (m)" reverseY/>;
  if(slug==="settlement-trough")return <Plot series={[{label:"Tassement",color:"#2563eb",points:points(o.profile,"offset_m","settlement_mm")}]} xLabel="Distance transversale (m)" yLabel="Tassement (mm)" reverseY/>;
  return null;
}
