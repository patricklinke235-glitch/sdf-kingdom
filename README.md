# SDF Kingdom : le jeu

Un jeu de type « Tycoon » où on se promène librement dans une ville dark fantasy au look de vieux jeu PS2. Tu pars de rien, en guenilles, et tu bâtis **SDF**, une marque de vêtements faits main qui devient un culte. Tu couds des pièces uniques avec des tissus rares, tu recrutes des gens, tu te bats contre des créatures et tu transformes la ville de Dunmere en **SDF Kingdom**.

La démo roule dans un navigateur web (Chrome ou Edge) et elle est faite avec [three.js](https://threejs.org). Les textes du jeu sont en anglais.

![Le ciel mauve](rendus/jeu_ciel_aurore.jpg)

> **Commence ici : [`SDF_Kingdom_Design_Document.md`](SDF_Kingdom_Design_Document.md)** (14 décembre 2026). C'est le document de design complet de Patrick : les règles, la carte et les 12 biomes, chaque créature, chaque personnage, les armes, les vêtements, le combat, l'histoire et la direction artistique. **C'est la référence.** Sa section 00 dit comment travailler et dans quel ordre bâtir.
>
> La démo actuelle ne suit pas encore ce document partout. Par exemple, elle a encore des îles flottantes au-dessus du Glimmerhollow et Ironroot Hold sur la falaise du nord-est. Le document décide autrement.
>
> **14 décembre (soir) : l'étape 1 du document, « bouger et se battre » (section 10.9), est commencée.** Endurance, roulade avec invincibilité, enchaînement de 3 coups, coup chargé, garde (poise) du Bog Brute, verrouillage, saut, mannequin d'entraînement, mini-carte en bas à droite avec la boussole, l'argent et un petit soleil ou une lune pour l'heure. La voiture est enlevée (c'est maintenant une épave). Les détails sont dans [`JOURNAL_DU_JEU.md`](JOURNAL_DU_JEU.md) et les bugs dans [`BUGS.md`](BUGS.md).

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
| Shift | Courir (ça vide l'endurance, la barre verte) |
| Clic gauche | Coup de poing. Clique encore pendant le coup pour enchaîner : le 3e coup fait 130 % |
| Clic gauche tenu 1 seconde | Coup chargé : 250 %. Il repousse les petites créatures et c'est le seul coup qui fait broncher le Bog Brute. Garde la souris immobile pendant que tu tiens (bouger la souris = tourner la caméra). Une roulade annule la charge |
| Q | Roulade dans la direction des touches. Tu es invincible au milieu de la roulade. Sans direction : un petit pas en arrière |
| Espace | Sauter (ça passe par-dessus l'onde de choc du Bog Brute) |
| X ou clic de molette | Verrouiller l'ennemi le plus près du milieu de l'écran (un rond blanc apparaît dessus). Refais-le pour lâcher |
| Molette (quand tu es verrouillé) | Changer de cible |
| E | Parler, utiliser, coudre à ta machine (une fois posée dans ta grotte) |
| J | Ouvrir ou fermer le journal : ce que tu fais maintenant, ce que tu as fait. Pas de marqueur sur la carte |
| T | Passer du crépuscule mauve à la nuit |
| F2 | Image « vraie PS2 » : le jeu est dessiné en 448 lignes puis agrandi. Refais F2 pour revenir |
| H | Bandage : 80 de Vie en 2 secondes (section 10.6). On les coud à la machine : 1 lin = 3 bandages, 5 au maximum |
| I | Le panneau des stats : ce que tu portes, ton arme, ta Vie, ta Défense, ton Attaque… (section 10.1) |
| F3 | Allume ou éteint les matériaux « old PS2 » et les ombres rondes (allumés au départ). `?modern` à la fin de l'adresse démarre avec l'ancien rendu |
| Glisser la souris | Tourner la caméra |
| 1 à 9 (dans la couture) | Choisir la pièce à coudre (l'Ember Coat est la 7e) |

Pour t'entraîner : il y a un **mannequin de jute** devant ta grotte. Il ne casse jamais.

### Où aller

La boussole suit le document : le **nord** est vers le Pic, l'**est** vers le château.

- **Le marché du Low** (à l'ouest) : le camion t'y dépose. L'échoppe de Gideon Thrupp vend la machine à coudre (40 $) ; Mère Agathe a ses bins derrière la Hoard House.
- **Ta grotte** (au nord, au pied du Pic) : ta maison. Suis le chemin des lanternes depuis la place. Le fond de la grotte cache les cristaux de braise.
- **La barrière** (au sud-est, au bout du vieux chemin) : Hobb Garrow garde la seule sortie de la vallée. Il veut un manteau chaud.
- **Blackwood** (derrière la barrière) : la forêt des Gloomhounds, Old Moss dans sa clairière, la cabane du bûcheron, le camp des gobelins.
- **Le Glimmerhollow** (au nord et à l'est de la ville) : les champignons géants et le Cœur de cristal.
- **Ironroot Hold** (au sud-est, par la route du Moor) : la porte des nains et Thane Gorrim.
- **Le Moor** (au sud) : la tour en ruine du Bog Brute et le Hollow Rider, la nuit.
- **Le château** (à l'est de la place) : le roi Merrick Dunmere V. La fin de la démo, c'est de lever la bannière SDF sur la place.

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
| `00a_data.js` | Charge les fichiers de chiffres de `kingdom/data/` (`combat.json` et `balance.json`) |
| `01_data.js` | Les tissus, les recettes de pièces, les raretés |
| `01b_tex.js`, `01c_tex.js`, `01d_folk_tex.js` | Les textures peintes par le code (tissus, pierre, bois, visages) |
| `01e_map.js` | **La carte du document** (étape 4) : les bornes du monde, le sens des points cardinaux, la grotte, la barrière, Blackwood, les chemins sûrs, l'état de l'histoire (`S.st`), la recette de l'Ember Coat, et ce qui cache les objets trop loin pour être vus (le brouillard les couvre déjà) |
| `02_terrain.js` | Le terrain, les routes, le ciel (aurores, planète), l'eau, l'herbe |
| `02b_static.js` | Les décors fixes regroupés pour aller vite |
| `03_actors.js` | Les vêtements, chapeaux et armes des personnages |
| `03b_kit.js` | Les maisons faites avec le pack Quaternius |
| `03c_human.js` | Les humains (squelette, animations, peau peinte, morts, dos courbés) |
| `04_town.js` | La ville, les collisions, les interactions |
| `04b_nature.js` | Les forêts, les roches, les champignons |
| `04c_mythic.js` | Le Glimmerhollow, les cristaux, le camp gobelin, Ironroot Hold (les îles flottantes sont retirées de la démo, section 20) |
| `04d_dunmere.js` | **Le Low et le High Street** : le marché du Low, l'échoppe de machines de Gideon Thrupp, la forge de Dagny, la maison de Mère Agathe (Hoard House), les Vaults, le Land Office, le ponton pourri |
| `04e_cave.js` | **Ta grotte** au pied du Pic : l'entrée, ton coin (feu, banc, mannequin, l'endroit de la machine, ton coin pour dormir), le passage bas, la première salle, les cristaux de braise, l'éboulement, la chute d'eau (Underfall), les lanternes du chemin sûr |
| `04f_exit.js` | **La barrière** sur le vieux chemin : Hobb Garrow le garde, la lisse qui se lève, la pluie sur lui seul, le talus fermé de Blackwood |
| `04g_blackwood_places.js` | **Les lieux de Blackwood** : la cabane du bûcheron (le carnet de Bram Ashfell), Thornhollow Cottage, la palissade du camp gobelin, le ruisseau noir |
| `05_fx.js`, `05b_spores.js` | Les particules : feu, étincelles, lucioles, spores |
| `06_creatures.js`, `06b_beasts.js` | Les Gloomhounds, le Hollow Rider, Old Moss, les Cinder Imps, le Bog Brute |
| `06c_valley_creatures.js` | **Les créatures de la vallée** : Sporelings, Crystal Prowler, Great Cap (Glimmerhollow), chiens errants et Sharters (le Low), rats de la grotte (la première salle). Aucune à moins de 60 m des chemins sûrs |
| `07_ui.js` | L'interface : dialogues, inventaire, objectifs, mini-carte |
| `08_game.js` | L'état du jeu, les créatures et leur intelligence, les villageois, la couture, les quêtes |
| `08b_mythic_game.js` | Les gobelins, les nains, la quête du Glowcap Hood, les poings runiques |
| `09_main.js` | L'heure du jour, la boucle du jeu, l'écran titre |
| `10_combat.js` | **Le héros** : bouger, l'endurance, la roulade, le saut, les coups de poing, le verrouillage, la caméra, le mannequin (section 10.9 du document) |
| `11_stats.js` | **Les stats** (section 10) : les stats du héros selon ce qu'il porte, la formule des dégâts, les stats des créatures, les effets, le poison du Glimmerhollow, les bandages, le panneau des stats (I) |
| `12_look.js` | **Le look old PS2** (section 00.10) : matériaux simples sans normal map ni PBR, ombres dures, ombres rondes sous les personnages et les créatures. Touche F3 |
| `13_attacks.js` | **Les attaques des créatures** (section 10.11) : les escarbilles et les pierres lancées, le vol du goblin, le cri glacé du Rider. Les chiffres sont dans `balance.json` |
| `13b_blackwood.js` | **Les créatures de Blackwood** (section 7.1) : The Pack Mother (certaines nuits ; `?packmother` pour la voir tout de suite), les Pocket Guards, le soin du shaman, les coups du chef goblin, l'argent des goblins |
| `14_valley_flow.js` | **Le début du jeu** (00.7, étapes 1 et 2) : acheter la machine chez Gideon, la poser dans la grotte, les bins d'Agathe, la quête de l'Ember Coat pour Hobb, le journal (J) |
| `15_start.js` | **La scène d'ouverture** : le camion, la carte jetée, le panorama, l'arrivée au marché du Low |
| `99_start.js` | Toujours le dernier : il démarre le jeu et donne les outils de test |

**Les chiffres du combat ne sont pas dans le code.** Ils sont dans **`kingdom/data/combat.json`** (endurance, durée de la roulade, distance du verrouillage...) et **`kingdom/data/balance.json`** (les stats du héros, des pièces, des armes et des créatures, les dégâts de chaque attaque, les effets, les bandages ; le bloc `cave` pour la grotte, le bloc `valley` pour l'argent du départ, le prix de la machine, les bins et la quête de Hobb, et les créatures de la vallée `sporeling`, `prowler`, `greatcap`, `straydog`, `sharter`, `caverat`). Dans `combat.json`, `movement.slope_max_deg` (45°) et `movement.step_max_m` (0,3 m) disent quelle pente et quelle marche le héros peut monter : c'est ce qui ferme la vallée. Pour changer la sensation du combat, change un chiffre là, puis recharge la page. Pas besoin de refaire `node build.js` pour ça.

**Astuce pour tester :** dans la console du navigateur (F12), `__sdf.ev("code")` exécute du code dans le jeu. Exemple pour te téléporter au camp des gobelins :
```
__sdf.ev("player.pos.set(GCAMP.x,0,GCAMP.z+15); player.pos.y=hAt(player.pos.x,player.pos.z)")
```

Autres outils de test :

- Ouvre **http://localhost:8768/?play** pour sauter l'écran titre et la scène d'ouverture (tu démarres dans ta grotte). Ajoute **`?448`** (ou `?play&448`) pour démarrer avec l'image PS2. Attention : `?play` saute aussi la scène d'ouverture (le camion, le marché du Low) ; pour voir le vrai début, ouvre l'adresse sans rien.
- `__sdf.hold(true)` gèle le jeu, puis `__sdf.sim(60)` le fait avancer d'exactement 60 images (1 seconde), toujours pareil. C'est comme ça que les chiffres du combat ont été vérifiés (par exemple : la roulade fait 3,5 m et rend invincible de l'image 4 à l'image 17). `__sdf.hold(false)` repart le jeu.
- `__sdf.draw()` dessine l'image tout de suite (utile quand l'onglet est caché).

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
