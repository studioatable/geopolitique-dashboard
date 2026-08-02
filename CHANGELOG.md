# Changelog

Toutes les évolutions notables du projet sont consignées ici. Versioning [SemVer](https://semver.org/lang/fr/).

Catégories d'entrées : `Ajouté` (Added), `Modifié` (Changed), `Déprécié` (Deprecated), `Retiré` (Removed), `Corrigé` (Fixed), `Sécurité` (Security).

---

## [Non publié] — Ingestion ACLED + visualisation des conflits (étape 7)

*Requalifié le 2026-08-02. Ce bloc était daté et numéroté `0.7.0` alors qu'aucun commit, aucun tag et aucune donnée ne portent cette version. Le code décrit ci-dessous existe bien dans le dépôt (arrivé avec le commit `7bc3669`, v0.6.3), mais l'ingestion n'a jamais tourné : le tier Open d'ACLED ne donne pas accès à l'API. `site/data/conflict/` est vide et l'indicateur « Conflits actifs » est grisé dans l'interface. Le numéro `0.7.0` reste disponible pour la release réelle de l'étape 7. Contenu conservé intégralement, il décrit fidèlement le code écrit.*

Étape pivot du projet : remise des conflits au centre du dashboard.

### Ajouté

- **`ingestion/acled.py`** — module d'ingestion ACLED avec authentification de session Drupal (login email/password via `.env`, plus de clé API statique). Téléchargement paginé des 90 derniers jours, normalisation en GeoJSON minifié et calcul d'agrégats pré-calculés par pays × fenêtre temporelle × catégorie. Cache de fraîcheur 24h (option `--force` pour ignorer).
- **`python-dotenv>=1.0,<2.0`** ajouté à `requirements.txt`.
- Sorties ACLED : `data/conflict/acled_events.geojson` (~10 Mo) et `data/conflict/acled_aggregates.json` (~100 Ko).
- **Nouvel indicateur "Conflits actifs"** dans le sélecteur principal de la carte. Quand sélectionné, un panneau de contrôles supplémentaires s'affiche au-dessus de la carte avec :
  - Sélecteur **fenêtre temporelle** : 7 j / 30 j / 90 j (30 j par défaut, calcul instantané côté front depuis les agrégats)
  - Sélecteur **visualisation** : Choroplèthe / Cercles / Les deux
  - **6 cases à cocher catégories** : Combats, Explosions, Violence civils, Manifestations, Émeutes, Évolutions stratégiques. 3 premières (violence stricte) activées par défaut, 3 dernières désactivées.
- **Cercles ACLED géolocalisés** avec clustering MapLibre (rayon proportionnel au nombre d'événements ou de victimes, couleur selon catégorie).
- **Choroplèthe conflits** avec palette graduée rouge-orangée (intensité événements).
- **Tooltip enrichi en mode ACLED** : nombre d'événements + victimes sur la fenêtre + top 3 catégories avec pastilles colorées.
- **`scripts/dev_serve.bat`** : appelle désormais `ingestion/acled.py` avant de démarrer le serveur HTTP (cache 24h respecté). Si ACLED échoue, le serveur démarre quand même avec les anciennes données.
- **Fallback gracieux** si ACLED non ingéré : le bouton "Conflits actifs" est grisé dans l'UI avec une note explicative au survol.

### Modifié

- **`site/index.html`** : nouveau bouton "Conflits actifs" dans le sélecteur (avant Dépenses militaires), nouveau panneau `.acled-controls`.
- **`site/style.css`** : styles pour le panneau ACLED (segments boutons, cases à cocher avec pastilles colorées, badge type d'événement dans tooltip), état `.indicator-btn.disabled`.
- **`site/app.js`** : ajout des constantes ACLED, état global `acledState`, fonctions `refreshAcledChoropleth()`, `setupAcledLayers()`, `filterEventsByActiveTypes()`, `refreshAcledCircles()`, `buildAcledTooltipBody()`, `initAcledControls()`. Bootstrap étendu pour charger ACLED de manière optionnelle (loadJsonOptional).

### Notes méthodologiques

- ACLED n'utilise plus de clé API statique depuis sa migration vers Drupal. Authentification = session cookie après POST `/user/login`. `.env` doit contenir `ACLED_EMAIL` et `ACLED_PASSWORD`.
- Quota gratuit ACLED : 500 000 lignes/mois. Avec la fenêtre 90 jours, ~100k événements par téléchargement, et cache 24h, on est largement en dessous.
- Les 3 catégories "non violentes" (Protests, Riots, Strategic developments) sont désactivées par défaut conformément à l'objectif "mesurer les conflits", mais reactivables en un clic.

---

## [0.6.5] — 2026-08-02 — Correction du prompt de l'agent (v1.1)

### Corrigé

- `docs/agent_geopolitique.md` — la version 1.0 du prompt affirmait à l'agent qu'il ne pouvait pas exécuter de code. **C'est faux.** La console impose un environnement à chaque session : un conteneur Linux avec Python, git et les runtimes courants, dans lequel le dépôt est monté. La section 3 est réécrite en règles de vérification plutôt qu'en interdiction : nommer la commande et les données de tout test, distinguer un échantillon synthétique d'une ingestion réelle, ne jamais committer une sortie d'ingestion produite en bac à sable sans accord explicite.

### Modifié

- `docs/agent_geopolitique.md` — tableau de configuration complété : environnement `geopolitique-sandbox` (type cloud, réseau non restreint au démarrage, paquets pip du `requirements.txt`), dépôt monté en ressource, jeton GitHub fin limité à ce seul dépôt (`Contents` et `Pull requests` en écriture, rien d'autre), serveur MCP GitHub rendu facultatif car redondant avec le montage.
- `docs/agent_geopolitique.md` — ajout du rappel que la barrière réelle n'est pas le prompt mais la portée du jeton et une règle de branche sur `main` sans liste de contournement.

### Notes

- Le prompt passe en version 1.1. La 1.0 reste consignée dans son historique, elle n'est pas effacée.
- Erreur d'origine : j'avais supposé les limites de l'agent au lieu de les vérifier dans la documentation de la plateforme. Le champ « Environnement requis » de la console a levé le doute.

---

## [0.6.4] — 2026-08-02 — Documents de cadrage versionnés et agent distant

### Ajouté

- `docs/ETAT_PROJET.md` — point d'entrée unique du projet. État constaté et vérifié au 2 août 2026, hiérarchie de vérité entre documents, incohérences documentaires connues, prochaines actions ordonnées. Seul fichier à relire au début de chaque session.
- `docs/charte_application.md` — copie versionnée de la charte applicative en 13 sections, jusqu'ici conservée hors dépôt.
- `docs/decisions_phase_2.md` — copie versionnée du document d'arbitrages Phase 2, jusqu'ici conservé hors dépôt.
- `docs/agent_geopolitique.md` — prompt système de référence de l'agent « Géopolitique » (platform.claude.com), sa configuration et son historique de versions.

### Modifié

- `CHANGELOG.md` — blocs remis en ordre décroissant (le fichier alternait 0.6.3, 0.2.0, 0.1.0, puis 0.7.0 à 0.3.0).
- `CHANGELOG.md` — le bloc `[0.7.0]` devient `[Non publié]`. Aucun commit ni tag ne portait cette version, aucune donnée ACLED n'existe. Contenu conservé.
- `CHANGELOG.md` — section « Prochaines versions prévues » alignée sur la roadmap révisée du 15/05/2026 et sur l'état constaté (étape 8 faite).
- `docs/decisions_phase_2.md` — statuts de la roadmap corrigés (étapes 7 à 10), décisions 10 à 12 ajoutées (publication des documents de cadrage, agent distant, priorité au cron), passage en version 1.1.
- `README.md` — version courante, statut de mise en ligne, renvoi vers `docs/ETAT_PROJET.md`, localisation des documents de cadrage.
- Hors dépôt : les exemplaires du dossier parent (`charte_application_geopolitique.md`, `decisions_phase_2.md`) portent désormais un avertissement de gel renvoyant vers `docs/`.

### Vérifié le 2026-08-02

- `https://geopolitique.studioatable.fr/` répond HTTP 200 et sert un `index.html` identique octet à octet à `site/index.html`. `about.html` répond 200. En-têtes `.htaccess` actifs (`noindex, nofollow`, `nosniff`, HSTS). **L'étape 8 est donc faite**, contrairement à ce qu'indiquait la roadmap.
- Données servies figées au `2026-06-28T10:08Z`, soit 35 jours. Aucun cron n'est actif. Le flux France 24 présenté comme temps réel sert des dépêches vieilles de cinq semaines, ce qui contredit le principe 5 de la charte.
- `data/registry/sources.json` est identique au registre maître `sources_geopolitiques.json` (empreinte MD5 identique, 54 117 octets). Aucune synchronisation nécessaire.

### Notes

- Le dépôt étant public, la charte, les arbitrages Phase 2 et la qualification des 41 sources deviennent publiquement lisibles. Décision prise le 02/08/2026, cohérente avec la décision 8 (dépôt public pour transparence méthodologique) sans y avoir été explicitement prévue.
- `docs/email_acled_access_request.md` et `docs/email_ucdp_token_request.md`, annoncés dans le bloc 0.6.3, restent absents du dépôt. Les courriels ont été envoyés le 28/06, leurs brouillons n'ont pas été versionnés.
- Aucun code applicatif modifié. Aucune donnée touchée.

---

## [0.6.3] — 2026-06-28 — Restructuration pour déploiement (étape 8 prep)

### Modifié

- **Restructuration des chemins** pour permettre de servir `site/` directement comme racine du sous-domaine `geopolitique.studioatable.fr` :
  - `ingestion/france24.py` : sortie JSON dans `site/data/rss/` (au lieu de `data/rss/`)
  - `ingestion/sipri_milex.py` : sortie JSON dans `site/data/defense/`
  - `ingestion/acled.py` : sortie GeoJSON et agrégats dans `site/data/conflict/`
  - `scripts/inspect_sipri.py` : lecture depuis `site/data/defense/`
  - `site/app.js` : tous les `fetch` utilisent `data/...` (relatif à index.html) au lieu de `../data/...`
- Migration des fichiers data existants vers la nouvelle structure (`site/data/rss/france24.json`, `site/data/defense/sipri_milex.json`).
- `data/raw/`, `data/registry/`, `data/audit/` restent à la racine du repo (privés, non servis sur le web).

### Ajouté

- `site/.htaccess` pour o2switch — MIME type `application/geo+json`, gzip sur les types text/json/geo+json, cache navigateur calibré (statique 1 jour, données 0 sec pour respecter le cron), en-têtes de sécurité (`X-Content-Type-Options`, `Referrer-Policy`, HSTS), `X-Robots-Tag: noindex` pour MVP, blocage des fichiers cachés et de `/raw/`.
- `docs/email_acled_access_request.md` — draft FR + EN de la demande d'upgrade Research à ACLED (envoyé le 28/06/2026).
- `docs/email_ucdp_token_request.md` — draft FR + EN de la demande de token API UCDP (envoyé le 28/06/2026, délai annoncé 3-5 jours ouvrés).

### Notes

- ACLED tier Open ne donne pas accès à l'API (confirmé par FAQ ACLED). Demande d'upgrade Research en cours.
- UCDP API est aussi token-protégée depuis 2025-2026. Demande de token en cours.
- En attendant les accès, l'indicateur "Conflits actifs" du dashboard reste grisé. Le bouton est désactivé proprement côté UI.
- Phase de déploiement étape 8 : sous-domaine `geopolitique.studioatable.fr` créé sur o2switch (DocumentRoot `/home2/sid3/public_html/geopolitique.studioatable.fr`), clé SSH RSA 4096 `geopolitique` générée et autorisée.

---

## [0.6.2] — 2026-05-15 — Lisibilité des labels au zoom + fix unité % PIB

### Corrigé

- **Unité `% du PIB`** : SIPRI stocke "Share of GDP" comme ratio décimal (0,0194). Le JSON normalisé renvoyait donc `0,02 %` pour la France au lieu de `1,94 %`. Correction en amont (ingestion) via un nouveau paramètre `value_multiplier` dans `SHEET_TARGETS` du script `ingestion/sipri_milex.py`. Le JSON et l'affichage portent désormais des pourcentages humains.

### Ajouté

- **Lisibilité des étiquettes au zoom** : taille de police adaptative (9 px à zoom 1, 14 px à zoom 5+) ET filtrage par importance Natural Earth (`labelrank`). Au zoom mondial, seuls les ~20 pays majeurs portent une étiquette ; au zoom continental, ~50 ; au zoom régional, tous. Évite le chevauchement à l'ouverture du dashboard.
- Propriété `labelrank` désormais conservée dans `site/data/world.geojson` (cf. mise à jour `ingestion/naturalearth.py`).
- Fonction utilitaire `pick_numeric()` dans `ingestion/naturalearth.py` pour récupérer les valeurs numériques Natural Earth en gérant correctement la valeur `0`.

---

## [0.6.1] — 2026-05-15 — Correctifs UX (EUR, RSS pays, labels, About)

### Ajouté

- **Conversion EUR** affichée à côté de USD dans le tooltip SIPRI USD constants (taux moyen 2024 BCE = 0,924 EUR/USD). Note méthodologique dans `about.html`.
- **Étiquettes des pays** affichées directement sur la carte via markers HTML positionnés au centroïde de chaque polygone Natural Earth. Markers grisés en italique rouge pour les territoires disputés.
- **Filtre RSS par pays** : un clic sur un pays filtre les dépêches France 24 dont le titre ou résumé contient le nom du pays (FR ou EN) ou un alias enrichi (Moscou, Poutine, Téhéran, etc., pour ~20 pays clés). Lien "tout afficher" pour annuler le filtre. Clic dans l'océan = retour aux 25 dernières dépêches globales.
- **Page `about.html`** dédiée méthodologie, sources, convention cartographique, conversion EUR, note de transparence et licence. Lien depuis le footer minimisé.
- **Menu de navigation** dans le header : `Carte · Conflits (à venir v0.7.0) · À propos`.
- **Traductions FR** des continents Natural Earth (Africa → Afrique, etc.) et des sous-régions (Western Europe → Europe de l'Ouest, etc.). Tooltip affiche désormais "France · Europe · Europe de l'Ouest" plutôt que "France · Europe · Western Europe".
- Table d'alias `COUNTRY_NAME_FR` côté JS pour traduire ~80 noms de pays principaux quand Natural Earth ne fournit pas `name_fr`.

### Modifié

- **Footer minimisé** : copyright + version + lien "À propos & méthodologie" + lien `studioatable.fr`. Tout le contenu méthodologique migré vers `about.html`. La carte gagne ~120 pixels verticaux.
- `.env.example` : `ACLED_API_KEY` retiré (ACLED a migré vers authentification de session Drupal), remplacé par `ACLED_EMAIL` + `ACLED_PASSWORD`.

### Notes

- Performance markers HTML pour les 177 pays Natural Earth 110m : impact négligeable. Si bascule future vers 1:10m (~5000 features), prévoir une couche `symbol` MapLibre avec glyphs CDN.
- Le clic sur l'océan ferme le tooltip ET le filtre RSS — cohérent avec une logique "désélection".

---

## [0.6.0] — 2026-05-15 — Première page carte mondiale + RSS (étape 6)

### Ajouté

- `site/index.html` — structure de la page (header SAT, sélecteur d'indicateur, conteneur MapLibre, sidebar RSS, footer transparence).
- `site/style.css` — feuille de style alignée sur la palette SAT (variables CSS de la charte), typographie Lora + DM Sans via Google Fonts, layout grid carte+sidebar fixe.
- `site/app.js` — initialisation MapLibre GL JS, chargement parallèle des 3 sources (Natural Earth, SIPRI, France 24 RSS), jointure SIPRI↔Natural Earth par nom de pays + table d'alias minimale, sélecteur 3 modes (aucun / USD constants / % PIB), tooltip flottant au clic avec note de territoire disputé si applicable, sidebar RSS (top 25 dépêches).
- `scripts/encode_logos.py` — utilitaire pour encoder les logos SAT (`logo-blanc-complet.png`, `logo-150.png`) en base64 et générer le fragment HTML à substituer dans `index.html`. Logos non encore intégrés (sandbox Claude indisponible) — placeholder SVG en attendant.

### Choix techniques

- **MapLibre GL JS 4.7.1** via CDN unpkg. Pas de fonds de carte externes (tuiles satellites/OSM/Mapbox) — uniquement les polygones Natural Earth en local. Projection Mercator par défaut.
- **Style MapLibre minimaliste** défini en pur JSON, 5 couches : background + countries-fill (choroplèthe) + countries-border + countries-disputed (bordure rouge SAT pointillée) + countries-hover.
- **Joining SIPRI↔Natural Earth par nom anglais**, avec table d'alias `COUNTRY_NAME_ALIASES` (USA, Russia, Czechia, Türkiye, Côte d'Ivoire, etc.). Les pays non matchés sont loggés en console pour traçabilité (méthodologie charte § II.6).
- **Sélecteur 3 modes** : "Aucun" par défaut (frontières seules, conformément au choix utilisateur "carte neutre au départ"), "Dépenses militaires USD", "% du PIB". Légende dynamique en bas à gauche.
- **Tooltip au clic** (pas au hover) : 280px max, position adaptative, badge "Statut disputé" en bordure rouge si applicable, source en bas de tooltip.
- **Logo placeholder SVG** : texte stylisé Lora + soulignement cyan, à remplacer par les vrais logos PNG en base64 via `scripts/encode_logos.py`.

### Notes

- Indexation `noindex, nofollow` dans le `<head>` pour ne pas exposer le MVP aux moteurs avant validation finale (étape 10).
- Note de transparence applicative inscrite dans le footer, conforme à la charte § XIII.
- Convention cartographique v1.0 (Natural Earth + marqueurs disputés) explicite dans le footer.

---

## [0.5.0] — 2026-05-15 — Fond de carte Natural Earth (étape 5)

### Ajouté

- `ingestion/naturalearth.py` — module de préparation du fond de carte mondial. Télécharge le GeoJSON Admin 0 1:110m depuis le repo `nvkelso/natural-earth-vector`, simplifie les propriétés à `iso_a3`, `name`, `name_long`, `name_fr`, `continent`, `subregion`, et marque les territoires disputés selon la charte applicative.
- Sortie principale : `site/data/world.geojson` (minifié, propriétés réduites, prêt pour MapLibre GL JS en étape 6).
- Brut conservé : `data/raw/naturalearth-countries-110m.geojson` (intégral, indenté côté Natural Earth).

### Choix techniques

- **Téléchargement direct du GeoJSON** depuis le repo officiel `nvkelso/natural-earth-vector` plutôt que du Shapefile, pour éviter d'ajouter `pyshp` ou `geopandas` aux dépendances. Sobre et pertinent vu que `nvkelso` est le mainteneur officiel.
- **Résolution 1:110m** retenue pour la vue mondiale (~600 Ko, ~177 features). Les résolutions 50m et 10m sont disponibles si besoin de zooms régionaux en v1.x+.
- **Marquage des territoires disputés** : Western Sahara, Taiwan, Kosovo, Palestine, Israël avec note explicative neutre (statut ONU + positions divergentes). Conforme à la charte § I.2 (Neutralité cartographique assumée mais documentée).
- **Limitations de résolution signalées** dans `studio_metadata.resolution_limitations` : Crimée et Cachemire ne sont pas des features distinctes à 1:110m, infobulle UI à prévoir en étape 6.

### Notes

- Aucune nouvelle dépendance Python ajoutée. Le module utilise uniquement `requests` (déjà présent) + `json` et `pathlib` (stdlib).
- Convention v1.0 explicitement inscrite dans les métadonnées du GeoJSON pour traçabilité par le front.

---

## [0.4.0] — 2026-05-15 — Ingestion SIPRI MILEX (étape 4)

### Ajouté

- `ingestion/sipri_milex.py` — module d'ingestion du fichier XLSX SIPRI MILEX. Télécharge, parse via `openpyxl`, extrait deux indicateurs (USD constants et % du PIB), normalise en JSON multi-indicateurs.
- `openpyxl>=3.1,<4.0` ajouté à `requirements.txt`.
- Sortie : `data/defense/sipri_milex.json` avec structure `{indicators: {milex_constant_usd: {...}, milex_pct_gdp: {...}}}` et données par pays/année.

### Choix techniques

- **URL XLSX hardcodée** en v0.4.0 (révision `SIPRI-Milex-data-1949-2025_v1.2.xlsx`, avril 2026). Évolution prévue v0.4.1 : scraping de la page d'accueil SIPRI pour suivre automatiquement les futures révisions annuelles.
- **Auto-détection de la ligne d'en-tête** par recherche d'au moins 5 années consécutives dans les 20 premières lignes — résiste aux ajustements de mise en forme entre révisions SIPRI.
- **Auto-détection des feuilles cibles** par patterns lower-case (ex. `["constant", "us$"]`), pour absorber les variations de libellés (année de référence USD).
- **Exclusion des agrégats régionaux** (World total, Africa, Asia, etc.) — à intégrer dans un indicateur dédié futur si besoin.
- **Marqueurs de données manquantes** SIPRI (`xxx`, `. .`, `..`) gérés explicitement et exclus de la sortie.

### Notes

- Les noms de pays sont en anglais (libellés SIPRI). Mapping vers codes ISO-3 et noms français prévu en v0.4.x via REST Countries ou un mapping local.
- Le module n'a pas été testé contre le fichier réel côté Claude (sandbox indisponible). Premier run par Yvan : ajustements possibles sur les patterns de feuilles ou les exclusions de lignes selon la structure réelle du fichier.

---

## [0.3.0] — 2026-05-15 — Ingestion France 24 RSS (étape 3)

### Ajouté

- `ingestion/france24.py` — module d'ingestion du flux RSS France 24. Télécharge le XML brut, parse via `feedparser`, normalise en JSON conforme à un schéma commun (id, source, titre, résumé, lien, dates UTC + brut, langue, tags, auteur).
- `feedparser>=6.0,<7.0` ajouté à `requirements.txt` — parser RSS/Atom standard, robuste aux flux légèrement non conformes.
- Schéma de sortie commun documenté dans le script (`schema_version: 1.0.0`), réutilisable pour les futurs modules d'ingestion RSS (UN News, France 24 alternatif, Le Monde, etc.).

### Choix techniques

- **Brut écrasé à chaque exécution** (`data/raw/france24-latest.xml`) plutôt que versionnement horodaté, par sobriété. L'historique est tenu par Git via les commits horarires/quotidiens. Évolution possible en v1.1+ si la traçabilité fine devient utile.
- **JSON normalisé toujours dans `data/rss/france24.json`** (toujours la version la plus récente), pour intégration directe par le frontend en étape 6.
- IDs d'items stables (hash du link/guid) pour permettre dédoublonnage à venir entre exécutions successives.

---

## [0.2.0] — 2026-05-15 — Script d'audit des sources (étape 2)

### Ajouté

- `scripts/audit_sources.py` — vérifie l'accessibilité HTTP des sources v1.0. Sortie JSON horodatée dans `data/audit/`.
- `requirements.txt` — dépendance unique `requests`.
- `data/registry/sources.json` — copie locale du registre des 41 sources qualifiées (source de vérité maître dans le dossier parent du projet).
- `data/audit/audit_2026-05-15T141719Z.json` — premier rapport d'audit (avec anomalies détectées).

### Modifié

- Périmètre des sources actives v1.0 ajusté **après audit** (le premier audit du 15/05/2026 a détecté 2 anomalies utiles) :
  - **AFP RSS retiré** : l'URL inscrite au registre est une page descriptive (HTTP 404). Remplacé par **France 24 RSS**, source ★★★ francophone également présente au registre.
  - **ACLED reporté à l'étape 9** : `ConnectionError` sur l'endpoint API, à investiguer lors de la demande de clé API. Sources actives v1.0 = SIPRI MILEX + France 24 RSS + Natural Earth.

### Documentation

- `docs/sources_a_integrer.md` — liste de 5 sources retenues pour intégration ultérieure (PRIO, UN News, Correlates of War, OCDE Newsroom RSS, UN Data) + 2 sources écartées avec motif. Pas de fiches JSON créées tant qu'une release ne les active pas, conformément au principe de sobriété (pas de fiches dormantes).

### Notes

- L'audit valide concrètement sa raison d'être : 2 anomalies détectées avant codage d'ingestion.
- Le script accepte HTTP 401/403 pour les sources avec authentification requise (mécanique conservée pour future ré-intégration ACLED).
- Code de sortie 0 si toutes les sources OK ou OK_auth_required, 1 sinon.
- Conforme à l'étape 1 du protocole de validation 5 étapes de la charte applicative.

---

## [0.1.0] — 2026-05-15 — Cadrage Phase 2 et bootstrap

### Ajouté

- Structure initiale du dépôt : `ingestion/`, `scripts/`, `data/`, `site/`, `docs/`
- Fichier `README.md` avec présentation projet, périmètre, sources v1.0 et instructions d'installation
- Fichier `.gitignore` Python standard + protection `.env`
- Fichier `.env.example` listant les variables attendues sans valeur
- Licence `LICENSE.md` (PolyForm Noncommercial 1.0.0)

### Notes

- Aucune ingestion fonctionnelle à ce stade — étapes 2 à 5 de la roadmap Phase 2 à venir
- Décisions structurantes (stack, frontières, sources v1.0, hébergement o2switch) consignées dans `decisions_phase_2.md` (dossier parent)
- Charte applicative et registre des 41 sources conservés dans le dossier parent

---

## Prochaines versions prévues (roadmap Phase 2 révisée)

- `0.7.0` — Ingestion ACLED réelle + couche événements (étape 7), conditionnée à l'obtention de l'accès API
- `0.8.0` — Cron o2switch actif sur les ingestions, fin du gel des données (fragment de l'étape 10)
- `0.9.0` — UCDP en source académique complémentaire (étape 9), conditionnée au token API
- `1.0.0` — Tests expert hostile et décideur pressé, audit IA tierce, levée du `noindex`, publication (étape 10)
- `1.1.0` — Ajout couche frontières ONU commutable
- `1.2.0` — Ajout couche frontières « contrôle effectif »

*L'étape 8 (déploiement sur `geopolitique.studioatable.fr`) est faite depuis le 28/06/2026, vérifiée le 02/08/2026.*
