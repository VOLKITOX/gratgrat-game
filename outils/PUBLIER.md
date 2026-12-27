# GratGrat

Jeu incrémental de tickets à gratter, en monnaie fictive.

## Publier une mise à jour

1. Remplacez ou modifiez `jeu/index.html`.
2. Ajoutez une entrée en haut de `NOTES` dans ce fichier : elle s'affiche dans « Nouveautés » au menu.
3. Lancez `publier.bat` (Windows) ou `publier.command` (Mac), ou faites `git push` sur `main`.

GitHub construit alors une nouvelle version. Les jeux installés la cherchent au lancement puis toutes les 30 minutes, la téléchargent, et l'installent au lancement suivant (ou tout de suite depuis le menu). Les parties sont conservées. Si une version ne démarre pas, l'app revient à celle livrée avec elle.

Le dépôt doit être **public**, sinon les joueurs ne peuvent pas télécharger les mises à jour. Toute personne qui peut écrire sur `main` peut publier chez tous les joueurs.

## Dossiers

- `jeu/` : le jeu, un seul fichier HTML
- `app/` : la fenêtre de bureau (Electron). Si vous modifiez `main.js` ou `preload.js`, augmentez `APP_VERSION` : les joueurs seront invités à retélécharger l'app.
- `outils/` : assemblage et construction des apps

## Construire soi-même

    npm install
    npm run essai      # lance le jeu
    npm run assembler && npm run windows
    npm run mac        # sur Mac, ou sur Linux avec rcodesign
