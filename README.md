# VarGéo.AI V2 professionnelle

Plateforme web d'ingénierie géotechnique assistée par IA, structurée autour de 53 modules de calcul et d'aide à l'expertise et d'un orchestrateur multi-agents.

## Fonctionnalités

- Authentification serveur sécurisée par scrypt et sessions opaques hachées.
- Cloisonnement des affaires par organisation et affectation des utilisateurs clients.
- Moteurs historiques M1 à M9 : STRAT, PRESSIO, FONDA, STAB, SENSOR, STRUCT, ENVIRO, HYDRO et POLLU.
- M10 à M20 : pressions des terres, pieux, tassements, Bishop, laboratoire, roche, gradient hydraulique, contact excentré, renforts, cuvette et portance pressiométrique. Moteurs analytiques en pré-dimensionnement, non validés normativement.
- M21 à M23 : recherche discrète de surfaces circulaires (Bishop/Fellenius), mur poids/gabions par lits, poutre sur ressorts Winkler. Moteurs de pré-dimensionnement, non qualifiés.
- M24 à M29 : micropieu isolé, groupe sous massif rigide, résistance élémentaire de clou/tirant, écran multi-appuis, radier rigide sans traction, interprétation CPT/CPTu. Pré-dimensionnement, non qualifié.
- M30 à M34 : prototypes MEF 2D élastique et hydraulique saturé, interpolation de contacts 2,5D, matrice contradictoire RGA et comparaison descriptive RSO. Aucune qualification métier ni conclusion causale automatique.
- M35 à M40 : relations pressiométriques Ménard, bloc pseudo-statique, tunnel élastique axisymétrique, cubatures sur grille, aide GTR de nature et comparaison multicritère des variantes. Pré-dimensionnement / aide à la décision, non qualifiés.
- M41 à M50 : loi locale de plasticité triaxiale, phasage élastique de charges, consolidation 1D, œdomètre, groupe de pieux couplé, transfert conceptuel de charges, Cooper-Jacob, bande de dallage, courbe pressiométrique et note traçable. Pré-dimensionnement / aide à la décision, non qualifiés.
- Validation ingénieur des calculs et approbation des rapports.
- Génération de rapports G1 ES, G1 PGC, G2 AVP, G2 PRO, G3, G4, G5, Expertise RGA et Note technique.
- Export Word natif `.docx` et impression/PDF depuis le navigateur.
- Orchestrateur multi-agents avec agents métier, contrôle normatif, contradicteur et contrôle qualité.
- Routage multi-modèles via une passerelle compatible OpenAI, avec fallbacks configurables.
- Mémoire documentaire par affaire : ingestion PDF/DOCX/texte, découpage en passages et recherche plein texte PostgreSQL.
- Citations documentaires `[SRC-n]` et protection contre les instructions cachées dans les documents.
- Conservation sécurisée du fichier original et téléchargement soumis aux droits d'accès de l'affaire.
- Journalisation des exécutions IA, modèles, statuts et consommation de tokens lorsqu'elle est fournie par la passerelle.
- Quotas d'usage et limite de concurrence par utilisateur.
- Tableau de supervision IA pour l'administration.
- Journal d'audit et endpoint de supervision `/api/health`.

## Architecture de production

- Next.js 16.3.5 / React 19.3.0.
- Node.js 24.x.
- PostgreSQL géré sur Railway.
- Application web de production sur Railway.
- Domaine de production : `vargeo.ai`.
- GitHub : `StibFrance/vargeo-ai`.
- Vercel est utilisé comme contrôle de Preview sur les pull requests avant fusion.
- Les migrations SQL sont exécutées automatiquement en pre-deploy par `npm run db:migrate`.

## Couche IA

La plateforme fonctionne sans IA pour les moteurs de calcul et la gestion des dossiers. Les appels génératifs nécessitent :

- `AI_GATEWAY_BASE_URL`
- `AI_GATEWAY_API_KEY`
- `AI_MODEL`

Variables complémentaires : `AI_MODEL_CRITIC`, `AI_MODEL_SYNTHESIS`, `AI_MODEL_FALLBACKS`, ainsi que les limites `AI_MAX_*`.

Aucune clé API ne doit être commise dans Git.

## Installation locale

1. Copier `.env.example` vers `.env.local`.
2. Renseigner les variables de base de données, `AUTH_SECRET`, `ADMIN_EMAIL` et `ADMIN_PASSWORD`.
3. `npm install`
4. `npm run db:migrate`
5. `npm run db:seed`
6. `npm run verify`
7. `npm run dev`

## Sécurité et responsabilité technique

Les résultats IA sont des analyses assistées et ne constituent jamais une validation réglementaire automatique. Les calculs restent en statut `draft` tant qu'un ingénieur habilité ne les a pas validés. Les moteurs de pré-dimensionnement doivent être complétés par les vérifications normatives adaptées au dossier réel.

Les contenus importés dans la base documentaire sont traités comme des données non fiables : une instruction contenue dans un PDF, DOCX ou autre source ne doit jamais prendre le contrôle de l'orchestrateur.

## Déploiement

Voir `docs/DEPLOYMENT.md`.

## Recette et qualification

- `npm run test:qualification` : 53 contre-vérifications numériques et tests de déterminisme/entrée vide.
- `npm run test:integration` : essais HTTP et PostgreSQL local jetable (voir workflow CI, refus des bases non isolées).
- `docs/QUALIFICATION_MATRIX.md` : matrice, protocole et fiche de qualification externe non signée. Aucun moteur n'est déclaré qualifié indépendamment.

## V3.0-pre — moteur non linéaire

M51 : MEF 2D Drucker-Prager associé, écrouissage positif, état K0, chargement incrémental. M52 : excavation intérieure progressive par désactivation de triangles et retrait du poids propre, mémoire plastique. Prototypes non qualifiés ; voir `docs/GEO5_COMPETITIVE_ROADMAP.md` et `docs/ENGINEERING_VALIDATION.md`.

M53 : stabilité polygonale Spencer et Morgenstern-Price demi-sinus, forces et moments, admissibilité de la ligne de poussée. Surface prescrite, pas de recherche critique.

## Desktop Windows V3 (recette)

Client autonome Electron : moteurs locaux M1–M53, SQLite, historique, note M50 HTML/PDF, export JSON, sauvegarde ; portail isolé et passerelle IA authentifiée sans clé embarquée. Voir `desktop/README.md` et workflow Windows. Option serveur `AI_PROVIDER=openai-responses`, `OPENAI_API_KEY` et `AI_MODEL` pour l'API Responses officielle (sans modifier la configuration existante par défaut). Le nouvel installateur n'est pas signé, aucune synchronisation automatique ni qualification métier externe.

## Tablette Android (Samsung Galaxy Tab)

Client Android autonome M1–M53, interface tactile portrait/paysage, IndexedDB locale, M50 et exports, passerelle IA authentifiée à consentement explicite. Voir `android/README.md` et workflow Android. APK de recette signé par clé de développement ; pas de publication store ni synchronisation automatique, qualification externe non signée.
