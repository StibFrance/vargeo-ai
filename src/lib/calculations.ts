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
  const PaSoil=0.5*Ka*gamma*H**2;
  const PaQ=Ka*surcharge*H;
  const Pw=0.5*9.81*Hw**2;
  const Htot=PaSoil+PaQ+Pw;
  const Mover=PaSoil*H/3+PaQ*H/2+Pw*Hw/3;
  const Mres=W*B/2;
  const Rslide=mu*W+cb*B;
  const fsSlide=Htot>0?Rslide/Htot:Infinity;
  const fsOver=Mover>0?Mres/Mover:Infinity;
  const e=Mover/W;
  const qavg=W/B;
  const qmax=qavg*(1+6*e/B), qmin=qavg*(1-6*e/B);
  return {
    Ka: round(Ka,3),
    horizontal_actions_kN_per_m: { soil: round(PaSoil,2), surcharge: round(PaQ,2), water: round(Pw,2), total: round(Htot,2) },
    safety_indicators: { sliding: Number.isFinite(fsSlide)?round(fsSlide,2):null, overturning: Number.isFinite(fsOver)?round(fsOver,2):null },
    resultant_eccentricity_m: round(e,3),
    middle_third_check: Math.abs(e)<=B/6,
    base_pressure_kPa_per_m: { min: round(qmin,1), max: round(qmax,1) },
    engineering_note: "Contrôle local de mur gravitaire selon hypothèses simplifiées de Rankine. Vérifier stabilité générale, drainage, sismicité, frottement interface et combinaisons de calcul."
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
  return {substance:String(raw.substance??"Substance"), concentration_mg_kg:round(c,2), project_comparison_value_mg_kg:round(threshold,2), comparison_ratio:round(ratio,3), indicative_soil_mass_t:round(soilMassKg/1000,1), indicative_contaminant_mass_kg:round(contaminantKg,2), screening_status:ratio>1?"au-dessus de la valeur de comparaison":"au-dessous de la valeur de comparaison", engineering_note:"Calcul de masse indicatif et comparaison de screening. L'acceptabilité dépend des usages, voies d'exposition, fonds géochimiques et filières de gestion."};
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
function advanced(method:string,limits:string,outputs:Record<string,unknown>) {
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
