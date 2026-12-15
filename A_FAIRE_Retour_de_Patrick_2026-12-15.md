# À FAIRE : le retour de Patrick après avoir joué (15 décembre 2026)

> **Pour le Claude qui code le jeu.** Patrick a joué à la version `main` et a dit tout ce qui ne va pas. Ce document le traduit en travail précis : ce que Patrick veut, ce qui a été mesuré dans le jeu, où c'est dans le code, quoi faire, et comment savoir que c'est fini.
>
> **Version testée** : `main` au commit `3ddff6a` (73 fichiers), sur le PC de Patrick (Windows ARM, carte Qualcomm Adreno X1-85, écran 2944 × 1840 à 200 %, 60 Hz).
>
> **Ce qui est une décision et ce qui est une proposition**
> - **[PATRICK]** = demandé par Patrick, dans ses mots ou presque. C'est une décision. Ça passe avant le document de design quand les deux se contredisent (la liste des contradictions est à la section 14).
> - **[MESURÉ]** = vérifié en faisant tourner le jeu.
> - **[PROPOSÉ]** = notre façon de le faire. Les chiffres sont des points de départ : change-les si le jeu est meilleur autrement, et note-le dans `BUGS.md`.

---

## 0. Le but, en clair

**Patrick veut un jeu qu'on ne peut pas lâcher : un monde dark fantasy, mauve, bizarre et plein à craquer, avec des graphiques de PS2, où chaque coup fait du bien et où il y a toujours quelque chose à voir ou à faire.** La barre est très haute : le plus beau jeu dark fantasy au look PS2 de l'année.

En ce moment, ses mots à lui : « le jeu est pas jouable », « c'est juste du vide », « j'ai rien à faire », « les graphiques, c'est pas ce que j'espérais ».

### Les 20 demandes et où elles sont traitées

| # | Ce que Patrick a dit | Section |
|---|---|---|
| 1 | Ça glitche énormément : l'écran coupe, devient noir. **« De base, il faut fixer tous les bugs. »** | 2 |
| 2 | Je suis tombé dans un trou et j'étais pris. Soit tu meurs, soit tu ne peux pas tomber dedans. | 2.5 |
| 3 | Je n'ai pas pu jouer le boss avec le lien : écran noir. | 2.1 à 2.3 |
| 4 | Enlève la liste de touches en bas de l'écran. | 3.1 |
| 5 | Je ne peux jamais voir ma carte : il faut un bouton. | 3.3 |
| 6 | Je ne peux pas quitter le jeu : il faut un bouton menu. | 3.2 |
| 7 | Un mode « no clip » pour bouger et tester plus vite. | 3.4 |
| 8 | Avec la batte à clous, le héros donne encore des coups de poing. Une animation par arme. | 4.2 |
| 9 | Frapper doit être plus satisfaisant, et il faut pouvoir frapper **en bougeant**. | 4.1, 4.3 |
| 10 | Les animations dans le jeu, c'est important. | 4.2, 4.4 |
| 11 | Pas toutes les créatures doivent attaquer tout de suite, et pas trop en même temps. Certaines se promènent ; si tu les attaques, elles répliquent **ou** se sauvent, selon la créature. | 5 |
| 12 | Trop de vide. Autour du château et de la forêt c'est correct ; plus loin, plus rien, juste des chemins. Le vide doit être **vraiment rare**. | 6 |
| 13 | Pas assez de créatures et d'animaux, rien dans les buissons. Plus de forêt, plus rempli, *overcrowded*. | 5.4, 6 |
| 14 | Pas assez de choses à faire. | 6.5 |
| 15 | Les montagnes sont juste de hauts murs : des détails, que ce soit le fun à regarder. | 7 |
| 16 | Inspire-toi **vraiment** des images que j'ai envoyées. Dark fantasy, un peu *liminal space*, du mauve un peu partout. | 8 |
| 17 | Beaucoup de bâtiments où on ne peut pas entrer, alors que je l'avais demandé. | 9 |
| 18 | Fouiller dans les bacs de linge doit être une roulette, avec l'animation de la roulette. | 10 |
| 19 | Les deux guides dark fantasy collés dans le message : prends ce qui est important pour nous. Regarde des vidéos. | 11 |
| 20 | La grotte n'est pas trop sombre, finalement. « Ça a l'air de passer. » **N'y touche pas.** | 8.1 |

---

## 1. L'ordre du travail

**Un lot à la fois, dans cet ordre.** Un lot est fini quand sa liste « Fini quand » est vraie. Ensuite : pousser sur `main`, dire à Patrick quoi essayer avec un lien direct, et passer au suivant.

| Lot | Quoi | Pourquoi dans cet ordre |
|---|---|---|
| **A** | Les bogues (section 2) | Tant que ça coupe, rien d'autre ne compte |
| **B** | Menu, carte, no clip, écran propre (section 3) | Le no clip et la carte font gagner du temps à tout le monde pour tester la suite |
| **C** | Le combat (section 4) et les créatures (section 5) | C'est ce qu'on fait le plus dans le jeu |
| **D** | La lumière (section 8.1) | Un petit changement, un effet énorme. À faire avant de remplir, pour voir ce qu'on place |
| **E** | Remplir le monde (section 6) et les montagnes (section 7) | Le plus gros morceau. Une zone à la fois |
| **F** | La roulette (section 10), puis les intérieurs (section 9) | Des pièces séparées, faciles à livrer une par une |
| **G** | Le reste du look (sections 8.2 à 8.5) | En continu, zone par zone |

**La règle de fond** : mieux vaut **une zone pleine et belle** que cinq zones à moitié faites. N'agrandis pas la carte et n'ajoute pas de nouveau système avant la fin du lot E.

---

## 2. LOT A : les bogues

### 2.1 L'image noire quand la résolution change. **Cause trouvée, correction testée** [MESURÉ]

- **Le problème** : `dynRes()` change la taille du canvas **après** le dessin. Changer la taille efface le canvas, donc une image noire s'affiche à chaque fois. Au démarrage, la résolution change plusieurs fois en quelques secondes : c'est une des « coupures » que Patrick voit.
- **La preuve** : en forçant 14 changements après le dessin, on compte 14 images noires. Avec les mêmes 14 changements avant le dessin : 0.
- **La correction**, `src/09_main.js`, dans `loop()` (ligne 88) :

```js
// AVANT
  composer.render(); if(!GAME.hold) dynRes(raw);
// APRÈS
  if(!GAME.hold) dynRes(raw);   // BEFORE drawing : a new size wipes the canvas
  composer.render();
```

### 2.2 L'écran qui fige ou reste noir au premier clic. **Cause trouvée, correction testée** [MESURÉ]

- **Le problème** : avec un lien direct (`?play`, `?play&king`…), la musique démarre avant que le navigateur permette le son. La piste n'a donc pas de sortie audio (`MUSIC.cur.g` est vide). Au premier clic, le son s'allume et `connect(null)` lance une erreur **à chaque image**. Comme `tick()` plante avant le dessin, l'écran ne se met plus à jour.
- **La correction**, `src/40b_music.js`, dans `musicTick` (ligne 80) :

```js
// AVANT
  if(!MUSIC.cur||MUSIC.cur.name!==want) musStart(want);
// APRÈS
  if(!MUSIC.cur||MUSIC.cur.name!==want||AC&&!MUSIC.cur.g) musStart(want);
```

Après ces deux corrections : **0 image noire sur 484** en jeu normal et **0 sur 579** dans le combat du roi, filmé à la taille d'écran de Patrick. Les 11 liens directs essayés démarrent sans erreur et le héros marche.

> **Note** : ces corrections sont déjà faites et testées dans la copie de Patrick, avec 8 choix répondus par Patrick (caméra à la souris sans cliquer, nom du joueur sur l'écran titre, etc.). **Regarde d'abord si elles sont déjà sur `main`** avant de les refaire. Le lien du boss que Patrick a essayé avait en plus un bogue à nous (le champ du nom gardait le clavier) ; il est corrigé dans sa copie et n'a jamais été sur `main`.

### 2.3 Une erreur ne doit plus jamais éteindre l'écran [PROPOSÉ]

Presque tous les systèmes sont accrochés les uns aux autres par des enrobages de `updateLights`. Une seule erreur n'importe où arrête donc tout l'affichage. Il faut un filet :

```js
let tickErr=0, lastTickErr=null;
function loop(){ requestAnimationFrame(loop); const raw=Math.min(clock.getDelta(),.05);
  if(!GAME.hold){ try{ tick(raw); tickErr=0; }
    catch(e){ if(++tickErr===1||tickErr%300===0) console.error('[SDF] tick',e); lastTickErr=e; } }
  if(!GAME.hold) dynRes(raw);
  composer.render(); /* … */ }
```

- Le filet **ne doit pas cacher** les erreurs : en mode test (`?dev`), afficher un petit point rouge en haut de l'écran et le message de la dernière erreur.
- Mieux encore : un `try/catch` **par système** (créatures, musique, météo, interface), pour qu'un système en panne n'arrête pas les autres.
- Gérer aussi `webglcontextlost` / `webglcontextrestored` : si la carte graphique lâche, afficher « The picture was lost. Press R to reload » au lieu d'un écran noir muet.

### 2.4 La caméra collée dans un arbre ou un mur [MESURÉ, cause partielle]

- **Vu** : dans le Blood Quarter, l'écran est devenu noir à 96 % pendant environ une seconde, avec des surfaces noires collées sur la caméra. On n'a pas pu refaire exactement le même cas.
- **Dans le code** : `insideSolid()` (`src/04_town.js:16`) ignore tous les petits solides (`s.r<1.3`), donc **tous les troncs**, et `addSolid()` leur donne 2,5 m de haut alors que la caméra passe à environ 3,4 m. La caméra peut donc entrer dans un tronc : 0,7 à 1,9 % des angles en ville, dans Blackwood, la Random Forest, le Blood Quarter et les Whitepeaks ; presque zéro sur la Moor et dans la Mire (calculé sur 4 800 angles par zone). Les branches et le feuillage bouchent aussi la vue.
- **Pourquoi c'est urgent** : on va ajouter beaucoup d'arbres (section 6). Sans correction, ça va empirer.
- **Quoi faire** [PROPOSÉ] :
  1. **Fondu par tramage près de la caméra** pour les arbres, feuillages, rochers, murs et créatures : dans le shader, jeter les pixels selon une trame Bayer quand ils sont à moins de 2,2 m de la caméra (tout visible à 2,2 m, invisible à 0,8 m). C'est dans le style PS2 et ça règle tous les cas d'un coup. Attention : `ps2Mat()` (`src/12_look.js`) laisse de côté les matériaux qui ont déjà un `onBeforeCompile`.
  2. Les gros solides (murs, maisons) continuent de rapprocher la caméra comme aujourd'hui.
  3. Repousser la caméra hors d'un tronc ne suffit pas tout seul : on l'a essayé et le feuillage bouchait encore la vue.

### 2.5 Tomber dans un trou [PATRICK]

**La règle** : tomber dans un trou tue, **ou** on ne peut pas tomber dedans. Jamais pris.

**Les trous trouvés** [MESURÉ] (en calculant où le héros peut marcher et d'où il ne peut plus ressortir) :

| Où (x, z) | Quoi | À faire |
|---|---|---|
| (−820, −178) et (−784, −238) | L'anneau autour du Pic, sous Summit Road, fond à environ 37 m, environ 0,45 ha chacun. **Confirmé : on reste pris**, presque noir, le froid te ronge | **Mortel** |
| Le grand trou de l'Underground, x de −960 à −670, z de −180 à 130 | Ouvert sur le ciel, **aucune barrière** : on tombe dedans en marchant dans le vide | Une crête de rochers tout autour, sauf aux 3 entrées. Dedans, mortel |
| (−902, 54), (−880, −46), (−942, 6) | Les Black Pits, fond à −40 m. Le jeu te ramène déjà sous −6 m avec −60 de vie (`ugTick`, `src/24_underground.js:160`), mais certaines parties peuvent te retenir | Mortel partout sous −6 m |
| (−1230, −174), (−1076, −130), (−1090, −100), (−1082, −106) | Quatre creux dans les Whitepeaks, 16 à 148 m² | Trop petits pour être mortels : **remplir** le terrain ou faire une pente de 35° |

**Comment la mort par chute se passe** [PROPOSÉ] : le héros tombe, la caméra reste en haut et le regarde disparaître, cri qui s'éloigne, l'écran passe au noir en 0,6 s, « YOU FELL », puis réveil comme une mort normale. Dans l'eau profonde : remous, bulles, « YOU DROWNED ».

**Les deux filets de sécurité**
- Une zone `KILL_ZONES` dans `data/` (boîte + hauteur) : facile à compléter quand on trouve un nouveau trou.
- Un bouton **UNSTUCK** dans le menu (section 3.2) : ramène le héros à sa dernière cabane ou au dernier chemin.

**Attention, un piège trouvé dans le code** : n'utilise pas `player.safe` tel quel. Il s'enregistre toutes les 30 étapes partout où le sol n'est pas sous l'eau (`src/10_combat.js:173`), **donc aussi au fond d'un trou** : le héros reviendrait au même endroit. Enregistre plutôt un point quand il marche sur un chemin, dans une zone nommée, hors des `KILL_ZONES`.

### 2.6 Les autres bogues connus

- Dans `BUGS.md` : **20** (scène 4, caméra au-dessus du toit), **21** (scène 5, la lumière verte cache le Forest King), **22** (scène 11, caméra dans la neige), **23** (salle du trône trop sombre, voir 8.1), **25** (« LEVEL 1 » par-dessus la barre de vie), **26** (enlever `?w8eval=` avant de mettre le jeu en ligne), **27** (`?king` tout seul attend le départ).
- **L'écran titre ment pendant le chargement** [MESURÉ] : le jeu prend environ 10 secondes à charger, mais le bouton BEGIN est déjà là. Si tu cliques, il ne se passe rien. Afficher « LOADING… » avec une barre, et montrer BEGIN seulement quand le jeu est prêt.
- **Le nom des zones est faux** (`zoneName`, `src/07_ui.js:60`) : le vide entre les biomes s'appelle « THE GLIMMERHOLLOW », et le bout de terre près des Ruines (x −950, z −1235) s'appelle « BLACKWOOD ».
- **Le roi** : avec l'équipement de test, le héros passe de 785 de vie à mort en environ 9 secondes sans bouger. Quand il se réveille au Tower Stair, 2 gardes l'attaquent tout de suite. Laisser **5 secondes de paix** à chaque réveil.

### Fini quand (lot A)

- [ ] 10 minutes de jeu filmées : **0 image noire**, 0 erreur dans la console.
- [ ] Chaque lien direct (`?play`, `?play&king`, `?play&king2`, `?play&castle`, `?scene=1` à `13`) démarre, le héros marche, aucune erreur.
- [ ] Le combat du roi est joué **pour vrai** du début à la fin : phase 1, l'effondrement, phase 2, victoire. (On ne l'a pas vérifié au complet : on a vérifié les deux phases séparément, les coups, la mort et le réveil.)
- [ ] Marcher dans chaque trou du tableau : on meurt ou on ne peut pas y entrer. Jamais pris.
- [ ] Faire planter exprès un système (`throw` dans la musique) : l'image continue.

---

## 3. LOT B : l'écran, le menu, la carte, le no clip

### 3.1 Enlever la liste de touches [PATRICK]

- Supprimer `<div id="help">` (`index.html:111`) et tout ce qui l'affiche.
- Sur l'écran titre, enlever aussi la rangée `.keys` (`index.html:127`) : les touches vont dans le menu, page CONTROLS.
- **Pendant le jeu, seulement des indices au bon moment** : « E · Open » devant une porte, et les 5 premières actions apprises une seule fois (bouger, frapper, rouler, utiliser, carte), une à la fois, 4 secondes, puis jamais plus.
- Enlever aussi le compteur d'images (`#fps`) hors du mode `?dev`.
- **Toujours visible** : seulement la mini-carte et l'argent (déjà décidé, 16.9). La vie et l'endurance : en combat ou quand elles ne sont pas pleines.

### 3.2 Le menu (touche Esc) [PATRICK]

**Esc met le jeu en pause** et ouvre un menu. Le style est déjà décrit en 16.9 : toile de jute sombre, bords cousus, titres en Times étiré.

| Bouton | Ce qu'il fait |
|---|---|
| **RESUME** | Retour au jeu. La souris reprend la caméra |
| **MAP** | La carte (3.3) |
| **JOURNAL** | Les buts en cours |
| **CONTROLS** | Toutes les touches. C'est ici que va la liste enlevée en 3.1 |
| **SETTINGS** | Volume (musique, effets), vitesse de la souris, inverser l'axe vertical, **luminosité**, secousses de l'écran, image PS2 448 lignes |
| **UNSTUCK** | Te ramène à ta dernière cabane ou au dernier chemin, après une confirmation (voir le piège en 2.5) |
| **NO CLIP** | Seulement en mode test (3.4) |
| **QUIT TO TITLE** | « Are you sure? », puis retour à l'écran titre |

**Attention, un piège du navigateur** : quand la souris est prise par le jeu (*pointer lock*), **Esc la libère et le jeu ne reçoit pas toujours la touche**. Il faut donc ouvrir le menu aussi quand `pointerlockchange` dit que la souris est perdue et que ce n'est pas le jeu qui l'a lâchée (dialogue, couture, boutique, carte, scène). Dans la copie de Patrick, `ML` (`src/10_combat.js`) fait déjà la différence avec `ML.freed`.

**Un petit bouton ☰ toujours visible**, en haut à droite, pour quelqu'un qui ne connaît pas la touche.

**Quitter sans perdre sa partie** : la sauvegarde n'existe pas encore (E5-13, section 18.6 du document). Sans elle, quitter efface tout. Le minimum [PROPOSÉ] : une sauvegarde automatique dans `localStorage` toutes les 60 secondes et à chaque nuit, achat et mission finie, avec **CONTINUE** et **NEW GAME** sur l'écran titre. Tant que ce n'est pas fait, le bouton quitter doit le dire : « Your game is not saved yet. »

### 3.3 La carte (touche Tab) [PATRICK]

- **Tab** ouvre la carte en plein écran (déjà proposé en 16.9). **Et un vrai bouton** : la mini-carte est cliquable, avec « MAP · Tab » écrit dessous.
- Tout existe déjà pour la dessiner : `mapBase` (`src/07_ui.js:28`) et `showStoryMap` (`src/40c_scenes.js:224`).
- **Le look** : une carte peinte sur du vieux papier, avec des taches, des coins brûlés et de petits dessins (tours, arbres, crânes). Pas une photo de satellite.
- **Dessus** : toi (une flèche qui montre où tu regardes), le nom des zones visitées, les routes, tes cabanes, les téléporteurs (points bleus), les marchands déjà rencontrés, les lieux découverts. Les zones jamais visitées restent noires, avec juste leur silhouette.
- **Pas de flèche de quête** (déjà décidé, 00.11). Mais les lieux dont un personnage t'a parlé peuvent avoir un « ? ».
- Molette = zoom, glisser = bouger. Le jeu est en pause.
- Tab ferme déjà l'inventaire, la boutique et le Land Office (`16c`, `16d`, `18`) : garder ça.

### 3.4 Le mode « no clip » [PATRICK]

Pour voler partout et tester vite.

| Quoi | Comment [PROPOSÉ] |
|---|---|
| L'allumer | **N**, ou le bouton du menu (la touche est libre) |
| Voler | WASD suit la caméra, **Space** monte, **Q** descend |
| Vitesse | 20 m/s ; **Shift** 60 m/s ; la molette la règle |
| Ce qui s'arrête | Les collisions, la gravité, les dégâts, le froid, l'attention des créatures, la barrière du garde |
| À l'écran | « NO CLIP », x / y / z, le nom de la zone, les images par seconde |
| La carte | Tout est découvert, et **un clic sur la carte t'y téléporte**. C'est le plus utile de tout |
| L'éteindre | N encore : le héros se pose sur le sol. Au-dessus d'un trou : sur le chemin le plus proche |

Trois outils de plus dans le même mode : **K** tue les créatures à 20 m, **L** te donne la vie pleine, **T** change l'heure (existe déjà).
Pour l'instant, toujours disponible (c'est Patrick qui teste). Avant de mettre le jeu en ligne : seulement avec `?dev`.

### Fini quand (lot B)

- [ ] On joue 5 minutes sans voir une seule liste de touches.
- [ ] Esc ouvre le menu **à tous les coups**, souris prise ou non, et pendant un combat.
- [ ] Quelqu'un qui n'a jamais joué trouve la carte et le bouton quitter en moins de 10 secondes, sans aide.
- [ ] Avec le no clip et la carte, on va du château au sommet du Pic en moins de 15 secondes.

---

## 4. LOT C : le combat

### 4.1 Frapper en bougeant [PATRICK]. **Testé, ça tient en une ligne** [MESURÉ]

Aujourd'hui, un coup te plante sur place : 0,05 m parcouru pendant un coup de Nail Club. La cause : dans `stepPlayer()` (`src/10_combat.js:134`), la branche `'atk'` ne donne jamais de vitesse (`want` reste à 0).

**La correction essayée** : ajouter une ligne au début de la branche `'atk'`.

```js
else if(player.st==='atk'){ const f=player.f, P=player.swing.P||PUNCH;
  { const W=weaponDef(S.weapon), pc=CB.attack_move_pct[W?W.family:'fists']??60;
    if(ml>0) want=MV.walk_mps*heroSpeedPct()/100*pc/100; }
```

et dans `data/combat.json` :

```json
"attack_move_pct": { "fists": 75, "short_blades": 75, "whip": 65, "spears": 60, "ranged": 60, "heavy": 50 }
```

**Résultat** : 2,16 m parcourus pendant un coup de Nail Club et 1,60 m avec les poings. Les jambes marchent et les bras frappent en même temps : les deux couches d'animation existent déjà (`_lo` et `_up` dans `src/03c_human.js`).

**À compléter**
- **Le coup lancé en courant** : il garde l'élan. Un bond de 1,5 m vers l'avant, dégâts × 1,2, la caméra recule un peu.
- **Le coup chargé** (`'charge'`, ligne 142) : on peut marcher à 40 % pendant qu'on charge.
- **Tourner pendant le coup** : permis au complet pendant l'élan, puis à 30 % de la vitesse normale.
- **L'aide à viser** : si une créature est à moins de 35° devant et à portée + 1 m, le héros se tourne vers elle au départ du coup (12 images). Jamais plus loin : il faut encore viser.
- La roulade continue d'annuler la fin d'un coup.

### 4.2 Une animation par famille d'armes [PATRICK]

**Pourquoi la batte donne des coups de poing** [MESURÉ] : dans `src/03c_human.js:229`, le coup est choisi **une seule fois, à la création du personnage** : `o.fist ? 'Punch_Jab_up' : 'Sword_Attack_up'`. Le héros est toujours « poing ». Changer d'arme change la portée, la vitesse et l'objet dans sa main (`holdWeapon`, `src/16d_weapons.js`), mais jamais l'animation.

**À faire** : un dictionnaire d'animations par famille, choisi dans `holdWeapon()`, avec un clip différent pour chaque coup de l'enchaînement.

| Famille | Les armes | Le mouvement à voir | D'où le prendre |
|---|---|---|---|
| **fists** | Bare Fists, Scrap Knuckles, Rune knuckles | Gauche, droite, crochet. Garde haute au repos | `Punch_Jab` (on l'a) + `Punch_Cross` (gratuit, dans le pack) + un crochet à faire |
| **short_blades** | Rusty Knife, Machete, Chitin Dagger, Reed Sickle, Ice Pick, Blood Blade… | Taille à droite, revers à gauche, estoc avec un pas | `Sword_Attack` accéléré, son miroir, et un estoc à faire |
| **heavy** | **Nail Club**, Goblin Hatchet, Bog Axe, Chitin Mace, Ironroot Hammer, Frost Mace, Sawaxe, Elder's Axe | **À deux mains.** 1 : grand coup de batte de droite à gauche, les hanches tournent. 2 : du haut vers le bas, jusqu'au sol. On sent le poids : long élan, coup très rapide, l'arme traîne après | À faire. Au repos, la batte sur l'épaule |
| **spears** | Hunting Spear, Harpoon, Spore Staff, Shock Lance | Deux estocs rapides, puis un grand balayage. Les deux mains sur le manche | À faire |
| **whip** | Cloud Whip | Le bras lance, le fouet suit en retard et claque au bout | Le bras : `Sword_Attack` modifié. Le fouet : une chaîne de 10 morceaux animée par le code |
| **ranged** | Crossbow, Motor Crossbow, Nail Gun, Deathspitter | Viser, tirer avec recul, recharger | `Pistol_Aim`, `Pistol_Shoot`, `Pistol_Reload` (gratuits, dans le pack) |

- **Le pack** : Universal Animation Library de Quaternius (CC0), dans la Release « packs-sources » du dépôt. Le script d'export : `outils/blender/hum_export.py`. Il contient aussi : `Hit_Head`, `Jump_Start/Loop/Land`, `PickUp_Table`, `Crouch_*`, `Fixing_Kneeling`, `Push_Loop`, `Spell_Simple_*`, `Swim_*`, `Dance_Loop`.
- **Ce que le pack n'a pas** : un coup à deux mains, une lance, un fouet. À faire dans Blender sur le même squelette (ton côté a Blender). En attendant, des poses calées par le code (4 poses clés, mélangées) valent mieux que le coup de poing.
- **Le rythme** [PROPOSÉ] : pour le joueur, l'élan est **court** (les poings et lames : 6 à 9 images ; les armes lourdes : 14 à 18), le coup lui-même dure **4 à 8 images**, et la fin se coupe par une roulade. Pour les ennemis, c'est l'inverse : l'élan est **long**, pour qu'on ait le temps de réagir.
- **La hitbox suit la lame** : lancer des rayons entre la position de la lame à l'image d'avant et maintenant (la base, le milieu et la pointe). Ce qu'on voit toucher touche.

### 4.3 Que ça fasse du bien de frapper [PATRICK]

Le jeu a déjà un arrêt sur image, des étincelles, un flash et une secousse. Ce qui manque [PROPOSÉ] :

| Effet | Le détail |
|---|---|
| **Les deux figent** | L'arrêt sur image gèle le héros **et** la créature touchée. Poings 3 images, lames 4, lourd 7, coup critique 9. Le reste du monde continue au ralenti |
| **La traînée de l'arme** | Une bande courbe derrière la lame (additive, 6 images), mauve pâle. Elle prend la couleur de l'arme (bleu glace, vert, rouge) |
| **La réaction** | La créature se plie **dans le sens du coup**, recule (lames 0,4 m, lourd 1,5 m), puis chancelle. Flash blanc de 2 images, pas plus |
| **La matière** | Chair : sang sombre et bruit mat. Os : éclats. Pierre : étincelles. Champignon : spores. Arbre ou mur : étincelle et le coup rebondit |
| **Le son, en 3 couches** | L'air (au départ), le choc (à l'impact), le corps (après). 3 versions de chaque, la hauteur varie de ± 8 % |
| **La caméra** | Une petite poussée **dans le sens du coup** (pas une secousse au hasard), réglable dans SETTINGS |
| **La mort** | Le dernier coup ralentit 0,15 s. Les petites sont projetées, les grosses tombent à genoux d'abord |
| **Le sol se souvient** | Des taches de sang qui restent 60 secondes (des plans plats, 64 au maximum) |

### 4.4 Les autres animations qui manquent

Par ordre d'importance [PROPOSÉ] : recevoir un coup de face et de dos ; sauter et atterrir (aujourd'hui le héros fige une foulée de course) ; ramasser ; ouvrir une porte ; fouiller un bac ; coudre à la machine ; s'asseoir au feu ; boire ; mourir ; s'arrêter quand on court ; marcher blessé sous 20 % de vie ; frissonner dans la neige.

**Les créatures aussi** : chacune a besoin au minimum d'un repos vivant (respirer, sentir, se gratter), d'une marche, d'une course, d'une annonce d'attaque **qu'on lit de loin**, d'un coup, d'une réaction et d'une mort.

### Fini quand (combat)

- [ ] On traverse un groupe de 3 créatures en frappant, sans jamais s'arrêter de bouger.
- [ ] Sur une vidéo **sans le son**, on devine la famille de l'arme juste au mouvement.
- [ ] Sur une vidéo **sans l'image**, on entend la différence entre la chair, l'os et la pierre.
- [ ] Le Nail Club a l'air lourd et fait plaisir. C'est l'arme de référence : Patrick l'a nommée.

---

## 5. LOT C (suite) : les créatures

### 5.1 Ce qui se passe aujourd'hui [MESURÉ]

Le héros a été placé à 7 m de chaque créature, sans bouger, pendant 5 secondes :
- **40 sortes attaquent à vue**, même la fourmi ouvrière que le document dit passive.
- **1 seule se sauve** : le cerf.
- **Jusqu'à 5 attaquent en même temps** dans la Random Forest, 3 sur la Moor.

### 5.2 Les quatre tempéraments [PATRICK pour l'idée, PROPOSÉ pour les détails]

Chaque créature reçoit un champ `temper` dans `data/` :

| Tempérament | Quand elle te voit | Quand tu la frappes |
|---|---|---|
| **hostile** | Elle t'annonce (cri, posture), puis attaque | Elle attaque |
| **territorial** | Elle t'avertit : elle se dresse, grogne, gratte le sol pendant 2,5 s. Elle attaque seulement si tu restes ou si tu avances | Elle attaque |
| **neutral** | Elle te regarde une seconde, puis continue sa vie | Elle **se défend**, jusqu'à ce que tu sois à 25 m ou 12 secondes sans coup |
| **shy** | Elle se sauve si tu cours, ou si tu es à moins de 6 m | Elle **se sauve**, et prévient les autres de sa sorte |

**La répartition de départ**

| Tempérament | Les créatures |
|---|---|
| **hostile** | hound (la nuit), goblin, straydog (la nuit), drownedreeve, bigstew, mosquitoswarm, bleeder, khemwarrior, khemwarlord, ratforeman, icewraith, harvester, rustedsentinel, prowler (embusqué), soldierant (si la fourmilière est attaquée ou à moins de 5 m) |
| **territorial** | rfwolf (en meute), rfbear, rfboar, greatcap, imp, brute, crystalcrawler, greatborer, mireguard, dwarfapprentice, frostmagehaldis, summitwarden, millgrinder, wingguard, crystalrider |
| **neutral** | workerant, rfant, oxtoad, giantleech, minerrat, scuttler, madgoat, shroomseer, sporehuffer, glaciertortoise, stoneshepherd, snowmaw, megaknot, mitt |
| **shy** | rfdeer, puffcapglider, shiverling, caverat, bloodcrow (revient te voler quand tu es blessé), stoneeagle, sporeling, hound et straydog (le jour) |

**L'équilibre par biome** [PROPOSÉ] : dans les zones calmes (Glimmerhollow, Blackwood, Random Forest, Moor), **au moins 6 individus sur 10** sont neutres ou peureux. Dans les zones dangereuses (Blood Quarter, Underground, Frostmage Spire), au moins 3 sur 10. Les boss ne changent pas.

### 5.3 Jamais trop en même temps [PATRICK]

Un système de **jetons d'attaque** [PROPOSÉ] :
- **2 créatures au maximum** attaquent de près en même temps, plus **1** de loin. Dans le Blood Quarter : 3 + 1.
- Les autres qui te veulent **tournent autour de toi** à 5 à 7 m, chacune à une distance et un angle différents (sinon elles font un cercle parfait et se cognent), feintent, grognent, et attendent leur tour.
- Après un coup, une créature rend son jeton et recule 1,5 à 3 secondes.
- **4 au maximum** te poursuivent. Les autres abandonnent et retournent chez elles.
- Aucune ne te remarque pendant les **5 secondes** après un réveil, un téléporteur ou la sortie d'un bâtiment.
- Un hostile hors de l'écran doit faire un son avant d'attaquer. Jamais un coup dans le dos en silence.

**Pour contourner sans se cogner** : chaque créature note 12 directions (l'intérêt d'y aller, le danger) et prend la meilleure qui est libre, au lieu de foncer en ligne droite.

### 5.4 Un monde vivant [PATRICK : « plus d'animaux », « rien dans les buissons »]

**A. La petite vie (sans combat)** [PROPOSÉ]. Des centaines de petites bêtes qui coûtent presque rien (instanciées, une animation dans le shader, pas de collisions), qui apparaissent entre 25 et 80 m du joueur et disparaissent derrière lui :

| Biome | La petite vie |
|---|---|
| Dunmere | Rats qui filent sous les portes, corbeaux sur les toits qui s'envolent d'un coup, chats maigres aux fenêtres, mouches sur les ordures |
| Glimmerhollow | Papillons de nuit qui brillent, méduses qui flottent entre les champignons, escargots à coquille de cristal, spores |
| Blackwood | Lucioles, chouettes (deux yeux qui s'allument), lièvres noirs, corbeaux, renards qui te regardent de loin |
| The Moor | Moutons sales à laine emmêlée, busards qui tournent, fourmis en file, criquets qui s'arrêtent quand tu approches |
| The Mire | Grenouilles qui sautent à l'eau, libellules, yeux à la surface, hérons immobiles |
| Random Forest | Écureuils, cerfs au loin, pics, champignons qui marchent |
| Blood Quarter | Corneilles, vers rouges qui rentrent dans le sol, mouches |
| Whitepeaks | Lièvres blancs, aigles, poissons pâles sous la glace |
| Underground | Chauves-souris par nuages, cloportes lumineux |
| Ruins | Corbeaux de métal, rats, un drone perdu qui répète un mot |

**B. Les buissons cachent quelque chose.** 1 buisson sur 4 réagit quand tu passes à 2 m : un oiseau s'envole, un lièvre part, deux yeux s'éteignent. 1 sur 25 cache une vraie rencontre, une pièce de monnaie ou un bout de tissu.

**C. Elles vivent entre elles.** Les loups chassent le cerf. Les rats mangent les restes. Les fourmis transportent une proie. Les goblins se chicanent autour d'un feu. **Le joueur doit pouvoir s'asseoir et juste regarder.**

**D. La quantité.** Les bons exemples sont déjà dans le jeu [MESURÉ] : Random Forest 7,3 créatures à l'hectare, Whitepeaks 6,4, Mire 4,6. **La cible : 5 à 8 à l'hectare en forêt, 3 à 5 en terrain ouvert**, plus 60 à 150 petites bêtes autour du joueur.

### Fini quand (créatures)

- [ ] Dans la Random Forest, marcher 3 minutes sans frapper : on voit au moins 15 bêtes, et au plus 3 attaquent.
- [ ] Frapper un oxtoad : il se défend. Frapper un cerf : il se sauve. S'approcher d'un ours : il avertit avant.
- [ ] Debout au milieu de 8 créatures hostiles, jamais plus de 2 coups de près en même temps.
- [ ] Nulle part on ne marche 20 secondes sans rien voir de vivant.

---

## 6. LOT E : remplir le monde

### 6.1 Le problème, en image [MESURÉ]

![La carte du vide](retour_2026-12-15/carte_du_vide.png)

**Rouge = rien** (aucun objet de plus de 60 cm à environ 15 m). Doré = seulement de petites choses. Vert = rempli. Points blancs = créatures. Échelle : 4 pixels = 10 m. En haut à gauche de l'image : x = −1380, z = −1380.

**Ce que la carte montre** : les biomes sont des rectangles pleins posés dans le vide. **Le vide est entre eux**, exactement ce que Patrick décrit. Sur 238 hectares, **36 % sont vides** et 40 % n'ont ni arbre ni mur.

| Zone | Surface | Vide | Créatures à l'hectare |
|---|---|---|---|
| « THE GLIMMERHOLLOW » (surtout le vide entre les biomes) | 54 ha | **80 %** | **0,9** |
| BLACKWOOD | 45 ha | **51 %** | **0,6** |
| THE RUINS | 8,3 ha | **76 %** | 1,1 |
| THE OLD FIELDS | 1,4 ha | **94 %** | 1,4 |
| THE MOOR | 15 ha | 43 % | 1,8 |
| THE SOUTH DOWNS | 5,9 ha | 26 % | **0** |
| THE OLD ROAD | 2,3 ha | 31 % | **0** |
| SUMMIT ROAD, FOOT OF THE PEAK, CLIFFS, FROZEN LAKE | 4 ha | environ 31 % | 0 à 3,8 |
| *Les bons exemples* : RANDOM FOREST, MIRE, BLOOD QUARTER, WHITEPEAKS | 68 ha | 0 % | 4,1 à 7,3 |

Le document de design le disait déjà (00.8) : **« Une marche ne doit jamais être vide. »**

### 6.2 Les vides à remplir, dans l'ordre

Coordonnées en mètres dans le jeu (x, z). Le contenu est [PROPOSÉ] ; garde les lieux déjà décidés où ils sont.

| Ordre | Rectangle | Surface | Pourquoi d'abord, et quoi mettre |
|---|---|---|---|
| **1** | x −500 à −220, z −260 à −120 | 3,9 ha | **La toute première marche du jeu**, de ta grotte au château. C'est la première impression. Une vallée de champignons mauves géants qui se referme en tunnel, des cristaux, une charrette renversée, un pendu en lanterne, puis le château qui apparaît d'un coup entre deux chapeaux |
| **2** | x −580 à 50, z −450 à −260 | **12 ha** | Le plus gros trou, au centre. Le vrai Glimmerhollow profond : forêt de champignons de 4 à 14 m, mares lumineuses, ruines avalées, un escalier qui ne mène nulle part |
| **3** | x −570 à −360, z −20 à 180 | 4,2 ha | Le pied de la chaîne : éboulis, grottes fermées, mine abandonnée, rails, campement de mineurs |
| **4** | x −230 à 110, z −490 à −450 et x 160 à 250, z −450 à −250 | 3,2 ha | L'orée de Blackwood et les bords du chemin de sortie : un mur d'arbres noirs, des pancartes, des tombes, des feux éteints |
| **5** | Tout BLACKWOOD : x −300 à 280, z −810 à −525 | 45 ha, 51 % vide | **Doubler les arbres**, ajouter le sous-bois (ronces, fougères noires, racines), des sentiers, 4 clairières avec chacune une scène |
| **6** | x −610 à −320, z −600 à −450 | 4,3 ha | Prolonger la Random Forest jusqu'à Blackwood, avec le ruisseau noir |
| **7** | x −1190 à −700, z −1300 à −1170 | 6,4 ha | Entre la Random Forest, la Mire et les Ruines : pylônes tordus dans les arbres, béton, lianes |
| **8** | THE RUINS : x −1340 à −985, z −1290 à −790 | 8,3 ha, 76 % vide | Façades écroulées, autobus rouillés, antennes, fougères, flaques. Une ville morte, pas un champ |
| **9** | THE MOOR : x −118 à 330, z −1340 à −834 | 15 ha | Reste **ouverte**, mais jamais nue : bruyère, pierres levées, murets, ossements géants, moulins, moutons |
| **10** | Les bandes du bord : x −1360 à −570, z 150 à 180 ; x −700 à −110, z −1300 à −1270 ; x −1360 à −1270, z −1210 à −980 | 6,2 ha | Falaises, épaves, rochers. Le bord du monde doit avoir l'air voulu |

Ne pas remplir : le gouffre sous Summit Road (x −930 à −770, z −240 à −120), qui doit rester un gouffre (mortel, voir 2.5).

### 6.3 La recette d'une zone pleine [PROPOSÉ]

**La meilleure recette existe déjà** : celle de la Random Forest (`src/23_rforest.js`, à partir de la ligne 24). Une grille de 8 m avec un décalage au hasard, un bruit pour faire des bosquets, et des clairières choisies. Réutilise-la partout, avec les objets de chaque biome.

**Cinq couches, toujours les cinq :**

| Couche | Quoi | Combien à l'hectare (forêt / ouvert) |
|---|---|---|
| **1. Les géants** | Arbre énorme, champignon de 14 m, statue, épave, tour : on le voit de loin | 1 à 2 / 1 |
| **2. Le corps** | Arbres, champignons, gros rochers, murs | 90 à 130 / 15 à 30 |
| **3. Le sous-bois** | Buissons, ronces, souches, troncs couchés, fougères | 150 à 250 / 60 à 120 |
| **4. Le sol** | Herbe, feuilles, cailloux, petits champignons, os, flaques, racines | 1 500 à 3 000 / 800 à 1 500 |
| **5. L'histoire** | Les restes de quelqu'un : un sac, une tombe, une chaise face au vide | 4 à 6 / 3 à 4 |

**Les règles**
- **Autour du joueur, toujours** : quelque chose à moins de 3 m, quelque chose entre 5 et 15 m, une silhouette au loin. Trois plans, comme dans les images de Patrick.
- **Du premier plan** : des branches ou des chapeaux qui passent près de la caméra (avec le fondu de la section 2.4, sinon ils bouchent la vue).
- **Des bosquets et des trouées**, jamais un tapis régulier. On doit sentir la main de quelqu'un.
- **Les chemins restent lisibles** : 3 m dégagés, mais serrés par la végétation. On marche **dans** quelque chose, pas **sur** quelque chose.
- **Les biomes se mélangent** sur 40 à 60 m, plus jamais de ligne droite entre deux rectangles.
- **Varier** : au moins 6 modèles par sorte d'arbre, taille de 0,7 à 1,8, penchés jusqu'à 12°.

### 6.4 Un rythme de découvertes [PROPOSÉ]

Une règle connue en design de monde ouvert : quelque chose d'intéressant environ toutes les 40 secondes. Patrick veut plus dense :
- **Tous les 40 à 60 m** : un petit détail (des os, une lanterne, une trace, un animal).
- **Tous les 120 à 150 m** : un vrai petit lieu. Entre 30 secondes et 2 minutes à explorer.
- **Tous les 400 m** : un repère qu'on voit de loin et qui donne envie d'y aller.

**30 petits lieux, chacun unique.** On n'en copie aucun deux fois :

> Le puits qui chuchote · la charrette et ses 3 squelettes assis à table · le confessionnal dans la forêt · l'arbre aux souliers · la porte debout toute seule · l'escalier vers rien · le piano mangé par la mousse · la lanterne qui s'éteint quand on approche · le cimetière de poupées de linge · le banc face au gouffre · l'autobus plein de champignons · la cloche sous l'eau · le roi de paille · le bûcher encore chaud · la tente avec une chandelle allumée et personne · la statue qui a changé de position · le miroir dans l'herbe · les 12 chaises en cercle · le pont qui s'arrête au milieu · le moulin qui tourne à l'envers · le loup mort avec un collier royal · la fontaine qui coule noir · l'église sans toit · le nid géant · le mur de visages · le chapiteau effondré · la barque dans un arbre · les empreintes qui montent au mur · la table de couture dehors, l'aiguille encore enfilée · la cabine téléphonique qui sonne

Chacun a **une** chose à prendre, à lire, à entendre ou à affronter. Jamais juste un décor.

### 6.5 Des choses à faire [PATRICK : « j'ai rien à faire »] [PROPOSÉ]

Utilise **ce qui existe déjà** avant d'inventer. Pour que ça arrive tout seul pendant une marche :
1. **Les rencontres au hasard** (une toutes les 2 à 3 minutes) : un marchand attaqué par des loups, un goblin qui te propose un échange louche, un voleur qui part en courant avec un sac, un blessé qui demande un bandage, une procession silencieuse qui traverse la route.
2. **Les contrats** : un tableau au marché avec 3 petites demandes par jour (chasse, tissu rare, livraison, quelqu'un à retrouver).
3. **Les trésors** : des cartes déchirées trouvées dans les bacs, un dessin qui montre un lieu qu'on reconnaît.
4. **La chasse aux tissus** : chaque biome a son tissu, ses créatures qui le donnent et l'heure où on le trouve. Un carnet montre ce qu'il te manque.
5. **Les mini-jeux** qui vont avec le monde : le bras de fer à la taverne, les dés des Sharters, la pêche dans la Mire, la course de cerfs-volants de spores.
6. **Les choix qui coûtent** : relâcher le voleur ou prendre son manteau ; brûler le nid ou le laisser. Les gens s'en souviennent.

### 6.6 Rester à 60 images par seconde

**Aujourd'hui** [MESURÉ], à la taille d'écran de Patrick, en marchant (le jeu baisse déjà sa résolution pour y arriver) :

| Zone | Images par seconde | Résolution gardée | Appels de dessin | Triangles |
|---|---|---|---|---|
| Ville, la nuit | 51 | 0,88 × | 856 | 1,9 M |
| Blackwood | 55 | 0,88 × | 666 | **2,3 M** |
| Vide du centre | 49 | 0,98 × | 736 | 1,2 M |
| Random Forest | 55 | 0,96 × | 669 | 1,6 M |
| Mire | 53 | 0,96 × | 219 | 0,6 M |
| Blood Quarter | 59 | 0,96 × | 369 | 0,8 M |
| Moor | 51 (une image à 181 ms) | 1,26 × | 495 | 0,3 M |

**Il n'y a donc pas de place pour simplement ajouter des objets.** Il faut d'abord en libérer [PROPOSÉ] :
- **Trois niveaux de détail** pour chaque arbre et gros objet : complet jusqu'à 35 m, simple (environ 80 triangles) jusqu'à 90 m, deux plans croisés avec une image au-delà. C'est exactement ce que faisait la PS2.
- **Les ombres** : seulement à moins de 40 m.
- **Découper en cases de 64 m** et cacher les cases derrière la caméra ou au-delà du brouillard (`farCull` le fait déjà par blocs de 192 m : trop gros).
- **Fondre le sol et le sous-bois** de chaque case en 1 ou 2 maillages instanciés par matière.
- **Les créatures à plus de 120 m dorment** : pas de cerveau, pas d'animation, pas de dessin. Aujourd'hui, la boucle de `src/09_main.js:62` appelle les 747 à chaque image ; vérifier lesquelles s'arrêtent vraiment quand elles sont loin.
- **Aucune image de plus de 50 ms** : préparer les shaders au chargement (`renderer.compile`), étaler les créations sur plusieurs images.

**Le budget** : 60 images par seconde à une résolution d'au moins 1 ×, au plus 600 appels de dessin, au plus 1,5 million de triangles.

### Fini quand (monde)

- [ ] La mesure (`retour_2026-12-15/mesurer_le_vide.js`, voir la section 13) donne **moins de 5 % de vide** sur l'île, et aucune zone à plus de 15 %.
- [ ] Faire la route de la grotte au château, puis au Blood Quarter : jamais 10 secondes sans rien de nouveau à regarder.
- [ ] 20 captures prises au hasard sur l'île : **aucune** ne montre une grande surface nue.
- [ ] Le tableau de performance refait : toutes les zones dans le budget.

---

## 7. LOT E (suite) : les montagnes

**Patrick** : les montagnes sont juste de hauts murs. Il faut des détails, que ce soit le fun à regarder.

**La cible** : l'image `biomes/images_gemini/09_The_Whitepeaks.png` (la porte des nains taillée dans la falaise) et `ref_hollow_moon_arena_2026-12-14.png` (les terrasses, les arches, les escaliers).

**Ce qui fait « mur »** aujourd'hui : une pente lisse, une seule texture étirée, une crête droite, rien dessus.

**La recette** [PROPOSÉ], le long de la chaîne (`CHAIN` : de (−560, 280) à (−318, −590)), du Pic (−640, −200) et des falaises :

1. **Casser la pente en étages** : des gradins irréguliers de 4 à 12 m de haut, avec des corniches de 2 à 5 m, au lieu d'une pente unie.
2. **Habiller de vrais rochers** : 8 à 10 gros modèles (dalle, aiguille, surplomb, bloc fendu, arche), instanciés contre la paroi, penchés et enfoncés. Ils cachent le terrain.
3. **Une crête déchirée** : des aiguilles, des cornes, une dent penchée. On doit reconnaître la montagne à sa silhouette. Sur le ciel, jamais plus de 60 m en ligne droite.
4. **De la couleur par couches**, peinte dans les sommets : mousse sombre en bas, roche mauve-gris au milieu, veines de minerai qui brillent un peu, givre en haut. Plus foncé dans les creux.
5. **Projeter la texture sur 3 axes** (*triplanar*) pour qu'elle ne s'étire plus.
6. **Des choses à voir**, au moins une grosse tous les 40 m :
   - une chute d'eau qui tombe dans la brume ;
   - un visage géant sculpté, à moitié effondré, les yeux allumés ;
   - des fenêtres éclairées très haut, où il n'y a pas de porte ;
   - des escaliers taillés qui montent et s'arrêtent ;
   - des chaînes énormes tendues entre deux pics, des cages dessus ;
   - des cordes à linge entre deux falaises, avec des vêtements qui battent au vent ;
   - des arbres morts qui poussent de travers, des nids, des ossements d'une bête trop grande ;
   - une entrée de grotte avec deux torches ;
   - des cristaux mauves qui sortent d'une fissure ;
   - un pont de corde brisé.
7. **De la brume au pied** (3 ou 4 grands plans transparents) et un nuage accroché au sommet : ça donne la taille.
8. **De la vie** : des aigles qui tournent, des cailloux qui tombent, une chèvre sur une corniche impossible.
9. **Trois corniches secrètes** où on peut monter, avec un trésor et un point de vue.

### Fini quand

- [ ] Une capture de chaque côté de la chaîne : on voit au moins 3 choses différentes à regarder, et aucune texture étirée.
- [ ] En silhouette noire sur fond blanc, on reconnaît le Pic, la chaîne et les Whitepeaks.

---

## 8. LOTS D et G : le look

### 8.1 D'abord la lumière : le jeu est **noir**, pas sombre [MESURÉ]

C'est la plus grosse différence entre le jeu et les images de Patrick, et une grande partie de son « c'est juste du vide ».

![À gauche, l'image de Patrick. À droite, le jeu au même endroit](retour_2026-12-15/cible_gauche_jeu_droite.jpg)

| | Part de l'écran presque noire (moins de 24 sur 255) | Lumière moyenne |
|---|---|---|
| **Les 22 images de Patrick** | de 0 à 40 %, la moitié sous 15 % | de 40 à 103 |
| Le jeu : ville, la nuit | **91 %** | 16 |
| Le jeu : pied des montagnes | **99 %** | 12 |
| Le jeu : le vide du centre | **75 %** | 37 |
| Le jeu : Blood Quarter | **74 %** | 20 |
| Le jeu : Blackwood | **60 %** | 41 |
| Le jeu : lac gelé | 9 %, mais **63 % trop clair** (l'image : 14 %) | 140 |

En marchant 22 secondes dans Blackwood au crépuscule, **une image sur trois est noire à plus de 90 %** (112 sur 351). À l'œil, ça ressemble à un écran qui coupe.

**Dark fantasy ne veut pas dire noir.** Dans les images de Patrick, les ombres sont **mauves et bleues et on voit dedans** : les pavés, les racines, les tuiles.

**Les causes dans le code**
- `GradeShader` (`src/00_core.js:61` à `76`) : la teinte des ombres **multiplie** les pixels sombres par une couleur foncée, donc elle les écrase ; et la vignette enlève jusqu'à 55 % de lumière dans les coins.
- Le sol est déjà foncé (couleur × texture), et rien ne relève les ombres.

**Un réglage essayé** (à gauche avant, à droite l'essai) :

![Avant et après le réglage de lumière](retour_2026-12-15/lumiere_avant_gauche_essai_droite.jpg)

| Endroit | Presque noir, avant | Presque noir, essai |
|---|---|---|
| Ville, la nuit | 92 % | 4 % |
| Blackwood | 60 % | 17 % |
| Vide du centre | 75 % | 1 % |
| Moor | 45 % | 2 % |
| Blood Quarter | 70 % | 11 % |

```glsl
// src/00_core.js, GradeShader
// 1. la teinte des ombres : .45 -> .20
c.rgb=mix(c.rgb,c.rgb*tint*1.6,(1.-smoothstep(0.,.35,l))*.20);
// 2. relever les ombres vers le mauve, juste avant la ligne « float n=fract(…) »
c.rgb=mix(c.rgb,pow(max(c.rgb,0.),vec3(.72))*vec3(.62,.56,.74)+vec3(.0035,.002,.007),1.-smoothstep(.0,.30,l));
// 3. l'uniforme vig : .55 -> .35
```
```js
// src/09_main.js, updateTime() : la lumière du ciel × 1,5
hemi.intensity=lerp(D.hemiI,N.hemiI,k)*1.5;
```

**C'est un point de départ, pas la réponse finale.** L'essai est un peu trop égal : il enlève presque tout le noir. **La cible : de 10 à 25 % de l'écran presque noir**, concentré dans les creux et au premier plan, avec des taches de lumière chaude qui percent. Pour y arriver : garder ce relèvement, puis **repeindre de l'ombre** au pied des murs, sous les arbres et dans les creux (couleurs dans les sommets).

À faire aussi :
- **Le lac gelé** et la neige : baisser d'environ 45 %, bleu sombre avec des reflets, pas du blanc.
- **La salle du trône** (bogue 23) : même réglage, plus des chandeliers et la rosace.
- **La grotte de départ** : Patrick dit que sa noirceur passe. Vérifier que le réglage ne la rend pas trop claire.
- **Un réglage de luminosité** dans SETTINGS.

### 8.2 Le mauve, et le côté « liminal » [PATRICK]

**Du mauve un peu partout** : le mauve est la couleur du royaume. Il est dans les ombres, le brouillard, le ciel, les cristaux et les champignons **de tous les biomes**. Chaque biome garde **sa** couleur à lui par-dessus (16.4).

| Rôle | Couleurs [PROPOSÉ] | Part de l'image |
|---|---|---|
| Ombres et brouillard | #1E1430, #2C1E46, #3A2A5A | environ 60 % |
| La couleur du biome | voir 16.4 | environ 25 % |
| La lumière magique | mauve #9A6AFF, rose #E07AFF, cyan #4AE0E0 | environ 10 % |
| La lumière humaine | orange #FFB050, braise #FF7A2A | environ 5 %, **très rare et toujours voulue** |

**Le contraste qui marche partout** : **mauve froid contre orange chaud**. C'est la formule de ses images de Dunmere, de Blackwood et du village de montagne. Le mauve avec du vert donne tout de suite « poison » : à garder pour la Mire.

**« Liminal space »**, notre lecture [PROPOSÉ] : des endroits **presque normaux, mais vides de gens et un peu faux**. Le monde est plein de choses, mais on se sent seul dedans. On le met dans les petits lieux :
- un corridor du château trop long, où toutes les portes sont pareilles ;
- une rue de maisons identiques, toutes les lumières allumées, personne ;
- une salle d'attente avec 40 chaises au milieu des champignons ;
- un escalier roulant arrêté dans les Ruines, un néon qui bourdonne ;
- une cour d'école recouverte de brume mauve ;
- un bruit de fond qui s'arrête quand on entre.

Environ **1 petit lieu sur 4** devrait donner cette impression. Pas plus, sinon ça perd son effet.

### 8.3 Image par image : ce qui manque

| L'image de Patrick | Ce qu'elle a et que le jeu n'a pas |
|---|---|
| **Dunmere** (`ref_dunmere_night_1` et `2`, `01_Dunmere.png`) | Des toits **à perte de vue** qui se chevauchent, tous croches. Des dizaines de cheminées qui fument. Les tuiles une par une. Une petite fenêtre orange sur cinq. La ville **descend** vers toi et le château la domine. Dans le jeu : une rangée de maisons au bout d'un champ noir |
| **Le château** (`ref_castle_forest`, `ref_castle_causeway`) | Des flèches fines et très hautes sur un piton de roche. Une chaussée de pavés mouillés qui brille. Des arbres noirs qui encadrent la vue. Le brouillard qui coupe la base |
| **Blackwood** (`02_Blackwood.png`) | Des troncs de 2 à 3 m de large avec des racines qui rampent, un plafond de feuilles mauves, le soleil par derrière, une rivière, des champignons cyan **au premier plan**. Dans le jeu : des poteaux espacés sur un sol nu |
| **Glimmerhollow** (`03_Glimmerhollow.png`) | Des champignons plus hauts qu'une maison, éclairés par en dessous, de l'herbe mauve partout, des parois de roche des deux côtés, des îlots qui flottent avec des chutes d'eau |
| **The Moor** (`05_The_Moor.png`) | Les mêmes fourmilières et la même tour, mais avec de la bruyère, des flaques, un pont, des pierres levées et une forêt à l'horizon |
| **Blood Quarter** (`08_The_Blood_Quarter.png`) | Un ciel de cuivre, **des bruns et des gris rouillés** contre le rouge, des murs de tôle, des projecteurs, l'arbre géant au centre. Dans le jeu, **tout est rouge** et plus rien ne se détache |
| **Whitepeaks** (`09_The_Whitepeaks.png`) | De la neige **bleu nuit**, des falaises sculptées, des braseros, une flèche de glace au loin. Dans le jeu : du blanc lilas et des cônes |
| **L'arène** (`ref_hollow_moon_arena`) | Des terrasses, des arches brisées, des cristaux de 2 à 5 m mauves et cyan, leur reflet dans l'eau noire |

### 8.4 Comment faire « PS2 » et pas « simple » [PROPOSÉ, tiré des vidéos de la section 11]

1. **Peindre la lumière dans les sommets** : foncer le bas des murs, l'intérieur des coins, le dessous des toits, le pied des arbres. C'est la plus grosse différence entre un objet « cheap » et un objet PS2.
2. **Des plans d'ombre et de lumière** : un plan transparent foncé sous une charrette, un rayon de lumière sous une fenêtre. Presque gratuit.
3. **Des textures de 256 px, sales** : taches, coulures de rouille, mousse dans les joints, bords plus foncés. Réduites à 32 à 64 couleurs, puis tramées. **Aucune surface d'une seule couleur unie.**
4. **Rien de droit** : toits qui penchent, murs bombés, cheminées tordues, poteaux pas d'aplomb (3 à 8°).
5. **Des silhouettes exagérées** : épaules trop larges, bras trop longs, cou qui manque, un côté plus gros que l'autre. On doit reconnaître chaque créature en noir sur blanc.
6. **Des détails regroupés** : une zone très chargée (la tête, les mains, l'arme) et une zone calme à côté. Pas des détails égaux partout.
7. **Le reflet dans l'eau et les pavés mouillés** : la ville copiée à l'envers sous une surface un peu transparente, ou une image floue du ciel.
8. **L'usure raconte** : une botte trouée, une manche recousue, une armure dont il manque une épaule.

### 8.5 La nuit, le son, le rythme

- **De vrais silences** : 30 à 60 secondes de marche où il n'y a que le vent, un bourdon grave, une cloche loin. Puis quelque chose. Plein de **choses à voir**, pas plein de **bruit**.
- **Chaque biome a son bourdon**, et un son qu'on entend une seule fois par nuit.
- **De la lumière rare et précieuse** : la nuit, une fenêtre allumée au loin doit donner envie de marcher jusqu'à elle.

### Fini quand (look)

- [ ] Pour chaque biome : une capture au même angle que l'image de Patrick, côte à côte, envoyée à Patrick. **C'est Patrick qui dit oui.**
- [ ] De 10 à 25 % de l'écran presque noir, dehors, de jour comme de nuit.
- [ ] Du mauve dans les ombres de tous les biomes, une couleur différente pour chacun.

---

## 9. LOT F : entrer dans les bâtiments [PATRICK]

**La situation** : le document (6.6 et 6.7) décrit déjà **103 lieux où on entre**, pièce par pièce. Le jeu en a seulement une partie : la cabane de Thornhollow, les Vaults, la Chapel, les 13 salles du château, l'Underground, le Mega Tree et les 10 nouvelles cabanes des biomes. **Presque toute la ville est fermée, et c'est là que Patrick se promène.**

**L'ordre** [PROPOSÉ] :

| Vague | Les lieux |
|---|---|
| **1. La ville** | The Drowned Lantern (la taverne, 15 × 10 m), Dagny's Rolling Forge (10 × 8 m), The Hoard House (chez Mother Agathe), les 3 boutiques, les 2 bars |
| **2. La ville, la suite** | Les 3 maisons, les 2 églises, les 2 lieux de plaisir, l'atelier du Régent, les égouts et The Undercroft |
| **3. Les biomes** | Les 12 maisons de linge et The Woodcutter's Hut |
| **4. Les cachettes** | Les 12 repaires des Scroll Masters (lignes 42 à 53 du tableau 6.7), Ironroot Hold, Hollowstep |

**Les règles**
- **Une porte qui s'ouvre a une lanterne allumée au-dessus.** Une porte fermée est **barrée de planches**. Aucune exception (déjà dans 6.6, mais pas respecté en jeu) : le joueur ne doit jamais essayer une porte pour rien.
- Petit lieu : on entre en marchant. Gros lieu, bar ou boss : 1 seconde de noir.
- **Chaque intérieur est plein à craquer** : quelqu'un dedans, une chose à prendre, une chose à lire, une chose bizarre. Au moins 40 objets dans une pièce de 8 × 8 m.
- **L'intérieur est chaud** (feu, chandelles) et le dehors est froid. C'est le contraste des images de Patrick.
- Réutiliser un système de **pièces modulaires** (murs, poutres, étagères, lits, barils) : les 10 cabanes (`29z_cabins.js`) sont une bonne base.
- **Les maisons qui ne sont pas dans la liste** : la règle décidée est « façade fermée ». En attendant la réponse de Patrick (section 15), on peut **regarder par la fenêtre** : une image peinte d'un intérieur, une ombre qui bouge. Ça donne vie à toute la ville pour presque rien.

**Fini quand** : on fait le tour de Dunmere à pied, et toutes les portes avec une lanterne s'ouvrent.

---

## 10. LOT F : la roulette des bacs [PATRICK]

**Aujourd'hui** [MESURÉ] : `digBin()` (`src/14_valley_flow.js:28`) prend 3 $, tire au hasard, et affiche un message 250 ms plus tard. **Aucune roulette.** Le document la décrit pourtant comme décidée (« ça tourne comme une roulette », une cloche sonne quand quelqu'un sort du rare).

**Ce qu'on veut voir** [PROPOSÉ] :

1. **E** : 3 $ partent. La caméra se penche sur le bac, les mains du héros plongent dedans (`PickUp_Table`), des tissus volent.
2. Une **bande de tissus** s'ouvre au milieu de l'écran, comme des rouleaux cousus ensemble : 7 morceaux visibles, chacun avec **sa vraie texture**, son nom et une bordure de la couleur de sa rareté. Cadre en toile de jute, points de couture blancs, une **grosse aiguille à coudre** pointe le centre.
3. **Ça tourne** : départ rapide (environ 25 tissus à la seconde), puis ralentissement pendant **2,8 à 3,6 secondes**. Un « tic » sec à chaque morceau, de plus en plus lent, et l'aiguille vibre.
4. **Le suspense** : les derniers morceaux passent très lentement.
5. **L'arrêt** : l'aiguille **pique** le tissu. 0,25 s de silence. Puis :
   - **Common** : un bruit de tissu, Agathe marmonne.
   - **Uncommon** : éclat mauve, deux notes.
   - **Rare** : **la cloche sonne**, l'écran pulse, des fils dorés volent, les passants se retournent, Agathe crie.
6. La carte du tissu reste 1,5 s : son nom, sa texture, « New! » si c'est la première fois, combien tu en as.
7. **E** pour recommencer tout de suite. **Maintenir E** : la roulette va 3 fois plus vite.

**Les règles du code**
- Le résultat est **tiré avant l'animation**, avec les chances **décidées** : 80 / 18 / 2. La bande est ensuite fabriquée pour s'arrêter sur ce résultat. L'animation ne change **jamais** les chances.
- Garder les deux protections : la première fouille de la mission de Hobb donne toujours Old Fur, et Agathe en donne un si tu es cassé.
- Le tissu est donné au début dans les données : fermer la page pendant l'animation ne fait rien perdre.
- Esc saute l'animation et donne le tissu.
- Le même module sert à **tous** les bacs (les 12 maisons de linge).

```js
// src/14_valley_flow.js : couper digBin() en deux
const k=/* le tirage d'aujourd'hui */;
S.mat[k]=(S.mat[k]||0)+1;
binRoulette({result:k, pool:B.pool, onStop:()=>{ /* message, son, cloche, renderInv, renderGoals */ }});
```

**Fini quand** : Patrick fouille 10 fois de suite pour le plaisir. Et 10 000 tirages simulés donnent bien 80 / 18 / 2 (à un demi-point près).

---

## 11. Les guides et les vidéos : ce qu'on garde

### 11.1 Ce qui est important pour nous

| L'idée | Ce que ça veut dire dans SDF Kingdom |
|---|---|
| **Contraste fort et lumière rare** | Section 8.1 : ombres mauves **lisibles**, un peu d'orange très précieux |
| **Matière et usure** | Rouille, boue, suie, tissu effiloché, reprises. C'est **la marque** : SDF, c'est du vieux linge qui renaît |
| **Silhouettes exagérées et croches** | Section 8.4. Une créature = une idée qu'on lit en une seconde |
| **Le familier tordu** | Un cerf avec un visage de trop, une maison qui respire, un enfant qui a trop d'ombres |
| **La magie a un prix** | Déjà dans le jeu avec la Philmore Malediction. Chaque pièce puissante devrait prendre quelque chose |
| **Un peu d'espoir** | Le culte, les cabanes, la couture, un feu. Sans ces moments, le sombre ne fait plus d'effet |
| **Le monde en déclin** | Le roi enferme tout le monde, le vieux monde est tombé. Le montrer dans le décor, pas dans le texte |
| **Des ennemis qu'on lit** | Sections 4.2 et 5 : une annonce claire, un rôle clair |
| **Confirmer chaque coup** | Section 4.3 : figer, reculer, flash, particules, son |
| **Mutations, proportions étranges** | Un bras de trop, une mâchoire trop basse. Une seule étrangeté par créature, mais forte |
| **Des choix qui coûtent** | Section 6.5 |
| **Garder le projet petit** | Section 1 : une zone à la fois |

### 11.2 Moins important pour nous

- Les cours de **dessin** (poses, anatomie, photomontage) : bons pour faire des concepts, pas pour coder le jeu.
- Les techniques d'Unity ou d'Unreal (brouillard volumétrique, éclairage moderne) : on garde **l'intention**, pas la technique. Le jeu est en three.js et doit rester PS2.
- Le gore pour choquer : SDF est étrange et triste avant d'être sanglant.
- Les systèmes de roguelike (combo obligatoire, améliorations au hasard) : ce n'est pas notre jeu.

### 11.3 Les vidéos

On a lu la **transcription** de ces vidéos (pas regardé chaque image) :

| Vidéo | Ce qu'on en prend |
|---|---|
| [Making a Dark Fantasy Roguelike Game in Unity](https://www.youtube.com/watch?v=37b0RK6U_wU) (Alex Kuhn Art, lien de Patrick) | Des rayons le long de la lame entre deux images pour ne jamais rater un coup rapide. Flash blanc, particules et chiffres pour que le coup se sente. Une mutation par créature |
| [How to Turn a Simple Knight Into a Dark Fantasy Design](https://www.youtube.com/watch?v=iAsY3h4etoA) (Visign, lien de Patrick) | Alterner zones chargées et zones calmes. Trois versions du même personnage : simple, équipé, extrême. **Parfait pour nos paliers de vêtements.** Plus complexe ne veut pas dire meilleur |
| [How I make PS2-Era visuals for my game](https://www.youtube.com/watch?v=9ZYQ4FktZ5M) (DemiDevi) | Peindre les ombres dans les sommets. Des plans d'ombre et de lumière. Le brouillard cache le bout du monde. Des reflets avec une copie à l'envers |
| [How I Built a Tiny PS2-Inspired Environment](https://www.youtube.com/watch?v=SdZUiK54swU) (Limineering), en partie | Un lieu **serré et encombré** a l'air vrai. Réduire les couleurs puis tramer les textures. De la crasse peinte par-dessus les joints |
| [Making a dark fantasy forest](https://www.youtube.com/watch?v=4L0bVLXwrA4) (Eric Hallquist) | **Mauve et jaune** pour l'ambiance ; mauve et vert fait toxique. Séparer les plans avec la brume. Un chevalier mort avalé par les racines raconte une histoire sans un mot |
| [Improve Attack Animations](https://www.youtube.com/watch?v=aipti2jj6ek) (Inner Chaos Games) | Élan, coup, retour. Élan court pour le joueur, long pour l'ennemi. Le coup en 4 à 8 images. Les deux figent à l'impact |
| [The Trick I Used to Make Combat Fun](https://www.youtube.com/watch?v=6BrZryMz-ac) (Game Endeavor), en partie | Les ennemis tournent autour, entrent et sortent du combat, à des distances différentes |
| [How Small Open-World Games Feel Big](https://www.youtube.com/watch?v=S3cPJL4ISlU) (Razbuten), en partie | Un petit monde **plein de choses uniques** paraît plus grand qu'un grand monde qui se répète. Se déplacer doit être agréable |

**Pas étudiées**, parce qu'elles parlent de dessin, de photomontage ou d'un autre genre de jeu (on a lu seulement leur titre et leur description) : `57-zt1VBnLU`, `OQtC3p1DS0k`, `yYEpl2Ncjos`, `8T59IXruGJc`, `q9px_O93vVw`.

**On copie un style, jamais un contenu** : aucun personnage, lieu, nom ou logo d'un jeu ou d'un film existant (déjà décidé, 16.1).

---

## 12. Les images de preuve

Dans le dossier `retour_2026-12-15/` :

| Fichier | Quoi |
|---|---|
| `carte_du_vide.png` | Le vide, en rouge (section 6.1) |
| `cible_gauche_jeu_droite.jpg` | Six images de Patrick à côté du jeu (section 8) |
| `lumiere_avant_gauche_essai_droite.jpg` | L'essai de lumière (section 8.1) |
| `mesurer_le_vide.js` | Le script qui mesure le vide (section 13) |

Les images de référence de Patrick : `ref_*.png` à la racine et `biomes/images_gemini/`.

---

## 13. Comment vérifier

- **Le vide** : ouvrir le jeu avec `?play`, puis dans la console du navigateur, coller ceci :

```js
const code = `…colle ici tout le contenu de retour_2026-12-15/mesurer_le_vide.js…`;
const R = JSON.parse(__sdf.ev(code));   // R.Z : les zones ; R.total : les créatures ; R.img : la carte en image
console.table(Object.entries(R.Z).map(([zone,o])=>({zone, ha:o.cells/100, vide:Math.round(o.vide/o.cells*100)+' %'})));
```

  Le plus simple : servir **la racine du dépôt** (`node outils/serve.js . 8770`), ouvrir `http://localhost:8770/kingdom/?play`, et remplacer la première ligne par `const code = await (await fetch('/retour_2026-12-15/mesurer_le_vide.js')).text();`. Le serveur habituel ne montre que le dossier `kingdom/`. Une zone à 0 % peut quand même être ennuyante (un grand plancher compte comme « plein ») : **toujours regarder aussi avec ses yeux**.
- **Les images noires** : filmer l'écran (`Page.startScreencast` de Chrome) et compter les images noires. `drawImage` sur le canvas **ne les voit pas** : on s'est fait prendre.
- **La lumière** : réduire la capture à 320 px, la mettre en gris, compter les pixels sous 24.
- **Les performances** : mesurer **en marchant**, à 1472 × 920 avec un `devicePixelRatio` de 2 (l'écran de Patrick).
- **À chaque lot** : rejouer 10 minutes comme un joueur, pas seulement les tests.

---

## 14. Ce que les mots de Patrick changent dans le document de design

À mettre à jour dans `SDF_Kingdom_Design_Document.md` quand le lot est fait, avec la date :

| Section | Elle dit | Elle devient |
|---|---|---|
| **7.0** (l. 2027) [DÉCIDÉ] | « La plupart des créatures sont hostiles et t'attaquent constamment » | Pas toutes : quatre tempéraments, jamais trop en même temps (section 5) |
| **10.9.5** (l. 3748 et 3768) [PROPOSÉ] | « Pendant un coup, le héros ne bouge presque pas » | Il frappe en bougeant (section 4.1) |
| **7.x**, les fiches des créatures | « Ils se jettent sur toi tous en même temps » (l. 2190) | 2 de près au maximum ; les autres tournent autour |
| **16.9** [DÉCIDÉ] | Pas de menu de pause, de bouton quitter ni de no clip | Ajouter les sections 3.2 à 3.4 |
| **6.6** [DÉCIDÉ] | « Seulement les lieux importants » | **Pas changé** tant que Patrick n'a pas répondu (section 15) |
| **16.3 et 16.4** [PROPOSÉ] | Les couleurs et la lumière | Ajouter la cible de noir de 8.1 et le mauve de 8.2 |
| **00.8** | Île de 6 × 4,5 km [PROPOSÉ] | Le jeu fait environ 1,7 × 1,5 km. **Garder cette taille** et la remplir, au lieu d'agrandir |

---

## 15. Les questions pour Patrick

Aucune ne bloque le travail : en attendant sa réponse, prends la réponse par défaut.

| # | Question | En attendant |
|---|---|---|
| 1 | Veux-tu entrer dans **toutes** les maisons, ou dans les 103 lieux déjà choisis ? | Les 103, la ville en premier ; les autres ont une porte barrée et une fenêtre animée |
| 2 | Quand tu tombes dans un trou, perds-tu la même chose qu'à une mort normale ? | Oui |
| 3 | Les joueurs auront-ils le no clip dans le jeu final ? | Non, seulement avec `?dev` |
| 4 | Est-ce que 6 créatures paisibles sur 10 dans les zones calmes, c'est assez ? | Oui, et Patrick ajuste en jouant |

---

## 16. Les règles à ne pas oublier

- `main` doit **toujours** démarrer. Le travail pas fini va sur `en-cours`.
- Ne jamais modifier `kingdom/game.js` à la main : changer `src/` puis `node build.js`.
- **Un lot = une note à Patrick** : 3 lignes en français simple, un lien direct pour l'essayer, une image avant / après.
- Noter chaque choix dans `BUGS.md` et une ligne en haut de `JOURNAL_DU_JEU.md`.
- Aucun modèle du Bestiary à part `imp.glb` et `puglin.glb` dans le dépôt public (voir `LICENCES_ET_CREDITS.md`). Tout nouvel objet : CC0 ou fait maison, et noté dans ce fichier.
- Dans les commits : l'adresse `noreply` de GitHub, jamais une vraie adresse courriel.
- Si quelque chose n'est pas vérifié, **l'écrire**. Un « je n'ai pas pu tester » vaut mieux qu'un « c'est fait » qui casse dans les mains de Patrick.
