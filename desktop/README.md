# VarGéo.AI Desktop V3 — Windows x64

Version de recette, non qualifiée indépendamment. Application Electron autonome : le catalogue M1–M53, le moteur TypeScript et les visualisations avancées sont compilés depuis les mêmes sources que le web. Calculs dans un worker isolé avec limite de ressources et arrêt sur dépassement de durée. M50 utilise uniquement des calculs locaux déjà enregistrés ; export HTML/PDF et JSON. Tous les calculs restent brouillons.

## Installation
Télécharger l'artefact du workflow Windows (ZIP), décompresser, puis exécuter VarGeo-AI-Setup-3.0.0-x64.exe. Variante portable incluse. Windows x64 ; aucun Node.js, PostgreSQL, serveur local ni navigateur externe nécessaire pour les calculs. Installateur non signé en l'absence de certificat de signature : vérifier provenance GitHub et SHA-256, ne pas contourner les règles de sécurité de l'entreprise. La recette automatisée Windows installe silencieusement le paquet et exécute un essai dans un profil temporaire.

## Données locales
SQLite sous le profil utilisateur Windows (dossier accessible par menu). Dossiers, analyses, références, versions et SHA-256 de contrôle d'intégrité. Pas de chiffrement applicatif des dossiers ni de gestion multi-utilisateur locale ; utiliser compte Windows individuel, BitLocker, sauvegarde et ACL. Export de sauvegarde SQLite cohérent. Les versions antérieures du site et la base PostgreSQL ne sont pas modifiées. Pas de synchronisation automatique, import de sauvegarde dans l'interface, import natif appareil, GED complète ou agents documentaires offline. Pour la gestion collaborative et les dossiers web, ouvrir l'espace connecté.

## Passerelle IA
Ouvrir le portail intégré et se connecter avec le compte VarGéo.AI, puis actualiser l'état de la passerelle. Fenêtre web distincte, sandbox, aucune API native locale. La requête est envoyée à l'API /api/ai sur les seuls domaines HTTPS vargeo.ai/www.vargeo.ai, via le cookie HttpOnly détenu par le processus principal. Le texte exact doit être relu, anonymisé et confirmé à chaque envoi. La clé du fournisseur est sur le serveur et jamais dans le paquet. Les quotas, agents, accès et audits existants restent côté serveur. Les extraits des calculs locaux sont envoyés uniquement si l'utilisateur les a sélectionnés et approuvés. Aucune conversation/mémoire ChatGPT n'est automatiquement accessible.

Configuration existante compatible OpenAI (AI_GATEWAY_BASE_URL / AI_GATEWAY_API_KEY / AI_MODEL). Nouveau mode serveur facultatif AI_PROVIDER=openai-responses, OPENAI_API_KEY, AI_MODEL=gpt-6.2-sol (ou gpt-6.2-astra selon les droits et coûts). Ce mode appelle l'API Responses officielle, store:false, sans outil d'exécution ni action autonome. La facturation et les règles de traitement des données sont celles du compte API. La clé n'est pas fournie ; ne pas la coller dans le chat ni Git. Aucun appel réel à OpenAI n'est effectué en CI. En production, la nouvelle option Responses nécessite le déploiement serveur et la configuration autorisée par l'administrateur.

## Développement et tests
- cd desktop ; npm install ; npm test ; npm start
- npm run dist:win (Windows)
- CI : 53 modules en stockage SQLite, note M50, sauvegarde, passerelle simulée, build installateur et portable, lancement du binaire packagé puis installé ; contrôles additionnels dans CI web.

## Limites de qualification
Moteurs identiques à la branche V3 de développement, non qualifiés métier indépendamment. L'application n'est pas un équivalent normativement qualifié de GEO5. Le test Windows est automatisé, pas une recette utilisateur complète. Pas de signature Authenticode, publication automatique ou mise à jour automatique. Les données locales ne sont jamais utilisées par les agents sans transmission explicite.
