// Contre-vérifications numériques distinctes des tests du moteur.
import assert from "node:assert/strict";
import {MODULES,calculateModule,localFixture,assertFinite,loadTs} from "./qualification-fixtures.mjs";
const {renderGeoNote}=await loadTs("src/lib/geo-note.ts");
const byCode=Object.fromEntries(MODULES.map(m=>[m.code,m]));
assert.equal(MODULES.length,53);assert.equal(new Set(MODULES.map(m=>m.slug)).size,53);
const run=(code,changes={})=>{const m=byCode[code];return calculateModule(m.slug,{...localFixture(m),...changes});};
const near=(x,y,t=.001)=>{assert.equal(typeof x,"number");assert.ok(Math.abs(x-y)<=t,"écart "+x+" / "+y+" > "+t);};
const checks={
 M1:()=>{const r=run("M1");near(r.total_thickness_m,5);near(r.weighted_parameters.Em_MPa,15.2);},
 M2:()=>{const r=run("M2");near(r.pl_star_MPa.mean,1.25);near(r.Em_MPa.median,9);},
 M3:()=>{const r=run("M3",{B:1,L:1,D:1,gamma:18,phi:0,c:20,servicePressure:100,FS:3,Em:10,nu:.2});near(r.gross_ultimate_bearing_kPa,120.8,.1);near(r.simplified_elastic_settlement_mm,9.6,.1);},
 M4:()=>{const r=run("M4",{H:2,gamma:18,gammaSat:20,phi:30,surcharge:0,waterHeight:2,baseWidth:2,wallWeight:100});near(r.horizontal_actions_kN_per_m.total,26.41,.01);},
 M5:()=>{const r=run("M5",{series:"2026-09-01;1\n2026-09-03;2\n2026-09-05;3",warningThreshold:1,alertThreshold:2});near(r.linear_trend_per_day,.5);assert.equal(r.status,"ALERTE");},
 M6:()=>{const r=run("M6",{span:4,tributaryWidth:2,deadLoad:5,liveLoad:2,serviceAxial:200,footingB:2,footingL:2});near(r.simple_support_reaction_kN.service,28);near(r.footing_service_pressure_kPa,50);},
 M7:()=>near(run("M7",{risks:"X;4;5;25"}).highest_residual_score,15),
 M8:()=>near(run("M8",{Q:.001,length:2,area:.5,headLoss:1}).darcy_permeability_m_s,.004,1e-9),
 M9:()=>near(run("M9",{concentration:1000,threshold:1000,soilDensity:2,volume:10}).indicative_contaminant_mass_kg,20),
 M10:()=>{const r=run("M10",{H:4,phi:0,gammaDry:18,gammaSat:20,waterDepth:0,q:5});near(r.active.force_total_kN_m,180);near(r.active.moment_about_base_kNm_m,253.3333,.001);},
 M11:()=>{const r=run("M11",{D:1,tipDiameter:1,qb:400,NEd:100,drag:0,layers:"A;1;100"});near(r.total_design_resistance_kN,628.3185,.001);},
 M12:()=>near(run("M12",{layers:"A;4;20;50;0.000001;2\nB;2;10;25;0.000001;1"}).total_primary_settlement_mm,15),
 M13:()=>{const r=run("M13",{slices:"2;100;30;0;30;0\n2;100;30;0;30;0\n2;100;30;0;30;0"});near(r.factor_of_safety,1,.00002);},
 M14:()=>{const r=run("M14",{wL:40,wP:20,w:25,vbs:1});near(r.plasticity_index_pct,20);near(r.liquidity_index,.25);},
 M15:()=>{const r=run("M15",{W:100,dip:45,phi:45,c:0,area:2,U:0});near(r.factor_of_safety,1);},
 M16:()=>{const r=run("M16",{gammaSat:19.62,dh:1,L:4});near(r.factor_of_safety,4);},
 M17:()=>{const r=run("M17",{B:2,L:2,N:400,ML:100,MB:0});near(r.maximum_contact_kPa,175);near(r.minimum_contact_kPa,25);},
 M18:()=>near(run("M18",{T:40,Rd:100,Le:2,tau:20}).governing_resistance_kN_m,80),
 M19:()=>{const r=run("M19",{area:25,loss:2,i:4,x:4});near(r.volume_loss_m3_per_m,.5);near(r.settlement_at_x_mm/r.max_settlement_mm,Math.exp(-.5),.0001);},
 M20:()=>near(run("M20",{ple:2,kp:.5,factor:2,qnet:100}).indicative_net_resistance_kPa,500),
 M21:()=>{const r=run("M21",{grid:12,sliceCount:30});const s=r.slices,d=s.reduce((a,x)=>a+x.weight_kN_m*Math.sin(x.alpha_deg*Math.PI/180),0),F=r.minimum_tested_bishop,phi=28*Math.PI/180;
 const computed=s.reduce((a,x)=>{const a0=x.alpha_deg*Math.PI/180;return a+(8*x.width_m+(x.weight_kN_m-x.pore_kPa*x.width_m)*Math.tan(phi))/(Math.cos(a0)+Math.sin(a0)*Math.tan(phi)/F);},0)/d;near(F,computed,.00001);assert.ok(r.converged_surface_count>0);},
 M22:()=>{const r=run("M22",{courses:"2;2;20",phi:30,gammaDry:18,gammaSat:20,waterDepth:2,q:0,baseFriction:.5,heelUplift:0,qResistance:200});near(r.q_max_kPa,52);near(r.q_min_kPa,28);},
 M23:()=>{const r=run("M23",{length:3,excavationDepth:3,EI:10000,qHead:20,qToe:20,k:0,kHead:0,elements:12});near(r.head_displacement_mm,20.25,.0001);near(Math.abs(r.toe_reaction_moment_kNm),90);},
 M24:()=>{const r=run("M24",{D:.2,tipDiameter:.2,qb:0,layers:"A;5;100;50"});near(r.compression_geotechnical_Rd_kN,314.15927);near(r.tension_geotechnical_Rd_kN,157.07963);},
 M25:()=>{const r=run("M25",{N:400,My:80,Mx:40,piles:"A;-1;-1;10000;200;100\nB;1;-1;10000;200;100\nC;1;1;10000;200;100\nD;-1;1;10000;200;100"});near(r.maximum_compression_kN,130);near(r.origin_displacement_mm,10);},
 M26:()=>near(run("M26",{T:100,D:.2,bondLength:5,bondStress:40,tendonRd:90,headRd:80,inclination:0,spacing:2}).governing_Rd_kN,80),
 M27:()=>{const p={length:3,excavationDepth:3,EI:10000,qHead:20,qToe:20,k:0,kHead:0,elements:12};const r=run("M27",{...p,supports:"A;0;1000;0"});const ref=20*3**4/(8*10000)/(1+1000*3**3/(3*10000))*1000;near(r.head_displacement_mm,ref,.0001);},
 M28:()=>{const r=run("M28",{B:4,L:5,N:1000,My:0,Mx:0,ks:10000,nx:10,ny:10});near(r.maximum_corner_pressure_kPa,50);near(r.origin_displacement_mm,5);},
 M29:()=>{const r=run("M29",{areaRatio:.8,measurements:"1;1;20;100;40;10"});near(r.records[0].qt_MPa,1.02);near(r.records[0].net_tip_kPa,980);},
 M30:()=>{const r=run("M30",{width:8,nx:8,layers:"A;4;10;0;4",loadStart:0,loadEnd:8,pressure:50});near(r.maximum_surface_settlement_mm,20,.0001);near(r.bottom_vertical_reaction_kN_m,-400,.0001);},
 M31:()=>{const r=run("M31",{width:10,nx:8,surfaceElevation:0,layers:"A;5;0.0001;0.0002;5",leftHeadTop:3,leftHeadBottom:3,rightHeadTop:1,rightHeadBottom:1,drainHead:"NA",drainStart:2,drainEnd:8});near(r.maximum_gradient,.2,.00001);near(r.right_outflow_m3_s_per_m,.0001,1e-9);},
 M32:()=>{const r=run("M32",{contacts:"TN;Marne",boreholes:"A;0;0;10;5\nB;10;0;12;7\nC;10;10;14;9\nD;0;10;12;7",grid:9,power:2});near(r.cells.find(p=>p.ix===4&&p.iy===4).elevations_m[0],12);assert.equal(r.extrapolation_performed,false);},
 M33:()=>{const r=run("M33");assert.equal(r.causal_conclusion_generated,false);assert.equal(r.hypotheses[0].documented_observation_count,0);},
 M34:()=>{const r=run("M34",{variants:"A;A;10;30\nB;B;20;60",items:"A;Pieux;10;ml;100\nB;Autre;1;forfait;0",checks:"A;VERINAGE;A_VERIFIER;À définir"});near(r.variants[0].total_entered_eur_ht,1100);assert.equal(r.variants[1].cost_register_complete,false);},
 M35:()=>{const r=run("M35",{B:.6,qService:120,sigma0:20,Ec:10,Ed:10,alphaC:.5,alphaD:.5,lambdaC:1,lambdaD:1});near(r.total_settlement_mm,1.666667);},
 M36:()=>{const r=run("M36",{W:100,dip:45,phi:45,c:0,length:1,U:0,kh:0,kv:0});near(r.static.factor_of_safety,1);near(r.pseudo_static.factor_of_safety,1);},
 M37:()=>{const r=run("M37",{radius:2,E:100,nu:.25,p0:200,pi:0,rMax:2});near(r.wall_hoop_stress_kPa,400);near(r.radial_closure_at_wall_mm,5);},
 M38:()=>{const r=run("M38",{survey:"0;0;0;1\n10;0;0;-1\n0;10;0;1\n10;10;0;-1",reusePct:100,compactedFactor:1});near(r.cut_in_place_m3,25);near(r.fill_compacted_m3,25);},
 M39:()=>{const r=run("M39",{fines:25,p2:80,ip:10,vbs:1});assert.equal(r.nature_code_candidate,"I1");assert.equal(run("M39",{fines:45,ip:30,vbs:8}).nature_code_candidate,null);},
 M40:()=>{const r=run("M40",{horizon:10,discount:0,criteria:"T;Technique;1",variants:"A;A;1000;100;10;EXAMINABLE\nB;B;2000;100;10;EXAMINABLE",scores:"A;T;80;Note A\nB;T;80;Note B"});near(r.variants[0].discounted_cost_eur_ht,2000);assert.equal(r.variants[1].dominated_by[0],"A");},
 M41:()=>{const r=run("M41",{E:10,phi:0,c:25,sigma3:100,strains:"0\n0.25\n1"});near(r.failure_deviator_kPa,50);near(r.path[2].plastic_axial_strain_pct,.5);},
 M42:()=>{const r=run("M42",{width:8,nx:8,layers:"A;4;10;0;4",phases:"A;0;8;50\nB;0;8;-50"});near(r.phases[0].maximum_surface_settlement_mm,20,.0001);near(r.final_surface_settlement_mm,0,.0001);},
 M43:()=>{const r=run("M43",{layers:"A;2;10;50;0.000001;1",times:"0\n1\n9.8148148\n1000"});near(r.final_primary_settlement_mm,10);near(r.profile[2].settlement_mm,9,.002);},
 M44:()=>{const r=run("M44",{curve:"10;1\n100;0.9\n200;0.8\n2000;0.5",reloadStart:1,reloadEnd:2,virginStart:3,virginEnd:4});near(r.Cc,.3);near(r.Cr,.1);},
 M45:()=>{const r=run("M45",{N:400,My:0,Mx:0,piles:"A;-1;-1;10000;200;100\nB;1;-1;10000;200;100\nC;1;1;10000;200;100\nD;-1;1;10000;200;100",pairs:"A;B;0.01\nB;C;0.01\nC;D;0.01\nD;A;0.01"});near(r.origin_displacement_mm,12);near(r.maximum_compression_kN,100);},
 M46:()=>{const r=run("M46",{N:300,kOld:50000,kNew:50000,stages:"0\n4"});near(r.stages[1].old_reaction_kN,200);near(r.stages[1].new_reaction_kN,100);},
 M47:()=>{const r=run("M47",{Q:.001,startTime:1000,endTime:100000,measurements:"1000;1\n10000;2\n100000;3"});near(r.transmissivity_m2_s,.0001832339,1e-10);near(r.t0_s,100,.001);},
 M48:()=>{const r=run("M48",{length:4,width:1,EI:10000,ks:10000,background:50,loadStart:1,loadEnd:3,pressure:0,elements:12});near(r.maximum_displacement_mm,5,.0001);near(r.maximum_nodal_moment_kNm,0,.0001);},
 M49:()=>{const r=run("M49",{cavityVolume:600,p0:.05,elasticStart:1,elasticEnd:3,curve:"0.1;590;600\n0.2;640;650\n0.3;690;700\n0.8;1190;1200"});near(r.Em_MPa,3.458);near(r.limit_pressure_interpolated_MPa,.8);near(r.net_limit_pressure_MPa,.75);},
 M50:()=>{const r=run("M50",{title:"<script>alert(1)</script>"});assert.equal(r.draft_count,1);assert.equal(r.automatic_approval,false);const html=renderGeoNote({code:"TEST",title:"Test"},r,"ID","2026-12-03");assert.ok(!html.includes("<script>")&&html.includes("&lt;script&gt;")&&html.includes("non certifiée"));},
 M51:()=>{const r=run("M51",{width:4,nx:4,layers:"S;2;20;0;0;100;1;0;1;2",loadStart:0,loadEnd:4,pressure:50,steps:2});near(r.phases.at(-1).maximum_downward_mm,5,.0001);near(r.phases.at(-1).bottom_vertical_reaction_kN_m,-200,.0001);assert.equal(r.plastic_triangle_count,0);},
 M52:()=>{const r=run("M52",{width:8,nx:8,layers:"S;4;30;0.25;30;100;5;20;0.6;4",excavStart:2,excavEnd:6,phases:"A;1;0\nB;2;0",substeps:3});near(r.phases.at(-1).removed_area_m2,8);near(r.phases.at(-1).remaining_weight_kN_m,480);near(r.phases.at(-1).bottom_vertical_reaction_kN_m,-480,.001);assert.ok(r.excavation_elements_deactivated);},
 M53:()=>{const r=run("M53");assert.ok(r.both_admissible);near(r.spencer.factor_of_safety,1.154700538,1e-6);near(r.morgenstern_price.factor_of_safety,1.154700538,1e-6);assert.equal(r.critical_surface_search_performed,false);}
};
let passed=0;
for(let i=1;i<=53;i++){
  const code="M"+i,m=byCode[code];assert.ok(m&&checks[code],code);
  const a=run(code);assertFinite(a);assert.deepEqual(JSON.parse(JSON.stringify(run(code))),JSON.parse(JSON.stringify(a)),code+" non déterministe");
  checks[code]();assert.throws(()=>calculateModule(m.slug,{}),undefined,code+" accepte les entrées vides");
  passed++;console.log(code+" "+m.title+" : contrôle de référence + déterminisme + entrée vide OK");
}
console.log("QUALIFICATION NUMERIQUE INTERNE : "+passed+"/53. Pas de qualification métier externe ni de signature.");

for(const code of ["M51","M52","M53"]){
  const m=byCode[code],inputs=Object.fromEntries(m.fields.map(f=>[f.name,f.defaultValue]));
  const result=calculateModule(m.slug,inputs);assertFinite(result);
  if(code==="M53")assert.ok(result.both_admissible);
  else assert.ok(result.phases.length>0&&result.phases.every(p=>Math.abs(p.vertical_balance_kN_m)<.01));
  console.log(code+" : scénario prérempli de démonstration vérifié.");
}
