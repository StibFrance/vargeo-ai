export type InputField = {
  name: string;
  label: string;
  type: "number" | "text" | "textarea";
  unit?: string;
  placeholder?: string;
  defaultValue?: string | number;
};

export type ModuleDefinition = {
  code: `M${number}`;
  slug: string;
  title: string;
  short: string;
  description: string;
  standards: string[];
  fields: InputField[];
  caution: string;
};

export const MODULES: ModuleDefinition[] = [
  {
    code: "M1", slug: "strat", title: "STRAT", short: "Modèle géotechnique",
    description: "Construction et synthèse du modèle stratigraphique, pondération des paramètres et contrôle de cohérence des horizons.",
    standards: ["NF P 94-500", "NF EN ISO 22475-1", "EN 1997-2"],
    fields: [{ name: "horizons", label: "Horizons", type: "textarea", placeholder: "Nom;épaisseur(m);γ(kN/m³);φ(°);c(kPa);Em(MPa);pl*(MPa)\nArgile;2.5;19;22;15;8;0.9" }],
    caution: "La synthèse pondérée aide à structurer le modèle. Le choix des valeurs de calcul reste une décision d'ingénieur."
  },
  {
    code: "M2", slug: "pressio", title: "PRESSIO", short: "Essais pressiométriques",
    description: "Interprétation des séries Em, pl, p0, calcul de pl* et indicateurs statistiques avec détection des valeurs atypiques.",
    standards: ["NF P 94-110-1", "EN 1997-2"],
    fields: [{ name: "pressio", label: "Essais", type: "textarea", placeholder: "Profondeur(m);Em(MPa);pl(MPa);p0(MPa)\n1;8.5;1.15;0.08" }],
    caution: "Le fractile calculé est un indicateur statistique et ne constitue pas à lui seul une valeur caractéristique normative."
  },
  {
    code: "M3", slug: "fonda", title: "FONDA", short: "Fondations",
    description: "Pré-dimensionnement de fondations superficielles : capacité portante, pression admissible et tassement élastique simplifié.",
    standards: ["NF P 94-261", "NF P 94-262", "EN 1997-1", "DTU 13.1"],
    fields: [
      {name:"B",label:"Largeur B",type:"number",unit:"m",defaultValue:1.2},{name:"L",label:"Longueur L",type:"number",unit:"m",defaultValue:1.2},
      {name:"D",label:"Profondeur d'assise D",type:"number",unit:"m",defaultValue:0.8},{name:"gamma",label:"Poids volumique γ",type:"number",unit:"kN/m³",defaultValue:19},
      {name:"phi",label:"Angle φ'",type:"number",unit:"°",defaultValue:28},{name:"c",label:"Cohésion c'",type:"number",unit:"kPa",defaultValue:0},
      {name:"servicePressure",label:"Pression de service",type:"number",unit:"kPa",defaultValue:150},{name:"FS",label:"Coefficient global de sécurité",type:"number",defaultValue:3},
      {name:"Em",label:"Module élastique E de calcul (distinct de Em Ménard)",type:"number",unit:"MPa",defaultValue:15},{name:"nu",label:"Coefficient de Poisson",type:"number",defaultValue:0.3}
    ],
    caution: "Méthode analytique de pré-dimensionnement. Les vérifications NF P 94-261/262 complètes, facteurs partiels et effets de groupe doivent être validés au cas par cas."
  },
  {
    code: "M4", slug: "stab", title: "STAB", short: "Stabilité / soutènements",
    description: "Vérifications simplifiées glissement, renversement et contraintes sous base pour un soutènement gravitaire.",
    standards: ["EN 1997-1", "NF P 94-281"],
    fields: [
      {name:"H",label:"Hauteur retenue",type:"number",unit:"m",defaultValue:2},{name:"phi",label:"Angle de frottement du remblai",type:"number",unit:"°",defaultValue:30},
      {name:"gamma",label:"Poids volumique hors nappe",type:"number",unit:"kN/m³",defaultValue:19},{name:"gammaSat",label:"Poids volumique saturé",type:"number",unit:"kN/m³",defaultValue:20},{name:"surcharge",label:"Surcharge uniforme",type:"number",unit:"kPa",defaultValue:10},
      {name:"waterHeight",label:"Hauteur d'eau",type:"number",unit:"m",defaultValue:0},{name:"baseWidth",label:"Largeur de base",type:"number",unit:"m",defaultValue:1.4},
      {name:"wallWeight",label:"Poids du mur par ml",type:"number",unit:"kN/m",defaultValue:55},{name:"baseFriction",label:"Coefficient de frottement base",type:"number",defaultValue:0.55},
      {name:"baseCohesion",label:"Cohésion mobilisable en base",type:"number",unit:"kPa",defaultValue:0}
    ],
    caution: "Poids centré, sol homogène, Rankine et contact sans traction. Sous-pression sous base non calculée. Stabilité globale, drainage, sismicité et combinaisons de calcul à justifier."
  },
  {
    code: "M5", slug: "sensor", title: "SENSOR", short: "Instrumentation",
    description: "Analyse de séries instrumentées, tendance linéaire, amplitude, seuils et classement automatique de l'alerte.",
    standards: ["Procédures internes QSE", "EN 1997-1 - méthode observationnelle"],
    fields: [
      {name:"sensorType",label:"Type de capteur",type:"text",defaultValue:"Fissurimètre"},{name:"unit",label:"Unité",type:"text",defaultValue:"mm"},
      {name:"warningThreshold",label:"Seuil vigilance",type:"number",defaultValue:2},{name:"alertThreshold",label:"Seuil alerte",type:"number",defaultValue:4},
      {name:"series",label:"Série de mesures",type:"textarea",placeholder:"2026-09-01;0.0\n2026-09-08;0.4\n2026-09-15;0.7"}
    ],
    caution: "Les seuils doivent être définis pour chaque ouvrage et chaque capteur dans le plan d'instrumentation."
  },
  {
    code: "M6", slug: "struct", title: "STRUCT", short: "Structure / interaction sol-structure",
    description: "Descente de charges simplifiée et contrôle de pression de service transmis aux fondations.",
    standards: ["EN 1990", "EN 1991", "EN 1992"],
    fields: [
      {name:"span",label:"Portée",type:"number",unit:"m",defaultValue:5},{name:"tributaryWidth",label:"Largeur tributaire",type:"number",unit:"m",defaultValue:3},
      {name:"deadLoad",label:"Charges permanentes Gk",type:"number",unit:"kN/m²",defaultValue:6},{name:"liveLoad",label:"Charges variables Qk",type:"number",unit:"kN/m²",defaultValue:2.5},
      {name:"serviceAxial",label:"Effort vertical de service",type:"number",unit:"kN",defaultValue:350},{name:"footingB",label:"Semelle B",type:"number",unit:"m",defaultValue:1.6},
      {name:"footingL",label:"Semelle L",type:"number",unit:"m",defaultValue:1.6}
    ],
    caution: "Outil de cohérence et de transfert des charges. Il ne remplace pas une note de calcul structure complète."
  },
  {
    code: "M7", slug: "enviro", title: "ENVIRO", short: "Environnement",
    description: "Registre de risques environnementaux, criticité et hiérarchisation des mesures de maîtrise.",
    standards: ["ISO 14001 - principes", "Procédures chantier / QSE"],
    fields: [{name:"risks",label:"Risques",type:"textarea",placeholder:"Risque;probabilité(1-5);gravité(1-5);maîtrise(0-100%)\nRejet boues;3;4;50"}],
    caution: "Le score aide à hiérarchiser. Les obligations réglementaires applicables au site restent à vérifier séparément."
  },
  {
    code: "M8", slug: "hydro", title: "HYDRO", short: "Hydrogéologie",
    description: "Perméabilité par loi de Darcy et estimation de transmissivité par relation de Thiem en régime simplifié.",
    standards: ["EN 1997-2", "NF EN ISO 22282 - selon essai"],
    fields: [
      {name:"Q",label:"Débit Darcy Q",type:"number",unit:"m³/s",defaultValue:0.0002},{name:"length",label:"Longueur d'écoulement L",type:"number",unit:"m",defaultValue:1},
      {name:"area",label:"Section A",type:"number",unit:"m²",defaultValue:0.01},{name:"headLoss",label:"Perte de charge Δh",type:"number",unit:"m",defaultValue:0.5},
      {name:"pumpQ",label:"Débit de pompage",type:"number",unit:"m³/s",defaultValue:0.002},{name:"drawdown",label:"Différence de charge entre rayons r et rw",type:"number",unit:"m",defaultValue:1.2},
      {name:"radius",label:"Rayon d'observation r",type:"number",unit:"m",defaultValue:20},{name:"wellRadius",label:"Rayon du puits rw",type:"number",unit:"m",defaultValue:0.1},
      {name:"aquiferThickness",label:"Épaisseur aquifère",type:"number",unit:"m",defaultValue:8}
    ],
    caution: "Les relations utilisées supposent un milieu homogène et des conditions hydrauliques simplifiées."
  },
  {
    code: "M9", slug: "pollu", title: "POLLU", short: "Sites et sols pollués",
    description: "Comparaison concentration/seuil de projet et estimation de masse de contaminant dans un volume de sol.",
    standards: ["Méthodologie nationale SSP", "Référentiels analytiques du projet"],
    fields: [
      {name:"substance",label:"Substance",type:"text",defaultValue:"Hydrocarbures C10-C40"},{name:"concentration",label:"Concentration mesurée",type:"number",unit:"mg/kg",defaultValue:650},
      {name:"threshold",label:"Valeur de comparaison projet",type:"number",unit:"mg/kg",defaultValue:500},{name:"soilDensity",label:"Masse volumique du sol",type:"number",unit:"t/m³",defaultValue:1.8},
      {name:"volume",label:"Volume concerné",type:"number",unit:"m³",defaultValue:120}
    ],
    caution: "Une valeur de comparaison n'est pas automatiquement un seuil réglementaire de danger. L'interprétation SSP dépend de l'usage et du schéma conceptuel."
  },
  ...[
  {
    "code": "M10",
    "slug": "earth-pressure",
    "title": "TERRES",
    "short": "Pressions des terres",
    "description": "Diagrammes Rankine de poussée et butée, pression au repos de Jaky, surcharge et nappe, avec résultantes et moments.",
    "standards": [
      "EN 1997-1",
      "NF P 94-281",
      "NF P 94-282"
    ],
    "fields": [
      {
        "name": "H",
        "label": "Hauteur de sol",
        "type": "number",
        "unit": "m",
        "defaultValue": 4
      },
      {
        "name": "phi",
        "label": "Angle de frottement effectif",
        "type": "number",
        "unit": "°",
        "defaultValue": 30
      },
      {
        "name": "gammaDry",
        "label": "Poids volumique au-dessus de la nappe",
        "type": "number",
        "unit": "kN/m³",
        "defaultValue": 18
      },
      {
        "name": "gammaSat",
        "label": "Poids volumique saturé",
        "type": "number",
        "unit": "kN/m³",
        "defaultValue": 20
      },
      {
        "name": "waterDepth",
        "label": "Profondeur de nappe sous le terrain",
        "type": "number",
        "unit": "m",
        "defaultValue": 2
      },
      {
        "name": "q",
        "label": "Surcharge uniforme",
        "type": "number",
        "unit": "kPa",
        "defaultValue": 10
      }
    ],
    "caution": "PRÉ-DIMENSIONNEMENT — Sol homogène sans cohésion, terrain horizontal et écran vertical lisse. Butée théorique à ne pas considérer comme mobilisée sans justification. Aucun calcul de fiche, ancrage, déformation ou phasage."
  },
  {
    "code": "M11",
    "slug": "deep-foundations",
    "title": "PIEUX",
    "short": "Pieux / micropieux axiaux",
    "description": "Somme des résistances axiales de fût par couche et de pointe à partir de valeurs de calcul fournies par l'ingénieur.",
    "standards": [
      "EN 1997-1",
      "NF P 94-262"
    ],
    "fields": [
      {
        "name": "D",
        "label": "Diamètre équivalent de fût",
        "type": "number",
        "unit": "m",
        "defaultValue": 0.25
      },
      {
        "name": "tipDiameter",
        "label": "Diamètre de pointe",
        "type": "number",
        "unit": "m",
        "defaultValue": 0.25
      },
      {
        "name": "qb",
        "label": "Résistance unitaire de pointe de calcul",
        "type": "number",
        "unit": "kPa",
        "defaultValue": 1000
      },
      {
        "name": "NEd",
        "label": "Compression de calcul hors frottement négatif",
        "type": "number",
        "unit": "kN",
        "defaultValue": 150
      },
      {
        "name": "drag",
        "label": "Effort de frottement négatif à ajouter",
        "type": "number",
        "unit": "kN",
        "defaultValue": 0
      },
      {
        "name": "layers",
        "label": "Couche; épaisseur (m); qs de calcul (kPa)",
        "type": "textarea",
        "defaultValue": "Sables;5;60\nMarnes;5;100"
      }
    ],
    "caution": "PRÉ-DIMENSIONNEMENT — Pieu circulaire isolé en compression; fournir qs et qb justifiés et déjà minorés. Ne pas compter de frottement positif dans les zones de frottement négatif. Pas de traction, groupe, flambement, tassement, résistance structurelle ni dimensionnement réglementaire automatique."
  },
  {
    "code": "M12",
    "slug": "settlement",
    "title": "TASS",
    "short": "Tassement œdométrique / consolidation",
    "description": "Calcul unidimensionnel multicouche à module œdométrique constant et temps t90 indicatif par couche.",
    "standards": [
      "EN 1997-1",
      "NF P 94-261",
      "NF EN ISO 17892-5"
    ],
    "fields": [
      {
        "name": "layers",
        "label": "Couche; H (m); Mœd (MPa); Δσ' moyenne (kPa); cv (m²/s); Hdr (m)",
        "type": "textarea",
        "defaultValue": "Argile;3;5;50;0.0000001;1.5\nLimon;2;10;30;0.000001;2"
      }
    ],
    "caution": "PRÉ-DIMENSIONNEMENT — Contrainte additionnelle moyenne et module à fournir pour chaque couche. Chargement instantané, consolidation 1D de Terzaghi par couche. Pas de consolidation secondaire, déchargement, gonflement ni interaction entre couches."
  },
  {
    "code": "M13",
    "slug": "slope-bishop",
    "title": "BISHOP",
    "short": "Stabilité circulaire par tranches",
    "description": "Facteur de sécurité de Bishop simplifié sur une surface circulaire unique, avec géométrie des tranches fournie.",
    "standards": [
      "EN 1997-1"
    ],
    "fields": [
      {
        "name": "slices",
        "label": "Largeur (m); poids (kN/m); pente base (°); u (kPa); φ' (°); c' (kPa)",
        "type": "textarea",
        "defaultValue": "2;100;10;0;30;5\n2;140;25;0;30;5\n2;120;40;0;30;5"
      }
    ],
    "caution": "PRÉ-DIMENSIONNEMENT — Tranches verticales d'une surface circulaire déjà définie, poids par mètre hors plan, pas de forces externes, séisme ni renfort. Ne recherche pas la surface critique; un résultat isolé ne démontre pas la stabilité globale."
  },
  {
    "code": "M14",
    "slug": "laboratory",
    "title": "LAB",
    "short": "Indices géotechniques de laboratoire",
    "description": "Indice de plasticité, indice de liquidité, indice de consistance et restitution de la VBS fournie.",
    "standards": [
      "NF EN ISO 17892-12",
      "NF P 94-068"
    ],
    "fields": [
      {
        "name": "wL",
        "label": "Limite de liquidité",
        "type": "number",
        "unit": "%",
        "defaultValue": 45
      },
      {
        "name": "wP",
        "label": "Limite de plasticité",
        "type": "number",
        "unit": "%",
        "defaultValue": 22
      },
      {
        "name": "w",
        "label": "Teneur en eau naturelle",
        "type": "number",
        "unit": "%",
        "defaultValue": 30
      },
      {
        "name": "vbs",
        "label": "Valeur au bleu mesurée",
        "type": "number",
        "unit": "g/100 g",
        "defaultValue": 2
      }
    ],
    "caution": "PRÉ-DIMENSIONNEMENT — Indices à partir d'essais validés, sans classification GTR automatique ni déduction de sensibilité RGA à partir d'un seul indice."
  },
  {
    "code": "M15",
    "slug": "rock-stability",
    "title": "ROCHE",
    "short": "Glissement plan rocheux",
    "description": "Équilibre d'un bloc sur une discontinuité plane, poids, résistance au cisaillement et sous-pression.",
    "standards": [
      "EN 1997-1"
    ],
    "fields": [
      {
        "name": "W",
        "label": "Poids du bloc",
        "type": "number",
        "unit": "kN",
        "defaultValue": 300
      },
      {
        "name": "dip",
        "label": "Pendage du plan",
        "type": "number",
        "unit": "°",
        "defaultValue": 35
      },
      {
        "name": "phi",
        "label": "Frottement effectif de la discontinuité",
        "type": "number",
        "unit": "°",
        "defaultValue": 30
      },
      {
        "name": "c",
        "label": "Cohésion effective",
        "type": "number",
        "unit": "kPa",
        "defaultValue": 5
      },
      {
        "name": "area",
        "label": "Surface de contact",
        "type": "number",
        "unit": "m²",
        "defaultValue": 8
      },
      {
        "name": "U",
        "label": "Sous-pression normale résultante",
        "type": "number",
        "unit": "kN",
        "defaultValue": 0
      }
    ],
    "caution": "PRÉ-DIMENSIONNEMENT — Bloc rigide, rupture plane déjà identifiée et débouchante. Pas de vérification cinématique, coin, basculement, eau dans fissure, séisme, ancrage ni masses rocheuses complexes."
  },
  {
    "code": "M16",
    "slug": "hydraulic-gradient",
    "title": "HYDRAU",
    "short": "Gradient hydraulique / boulance",
    "description": "Comparaison du gradient ascendant moyen au gradient critique théorique d'un sol saturé sans cohésion.",
    "standards": [
      "EN 1997-1",
      "NF P 94-282"
    ],
    "fields": [
      {
        "name": "gammaSat",
        "label": "Poids volumique saturé",
        "type": "number",
        "unit": "kN/m³",
        "defaultValue": 20
      },
      {
        "name": "dh",
        "label": "Différence de charge ascendante",
        "type": "number",
        "unit": "m",
        "defaultValue": 2
      },
      {
        "name": "L",
        "label": "Longueur d'écoulement",
        "type": "number",
        "unit": "m",
        "defaultValue": 3
      }
    ],
    "caution": "PRÉ-DIMENSIONNEMENT — Cas homogène, écoulement vertical ascendant unidimensionnel. Ne traite pas les gradients locaux, renard hydraulique, érosion interne, soulèvement de fond de fouille ou écoulement MEF."
  },
  {
    "code": "M17",
    "slug": "footing-contact",
    "title": "CONTACT",
    "short": "Semelle excentrée / contact",
    "description": "Excentricités biaxiales, noyau central, contraintes élastiques sous semelle en contact intégral et aire effective indicative.",
    "standards": [
      "EN 1997-1",
      "NF P 94-261"
    ],
    "fields": [
      {
        "name": "B",
        "label": "Largeur B",
        "type": "number",
        "unit": "m",
        "defaultValue": 2
      },
      {
        "name": "L",
        "label": "Longueur L",
        "type": "number",
        "unit": "m",
        "defaultValue": 3
      },
      {
        "name": "N",
        "label": "Effort normal de compression",
        "type": "number",
        "unit": "kN",
        "defaultValue": 600
      },
      {
        "name": "ML",
        "label": "Moment autour de l'axe parallèle à L",
        "type": "number",
        "unit": "kN·m",
        "defaultValue": 30
      },
      {
        "name": "MB",
        "label": "Moment autour de l'axe parallèle à B",
        "type": "number",
        "unit": "kN·m",
        "defaultValue": 20
      }
    ],
    "caution": "PRÉ-DIMENSIONNEMENT — Semelle rigide rectangulaire sous compression et moments; aucune capacité portante ni résistance au glissement. Si décollement, les contraintes de contact partiel ne sont pas calculées."
  },
  {
    "code": "M18",
    "slug": "reinforcement",
    "title": "RENFORT",
    "short": "Renforcement de sol — contrôle d'une nappe",
    "description": "Contrôle indicatif de traction et d'arrachement d'une nappe par mètre de largeur avec résistance d'interface fournie.",
    "standards": [
      "EN 1997-1",
      "NF P 94-270"
    ],
    "fields": [
      {
        "name": "T",
        "label": "Traction de calcul par mètre",
        "type": "number",
        "unit": "kN/m",
        "defaultValue": 30
      },
      {
        "name": "Rd",
        "label": "Résistance en traction de calcul",
        "type": "number",
        "unit": "kN/m",
        "defaultValue": 60
      },
      {
        "name": "Le",
        "label": "Longueur résistante au-delà de la surface de rupture",
        "type": "number",
        "unit": "m",
        "defaultValue": 2
      },
      {
        "name": "tau",
        "label": "Contrainte tangentielle d'interface de calcul par face",
        "type": "number",
        "unit": "kPa",
        "defaultValue": 15
      }
    ],
    "caution": "PRÉ-DIMENSIONNEMENT — Renforcement plan continu à deux faces, interface uniforme, valeurs de calcul déjà justifiées. Ne vérifie ni liaison au parement, ni fluage, ni stabilité globale/interne de l'ouvrage."
  },
  {
    "code": "M19",
    "slug": "settlement-trough",
    "title": "CUVETTE",
    "short": "Cuvette de tassement — tunnel",
    "description": "Profil transversal gaussien empirique en champ libre à partir de la perte de volume et de la largeur de cuvette.",
    "standards": [
      "EN 1997-1"
    ],
    "fields": [
      {
        "name": "area",
        "label": "Section excavée",
        "type": "number",
        "unit": "m²",
        "defaultValue": 35
      },
      {
        "name": "loss",
        "label": "Perte de volume",
        "type": "number",
        "unit": "%",
        "defaultValue": 1
      },
      {
        "name": "i",
        "label": "Paramètre de largeur de cuvette i",
        "type": "number",
        "unit": "m",
        "defaultValue": 6
      },
      {
        "name": "x",
        "label": "Distance transversale à l'axe",
        "type": "number",
        "unit": "m",
        "defaultValue": 5
      }
    ],
    "caution": "PRÉ-DIMENSIONNEMENT — Approche empirique de champ libre, paramètres à calibrer; pas de modèle de tunnel, de phases, de structure existante, de convergence ni de déformation longitudinale."
  },
  {
    "code": "M20",
    "slug": "menard-bearing",
    "title": "MENARD",
    "short": "Portance pressiométrique — contrôle net",
    "description": "Estimation de résistance nette à partir de pl* équivalente, kp et coefficient de réduction fournis par l'ingénieur.",
    "standards": [
      "NF P 94-261",
      "NF EN ISO 22476-4",
      "EN 1997-1"
    ],
    "fields": [
      {
        "name": "ple",
        "label": "Pression limite nette équivalente pl*",
        "type": "number",
        "unit": "MPa",
        "defaultValue": 1
      },
      {
        "name": "kp",
        "label": "Facteur de portance pressiométrique choisi",
        "type": "number",
        "defaultValue": 0.8
      },
      {
        "name": "factor",
        "label": "Diviseur global de résistance prescrit",
        "type": "number",
        "defaultValue": 2
      },
      {
        "name": "qnet",
        "label": "Contrainte nette de calcul appliquée",
        "type": "number",
        "unit": "kPa",
        "defaultValue": 250
      }
    ],
    "caution": "PRÉ-DIMENSIONNEMENT — Contrôle algébrique de pré-dimensionnement, non application automatique de la NF P 94-261. L'ingénieur justifie pl* équivalente, kp, facteurs, situations de calcul et profondeur; aucun calcul de tassement ni excentricité."
  },
  {
    "code": "M21",
    "slug": "slope-search",
    "title": "STAB PRO",
    "short": "Recherche de surfaces circulaires",
    "description": "Exploration discrète de cercles sur profil topographique 2D et comparaison Bishop / Fellenius en sol homogène avec nappe horizontale facultative.",
    "standards": [
      "EN 1997-1"
    ],
    "fields": [
      {
        "name": "terrain",
        "label": "Points du profil de gauche (amont) à droite (aval) : x (m); altitude (m)",
        "type": "textarea",
        "defaultValue": "0;10\n5;10\n15;2\n25;2"
      },
      {
        "name": "gamma",
        "label": "Poids volumique hors nappe",
        "type": "number",
        "unit": "kN/m³",
        "defaultValue": 18
      },
      {
        "name": "gammaSat",
        "label": "Poids volumique saturé",
        "type": "number",
        "unit": "kN/m³",
        "defaultValue": 20
      },
      {
        "name": "phi",
        "label": "Angle de frottement effectif",
        "type": "number",
        "unit": "°",
        "defaultValue": 28
      },
      {
        "name": "c",
        "label": "Cohésion effective",
        "type": "number",
        "unit": "kPa",
        "defaultValue": 8
      },
      {
        "name": "waterElevation",
        "label": "Altitude horizontale de la nappe (sous la cote minimale si sèche)",
        "type": "number",
        "unit": "m",
        "defaultValue": -100
      },
      {
        "name": "minBase",
        "label": "Altitude minimale autorisée des surfaces",
        "type": "number",
        "unit": "m",
        "defaultValue": -5
      },
      {
        "name": "grid",
        "label": "Nombre de positions de recherche (10–25)",
        "type": "number",
        "defaultValue": 18
      },
      {
        "name": "sliceCount",
        "label": "Nombre minimal de tranches (20–100)",
        "type": "number",
        "defaultValue": 50
      }
    ],
    "caution": "PRÉ-DIMENSIONNEMENT — Recherche limitée au maillage discret, sol homogène, surface circulaire de gauche à droite, sans charges externes ni renfort. Ne garantit pas un minimum global et ne traite pas la circulation d'eau en régime transitoire, les couches faibles, le séisme ou les ruptures non circulaires."
  },
  {
    "code": "M22",
    "slug": "gabion-wall",
    "title": "GABIONS",
    "short": "Mur en gabions / mur poids par lits",
    "description": "Géométrie par lits de gabions de largeur et densité distinctes, équilibre externe avec surcharge, nappe et sous-pression prescrite, contraintes de contact avec décollement.",
    "standards": [
      "EN 1997-1",
      "NF P 94-281"
    ],
    "fields": [
      {
        "name": "courses",
        "label": "Lits du bas vers le haut : largeur (m); hauteur (m); poids volumique apparent (kN/m³)",
        "type": "textarea",
        "defaultValue": "2;1;18\n1.5;1;18\n1;1;18"
      },
      {
        "name": "phi",
        "label": "Angle de frottement effectif du remblai",
        "type": "number",
        "unit": "°",
        "defaultValue": 30
      },
      {
        "name": "gammaDry",
        "label": "Poids volumique du remblai hors nappe",
        "type": "number",
        "unit": "kN/m³",
        "defaultValue": 18
      },
      {
        "name": "gammaSat",
        "label": "Poids volumique du remblai saturé",
        "type": "number",
        "unit": "kN/m³",
        "defaultValue": 20
      },
      {
        "name": "waterDepth",
        "label": "Profondeur de nappe sous le sommet du mur",
        "type": "number",
        "unit": "m",
        "defaultValue": 3
      },
      {
        "name": "q",
        "label": "Surcharge uniforme",
        "type": "number",
        "unit": "kPa",
        "defaultValue": 10
      },
      {
        "name": "baseFriction",
        "label": "Coefficient de frottement de calcul à la base",
        "type": "number",
        "defaultValue": 0.55
      },
      {
        "name": "heelUplift",
        "label": "Pression de soulèvement prescrite au talon (nulle au pied)",
        "type": "number",
        "unit": "kPa",
        "defaultValue": 0
      },
      {
        "name": "qResistance",
        "label": "Résistance de contact fournie par l'ingénieur",
        "type": "number",
        "unit": "kPa",
        "defaultValue": 200
      }
    ],
    "caution": "PRÉ-DIMENSIONNEMENT — Parement arrière vertical et aligné, fondation horizontale, base rigide, remblai horizontal sans cohésion, sans contrebutée. Ne traite pas la résistance des cages, interfaces entre lits, corrosion, déformations, drainage, stabilité globale, sismicité ni combinaisons normatives."
  },
  {
    "code": "M23",
    "slug": "elastic-screen",
    "title": "ECRAN",
    "short": "Écran de soutènement — modèle de poutre sur ressorts",
    "description": "Éléments finis 1D de poutre Euler-Bernoulli encastrée au pied, charge latérale linéaire prescrite, ressorts Winkler dans la zone enterrée et ressort optionnel en tête.",
    "standards": [
      "EN 1997-1",
      "NF P 94-282"
    ],
    "fields": [
      {
        "name": "length",
        "label": "Longueur totale de l'écran",
        "type": "number",
        "unit": "m",
        "defaultValue": 8
      },
      {
        "name": "excavationDepth",
        "label": "Profondeur du début des ressorts sous la tête",
        "type": "number",
        "unit": "m",
        "defaultValue": 4
      },
      {
        "name": "EI",
        "label": "Rigidité en flexion EI pour la bande modélisée",
        "type": "number",
        "unit": "kN·m²",
        "defaultValue": 100000
      },
      {
        "name": "qHead",
        "label": "Charge latérale linéique nette en tête",
        "type": "number",
        "unit": "kN/m",
        "defaultValue": 0
      },
      {
        "name": "qToe",
        "label": "Charge latérale linéique nette en pied",
        "type": "number",
        "unit": "kN/m",
        "defaultValue": 50
      },
      {
        "name": "k",
        "label": "Raideur Winkler par longueur et déplacement",
        "type": "number",
        "unit": "kN/m²",
        "defaultValue": 10000
      },
      {
        "name": "kHead",
        "label": "Raideur du ressort de translation en tête",
        "type": "number",
        "unit": "kN/m",
        "defaultValue": 0
      },
      {
        "name": "elements",
        "label": "Nombre d'éléments (8–60)",
        "type": "number",
        "defaultValue": 24
      }
    ],
    "caution": "PRÉ-DIMENSIONNEMENT — Moteur élastique 1D à encastrement imposé en pied : l'ingénieur prescrit les pressions nettes et raideurs compatibles. Pas de calcul de fiche, butée limite, non-linéarité, décollement du sol, phasage, tirants multiples ni résistance structurelle. Ne constitue pas un solveur MEF géotechnique 2D."
  },
  {
    "code": "M24",
    "slug": "micropile-pro",
    "title": "MICROPIEUX PRO",
    "short": "Micropieu isolé — compression et traction",
    "description": "Résistances axiales de fût et de pointe, enveloppes de compression et de traction, comparaison aux résistances structurelles fournies et charge critique élastique d'Euler.",
    "standards": [
      "NF P 94-262",
      "NF EN 14199",
      "EN 1993-1-1"
    ],
    "fields": [
      {
        "name": "D",
        "label": "Diamètre de scellement retenu",
        "type": "number",
        "unit": "m",
        "defaultValue": 0.18
      },
      {
        "name": "tipDiameter",
        "label": "Diamètre de pointe retenu",
        "type": "number",
        "unit": "m",
        "defaultValue": 0.18
      },
      {
        "name": "qb",
        "label": "Résistance unitaire de pointe de calcul",
        "type": "number",
        "unit": "kPa",
        "defaultValue": 0
      },
      {
        "name": "layers",
        "label": "Couche; longueur mobilisable (m); qs compression de calcul (kPa); qs traction de calcul (kPa)",
        "type": "textarea",
        "defaultValue": "Marne;6;100;80\nCalcaire;4;180;150"
      },
      {
        "name": "compression",
        "label": "Action de compression de calcul hors frottement négatif",
        "type": "number",
        "unit": "kN",
        "defaultValue": 180
      },
      {
        "name": "drag",
        "label": "Frottement négatif de calcul (hors fût résistant)",
        "type": "number",
        "unit": "kN",
        "defaultValue": 0
      },
      {
        "name": "tension",
        "label": "Action de traction de calcul",
        "type": "number",
        "unit": "kN",
        "defaultValue": 80
      },
      {
        "name": "compressionRd",
        "label": "Résistance structurelle de calcul en compression, hors flambement",
        "type": "number",
        "unit": "kN",
        "defaultValue": 350
      },
      {
        "name": "tensionRd",
        "label": "Résistance structurelle de calcul en traction",
        "type": "number",
        "unit": "kN",
        "defaultValue": 250
      },
      {
        "name": "EI",
        "label": "Rigidité effective en flexion de la section",
        "type": "number",
        "unit": "kN·m²",
        "defaultValue": 300
      },
      {
        "name": "freeLength",
        "label": "Longueur non contreventée ou équivalente justifiée",
        "type": "number",
        "unit": "m",
        "defaultValue": 1.5
      },
      {
        "name": "K",
        "label": "Coefficient de longueur de flambement",
        "type": "number",
        "defaultValue": 1
      }
    ],
    "caution": "PRÉ-DIMENSIONNEMENT — Résistances de calcul à justifier par l'ingénieur, distinctes pour traction et compression. Euler est une charge critique idéale, pas une résistance de flambement de calcul. Pas de calcul de groupe, effet P-Δ, imperfection, corrosion, essais de conformité, vérinage, tassements ni dimensionnement automatique NF P 94-262."
  },
  {
    "code": "M25",
    "slug": "pile-group",
    "title": "GROUP PIEUX",
    "short": "Groupe de pieux sous massif rigide",
    "description": "Répartition élastique de l'effort normal et des moments biaxiaux sur un groupe de ressorts axiaux de rigidités et résistances individuelles prescrites.",
    "standards": [
      "EN 1997-1",
      "NF P 94-262"
    ],
    "fields": [
      {
        "name": "piles",
        "label": "Identifiant; x (m); y (m); raideur axiale (kN/m); Rd compression (kN); Rd traction (kN)",
        "type": "textarea",
        "defaultValue": "P1;-1;-1;30000;250;100\nP2;1;-1;30000;250;100\nP3;1;1;30000;250;100\nP4;-1;1;30000;250;100"
      },
      {
        "name": "N",
        "label": "Effort normal (positif vers le bas)",
        "type": "number",
        "unit": "kN",
        "defaultValue": 600
      },
      {
        "name": "My",
        "label": "Moment conjugué à la répartition suivant x",
        "type": "number",
        "unit": "kN·m",
        "defaultValue": 60
      },
      {
        "name": "Mx",
        "label": "Moment conjugué à la répartition suivant y",
        "type": "number",
        "unit": "kN·m",
        "defaultValue": 40
      }
    ],
    "caution": "PRÉ-DIMENSIONNEMENT — Massif parfaitement rigide, pieux verticaux et ressorts axiaux indépendants bilatéraux. Les moments sont définis par My = Σ(x·Ni), Mx = Σ(y·Ni). Pas d'interaction de groupe dans le sol, bloc de rupture, flexion du massif, effet latéral, ni redistribution après plastification ou arrachement."
  },
  {
    "code": "M26",
    "slug": "soil-nail",
    "title": "CLOUAGE",
    "short": "Clou / tirant — résistance axiale élémentaire",
    "description": "Contrôle du tendon, de la tête et du scellement derrière une surface de rupture imposée, à partir de valeurs de calcul fournies.",
    "standards": [
      "NF EN 14490",
      "NF EN 1537",
      "NF P 94-270"
    ],
    "fields": [
      {
        "name": "T",
        "label": "Effort axial de calcul",
        "type": "number",
        "unit": "kN",
        "defaultValue": 60
      },
      {
        "name": "D",
        "label": "Diamètre de scellement",
        "type": "number",
        "unit": "m",
        "defaultValue": 0.12
      },
      {
        "name": "bondLength",
        "label": "Longueur de scellement résistante au-delà de la surface",
        "type": "number",
        "unit": "m",
        "defaultValue": 4
      },
      {
        "name": "bondStress",
        "label": "Adhérence sol-scellement de calcul",
        "type": "number",
        "unit": "kPa",
        "defaultValue": 70
      },
      {
        "name": "tendonRd",
        "label": "Résistance axiale de calcul du tendon",
        "type": "number",
        "unit": "kN",
        "defaultValue": 150
      },
      {
        "name": "headRd",
        "label": "Résistance de calcul de la tête / connexion",
        "type": "number",
        "unit": "kN",
        "defaultValue": 120
      },
      {
        "name": "inclination",
        "label": "Inclinaison sous l'horizontale",
        "type": "number",
        "unit": "°",
        "defaultValue": 15
      },
      {
        "name": "spacing",
        "label": "Espacement horizontal des éléments",
        "type": "number",
        "unit": "m",
        "defaultValue": 1.5
      }
    ],
    "caution": "PRÉ-DIMENSIONNEMENT — Contrôle élémentaire en traction, sans détermination de la surface critique, des efforts mobilisés, de la longueur libre, ni de la résistance du parement. Pas de vérification de stabilité globale, clouage passif, phasage, corrosion, fluage ou essais. L'effort horizontal affiché est une projection de l'action prescrite."
  },
  {
    "code": "M27",
    "slug": "supported-screen",
    "title": "PAROIS PRO",
    "short": "Écran élastique avec plusieurs appuis",
    "description": "Poutre 1D Winkler à pied encastré avec appuis de translation bilatéraux aux profondeurs choisies et pressions latérales nettes prescrites.",
    "standards": [
      "EN 1997-1",
      "NF P 94-282"
    ],
    "fields": [
      {
        "name": "length",
        "label": "Longueur totale de l'écran",
        "type": "number",
        "unit": "m",
        "defaultValue": 8
      },
      {
        "name": "excavationDepth",
        "label": "Profondeur du début des ressorts de sol",
        "type": "number",
        "unit": "m",
        "defaultValue": 4
      },
      {
        "name": "EI",
        "label": "Rigidité en flexion EI pour la bande",
        "type": "number",
        "unit": "kN·m²",
        "defaultValue": 100000
      },
      {
        "name": "qHead",
        "label": "Charge latérale nette en tête",
        "type": "number",
        "unit": "kN/m",
        "defaultValue": 0
      },
      {
        "name": "qToe",
        "label": "Charge latérale nette en pied",
        "type": "number",
        "unit": "kN/m",
        "defaultValue": 50
      },
      {
        "name": "k",
        "label": "Raideur Winkler par longueur et déplacement",
        "type": "number",
        "unit": "kN/m²",
        "defaultValue": 10000
      },
      {
        "name": "kHead",
        "label": "Raideur additionnelle en tête",
        "type": "number",
        "unit": "kN/m",
        "defaultValue": 0
      },
      {
        "name": "elements",
        "label": "Nombre d'éléments (8–60)",
        "type": "number",
        "defaultValue": 32
      },
      {
        "name": "supports",
        "label": "Appuis : identifiant; profondeur (m); raideur horizontale (kN/m); déplacement imposé (mm)",
        "type": "textarea",
        "defaultValue": "A1;1;20000;0\nA2;3;15000;0"
      }
    ],
    "caution": "PRÉ-DIMENSIONNEMENT — Appuis linéaires bilatéraux équivalents, par bande modélisée. Les réactions ne sont pas automatiquement des efforts de tirant ; contrôler sens, espacement, inclinaison, mobilisation, précontrainte et résistance. Pas de phasage, fiche libre, décollement, butée limite, non-linéarité du massif ou MEF 2D."
  },
  {
    "code": "M28",
    "slug": "rigid-raft",
    "title": "RADIER",
    "short": "Radier rigide — contact Winkler sans traction",
    "description": "Équilibre vertical et biaxial d'un radier rectangulaire infiniment rigide sur ressorts de sol en compression uniquement, avec carte de pression de contact.",
    "standards": [
      "NF P 94-261",
      "EN 1997-1"
    ],
    "fields": [
      {
        "name": "B",
        "label": "Dimension suivant x",
        "type": "number",
        "unit": "m",
        "defaultValue": 6
      },
      {
        "name": "L",
        "label": "Dimension suivant y",
        "type": "number",
        "unit": "m",
        "defaultValue": 8
      },
      {
        "name": "N",
        "label": "Compression totale de service",
        "type": "number",
        "unit": "kN",
        "defaultValue": 4000
      },
      {
        "name": "My",
        "label": "Moment conjugué suivant x (Σ x·R)",
        "type": "number",
        "unit": "kN·m",
        "defaultValue": 1200
      },
      {
        "name": "Mx",
        "label": "Moment conjugué suivant y (Σ y·R)",
        "type": "number",
        "unit": "kN·m",
        "defaultValue": 800
      },
      {
        "name": "ks",
        "label": "Module de réaction du sol prescrit",
        "type": "number",
        "unit": "kN/m³",
        "defaultValue": 15000
      },
      {
        "name": "qLimit",
        "label": "Pression de comparaison de service prescrite",
        "type": "number",
        "unit": "kPa",
        "defaultValue": 180
      },
      {
        "name": "nx",
        "label": "Cellules suivant x (8–50)",
        "type": "number",
        "defaultValue": 24
      },
      {
        "name": "ny",
        "label": "Cellules suivant y (8–50)",
        "type": "number",
        "defaultValue": 24
      }
    ],
    "caution": "PRÉ-DIMENSIONNEMENT — Radier infiniment rigide, ks uniforme calibré, ressorts locaux sans traction ni plasticité. Le module de réaction dépend de l'ouvrage. Pas de flexion, poinçonnement, interaction entre ressorts, tassement par couches, vérification ELU/ELS normative ou ferraillage. Affiner la grille et comparer au modèle réel."
  },
  {
    "code": "M29",
    "slug": "cpt-pro",
    "title": "CPT PRO",
    "short": "Interprétation CPT / CPTu — paramètres normalisés",
    "description": "Correction de pointe CPTu par coefficient d'aire, résistance nette, frottements, Qt, Fr, Bq et indice Ic à normalisation linéaire.",
    "standards": [
      "NF EN ISO 22476-1",
      "EN 1997-2"
    ],
    "fields": [
      {
        "name": "areaRatio",
        "label": "Rapport d'aires du cône étalonné a (CPTu)",
        "type": "number",
        "defaultValue": 0.8
      },
      {
        "name": "measurements",
        "label": "Profondeur (m); qc (MPa); fs (kPa); u2 (kPa ou NA pour CPT); σv totale (kPa); u0 (kPa)",
        "type": "textarea",
        "defaultValue": "1;2.5;45;80;19;0\n2;4;65;120;38;10\n3;6;70;100;57;20"
      }
    ],
    "caution": "PRÉ-DIMENSIONNEMENT — CPT sans u2 : qc utilisé comme approximation non corrigée de qt, Bq indisponible. Ic calculé avec Qt (n=1), non avec Qtn à exposant variable. Pas de classement lithologique automatique, corrélation automatique c'/φ'/Em, liquéfaction, diagnostic RGA ou portance normative. Contrôler saturation, zéro, étalonnage et contraintes fournies."
  },
  {
    "code": "M30",
    "slug": "fem-plane-strain",
    "title": "FEM 2D",
    "short": "Éléments finis 2D — massif élastique",
    "description": "Maillage triangulaire multicouche en déformation plane, charge verticale de surface, déplacements, incréments de contraintes et réactions.",
    "standards": [
      "EN 1997-1",
      "EN 1997-2"
    ],
    "fields": [
      {
        "name": "width",
        "label": "Largeur du domaine (m)",
        "type": "number",
        "unit": "m",
        "defaultValue": 20
      },
      {
        "name": "nx",
        "label": "Divisions horizontales (4–30)",
        "type": "number",
        "defaultValue": 20
      },
      {
        "name": "layers",
        "label": "Couche; épaisseur (m); E de Young (MPa); ν; divisions verticales",
        "type": "textarea",
        "defaultValue": "Limon;4;15;0.3;8\nMarne;6;45;0.28;12"
      },
      {
        "name": "loadStart",
        "label": "Abscisse de début de la charge",
        "type": "number",
        "unit": "m",
        "defaultValue": 8
      },
      {
        "name": "loadEnd",
        "label": "Abscisse de fin de la charge",
        "type": "number",
        "unit": "m",
        "defaultValue": 12
      },
      {
        "name": "pressure",
        "label": "Charge verticale uniforme additionnelle",
        "type": "number",
        "unit": "kPa",
        "defaultValue": 150
      }
    ],
    "caution": "PRÉ-DIMENSIONNEMENT — Modèle rectangulaire en déformation plane, petites déformations, élasticité linéaire isotrope, interfaces parfaitement liées, base bloquée et côtés à rouleaux. Incréments dus à la surcharge, sans gravité initiale, plasticité, rupture, consolidation, fondation rigide ni phasage. Contrôler influence des limites, maillage et paramètres E/ν indépendamment."
  },
  {
    "code": "M31",
    "slug": "fem-seepage",
    "title": "FEM HYDRO",
    "short": "Éléments finis 2D — écoulement saturé",
    "description": "Écoulement permanent de Darcy en coupe multicouche anisotrope, charges hydrauliques latérales, drain de surface optionnel, flux et pressions interstitielles.",
    "standards": [
      "EN 1997-1",
      "EN 1997-2"
    ],
    "fields": [
      {
        "name": "width",
        "label": "Largeur du domaine",
        "type": "number",
        "unit": "m",
        "defaultValue": 20
      },
      {
        "name": "surfaceElevation",
        "label": "Altitude de surface dans le référentiel local",
        "type": "number",
        "unit": "m",
        "defaultValue": 100
      },
      {
        "name": "nx",
        "label": "Divisions horizontales (4–30)",
        "type": "number",
        "defaultValue": 20
      },
      {
        "name": "layers",
        "label": "Couche; épaisseur (m); kx (m/s); kz (m/s); divisions verticales",
        "type": "textarea",
        "defaultValue": "Sable;4;0.0001;0.00005;8\nMarne;6;0.000001;0.000001;12"
      },
      {
        "name": "leftHeadTop",
        "label": "Charge hydraulique gauche en haut",
        "type": "number",
        "unit": "m",
        "defaultValue": 104
      },
      {
        "name": "leftHeadBottom",
        "label": "Charge hydraulique gauche en bas",
        "type": "number",
        "unit": "m",
        "defaultValue": 104
      },
      {
        "name": "rightHeadTop",
        "label": "Charge hydraulique droite en haut",
        "type": "number",
        "unit": "m",
        "defaultValue": 101
      },
      {
        "name": "rightHeadBottom",
        "label": "Charge hydraulique droite en bas",
        "type": "number",
        "unit": "m",
        "defaultValue": 101
      },
      {
        "name": "drainHead",
        "label": "Charge hydraulique du drain en surface ou NA",
        "type": "text",
        "unit": "m / NA",
        "defaultValue": "NA"
      },
      {
        "name": "drainStart",
        "label": "Abscisse de début du drain si activé",
        "type": "number",
        "unit": "m",
        "defaultValue": 8
      },
      {
        "name": "drainEnd",
        "label": "Abscisse de fin du drain si activé",
        "type": "number",
        "unit": "m",
        "defaultValue": 12
      }
    ],
    "caution": "PRÉ-DIMENSIONNEMENT — Écoulement saturé permanent 2D, kx/kz constants par couche, charges prescrites à gauche/droite et sur drain facultatif, limites haute/basse sinon imperméables. Pas de surface libre, désaturation, recharge, consolidation, pompage transitoire, érosion interne ni couplage mécanique. Une pression négative signale que l'hypothèse saturée est à revoir."
  },
  {
    "code": "M32",
    "slug": "geo-horizons",
    "title": "GEO 3D",
    "short": "Surfaces géologiques interpolées 2,5D",
    "description": "Interpolation IDW de contacts homologues entre sondages, carte altimétrique, projection axonométrique et coupe, avec indicateurs de distance et de contrôle croisé.",
    "standards": [
      "NF P 94-500",
      "EN 1997-2"
    ],
    "fields": [
      {
        "name": "contacts",
        "label": "Contacts du haut vers le bas, séparés par des points-virgules",
        "type": "text",
        "defaultValue": "Terrain naturel;Toit marne;Toit calcaire"
      },
      {
        "name": "boreholes",
        "label": "Sondage; x (m); y (m); altitudes de tous les contacts (m)",
        "type": "textarea",
        "defaultValue": "SP1;0;0;100;96;90\nSP2;20;0;102;98;91\nSP3;20;15;101;95;88\nSP4;0;15;99;94;89"
      },
      {
        "name": "grid",
        "label": "Points par axe (8–35)",
        "type": "number",
        "defaultValue": 20
      },
      {
        "name": "power",
        "label": "Puissance de pondération inverse des distances (1–4)",
        "type": "number",
        "defaultValue": 2
      }
    ],
    "caution": "PRÉ-DIMENSIONNEMENT — Interpolation descriptive à l'intérieur de l'enveloppe convexe, en coordonnées locales métriques et altitudes dans un même référentiel. Tous les sondages doivent contenir les mêmes contacts homologues, ordonnés. Ni faille, biseau, pincement, volumétrie complexe, modèle géologique validé ni vraie simulation 3D. Distance et contrôle croisé ne sont pas des intervalles de confiance."
  },
  {
    "code": "M33",
    "slug": "rga-expert",
    "title": "RGA EXPERT",
    "short": "Expertise RGA — matrice contradictoire",
    "description": "Registre d'hypothèses et d'éléments de preuve avec provenance, thème, nature et position déclarée par l'expert, identification des contradictions et des données manquantes.",
    "standards": [
      "NF P 94-500",
      "EN 1997-2"
    ],
    "fields": [
      {
        "name": "hypotheses",
        "label": "ID; mécanisme envisagé; rôle proposé (DETERMINANTE / AGGRAVANTE / CONCURRENTE / NON_CLASSEE)",
        "type": "textarea",
        "defaultValue": "H1;Retrait-gonflement;NON_CLASSEE\nH2;Défaut de collecte des eaux;CONCURRENTE\nH3;Défaut structurel;CONCURRENTE"
      },
      {
        "name": "evidence",
        "label": "ID hypothèse; thème; nature; position; source; constat (voir aide ci-dessous)",
        "type": "textarea",
        "defaultValue": "H1;SOL;A_VERIFIER;INCONNU;NON_FOURNI;Caractérisation des argiles à documenter\nH1;CHRONOLOGIE;A_VERIFIER;INCONNU;NON_FOURNI;Historique des désordres à établir\nH2;EAU;A_VERIFIER;INCONNU;NON_FOURNI;Réseaux et eaux à contrôler\nH3;STRUCTURE;A_VERIFIER;INCONNU;NON_FOURNI;Analyse structurelle à obtenir"
      }
    ],
    "caution": "AIDE À L'EXPERTISE — Thèmes : SOL, FONDATIONS, DESORDRES, CHRONOLOGIE, EAU, VEGETATION, STRUCTURE, HISTORIQUE. Natures : FAIT, MESURE, DOCUMENT, HYPOTHESE, INTERPRETATION, INCONNU, A_VERIFIER. Positions : APPUI, CONTRADICTION, NEUTRE, INCONNU. Source précise obligatoire pour les éléments documentés. Les lignes sont des exemples à remplacer. Aucun score causal, aucune attribution automatique de cause déterminante ou aggravante ; positions saisies à contrôler contradictoirement."
  },
  {
    "code": "M34",
    "slug": "rso-expert",
    "title": "RSO EXPERT",
    "short": "Reprise en sous-œuvre — variantes et contrôles",
    "description": "Comparaison de variantes par quantités, prix unitaires, provision et délais déclarés, registre des vérifications géotechniques et structurelles et conditions de préparation.",
    "standards": [
      "NF P 94-500",
      "NF P 94-262",
      "NF EN 14199"
    ],
    "fields": [
      {
        "name": "variants",
        "label": "ID; désignation; provision aléas (%) ; durée estimée (jours)",
        "type": "textarea",
        "defaultValue": "V1;Micropieux et longrines;15;45\nV2;Démolition et reconstruction;20;120"
      },
      {
        "name": "items",
        "label": "ID variante; poste; quantité; unité; prix unitaire HT (EUR)",
        "type": "textarea",
        "defaultValue": "V1;Micropieux;120;ml;180\nV1;Longrines;30;ml;500\nV2;Travaux à chiffrer;1;forfait;0"
      },
      {
        "name": "checks",
        "label": "ID variante; critère; statut; justification ou action à conduire",
        "type": "textarea",
        "defaultValue": "V1;GEOTECH;A_VERIFIER;Dimensionnement G2 PRO à établir\nV1;VERINAGE;A_VERIFIER;Protocole de transfert et vérinage à définir\nV2;STRUCTURE;A_VERIFIER;Étude de conception à établir"
      }
    ],
    "caution": "AIDE À L'EXPERTISE — Critères : GEOTECH, STRUCTURE, TRANSFERT_CHARGES, DEPLACEMENTS, EXECUTION, VERINAGE, EAU, SUIVI. Statuts : JUSTIFIE, A_VERIFIER, INSUFFISANT, NON_APPLICABLE. Justification obligatoire. Montants exemples fictifs, prix zéro à compléter : aucun choix automatique de solution, aucune validation de faisabilité ni dimensionnement de travaux. Registre non exhaustif à adapter au dossier."
  },
  {
    "code": "M35",
    "slug": "menard-pro",
    "title": "MENARD PRO",
    "short": "Portance et tassement pressiométrique Ménard",
    "description": "Contrôles séparés de résistance nette et de tassement sous semelle isolée ; domaines volumique et déviatorique avec modules équivalents prescrits.",
    "standards": [
      "NF P 94-261",
      "NF EN ISO 22476-4",
      "EN 1997-1"
    ],
    "fields": [
      {
        "name": "B",
        "label": "Largeur de référence de la semelle",
        "type": "number",
        "unit": "m",
        "defaultValue": 1.5
      },
      {
        "name": "qService",
        "label": "Contrainte moyenne effective de service quasi-permanente",
        "type": "number",
        "unit": "kPa",
        "defaultValue": 180
      },
      {
        "name": "sigma0",
        "label": "Contrainte verticale effective initiale à l'assise",
        "type": "number",
        "unit": "kPa",
        "defaultValue": 20
      },
      {
        "name": "Ec",
        "label": "Module pressiométrique équivalent volumique Ec",
        "type": "number",
        "unit": "MPa",
        "defaultValue": 12
      },
      {
        "name": "Ed",
        "label": "Module pressiométrique équivalent déviatorique Ed",
        "type": "number",
        "unit": "MPa",
        "defaultValue": 15
      },
      {
        "name": "alphaC",
        "label": "Coefficient rhéologique volumique prescrit",
        "type": "number",
        "defaultValue": 0.5
      },
      {
        "name": "alphaD",
        "label": "Coefficient rhéologique déviatorique prescrit",
        "type": "number",
        "defaultValue": 0.5
      },
      {
        "name": "lambdaC",
        "label": "Coefficient de forme volumique prescrit",
        "type": "number",
        "defaultValue": 1.1
      },
      {
        "name": "lambdaD",
        "label": "Coefficient de forme déviatorique prescrit",
        "type": "number",
        "defaultValue": 1.12
      },
      {
        "name": "ple",
        "label": "Pression limite nette équivalente justifiée",
        "type": "number",
        "unit": "MPa",
        "defaultValue": 1.2
      },
      {
        "name": "kp",
        "label": "Facteur de portance pressiométrique justifié",
        "type": "number",
        "defaultValue": 0.8
      },
      {
        "name": "factor",
        "label": "Diviseur de résistance prescrit",
        "type": "number",
        "defaultValue": 2
      },
      {
        "name": "qnetEd",
        "label": "Contrainte nette de calcul ELU prescrite",
        "type": "number",
        "unit": "kPa",
        "defaultValue": 250
      },
      {
        "name": "settlementLimit",
        "label": "Tassement total de comparaison prescrit",
        "type": "number",
        "unit": "mm",
        "defaultValue": 20
      }
    ],
    "caution": "PRÉ-DIMENSIONNEMENT — Relations Ménard pour semelle isolée rigide, chargement vertical net positif. Ec, Ed, coefficients et pression limite équivalente sont fournis, non calculés automatiquement. Pas de traitement des ouvrages voisins, excentricité, pente, inclinaison, facteurs normatifs complets, fluage ou tassements différentiels. Les contrôles ELU et ELS utilisent des données distinctes."
  },
  {
    "code": "M36",
    "slug": "seismic-block",
    "title": "SISMIQUE",
    "short": "Stabilité pseudo-statique d'un bloc plan",
    "description": "Équilibre limite d'un bloc sur surface de glissement plane avec cohésion, frottement, sous-pression et accélérations pseudo-statiques prescrites.",
    "standards": [
      "EN 1997-1",
      "EN 1998-5"
    ],
    "fields": [
      {
        "name": "W",
        "label": "Poids du bloc par mètre hors plan",
        "type": "number",
        "unit": "kN/m",
        "defaultValue": 500
      },
      {
        "name": "dip",
        "label": "Pente de la surface vers l'aval",
        "type": "number",
        "unit": "°",
        "defaultValue": 25
      },
      {
        "name": "phi",
        "label": "Angle de frottement effectif",
        "type": "number",
        "unit": "°",
        "defaultValue": 32
      },
      {
        "name": "c",
        "label": "Cohésion effective",
        "type": "number",
        "unit": "kPa",
        "defaultValue": 5
      },
      {
        "name": "length",
        "label": "Longueur de surface de rupture",
        "type": "number",
        "unit": "m",
        "defaultValue": 8
      },
      {
        "name": "U",
        "label": "Résultante de pression normale d'eau par mètre",
        "type": "number",
        "unit": "kN/m",
        "defaultValue": 30
      },
      {
        "name": "kh",
        "label": "Coefficient horizontal défavorable vers l'aval",
        "type": "number",
        "defaultValue": 0.15
      },
      {
        "name": "kv",
        "label": "Coefficient vertical signé (positif vers le haut)",
        "type": "number",
        "defaultValue": 0.05
      }
    ],
    "caution": "PRÉ-DIMENSIONNEMENT — Vérification pseudo-statique d'une surface plane imposée, bloc rigide, accélérations et sous-pression définies par l'ingénieur. Ne détermine ni accélération réglementaire, ni liquéfaction, déplacement de Newmark, poussées sismiques sur paroi ou stabilité globale. Comparer les signes de kv dans des scénarios distincts."
  },
  {
    "code": "M37",
    "slug": "tunnel-elastic",
    "title": "TUNNEL PRO",
    "short": "Tunnel circulaire — solution élastique axisymétrique",
    "description": "Convergence radiale élastique et contraintes de Kirsch axisymétriques dans un milieu infini soumis à un champ initial isotrope et à une pression interne uniforme prescrite.",
    "standards": [
      "EN 1997-1",
      "EN 1997-2"
    ],
    "fields": [
      {
        "name": "radius",
        "label": "Rayon excavé",
        "type": "number",
        "unit": "m",
        "defaultValue": 3
      },
      {
        "name": "E",
        "label": "Module de Young du massif",
        "type": "number",
        "unit": "MPa",
        "defaultValue": 150
      },
      {
        "name": "nu",
        "label": "Coefficient de Poisson",
        "type": "number",
        "defaultValue": 0.3
      },
      {
        "name": "p0",
        "label": "Contrainte initiale isotrope de compression dans le plan",
        "type": "number",
        "unit": "kPa",
        "defaultValue": 500
      },
      {
        "name": "pi",
        "label": "Pression radiale interne effectivement mobilisée et prescrite",
        "type": "number",
        "unit": "kPa",
        "defaultValue": 100
      },
      {
        "name": "rMax",
        "label": "Distance maximale du profil radial / rayon",
        "type": "number",
        "defaultValue": 5
      }
    ],
    "caution": "PRÉ-DIMENSIONNEMENT — Solution incrémentale en déformation plane pour cavité circulaire en massif homogène isotrope infini, contraintes initiales hydrostatiques dans le plan. Pas de surface libre, plasticité, discontinuités, séisme, front de taille, phasage ou dimensionnement du revêtement. Pression pi prescrite, non prédite par une interaction soutènement-massif."
  },
  {
    "code": "M38",
    "slug": "earthworks-grid",
    "title": "TERRASSEMENT",
    "short": "Cubatures déblais-remblais par surfaces triangulées",
    "description": "Intégration exacte de différences d'altitude linéaires sur triangles d'une grille rectangulaire complète ; séparation des volumes positifs et négatifs avec bilan réemploi indicatif.",
    "standards": [
      "EN 16907-1",
      "EN 16907-2"
    ],
    "fields": [
      {
        "name": "survey",
        "label": "x (m); y (m); altitude existante (m); altitude projet (m) — grille complète",
        "type": "textarea",
        "defaultValue": "0;0;100;101\n10;0;100;99\n0;10;101;102\n10;10;101;100"
      },
      {
        "name": "swell",
        "label": "Rapport volume foisonné / volume en place",
        "type": "number",
        "defaultValue": 1.2
      },
      {
        "name": "reusePct",
        "label": "Part des déblais réemployable (sur volume en place)",
        "type": "number",
        "unit": "%",
        "defaultValue": 80
      },
      {
        "name": "compactedFactor",
        "label": "Rapport volume compacté / volume en place réemployé",
        "type": "number",
        "defaultValue": 0.95
      }
    ],
    "caution": "PRÉ-DIMENSIONNEMENT — Surfaces linéaires par triangle avec diagonale fixée sud-ouest/nord-est. Grille cartésienne complète, jusqu'à 500 points. Pas de maillage topographique libre, talus générés, décapage ou couche de forme automatique. Les coefficients de foisonnement et réemploi sont prescrits, non déduits d'une classification."
  },
  {
    "code": "M39",
    "slug": "gtr-pro",
    "title": "GTR PRO",
    "short": "Identification de nature des sols — GTR",
    "description": "Aide à l'identification des familles F/I/S/G/VC pour sols minéraux naturels, à partir de Dmax, granulométrie, IP, VBS et Cu. Indices d'état hydrique fournis séparément.",
    "standards": [
      "GTR IDRRIM/Cerema — édition 2024, fascicule 2",
      "NF EN 16907-2"
    ],
    "fields": [
      {
        "name": "nature",
        "label": "Type de matériau (MINERAL_NATUREL ou AUTRE)",
        "type": "text",
        "defaultValue": "MINERAL_NATUREL"
      },
      {
        "name": "Dmax",
        "label": "Dimension maximale Dmax",
        "type": "number",
        "unit": "mm",
        "defaultValue": 20
      },
      {
        "name": "fines",
        "label": "Passant à 63 µm sur matériau (si Dmax ≤63 mm)",
        "type": "number",
        "unit": "%",
        "defaultValue": 45
      },
      {
        "name": "p2",
        "label": "Passant à 2 mm",
        "type": "number",
        "unit": "%",
        "defaultValue": 80
      },
      {
        "name": "cu",
        "label": "Coefficient d'uniformité D60/D10 ou NA",
        "type": "text",
        "defaultValue": "NA"
      },
      {
        "name": "ip",
        "label": "Indice de plasticité IP ou NA",
        "type": "text",
        "unit": "%",
        "defaultValue": "18"
      },
      {
        "name": "vbs",
        "label": "Valeur au bleu de méthylène VBS ou NA",
        "type": "text",
        "unit": "g/100 g",
        "defaultValue": "3"
      },
      {
        "name": "wn",
        "label": "Teneur en eau naturelle ou NA",
        "type": "text",
        "unit": "%",
        "defaultValue": "18"
      },
      {
        "name": "wopn",
        "label": "Teneur en eau à l'optimum Proctor normal ou NA",
        "type": "text",
        "unit": "%",
        "defaultValue": "16"
      },
      {
        "name": "ipi",
        "label": "Indice portant immédiat ou NA",
        "type": "text",
        "defaultValue": "NA"
      }
    ],
    "caution": "AIDE À LA DÉCISION — Tableaux de nature du GTR 2024, fascicule 2 ; limites et annexes de projet à vérifier. Les bornes ambiguës et divergences IP/VBS sont signalées ; aucune classe finale automatique si conflit. Pour VC, roche, organique ou matériaux alternatifs, étude spécifique. Pas de classe d'état hydrique, conditions d'emploi, aptitude au traitement, prescriptions de compactage, LA/MDE ou dimensionnement de couche de forme."
  },
  {
    "code": "M40",
    "slug": "variant-pro",
    "title": "VARIANTE PRO",
    "short": "Analyse multicritère et coût global de variantes",
    "description": "Coût actualisé sur horizon commun à partir des dépenses renseignées, notes et poids explicitement définis, analyse de dominance et sensibilité des scores sans recommandation automatique.",
    "standards": [
      "NF P 94-500"
    ],
    "fields": [
      {
        "name": "horizon",
        "label": "Horizon de comparaison commun",
        "type": "number",
        "unit": "ans",
        "defaultValue": 20
      },
      {
        "name": "discount",
        "label": "Taux réel d'actualisation prescrit",
        "type": "number",
        "unit": "%",
        "defaultValue": 3
      },
      {
        "name": "criteria",
        "label": "ID; libellé; poids strictement positif (notes 0 à 100, 100 favorable)",
        "type": "textarea",
        "defaultValue": "TECH;Robustesse technique;50\nEXEC;Constructibilité;30\nENV;Impact environnemental favorable;20"
      },
      {
        "name": "variants",
        "label": "ID; désignation; investissement initial HT (€); charges annuelles HT (€); durée (jours); statut (EXAMINABLE / BLOQUEE / NON_VERIFIEE)",
        "type": "textarea",
        "defaultValue": "A;Micropieux;85000;500;45;NON_VERIFIEE\nB;Solution alternative;105000;300;60;NON_VERIFIEE"
      },
      {
        "name": "scores",
        "label": "ID variante; ID critère; note 0–100 ou NA; justification",
        "type": "textarea",
        "defaultValue": "A;TECH;NA;Calculs à vérifier\nA;EXEC;70;Hypothèse à vérifier\nA;ENV;NA;Données non disponibles\nB;TECH;NA;Calculs à vérifier\nB;EXEC;60;Hypothèse à vérifier\nB;ENV;NA;Données non disponibles"
      }
    ],
    "caution": "AIDE À LA DÉCISION — Charges annuelles constantes en euros réels, payées en fin d'année, sans valeur résiduelle ni inflation nominale. Poids et notes déclarés par le rédacteur, pas une validation. Seules variantes EXAMINABLE avec toutes notes renseignées comparées sur coût, durée et score ; les autres restent exclues de la dominance. Aucune variante recommandée ou sélectionnée automatiquement."
  },
  {
    "code": "M41",
    "slug": "plastic-triaxial",
    "title": "PLASTIC LAB",
    "short": "Loi locale élastoplastique — triaxial",
    "description": "Chemin de compression triaxiale drainée monotone à confinement effectif constant, élasticité axiale puis plateau de Mohr-Coulomb parfait.",
    "standards": [
      "EN 1997-2",
      "NF EN ISO 17892-9"
    ],
    "fields": [
      {
        "name": "E",
        "label": "Module de Young",
        "type": "number",
        "unit": "MPa",
        "defaultValue": 30
      },
      {
        "name": "phi",
        "label": "Frottement effectif",
        "type": "number",
        "unit": "°",
        "defaultValue": 30
      },
      {
        "name": "c",
        "label": "Cohésion effective",
        "type": "number",
        "unit": "kPa",
        "defaultValue": 10
      },
      {
        "name": "sigma3",
        "label": "Confinement effectif constant",
        "type": "number",
        "unit": "kPa",
        "defaultValue": 100
      },
      {
        "name": "strains",
        "label": "Déformation axiale cumulée (%) ; une valeur par ligne",
        "type": "textarea",
        "defaultValue": "0\n0.1\n0.3\n0.6\n1\n2"
      }
    ],
    "caution": "PRÉ-DIMENSIONNEMENT — Point matériel réduit à un chemin de contrainte triaxial monotone ; pas de loi tensorielle 2D/3D, écoulement plastique volumique, dilatance, déchargement, écrouissage, ni solveur MEF non linéaire."
  },
  {
    "code": "M42",
    "slug": "fem-load-phases",
    "title": "FEM PHASE",
    "short": "Étapes de chargement élastique 2D",
    "description": "Superposition des réponses M30 à des chargements et déchargements successifs sur un même maillage ; enveloppes de déplacements et bilan par phase.",
    "standards": [
      "EN 1997-1",
      "EN 1997-2"
    ],
    "fields": [
      {
        "name": "width",
        "label": "Largeur du domaine",
        "type": "number",
        "unit": "m",
        "defaultValue": 20
      },
      {
        "name": "nx",
        "label": "Divisions horizontales (4–20)",
        "type": "number",
        "defaultValue": 12
      },
      {
        "name": "layers",
        "label": "Couche; H (m); E (MPa); ν; divisions verticales",
        "type": "textarea",
        "defaultValue": "Limon;4;15;0.3;6\nMarne;6;45;0.28;8"
      },
      {
        "name": "phases",
        "label": "Phase; début x (m); fin x (m); variation de pression (kPa)",
        "type": "textarea",
        "defaultValue": "Chargement 1;8;12;100\nChargement 2;7;13;50\nDéchargement;8;12;-30"
      }
    ],
    "caution": "PRÉ-DIMENSIONNEMENT — Superposition linéaire, géométrie, matériaux et limites inchangés. Les pressions cumulées ne doivent pas devenir négatives. Pas d'activation/désactivation d'éléments, excavation, construction d'appuis, plasticité, consolidation ou contraintes initiales."
  },
  {
    "code": "M43",
    "slug": "consolidation-time",
    "title": "CONSOLIDATION",
    "short": "Consolidation primaire 1D — temps",
    "description": "Évolution du tassement par la solution de Terzaghi, couches indépendantes, chargement instantané uniforme en excès de pression initiale.",
    "standards": [
      "EN 1997-1",
      "NF EN ISO 17892-5"
    ],
    "fields": [
      {
        "name": "layers",
        "label": "Couche; H (m); Mœd (MPa); Δσ' (kPa); cv (m²/s); Hdr (m)",
        "type": "textarea",
        "defaultValue": "Argile;3;5;50;0.0000001;1.5\nLimon;2;10;30;0.000001;2"
      },
      {
        "name": "times",
        "label": "Temps écoulés (jours), un par ligne",
        "type": "textarea",
        "defaultValue": "0\n1\n7\n30\n90\n180\n365"
      }
    ],
    "caution": "PRÉ-DIMENSIONNEMENT — Solution unidimensionnelle linéaire par couche avec drainage simple/double, cv et Mœd constants, sans fluage, couplage intercouche ni chargements progressifs."
  },
  {
    "code": "M44",
    "slug": "oedometer-lab",
    "title": "LAB PRO",
    "short": "Œdomètre — indices de compression et cv",
    "description": "Indices Cc et Cr sur paliers choisis par l'opérateur, module sécant, coefficient cv estimé à t50 à partir d'une courbe de tassement corrigée.",
    "standards": [
      "NF EN ISO 17892-5"
    ],
    "fields": [
      {
        "name": "curve",
        "label": "Contrainte effective (kPa); indice des vides — compression croissante",
        "type": "textarea",
        "defaultValue": "25;0.90\n50;0.86\n100;0.82\n200;0.70\n400;0.58"
      },
      {
        "name": "reloadStart",
        "label": "Indice du premier palier du segment recompression",
        "type": "number",
        "defaultValue": 1
      },
      {
        "name": "reloadEnd",
        "label": "Indice du dernier palier du segment recompression",
        "type": "number",
        "defaultValue": 3
      },
      {
        "name": "virginStart",
        "label": "Indice du premier palier du segment vierge",
        "type": "number",
        "defaultValue": 3
      },
      {
        "name": "virginEnd",
        "label": "Indice du dernier palier du segment vierge",
        "type": "number",
        "defaultValue": 5
      },
      {
        "name": "drainagePath",
        "label": "Chemin de drainage pendant le palier",
        "type": "number",
        "unit": "m",
        "defaultValue": 0.01
      },
      {
        "name": "initialSettlement",
        "label": "Tassement de référence initial corrigé",
        "type": "number",
        "unit": "mm",
        "defaultValue": 0
      },
      {
        "name": "primarySettlement",
        "label": "Tassement de fin de primaire corrigé (absolu)",
        "type": "number",
        "unit": "mm",
        "defaultValue": 1
      },
      {
        "name": "timeCurve",
        "label": "Temps (s); tassement (mm), monotone",
        "type": "textarea",
        "defaultValue": "0;0\n60;0.25\n240;0.5\n900;0.85\n3600;1"
      }
    ],
    "caution": "PRÉ-DIMENSIONNEMENT — Segments et fin de consolidation primaire prescrits après lecture experte. Interpolation linéaire en log du temps sauf à t=0 ; cv indicatif = 0,197 Hdr²/t50. Pas de détermination automatique de préconsolidation, corrections d'appareil ni qualification de l'essai."
  },
  {
    "code": "M45",
    "slug": "pile-interaction",
    "title": "PIEUX INTERACTION",
    "short": "Groupe de pieux — souplesse couplée",
    "description": "Répartition des charges d'un massif rigide par matrice de souplesse symétrique fournie, interaction verticale entre positions en plan.",
    "standards": [
      "NF P 94-262",
      "EN 1997-1"
    ],
    "fields": [
      {
        "name": "piles",
        "label": "ID; x (m); y (m); raideur propre (kN/m); Rd comp. (kN); Rd traction (kN)",
        "type": "textarea",
        "defaultValue": "P1;-1;-1;30000;250;100\nP2;1;-1;30000;250;100\nP3;1;1;30000;250;100\nP4;-1;1;30000;250;100"
      },
      {
        "name": "pairs",
        "label": "ID1; ID2; souplesse croisée (mm/kN), ou NONE",
        "type": "textarea",
        "defaultValue": "P1;P2;0.005\nP2;P3;0.005\nP3;P4;0.005\nP4;P1;0.005"
      },
      {
        "name": "N",
        "label": "Effort normal (compression positive)",
        "type": "number",
        "unit": "kN",
        "defaultValue": 600
      },
      {
        "name": "My",
        "label": "Moment conjugué à x (Σ xNi)",
        "type": "number",
        "unit": "kN·m",
        "defaultValue": 60
      },
      {
        "name": "Mx",
        "label": "Moment conjugué à y (Σ yNi)",
        "type": "number",
        "unit": "kN·m",
        "defaultValue": 40
      }
    ],
    "caution": "PRÉ-DIMENSIONNEMENT — Coefficients croisés fournis par un modèle indépendant, paires omises supposées nulles. Matrice symétrique définie positive obligatoire. Modèle linéaire vertical de groupe, pas de calcul continu 3D, p-y, bloc de rupture, plastification ou tassements normatifs."
  },
  {
    "code": "M46",
    "slug": "rso-jacking",
    "title": "RSO VERINAGE",
    "short": "Transfert de charge — modèle axial à deux appuis",
    "description": "Appui existant et reprise nouvelle élastiques, déplacement relatif de vérin imposé, transfert de charge, soulèvement et contrôles de résistances prescrites.",
    "standards": [
      "NF P 94-500",
      "NF P 94-262",
      "NF EN 14199"
    ],
    "fields": [
      {
        "name": "N",
        "label": "Charge permanente transférable prescrite",
        "type": "number",
        "unit": "kN",
        "defaultValue": 300
      },
      {
        "name": "kOld",
        "label": "Raideur axiale existante",
        "type": "number",
        "unit": "kN/m",
        "defaultValue": 50000
      },
      {
        "name": "kNew",
        "label": "Raideur axiale reprise nouvelle",
        "type": "number",
        "unit": "kN/m",
        "defaultValue": 80000
      },
      {
        "name": "oldRd",
        "label": "Résistance de comparaison appui existant",
        "type": "number",
        "unit": "kN",
        "defaultValue": 400
      },
      {
        "name": "newRd",
        "label": "Résistance de comparaison reprise nouvelle",
        "type": "number",
        "unit": "kN",
        "defaultValue": 350
      },
      {
        "name": "jackLimit",
        "label": "Effort maximal de comparaison du dispositif",
        "type": "number",
        "unit": "kN",
        "defaultValue": 300
      },
      {
        "name": "liftLimit",
        "label": "Soulèvement maximal de comparaison",
        "type": "number",
        "unit": "mm",
        "defaultValue": 3
      },
      {
        "name": "stages",
        "label": "Déplacements relatifs imposés (mm), par ligne",
        "type": "textarea",
        "defaultValue": "0\n1\n2\n4\n6"
      }
    ],
    "caution": "PRÉ-DIMENSIONNEMENT — Modèle conceptuel monotone à deux ressorts et tête rigide ; charge initiale entièrement sur l'appui existant. Aucun mode opératoire de vérinage, séquence de chantier, résistance de structure, redressement ou contrôle de sécurité réel. Rejet du décollement de l'appui existant."
  },
  {
    "code": "M47",
    "slug": "pumping-test",
    "title": "HYDRO PRO",
    "short": "Essai de pompage — Cooper-Jacob",
    "description": "Régression semi-logarithmique sur fenêtre tardive prescrite d'un piézomètre d'observation, transmissivité, storativité et contrôle du paramètre u.",
    "standards": [
      "NF EN ISO 22282-4",
      "EN 1997-2"
    ],
    "fields": [
      {
        "name": "Q",
        "label": "Débit constant de pompage",
        "type": "number",
        "unit": "m³/s",
        "defaultValue": 0.002
      },
      {
        "name": "radius",
        "label": "Distance au puits pompé",
        "type": "number",
        "unit": "m",
        "defaultValue": 10
      },
      {
        "name": "thickness",
        "label": "Épaisseur aquifère captive",
        "type": "number",
        "unit": "m",
        "defaultValue": 8
      },
      {
        "name": "startTime",
        "label": "Début de fenêtre choisie",
        "type": "number",
        "unit": "s",
        "defaultValue": 1000
      },
      {
        "name": "endTime",
        "label": "Fin de fenêtre choisie",
        "type": "number",
        "unit": "s",
        "defaultValue": 100000
      },
      {
        "name": "measurements",
        "label": "Temps depuis démarrage (s); rabattement (m)",
        "type": "textarea",
        "defaultValue": "100;0.2\n1000;0.8\n10000;1.2\n100000;1.6"
      }
    ],
    "caution": "PRÉ-DIMENSIONNEMENT — Aquifère captif homogène isotrope étendu, puits complet, débit constant, piézomètre distinct. La fenêtre tardive est choisie par l'ingénieur. Contrôler u, limites, effets de puits et qualité de l'ajustement. Pas de modèle de rabattement multi-puits, nappe libre ou stockage de puits."
  },
  {
    "code": "M48",
    "slug": "slab-strip",
    "title": "DALLE PRO",
    "short": "Bande de dallage flexible sur Winkler",
    "description": "Poutre Euler-Bernoulli en bande de largeur définie, ressorts bilatéraux continus et charge uniforme localisée, flèches, pressions et efforts.",
    "standards": [
      "EN 1992-1-1",
      "EN 1997-1",
      "NF DTU 13.3"
    ],
    "fields": [
      {
        "name": "length",
        "label": "Longueur de bande",
        "type": "number",
        "unit": "m",
        "defaultValue": 8
      },
      {
        "name": "width",
        "label": "Largeur de bande",
        "type": "number",
        "unit": "m",
        "defaultValue": 1
      },
      {
        "name": "EI",
        "label": "Rigidité de flexion effective pour la bande",
        "type": "number",
        "unit": "kN·m²",
        "defaultValue": 10000
      },
      {
        "name": "ks",
        "label": "Module de réaction prescrit",
        "type": "number",
        "unit": "kN/m³",
        "defaultValue": 15000
      },
      {
        "name": "background",
        "label": "Pression uniforme permanente",
        "type": "number",
        "unit": "kPa",
        "defaultValue": 20
      },
      {
        "name": "loadStart",
        "label": "Début de surcharge",
        "type": "number",
        "unit": "m",
        "defaultValue": 3
      },
      {
        "name": "loadEnd",
        "label": "Fin de surcharge",
        "type": "number",
        "unit": "m",
        "defaultValue": 5
      },
      {
        "name": "pressure",
        "label": "Surcharge uniforme additionnelle",
        "type": "number",
        "unit": "kPa",
        "defaultValue": 100
      },
      {
        "name": "elements",
        "label": "Éléments (8–60)",
        "type": "number",
        "defaultValue": 32
      }
    ],
    "caution": "PRÉ-DIMENSIONNEMENT — Bande 1D, bords libres, ressorts élastiques bilatéraux. Toute traction de ressort signale que le modèle sans décollement est inadapté. Pas de plaque 2D, joints, poinçonnement, ferraillage, fissuration ou tassement multicouche."
  },
  {
    "code": "M49",
    "slug": "pressuremeter-curve",
    "title": "PRESSIO EXPERT",
    "short": "Courbe pressiométrique corrigée",
    "description": "Module Ménard sécant sur fenêtre choisie, courbe de fluage, pression limite par interpolation si le doublement de volume est atteint.",
    "standards": [
      "NF EN ISO 22476-4:2021"
    ],
    "fields": [
      {
        "name": "cavityVolume",
        "label": "Volume total initial de cavité retenu et justifié",
        "type": "number",
        "unit": "cm³",
        "defaultValue": 600
      },
      {
        "name": "p0",
        "label": "Contrainte horizontale initiale corrigée retenue",
        "type": "number",
        "unit": "MPa",
        "defaultValue": 0.05
      },
      {
        "name": "elasticStart",
        "label": "Indice de début du segment pseudo-élastique",
        "type": "number",
        "defaultValue": 2
      },
      {
        "name": "elasticEnd",
        "label": "Indice de fin du segment pseudo-élastique",
        "type": "number",
        "defaultValue": 4
      },
      {
        "name": "curve",
        "label": "Pression corrigée (MPa); volume TOTAL corrigé à 30 s (cm³); volume TOTAL corrigé à 60 s (cm³)",
        "type": "textarea",
        "defaultValue": "0.05;610;615\n0.2;640;650\n0.4;680;690\n0.6;720;730\n0.9;880;900\n1.2;1180;1200"
      }
    ],
    "caution": "PRÉ-DIMENSIONNEMENT — Volumes totaux de cavité, pas les seuls volumes injectés, à convertir et corriger en amont d'après étalonnage. Fenêtre et volume initial prescrits. Em indicatif avec ν conventionnel 0,33 ; aucune extrapolation de pl hors mesures. Pas de calcul automatique pf, correction d'appareil, validation ISO ou interprétation d'essai non conforme."
  },
  {
    "code": "M50",
    "slug": "geo-report",
    "title": "GEO REPORT",
    "short": "Note de calcul traçable — affaire",
    "description": "Constitution d'un instantané de calculs enregistrés de l'affaire, avec identifiants, hypothèses, versions, résultats, statuts et note HTML imprimable.",
    "standards": [
      "NF P 94-500"
    ],
    "fields": [
      {
        "name": "title",
        "label": "Titre de la note",
        "type": "text",
        "defaultValue": "Note de calcul — synthèse technique"
      },
      {
        "name": "selection",
        "label": "Identifiants UUID de 1 à 20 calculs séparés par ; ou ALL pour les 20 derniers",
        "type": "text",
        "defaultValue": "ALL"
      }
    ],
    "caution": "NOTE DE TRAVAIL — Affaire obligatoire. Les analyses proviennent du serveur et non du formulaire. Note de travail imprimable avec extraits graphiques, données complètes conservées dans l'instantané, sans signature ou certification automatique. ALL retient au plus 20 calculs les plus récents, hors M50 et superseded."
  },
  {
    "code": "M51",
    "slug": "fem-drucker-prager",
    "title": "FEM NON LINEAR",
    "short": "Éléments finis 2D élastoplastiques — Drucker-Prager",
    "description": "Massif multicouche en déformation plane, contraintes initiales K0 et poids propre, surcharge incrémentale, retour plastique tensoriel associé et écrouissage isotrope positif.",
    "standards": [
      "EN 1997-1",
      "EN 1997-2"
    ],
    "fields": [
      {
        "name": "width",
        "label": "Largeur du domaine",
        "type": "number",
        "unit": "m",
        "defaultValue": 12
      },
      {
        "name": "nx",
        "label": "Divisions horizontales (4–16)",
        "type": "number",
        "defaultValue": 10
      },
      {
        "name": "layers",
        "label": "Couche; H (m); E (MPa); ν; φ' (°); c' (kPa); Hiso (MPa); γ (kN/m³); K0; subdivisions",
        "type": "textarea",
        "defaultValue": "Limon;4;18;0.3;28;15;3;19;0.65;4\nMarne;6;45;0.28;32;25;6;21;0.6;6"
      },
      {
        "name": "loadStart",
        "label": "Abscisse de début de charge",
        "type": "number",
        "unit": "m",
        "defaultValue": 4
      },
      {
        "name": "loadEnd",
        "label": "Abscisse de fin de charge",
        "type": "number",
        "unit": "m",
        "defaultValue": 8
      },
      {
        "name": "pressure",
        "label": "Pression verticale finale additionnelle",
        "type": "number",
        "unit": "kPa",
        "defaultValue": 120
      },
      {
        "name": "steps",
        "label": "Incréments de chargement (1–10)",
        "type": "number",
        "defaultValue": 5
      }
    ],
    "caution": "PROTOTYPE NUMÉRIQUE NON QUALIFIÉ — Drucker-Prager associé avec écrouissage isotrope linéaire strictement positif, cône ajusté sur méridienne compression ; pas Mohr-Coulomb exact, pas de dilatance indépendante, coupure en traction, cap, adoucissement, nappe ou grande déformation. Sol sec et contraintes effectives initiales prescrites via K0. Géométrie rectangulaire et base fixe, côtés à rouleaux. Éléments CST, prototype non qualifié."
  },
  {
    "code": "M52",
    "slug": "fem-excavation",
    "title": "FEM EXCAVATION",
    "short": "Excavations non linéaires 2D par désactivation d'éléments",
    "description": "Excavation rectangulaire intérieure progressive, maillage aligné sur la fouille, retrait de matière et de poids propre, redistribution des contraintes avec mémoire plastique, relaxation incrémentale et cartes de chaque phase.",
    "standards": [
      "EN 1997-1",
      "EN 1997-2"
    ],
    "fields": [
      {
        "name": "width",
        "label": "Largeur du domaine",
        "type": "number",
        "unit": "m",
        "defaultValue": 12
      },
      {
        "name": "nx",
        "label": "Divisions horizontales (4–16)",
        "type": "number",
        "defaultValue": 10
      },
      {
        "name": "layers",
        "label": "Couche; H (m); E (MPa); ν; φ' (°); c' (kPa); Hiso (MPa); γ (kN/m³); K0; subdivisions",
        "type": "textarea",
        "defaultValue": "Limon;4;18;0.3;28;15;3;19;0.65;4\nMarne;6;45;0.28;32;25;6;21;0.6;6"
      },
      {
        "name": "excavStart",
        "label": "Bord gauche de fouille",
        "type": "number",
        "unit": "m",
        "defaultValue": 4
      },
      {
        "name": "excavEnd",
        "label": "Bord droit de fouille",
        "type": "number",
        "unit": "m",
        "defaultValue": 8
      },
      {
        "name": "phases",
        "label": "Phase; profondeur cumulée (m); surcharge des plateformes hors fouille (kPa)",
        "type": "textarea",
        "defaultValue": "Fouille 1;1;0\nFouille 2;2;0"
      },
      {
        "name": "substeps",
        "label": "Incréments de relaxation par phase (1–8)",
        "type": "number",
        "defaultValue": 4
      }
    ],
    "caution": "PROTOTYPE NUMÉRIQUE NON QUALIFIÉ — Fouille intérieure rectangulaire non soutenue dans un massif sec, étapes de retrait réellement modélisées. Même loi associée et limitations que M51. Les forces équivalentes de libération des contraintes sont progressivement retirées pour convergence ; ce trajet numérique n'est pas un mode opératoire de chantier. Pas de paroi, tirant, contact, eau, phasage de pose d'ouvrages, ni facteur de sécurité global. Ne pas utiliser pour justifier une excavation réelle sans qualification."
  },
{
  "code": "M53",
  "slug": "slope-gle",
  "title": "STAB GLE",
  "short": "Stabilité polygonale — Spencer et Morgenstern-Price",
  "description": "Équilibre complet des forces et moments sur une surface polygonale prescrite, caractéristiques et pressions d'eau par tranche, charges et efforts extérieurs, ligne de poussée et comparaison des deux fonctions intertranches.",
  "standards": [
    "EN 1997-1",
    "EN 1997-2"
  ],
  "fields": [
    {
      "name": "profile",
      "label": "Limites verticales des tranches : x (m); altitude surface (m); altitude base (m)",
      "type": "textarea",
      "defaultValue": "0;5;3\n1;4.5;2.5\n2;4;2\n3;3.5;1.5"
    },
    {
      "name": "properties",
      "label": "Une ligne par tranche : γ moyen (kN/m³); c' (kPa); φ' (°); u moyen à la base (kPa); surcharge verticale (kPa)",
      "type": "textarea",
      "defaultValue": "20;0;30;0;0\n20;0;30;0;0\n20;0;30;0;0"
    },
    {
      "name": "kh",
      "label": "Coefficient pseudo-statique horizontal vers la droite",
      "type": "number",
      "defaultValue": 0
    },
    {
      "name": "kv",
      "label": "Coefficient pseudo-statique vertical positif vers le haut",
      "type": "number",
      "defaultValue": 0
    },
    {
      "name": "actions",
      "label": "Actions prescrites : n° tranche; Fx (kN/m); Fy vers le haut (kN/m); x (m); altitude (m); couple positif antihoraire (kNm/m), ou NONE",
      "type": "textarea",
      "defaultValue": "NONE"
    }
  ],
  "caution": "PRÉ-DIMENSIONNEMENT NON QUALIFIÉ — Glissement supposé vers la droite, surface polygonale imposée, tranches verticales, paramètres de base et pression interstitielle fournis. Spencer : inclinaison constante des efforts intertranches ; Morgenstern-Price : fonction demi-sinusoïdale. Résolution bornée et non exhaustive. Forces intertranches nettes, pas de calcul séparé de l'eau sur interfaces verticales ou des ancrages. Extrémités libres (pas d'eau externe sauf action explicite). Un candidat d'équilibre avec traction intertranches, poussée hors tranche ou perte de contact n'est pas admissible. Aucune recherche automatique de surface critique ni conformité normative."
}
] as ModuleDefinition[]
];

export function getModuleBySlug(slug: string) {
  return MODULES.find((m) => m.slug === slug) ?? null;
}
