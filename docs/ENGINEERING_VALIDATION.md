# Validation technique des moteurs

## Statut V1

Les moteurs sont conçus pour assister l'ingénieur et tracer les calculs. Ils ne doivent pas être considérés comme un logiciel de calcul certifié tant que les cas de validation internes et les comparaisons manuelles n'ont pas été signés.

### M1 STRAT
- Pondérations géométriques des paramètres par épaisseur.
- Usage : synthèse du modèle.
- Validation requise : zonage des unités géotechniques et valeurs caractéristiques.

### M2 PRESSIO
- `pl* = max(pl - p0, 0)`
- statistiques descriptives, écart-type, médiane, fractile 5 % indicatif.
- Le fractile 5 % n'est pas automatiquement une valeur caractéristique normative.

### M3 FONDA
- Facteurs `Nq`, `Nc`, `Nγ` de type capacité portante classique.
- Tassement élastique simplifié `s = q B (1-ν²) / E`.
- À compléter pour validation NF P 94-261/262 : facteurs partiels, coefficients de forme/profondeur/inclinaison, stratification, nappe, excentricités, groupes, frottement latéral et cas micropieux/pieux détaillés.

### M4 STAB
- Coefficient actif Rankine `Ka = tan²(45°-φ/2)`.
- Poussée sol, surcharge, eau.
- Indicateurs glissement, renversement, excentricité et contraintes sous base.
- À compléter : stabilité globale, séisme, interfaces, phasage, géométrie réelle, drainage, facteurs partiels.

### M5 SENSOR
- Variation cumulée, min/max, tendance linéaire par jour, seuils de vigilance et d'alerte.
- Les seuils sont spécifiques au plan d'instrumentation de chaque ouvrage.

### M6 STRUCT
- Combinaison ULS simplifiée `1.35 Gk + 1.5 Qk`.
- Réaction d'appui poutre simplement appuyée et pression moyenne sous semelle.
- À compléter par modèle structurel et combinaisons Eurocodes applicables.

### M7 ENVIRO
- Matrice interne : `probabilité × gravité × (1 - maîtrise)`.
- Outil de priorisation, non substitutif aux prescriptions réglementaires.

### M8 HYDRO
- Darcy : `k = Q L / (A Δh)`.
- Thiem simplifié : transmissivité à partir de débit, rabattement et rayons.
- À compléter selon régime, anisotropie, limites et méthode d'essai.

### M9 POLLU
- Ratio concentration / valeur de comparaison.
- Estimation de masse de contaminant à partir de la masse de sol.
- La valeur de comparaison doit être définie selon le contexte SSP et l'usage.

## Recette avant usage réel

Chaque moteur doit faire l'objet d'au moins :
1. un cas manuel de référence ;
2. un cas limite ;
3. un cas avec données invalides ;
4. un contrôle indépendant ;
5. une fiche de validation signée et versionnée.

## Extension M10 à M20 (2.0.0-pre)

Les cas analytiques automatisés ne sont pas une qualification métier. Entrées de calcul explicites, hypothèses limitées, aucune équivalence à un logiciel certifié. Les résultats restent brouillons jusqu'à revue d'ingénieur. Voir `docs/GEOTECH_COVERAGE.md` pour périmètre et écarts.

## Extension M21 à M23 (2.1.0-pre)

- M21 : géométrie du profil et surfaces circulaires testées, tranches, Bishop itératif et Fellenius sur la surface retenue. Recherche bornée, homogène, sans charge et sans écoulement sortant. Contrôler sensibilité au maillage, au domaine, aux paramètres et à la nappe ; comparaison indépendante requise.
- M22 : poids par lit, poussée Rankine, sous-pression triangulaire prescrite, résultante, contact unilatéral et ratios externes. Cas manuel rectangulaire 2 m × 2 m, W=80 kN/m, Pa=12 kN/m, Ma=8 kN·m/m, qmax=52 kPa. Pas de vérification interne ni stabilité générale.
- M23 : éléments de poutre 1D Hermite, matrices de rigidité et Winkler cohérentes, charges linéaires, encastrement imposé, ressort de tête. Cas de contrôle poutre cantilever sous charge uniforme : déplacement qL^4/(8EI), réaction qL et moment qL²/2. Contrôle numérique d'équilibre et test d'affinement. Ne remplace pas un solveur d'excavation couplé ou MEF 2D.

Les tests automatisés sont des vérifications logicielles, non une validation de calcul d'exécution. Statut 2.1.0-pre et fiche de validation indépendante requise.

## Extension M24 à M29 (2.2.0-pre)

- M24 : résistances de calcul unitaires de fût distinctes en compression et traction, pointe en compression, capacité structurelle fournie, Euler séparé et marqué comme non vérification de flambement de calcul. Cas analytique par géométrie circulaire.
- M25 : rigidité du massif et ressorts axiaux, système symétrique 3×3, équilibre N/ΣxNi/ΣyNi ; cas quatre pieux carrés avec moments, traction et cas colinéaire invalide.
- M26 : scellement πDLτd, tête et tendon, projection de l'effort appliqué. Ne calcule pas la stabilité du massif.
- M27 : formulation M23 enrichie d'appuis de translation bilatéraux, déplacements d'appui imposés et vérification de l'équilibre global ; forces signées. Toujours pied encastré et pressions prescrites, sans phasage.
- M28 : contact unilatéral discret d'un plan rigide ; Newton et recherche de pas, résidu d'équilibre, contrôle de maillage. Cas centré q=N/A, moment en contact intégral (correction de quadrature), décollement et résultante hors domaine. Aucun calcul de flexion du radier.
- M29 : correction d'aire du cône et normalisation linéaire Qt, Fr, Bq, Ic. CPT sans u2 explicitement signalé. Référence : P.K. Robertson, CPT Guide, https://www.cpt-robertson.com/PublicationsPDF/CPT-Guide-7th-2024.pdf ; voir également https://www.geoengineer.org/education/site-characterization-in-situ-testing-general/cone-penetration-testing-cpt/cpt-interpretation-sbt. Pas de classification SBT automatique ni Qtn variable. Contrôles de valeurs non physiques et doublons.

La qualification métier, les vérifications normatives et les comparaisons indépendantes restent nécessaires pour chaque moteur. Les résistances fournies et modules de réaction ne doivent pas être inférés automatiquement.

## Extension M30 à M34 (2.3.0-pre)

- M30 : triangles CST, déformation plane, élasticité linéaire isotrope. Matrice BᵀDB et traction intégrée sur arêtes supérieures ; résolution creuse CG préconditionnée, conditions de Dirichlet éliminées. Cas exact domaine homogène sous charge uniforme et déplacement horizontal bloqué, s=qH/M avec M=E(1−ν)/[(1+ν)(1−2ν)], sigma_z=q, sigma_x=qν/(1−ν) en compression. Cas multicouche ν=0, charge localisée et bilan vertical. Revue indépendante, convergence maillage et limites, verrouillage volumique et modèle constitutif à vérifier. Pas de gravité initiale ni plasticité.
- M31 : triangles CST, Kx/Kz par couche, résolution creuse, limites Dirichlet et Neumann zéro ; flux sortant obtenu par opposé des réactions discrètes. Cas exact de charge linéaire h(x)=hg+(hd−hg)x/B, débit par mètre q=kH(hg−hd)/B ; couches parallèles, drain, bilan et pression négative. Aucune surface libre ni consolidation. Revue indépendante requise.
- M32 : IDW avec poids communs aux interfaces, enveloppe convexe, contrôle croisé leave-one-out et distance au plus proche sondage. Contrôles sur valeurs aux sondages, centre symétrique, interfaces non croisées, domaine triangulaire et refus colinéarité. Interpolation 2,5D, pas de modèle volumique ou probabiliste.
- M33 : registre des éléments de preuve, rôle et position déclarés, nature et provenance, contradictions et inconnus. Aucun score ni conclusion de cause déterminante/aggravante. Contrôles de provenance et cohérence des inconnus.
- M34 : registre de postes, quantités, prix et provisions, contrôles déclarés. Prix nuls/incomplets signalés, aucun classement automatique. Contrôles des critères, doublons et justificatifs. Le registre ne vaut pas faisabilité.

La réussite des cas analytiques automatisés ne vaut pas qualification d'un moteur de calcul. M30–M31 sont des prototypes numériques à domaine et conditions limites imposés, sans plastification, phasage ni couplage. Comparer à des solutions de référence indépendantes, vérifier convergence de maillage et établir un dossier de qualification signé avant utilisation d'exécution.
