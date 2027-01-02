# Tribus en pagaille

Jeu de duel en temps réel, en 3D, avec des personnages originaux façon film d’animation. Il reprend la mécanique de Tribal Rush : une mine, des mineurs, trois cartes au choix, des bâtiments qui entraînent seuls, un héros, deux sorts et un Grand Hall à détruire en cinq minutes. Aucun nom, dessin ou son du jeu d’origine n’est repris.

Le jeu ne contient ni publicité, ni achat, ni compte, ni appel réseau. Les adversaires sont joués par la machine, avec les mêmes règles et le même or que toi.

## Lancer

    npm start        puis ouvrir http://localhost:8123
    npm test         26 tests du moteur, de la sauvegarde et de l’absence de publicité
    npm run balance  statistiques d’équilibrage
    npm run tours    compare une tour à 100 pièces d’or, à la seconde voulue
    npm run debutant suit la carrière d’un débutant simulé, match par match

## Organisation

- `www/js/sim.js` : moteur pur et déterministe. `data.js` contient tous les réglages.
- `www/js/ai.js` : adversaire artificiel.
- `www/js/save.js` : progression, coffres, ligue, quêtes, sauvegarde vérifiée à la lecture.
- `www/js/models.js`, `scene.js` : personnages et décors sculptés en code, rendu Three.js.
- `www/js/audio.js` : musique et bruitages synthétisés.
- `android/` : coquille Android et script de construction.

## Construire l’APK

Paquets Ubuntu : `aapt apksigner zipalign dalvik-exchange libandroid-23-java default-jdk`.

    KEYSTORE=/chemin/cle.keystore KEYSTORE_PASS_FILE=/chemin/motdepasse android/build.sh

La clé reste hors du dépôt. Une mise à jour signée avec une autre clé oblige à désinstaller le jeu : exporte d’abord ton code de sauvegarde dans les réglages.

## Sécurité

- L’APK ne demande aucune permission, internet compris.
- La WebView lit uniquement les fichiers de l’APK. Toute autre adresse reçoit un 404, et aucun pont JavaScript vers Android n’existe.
- La politique de sécurité de la page interdit les scripts extérieurs et les connexions.
- Les textes saisis passent par `textContent`, jamais par du HTML.
- Une sauvegarde modifiée à la main est bornée ou remplacée champ par champ. Le code d’export porte une somme de contrôle contre les erreurs de copie. Elle n’empêche pas un joueur de tricher chez lui.

## Limites connues

- Pas de combat en ligne entre joueurs.
- Certains chiffres (points de vie, dégâts, prix) sont des choix d’équilibrage, car ceux du jeu d’origine ne sont pas publics.
- L’APK n’a pas été essayé sur un téléphone réel.

Licences : Three.js (MIT), polices Lilita One et Nunito (OFL), textes joints dans `www`.
