function n(value: unknown, fallback = 0) {
  const parsed = typeof value === "number" ? value : Number(String(value ?? "").replace(",", "."));
  return Number.isFinite(parsed) ? parsed : fallback;
}

function round(value: number, digits = 3) {
  const f = 10 ** digits;
  return Math.round(value * f) / f;
}

function mean(values: number[]) {
  return values.length ? values.reduce((a, b) => a + b, 0) / values.length : 0;
}

function median(values: number[]) {
  if (!values.length) return 0;
  const x = [...values].sort((a, b) => a - b);
  const i = Math.floor(x.length / 2);
  return x.length % 2 ? x[i] : (x[i - 1] + x[i]) / 2;
}

function percentile(values: number[], p: number) {
  if (!values.length) return 0;
  const x = [...values].sort((a, b) => a - b);
  const idx = (x.length - 1) * p;
  const lo = Math.floor(idx), hi = Math.ceil(idx);
  if (lo === hi) return x[lo];
  return x[lo] + (x[hi] - x[lo]) * (idx - lo);
}

function std(values: number[]) {
  if (values.length < 2) return 0;
  const m = mean(values);
  return Math.sqrt(values.reduce((s, x) => s + (x - m) ** 2, 0) / (values.length - 1));
}

function lines(value: unknown) {
  return String(value ?? "").split(/\r?\n/).map((x) => x.trim()).filter(Boolean);
}

export function calculateModule(slug: string, raw: Record<string, unknown>) {
  validateLegacy(slug,raw);
  switch (slug) {
    case "strat": return calcStrat(raw);
    case "pressio": return calcPressio(raw);
    case "fonda": return calcFonda(raw);
    case "stab": return calcStab(raw);
    case "sensor": return calcSensor(raw);
    case "struct": return calcStruct(raw);
    case "enviro": return calcEnviro(raw);
    case "hydro": return calcHydro(raw);
    case "pollu": return calcPollu(raw);
    case "earth-pressure": return calcEarthPressure(raw);
    case "deep-foundations": return calcDeepFoundations(raw);
    case "settlement": return calcSettlement(raw);
    case "slope-bishop": return calcBishop(raw);
    case "laboratory": return calcLab(raw);
    case "rock-stability": return calcRock(raw);
    case "hydraulic-gradient": return calcGradient(raw);
    case "footing-contact": return calcContact(raw);
    case "reinforcement": return calcReinforcement(raw);
    case "settlement-trough": return calcTrough(raw);
    case "menard-bearing": return calcMenard(raw);
    case "slope-search": return calcSlopeSearch(raw);
    case "gabion-wall": return calcGabionWall(raw);
    case "elastic-screen": return calcElasticScreen(raw);
    case "micropile-pro": return calcMicropilePro(raw);
    case "pile-group": return calcPileGroup(raw);
    case "soil-nail": return calcSoilNail(raw);
    case "supported-screen": return calcElasticScreen(raw,true);
    case "rigid-raft": return calcRigidRaft(raw);
    case "cpt-pro": return calcCptPro(raw);
    case "fem-plane-strain": return calcFemPlaneStrain(raw);
    case "fem-seepage": return calcFemSeepage(raw);
    case "geo-horizons": return calcGeoHorizons(raw);
    case "rga-expert": return calcRgaExpert(raw);
    case "rso-expert": return calcRsoExpert(raw);
    case "menard-pro": return calcMenardPro(raw);
    case "seismic-block": return calcSeismicBlock(raw);
    case "tunnel-elastic": return calcTunnelElastic(raw);
    case "earthworks-grid": return calcEarthworksGrid(raw);
    case "gtr-pro": return calcGtrPro(raw);
    case "variant-pro": return calcVariantPro(raw);
    case "plastic-triaxial": return calcPlasticTriaxial(raw);
    case "fem-load-phases": return calcFemLoadPhases(raw);
    case "consolidation-time": return calcConsolidationTime(raw);
    case "oedometer-lab": return calcOedometerLab(raw);
    case "pile-interaction": return calcPileInteraction(raw);
    case "rso-jacking": return calcRsoJacking(raw);
    case "pumping-test": return calcPumpingTest(raw);
    case "slab-strip": return calcSlabStrip(raw);
    case "pressuremeter-curve": return calcPressuremeterCurve(raw);
    case "geo-report": return calcGeoReport(raw);
    case "fem-drucker-prager": return calcFemConstruction(raw);
    case "fem-excavation": return calcFemConstruction(raw,true);
    case "slope-gle": return calcSlopeGLE(raw);
    default: throw new Error("Module inconnu");
  }
}

function calcStrat(raw: Record<string, unknown>) {
  const layers = lines(raw.horizons).map((line, index) => {
    const [name, t, gamma, phi, c, em, pl] = line.split(";");
    return { index: index + 1, name: name || `Horizon ${index + 1}`, thickness_m: n(t), gamma_kNm3: n(gamma), phi_deg: n(phi), cohesion_kPa: n(c), Em_MPa: n(em), pl_MPa: n(pl) };
  }).filter((x) => x.thickness_m > 0);
  if (!layers.length) throw new Error("Ajoutez au moins un horizon valide.");
  const total = layers.reduce((s, x) => s + x.thickness_m, 0);
  const weighted = (key: keyof typeof layers[number]) => layers.reduce((s, x) => s + Number(x[key]) * x.thickness_m, 0) / total;
  return {
    total_thickness_m: round(total),
    layer_count: layers.length,
    weighted_parameters: { gamma_kNm3: round(weighted("gamma_kNm3")), phi_deg: round(weighted("phi_deg")), cohesion_kPa: round(weighted("cohesion_kPa")), Em_MPa: round(weighted("Em_MPa")), pl_MPa: round(weighted("pl_MPa")) },
    layers,
    engineering_note: "Pondérations géométriques indicatives : sélectionner ensuite les valeurs représentatives et caractéristiques par unité géotechnique."
  };
}

function calcPressio(raw: Record<string, unknown>) {
  const tests = lines(raw.pressio).map((line) => {
    const [depth, em, pl, p0] = line.split(";");
    const Em = n(em), Pl = n(pl), P0 = n(p0), Ple = Math.max(Pl - P0, 0);
    return { depth_m: n(depth), Em_MPa: Em, pl_MPa: Pl, p0_MPa: P0, pl_star_MPa: round(Ple), Em_over_pl_star: Ple > 0 ? round(Em / Ple, 2) : null };
  }).filter((x) => x.depth_m >= 0 && x.Em_MPa > 0 && x.pl_MPa > 0);
  if (!tests.length) throw new Error("Ajoutez au moins un essai pressiométrique valide.");
  const ems = tests.map((x) => x.Em_MPa), pls = tests.map((x) => x.pl_star_MPa);
  const m = mean(pls), s = std(pls);
  const outliers = tests.filter((x) => s > 0 && Math.abs(x.pl_star_MPa - m) > 2 * s).map((x) => x.depth_m);
  return {
    n: tests.length,
    Em_MPa: { mean: round(mean(ems)), median: round(median(ems)), min: round(Math.min(...ems)), max: round(Math.max(...ems)), stdev: round(std(ems)) },
    pl_star_MPa: { mean: round(m), median: round(median(pls)), min: round(Math.min(...pls)), max: round(Math.max(...pls)), p05_statistical_indicator: round(percentile(pls, 0.05)), stdev: round(s) },
    possible_outlier_depths_m: outliers,
    tests,
    engineering_note: "Le fractile 5 % est fourni comme indicateur statistique. La valeur caractéristique doit être retenue après zonage géotechnique, examen des essais et application du référentiel de calcul."
  };
}

function calcFonda(raw: Record<string, unknown>) {
  const B=n(raw.B), L=n(raw.L), D=n(raw.D), gamma=n(raw.gamma), phi=n(raw.phi), c=n(raw.c), q=n(raw.servicePressure), FS=Math.max(n(raw.FS,3),1), Em=Math.max(n(raw.Em),0.001), nu=n(raw.nu,0.3);
  if (B<=0 || L<=0) throw new Error("Dimensions de fondation invalides.");
  const phir=phi*Math.PI/180;
  const Nq=Math.exp(Math.PI*Math.tan(phir))*Math.tan(Math.PI/4+phir/2)**2;
  const Nc=Math.abs(phi)<1e-6?5.14:(Nq-1)/Math.tan(phir);
  const Ngamma=2*(Nq+1)*Math.tan(phir);
  const overburden=gamma*D;
  const qult=c*Nc+overburden*Nq+0.5*gamma*B*Ngamma;
  const qnetult=Math.max(qult-overburden,0);
  const qallow=qnetult/FS+overburden;
  const settlement_m=q*B*(1-nu**2)/(Em*1000);
  return {
    factors: { Nc: round(Nc,2), Nq: round(Nq,2), Ngamma: round(Ngamma,2) },
    gross_ultimate_bearing_kPa: round(qult,1),
    indicative_allowable_pressure_kPa: round(qallow,1),
    service_pressure_kPa: round(q,1),
    utilization_ratio: qallow>0?round(q/qallow,3):null,
    simplified_elastic_settlement_mm: round(settlement_m*1000,1),
    footing_area_m2: round(B*L,2),
    engineering_note: "Pré-dimensionnement analytique uniquement : intégrer géométrie réelle, facteurs partiels, excentricité/inclinaison, stratification, nappe, tassements par couches et interaction avec l'ouvrage avant validation."
  };
}

function calcStab(raw: Record<string, unknown>) {
  const H=n(raw.H), phi=n(raw.phi), gamma=n(raw.gamma), surcharge=n(raw.surcharge), Hw=Math.min(Math.max(n(raw.waterHeight),0),H), B=n(raw.baseWidth), W=n(raw.wallWeight), mu=n(raw.baseFriction), cb=n(raw.baseCohesion);
  if(H<=0||B<=0||W<=0) throw new Error("Géométrie ou poids du mur invalide.");
  const Ka=Math.tan(Math.PI/4-(phi*Math.PI/180)/2)**2;
  // Effective soil stress below the water table; water pressure added once.
  const gs=Hw>0?Number(String(raw.gammaSat).replace(',', '.')):gamma;
  const delta=gs-9.81-gamma;
  const PaSoil=0.5*Ka*(gamma*H**2+delta*Hw**2);
  const PaQ=Ka*surcharge*H;
  const Pw=0.5*9.81*Hw**2;
  const Htot=PaSoil+PaQ+Pw;
  const Mover=Ka*(gamma*H**3+delta*Hw**3)/6+PaQ*H/2+Pw*Hw/3;
  const Mres=W*B/2;
  const Rslide=mu*W+cb*B;
  const fsSlide=Htot>0?Rslide/Htot:Infinity;
  const fsOver=Mover>0?Mres/Mover:Infinity;
  const e=Mover/W;
  const qavg=W/B;
  const x=B/2-e,full=Math.abs(e)<=B/6,contact=x>0&&x<B;
  const qmax=!contact?null:full?qavg*(1+6*Math.abs(e)/B):2*W/(3*Math.min(x,B-x)),qmin=!contact?null:full?Math.max(0,qavg*(1-6*Math.abs(e)/B)):0;
  return {
    Ka: round(Ka,3),
    horizontal_actions_kN_per_m: { soil: round(PaSoil,2), surcharge: round(PaQ,2), water: round(Pw,2), total: round(Htot,2) },
    safety_indicators: { sliding: Number.isFinite(fsSlide)?round(fsSlide,2):null, overturning: Number.isFinite(fsOver)?round(fsOver,2):null },
    resultant_eccentricity_m: round(e,3),
    middle_third_check: Math.abs(e)<=B/6,
    base_pressure_kPa_per_m: { min: qmin===null?null:round(qmin,1), max: qmax===null?null:round(qmax,1) },
    contact_valid:contact, full_contact:contact&&full,
    engineering_note: "Contrôle local de mur gravitaire simplifié ; poids centré, contraintes effectives et pression hydrostatique, aucune sous-pression sous base. Contact sans traction. Vérifier stabilité générale, drainage, soulèvement, sismicité, interfaces et combinaisons de calcul."
  };
}

function calcSensor(raw: Record<string, unknown>) {
  const points=lines(raw.series).map((line)=>{const [d,v]=line.split(";"); const t=new Date(d).getTime(); return {date:d, time:t, value:n(v)};}).filter(x=>Number.isFinite(x.time)).sort((a,b)=>a.time-b.time);
  if(points.length<2) throw new Error("Deux mesures datées au minimum sont nécessaires.");
  const t0=points[0].time; const xs=points.map(p=>(p.time-t0)/86400000); const ys=points.map(p=>p.value); const xm=mean(xs), ym=mean(ys);
  const denom=xs.reduce((s,x)=>s+(x-xm)**2,0); const slope=denom?xs.reduce((s,x,i)=>s+(x-xm)*(ys[i]-ym),0)/denom:0;
  const baseline=ys[0], last=ys[ys.length-1], movement=last-baseline, absMove=Math.abs(movement);
  const warn=n(raw.warningThreshold), alert=n(raw.alertThreshold);
  const status=alert>0&&absMove>=alert?"ALERTE":warn>0&&absMove>=warn?"VIGILANCE":"NORMAL";
  return {
    sensor_type:String(raw.sensorType??"Capteur"), unit:String(raw.unit??""), status,
    first_value:round(baseline,3), last_value:round(last,3), cumulative_change:round(movement,3),
    min:round(Math.min(...ys),3), max:round(Math.max(...ys),3), linear_trend_per_day:round(slope,4), measurement_count:points.length,
    points:points.map(({date,value})=>({date,value})),
    engineering_note:"La tendance est une régression linéaire descriptive. Toute alerte doit être confirmée par contrôle du capteur, contexte météo/chantier et inspection de l'ouvrage."
  };
}

function calcStruct(raw: Record<string, unknown>) {
  const span=n(raw.span), width=n(raw.tributaryWidth), G=n(raw.deadLoad), Q=n(raw.liveLoad), N=n(raw.serviceAxial), B=n(raw.footingB), L=n(raw.footingL);
  if(span<=0||width<=0||B<=0||L<=0) throw new Error("Géométrie invalide.");
  const ulsArea=1.35*G+1.5*Q, serviceArea=G+Q, ulsLine=ulsArea*width, serviceLine=serviceArea*width;
  return {
    area_loads_kPa:{service:round(serviceArea,2),uls:round(ulsArea,2)},
    line_loads_kN_per_m:{service:round(serviceLine,2),uls:round(ulsLine,2)},
    simple_support_reaction_kN:{service:round(serviceLine*span/2,1),uls:round(ulsLine*span/2,1)},
    footing_service_pressure_kPa:round(N/(B*L),1),
    engineering_note:"Combinaison ULS simplifiée 1.35Gk + 1.5Qk. Adapter aux catégories d'actions, combinaisons Eurocodes et modèle structurel réel."
  };
}

function calcEnviro(raw: Record<string, unknown>) {
  const risks=lines(raw.risks).map((line)=>{const [hazard,p,s,control]=line.split(";"); const P=Math.min(Math.max(n(p),1),5), S=Math.min(Math.max(n(s),1),5), C=Math.min(Math.max(n(control),0),100); const score=P*S*(1-C/100); const level=score>=12?"critique":score>=6?"élevé":score>=3?"modéré":"faible"; return {hazard,probability:P,severity:S,control_pct:C,residual_score:round(score,2),level};});
  if(!risks.length) throw new Error("Ajoutez au moins un risque.");
  return {risks:[...risks].sort((a,b)=>b.residual_score-a.residual_score), highest_residual_score:round(Math.max(...risks.map(r=>r.residual_score)),2), engineering_note:"Matrice interne de priorisation. Vérifier en parallèle les prescriptions réglementaires, ICPE/IOTA, déchets, eau et contraintes locales applicables."};
}

function calcHydro(raw: Record<string, unknown>) {
  const Q=n(raw.Q), L=n(raw.length), A=n(raw.area), dh=n(raw.headLoss), pump=n(raw.pumpQ), s=n(raw.drawdown), r=n(raw.radius), rw=n(raw.wellRadius), b=n(raw.aquiferThickness);
  if(L<=0||A<=0||dh<=0) throw new Error("Paramètres Darcy invalides.");
  const k=Q*L/(A*dh);
  let T:null|number=null, kThiem:null|number=null;
  if(pump>0&&s>0&&r>rw&&rw>0){T=pump*Math.log(r/rw)/(2*Math.PI*s); if(b>0) kThiem=T/b;}
  return {darcy_permeability_m_s:round(k,9), thiem_transmissivity_m2_s:T===null?null:round(T,9), thiem_equivalent_k_m_s:kThiem===null?null:round(kThiem,9), engineering_note:"Résultats valables sous hypothèses de milieu homogène et conditions d'essai compatibles. Vérifier géométrie, régime permanent/transitoire, anisotropie et limites hydrauliques."};
}

function calcPollu(raw: Record<string, unknown>) {
  const c=n(raw.concentration), threshold=n(raw.threshold), rho=n(raw.soilDensity), volume=n(raw.volume); if(threshold<=0||rho<=0||volume<=0) throw new Error("Paramètres de comparaison invalides.");
  const soilMassKg=rho*volume*1000; const contaminantKg=c*soilMassKg/1e6; const ratio=c/threshold;
  return {substance:String(raw.substance??"Substance"), concentration_mg_kg:round(c,2), project_comparison_value_mg_kg:round(threshold,2), comparison_ratio:round(ratio,3), indicative_soil_mass_t:round(soilMassKg/1000,1), indicative_contaminant_mass_kg:round(contaminantKg,2), screening_status:ratio>1?"au-dessus de la valeur de comparaison":ratio===1?"égal à la valeur de comparaison":"au-dessous de la valeur de comparaison", engineering_note:"Calcul de masse indicatif et comparaison de screening. L'acceptabilité dépend des usages, voies d'exposition, fonds géochimiques et filières de gestion."};
}

/* M10–M20 : moteurs analytiques indépendants, non validés normativement.
 * Les valeurs manquantes ou non physiques sont rejetées, jamais remplacées par zéro. */
type AdvancedInput = Record<string, unknown>;
const GW = 9.81;
const rad = (a: number) => a * Math.PI / 180;
const ratio = (a: number,b: number) => b > 0 ? round(a/b,4) : null;
function requiredNumber(value: unknown, label: string, min=-Infinity, max=Infinity, strictMin=false): number {
  if ((typeof value !== "number" && typeof value !== "string") || String(value).trim()==="") throw new Error(label+" : valeur obligatoire.");
  const x = Number(String(value).trim().replace(",","."));
  if(!Number.isFinite(x)||x<min||x>max||(strictMin&&x===min)) throw new Error(label+" : valeur hors domaine.");
  return x;
}
function num(r:AdvancedInput,key:string,min=-Infinity,max=Infinity,strictMin=false) {
  return requiredNumber(r[key],key,min,max,strictMin);
}
function inputRows(r:AdvancedInput,key:string,count:number): string[][] {
  const value=r[key];
  if(typeof value!=="string"||!value.trim()||value.length>100000) throw new Error("Série obligatoire ou trop volumineuse : "+key);
  const rows=value.trim().split(/\r?\n/).filter(x=>x.trim()).map(x=>x.split(";").map(y=>y.trim()));
  if(rows.length>500||rows.some(x=>x.length!==count||x.some(y=>!y))) throw new Error("Format invalide : "+key+" ("+count+" colonnes attendues).");
  return rows;
}
function advanced<T extends Record<string,unknown>>(method:string,limits:string,outputs:T) {
  return {method,calculation_scope:"Pré-dimensionnement analytique ; revue indépendante requise",...outputs,engineering_note:limits};
}
function calcEarthPressure(r:AdvancedInput) {
  const H=num(r,"H",0,1000,true), phi=num(r,"phi",0,50), gd=num(r,"gammaDry",0,40,true), gs=num(r,"gammaSat",GW,40,true), z=num(r,"waterDepth",0,10000), q=num(r,"q",0,100000);
  if(gs<gd) throw new Error("Le poids volumique saturé doit être au moins égal au poids volumique hors nappe.");
  const ka=(1-Math.sin(rad(phi)))/(1+Math.sin(rad(phi))), kp=1/ka,k0=1-Math.sin(rad(phi));
  const points=[0,...(z>0&&z<H?[z]:[]),H];
  const effective=(d:number)=>gd*Math.min(d,z)+(gs-GW)*Math.max(d-z,0)+q;
  const water=(d:number)=>GW*Math.max(d-z,0);
  const resultant=(K:number)=>{
    let F=0,M=0,Fwater=0;
    for(let i=1;i<points.length;i++){
      const a=points[i-1],b=points[i],h=b-a,p1=K*effective(a)+water(a),p2=K*effective(b)+water(b);
      const f=h*(p1+p2)/2;
      F+=f;M+=f*(H-a)-h*h*(p1+2*p2)/6;
      Fwater+=h*(water(a)+water(b))/2;
    }
    return {force_total_kN_m:round(F,4),water_force_kN_m:round(Fwater,4),moment_about_base_kNm_m:round(M,4),application_above_base_m:ratio(M,F)};
  };
  return advanced("Rankine / Jaky, contraintes effectives et pression hydrostatique","Butée théorique, mobilisation non démontrée ; vérifier conditions de drainage, déformations et dimensionnement de l'écran.",{Ka:round(ka,5),Kp:round(kp,5),K0_NC:round(k0,5),diagram:points.map(d=>({depth_m:d,effective_vertical_kPa:round(effective(d),4),water_kPa:round(water(d),4),active_total_kPa:round(ka*effective(d)+water(d),4),passive_total_kPa:round(kp*effective(d)+water(d),4),at_rest_total_kPa:round(k0*effective(d)+water(d),4)})),active:resultant(ka),passive_theoretical:resultant(kp),at_rest_NC:resultant(k0)});
}
function calcDeepFoundations(r:AdvancedInput) {
  const D=num(r,"D",0,10,true), Dt=num(r,"tipDiameter",0,10,true), qb=num(r,"qb",0,100000), N=num(r,"NEd",0,1e8,true), drag=num(r,"drag",0,1e8);
  const layers=inputRows(r,"layers",3).map(([name,h,qs])=>{
    const thickness=requiredNumber(h,"Épaisseur",0,1000,true), shear=requiredNumber(qs,"qs de calcul",0,100000);
    return {name,thickness_m:thickness,qs_design_kPa:shear,shaft_resistance_kN:Math.PI*D*thickness*shear};
  });
  const Rs=layers.reduce((s,x)=>s+x.shaft_resistance_kN,0), Rb=Math.PI*Dt*Dt/4*qb,R=Rs+Rb;
  return advanced("Somme des résistances de calcul de fût et de pointe","Les résistances unitaires doivent être justifiées indépendamment ; exclusion des zones de frottement négatif du fût résistant ; contrôles ELS, structure, groupe et exécution distincts.",{embedded_length_m:round(layers.reduce((s,x)=>s+x.thickness_m,0)),layers:layers.map(l=>({...l,shaft_resistance_kN:round(l.shaft_resistance_kN,4)})),shaft_design_resistance_kN:round(Rs,4),tip_design_resistance_kN:round(Rb,4),total_design_resistance_kN:round(R,4),total_design_action_kN:round(N+drag,4),utilization:ratio(N+drag,R),indicative_balance:R>=N+drag?"Résistance renseignée supérieure ou égale à l'action":"Résistance renseignée insuffisante"});
}
function calcSettlement(r:AdvancedInput) {
  const layers=inputRows(r,"layers",6).map(([name,h,m,ds,cv,hdr])=>{
    const H=requiredNumber(h,"Épaisseur",0,1000,true), M=requiredNumber(m,"Module œdométrique",0,1e6,true), stress=requiredNumber(ds,"Accroissement de contrainte",0,1e6), Cv=requiredNumber(cv,"cv",0,1,true), Hd=requiredNumber(hdr,"Chemin de drainage",0,H,true);
    if(Hd<H/2) throw new Error("Chemin de drainage inférieur à H/2 : subdiviser la couche si drainage interne.");
    return {name,thickness_m:H,modulus_MPa:M,stress_increment_kPa:stress,cv_m2_s:Cv,drainage_path_m:Hd,settlement_mm:stress*H/M,t90_days:0.848*Hd*Hd/Cv/86400};
  });
  return advanced("Compression 1D linéaire et Tv90 = 0,848 (Terzaghi)","Temps t90 distincts par couche, non sommables ; pas de calcul du taux de consolidation global, du fluage, de tassements différentiels ni de gonflement.",{layers:layers.map(x=>({...x,settlement_mm:round(x.settlement_mm,4),t90_days:round(x.t90_days,4)})),total_primary_settlement_mm:round(layers.reduce((s,x)=>s+x.settlement_mm,0),4)});
}
function calcBishop(r:AdvancedInput) {
  const slices=inputRows(r,"slices",6).map(([b,w,a,u,phi,c])=>{
    const width=requiredNumber(b,"Largeur",0,1000,true), W=requiredNumber(w,"Poids",0,1e8,true), alpha=requiredNumber(a,"Angle de base",-80,80), pore=requiredNumber(u,"Pression interstitielle",0,1e6), friction=requiredNumber(phi,"Frottement",0,50), cohesion=requiredNumber(c,"Cohésion",0,1e6);
    if(W-pore*width<0) throw new Error("W-u*b négatif : hypothèses incompatibles.");
    return {width,W,alpha,pore,friction,cohesion};
  });
  if(slices.length<3) throw new Error("Au moins trois tranches nécessaires.");
  const driving=slices.reduce((s,x)=>s+x.W*Math.sin(rad(x.alpha)),0);
  if(driving<=0) throw new Error("Moment moteur net non positif : vérifier le sens de glissement.");
  let F=1.5,iteration=0,converged=false;
  for(let i=0;i<200;i++){
    let sum=0;
    for(const x of slices){
      const a=rad(x.alpha), t=Math.tan(rad(x.friction)), m=Math.cos(a)+Math.sin(a)*t/F;
      if(m<=1e-8) throw new Error("Dénominateur Bishop incompatible avec les hypothèses.");
      sum+=(x.cohesion*x.width+(x.W-x.pore*x.width)*t)/m;
    }
    const next=sum/driving;
    if(!Number.isFinite(next)||next<=0) throw new Error("Facteur de sécurité non physique.");
    iteration=i+1;
    if(Math.abs(next-F)<=1e-8*Math.max(1,next)){F=next;converged=true;break;}
    F=next;
  }
  if(!converged) throw new Error("Bishop : absence de convergence, contrôle indépendant nécessaire.");
  return advanced("Bishop simplifié, surface circulaire prescrite","Une seule surface, sans recherche critique, sans séisme ni renforcement. Vérifier géométrie, pressions, signes et comparaison indépendante.",{slice_count:slices.length,iterations:iteration,driving_sum_kN_m:round(driving,4),factor_of_safety:round(F,5),surface_search_performed:false,slices});
}
function calcLab(r:AdvancedInput) {
  const wl=num(r,"wL",0,500,true), wp=num(r,"wP",0,500), w=num(r,"w",0,1000), vbs=num(r,"vbs",0,100);
  if(wp>wl) throw new Error("Limite de plasticité supérieure à la limite de liquidité.");
  const ip=wl-wp;
  return advanced("Indices d'Atterberg","Aucune classe GTR ou cause RGA automatique ; pour un sol non plastique, indices de liquidité et consistance non définis.",{liquid_limit_pct:wl,plastic_limit_pct:wp,water_content_pct:w,plasticity_index_pct:round(ip,4),liquidity_index:ip>0?round((w-wp)/ip,4):null,consistency_index:ip>0?round((wl-w)/ip,4):null,vbs_g_100g:vbs});
}
function calcRock(r:AdvancedInput) {
  const W=num(r,"W",0,1e10,true), a=rad(num(r,"dip",0,89,true)), p=rad(num(r,"phi",0,60)), c=num(r,"c",0,1e6), A=num(r,"area",0,1e8,true), U=num(r,"U",0,1e10);
  const normal=W*Math.cos(a)-U, drive=W*Math.sin(a);
  if(normal<=0) throw new Error("Contact effectif perdu : modèle de glissement plan invalide.");
  const resistance=c*A+normal*Math.tan(p);
  return advanced("Équilibre limite plan Mohr-Coulomb","Vérifier la cinématique structurale et l'eau dans les fissures ; pas de stabilité des coins, basculement ou ancrage.",{effective_normal_kN:round(normal,4),driving_kN:round(drive,4),resistance_kN:round(resistance,4),factor_of_safety:ratio(resistance,drive)});
}
function calcGradient(r:AdvancedInput) {
  const gs=num(r,"gammaSat",GW,40,true), dh=num(r,"dh",0,10000), L=num(r,"L",0,10000,true);
  const i=dh/L,ic=(gs-GW)/GW;
  return advanced("Gradient critique théorique du sol saturé sans cohésion","Indicateur 1D de boulance, ne vaut pas vérification de renard ou soulèvement hydraulique.",{upward_gradient:round(i,6),critical_gradient:round(ic,6),gradient_ratio:ratio(i,ic),factor_of_safety:ratio(ic,i),gradient_reaches_critical:i>=ic});
}
function calcContact(r:AdvancedInput) {
  const B=num(r,"B",0,1000,true), L=num(r,"L",0,1000,true), N=num(r,"N",0,1e10,true), ML=num(r,"ML",-1e10,1e10), MB=num(r,"MB",-1e10,1e10);
  const eB=ML/N,eL=MB/N, Be=B-2*Math.abs(eB),Le=L-2*Math.abs(eL);
  if(Be<=0||Le<=0) throw new Error("Résultante hors emprise de la semelle.");
  const q=N/(B*L), k=6*Math.abs(eB)/B+6*Math.abs(eL)/L, full=k<=1+1e-12;
  return advanced("Pression élastique linéaire biaxiale ; aire effective B' L'","Contraintes élastiques seulement si contact intégral ; aire effective indicative, non distribution réelle en contact partiel.",{eccentricity_B_m:round(eB,5),eccentricity_L_m:round(eL,5),full_contact:full,kern_utilization:round(k,5),mean_gross_kPa:round(q,4),minimum_contact_kPa:full?round(Math.max(q*(1-k),0),4):null,maximum_contact_kPa:full?round(q*(1+k),4):null,effective_area_m2:round(Be*Le,5),indicative_effective_area_pressure_kPa:round(N/(Be*Le),4)});
}
function calcReinforcement(r:AdvancedInput) {
  const T=num(r,"T",0,1e8,true), Rd=num(r,"Rd",0,1e8,true), L=num(r,"Le",0,1000,true), tau=num(r,"tau",0,1e6);
  const pull=2*L*tau,R=Math.min(Rd,pull);
  return advanced("Arrachement d'une nappe sur deux interfaces uniformes","Valeurs de calcul à justifier ; pas de stabilité de massif, de liaison, de fluage ou de rupture composite.",{tension_design_resistance_kN_m:Rd,pullout_design_resistance_kN_m:round(pull,4),governing_resistance_kN_m:round(R,4),design_demand_kN_m:T,utilization:ratio(T,R),indicative_balance:R>=T?"Résistance renseignée supérieure ou égale à l'action":"Résistance renseignée insuffisante"});
}
function calcTrough(r:AdvancedInput) {
  const A=num(r,"area",0,1e6,true), loss=num(r,"loss",0,100), i=num(r,"i",0,10000,true), x=num(r,"x",-1e6,1e6);
  const V=A*loss/100, S=V/(Math.sqrt(2*Math.PI)*i), sx=(d:number)=>S*Math.exp(-0.5*(d/i)**2), s=sx(x);
  return advanced("Cuvette transversale gaussienne, conservation du volume perdu","Profil empirique de champ libre ; vérifier paramètres, interaction bâti-sol et effets longitudinaux.",{volume_loss_m3_per_m:round(V,6),max_settlement_mm:round(S*1000,4),settlement_at_x_mm:round(s*1000,4),signed_slope_mm_per_m:round(-x/(i*i)*s*1000,4),profile:Array.from({length:25},(_,j)=>{const d=(j-12)*i/4;return {offset_m:round(d,5),settlement_mm:round(sx(d)*1000,4)};})});
}
function calcMenard(r:AdvancedInput) {
  const ple=num(r,"ple",0,100,true), kp=num(r,"kp",0,20,true), factor=num(r,"factor",1,100), qnet=num(r,"qnet",0,1e6);
  const ultimate=kp*ple*1000, R=ultimate/factor;
  return advanced("Contrôle algébrique de portance nette : kp × pl* équivalente","Facteur kp, pression équivalente et diviseur à justifier par l'ingénieur ; aucun calcul automatique de résistance normative ni tassement.",{net_ultimate_pressure_kPa:round(ultimate,4),indicative_net_resistance_kPa:round(R,4),net_design_pressure_kPa:qnet,utilization:ratio(qnet,R)});
}

/* M21–M23 : méthodes déterministes bornées, sans qualification métier.
   M21: sol homogène, pas de surcharge. M22: mur rigide. M23: poutre linéaire. */
function intInput(r:AdvancedInput,key:string,min:number,max:number) {
  const x=num(r,key,min,max);
  if(!Number.isInteger(x)) throw new Error(key+" : entier requis.");
  return x;
}
function calcSlopeSearch(r:AdvancedInput) {
  const terrain=inputRows(r,"terrain",2).map(([x,y])=>({x:requiredNumber(x,"Abscisse",-100000,100000),y:requiredNumber(y,"Altitude",-100000,100000)}));
  if(terrain.length<2||terrain.length>35||terrain.some((p,i)=>i>0&&p.x<=terrain[i-1].x)) throw new Error("Profil : 2 à 35 points, abscisses strictement croissantes.");
  const gd=num(r,"gamma",0,40,true),gs=num(r,"gammaSat",GW,40,true),phi=num(r,"phi",0,50),c=num(r,"c",0,1e6),water=num(r,"waterElevation",-100000,100000),floor=num(r,"minBase",-100000,100000);
  const grid=intInput(r,"grid",10,25),ns=intInput(r,"sliceCount",20,100),tanPhi=Math.tan(rad(phi));
  if(gs<gd) throw new Error("Poids volumique saturé inférieur au poids volumique hors nappe.");
  if(water>Math.min(...terrain.map(p=>p.y))) throw new Error("Nappe au-dessus d'une partie du terrain : écoulement/exfiltration non modélisés. Utiliser un modèle hydraulique adapté.");
  if(floor>=Math.min(...terrain.map(p=>p.y))) throw new Error("Altitude minimale des surfaces trop haute.");
  const xmin=terrain[0].x,xmax=terrain[terrain.length-1].x;
  if(xmax-xmin<1e-4) throw new Error("Profil trop court.");
  const ground=(x:number)=>{
    for(let i=1;i<terrain.length;i++) if(x<=terrain[i].x+1e-8){
      const a=terrain[i-1],b=terrain[i];return a.y+(b.y-a.y)*(x-a.x)/(b.x-a.x);
    }
    return terrain[terrain.length-1].y;
  };
  const endpoints=Array.from(new Set([...terrain.map(p=>p.x),...Array.from({length:grid},(_,i)=>xmin+(xmax-xmin)*i/(grid-1))])).sort((a,b)=>a-b);
  if(endpoints.length>60) throw new Error("Trop de positions de recherche.");
  type Point={x:number;y:number};
  type Slice={x_m:number;width_m:number;ground_m:number;base_m:number;weight_kN_m:number;alpha_deg:number;pore_kPa:number};
  type Candidate={F:number;ordinary:number;center:Point;radius:number;start:Point;end:Point;arc:Point[];slices:Slice[];iterations:number};
  let best:Candidate|null=null,attempted=0,admissible=0,nonconvergent=0;
  for(let i=0;i<endpoints.length-1;i++) for(let j=i+1;j<endpoints.length;j++){
    const x1=endpoints[i],x2=endpoints[j],y1=ground(x1),y2=ground(x2),dx=x2-x1,dy=y2-y1;
    if(dy>=-1e-6||dx<(xmax-xmin)/Math.max(grid,10))continue;
    const chord=Math.hypot(dx,dy);
    for(const f of [.15,.3,.5,.75,1,1.5,2,3]){
      attempted++;
      const cx=(x1+x2)/2-dy*f,cy=(y1+y2)/2+dx*f,R=Math.hypot(chord/2,chord*f);
      if(cy<=Math.max(y1,y2)||Math.abs(x1-cx)>=R||Math.abs(x2-cx)>=R)continue;
      const base=(x:number)=>cy-Math.sqrt(Math.max(0,R*R-(x-cx)*(x-cx)));
      if(Math.abs(base(x1)-y1)>1e-5||Math.abs(base(x2)-y2)>1e-5)continue;
      // The lower circular arc is convex: testing all terrain vertices and endpoints
      // ensures it stays below each straight terrain segment. Test its exact minimum.
      const breaks=[x1,...terrain.map(p=>p.x).filter(x=>x>x1&&x<x2),x2];
      if(breaks.some(x=>base(x)>ground(x)+1e-7)||base(Math.min(x2,Math.max(x1,cx)))<floor)continue;
      const cuts=Array.from(new Set([...breaks,...Array.from({length:ns+1},(_,k)=>x1+dx*k/ns)])).sort((a,b)=>a-b);
      const slices:Slice[]=[];let driving=0,ordinaryRes=0,maxThickness=0,valid=true;
      for(let k=1;k<cuts.length;k++){
        const a=cuts[k-1],b=cuts[k],width=b-a;if(width<1e-8)continue;
        const x=(a+b)/2,g=ground(x),z=base(x),h=g-z;
        if(h<=0){valid=false;break;}
        maxThickness=Math.max(maxThickness,h);
        const alpha=-Math.atan2(x-cx,Math.sqrt(Math.max(0,R*R-(x-cx)*(x-cx))));
        if(Math.abs(alpha)>rad(80)){valid=false;break;}
        const sat=Math.max(0,Math.min(h,water-z)),W=width*(gd*(h-sat)+gs*sat),u=GW*Math.max(0,water-z);
        if(W-u*width<0){valid=false;break;}
        driving+=W*Math.sin(alpha);
        ordinaryRes+=c*width/Math.cos(alpha)+(W*Math.cos(alpha)-u*width/Math.cos(alpha))*tanPhi;
        slices.push({x_m:x,width_m:width,ground_m:g,base_m:z,weight_kN_m:W,alpha_deg:alpha*180/Math.PI,pore_kPa:u});
      }
      if(!valid||driving<=1e-8||ordinaryRes<=0||maxThickness<.05||slices.length<3)continue;
      let F=1.5,iterations=0,ok=false;
      for(let iteration=1;iteration<=100;iteration++){
        let sum=0;valid=true;
        for(const s of slices){
          const a=rad(s.alpha_deg),m=Math.cos(a)+Math.sin(a)*tanPhi/F;
          if(m<=1e-8){valid=false;break;}
          sum+=(c*s.width_m+(s.weight_kN_m-s.pore_kPa*s.width_m)*tanPhi)/m;
        }
        if(!valid)break;
        const next=sum/driving;
        if(!Number.isFinite(next)||next<=0)break;
        iterations=iteration;
        if(Math.abs(next-F)<=1e-7*Math.max(1,next)){F=next;ok=true;break;}
        F=next;
      }
      if(!ok){nonconvergent++;continue;}
      admissible++;
      if(!best||F<best.F)best={F,ordinary:ordinaryRes/driving,center:{x:cx,y:cy},radius:R,start:{x:x1,y:y1},end:{x:x2,y:y2},arc:Array.from({length:81},(_,k)=>{const x=x1+dx*k/80;return {x,y:base(x)};}),slices,iterations};
    }
  }
  if(!best)throw new Error("Aucune surface admissible convergente : élargir le profil et/ou le domaine de recherche, vérifier la nappe et les paramètres.");
  return advanced("Bishop simplifié, recherche discrète de cercles ; Fellenius sur la même surface","Minimum parmi les surfaces testées seulement. Fellenius est un contrôle indicatif, non une qualification indépendante. Refaire le calcul avec domaine et maillage affinés ; sol homogène, aucune surcharge, ni séisme ni renfort.",{
    minimum_tested_bishop:round(best.F,6),fellenius_same_surface:round(best.ordinary,6),candidate_count:attempted,converged_surface_count:admissible,nonconvergent_surface_count:nonconvergent,search_positions:endpoints.length,minimum_slice_count:ns,critical_surface:{center:best.center,radius_m:round(best.radius,5),start:best.start,end:best.end,arc:best.arc},terrain,water_elevation_m:water,minimum_base_elevation_m:floor,iterations:best.iterations,slices:best.slices,global_minimum_guaranteed:false
  });
}
function calcGabionWall(r:AdvancedInput) {
  const courses=inputRows(r,"courses",3).map(([b,h,g])=>({width:requiredNumber(b,"Largeur",0,100,true),height:requiredNumber(h,"Hauteur",0,30,true),gamma:requiredNumber(g,"Poids volumique apparent",0,40,true)}));
  if(courses.length>40||courses.some((s,i)=>i>0&&s.width>courses[i-1].width)) throw new Error("Lits : largeur non croissante du bas vers le haut, maximum 40.");
  const B=courses[0].width,H=courses.reduce((a,s)=>a+s.height,0),mu=num(r,"baseFriction",0,2),uplift=num(r,"heelUplift",0,1e5),qRd=num(r,"qResistance",0,1e6,true);
  const earth=calcEarthPressure({...r,H});
  const force=earth.active.force_total_kN_m,moment=earth.active.moment_about_base_kNm_m;
  let y=0,W=0,MW=0;
  const geometry=courses.map(s=>{
    const weight=s.width*s.height*s.gamma,xc=B-s.width/2,offset=B-s.width;
    const result={x_m:offset,y_m:y,width_m:s.width,height_m:s.height,weight_kN_m:round(weight,5),centroid_x_m:xc};
    W+=weight;MW+=weight*xc;y+=s.height;return result;
  });
  const U=.5*uplift*B, MU=U*2*B/3,N=W-U;
  if(N<=0)throw new Error("Soulèvement : aucune compression nette à la base.");
  const x=(MW-MU-moment)/N;
  if(x<=0||x>=B)throw new Error("Résultante hors emprise : équilibre du mur non assuré.");
  const e=B/2-x,full=Math.abs(e)<=B/6+1e-10;
  const contact=full?B:3*Math.min(x,B-x);
  const qmax=full?N/B*(1+6*Math.abs(e)/B):2*N/contact,qmin=full?Math.max(0,N/B*(1-6*Math.abs(e)/B)):0;
  return advanced("Équilibre plan du mur rigide par lits ; Rankine et contact sans traction","Rapports globaux indicatifs seulement ; pressions de contact selon résultante verticale et contact unilatéral rigide. Pas de contrôle interne des cages ni des joints, ni justification de stabilité générale.",{
    height_m:H,base_width_m:B,weight_kN_m:round(W,5),uplift_force_kN_m:round(U,5),effective_vertical_force_kN_m:round(N,5),active_force_kN_m:force,active_moment_kNm_m:moment,sliding_resistance_kN_m:round(mu*N,5),sliding_ratio:ratio(mu*N,force),overturning_moment_ratio:ratio(MW,MU+moment),resultant_from_toe_m:round(x,5),full_contact:full,contact_width_m:round(contact,5),q_min_kPa:round(qmin,5),q_max_kPa:round(qmax,5),bearing_utilization:ratio(qmax,qRd),geometry,pressure_diagram:earth.diagram
  });
}
function solveLinear(A:number[][],rhs:number[]) {
  // Partial pivoting and explicit numerical singularity check.
  const n=rhs.length,M=A.map((row,i)=>[...row,rhs[i]]);
  const matrixScale=Math.max(...A.map(row=>Math.max(...row.map(Math.abs))));
  if(!Number.isFinite(matrixScale)||matrixScale<=0)throw new Error("Matrice de rigidité invalide.");
  for(let k=0;k<n;k++){
    let p=k;
    for(let i=k+1;i<n;i++)if(Math.abs(M[i][k])>Math.abs(M[p][k]))p=i;
    if(Math.abs(M[p][k])<1e-13*matrixScale)throw new Error("Matrice singulière ou mal conditionnée : revoir unités, rigidités et maillage.");
    [M[k],M[p]]=[M[p],M[k]];
    for(let i=k+1;i<n;i++){
      const factor=M[i][k]/M[k][k];M[i][k]=0;
      for(let j=k+1;j<=n;j++)M[i][j]-=factor*M[k][j];
    }
  }
  const u=Array(n).fill(0) as number[];
  for(let i=n-1;i>=0;i--){
    let v=M[i][n];for(let j=i+1;j<n;j++)v-=M[i][j]*u[j];u[i]=v/M[i][i];
    if(!Number.isFinite(u[i]))throw new Error("Solution non finie.");
  }
  return u;
}
function calcElasticScreen(r:AdvancedInput,multipleSupports=false) {
  const L=num(r,"length",.1,1000),d=num(r,"excavationDepth",0,L),EI=num(r,"EI",.001,1e12),q0=num(r,"qHead",-1e6,1e6),qL=num(r,"qToe",-1e6,1e6),k=num(r,"k",0,1e9),kh=num(r,"kHead",0,1e9),nel=intInput(r,"elements",8,60);
  const supports=multipleSupports?inputRows(r,"supports",4).map(([name,x,k,settlement])=>({name,depth:requiredNumber(x,"Profondeur d'appui",0,L),k:requiredNumber(k,"Raideur d'appui",0,1e10,true),offset:requiredNumber(settlement,"Déplacement imposé (mm)",-100000,100000)/1000})):[];
  if(supports.length>12||supports.some(s=>s.depth>=L-1e-7*L)||new Set(supports.map(s=>s.name)).size!==supports.length||new Set(supports.map(s=>s.depth)).size!==supports.length)throw new Error("Appuis : 12 maximum, positions et identifiants distincts, aucun appui au pied encastré.");
  // Align nodes on the spring zone and each discrete support.
  const nodes=[...Array.from({length:nel+1},(_,i)=>L*i/nel),d,...supports.map(s=>s.depth)].sort((a,b)=>a-b).filter((x,i,a)=>i===0||x-a[i-1]>1e-9);
  const nd=2*nodes.length,K=Array.from({length:nd},()=>Array(nd).fill(0) as number[]),f=Array(nd).fill(0) as number[];
  const pressure=(x:number)=>q0+(qL-q0)*x/L;
  const elems:{ids:number[];beam:number[][];spring:number[][];load:number[];h:number}[]=[];
  for(let e=0;e<nodes.length-1;e++){
    const x=nodes[e],z=nodes[e+1],h=z-x,a=pressure(x),b=pressure(z),h2=h*h,ids=[2*e,2*e+1,2*e+2,2*e+3];
    if(h<1e-7*L)throw new Error("Élément trop court : modifier le maillage ou la cote d'excavation.");
    const beam=[[12,6*h,-12,6*h],[6*h,4*h2,-6*h,2*h2],[-12,-6*h,12,-6*h],[6*h,2*h2,-6*h,4*h2]].map(row=>row.map(v=>EI*v/(h*h*h)));
    const ke=x>=d-1e-9?k:0;
    const spring=[[156,22*h,54,-13*h],[22*h,4*h2,13*h,-3*h2],[54,13*h,156,-22*h],[-13*h,-3*h2,-22*h,4*h2]].map(row=>row.map(v=>ke*h*v/420));
    const load=[h*(7*a+3*b)/20,h2*(3*a+2*b)/60,h*(3*a+7*b)/20,-h2*(2*a+3*b)/60];
    for(let i=0;i<4;i++){f[ids[i]]+=load[i];for(let j=0;j<4;j++)K[ids[i]][ids[j]]+=beam[i][j]+spring[i][j];}
    elems.push({ids,beam,spring,load,h});
  }
  K[0][0]+=kh;
  const supportNodes=supports.map(s=>({...s,index:2*nodes.findIndex(x=>Math.abs(x-s.depth)<1e-8)}));
  for(const s of supportNodes){if(s.index<0)throw new Error("Nœud d'appui introuvable.");K[s.index][s.index]+=s.k;f[s.index]+=s.k*s.offset;}
  // Fixed translation and rotation at the toe.
  const free=nd-2,sol=solveLinear(K.slice(0,free).map(row=>row.slice(0,free)),f.slice(0,free)),u=[...sol,0,0];
  const residual=K.map((row,i)=>row.reduce((s,v,j)=>s+v*u[j],0)-f[i]);
  let springForce=0,springMoment=0,maxMoment=0,maxShear=0;
  const momentDiagram:{depth_m:number;moment_kNm:number;shear_kN:number}[]=[];
  for(let e=0;e<elems.length;e++){
    const el=elems[e],ue=el.ids.map(i=>u[i]),spr=el.spring.map(row=>row.reduce((s,v,j)=>s+v*ue[j],0));
    springForce+=spr[0]+spr[2];
    springMoment+=spr[0]*nodes[e]+spr[1]+spr[2]*nodes[e+1]+spr[3];
    // Internal section forces from the element equilibrium end actions.
    const end=el.beam.map((row,i)=>row.reduce((s,v,j)=>s+v*ue[j],0)+spr[i]-el.load[i]);
    maxMoment=Math.max(maxMoment,Math.abs(end[1]),Math.abs(end[3]));maxShear=Math.max(maxShear,Math.abs(end[0]),Math.abs(end[2]));
    if(e===0||supportNodes.some(s=>s.index===el.ids[0]))momentDiagram.push({depth_m:nodes[e],moment_kNm:round(-end[1],5),shear_kN:round(-end[0],5)});
    momentDiagram.push({depth_m:nodes[e+1],moment_kNm:round(end[3],5),shear_kN:round(end[2],5)});
  }
  const totalLoad=L*(q0+qL)/2,loadMoment=L*L*(q0+2*qL)/6,headReaction=-kh*u[0],toeReaction=residual[free],toeMoment=residual[free+1];
  const supportReactions=supportNodes.map(s=>({name:s.name,depth_m:s.depth,stiffness_kN_m:s.k,imposed_displacement_mm:s.offset*1000,displacement_mm:u[s.index]*1000,reaction_kN:-s.k*(u[s.index]-s.offset)}));
  const supportF=supportReactions.reduce((a,s)=>a+s.reaction_kN,0),supportM=supportReactions.reduce((a,s)=>a+s.reaction_kN*s.depth_m,0);
  const forceResidual=totalLoad-springForce+headReaction+toeReaction+supportF,momentResidual=loadMoment-springMoment+toeReaction*L+toeMoment+supportM;
  const forceScale=Math.max(1,Math.abs(totalLoad),Math.abs(springForce),Math.abs(headReaction),Math.abs(toeReaction),...supportReactions.map(s=>Math.abs(s.reaction_kN)));
  const momentScale=Math.max(1,Math.abs(loadMoment),Math.abs(springMoment),Math.abs(toeReaction*L),Math.abs(toeMoment),...supportReactions.map(s=>Math.abs(s.reaction_kN*s.depth_m)));
  if(Math.abs(forceResidual)>1e-5*forceScale||Math.abs(momentResidual)>1e-5*momentScale)throw new Error("Équilibre numérique non satisfait.");
  const displacements=nodes.map((x,i)=>({depth_m:x,displacement_mm:round(u[2*i]*1000,6),rotation_rad:round(u[2*i+1],8),line_load_kN_m:pressure(x)}));
  return advanced("Poutre Euler-Bernoulli, éléments Hermite, fondation Winkler linéaire, pied encastré","Appuis et pressions imposés : ne justifie ni fiche ni résistance au sol. Contrôler rigidité, pressions, conditions limites, convergence de maillage et résistance de section.",{
    support_reactions:supportReactions.map(s=>({...s,reaction_kN:round(s.reaction_kN,5),displacement_mm:round(s.displacement_mm,6)})),element_count:elems.length,head_displacement_mm:displacements[0].displacement_mm,maximum_nodal_displacement_mm:round(Math.max(...nodes.map((_,i)=>Math.abs(u[2*i])))*1000,6),maximum_nodal_moment_kNm:round(maxMoment,5),maximum_nodal_shear_kN:round(maxShear,5),toe_reaction_kN:round(toeReaction,5),toe_reaction_moment_kNm:round(toeMoment,5),head_spring_reaction_kN:round(headReaction,5),force_equilibrium_residual_kN:round(forceResidual,8),moment_equilibrium_residual_kNm:round(momentResidual,8),excavation_depth_m:d,length_m:L,displacements,moment_diagram:momentDiagram
  });
}

/* M24–M29 : modèles bornés, paramètres de calcul explicites, sans qualification métier. */
function calcMicropilePro(r:AdvancedInput) {
  const D=num(r,"D",.001,10),Dt=num(r,"tipDiameter",.001,10),qb=num(r,"qb",0,1e6),N=num(r,"compression",0,1e9),drag=num(r,"drag",0,1e9),T=num(r,"tension",0,1e9),Rc=num(r,"compressionRd",0,1e9,true),Rt=num(r,"tensionRd",0,1e9,true),EI=num(r,"EI",.0001,1e10),L=num(r,"freeLength",.001,1000),K=num(r,"K",.01,10);
  const layers=inputRows(r,"layers",4).map(([name,h,c,t])=>{
    const length=requiredNumber(h,"Longueur",0,1000,true),qsC=requiredNumber(c,"qs compression",0,1e6),qsT=requiredNumber(t,"qs traction",0,1e6);
    return {name,length_m:length,qs_compression_kPa:qsC,qs_tension_kPa:qsT,compression_shaft_kN:Math.PI*D*length*qsC,tension_shaft_kN:Math.PI*D*length*qsT};
  });
  const shaftC=layers.reduce((s,x)=>s+x.compression_shaft_kN,0),shaftT=layers.reduce((s,x)=>s+x.tension_shaft_kN,0),tip=qb*Math.PI*Dt*Dt/4,geoC=shaftC+tip,geoT=shaftT,Pcr=Math.PI**2*EI/(K*L)**2,C=N+drag;
  return advanced("Résistances de calcul fournies ; charge critique Euler séparée","Euler est une borne idéale de charge critique, non une résistance de flambement de calcul. Vérifier interaction sol-structure, imperfections, corrosion, résistance de section, tassements, groupe, scellement et exécution. Le poids propre favorable en traction est omis.",{
    bonded_length_m:round(layers.reduce((s,x)=>s+x.length_m,0),5),layers:layers.map(l=>({...l,compression_shaft_kN:round(l.compression_shaft_kN,5),tension_shaft_kN:round(l.tension_shaft_kN,5)})),
    compression_action_kN:C,tension_action_kN:T,compression_geotechnical_Rd_kN:round(geoC,5),tension_geotechnical_Rd_kN:round(geoT,5),tip_Rd_kN:round(tip,5),compression_structural_Rd_kN:Rc,tension_structural_Rd_kN:Rt,
    compression_utilization_without_buckling:ratio(C,Math.min(geoC,Rc)),tension_utilization:ratio(T,Math.min(geoT,Rt)),compression_resistance_screen_insufficient:C>Math.min(geoC,Rc),tension_resistance_screen_insufficient:T>Math.min(geoT,Rt),
    euler_ideal_critical_load_kN:round(Pcr,5),compression_over_euler:ratio(C,Pcr),euler_limit_reached:C>=Pcr,buckling_design_check_completed:false
  });
}
function calcPileGroup(r:AdvancedInput) {
  const N=num(r,"N",-1e9,1e9),My=num(r,"My",-1e10,1e10),Mx=num(r,"Mx",-1e10,1e10);
  const piles=inputRows(r,"piles",6).map(([name,x,y,k,c,t])=>({name,x:requiredNumber(x,"x",-1000,1000),y:requiredNumber(y,"y",-1000,1000),k:requiredNumber(k,"Raideur",0,1e12,true),c:requiredNumber(c,"Rd compression",0,1e9),t:requiredNumber(t,"Rd traction",0,1e9)}));
  if(piles.length<3||piles.length>200||new Set(piles.map(p=>p.name)).size!==piles.length||new Set(piles.map(p=>p.x+";"+p.y)).size!==piles.length)throw new Error("Groupe : 3 à 200 pieux avec identifiants et positions distincts.");
  // Normalize coordinates for a better-conditioned symmetric 3x3 stiffness.
  const scale=Math.max(1,...piles.flatMap(p=>[Math.abs(p.x),Math.abs(p.y)])),K=Array.from({length:3},()=>[0,0,0]);
  const v=piles.map(p=>[1,p.x/scale,p.y/scale]);
  for(let n=0;n<piles.length;n++)for(let i=0;i<3;i++)for(let j=0;j<3;j++)K[i][j]+=piles[n].k*v[n][i]*v[n][j];
  const u=solveLinear(K,[N,My/scale,Mx/scale]);
  const records=piles.map((p,i)=>{
    const disp=v[i].reduce((s,a,j)=>s+a*u[j],0),force=p.k*disp,R=force>=0?p.c:p.t;
    return {name:p.name,x_m:p.x,y_m:p.y,displacement_mm:disp*1000,axial_force_kN:force,action:force>=0?"compression":"traction",Rd_kN:R,utilization:ratio(Math.abs(force),R),resistance_screen_insufficient:Math.abs(force)>R+1e-8};
  });
  const sum=records.reduce((a,p)=>[a[0]+p.axial_force_kN,a[1]+p.x_m*p.axial_force_kN,a[2]+p.y_m*p.axial_force_kN],[0,0,0]);
  const targets=[N,My,Mx],res=sum.map((s,i)=>s-targets[i]);
  if(res.some((x,i)=>Math.abs(x)>1e-6*Math.max(1,Math.abs(targets[i]),records.reduce((s,p)=>s+Math.abs(p.axial_force_kN)*(i===0?1:i===1?Math.abs(p.x_m):Math.abs(p.y_m)),0))))throw new Error("Équilibre du groupe non satisfait.");
  return advanced("Massif rigide, ressorts axiaux bilatéraux, équilibre N/My/Mx","Redistribution élastique uniquement. Les ressorts en traction supposent une liaison et une résistance justifiées ; aucune plastification, interaction du massif de sol ni rupture de bloc.",{
    pile_count:piles.length,origin_displacement_mm:round(u[0]*1000,6),slope_x:round(u[1]/scale,9),slope_y:round(u[2]/scale,9),maximum_compression_kN:round(Math.max(0,...records.map(p=>p.axial_force_kN)),5),maximum_tension_kN:round(Math.max(0,...records.map(p=>-p.axial_force_kN)),5),insufficient_pile_count:records.filter(p=>p.resistance_screen_insufficient).length,equilibrium_residual:[...res.map(x=>round(x,8))],piles:records.map(p=>({...p,displacement_mm:round(p.displacement_mm,6),axial_force_kN:round(p.axial_force_kN,5)}))
  });
}
function calcSoilNail(r:AdvancedInput) {
  const T=num(r,"T",0,1e9),D=num(r,"D",.001,10),L=num(r,"bondLength",0,1000,true),tau=num(r,"bondStress",0,1e6),Rt=num(r,"tendonRd",0,1e9),Rh=num(r,"headRd",0,1e9),angle=num(r,"inclination",0,89),s=num(r,"spacing",.01,100);
  const Rb=Math.PI*D*L*tau,R=Math.min(Rb,Rt,Rh),horizontal=T*Math.cos(rad(angle)),vertical=T*Math.sin(rad(angle));
  return advanced("Scellement cylindrique uniforme en traction : πD L τd","Les efforts et longueurs résistantes proviennent d'une analyse de stabilité indépendante. Un contrôle élémentaire de résistance ne justifie pas un ouvrage cloué.",{
    design_tension_kN:T,bond_Rd_kN:round(Rb,5),tendon_Rd_kN:Rt,head_Rd_kN:Rh,governing_Rd_kN:round(R,5),governing_check:R===Rb?"scellement":R===Rt?"tendon":"tête",utilization:ratio(T,R),resistance_screen_insufficient:T>R,horizontal_action_kN:round(horizontal,5),vertical_action_kN:round(vertical,5),horizontal_action_per_m_kN_m:round(horizontal/s,5),global_stability_checked:false
  });
}
function calcRigidRaft(r:AdvancedInput) {
  const B=num(r,"B",.1,1000),L=num(r,"L",.1,1000),N=num(r,"N",0,1e10,true),My=num(r,"My",-1e12,1e12),Mx=num(r,"Mx",-1e12,1e12),ks=num(r,"ks",.01,1e10),limit=num(r,"qLimit",0,1e9,true),nx=intInput(r,"nx",8,50),ny=intInput(r,"ny",8,50);
  // Normalized coordinates, generalized loads N, My/B, Mx/L.
  const dx=B/nx,dy=L/ny,A=dx*dy,k=ks*A,target=[N,My/B,Mx/L],cells=Array.from({length:nx*ny},(_,i)=>{const ix=i%nx,iy=Math.floor(i/nx);return {ix,iy,x:(ix+.5)*dx-B/2,y:(iy+.5)*dy-L/2,v:[1,(ix+.5)/nx-.5,(iy+.5)/ny-.5]};});
  if(Math.abs(My/N)>=B/2-dx/2||Math.abs(Mx/N)>=L/2-dy/2)throw new Error("Résultante hors du domaine des centres de cellules : équilibre discret impossible ou indéterminé. Affiner le maillage si pertinent.");
  const dot=(a:number[],b:number[])=>a.reduce((s,x,i)=>s+x*b[i],0);
  const stiffness=(active:typeof cells)=>{
    const K=Array.from({length:3},()=>[0,0,0]);
    for(const c of active)for(let i=0;i<3;i++)for(let j=0;j<3;j++)K[i][j]+=k*c.v[i]*c.v[j];
    return K;
  };
  const evaluate=(u:number[])=>{
    let energy=-dot(target,u),reaction=[0,0,0];
    const active:typeof cells=[];
    for(const c of cells){const z=dot(c.v,u);if(z<=0)continue;const F=k*z;energy+=.5*F*z;active.push(c);for(let i=0;i<3;i++)reaction[i]+=F*c.v[i];}
    return {energy,residual:reaction.map((x,i)=>x-target[i]),active};
  };
  let u=solveLinear(stiffness(cells),target),state=evaluate(u),converged=false,iterations=0;
  const scale=Math.max(1,N,Math.abs(target[1]),Math.abs(target[2]));
  for(let i=0;i<80;i++){
    iterations=i+1;if(Math.max(...state.residual.map(Math.abs))<=1e-9*scale){converged=true;break;}
    if(state.active.length<3)throw new Error("Contact discret insuffisant : revoir géométrie ou maillage.");
    const delta=solveLinear(stiffness(state.active),state.residual.map(x=>-x)),slope=dot(state.residual,delta);
    let alpha=1,accepted=false;
    for(let j=0;j<35;j++){
      const trial=u.map((x,k)=>x+alpha*delta[k]),next=evaluate(trial);
      if(next.energy<=state.energy+1e-4*alpha*slope+1e-12*Math.max(1,Math.abs(state.energy))){u=trial;state=next;accepted=true;break;}
      alpha/=2;
    }
    if(!accepted)throw new Error("Contact sans traction : recherche de pas non convergente.");
  }
  if(!converged)throw new Error("Contact sans traction : équilibre non convergent.");
  const rows=cells.map(c=>{const z=dot(c.v,u),q=ks*Math.max(0,z);return {ix:c.ix,iy:c.iy,x_m:c.x,y_m:c.y,displacement_mm:round(z*1000,6),pressure_kPa:round(q,6),in_contact:z>0};});
  const maxQ=Math.max(...rows.map(p=>p.pressure_kPa)),corner=[[-.5,-.5],[-.5,.5],[.5,-.5],[.5,.5]].map(([x,y])=>{const z=dot([1,x,y],u);return {x_m:x*B,y_m:y*L,displacement_mm:round(z*1000,6),pressure_kPa:round(ks*Math.max(0,z),6)};});
  const maxCorner=Math.max(...corner.map(c=>c.pressure_kPa));
  return advanced("Radier infiniment rigide, ressorts Winkler unilatéraux, Newton avec recherche de pas","Pressions nodales/cellulaires issues du modèle discret et extrapolation aux coins du plan rigide. Contrôler sensibilité au maillage et ks. Pas de flexion du radier, poinçonnement, tassement par couches ni justification normative.",{
    width_m:B,length_m:L,nx,ny,iterations,contact_fraction_cells:round(state.active.length/cells.length,6),origin_displacement_mm:round(u[0]*1000,6),slope_x:round(u[1]/B,9),slope_y:round(u[2]/L,9),maximum_cell_pressure_kPa:round(maxQ,6),maximum_corner_pressure_kPa:round(maxCorner,6),pressure_comparison_kPa:limit,corner_pressure_ratio:ratio(maxCorner,limit),equilibrium_residual_kN_kNm:[round(state.residual[0],8),round(state.residual[1]*B,8),round(state.residual[2]*L,8)],cells:rows,corners:corner
  });
}
function calcCptPro(r:AdvancedInput) {
  const a=num(r,"areaRatio",0,1,true),measurements=inputRows(r,"measurements",6);
  let prev=-1;
  const records=measurements.map(([depth,qc,fs,u2,sv,u0])=>{
    const z=requiredNumber(depth,"Profondeur",0,10000),q=requiredNumber(qc,"qc (MPa)",0,1000,true)*1000,f=requiredNumber(fs,"fs (kPa)",0,1e6),p=u2.toUpperCase()==="NA"?null:requiredNumber(u2,"u2 (kPa)",-1e6,1e6),sigma=requiredNumber(sv,"σv totale (kPa)",0,1e7),p0=requiredNumber(u0,"u0 (kPa)",-1e6,1e7);
    if(z<=prev)throw new Error("Profondeurs strictement croissantes, sans doublons.");prev=z;
    const qt=q+(p===null?0:p*(1-a)),net=qt-sigma,effective=sigma-p0;
    const Qt=net>0&&effective>0?net/effective:null,Fr=net>0?100*f/net:null,Bq=p!==null&&net>0?(p-p0)/net:null;
    const Ic=Qt!==null&&Fr!==null&&Fr>0?Math.hypot(3.47-Math.log10(Qt),Math.log10(Fr)+1.22):null;
    const flags:string[]=[];if(p===null)flags.push("CPT sans u2 : qt approximé par qc");if(effective<=0)flags.push("Contrainte effective non positive : Qt et Ic indisponibles");if(net<=0)flags.push("Résistance nette non positive : normalisation indisponible");if(f===0)flags.push("fs nul : Ic indisponible");if(qt<=0)flags.push("qt non physique : vérifier mesures");
    return {depth_m:z,qc_MPa:round(q/1000,6),qt_MPa:round(qt/1000,6),fs_kPa:f,u2_kPa:p,sigma_v_kPa:sigma,u0_kPa:p0,effective_vertical_kPa:round(effective,6),net_tip_kPa:round(net,6),Qt:Qt===null?null:round(Qt,6),Fr_pct:Fr===null?null:round(Fr,6),Bq:Bq===null?null:round(Bq,6),Ic_linear_normalization:Ic===null?null:round(Ic,6),flags};
  });
  return advanced("Correction qt = qc + (1-a)u2 ; paramètres normalisés Qt, Fr, Bq ; Ic à n=1","Référence : approche Qt–Fr décrite dans le guide CPT Robertson. Ic linéaire n'est pas Ic à Qtn variable, et ne distingue pas toutes les zones SBT. Vérifier mesures, étalonnage, saturation et contraintes ; pas de déduction lithologique ou de paramètres de dimensionnement automatiques.",{area_ratio:a,measurement_count:records.length,cptu_count:records.filter(p=>p.u2_kPa!==null).length,flagged_count:records.filter(p=>p.flags.length).length,normalized_index_count:records.filter(p=>p.Ic_linear_normalization!==null).length,records});
}

/* M30–M34 : solveurs élémentaires bornés et registres d'aide à la décision.
   Aucune qualification normative ou attribution causale automatique. */
type MeshNode={x:number;z:number};
type MeshTri={ids:[number,number,number];layer:number;area:number;b:number[];c:number[]};
type MeshLayer={name:string;h:number;p1:number;p2:number;nz:number};
type Mesh2D={nodes:MeshNode[];tris:MeshTri[];xs:number[];zs:number[];width:number;height:number;layers:MeshLayer[]};
type SparseMatrix=Map<number,number>[];
function meshLayers(r:AdvancedInput,kind:"elastic"|"hydraulic"):MeshLayer[]{
  const a=inputRows(r,"layers",5).map(([name,h,p1,p2,nz])=>{
    const n=requiredNumber(nz,"Divisions verticales",1,30);
    if(!Number.isInteger(n))throw new Error("Divisions verticales : entier requis.");
    return {name,h:requiredNumber(h,"Épaisseur",.05,500),p1:requiredNumber(p1,kind==="elastic"?"E (MPa)":"kx (m/s)",kind==="elastic"?.001:1e-12,kind==="elastic"?1e6:1),p2:requiredNumber(p2,kind==="elastic"?"ν":"kz (m/s)",kind==="elastic"?0:1e-12,kind==="elastic"?.45:1),nz:n};
  });
  if(a.length>8||a.reduce((s,l)=>s+l.nz,0)>30)throw new Error("Maillage limité à 8 couches et 30 divisions verticales au total.");
  return a;
}
function makeMesh(width:number,nx:number,layers:MeshLayer[],extraXs:number[]=[],extraZs:number[]=[]):Mesh2D{
  const xs=[...Array.from({length:nx+1},(_,i)=>width*i/nx),...extraXs].sort((a,b)=>a-b).filter((x,i,a)=>i===0||x-a[i-1]>1e-10*width);
  const zs=[0],rowLayers:number[]=[];let z=0;
  layers.forEach((l,i)=>{for(let j=1;j<=l.nz;j++){zs.push(z+l.h*j/l.nz);rowLayers.push(i);}z+=l.h;});
  if(extraZs.length){
    for(const depth of extraZs){if(depth>0&&depth<z&&!zs.some(x=>Math.abs(x-depth)<=1e-10*z))zs.push(depth);}
    zs.sort((a,b)=>a-b);const interfaces=layers.map((_,i)=>layers.slice(0,i+1).reduce((s,l)=>s+l.h,0));
    rowLayers.splice(0,rowLayers.length,...zs.slice(0,-1).map((a,i)=>interfaces.findIndex(v=>(a+zs[i+1])/2<v)));
  }
  const height=z,nodes:MeshNode[]=zs.flatMap(z=>xs.map(x=>({x,z}))),tris:MeshTri[]=[];
  if(nodes.length>1100)throw new Error("Maillage trop volumineux.");
  const m=xs.length;
  const triangle=(ids:[number,number,number],layer:number)=>{
    const [a,b,c]=ids.map(i=>nodes[i]),det=(b.x-a.x)*(c.z-a.z)-(c.x-a.x)*(b.z-a.z);
    if(!(det>0))throw new Error("Triangle dégénéré.");
    tris.push({ids,layer,area:det/2,b:[(b.z-c.z)/det,(c.z-a.z)/det,(a.z-b.z)/det],c:[(c.x-b.x)/det,(a.x-c.x)/det,(b.x-a.x)/det]});
  };
  for(let j=0;j<zs.length-1;j++)for(let i=0;i<xs.length-1;i++){
    const dx=xs[i+1]-xs[i],dz=zs[j+1]-zs[j];
    if(Math.max(dx/dz,dz/dx)>80)throw new Error("Éléments trop allongés : ajuster les divisions et limites.");
    const a=j*m+i,b=a+1,c=a+m,d=c+1;
    // Alternating diagonal mitigates a systematic directional bias.
    if((i+j)%2===0){triangle([a,b,d],rowLayers[j]);triangle([a,d,c],rowLayers[j]);}
    else {triangle([a,b,c],rowLayers[j]);triangle([b,d,c],rowLayers[j]);}
  }
  return {nodes,tris,xs,zs,width,height,layers};
}
function sparseMatrix(n:number):SparseMatrix{return Array.from({length:n},()=>new Map<number,number>());}
function addEntry(K:SparseMatrix,i:number,j:number,value:number){if(value!==0)K[i].set(j,(K[i].get(j)??0)+value);}
function matVec(K:SparseMatrix,v:number[]):number[]{return K.map(row=>{let s=0;for(const [j,a] of row)s+=a*v[j];return s;});}
function vecDot(a:number[],b:number[]):number{return a.reduce((s,x,i)=>s+x*b[i],0);}
function norm2(v:number[]):number{return Math.sqrt(vecDot(v,v));}
function sparseDirichlet(K:SparseMatrix,f:number[],fixed:Map<number,number>){
  // Eliminate prescribed DOFs, Jacobi-preconditioned CG for symmetric SPD system.
  const nd=f.length,free=Array.from({length:nd},(_,i)=>i).filter(i=>!fixed.has(i)),index=Array(nd).fill(-1) as number[];
  free.forEach((g,i)=>index[g]=i);
  const A=sparseMatrix(free.length),rhs=free.map(g=>f[g]);
  free.forEach((g,i)=>{for(const [j,a] of K[g]){if(fixed.has(j))rhs[i]-=a*fixed.get(j)!;else addEntry(A,i,index[j],a);}});
  const diag=A.map((row,i)=>row.get(i)??0);
  if(diag.some(x=>!Number.isFinite(x)||x<=0))throw new Error("Rigidité/conductivité réduite non positive.");
  let u=Array(free.length).fill(0) as number[],r=[...rhs],iterations=0;
  const initial=norm2(rhs),tol=Math.max(1e-28,1e-10*initial);
  let residual=norm2(r);
  if(residual>tol){
    let z=r.map((x,i)=>x/diag[i]),p=[...z],rz=vecDot(r,z);
    const maxIterations=Math.min(8000,Math.max(400,10*free.length));
    for(let i=1;i<=maxIterations;i++){
      const Ap=matVec(A,p),den=vecDot(p,Ap);
      if(!Number.isFinite(den)||den<=0||!Number.isFinite(rz)||rz<=0)throw new Error("Solveur : matrice non définie positive ou conditionnement insuffisant.");
      const alpha=rz/den;
      u=u.map((x,j)=>x+alpha*p[j]);r=r.map((x,j)=>x-alpha*Ap[j]);iterations=i;
      residual=norm2(r);
      if(residual<=tol)break;
      z=r.map((x,j)=>x/diag[j]);const next=vecDot(r,z),beta=next/rz;
      p=z.map((x,j)=>x+beta*p[j]);rz=next;
    }
  }
  const exactResidual=norm2(matVec(A,u).map((x,i)=>x-rhs[i]));
  if(!Number.isFinite(exactResidual)||exactResidual>Math.max(1e-27,1e-8*initial)||u.some(x=>!Number.isFinite(x)))throw new Error("Solveur : convergence insuffisante. Revoir contraste des paramètres, dimensions ou maillage.");
  const full=Array(nd).fill(0) as number[];
  fixed.forEach((value,i)=>full[i]=value);free.forEach((g,i)=>full[g]=u[i]);
  return {u:full,iterations,relative_residual:initial>0?exactResidual/initial:0,reactions:matVec(K,full).map((x,i)=>x-f[i])};
}
function calcFemPlaneStrain(r:AdvancedInput){
  const width=num(r,"width",.1,1000),nx=intInput(r,"nx",4,30),layers=meshLayers(r,"elastic"),mesh=makeMesh(width,nx,layers);
  const loadStart=num(r,"loadStart",0,width),loadEnd=num(r,"loadEnd",0,width),q=num(r,"pressure",0,1e6);
  if(loadEnd<=loadStart)throw new Error("Intervalle de chargement invalide.");
  const nd=2*mesh.nodes.length,K=sparseMatrix(nd),f=Array(nd).fill(0) as number[];
  const materials=layers.map(l=>{
    const E=l.p1*1000,nu=l.p2,mu=E/(2*(1+nu)),lambda=E*nu/((1+nu)*(1-2*nu));
    return [[lambda+2*mu,lambda,0],[lambda,lambda+2*mu,0],[0,0,mu]];
  });
  const Bmat=(t:MeshTri)=>[[t.b[0],0,t.b[1],0,t.b[2],0],[0,t.c[0],0,t.c[1],0,t.c[2]],[t.c[0],t.b[0],t.c[1],t.b[1],t.c[2],t.b[2]]];
  for(const t of mesh.tris){
    const B=Bmat(t),D=materials[t.layer],DB=D.map(row=>Array.from({length:6},(_,j)=>row.reduce((s,v,k)=>s+v*B[k][j],0))),ids=t.ids.flatMap(i=>[2*i,2*i+1]);
    for(let i=0;i<6;i++)for(let j=0;j<6;j++)addEntry(K,ids[i],ids[j],t.area*B.reduce((s,row,k)=>s+row[i]*DB[k][j],0));
  }
  // Exact integration of a constant traction on the intersection with each linear top edge.
  for(let i=0;i<mesh.xs.length-1;i++){
    const x0=mesh.xs[i],x1=mesh.xs[i+1],a=Math.max(x0,loadStart),b=Math.min(x1,loadEnd);
    if(b<=a)continue;
    const h=x1-x0,right=q*((b-x0)**2-(a-x0)**2)/(2*h);
    f[2*i+1]+=q*(b-a)-right;f[2*(i+1)+1]+=right;
  }
  const fixed=new Map<number,number>();
  mesh.nodes.forEach((p,i)=>{
    if(Math.abs(p.x)<1e-9||Math.abs(p.x-width)<1e-9)fixed.set(2*i,0);
    if(Math.abs(p.z-mesh.height)<1e-9){fixed.set(2*i,0);fixed.set(2*i+1,0);}
  });
  const sol=sparseDirichlet(K,f,fixed),u=sol.u;
  const applied=q*(loadEnd-loadStart),reaction=mesh.nodes.reduce((s,p,i)=>s+(Math.abs(p.z-mesh.height)<1e-9?sol.reactions[2*i+1]:0),0),balance=applied+reaction;
  if(Math.abs(balance)>1e-6*Math.max(1,Math.abs(applied)))throw new Error("Équilibre vertical global non satisfait.");
  const nodes=mesh.nodes.map((p,i)=>({id:i,x_m:p.x,depth_m:p.z,ux_mm:round(u[2*i]*1000,8),uz_down_mm:round(u[2*i+1]*1000,8),displacement_mm:round(Math.hypot(u[2*i],u[2*i+1])*1000,8)}));
  const triangles=mesh.tris.map(t=>{
    const ue=t.ids.flatMap(i=>[u[2*i],u[2*i+1]]),strain=Bmat(t).map(row=>vecDot(row,ue)),stress=materials[t.layer].map(row=>vecDot(row,strain));
    const avgZ=t.ids.reduce((s,i)=>s+u[2*i+1]*1000,0)/3;
    return {node_ids:t.ids,layer:layers[t.layer].name,uz_down_mm:round(avgZ,8),delta_sigma_x_compression_kPa:round(-stress[0],7),delta_sigma_z_compression_kPa:round(-stress[1],7),delta_tau_xz_kPa:round(stress[2],7),epsilon_x:round(strain[0],10),epsilon_z:round(strain[1],10),gamma_xz:round(strain[2],10)};
  });
  const top=nodes.slice(0,mesh.xs.length);
  return {...advanced("MEF 2D CST, déformation plane, élasticité isotrope linéaire multicouche","Contraintes additionnelles seulement. Compression positive dans les sorties normales, déplacement z positif vers le bas. Vérifier conditions limites, maillage, paramètres, linéarité et comparaison indépendante ; pas de loi plastique ni calcul de rupture.",{
    width_m:width,height_m:mesh.height,node_count:nodes.length,triangle_count:triangles.length,solver_iterations:sol.iterations,relative_residual:sol.relative_residual,applied_vertical_load_kN_m:round(applied,8),bottom_vertical_reaction_kN_m:round(reaction,8),vertical_equilibrium_residual_kN_m:round(balance,8),maximum_surface_settlement_mm:round(Math.max(...top.map(p=>p.uz_down_mm)),8),maximum_nodal_displacement_mm:Math.max(...nodes.map(p=>p.displacement_mm)),load_start_m:loadStart,load_end_m:loadEnd,nodes,triangles,top_profile:top,qualification_status:"prototype élastique non qualifié"
  }),calculation_scope:"Modèle numérique linéaire 2D ; revue indépendante requise"};
}
function calcFemSeepage(r:AdvancedInput){
  const width=num(r,"width",.1,1000),nx=intInput(r,"nx",4,30),surface=num(r,"surfaceElevation",-10000,10000),layers=meshLayers(r,"hydraulic"),leftTop=num(r,"leftHeadTop",-20000,20000),leftBottom=num(r,"leftHeadBottom",-20000,20000),rightTop=num(r,"rightHeadTop",-20000,20000),rightBottom=num(r,"rightHeadBottom",-20000,20000);
  const rawDrain=r.drainHead;
  if(typeof rawDrain!=="string"&&typeof rawDrain!=="number")throw new Error("drainHead : valeur obligatoire (NA si absent).");
  const drain=String(rawDrain).trim().toUpperCase()==="NA"?null:requiredNumber(rawDrain,"Charge du drain",-20000,20000);
  const start=num(r,"drainStart",0,width),end=num(r,"drainEnd",0,width);
  if(drain!==null&&(start<=1e-8*width||end>=width-1e-8*width||end<=start))throw new Error("Drain : intervalle intérieur strictement positif requis.");
  const mesh=makeMesh(width,nx,layers,drain===null?[]:[start,end]),nd=mesh.nodes.length,K=sparseMatrix(nd),f=Array(nd).fill(0) as number[];
  for(const t of mesh.tris){
    const l=layers[t.layer];
    for(let i=0;i<3;i++)for(let j=0;j<3;j++)addEntry(K,t.ids[i],t.ids[j],t.area*(l.p1*t.b[i]*t.b[j]+l.p2*t.c[i]*t.c[j]));
  }
  // A constant reference head reduces cancellation. Prescribed boundary flux is obtained from the residual.
  const href=leftTop,fixed=new Map<number,number>(),boundaries=new Map<number,"left"|"right"|"drain">();
  mesh.nodes.forEach((p,i)=>{
    if(Math.abs(p.x)<1e-9){fixed.set(i,leftTop+(leftBottom-leftTop)*p.z/mesh.height-href);boundaries.set(i,"left");}
    else if(Math.abs(p.x-width)<1e-9){fixed.set(i,rightTop+(rightBottom-rightTop)*p.z/mesh.height-href);boundaries.set(i,"right");}
    else if(drain!==null&&p.z===0&&p.x>=start-1e-9&&p.x<=end+1e-9){fixed.set(i,drain-href);boundaries.set(i,"drain");}
  });
  const sol=sparseDirichlet(K,f,fixed),h=sol.u,nodes=mesh.nodes.map((p,i)=>{
    const head=href+h[i],elevation=surface-p.z,pressure=GW*(head-elevation);
    return {id:i,x_m:p.x,depth_m:p.z,elevation_m:elevation,head_m:round(head,8),pore_pressure_kPa:round(pressure,7)};
  });
  const triangles=mesh.tris.map(t=>{
    const values=t.ids.map(i=>h[i]),gx=vecDot(t.b,values),gz=vecDot(t.c,values),l=layers[t.layer],qx=-l.p1*gx,qz=-l.p2*gz;
    return {node_ids:t.ids,layer:l.name,head_m:round(t.ids.reduce((s,i)=>s+href+h[i],0)/3,8),pore_pressure_kPa:round(t.ids.reduce((s,i)=>s+GW*(href+h[i]-(surface-mesh.nodes[i].z)),0)/3,7),gradient_norm:round(Math.hypot(gx,gz),9),darcy_qx_m_s:qx,darcy_qz_down_m_s:qz,darcy_flux_norm_m_s:Math.hypot(qx,qz)};
  });
  const flux={left:0,right:0,drain:0},magnitudes={left:0,right:0,drain:0};
  boundaries.forEach((b,i)=>{flux[b]-=sol.reactions[i];magnitudes[b]+=Math.abs(sol.reactions[i]);});
  const balance=flux.left+flux.right+flux.drain,scale=Math.max(1e-20,magnitudes.left+magnitudes.right+magnitudes.drain);
  if(Math.abs(balance)>Math.max(1e-19,1e-6*scale))throw new Error("Bilan de flux non satisfait.");
  const negative=nodes.filter(p=>p.pore_pressure_kPa< -1e-6).length;
  return {...advanced("MEF 2D CST, Darcy saturé permanent, anisotropie kx/kz par couche","Flux sortants positifs, z vers le bas. Charge et pression ne sont pas équivalentes. Les zones de pression négative ne sont pas un calcul de nappe libre. Contrôler limites et sensibilité au maillage ; aucun seuil automatique de renard ou boulance.",{
    width_m:width,height_m:mesh.height,node_count:nodes.length,triangle_count:triangles.length,solver_iterations:sol.iterations,relative_residual:sol.relative_residual,maximum_gradient:Math.max(...triangles.map(t=>t.gradient_norm)),negative_pressure_node_count:negative,saturated_assumption_warning:negative>0?"Pression négative : saturation à justifier ou autre modèle requis.":null,minimum_pore_pressure_kPa:Math.min(...nodes.map(p=>p.pore_pressure_kPa)),maximum_pore_pressure_kPa:Math.max(...nodes.map(p=>p.pore_pressure_kPa)),left_outflow_m3_s_per_m:flux.left,right_outflow_m3_s_per_m:flux.right,drain_outflow_m3_s_per_m:flux.drain,flux_balance_m3_s_per_m:balance,relative_flux_balance:Math.abs(balance)/scale,drain_enabled:drain!==null,nodes,triangles,qualification_status:"prototype hydraulique non qualifié"
  }),calculation_scope:"Modèle numérique saturé permanent 2D ; revue indépendante requise"};
}
type GeoPoint={x:number;y:number};
function convexHull(points:GeoPoint[]):GeoPoint[]{
  const p=[...points].sort((a,b)=>a.x-b.x||a.y-b.y);
  const cross=(a:GeoPoint,b:GeoPoint,c:GeoPoint)=>(b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x);
  const half=(v:GeoPoint[])=>{const h:GeoPoint[]=[];for(const a of v){while(h.length>=2&&cross(h[h.length-2],h[h.length-1],a)<=1e-12)h.pop();h.push(a);}return h;};
  return [...half(p).slice(0,-1),...half([...p].reverse()).slice(0,-1)];
}
function calcGeoHorizons(r:AdvancedInput){
  if(typeof r.contacts!=="string"||!r.contacts.trim())throw new Error("Contacts : liste obligatoire.");
  const names=r.contacts.split(";").map(s=>s.trim());
  if(names.length<2||names.length>8||names.some(s=>!s||s.length>100)||new Set(names).size!==names.length)throw new Error("Deux à huit contacts distincts, du haut vers le bas.");
  const holes=inputRows(r,"boreholes",3+names.length).map(([name,x,y,...z])=>({name,x:requiredNumber(x,"x",-1e7,1e7),y:requiredNumber(y,"y",-1e7,1e7),z:z.map(v=>requiredNumber(v,"Altitude",-10000,10000))}));
  if(holes.length<3||holes.length>100||new Set(holes.map(h=>h.name)).size!==holes.length||new Set(holes.map(h=>h.x+";"+h.y)).size!==holes.length||holes.some(h=>h.z.some((v,i)=>i>0&&v>=h.z[i-1])))throw new Error("Sondages : 3 à 100 positions et identifiants distincts ; contacts strictement décroissants dans chaque sondage.");
  const grid=intInput(r,"grid",8,35),power=num(r,"power",1,4),xmin=Math.min(...holes.map(h=>h.x)),xmax=Math.max(...holes.map(h=>h.x)),ymin=Math.min(...holes.map(h=>h.y)),ymax=Math.max(...holes.map(h=>h.y)),scale=Math.max(xmax-xmin,ymax-ymin);
  if(scale<.001||Math.min(xmax-xmin,ymax-ymin)<1e-5*scale)throw new Error("Implantations non surfaciques ou presque colinéaires.");
  const local=holes.map(h=>({...h,x:(h.x-xmin)/scale,y:(h.y-ymin)/scale})),hull=convexHull(local);
  if(hull.length<3)throw new Error("Sondages colinéaires : interpolation surfacique impossible.");
  const polygonArea=Math.abs(hull.reduce((s,a,i)=>{const b=hull[(i+1)%hull.length];return s+a.x*b.y-b.x*a.y;},0))/2;
  if(polygonArea<1e-8)throw new Error("Enveloppe convexe insuffisante.");
  const inside=(p:GeoPoint)=>hull.every((a,i)=>{const b=hull[(i+1)%hull.length];return (b.x-a.x)*(p.y-a.y)-(b.y-a.y)*(p.x-a.x)>=-1e-10;});
  function interpolate(x:number,y:number,list:typeof local){
    const d=list.map(h=>Math.hypot(h.x-x,h.y-y)),min=Math.min(...d),ix=d.indexOf(min);
    if(min<1e-12)return {z:[...list[ix].z],distance:0};
    // Relative weights prevent overflow near a borehole.
    const weights=d.map(v=>(min/v)**power),sum=weights.reduce((s,v)=>s+v,0);
    return {z:names.map((_,j)=>list.reduce((s,h,i)=>s+weights[i]*h.z[j],0)/sum),distance:min*scale};
  }
  const cells=Array.from({length:grid*grid},(_,i)=>{
    const ix=i%grid,iy=Math.floor(i/grid),x=(xmax-xmin)*ix/(grid-1)/scale,y=(ymax-ymin)*iy/(grid-1)/scale,valid=inside({x,y});
    const p=valid?interpolate(x,y,local):null;
    return {ix,iy,x_m:xmin+x*scale,y_m:ymin+y*scale,inside:valid,elevations_m:p?p.z.map(z=>round(z,8)):null,nearest_borehole_m:p?round(p.distance,6):null};
  });
  const crossValidation=local.map((p,i)=>{
    const predicted=interpolate(p.x,p.y,local.filter((_,j)=>i!==j)).z;
    return {name:p.name,errors_m:predicted.map((v,j)=>round(v-p.z[j],8))};
  });
  const contacts=names.map((name,i)=>({name,loo_rmse_m:round(Math.sqrt(crossValidation.reduce((s,h)=>s+h.errors_m[i]**2,0)/holes.length),6),loo_max_abs_error_m:round(Math.max(...crossValidation.map(h=>Math.abs(h.errors_m[i]))),6)}));
  return {...advanced("IDW sur contacts homologues, enveloppe convexe, contrôle croisé leave-one-out","Surfaces interpolées, non observées hors sondages. Les contrôles croisés comprennent les points périphériques et ne constituent pas une estimation probabiliste. Aucun calcul mécanique ou modèle volumique 3D.",{grid_size:grid,borehole_count:holes.length,valid_grid_point_count:cells.filter(p=>p.inside).length,excluded_grid_point_count:cells.filter(p=>!p.inside).length,xmin,xmax,ymin,ymax,contacts,boreholes:holes,hull:hull.map(p=>({x_m:xmin+p.x*scale,y_m:ymin+p.y*scale})),cells,cross_validation:crossValidation,interpolation_power:power,extrapolation_performed:false}),calculation_scope:"Modélisation interprétative 2,5D ; revue géologique requise"};
}
const rgaThemes=["SOL","FONDATIONS","DESORDRES","CHRONOLOGIE","EAU","VEGETATION","STRUCTURE","HISTORIQUE"];
const rgaKinds=["FAIT","MESURE","DOCUMENT","HYPOTHESE","INTERPRETATION","INCONNU","A_VERIFIER"];
const rgaPositions=["APPUI","CONTRADICTION","NEUTRE","INCONNU"];
const rgaRoles=["DETERMINANTE","AGGRAVANTE","CONCURRENTE","NON_CLASSEE"];
function calcRgaExpert(r:AdvancedInput){
  const hypotheses=inputRows(r,"hypotheses",3).map(([id,title,role])=>({id,title,role_proposed_by_user:role.toUpperCase()}));
  if(hypotheses.length<2||hypotheses.length>20||new Set(hypotheses.map(h=>h.id)).size!==hypotheses.length||hypotheses.some(h=>!rgaRoles.includes(h.role_proposed_by_user)))throw new Error("Hypothèses : au moins deux mécanismes distincts, rôles déclarés valides (20 maximum).");
  const evidence=inputRows(r,"evidence",6).map(([id,theme,kind,position,source,statement],i)=>{
    const t=theme.toUpperCase(),k=kind.toUpperCase(),p=position.toUpperCase();
    if(!hypotheses.some(h=>h.id===id)||!rgaThemes.includes(t)||!rgaKinds.includes(k)||!rgaPositions.includes(p))throw new Error("Élément "+(i+1)+" : hypothèse, thème, nature ou position invalide.");
    const hasSource=!["NON_FOURNI","NA","INCONNU"].includes(source.trim().toUpperCase()),documented=["FAIT","MESURE","DOCUMENT"].includes(k)&&hasSource;
    if(["FAIT","MESURE","DOCUMENT","INTERPRETATION"].includes(k)&&!hasSource)throw new Error("Élément "+(i+1)+" : préciser la provenance.");
    if(["INCONNU","A_VERIFIER"].includes(k)&&!["NEUTRE","INCONNU"].includes(p))throw new Error("Élément "+(i+1)+" : un inconnu ne peut être déclaré preuve d'appui ou contradiction.");
    return {id:i+1,hypothesis_id:id,theme:t,nature:k,position_declared_by_user:p,source,statement,documented_observation:documented};
  });
  const summaries=hypotheses.map(h=>{
    const rows=evidence.filter(e=>e.hypothesis_id===h.id),documented=rows.filter(e=>e.documented_observation);
    return {...h,record_count:rows.length,documented_observation_count:documented.length,support_declared_ids:rows.filter(e=>e.position_declared_by_user==="APPUI").map(e=>e.id),contradiction_declared_ids:rows.filter(e=>e.position_declared_by_user==="CONTRADICTION").map(e=>e.id),documented_themes:rgaThemes.filter(t=>documented.some(e=>e.theme===t)),themes_without_documented_observation:rgaThemes.filter(t=>!documented.some(e=>e.theme===t)),open_verification_ids:rows.filter(e=>["INCONNU","A_VERIFIER","HYPOTHESE","INTERPRETATION"].includes(e.nature)||e.position_declared_by_user==="INCONNU").map(e=>e.id)};
  });
  return {method:"Matrice contradictoire structurée par l'expert",calculation_scope:"Registre d'aide à l'expertise, sans score causal",engineering_note:"Les positions et rôles sont déclarés par le rédacteur, pas constatés ou vérifiés par le logiciel. Aucun décompte ne mesure la force probante ; distinguer faits, mesures, documents, interprétations, inconnus et hypothèses. Examiner chronologie, mécanismes concurrents et besoins de suivi hydrique/saisonnier selon le dossier avant toute conclusion.",hypothesis_count:hypotheses.length,evidence_count:evidence.length,hypotheses:summaries,evidence,causal_conclusion_generated:false,expert_review_required:true};
}
const rsoCriteria=["GEOTECH","STRUCTURE","TRANSFERT_CHARGES","DEPLACEMENTS","EXECUTION","VERINAGE","EAU","SUIVI"];
const rsoStatuses=["JUSTIFIE","A_VERIFIER","INSUFFISANT","NON_APPLICABLE"];
function calcRsoExpert(r:AdvancedInput){
  const variants=inputRows(r,"variants",4).map(([id,title,contingency,days])=>({id,title,contingency_pct:requiredNumber(contingency,"Aléas (%)",0,100),declared_duration_days:requiredNumber(days,"Durée",0,10000)}));
  if(variants.length<2||variants.length>20||new Set(variants.map(v=>v.id)).size!==variants.length)throw new Error("Variantes : 2 à 20 identifiants distincts.");
  const known=(id:string)=>variants.some(v=>v.id===id);
  const items=inputRows(r,"items",5).map(([id,title,qty,unit,price],i)=>{
    if(!known(id))throw new Error("Poste "+(i+1)+" : variante inconnue.");
    const quantity=requiredNumber(qty,"Quantité",0,1e9,true),unitPrice=requiredNumber(price,"Prix unitaire HT",0,1e9);
    return {variant_id:id,title,quantity,unit,unit_price_eur_ht:unitPrice,total_eur_ht:round(quantity*unitPrice,2),price_missing_or_zero:unitPrice===0};
  });
  const checks=inputRows(r,"checks",4).map(([id,criterion,status,justification],i)=>{
    const c=criterion.toUpperCase(),s=status.toUpperCase();
    if(!known(id)||!rsoCriteria.includes(c)||!rsoStatuses.includes(s))throw new Error("Contrôle "+(i+1)+" : variante, critère ou statut invalide.");
    if(["JUSTIFIE","NON_APPLICABLE"].includes(s)&&["NA","NON_FOURNI","INCONNU"].includes(justification.toUpperCase()))throw new Error("Contrôle "+(i+1)+" : justification explicite requise.");
    return {variant_id:id,criterion:c,status_declared:s,justification};
  });
  if(new Set(checks.map(c=>c.variant_id+";"+c.criterion)).size!==checks.length)throw new Error("Contrôle en double pour une variante.");
  const summaries=variants.map(v=>{
    const own=items.filter(i=>i.variant_id===v.id),ownChecks=checks.filter(c=>c.variant_id===v.id),missing=rsoCriteria.filter(c=>!ownChecks.some(x=>x.criterion===c)),open=ownChecks.filter(x=>x.status_declared==="A_VERIFIER"||x.status_declared==="INSUFFISANT").map(x=>x.criterion);
    const base=own.reduce((s,x)=>s+x.total_eur_ht,0),provision=round(base*v.contingency_pct/100,2),complete=own.length>0&&own.every(i=>!i.price_missing_or_zero);
    return {...v,base_entered_eur_ht:round(base,2),contingency_entered_eur_ht:provision,total_entered_eur_ht:round(base+provision,2),cost_register_complete:complete,zero_price_item_count:own.filter(i=>i.price_missing_or_zero).length,item_count:own.length,missing_check_criteria:missing,open_check_criteria:open,declared_insufficient_criteria:ownChecks.filter(x=>x.status_declared==="INSUFFISANT").map(x=>x.criterion),all_listed_checks_documented:missing.length===0&&open.length===0,items:own,checks:ownChecks};
  });
  return {method:"Quantités × prix unitaires HT, provision déclarée et registre de contrôles",calculation_scope:"Comparaison descriptive de variantes ; pas de classement automatique",engineering_note:"Les coûts ne portent que sur les postes saisis, sans garantie d'exhaustivité, et les prix zéro sont signalés. Les statuts sont déclarés par l'ingénieur. Le registre ne démontre ni stabilité, ni faisabilité, ni pertinence d'une reprise ; transfert de charges, vérinage lorsque nécessaire et contrôles d'exécution doivent être justifiés.",variant_count:variants.length,variants:summaries,automatic_recommendation_generated:false,expert_review_required:true};
}

/* M35–M40 : méthodes analytiques, cubatures et aide à la décision.
   Paramètres de projet à justifier indépendamment. */
function optionalNumeric(v:unknown,label:string,min:number,max:number,strictMin=false):number|null{
  if(typeof v==="string"&&v.trim().toUpperCase()==="NA")return null;
  return requiredNumber(v,label,min,max,strictMin);
}
function calcMenardPro(r:AdvancedInput){
  const B=num(r,"B",.05,100),q=num(r,"qService",0,1e6),sigma=num(r,"sigma0",0,1e6),Ec=num(r,"Ec",.001,1e6),Ed=num(r,"Ed",.001,1e6),ac=num(r,"alphaC",0,1,true),ad=num(r,"alphaD",0,1,true),lc=num(r,"lambdaC",0,20,true),ld=num(r,"lambdaD",0,20,true),ple=num(r,"ple",0,100,true),kp=num(r,"kp",0,20,true),factor=num(r,"factor",1,100),qEd=num(r,"qnetEd",0,1e6),sLim=num(r,"settlementLimit",0,10000,true);
  const net=q-sigma;if(net<=0)throw new Error("Contrainte de service nette non positive : méthode de tassement non applicable.");
  const B0=.6,sc=ac*net*lc*B/(9*Ec*1000),sd=2*net*B0/(9*Ed*1000)*(ld*B/B0)**ad,s=(sc+sd)*1000,R=ple*1000*kp/factor;
  return advanced("Relations Ménard de tassement volumique et déviatorique ; contrôle net de portance avec paramètres prescrits","Ec, Ed, alpha, lambda, pl* équivalente, kp et diviseur ne sont pas déduits automatiquement. Référentiel et combinaisons à justifier. Le contrôle algébrique de portance ne constitue pas un calcul NF P 94-261 complet.",{
    reference_width_m:B0,service_net_pressure_kPa:net,volumetric_settlement_mm:round(sc*1000,6),deviatoric_settlement_mm:round(sd*1000,6),total_settlement_mm:round(s,6),settlement_comparison_mm:sLim,settlement_ratio:ratio(s,sLim),indicative_net_resistance_kPa:round(R,6),net_design_action_kPa:qEd,bearing_utilization:ratio(qEd,R),settlement_exceeds_comparison:s>sLim,bearing_action_exceeds_indicative_resistance:qEd>R,full_normative_check_completed:false
  });
}
function calcSeismicBlock(r:AdvancedInput){
  const W=num(r,"W",0,1e9,true),a=rad(num(r,"dip",0,89,true)),phi=rad(num(r,"phi",0,60)),c=num(r,"c",0,1e6),L=num(r,"length",0,1e6,true),U=num(r,"U",0,1e9),kh=num(r,"kh",0,2),kv=num(r,"kv",-.99,.99);
  const state=(h:number,v:number)=>{
    const normal=W*(1-v)*Math.cos(a)-h*W*Math.sin(a)-U,drive=W*(1-v)*Math.sin(a)+h*W*Math.cos(a);
    if(normal<=0||drive<=0)return {effective_normal_kN_m:round(normal,6),driving_kN_m:round(drive,6),resistance_kN_m:null,factor_of_safety:null,contact_valid:false};
    const resistance=c*L+normal*Math.tan(phi);
    return {effective_normal_kN_m:round(normal,6),driving_kN_m:round(drive,6),resistance_kN_m:round(resistance,6),factor_of_safety:ratio(resistance,drive),contact_valid:true};
  };
  return advanced("Équilibre plan Mohr-Coulomb sous forces pseudo-statiques prescrites","kh agit vers l'aval ; kv positif réduit le poids apparent. Contact effectif non positif : modèle invalide, aucun facteur de sécurité calculé. Aucun seuil réglementaire, liquéfaction, déplacement ou stabilité globale.",{kh,kv,static:state(0,0),pseudo_static:state(kh,kv),opposite_vertical_scenario:state(kh,-kv),global_stability_checked:false});
}
function calcTunnelElastic(r:AdvancedInput){
  const R=num(r,"radius",.01,1000),E=num(r,"E",.001,1e6)*1000,nu=num(r,"nu",0,.49),p0=num(r,"p0",0,1e6),pi=num(r,"pi",0,1e6),rmax=num(r,"rMax",1,100,true),G=E/(2*(1+nu)),dp=p0-pi;
  const profile=Array.from({length:61},(_,i)=>{
    const x=R*(1+(rmax-1)*i/60),delta=dp*(R/x)**2,u=dp*R*R/(2*G*x)*1000;
    return {radius_m:round(x,7),r_over_R:round(x/R,7),sigma_r_compression_kPa:round(p0-delta,6),sigma_theta_compression_kPa:round(p0+delta,6),radial_closure_mm:round(u,7)};
  });
  const closure=dp*R/(2*G)*1000;
  return advanced("Solution de Kirsch axisymétrique élastique ; déplacement incrémental radial","Compression positive ; fermeture radiale positive, ouverture négative. Pression interne imposée, pas de calcul de revêtement ou convergence-confinement non linéaire.",{
    shear_modulus_MPa:round(G/1000,7),wall_radial_stress_kPa:round(pi,7),wall_hoop_stress_kPa:round(2*p0-pi,7),radial_closure_at_wall_mm:round(closure,7),diametral_closure_mm:round(2*closure,7),radial_closure_over_radius_pct:round(closure/(R*1000)*100,7),small_strain_screen_warning:Math.abs(closure)/(R*1000)>.01,wall_tensile_hoop_warning:2*p0-pi<0,profile,lining_design_completed:false
  });
}
type EarthVertex={x:number;y:number;d:number};
function clippedPositiveVolume(tri:EarthVertex[]):number{
  const poly:EarthVertex[]=[];
  for(let i=0;i<tri.length;i++){
    const a=tri[i],b=tri[(i+1)%tri.length],ia=a.d>=0,ib=b.d>=0;
    if(ia)poly.push(a);
    if(ia!==ib){const t=a.d/(a.d-b.d);poly.push({x:a.x+t*(b.x-a.x),y:a.y+t*(b.y-a.y),d:0});}
  }
  let v=0;
  for(let i=1;i+1<poly.length;i++){
    const [a,b,c]=[poly[0],poly[i],poly[i+1]],area=Math.abs((b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x))/2;
    v+=area*(a.d+b.d+c.d)/3;
  }
  return v;
}
function calcEarthworksGrid(r:AdvancedInput){
  const points=inputRows(r,"survey",4).map(([x,y,a,b])=>{
    const existing=requiredNumber(a,"Altitude existante",-10000,10000),design=requiredNumber(b,"Altitude projet",-10000,10000);
    return {x:requiredNumber(x,"x",-1e7,1e7),y:requiredNumber(y,"y",-1e7,1e7),existing,design,d:design-existing};
  });
  const swell=num(r,"swell",.01,10),reuse=num(r,"reusePct",0,100)/100,compact=num(r,"compactedFactor",.01,10);
  const xs=[...new Set(points.map(p=>p.x))].sort((a,b)=>a-b),ys=[...new Set(points.map(p=>p.y))].sort((a,b)=>a-b),key=(x:number,y:number)=>x+";"+y,map=new Map(points.map(p=>[key(p.x,p.y),p]));
  if(xs.length<2||ys.length<2||map.size!==points.length||xs.length*ys.length!==points.length)throw new Error("Grille cartésienne complète requise, au moins 2 × 2, sans doublons.");
  const cells:{ix:number;iy:number;x0:number;x1:number;y0:number;y1:number;cut_m3:number;fill_m3:number;net_m3:number}[]=[];
  let cut=0,fill=0,signed=0;
  for(let j=0;j<ys.length-1;j++)for(let i=0;i<xs.length-1;i++){
    const x0=xs[i],x1=xs[i+1],y0=ys[j],y1=ys[j+1],a=map.get(key(x0,y0)),b=map.get(key(x1,y0)),c=map.get(key(x0,y1)),d=map.get(key(x1,y1));
    if(!a||!b||!c||!d)throw new Error("Grille incomplète.");
    if(x1-x0<.001||y1-y0<.001)throw new Error("Maille inférieure au millimètre : vérifier coordonnées.");
    let cv=0,fv=0;const area=(x1-x0)*(y1-y0)/2;
    for(const t of [[a,b,d],[a,d,c]]){
      fv+=clippedPositiveVolume(t);cv+=clippedPositiveVolume(t.map(p=>({...p,d:-p.d})));signed+=area*t.reduce((s,p)=>s+p.d,0)/3;
    }
    cut+=cv;fill+=fv;cells.push({ix:i,iy:j,x0,x1,y0,y1,cut_m3:round(cv,6),fill_m3:round(fv,6),net_m3:round(fv-cv,6)});
  }
  if(Math.abs(fill-cut-signed)>1e-8*Math.max(1,cut,fill))throw new Error("Bilan géométrique des cubatures non satisfait.");
  const reusable=cut*reuse,used=Math.min(reusable,fill/compact),imported=Math.max(0,fill-used*compact),exported=cut-used;
  return advanced("Surfaces triangulées à diagonale SW–NE, intégration exacte après découpe à zéro","Déblai exprimé en place, remblai géométrique assimilé au compacté, export foisonné selon coefficient fourni. Pas de modèle de masse volumique, terrassement hors grille, décapage ni aptitude réelle au réemploi.",{
    surveyed_area_m2:round((xs[xs.length-1]-xs[0])*(ys[ys.length-1]-ys[0]),6),cut_in_place_m3:round(cut,6),fill_compacted_m3:round(fill,6),signed_fill_minus_cut_m3:round(fill-cut,6),geometric_balance_residual_m3:round(fill-cut-signed,9),cut_loose_m3:round(cut*swell,6),reusable_cut_in_place_m3:round(reusable,6),used_cut_in_place_m3:round(used,6),import_required_compacted_m3:round(imported,6),export_surplus_in_place_m3:round(exported,6),export_surplus_loose_m3:round(exported*swell,6),nx:xs.length,ny:ys.length,xmin:xs[0],xmax:xs[xs.length-1],ymin:ys[0],ymax:ys[ys.length-1],cells,survey:points.map(p=>({x_m:p.x,y_m:p.y,existing_m:p.existing,design_m:p.design,delta_m:p.d}))
  });
}
function calcGtrPro(r:AdvancedInput){
  if(typeof r.nature!=="string"||!["MINERAL_NATUREL","AUTRE"].includes(r.nature.trim().toUpperCase()))throw new Error("Nature obligatoire : MINERAL_NATUREL ou AUTRE.");
  const nature=r.nature.trim().toUpperCase(),D=num(r,"Dmax",0,10000,true),f=num(r,"fines",0,100),p2=num(r,"p2",0,100),cu=optionalNumeric(r.cu,"Cu",1,1e6),ip=optionalNumeric(r.ip,"IP",0,500),vbs=optionalNumeric(r.vbs,"VBS",0,100),wn=optionalNumeric(r.wn,"wn",0,1000),wopn=optionalNumeric(r.wopn,"wOPN",0,1000,true),ipi=optionalNumeric(r.ipi,"IPI",0,1000);
  if(p2<f)throw new Error("Granulométrie incohérente : passant à 2 mm inférieur au passant à 63 µm.");
  if(D<=63&&((D<2&&p2<99.99)||(D<.063&&f<99.99)))throw new Error("Granulométrie incohérente avec Dmax.");
  let family:string|null=null,code:string|null=null;const candidates:string[]=[],flags:string[]=[];
  const add=(x:string)=>{if(!candidates.includes(x))candidates.push(x);};
  if(nature!=="MINERAL_NATUREL")flags.push("Matériau non couvert : caractérisation spécifique requise.");
  else if(D>63){family="VC";flags.push("Éléments grossiers : identification VC1/VC2 et fraction 0/63 à établir séparément.");}
  else if(f>35){
    family="F";
    if(ip!==null)add(ip<=12?"F1":ip<=22?"F2":ip<=40?"F3":ip<=55?"F4":"F4+ (étude spécifique)");
    if(vbs!==null){if(vbs===8){add("F3/F4 (borne VBS=8)");flags.push("VBS = 8 : borne non attribuée automatiquement dans les tableaux détaillés.");}else add(vbs<=2.5?"F1":vbs<=6?"F2":vbs<8?"F3":"F4");}
    if(ip!==null&&ip>55)flags.push("IP > 55 : étude spécifique, aucun emploi déduit.");
  }else if(f>15&&f<=35){
    family="I";
    if(ip!==null)add(ip<=12?"I1":"I2");
    if(vbs!==null)add(vbs<=1.5?"I1":"I2");
  }else if(f===15){
    flags.push("Borne 15 % : vérifier la convention et les tableaux détaillés de l'édition applicable.");
    add("I");add("S/G");
  }else{
    const sand=p2-f,gravel=100-p2;
    if(Math.abs(sand-gravel)<1e-8){flags.push("Fractions sableuse et graveleuse égales : convention à vérifier.");add("S");add("G");}
    else{
      family=sand>gravel?"S":"G";
      if(cu===null)flags.push("Cu non fourni : sous-classe granulométrique non déterminée.");
      else add(family+(f<=5?(cu>=6?"1":"2"):(cu>=6?"3":"4")));
    }
  }
  if(["F","I"].includes(family??"")&&ip===null&&vbs===null)flags.push("IP et VBS non fournis : sous-classe indéterminée.");
  if(candidates.length>1)flags.push("Critères divergents ou frontière : aucun code unique retenu.");
  if(candidates.length===1&&family!=="VC"&&!candidates[0].includes("étude spécifique")&&flags.length===0)code=candidates[0];
  return {method:"Aide à la lecture des tableaux GTR 2024, fascicule 2, p. 12–17",calculation_scope:"Identification indicative de nature ; état hydrique et conditions d'emploi non classés",engineering_note:"Tableaux de nature comparés au GTR 2024 ; vérifier les données, bornes et exigences du projet. Les classes candidates ne constituent pas une classification certifiée. Aucune aptitude au traitement, au réemploi ou au compactage déduite automatiquement.",family_candidate:family,nature_code_candidate:code,alternative_candidates:candidates,flags,material_nature:nature,dmax_mm:D,fines_pct:f,passing_2mm_pct:p2,sand_fraction_pct:round(p2-f,6),gravel_and_coarser_fraction_pct:round(100-p2,6),cu,ip,vbs,wn_pct:wn,wopn_pct:wopn,wn_over_wopn:wn!==null&&wopn!==null?round(wn/wopn,6):null,ipi,hydric_state_classified:false,employment_validated:false,source_reference:"GTR IDRRIM/Cerema, fascicule 2, édition 2024 ; https://dtrf.cerema.fr/pdf/pj/Dtrf/0008/Dtrf-0008759/DT9141.pdf?openerPage=notice"};
}
function calcVariantPro(r:AdvancedInput){
  const years=intInput(r,"horizon",1,100),rate=num(r,"discount",0,50)/100;
  const criteria=inputRows(r,"criteria",3).map(([id,title,weight])=>({id,title,weight:requiredNumber(weight,"Poids",0,1e6,true)}));
  if(criteria.length>15||new Set(criteria.map(c=>c.id)).size!==criteria.length)throw new Error("Critères : 15 maximum, identifiants distincts.");
  const variants=inputRows(r,"variants",6).map(([id,title,capex,opex,days,status])=>{
    const s=status.toUpperCase();if(!["EXAMINABLE","BLOQUEE","NON_VERIFIEE"].includes(s))throw new Error("Statut de variante invalide.");
    return {id,title,initial_cost_eur_ht:requiredNumber(capex,"Investissement",0,1e12),annual_cost_eur_ht:requiredNumber(opex,"Charges annuelles",0,1e12),duration_days:requiredNumber(days,"Durée",0,1e6),status_declared:s};
  });
  if(variants.length<2||variants.length>25||new Set(variants.map(v=>v.id)).size!==variants.length)throw new Error("Variantes : 2 à 25 identifiants distincts.");
  const scores=inputRows(r,"scores",4).map(([variant,criterion,value,reason])=>{
    if(!variants.some(v=>v.id===variant)||!criteria.some(c=>c.id===criterion))throw new Error("Note : variante ou critère inconnu.");
    const score=optionalNumeric(value,"Note",0,100);
    if(score!==null&&["NA","NON_FOURNI","INCONNU"].includes(reason.trim().toUpperCase()))throw new Error("Note renseignée sans justification.");
    return {variant,criterion,score,reason};
  });
  if(new Set(scores.map(s=>s.variant+";"+s.criterion)).size!==scores.length)throw new Error("Note en double.");
  const weightSum=criteria.reduce((s,c)=>s+c.weight,0),annuity=Array.from({length:years},(_,i)=>(1+rate)**(-(i+1))).reduce((s,x)=>s+x,0);
  const rows=variants.map(v=>{
    const notes=criteria.map(c=>{const a=scores.find(s=>s.variant===v.id&&s.criterion===c.id);return {...c,normalized_weight:c.weight/weightSum,score:a?.score??null,reason:a?.reason??"Non renseignée"};});
    const complete=notes.every(n=>n.score!==null),score=complete?notes.reduce((s,n)=>s+n.normalized_weight*n.score!,0):null,cost=v.initial_cost_eur_ht+v.annual_cost_eur_ht*annuity;
    const eligible=v.status_declared==="EXAMINABLE"&&complete&&v.initial_cost_eur_ht>0&&v.duration_days>0;
    const sensitivity=complete?notes.map(n=>{const denominator=weightSum+.2*n.weight;return {criterion:n.id,score_if_weight_plus_20pct:round((score!*weightSum+.2*n.weight*n.score!)/denominator,6)};}):[];
    return {...v,discounted_cost_eur_ht:round(cost,2),technical_score:score===null?null:round(score,6),scores_complete:complete,eligible_for_comparison:eligible,notes,weight_sensitivity:sensitivity};
  });
  const eligible=rows.filter(v=>v.eligible_for_comparison);
  const dominates=(a:typeof rows[number],b:typeof rows[number])=>a.discounted_cost_eur_ht<=b.discounted_cost_eur_ht&&a.duration_days<=b.duration_days&&a.technical_score!>=b.technical_score!&&(a.discounted_cost_eur_ht<b.discounted_cost_eur_ht||a.duration_days<b.duration_days||a.technical_score!>b.technical_score!);
  return {method:"Coût global actualisé, score pondéré déclaré, dominance de Pareto coût/délai/score",calculation_scope:"Aide descriptive à la décision ; pas de recommandation",engineering_note:"Notes, poids, coûts, délais et statut EXAMINABLE sont déclaratifs. Coûts annuels constants réels, pas de valeur résiduelle. Un statut ou une note ne démontre ni sécurité ni faisabilité. La sensibilité modifie un poids de +20 % à la fois, sans recalcul technique.",horizon_years:years,discount_rate_pct:rate*100,annuity_factor:round(annuity,8),eligible_count:eligible.length,criteria,variants:rows.map(v=>({...v,dominated_by:v.eligible_for_comparison?eligible.filter(a=>a.id!==v.id&&dominates(a,v)).map(a=>a.id):null})),automatic_recommendation_generated:false,expert_review_required:true};
}

/* M41–M50 : modèles vérifiables, sans qualification métier automatique. */
function scalarSeries(r:AdvancedInput,key:string,min:number,max:number,cap=100):number[]{
  const rows=inputRows(r,key,1).map(([v])=>requiredNumber(v,key,min,max));
  if(rows.length<2||rows.length>cap||rows.some((v,i)=>i>0&&v<=rows[i-1]))throw new Error(key+" : série strictement croissante, 2 à "+cap+" valeurs.");
  return rows;
}
function calcPlasticTriaxial(r:AdvancedInput){
  const E=num(r,"E",.001,1e6)*1000,phi=rad(num(r,"phi",0,55)),c=num(r,"c",0,1e6),sigma3=num(r,"sigma3",0,1e6,true),strains=scalarSeries(r,"strains",0,20);
  if(strains[0]!==0)throw new Error("La série doit débuter à 0 %.");
  const qf=2*(c*Math.cos(phi)+sigma3*Math.sin(phi))/(1-Math.sin(phi)),yieldStrain=qf/E;
  const path=strains.map(ep=>{const e=ep/100,q=Math.min(E*e,qf);return {strain_pct:ep,deviator_kPa:round(q,8),sigma1_kPa:round(sigma3+q,8),sigma3_kPa:sigma3,mean_effective_kPa:round(sigma3+q/3,8),plastic_axial_strain_pct:round(Math.max(0,e-q/E)*100,8)};});
  return advanced("Chemin triaxial monotone, élasticité axiale et plateau Mohr-Coulomb","Point matériel réduit ; ni intégration tensorielle ni calcul MEF élastoplastique, aucun déchargement ou écoulement plastique volumique.",{failure_deviator_kPa:round(qf,8),yield_axial_strain_pct:round(yieldStrain*100,8),yield_reached:strains[strains.length-1]/100>=yieldStrain,path,full_elastoplastic_fem_completed:false});
}
function calcFemLoadPhases(r:AdvancedInput){
  const width=num(r,"width",.1,1000),nx=intInput(r,"nx",4,20),ls=meshLayers(r,"elastic");
  if(ls.reduce((s,l)=>s+l.nz,0)>20)throw new Error("Phasage limité à 20 divisions verticales.");
  const phases=inputRows(r,"phases",4).map(([name,a,b,dq])=>({name,a:requiredNumber(a,"Début x",0,width),b:requiredNumber(b,"Fin x",0,width),dq:requiredNumber(dq,"Variation",-1e6,1e6)}));
  if(phases.length>6||phases.some(p=>p.b<=p.a)||new Set(phases.map(p=>p.name)).size!==phases.length)throw new Error("1 à 6 phases distinctes, intervalles valides.");
  const breaks=[...new Set([0,width,...phases.flatMap(p=>[p.a,p.b])])].sort((a,b)=>a-b);
  const cumulative=Array(breaks.length-1).fill(0) as number[];
  let sumX:number[]=[],sumZ:number[]=[],sumS:number[]=[],sumR=0,sumLoad=0;
  const results=phases.map(p=>{
    for(let i=0;i<cumulative.length;i++){const x=(breaks[i]+breaks[i+1])/2;if(x>=p.a&&x<=p.b)cumulative[i]+=p.dq;}
    if(cumulative.some(q=>q< -1e-8))throw new Error("Pression cumulée négative : phase "+p.name+" invalide.");
    const a=calcFemPlaneStrain({...r,loadStart:p.a,loadEnd:p.b,pressure:Math.abs(p.dq)}),sign=Math.sign(p.dq);
    if(!sumX.length){sumX=Array(a.nodes.length).fill(0);sumZ=Array(a.nodes.length).fill(0);sumS=Array(a.triangles.length).fill(0);}
    a.nodes.forEach((v,i)=>{sumX[i]+=sign*v.ux_mm;sumZ[i]+=sign*v.uz_down_mm;});
    a.triangles.forEach((v,i)=>{sumS[i]+=sign*v.delta_sigma_z_compression_kPa;});
    sumLoad+=sign*a.applied_vertical_load_kN_m;sumR+=sign*a.bottom_vertical_reaction_kN_m;
    const top=a.top_profile.map(v=>({x_m:v.x_m,uz_down_mm:round(sumZ[v.id],7)}));
    return {name:p.name,delta_pressure_kPa:p.dq,load_start_m:p.a,load_end_m:p.b,cumulative_load_kN_m:round(sumLoad,7),cumulative_reaction_kN_m:round(sumR,7),equilibrium_residual_kN_m:round(sumLoad+sumR,8),maximum_surface_settlement_mm:round(Math.max(...top.map(v=>v.uz_down_mm)),7),maximum_nodal_displacement_mm:round(Math.max(...sumZ.map((z,i)=>Math.hypot(z,sumX[i]))),7),maximum_vertical_increment_kPa:round(Math.max(...sumS),6),top_profile:top};
  });
  return {...advanced("Superposition linéaire de réponses M30 sur maillage invariant","Chargements et déchargements de surface seulement ; aucune excavation, activation d'élément, loi non linéaire ni évolution temporelle.",{phase_count:results.length,phases:results,maximum_surface_settlement_over_phases_mm:Math.max(...results.map(v=>v.maximum_surface_settlement_mm)),final_surface_settlement_mm:results[results.length-1].maximum_surface_settlement_mm,excavation_phasing_completed:false}),calculation_scope:"Phasage élastique de chargement 2D ; revue indépendante requise"};
}
function consolidationDegree(T:number){
  if(T<=0)return 0;
  if(T<.02)return Math.min(1,2*Math.sqrt(T/Math.PI));
  let remain=0;
  for(let m=0;m<200;m++){const a=2*m+1,term=8/(Math.PI*Math.PI*a*a)*Math.exp(-a*a*Math.PI*Math.PI*T/4);remain+=term;if(term<1e-16)break;}
  return Math.max(0,Math.min(1,1-remain));
}
function calcConsolidationTime(r:AdvancedInput){
  const layers=inputRows(r,"layers",6).map(([name,h,m,ds,cv,hdr])=>{
    const H=requiredNumber(h,"H",.001,1000),M=requiredNumber(m,"Mœd",.001,1e6),stress=requiredNumber(ds,"Δσ'",0,1e6),Cv=requiredNumber(cv,"cv",1e-14,1),Hd=requiredNumber(hdr,"Hdr",.001,H);
    if(Hd<H/2)throw new Error("Hdr inférieur à H/2 : subdiviser la couche si drainage interne.");
    return {name,H,M,stress,Cv,Hd,final_mm:stress*H/M};
  });
  if(layers.length>30)throw new Error("30 couches maximum.");
  const times=scalarSeries(r,"times",0,1e9),total=layers.reduce((s,l)=>s+l.final_mm,0);
  const at=(days:number)=>layers.map(l=>({name:l.name,degree:consolidationDegree(l.Cv*days*86400/l.Hd**2),final_mm:l.final_mm})).map(l=>({...l,settlement_mm:l.degree*l.final_mm}));
  const value=(days:number)=>at(days).reduce((s,l)=>s+l.settlement_mm,0);
  let t90:null|number=null;
  if(total>0){let hi=1;while(value(hi)<.9*total&&hi<1e14)hi*=2;if(value(hi)>=.9*total){let lo=0;for(let i=0;i<70;i++){const m=(lo+hi)/2;if(value(m)<.9*total)lo=m;else hi=m;}t90=hi;}}
  return advanced("Terzaghi 1D, série de Fourier pour U(Tv), approximation courte durée","Couches indépendantes, surcharge instantanée, cv et Mœd constants. t90 de la somme des tassements est distinct des t90 de chaque couche. Pas de fluage ou couplage.",{final_primary_settlement_mm:round(total,8),total_t90_days:t90===null?null:round(t90,7),layers:layers.map(l=>({name:l.name,H_m:l.H,drainage_path_m:l.Hd,cv_m2_s:l.Cv,final_mm:round(l.final_mm,8)})),profile:times.map(t=>{const rows=at(t),settlement=rows.reduce((s,l)=>s+l.settlement_mm,0);return {time_days:t,settlement_mm:round(settlement,8),average_settlement_degree:total>0?round(settlement/total,9):null,layers:rows};})});
}
function calcOedometerLab(r:AdvancedInput){
  const curve=inputRows(r,"curve",2).map(([s,e])=>({stress_kPa:requiredNumber(s,"Contrainte",0,1e7,true),void_ratio:requiredNumber(e,"Indice des vides",0,20)}));
  if(curve.length<4||curve.some((p,i)=>i>0&&(p.stress_kPa<=curve[i-1].stress_kPa||p.void_ratio>curve[i-1].void_ratio)))throw new Error("Courbe de compression : au moins 4 paliers, contraintes croissantes et indices des vides non croissants.");
  const a=intInput(r,"reloadStart",1,curve.length)-1,b=intInput(r,"reloadEnd",1,curve.length)-1,c=intInput(r,"virginStart",1,curve.length)-1,d=intInput(r,"virginEnd",1,curve.length)-1;
  if(b<=a||d<=c||c<b)throw new Error("Segments de compression non valides.");
  const index=(i:number,j:number)=>(curve[i].void_ratio-curve[j].void_ratio)/Math.log10(curve[j].stress_kPa/curve[i].stress_kPa);
  const strain=(curve[c].void_ratio-curve[d].void_ratio)/(1+curve[c].void_ratio),Hd=num(r,"drainagePath",.0001,10),s0=num(r,"initialSettlement",-100,100),sf=num(r,"primarySettlement",-100,1000);
  if(sf<=s0)throw new Error("Fin de primaire supérieure à la référence initiale requise.");
  const time=inputRows(r,"timeCurve",2).map(([t,s])=>({time_s:requiredNumber(t,"Temps",0,1e12),settlement_mm:requiredNumber(s,"Tassement",-1000,1000)}));
  if(time.length<3||time.some((v,i)=>i>0&&(v.time_s<=time[i-1].time_s||v.settlement_mm<time[i-1].settlement_mm)))throw new Error("Courbe temporelle monotone et au moins 3 points requise.");
  const s50=(s0+sf)/2;let t50:number|null=null;
  if(time[0].settlement_mm===s50&&time[0].time_s>0)t50=time[0].time_s;
  for(let i=1;i<time.length&&t50===null;i++){const x=time[i-1],y=time[i];if(x.settlement_mm<=s50&&y.settlement_mm>=s50&&y.settlement_mm>x.settlement_mm){const f=(s50-x.settlement_mm)/(y.settlement_mm-x.settlement_mm);t50=x.time_s>0?Math.exp(Math.log(x.time_s)+f*Math.log(y.time_s/x.time_s)):x.time_s+f*(y.time_s-x.time_s);}}
  const cc=index(c,d),cr=index(a,b);
  return advanced("Indices sécants e–log10σ', estimation t50 et cv","Fenêtres et référence de fin primaire déclarées ; pas de détermination de préconsolidation, correction de déformation de l'appareil ni validation de l'essai.",{Cc:round(cc,8),Cr:round(cr,8),virgin_secant_oedometer_modulus_MPa:strain>0?round((curve[d].stress_kPa-curve[c].stress_kPa)/strain/1000,8):null,t50_s:t50===null?null:round(t50,6),cv_m2_s:t50!==null&&t50>0?.197*Hd*Hd/t50:null,t50_not_bracketed:t50===null,compression_curve:curve,time_curve:time,target50_mm:s50});
}
function positiveDefinite(A:number[][]){
  const n=A.length,L=Array.from({length:n},()=>Array(n).fill(0) as number[]);
  const diag=A.map((row,i)=>Math.sqrt(row[i]));
  if(diag.some(x=>!Number.isFinite(x)||x<=0))return false;
  for(let i=0;i<n;i++)for(let j=0;j<=i;j++){let v=A[i][j]/(diag[i]*diag[j]);for(let k=0;k<j;k++)v-=L[i][k]*L[j][k];if(i===j){if(v<1e-10)return false;L[i][j]=Math.sqrt(v);}else L[i][j]=v/L[j][j];}
  return true;
}
function calcPileInteraction(r:AdvancedInput){
  const N=num(r,"N",-1e9,1e9),My=num(r,"My",-1e10,1e10),Mx=num(r,"Mx",-1e10,1e10);
  const piles=inputRows(r,"piles",6).map(([id,x,y,k,c,t])=>({id,x:requiredNumber(x,"x",-1000,1000),y:requiredNumber(y,"y",-1000,1000),k:requiredNumber(k,"Raideur",0,1e12,true),c:requiredNumber(c,"Rd compression",0,1e9),t:requiredNumber(t,"Rd traction",0,1e9)}));
  if(piles.length<3||piles.length>30||new Set(piles.map(p=>p.id)).size!==piles.length||new Set(piles.map(p=>p.x+";"+p.y)).size!==piles.length)throw new Error("3 à 30 pieux de noms et positions distincts.");
  if(typeof r.pairs!=="string"||!r.pairs.trim())throw new Error("Souplesses croisées obligatoires (NONE si nulles).");
  const C=piles.map((p,i)=>piles.map((_,j)=>i===j?1/p.k:0)),seen=new Set<string>();
  if(r.pairs.trim().toUpperCase()!=="NONE")for(const [a,b,v] of inputRows(r,"pairs",3)){const i=piles.findIndex(p=>p.id===a),j=piles.findIndex(p=>p.id===b),key=[i,j].sort((x,y)=>x-y).join(";");if(i<0||j<0||i===j||seen.has(key))throw new Error("Paire croisée invalide ou dupliquée.");seen.add(key);C[i][j]=C[j][i]=requiredNumber(v,"Souplesse croisée",0,1e6)/1000;}
  if(!positiveDefinite(C))throw new Error("Matrice de souplesse non définie positive.");
  const scale=Math.max(1,...piles.flatMap(p=>[Math.abs(p.x),Math.abs(p.y)])),V=piles.map(p=>[1,p.x/scale,p.y/scale]),invColumns=Array.from({length:3},(_,j)=>solveLinear(C,V.map(p=>p[j])));
  const K=Array.from({length:3},(_,i)=>Array.from({length:3},(_,j)=>V.reduce((s,p,k)=>s+p[i]*invColumns[j][k],0))),u=solveLinear(K,[N,My/scale,Mx/scale]),forces=piles.map((_,i)=>invColumns.reduce((s,col,j)=>s+col[i]*u[j],0));
  const residual=[forces.reduce((s,v)=>s+v,0)-N,forces.reduce((s,v,i)=>s+v*piles[i].x,0)-My,forces.reduce((s,v,i)=>s+v*piles[i].y,0)-Mx];
  if(residual.some((x,i)=>Math.abs(x)>1e-6*Math.max(1,Math.abs([N,My,Mx][i]),forces.reduce((s,v,j)=>s+Math.abs(v)*(i===0?1:i===1?Math.abs(piles[j].x):Math.abs(piles[j].y)),0))))throw new Error("Équilibre du groupe couplé non satisfait.");
  const rows=piles.map((p,i)=>{const F=forces[i],Rd=F>=0?p.c:p.t;return {name:p.id,x_m:p.x,y_m:p.y,axial_force_kN:round(F,7),displacement_mm:round(vecDot(V[i],u)*1000,7),Rd_kN:Rd,utilization:ratio(Math.abs(F),Rd),resistance_screen_insufficient:Math.abs(F)>Rd+1e-8};});
  return advanced("Massif rigide, souplesse verticale couplée C, symétrie et positivité contrôlées","Les souplesses croisées sont prescrites et non calculées par un continuum 3D. Paires omises nulles ; pas de redistribution non linéaire ni vérification de rupture de bloc.",{pile_count:piles.length,coupled_pair_count:seen.size,origin_displacement_mm:round(u[0]*1000,8),maximum_compression_kN:round(Math.max(0,...forces),7),maximum_tension_kN:round(Math.max(0,...forces.map(f=>-f)),7),insufficient_pile_count:rows.filter(p=>p.resistance_screen_insufficient).length,equilibrium_residual:residual.map(v=>round(v,8)),piles:rows,compliance_mm_per_kN:C.map(row=>row.map(v=>v*1000)),continuum_3d_completed:false});
}
function calcRsoJacking(r:AdvancedInput){
  const N=num(r,"N",0,1e9,true),ko=num(r,"kOld",0,1e12,true),kn=num(r,"kNew",0,1e12,true),oldRd=num(r,"oldRd",0,1e9,true),newRd=num(r,"newRd",0,1e9,true),jack=num(r,"jackLimit",0,1e9,true),lift=num(r,"liftLimit",0,10000,true),stages=scalarSeries(r,"stages",0,1000);
  if(stages[0]!==0)throw new Error("La première étape doit être nulle.");
  const equivalent=1/(1/ko+1/kn),rows=stages.map(d=>{
    const F=equivalent*d/1000,old=N-F,valid=old>=-1e-8,up=F/ko*1000;
    return {imposed_mm:d,transfer_kN:valid?round(F,7):null,old_reaction_kN:valid?round(Math.max(0,old),7):null,new_reaction_kN:valid?round(F,7):null,structure_lift_mm:valid?round(up,7):null,contact_valid:valid,comparison_exceeded:!valid||old>oldRd||F>newRd||F>jack||up>lift};
  });
  return advanced("Équilibre à deux ressorts, F=δ/(1/kancien+1/knouveau)","Simulation conceptuelle, pas une instruction d'exécution ou un plan de vérinage. Vérifier comportement réel, capacité du système, appuis et déplacements par ingénieur.",{initial_load_kN:N,equivalent_stiffness_kN_m:round(equivalent,6),imposed_displacement_at_old_support_unloading_mm:round(N/equivalent*1000,7),stages:rows,invalid_stage_count:rows.filter(x=>!x.contact_valid).length,comparison_exceeded_count:rows.filter(x=>x.comparison_exceeded).length,execution_sequence_approved:false});
}
function calcPumpingTest(r:AdvancedInput){
  const Q=num(r,"Q",0,1000,true),radius=num(r,"radius",.01,100000),b=num(r,"thickness",.01,10000),start=num(r,"startTime",0,1e12,true),end=num(r,"endTime",start,1e12,true);
  const data=inputRows(r,"measurements",2).map(([t,s])=>({time_s:requiredNumber(t,"Temps",0,1e12,true),drawdown_m:requiredNumber(s,"Rabattement",0,10000)}));
  if(data.some((p,i)=>i>0&&p.time_s<=data[i-1].time_s))throw new Error("Temps strictement croissants.");
  const fit=data.filter(p=>p.time_s>=start&&p.time_s<=end);
  if(fit.length<3)throw new Error("Au moins trois points dans la fenêtre de régression.");
  const xs=fit.map(p=>Math.log10(p.time_s)),ys=fit.map(p=>p.drawdown_m),xm=mean(xs),ym=mean(ys),den=xs.reduce((s,x)=>s+(x-xm)**2,0),slope=xs.reduce((s,x,i)=>s+(x-xm)*(ys[i]-ym),0)/den,intercept=ym-slope*xm;
  if(!Number.isFinite(slope)||slope<=0)throw new Error("Pente semi-logarithmique non positive.");
  const t0=10**(-intercept/slope),T=Math.log(10)*Q/(4*Math.PI*slope),S=2.25*T*t0/(radius*radius);
  if(!Number.isFinite(t0)||!Number.isFinite(S)||t0<=0||S<=0)throw new Error("Interception ou storativité hors domaine numérique.");
  const rss=xs.reduce((s,x,i)=>s+(ys[i]-(intercept+slope*x))**2,0),sst=ys.reduce((s,y)=>s+(y-ym)**2,0),maxU=radius**2*S/(4*T*fit[0].time_s);
  return advanced("Droite de Cooper-Jacob, régression s en fonction de log10(t)","Paramètres indicatifs si hypothèses de l'aquifère captif vérifiées. Vérifier fenêtre, u, effets de puits et limites ; aucune validation automatique par R².",{fit_count:fit.length,slope_m_per_decade:round(slope,9),intercept_m:round(intercept,9),t0_s:t0,transmissivity_m2_s:T,storativity:S,equivalent_permeability_m_s:T/b,r_squared:sst>0?round(1-rss/sst,9):null,maximum_u_in_fit:maxU,late_time_warning:maxU>.01,storativity_warning:S>1,profile:data.map(p=>({...p,log10_time_s:Math.log10(p.time_s),in_fit:p.time_s>=start&&p.time_s<=end,predicted_m:p.time_s>=start&&p.time_s<=end?round(intercept+slope*Math.log10(p.time_s),8):null}))});
}
function calcSlabStrip(r:AdvancedInput){
  const L=num(r,"length",.1,1000),width=num(r,"width",.01,100),EI=num(r,"EI",.001,1e12),ks=num(r,"ks",.01,1e10),base=num(r,"background",0,1e6),a=num(r,"loadStart",0,L),b=num(r,"loadEnd",0,L),p=num(r,"pressure",0,1e6),nel=intInput(r,"elements",8,60);
  if(b<=a)throw new Error("Intervalle de surcharge invalide.");
  const nodes=[...Array.from({length:nel+1},(_,i)=>i*L/nel),a,b].sort((x,y)=>x-y).filter((x,i,arr)=>i===0||x-arr[i-1]>1e-9*L),nd=nodes.length*2,K=Array.from({length:nd},()=>Array(nd).fill(0) as number[]),f=Array(nd).fill(0) as number[],els:{ids:number[];beam:number[][];spring:number[][];load:number[];h:number}[]=[];
  for(let i=0;i<nodes.length-1;i++){
    const x=nodes[i],y=nodes[i+1],h=y-x,h2=h*h,mid=(x+y)/2,q=width*(base+(mid>=a&&mid<=b?p:0)),ids=[2*i,2*i+1,2*i+2,2*i+3];
    if(h<1e-7*L)throw new Error("Élément trop court.");
    const beam=[[12,6*h,-12,6*h],[6*h,4*h2,-6*h,2*h2],[-12,-6*h,12,-6*h],[6*h,2*h2,-6*h,4*h2]].map(row=>row.map(v=>EI*v/h**3));
    const spring=[[156,22*h,54,-13*h],[22*h,4*h2,13*h,-3*h2],[54,13*h,156,-22*h],[-13*h,-3*h2,-22*h,4*h2]].map(row=>row.map(v=>ks*width*h*v/420));
    const load=[q*h/2,q*h2/12,q*h/2,-q*h2/12];
    for(let j=0;j<4;j++){f[ids[j]]+=load[j];for(let k=0;k<4;k++)K[ids[j]][ids[k]]+=beam[j][k]+spring[j][k];}
    els.push({ids,beam,spring,load,h});
  }
  const u=solveLinear(K,f),diagram:{x_m:number;moment_kNm:number;shear_kN:number}[]=[],samples:{x_m:number;displacement_mm:number;pressure_kPa:number}[]=[];
  let reaction=0,reactionMoment=0,maxMoment=0,maxShear=0,minPressure=Infinity;
  for(let i=0;i<els.length;i++){
    const e=els[i],v=e.ids.map(j=>u[j]),s=e.spring.map(row=>vecDot(row,v)),end=e.beam.map((row,j)=>vecDot(row,v)+s[j]-e.load[j]);
    reaction+=s[0]+s[2];reactionMoment+=s[0]*nodes[i]+s[1]+s[2]*nodes[i+1]+s[3];
    if(i===0)diagram.push({x_m:nodes[i],moment_kNm:round(-end[1],7),shear_kN:round(-end[0],7)});
    diagram.push({x_m:nodes[i+1],moment_kNm:round(end[3],7),shear_kN:round(end[2],7)});
    maxMoment=Math.max(maxMoment,Math.abs(end[1]),Math.abs(end[3]));maxShear=Math.max(maxShear,Math.abs(end[0]),Math.abs(end[2]));
    // Exact cubic extrema of the displacement (and linear spring pressure).
    const h=e.h,A=2*v[0]+h*v[1]-2*v[2]+h*v[3],B=-3*v[0]-2*h*v[1]+3*v[2]-h*v[3],C=h*v[1],D=v[0],stations=[0,1,.25,.5,.75];
    if(Math.abs(A)>1e-20){const disc=4*B*B-12*A*C;if(disc>=0)stations.push((-2*B-Math.sqrt(disc))/(6*A),(-2*B+Math.sqrt(disc))/(6*A));}else if(Math.abs(B)>1e-20)stations.push(-C/(2*B));
    for(const t of [...new Set(stations)].filter(t=>t>=0&&t<=1).sort((a,b)=>a-b)){const disp=((A*t+B)*t+C)*t+D;minPressure=Math.min(minPressure,ks*disp);samples.push({x_m:round(nodes[i]+t*h,8),displacement_mm:round(disp*1000,8),pressure_kPa:round(ks*disp,8)});}
  }
  const load=width*(base*L+p*(b-a)),loadMoment=width*(base*L*L/2+p*(b*b-a*a)/2);
  if(Math.abs(load-reaction)>1e-6*Math.max(1,load)||Math.abs(loadMoment-reactionMoment)>1e-6*Math.max(1,loadMoment))throw new Error("Équilibre de la bande non satisfait.");
  return advanced("Bande libre, poutre Hermite sur ressorts Winkler cohérents","Pressions issues de ressorts bilatéraux. Traction détectée : le modèle ne justifie pas le contact. Efforts nodaux, pas de ferraillage, poinçonnement ni modèle de plaque 2D.",{element_count:els.length,applied_load_kN:round(load,7),spring_reaction_kN:round(reaction,7),vertical_balance_kN:round(load-reaction,9),moment_balance_kNm:round(loadMoment-reactionMoment,9),maximum_displacement_mm:Math.max(...samples.map(v=>v.displacement_mm)),minimum_spring_pressure_kPa:round(minPressure,8),maximum_spring_pressure_kPa:Math.max(...samples.map(v=>v.pressure_kPa)),spring_tension_detected:minPressure< -1e-7,maximum_nodal_moment_kNm:round(maxMoment,7),maximum_nodal_shear_kN:round(maxShear,7),profile:samples,moment_diagram:diagram,slab_reinforcement_designed:false});
}
function calcPressuremeterCurve(r:AdvancedInput){
  const initial=num(r,"cavityVolume",0,1e8,true),p0=num(r,"p0",0,1000),curve=inputRows(r,"curve",3).map(([p,v30,v60])=>({pressure_MPa:requiredNumber(p,"Pression corrigée",0,1000),volume30_cm3:requiredNumber(v30,"Volume total 30s",0,1e8,true),volume60_cm3:requiredNumber(v60,"Volume total 60s",0,1e8,true)}));
  if(curve.length<4||curve.some((v,i)=>v.volume60_cm3<v.volume30_cm3||i>0&&(v.pressure_MPa<=curve[i-1].pressure_MPa||v.volume60_cm3<curve[i-1].volume60_cm3)))throw new Error("Pressions croissantes, volumes 60 s non décroissants et V60≥V30 requis.");
  const a=intInput(r,"elasticStart",1,curve.length)-1,b=intInput(r,"elasticEnd",1,curve.length)-1;
  if(b<=a||curve[b].volume60_cm3<=curve[a].volume60_cm3)throw new Error("Fenêtre pseudo-élastique invalide.");
  const p1=curve[a],p2=curve[b],Em=2.66*(p1.volume60_cm3+p2.volume60_cm3)/2*(p2.pressure_MPa-p1.pressure_MPa)/(p2.volume60_cm3-p1.volume60_cm3),target=2*initial;
  let pl:number|null=null;
  if(target===curve[0].volume60_cm3)pl=curve[0].pressure_MPa;
  for(let i=1;i<curve.length&&pl===null;i++){const x=curve[i-1],y=curve[i];if(target>=x.volume60_cm3&&target<=y.volume60_cm3&&y.volume60_cm3>x.volume60_cm3)pl=x.pressure_MPa+(target-x.volume60_cm3)/(y.volume60_cm3-x.volume60_cm3)*(y.pressure_MPa-x.pressure_MPa);}
  const flags:string[]=[];if(pl===null)flags.push("Doublement de volume non encadré par les mesures ; aucune extrapolation.");if(pl!==null&&pl<=p0)flags.push("pl ≤ p0 : pression limite nette indisponible.");if(target<=p2.volume60_cm3)flags.push("Doublement atteint avant la fin du segment pseudo-élastique : choix à revoir.");
  return advanced("Em sécant = 2,66 Vtotal,moy Δp/ΔV ; interpolation du doublement de volume","Entrées déjà corrigées et converties en volume total. Fenêtre et volume initial à justifier ; pas de calcul automatique de pf ni d'extrapolation de pl.",{Em_MPa:round(Em,8),doubling_target_cm3:target,limit_pressure_interpolated_MPa:pl===null?null:round(pl,8),net_limit_pressure_MPa:pl!==null&&pl>p0?round(pl-p0,8):null,creep_pressure_MPa:null,p0_MPa:p0,flags,curve:curve.map((v,i)=>({...v,step:i+1,creep_cm3:round(v.volume60_cm3-v.volume30_cm3,8),in_elastic_window:i>=a&&i<=b})),standard_validation_completed:false});
}
function calcGeoReport(r:AdvancedInput){
  if(typeof r.title!=="string"||!r.title.trim()||r.title.length>200)throw new Error("Titre obligatoire (200 caractères maximum).");
  if(!Array.isArray(r.analyses)||r.analyses.length<1||r.analyses.length>20)throw new Error("Analyses serveur obligatoires (1 à 20).");
  const entries=r.analyses.map((v:unknown)=>{
    if(!v||typeof v!=="object")throw new Error("Analyse serveur invalide.");
    const a=v as Record<string,unknown>;
    if(typeof a.id!=="string"||typeof a.module_code!=="string"||typeof a.calculation_version!=="string"||!["draft","validated"].includes(String(a.status))||a.module_code==="M50")throw new Error("Analyse serveur invalide ou non retenue.");
    return {id:a.id,module_code:a.module_code,title:a.title,calculation_version:a.calculation_version,status_at_snapshot:a.status,created_at:a.created_at,standard_refs:a.standard_refs,inputs:a.inputs,outputs:a.outputs};
  });
  if(new Set(entries.map(a=>a.id)).size!==entries.length)throw new Error("Analyses dupliquées.");
  if(JSON.stringify(entries).length>3_000_000)throw new Error("Instantané trop volumineux : réduire la sélection.");
  return {method:"Instantané traçable des analyses enregistrées",calculation_scope:"Note de travail ; revue indépendante requise",title:r.title.trim(),analysis_count:entries.length,draft_count:entries.filter(a=>a.status_at_snapshot==="draft").length,engineering_note:"Statuts constatés à la date de création. Un statut validé ne certifie pas le moteur. Note sans signature ni conclusion normative automatique.",entries,automatic_approval:false};
}

/* Qualification review: legacy modules must not replace omitted or nonphysical data by zero. */
function validateLegacy(slug:string,r:Record<string,unknown>){
  const v=(key:string,min=0,max=1e9,positive=false)=>num(r,key,min,max,positive);
  switch(slug){
    case "strat":{
      for(const [,h,g,p,c,e,pl] of inputRows(r,"horizons",7)){requiredNumber(h,"Épaisseur",0,1000,true);requiredNumber(g,"Poids volumique",0,40,true);requiredNumber(p,"φ",0,60);requiredNumber(c,"c",0,1e6);requiredNumber(e,"Em",0,1e6,true);requiredNumber(pl,"pl*",0,100,true);}break;
    }
    case "pressio":{
      const depths=new Set<number>();
      for(const [d,e,p,o] of inputRows(r,"pressio",4)){const z=requiredNumber(d,"Profondeur",0,10000),pl=requiredNumber(p,"pl",0,100,true),p0=requiredNumber(o,"p0",0,100);requiredNumber(e,"Em",0,1e6,true);if(p0>=pl)throw new Error("pl doit être supérieure à p0 ; essai à revoir.");if(depths.has(z))throw new Error("Profondeur dupliquée ; séparer les sondages.");depths.add(z);}break;
    }
    case "fonda":{
      if(n(r.B)<=0||n(r.L)<=0)throw new Error("Dimensions de fondation invalides.");
      v("B",0,1000,true);v("L",0,1000,true);v("D",0,1000);v("gamma",0,40,true);v("phi",0,55);v("c",0,1e6);v("servicePressure");v("FS",1,100);v("Em",0,1e6,true);v("nu",0,.49);break;
    }
    case "stab":{
      const H=v("H",0,1000,true),g=v("gamma",0,40,true),Hw=v("waterHeight",0,H);
      v("phi",0,50);v("surcharge");v("baseWidth",0,1000,true);v("wallWeight",0,1e9,true);v("baseFriction",0,2);v("baseCohesion",0,1e6);
      if(Hw>0){const gs=v("gammaSat",9.81,40,true);if(gs<g)throw new Error("Poids volumique saturé inférieur au poids volumique hors nappe.");}break;
    }
    case "sensor":{
      if(lines(r.series).length<2)throw new Error("Deux mesures datées au minimum sont nécessaires.");
      const seen=new Set<number>();for(const [d,x] of inputRows(r,"series",2)){const t=Date.parse(d);if(!Number.isFinite(t)||seen.has(t))throw new Error("Date invalide ou dupliquée.");seen.add(t);requiredNumber(x,"Mesure",-1e9,1e9);}
      const w=v("warningThreshold"),a=v("alertThreshold");if(a>0&&w>0&&a<w)throw new Error("Seuil d'alerte inférieur au seuil de vigilance.");break;
    }
    case "struct":v("span",0,1000,true);v("tributaryWidth",0,1000,true);v("deadLoad");v("liveLoad");v("serviceAxial");v("footingB",0,1000,true);v("footingL",0,1000,true);break;
    case "enviro":for(const [,p,s,c] of inputRows(r,"risks",4)){requiredNumber(p,"Probabilité",1,5);requiredNumber(s,"Gravité",1,5);requiredNumber(c,"Maîtrise",0,100);}break;
    case "hydro":{
      v("Q",0,1000);v("length",0,10000,true);v("area",0,1e8,true);v("headLoss",0,10000,true);const Q=v("pumpQ",0,1000),s=v("drawdown",0,10000),r1=v("radius",0,1e7,true),r2=v("wellRadius",0,1e7,true);v("aquiferThickness",0,10000,true);if(Q>0&&(s<=0||r1<=r2))throw new Error("Thiem : différence de charge positive et rayon extérieur supérieur au rayon intérieur requis.");break;
    }
    case "pollu":v("concentration",0,1e9);v("threshold",0,1e9,true);v("soilDensity",0,10,true);v("volume",0,1e9,true);break;
  }
}

/* M51–M52: small-strain plane strain, associative Drucker–Prager
   with positive linear isotropic hardening and backward Euler cone return.
   Stress order [xx,zz,yy,xz]; strain order [exx,ezz,eyy,gamma_xz].
   Tension positive internally, z down; normal stress displayed compression positive.
   No tension cutoff, independent dilation, groundwater, softening or large strain. */
type DPModel={G:number;K:number;a:number;k:number;H:number};
type DPState={stress:number[];hard:number;branch:"elastic"|"cone"|"apex"};
type DPUpdate=DPState&{tangent:number[][];yieldResidual:number;multiplier:number};
function dpInvariants(s:number[]){
  const I=s[0]+s[1]+s[2],p=I/3,d=[s[0]-p,s[1]-p,s[2]-p,s[3]];
  return {I,p,d,q:Math.sqrt(Math.max(0,1.5*(d[0]**2+d[1]**2+d[2]**2+2*d[3]**2)))};
}
function dpModel(E:number,nu:number,phi:number,c:number,H:number):DPModel{
  const sin=Math.sin(rad(phi));
  return {G:E/(2*(1+nu)),K:E/(3*(1-2*nu)),a:2*sin/(3-sin),k:6*c*Math.cos(rad(phi))/(3-sin),H};
}
function dpElasticMatrix(m:DPModel){
  const l=m.K-2*m.G/3;
  return [[l+2*m.G,l,0],[l,l+2*m.G,0],[0,0,m.G]];
}
export function druckerPragerStep(m:DPModel,old:DPState,deps:number[],needTangent=true):DPUpdate{
  const {G,K,a,k,H}=m,l=K-2*G/3,tr=deps[0]+deps[1]+deps[2],trial=old.stress.map((s,i)=>s+(i===3?G*deps[3]:l*tr+2*G*deps[i]));
  const v=dpInvariants(trial),strength=k+H*old.hard,f=v.q+a*v.I-strength;
  const elastic=dpElasticMatrix(m),tol=1e-10*Math.max(1,v.q,Math.abs(a*v.I),strength);
  if(f<=tol)return {...old,stress:trial,branch:"elastic",tangent:elastic,yieldResidual:f,multiplier:0};
  const coneDen=3*G+9*K*a*a+H,apexDen=9*K*a*a+H;
  let dl=f/coneDen,branch:"cone"|"apex"="cone";
  if(v.q-3*G*dl<=0){
    // Subgradient at q=0, with isotropic hardening in the yield radius.
    if(a<=0)throw new Error("Retour au sommet inattendu pour le critère de von Mises.");
    dl=(a*v.I-strength)/apexDen;branch="apex";
    if(dl<0||dl+1e-12<v.q/(3*G))throw new Error("Retour plastique au sommet incohérent.");
  }
  const scale=branch==="apex"?0:1-3*G*dl/v.q,pnew=v.p-3*K*a*dl;
  const stress=v.d.map((s,i)=>scale*s+(i<3?pnew:0)),hard=old.hard+dl,nv=dpInvariants(stress),residual=nv.q+a*nv.I-k-H*hard;
  if(!Number.isFinite(dl)||dl<0||Math.abs(residual)>1e-7*Math.max(1,nv.q,Math.abs(a*nv.I),k+H*hard))throw new Error("Retour plastique : condition de cohérence non satisfaite.");
  const tangent=Array.from({length:3},()=>[0,0,0]);
  if(needTangent){
    // Analytic algorithmic tangent for the in-plane strain components [ex,ez,gxz].
    const D=[[l+2*G,l,0],[l,l+2*G,0],[l,l,0],[0,0,G]],rows=[0,1,3];
    for(let j=0;j<3;j++){
      const dI=D[0][j]+D[1][j]+D[2][j],dq=v.q>0?1.5*(v.d[0]*D[0][j]+v.d[1]*D[1][j]+v.d[2]*D[2][j]+2*v.d[3]*D[3][j])/v.q:0;
      const ddl=branch==="apex"?a*dI/apexDen:(dq+a*dI)/coneDen,dp=dI/3-3*K*a*ddl;
      const ds=branch==="apex"?0:-3*G*(ddl/v.q-dl*dq/v.q**2);
      for(let i=0;i<3;i++){const rr=rows[i];tangent[i][j]=(rr<3?dp:0)+scale*(D[rr][j]-(rr<3?dI/3:0))+v.d[rr]*ds;}
    }
    // Associated flow tangent is symmetric. Tiny elastic regularization only
    // regularizes the Newton direction at cone apex; equilibrium uses actual stress.
    for(let i=0;i<3;i++)for(let j=i;j<3;j++){
      const v=.5*(tangent[i][j]+tangent[j][i])+1e-9*elastic[i][j];tangent[i][j]=v;tangent[j][i]=v;
    }
  }
  return {stress,hard,branch,tangent,yieldResidual:residual,multiplier:dl};
}
type ConstructionLayer=MeshLayer&{model:DPModel;gamma:number;K0:number};
type ConstructionStage={name:string;depth:number;q:number;steps:number};
function constructionLayers(r:AdvancedInput):ConstructionLayer[]{
  const rows=inputRows(r,"layers",10).map(([name,h,E,nu,phi,c,H,g,K0,nz])=>{
    const thickness=requiredNumber(h,"Épaisseur",.05,500),modulus=requiredNumber(E,"E",.01,1e5),poisson=requiredNumber(nu,"ν",0,.45),friction=requiredNumber(phi,"φ",0,45),cohesion=requiredNumber(c,"c",0,10000),hardening=requiredNumber(H,"Hiso",.01,1e5),gamma=requiredNumber(g,"γ",0,40),k0=requiredNumber(K0,"K0",.05,5),n=requiredNumber(nz,"Subdivisions",1,16);
    if(!Number.isInteger(n))throw new Error("Nombre de subdivisions entier requis.");
    return {name,h:thickness,p1:modulus,p2:poisson,nz:n,model:dpModel(modulus*1000,poisson,friction,cohesion,hardening*1000),gamma,K0:k0};
  });
  if(rows.length>6||rows.reduce((s,l)=>s+l.nz,0)>16)throw new Error("Maillage non linéaire limité à 6 couches et 16 subdivisions verticales avant alignement.");
  return rows;
}
function calcFemConstruction(r:AdvancedInput,excavation=false){
  const W=num(r,"width",.1,1000),nx=intInput(r,"nx",4,16),layers=constructionLayers(r),height=layers.reduce((s,l)=>s+l.h,0);
  let left=0,right=W,stages:ConstructionStage[];
  if(excavation){
    left=num(r,"excavStart",0,W);right=num(r,"excavEnd",0,W);
    if(left<=.02*W||right>=.98*W||right<=left)throw new Error("La fouille doit être intérieure, avec deux plateformes latérales.");
    const steps=intInput(r,"substeps",1,8);
    stages=inputRows(r,"phases",3).map(([name,d,q])=>({name,depth:requiredNumber(d,"Profondeur",0,.95*height,true),q:requiredNumber(q,"Surcharge",0,100000),steps}));
    if(stages.length>4||stages.some((s,i)=>i>0&&s.depth<=stages[i-1].depth)||new Set(stages.map(s=>s.name)).size!==stages.length)throw new Error("1 à 4 phases distinctes, profondeurs strictement croissantes.");
  }else{
    left=num(r,"loadStart",0,W);right=num(r,"loadEnd",0,W);
    if(right<=left)throw new Error("Intervalle de chargement invalide.");
    const q=num(r,"pressure",0,100000),steps=intInput(r,"steps",1,10);
    stages=Array.from({length:steps},(_,i)=>({name:"Charge "+(i+1),depth:0,q:q*(i+1)/steps,steps:1}));
  }
  const mesh=makeMesh(W,nx,layers,excavation?[left,right]:[],excavation?stages.map(s=>s.depth):[]);
  if(mesh.nodes.length>550||mesh.nodes.length*stages.length>2500)throw new Error("Maillage non linéaire limité à 550 nœuds et 2500 nœuds cumulés sur les phases ; réduire le nombre de phases ou les divisions.");
  const nd=mesh.nodes.length*2,all=mesh.tris.map((_,i)=>i);
  const elements=mesh.tris.map(t=>({...t,ids2:t.ids.flatMap(i=>[2*i,2*i+1]),B:[[t.b[0],0,t.b[1],0,t.b[2],0],[0,t.c[0],0,t.c[1],0,t.c[2]],[t.c[0],t.b[0],t.c[1],t.b[1],t.c[2],t.b[2]]],x:t.ids.reduce((s,i)=>s+mesh.nodes[i].x,0)/3,z:t.ids.reduce((s,i)=>s+mesh.nodes[i].z,0)/3}));
  const stressAt=(layer:number,z:number)=>{
    let depth=0,vertical=0;
    for(let i=0;i<layers.length;i++){const h=Math.max(0,Math.min(layers[i].h,z-depth));vertical+=layers[i].gamma*h;depth+=layers[i].h;}
    const h=layers[layer].K0*vertical;
    return [-h,-vertical,-h,0];
  };
  let committed:DPState[]=elements.map(t=>{
    const stress=stressAt(t.layer,t.z),m=layers[t.layer].model,v=dpInvariants(stress),f=v.q+m.a*v.I-m.k;
    if(f>1e-8*Math.max(1,v.q,m.k))throw new Error("État K0 initial hors critère plastique dans "+layers[t.layer].name+" : revoir les paramètres.");
    return {stress,hard:0,branch:"elastic"};
  });
  const initialStress=committed.map(s=>[...s.stress]);
  let u=Array(nd).fill(0) as number[];
  const activeAt=(depth:number)=>all.filter(i=>!excavation||!(elements[i].x>left&&elements[i].x<right&&elements[i].z<depth));
  function restraints(active:number[]){
    const used=new Set(active.flatMap(i=>elements[i].ids)),fixed=new Map<number,number>();
    mesh.nodes.forEach((p,i)=>{
      if(!used.has(i)||Math.abs(p.z-height)<1e-9){fixed.set(2*i,0);fixed.set(2*i+1,0);}
      else if(Math.abs(p.x)<1e-9||Math.abs(p.x-W)<1e-9)fixed.set(2*i,0);
    });
    const free=Array.from({length:nd},(_,i)=>i).filter(i=>!fixed.has(i));
    return {used,fixed,free};
  }
  function external(active:number[],stage:ConstructionStage){
    const f=Array(nd).fill(0) as number[];
    for(const i of active){const t=elements[i],w=layers[t.layer].gamma*t.area/3;for(const id of t.ids)f[2*id+1]+=w;}
    const intervals=excavation?[[0,left],[right,W]]:[[left,right]];
    for(let i=0;i<mesh.xs.length-1;i++){
      const x0=mesh.xs[i],x1=mesh.xs[i+1];
      for(const [a0,b0] of intervals){
        const a=Math.max(x0,a0),b=Math.min(x1,b0);if(b<=a)continue;
        const qr=stage.q*((b-x0)**2-(a-x0)**2)/(2*(x1-x0));
        f[2*i+1]+=stage.q*(b-a)-qr;f[2*(i+1)+1]+=qr;
      }
    }
    return f;
  }
  function internal(active:number[],states:DPState[]){
    const f=Array(nd).fill(0) as number[];
    for(const i of active){
      const t=elements[i],s=states[i].stress,stress=[s[0],s[1],s[3]];
      for(let j=0;j<6;j++)f[t.ids2[j]]+=t.area*t.B.reduce((v,row,k)=>v+row[j]*stress[k],0);
    }return f;
  }
  function evaluate(active:number[],trial:number[],wantK:boolean){
    const f=Array(nd).fill(0) as number[],K=sparseMatrix(nd),states=[...committed];
    let yieldError=0;
    for(const i of active){
      const t=elements[i],du=t.ids2.map(j=>trial[j]-u[j]),e=t.B.map(row=>vecDot(row,du)),s=druckerPragerStep(layers[t.layer].model,committed[i],[e[0],e[1],0,e[2]],wantK);
      states[i]=s;yieldError=Math.max(yieldError,s.yieldResidual);
      const stress=[s.stress[0],s.stress[1],s.stress[3]];
      for(let j=0;j<6;j++)f[t.ids2[j]]+=t.area*t.B.reduce((v,row,k)=>v+row[j]*stress[k],0);
      if(wantK){
        const DB=s.tangent.map(row=>Array.from({length:6},(_,j)=>row.reduce((v,x,k)=>v+x*t.B[k][j],0)));
        for(let j=0;j<6;j++)for(let k=0;k<6;k++)addEntry(K,t.ids2[j],t.ids2[k],t.area*t.B.reduce((v,row,m)=>v+row[j]*DB[m][k],0));
      }
    }return {internal:f,K,states,yieldError};
  }
  const initial=external(all,{name:"Initial",depth:0,q:0,steps:1}),initialInternal=internal(all,committed),initialFree=restraints(all).free,initialResidual=norm2(initialFree.map(i=>initial[i]-initialInternal[i]));
  if(initialResidual>1e-8*Math.max(1,norm2(initial)))throw new Error("État K0 initial non équilibré sur le maillage.");
  let iterationsTotal=0;
  const phaseResults=stages.map(stage=>{
    const active=activeAt(stage.depth),{used,fixed,free}=restraints(active),target=external(active,stage);
    const start=internal(active,committed),maxScale=Math.max(1,norm2(free.map(i=>target[i])),norm2(free.map(i=>start[i])));
    let phaseIterations=0,finalResidual=0,finalYield=0;
    // At a new geometry, initially balance retained stresses by equivalent
    // nodal release forces. Remove them progressively down to the actual loads.
    for(let sub=1;sub<=stage.steps;sub++){
      const frac=sub/stage.steps,rhs=target.map((v,i)=>start[i]+frac*(v-start[i]));
      let trial=[...u],done=false;
      for(let it=0;it<32;it++){
        const s=evaluate(active,trial,true),res=rhs.map((v,i)=>v-s.internal[i]),error=norm2(free.map(i=>res[i]));
        if(error<=1e-8*maxScale){
          u=trial;committed=s.states;phaseIterations+=it;finalResidual=error;finalYield=s.yieldError;done=true;break;
        }
        const correction=sparseDirichlet(s.K,res,fixed).u;
        let alpha=1,accepted=false;
        for(let ls=0;ls<16;ls++){
          const next=trial.map((v,i)=>v+alpha*correction[i]),check=evaluate(active,next,false),norm=norm2(free.map(i=>rhs[i]-check.internal[i]));
          if(norm<=error*(1-1e-4*alpha)||norm<=1e-8*maxScale){trial=next;accepted=true;break;}
          alpha/=2;
        }
        if(!accepted)throw new Error("Newton : recherche de pas non convergente, phase "+stage.name+", incrément "+sub+". Réduire les incréments ou revoir le modèle.");
      }
      if(!done)throw new Error("Newton : non-convergence, phase "+stage.name+", incrément "+sub+". Aucun résultat partiel n'est validé.");
    }
    iterationsTotal+=phaseIterations;
    const finalInternal=internal(active,committed),body=active.reduce((s,i)=>s+elements[i].area*layers[elements[i].layer].gamma,0),load=stage.q*(excavation?W-(right-left):right-left),reaction=mesh.nodes.reduce((s,p,i)=>s+(used.has(i)&&Math.abs(p.z-height)<1e-9?finalInternal[2*i+1]-target[2*i+1]:0),0),balance=body+load+reaction;
    if(Math.abs(balance)>1e-5*Math.max(1,body+load))throw new Error("Équilibre vertical non satisfait en "+stage.name+".");
    const nodes=mesh.nodes.map((p,i)=>({id:i,x_m:p.x,depth_m:p.z,active:used.has(i),ux_mm:round(u[2*i]*1000,8),uz_down_mm:round(u[2*i+1]*1000,8),displacement_mm:round(Math.hypot(u[2*i],u[2*i+1])*1000,8)}));
    const triangles=active.map(i=>{
      const t=elements[i],s=committed[i],v=dpInvariants(s.stress),eps=t.B.map(row=>vecDot(row,t.ids2.map(j=>u[j]))),principalMax=Math.max(s.stress[2],(s.stress[0]+s.stress[1])/2+Math.hypot((s.stress[0]-s.stress[1])/2,s.stress[3]));
      return {id:i,node_ids:t.ids,layer:layers[t.layer].name,uz_down_mm:round(t.ids.reduce((a,j)=>a+u[2*j+1]*1000,0)/3,8),sigma_z_compression_kPa:round(-s.stress[1],7),sigma_x_compression_kPa:round(-s.stress[0],7),sigma_out_of_plane_compression_kPa:round(-s.stress[2],7),delta_sigma_z_compression_kPa:round(initialStress[i][1]-s.stress[1],7),mean_compression_kPa:round(-v.p,7),deviator_kPa:round(v.q,7),plastic_multiplier:round(s.hard,10),last_branch:s.branch,maximum_tensile_principal_kPa:round(Math.max(0,principalMax),7),strain_norm:Math.hypot(eps[0],eps[1],eps[2]/Math.SQRT2),yield_residual_kPa:v.q+layers[t.layer].model.a*v.I-layers[t.layer].model.k-layers[t.layer].model.H*s.hard};
    });
    const activeNodes=nodes.filter(n=>n.active),area=active.reduce((s,i)=>s+elements[i].area,0),expectedArea=W*height-(excavation?(right-left)*stage.depth:0);
    if(Math.abs(area-expectedArea)>1e-8*Math.max(1,expectedArea))throw new Error("Surface de matière restante incohérente : vérifier le maillage.");
    return {name:stage.name,excavation_depth_m:stage.depth,pressure_kPa:stage.q,active_triangle_count:active.length,removed_triangle_count:all.length-active.length,remaining_area_m2:round(area,8),removed_area_m2:round(W*height-area,8),remaining_weight_kN_m:round(body,8),applied_surface_load_kN_m:round(load,8),bottom_vertical_reaction_kN_m:round(reaction,8),vertical_balance_kN_m:round(balance,8),free_dof_residual_kN_m:finalResidual,max_yield_violation_kPa:finalYield,newton_iterations:phaseIterations,plastic_triangle_count:triangles.filter(t=>t.plastic_multiplier>1e-10).length,tension_triangle_count:triangles.filter(t=>t.maximum_tensile_principal_kPa>1e-5).length,maximum_strain_norm:Math.max(...triangles.map(t=>t.strain_norm)),maximum_displacement_mm:Math.max(...activeNodes.map(n=>n.displacement_mm)),maximum_downward_mm:Math.max(0,...activeNodes.map(n=>n.uz_down_mm)),maximum_upward_mm:Math.max(0,...activeNodes.map(n=>-n.uz_down_mm)),nodes,triangles};
  });
  const last=phaseResults[phaseResults.length-1],peakStrain=Math.max(...phaseResults.map(p=>p.maximum_strain_norm));
  return {...advanced(excavation?"MEF CST non linéaire, Drucker-Prager associé, retrait d'éléments et relaxation":"MEF CST non linéaire, Drucker-Prager associé, chargement incrémental","Prototype : écrouissage positif, écoulement associé (dilatance potentiellement excessive), pas de coupure traction, eau, cap ni loi Mohr-Coulomb exacte. Contraintes initiales K0 et γ du sol sec. Vérifier sensibilité au maillage, paramètres, incréments, équilibre et comparaison externe. Aucun facteur de sécurité ni validation d'exécution.",{
    width_m:W,height_m:height,node_count:mesh.nodes.length,initial_triangle_count:all.length,initial_equilibrium_residual_kN_m:initialResidual,initial_area_m2:W*height,phase_count:phaseResults.length,newton_iterations:iterationsTotal,plastic_triangle_count:last.plastic_triangle_count,active_triangle_count:last.active_triangle_count,removed_triangle_count:last.removed_triangle_count,remaining_area_m2:last.remaining_area_m2,maximum_displacement_mm:last.maximum_displacement_mm,maximum_strain_norm:peakStrain,small_strain_warning:peakStrain>.02,tension_warning:phaseResults.some(p=>p.tension_triangle_count>0),phases:phaseResults,full_mohr_coulomb_completed:false,groundwater_coupling_completed:false,stability_factor_calculated:false,excavation_elements_deactivated:excavation,qualification_status:"prototype non qualifié"
  }),calculation_scope:"MEF 2D non linéaire expérimental ; aucun usage d'exécution sans qualification indépendante"};
}

/* M53 : complete-equilibrium slice solver on a prescribed polygon.
   x right, y up, downward slide toward the right. External forces include
   weights, vertical surcharge, prescribed pseudo-static force and point actions.
   E_i horizontal compressive resultant; X_i=lambda*f_i*E_i. */
type GleBoundary={x:number;top:number;base:number};
type GleSlice={i:number;alpha:number;length:number;area:number;cx:number;cy:number;bx:number;by:number;weight:number;u:number;cohesion:number;phi:number;fx:number;fy:number;moment:number};
type GleRow={i:number;normalEffective:number;normalTotal:number;shear:number;Eleft:number;Eright:number;Xleft:number;Xright:number;baseFx:number;baseFy:number;moment:number};
type GleEval={F:number;lambda:number;force:number;vertical:number;moment:number;rows:GleRow[];shape:number[]};
function calcSlopeGLE(r:AdvancedInput){
  const data=inputRows(r,"profile",3).map(([x,t,b])=>({x:requiredNumber(x,"Abscisse",-1e7,1e7),top:requiredNumber(t,"Terrain",-1e5,1e5),base:requiredNumber(b,"Base",-1e5,1e5)}));
  if(data.length<4||data.length>81||data.some((v,i)=>v.top<v.base||(i>0&&v.x-data[i-1].x<.001)))throw new Error("4 à 81 limites, abscisses strictement croissantes, terrain au-dessus de la base.");
  const x0=data[0].x,y0=data[0].base,points:GleBoundary[]=data.map(p=>({x:p.x-x0,top:p.top-y0,base:p.base-y0})),span=points[points.length-1].x,n=points.length-1,kh=num(r,"kh",-1,1),kv=num(r,"kv",-.99,.99);
  const props=inputRows(r,"properties",5);
  if(props.length!==n)throw new Error("Une ligne de paramètres par tranche est obligatoire.");
  const actions:{index:number;fx:number;fy:number;x:number;y:number;M:number}[]=[];
  if(typeof r.actions!=="string"||!r.actions.trim())throw new Error("Actions obligatoires : NONE si absentes.");
  if(r.actions.trim().toUpperCase()!=="NONE")for(const [i,fx,fy,x,y,M] of inputRows(r,"actions",6)){
    const index=requiredNumber(i,"Numéro de tranche",1,n);
    if(!Number.isInteger(index))throw new Error("Numéro de tranche entier requis.");
    const xx=requiredNumber(x,"Position x",-1e7,1e7)-x0,yy=requiredNumber(y,"Altitude",-1e5,1e5)-y0;
    const a=points[index-1],b=points[index];
    if(xx<a.x-1e-8||xx>b.x+1e-8)throw new Error("Action hors de l'intervalle horizontal de sa tranche.");
    const f=(xx-a.x)/(b.x-a.x),lo=a.base+f*(b.base-a.base),hi=a.top+f*(b.top-a.top);
    if(yy<lo-1e-6||yy>hi+1e-6)throw new Error("Point d'application hors de sa tranche.");
    actions.push({index:index-1,fx:requiredNumber(fx,"Fx",-1e9,1e9),fy:requiredNumber(fy,"Fy",-1e9,1e9),x:xx,y:yy,M:requiredNumber(M,"Couple",-1e10,1e10)});
  }
  const slices:GleSlice[]=props.map(([g,c,p,u,q],i)=>{
    const a=points[i],b=points[i+1],w=b.x-a.x,poly=[[a.x,a.base],[b.x,b.base],[b.x,b.top],[a.x,a.top]],A2=poly.reduce((s,v,j)=>{const u=poly[(j+1)%4];return s+v[0]*u[1]-u[0]*v[1];},0),area=A2/2;
    if(area<=1e-8)throw new Error("Tranche de surface nulle : "+(i+1));
    let cx=0,cy=0;
    for(let j=0;j<4;j++){const v=poly[j],u=poly[(j+1)%4],z=v[0]*u[1]-u[0]*v[1];cx+=(v[0]+u[0])*z;cy+=(v[1]+u[1])*z;}
    cx/=3*A2;cy/=3*A2;
    const gamma=requiredNumber(g,"γ moyen",0,40),cohesion=requiredNumber(c,"c'",0,1e6),phi=rad(requiredNumber(p,"φ'",0,55)),pore=requiredNumber(u,"u",0,1e6),surcharge=requiredNumber(q,"Surcharge",0,1e6),alpha=Math.atan2(a.base-b.base,w);
    if(Math.abs(alpha)>rad(80))throw new Error("Angle de base supérieur à 80° : "+(i+1));
    const length=Math.hypot(w,b.base-a.base),weight=gamma*area,bx=(a.x+b.x)/2,by=(a.base+b.base)/2;
    let fx=kh*weight,fy=-weight*(1-kv)-surcharge*w,moment=-cx*weight*(1-kv)-cy*kh*weight-bx*surcharge*w;
    for(const a of actions.filter(a=>a.index===i)){fx+=a.fx;fy+=a.fy;moment+=a.x*a.fy-a.y*a.fx+a.M;}
    return {i,alpha,length,area,cx,cy,bx,by,weight,u:pore*length,cohesion,phi,fx,fy,moment};
  });
  const forceScale=Math.max(1,slices.reduce((s,v)=>s+Math.hypot(v.fx,v.fy)+v.u+v.cohesion*v.length,0)),extent=Math.max(1,span,...points.flatMap(p=>[Math.abs(p.top),Math.abs(p.base)])),momentScale=forceScale*extent,ftol=1e-9*forceScale,mtol=1e-8*momentScale;
  function evaluate(F:number,lambda:number,shape:number[]):GleEval|null{
    if(!(F>=.05&&F<=30&&Math.abs(lambda)<=1.5))return null;
    let E=0,vertical=0,M=0;const rows:GleRow[]=[];
    for(const s of slices){
      const a=s.alpha,sin=Math.sin(a),cos=Math.cos(a),ll=lambda*shape[s.i],lr=lambda*shape[s.i+1],A=cos-lr*sin,B=sin+lr*cos,tf=Math.tan(s.phi)/F,cf=s.cohesion*s.length/F,den=A+tf*B;
      if(den<=1e-8)return null;
      const N=(-s.fy+lr*s.fx-(ll-lr)*E-s.u*A-cf*B)/den;
      if(N< -ftol||!Number.isFinite(N))return null;
      const ne=Math.max(0,N),P=ne+s.u,T=cf+tf*ne,bfx=P*sin-T*cos,bfy=P*cos+T*sin,Er=E+s.fx+bfx,localM=s.moment+s.bx*bfy-s.by*bfx;
      if(!Number.isFinite(Er)||Math.abs(Er)>1e8*forceScale)return null;
      rows.push({i:s.i,normalEffective:ne,normalTotal:P,shear:T,Eleft:E,Eright:Er,Xleft:ll*E,Xright:lr*Er,baseFx:bfx,baseFy:bfy,moment:localM});
      vertical+=s.fy+bfy;M+=localM;E=Er;
    }
    return {F,lambda,force:E,vertical,moment:M,rows,shape};
  }
  function forceRoot(lambda:number,shape:number[]):GleEval|null{
    let prev:GleEval|null=null;
    for(let j=0;j<=120;j++){
      const F=.05*Math.pow(30/.05,j/120),v=evaluate(Math.min(30,F),lambda,shape);
      if(!v){prev=null;continue;}
      if(Math.abs(v.force)<=ftol)return v;
      if(prev&&prev.force*v.force<0){
        let a=prev,b=v,valid=true;
        for(let k=0;k<64;k++){
          const mid=evaluate((a.F+b.F)/2,lambda,shape);
          if(!mid){valid=false;break;}
          if(Math.abs(mid.force)<=ftol)return mid;
          if(mid.force*a.force<0)b=mid;else a=mid;
        }
        const best=Math.abs(a.force)<Math.abs(b.force)?a:b;
        if(valid&&Math.abs(best.force)<=ftol)return best;
      }prev=v;
    }return null;
  }
  function describe(v:GleEval,name:string){
    let I=0,maxLocalForce=0,maxLocalMoment=0;
    const line:{boundary:number;x_m:number;horizontal_force_kN_m:number;vertical_force_kN_m:number;thrust_elevation_m:number|null;inside:boolean|null}[]=[{boundary:0,x_m:data[0].x,horizontal_force_kN_m:0,vertical_force_kN_m:0,thrust_elevation_m:null,inside:null}];
    const issues:string[]=[];
    for(let i=0;i<n;i++){
      const row=v.rows[i],s=slices[i],p=points[i+1],E=row.Eright,lambda=v.lambda*v.shape[i+1];
      I+=row.moment;
      maxLocalForce=Math.max(maxLocalForce,Math.abs(row.Eleft-row.Eright+s.fx+row.baseFx),Math.abs(row.Xleft-row.Xright+s.fy+row.baseFy));
      if(i===n-1){maxLocalMoment=Math.max(maxLocalMoment,Math.abs(I));line.push({boundary:i+1,x_m:data[i+1].x,horizontal_force_kN_m:E,vertical_force_kN_m:row.Xright,thrust_elevation_m:null,inside:null});continue;}
      let y:number|null=null,inside:boolean|null=null;
      if(E< -10*ftol)issues.push("Traction intertranches à la limite "+(i+1)+".");
      if(Math.abs(E)<=10*ftol){
        if(Math.abs(I)>mtol){issues.push("Moment non transmissible par effort intertranche nul à la limite "+(i+1)+".");maxLocalMoment=Math.max(maxLocalMoment,Math.abs(I));}
      }else{
        y=lambda*p.x-I/E;inside=y>=p.base-1e-7*extent&&y<=p.top+1e-7*extent;
        if(!inside)issues.push("Ligne de poussée hors massif à la limite "+(i+1)+".");
      }
      if(row.normalEffective<=10*ftol)issues.push("Contact effectif nul ou quasi nul dans la tranche "+(i+1)+".");
      line.push({boundary:i+1,x_m:data[i+1].x,horizontal_force_kN_m:E,vertical_force_kN_m:row.Xright,thrust_elevation_m:y===null?null:y+y0,inside});
    }
    if(v.rows[n-1].normalEffective<=10*ftol)issues.push("Contact effectif nul ou quasi nul dans la dernière tranche.");
    if(Math.abs(v.force)>10*ftol||Math.abs(v.vertical)>10*ftol||Math.abs(v.moment)>mtol||maxLocalForce>10*ftol||maxLocalMoment>mtol)issues.push("Résidus d'équilibre hors tolérance.");
    return {method:name,equilibrium_converged:true,admissible:issues.length===0,factor_of_safety:issues.length===0?round(v.F,8):null,equilibrium_candidate_factor:round(v.F,8),lambda:round(v.lambda,8),force_residual_kN_m:v.force,vertical_residual_kN_m:v.vertical,moment_residual_kNm_m:v.moment,maximum_slice_force_residual_kN_m:maxLocalForce,issues,thrust_line:line,slices:v.rows.map((row,i)=>({slice:i+1,normal_effective_kN_m:round(row.normalEffective,8),normal_total_kN_m:round(row.normalTotal,8),mobilized_shear_kN_m:round(row.shear,8),pore_force_kN_m:round(slices[i].u,8),E_left_kN_m:round(row.Eleft,8),E_right_kN_m:round(row.Eright,8)}))};
  }
  function solveMethod(name:string,shape:number[]){
    // First check the zero-inclination case (parallel-block degeneration).
    const zero=forceRoot(0,shape);
    if(zero&&Math.abs(zero.moment)<=mtol){const z=describe(zero,name);if(z.admissible)return z;}
    const candidates:GleEval[]=[];if(zero&&Math.abs(zero.moment)<=mtol)candidates.push(zero);
    let prev:GleEval|null=null;
    for(let j=0;j<=60;j++){
      const lambda=-1.5+3*j/60,v=forceRoot(lambda,shape);
      if(!v){prev=null;continue;}
      if(Math.abs(v.moment)<=mtol)candidates.push(v);
      if(prev&&prev.moment*v.moment<0){
        let a=prev,b=v;
        for(let k=0;k<60;k++){
          const mid=forceRoot((a.lambda+b.lambda)/2,shape);
          if(!mid)break;
          if(Math.abs(mid.moment)<=mtol){candidates.push(mid);break;}
          if(mid.moment*a.moment<0)b=mid;else a=mid;
        }
      }prev=v;
    }
    if(!candidates.length)return {method:name,equilibrium_converged:false,admissible:false,factor_of_safety:null,equilibrium_candidate_factor:null,lambda:null,force_residual_kN_m:null,vertical_residual_kN_m:null,moment_residual_kNm_m:null,maximum_slice_force_residual_kN_m:null,issues:["Aucun équilibre convergent trouvé dans la recherche bornée ; revoir surface, paramètres ou actions."],thrust_line:[],slices:[]};
    const described=candidates.map(v=>describe(v,name)).sort((a,b)=>Number(b.admissible)-Number(a.admissible)||a.issues.length-b.issues.length||Math.abs(a.lambda)-Math.abs(b.lambda));
    return described[0];
  }
  const sp=solveMethod("Spencer",points.map(()=>1)),mp=solveMethod("Morgenstern-Price demi-sinus",points.map(p=>Math.sin(Math.PI*p.x/span)));
  return advanced("Équilibre complet des tranches : Spencer et Morgenstern-Price demi-sinus","Surface polygonale imposée, forces intertranches parallèles ou fonction demi-sinus. Recherche bornée F∈[0,05;30], λ∈[−1,5;1,5] ; pas d'exhaustivité des racines. Pressions d'eau moyennes prescrites sur base, pas de pression verticale d'interface distincte. Un résultat inadmissible n'est pas une justification de stabilité.",{
    slice_count:n,profile:data,slice_geometry:slices.map(s=>({slice:s.i+1,area_m2:round(s.area,8),weight_kN_m:round(s.weight,8),base_angle_deg:round(s.alpha*180/Math.PI,8),centroid_x_m:s.cx+x0,centroid_elevation_m:s.cy+y0,base_x_m:s.bx+x0,base_elevation_m:s.by+y0})),kh,kv,spencer:sp,morgenstern_price:mp,both_admissible:sp.admissible&&mp.admissible,critical_surface_search_performed:false,safety_conclusion_generated:false,search_bounds:{factor_min:.05,factor_max:30,lambda_min:-1.5,lambda_max:1.5},synthetic_weight_warning:slices.some(s=>s.weight===0)
  });
}
