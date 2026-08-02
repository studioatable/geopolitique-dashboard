# Charte applicative et technique — Studio à Table

## Référence pour le tableau de bord géopolitique

*Document fondateur du projet Géopolitique — version 1.0, 15 mai 2026. Adapté de la charte éditoriale SAT v1.0 (mai 2026, post-article "Avenir du SEO et du GEO"). À mettre à jour après chaque cycle de développement qui fait émerger un nouveau pattern.*

---

## I. Principes fondamentaux du projet

### 1. Rigueur des données avant rapidité d'affichage

Aucune donnée affichée sans source vérifiable et traçable jusqu'à son producteur. Aucun chiffre sans son périmètre, sa date de mesure et sa marge d'incertitude. Pour les sujets sensibles (victimes, frontières contestées, territoires occupés), la donnée affichée doit toujours mentionner sa source et la date de la dernière mise à jour. Le temps passé à valider une source est un investissement structurel, jamais une perte de cycle.

### 2. Neutralité cartographique assumée mais documentée

Un dashboard géopolitique n'est ni un atlas officiel d'un État, ni une carte de revendication. Les frontières affichées suivent une convention explicite (par défaut Natural Earth — internationalement reconnue) et chaque territoire disputé est signalé. Une page "Méthodologie" expose les conventions retenues : Crimée, Sahara occidental, Cachemire, Taïwan, Kosovo, lignes de contrôle Israël-Palestine. La neutralité n'est pas l'absence de choix, c'est un choix documenté.

### 3. L'utilisateur au centre

Toute fonctionnalité doit redescendre à la question : *« Qu'est-ce que cela apporte concrètement à un dirigeant, un analyste, un journaliste, un étudiant en géopolitique ? »*. Si on ne peut pas répondre, la feature ne va pas en production. Le slogan opérationnel : **« remettre le sens stratégique au centre de la donnée »**. La donnée brute ne suffit pas, la lisibilité décisionnelle prime.

### 4. Transparence des biais sources

Chaque source intégrée au dashboard porte une étiquette de qualification : type, indépendance, méthodologie publique, fréquence de mise à jour. ACLED et UCDP n'ont pas la même définition d'un événement de violence ; SIPRI et IISS divergent sur certaines dépenses militaires. Ces différences sont rendues visibles à l'utilisateur via une infobulle ou une page source, jamais cachées par homogénéisation forcée.

### 5. Honnêteté sur les limites techniques

Une mise à jour horaire annoncée doit être une mise à jour horaire réelle. Si un flux RSS tombe, l'interface l'indique. Si une donnée date de 30 jours, on l'affiche. Si l'API ACLED a un délai de validation hebdomadaire, on le dit dans la fiche source. Une "donnée temps réel" sans cette honnêteté devient un mensonge graphique.

---

## II. Méthodologie de réflexion approfondie — comportement intérieur de Claude

*Cette section codifie les réflexes mentaux à activer spontanément en développement, sans attendre qu'un audit ou Yvan oblige à corriger. Le travail rigoureux se fait EN AMONT du code et des affichages.*

### 1. Auto-critique systématique de chaque donnée affichée

Avant qu'une donnée n'apparaisse à l'écran, je me pose **cinq questions obligatoires** :

- **D'où vient-elle ?** Source primaire (ACLED, SIPRI, ONU) ou source citante (agrégateur, média) ? Si citante, on remonte à la source primaire avant intégration.
- **Que mesure-t-elle exactement ?** Un "événement ACLED" n'est pas un "conflit armé UCDP". Un "fatalities" ACLED inclut les civils ; SIPRI mesure des dollars constants 2022, pas courants. Un % du PIB n'a aucun sens sans la base PIB retenue.
- **Quand a-t-elle été mesurée ?** Une donnée SIPRI 2024 publiée en avril 2025 reste pertinente en 2026 ; une donnée ACLED de la semaine est fraîche, celle d'il y a 6 mois est révisée. L'affichage doit mentionner la date de mesure, pas la date d'affichage.
- **Qui l'a mesurée ?** Quel intérêt politique ou commercial ? Une dépense militaire annoncée par un ministère de la Défense n'a pas la même fiabilité qu'une dépense reconstituée par SIPRI à partir de plusieurs sources croisées.
- **Quelle marge d'incertitude ?** Le nombre de morts en Ukraine varie d'un facteur 3 selon les sources. Préférer une fourchette traçable (« 31 000 à 90 000 selon les sources, voir détail ») à un chiffre unique faussement précis.

### 2. Distinction rigoureuse des grandeurs

Avant d'afficher côte à côte deux indicateurs, vérifier qu'ils s'appliquent à la **même base**.

Confusions courantes à désamorcer dans l'interface :

- Événements ACLED ≠ conflits armés UCDP ≠ actualités RSS (trois niveaux d'agrégation incompatibles)
- Dépenses militaires en USD courants ≠ USD constants ≠ % PIB ≠ par habitant
- Population totale ≠ population active ≠ population en âge militaire
- Victimes confirmées ≠ victimes estimées ≠ victimes revendiquées
- Réfugiés UNHCR ≠ déplacés internes IDMC ≠ migrants IOM

Pour chacune de ces paires, l'interface doit soit empêcher la comparaison invalide, soit la signaler explicitement.

### 3. Validation croisée avant publication d'une donnée

**Aucune donnée centrale du dashboard ne repose sur une seule source.** Pour les indicateurs critiques (conflits actifs, dépenses militaires, populations en zone de risque), viser au moins 2 sources convergentes ou présenter les divergences. Si ACLED et UCDP donnent des chiffres différents pour le même conflit, l'interface montre les deux avec leur méthodologie, sans arbitrer artificiellement.

### 4. Recherche active de sources francophones et européennes

Le projet est porté depuis la France. Sur tout sujet à dimension géographique (visibilité, opinion publique, médias), **chercher activement des sources européennes** avant de se rabattre sur des sources US, même si elles sont plus abondantes. AFP avant Reuters quand le sujet est francophone. France 24 et RFI pour l'Afrique francophone. Eurostat avant Banque mondiale pour l'UE. Une couverture américano-centrée du monde est un biais à corriger activement.

### 5. Anticipation de l'audit critique avant déploiement

À chaque fin de fonctionnalité, avant de pousser en production, **relire le résultat en mode « analyste géopolitique hostile imaginaire »** :

- Qu'est-ce qu'un expert régional trouverait à redire sur la donnée affichée ?
- Quelle frontière paraîtrait orientée ?
- Quelle catégorisation de conflit serait contestable ?
- Quelle absence de pays ou de région serait suspecte ?

Pour chaque point : corriger, documenter dans une fiche méthodologique accessible, ou assumer le choix dans l'interface. **Ne jamais attendre qu'un utilisateur critique pointe un problème déjà identifié intérieurement.**

### 6. Honnêteté épistémique sans concession

- **Quand une source est tombée, l'interface le dit.** Pas de cache silencieux qui affiche des données d'il y a 3 jours comme si elles étaient fraîches.
- **Quand une donnée est estimée, l'interface le dit.** Préférer « estimation SIPRI » à un chiffre nu.
- **Quand un agrégat masque une grande variance, l'interface le dit.** Une moyenne sans écart-type n'est pas une information utile.
- **Quand une projection est affichée, dire « projection » et non « prévision ».**

### 7. Biais cognitifs à surveiller en développement

Quatre biais récurrents en projet data-viz géopolitique :

- **Le biais cartographique de Mercator** — il aplatit la réalité (la Russie paraît démesurée, l'Afrique sous-représentée). Sur certaines visualisations thématiques, préférer une projection équivalente (Robinson, Equal Earth) pour ne pas biaiser le message.
- **Le biais de la couleur saturée** — afficher en rouge vif tous les pays "à risque" amplifie la perception. Utiliser une palette graduée et calibrée (les couleurs SAT le permettent), pas des couleurs alarmistes par défaut.
- **Le biais du chiffre rond** — "100 000 morts" sonne mieux que "94 837 victimes recensées" mais perd en exactitude. Garder la précision de la source.
- **Le biais d'autorité institutionnelle** — l'OTAN, l'ONU, la Banque mondiale ne sont pas neutres. Leur fiabilité méthodologique est élevée, mais elles ont des angles morts (ex : les dépenses militaires non déclarées de la Chine).

### 8. Pattern d'itération avec validation IA tierce

Mistral, GPT, Gemini sont des **miroirs critiques**, pas des oracles. Pour ce projet, ils servent à :

- Auditer la cohérence d'une visualisation avec sa donnée source
- Détecter une formulation ambiguë dans une infobulle
- Vérifier qu'une comparaison entre indicateurs reste méthodologiquement valide
- Cataloguer les cas limites cartographiques (territoires disputés)

Documenter ce qu'on accepte et ce qu'on rejette, avec les raisons. L'objectif n'est pas de plafonner les notes mais de **renforcer réellement la fiabilité du dashboard**.

### 9. Le test de l'expert hostile

Avant chaque mise en production d'une vue, l'imaginer lue par **un analyste géopolitique qui chercherait à la démolir** : un chercheur du SIPRI sur la page dépenses militaires, un correspondant d'Al Jazeera sur la page Moyen-Orient, un démographe de l'INED sur la page population. Quelles failles attaqueraient-ils ? Boucher ou assumer.

### 10. Le test du décideur pressé

Symétriquement, l'imaginer lu par **un dirigeant qui a 2 minutes avant un rendez-vous**. La carte est-elle lisible en miniature ? Le titre dit-il l'essentiel ? Le chiffre clé saute-t-il aux yeux ? Si la réponse est non, la visualisation échoue dans sa fonction de service, peu importe sa rigueur sous-jacente.

---

## III. Méthodologie de hiérarchisation des sources

*Cette méthodologie complète le registre `sources_geopolitiques.json` du projet. Chaque source intégrée porte une étiquette de fiabilité visible dans l'application.*

### Six critères de qualification

1. **Type de source** — institution internationale (ONU, OTAN), académique peer-reviewed, ONG établie, agence étatique, média d'agence, think tank, agrégateur algorithmique
2. **Indépendance** — la source produit-elle ses propres mesures ou cite-t-elle d'autres ? A-t-elle un agenda politique ou commercial sur le sujet ?
3. **Méthodologie publique** — peut-on lire, comprendre et critiquer la méthode ? Le codebook est-il à jour ?
4. **Données primaires ou secondaires** — la source mesure-t-elle elle-même ou agrège-t-elle ?
5. **Antériorité** — depuis combien d'années la source travaille rigoureusement le sujet ?
6. **Reproductibilité et fréquence** — la donnée est-elle révisable, comparable d'une période à l'autre ?

### Échelle de notation appliquée aux sources

| Étoiles | Niveau | Exemples du projet |
|---|---|---|
| ★★★★★ | Académique peer-reviewed ou institution multilatérale méthodologie publique | UCDP, V-Dem, World Bank, UN WPP, UNHCR |
| ★★★★ | ONG ou organisme indépendant, méthodologie publique | ACLED, SIPRI, IISS, Crisis Group, IDMC, Freedom House, Transparency International |
| ★★★ | Agences de presse et médias internationaux de référence | AFP, Reuters, BBC, Le Monde, France 24, Al Jazeera |
| ★★ | Agrégateurs algorithmiques et think tanks orientés | GDELT, ISW, CSIS, CFR Cyber Tracker, Foreign Policy |
| ★ | Sources étatiques sur des sujets qui les concernent | Ministères de la Défense, déclarations officielles, Global Firepower |

L'attribution n'est jamais mécanique. ACLED est très solide mais reste une initiative privée, donc 4★ et non 5★. La note finale reflète l'équilibre des 6 critères.

---

## IV. Validation croisée des données — protocole technique

Avant qu'une source soit ajoutée au dashboard, elle passe par un protocole de validation en 5 étapes :

1. **Vérification de l'accès** — URL active, format conforme à la documentation, authentification fonctionnelle (clé API stockée en `.env`, jamais en clair dans le code)
2. **Échantillonnage de qualité** — extraction d'un échantillon, comparaison avec au moins une autre source sur les mêmes événements ou agrégats
3. **Test de divergence** — quantification des écarts avec les sources convergentes, documentation des cas limites
4. **Calibrage des fréquences** — vérification que la fréquence affichée correspond à la fréquence réelle de mise à jour de la source
5. **Test de panne** — comportement du dashboard si la source tombe ou répond en erreur (fallback explicite, message utilisateur, pas de silence)

### Note de transparence — obligatoire dans l'application

Toute page de visualisation comporte un lien "Sources et méthodologie" qui ouvre :

> *Données issues du registre `sources_geopolitiques.json`. Chaque source porte sa propre méthodologie et ses limites. Studio à Table assure la sélection, la hiérarchisation et la mise en cohérence, mais ne se substitue pas aux producteurs primaires. Le tableau de bord est un outil d'aide à la lecture stratégique, pas une source de vérité scientifique en lui-même.*

---

## V. Identité de marque appliquée à l'application

### Palette de couleurs (variables CSS et tokens design)

| Usage application | Hex | Variable CSS |
|---|---|---|
| Fond principal sombre (hero, footer, panneaux) | `#053144` | `--sat-blue-deep` |
| Bleu fort (titres, boutons primaires, accents) | `#0678B7` | `--sat-blue-strong` |
| Cyan principal (interactif, hover) | `#62D0FF` | `--sat-blue-light` |
| Cyan accentué (focus, highlights) | `#40C6FF` | `--sat-blue-accent` |
| Texte principal | `#333333` | `--sat-text` |
| Texte contrasté | `rgba(0,0,0,0.77)` | `--sat-text-contrast` |
| Texte secondaire | `#54595F` | `--sat-text-muted` |
| Alerte / conflit actif | `#BC534F` | `--sat-red` |
| Fond très clair | `#FAFAFA` | `--sat-bg-soft` |
| Fond clair | `#F3F3F3` | `--sat-bg-light` |
| Bordure | `#E7E2E2` | `--sat-border` |
| Gris médian | `#454545` | `--sat-gray` |
| Blanc pur | `#FFFFFF` | `--sat-white` |
| Noir | `#000000` | `--sat-black` |

### Cartographie thématique — règles couleur

Pour les choroplèthes (cartes en aplats colorés), utiliser une palette graduée mono-teinte basée sur les bleus SAT pour les indicateurs neutres, et le rouge `--sat-red` réservé aux alertes critiques (conflits actifs intenses, événements ACLED de la dernière semaine). Ne jamais utiliser le rouge par défaut pour signifier "élevé" sur un indicateur neutre comme le PIB ou la population.

### Typographie

- **Lora** (serif) pour les titres de panneaux, les chiffres mis en valeur, les citations
- **DM Sans** (sans-serif) pour le corps de texte, les labels d'axes, les infobulles
- Importées via Google Fonts, fallback `system-ui` si CDN indisponible

### Logos

- Fond sombre → `logo-blanc-complet.png`
- Fond clair → `logo-150.png`
- Embarqués en base64 dans l'application (jamais via URL WordPress — hotlink protection)
- Position : header de l'app + footer + favicon dérivé

---

## VI. Stack technique cible et architecture

### Stack recommandée (sous réserve d'arbitrage avant Phase 2)

| Couche | Technologie envisagée | Pourquoi |
|---|---|---|
| Ingestion données | Python (`requests`, `pandas`, `geopandas`) | Standard pour traitement géopolitique, librairies riches |
| Stockage | SQLite local (MVP) puis PostgreSQL + PostGIS (production) | Gratuit, fiable, supporte géospatial natif |
| Orchestration | GitHub Actions (mises à jour horaires) ou cron | Hébergement gratuit, simple à versionner |
| Backend API | FastAPI (Python) | Léger, rapide, documentation auto |
| Frontend | React + MapLibre GL JS + D3.js | Cartographie performante, écosystème mature |
| Hébergement | GitHub Pages (statique) ou Vercel/Render (dynamique) | Coût zéro à faible pour MVP |
| Plugin WordPress | Intégration future via iframe ou shortcode | Cohérence avec écosystème studioatable.fr |

### Architecture en couches

1. **Couche ingestion** — un script par catégorie de sources (conflits, défense, news, etc.), pilotable indépendamment, avec retry et logging
2. **Couche stockage** — base normalisée, versioning des snapshots, conservation de l'historique pour comparaisons temporelles
3. **Couche API** — endpoints REST documentés, pagination, cache, rate limiting interne
4. **Couche visualisation** — composants React découplés, chaque composant interroge l'API, jamais directement les sources

### Sécurité — règles non négociables

- Clés API en `.env` jamais en clair dans le repo, jamais en clair dans le frontend
- Validation et sanitation de toutes les entrées utilisateur (filtres carte, recherche pays)
- HTTPS partout, certificats Let's Encrypt
- Rate limiting sur l'API publique pour éviter l'épuisement des quotas amont
- Audit des dépendances à chaque évolution (npm audit, pip-audit)
- Pas de stockage de données utilisateur dans le MVP, donc pas de RGPD lourd

---

## VII. Workflow de développement — étapes types

1. **Cadrage feature** — utilisateur cible, problème résolu, donnée nécessaire, fiabilité minimale exigée
2. **Recherche source(s)** — vérification de la présence dans `sources_geopolitiques.json`, ajout si manquante avec qualification 6 critères
3. **Prototype ingestion** — script Python isolé, test sur petit échantillon, vérification de la qualité
4. **Validation croisée** — comparaison avec au moins une autre source quand pertinent
5. **Intégration stockage** — schéma normalisé, indexation géographique et temporelle
6. **Endpoint API** — exposition avec documentation OpenAPI, test unitaire
7. **Composant visualisation** — respect strict palette et typographie SAT
8. **Test expert hostile + décideur pressé** — sur la vue finale
9. **Validation IA tierce** — soumission de la vue à Mistral ou Gemini pour audit
10. **Itération sur critiques** — tri en valides / déjà couvertes / non valides
11. **Documentation utilisateur** — page méthodologique mise à jour avec la nouvelle donnée
12. **Mise en production** — déploiement avec versioning sémantique
13. **Mise à jour mémoire** — consolidation dans `MEMORY.md` du projet

---

## VIII. Versioning et gestion des évolutions

### Versioning sémantique du projet

- **MAJOR** (x.0.0) — changement d'architecture, refonte UI, rupture de compatibilité données
- **MINOR** (1.x.0) — ajout d'une nouvelle source, nouvelle visualisation, nouveau pays/région supporté
- **PATCH** (1.0.x) — correction de bug, ajustement visuel mineur, mise à jour de dépendance

### Versioning du registre des sources

`sources_geopolitiques.json` porte un champ `$schema_version` et `last_updated`. Toute modification :

- ajout d'une source → minor
- changement d'URL ou de format d'une source existante → patch
- restructuration du schéma → major

### Versioning WordPress (si plugin associé)

Bien identifier la version dans l'en-tête PHP du plugin pour ne pas écraser l'existant lors d'un upgrade. Conserver les anciennes versions dans `/versions/` à des fins de rollback.

---

## IX. Sécurité et audit du code

À chaque évolution :

- **Audit statique** — linter (Python `ruff`, JS `eslint`), formatage (`black`, `prettier`)
- **Audit dépendances** — `pip-audit`, `npm audit`, mise à jour des CVE critiques sous 7 jours
- **Tests unitaires** — couvrir au moins les fonctions d'ingestion et de normalisation
- **Tests d'intégration** — bout en bout sur un échantillon, au moins une fois par release
- **Revue de code** — même en solo, relire ses propres commits à J+1 avant push prod
- **Logs structurés** — JSON, niveau ajustable, conservation 30 jours minimum

---

## X. Préférences personnelles Yvan — à respecter à chaque session

- **Pas de superlatif inutile** (interdiction absolue)
- **Argumentation claire et structurée** plutôt qu'effet rhétorique
- **Tableaux avec parcimonie**, jamais comme effet de style
- **Méthode étape par étape** pour les tâches techniques avec explication du pourquoi
- **Itératif et directif** : Yvan valide section par section, fonctionnalité par fonctionnalité
- **Questions de clarification** quand un point est ambigu, plutôt qu'hypothèses silencieuses
- **Solidité stratégique de l'idée** avant tout : utilisateur cible, problème, solution, différenciation, canal d'acquisition, capacité à payer
- **Versioning explicite** pour tout livrable plugin WordPress (jamais d'écrasement à l'aveugle)

---

## XI. Identifiants techniques de référence

| Élément | Valeur |
|---|---|
| Site WordPress principal | `studioatable.fr` (sans www, le proxy bloque www.) |
| Dossier projet local | `C:\Users\yvang\Dropbox\Travail\01_travaux\www.studioatable.fr\geopolitique` |
| Registre des sources | `sources_geopolitiques.json` (racine du projet) |
| Repository code (à créer) | GitHub `studioatable/geopolitique-dashboard` (à confirmer) |
| Hébergement cible MVP | GitHub Pages (statique) ou Vercel (dynamique) |
| Endpoint Rank Math (article promo) | `POST /wp-json/rankmath/v1/updateMeta` (form-urlencoded) |
| Logos disponibles | `logo-blanc-complet.png` (fond sombre), `logo-150.png` (fond clair) |

---

## XII. Tableau des contrôles avant déploiement

**Auto-audit méthodologique (Claude) — préalable à toute mise en production**

- [ ] Pour chaque source utilisée : fiche présente dans `sources_geopolitiques.json` avec qualification 6 critères et étoile attribuée
- [ ] Pour chaque donnée affichée : périmètre, date de mesure, marge d'incertitude visibles ou accessibles via infobulle
- [ ] Aucune comparaison d'indicateurs avec des bases différentes sans précision méthodologique
- [ ] Au moins 2 sources convergentes pour les indicateurs critiques (conflits, victimes, dépenses)
- [ ] Sources francophones cherchées activement et intégrées quand pertinent
- [ ] Test de l'expert hostile passé : failles potentielles identifiées et soit corrigées soit assumées dans la doc
- [ ] Test du décideur pressé passé : essentiel compréhensible en moins de 2 minutes
- [ ] Aucune donnée affichée sans source vérifiable (pas de chiffre orphelin)
- [ ] Limites des projections explicitement énoncées dans l'interface
- [ ] Frontières contestées signalées avec convention retenue documentée
- [ ] Palette SAT respectée, rouge réservé aux alertes critiques
- [ ] Comportement testé en cas de panne d'une source amont (fallback explicite)
- [ ] Clés API stockées en `.env`, jamais dans le code
- [ ] Audit dépendances passé sans CVE critique
- [ ] Versioning sémantique mis à jour, changelog renseigné
- [ ] Mémoire projet (`MEMORY.md`) consolidée avec les apprentissages

---

## XIII. Note de transparence applicative — footer obligatoire

Le tableau de bord comporte en footer une note explicite :

> *Tableau de bord développé par Studio à Table avec l'appui de Claude (Anthropic) pour l'architecture logicielle, l'ingestion des données et la construction des visualisations. La sélection des sources, l'arbitrage méthodologique, la qualification des données et la validation finale sont assurés par Yvan Gapin. Les données affichées proviennent des producteurs primaires listés dans la page Sources ; Studio à Table assure la mise en cohérence mais ne se substitue pas à eux.*

---

*Document de référence — version 1.0, 15 mai 2026. Adapté de la charte éditoriale SAT v1.0. À mettre à jour après chaque phase de développement qui fait émerger un nouveau pattern ou cas limite.*
