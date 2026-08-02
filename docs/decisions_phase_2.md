# Décisions Phase 2 — Géopolitique v1.0

*Document de cadrage produit le 15 mai 2026 à l'issue de la session d'arbitrages. Sert de référence stable pour toute la Phase 2. Toute remise en cause d'une décision doit être explicite et tracée ici.*

> **Cette copie est la source de vérité depuis le 2 août 2026.** L'exemplaire du dossier parent (hors dépôt) n'est plus tenu à jour. Pour l'état constaté du projet, voir `docs/ETAT_PROJET.md`, qui prime sur ce document en cas de contradiction factuelle.

---

## I. Arbitrages structurants validés

### 1. Stack technique du MVP — statique sobre

Python pour l'ingestion (`requests`, `pandas`, `geopandas`), produisant des fichiers JSON statiques. Site front en HTML/JS vanilla avec MapLibre GL JS pour la cartographie. Pas de base de données, pas de backend API. Pas de framework JS lourd (pas de React/Next.js en v1.0).

**Pourquoi** : MVP destiné en premier à Yvan seul puis à un cercle restreint. Pas de besoin de scalabilité immédiate. Sobriété en tokens, en infrastructure, et en maintenance. Itération rapide possible. Ce choix peut évoluer vers une stack semi-dynamique en v2 si la traction le justifie.

### 2. Convention cartographique pour les frontières disputées — Natural Earth + marqueurs

En v1.0, une seule convention : Natural Earth par défaut. Chaque territoire disputé (Crimée, Sahara occidental, Cachemire, Taïwan, Kosovo, lignes Israël-Palestine) porte un marqueur visuel distinct et une infobulle explicitant le statut juridique et les positions divergentes. Page "Méthodologie" dédiée accessible depuis le footer.

**Reporté en v1.1** : couche commutable ONU strict.

**Reporté en v1.2** : couche commutable "contrôle effectif".

**Pourquoi** : les couches multiples sont rigoureuses mais coûtent ~3× plus en cartographie. Le découpage en sous-versions permet de respecter la sobriété sans renoncer à la rigueur — on construit l'infrastructure carto une fois, on ajoute des couches ensuite.

### 3. Périmètre fonctionnel d'entrée — vue mondiale agrégée d'abord

Page d'accueil = une carte mondiale choroplèthe avec un sélecteur d'indicateur (conflits ACLED 30 jours, dépenses militaires SIPRI, etc.) + flux RSS latéral (AFP). Clic sur un pays = fiche pays légère en bas de page ou en panneau latéral.

**Reporté en v2** : fiches pays détaillées plein écran (195 pays à modéliser, hors périmètre MVP).

**Pourquoi** : l'angle "atlas mondial" est plus lisible pour un public d'entrée et moins coûteux à produire qu'un système de fiches pays exhaustives.

### 4. Visibilité au lancement — sous-domaine intégré à studioatable.fr

URL : `geopolitique.studioatable.fr`. Hébergement sur o2switch (mutualisé France). DNS à configurer côté registrar de studioatable.fr. HTTPS via certificat Let's Encrypt (intégré CPanel o2switch). Indexable mais sans démarche promotionnelle active tant que la v1.0 n'a pas passé les tests internes (expert hostile + décideur pressé + audit IA tierce).

**Pourquoi** : profite de l'écosystème SAT existant et de la cohérence de marque. Évite la gestion d'un second nom de domaine. L'approche reste réversible (basculement vers GitHub Pages possible si o2switch pose des limites).

### 5. Sources de données pour la v1.0 — trois sources actives + une reportée

**Mise à jour 2026-05-15 après premier audit (v0.2.0)** : le premier passage du script `audit_sources.py` a relevé deux anomalies utiles, qui ont entraîné le ré-arbitrage suivant des sources actives v1.0.

| ID source | Catégorie | Cadence réelle | Accès | Statut |
|---|---|---|---|---|
| `sipri_milex` | Dépenses militaires | Annuel (avril) | Libre, XLSX | Actif v1.0 |
| `france24_rss` | Actualités RSS francophone | Temps réel | RSS public | Actif v1.0 (remplace AFP) |
| `naturalearth` | Fond de carte vectoriel | Statique | Libre, Shapefile/GeoJSON | Actif v1.0 |
| `acled` | Conflits (événements géolocalisés) | Hebdomadaire | Clé API gratuite | **Reporté étape 9** |

**Pourquoi ces changements** :

- **AFP RSS retiré** : l'URL inscrite au registre (`https://www.afp.com/fr/produits/services/flux-info-rss`) est une page descriptive du service RSS d'AFP, pas un flux RSS actif (HTTP 404 sur audit). AFP a réduit son offre gratuite. Bascule sur France 24 RSS, source ★★★ également francophone, plus stable, déjà présente au registre. La charte est respectée (recherche active de sources francophones).
- **ACLED reporté** : l'endpoint `api.acleddata.com` a renvoyé un `ConnectionError` à l'audit. Investigation et bascule sur la bonne URL programmées à l'étape 9 de la roadmap (au moment de la demande de clé API). Ne bloque pas la suite des étapes 3 à 8.

Ordre d'attaque inchangé : France 24 RSS + SIPRI + Natural Earth d'abord (aucune clé requise), ACLED en étape 9.

**Reporté en v1.1/v1.2** : World Bank, UNHCR, FSI, UCDP, GDELT, IISS, autres flux RSS. Voir `sources_geopolitiques.json` pour le registre complet des 41 sources qualifiées.

### 6. Cadence de mise à jour affichée — honnête par source

Chaque widget annonce sa propre fréquence et la date de la dernière donnée connue. Pas de mention globale "mises à jour horaires" qui serait mensongère pour SIPRI ou ACLED.

**Exemples d'affichage à respecter** :

> *France 24 — Flux temps réel, dernière dépêche : il y a 4 minutes*
>
> *ACLED — Mise à jour hebdomadaire, dernière révision : 12/05/2026*
>
> *SIPRI MILEX — Mise à jour annuelle, données 2025 publiées en avril 2026*

**Pourquoi** : conforme au principe 5 de la charte ("Honnêteté sur les limites techniques") et au principe 6 de la méthodologie de réflexion ("Honnêteté épistémique sans concession").

---

## II. Choix d'infrastructure

### 7. Orchestration des ingestions — cron serveur SAT (o2switch)

Cron natif via CPanel o2switch. Trois cadences distinctes :

- **Horaire** : flux RSS (AFP)
- **Hebdomadaire** : ACLED
- **Annuel** : SIPRI MILEX, fonds de carte Natural Earth

Logs structurés JSON, rotation 30 jours minimum. Scripts Python invoqués via wrapper shell qui charge le `.env`.

**Pourquoi** : autonomie infrastructure SAT, pas de dépendance GitHub Actions, conserve la souveraineté hébergement France. Faisabilité confirmée (o2switch supporte Python 3 + SSH + cron CPanel).

### 8. Repository GitHub — `studioatable/geopolitique-dashboard`, public

Organisation `studioatable` (déjà existante). Repository public pour transparence méthodologique (alignement charte). Clés API stockées en **GitHub Secrets** uniquement, jamais en clair dans le code, jamais committées dans `.env`. Le `.env.example` versionnable liste les variables attendues sans leur valeur.

**Pourquoi** : la transparence du code renforce la crédibilité méthodologique du projet et reste compatible avec un éventuel modèle premium futur (le code peut être public sans que les données ou analyses payantes le soient).

### 9. Démarche préalable au code — audit minimal des 4 URLs

Avant toute écriture du module d'ingestion, un script `scripts/audit_sources.py` (~80 lignes) vérifie : HTTP 200, content-type conforme, taille raisonnable, échantillon parseable. Sortie : `data/audit/audit_sources.json` horodaté.

**Pourquoi** : exécute concrètement l'étape 1 du protocole de validation 5 étapes de la charte. Évite de coder l'ingestion sur une source cassée ou un format modifié.

---

## III. Roadmap Phase 2 — 10 étapes (révisée 2026-05-15 après étape 6)

| # | Étape | Livrable principal | Statut |
|---|---|---|---|
| 0 | Note de synthèse "Décisions Phase 2" | Ce document | ✓ |
| 1 | Bootstrap repo `studioatable/geopolitique-dashboard` | Arborescence + `.gitignore` + `.env.example` + `README.md` + `CHANGELOG.md` | ✓ |
| 2 | Script d'audit URLs (sources) | `scripts/audit_sources.py` + rapport JSON | ✓ |
| 3 | Module ingestion France 24 RSS (après bascule depuis AFP) | `ingestion/france24.py` → `data/rss/france24.json` | ✓ |
| 4 | Module ingestion SIPRI MILEX | `ingestion/sipri_milex.py` → `data/defense/sipri_milex.json` | ✓ |
| 5 | Préparation fond de carte Natural Earth | `site/data/world.geojson` simplifié | ✓ |
| 6 | Première page carte mondiale + RSS latéral | `site/index.html` + JS + CSS palette SAT | ✓ |
| **6.1** | **Correctifs UX (EUR, RSS pays, labels, About)** | Affichage EUR, étiquettes pays, filtre RSS, page about.html | ✓ |
| **7** | **Module ingestion ACLED (conflits)** | `ingestion/acled.py` avec login session Drupal → données conflits temps réel, couche cercles événements géolocalisés sur la carte | **Code écrit, non fonctionnel** : le tier Open d'ACLED ne donne pas accès à l'API. Demande d'upgrade Research envoyée le 28/06/2026, sans réponse consignée. |
| **8** | **Déploiement v0.x sur `geopolitique.studioatable.fr`** | DNS + upload o2switch + HTTPS Let's Encrypt | ✓ **Fait le 28/06/2026**, vérifié le 02/08/2026 (HTTP 200, `index.html` identique au dépôt, en-têtes `.htaccess` actifs, `noindex` en place) |
| **9** | **Re-évaluation UCDP en complément ACLED (optionnel)** | Si pertinent, ingestion UCDP comme source académique référence (★★★★★) | Demande de token API envoyée le 28/06/2026, sans réponse consignée |
| **10** | **Cron serveur o2switch + tests "expert hostile" + audit IA tierce → v1.0.0** | Wrapper shell + crontab CPanel + liste de corrections, livrable final | **À venir, et prioritaire** : sans cron, le site en ligne sert des données figées au 28/06 tout en présentant un flux d'actualité, ce qui contredit le principe 5 de la charte |

**Réorientation stratégique 2026-05-15** : Yvan a rappelé que le coeur du projet est de mesurer les conflits. ACLED (★★★★) avance de l'étape 9 à l'étape 7 puisque son authentification est désormais maîtrisée (session Drupal email/password). SIPRI/dépenses militaires devient un indicateur complémentaire plutôt que principal. La carte v0.7.0 aura "Conflits actifs (ACLED)" en indicateur par défaut au chargement.

Chaque étape attend une validation explicite d'Yvan avant écriture de code. Étapes 7 et 10 sont les plus coûteuses en tokens (ingestion ACLED + couche carto + audit final), les autres sont sobres.

---

## IV. Versioning sémantique du projet

| Cas | Version |
|---|---|
| Cadrage + premiers livrables Phase 2 | `0.x.y` (pré-production) |
| Sortie publique du dashboard avec 4 sources | `1.0.0` |
| Ajout couche frontières ONU commutable | `1.1.0` |
| Ajout couche "contrôle effectif" commutable | `1.2.0` |
| Ajout d'une source au registre | bump `minor` |
| Correction de bug, ajustement palette, mise à jour dépendance | bump `patch` |

Le `CHANGELOG.md` du repository tracera chaque release.

---

## V. Décisions reportées (à instruire plus tard)

- **Modèle d'abonnement payant** : à étudier seulement si la v1.0 a généré un usage mesurable. Pas d'auth, pas de paywall en v1.x.
- **Internationalisation** : v1.0 en français seulement. Anglais en v2 si demande.
- **Mobile** : v1.0 desktop-first (la cartographie thématique est meilleure sur grand écran). Adaptation tablette/mobile en v1.x si besoin.
- **Tracking analytique** : pas de cookies ni d'analytics tiers en v1.0. Mesure éventuelle en server-side log analysis non identifiante.
- **Plugin WordPress dédié** : pas en v1.0. Lien depuis le menu principal de studioatable.fr suffit.

---

## VI. Décisions ajoutées le 2 août 2026

### 10. Publication des documents de cadrage dans le dépôt public

`charte_application.md`, `decisions_phase_2.md` et `agent_geopolitique.md` entrent dans `docs/`. Le registre des 41 sources y était déjà (`data/registry/sources.json`, identique au maître). Le dépôt étant public, ces documents deviennent publiquement lisibles.

**Pourquoi** : un agent distant, comme tout contributeur, doit lire la méthode au même endroit que le code. Un cadrage hors dépôt se désynchronise en silence, ce qui s'est déjà produit (l'étape 8 était déclarée « À venir » alors qu'elle était faite depuis cinq semaines).

**Ce qui est assumé** : la décision 8 prévoyait un dépôt public pour la transparence méthodologique, sans prévoir explicitement la publication de ces trois documents. L'extension est cohérente avec l'intention, elle est tracée ici.

### 11. Agent « Géopolitique » distant

Un agent est créé sur `platform.claude.com`, avec le prompt versionné dans `docs/agent_geopolitique.md`. Il dispose du connecteur GitHub sur ce seul dépôt et de la recherche web.

**Périmètre** : il lit, il arbitre, il rédige, il code. Il ouvre des pull requests sur des branches `agent/<sujet>`. Il ne touche jamais `main`, n'envoie jamais de message, ne détient aucun secret.

**Limite structurelle** : il ne peut ni exécuter Python, ni voir les données produites, ni atteindre o2switch. Il ne peut donc pas terminer seul les étapes 7 et 10. La vérification finale reste sur le poste d'Yvan. Le prompt le lui interdit explicitement d'affirmer le contraire.

**Ce qui ne change pas** : la règle « chaque étape attend une validation explicite d'Yvan » vaut toujours. La pull request est la forme que prend cette validation.

### 12. Priorité réordonnée

Le cron d'ingestion passe devant ACLED. Le site est en ligne et sert un flux d'actualité figé depuis le 28 juin. Un défaut visible par un tiers sur un principe de la charte prime sur une fonctionnalité absente mais annoncée comme telle.

---

*Document de référence — version 1.1, 2 août 2026. Version 1.0 du 15 mai 2026. Mise à jour requise à chaque décision validée par Yvan qui modifie un point ci-dessus.*
