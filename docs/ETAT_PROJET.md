# État du projet — point d'entrée

*Vérifié le 2 août 2026. Premier document à lire, par un humain comme par un agent. Il ne consigne que ce qui a été constaté, jamais ce qui était prévu. Toute affirmation ici est vérifiable par une commande ou une requête, indiquée entre parenthèses.*

---

## 1. Hiérarchie de vérité

Les documents du projet se contredisent sur plusieurs points. En cas de désaccord, appliquer cet ordre.

**Pour l'état factuel** (ce qui existe, ce qui tourne, ce qui est déployé), du plus fort au plus faible :

1. `git log` et le contenu réel des fichiers du dépôt
2. La réponse HTTP de `https://geopolitique.studioatable.fr`
3. Ce fichier
4. `docs/decisions_phase_2.md`
5. `CHANGELOG.md`

**Pour la méthode et la déontologie** (comment on qualifie une source, comment on affiche une donnée, ce qu'on refuse de faire) : `docs/charte_application.md` prime sur tout, sauf arbitrage explicite tracé dans `docs/decisions_phase_2.md`.

Un document plus faible qui contredit un document plus fort n'est pas une information, c'est un défaut à corriger.

---

## 2. État constaté au 2 août 2026

### Version et activité

- Dernière version publiée : **0.6.3**, commit `7bc3669`, 28 juin 2026.
- Aucun commit depuis. Le projet est dormant depuis 35 jours.
- Arbre de travail propre, aligné sur `origin/main` (`git status`).

### Le site est en ligne

- `https://geopolitique.studioatable.fr/` répond **HTTP 200**, `text/html`, 6 646 octets.
- Le fichier servi est **identique** à `site/index.html` du dépôt (comparaison octet à octet).
- `about.html` répond 200.
- Les en-têtes du `.htaccess` sont actifs : `X-Robots-Tag: noindex, nofollow`, `X-Content-Type-Options: nosniff`, `Strict-Transport-Security: max-age=31536000`.

**Conséquence** : l'étape 8 de la roadmap (déploiement) est faite. `decisions_phase_2.md` la déclare encore « À venir ». Le document est en retard, pas le projet.

### Les données servies sont figées

| Fichier | Dernière ingestion | Âge au 2 août |
|---|---|---|
| `site/data/rss/france24.json` | `2026-06-28T10:08:11Z` | 35 jours |
| `site/data/defense/sipri_milex.json` | `2026-06-28T10:08:15Z` | 35 jours (cadence annuelle, donc sans gravité) |
| `site/data/conflict/` | dossier vide | aucune donnée ACLED |

**Conséquence** : aucun cron n'est actif sur le serveur. L'étape 10 n'est pas commencée. Un site public qui présente un flux d'actualité alimenté par des dépêches vieilles de cinq semaines contredit le principe 5 de la charte (« Honnêteté sur les limites techniques »). C'est le défaut le plus grave de l'état actuel, avant même ACLED, parce qu'il est déjà visible par un tiers.

### Code écrit mais non fonctionnel

- `ingestion/acled.py` existe, arrivé dans le commit `7bc3669` (0.6.3), pas dans une release 0.7.0.
- L'interface « Conflits actifs » est construite (bouton, panneau de contrôles, couches carte) et grisée faute de données.
- Cause : le tier Open d'ACLED ne donne pas accès à l'API. Constat consigné le 28/06.

### Blocages externes, statut inconnu

| Demande | Envoyée le | Délai annoncé | Réponse consignée |
|---|---|---|---|
| ACLED, upgrade vers le tier Research | 28/06/2026 | non communiqué | aucune |
| UCDP, token API | 28/06/2026 | 3 à 5 jours ouvrés | aucune |

Cinq semaines plus tard, ces réponses sont probablement arrivées dans la boîte de `contact@studioatable.fr`. **Aucune action sur l'étape 7 ne doit être engagée avant d'avoir relevé ces deux réponses.**

---

## 3. Incohérences documentaires connues

Recensées ici pour qu'aucun lecteur, humain ou agent, ne les redécouvre à ses frais.

- **`CHANGELOG.md`, bloc 0.7.0** : décrivait une version jamais publiée (aucun commit, aucun tag, aucune donnée). Requalifié en `[Non publié]` le 02/08/2026. Le contenu technique est conservé, il reste exact sur ce qui a été codé.
- **`CHANGELOG.md`, bloc 0.6.3** : annonce `docs/email_acled_access_request.md` et `docs/email_ucdp_token_request.md`. **Ces deux fichiers n'existent pas** dans le dépôt. Les courriels ont été envoyés, leur brouillon n'a pas été versionné.
- **`CHANGELOG.md`, ordre des blocs** : le fichier était désordonné (0.6.3, 0.2.0, 0.1.0, puis 0.7.0 à 0.3.0). Remis en ordre décroissant le 02/08/2026.
- **`charte_application.md`, section VI** : la stack décrite (SQLite puis PostgreSQL, FastAPI, React, GitHub Pages) est périmée. Elle porte la mention « sous réserve d'arbitrage avant Phase 2 », et cet arbitrage a eu lieu. Font foi : décision 1 (statique, JS vanilla, MapLibre, aucun backend) et décision 4 (o2switch) de `decisions_phase_2.md`.
- **`charte_application.md`, section XI** : le chemin local indiqué est `01_travaux`, le vrai est `02_Travaux`. L'hébergement cible indiqué (GitHub Pages, Vercel) est périmé, c'est o2switch.
- **`decisions_phase_2.md`, roadmap** : l'étape 8 y est « À venir » alors qu'elle est faite. Corrigé dans la copie du dépôt.

---

## 4. Prochaines actions, dans l'ordre

1. **Relever les réponses ACLED et UCDP** et consigner le résultat dans ce fichier. Débloque ou réoriente l'étape 7.
2. **Cron o2switch sur `ingestion/france24.py`** (fragment de l'étape 10). Seul défaut actuel qui touche un principe de la charte sur un site déjà accessible. Cadence horaire, wrapper shell chargeant le `.env`, logs JSON.
3. **Étape 7 selon la réponse ACLED.** Accès accordé : ingestion réelle, dégrisage de l'indicateur, validation croisée avec UCDP si le token est arrivé. Accès refusé : arbitrer un repli explicite (UCDP seul, ou message d'indisponibilité assumé dans l'interface) plutôt que de laisser un bouton grisé sans explication.
4. **Étape 10 complète** : tests « expert hostile » et « décideur pressé », audit IA tierce, corrections, puis `1.0.0` et levée du `noindex`.

---

## 5. Ce que le dépôt ne contient pas

- **Les secrets.** `.env` local uniquement : `ACLED_EMAIL`, `ACLED_PASSWORD`, `EIA_API_KEY`. Jamais committé, jamais cité en clair, y compris dans une pull request.
- **Les accès serveur.** Identifiants o2switch et clé SSH hors dépôt.
- **Les données brutes lourdes.** `data/raw/` reste local et non servi sur le web.
- **Un historique de la Phase 1.** Le projet démarre au commit de bootstrap du 15 mai 2026.

---

## 6. Tenue de ce fichier

Ce fichier est mis à jour à chaque changement d'état constaté, pas à chaque intention. Une ligne y entre quand elle a été vérifiée par une commande ou une requête. Une ligne devenue fausse en sort. Un fichier d'état qui ment est pire que pas de fichier d'état.

*Dernière vérification complète : 2 août 2026.*
