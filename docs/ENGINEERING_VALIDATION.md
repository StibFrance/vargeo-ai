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

## Extension M35 à M40 (2.4.0-pre)

- M35 : relations Ménard, B0=0,60 m, sc=αc·Δq·λc·B/(9Ec), sd=2·Δq·B0·(λd·B/B0)^αd/(9Ed). Ec/Ed et coefficients prescrits ; contrôle net de portance séparé avec résistance indicative kp·pl*/facteur. Cas de référence B=B0, Ec=Ed, λ=1. Voir présentation Cerema/ARSCoP 2024 : https://arscop.fr/wp-content/uploads/2024/10/ARSCOP_Restititution-2024_013.Normes-dimensionnement.pdf et exemple de relation à coefficients séparés : https://amf29.asso.fr/wp-content/uploads/2015/04/annexe-2-du-cctp-etude-geotechnique-fondasol.pdf (p. 37). Vérifier le référentiel applicable et les limites du modèle.
- M36 : forces pseudo-statiques prescrites, équilibre d'un bloc sur plan, réduction ou augmentation du poids apparent par kv, N'=W(1−kv)cosβ−khWsinβ−U. Contact invalide explicitement signalé. Cas statique φ=β et cohésion nulle. Pas de liquéfaction, norme sismique automatique ou recherche globale.
- M37 : cavité circulaire en milieu infini sous contraintes isotropes dans le plan, G=E/[2(1+ν)], σr=p0−(p0−pi)(R/r)², σθ=p0+(p0−pi)(R/r)², fermeture incrémentale (p0−pi)R²/(2Gr). Cas pi=p0 et pi<p0. Pas de dimensionnement du soutènement, front ou plasticité.
- M38 : intégration des différences de surface linéaires sur triangles, découpe au signe zéro puis somme aire×moyenne des hauteurs. Cas différence uniforme et pente signée traversant la grille ; bilan indépendant du volume signé. Pas de TIN libre ni cubature hors emprise.
- M39 : tableau synoptique GTR édition mai 2023, fascicule 2 : https://www.ensemble77.fr/wp-content/uploads/2023/12/gtr_2023_fascicule_2.pdf (p. 12 et suivantes). Vérifier la révision 2024 : https://www.cerema.fr/fr/actualites/guide-terrassements-remblais-couches-forme-principes. Seulement identification candidate des sols minéraux naturels F/I/S/G/VC ; divergences IP/VBS et frontières signalées. Aucun code d'état hydrique, usage ou prescriptions de compactage. Cas F2, conflit, I1, S1, G4, VC et seuils.
- M40 : coût global = coût initial + somme des coûts annuels actualisés, notes déclarées 0–100, score pondéré, dominance sur trois axes uniquement pour variantes EXAMINABLE complètes et coûts/délais positifs. Cas taux nul, taux positif, dominance et note manquante. Aucun classement de sécurité ou choix automatique.

Qualification indépendante et versions normatives de projet requises. Les tests de non-régression ne suffisent pas à établir une conformité ou une aptitude à l'exécution.

## Extension M41 à M50 (2.5.0-pre)

- M41 : Mohr-Coulomb sur chemin triaxial à confinement effectif constant, qf=2(c cosφ+σ3 sinφ)/(1−sinφ), q=min(Eεa,qf). Modèle scalaire monotone, pas de MEF plastique. Cas φ=30°, c=0, σ3=100 kPa, qf=200 kPa. Voir https://repository.tudelft.nl/file/File_4c994a71-524a-4d64-b96a-dbeae675b0fe.
- M42 : superposition linéaire M30, charge/décharge, contrôle des pressions cumulées non négatives ; aucun phasage d'excavation ou changement de rigidité.
- M43 : Terzaghi 1D, U=1−Σ[8/(π²(2m+1)²)] exp[−(2m+1)²π²Tv/4], approximation courte durée ; Tv=cv t/Hdr². Cas t90≈0,848 Hdr²/cv, contrôle monotonicité.
- M44 : indices sécants e-logσ, t50 interpolé, cv≈0,197Hdr²/t50. Fenêtres expertes prescrites.
- M45 : C symétrique définie positive, Ni=C⁻¹V·u, équilibre N/My/Mx, cas C diagonale=M25 et couplage symétrique. Pas de continuum 3D.
- M46 : deux ressorts et déplacement imposé, F=δ/(1/k1+1/k2), réaction existante N−F, soulèvement F/k1 ; rejet de décollement. Aucun mode opératoire.
- M47 : Cooper-Jacob sur fenêtre tardive choisie, T=ln(10)Q/(4π pente), S=2,25Tt0/r² ; contrôle u. Référence USDA NRCS NEH 650 Subpart L (2025), https://directives.nrcs.usda.gov/sites/default/files2/1757086562/Subpart%20L%20-%20Spring%20and%20Well%20Design.pdf. Pas de modèle d'aquifère réel validé.
- M48 : bande de poutre libre sur Winkler, matrices Hermite et ressorts cohérents, équilibre forces/moments. Cas q uniforme, déplacement q/ks. Pressions en traction signalées, pas de ferraillage.
- M49 : Em sécant avec volume total corrigé moyen et coefficient 2,66 ; interpolation pl au volume double si atteint ; aucune extrapolation. Références ISO 22476-4:2021 (aperçu) et https://www.issmge.org/uploads/publications/105/136/ISP2025-9.pdf. Fenêtres, corrections et volume initial à justifier indépendamment.
- M50 : note HTML imprimable provenant uniquement des analyses autorisées en base, avec version, identifiant, hypothèses, résultats et statuts à l'instantané. 20 analyses maximum ; tableaux longs résumés. Pas de signature ni certification.

Qualification indépendante : ces tests et sources constituent un dossier préparatoire. Une revue experte externe, comparaisons indépendantes et recette métier restent obligatoires ; voir dossier de qualification dédié.

## Revue V2.5.1-pre

Durcissement des entrées M1–M9 ; M3 E de Young choisi indépendamment du Em Ménard ; M4 contraintes effectives, pression d'eau et contact sans traction (soulèvement sous base exclu) ; M39 GTR 2024 comparé aux tableaux de nature p. 12–17 (source officielle Cerema, ISBN PDF 978-2-37180-679-5), frontières conservatrices. Voir `docs/QUALIFICATION_MATRIX.md` pour contre-vérifications distinctes, recette isolée et protocole de qualification externe. Le contrôle automatique ne vaut ni validation réglementaire ni signature indépendante.

## M51–M52 — version 3.0.0-pre

- Déformation plane, contraintes [σxx,σzz,σyy,τxz], traction positive interne, γxz engineering. q=√(3J2), I1=tr σ, f=q+a I1−k−Hκ, a=2 sinφ/(3−sinφ), k=6c cosφ/(3−sinφ), H>0 ; ajustement sur méridienne compression, flux associé. Retour Euler implicite sur cône : Δλ=f_trial/(3G+9Ka²+H), q_new=q_trial−3GΔλ et I1_new=I1_trial−9KaΔλ. Si q_new≤0, retour au sommet avec Δλ=(aI1_trial−k−Hκold)/(9Ka²+H). Contrôle de cohérence, tangente algorithmique symétrisée ; régularisation infinitésimale de la direction Newton au sommet (pas des contraintes). Références générales : https://docs.itascacg.com/itasca940/common/models/drucker/doc/modeldrucker.html et Bruno et al., Applied Mathematical Modelling 2020, https://www.sciencedirect.com/science/article/pii/S0307904X19305943. Notre modèle associé à écrouissage ne reproduit pas le modèle commercial Itasca avec coupure traction.
- CST, équilibre K0 par σzz=−∫γdz, σxx=σyy=K0σzz, gravité par volume, rejet d'état initial hors critère. Newton avec recherche de pas, mises à jour d'état seulement après convergence. M52 retire les triangles de la fouille alignée au maillage, et leurs forces de volume ; relaxation des efforts nodaux équivalents entre état retenu et charge physique finale. Mémoire plastique des éléments conservés. Bilan surface/poids/réaction à chaque phase ; pas de parois ni de nappe.
- Références automatisées : compression homogène contrainte à ν=0, φ=0, c=10 kPa, E=10 MPa et H=1 MPa, q_final=100 kPa, solution de l'équilibre σzz=Kε+2q/3 avec q=(2GHε+3Gk)/(3G+H). Raffinement 4→8 divisions et incréments 4→8. Retour local cône et sommet, tangente symétrique, état K0 équilibré. Fouille de 4×2 m dans domaine 8×4 m, γ=20 : surface restante 24 m², poids 480 kN/m, réaction −480 kN/m ; γ=0 et aucune surcharge donnent déplacement nul.
- Limites bloquantes : associé (dilatance non indépendante), pas de coupure traction, Mohr-Coulomb exact, cap, adoucissement, non saturé, consolidation, interfaces, appuis, grande déformation. Indicateurs de traction et déformation >2 % ne sont pas des seuils normatifs. Comparaison externe et convergence de maillage en cas hétérogène/fortement plastique à compléter. Aucun résultat de rupture ni facteur de sécurité. En cas de non-convergence, rejet intégral du calcul.

## M53 — équilibre limite polygonal

Repère x droite/y haut, base descendante α positive. E horizontal de compression, X=λf(x)E. N' effectif, U=uL, P=N'+U, T=(c'L+N'tanφ')/F. Bilan de la tranche : E_R=E_L+Fx+P sinα−T cosα ; X_L−X_R+Fy+P cosα+T sinα=0. En éliminant E_R, N'=[−Fy+λ_R Fx−(λ_L−λ_R)E_L−U A−(c'L/F)B]/[A+(tanφ'/F)B], A=cosα−λ_R sinα, B=sinα+λ_R cosα. Fermeture E_n=0 et somme des moments des actions et réactions de base=0. Spencer f=1, Morgenstern-Price f=sin(πx/L). Ligne de poussée par I_R=I_L+M_ext+M_base, y_R=λ_R x_R−I_R/E_R. N'≥0, E≥0 et poussée dans la tranche contrôlés ; candidat non admissible non retenu. Recherche bornée, pas de garantie de toutes les racines ni surface critique. Références générales : https://www.finesoftware.it/help/geo5/en/spencer-01/ ; https://xslope.org/en/stable/lem/spencer/ . Implémentation propre, pas de reproduction du logiciel tiers.

Cas indépendants : bloc plan homogène sec F=tanφ/tanα, pression d'eau prescrite, puis deux cas manufacturés polygonaux avec F=1,5, λ=0,2, efforts intertranches et positions de poussée connus, obtenus par actions et couples calculés pour équilibrer chaque tranche ; masse nulle réservée au test. Comparer à des cas physiques multi-couches et externes, étudier la recherche de racines, puis la recherche de surface, avant qualification. Pas de calcul de renforcement ni eau sur interfaces distincte.

### Contrôles supplémentaires V3

Tangente algorithmique comparée aux différences finies sur le cône ; comparaison nodale M30/M51 dans le domaine élastique commun sous charge localisée ; fouille traversant une interface avec profondeur non alignée initialement, poids restant 477,6 kN/m et réaction −517,6 kN/m avec surcharge ; perte de contact sous pression d'eau dans M53 (aucun facteur retenu). Scénarios de démonstration M51–M53 testés séparément. Maillage non linéaire borné à 2500 nœuds cumulés par phase pour limiter les ressources et la taille des résultats. Ces tests restent internes et ne constituent pas une qualification externe.
