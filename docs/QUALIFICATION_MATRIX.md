# Dossier de contre-vérification et qualification — VarGéo.AI V2.5

Date de préparation : 3 décembre 2026. **Statut : non signé, qualification métier non prononcée.** Les tests de référence séparés (`scripts/test-qualification.mjs`) sont une contre-vérification numérique interne assistée, pas une expertise indépendante humaine. La réussite de CI est une condition nécessaire mais non suffisante. Voir le SHA et le journal d'exécution dans la PR nº 9.

## Matrice de couverture

| Module | Cas de contre-vérification prévu | Qualification externe |
|---|---|---|
| M1 STRAT | moyenne pondérée 5 m | À instruire / non signée |
| M2 PRESSIO | pl* moyen 1,25 MPa | À instruire / non signée |
| M3 FONDA | φ=0, qult=120,8 kPa, s=9,6 mm | À instruire / non signée |
| M4 STAB | mur immergé P=26,41 kN/m | À instruire / non signée |
| M5 SENSOR | série affine 0,5 mm/j | À instruire / non signée |
| M6 STRUCT | réaction d'appui 28 kN | À instruire / non signée |
| M7 ENVIRO | score 15 | À instruire / non signée |
| M8 HYDRO | Darcy k=0,004 m/s | À instruire / non signée |
| M9 POLLU | bilan masse 20 kg | À instruire / non signée |
| M10 TERRES | diagramme immergé 180 kN/m | À instruire / non signée |
| M11 PIEUX | résistances 628,3185 kN | À instruire / non signée |
| M12 TASS | tassement 15 mm | À instruire / non signée |
| M13 BISHOP | cas symétrique F=1 | À instruire / non signée |
| M14 LAB | IP=20, IL=0,25 | À instruire / non signée |
| M15 ROCHE | bloc φ=β, F=1 | À instruire / non signée |
| M16 HYDRAU | gradient critique 1, F=4 | À instruire / non signée |
| M17 CONTACT | contact 25/175 kPa | À instruire / non signée |
| M18 RENFORT | arrachement 80 kN/m | À instruire / non signée |
| M19 CUVETTE | gaussienne à x=i | À instruire / non signée |
| M20 MENARD | portance nette 500 kPa | À instruire / non signée |
| M21 STAB PRO | résidu équation Bishop | À instruire / non signée |
| M22 GABIONS | contact 28/52 kPa | À instruire / non signée |
| M23 ECRAN | cantilever s=20,25 mm | À instruire / non signée |
| M24 MICROPIEUX PRO | fût compression/traction 314/157 kN | À instruire / non signée |
| M25 GROUP PIEUX | groupe symétrique 130 kN max | À instruire / non signée |
| M26 CLOUAGE | tête gouvernante 80 kN | À instruire / non signée |
| M27 PAROIS PRO | ressort en tête, solution fermée | À instruire / non signée |
| M28 RADIER | contact uniforme 50 kPa | À instruire / non signée |
| M29 CPT PRO | qt=1,02 MPa | À instruire / non signée |
| M30 FEM 2D | compression 1D s=20 mm | À instruire / non signée |
| M31 FEM HYDRO | Darcy q=0,0001 m³/s/m | À instruire / non signée |
| M32 GEO 3D | symétrie IDW | À instruire / non signée |
| M33 RGA EXPERT | aucune causalité automatique | À instruire / non signée |
| M34 RSO EXPERT | coût 1100 €, incomplet signalé | À instruire / non signée |
| M35 MENARD PRO | sc+sd=1,666667 mm | À instruire / non signée |
| M36 SISMIQUE | cas statique F=1 | À instruire / non signée |
| M37 TUNNEL PRO | Kirsch, fermeture 5 mm | À instruire / non signée |
| M38 TERRASSEMENT | 25 m³ déblai et remblai | À instruire / non signée |
| M39 GTR PRO | I1, frontière VBS=8 signalée | À instruire / non signée |
| M40 VARIANTE PRO | dominance et actualisation | À instruire / non signée |
| M41 PLASTIC LAB | plateau qf=50 kPa | À instruire / non signée |
| M42 FEM PHASE | charge-décharge élastique | À instruire / non signée |
| M43 CONSOLIDATION | U≈90 % à Tv=0,848 | À instruire / non signée |
| M44 LAB PRO | Cc=0,3 ; Cr=0,1 | À instruire / non signée |
| M45 PIEUX INTERACTION | matrice couplée s=12 mm | À instruire / non signée |
| M46 RSO VERINAGE | réactions 200/100 kN | À instruire / non signée |
| M47 HYDRO PRO | Cooper-Jacob T=1,832339e-4 m²/s | À instruire / non signée |
| M48 DALLE PRO | Winkler uniforme 5 mm | À instruire / non signée |
| M49 PRESSIO EXPERT | Em=3,458 MPa, pl=0,8 MPa | À instruire / non signée |
| M50 GEO REPORT | instantané et HTML échappé | À instruire / non signée |

Pour chaque module : vérifier également entrée vide et déterminisme, tests unitaires propres au moteur, persistance HTTP/SQL avec version et audit. Les fixtures sont synthétiques, non issues d'un projet réel.

## Corrections issues de la revue

- M1–M9 : rejet des entrées manquantes et non physiques, des pressiomètres avec pl≤p0, et des dates/profondeurs dupliquées ; ne plus substituer des valeurs silencieusement. M3 : supprimer le préremplissage E de Young par Em Ménard. M4 : utiliser contraintes effectives sous nappe et ajouter la pression d'eau une seule fois ; contact sans traction, sous-pression sous base exclue. M8 : préciser la différence de charge de Thiem. M39 : comparaison à l'édition 2024 officielle, signalement de VBS=8 et autres bornes ; pas de prescriptions de réemploi. Versions corrigées 2.5.1-pre, historique conservé.
- API de calcul : projet autorisé avant calcul ; enregistrement et audit atomiques ; M50 données chargées uniquement du serveur, sélection bornée, HTML échappé avec CSP. Notes non certifiées. Rapports : identifiants, hypothèses et versions inclus ; instantanés M50 exclus des rapports généraux pour éviter récursion.

## Recette d'intégration automatisée

`npm run test:integration` est réservé à PostgreSQL local `vargeo_ci` jetable avec `VARGEO_TEST_ISOLATED=1`. Il refuse toute autre destination. Le workflow CI fournit une base éphémère. Vérifie : migration initiale et mise à niveau M9→M50, idempotence, conservation du dossier ancien, catalogue 50/50, calculs HTTP authentifiés, persistance, version, statut brouillon, audit, refus d'accès inter-organisations, rôles, accès à la note M50, injection HTML, génération du rapport et DOCX, déconnexion. Aucune base de production n'est modifiée.

## Protocole de qualification métier indépendante (à exécuter par un contrôleur désigné)

1. Geler le commit et les versions normatives réellement applicables. Identifier et justifier chaque équation, domaine, unité, convention de signe, hypothèse et choix de modèle ; établir une fiche individuelle.
2. Pour chaque moteur, recalcul manuel chiffré avec cas nominal, cas limite, données incohérentes, vérification des unités, sensibilité et tolérances justifiées. Constituer un corpus d'essais réels anonymisés avec références et attendus établis AVANT lecture des résultats logiciels.
3. Comparer les moteurs avec une solution indépendante appropriée (GEO5, PLAXIS, calcul analytique ou autre logiciel qualifié selon domaine) avec même géométrie, hypothèses, paramètres, charges et référentiel. Ne pas comparer des formulations différentes sans expliquer les écarts. Convergence de maillage M23/M27/M28/M30/M31/M42/M48, équilibre et résidus ; tests supplémentaires de contact, saturation et hétérogénéité. Les licences et jeux de référence externes ne sont pas fournis dans ce dépôt.
4. Revue indépendante par ingénieur compétent n'ayant pas conçu le moteur ; vérifier aussi la note produite, les états brouillon/validé, les permissions et la restitution utilisateur. Enregistrer résultats, écarts, causes, corrections, contre-essais et limites d'emploi.
5. Signer chaque fiche avec nom, qualification, date, SHA, référentiel, verdict (accepté dans un domaine précis / accepté sous réserve / refusé). Tout écart bloquant maintient le module hors usage d'exécution. La validation d'une analyse en base ne vaut pas qualification d'un moteur.

## Fiche de qualification (modèle à compléter pour chaque module)

- Code / titre : … ; SHA / version : … ; référentiel et édition : …
- Domaine autorisé : … ; hors domaine : … ; méthode indépendante et références : …
- Jeu d'essai / attendus / tolérances : … ; résultats / écarts : …
- Contrôles d'intégration / sécurité / restitution : … ; anomalies ouvertes : …
- Contrôleur indépendant : NON RENSEIGNÉ ; date : NON RENSEIGNÉE ; signature : NON APPOSÉE ; verdict : **NON QUALIFIÉ**.

## Écarts bloquants résiduels

M41 est une loi scalaire locale et non un solveur MEF élastoplastique. M42 ne simule pas d'excavation/activation d'éléments. M43 est 1D non couplé. M45 utilise des souplesses prescrites et n'est pas un continuum 3D. M48 est une bande, non une plaque. M49 nécessite corrections et fenêtres expertes. Les moteurs de fondations et soutènements ne couvrent pas intégralement les vérifications normatives. Voir GEOTECH_COVERAGE.md. Ne pas déclarer équivalence GEO5/PLAXIS ou conformité réglementaire intégrale. Une recette utilisateur réelle de préproduction et une validation indépendante signée restent nécessaires avant fusion/production.

## Extension V3.0-pre — M51–M52

| Module | Contre-vérification | Qualification externe |
|---|---|---|
| M51 FEM NON LINEAR | Compression homogène élastique et plastique avec solution fermée ; retour cône/sommet, raffinement, bilan | Non signée |
| M52 FEM EXCAVATION | Surface restante 24 m², poids/réaction 480 kN/m, retrait d'éléments, γ=0 | Non signée |

La matrice précédente reste historique (M1–M50). Les scripts sont étendus à 52 modules, migrations à 13 fichiers. M51–M52 nécessitent une qualification externe spécifique : essais triaxiaux et chemins de contrainte indépendants, tangente par différences finies, convergence en cas plastique non homogène, stress initial, comparaison des phases à un solveur tiers. Les limitations de loi, géométrie, eau et soutènement sont explicites.

M53 : bloc plan sec et avec pression de base, cas polygonaux manufacturés F=1,5 et λ=0,2, poussée et équilibre vérifiés ; contre-vérification distincte et intégration étendues à 53 modules. Qualification externe non signée.

La migration 012 de M52 est conservée et 013 ajoute M53, soit 14 fichiers de migrations ; la recette vérifie les deux codes. Contrôles complémentaires : tangente par différences finies, comparaison M30/M51, fouille multicouche, scénarios de démonstration et rejet d'un facteur sans contact. Les tests de démonstration ne sont pas un corpus de qualification métier.
