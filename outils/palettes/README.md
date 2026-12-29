# Atelier de palettes

Version 1.2.0, 29/12/2026. Outil autonome de Studio à Table, sans lien avec le tableau de bord géopolitique.

Un seul fichier : ouvrir `index.html` dans un navigateur. Aucune installation, aucun envoi de données. Seules les polices viennent de Google Fonts.

## Entrées

- Description libre en français, lue par mots-clés, sans IA.
- Logo, photo, capture d'écran, SVG, fichier CSS ou HTML, codes collés.
- Logo du client, montré dans l’aperçu et les présentations. Une plaque apparaît derrière lui si le contraste manque.
- Planche de douze images au plus, copiées depuis Pinterest ou ailleurs. L’outil en tire les couleurs communes.
- Couleurs de l’année 2026, 2027 et 2028, et les trente couleurs Pantone depuis 2000.
- Secteur, ambiance, teintes voulues ou évitées, couleurs des concurrents, harmonie, intensité, contraste visé.

## Sorties

Variables CSS clair et sombre, kit Elementor, `theme.json`, Tailwind 4, jetons JSON, règles d'usage Markdown, planche SVG, nuancier Adobe ASE, projet JSON, présentation client en HTML à imprimer en PDF, comparaison de deux ou trois pistes.

## Outils étudiés

| Outil | Idée reprise |
|---|---|
| [Coolors](https://coolors.co/) | Barre d'espace et verrous |
| [Huemint](https://huemint.com/about/) | Une couleur a un rôle dès sa création |
| [Realtime Colors](https://www.realtimecolors.com/) | Aperçu sur une vraie page |
| [Adobe Color](https://color.adobe.com/) | Harmonies, extraction d'image, vision des couleurs |
| [Leonardo](https://github.com/adobe/leonardo) | Le contraste comme objectif de calcul |
| [Tailwind](https://tailwindcss.com/docs/colors) | Échelle de nuances 50 à 950 |

## Choix des six propositions

`suggest` tire 96 palettes, `score` les note, puis l’outil garde six palettes bien notées et différentes. La note pénalise les jaunes virés au kaki, les accents froids et vifs sur une base chaude, les couleurs vives opposées, les clartés trop proches et les confusions en cas de daltonisme. Ces règles sont des choix de goût, à ajuster dans `score`.

## Couleurs de l’année

Les données sont dans `YEARS`, avec une source par ligne. Relevé du 28/12/2026. Chaque HEX porte un statut :

- `o` : lu sur la page de la marque (Behr, Valspar, Dunn-Edwards, JAFCA 2027, Pinterest Palette 2026).
- `r` : relayé par un tiers. Toutes les valeurs Pantone sont dans ce cas, car Pantone les réserve à ses abonnés.
- `a` : approximation, la marque ne publie que sa référence (Luminous Blue).
- `n` : aucun HEX fiable (Transformative Teal, Radiant Earth). La couleur reste sans code.

À compléter chaque année : Pinterest Palette en janvier, peintures d’août à octobre, Pantone et JAFCA début décembre.

## Pinterest

Aucune connexion au compte et aucune extraction automatique, interdite par ses conditions. L’outil ouvre des recherches à partir des critères, sans le nom du projet. Les images collées restent dans le navigateur et ne partent dans aucun export.

## Limites

- Les teintes par secteur et par ambiance sont des choix de conception, à ajuster dans `SECTORS` et `MOODS`.
- Le projet JSON ne contient pas le logo : il faut le déposer à nouveau sur un autre poste.
- Le format du kit Elementor vient du code source de la version 4.5.0. L'import n'a pas encore été testé sur un site réel.
- Pas de conversion CMJN.
- Une page web ne peut pas lire un autre site : coller son CSS ou déposer une capture d'écran.

- La planche dépend du stockage du navigateur : au-delà de son quota, elle disparaît à la fermeture.

## Tests

`node outils/palettes/test.mjs`
