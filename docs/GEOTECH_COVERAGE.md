# VarGéo.AI — couverture géotechnique et feuille de route (03/12/2026)

Référence fonctionnelle : https://www.finesoftware.fr/logiciels-geotechniques/solutions/
Il s'agit d'une comparaison de périmètre, pas d'une reproduction du code, des interfaces ou d'une certification d'équivalence à GEO5.

## Audit de la version de départ

M1 STRAT et M2 PRESSIO disposent de logs, profils, import tabulaire et synthèse par unité géotechnique. M3 FONDA est un calcul de portance classique et tassement élastique simplifié. M4 STAB vérifie seulement un mur gravitaire localement. M5 SENSOR, M6 STRUCT, M7 ENVIRO, M8 HYDRO et M9 POLLU sont des outils complémentaires. Les calculs sont liés aux affaires et aux rapports, avec validation ingénieur. Aucun solveur d'éléments finis n'a été identifié dans l'arborescence auditée.

## Extension analytique (pré-dimensionnement, pas qualification)

| Code | Méthode | Limite principale |
|---|---|---|
| M10 TERRES | Diagrammes Rankine de poussée et butée, pression au repos de Jaky, surcharge et nappe, avec résultantes et moments. | Sol homogène sans cohésion, terrain horizontal et écran vertical lisse. Butée théorique à ne pas considérer comme mobilisée sans justification. Aucun calcul de fiche, ancrage, déformation ou phasage. |
| M11 PIEUX | Somme des résistances axiales de fût par couche et de pointe à partir de valeurs de calcul fournies par l'ingénieur. | Pieu circulaire isolé en compression; fournir qs et qb justifiés et déjà minorés. Ne pas compter de frottement positif dans les zones de frottement négatif. Pas de traction, groupe, flambement, tassement, résistance structurelle ni dimensionnement réglementaire automatique. |
| M12 TASS | Calcul unidimensionnel multicouche à module œdométrique constant et temps t90 indicatif par couche. | Contrainte additionnelle moyenne et module à fournir pour chaque couche. Chargement instantané, consolidation 1D de Terzaghi par couche. Pas de consolidation secondaire, déchargement, gonflement ni interaction entre couches. |
| M13 BISHOP | Facteur de sécurité de Bishop simplifié sur une surface circulaire unique, avec géométrie des tranches fournie. | Tranches verticales d'une surface circulaire déjà définie, poids par mètre hors plan, pas de forces externes, séisme ni renfort. Ne recherche pas la surface critique; un résultat isolé ne démontre pas la stabilité globale. |
| M14 LAB | Indice de plasticité, indice de liquidité, indice de consistance et restitution de la VBS fournie. | Indices à partir d'essais validés, sans classification GTR automatique ni déduction de sensibilité RGA à partir d'un seul indice. |
| M15 ROCHE | Équilibre d'un bloc sur une discontinuité plane, poids, résistance au cisaillement et sous-pression. | Bloc rigide, rupture plane déjà identifiée et débouchante. Pas de vérification cinématique, coin, basculement, eau dans fissure, séisme, ancrage ni masses rocheuses complexes. |
| M16 HYDRAU | Comparaison du gradient ascendant moyen au gradient critique théorique d'un sol saturé sans cohésion. | Cas homogène, écoulement vertical ascendant unidimensionnel. Ne traite pas les gradients locaux, renard hydraulique, érosion interne, soulèvement de fond de fouille ou écoulement MEF. |
| M17 CONTACT | Excentricités biaxiales, noyau central, contraintes élastiques sous semelle en contact intégral et aire effective indicative. | Semelle rigide rectangulaire sous compression et moments; aucune capacité portante ni résistance au glissement. Si décollement, les contraintes de contact partiel ne sont pas calculées. |
| M18 RENFORT | Contrôle indicatif de traction et d'arrachement d'une nappe par mètre de largeur avec résistance d'interface fournie. | Renforcement plan continu à deux faces, interface uniforme, valeurs de calcul déjà justifiées. Ne vérifie ni liaison au parement, ni fluage, ni stabilité globale/interne de l'ouvrage. |
| M19 CUVETTE | Profil transversal gaussien empirique en champ libre à partir de la perte de volume et de la largeur de cuvette. | Approche empirique de champ libre, paramètres à calibrer; pas de modèle de tunnel, de phases, de structure existante, de convergence ni de déformation longitudinale. |
| M20 MENARD | Estimation de résistance nette à partir de pl* équivalente, kp et coefficient de réduction fournis par l'ingénieur. | Contrôle algébrique de pré-dimensionnement, non application automatique de la NF P 94-261. L'ingénieur justifie pl* équivalente, kp, facteurs, situations de calcul et profondeur; aucun calcul de tassement ni excentricité. |

Les valeurs exemples des formulaires ne sont pas des données d'un projet réel. L'ingénieur doit les remplacer, justifier les paramètres et contrôler indépendamment la note. Les références normatives sont des référentiels à consulter, non une attestation de conformité des formules. Les résultats sont enregistrés via /api/calc avec la version 2.0.0-pre et restent en brouillon. La migration 006 étend la liste autorisée de codes sans modifier les analyses existantes.

## Écarts non couverts et lots à développer

| Domaine | Extension actuelle | À concevoir et qualifier |
|---|---|---|
| Stabilité | Bishop sur tranches prescrites; glissement rocheux plan; contrôle nappe de renfort | Recherche surfaces critiques circulaires/non circulaires, Spencer/Morgenstern-Price, coins rocheux, clouage, pieux stabilisateurs, sismique, nappes complexes |
| Excavations | Diagrammes de pressions | Écrans encastrés, palplanches, parois berlinoises/micropieux, pieux sécants, diaphragmes, butons/tirants, phasage et déplacement, fond de fouille |
| Soutènements | M4, M10, M18 | Typologies dédiées gabions, cantilever, maçonnerie, préfabriqués, culées, massifs renforcés; géométrie, charges et vérifications ELU/ELS complètes |
| Fondations superficielles | M3, M17, M20 | NF P 94-261 complète, méthodes pressiomètre/CPT, semelles filantes, radier, rigidité et tassements différentiels |
| Fondations profondes | M11 | NF P 94-262 complète, méthodes Ménard/CPT, micropieux, traction, latéral, tassements, groupe, interaction, flambement, courbes t-z/p-y, vérinage RSO |
| Tassements | M12, M19 | Influence multicouche, tassement Ménard, consolidation couplée, fluage, gonflement, interaction structure |
| Tunnels et puits | Cuvette empirique M19 | Ouvrages souterrains, soutènement, convergence, phasage, puits verticaux, MEF |
| Géologie | M1/M2 et données centralisées | Corrélation 3D, interpolation avec incertitude, coupes multi-sondages, terrassements, nuages de points, SIG/BIM IFC/AGS |
| Investigations | Import, logs, pressiométrie, indices labo M14 | Saisie terrain mobile hors ligne, CPT/CPTu, SPT, carottages, granulométrie, essais œdométriques, triaxiaux, perméabilité, validation des données et équipements |
| MEF | Aucun | Solveur 2D avec maillage, lois constitutives, conditions limites, phasage, réduction de résistance, consolidation, écoulement, sismique, tunnel; benchmark et revue indépendante |
| Transversal | Dossiers, rapports Word/impression, IA, audit | Catalogues vérifiés de fabricants, imports/exports ouverts, visualisations et notes de calcul avec équations, transfert d'hypothèses, scénarios, gestion des versions normatives |

## Différenciation spécifique VarGéo.AI
- RGA / Cat Nat : chronologie, causalité et hypothèses alternatives, hydrologie, essais et suivi saisonnier, revue contradictoire.
- RSO : comparaison micropieux/longrines/radiers, vérinage et scénarios constructifs.
- Données d'essais : provenance, unités, qualité et intégration au modèle géotechnique sans inventer des paramètres.
- Instrumentation : fissures, inclinomètres, piézométrie, humidité et alertes définies par l'ingénieur.
- IA : assistance documentaire et contrôle de cohérence, jamais substitution à un solveur déterministe ou validation réglementaire.

## Critères d'acceptation avant production technique
Pour chaque moteur : cas manuel chiffré, cas limite, données invalides, comparaison à une méthode indépendante et fiche de validation signée. Pour un solveur MEF : vérification convergence de maillage, équilibre, lois constitutives et benchmarks documentés. Aucune mention « conforme Eurocode » ou « équivalent GEO5 » sans validation technique. Les références d'édition et annexes nationales doivent être choisies et justifiées par projet. Les tests de non-régression et la migration doivent passer en préproduction avant fusion et déploiement.

## Deuxième extension (M21–M23)

| Code | Ajout | Écart résiduel |
|---|---|---|
| M21 STAB PRO | Recherche discrète de cercles sur profil, Bishop et Fellenius, sol homogène, nappe horizontale non affleurante | Recherche globale/optimisation, sol multicouche, charges, surfaces non circulaires, renforts, séisme, écoulement |
| M22 GABIONS | Mur poids à lits alignés côté arrière, poids, pression, soulèvement, contact sans traction | Joints/cages, stabilité globale, mur cantilever et autres typologies, dimensionnement normatif |
| M23 ECRAN | Poutre 1D sur ressorts élastiques, diagrammes de déplacement et efforts nodaux, vérification équilibre | Phasage, fiche, plastification du sol, tirants/butons multiples, MEF 2D, justification des pressions et raideurs |

Le calcul M23 est une formulation par éléments finis de poutre unidimensionnelle, pas un modèle éléments finis du massif géotechnique. La migration 007 permet les nouveaux codes et l'API enregistre la version 2.1.0-pre.

## Troisième extension (M24–M29)

| Code | Ajout | Écart résiduel |
|---|---|---|
| M24 MICROPIEUX PRO | Compression/traction séparées, résistances prescrites, charge critique idéale | Flambement de calcul, courbes t-z/p-y, tassements, RSO/vérinage, méthodes normatives complètes |
| M25 GROUP PIEUX | Répartition N/moments sous massif rigide | Interaction du sol, rupture de bloc, massif flexible, latéral et non-linéarité |
| M26 CLOUAGE | Scellement, tête, tendon, projection de l'action | Efforts issus de la stabilité, clouage complet, parement, phasage |
| M27 PAROIS PRO | Poutre 1D élastique multi-appuis | Fiche libre, pressions auto-cohérentes, tirants unilatéraux, phasage, lois non linéaires |
| M28 RADIER | Contact rigide sans traction, moments biaxiaux, carte de pression | Radier flexible, interaction continue, tassements multicouches, structure |
| M29 CPT PRO | Correction qc/qt et indices normalisés | Qtn, SBT complet, corrélations calibrées, import terrain natif, liquéfaction, portance |

M24–M29 : version 2.2.0-pre. Aucun solveur MEF 2D du massif à ce stade. Tous les ajouts restent en pré-dimensionnement ; revue indépendante requise.

## Quatrième extension (M30–M34)

| Code | Ajout | Écart résiduel |
|---|---|---|
| M30 FEM 2D | Éléments finis triangulaires 2D élastiques multicouches en déformation plane, surcharge verticale et cartes d'incréments | Plasticité, Mohr-Coulomb/Hardening Soil, contraintes initiales, excavation/phasage, géométrie libre, contact, consolidation couplée, validation normative |
| M31 FEM HYDRO | Darcy 2D saturé permanent anisotrope, drain prescrit, cartes de charge/pression/gradient et bilan | Nappe libre, non-saturé, recharge et transitoire, pompage, consolidation couplée, érosion |
| M32 GEO 3D | Interpolation 2,5D des interfaces, visualisation et contrôle croisé | Modèle volumique 3D, discontinuités, géostatistique et incertitudes probabilistes |
| M33 RGA EXPERT | Matrice contradictoire des hypothèses et des éléments documentés | Qualification experte des preuves, données réelles et conclusion argumentée indépendante |
| M34 RSO EXPERT | Comparaison des coûts saisis, délais et contrôles déclarés | Dimensionnement intégré des variantes, calculs de transfert/vérinage, chiffrage complet, validation d'ingénieur |

M30–M34 : version 2.3.0-pre. Les modules M30 et M31 introduisent une formulation MEF 2D élémentaire ; il ne s'agit pas d'une suite MEF géotechnique générale. Le logiciel n'attribue aucune causalité et ne recommande aucune variante RSO automatiquement.

## Cinquième extension (M35–M40)

| Code | Ajout | Écart résiduel |
|---|---|---|
| M35 MENARD PRO | Tassements Ménard Ec/Ed, portance nette à paramètres prescrits | Modules équivalents et facteurs normatifs automatisés, tassements différentiels, vérifications complètes |
| M36 SISMIQUE | Bloc plan pseudo-statique, scénarios de kv | Spectre et accélérations réglementaires, liquéfaction, stabilité multicouche/surfaces critiques, déplacement |
| M37 TUNNEL PRO | Kirsch axisymétrique, fermeture élastique, profils radiaux | Revêtement, convergence-confinement non linéaire, excavation et phasage, géométrie libre |
| M38 TERRASSEMENT | Cubatures exactes du modèle triangulé sur grille complète, réemploi indicatif | TIN libre, talus générés, SIG/BIM, décapage, contraintes de réemploi |
| M39 GTR PRO | Identification de nature candidate GTR 2023 (F/I/S/G/VC) | Confirmation édition 2024, état hydrique, matériaux hors périmètre, prescriptions, essais complémentaires |
| M40 VARIANTE PRO | Coût global et comparaison Pareto à notes déclarées | Dimensionnement intégré, données de coûts réels, décision technique indépendante |

M35–M40 : version 2.4.0-pre, en pré-dimensionnement ou aide à la décision. Pas de déclaration d'équivalence à GEO5. La plasticité, le phasage et la consolidation couplée sont encore absents.

## Sixième extension (M41–M50)

| Code | Ajout | Écart résiduel |
|---|---|---|
| M41 PLASTIC LAB | Chemin triaxial monotone avec plateau MC | Loi tensorielle, dilatance et intégration MEF non linéaire |
| M42 FEM PHASE | Superposition de chargements élastiques | Excavation et activation d'éléments, changement de rigidité, plasticité |
| M43 CONSOLIDATION | Terzaghi 1D, évolution temporelle | Couplage hydromécanique, non-linéarité, fluage |
| M44 LAB PRO | Cc/Cr, module et t50/cv | Validation complète d'essai, préconsolidation, autres essais |
| M45 PIEUX INTERACTION | Souplesse verticale couplée prescrite | Calcul continuum 3D et interaction latérale |
| M46 RSO VERINAGE | Simulation conceptuelle de transfert axial | Structure réelle, modes opératoires et mesures de chantier |
| M47 HYDRO PRO | Cooper-Jacob et contrôle u | Theis non linéaire, multi-puits, nappe libre et limites |
| M48 DALLE PRO | Bande flexible sur Winkler | Plaque 2D, joints, contact unilatéral, ferraillage |
| M49 PRESSIO EXPERT | Courbe corrigée, Em et pl interpolée | Corrections, pf, extrapolation et qualification complète ISO |
| M50 GEO REPORT | Instantané de calculs et note imprimable | Notes normatives signées, qualification et export graphique complet Word |

50 modules présents, 2.5.0-pre. Pas de revendication d'équivalence à GEO5/PLAXIS ; les écarts résiduels restent ouverts.

## Revue de qualification V2.5.1-pre

Contrôles des données héritées, clarification E/Em, correction de la poussée avec nappe en M4, vérification des tableaux de nature GTR 2024 et signalement des frontières. La contre-vérification numérique et la recette PostgreSQL/HTTP sont distinctes de la qualification métier indépendante, non signée. Voir `docs/QUALIFICATION_MATRIX.md`.

## V3.0-pre : M51–M52

| Code | Ajout | Écart résiduel |
|---|---|---|
| M51 FEM NON LINEAR | Déformation plane tensorielle Drucker-Prager associé, écrouissage, retour cône/sommet, Newton, K0 et gravité | Mohr-Coulomb non associé, modèles avancés, coupure traction, contact, eau et géométrie libre |
| M52 FEM EXCAVATION | Retrait d'éléments réellement appliqué par phase, forces de libération, mémoire plastique, bilan de poids et réactions | Pose de parois, appuis, ancrages, eau, excavation géométrie libre, stabilité globale |

52 modules ; M51–M52 expérimentaux. La couverture concurrentielle est suivie dans GEO5_COMPETITIVE_ROADMAP.md ; aucune équivalence globale ou supériorité vérifiée à ce stade.

M53 STAB GLE : Spencer/Morgenstern-Price, tranches verticales sur surface polygonale imposée, pore et résistance par tranche, actions, fermeture forces/moments et ligne de poussée. Écart résiduel : recherche critique libre, géométrie des couches et eau calculées automatiquement, renforcements intégrés, cas externes et qualification. 53 modules.
