# SDF Kingdom : le jeu

Un jeu de type « Tycoon » où on se promène librement dans une ville dark fantasy au look de vieux jeu PS2. Tu pars de rien, en guenilles, et tu bâtis **SDF**, une marque de vêtements faits main qui devient un culte. Tu couds des pièces uniques avec des tissus rares, tu recrutes des gens, tu te bats contre des créatures et tu transformes la ville de Dunmere en **SDF Kingdom**.

La démo roule dans un navigateur web (Chrome ou Edge) et elle est faite avec [three.js](https://threejs.org). Les textes du jeu sont en anglais.

![Le ciel mauve](rendus/jeu_ciel_aurore.jpg)

> **Commence ici : [`SDF_Kingdom_Design_Document.md`](SDF_Kingdom_Design_Document.md)** (14 décembre 2026). C'est le document de design complet de Patrick : les règles, la carte et les 12 biomes, chaque créature, chaque personnage, les armes, les vêtements, le combat, l'histoire et la direction artistique. **C'est la référence.** Sa section 00 dit comment travailler et dans quel ordre bâtir.
>
> La démo actuelle ne suit pas encore ce document partout. Par exemple, elle a encore la voiture (touche F), des îles flottantes au-dessus du Glimmerhollow et Ironroot Hold sur la falaise du nord-est. Le document décide autrement.

---

## Jouer (2 minutes)

1. Installe **Node.js** (gratuit) : https://nodejs.org (prends la version « LTS »).
2. Ouvre un terminal dans ce dossier et tape :
   ```
   node outils/serve.js kingdom 8768
   ```
3. Ouvre **http://localhost:8768** dans Chrome ou Edge.

Il faut Internet : three.js et les polices viennent d'Internet.

### Les touches

| Touche | Action |
|---|---|
| W A S D | Marcher |
| Shift | Courir |
| Espace ou clic | Coup de poing |
| Q | Roulade (elle esquive aussi les boules des chamans) |
| E | Parler, utiliser, coudre à l'établi |
| F | Monter dans la vieille voiture |
| T | Passer du crépuscule mauve à la nuit |
| Glisser la souris | Tourner la caméra |
| 1 à 5 (dans la couture) | Choisir la pièce à coudre |

### Où aller

- **Le Low** : le bas de la ville, ton atelier. Tu commences là.
- **Blackwood** (à l'ouest) : la forêt des Gloomhounds. Leur fourrure sert à la première pièce.
- **Old Moss** : le géant de mousse dans une clairière de Blackwood.
- **Le Glimmerhollow** (au nord de Blackwood, suis le sentier) : la vallée des champignons géants, le camp des gobelins et le Cœur de cristal.
- **Ironroot Hold** (la falaise du nord-est, par la route du Moor) : la porte des nains et Thane Gorrim.
- **Le Moor** (à l'est) : la tour en ruine du Bog Brute et le Hollow Rider, la nuit.
- **Le château** (tout en haut) : le Lord. La fin de la démo, c'est de lever la bannière SDF sur la place.

---

## Modifier le jeu

Le code est dans `kingdom/src/`. **Ne modifie jamais `kingdom/game.js` à la main** : il est fabriqué automatiquement.

1. Change un fichier dans `kingdom/src/`.
2. Dans le dossier `kingdom`, tape `node build.js`. Ça colle tous les fichiers de `src/` ensemble, **dans l'ordre alphabétique**, pour fabriquer `game.js`.
3. Recharge la page dans le navigateur.

L'ordre des fichiers compte : un fichier peut seulement utiliser ce que les fichiers d'avant ont créé. C'est pour ça qu'ils commencent par des numéros.

| Fichier | Ce qu'il fait |
|---|---|
| `00_core.js` | Le moteur : rendu, lumières, post-effets (bloom, couleurs, effet « trip », look PS2), sons |
| `01_data.js` | Les tissus, les recettes de pièces, les raretés |
| `01b_tex.js`, `01c_tex.js`, `01d_folk_tex.js` | Les textures peintes par le code (tissus, pierre, bois, visages) |
| `02_terrain.js` | Le terrain, les routes, le ciel (aurores, planète), l'eau, l'herbe |
| `02b_static.js` | Les décors fixes regroupés pour aller vite |
| `03_actors.js` | Les vêtements, chapeaux et armes des personnages |
| `03b_kit.js` | Les maisons faites avec le pack Quaternius |
| `03c_human.js` | Les humains (squelette, animations, peau peinte, morts, dos courbés) |
| `04_town.js` | La ville, les collisions, les interactions |
| `04b_nature.js` | Les forêts, les roches, les champignons |
| `04c_mythic.js` | Le Glimmerhollow, les cristaux, les îles flottantes, le camp gobelin, Ironroot Hold |
| `05_fx.js`, `05b_spores.js` | Les particules : feu, étincelles, lucioles, spores |
| `06_creatures.js`, `06b_beasts.js` | Les Gloomhounds, le Hollow Rider, Old Moss, les Cinder Imps, le Bog Brute |
| `07_ui.js` | L'interface : dialogues, inventaire, objectifs, mini-carte |
| `08_game.js` | Le joueur, le combat, la couture, les quêtes |
| `08b_mythic_game.js` | Les gobelins, les nains, la quête du Glowcap Hood, les poings runiques |
| `09_main.js` | L'heure du jour, la boucle du jeu, l'écran titre |

**Astuce pour tester :** dans la console du navigateur (F12), `__sdf.ev("code")` exécute du code dans le jeu. Exemple pour te téléporter au camp des gobelins :
```
__sdf.ev("player.pos.set(GCAMP.x,0,GCAMP.z+15); player.pos.y=hAt(player.pos.x,player.pos.z)")
```

---

## Ce qu'il y a dans ce dossier

| Dossier ou fichier | Contenu |
|---|---|
| `kingdom/` | **La démo actuelle** (dark fantasy, Dunmere → SDF Kingdom) |
| `kingdom/assets/` | Les modèles 3D allégés (humains, animations, maisons, monstres) et leurs textures |
| `SDF_Kingdom_Design_Document.md` | **La référence** : le document de design complet du jeu (14 déc.) |
| `biomes/` | Les images d'ambiance des 11 premiers biomes (`images_gemini/`) et les textes qui ont servi à les faire (`prompts_biomes.md`) |
| `monstre/` | Les 11 images des parties du monstre du roi (sa 2e forme), pour fabriquer son modèle 3D |
| `carte_patrick_2026-12-14.jpeg` | La carte de l'île dessinée par Patrick |
| `monstre_patrick_2026-12-14.jpeg`, `monstre_fiche_gemini_2026-12-14.png` | Le dessin du monstre du roi par Patrick, et sa fiche de modèle faite avec Gemini |
| `ref_*.png` | Les images de référence de Patrick nommées dans le document : Dunmere la nuit, le château, le village de montagne, le gnome, les îles flottantes, l'arène et les créatures de The Hollow Moon |
| `Document_Maitre_SDF_Le_Jeu.md` | L'ancien document maître (12 et 13 déc.). Le document de design en est tiré et le remplace |
| `SDF_Le_Jeu_Concept.md` | Les premiers concepts (v1 et v2) |
| `JOURNAL_DU_JEU.md` | L'historique de tout ce qui a été décidé et bâti, jour par jour |
| `documents/` | Les documents de travail de Patrick sur le jeu |
| `rendus/` | Les captures d'écran du jeu et les rendus Blender |
| `outils/serve.js` | Le petit serveur local pour jouer |
| `outils/blender/` | Les scripts Blender qui ont préparé les modèles (voir plus bas) |
| `demo/` | Ancienne démo « Fixe Beach » (ville moderne style Miami), gardée en archive |
| `prototype/` | Le tout premier prototype 3D (Puerto Fijo), gardé en archive |
| `archive/` | Les anciennes versions du code de la démo Kingdom et des brouillons |

---

## Les modèles 3D et les packs sources

Les modèles utilisés par le jeu sont déjà prêts dans `kingdom/assets/`. Tu n'as rien à télécharger pour jouer.

Pour en ajouter d'autres, les **packs complets** (gratuits, domaine public) sont attachés à la page **Releases** de ce dépôt GitHub, dans la version « packs-sources » :

- `chars.zip` : Universal Base Characters (Quaternius)
- `anim.zip` : Universal Animation Library (Quaternius)
- `village.zip` : Medieval Village MegaKit (Quaternius)

Le 4e pack, **Bestiary, Dungeon Monsters Kit** (le Cinder Imp et le Bog Brute), n'a pas le droit d'être republié. Télécharge-le gratuitement toi-même sur https://quaternius.com (version « Standard »). La scène Blender de la rue (`rue_kingdom.blend`) contient ces monstres : Patrick peut te l'envoyer directement.

Les scripts de `outils/blender/` (faits pour Blender 5.3) ont servi à alléger ces modèles pour le web :

- `hum_export.py` : exporte les humains et les animations (`hum_m.glb`, `hum_f.glb`, `hum_anim.glb`) et cuit les textures du visage
- `kit_export.py` : exporte les pièces de maisons (`kit_village.glb`) et les monstres
- `rue_kingdom_script.py`, `street.py` : montent la scène de rue et font un rendu
- `inspect*.py`, `measure.py`, `dbg.py` : outils pour regarder ce qu'il y a dans un modèle

On les lance comme ça : `blender -b -P outils/blender/hum_export.py`. **Attention :** les chemins au début de chaque script pointent vers l'ordi de Patrick (`C:/Users/patri/SDF_Assets/...`). Change-les pour l'endroit où tu as extrait les packs.

Les licences de chaque pack sont dans [LICENCES_ET_CREDITS.md](LICENCES_ET_CREDITS.md). En gros : tout est libre à utiliser dans le jeu, mais **les modèles du pack Bestiary ne doivent jamais être republiés tout seuls**, en dehors du jeu.

---

## Travailler à deux avec Git

Le dépôt est public : tout le monde peut le voir, mais seuls ceux que Patrick invite (Settings > Collaborators sur GitHub) peuvent y envoyer des changements.


```
git clone https://github.com/patricklinke235-glitch/sdf-kingdom.git
cd sdf-kingdom
```

Chaque fois que tu travailles :

1. `git pull` avant de commencer, pour avoir la dernière version.
2. Tu fais tes changements, puis `node build.js` dans `kingdom/`.
3. `git add -A`, puis `git commit -m "ce que j'ai fait"`, puis `git push`.

Pour un gros changement, fais une branche (`git checkout -b mon-idee`) et ouvre une « pull request » sur GitHub pour que l'autre la regarde avant de la fusionner.

Aucun fichier de plus de 100 Mo dans le dépôt (GitHub les refuse). Les gros fichiers vont dans les Releases.
