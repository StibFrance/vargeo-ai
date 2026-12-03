# Programme VarGéo.AI V3 — dépasser GEO5 par capacités démontrées

État documentaire : 3 décembre 2026. Références publiques : https://www.finesoftware.fr/logiciels-geotechniques/solutions/ ; https://www.finesoftware.eu/geotechnical-software/programs/ ; https://www.finesoftware.eu/help/geo5/en/program-fem-01/. Inventaire fonctionnel indépendant ; aucune copie de code, aucune utilisation d'un logiciel tiers non licencié, aucune déclaration d'équivalence ou de supériorité à ce stade. Le nombre de modules ne mesure pas leur maturité.

## Cartographie des fonctions publiées

| Domaine GEO5 | VarGéo.AI existant | Priorité d'écart |
|---|---|---|
| Stabilité des pentes, écoulement et roches | M13/M15/M21/M31/M36/M53 | P0 recherche critique non circulaire, génération multicouche des tranches, couplage pression interstitielle, renforcement, coins rocheux |
| Écrans — conception et vérification, pieux stabilisateurs | M10/M23/M26/M27/M51/M52 | P0 géométrie libre, butée limite, étapes d'appuis et tirants, p-y, fiche libre, interaction réellement couplée |
| Murs poids, gabions, cantilever, maçonnés, préfabriqués, blocs, renforcés, cloués | M4/M18/M22/M26 | P0 vérifications internes, externes, structurelles, stabilité composée, catalogues génériques traçables |
| Semelles, semelles CPT | M3/M17/M20/M29/M35 | P0 facteurs normatifs et résistances par méthode/version, calculs CPT calibrés, charges inclinées et moments, tassements différentiels |
| Pieux, pieux CPT, micropieux, groupes | M11/M24/M25/M29/M45/M46 | P0 t-z/q-z/p-y, tassements, interaction latérale, résistance de groupe, dimensionnement structurel et contrôles RSO |
| Poutres, dalles, culées | M6/M23/M28/M48 | P1 plaque 2D, géométrie, contacts, charges roulantes, ferraillage et vérifications structurelles |
| Tassements | M12/M19/M35/M43/M44 | P0 consolidation hydromécanique couplée, chargements temporels, loi non linéaire, fluage |
| Tunnels, puits, perte de terrain, MEF tunnel | M19/M37/M51/M52 | P0 excavation avec soutènement activé, convergence-confinement, géométrie tunnel/puits, interactions et tassements |
| MEF, consolidation, écoulement, sismique | M30/M31/M41/M42/M43/M51/M52 | P0 non-associé, Mohr-Coulomb exact, interfaces, maillage libre, consolidation couplée, dynamique, sismique et nappe libre |
| Stratigraphie, logs, coupes et terrassements | M1/M2/M29/M32/M38/M39/M44/M49 | P1 surfaces discontinues, géométrie libre, 3D volumique, édition et import de sondages, export structuré |
| Nuage de points et éditeur de dessins | Modèles et graphiques partiels | P1 nuages XYZ/LAS/LAZ, TIN et coupes, CAO/DXF, export géoréférencé |
| Collecte terrain et données labo | Terrain centralisé, M14/M44/M49 | P1 offline mobile, import natif instrument, contrôle métrologique et chaîne de provenance |
| BIM, imports/exports, documentation, catalogues | M50, export DOCX, affaires | P1 IFC/AGS/DIGGS/DXF, rapports graphiques, catalogues fabricants sous licence, unités et langues |
| Différenciation VarGéo.AI | M5/M7/M9/M33/M34/M40/M46/M50, agents | P1 expertise RGA contradictoire, instrumentation, RSO, pollution, chaîne preuves-calculs-suivi, contrôle IA avec citations et approbation humaine |

## Portes de qualité

1. Chaque écart P0 doit être clos par moteur opérationnel et domaine déclaré, non seulement une interface ou un nombre de modules.
2. Cas analytiques établis séparément ; cas limites, entrée invalide, déterminisme, bilans et tests de convergence.
3. Dossiers anonymisés avec résultats de référence obtenus avant comparaison ; validation par spécialiste non auteur, licences externes et référentiels acquis légitimement.
4. Recette HTTP/SQL, audit, rôles, versions, export et interface ; comparaison reproductible des erreurs, temps de calcul et temps utilisateur sur mêmes modèles.
5. Qualification individuelle signée, revue de sécurité, recette préproduction. Un prototype ne compte pas comme équivalent à un produit qualifié.

M51 et M52 constituent une première réduction réelle des écarts P0, sans combler l'ensemble. Le verdict « supérieur à GEO5 » reste non démontré tant que les portes ne sont pas franchies sur une matrice de scénarios comparable.

M53 réduit l'écart de formulation des équilibres limites sur surfaces imposées (Spencer/Morgenstern-Price). La recherche automatique non circulaire et le couplage avec l'hydraulique restent ouverts.

### Critères mesurables pour les prochaines portes

- Exactitude : écarts relatifs et absolus par grandeur (déplacement, contrainte, débit, facteur de sécurité), tolérance définie par le contrôleur avant comparaison ; aucun pourcentage global masquant une erreur locale.
- Robustesse : convergence en raffinement de maillage/incréments, refus des entrées hors domaine, bilan de forces/flux ; suivi de chaque anomalie bloquante.
- Interopérabilité : import/export aller-retour sur jeux de données documentés, contrôle des unités, références spatiales et provenance.
- Productivité : chronométrer le même dossier anonymisé du terrain au rapport relu, avec mêmes hypothèses, contrôle des corrections manuelles et temps de formation. Ne publier un avantage chiffré qu'après mesure reproductible.
