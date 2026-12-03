import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import vm from "node:vm";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";

const require = createRequire(import.meta.url);
let ts;
try {
  ts = require("typescript");
} catch {
  const nodeRoot = dirname(dirname(process.execPath));
  ts = require(join(nodeRoot, "lib", "node_modules", "typescript", "lib", "typescript.js"));
}

const source = await readFile(new URL("../src/lib/calculations.ts", import.meta.url), "utf8");
const js = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText;
const moduleObject = { exports: {} };
const context = vm.createContext({ module: moduleObject, exports: moduleObject.exports, console });
vm.runInContext(js, context, { filename: "calculations.cjs" });
const { calculateModule } = moduleObject.exports;

const cases = [
  ["strat", { horizons: "Argile;2;19;22;15;8;0.9\nMarne;3;21;28;25;20;1.8" }, (r) => assert.equal(r.layer_count, 2)],
  ["pressio", { pressio: "1;8;1.2;0.1\n2;10;1.5;0.1" }, (r) => assert.equal(r.n, 2)],
  ["fonda", { B: 1.2, L: 1.2, D: 0.8, gamma: 19, phi: 28, c: 0, servicePressure: 150, FS: 3, Em: 15, nu: 0.3 }, (r) => assert.ok(r.gross_ultimate_bearing_kPa > 0)],
  ["stab", { H: 2, phi: 30, gamma: 19, surcharge: 10, waterHeight: 0, baseWidth: 1.4, wallWeight: 55, baseFriction: 0.55, baseCohesion: 0 }, (r) => assert.ok(r.horizontal_actions_kN_per_m.total > 0)],
  ["sensor", { sensorType: "Fissurimetre", unit: "mm", warningThreshold: 2, alertThreshold: 4, series: "2026-09-01;0\n2026-09-08;0.5\n2026-09-15;1.0" }, (r) => assert.equal(r.measurement_count, 3)],
  ["struct", { span: 5, tributaryWidth: 3, deadLoad: 6, liveLoad: 2.5, serviceAxial: 350, footingB: 1.6, footingL: 1.6 }, (r) => assert.ok(r.footing_service_pressure_kPa > 0)],
  ["enviro", { risks: "Rejet boues;3;4;50\nPoussiere;2;2;60" }, (r) => assert.equal(r.risks.length, 2)],
  ["hydro", { Q: 0.0002, length: 1, area: 0.01, headLoss: 0.5, pumpQ: 0.002, drawdown: 1.2, radius: 20, wellRadius: 0.1, aquiferThickness: 8 }, (r) => assert.ok(r.darcy_permeability_m_s > 0)],
  ["pollu", { substance: "C10-C40", concentration: 650, threshold: 500, soilDensity: 1.8, volume: 120 }, (r) => assert.equal(r.screening_status, "au-dessus de la valeur de comparaison")],
];

for (const [slug, input, check] of cases) {
  const result = calculateModule(slug, input);
  check(result);
  console.log(`OK ${slug}`);
}

assert.throws(() => calculateModule("fonda", { B: 0, L: 1 }), /invalides/i);
assert.throws(() => calculateModule("sensor", { series: "2026-09-01;0" }), /Deux mesures/i);
console.log(`Tous les tests moteurs sont passes: ${cases.length} modules + 2 cas invalides.`);

const near=(actual,expected,tol=0.001)=>assert.ok(Math.abs(actual-expected)<=tol,actual+" != "+expected);
const advancedCases=[
  ["earth-pressure",{H:3,phi:30,gammaDry:18,gammaSat:20,waterDepth:3,q:0},r=>{near(r.Ka,1/3);near(r.active.force_total_kN_m,27);near(r.active.moment_about_base_kNm_m,27);}],
  ["earth-pressure",{H:4,phi:0,gammaDry:18,gammaSat:20,waterDepth:0,q:0},r=>{near(r.active.force_total_kN_m,160);near(r.active.water_force_kN_m,78.48);}],
  ["deep-foundations",{D:0.2,tipDiameter:0.2,qb:0,NEd:100,drag:10,layers:"A;10;50"},r=>{near(r.shaft_design_resistance_kN,Math.PI*100);near(r.total_design_action_kN,110);}],
  ["settlement",{layers:"A;2;10;50;0.000001;1"},r=>{near(r.total_primary_settlement_mm,10);near(r.layers[0].t90_days,0.848/0.000001/86400);}],
  ["slope-bishop",{slices:"2;100;30;0;30;0\n2;100;30;0;30;0\n2;100;30;0;30;0"},r=>{near(r.factor_of_safety,1,0.0001);assert.equal(r.surface_search_performed,false);}],
  ["laboratory",{wL:50,wP:20,w:35,vbs:2},r=>{near(r.plasticity_index_pct,30);near(r.liquidity_index,.5);near(r.consistency_index,.5);}],
  ["rock-stability",{W:100,dip:30,phi:30,c:0,area:2,U:0},r=>near(r.factor_of_safety,1)],
  ["hydraulic-gradient",{gammaSat:19.62,dh:1,L:2},r=>{near(r.critical_gradient,1);near(r.factor_of_safety,2);}],
  ["footing-contact",{B:2,L:3,N:600,ML:0,MB:0},r=>{near(r.maximum_contact_kPa,100);assert.equal(r.full_contact,true);}],
  ["footing-contact",{B:2,L:3,N:600,ML:300,MB:0},r=>{assert.equal(r.full_contact,false);assert.equal(r.minimum_contact_kPa,null);near(r.effective_area_m2,3);}],
  ["reinforcement",{T:40,Rd:70,Le:2,tau:15},r=>{near(r.pullout_design_resistance_kN_m,60);near(r.utilization,2/3);}],
  ["settlement-trough",{area:20,loss:1,i:5,x:0},r=>{near(r.max_settlement_mm,0.2/(Math.sqrt(2*Math.PI)*5)*1000);near(r.signed_slope_mm_per_m,0);}],
  ["menard-bearing",{ple:1,kp:1,factor:2,qnet:250},r=>{near(r.indicative_net_resistance_kPa,500);near(r.utilization,.5);}]
];
for(const [slug,input,check] of advancedCases){const result=calculateModule(slug,input);check(result);console.log("OK advanced "+slug);}
for(const slug of new Set(advancedCases.map(x=>x[0]))){assert.throws(()=>calculateModule(slug,{}),/obligatoire|invalide/i);}
assert.throws(()=>calculateModule("laboratory",{wL:20,wP:30,w:10,vbs:0}),/supérieure/i);
assert.throws(()=>calculateModule("footing-contact",{B:2,L:3,N:100,ML:101,MB:0}),/hors emprise/i);
assert.throws(()=>calculateModule("rock-stability",{W:100,dip:30,phi:30,c:0,area:2,U:100}),/Contact effectif/i);
assert.throws(()=>calculateModule("settlement",{layers:"A;2;0;50;0.001;1"}),/hors domaine/i);
assert.throws(()=>calculateModule("slope-bishop",{slices:"2;100;30;0;30;0"}),/trois tranches/i);
console.log("M10–M20 : "+advancedCases.length+" cas de référence et 16 cas invalides.");

const slopeInput={terrain:"0;10\n5;10\n15;2\n25;2",gamma:18,gammaSat:20,phi:28,c:8,waterElevation:-100,minBase:-5,grid:15,sliceCount:40};
const slope=calculateModule("slope-search",slopeInput);
assert.ok(slope.minimum_tested_bishop>0&&slope.converged_surface_count>0&&slope.candidate_count>=slope.converged_surface_count);
assert.equal(slope.global_minimum_guaranteed,false);
const higherC=calculateModule("slope-search",{...slopeInput,c:16});
assert.ok(higherC.minimum_tested_bishop>=slope.minimum_tested_bishop-1e-5);
const slopeRepeat=calculateModule("slope-search",slopeInput);
assert.equal(slopeRepeat.minimum_tested_bishop,slope.minimum_tested_bishop);
assert.throws(()=>calculateModule("slope-search",{...slopeInput,terrain:"0;10\n0;0"}),/croissantes/);
assert.throws(()=>calculateModule("slope-search",{...slopeInput,waterElevation:4}),/Nappe/);
assert.throws(()=>calculateModule("slope-search",{...slopeInput,grid:50}),/domaine/);
const wallInput={courses:"2;2;20",phi:30,gammaDry:18,gammaSat:20,waterDepth:2,q:0,baseFriction:0.5,heelUplift:0,qResistance:200};
const wall=calculateModule("gabion-wall",wallInput);
near(wall.weight_kN_m,80);near(wall.active_force_kN_m,12);near(wall.active_moment_kNm_m,8);near(wall.sliding_ratio,40/12);near(wall.resultant_from_toe_m,.9);near(wall.q_max_kPa,52);near(wall.q_min_kPa,28);
const wallWet=calculateModule("gabion-wall",{...wallInput,heelUplift:10});
assert.ok(wallWet.effective_vertical_force_kN_m<wall.effective_vertical_force_kN_m);
assert.throws(()=>calculateModule("gabion-wall",{...wallInput,courses:"1;1;20\n2;1;20"}),/largeur/);
assert.throws(()=>calculateModule("gabion-wall",{...wallInput,heelUplift:100}),/Soulèvement/);
const beamInput={length:4,excavationDepth:4,EI:10000,qHead:10,qToe:10,k:0,kHead:0,elements:16};
const beam=calculateModule("elastic-screen",beamInput);
near(beam.head_displacement_mm,10*4**4/(8*10000)*1000,1e-4);
near(Math.abs(beam.toe_reaction_kN),40,1e-4);near(Math.abs(beam.toe_reaction_moment_kNm),80,1e-4);
near(beam.force_equilibrium_residual_kN,0,1e-5);near(beam.moment_equilibrium_residual_kNm,0,1e-5);
const sprung=calculateModule("elastic-screen",{...beamInput,excavationDepth:2,k:1000,kHead:100});
assert.ok(sprung.maximum_nodal_displacement_mm<beam.maximum_nodal_displacement_mm);
const zero=calculateModule("elastic-screen",{...beamInput,qHead:0,qToe:0});
near(zero.maximum_nodal_displacement_mm,0);
const refined=calculateModule("elastic-screen",{...beamInput,elements:32});
near(refined.head_displacement_mm,beam.head_displacement_mm,1e-4);
assert.throws(()=>calculateModule("elastic-screen",{...beamInput,EI:0}),/domaine/);
assert.throws(()=>calculateModule("elastic-screen",{...beamInput,excavationDepth:5}),/domaine/);
for(const slug of ["slope-search","gabion-wall","elastic-screen"])assert.throws(()=>calculateModule(slug,{}),/obligatoire/);
console.log("M21–M23 : stabilité, gabions et poutre élastique — contrôles analytiques, limites et données invalides OK.");

const mp={D:.2,tipDiameter:.2,qb:0,layers:"A;10;50;40",compression:100,drag:10,tension:60,compressionRd:500,tensionRd:400,EI:100,freeLength:2,K:1};
const mpResult=calculateModule("micropile-pro",mp);
near(mpResult.compression_geotechnical_Rd_kN,Math.PI*100);
near(mpResult.tension_geotechnical_Rd_kN,Math.PI*80);
near(mpResult.euler_ideal_critical_load_kN,Math.PI**2*25);
near(mpResult.compression_action_kN,110);
assert.equal(mpResult.buckling_design_check_completed,false);
assert.ok(calculateModule("micropile-pro",{...mp,freeLength:5}).euler_limit_reached);
const group={piles:"P1;-1;-1;10000;200;100\nP2;1;-1;10000;200;100\nP3;1;1;10000;200;100\nP4;-1;1;10000;200;100",N:400,My:80,Mx:40};
const gr=calculateModule("pile-group",group);
near(gr.piles[0].axial_force_kN,70);near(gr.piles[2].axial_force_kN,130);
near(gr.origin_displacement_mm,10);gr.equilibrium_residual.forEach(x=>near(x,0));
const grT=calculateModule("pile-group",{...group,N:40,My:200,Mx:0});near(grT.maximum_tension_kN,40);near(grT.maximum_compression_kN,60);
assert.throws(()=>calculateModule("pile-group",{...group,piles:"A;0;0;1;1;1\nB;1;0;1;1;1\nC;2;0;1;1;1"}),/singulière|conditionnée/);
const nail={T:50,D:.1,bondLength:5,bondStress:40,tendonRd:100,headRd:80,inclination:0,spacing:2};
const nr=calculateModule("soil-nail",nail);near(nr.bond_Rd_kN,Math.PI*20);near(nr.horizontal_action_per_m_kN_m,25);assert.equal(nr.global_stability_checked,false);
const pwall={...beamInput,supports:"A;1;1000;0\nB;2;2000;0"};
const pw=calculateModule("supported-screen",pwall);
assert.equal(pw.support_reactions.length,2);
assert.ok(pw.maximum_nodal_displacement_mm<beam.maximum_nodal_displacement_mm);
near(pw.force_equilibrium_residual_kN,0,1e-5);near(pw.moment_equilibrium_residual_kNm,0,1e-5);
const pwOffset=calculateModule("supported-screen",{...pwall,qHead:0,qToe:0,supports:"A;1;1000;2"});
assert.ok(Math.abs(pwOffset.support_reactions[0].reaction_kN)>0);near(pwOffset.force_equilibrium_residual_kN,0,1e-5);
assert.throws(()=>calculateModule("supported-screen",{...pwall,supports:"A;4;100;0"}),/pied encastré/);
const raft={B:4,L:5,N:1000,My:0,Mx:0,ks:10000,qLimit:120,nx:20,ny:20};
const rr=calculateModule("rigid-raft",raft);near(rr.maximum_cell_pressure_kPa,50);near(rr.origin_displacement_mm,5);near(rr.contact_fraction_cells,1);near(rr.maximum_corner_pressure_kPa,50);
const rrFull=calculateModule("rigid-raft",{...raft,My:400});
near(rrFull.maximum_corner_pressure_kPa,50+400/(5*4**2/6)*(20**2/(20**2-1)),.001);
const rrPartial=calculateModule("rigid-raft",{...raft,My:1200});
assert.ok(rrPartial.contact_fraction_cells<1);assert.ok(rrPartial.maximum_corner_pressure_kPa>rrFull.maximum_corner_pressure_kPa);rrPartial.equilibrium_residual_kN_kNm.forEach(x=>near(x,0,1e-5));
assert.throws(()=>calculateModule("rigid-raft",{...raft,My:2000}),/hors du domaine/);
const cpt={areaRatio:.8,measurements:"1;1;20;100;40;10\n2;2;30;NA;80;20"};
const cp=calculateModule("cpt-pro",cpt);near(cp.records[0].qt_MPa,1.02);near(cp.records[0].Qt,980/30);near(cp.records[0].Fr_pct,2000/980);near(cp.records[0].Bq,90/980);assert.equal(cp.records[1].Bq,null);assert.equal(cp.flagged_count,1);
const cp0=calculateModule("cpt-pro",{...cpt,measurements:"0;1;0;NA;0;0"});assert.equal(cp0.records[0].Ic_linear_normalization,null);
assert.throws(()=>calculateModule("cpt-pro",{...cpt,measurements:"1;1;20;100;40;10\n1;2;20;100;40;10"}),/croissantes/);
for(const slug of ["micropile-pro","pile-group","soil-nail","supported-screen","rigid-raft","cpt-pro"])assert.throws(()=>calculateModule(slug,{}),/obligatoire/);
console.log("M24–M29 : contrôles analytiques, équilibre, contact unilatéral, normalisation et entrées invalides OK.");

const fem={width:10,nx:10,layers:"Sol;5;20;0.25;5",loadStart:0,loadEnd:10,pressure:100};
const fm=calculateModule("fem-plane-strain",fem);
const constrainedModulus=20000*(1-.25)/((1+.25)*(1-2*.25));
near(fm.maximum_surface_settlement_mm,100*5/constrainedModulus*1000,1e-5);
near(fm.applied_vertical_load_kN_m,1000);near(fm.bottom_vertical_reaction_kN_m,-1000,1e-4);
for(const tri of fm.triangles){near(tri.delta_sigma_z_compression_kPa,100,1e-4);near(tri.delta_sigma_x_compression_kPa,100*.25/(1-.25),1e-4);}
const fm2=calculateModule("fem-plane-strain",{...fem,layers:"A;2;10;0;4\nB;3;30;0;6"});
near(fm2.maximum_surface_settlement_mm,(100*2/10000+100*3/30000)*1000,1e-5);
const fmPatch=calculateModule("fem-plane-strain",{...fem,loadStart:3.3,loadEnd:6.7});near(fmPatch.applied_vertical_load_kN_m,340);near(fmPatch.vertical_equilibrium_residual_kN_m,0,1e-4);
assert.ok(fmPatch.maximum_surface_settlement_mm>0);
const fmZero=calculateModule("fem-plane-strain",{...fem,pressure:0});near(fmZero.maximum_nodal_displacement_mm,0);
assert.throws(()=>calculateModule("fem-plane-strain",{...fem,layers:"A;5;20;0.5;5"}),/domaine/);
assert.throws(()=>calculateModule("fem-plane-strain",{...fem,loadStart:8,loadEnd:2}),/Intervalle/);
const hyd={width:10,nx:10,surfaceElevation:0,layers:"S;5;0.0001;0.0001;5",leftHeadTop:4,leftHeadBottom:4,rightHeadTop:2,rightHeadBottom:2,drainHead:"NA",drainStart:3,drainEnd:7};
const fh=calculateModule("fem-seepage",hyd);
for(const node of fh.nodes)near(node.head_m,4-.2*node.x_m,1e-6);
near(fh.maximum_gradient,.2,1e-6);near(fh.right_outflow_m3_s_per_m,.0001,1e-9);near(fh.left_outflow_m3_s_per_m,-.0001,1e-9);near(fh.flux_balance_m3_s_per_m,0,1e-10);
const fh2=calculateModule("fem-seepage",{...hyd,layers:"A;2;0.0001;0.0002;4\nB;3;0.00001;0.00001;6"});
near(fh2.right_outflow_m3_s_per_m,.2*(2*.0001+3*.00001),1e-9);
const fhDrain=calculateModule("fem-seepage",{...hyd,drainHead:1});
assert.ok(fhDrain.drain_outflow_m3_s_per_m>0);near(fhDrain.flux_balance_m3_s_per_m,0,1e-9);
const fhNeg=calculateModule("fem-seepage",{...hyd,surfaceElevation:10});assert.ok(fhNeg.negative_pressure_node_count>0);
const fhFlat=calculateModule("fem-seepage",{...hyd,rightHeadTop:4,rightHeadBottom:4});near(fhFlat.maximum_gradient,0);near(fhFlat.right_outflow_m3_s_per_m,0,1e-10);
assert.throws(()=>calculateModule("fem-seepage",{...hyd,drainHead:1,drainStart:0}),/Drain/);
const geo={contacts:"TN;Marne",boreholes:"A;0;0;10;5\nB;10;0;12;7\nC;10;10;14;9\nD;0;10;12;7",grid:9,power:2};
const gh=calculateModule("geo-horizons",geo);
near(gh.cells.find(p=>p.ix===4&&p.iy===4).elevations_m[0],12);
near(gh.cells[0].elevations_m[1],5);
assert.ok(gh.cells.filter(p=>p.inside).every(p=>p.elevations_m[0]>p.elevations_m[1]));
assert.equal(gh.excluded_grid_point_count,0);
const ghTri=calculateModule("geo-horizons",{...geo,boreholes:"A;0;0;10;5\nB;10;0;12;7\nC;0;10;12;7"});
assert.ok(ghTri.excluded_grid_point_count>0&&ghTri.cells.filter(p=>!p.inside).every(p=>p.elevations_m===null));
assert.throws(()=>calculateModule("geo-horizons",{...geo,boreholes:"A;0;0;10;5\nB;5;5;12;7\nC;10;10;14;9"}),/colinéaires/);
assert.throws(()=>calculateModule("geo-horizons",{...geo,boreholes:"A;0;0;10;11\nB;10;0;12;7\nC;0;10;12;7"}),/décroissants/);
const rga={hypotheses:"A;RGA;NON_CLASSEE\nB;Eau;CONCURRENTE",evidence:"A;SOL;MESURE;APPUI;Rapport L1;IP mesuré\nA;EAU;A_VERIFIER;INCONNU;NON_FOURNI;Suivi à prévoir\nB;EAU;DOCUMENT;CONTRADICTION;Rapport R1;Réseau vérifié"};
const rg=calculateModule("rga-expert",rga);assert.equal(rg.causal_conclusion_generated,false);assert.equal(rg.hypotheses[0].documented_observation_count,1);assert.equal(rg.hypotheses[1].contradiction_declared_ids[0],3);
assert.throws(()=>calculateModule("rga-expert",{...rga,evidence:"A;SOL;INCONNU;APPUI;NA;Inconnu"}),/inconnu/);
assert.throws(()=>calculateModule("rga-expert",{...rga,evidence:"A;SOL;MESURE;APPUI;NON_FOURNI;IP"}),/provenance/);
const rso={variants:"A;Micropieux;10;30\nB;Autre;20;60",items:"A;Pieux;10;ml;100\nA;Longrine;2;ml;200\nB;Poste;1;forfait;0",checks:"A;VERINAGE;A_VERIFIER;À définir\nB;STRUCTURE;JUSTIFIE;Note X"};
const rs=calculateModule("rso-expert",rso);near(rs.variants[0].total_entered_eur_ht,1540);assert.equal(rs.variants[1].cost_register_complete,false);assert.equal(rs.automatic_recommendation_generated,false);assert.ok(rs.variants[0].open_check_criteria.includes("VERINAGE"));
assert.throws(()=>calculateModule("rso-expert",{...rso,checks:"A;GEOTECH;JUSTIFIE;NA"}),/justification/);
assert.throws(()=>calculateModule("rso-expert",{...rso,checks:"A;EAU;A_VERIFIER;À voir\nA;EAU;JUSTIFIE;Note X"}),/double/);
for(const slug of ["fem-plane-strain","fem-seepage","geo-horizons","rga-expert","rso-expert"])assert.throws(()=>calculateModule(slug,{}),/obligatoire/);
console.log("M30–M34 : cas exacts MEF, bilans, interpolation sans extrapolation, registres contradictoires et invalides OK.");

const mp35={B:.6,qService:120,sigma0:20,Ec:10,Ed:10,alphaC:.5,alphaD:.5,lambdaC:1,lambdaD:1,ple:1,kp:1,factor:2,qnetEd:250,settlementLimit:10};
const m35=calculateModule("menard-pro",mp35);
near(m35.volumetric_settlement_mm,.5*100*.6/(9*10));
near(m35.deviatoric_settlement_mm,2*100*.6/(9*10));
near(m35.total_settlement_mm,1.6666667);near(m35.bearing_utilization,.5);
assert.throws(()=>calculateModule("menard-pro",{...mp35,qService:20}),/nette non positive/);
const seismic={W:100,dip:30,phi:30,c:0,length:5,U:0,kh:.1,kv:.1};
const s36=calculateModule("seismic-block",seismic);near(s36.static.factor_of_safety,1);
const sa=Math.PI/6;near(s36.pseudo_static.factor_of_safety,((90*Math.cos(sa)-10*Math.sin(sa))*Math.tan(sa))/(90*Math.sin(sa)+10*Math.cos(sa)),.001);
assert.ok(s36.pseudo_static.factor_of_safety<s36.static.factor_of_safety);
const s36u=calculateModule("seismic-block",{...seismic,U:100});assert.equal(s36u.pseudo_static.contact_valid,false);assert.equal(s36u.pseudo_static.factor_of_safety,null);
const tunnel={radius:3,E:100,nu:.25,p0:400,pi:100,rMax:4};
const t37=calculateModule("tunnel-elastic",tunnel);
near(t37.wall_radial_stress_kPa,100);near(t37.wall_hoop_stress_kPa,700);near(t37.radial_closure_at_wall_mm,11.25);near(t37.diametral_closure_mm,22.5);
near(t37.profile.at(-1).sigma_r_compression_kPa,400-300/16);near(t37.profile.at(-1).radial_closure_mm,11.25/4);
near(calculateModule("tunnel-elastic",{...tunnel,pi:400}).radial_closure_at_wall_mm,0);
const e38={survey:"0;0;10;11\n10;0;10;11\n0;10;10;11\n10;10;10;11",swell:1.2,reusePct:100,compactedFactor:1};
const ew=calculateModule("earthworks-grid",e38);near(ew.fill_compacted_m3,100);near(ew.cut_in_place_m3,0);near(ew.import_required_compacted_m3,100);
const ewMix=calculateModule("earthworks-grid",{...e38,survey:"0;0;10;11\n10;0;10;9\n0;10;10;11\n10;10;10;9"});
near(ewMix.cut_in_place_m3,25);near(ewMix.fill_compacted_m3,25);near(ewMix.signed_fill_minus_cut_m3,0);near(ewMix.import_required_compacted_m3,0);
const ewMix2=calculateModule("earthworks-grid",{...e38,survey:"0;0;10;11\n10;0;10;9\n0;10;10;11\n10;10;10;9",reusePct:50,compactedFactor:.8});
near(ewMix2.used_cut_in_place_m3,12.5);near(ewMix2.import_required_compacted_m3,15);near(ewMix2.export_surplus_loose_m3,15);
assert.throws(()=>calculateModule("earthworks-grid",{...e38,survey:"0;0;1;2\n10;0;1;2\n0;10;1;2"}),/complète/);
const g39={nature:"MINERAL_NATUREL",Dmax:20,fines:45,p2:80,cu:"NA",ip:18,vbs:3,wn:18,wopn:16,ipi:"NA"};
const gt=calculateModule("gtr-pro",g39);assert.equal(gt.nature_code_candidate,"F2");near(gt.wn_over_wopn,1.125);
const gtConflict=calculateModule("gtr-pro",{...g39,vbs:8});assert.equal(gtConflict.nature_code_candidate,null);assert.equal(gtConflict.alternative_candidates.length,2);
assert.equal(calculateModule("gtr-pro",{...g39,fines:25,vbs:1,ip:10}).nature_code_candidate,"I1");
assert.equal(calculateModule("gtr-pro",{...g39,fines:4,p2:80,cu:8}).nature_code_candidate,"S1");
assert.equal(calculateModule("gtr-pro",{...g39,fines:10,p2:30,cu:3}).nature_code_candidate,"G4");
assert.equal(calculateModule("gtr-pro",{...g39,fines:15}).nature_code_candidate,null);
assert.equal(calculateModule("gtr-pro",{...g39,Dmax:80}).family_candidate,"VC");
assert.equal(calculateModule("gtr-pro",{...g39,ip:60,vbs:"NA"}).nature_code_candidate,null);
assert.throws(()=>calculateModule("gtr-pro",{...g39,p2:30}),/incohérente/);
const v40={horizon:10,discount:0,criteria:"T;Technique;2\nE;Exécution;1",variants:"A;A;1000;100;10;EXAMINABLE\nB;B;1200;150;20;EXAMINABLE\nC;C;500;50;5;BLOQUEE",scores:"A;T;90;Note A\nA;E;60;Note A\nB;T;80;Note B\nB;E;50;Note B\nC;T;100;Note C\nC;E;100;Note C"};
const va=calculateModule("variant-pro",v40);near(va.annuity_factor,10);near(va.variants[0].discounted_cost_eur_ht,2000);near(va.variants[0].technical_score,80);assert.equal(va.variants[1].dominated_by[0],"A");assert.equal(va.variants[2].dominated_by,null);assert.equal(va.automatic_recommendation_generated,false);
const va3=calculateModule("variant-pro",{...v40,discount:3});near(va3.variants[0].discounted_cost_eur_ht,Math.round((1000+100*(1-1.03**-10)/.03)*100)/100);
const vaMissing=calculateModule("variant-pro",{...v40,scores:"A;T;NA;À vérifier\nB;T;70;Note B\nB;E;50;Note B"});assert.equal(vaMissing.variants[0].technical_score,null);assert.equal(vaMissing.eligible_count,1);
assert.throws(()=>calculateModule("variant-pro",{...v40,scores:"A;T;90;NA"}),/justification/);
for(const slug of ["menard-pro","seismic-block","tunnel-elastic","earthworks-grid","gtr-pro","variant-pro"])assert.throws(()=>calculateModule(slug,{}),/obligatoire/);
console.log("M35–M40 : références analytiques, bilans de cubatures, bornes GTR et comparaison de variantes OK.");

const m41=calculateModule("plastic-triaxial",{E:20,phi:30,c:0,sigma3:100,strains:"0\n0.5\n1\n2"});
near(m41.failure_deviator_kPa,200);near(m41.path[1].deviator_kPa,100);near(m41.path[3].plastic_axial_strain_pct,1);assert.equal(m41.full_elastoplastic_fem_completed,false);
const p42={width:10,nx:10,layers:"S;5;20;0.25;5",phases:"A;0;10;50\nB;0;10;50\nC;0;10;-100"};
const m42=calculateModule("fem-load-phases",p42);near(m42.phases[1].maximum_surface_settlement_mm,100*5/24000*1000,1e-5);near(m42.final_surface_settlement_mm,0,1e-5);
assert.throws(()=>calculateModule("fem-load-phases",{...p42,phases:"A;0;10;-10"}),/négative/);
const m43=calculateModule("consolidation-time",{layers:"A;2;10;50;0.000001;1",times:"0\n1\n9.8148148148\n1000"});
near(m43.final_primary_settlement_mm,10);near(m43.profile[0].settlement_mm,0);near(m43.profile[2].average_settlement_degree,.9,.0002);near(m43.profile[3].settlement_mm,10);
const o44={curve:"25;0.9\n50;0.8\n100;0.7\n200;0.5",reloadStart:1,reloadEnd:2,virginStart:3,virginEnd:4,drainagePath:.01,initialSettlement:0,primarySettlement:1,timeCurve:"0;0\n100;0.5\n1000;1"};
const m44=calculateModule("oedometer-lab",o44);near(m44.Cc,.2/Math.log10(2));near(m44.Cr,.1/Math.log10(2));near(m44.t50_s,100);near(m44.cv_m2_s,1.97e-7,1e-12);
const i45={...group,pairs:"NONE"};
const m45=calculateModule("pile-interaction",i45);near(m45.piles[0].axial_force_kN,70);near(m45.origin_displacement_mm,10);
const m45c=calculateModule("pile-interaction",{...i45,My:0,Mx:0,pairs:"P1;P2;0.01\nP2;P3;0.01\nP3;P4;0.01\nP4;P1;0.01"});near(m45c.origin_displacement_mm,12);m45c.piles.forEach(p=>near(p.axial_force_kN,100));
assert.throws(()=>calculateModule("pile-interaction",{...i45,pairs:"P1;P2;1"}),/non définie positive/);
const j46={N:300,kOld:50000,kNew:50000,oldRd:400,newRd:350,jackLimit:350,liftLimit:10,stages:"0\n4\n12\n13"};
const m46=calculateModule("rso-jacking",j46);near(m46.stages[1].transfer_kN,100);near(m46.stages[1].structure_lift_mm,2);near(m46.stages[2].old_reaction_kN,0);assert.equal(m46.stages[3].contact_valid,false);
const p47={Q:.001,radius:10,thickness:5,startTime:1000,endTime:100000,measurements:"1000;1\n10000;2\n100000;3"};
const m47=calculateModule("pumping-test",p47);near(m47.slope_m_per_decade,1);near(m47.transmissivity_m2_s,Math.log(10)*.001/(4*Math.PI),1e-12);near(m47.t0_s,100,1e-6);near(m47.r_squared,1);
const d48={length:4,width:1,EI:10000,ks:10000,background:50,loadStart:1,loadEnd:3,pressure:0,elements:16};
const m48=calculateModule("slab-strip",d48);near(m48.maximum_displacement_mm,5,1e-5);near(m48.maximum_spring_pressure_kPa,50,1e-5);near(m48.maximum_nodal_moment_kNm,0,1e-5);
const m48p=calculateModule("slab-strip",{...d48,pressure:100});near(m48p.applied_load_kN,400);near(m48p.vertical_balance_kN,0,1e-5);
const p49={cavityVolume:600,p0:.1,elasticStart:1,elasticEnd:3,curve:"0.1;590;600\n0.2;640;650\n0.3;690;700\n0.8;1290;1300"};
const m49=calculateModule("pressuremeter-curve",p49);near(m49.Em_MPa,2.66*650*.2/100);near(m49.limit_pressure_interpolated_MPa,.3+.5*500/600);near(m49.net_limit_pressure_MPa,.3+.5*500/600-.1);
assert.equal(calculateModule("pressuremeter-curve",{...p49,cavityVolume:1000}).limit_pressure_interpolated_MPa,null);
const note50={title:"Note",analyses:[{id:"A",module_code:"M35",calculation_version:"2.4.0-pre",status:"draft",inputs:{x:1},outputs:{y:2}}]};
const m50=calculateModule("geo-report",note50);assert.equal(m50.analysis_count,1);assert.equal(m50.draft_count,1);assert.equal(m50.entries[0].outputs.y,2);
assert.throws(()=>calculateModule("geo-report",{...note50,analyses:[{...note50.analyses[0],module_code:"M50"}]}),/invalide/);
for(const slug of ["plastic-triaxial","fem-load-phases","consolidation-time","oedometer-lab","pile-interaction","rso-jacking","pumping-test","slab-strip","pressuremeter-curve","geo-report"])assert.throws(()=>calculateModule(slug,{}),/obligatoire/);
console.log("M41–M50 : chemins de référence, équilibre, consolidation, couplage et traçabilité OK.");

assert.throws(()=>calculateModule("pressio",{pressio:"1;10;0.5;0.7"}),/supérieure/);
assert.throws(()=>calculateModule("strat",{horizons:"A;2;19;30;0;NA;1"}),/hors domaine/);
assert.throws(()=>calculateModule("fonda",{B:1,L:1}),/obligatoire/);
assert.throws(()=>calculateModule("enviro",{risks:"R;0;3;0"}),/hors domaine/);
assert.throws(()=>calculateModule("pollu",{substance:"X",concentration:-1,threshold:10,soilDensity:1.8,volume:1}),/hors domaine/);
const wetWall=calculateModule("stab",{H:2,phi:30,gamma:18,gammaSat:20,surcharge:0,waterHeight:2,baseWidth:2,wallWeight:100,baseFriction:.5,baseCohesion:0});
near(wetWall.horizontal_actions_kN_per_m.total,26.41,.01);
console.log("Revue M1–M9 : données manquantes/invalides rejetées, eau en contraintes effectives.");

{
// M51/M52: independently derived homogeneous constrained compression,
// local plastic consistency/apex, geostatic initial equilibrium and material removal.
const nonlinear={width:4,nx:4,layers:"S;2;10;0;0;10;1;0;1;2",loadStart:0,loadEnd:4,pressure:100,steps:4};
const nn=calculateModule("fem-drucker-prager",nonlinear);
const Gnl=5000,Knl=10000/3,hardNl=1000,kNl=20;
const exactStrain=(100-(2/3)*3*Gnl*kNl/(3*Gnl+hardNl))/(Knl+(2/3)*hardNl*2*Gnl/(3*Gnl+hardNl));
near(nn.phases.at(-1).maximum_downward_mm,exactStrain*2000,.0001);
assert.ok(nn.plastic_triangle_count>0);near(nn.phases.at(-1).vertical_balance_kN_m,0,.00001);
assert.ok(nn.phases.at(-1).triangles.every(t=>t.yield_residual_kPa<=.00001));
const nelastic=calculateModule("fem-drucker-prager",{...nonlinear,pressure:10});
near(nelastic.phases.at(-1).maximum_downward_mm,2,.00001);assert.equal(nelastic.plastic_triangle_count,0);
const refined=calculateModule("fem-drucker-prager",{...nonlinear,nx:8,layers:"S;2;10;0;0;10;1;0;1;4",steps:8});
near(refined.phases.at(-1).maximum_downward_mm,nn.phases.at(-1).maximum_downward_mm,.0001);
const point=moduleObject.exports.druckerPragerStep({G:5000,K:10000,a:.3,k:10,H:1000},{stress:[0,0,0,0],hard:0,branch:"elastic"},[.01,.01,.01,0]);
assert.equal(point.branch,"apex");near(point.stress[0],point.stress[1],1e-8);near(point.yieldResidual,0,1e-8);
const point2=moduleObject.exports.druckerPragerStep({G:5000,K:10000,a:.3,k:10,H:1000},{stress:[-50,-50,-50,0],hard:0,branch:"elastic"},[0,0,0,.04]);
assert.equal(point2.branch,"cone");near(point2.yieldResidual,0,1e-8);
assert.ok(point2.tangent.every((row,i)=>row.every((v,j)=>Math.abs(v-point2.tangent[j][i])<1e-8)));
const excavation={width:8,nx:8,layers:"S;4;30;0.25;30;100;5;20;0.6;4",excavStart:2,excavEnd:6,phases:"A;1;0\nB;2;0",substeps:3};
const cut=calculateModule("fem-excavation",excavation);
near(cut.initial_equilibrium_residual_kN_m,0,1e-6);
near(cut.phases[0].remaining_area_m2,28);near(cut.phases[1].remaining_area_m2,24);near(cut.phases[1].remaining_weight_kN_m,480);near(cut.phases[1].bottom_vertical_reaction_kN_m,-480,.001);
assert.ok(cut.phases[1].removed_triangle_count>cut.phases[0].removed_triangle_count);
assert.ok(cut.phases[1].maximum_upward_mm>0);
const cutZero=calculateModule("fem-excavation",{...excavation,layers:"S;4;30;0.25;30;100;5;0;0.6;4"});
near(cutZero.maximum_displacement_mm,0,1e-8);
assert.throws(()=>calculateModule("fem-excavation",{...excavation,phases:"A;2;0\nB;1;0"}),/croissantes/);
assert.throws(()=>calculateModule("fem-drucker-prager",{...nonlinear,layers:"S;2;10;0;0;0;1;20;0.1;2"}),/K0 initial/);
console.log("M51/M52 : retour plastique cône/sommet, compression analytique, raffinement, équilibre K0 et excavation par retrait d'éléments OK.");

}

{
// Independent planar equilibrium and manufactured non-circular equilibrium.
// Planar homogeneous dry block with no interslice force: F=tan(phi)/tan(alpha).
const planar={profile:"0;5;3\n1;4.5;2.5\n2;4;2\n3;3.5;1.5",properties:"20;0;30;0;0\n20;0;30;0;0\n20;0;30;0;0",kh:0,kv:0,actions:"NONE"};
const r=calculateModule("slope-gle",planar);
for(const s of [r.spencer,r.morgenstern_price]){assert.ok(s.admissible,JSON.stringify(s.issues));near(s.factor_of_safety,Math.tan(Math.PI/6)/.5,1e-6);near(s.force_residual_kN_m,0,1e-6);near(s.moment_residual_kNm_m,0,1e-5);}
const wet=calculateModule("slope-gle",{...planar,properties:"20;0;30;5;0\n20;0;30;5;0\n20;0;30;5;0"});
const slope=Math.atan(.5),L=Math.hypot(1,.5),expected=(40*Math.cos(slope)-5*L)*Math.tan(Math.PI/6)/(40*Math.sin(slope));
near(wet.spencer.factor_of_safety,expected,1e-6);
// Construct a non-circular exact solution, known internal forces and thrust
// heights, using externally prescribed forces/couples. Zero gravity is only
// for the manufactured benchmark, not a physical field scenario.
function manufacturedGLE(isMP){
  const b=[3,2.7,2.1,2],E=[0,20,30,0],lambda=.2,F=1.5,N=100,tan=Math.tan(Math.PI/6),xs=[0,1,2,3],shape=xs.map(x=>isMP?Math.sin(Math.PI*x/3):1),A=[];
  for(let i=0;i<3;i++){
    const a=Math.atan(b[i]-b[i+1]),T=N*tan/F,bx=N*Math.sin(a)-T*Math.cos(a),by=N*Math.cos(a)+T*Math.sin(a),x=i+.5,y=(b[i]+b[i+1])/2;
    const xl=lambda*shape[i]*E[i],xr=lambda*shape[i+1]*E[i+1],fx=E[i+1]-E[i]-bx,fy=xr-xl-by;
    const IL=lambda*shape[i]*i*E[i]-(b[i]+1)*E[i],IR=lambda*shape[i+1]*(i+1)*E[i+1]-(b[i+1]+1)*E[i+1];
    const M=IR-IL-(x*(fy+by)-y*(fx+bx));
    A.push([i+1,fx,fy,x,y,M].join(";"));
  }
  return {...planar,profile:b.map((y,i)=>[i,y+2,y].join(";")).join("\n"),properties:"0;0;30;0;0\n0;0;30;0;0\n0;0;30;0;0",actions:A.join("\n")};
}
const exactSp=calculateModule("slope-gle",manufacturedGLE(false)).spencer;
assert.ok(exactSp.admissible,JSON.stringify(exactSp.issues));near(exactSp.factor_of_safety,1.5,1e-5);near(exactSp.lambda,.2,1e-5);near(exactSp.thrust_line[1].horizontal_force_kN_m,20,.001);near(exactSp.thrust_line[1].thrust_elevation_m,3.7,.001);
const exactMp=calculateModule("slope-gle",manufacturedGLE(true)).morgenstern_price;
assert.ok(exactMp.admissible,JSON.stringify(exactMp.issues));near(exactMp.factor_of_safety,1.5,1e-5);near(exactMp.lambda,.2,1e-5);
assert.throws(()=>calculateModule("slope-gle",{...planar,properties:"20;0;30;0;0"}),/paramètres par tranche/);
console.log("M53 : Spencer/Morgenstern-Price, bloc analytique sec/immergé et solution polygonale manufacturée avec ligne de poussée OK.");
}

{
  // Independent finite difference check of the algorithmic tangent.
  const mat={G:5000,K:10000,a:.3,k:10,H:1000},old={stress:[-50,-50,-50,0],hard:0,branch:"elastic"},eps=[0,0,0,.04];
  const p=moduleObject.exports.druckerPragerStep(mat,old,eps);
  const h=1e-7,ids=[0,1,3];
  for(let j=0;j<3;j++){
    const plus=[...eps],minus=[...eps];plus[ids[j]]+=h;minus[ids[j]]-=h;
    const a=moduleObject.exports.druckerPragerStep(mat,old,plus,false),b=moduleObject.exports.druckerPragerStep(mat,old,minus,false);
    for(let i=0;i<3;i++){const fd=(a.stress[ids[i]]-b.stress[ids[i]])/(2*h);near(p.tangent[i][j],fd,Math.max(.002,Math.abs(fd)*1e-5));}
  }
  // Patch load, cross-solver comparison on the common linear domain.
  const patch={width:8,nx:8,loadStart:2,loadEnd:6,pressure:50};
  const elastic=calculateModule("fem-plane-strain",{...patch,layers:"S;4;20;0.25;4"});
  const nonlinear=calculateModule("fem-drucker-prager",{...patch,layers:"S;4;20;0.25;0;1000;1;0;1;4",steps:3});
  assert.equal(nonlinear.plastic_triangle_count,0);
  const final=nonlinear.phases.at(-1);
  assert.equal(final.nodes.length,elastic.nodes.length);
  for(let i=0;i<final.nodes.length;i++){near(final.nodes[i].ux_mm,elastic.nodes[i].ux_mm,.00002);near(final.nodes[i].uz_down_mm,elastic.nodes[i].uz_down_mm,.00002);}
  // Excavation crosses layer interface and uses depths absent from the base mesh.
  const excavation=calculateModule("fem-excavation",{width:8,nx:8,layers:"A;1.5;30;0.25;30;100;5;18;0.6;3\nB;2.5;40;0.25;30;100;5;22;0.6;5",excavStart:2,excavEnd:6,phases:"A;0.7;0\nB;2.3;10",substeps:3});
  const end=excavation.phases.at(-1);
  near(end.removed_area_m2,9.2,1e-6);near(end.remaining_weight_kN_m,477.6,1e-6);near(end.applied_surface_load_kN_m,40);near(end.bottom_vertical_reaction_kN_m,-517.6,.001);
  // No admissible factor when the water force exceeds the total normal force.
  const bad=calculateModule("slope-gle",{profile:"0;5;3\n1;4.5;2.5\n2;4;2\n3;3.5;1.5",properties:"20;0;30;100;0\n20;0;30;100;0\n20;0;30;100;0",kh:0,kv:0,actions:"NONE"});
  assert.equal(bad.spencer.factor_of_safety,null);assert.equal(bad.morgenstern_price.factor_of_safety,null);
  console.log("V3: tangente plastique par différences finies, comparaison M30/M51, fouille multicouche et refus de perte de contact OK.");
}
