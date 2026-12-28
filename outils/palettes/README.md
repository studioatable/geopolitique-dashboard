# Atelier de palettes

Version 1.0.0, 28/12/2026. Outil autonome de Studio à Table, sans lien avec le tableau de bord géopolitique.

Un seul fichier : ouvrir `index.html` dans un navigateur. Aucune installation, aucun envoi de données. Seules les polices viennent de Google Fonts.

## Entrées

- Description libre en français, lue par mots-clés, sans IA.
- Logo, photo, capture d'écran, SVG, fichier CSS ou HTML, codes collés.
- Secteur, ambiance, teintes voulues ou évitées, couleurs des concurrents, harmonie, intensité, contraste visé.

## Sorties

Variables CSS clair et sombre, kit Elementor, `theme.json`, Tailwind 4, jetons JSON, règles d'usage Markdown, planche SVG, nuancier Adobe ASE, projet JSON.

## Outils étudiés

| Outil | Idée reprise |
|---|---|
| [Coolors](https://coolors.co/) | Barre d'espace et verrous |
| [Huemint](https://huemint.com/about/) | Une couleur a un rôle dès sa création |
| [Realtime Colors](https://www.realtimecolors.com/) | Aperçu sur une vraie page |
| [Adobe Color](https://color.adobe.com/) | Harmonies, extraction d'image, vision des couleurs |
| [Leonardo](https://github.com/adobe/leonardo) | Le contraste comme objectif de calcul |
| [Tailwind](https://tailwindcss.com/docs/colors) | Échelle de nuances 50 à 950 |

## Limites

- Les teintes par secteur et par ambiance sont des choix de conception, à ajuster dans `SECTORS` et `MOODS`.
- Le format du kit Elementor vient du code source de la version 4.5.0. L'import n'a pas encore été testé sur un site réel.
- Pas de conversion CMJN.
- Une page web ne peut pas lire un autre site : coller son CSS ou déposer une capture d'écran.

## Tests

`node outils/palettes/test.mjs`
