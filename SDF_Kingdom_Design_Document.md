# SDF Kingdom — Document de design complet

> **Version 1 du document de design — 14 décembre 2026.**
> Ce fichier est écrit pour être donné tel quel à Claude Code (ou à n'importe quel développeur) qui ne connaît rien du projet. Il décrit tout le jeu : les règles, le monde, chaque biome, chaque créature, chaque personnage, chaque arme, chaque vêtement, les sets, les formules de combat et la direction artistique.
> Il est tiré du scénario « SDF Kingdom : le scénario du jeu » (version 3 du 14 décembre, avec les réponses de Patrick), du Document maître SDF (12 et 13 décembre) et du code de la mini démo Kingdom.
>
> **Claude Code : commence par la section 00.** Elle dit comment travailler, dans quel ordre construire, comment le jeu se déroule, où est chaque chose sur la carte, et à quoi le jeu doit ressembler.

---

> **Tous les noms du jeu sont en anglais, tout le temps** [DÉCIDÉ] Patrick (14 déc.) : créatures, boss, lieux, personnages, pièces, objets, tissus, malédiction, routes. Le texte qui explique reste en français. Les noms anglais nouveaux sont [PROPOSÉ] sauf ceux marqués [DÉCIDÉ]. Le lexique de la section 21 garde les anciens noms français pour s'y retrouver.

## Table des matières

**→ [00. Pour Claude Code : à lire en premier](#00-pour-claude-code--à-lire-en-premier)**

0. [Comment utiliser ce document](#0-comment-utiliser-ce-document)
1. [Le jeu en bref](#1-le-jeu-en-bref)
2. [La boucle de jeu et les piliers](#2-la-boucle-de-jeu-et-les-piliers)
3. [Les règles de base](#3-les-règles-de-base)
4. [Le culte SDF](#4-le-culte-sdf)
5. [La ville de Dunmere](#5-la-ville-de-dunmere)
6. [La base, les bâtiments et les téléporteurs](#6-la-base-les-bâtiments-et-les-téléporteurs)
7. [La carte et les 12 biomes](#7-la-carte-et-les-12-biomes)
8. [Les personnages](#8-les-personnages)
9. [Les tissus](#9-les-tissus)
10. [Le combat : stats et formules](#10-le-combat--stats-et-formules)
11. [La couture : patrons, mini-jeu et qualité](#11-la-couture--patrons-mini-jeu-et-qualité)
12. [Les armes](#12-les-armes)
13. [Les vêtements](#13-les-vêtements)
14. [Les sets, les combos et les builds](#14-les-sets-les-combos-et-les-builds)
15. [L'histoire et les 13 scènes](#15-lhistoire-et-les-13-scènes)
16. [La direction artistique](#16-la-direction-artistique)
17. [Le son](#17-le-son)
18. [Les notes techniques](#18-les-notes-techniques)
19. [Les décisions en attente](#19-les-décisions-en-attente)
20. [Ce qui est retiré du jeu](#20-ce-qui-est-retiré-du-jeu)
21. [Lexique français → anglais (noms dans le jeu)](#21-lexique-français--anglais-noms-dans-le-jeu)

---

## 00. Pour Claude Code : à lire en premier

Claude Code, cette section est pour toi. Lis-la au complet **avant d'écrire une seule ligne de code**. Elle résume le jeu, te dit comment travailler, dans quel ordre construire, comment le jeu se déroule, où est chaque chose sur la carte, et à quoi le jeu doit ressembler. Le reste du document donne le détail de chaque point.

### 00.1 Le jeu en 10 lignes

1. **SDF Kingdom** est un jeu d'action-RPG en monde ouvert, à la 3e personne, **en anglais**, qui se joue **dans le navigateur** (three.js). [DÉCIDÉ]
2. Le look : **vraiment dark fantasy, avec un look old PS2** (2003 à 2006). [DÉCIDÉ] C'est non négociable (sections 00.9 et 00.10).
3. Tu es un **héros muet** qui arrive du Nord gelé avec **50 $**, sans job, et qui s'installe dans **une grotte**. [DÉCIDÉ]
4. Tu **chasses des créatures** pour leurs tissus, tu **couds** des vêtements avec, et **ce que tu couds, tu le portes** : c'est ton armure. Seules les armes viennent des nains. [DÉCIDÉ]
5. Tu **vends** tes vêtements dans la ville de **Dunmere**. Chaque vente rapproche le client de ton **culte SDF** (une marque de vêtements qui fonctionne comme une secte). [DÉCIDÉ]
6. Tes **membres travaillent pour toi** : ils vendent, recrutent, cousent, livrent et volent. [DÉCIDÉ]
7. Avec l'argent, tu **achètes des lots en ville et un bâtiment par biome**, chacun avec un **téléporteur**. [DÉCIDÉ]
8. Le monde est **une île** : la ville est **entourée par Glimmerhollow**, une vallée fermée avec une seule sortie, gardée, puis la route passe par **12 biomes** de plus en plus durs, jusqu'au **Pic** au centre. [DÉCIDÉ] le dessin de Patrick
9. Le combat est **inspiré de Dark Souls et d'Elden Ring** : roulade avec invincibilité, verrouillage, endurance, boss qu'on apprend à lire. [DÉCIDÉ]
10. **La fin** : tu bats le roi, la ville est à 100 % dans le culte, et tu as acheté toute la ville. Dunmere devient **SDF Kingdom**. [DÉCIDÉ]

### 00.2 LA RÈGLE DE QUALITÉ : la plus importante de tout le document

> **Patrick l'a demandé avec insistance, et c'est la règle numéro un.** [DÉCIDÉ]
>
> - **Fais le moins d'erreurs possible, et laisse le moins de bugs possible.**
> - **Vise le plus beau jeu possible et le meilleur rendu possible**, dès la première fois. Un rendu moyen, ce n'est pas assez : Patrick ne sera pas content.
> - **Essaie de lui faire plaisir.** Le jeu doit **ressembler à ce qu'il veut** : dark fantasy, look PS2, partout, tout le temps.
> - **Prends ton temps.** Mieux vaut une étape bien faite que trois étapes bâclées. Ne coupe jamais un coin pour aller plus vite.
> - **Des bons graphiques, des belles animations, une bonne physique et des bonnes collisions** : le héros ne passe jamais à travers un mur ni à travers le sol, il ne flotte pas, il ne glisse pas.
> - **Le jeu doit avoir du sens partout** : la même direction artistique dans chaque biome, chaque menu, chaque personnage. Rien qui détonne.
> - **Le combat doit être amusant avant tout le reste** (section 10.9).
>
> Si tu hésites entre « plus vite » et « mieux fait », choisis **mieux fait**.

### 00.3 La méthode de travail [PROPOSÉ]

Pour respecter la règle de qualité, travaille comme ça :

1. **Des petites étapes vérifiées.** Une seule fonction à la fois. Tu la codes, tu la testes, elle marche, puis tu passes à la suivante.
2. **Teste chaque fonction dans le jeu**, pas seulement dans le code : lance `node build.js`, ouvre le jeu (port 8768), et **joue** la fonction toi-même. Regarde la console : **zéro erreur rouge**.
3. **Compare avec les images de référence.** À chaque nouveau décor, personnage ou créature, prends une capture d'écran et compare-la avec les images de la section 00.5 (les biomes, le monstre du roi, la carte de Patrick). Si ça ne ressemble pas, tu corriges avant de continuer.
4. **Garde une liste de bugs** dans un fichier `BUGS.md` à la racine du projet : chaque bug trouvé, comment le refaire, et s'il est réglé.
5. **N'avance pas avec un bug connu.** Si un bug est dans la liste et pas réglé, tu le règles avant la prochaine fonction. (Seule exception : un bug qui dépend d'une réponse de Patrick. Tu le notes et tu le dis.)
6. **Ne casse pas ce qui marche.** Après chaque étape, retouche vite ce qui marchait déjà : marcher, courir, la roulade, le verrouillage, la caméra, la vente. Si quelque chose est cassé, tu répares d'abord.
7. **La vitesse du jeu** : vise **60 images par seconde** sur un ordinateur portable ordinaire. Si ça rame, baisse la qualité de façon dynamique (section 16.2), ne coupe pas le look.
8. **Les chiffres dans des fichiers JSON**, jamais dans le code (section 18.3).
9. **Montre à Patrick** : à la fin de chaque grande étape (section 00.6), donne-lui des captures d'écran ou une courte vidéo, et explique en mots simples ce qui marche et ce qui reste. Patrick n'est pas programmeur.
10. **Ne change jamais une chose [DÉCIDÉ] sans lui demander.** Si une idée [DÉCIDÉ] te semble impossible à faire, dis-le-lui avant de faire autre chose.

### 00.4 Comment lire les statuts, et la règle des défauts

- **[DÉCIDÉ]** : Patrick l'a dit. Tu le construis tel quel.
- **[PROPOSÉ]** : une proposition de Claude. Tu le construis comme base, facile à changer (dans les fichiers JSON).
- **[À DÉCIDER]** : une question ouverte. **Tu utilises le défaut donné à la section 00.13**, construit de façon facile à remplacer, et tu le notes dans `BUGS.md` comme « en attente de Patrick ». Quand Patrick répond, **sa réponse remplace le défaut**.
- **Tous les noms sont décidés** [DÉCIDÉ] Patrick (14 déc.) : Patrick a validé **d'un coup tous les noms propres** du document (lieux, bâtiments, personnages, créatures, boss, objets, coffres, boutiques, montures, etc.). Il changera plus tard ceux qui ne lui plaisent pas. Donc **un [PROPOSÉ] ne porte jamais sur un nom** : quand une ligne marquée [PROPOSÉ] contient un nom, le nom est [DÉCIDÉ] et seul le reste (look, chiffres, prix, places, combat) reste [PROPOSÉ]. **Seule exception** : les noms ajoutés après cette validation sont marqués « nom [PROPOSÉ] » tant que Patrick ne les a pas vus (the Moonpool Shoal).
- Le détail des statuts est à la section 0.2. Ce qui est retiré du jeu est à la section 20 : **ne construis rien de ce qui est là**.

### 00.5 Les fichiers fournis, et à quoi ils servent

Tous ces fichiers sont dans le dossier `sdf-kingdom/`. Ce sont des **références** : on ne les met pas tels quels dans le jeu, on s'en sert pour que le jeu ressemble à ce que Patrick veut.

| Fichier | À quoi il sert |
|---|---|
| `SDF_Kingdom_Design_Document.md` | Ce document. La référence unique. |
| `carte_patrick_2026-12-14.jpeg` | **Le dessin de la carte par Patrick.** La place de chaque biome et de chaque repère (section 00.8). Compare ta carte avec lui. |
| `biomes/images_gemini/01_Dunmere.png` à `11_The_Ruins.png` | **Les images de référence des 11 premiers biomes**, dans l'ordre de la route (section 16.14) : l'ambiance, les couleurs, la lumière, les formes. Quand une image et la fiche du biome ne disent pas la même chose, **la fiche gagne**. |
| `biomes/prompts_biomes.md` | Les 13 descriptions qui ont servi à faire ces images. Elles résument le look de chaque biome en un paragraphe. Les images 12 (les îles flottantes) et 13 (le Pic) sont à venir. |
| `monstre_patrick_2026-12-14.jpeg` | **Le dessin de Patrick** de la 2e forme du roi (section 19.2). C'est lui qui décide du look. |
| `monstre_fiche_gemini_2026-12-14.png` | La fiche du monstre faite avec Gemini, à partir du dessin. |
| `monstre/images_gemini/01_apercu_3d_viewport.png` à `11_patte_isolee.png` | Les **11 parties** du monstre, une par image (tête, corne, bouche, langue, barbe, tentacule, bras, patte…), pour fabriquer le modèle 3D (section 19.2). |
| `monstre/prompts_gemini_parties.md` | Les descriptions qui ont servi à faire ces parties. |
| La démo `Jeu_Video/kingdom/` | Le jeu actuel (section 18.1). Ce qui y marche déjà est [DÉCIDÉ] : la ville, le château, Blackwood, les animations, la caméra. **Le char de scrap de la démo (touche F) est à enlever** [DÉCIDÉ] Patrick (14 déc.), section 3.8. |
| Les packs **Quaternius** (CC0) | Les maisons, les corps de base et les animations (section 18.2). |

### 00.6 L'ordre de construction [PROPOSÉ]

Construis dans cet ordre. **Chaque étape se termine par un jeu qui se lance, qu'on peut jouer, et qui n'a aucun bug connu.** La liste détaillée des systèmes est à la section 18.4.

| # | Étape | Ce qu'on doit pouvoir faire à la fin | Sections |
|---|---|---|---|
| 0 | **Les fondations** : lire la démo sans rien casser, mettre les données dans des fichiers JSON, poser **le rendu PS2** (éclairage par sommet, brouillard coloré, tramage, filtrage bilinéaire, option 640 × 448) et **le contrôleur du personnage avec ses collisions** | Marcher partout dans la démo, avec le nouveau look, sans jamais passer à travers un mur ou le sol | 16.2, 18.1, 18.3, 00.10, 00.12 |
| 1 | **Le mouvement et le combat** | Se battre contre un mannequin, des Gloomhounds et un boss provisoire, et trouver ça amusant | 10.9, 18.4 (1) |
| 2 | **Les stats, les dégâts, les effets** | Voir ses stats changer selon ce qu'on porte, et les dégâts suivre les formules | 10, 18.4 (2 et 3) |
| 3 | **Les créatures** | Les créatures de la vallée et de Blackwood, avec leur IA, leurs attaques annoncées et leur butin | 7, 10.4, 18.4 (4) |
| 4 | **La vallée de départ** : Dunmere (le Low, la place, la High Street, la plage, le quai), le bord de Glimmerhollow, ta grotte, la première salle de l'Underground, le chemin de sortie et **le garde de la barrière**, Blackwood et sa cabane cachée | Jouer tout le début du jeu (section 00.7, étapes 1 et 2) | 5, 6.1, 7.1, 7.3, 00.8 |
| 5 | **La couture et les armes** | Coudre une pièce avec le mini-jeu, la porter, acheter une arme chez Dagny | 11, 12, 13 |
| 6 | **Le culte et la Garde** | Vendre, recruter, donner des jobs, voir le % de la ville monter, se faire courir après par la Garde | 4, 3.6 |
| 7 | **Le Land Office, les bâtiments, les téléporteurs** | Acheter Thornhollow Cottage, s'y téléporter, l'agrandir | 5.8, 6 |
| 8 | **Le reste de l'île, biome par biome**, dans l'ordre de la route (section 00.8) | Chaque biome complet : décor, créatures, faction, bâtiment, maison de linge | 7 |
| 9 | **Le château et le roi** | Le combat final, les deux phases | 8.3, 19.2 |
| 10 | **L'histoire, le son et la finition** | Les 13 scènes, la musique, les sons, la fin | 15, 17 |

**Pour chaque biome** (étapes 4 et 8), fais toujours dans cet ordre : (1) le terrain en formes simples et les collisions, testés à pied ; (2) le décor et les textures, comparés avec l'image de référence ; (3) la lumière, le brouillard et le ciel du biome (16.4) ; (4) les créatures ; (5) le reste (faction, bâtiment, maison de linge).

### 00.7 Le déroulement du jeu, étape par étape

Ce que le joueur fait, du début à la fin. **Il n'y a pas de quêtes en ligne droite** : le jeu avance avec **la force de ton gear**, **tes achats** et **le % de la ville** dans le culte (section 2.2). L'histoire complète est à la section 15.2.

**Étape 1 : la grotte (le début)**
- **Ce qui se passe** : un camion laisse le héros au marché du Low avec **50 $** (scène 1). Il traverse le bord de Glimmerhollow par un sentier sûr jusqu'au **pied du Pic** et trouve **une grotte** (section 00.8). **La grotte reste ta base tant que tu n'as pas acheté Thornhollow Cottage.** [DÉCIDÉ]
- **Ce que tu fais** :
  1. **Première tâche** : aller chercher ta **machine à coudre** à l'échoppe de machines du Low, la mettre dans ton sac, puis la placer dans la grotte. [DÉCIDÉ]
  2. Trouver tes premiers tissus : **les bins de Mother Agathe** (une roulette) et **les ventes de garage** (8 h à 16 h). [DÉCIDÉ]
  3. **Coudre** tes premières pièces avec ce linge (tuque, foulard, shorts au niveau 1) et les **porter**.
  4. **Vendre** au marché du Low. **Pas de job : ton argent vient seulement de ce que tu vends.** [DÉCIDÉ] Tobin devient ton premier membre ; Dagny te forge ta première arme. [PROPOSÉ]
  5. **Le garde de la barrière** : tu veux sortir par le chemin de sortie (au coin sud-est de Glimmerhollow), mais **un garde le bloque**. [DÉCIDÉ] Il gèle dehors toute la journée et il veut **une pièce très chaude** : des **Ember Crystals** de l'Underground cousus dans de la **fourrure**. Tu descends les chercher, tu couds la pièce, tu la lui donnes. (La mission en détail : section 8.2, « Le garde de la barrière ».) [DÉCIDÉ] la mission ; [PROPOSÉ] le détail
- **Ça se termine** quand le garde a sa pièce : **il te laisse passer, pour de bon**. [DÉCIDÉ]

**Étape 2 : Blackwood, et Thornhollow Cottage**
- **Ce qui se passe** : le monde plus vaste s'ouvre, et **tu pars en quête** : trouver telle pièce de tel animal, tel minerai, pour tes patrons. [DÉCIDÉ] **La carte est grande** : au début, tout se fait à pied, et c'est voulu (section 00.8).
- **Ce que tu fais** : tu chasses tes premiers **Gloomhounds** dans Blackwood pour leur peau. En explorant la forêt, tu **découvres une petite cabane cachée, au fond de Blackwood** : **Thornhollow Cottage**. [DÉCIDÉ] Quand tu as l'argent, tu l'achètes au **Land Office** (1 200 $ [PROPOSÉ]). **D'ici là, ta grotte reste ta base.** [DÉCIDÉ]
- **Ce que la maison débloque** : ton **premier téléporteur**, le **coffre partagé**, la place pour **2 machines et un établi**. On ne dort pas : il n'y a pas de lit. [DÉCIDÉ] Ce qui attend la maison : section 6.2.
- **Ensuite** : tu prends les goblins de Blackwood, tu règles le problème des Sharters, tu croises le Veneur. Ton gear devient assez fort pour **le fond de Glimmerhollow** et **l'Underground**, puis **The Moor** et la côte.
- **Ça se termine** quand tu bâtis **la partie religieuse** (la chapelle).

**Étape 3 : la maison devient un temple**
- **Ce que ça débloque** : la **réunion** chaque semaine, **SDF Fulfilled** (un chapitre à la fois, chaque chapitre débloque une pratique du culte), et ta **limite de membres** qui monte avec la rénovation de la chapelle (3 au début, environ 20 à la fin). [DÉCIDÉ]
- **Ce que tu fais** : tu ouvres **le site SDF** et son **marché noir caché**, Kester t'ouvre **l'Undercroft**, tu montes à **Ironroot Hold** chez les nains (armes Rares et plus).

**Étape 4 : le réseau, des bâtiments partout**
- **Ce que tu fais** : tu suis **la route** (section 00.8), tu nettoies chaque biome, tu prends sa faction, tu bats son gardien, puis **tu achètes son bâtiment** au Land Office. **Chaque bâtiment ajoute un téléporteur.** En ville, tu achètes les lots un par un.
- **Les événements du %** : à 25 %, les crieurs du roi parlent de toi ; à **50 %, le Rag Edict** ; à **75 %, le raid** de la Garde sur ta maison (les membres que tu ne défends pas sont perdus). **À 99 %, la ville bloque** tant que le roi est debout. [DÉCIDÉ]

**Étape 5 : le roi**
- **Tu peux défier le roi n'importe quand.** [DÉCIDÉ] Le château est long : plusieurs zones de gardes et de mini-boss, puis le roi en **deux phases** (sections 8.3 et 19.2). **Le jeu ne s'arrête pas quand il est battu** : tu ressors et tu continues à explorer librement [DÉCIDÉ] Patrick (14 déc.) (section 4.18).

**Étape 6 : la fin**
- **Le roi est battu, la ville est à 100 %, et tous les lots de la ville sont achetés** : la scène finale se joue, et le panneau de la ville devient **SDF KINGDOM**. [DÉCIDÉ] Ensuite, on peut continuer à jouer (section 4.18).

**Ce qui débloque quoi, en un tableau**

| Ce que tu fais | Ce que ça débloque | Section |
|---|---|---|
| **Faire la mission du garde de la barrière** (lui coudre une pièce chaude avec les Ember Crystals de l'Underground et de la fourrure) | **Le chemin de sortie** : le monde plus vaste, à partir de Blackwood [DÉCIDÉ] | 00.7, 8.2, 7.14 |
| **Trouver la petite cabane au fond de Blackwood**, puis l'acheter au Land Office | Ta vraie base : le premier téléporteur, le coffre partagé, 2 machines et un établi. Avant, ta base est la grotte | 6.2 |
| **Apprivoiser une bête de somme** | Aller un peu plus vite qu'à pied, avec plus de stock. Plus tu avances, plus les bêtes sont rapides | 3.8 |
| Gagner de l'XP (vendre, coudre, fouiller, assimiler, combattre) | Les niveaux du joueur : patrons, tissus, machines, bins plus rares, la boutique de la High Street (niveau 30) | 4.10 |
| Ramasser un tissu de créature pour la première fois | Le patron de cette pièce | 4.10 |
| Vendre à un passant | Il devient intéressé, puis sa barre « Rejoindre » monte jusqu'à 100 % : il devient membre | 4.2 |
| Donner une job à un membre | Il vend, recrute, coud, livre ou vole pour toi (selon son trust) | 4.4, 4.5 |
| Rénover la chapelle | +2 membres au travail par niveau, et du trust | 6.3 |
| Battre une créature sacrée une fois, puis lui donner sa pièce sacrée | Elle entre dans le culte : un perk et une pièce de gear unique | 4.5.1, 13.9 |
| Prendre une faction (battre, racheter ou assimiler son chef) | Son territoire et le bâtiment de son biome ; ses membres, tu les assimiles un par un | 7.0 |
| Battre le gardien d'un coin | Le droit d'acheter le bâtiment de ce biome | 6.4 |
| Tuer le **Scroll Master** d'un biome (une fois) | **Toute la carte de ce biome** [DÉCIDÉ] | 7.0 |
| Monter le % de la ville | Les événements de l'histoire (25, 50, 75, 99 %) | 4.16 |
| Battre le roi | Le château, et le dernier 1 % de la ville | 8.3, 4.17 |

**La progression, en clair** : il n'y a **pas de niveau requis** pour entrer dans un biome : **tout est ouvert**. [DÉCIDÉ] Ce qui te bloque, c'est **la force de ton gear** : un biome trop dur te détruit. Chaque biome affiche sa difficulté et les stats conseillées à chaque palier (section 2.2).

### 00.8 La carte, en clair

> **Rappel** : la carte se découvre en avançant (section 7.0). **Pas de flèche de quête** : ce sont les repères qu'on voit de loin qui guident le joueur (section 00.11).

**Le monde est une île** entourée par la mer. [DÉCIDÉ] **La mer est seulement un décor** : on ne va pas dessus, pas de barque, pas de biome de mer. Le jeu se joue sur terre. [DÉCIDÉ] Patrick (14 déc.) Le dessin de Patrick est dans `carte_patrick_2026-12-14.jpeg` et recopié en schéma à la section 7.0. Ce qui est marqué **défaut** est la réponse à construire en attendant celle de Patrick (section 00.13).

**La forme de l'île, du sud-ouest au nord**

1. **La vallée de départ**, au sud-ouest : **Dunmere** et **le Gros Château**, **entourés par Glimmerhollow** du côté de la terre [DÉCIDÉ]. La ville garde sa plage et son vieux quai sur la mer à l'ouest, comme décor [PROPOSÉ]. **On ne sort pas de Glimmerhollow** : une grosse pente, trop d'arbres ou de gros rochers tout autour [DÉCIDÉ] (au nord, la chaîne de montagnes jusqu'au Pic ; à l'est, le mur de Blackwood ; au sud, des rochers et une pente jusqu'à la mer [défaut]).
2. **Le chemin de sortie** : **la seule sortie vers le monde plus vaste**. [DÉCIDÉ] Il part de Dunmere **vers la droite** (l'est), fait **une courbe** à travers le bord de Glimmerhollow, et sort **au coin en bas à droite** (le sud-est). [DÉCIDÉ] Patrick (14 déc.) C'est un vieux chemin de terre, sans créature hostile [défaut]. **Un garde le bloque**, à une barrière, jusqu'à ce que tu fasses sa mission (00.7, étape 1). [DÉCIDÉ]
3. **Les 3 trous de grotte** dans la chaîne, au nord de la vallée : les 3 entrées de **The Underground**. **On y entre par les grottes, dans la forêt de Glimmerhollow, comme sur le dessin de Patrick** [DÉCIDÉ] Patrick (14 déc.) (pas de grand trou, pas d'échelles). **Les 3 mènent dans The Underground, mais ce sont 3 entrées très différentes qui t'amènent à des endroits différents de la grotte** [DÉCIDÉ] Patrick (14 déc.) (section 6.7, lignes 4 à 6), et **leurs 3 chemins finissent par se rejoindre** [DÉCIDÉ] Patrick (14 déc.). **On ne sort pas de la vallée par là.** [DÉCIDÉ]
4. **Le reste de l'île**, dans l'ordre de la route : **Blackwood** (l'est, jusqu'au sud), **The Moor** (le sud-est, au bord de la mer), **The Mire** (à l'est du Pic, au milieu), **la Random Forest** (entre le marais et le Blood Quarter), **le Blood Quarter** (le nord-ouest, fortifié), **les Pics Blancs** (tout le nord), puis **le Pic** (au centre). **The Ruins** est au nord-est, et **les îles flottantes** sont dans le ciel. **La mer** fait le tour de l'île. [DÉCIDÉ]

**La taille de la carte** [DÉCIDÉ] Patrick (14 déc.) : **la carte est grande**, pour que **marcher compte dans l'histoire** et que **les téléporteurs sauvent du vrai temps**. Les chiffres [PROPOSÉ] :
- L'île fait **environ 6 km d'ouest en est et 4,5 km du sud au nord**. La mer tout autour est **un décor** : on la voit jusqu'à l'horizon, mais on n'y va pas. [DÉCIDÉ] Patrick (14 déc.)
- À la course (7 m/s), traverser l'île prend **environ 15 minutes** ; à la marche, **environ 25**.
- **De la ville au bout du chemin de sortie : 3 à 4 minutes à pied. De la ville au Blood Quarter ou aux Pics Blancs : 15 à 20 minutes.**
- Chaque biome fait **au moins 600 m à 1,2 km de large**. Sur le chemin, il y a toujours quelque chose : un repère au loin, un coffre, des créatures, un feu de camp, des ruines. **Une marche ne doit jamais être vide.**
- Entre deux de tes cabanes, le téléporteur doit sauver **au moins 3 minutes** de marche. **Une cabane par biome, bien espacées** [DÉCIDÉ] Patrick (14 déc.) : au moins 850 m à vol d'oiseau entre deux cabanes [PROPOSÉ]. La carte de 6 km sur 4,5 km suffit pour les 12 (les places : section 6.4).
- **Dehors, c'est un seul monde ouvert, sans coupure** entre les biomes [DÉCIDÉ]. **The Underground et the Floating Isles sont des zones à part**, avec un passage au noir d'une seconde pour y entrer, comme les intérieurs [DÉCIDÉ] (section 6.7).
- **Comment charger une carte aussi grande** dans le navigateur : section 18.7.

**Tous les lieux, où ils sont, et comment on y arrive**

| Lieu | Où il est | Comment on y arrive | Statut |
|---|---|---|---|
| **Dunmere, la ville** | Le sud-ouest de l'île, **entourée par Glimmerhollow** du côté de la terre, en pente vers la mer à l'ouest. En bas : la plage et le quai, puis le Low ; au milieu : Market Square ; en haut : la High Street, puis le château (section 5.1) | C'est le départ | [DÉCIDÉ] |
| **Le Gros Château** | En High Street, à l'est, vers Glimmerhollow et le Pic | Une route en lacets monte du quai au château | [DÉCIDÉ] |
| **Blackstrand Beach** et **le quai** | Au Low, à l'ouest, au bord de la mer | À pied ou en monture | [DÉCIDÉ] |
| **L'Undercroft** (le black market) | Sous le Low, après les égouts | L'entrée des égouts dans le Low, avec la pièce trouée de Kester | [DÉCIDÉ] |
| **Glimmerhollow** | **Tout autour de la ville**, du côté de la terre, jusqu'à la chaîne au nord (au sud du Pic). Fermé tout autour : pente, arbres ou rochers | Directement depuis la ville | [DÉCIDÉ] |
| **Hollowstep**, le village des gnomes | Dans Glimmerhollow, caché [PROPOSÉ] : dans **un cercle de champignons morts**, loin des sentiers. On entre par **une tige tombée et creuse**, comme un tunnel | Par Glimmerhollow ; il faut le trouver | [DÉCIDÉ] caché ; [PROPOSÉ] l'endroit |
| **Ta grotte** (le départ) | **Au pied du Pic, du côté de Glimmerhollow**, dans l'entrée du trou de grotte du milieu (le plus près du Pic). Tu dors dans l'entrée ; plus loin, c'est l'Underground. | **Un sentier sûr** (sans créature hostile) longe le bord de Glimmerhollow, de la ville à la grotte | [DÉCIDÉ] |
| **La chute d'eau du pied du Pic** et **la salle cachée** (*the Underfall*) | **Au pied du Pic, du côté de Glimmerhollow**, un peu à l'ouest de ta grotte [PROPOSÉ] le côté. L'eau tombe des falaises dans un bassin | En longeant le pied du Pic depuis ta grotte ; tu marches **sous la chute**, sur une corniche, pour entrer | [DÉCIDÉ] la chute et la salle ; [PROPOSÉ] l'endroit exact |
| **The Underground** | Sous la chaîne de montagnes, au nord de la vallée | Par ses 3 trous de grotte, dans Glimmerhollow | [DÉCIDÉ] |
| **Le chemin de sortie** et **la barrière du garde** | Il part de Dunmere vers la droite (l'est), fait une courbe dans le bord de Glimmerhollow, et sort **au coin sud-est**, où se tient le garde | Depuis la ville, à pied. **La barrière est fermée** tant que tu n'as pas fait la mission du garde (00.7, étape 1) | [DÉCIDÉ] |
| **Thornhollow Cottage** | **Une petite cabane cachée au fond de Blackwood**, vers le bout de la forêt | Tu la **découvres en explorant** Blackwood, et tu l'achètes plus tard | [DÉCIDÉ] |
| **Blackwood** | Juste à la sortie de la vallée, à l'est, jusqu'au sud de l'île. Le bord (le plus facile) est au bout du chemin de sortie ; le fond (le camp des goblins, et la petite cabane cachée) est plus loin dans la forêt | Par le chemin de sortie, après la barrière du garde | [DÉCIDÉ] |
| **The Moor** et **Greyfell Tower** | Le sud-est, au bord de la mer | Après Blackwood | [DÉCIDÉ] le Moor ; [PROPOSÉ] la tour |
| **The Mire** et **les îlots des Sharters** | À l'est du Pic, au milieu de l'île | Après la lande | [DÉCIDÉ] le marais ; [PROPOSÉ] les îlots |
| **La Random Forest** | Tous les coins de forêt sans nom. Le gros morceau est entre le marais et le Blood Quarter | Après le marais | [DÉCIDÉ] |
| **Le Mega Tree** | Juste au sud du Blood Quarter | Par la Random Forest | [DÉCIDÉ] la place ; **l'arbre lui-même est le boss** [DÉCIDÉ] (7.13) |
| **Le Blood Quarter** et **Redmourn House** | Le nord-ouest, **entouré de fortifications** | **Il faut passer des barrages** pour entrer | [DÉCIDÉ] |
| **Le col** | Entre le Blood Quarter et les Pics Blancs | Depuis le Blood Quarter | [DÉCIDÉ] |
| **Les Pics Blancs** | Tout le nord de l'île, d'ouest en est | Par le col, ou par leur pied au sud | [DÉCIDÉ] |
| **Ironroot Hold**, la porte des nains | **Juste au nord du marais**, avant la neige [DÉCIDÉ] Patrick (14 déc.). Caché [PROPOSÉ] : au fond d'**un ravin étroit** dans les collines de roche noire, noyé dans la brume du marais. On voit d'abord **les yeux de pierre qui brûlent** à travers la brume | Depuis le marais ; **pas besoin d'entrer dans les Pics Blancs** | [DÉCIDÉ] la place ; [PROPOSÉ] le ravin |
| **The Great Crater** | Au nord du Pic, dans les Pics Blancs | Par les Pics Blancs ; **on n'y descend pas vraiment : un téléporteur dans le cratère t'envoie dans l'arène du boss** [DÉCIDÉ] Patrick (14 déc.) | [DÉCIDÉ] la place ; **une créature mythique et bizarre, la seule de la carte** [DÉCIDÉ] (7.6) |
| **Le Pic** | Au centre de l'île | **Seulement par le fond des Pics Blancs** : des chemins en hauteur **de montagne en montagne** (une montagne passe en partie au-dessus du chemin), puis **des îles flottantes à traverser** jusqu'au Pic, qui est énorme. C'est **Summit Road**. Ces îles ont le look des îles flottantes, mais elles sont **à part** du biome des îles flottantes. **Le côté de ta grotte est une falaise qu'on ne monte pas.** | [DÉCIDÉ] |
| **Highcairn Refuge** et **les feux de camp** | Le refuge au sommet du Pic ; un feu de camp à chaque palier de la montée | En montant le Pic | [PROPOSÉ] |
| **The Ruins** | Le nord-est de l'île | Depuis l'est des Pics Blancs ou le nord du marais | [DÉCIDÉ] la place |
| **Le point vers les îles flottantes** | **Au bout de The Ruins**, petit, caché et difficile à trouver | Il faut le chercher : aucun marqueur | [DÉCIDÉ] |
| **Les îles flottantes** et **Skyreach Light** | Dans le ciel, au-dessus du nord-est | **Seulement par le portail magique du point caché de The Ruins** [DÉCIDÉ] Patrick (14 déc.) ; ensuite, par le téléporteur du phare | [DÉCIDÉ] |
| **Les maisons de linge** | Une par biome, **dans un endroit random, cool et un peu caché** : les trouver est un défi (la cachette de chacune est à la section 9.5). Seule Mother Agathe, dans le Low, est facile à trouver | Aucun marqueur | [DÉCIDÉ] une par biome, cachée ; [PROPOSÉ] les cachettes |
| **Les Dunmere Vaults** (ton stockage) | Dans le Low | — | [DÉCIDÉ] |

**La difficulté dans un biome** [DÉCIDÉ] Patrick (14 déc.) : à peu près **pareille partout** ; seules les **gangs d'ennemis** rendent un coin plus dur (section 3.2). Exceptions : The Underground (plus dur en descendant) et le Pic (4 paliers).

**Pas de char** [DÉCIDÉ] Patrick (14 déc.) : **le char est enlevé du jeu au complet**. Le héros ne conduit jamais. On se déplace **à pied, sur une monture ou par téléporteur**. Le char de scrap de la démo (touche F) est à enlever. **Les bêtes de somme** du culte sont le moyen de transport (section 3.8). [DÉCIDÉ]

**Où acheter quoi**

**Tous les lots et tous les bâtiments s'achètent au même endroit : le Land Office** (*the Land Office*), chez **Master Quill**, sur **la High Street**. [DÉCIDÉ] Quand tu choisis un lot, **une carte s'ouvre** et montre où il est et à côté de quoi, avec un bouton **« Marquer sur ma carte »** pour aller le voir avant de payer. [DÉCIDÉ]

| Ce que tu achètes | Où il est | Où tu l'achètes | La condition pour l'acheter |
|---|---|---|---|
| **Thornhollow Cottage** | Une cabane cachée au fond de Blackwood [DÉCIDÉ] | Land Office | **L'avoir trouvée** en explorant Blackwood [DÉCIDÉ], puis 1 200 $ [PROPOSÉ]. Pas de gardien. |
| **Les agrandissements de la maison** (atelier, chapelle, quartiers, armurerie, sanctuaire, entrepôt, Banner Tower) et **la rénovation de la chapelle** | Dans ta maison | **Dans ta maison**, au tableau des travaux [défaut] | Argent + matériaux des biomes (section 6.3) |
| **Les 68 lots de la ville** (échoppe au marché, auberge, maisons du Low, de la place et de la High Street, plage, boutique de la High Street, les 3 marchands, les Dunmere Vaults) | Partout dans Dunmere (section 5.8) | Land Office | L'argent. La boutique de la High Street : niveau 30. Les 3 marchands : après 75 % de la ville. |
| **Le bâtiment de chaque biome** (un seul par biome) | Dans son biome (tableau plus haut et section 6.4) | Land Office | **Y être allé et avoir battu le gardien du coin** [DÉCIDÉ] |
| **La planque des Sharters** | En ville | Ne s'achète pas | Prendre les Sharters |
| **Le château** | En High Street | Ne s'achète pas | Battre le roi |
| **Les machines à coudre, les ciseaux, les sacs, les patrons** | L'échoppe de machines, dans le Low | Au marchand | Les niveaux du joueur (section 4.10) |
| **Les tissus de la ville** | La maison de Mother Agathe (bins et piles au poids), les ventes de garage | Sur place | Les bins plus rares : les niveaux (section 9.5) |
| **Les armes** | Dagny (la forge sur roues, dans le Low) ; Varn à Ironroot Hold (Rares et plus) | Au forgeron | Ironroot : après l'entrée de Thane Gorrim dans le culte |
| **Revendre tes pièces** | Le prêteur sur gages, dans le Low | Au prêteur | — |

### 00.9 DARK FANTASY : ce que ça veut dire, partout

> **Patrick insiste : le jeu est DARK FANTASY. Il faut que ce soit bien compris.** [DÉCIDÉ] Chaque décor, chaque personnage, chaque créature, chaque menu et chaque son doit le dire.

**Le ton** : un royaume médiéval **sombre, pauvre, cruel et triste**, après la chute du vieux monde. La beauté existe (un coucher de soleil orangé, des vitraux, des champignons qui brillent), mais **elle est inquiétante**, jamais mignonne. L'humour est **dans les dialogues** (sec, sombre, drôle), **jamais dans le look**.

**L'ambiance** : la solitude, le danger, la crasse, le froid, la misère en bas, la richesse froide en haut. Le monde a l'air **vieux, usé et menaçant**. On a un peu peur d'aller plus loin, et c'est ça qui rend la découverte bonne.

**Les couleurs** :
- **Sombres et ternes** : on assombrit tout de **20 à 30 %** (section 16.7). Des bruns, des gris, des noirs, des violets sombres, des verts malades, des rouges de sang.
- **Les couleurs vives sont rares** : réservées aux **lumières** (feux, lanternes, fenêtres jaune chaud, champignons, runes) et aux **tissus rares**. Elles brillent justement parce que tout le reste est sombre.
- Chaque biome a **sa couleur** qu'on reconnaît de loin (section 16.4).

**La lumière** :
- **Basse et dramatique** : le soleil couchant orangé, la nuit violette étoilée, les fenêtres jaune chaud, les feux qui dansent (section 16.3).
- **Le brouillard** coloré partout, épais, qui cache le loin.
- **Jamais un beau ciel bleu en ville.** Le jour en ville est gris pollué.
- **Les ombres sont profondes** : des coins vraiment sombres, où la lumière d'un feu fait toute la différence.

**Le son** : instruments médiévaux mêlés à des sons du vieux monde abîmés, du vent, des cris de bêtes au loin, peu de musique pendant l'exploration, une musique forte pour les boss (section 17).

**Ce qu'il faut ÉVITER, absolument** :
- **Le cartoon** : pas de proportions mignonnes, pas de gros yeux brillants mignons, pas de couleurs bonbon, pas de contours noirs de bande dessinée.
- **Le clair et joyeux** : pas de ciel bleu parfait, pas d'herbe vert fluo, pas de lumière plate et égale partout, pas de couleurs pastel.
- **Le moderne et propre** : pas de surfaces lisses et brillantes, pas de verre propre, pas de béton neuf, pas de néons partout (très peu de néons, section 16.5), pas d'interface plate et moderne.
- **Le réalisme moderne** : pas d'ombres douces partout, pas de reflets parfaits, pas de PBR (section 16.2).

**Le test** : **si une capture d'écran pourrait passer pour un jeu mobile coloré ou un jeu moderne réaliste, c'est raté.** Elle doit ressembler à un jeu sombre de PS2 de 2004.

### 00.10 LE LOOK PS2 : les cibles et la liste de contrôle

> **Patrick veut un look old PS2, et qu'il reste comme ça partout, du premier écran à la fin.** [DÉCIDÉ] Le détail et les sources sont à la section 16.2.

**Les cibles techniques**

| Élément | La cible |
|---|---|
| Les polygones | Héros : **2 500 à 6 000 triangles** avec ses vêtements. Passants : **1 000 à 3 000**. Créatures : **500** (petites) à **8 000** (boss). Le monstre du roi : environ **8 000** au maximum. Facettes visibles (*flat shading*). |
| Les textures | **Peintes à la main**, **256 à 512 px** pour les personnages et les grands objets, **64 à 128 px** pour les petits. **32 à 64 couleurs** par texture. Assombries. |
| Le filtrage | **Bilinéaire**. Perspective correcte. **Pas de sommets qui tremblent** (ça, c'est la PS1). |
| Le relief | **Pas de normal maps, pas de PBR.** Le relief est peint dans la texture. |
| L'éclairage | **Par sommet** (Gouraud), couleurs cuites dans les sommets pour les décors, **8 vraies lumières au maximum** (les plus proches). |
| Les ombres | **Ombres rondes** sous les personnages et les créatures. |
| Le brouillard | **De distance, coloré**, de la couleur du ciel du biome. |
| Le métal et l'eau | **Reflet d'environnement** (*sphere map*). |
| Les effets d'image | **Bloom léger** autour des lumières, **léger flou**, **tramage 15 bits** sur l'image finale. |
| La végétation et les franges | **Alpha test** (transparence tout ou rien), pas de transparence douce. |
| La résolution | Dynamique. Option : rendu en **640 × 448** puis agrandi. |
| Le loin | Apparition des objets au loin cachée par le brouillard ; **2 ou 3 niveaux de détail** pour les personnages lointains. |
| Les visages | **Peints dans la texture**. Bouche fixe, ou 2 images (ouverte, fermée). |

**La liste de contrôle, à refaire pour chaque nouveau décor, personnage, créature ou menu**

- [ ] Ça respecte le budget de triangles et la taille des textures.
- [ ] Les textures sont peintes, assombries, avec peu de couleurs, et la crasse est là.
- [ ] Aucune normal map, aucun matériau PBR, aucune ombre douce.
- [ ] L'éclairage est par sommet, le brouillard est de la couleur du biome.
- [ ] Les couleurs vives sont seulement sur les lumières et les tissus rares.
- [ ] Ça ressemble à l'image de référence du biome (section 16.14).
- [ ] À côté du reste du jeu, ça a l'air de **venir du même jeu**.
- [ ] Ça passe le test dark fantasy (section 00.9).
- [ ] Ça ne copie aucun personnage, lieu ou logo d'un jeu existant.

### 00.11 Les inspirations d'Elden Ring, et comment les faire

> **On s'inspire de la façon de faire, jamais du contenu.** [DÉCIDÉ] Aucun nom, aucune créature, aucun lieu, aucun objet, aucune interface d'Elden Ring ni de Dark Souls. Le Mega Tree, par exemple, ne doit ressembler à l'arbre d'aucun jeu connu.

| Ce qu'on veut | Comment le faire dans SDF Kingdom |
|---|---|
| **Le combat qui a du poids** | Un coup lancé ne s'annule pas ; l'endurance limite les coups, les roulades et la course ; la roulade a des images d'invincibilité ; le verrouillage garde la cible à l'écran. Tout est à la section 10.9, avec les chiffres dans `combat.json`. |
| **Sentir chaque coup** | Un **arrêt sur image** très court quand un coup touche, un petit tremblement de caméra pour les gros coups, un éclair sur la cible, un son d'impact par matière, un recul (section 00.12). |
| **Les boss qu'on apprend** | Chaque attaque a une **pose d'annonce** bien lisible ; après une série, le boss a une **ouverture** ; les gros boss ont **un équilibre** qu'on casse pour les mettre à genoux ; une **2e phase** qui change le rythme. Une arène pensée pour le combat : de la place pour rouler, pas de coins où la caméra se coince (sections 10.9.7 et 16.12). Une barre de vie en bas avec le nom. |
| **Explorer un monde ouvert** | **Tout est ouvert dès le début.** [DÉCIDÉ] Ce qui guide, c'est **la difficulté qu'on sent** et **ce qu'on voit**. |
| **Des repères qu'on voit de loin** | Le Pic, le château, le Mega Tree, les fortifications du Blood Quarter, the Great Crater, les tours en ruine : on les voit au-dessus du brouillard, et **si tu le vois, tu peux y aller**. Place les repères pour qu'on les voie depuis les routes. |
| **Découvrir sans flèche de quête** | **Aucune flèche, aucun point d'objectif.** La carte se découvre en marchant et en tuant **le Scroll Master** de chaque biome (section 7.0). Les indices viennent des **gens** (les rumeurs de l'auberge, les crieurs, Old Moss), des **descriptions des tissus et des pièces**, et du **décor** (un cadavre, une trace, une porte cachée). Le joueur peut **marquer lui-même** des points sur sa carte. |
| **Récompenser la curiosité** | Des **coins cachés** partout : une grotte derrière une cascade, un coffre sur une corniche, une créature très rare qui sort seulement la nuit ou sous la pluie, **le point caché vers les îles flottantes**. Chaque détour donne quelque chose. |
| **La carte en couches** | La vallée fermée au début, puis la route qui s'ouvre, puis la hauteur : **le Pic** qu'on voit tout le jeu et qu'on monte à la fin. Des barrages (le Blood Quarter), des passages (le col), de la hauteur (le Pic, les îles). |
| **Des points de repos** | Les **feux de camp** de la montée du Pic (des points de sauvegarde) et **tes bâtiments** avec leur téléporteur. |
| **Les mini-boss qui gardent les coins** | Le **gardien** de chaque coin (section 6.4) et les mini-boss : on les bat, et le coin s'ouvre. |
| **L'atmosphère** | Peu de musique quand on explore : du vent, des bêtes au loin, ses pas. Une musique forte pour les boss. Le brouillard, la lumière basse, la solitude (section 00.9). |
| **La mort qui fait réfléchir** | Les deux modes, facile et dur (section 3.5). |

### 00.12 Les animations, la physique et les collisions [PROPOSÉ] le détail

> **Patrick veut des belles animations, une bonne physique et des bonnes collisions.** [DÉCIDÉ] **Quand la section 10.9 donne un chiffre, c'est elle qui gagne.** Tous les chiffres d'ici vont dans `combat.json` ou `balance.json`.

**Les animations à faire, par type de personnage** (en plus de la section 16.11)

| Type | Animations |
|---|---|
| **Le héros** | Repos, marche, jogging, course, saut, double saut, chute, atterrissage (léger et lourd), 3 roulades et le pas en arrière, pas de côté verrouillé (4 directions), les attaques de chaque famille d'armes, coup chargé, broncher, être renversé, se relever, mourir, nager, planer, coudre assis, vendre, ses gestes (8.1), monter et descendre d'une monture, ramasser, ouvrir un coffre |
| **Les passants** | Repos (plusieurs variantes), marche, parler, regarder une pièce, acheter, réagir à SDF (intéressé, méfiant), fuir, avoir peur de la Garde, porter la tuque SDF |
| **La Garde** | Patrouille, courir, frapper, arrêter le héros, siffler (les étoiles) |
| **Les membres au travail** | Vendre au kiosque, recruter (parler), coudre à la machine, livrer (porter une caisse, monter une monture), voler (accroupi, la nuit), écouter à la réunion |
| **Les créatures à 4 pattes** | Repos, marche, course, 2 ou 3 attaques avec leur annonce, broncher, mourir, et pour celles qu'on assimile : **se calmer et s'asseoir** |
| **Les créatures qui volent ou nagent** | Vol ou nage, plongée, attaques, chute ou mort |
| **Les boss** | Une **pose d'annonce par attaque**, la pose d'ouverture, la pose déséquilibré (à genoux), le changement de phase, la mort |
| **Le roi** | Ses deux phases (8.3 et 19.2) : la 2e forme a des tentacules, des petits bras et une langue qui bougent chacun de leur côté |

**Les mélanges entre animations**
- Passer d'une animation à l'autre par un **fondu court** (0,1 à 0,2 s), jamais d'un coup sec.
- La marche, le jogging et la course se **mélangent selon la vitesse** ; les pas de côté verrouillé se mélangent **selon la direction**.
- **Les pieds ne glissent pas** : la vitesse de l'animation suit la vitesse réelle du personnage.
- **Broncher** se joue **par-dessus** l'animation en cours (les jambes continuent).
- Les capes et les franges : 3 ou 4 os de tissu qui suivent avec un peu de retard (16.11).
- **Pas de poupée de chiffon** (*ragdoll*) : à la PS2, on joue une animation de mort.

**Sentir les coups**
- **Arrêt sur image** de 3 à 6 images (à 60 images par seconde) quand un coup touche, plus long pour les gros coups.
- Un **éclair blanc** sur la cible, un **petit tremblement de caméra** pour les coups lourds, un **son d'impact** selon la matière (chair, métal, pierre), des **éclats** (fils, poussière, sang sombre), un **recul** selon le poids.

**Les formes de collision**
- **Le héros** : une **capsule** (rayon environ 0,35 m, hauteur 1,83 m).
- **Les créatures** : une capsule ou une sphère selon leur taille ; **les gros boss** : plusieurs capsules, une par grosse partie du corps.
- **Les coups** : chaque attaque a une **zone de frappe** collée à l'arme ou au membre, **active seulement pendant les images actives du coup** (10.9.5) ; chaque corps a ses **zones de dégâts**. On ne touche jamais deux fois avec le même coup.
- **Le décor** : des **formes de collision simplifiées** (boîtes, formes convexes), séparées des modèles qu'on voit. Pas de collision avec l'herbe et les petits objets. **Toutes les surfaces où on marche ont une collision**, sans trou.
- **L'eau et les zones** (froid, poison, vase) : des volumes qui déclenchent leurs effets.

**Le contrôleur du personnage**
- Une capsule déplacée par le code, à **pas fixe de 60 Hz** (comme le combat, 10.9).
- Un test du sol à chaque pas : le héros reste **collé au sol** dans les pentes et les escaliers. **Pente maximale : 45°** ; **marche maximale : 0,3 m** sans sauter.
- **La gravité** et les sauts suivent la section 10.9.4.
- Les déplacements rapides (roulade, chute, projectiles) sont **découpés en petits pas** pour ne jamais traverser un mur mince.

**Ne jamais tomber à travers le sol**
- Chaque terrain et chaque plancher a une collision. On le **teste à pied** avant de mettre le décor (section 00.6).
- **Un filet de sécurité** : si le héros ou une créature passe sous le monde, on le remet au **dernier endroit sûr** où il était debout, et on note le bug dans `BUGS.md` pour le régler.
- **Jamais de téléportation dans un mur** : le téléporteur, le retour après une défaite et le filet de sécurité vérifient que la place est libre.

**La librairie de physique** : three.js n'en a pas. Une petite librairie connue (par exemple **Rapier**), ou du code maison pour les capsules et le sol. **Demande à Patrick avant d'ajouter une librairie au projet.** [PROPOSÉ]

### 00.13 Les choix encore ouverts, avec le défaut à construire

Les lignes marquées **Décidé** ont la réponse de Patrick. Pour les autres, il n'a pas encore répondu : **en attendant, construis le défaut**, facile à changer. **Quand Patrick répond, sa réponse remplace le défaut.** Le détail de chaque question est dans la section indiquée.

| # | La question | Le défaut à construire en attendant | Section |
|---|---|---|---|
| 1 | **Le fil rouge de l'histoire** | **Décidé** (14 déc.) : **la Philmore Malediction** (section 15.0). Les pistes A, B et C sont retirées. **Ne pas coder** les pouvoirs 1 à 4, la Ferveur ni la pourriture. | 15.0 |
| 2 | **Le bas du corps de la 2e forme du roi** | **Décidé** (14 déc.) : **les pattes d'araignée** (`11_patte_isolee.png`) | 19.2 |
| 3 | **L'ordre des 12 biomes** | **Décidé** (14 déc.) : l'ordre et les niveaux de la section 7.0. Ses bords et ses fonds vont dans `biomes.json`. | 7.0 |
| 4 | **La ville et Glimmerhollow** | **Décidé** (14 déc.) : **Glimmerhollow entoure la ville**. On n'en sort pas (pente, arbres, rochers), sauf par les 3 entrées de l'Underground (vers le bas) et **le chemin de sortie, gardé** | 7.0, 00.8 |
| 5 | **Ta grotte** | **Décidé** (14 déc.) : au pied du Pic, du côté de Glimmerhollow, dans l'entrée du trou de grotte du milieu, avec un sentier sûr depuis la ville. C'est ta base tant que tu n'as pas Thornhollow Cottage | 6.1, 00.8 |
| 6 | **La Thornhollow Cottage** | **Décidé** (14 déc.) : une petite cabane cachée **au fond de Blackwood**, qu'on découvre en explorant et qu'on achète plus tard | 6.2, 00.8 |
| 7 | **Le chemin de sortie** | **Décidé** (14 déc.) : il part de Dunmere vers la droite, fait une courbe et sort au coin sud-est de Glimmerhollow, où se tient le garde | 7.0, 00.8 |
| 8 | **Le vieux tunnel sous la montagne** | **Décidé** (14 déc.) : **enlevé**. À la place, une **chute d'eau au pied du Pic** cache une salle secrète avec un **boss rare** à battre pour une pièce spéciale | 7.10, 00.8 |
| 9 | **Les îles flottantes sur le chemin du Pic** | **Décidé** (14 déc.) : elles ont le look du biome des îles flottantes et en font un peu partie, mais elles sont **à part** : tu peux pas aller de ces îles au biome des îles flottantes, ni l'inverse, même par téléporteur. « Deux trucs séparés, mais ensemble un peu. » Le nom (*Summit Road*) et les créatures : [PROPOSÉ] | 7.6, 7.9, 7.10 |
| 10 | **Les paliers du Pic** | **Décidé** (14 déc.) : le Pic est à **85 à 96**. Les 4 paliers gardent leur look : 85 à 87 (l'arrivée par Summit Road), 88 à 90 (les falaises), 91 à 93 (les glaciers), 94 à 96 (le sommet) [PROPOSÉ] le découpage. Le pied, du côté de ta grotte, est un décor qu'on ne monte pas. | 7.10 |
| 11 | **The Great Crater et le Mega Tree** | **Décidé** (14 déc.) : dans le cratère, **une créature mythique et bizarre, la seule de son espèce sur toute la carte** ; le **Mega Tree devient lui-même le boss**. Les créatures et les combats : [PROPOSÉ] (7.6 et 7.13) | 7.6, 7.13 |
| 12 | **Le contenu des 3 nouveaux biomes** (The Ruins, The Random Forest, The Underground) | **Décidé** (14 déc.) : **Underground** = rats mineurs et bêtes plus bas, de plus en plus dur en descendant, des minéraux d'enchantement partout (meilleurs au fond) ; **Ruins** = robots et vieille technologie ; **Random Forest** = plein de créatures différentes, et une créature folle à 0,01 % avec du très bon équipement. Les créatures et les chiffres : [PROPOSÉ] (7.12 à 7.14, 12.6). **Pas encore** de faction, de bâtiment ni de maison de linge. | 7.12 à 7.14, 12.6 |
| 13 | **La mer** | **Décidé** (14 déc.) : **toute la partie mer est enlevée**. La mer autour de l'île est seulement un décor : pas de barque, pas de biome de mer, pas de chasse en mer. Le jeu se joue sur terre, et le chemin du garde reste la seule sortie de Glimmerhollow. | 7.8, 20 |
| 14 | **Les images des îles flottantes et du Pic** | Suivre les fiches (7.9 et 7.10), les palettes (16.4) et `prompts_biomes.md` | 16.14 |
| 15 | **La place d'Ironroot Hold, de Hollowstep, des maisons de linge** | **Décidé** (14 déc.) : des endroits **random, cool, un peu cachés** ; les trouver est un défi. **Ironroot Hold** est juste au nord du marais, hors de la neige. Les cachettes : [PROPOSÉ] (00.8 et 9.5) | 00.8, 9.5 |
| 16 | **La difficulté dans un biome** | **Décidé** (14 déc.) : la même difficulté partout ; les coins plus durs viennent seulement des gangs d'ennemis. The Underground devient plus dur en descendant. Les Pics Blancs sont durs dès l'entrée. La place des gangs : [PROPOSÉ] dans chaque fiche | 3.2, 7.0 |
| 17 | **Le look du château** (Patrick doit envoyer des photos) | **Décidé** (14 déc.) : **un château immense**. En attendant les photos, suivre la description des sections 5.2 et 8.3 ; les photos remplaceront les détails | 5.2, 8.3 |
| 18 | **Les noms propres** des bâtiments et des personnages proposés | **Décidé** (14 déc.) : Patrick valide **tous les noms** du document d'un coup ; il changera plus tard ceux qui ne lui plaisent pas | 19.4 |
| 19 | **La carte qu'on découvre** | **Décidé** (14 déc.) : **un Scroll Master par biome, la ville comprise**, chacun différent. Tu le tues une fois, tu as toute la carte du biome. Plus de vieux plan caché, plus de carte de la ville donnée par Mother Agathe. Les 12 Scroll Masters : [PROPOSÉ] | 7.0 |
| 20 | **Les bêtes de somme** : lesquelles, et leurs stats | **Décidé** (14 déc.) : des **montures mythiques**, pas des animaux normaux. **Sept** : la mule, le bélier et le yak restent, version mythique. **Les noms** [DÉCIDÉ] Patrick (14 déc.) : Lantern Mule, Stormhorn, Mire Toad, Ashfang, Twin-Tail, Frostback, Grove Bear (section 3.8). Les construire après le combat et la couture | 3.8 |
| 21 | **Le char** | **Décidé** (14 déc.) : **enlevé du jeu**, pas de char. À pied, en monture ou par téléporteur | 3.8 |
| 22 | **Le nom du garde de la barrière, et la fourrure de sa pièce** | **Décidé** (14 déc.) : Hobb Garrow, et sa pièce s'appelle l'Ember Coat. La fourrure : la vieille fourrure des bins de Mother Agathe [PROPOSÉ] | 8.2 |

---


## 0. Comment utiliser ce document

### 0.1 Pour qui

Ce document est la référence unique pour construire le jeu. Une personne ou une IA qui le lit du début à la fin doit pouvoir bâtir le jeu sans poser de question, sauf sur les points listés à la [section 19](#19-les-décisions-en-attente). Pour chacun de ces points, un **défaut à construire en attendant** est donné à la section 00.13.

### 0.2 Les trois statuts

Chaque idée porte un statut. **Ne change jamais une idée [DÉCIDÉ] sans demander à Patrick.**

| Statut | Ce que ça veut dire | Ce que le développeur fait |
|---|---|---|
| **[DÉCIDÉ]** | Patrick l'a dit ou l'a approuvé. | On le construit tel quel. |
| **[PROPOSÉ]** | Une proposition de Claude, pas encore approuvée. | On le construit comme base, en le gardant facile à changer (données dans des fichiers de config, pas codées en dur). |
| **[À DÉCIDER]** | Une question ouverte. | On met un emplacement vide ou une version temporaire, et on attend la réponse de Patrick (section 19). |

Quand une ligne mélange les deux, le statut suit chaque morceau : par exemple « [DÉCIDÉ] l'idée, [PROPOSÉ] les chiffres ».

**Tous les noms sont décidés** [DÉCIDÉ] Patrick (14 déc.) : Patrick a validé **d'un coup tous les noms propres** du document (lieux, bâtiments, personnages, créatures, boss, objets, coffres, boutiques, montures, etc.). Il changera plus tard ceux qui ne lui plaisent pas. Donc **un [PROPOSÉ] ne porte jamais sur un nom** : quand une ligne marquée [PROPOSÉ] contient un nom, le nom est [DÉCIDÉ] et seul le reste (look, chiffres, prix, places, combat) reste [PROPOSÉ]. **Seule exception** : les noms ajoutés après cette validation sont marqués « nom [PROPOSÉ] » tant que Patrick ne les a pas vus (the Moonpool Shoal).

### 0.3 La langue

- **Le jeu est en anglais** [DÉCIDÉ] : tous les textes à l'écran, les noms de lieux, de créatures, d'objets et les dialogues.
- **Ce document est en français** pour que Patrick le lise. Les noms qui apparaissent dans le jeu sont donnés **en anglais**, avec le nom français entre parenthèses la première fois. Le lexique complet est à la [section 21](#21-lexique-français--anglais-noms-dans-le-jeu).
- Les dialogues de la section 15 sont en français : il faut les traduire en anglais en gardant le ton (sec, sombre, drôle).
- Les noms anglais déjà dans la démo (Old Moss, Gloomhound, Blackwood, the Low…) sont [DÉCIDÉ]. Les autres noms anglais de ce document sont [PROPOSÉ].

### 0.4 Les chiffres

Toutes les stats, tous les prix et toutes les formules sont des **valeurs de départ** [PROPOSÉ], à ajuster en testant le jeu. Patrick a demandé qu'on les garde comme base. Règle pour le code : **toutes les valeurs de ce document vont dans des fichiers de données** (JSON ou équivalent), jamais dans la logique.

### 0.5 Le ton à respecter partout

- Sombre, avec de l'illégal (voler, arnaquer, se battre, tuer), mais ça reste le fun. [DÉCIDÉ]
- **Aucun contenu sexuel à l'écran.** [DÉCIDÉ]
- **On ne copie jamais** un personnage, une histoire, un lieu ou un logo d'un jeu existant. On peut s'inspirer d'un *style* (le look PS2), jamais d'un contenu. [DÉCIDÉ]

---

## 1. Le jeu en bref

### 1.1 En une phrase

**SDF Kingdom** est un Tycoon libre en 3D, à la 3e personne, où tu bâtis un culte-marque de vêtements jusqu'à posséder toute une ville, et où ce que tu couds, tu le portes pour te battre. [DÉCIDÉ]

### 1.2 La fiche

| Élément | Valeur | Statut |
|---|---|---|
| Titre | SDF Kingdom | [DÉCIDÉ] |
| Genre | Tycoon en monde ouvert + combat d'action-RPG à la 3e personne | [DÉCIDÉ] |
| Caméra | 3e personne, derrière le personnage | [DÉCIDÉ] |
| Plateforme de départ | Navigateur (three.js). Un moteur (Godot) seulement si le jeu devient sérieux. | [DÉCIDÉ] |
| Langue du jeu | Anglais | [DÉCIDÉ] |
| Look | Dark fantasy, old PS2 | [DÉCIDÉ] |
| Ton | Sombre et drôle, illégal, sans contenu sexuel | [DÉCIDÉ] |
| Héros | Muet, nom choisi par le joueur | [DÉCIDÉ] |
| Structure | Pas de chapitres, pas de missions à la chaîne. Les achats et la force du gear font avancer l'histoire. Une mission arrive de temps en temps seulement. | [DÉCIDÉ] |
| But | Battre le roi, amener 100 % de la ville dans le culte ET acheter toute la ville. Dunmere devient alors SDF Kingdom. | [DÉCIDÉ] |
| Game over | Aucun. Deux modes quand tu te fais battre (facile et dur). | [DÉCIDÉ] |

### 1.3 Le pitch [DÉCIDÉ]

**Le pitch** [DÉCIDÉ] Patrick (14 déc.), mot pour mot :

> « Le roi Dunmere V a jeté la malédiction Philmore, qui empêche son peuple de créer ses vêtements. Toi, tu combats chaque monstre pour ramener les gens à la raison, tu leur vends tes pièces pour qu'ils rejoignent ton culte, puis tu reconquiers le royaume au complet. »

- **Les mots de Patrick** (dits au téléphone, gardés tels quels) : « SDF Kingdom est un jeu de combat où tu dois essayer de faire revenir les personnes qui n'ont plus le sens de la créativité et qui n'ont plus le droit de créer leurs vêtements à cause du roi, qui leur a envoyé une malédiction, le roi Dunmere V, avec son truc de peau. Et donc, toi, ton but, c'est de combattre chaque monstre pour les faire revenir à la raison, et ensuite leur vendre des pièces pour qu'ils rejoignent ton culte et ton clan, pour ensuite essayer de reconquérir le royaume entier. »
- **Qui a lancé la malédiction** [DÉCIDÉ] Patrick (14 déc.) : **c'est Dunmere V qui l'a lancée**. L'idée venait de son père, Dunmere IV, mais c'est le fils qui a réussi à le faire. Le pitch est donc exact, et la section 15.0 est corrigée.
- **En anglais pour le jeu** [PROPOSÉ] (page du jeu, écran titre) : *"King Dunmere V cast the Philmore Malediction, and his people can no longer make their own clothes. Fight every monster to bring people back to their senses, sell them your pieces so they join your cult, then take back the whole kingdom."*

### 1.4 Ce que veut dire SDF

SDF veut dire *Sans Domicile Fixe*. Dans ce monde, les SDF sont les nomades qui cousent du neuf avec les restes du vieux monde. La marque SDF, c'est la force rendue au monde ordinaire. [DÉCIDÉ] le sens.

### 1.5 L'univers en un paragraphe

Le monde moderne s'est effondré, puis il est redevenu médiéval, mais la tech existe encore : drones, quelques néons ici et là (très peu), chars sur roues rafistolés. [DÉCIDÉ] On appelle la chute du vieux monde **le Grand Froid** (*the Great Cold*) : un hiver qui n'a jamais fini dans le Nord. C'est de là que le héros arrive. [PROPOSÉ] Le royaume s'appelle **Dunmere** : une ville en pente au bord de la mer, la misère en bas, le château en haut, et autour, sur une île entourée par la mer, onze autres biomes de plus en plus dangereux (12 avec la ville). [DÉCIDÉ] la ville en pente, la mer, le nom proposé Dunmere.

---

## 2. La boucle de jeu et les piliers

### 2.1 La boucle principale [DÉCIDÉ]

```
   chasser des créatures ──► récolter leurs tissus ──► coudre du gear plus fort
          ▲                                                    │
          │                                                    ▼
   aller plus loin, là où c'est plus dur ◄── porter le gear (stats de combat)
          
   EN MÊME TEMPS :
   coudre des pièces ──► les vendre ──► argent + XP ──► acheter des bâtiments
          │
          └──► chaque vente fait monter l'envie du client de rejoindre le culte
                     ──► les membres TRAVAILLENT pour toi ET ACHÈTENT
```

1. **Tu chasses** des créatures pour leurs tissus (ou tu en achètes en ville).
2. **Tu couds** des pièces avec ces tissus. Une pièce a des stats.
3. **Tu portes** tes pièces : elles sont ton armure. Ton gear plus fort te laisse aller plus loin.
4. **Plus loin**, les créatures sont plus fortes et donnent des tissus plus rares.
5. **En même temps, tu vends** tes pièces. L'argent achète des bâtiments, de l'équipement et des tissus. Chaque vente fait entrer le client un peu plus dans le culte.
6. **Les membres** du culte travaillent pour toi (ils vendent, cousent, volent, recrutent, livrent) et achètent tes pièces.

### 2.2 Les trois choses qui font avancer le joueur [DÉCIDÉ]

| Ce qui avance | Ce que ça change | Où on le voit |
|---|---|---|
| **La force du gear** (les stats de ce que tu portes) | Les zones où tu tiens le coup : tous les biomes sont ouverts, mais les plus durs te détruisent si ton gear est faible | Tes stats totales dans l'inventaire, et la difficulté avec les stats conseillées affichées à chaque palier |
| **Les bâtiments achetés** | Tes téléporteurs, tes revenus, tes avantages | La carte : chaque bâtiment allume un point |
| **Le % de la ville dans le culte** | Les événements de l'histoire, et la fin | Les gens dans la rue portent SDF, les bannières changent |

Les **niveaux du joueur** (XP) débloquent aussi les tissus, les patrons et les magasins. [DÉCIDÉ]

### 2.3 Les quatre piliers du design [PROPOSÉ]

1. **Ce que tu couds, tu le portes.** Il n'y a pas d'armure achetée : toute ta défense sort de ta machine à coudre. Seules les armes viennent des nains.
2. **La distance, c'est la difficulté.** Plus tu t'éloignes de ta vallée de départ, plus c'est dur. On n'a pas besoin de flèches de quête : la carte elle-même dit où tu peux aller.
3. **Le culte se voit dans la rue.** Aucun chiffre ne remplace le plaisir de voir des tuques SDF partout dans le Low.
4. **Chaque gros boss est un choix.** Le tuer donne un tissu rare. Le battre une fois, puis lui coudre une pièce sacrée, le fait entrer dans le culte, avec un perk et une pièce de gear unique. Les deux sont utiles.

---

## 3. Les règles de base

### 3.1 Le temps [DÉCIDÉ]

- Le cycle jour/nuit roule tout seul. **On ne dort pas** pour passer au lendemain.
- **Une journée = 12 minutes réelles : 8 minutes de jour, 4 minutes de nuit.**
- L'illégal se fait la nuit.

Les détails [PROPOSÉ] :

| Élément | Valeur |
|---|---|
| 1 heure du jeu | 30 secondes réelles |
| Le jour | De 6 h à 22 h (16 heures du jeu = 8 minutes) |
| La nuit | De 22 h à 6 h (8 heures du jeu = 4 minutes) |
| Le coucher de soleil | De 19 h à 22 h : lumière orangée qui descend |
| Les heures de l'illégal | De 22 h à 4 h : voler, les coups louches. Après 4 h, la Garde se réveille et l'aube arrive. |
| Une semaine | 7 jours du jeu = 84 minutes réelles. Les jours ont des noms anglais (Monday…Sunday). La réunion du culte se fait une fois par semaine. |
| La démo | Touche **T** : passe du coucher de soleil à la nuit (outil de test) |

**La nuit, tout monte d'un palier** [PROPOSÉ] : les créatures sont plus fortes (voir 3.2), et certaines créatures rares sortent seulement la nuit.

### 3.2 La carte et la difficulté [DÉCIDÉ]

- **Tous les biomes sont ouverts dès le départ. Il n'y a pas de niveau requis** : tu peux aller partout, même si tu n'es pas prêt. [DÉCIDÉ]
- **Chaque biome a une difficulté sur 100.** C'est un chiffre **relatif**, pour comparer les biomes entre eux. Ce n'est pas une barrière. [DÉCIDÉ] Le classement est à la section 7.0.
- **La ville est l'endroit de base**, le plus facile. Ensuite Blackwood. Les îles flottantes sont parmi les plus dures. [DÉCIDÉ]
- **Dans un biome, c'est à peu près la même difficulté partout.** [DÉCIDÉ] Patrick (14 déc.) : il n'y a plus de bord facile et de fond dur. Ce qui rend un coin plus dur, c'est **une gang d'ennemis** qui s'y tient (un camp, un nid, une meute). Tu la vois de loin, et tu choisis d'y aller ou non.
- **Une exception : The Underground**, où **plus tu descends, plus c'est dur**. [DÉCIDÉ] **Les Pics Blancs** sont durs **dès l'entrée**. [DÉCIDÉ]
- La montagne (le Pic) monte par paliers : plus tu grimpes, plus c'est dur. [DÉCIDÉ]
- **Il n'y a pas de dernier biome.** Tu vas où ton gear te le permet. [DÉCIDÉ]
- **La place des biomes sur la carte** : Patrick a dessiné la carte le 14 décembre (section 7.0). [DÉCIDÉ] C'est une île. La ville est entourée par Glimmerhollow, une vallée fermée au sud-ouest, avec **un seul chemin pour sortir**, et Patrick a donné **une route** : Blackwood, la lande, le marais, la Random Forest, le Blood Quarter, puis les Pics Blancs. Le Pic ne se monte que par les Pics Blancs. Il y a maintenant **12 biomes** (la mer est seulement un décor) : The Ruins, The Random Forest et The Underground sont nouveaux. [DÉCIDÉ] Un nouvel ordre de difficulté qui suit cette route est proposé à la section 7.0. [PROPOSÉ]

Comment ça marche dans le code [PROPOSÉ] :

1. **Chaque biome a une difficulté de base** (le premier chiffre du tableau de la section 7.0). Partout dans le biome, les créatures communes sont à cette difficulté, ± 2.
2. **Les gangs** : chaque biome a **3 à 6 gangs** placées à la main (un camp de goblins, une fourmilière, un nid de rats…). Une gang a sa propre difficulté, entre la base + 3 et **le chiffre du haut** du biome (le deuxième chiffre du tableau). Elle reste au même endroit, se voit de loin (feux, bannières, bruit), et revient 3 jours de jeu après que tu l'as vidée. Chaque gang a sa difficulté dans `biomes.json`.
   - **The Underground** : la difficulté monte **avec la profondeur**, de la base en haut jusqu'au chiffre du haut aux puits noirs.
   - **Le Pic** garde ses **4 paliers** (section 7.10). [DÉCIDÉ]
3. **Quand tu entres dans un biome, ou que tu arrives à 30 m d'une gang**, un petit bandeau apparaît en haut de l'écran pendant 3 secondes : le nom du biome (ou de la gang), sa **difficulté sur 100** et les **stats conseillées** (Vie et Défense, tableau de la section 10.4). Le chiffre est **blanc** si ta Vie et ta Défense sont au moins égales aux stats conseillées, **jaune** si l'une des deux est plus basse, **rouge** si les deux sont sous les deux tiers (tu vas te faire détruire). **Ça ne bloque rien** : c'est un avertissement.
4. **La difficulté d'une créature commune** = la base du biome (ou celle de sa gang), ± 2 au hasard.
5. **La nuit**, toutes les créatures gagnent **+5 de difficulté** (« tout monte d'un palier »).

Le calcul de la difficulté d'un endroit [PROPOSÉ] :

```
difficulte = base du biome                      (partout)
difficulte = difficulte de la gang              (dans le cercle d'une gang)
Underground : base + (haut - base) × profondeur (profondeur entre 0 et 1)
Pic : la marche du palier (4 paliers, section 7.10)
```

### 3.3 Pas de niveau de gear [DÉCIDÉ]

- **Il n'y a pas de niveau de gear.** Ta force vient **seulement des stats de ce que tu portes** (Vie, Défense, Attaque, Vitesse, Vitesse d'attaque…) et de ton arme. Plus tu as de bonnes pièces sur toi, meilleur tu es. [DÉCIDÉ]
- **Les armes et les vêtements n'ont pas de niveau requis.** Tu portes une pièce dès que tu l'as. [DÉCIDÉ] Ce qui te limite, c'est d'avoir les tissus, les matériaux, le patron et la machine pour la faire (sections 11 et 12). [PROPOSÉ]
- Pour savoir si tu es prêt pour une zone, tu compares **ta Vie et ta Défense** aux **stats conseillées** de sa difficulté (section 10.4).

> **Explication.** Le **niveau du joueur** (avec l'XP, section 4.10) existe toujours, mais à part : il débloque des tissus, des patrons, des machines et des magasins. **Il ne donne aucune stat de combat.**

### 3.4 Le combat, en résumé

Le combat se joue à la 3e personne, en temps réel, **inspiré de Dark Souls et d'Elden Ring** : les combats de boss doivent être amusants, pas plats. [DÉCIDÉ] Coups, coups chargés, **roulade avec des images d'invincibilité** [DÉCIDÉ], **Lock-on** [DÉCIDÉ], endurance [PROPOSÉ]. Les formules sont à la [section 10](#10-le-combat--stats-et-formules), les mouvements, la roulade et le verrouillage à la [section 10.9](#109-le-mouvement-la-roulade-et-le-verrouillage).

### 3.5 Se faire battre : deux modes [DÉCIDÉ]

**Pas de game over.** [DÉCIDÉ] Le joueur choisit son mode au début de la partie. [DÉCIDÉ] une version plus dure et une plus facile.

| | Mode facile (*Easy*) | Mode dur (*Hard*) |
|---|---|---|
| Où tu reviens | **À la dernière cabane où tu es passé** (ou ta grotte si tu n'as pas encore de cabane) [PROPOSÉ]. **Dans une arène de boss : juste devant son entrée** [DÉCIDÉ]. **Dans le château : au dernier point de passage** [DÉCIDÉ]. Sur le Pic : au dernier feu de camp [PROPOSÉ]. On ne dort pas : il n'y a pas de lit [DÉCIDÉ] | Pareil |
| Ce que tu transportais (sac) | Perdu [DÉCIDÉ] | Perdu |
| Ce que tu portes sur toi | Gardé | Une pièce de gear au hasard (pas l'arme, pas une pièce de créature) tombe là où tu es tombé |
| Ton argent | Gardé | -10 % |
| La pièce tombée | — | Une icône sur la carte marque l'endroit. Tu as **jusqu'à la nuit suivante** pour aller la chercher [DÉCIDÉ dans le scénario] : jusqu'à 22 h du lendemain. [PROPOSÉ] l'heure Après, les Sharters la ramassent : elle peut revenir à l'Undercroft, à prix fort (×3 sa valeur). |
| Le gear des créatures assimilées | Ne tombe jamais | Ne tombe jamais |
| Les téléporteurs [DÉCIDÉ] l'idée | **Plus de téléporteurs.** [PROPOSÉ] lesquels : en plus de tes bâtiments, un téléporteur gratuit à chaque feu de camp du Pic et au point caché de The Ruins qui monte aux îles flottantes. Ils s'allument quand tu y passes la première fois. | **Moins de téléporteurs** : seulement ceux de tes bâtiments achetés. |

Le détail est [PROPOSÉ], sauf ce qui est marqué.

- On peut passer du mode dur au mode facile en tout temps, mais **pas l'inverse**. [PROPOSÉ]
- Contre le roi, les gardes reviennent à chaque essai, mais **un mini-boss battu reste battu**. [PROPOSÉ]
- Se faire arrêter par la Garde compte comme se faire battre (tu te retrouves en cellule au château, puis on te jette dehors au matin dans le Low : même perte que ton mode). [PROPOSÉ] Dans le Document maître, se faire arrêter ou défoncer fait perdre l'inventaire. [DÉCIDÉ]

### 3.6 La Garde et les étoiles [DÉCIDÉ]

La Garde du roi remplace la police. [DÉCIDÉ] Elle a un niveau d'alerte de **0 à 5 étoiles**. [DÉCIDÉ] **Tuer un civil met les étoiles au maximum.** [DÉCIDÉ]

Le détail [PROPOSÉ] :

| Action vue par un garde ou un civil | Étoiles |
|---|---|
| Voler à l'étalage, voler un passant | +1 |
| Frapper un civil | +1 |
| Frapper un garde | +2 |
| Entrer dans une zone fermée (High Street la nuit, château) | +1 |
| Porter SDF sur la High Street après le Rag Edict (50 %) | +1 (une fois par passage) |
| Tuer un civil | 5 (maximum) |
| Tuer un garde | 5 |

| Étoiles | Qui te court après |
|---|---|
| 1 | Un garde à pied te demande de t'arrêter, puis te frappe |
| 2 | Trois gardes, et un drone qui te suit |
| 3 | Des gardes avec lances électriques, deux drones |
| 4 | Des chevaliers en armure lourde se joignent |
| 5 | Captain Bristol Berry en personne (créature très rare de la ville, section 7.4) |

- **Perdre les étoiles** : sortir de la vue de tous les gardes et drones pendant 30 secondes fait baisser d'une étoile. Entrer dans un de tes bâtiments les fait tomber à 0 **si personne ne t'a vu entrer**.
- **Le téléporteur ne marche pas** quand tu as des étoiles. [PROPOSÉ]
- La **cagoule** baisse les étoiles (voir la Gloomfur Balaclava et le perk des cagoules rares).

### 3.7 L'illégal [DÉCIDÉ]

Voler, arnaquer, se battre, tuer, et d'autres coups à trouver. [DÉCIDÉ] Les coups prévus [PROPOSÉ] :

| Coup | Quand | Ce que ça donne | Le risque |
|---|---|---|---|
| Voler à l'étalage | Jour ou nuit | Un objet ou un tissu | Vu = +1 étoile |
| Voler un passant (pickpocket) | Jour ou nuit | De l'argent (5 à 40 $ selon le quartier) | Vu = +1 étoile, le passant ne s'assimilera plus jamais |
| Entrer chez Mother Agathe par la porte d'en arrière | La nuit | Un tour de bin gratuit | Vu = +1 étoile, alarme |
| Arnaquer (vendre une pièce en disant qu'elle a des pouvoirs) | Jour | Prix +30 % sur une vente | 20 % de chance que le client s'en rende compte : il te dénonce (+1 étoile) et sa barre de % retombe à 0 |
| « Jumper » quelqu'un (par tes membres) | Nuit | Reprendre une pièce vendue | Section 4.6 |
| Se battre, tuer | Tout le temps | — | Section 3.6 |

> L'arnaque reprend l'idée du Document maître : « on peut dire que les pièces ont des pouvoirs (de faux pouvoirs, pour vendre) ». [DÉCIDÉ] l'idée. Les pièces en tissu très rare ont, elles, de **vrais** perks. [DÉCIDÉ]

### 3.8 Les déplacements

- **À pied** : marche, course (Shift), roulade (Q). [DÉCIDÉ] (contrôles de la démo)
- **Pas de char** [DÉCIDÉ] Patrick (14 déc.) : **le char est enlevé du jeu au complet**. Le héros ne conduit jamais. On se déplace **à pied, sur une monture ou par téléporteur**, c'est tout, parce que la carte est grande exprès pour que **marcher compte** (section 00.8). **Pour Claude Code** : enlève du jeu **la touche F et le char de scrap de la démo**. **Personne ne conduit de char**, ni toi ni les PNJ [DÉCIDÉ] Patrick (14 déc.) : Brannoc et les chauffeurs du culte livrent sur une monture. Les vieux chars rafistolés du vieux monde restent seulement **dans le décor**, en carcasses (le camp Khemdeck, les rues).
- **Par téléporteur** : entre tes bâtiments (section 6.5). [DÉCIDÉ]
- **Les bêtes de somme** [DÉCIDÉ] Patrick (14 déc.) : l'autre moyen de transport, à part la marche, ce sont **des bêtes de somme que ton culte apprivoise**. Il y en a **plusieurs sortes**, chacune avec **ses stats**. **Plus tu avances dans le jeu, plus tes bêtes vont vite.** Elles vont **un peu plus vite qu'à pied**, **elles se fatiguent**, et **elles ne vont pas partout**. [DÉCIDÉ]
  - **Des montures mythiques** [DÉCIDÉ] Patrick (14 déc.) : pas des animaux normaux. Chaque bête a **quelque chose de plus**, comme les créatures du jeu. Patrick aime vraiment le crapaud, et veut aussi un gros loup, un gros renard et un gros ours. Il garde aussi la mule, le bélier et le yak, version mythique. **Sept montures en tout.** [DÉCIDÉ]
  - **Les bêtes et leurs stats** : **les 7 noms** [DÉCIDÉ] Patrick (14 déc.) ; [PROPOSÉ] le reste (la course à pied, c'est 7 m/s, mais elle vide ton endurance ; la bête trotte sans te fatiguer, elle) :

| Bête | À quoi elle ressemble | Où on la trouve | Pour l'apprivoiser | Trot | Trot avant de souffler | Stock | Son truc | Ne va pas |
|---|---|---|---|---|---|---|---|---|
| **Lantern Mule** | Une mule grise aux longues oreilles, avec **une touffe de champignons qui brillent** entre les oreilles | Une ferme abandonnée au bord de Blackwood | Lui coudre un **bât de jute** + 3 pommes | 5 m/s | 2 min | +15 | La première qu'on trouve. **Éclaire le chemin la nuit** | Marais, neige profonde, grottes, Pic, îles |
| **Stormhorn** | Un bélier aux **cornes en spirale où courent de petits éclairs** | The Moor | Un bât de laine + battre le vieux bélier du troupeau | 5,5 m/s | 3 min | +10 | **Monte les pentes raides**, et sa charge casse les barrières en bois | Eau profonde, grottes, Pic, îles |
| **Mire Toad** | Un crapaud géant, grand comme un cheval, avec de la **mousse et des champignons** sur le dos | The Mire | Un bât en Toad Skin | 5,5 m/s | 3 min | +15 | **Saute les ravins** et les flaques. Va dans le marais | Neige profonde, Pic, îles |
| **Ashfang** | Un **loup énorme** au poil gris cendre, aux **yeux de braise** | Blackwood | Un collier de cuir + battre la meute qui le suit | **7 m/s, la plus rapide** | 2 min | +5 | La plus rapide de toutes | Marais, grottes, Pic, îles |
| **Twin-Tail** | Un **grand renard** roux à **deux queues de fumée** | Random Forest | Un bât de laine + le suivre jusqu'à son terrier sans te faire voir | 6 m/s | 3 min | +10 | **Se faufile partout** : sous-bois, ruelles, passages étroits | Eau profonde, Pic, îles |
| **Frostback** | Un yak énorme à la **fourrure gelée**, des glaçons pendent de son ventre, et **son souffle gèle l'eau** | Les Pics Blancs | Un bât de Frost Fur | 6,5 m/s | 4 min | +25 | **Va dans la neige profonde**, et son souffle fait des ponts de glace sur l'eau peu profonde | Marais, grottes, îles |
| **Grove Bear** | Un **ours géant** avec **un petit arbre** qui pousse sur son dos | Les Pics Blancs (le bas, dans les bois) | Un bât de Frost Fur + du miel | 5 m/s | 5 min | **+30** | **La plus solide** : le plus de stock, souffle le moins, va dans la neige profonde | Marais, îles |

  - Les noms et les traits des sept bêtes sont [PROPOSÉ]. Les anciens noms (Grey Mule, Moor Ram, Pack Toad, Frost Yak) sont retirés.
  - **Quand elle souffle**, elle marche (4 m/s) pendant 30 secondes, puis elle peut trotter de nouveau. [PROPOSÉ]
  - **Ta bête ne passe pas le téléporteur.** Elle t'attend à l'enclos de ta base (un agrandissement de la maison, section 6.3) ou là où tu l'as laissée. Tu l'appelles d'un sifflet si elle est à moins de 200 m. [PROPOSÉ]
  - **À construire après** le combat et la couture (section 00.6). Lesquelles et leurs stats : section 00.13, point 20.
- **Les souliers que tu couds** montent ta vitesse de déplacement. [DÉCIDÉ] Patrick (14 déc.) C'est gardé petit, pour que marcher compte (section 13.6).

### 3.9 Les contrôles (clavier et souris) [DÉCIDÉ dans la démo]

| Touche | Action |
|---|---|
| W A S D | Bouger (verrouillé : tourner autour de la cible, section 10.9) |
| Shift (tenir) | Courir (coûte de l'endurance, section 10.9) |
| Clic gauche | Frapper (tenir = coup chargé [PROPOSÉ]) [DÉCIDÉ] |
| Q | Roulade (esquive, avec des images d'invincibilité, section 10.9) [DÉCIDÉ, démo] |
| Clic de la molette | Verrouiller un ennemi / déverrouiller [DÉCIDÉ] le verrouillage ; [PROPOSÉ] la touche |
| Molette vers le haut / le bas (verrouillé) | Changer de cible : la suivante à droite / à gauche [PROPOSÉ] |
| Espace | Sauter [DÉCIDÉ] (tenir en l'air = planer avec la Sail Cape ; 2e appui = double saut [PROPOSÉ]) |
| Clic droit | Le spécial de l'arme (harpon, nuage de spore…) ; viser avec la souris pour les armes à distance [PROPOSÉ] |
| H | Bandage : rend 80 de Vie, ou 250 pour un gros bandage (section 10.6) [PROPOSÉ] |
| E | Parler, utiliser, ramasser |
| T | Coucher de soleil ↔ nuit (test) |
| Glisser la souris | Tourner la caméra |
| I | Inventaire [PROPOSÉ] |
| Tab | Carte [PROPOSÉ] |
| P | Le menu du culte : membres, commandes, site SDF [PROPOSÉ] |
| 1 à 4 | Pouvoirs de créatures, si la direction A est choisie (section 19) [À DÉCIDER] |

**Espace sert seulement à sauter**, et la roulade garde sa touche **Q** : sauter et esquiver ne se mélangent jamais pendant un combat de boss. [PROPOSÉ] Ctrl ne sert plus (section 20).

## 4. Le culte SDF

Le culte, c'est le côté Tycoon du jeu : vendre, recruter, faire travailler tes membres. SDF est une marque de vêtements qui fonctionne comme une secte. [DÉCIDÉ]

> **Le cœur du jeu** [DÉCIDÉ] : l'histoire tourne **autour du culte et de la fabrication**. Elle est **plus sombre**, et le culte **finit par te dépasser**. Tu es **le roi du culte** : tu peux **convaincre et contrôler n'importe qui**. [DÉCIDÉ] Le fil rouge est décidé : **la Philmore Malediction** (section 15.0). Une discussion plus complète sur le culte est à venir (section 19.4).

### 4.1 Les passants et ce qu'ils achètent [DÉCIDÉ]

Chaque habitant de Dunmere (PNJ) a :

| Donnée | Valeurs | Statut |
|---|---|---|
| Nom | Tiré de la liste de la démo : Aldric, Bram, Cedric, Dunstan, Edda, Fenna, Gisla, Hamon, Isolde, Jory, Kester, Lys, Maud, Nell, Osric, Perrin, Quill, Rowan, Sabine, Tamsin, Ulric, Wynn, Brannoc, Hild, Mirela, Tobin, Elric, Yseult (on évite les noms des personnages nommés pour les passants) | [DÉCIDÉ] la liste |
| Classe | Pauvre (le Low), moyenne (la place), riche (la High Street) | [DÉCIDÉ] |
| Budget | Pauvre 5 à 30 $, moyen 20 à 120 $, riche 100 à 2 000 $ par achat | [PROPOSÉ] |
| État | Inconnu → Intéressé → Membre | [DÉCIDÉ] |

Ce qu'ils achètent [DÉCIDÉ] : **c'est simple, tu vends ton linge.** Ce qui change, c'est ce que chaque classe cherche :

- **Les pauvres (le Low) veulent du linge utile et chaud**, qui protège du froid. Une pièce leur plaît si elle protège bien : beaucoup de Vie, de Défense ou de résistance au froid.
- **Les riches (la High Street) achètent pour le style.** Une pièce leur plaît si elle a beaucoup de **Style**. Ils paient plus cher.
- **La classe moyenne (la place)** prend l'un ou l'autre : une pièce qui protège bien **ou** qui a du style. [PROPOSÉ]

« Une pièce leur plaît » veut dire, dans le code [PROPOSÉ] : pour les pauvres, Vie + Défense + résistance au froid de la pièce au-dessus de la moyenne des pièces de sa rareté ; pour les riches, le Style de la pièce au-dessus de la moyenne de sa rareté.

### 4.2 Devenir membre : deux barres, l'une après l'autre [DÉCIDÉ]

```
INCONNU ──(1re vente ou conversation)──► INTÉRESSÉ ──(barre « Rejoindre » à 100 %)──► MEMBRE
                                         │                                           │
                                         └ tu vois ce qu'il cherche                  └ la barre retombe à 0
                                                                                       et devient sa barre de TRUST
```

1. **L'inconnu.** Tu ne sais rien de lui.
2. **L'intéressé.** Après une vente ou une conversation, tu vois **ce qu'il cherche** (une icône au-dessus de sa tête quand tu le regardes : un bouclier pour « utile et chaud », une étoile pour « style »). Lui vendre ce qu'il cherche fait monter son **% pour rejoindre**.
3. **Plus tu lui vends, plus le % monte.** Il monte plus vite avec des **pièces rares** et des **pièces qui lui plaisent** (4.1).
4. **À 100 %, il rejoint le culte.** La barre retombe à 0 % et **devient sa barre de trust de membre**.

Le calcul du % pour rejoindre, à chaque vente [PROPOSÉ] :

```
gain = (4 + 6 × rang_rareté) × plaît × style × qualité
  rang_rareté : Commun 0, Peu commun 1, Rare 2, Épique 3, Légendaire 4, Mythique 5
  plaît       : 1,5 si la pièce lui plaît (section 4.1), sinon 1,0
  style       : 1 + (Style total que tu portes / 100)   (le Style vient de tes vêtements, section 10)
  qualité     : qualité de la pièce (0,8 à 1,2, section 11)
```

Autres façons de faire monter le % [PROPOSÉ] :

| Action | Gain |
|---|---|
| Réussir une commande custom pour lui | +25 % |
| Lui donner une pièce en cadeau | La moitié du gain d'une vente |
| Il voit un membre qu'il connaît porter SDF (passif, chaque jour) | +1 % |
| Le perk « Fourrure Légendaire » (section 4.15) | ×1,25 sur tous les gains des gens autour de toi |
| La pratique « La rareté et l’exclusivité » (pièces réservées) | Voir 4.7 (chapitre 8) |

Les tissus rares font monter le % plus vite. [DÉCIDÉ] C'est la formule ci-dessus.

### 4.3 Les membres ne te suivent pas [DÉCIDÉ]

- Les membres **ne te suivent pas** dans la rue.
- **Un membre vient quand tu l'appelles.** [DÉCIDÉ] [PROPOSÉ] le comment : depuis le menu du culte (touche P), il marche jusqu'à toi, ou il prend le téléporteur le plus proche s'il est loin.
- **Quand tu lui donnes une tâche, il est à l'endroit de sa tâche, et tu le vois la faire.** [DÉCIDÉ] Exemples de Patrick : tu lui dis « va vendre en ville », tu le vois **se promener en ville et essayer de vendre** aux passants. Tu lui dis « travaille dans mon atelier », tu le vois **à sa machine en train de coudre** tes vêtements. Même chose pour chaque job : le recruteur parle aux gens sur la place, le chauffeur conduit son char sur les routes, le ramasseur fouille son coin de biome, le garde fait sa ronde autour de ta base.
- **Les membres n'ont aucun besoin** : pas besoin de manger, de dormir, ni rien de même. [DÉCIDÉ]
- Tu vois ton culte grandir parce que **de plus en plus de gens dans les rues portent tes vêtements**.
- C'est discret : **en public, on fait comme si on ne se connaissait pas.**
- Chaque membre porte au moins une pièce SDF quand il sort (la pièce que tu lui as vendue, ou une tuque SDF de base). Plus son trust est haut, plus il en porte (voir le chapitre « L'Uniforme », 4.7).

### 4.4 Les jobs des membres [DÉCIDÉ]

Tu assignes une job à chaque membre. Il y en a cinq. [DÉCIDÉ] Le trust du membre détermine quelles jobs il accepte. [PROPOSÉ]

| Job (*anglais*) | Ce qu'il fait | Trust minimum [PROPOSÉ] | Où il travaille |
|---|---|---|---|
| Vendeur (*Seller*) | Vend tes pièces en stock, au prix que tu as fixé, sans toi | 0 % | Un coin de rue du Low, puis ton échoppe au marché |
| Recruteur (*Recruiter*) | Trouve des intéressés : il transforme des inconnus en intéressés et te les montre sur la carte | 20 % | La place, l'auberge |
| Couturier (*Tailor*) | Coud des pièces pour toi avec tes tissus, selon les patrons que tu lui donnes | 75 % (le travail à l'atelier vient en dernier, section 4.5) | L'atelier de ta maison (il lui faut une machine libre) |
| Chauffeur (*Driver*) | Fait les livraisons des commandes (commandes custom, site) et déplace ton stock entre tes bâtiments **sur une monture** [DÉCIDÉ] Patrick (14 déc.) (pas de char) | 50 % | Sur les routes |
| Voleur (*Thief*) | Vole des tissus et de l'argent la nuit. Peut « jumper » quelqu'un (4.6) | 65 % | Partout en ville, la nuit |

Combien un membre produit [PROPOSÉ] :

| Job | Production par jour du jeu |
|---|---|
| Vendeur | 1 vente par heure de jour (16 par jour) si le stock le permet. Chance de vente = la même que pour toi (4.9), avec un malus de 10 %. |
| Recruteur | 2 nouveaux intéressés par jour |
| Couturier | 1 pièce toutes les 2 heures du jeu. Sa qualité est fixe : 85 % + (trust / 5) %, au maximum 105 %. |
| Chauffeur | Livre toutes les commandes du jour. Sans chauffeur, tu livres toi-même. |
| Voleur | 1 vol par nuit. Réussite = 50 % + trust / 4 %. Échec = le membre est arrêté 2 jours (il ne travaille pas). |

### 4.5 Le trust : la loyauté de chaque membre [DÉCIDÉ]

Le trust est la **jauge de loyauté** de chaque membre, de 0 à 100 %. [DÉCIDÉ] **Plus il te connaît, plus tu peux lui demander** : des services, de l'argent, des ordres, du travail. [DÉCIDÉ] À 100 %, un membre peut t'aider énormément. [DÉCIDÉ]

**Ce que tu peux demander, dans l'ordre** [DÉCIDÉ] l'ordre ; [PROPOSÉ] les seuils :

| Trust | Ce que tu peux lui demander | Exemples |
|---|---|---|
| 0 % et plus | **De petits services** | Venir à la réunion, porter une pièce SDF, vendre quelques pièces pour toi, te dire qui est intéressé |
| 25 % et plus | **De l'argent** | Un don (5 % de son budget), puis plus quand son trust monte : jusqu'à 25 % de son budget à 75 % de trust |
| 50 % et plus | **Des ordres** | Recruter, livrer, voler, « jumper » quelqu'un, surveiller ta base contre les Sharters |
| 75 % et plus | **Du travail à l'atelier** | Coudre pour toi, avec tes tissus |
| 100 % | **Tout** | Il fait tout ce que tu dis, sans jamais douter |

**Demander trop : le doute** [DÉCIDÉ] la règle ; [PROPOSÉ] le détail
- **Sous 100 %, un membre peut douter et partir si tu lui en demandes trop.** [DÉCIDÉ]
- Une demande au-dessus de son trust est « trop ». Il peut accepter quand même (chance = 50 % moins 5 % par tranche de 5 % qui manque), mais il perd 10 % de trust et passe en **doute** (un petit point d'interrogation gris au-dessus de sa tête, et « Doute » dans l'onglet *Members* du téléphone).
- Un membre en doute qui reçoit encore une demande de trop **quitte le culte** : il enlève ses pièces SDF, et il parle de toi en mal (les intéressés autour perdent 10 %).
- Le doute part si tu le laisses tranquille 3 jours, ou s'il vient à une réunion.
- **À 100 %, il t'appartient pour de bon : il ne doute plus et ne part jamais.** [DÉCIDÉ] C'est ce qui rend les derniers pourcentages précieux.

**Le côté sombre** [PROPOSÉ], lié à l'histoire : plus tu contrôles de monde, plus tu perds ton humanité. Chaque membre à 100 % assombrit un peu le héros (ses vêtements, son visage, la musique de ta base), et des membres à 100 % se mettent à faire des choses que tu n'as pas demandées : c'est le culte qui commence à te dépasser. L'histoire est à la section 15.0.

Comment le trust monte [PROPOSÉ] :

| Action | Trust |
|---|---|
| La réunion de la semaine (il est présent) | +10 % |
| Lui donner une pièce (cadeau) | +5 % (Commun) à +20 % (Légendaire ou Mythique) |
| Lui donner une pièce avec un perk | +10 % de plus |
| Chaque pièce de rénovation de la chapelle | +1 % à tous les membres (une fois) [DÉCIDÉ] « petit % » |
| Chaque chapitre de SDF Fulfilled écrit | +3 % à tous les membres |
| Le défendre pendant le raid (75 %) | +30 % |
| Ne pas venir à la réunion (tu la sautes) | -5 % à tous |
| Le laisser se faire arrêter sans payer sa caution (50 $) | -15 % |

Ce qu'un membre fait selon son trust [DÉCIDÉ] :

- Voler des choses.
- Vendre des vêtements pour toi.
- Coudre, faire des créations.
- « Jumper » quelqu'un pour reprendre une pièce.
- À 100 %, t'aider énormément : un membre à 100 % ne part jamais [DÉCIDÉ] ; il travaille 25 % plus vite, et il vient se battre à tes côtés pendant le raid. [PROPOSÉ]

### 4.5.1 Les races et les talents [DÉCIDÉ] les races et leurs jobs ; [PROPOSÉ] les chiffres

**Tu peux assimiler différentes races**, pas juste des humains. [DÉCIDÉ] **Chaque race a sa spécialité de travail**, alors tu as avantage à en assimiler plusieurs. [DÉCIDÉ] Il faut **plus que trois races**. [DÉCIDÉ] Les gnomes restent un peuple à part des nains (section 8.2).

**La règle des races** [DÉCIDÉ] :
- **Une race t'aide seulement une fois assimilée dans ton culte.** C'est le but d'assimiler : qu'ils travaillent pour toi ensuite.
- **N'importe quel membre peut faire n'importe quel job**, peu importe sa race. Mais **chaque race est plus efficace dans sa spécialité** : un humain peut transporter, mais moins bien qu'une fourmi-porteuse.
- Donc tu as avantage à assimiler **plein de races différentes** (fourmis, goblins, gnomes…) pour maximiser ton revenu.

**Combien plus efficace** [DÉCIDÉ] pour le moment, on pourra l'ajuster : un membre dans le job de sa race produit **50 % de plus** (ou fait 50 % mieux : plus de ventes, plus de qualité, plus de vols réussis). Sa faiblesse lui donne **-25 %** dans le job qui la touche. Aucune faiblesse n'interdit un job.

**Assimiler une race dans son biome : ça reste difficile** [DÉCIDÉ] :
- **La pièce sacrée sert seulement pour le chef de la race**, le big boss de son biome (ex. : The Ant Queen).
- **Assimiler le chef ne te donne pas toute sa race.** Ce serait trop cheaté (« j'ai une pièce sacrée, maintenant j'ai toutes les fourmis »).
- **Dans chaque biome, la plupart des créatures sont hostiles** et t'attaquent sans arrêt, parce que tu es chez elles. C'est la même règle **dans tous les biomes, avec les créatures de ce biome**, pas juste les fourmis. C'est ça qui rend chaque biome difficile (ex. : au marais, des créatures du marais t'attaquent constamment).
- **Seulement quelques individus ordinaires** (ex. : une fourmi normale, un Vasier, un Givrin) peuvent être assimilés, **un par un**, avec les deux barres de la section 4.2.

**Le chef : tu le bats, puis tu l'assimiles** [DÉCIDÉ] :
- Les créatures sont **possédées par quelque chose**. Le monde a **perdu la notion des beaux vêtements**, de la mode. [DÉCIDÉ] l'idée
- Pour assimiler une créature possédée, **tu la bats une fois** : ça chasse la possession de sa tête. **Ensuite tu lui donnes une pièce qui lui plaît vraiment** : elle entre dans ton culte. [DÉCIDÉ]
- **Tous les gros boss sont des créatures sacrées**, et ils marchent tous comme ça : tu les bats une fois, puis tu leur donnes **leur pièce sacrée**. [DÉCIDÉ] Tu peux aussi juste le battre et ne pas l'assimiler. [DÉCIDÉ]
- **Les mini-boss**, eux, tu dois **juste les battre**, pour avancer vers un gros boss ou plus loin dans le jeu. On ne les assimile pas. [DÉCIDÉ]
- **Assimiler le chef ne te donne pas toute sa race** : ça fait seulement apparaître **quelques individus amicaux de plus**, que tu recrutes un par un. [DÉCIDÉ]

**Qui est un gros boss, qui est un mini-boss** [DÉCIDÉ] la règle ; [PROPOSÉ] la liste :

| Type | Lesquels | Ce que tu fais |
|---|---|---|
| **Gros boss = créatures sacrées** | Le Pocket King, The Ant Queen, The Old Cap, The Elder Ring, The Toad Mother, Frostmage Haldis, Rusk Khemdeck, le Bigcap des Sky Gnomes, The Peak Elder | Tu le bats une fois, puis tu lui donnes sa pièce sacrée. Il entre dans le culte avec son perk et sa pièce de gear (section 13.9) |
| **Mini-boss** | Les gardiens des bâtiments (le chef des Drowned, le Khemdeck Warlord…), les gardiens du sommet, les mini-boss du château (Captain Bristol Berry, le Veneur, le Couturier du roi) | Tu le bats, c'est tout |
| **Très rares** (pas des boss de passage) | La Pack Mother, le Hollow Rider, The Frost Wyrm, The Walking Tree, The Wind Serpent | Des créatures fortes qui apparaissent peu. Tu les tues pour leur tissu (règle de la section 7.0). On ne les assimile pas |

Deux exceptions [PROPOSÉ] :
- **Old Moss** reste comme dans la démo : il n'est pas possédé, il n'y a pas de combat, tu lui donnes la Sacred Mantle. C'est la première créature sacrée, celle qui t'apprend le culte.
- **Jory Slate** (le chef des Sharters) est un humain de la ville, pas possédé : battre, racheter ou assimiler, comme avant (section 8.4).

**Racheter un chef** (section 8.4) reste une façon de prendre sa faction **sans l'assimiler** [PROPOSÉ]. Les gros boss qui n'avaient pas encore de pièce de gear (The Elder Ring, Haldis, Rusk, l'Amiral, Glorvina) en auront une : **à écrire plus tard** [PROPOSÉ].

**Les individus ordinaires des biomes** [PROPOSÉ] : même logique là où ça marche. Une créature possédée (une fourmi, un Vasier…) qui tombe à 0 de Vie ne meurt pas toujours : **1 fois sur 5**, elle tombe à genoux, libérée, avec un petit « ? » au-dessus de la tête. Tu as **30 secondes** pour lui donner une pièce de ton inventaire qui lui plaît (sa race a ses goûts, montrés sur sa fiche avec la touche E). Ensuite, elle passe par les deux barres de la section 4.2, comme un passant. Sinon, elle se relève et s'en va. Les humains de la ville ne sont **pas** possédés : on les recrute comme avant.

**Ce qui les possède, et pourquoi la mode a été perdue** [DÉCIDÉ] : **la Philmore Malediction**, lancée par le roi Dunmere V sur l'idée de son père (section 15.0). Les possédés voient ta couture comme une menace, et c'est pour ça qu'ils t'attaquent. Battre une créature une fois desserre sa malédiction, et ta pièce la brise. L'ancienne piste du fast fashion est retirée (section 20).

**Les stats de travail** [PROPOSÉ] : chaque membre a 5 stats, de 1 à 100 : **Couture** (*Sewing*), **Vente** (*Selling*), **Recrutement** (*Recruiting*), **Ruse** (*Cunning*, pour voler et « jumper ») et **Force** (*Brawn*, pour garder, transporter et ramasser). Elles s'ajoutent au trust dans les formules de production (4.4) : par exemple, la qualité d'un couturier devient 85 % + (trust / 5) % + (Couture / 10) %, au maximum 115 %.

**Deux jobs de plus** [DÉCIDÉ], pour que chaque race serve : **Garde** (*Guard* : protège un de tes bâtiments contre les Sharters et pendant le raid) et **Ramasseur** (*Gatherer* : va dans un biome où tu as un bâtiment et ramène chaque jour 2 à 4 tissus ou peaux communs de ce biome).

| Race (*anglais*) [DÉCIDÉ] | Où la trouver | Sa spécialité [DÉCIDÉ] ; les chiffres [PROPOSÉ] | Sa faiblesse [PROPOSÉ] |
|---|---|---|---|
| Humains (*Humans*) | La ville | **Vendre** [DÉCIDÉ] : Vente +20 | Bons partout, forts nulle part |
| Gnomes | Hollowstep, Glimmerhollow | **Fabriquer** [DÉCIDÉ] : Couture +20 (petits doigts) | Mauvais chauffeurs : -25 % (trop petits, ils tiennent mal sur une monture) |
| Goblins | Blackwood | **Voler** [DÉCIDÉ] : Ruse +20 | Vente -10 : ils font peur aux clients |
| Mushroom Folk | Glimmerhollow | **Recruter** : Recrutement +20, leurs spores calment les gens | Lents : 20 % moins de production |
| Moor Ants | The Moor (la faction des fourmis) | **Transporter** : chauffeurs qui portent 3 fois plus | Elles ne parlent pas : -25 % en vente et en recrutement |
| Mirefolk : mi-hommes, mi-crapauds, à la peau grise et luisante | The Mire, le marais | **Ramasser** : ramasseurs qui ramènent 2 fois plus de tissus et de peaux | Ils sentent la vase : Vente -15 |
| Khemdeck (les gars du clan de Rusk Khemdeck) | Le Blood Quarter | **Garder** : Force +20, ils se battent pendant le raid | Le trust monte 2 fois moins vite |
| Sky Gnomes [PROPOSÉ] | Les îles flottantes | **Recruter** : Recrutement +25 (ils parlent à tout le monde, et tout le monde les trouve drôles) | Distraits : 1 fois sur 5, ils oublient leur job et s'assoient pour manger un champignon |
| Frostlings : petits êtres pâles couverts de fourrure | Les Pics Blancs | **Travailler les fourrures** : Couture +15 sur la fourrure et le cuir, et ils ne craignent pas le froid | Ils supportent mal la chaleur : 20 % moins de production en ville |

Les nains sont à part : ils restent des forgerons et des mages (sections 7.6 et 12), pas une race de membres. [PROPOSÉ]

**Les talents : de meilleures personnes plus loin** [DÉCIDÉ] l'idée. Dans la nature, tu trouves des personnes qui ont de **meilleures capacités**. Plus tu avances, plus tu peux assimiler des personnes avec de **meilleures stats de fabrication ou de vente**. [DÉCIDÉ]

Comment ça marche [PROPOSÉ] :
- Les stats d'une personne dépendent de la **difficulté de l'endroit** où tu la trouves : de 5 à 20 dans le Low, jusqu'à 60 à 80 dans les biomes à 85 et plus.
- **1 personne sur 50** est un **talent** : une stat bien au-dessus (+30), avec une petite étoile au-dessus de sa tête quand tu la regardes. Un talent est plus dur à faire rejoindre (sa barre pour rejoindre monte 2 fois moins vite).
- Quand tu regardes quelqu'un (touche E), une petite fiche montre sa race et ses 5 stats, pour que tu choisisses qui recruter.
- Ces chiffres vont dans `members.json` (races, stats de base par difficulté, chance de talent).

### 4.6 « Jumper » quelqu'un [DÉCIDÉ]

Tu as vendu une pièce (une rare, par exemple) à quelqu'un qui n'est pas dans le culte. Tu demandes à des membres de lui sauter dessus pour la récupérer. **Il y a toujours un risque, proportionnel à ce que la pièce vaut**, pour que le joueur y pense à deux fois. [DÉCIDÉ]

Le calcul [PROPOSÉ] :

```
chance_de_réussite = 90 % − (valeur_de_la_pièce / 50) % + (trust moyen des membres envoyés / 4) %
                     (au minimum 10 %, au maximum 95 %)
en cas d'échec : un des membres envoyés est arrêté 3 jours, et la Garde gagne 1 étoile sur toi
en cas de réussite : la pièce revient dans ton stock, et la victime ne pourra plus jamais devenir membre
```

Il faut au moins 2 membres avec 80 % de trust ou plus. Un « jump » se commande aussi sur le marché noir du site (4.11).

### 4.7 SDF Fulfilled, le livre sacré [DÉCIDÉ]

- Le livre s'appelle ***SDF Fulfilled***. [DÉCIDÉ]
- Tu l'écris **un chapitre à la fois**, dans la partie religieuse de ta maison. Chaque chapitre **coûte du temps et de l'argent**. [DÉCIDÉ]
- **Chaque chapitre débloque une pratique du culte.** [DÉCIDÉ] Exemple donné par Patrick : « L'Uniforme » : les membres qui portent 2 pièces SDF donnent un bonus. [DÉCIDÉ]
- Le héros l'écrit, et **c'est Tobin qui le lit à voix haute** à la réunion, parce que le héros ne parle pas. [PROPOSÉ]

Il y a 11 chapitres, un par pratique du culte. [DÉCIDÉ] Le détail de chaque chapitre est [PROPOSÉ] :

| # | Chapitre (*anglais*) | Pratique réelle | Ce que ça débloque | Coût |
|---|---|---|---|---|
| 1 | *The Welcome* (L'Accueil) | Faire sentir la personne spéciale | Action **Complimenter** un intéressé : +3 % (une fois par jour par personne). Un cadeau à un intéressé compte double. | 200 $, 1 jour |
| 2 | *The Uniform* (L'Uniforme) [DÉCIDÉ] | Un uniforme | Chaque membre qui porte 2 pièces SDF ou plus te donne +1 % de prix de vente (maximum +25 %) | 400 $, 1 jour |
| 3 | *The Ranks* (Les Grades) | Les liens de pouvoir | Les membres ont des grades selon leur trust : Recrue (0-24), Fidèle (25-49), Couseur (50-74), Gardien (75-99), Apôtre (100). Chaque grade donne un petit bonus à sa job (+5 %). | 600 $, 2 jours |
| 4 | *The Word* (La Parole) | Des croyances communes | La réunion donne +15 % de trust au lieu de +10 % | 800 $, 2 jours |
| 5 | *The Gathering* (Le Rassemblement) | Des rassemblements dans des bâtiments | Les intéressés peuvent venir à la réunion : +5 % pour rejoindre | 1 000 $, 2 jours |
| 6 | *The Small Steps* (Les Petits Pas) | Demander peu, puis plus | Débloque les demandes : tu peux demander à un membre de l'argent (5 % de son budget), puis une heure de travail gratuit, puis un « jump », selon son trust | 1 500 $, 3 jours |
| 7 | *The Gift* (Le Don) | La réciprocité | Chaque cadeau donne +50 % de trust en plus | 2 000 $, 3 jours |
| 8 | *The Vault* (La Réserve) [DÉCIDÉ] Patrick (14 déc.) le nom | La rareté et l'exclusivité | Les pièces réservées aux membres : tu marques une pièce « réservée » et seuls tes membres peuvent l'acheter ; ils l'achètent à 100 % des chances si le prix est juste [PROPOSÉ] (les drops sont retirés) | 3 000 $, 3 jours |
| 9 | *Us and Them* (Nous contre eux) | Nous contre eux | Tes membres se battent pour toi contre les Sharters et les factions : ils ne se laissent plus voler | 4 000 $, 4 jours |
| 10 | *The Sacrifice* (Ce qu'on a donné) | Les coûts déjà investis | Plus un membre a dépensé chez toi, moins son trust peut baisser (perte divisée par 2 au-delà de 500 $ dépensés) | 5 000 $, 4 jours |
| 11 | *The Wall* (Le Mur) | L'isolement | Une action très sombre, avec des risques : un membre peut couper les liens avec ses proches. Il gagne +25 % de trust, mais 10 % de chance qu'un proche le dénonce : la Garde gagne 2 étoiles et tu perds le membre. | 6 000 $, 5 jours |


### 4.8 La réunion [DÉCIDÉ]

- Une **réunion** dans la partie religieuse de ta maison, **quand tu veux, mais une fois par semaine** : **+ trust** et un peu d'assimilation. [DÉCIDÉ]
- Tu ne peux pas la faire tant que tu vis dans la grotte (pas de partie religieuse).
- Pendant la réunion [PROPOSÉ] : courte scène, le héros monte sur la scène, Tobin lit le dernier chapitre. Tous les membres présents gagnent du trust. Les intéressés invités (chapitre 5) gagnent du %.
- Au 75 % de la ville, la Garde fait un raid pendant une réunion (scène 10).

### 4.9 Vendre : les prix et la chance de vente [DÉCIDÉ]

- **Les prix, c'est toi qui les fixes.** Trop cher, les gens n'achètent pas. Pas assez cher, tu perds de l'argent. [DÉCIDÉ]
- Tu vends toi-même dans la rue (tu tends la pièce, sans un mot), ou par tes vendeurs, ton échoppe et le site.

La valeur d'une pièce [PROPOSÉ] :

```
valeur = base_rareté × qualité × bonus_logo
  base_rareté : Commun 7, Peu commun 25, Rare 200, Épique 750, Légendaire 2 100, Mythique 5 600
  qualité  : 0,8 à 1,2 (section 11)
  bonus_logo : 1,2 si la pièce porte le logo SDF, sinon 1,0
```

Exemple : une SDF Gloomfur Beanie (Peu commun, qualité 1,0, logo) vaut 25 × 1 × 1,2 = **30 $**.

Il n'y a plus de niveau de pièce (section 3.3) : c'est la **rareté** qui donne la valeur. Les bases sont la moyenne de l'ancienne formule pour chaque rareté, pour que les prix restent à peu près les mêmes. [PROPOSÉ]

La chance qu'un passant achète, selon le prix que tu as fixé [PROPOSÉ] :

```
ratio = prix / valeur
si ratio ≤ 0,8 : chance = 100 %   (s'il a le budget)
si ratio ≥ 1,6 : chance = 0 %
entre les deux : chance = 100 % × (1,6 − ratio) / 0,8
modificateurs : × 1,3 si la pièce lui plaît (4.1) ; riches : le seuil 1,6 devient 2,0 ;
                pauvres : le seuil devient 1,3
```

**Porter une pièce Mythique en vendant** fait monter tes prix de vente de +15 %. [DÉCIDÉ] le perk, [PROPOSÉ] que ce soit les pièces Mythiques.

### 4.10 Les niveaux du joueur et l'XP [DÉCIDÉ]

- Tu gagnes de l'expérience **en vendant, en cousant, en fouillant et en assimilant**. [DÉCIDÉ] Et en combattant. [PROPOSÉ]
- Chaque niveau **débloque des tissus, des patrons et des magasins**, et les niveaux comptent pour débloquer **les bins plus rares** (section 9.5). [DÉCIDÉ]

Les chiffres [PROPOSÉ] :

| Source | XP |
|---|---|
| Vendre une pièce | 5 + 2 % du prix de vente |
| Coudre une pièce | 10 × (rang_rareté + 1) × qualité |
| Fouiller un bin ou une vente de garage | 3 |
| Un passant devient intéressé | 10 |
| Un passant devient membre | 50 |
| Une créature sacrée entre dans le culte | 500 |
| Tuer une créature commune | 2 × sa difficulté |
| Tuer une créature plus rare | 6 × sa difficulté |
| Tuer une créature très rare | 30 × sa difficulté |
| Prendre une faction | 1 000 |

```
XP pour passer du niveau n au niveau n+1 = 100 × n^1,6   (niveau maximum : 50)
```

Ce que les niveaux débloquent [PROPOSÉ] :

| Niveau du joueur | Débloque |
|---|---|
| 1 | Patrons : tuque, foulard, shorts. Tissus de la ville : Grey Wool, lin, jute. |
| 2 | Patrons : hoodie, mitaines, cape |
| 3 | Patron : cagoule. Le Jute Backpack. |
| 5 | Patrons : pantalon, bottes. Tissus : Old-world Denim, Corduroy (en ville). |
| 8 | Patron : capuche. |
| 10 | Patrons : gants, manteau, veste. Tissus : nylon, polar. |
| 12 | Patron : masque. L'échoppe de machines vend la machine 2. |
| 15 | Patron : Leather Bag. Tissu : flanelle, cuir. |
| 20 | La machine 3, les Master Shears. |
| 25 | Patrons : plastron, jambières, cuissardes |
| 30 | La boutique de la High Street peut s'acheter |
| 35 | La machine 4 |
| 40 | Patrons : couronne, voile, gantelets |
| 50 | Le niveau maximum. |

> Les patrons des pièces de créatures (le tissu donné par une créature) se débloquent quand tu ramasses ce tissu pour la première fois, peu importe ton niveau. [PROPOSÉ]

### 4.11 Le site SDF et son marché noir caché [DÉCIDÉ]

Le site web SDF sert à vendre. Il a un **marché noir caché**. [DÉCIDÉ] On y trouve **du tissu volé pas cher, la revente des vols des membres, des « jumps » sur commande et, plus tard, des armes**. [DÉCIDÉ]

Le détail [PROPOSÉ] :

- Le site s'ouvre quand tu bâtis la partie religieuse (étape « La maison devient un temple »). On y accède par **le vieil ordinateur de ton atelier**, ou de n'importe où avec le menu du culte (touche P), onglet *SDF*.
- **Le site normal** : tu mets des pièces en vente à ton prix. Les acheteurs sont des PNJ de toute la ville. Un chauffeur livre (sinon tu dois livrer toi-même dans la journée, ou la vente est annulée).
- **Le marché noir caché** : on y entre par un code (le logo SDF cliqué trois fois). On y trouve :

| Rubrique | Ce que c'est |
|---|---|
| Tissu volé | Des tissus Commun à Rare à 50 % de leur prix |
| Revente | Ce que tes voleurs ont volé : tu le revends ici, ou tu le gardes |
| Jumps sur commande | Tu payes 100 $ + 10 % de la valeur de la pièce, et un « jump » est fait sans risquer tes membres (mais la chance de réussite est plus basse : -15 %) |
| Armes (plus tard) | Après Ironroot (Thane Gorrim dans le culte) : des armes naines de seconde main, une à la fois. Les nains restent les seuls à les forger. [DÉCIDÉ] |

> **Ne pas confondre** avec **l'Undercroft**, le black market de la ville (section 5.6). Le marché noir du site est sur le site SDF. L'Undercroft est une vraie cave sous le Low. [DÉCIDÉ] les deux existent.

### 4.12 Le menu du culte (touche P) [PROPOSÉ]

**Le téléphone est retiré du jeu**, avec le fil de reels et les stories (section 20). [DÉCIDÉ] Ce qu'il faisait passe dans un simple menu, ouvert avec la touche P :

| Onglet | Ce qu'il fait |
|---|---|
| *SDF* | Le site et son marché noir (4.11) |
| *Members* | La liste des membres : race, job, trust, où ils sont. Bouton **Appeler** : le membre vient te voir (4.3) |
| *Orders* | Les commandes custom en cours |
| *Map* | La carte (la même que Tab) |

### 4.13 Les commandes custom [DÉCIDÉ]

- Quelqu'un te demande une pièce **avec telle chose** (un tissu, une couleur, un type de pièce). Si tu la réussis, il s'assimile plus facilement. [DÉCIDÉ]
- Elles arrivent de **2 façons** : des gens **t'abordent dans la rue** ou **par le site**. [DÉCIDÉ] (Le téléphone est retiré.)
- **Il y a un % de chance chaque jour** qu'une commande arrive. [DÉCIDÉ]

Les chiffres [PROPOSÉ] : 30 % de chance par jour au départ, +1 % par niveau du joueur (maximum 80 %). Une commande dure 3 jours du jeu. Elle paye 1,5 × la valeur de la pièce et donne +25 % pour rejoindre au client. Une commande ratée (pièce en retard ou mauvaise) donne -10 %.

### 4.14 ~~Les drops~~ : retirés [DÉCIDÉ]

Les drops, leur marketing (flyers, appels, stories) et le jour J sont **retirés du jeu** (section 20). Tu vends dans la rue, par tes vendeurs, à ton échoppe et sur le site.

### 4.15 Les perks des pièces super rares [DÉCIDÉ]

Une pièce faite d'un tissu super rare a de **vrais perks**. **Tu peux aussi donner ces pièces à tes membres**, et eux aussi reçoivent les perks. [DÉCIDÉ]

Les perks gardés [DÉCIDÉ] et leur chiffre [PROPOSÉ] :

| Pièce | Perk | Chiffre |
|---|---|---|
| Une cagoule Rare ou plus | Moins de chances de te faire pogner quand tu voles la nuit | Les témoins te voient 40 % moins souvent |
| Une fourrure Légendaire (Elder Wool, ou toute pièce Légendaire en fourrure, en laine ou en plume) | Les gens autour s'assimilent plus vite | ×1,25 sur les gains de % à 15 m autour de toi |
| Une pièce Mythique | Les prix montent quand tu la portes en vendant | +15 % |
| Un sac Rare ou plus | Plus de place dans l'inventaire | +20 places |
| Sur un membre voleur | Ses vols réussissent plus souvent | +15 % de réussite |
| Sur un membre vendeur | Il vend plus cher | +10 % de prix |

### 4.16 Le % de la ville et ses événements

Le % de la ville = **nombre de membres humains / nombre d'habitants de Dunmere**. **Les créatures ne comptent pas dans ce %.** [DÉCIDÉ]

- La population [PROPOSÉ] : **300 habitants** (100 dans le Low, 120 autour de la place, 80 sur la High Street), plus la Garde (40 gardes), qui compte aussi. Total : 340. Tous n'ont pas besoin d'être rendus en même temps : seuls ceux près du joueur sont affichés.
- **À 99 %, la ville bloque.** Le dernier 1 %, ce sont ceux qui ont trop peur du roi : tant qu'il est debout, ils n'entrent pas. [DÉCIDÉ] la règle, [PROPOSÉ] la raison.
- **Le 100 % est possible seulement après la victoire contre le roi.** [DÉCIDÉ]

Ce qui arrive selon le % [PROPOSÉ, sauf ce qui est marqué] :

| % de la ville | Ce qui arrive |
|---|---|
| 5 % | On voit des tuques SDF dans le Low. Les passants commencent à demander où les acheter. |
| 10 % | Les goblins volent ton stock la nuit, et les Sharters s'en prennent à tes vendeurs. |
| 25 % | Les crieurs du roi parlent de toi sur la place. Les boutiques de la High Street copient ton look. |
| 50 % | **the Rag Edict** : SDF interdit sur la High Street et au château. Porter SDF là = +1 étoile. |
| 75 % | **Le raid** de la Garde sur ta maison, pendant une réunion. Les membres que tu ne défends pas sont perdus. [DÉCIDÉ] qu'on peut perdre des membres. |
| 99 % | La ville bloque tant que le roi est debout. [DÉCIDÉ] |
| 100 % | Seulement après le roi. Avec toute la ville achetée, c'est la fin. [DÉCIDÉ] |

Les bannières [DÉCIDÉ] : les bannières grises du roi sont remplacées une par une par des bannières SDF. [PROPOSÉ] la règle : il y a 40 bannières dans la ville ; à chaque tranche de 2,5 % de la ville, une bannière grise devient SDF, en commençant par le Low et en montant vers le château. La dernière (la plus haute tour du château) change seulement dans la scène finale.

### 4.17 La condition de fin [DÉCIDÉ]

**Le roi est battu, la ville est à 100 % dans le culte, et toute la ville est achetée.** [DÉCIDÉ] Alors la scène finale se joue, et le panneau de la ville change : **SDF KINGDOM**. [DÉCIDÉ]

« Toute la ville achetée » veut dire [PROPOSÉ] : tous les lots à vendre de Dunmere (section 5.8). Les bâtiments des biomes ne sont pas obligatoires pour la fin. Le château ne s'achète pas : tu le prends en battant le roi. [PROPOSÉ]

### 4.18 Après la fin [DÉCIDÉ]

**Battre le roi ne termine pas le jeu.** [DÉCIDÉ] Patrick (14 déc.) : après le combat, **tu ressors du château** et **tu continues à explorer le monde librement**, à ton rythme. Pas de générique qui coupe la partie, pas de retour au menu.

**Le monde reste pareil.** [DÉCIDÉ] Patrick (14 déc.) : une fois le roi battu et la malédiction brisée, **rien ne change dans le monde** : mêmes lieux, même look, mêmes gens, mêmes ennemis, mêmes dialogues. Pas de nouvelle version de la ville ni des PNJ pour l'après-jeu. [PROPOSÉ] Tu sors par un passage des sous-sols qui remonte dans la cour du château. Seuls les changements de la scène finale restent (la bannière SDF sur la plus haute tour, le panneau SDF KINGDOM). La scène finale SDF Kingdom se joue quand tu as aussi la ville à 100 % et tout acheté (section 4.17), et même après elle, tu continues à jouer.

Tu peux continuer à jouer pour faire plus d'argent, même s'il reste moins à faire. On développera cette partie plus tard. [DÉCIDÉ] Les créatures très rares continuent d'apparaître, pour ceux qui veulent le gear parfait, et le Lambeau du Manteau te laisse forger le Cloak Fang. [PROPOSÉ]

---

## 5. La ville de Dunmere

Dunmere est le centre de tout : vendre, recruter, acheter. [DÉCIDÉ] C'est une **ville en pente au bord de la mer : en bas la misère, en haut le château. Plus tu montes, plus c'est beau et riche.** [DÉCIDÉ] Elle est dans le sud-ouest de l'île : elle descend **vers l'ouest** jusqu'à la mer, et le Gros Château est en haut, du côté de l'est (vers Glimmerhollow et le Pic). [DÉCIDÉ, dessin de Patrick] Niveau 1 (le Low) à 40 (la High Street la nuit). [PROPOSÉ] les niveaux.

**Les images de référence de la ville** [DÉCIDÉ] Patrick (14 déc.) : **Dunmere ressemble à ces images**, et l'image gagne sur le texte pour le look général.
- `sdf-kingdom/ref_dunmere_night_1_2026-12-14.png` et `sdf-kingdom/ref_dunmere_night_2_2026-12-14.png` : **Dunmere la nuit**. Une ville médiévale **très serrée**, des toits **raides** en **ardoise gris-bleu** et en **tuiles de terre cuite brun-rouge**, pleins de **lucarnes** (*dormers*), des **dizaines de cheminées** en brique et en pierre qui **fument**, des fenêtres **éclairées orange chaud**, des ruelles de pavés en pente entre des murs de pierre et de colombages. Au-dessus de tout, **une immense cathédrale gothique** à flèches pointues, noire contre le ciel. **Une pleine lune** dans un ciel de nuit bleu foncé avec des nuages.
- `sdf-kingdom/ref_dunmere_castle_skyline_2026-12-14.png` : **la vue d'ensemble**. Le château, **sombre et plein de flèches**, sur une colline **au-dessus d'une mer de lumières** de la ville. Des toits de pierre croches et moussus au premier plan, des cheminées qui fument, une pleine lune. (Le petit texte écrit dans le bas de l'image est à ignorer.)
- **La Grey Cathedral** (section 7.4) ressemble à la cathédrale des deux premières images. [DÉCIDÉ]
- **À confirmer avec Patrick** [À DÉCIDER] : dans les images, presque toutes les fenêtres sont éclairées. La règle du Low (« seulement la lumière orangée des barils et des lanternes », section 20) reste en attendant. Les fenêtres éclairées valent pour Market Square et la High Street.

### 5.1 Le plan de la ville [PROPOSÉ, à partir de la démo]

```
                 EST, en haut de la pente (vers Glimmerhollow et le Pic)
                                       │
              ┌────────────── LE CHÂTEAU (énorme et sombre) ────────────────┐
              │                        │                                     │
              │              THE HIGH STREET (riche)                         │
              │   boutiques, villas à colombages, Land Office          │
              │                        │                                     │
              │          LA PLACE DU MARCHÉ (Market Square)                  │
              │   estrade des crieurs, chapelle, auberge, échoppe au marché  │
              │                        │                                     │
              │                  THE LOW (misère)                            │
              │   cabanes, barils en feu, ruelles, friperie, prêteur         │
              │   sur gages, échoppe de machines, forge de Dagny             │
              │        (sous le Low : les égouts, puis l'Undercroft)         │
              │                        │                                     │
              └───────── LA PLAGE ── LE QUAI ── LA MER ──────────────────────┘
                                 OUEST, en bas de la pente
   Au nord : la chaîne de montagnes et ses grottes     Au sud : la côte
```

- **La taille** [DÉCIDÉ dans le Document maître] : on fait le tour en char en 2 ou 3 minutes, un peu plus peut-être (mesuré avec le char de la démo ; le char est enlevé du jeu, section 3.8).
- Le dessin de Patrick met la ville à l'ouest et le château vers l'est : le schéma est donc couché, le haut du schéma est l'est. [DÉCIDÉ] l'orientation
- Une seule route principale monte en lacets du quai au château. Des ruelles et des escaliers coupent entre les lacets. [PROPOSÉ]

### 5.2 Les quartiers

#### The Low — difficulté 1 à 5

- **Le look** [DÉCIDÉ, de la démo] : sombre, sale et laid. Des cabanes de planches et de tôle, des barils en feu, des maisons modulaires en rangées serrées avec des ruelles. Ciel gris de fumée, boue, flaques, déchets, tissus qui sèchent sur des cordes. **Les gens, eux, ont du style** : des tenues variées, rapiécées mais avec du caractère (section 8.5). [DÉCIDÉ]
- **La nuit** : lumière orangée des barils et des lanternes. [DÉCIDÉ]
- **Qui y vit** : les pauvres (ils veulent du linge utile et chaud, section 4.1), les Sharters, des chiens errants.
- **Ce qu'on y trouve** : le marché du Low (ta première vente), l'échoppe de machines, la maison de Mother Agathe (pleine de linge, avec ses bins), le prêteur sur gages, la forge sur roues de Dagny, les ventes de garage devant les cabanes, les ruelles louches, l'entrée des égouts.

#### Market Square — difficulté 5 à 13

- **Le look** : pavés, maisons à colombages de deux étages, toits de bardeaux, kiosques sous des lanternes (une ou deux enseignes au néon, pas plus), drones de livraison. Au centre, **l'estrade des crieurs du roi**, d'où on lit ses proclamations à la ville. La chapelle (celle de la ville, pas la tienne). [PROPOSÉ]
- **Qui y vit** : la classe moyenne (du linge qui protège ou qui a du style). Des gardes en patrouille le jour.
- **Ce qu'on y trouve** : l'échoppe au marché (à acheter), l'auberge (à acheter), les maisons à acheter, des marchands de nourriture (décor).

#### The High Street — difficulté 13 à 20 (la nuit)

- **Le look** : pierre taillée, tours à flèches pointues, façades peintes, vitrines éclairées en jaune chaud, bannières grises du roi. La nuit, ciel violet étoilé. [DÉCIDÉ] le style dark fantasy de nuit.
- **Qui y vit** : les riches. Ils achètent pour le style et paient cher (section 4.1). [DÉCIDÉ]
- **Danger** : la Garde y patrouille fort, surtout la nuit (difficulté 20). Après le Rag Edict (50 %), porter SDF ici fait monter les étoiles.
- **Ce qu'on y trouve** : le **Land Office** (*the Land Office*), chez Master Quill. La boutique de la High Street (à acheter, très haut niveau). Les villas.

#### Le château — difficulté 100

- En haut de la colline. **Un château classique, énorme, beau et sombre** [DÉCIDÉ] : hautes murailles de pierre noire, tours pointues, toits d'ardoise, et surtout de **grands vitraux** de couleur qui brillent de l'intérieur, presque sacrés. [DÉCIDÉ] Pas de néons, pas d'écrans aux murs. [DÉCIDÉ]
- **Un château immense** [DÉCIDÉ] Patrick (14 déc.) : **très, très gros**, c'est important pour lui. On le voit de presque partout sur l'île. Le joueur y passe un bon moment : pour se rendre au roi, il faut traverser plusieurs zones (section 8.3). [DÉCIDÉ]
- **Les photos de Patrick sont arrivées** [DÉCIDÉ] Patrick (14 déc.) : **elles remplacent les détails** de cette description (la taille immense reste).
  - `sdf-kingdom/ref_dunmere_castle_skyline_2026-12-14.png` : le château **sombre, plein de flèches et de tours pointues**, sur une colline au-dessus des lumières de la ville.
  - `sdf-kingdom/ref_castle_forest_2026-12-14.png` : **le château vu de loin**. Un château **très haut, plein de flèches fines**, quelques fenêtres rouges et orange, posé sur **une falaise de roche grise**, au-dessus d'**une forêt de sapins sombres**. Un ciel de nuit bleu plein d'étoiles, **un croissant de lune**. On le voit depuis un sentier de forêt.
  - `sdf-kingdom/ref_castle_causeway_2026-12-14.png` : **la montée au château**. **Une longue chaussée étroite** de gros pavés **mouillés et luisants**, entre deux **murets de pierre basse**, qui file droit vers un château gothique **gris** au bout d'une falaise. Du **brouillard** monte du ravin, et la lumière perce les nuages gris.
  - [PROPOSÉ] où ça va : la forêt de sapins est **le côté est du château**, la pente qui descend vers Glimmerhollow ; c'est la vue qu'on a en arrivant de Glimmerhollow. **La chaussée est le dernier bout de la route** : en haut de la High Street, la route principale devient cette chaussée au-dessus d'un ravin, jusqu'à la grande porte (étape 1 de la section 8.3).
  - Ce qui change dans le texte d'avant : la pierre n'est **pas noire** mais **gris foncé**, comme dans les photos. Les grands vitraux restent [DÉCIDÉ].
- Il ne s'achète pas : tu le prends en battant le roi. [DÉCIDÉ] Le combat est à la section 8.3 et à la scène 12.

#### La plage et le vieux quai — difficulté 1

- **La plage** [DÉCIDÉ] : du sable normal, mais tout a l'air sombre : l'eau foncée, le ciel bas, une promenade de planches. On peut l'acheter : gros événements, plus de visiteurs. [DÉCIDÉ]
- **Le vieux quai** [PROPOSÉ] : un décor. Des barques pourries qui ne partent plus, des filets, des mouettes. **On ne va pas sur la mer** (section 7.8).

### 5.3 Les ennemis de la ville

| Ennemi (*anglais*) | Rareté | Difficulté | Description |
|---|---|---|---|
| Chien errant (*Stray Dog*) | Commun | 1-4 | Section 7.4 |
| Sharter | Commun | 3-15 | Section 7.4 |
| Garde du roi (*Royal Guard*) | Commun | 8-20 | Section 7.4. Apparaît seulement avec des étoiles, ou si tu attaques. |
| Chevalier de la Garde (*Guard Knight*) | Plus rare | 15-25 | Section 7.4. 4 étoiles et plus. |
| Captain Bristol Berry | Très rare | 30 | Section 7.4 et 8.3. 5 étoiles. |

### 5.4 Les Sharters [DÉCIDÉ]

Le gang de voleurs de la ville. [DÉCIDÉ] Ils volent les passants, ton stock et tes vendeurs. [DÉCIDÉ] Leur chef, **Jory Slate, dit the Cellar Rat**, vit dans les égouts. [PROPOSÉ] Ils tiennent l'Undercroft, et ils cachent leur butin sur des îlots du marais. [DÉCIDÉ] la cachette au marais.

Ce qu'ils font contre toi [PROPOSÉ] :

| Quand | Ce qu'ils font | Comment l'arrêter |
|---|---|---|
| À partir de 10 % de la ville | **1 chance sur 10** chaque nuit [PROPOSÉ] de voler 1 à 3 pièces dans ton coffre partagé (6.4.1), s'il n'est pas protégé | Une des 3 protections ci-dessous, ou prendre les Sharters |
| À partir de 10 % | Ils volent un de tes vendeurs : il perd son stock et 20 % de trust | Le chapitre *Us and Them*, ou prendre les Sharters |
| Toujours | Ils volent les passants : la Garde est plus nerveuse dans le Low | — |

**Te protéger des Sharters.** [DÉCIDÉ] Il faut une façon presque sûre de ne pas te faire voler, sinon c'est trop dur. **On garde les trois façons.** [DÉCIDÉ] Les prix et le détail sont [PROPOSÉ].
1. **Un cadenas sur le coffre partagé** (*the Padlock*) : il s'achète tôt et pas cher (par exemple 150 $, à the Machine Stall). Dès le niveau 3 du coffre (the Iron Chest), le cadenas est compris. [PROPOSÉ]
2. **Un membre de garde** : un membre posté à une de tes cabanes bloque le vol pendant qu'il y est. [PROPOSÉ]
3. **Payer les Sharters** : une petite somme chaque semaine (par exemple 50 $), et ils te laissent tranquille. Si tu arrêtes de payer, les vols reprennent. [PROPOSÉ]

Avec une seule de ces protections, le vol devient presque impossible (1 chance sur 100). [PROPOSÉ]

Prendre les Sharters : les battre, racheter Jory Slate, ou l'assimiler. [DÉCIDÉ] la règle. Ce que ça donne [PROPOSÉ] : la planque des Sharters (porte directe vers l'Undercroft), des voleurs qui volent pour toi, un rabais à l'Undercroft, et l'avertissement quand une pièce Mythique y arrive.

### 5.5 Les endroits louches [DÉCIDÉ] l'idée, [PROPOSÉ] les lieux

| Lieu (*anglais*) | Ce qu'on y fait |
|---|---|
| Les ruelles du Low (*the Low Alleys*) | Coups illégaux, Sharters, vente rapide de pièces volées. Peu de gardes. |
| L'arrière-boutique du prêteur sur gages (*the Pawnshop Back Room*) | Revendre des pièces volées sans questions (à 60 % de leur valeur). Ouvre la nuit. |
| Les égouts (*the Sewers*) | Le repaire de Jory Slate. Des rats géants (décor ou petits ennemis, difficulté 3 à 10). Le chemin vers l'Undercroft. |

### 5.6 L'Undercroft, le black market de la ville [PROPOSÉ, sauf ce qui est marqué]

- Une vieille cave voûtée sous le Low, que les Sharters tiennent. Il ouvre **seulement certaines nuits** (1 nuit sur 3, de 23 h à 4 h), et **son stock change à chaque fois**.
- Il vend des **pièces rares de temps en temps**, et **tu n'y as pas accès au départ**. [DÉCIDÉ]
**Ce qui est en vente chaque nuit où il ouvre.** [DÉCIDÉ] des pièces rares de temps en temps, et la Mythique à 1 % ; [PROPOSÉ] les autres chances et les prix. Chaque ligne est tirée au hasard, séparément, à chaque ouverture :
- **Toujours** : 3 à 5 pièces **Rares**, à **2 fois** leur prix normal.
- **6 nuits sur 10**, en plus : 1 ou 2 pièces **Épiques**, à 2 fois leur prix.
- **4 nuits sur 10**, en plus : une **arme naine volée** (Rare ou Épique), à 2 fois son prix.
- **1 nuit sur 10**, en plus : une pièce **Légendaire**, à **3 fois** son prix.
- **1 nuit sur 100**, en plus : une pièce **Mythique**, à **4 fois** son prix.
- **Ta pièce tombée en mode dur** : si tu ne l'as pas reprise à temps, elle finit ici, à 3 fois son prix.

Exemple : une nuit ordinaire, tu vois 4 Rares et 1 Épique. Une bonne nuit, il y a aussi une Légendaire sous le drap du fond.

Pour Claude Code, la même chose en tableau :

| Ce qui est en vente | Chance à chaque ouverture | Prix (× le prix normal) |
|---|---|---|
| 3 à 5 pièces Rares | 100 % | ×2 |
| 1 à 2 pièces Épiques | 60 % | ×2 |
| 1 arme naine volée (Rare ou Épique) | 40 % | ×2 |
| 1 pièce Légendaire | 10 % | ×3 |
| 1 pièce Mythique | 1 % [DÉCIDÉ] | ×4 |
| Ta pièce tombée en mode dur, si tu ne l'as pas reprise | 100 % (si elle existe) | ×3 |

- **Pour faire la mission, il te faut une pièce trouée** (*a Holed Coin*), **le jeton des Sharters.** [DÉCIDÉ]
- **Deux chemins pour entrer** [DÉCIDÉ] : **être ami avec les Sharters**, ou **avoir assez de connexions** sans passer par eux. Comment [PROPOSÉ] :
  - **Ami avec les Sharters** : leur réputation monte à « amical » (tu paies leur protection 4 semaines de suite, ou tu les aides sur un coup illégal). Jory Slate t'envoie une pièce trouée.
  - **Assez de connexions** : **Kester** t'en donne une quand il entre dans le culte [DÉCIDÉ], tu en **voles une sur un Sharter** (1 chance sur 10) [DÉCIDÉ], ou le prêteur sur gages t'en vend une quand tu as **25 % de la ville**.
- **Si tu prends les Sharters** (surtout si tu assimiles Jory Slate) : **10 % de rabais sur tout** [DÉCIDÉ], et **ils t'avertissent quand une pièce rare arrive** (Légendaire ou Mythique). [DÉCIDÉ] l'avertissement
- **Le look** : voûtes de brique noircie, lanternes, tables couvertes de draps, Sharters qui chuchotent. Sur la table du fond, sous un drap, la pièce la plus chère de la nuit. Dans le coin, Jory Slate. (Scène 8.)

#### On n'y va jamais directement : la mission *The Midnight Run* [DÉCIDÉ] toujours par une mission ; [PROPOSÉ] le détail

> [DÉCIDÉ] Patrick (14 déc.) : **le black market ne se visite pas directement. On y va toujours par une mission, chaque fois.**

- **La première fois**, c'est la scène 8 : Kester te mène dans les égouts avec la pièce trouée.
- **Ensuite, chaque visite est une petite mission** (3 à 5 minutes) :
  1. **Le signal** : une nuit où l'Undercroft ouvre (1 nuit sur 3), un **cercle de craie avec un trou au milieu** apparaît sur un mur du Low. Si tu as une pièce trouée, il s'affiche sur ta carte.
  2. **Le rendez-vous** : entre 23 h et 1 h, devant la marque. **Un coureur des Sharters**, un ti-cul masqué, t'attend.
  3. **La course** : tu le suis dans **the Sewers**. Le chemin change chaque nuit (3 chemins). Il ne t'attend pas : reste près de lui, et **ne te fais pas voir par la Garde** en descendant. Si tu as une étoile, il se sauve : la mission est ratée pour cette nuit, sans autre perte.
  4. **La porte** : au bout, la porte de fer et son judas. Tu montres ta pièce trouée.
  5. **Dedans** : tu achètes jusqu'à 4 h. En partant, le coureur te ramène dehors par **une autre grille d'égout**.
- **Si tu as pris les Sharters** : le coureur t'attend à leur planque, et la course est courte (la porte directe, 30 secondes). C'est quand même une mission, avec le coureur.
- **Pour Claude Code** : la mission est dans `missions.json` (id `midnight_run`), et la porte des égouts vers l'Undercroft reste **fermée en dehors de cette mission** (section 6.7, ligne 23).

### 5.7 Les marchands et où trouver les tissus en ville

Les tissus de la ville **s'achètent ou se trouvent : chez Mother Agathe (sa maison pleine de linge et ses bins), et aux ventes de garage. On n'en trouve pas dans la rue, ni dans les poubelles.** [DÉCIDÉ] **Pas d'usine en gros, pas de marques de vêtements concurrentes.** [DÉCIDÉ]

| Marchand (*anglais*) | Ce qu'il vend | Statut |
|---|---|---|
| L'échoppe de machines (*the Machine Stall*) | Machines à coudre, ciseaux, étagères, sacs à dos, patrons | [DÉCIDÉ] le marchand, [DÉCIDÉ] Patrick (14 déc.) le nom |
| La maison de Mother Agathe (*the Hoard House*), le marchand de tissus du vieux monde | Les bins comme une roulette, et des piles de linge commun que tu achètes au poids (voir plus bas) | [DÉCIDÉ] la maison et les bins, [DÉCIDÉ] Patrick (14 déc.) le nom ; [PROPOSÉ] les prix |
| Le prêteur sur gages (*the Pawnbroker*) | Revendre tes pièces | [PROPOSÉ] |
| Dagny, la forge sur roues (*Dagny's Rolling Forge*) | Les armes de base (section 12) | [PROPOSÉ] |

Les sources de tissus en détail :

| Source | Comment ça marche | Statut |
|---|---|---|
| **La maison de Mother Agathe** | Toute petite de dehors, **énorme en dedans**. Des **piles de vêtements partout**, et des **bins** un peu partout : tu paies et tu joues à la **roulette**. Chaque bin a sa rareté. On peut entrer par la porte d'en arrière la nuit (illégal). | [DÉCIDÉ] |
| **Ventes de garage** | Devant les maisons des gens, de 8 h à 16 h (démo). Changent chaque jour. | [DÉCIDÉ] |
| ~~Les poubelles la nuit~~ | **Non** : retirées du jeu (section 20). | [DÉCIDÉ] |
| ~~La rue~~ | **Non** : on ne trouve pas de tissus par terre. | [DÉCIDÉ] |

#### La maison de Mother Agathe (*the Hoard House*) [DÉCIDÉ] l'idée, [PROPOSÉ] le détail

- **Qui** : Mother Agathe ramasse du linge depuis toujours. Elle en a des tonnes et ne sait plus quoi en faire. [DÉCIDÉ] l'idée
- **Dehors** : une toute petite maison croche dans le Low, une porte basse, des fenêtres bouchées par du linge. [DÉCIDÉ]
- **Dedans** : on entre, et c'est **énorme**, plus grand que la maison vue de dehors (on ne l'explique pas, c'est voulu). Plusieurs étages, des escaliers, des **piles de vêtements jusqu'au plafond**, des chemins entre les piles. Le joueur peut **marcher dedans**. [DÉCIDÉ]
- **Les bins** : des gros bacs un peu partout dans la maison. Tu paies, et ça tourne comme une **roulette** : tu gagnes un tissu au hasard. Elle sonne une cloche quand quelqu'un sort du rare. [DÉCIDÉ]
- **Les piles au poids** : du linge commun (laine, lin, jute) que tu achètes en quantité, 1 $ le tissu. Sûr, jamais rare. Ça remplace l'usine. [PROPOSÉ]
- **Il y a une maison comme ça dans chaque biome**, et **8 niveaux de bins**. Tout est à la **section 9.5**. Mother Agathe est celle de la ville : ses bins donnent surtout des tissus du vieux monde (denim, velours, flanelle, cuir, soie, cachemire).


### 5.8 Les lots à acheter en ville (pour « toute la ville achetée ») [PROPOSÉ]

Tous les achats se font au **Land Office, chez Master Quill**. [DÉCIDÉ] le Land Office. Acheter des terres, c'est normal : il n'y a pas de secret derrière. [DÉCIDÉ]

- **En ville, tu achètes plusieurs endroits** (la liste plus bas). **La cabane de la ville, c'est the Dunmere Vaults** : téléporteur, machine à coudre et coffre partagé, comme les 11 autres cabanes (section 6.4). [DÉCIDÉ] une cabane par biome. Le stockage se grossit maintenant **en montant le niveau du coffre partagé**, dans n'importe quelle cabane (6.4.1). [DÉCIDÉ] Patrick (14 déc.)
- **Chaque bâtiment a son nom propre** (*proper name*), en ville comme dans les biomes. [DÉCIDÉ] Les noms sont [PROPOSÉ].
- **Voir ce que tu achètes** [DÉCIDÉ] : chez Master Quill, quand tu choisis un lot, **une carte s'ouvre** et montre **où il est et à côté de quoi** : la rue, les lots voisins (achetés ou non), les repères (le marché, la fontaine, le quai…). Tu vois aussi une petite image du bâtiment, son nom, son prix et ce qu'il donne. Un bouton **« Marquer sur ma carte »** te laisse aller le voir avant de payer. Comme ça, tu n'achètes pas le mauvais. [PROPOSÉ] le détail de l'écran

| Lot | Combien | Prix | Ce que ça donne |
|---|---|---|---|
| L'échoppe au marché (*the Ragline Stall*) | 1 | 2 000 $ | Tes vendeurs vendent même quand tu n'es pas là |
| L'auberge (*the Drowned Lantern*) | 1 | 12 000 $ | Plus de visiteurs et de recrues, et des rumeurs qui donnent des indices sur les créatures rares |
| Les maisons du Low (rues *Mudlark Lane*, *Tanners' Row*, *Ashpit Alley*, chaque maison avec son numéro) | 30 | 1 000 à 3 000 $ chacune | Argent passif (20 $ par jour chacune) [DÉCIDÉ] (pas de lits : personne ne dort, et les membres n'ont aucun besoin, 4.3) |
| Les maisons de la place (rues *Bellfounder Street*, *Weavers' Close*) | 20 | 5 000 à 12 000 $ | Argent passif (60 $ par jour) |
| Les villas de la High Street (*Crown Terrace*, chaque villa avec son nom, ex. : *Ravenhall*, *Greymantle House*) | 10 | 25 000 à 60 000 $ | Argent passif (200 $ par jour) |
| La plage (*Blackstrand Beach*) | 1 | 20 000 $ | Gros événements, plus de visiteurs [DÉCIDÉ]. [PROPOSÉ] Une échoppe à la plage vend à 2 fois plus de gens que celle du marché. |
| La boutique de la High Street (*the Gilded Thread*) | 1 | 60 000 $ | Vendre aux riches, plus cher, mais seulement à très haut niveau [DÉCIDÉ]. Il faut le niveau du joueur 30. |
| L'échoppe de machines, le marchand de tissus, le prêteur sur gages | 3 | 30 000 $ chacun | Ils restent ouverts et te donnent 10 % de leurs ventes. Achetables seulement après 75 % de la ville. |
| The Dunmere Vaults, dans le Low | 1 | 2 000 $ [PROPOSÉ] (section 10.10) | **La cabane de la ville** (section 6.4) : téléporteur, machine à coudre, coffre partagé. Tes vendeurs se servent directement dans le coffre. [DÉCIDÉ] la cabane, [PROPOSÉ] le prix |
| La planque des Sharters (*the Sharters' Hideout*) | 1 | Ne s'achète pas : tu l'obtiens en prenant les Sharters | Une porte directe vers l'Undercroft, et des voleurs qui volent pour toi |

Total : **68 lots** achetables (plus la planque, qui vient avec les Sharters). Les 60 maisons reprennent les 60 maisons de la démo. Le château n'en fait pas partie.

---

## 6. La base, les bâtiments et les téléporteurs

Ta base grandit avec toi : **une grotte, puis Thornhollow Cottage, une cabane qu'on agrandit avec une partie religieuse où ton équipe vit, puis une cabane dans chacun des 12 biomes.** [DÉCIDÉ]

**Plus tu l'améliores, plus ta base devient belle**, petit à petit, pour que ça donne envie d'y revenir. [DÉCIDÉ] Chaque agrandissement et chaque morceau de rénovation se voit : du bois neuf à la place des planches grises, des lanternes, des bannières, des vitraux. [PROPOSÉ] le détail

### 6.1 La grotte (le départ) [DÉCIDÉ]

- **Où** : au pied du Pic. Gratuite. [DÉCIDÉ] **La place exacte** [DÉCIDÉ] Patrick (14 déc.) : au pied du Pic, **du côté de Glimmerhollow**, dans l'entrée du trou de grotte du milieu (celui de l'Underground le plus proche du Pic). Tu t'installes dans l'entrée ; plus loin, c'est le biome. **Un sentier sûr** (sans créature hostile) longe le bord de Glimmerhollow, de la ville à la grotte. (Avant la carte, le document disait « à la lisière de Blackwood » ; Blackwood est maintenant hors de la vallée, section 00.8.)
- **Dedans** [PROPOSÉ] : un feu (lumière orangée qui danse), un coin pour ta machine à coudre, **le coffre partagé** (6.4.1, niveau 1 : the Rag Stash). De l'eau qui coule sur la roche. Ça sent le chien mouillé. **Ton coin pour dormir** : une couverture usée sur des branches de sapin, ton sac en oreiller, **juste du décor**. **On ne peut pas dormir, ni là ni ailleurs dans le jeu.** [DÉCIDÉ] Patrick (14 déc.)
- **Limites** [PROPOSÉ] : pas de téléporteur, pas d'atelier (si tu te fais battre avant d'avoir une cabane, tu reviens ici) : **tant que tu vis dans la grotte, tes membres peuvent vendre et recruter, mais pas coudre**. Ta limite de membres, c'est celle du départ : 3 (la chapelle l'augmente ensuite, 6.3).
- **C'est ta base tant que tu n'as pas acheté Thornhollow Cottage** [DÉCIDÉ], que tu trouves au fond de Blackwood (6.2). Ça peut durer un bout. C'est pour ça que le coffre partagé est déjà là, et qu'on peut le monter au niveau 2 depuis la grotte. [PROPOSÉ]
- **Le look** : une ouverture basse dans la falaise, des racines noires qui pendent, de la mousse violette. Dedans, roche grise humide, reflets orangés du feu.

### 6.2 La Thornhollow Cottage (le premier achat) [DÉCIDÉ]

- Ton **premier achat au Land Office**. [DÉCIDÉ] **1 200 $.** [PROPOSÉ]
- **Où** [DÉCIDÉ] Patrick (14 déc.) : **une petite cabane cachée au fond de Blackwood**, vers le bout de la forêt (passé le ruisseau noir, dans un coin à l'écart du camp des goblins [PROPOSÉ]). **Tu la découvres en explorant**, puis tu peux l'acheter **plus tard**, au Land Office, quand tu as l'argent. **D'ici là, ta grotte reste ta base.** Elle est aussi la cabane de Blackwood (6.4). (Avant : au bout du chemin de sortie.)
- **La condition pour l'acheter** : l'avoir trouvée (être entré dedans une fois). Pas de gardien. [PROPOSÉ]
- **Ce qui attend la maison** [PROPOSÉ] (à vérifier en testant) :
  - **Le premier téléporteur** : avant, tout se fait à pied. C'est voulu : la carte est grande (00.8).
  - **Le coffre** : c'est le même coffre partagé partout (6.4.1) ; avant la cabane, tu l'ouvres dans la grotte. **The Dunmere Vaults** (la cabane de la ville, 6.4) peuvent servir plus tôt.
  - **Le perk de The Ant Queen** (+1 tissu chaque matin) : il livre à ta base, la grotte si tu n'as pas encore la maison.
  - **Tes membres ne cousent pas** tant que tu vis dans la grotte (6.1).
  - **La scène 4** (la signature chez Master Quill) se joue quand tu l'achètes, pas avant.
- **Ce qu'elle donne** :
  - **le coffre partagé** et le menu pour l'améliorer, comme toutes les cabanes (6.4) ; [DÉCIDÉ]
  - la place pour **deux machines à coudre et un établi** ; [PROPOSÉ]
  - ton **premier téléporteur**. [DÉCIDÉ]
- **Le look** [PROPOSÉ] : une **cabane** d'un étage, à moitié mangée par la forêt, murs de planches grises, toit de bardeaux qui penche, une cheminée de pierre, une fenêtre jaune. Au milieu du plancher, une **plaque de pierre gravée qui s'allume en bleu** : le téléporteur. (Scène 4.)

### 6.3 Agrandir la maison

Tu agrandis la maison pièce par pièce, **dans l'ordre que tu veux**. Chaque agrandissement coûte **de l'argent et des matériaux pris dans les biomes**. Agrandir avec une partie religieuse où ton équipe vit, c'est [DÉCIDÉ]. Le reste est [PROPOSÉ].

| Agrandissement (*anglais*) | Ce que ça donne | Prix | Matériaux |
|---|---|---|---|
| L'atelier (*Workshop*) | +2 machines (4 au total). Tes membres couturiers cousent ici. | 1 500 $ | 10 Blackwood Timber |
| La partie religieuse (*the Chapel*) [DÉCIDÉ] | La chapelle du culte : la réunion une fois par semaine, SDF Fulfilled écrit un chapitre à la fois, et une rénovation lente pièce par pièce. Chaque pièce donne un petit % de trust. [DÉCIDÉ] | 2 500 $ | 15 bois, 5 pierres |
| Les quartiers de l'équipe (*Crew Quarters*) [DÉCIDÉ] | **Juste pour faire beau** [DÉCIDÉ] : aucun effet de jeu, et **aucune limite de membres** (c'est seulement la chapelle qui fixe la limite, voir plus bas). [PROPOSÉ] Tes membres sans tâche y traînent ; un seul niveau. | 3 000 $ le niveau 1, puis ×1,5 par niveau | Gloomfur (couvertures) et bois |
| L'armurerie (*Armory*) | Des mannequins pour garder tes builds et en changer d'un coup (5 mannequins) | 4 000 $ | 5 chitine, 5 fer |
| Le sanctuaire (*Sanctuary*) | Tes créatures sacrées vivent ici et te donnent leurs perks | 6 000 $ | 10 Spore Felt |
| Banner Tower | Ta bannière SDF se voit de loin : +20 % d'intéressés trouvés par tes recruteurs | 8 000 $ | 10 Sailcloth |

> **La limite de membres qui travaillent pour toi** [DÉCIDÉ] : il faut une limite, sinon c'est trop cheaté au début d'avoir plein de monde. **La limite dépend du niveau de la chapelle** : tu commences avec **3 membres**, et **chaque niveau de rénovation en ajoute 2**, jusqu'à **environ 20** à la fin. [DÉCIDÉ]
> Le détail [PROPOSÉ] :
> - La limite compte **les membres à qui tu donnes une job** (ton staff). Les autres membres restent des membres : ils portent SDF, comptent dans le % de la ville (4.16) et te donnent de l'argent selon leur trust (4.5), mais ils ne travaillent pas pour toi.
> - **Un niveau = 3 morceaux de rénovation** (section ci-dessous). Les 24 morceaux font 8 niveaux : 3 + 8 × 2 = 19 membres. Agrandir la chapelle en donne **1 de plus** : **20**.
> - Pas de lits : personne ne dort, et les membres n'ont aucun besoin (4.3). [DÉCIDÉ]

#### La rénovation de la chapelle [DÉCIDÉ]

**Beaucoup plus que 5 niveaux, et lent.** On rénove morceau par morceau. **Chaque morceau donne un petit %** de trust. [DÉCIDÉ] Ensuite, on peut l'agrandir. [DÉCIDÉ] Chaque morceau change le look de la chapelle : elle devient plus belle à mesure. [DÉCIDÉ]

La liste [PROPOSÉ] (24 morceaux, +1 % de trust à tous chacun, une fois) :

| # | Morceau | Prix |
|---|---|---|
| 1-4 | 4 bancs dépareillés, puis 4 bancs neufs | 50 $ chacun, puis 300 $ |
| 5 | Le tabouret (où Tobin s'assoit) | 80 $ |
| 6 | La scène en palettes [DÉCIDÉ dans la scène 7] | 150 $ |
| 7 | La scène en vrai bois | 1 200 $ |
| 8-11 | Les chandelles, puis les lanternes, puis les vitraux, puis le lustre | 100 $ à 4 000 $ |
| 12 | Le lutrin pour SDF Fulfilled | 600 $ |
| 13 | Le tapis | 900 $ |
| 14-17 | Les 4 bannières SDF intérieures | 500 $ chacune |
| 18 | La porte double | 2 000 $ |
| 19 | La cloche | 5 000 $ |
| 20 | La fenêtre agrandie (pour Old Moss, qui écoute dehors, trop gros pour la porte) | 3 000 $ |
| 21-23 | L'agrandissement : la nef, le jubé, l'autel | 8 000 $ à 20 000 $ |
| 24 | La statue du héros, en tuque | 30 000 $ |

### 6.4 Les 12 cabanes, une par biome

> **La règle** [DÉCIDÉ] Patrick (14 déc.) : **il y a une cabane à acheter dans chacun des 12 biomes**, la ville comprise. **Chaque cabane a son téléporteur**, et **chaque cabane fait exactement la même chose que la cabane de Blackwood** : **coudre** à une machine et **ranger tes pièces dans le coffre**. **Toutes les cabanes ont un style différent, celui de leur biome**, mais les fonctions sont les mêmes partout. [DÉCIDÉ]
>
> **On ne dort pas dans le jeu.** [DÉCIDÉ] Patrick (14 déc.) : pas de lit, pas de sommeil, nulle part.

**Ce que chaque cabane a, partout** [DÉCIDÉ] les fonctions ; [PROPOSÉ] le détail :
- **Une machine à coudre** (on coud dans toutes les cabanes, section 11).
- **Le coffre partagé** : le même coffre dans toutes les cabanes (section 6.4.1 plus bas). Tu chasses, tu reviens à la cabane la plus proche, tu ranges, et tes affaires t'attendent partout.
- **Le téléporteur** (section 6.5).
- **Améliorer le coffre et ton inventaire** : le menu est le même dans toutes les cabanes. Une amélioration compte **partout en même temps**.
- **Ta Vie remonte au maximum** en 3 secondes quand tu entres (section 10.6). Ça remplace le lit.
- **C'est là que tu reviens** si tu te fais battre : la dernière cabane où tu es passé (section 3.5).

**Ce qui change d'une cabane à l'autre** : le look (le style du biome, dehors et dedans), un **petit avantage** et le prix. **Les avantages ne doivent jamais être trop forts.** [DÉCIDÉ] Pouvoir te téléporter tout près d'un biome où tu trouves d'autres matériaux, c'est déjà un gros avantage. **Patrick a validé** (14 déc.) les avantages des 8 premières cabanes [DÉCIDÉ] ; ceux des 4 nouvelles sont [PROPOSÉ]. **Plus tu avances, plus les cabanes sont grosses** et plus elles coûtent. [DÉCIDÉ]

**Pour acheter une cabane** [DÉCIDÉ] : tout se fait au **Land Office, chez Master Quill**. Il faut **d'abord y être allé et avoir battu le gardien du coin**. Master Quill ne vend pas un titre pour un endroit où tu n'as jamais mis les pieds.

**Bien espacées** [DÉCIDÉ] Patrick (14 déc.) : la carte doit être assez grande pour que les cabanes soient loin les unes des autres. Si deux cabanes étaient trop proches, un des deux téléporteurs ne servirait à rien. La règle [PROPOSÉ] : **au moins 850 m à vol d'oiseau entre deux cabanes**, et au moins 3 minutes de marche par le vrai chemin (la règle de la section 00.8). **J'ai vérifié** : la carte de 6 km sur 4,5 km suffit (une cabane pour 2,25 km² en moyenne). Les 12 places ci-dessous respectent la règle : les deux plus proches sont Highcairn Refuge et Crookbough Hut (850 m à vol d'oiseau, mais Highcairn est au sommet du Pic, à 900 m de haut : plus de 20 minutes de montée). Sporewick a été poussée **à l'est de Glimmerhollow**, loin de la ville.

**Pour Claude Code** : les coordonnées sont en mètres, depuis le coin sud-ouest de l'île (x vers l'est, de 0 à 6 000 ; y vers le nord, de 0 à 4 500). Chaque cabane va dans `buildings.json` avec ses coordonnées, son biome, son prix, son gardien et son intérieur (`interiors.json`, section 6.6).

| # | Cabane (*anglais*) | Biome | Où (x, y) | La plus proche | Son petit avantage | Prix [PROPOSÉ] | Le gardien à battre [PROPOSÉ] |
|---|---|---|---|---|---|---|---|
| 1 | **The Dunmere Vaults** | Dunmere, la ville | Le Low, près du quai (500, 800) | Sporewick, 1,5 km | Tes vendeurs se servent directement dans le coffre partagé [PROPOSÉ] | 2 000 $ | Aucun (la ville) |
| 2 | **Thornhollow Cottage** | Blackwood | Au fond de la forêt, passé le ruisseau noir (2 900, 600) | Sporewick, 1,2 km | Aucun : c'est ta base, la seule qu'on agrandit vraiment (6.3) [DÉCIDÉ] | 1 200 $ | Aucun ; il faut l'avoir trouvée |
| 3 | **Sporewick** | Glimmerhollow | Le bord est de Glimmerhollow, vers Blackwood (1 900, 1 300) | Thornhollow, 1,2 km | Fait pousser 1 Spore Felt par jour [DÉCIDÉ] | 3 000 $ | Un Great Cap |
| 4 | **Greyfell Tower** | The Moor | Au milieu de la lande, près de la mer (4 400, 700) | Stillwater, 1,5 km | La nuit, tu vois sur la carte quand le Hollow Rider passe [DÉCIDÉ] | 7 000 $ | Le Bog Brute de la tour |
| 5 | **Stillwater Shack** | The Mire | L'étang des pilotis, à l'est du Pic (4 300, 2 200) | Highcairn, 1,3 km | Tu ne colles plus dans la vase à 30 m autour [DÉCIDÉ] | 16 000 $ | The Drowned Reeve |
| 6 | **Lampwick Station** (*nouvelle*) | The Underground | Une vieille station de mine, au 2e étage, sous la chaîne (1 400, 2 600, 60 m sous terre) | Redmourn, 1,3 km | Un plan de mine au mur : les éboulis et les puits de l'Underground s'affichent sur ta carte [PROPOSÉ] | 5 500 $ | Un Rat Foreman |
| 7 | **Crookbough Hut** (*nouvelle*) | The Random Forest | Dans un arbre tordu, au cœur de la forêt (2 900, 3 100) | Highcairn, 850 m (mais 900 m plus bas) | Une carte au mur montre où est la roulotte du Peddler aujourd'hui [PROPOSÉ] | 25 000 $ | Le plus gros de la meute qui rôde autour [PROPOSÉ] |
| 8 | **Redmourn House** | The Blood Quarter | Derrière les fortifications, au nord-ouest (800, 3 700) | Lampwick, 1,3 km | Un autel qui soigne ta Vie au complet, une fois par jour, n'importe où dans le biome [DÉCIDÉ] | 40 000 $ | Un Khemdeck Warlord |
| 9 | **Frosthold Lodge** | The Whitepeaks | Sur une crête, au nord (2 100, 4 100) | Crookbough, 1,3 km | Le froid ne fait rien à 40 m autour [DÉCIDÉ] | 65 000 $ | Une Glacier Tortoise |
| 10 | **Rustgate Depot** (*nouvelle*) | The Ruins | Un vieux dépôt de trains, au bord de la ville morte (5 200, 3 700) | Skyreach, 1,4 km | Le portail magique vers les îles est à 100 m, et le dépôt voit loin : les Rusted Sentinels autour s'affichent sur ta carte [PROPOSÉ] | 80 000 $ | Un Rusted Sentinel |
| 11 | **Skyreach Light** | The Floating Isles | Sur la grande île, à 350 m de haut (3 800, 3 900) | Crookbough, 1,2 km (et 350 m plus bas) | Le seul chemin facile vers les îles, une fois passé le portail magique la première fois [DÉCIDÉ] | 130 000 $ | Un Crystal Rider |
| 12 | **Highcairn Refuge** | The Peak | Au sommet du Pic, à 900 m de haut (3 000, 2 250) | Crookbough, 850 m (et 900 m plus bas) | Le téléporteur le plus haut, direct chez les créatures les plus rares [DÉCIDÉ] | 160 000 $ | Les gardiens du sommet |

- **Le château** ne s'achète pas : tu le prends en battant le roi. Ce n'est pas une cabane. [PROPOSÉ]
- **Ta grotte** (6.1) n'est pas une cabane : pas de téléporteur. Mais elle a déjà **une machine à coudre et le coffre partagé**, pour que tu ne sois jamais coincé au début.
- **Les camps du Pic restent des lieux sans téléporteur.** [DÉCIDÉ] Pendant la montée, des **feux de camp** gratuits à chaque palier servent de points de sauvegarde. En mode facile, ils ont un téléporteur gratuit (section 3.5).
- Les autres lots de la ville (les 60 maisons, l'échoppe, la plage…) restent à la section 5.8 : ce sont des achats d'argent passif, pas des cabanes.

#### Le look de chaque cabane, dehors et dedans [DÉCIDÉ] un style par biome ; [PROPOSÉ] le détail

Dedans, **toutes ont les mêmes 3 choses au même endroit**, pour qu'on s'y retrouve tout de suite : **le téléporteur au milieu du plancher**, **la machine à coudre** contre un mur, **le coffre** contre le mur d'en face. Le reste, c'est le style du biome. Une seule pièce, sauf les plus grosses. Look PS2 (section 00.10).

1. **The Dunmere Vaults** (la ville). **Dehors** : une porte voûtée en fer, à moitié enterrée sous une vieille maison de pierre du Low, des marches qui descendent, une lanterne. **Dedans** : une cave voûtée de brique rouge, 12 × 8 m, des étagères de fer, des cadenas partout, une seule lampe à huile qui pend. Couleur forte : **le cuivre** des serrures.
2. **Thornhollow Cottage** (Blackwood). **Dehors** : une cabane d'un étage, à moitié mangée par la forêt, planches grises, toit de bardeaux qui penche, cheminée de pierre, une fenêtre jaune. **Dedans** : au départ une pièce de 8 × 6 m ; chaque agrandissement ajoute une pièce qu'on voit (6.3). Planches grises, la cheminée ; plus tu rénoves, plus c'est beau. Couleur forte : **le jaune** de la fenêtre.
3. **Sporewick** (Glimmerhollow). **Dehors** : un champignon géant creux, une porte ronde dans le pied, des petites fenêtres dans le chapeau. **Dedans** : 2 pièces rondes, des murs mous qui brillent doucement, le bac où pousse le Spore Felt. Couleur forte : **le bleu-vert**.
4. **Greyfell Tower** (The Moor). **Dehors** : une tour ronde de pierre, à moitié écroulée, 18 m, du lierre noir, des corbeaux [DÉCIDÉ, démo]. **Dedans** : 3 étages reliés par un escalier en spirale ; en bas, le téléporteur, la machine et le coffre ; en haut, une table de guet avec la carte du Hollow Rider. Lumière grise par les meurtrières, un brasero. Couleur forte : **le gris de la brume**.
5. **Stillwater Shack** (The Mire). **Dehors** : une cabane **sur pilotis** au milieu d'un étang, un ponton de planches pourries, des filets, une lanterne verte. **Dedans** : une pièce de 8 × 6 m, le plancher qui craque, de l'eau qu'on voit entre les planches, une trappe sur l'étang. Couleur forte : **le vert** de la lanterne.
6. **Lampwick Station** (The Underground). **Dehors** : une vieille station de mine taillée dans la roche, avec des rails qui entrent, un panneau de bois à moitié effacé, des lampes de mineur. **Dedans** : une salle de roche étayée de poutres, un wagon garé qui sert de coffre, le plan de mine cloué au mur, des cristaux qui brillent dans les fissures. Couleur forte : **le jaune** des lampes de mineur.
7. **Crookbough Hut** (The Random Forest). **Dehors** : une cabane **construite dans un arbre tordu**, à 6 m du sol, une échelle de corde, des branches qui passent à travers le toit. **Dedans** : une pièce ronde autour du tronc, des branches qui sortent des murs, la carte du Peddler épinglée sur l'écorce. Couleur forte : **le vert-brun** des feuilles.
8. **Redmourn House** (The Blood Quarter). **Dehors** : une maison de **pierre rouge sombre**, des volets de fer, des bannières Khemdeck déchirées que tu remplaces par les tiennes. **Dedans** : 2 pièces ; dans la 2e, l'autel qui soigne, sous une lumière rouge. Couleur forte : **le rouge sang**.
9. **Frosthold Lodge** (The Whitepeaks). **Dehors** : un grand chalet de rondins **enneigé jusqu'aux fenêtres**, des glaçons au toit, une fumée qui monte. **Dedans** : une salle avec **un grand feu au centre**, des peaux aux murs, des bancs. Couleur forte : **l'orange du feu** contre le bleu des fenêtres.
10. **Rustgate Depot** (The Ruins). **Dehors** : un vieux dépôt de trains en béton et en tôle, une grande porte coulissante rouillée, un wagon couché devant, des herbes partout. **Dedans** : un atelier de béton, des établis d'usine, un néon qui clignote (un des rares néons du jeu), une radio qui grésille. Couleur forte : **la rouille orange**.
11. **Skyreach Light** (The Floating Isles). **Dehors** : un phare de pierre blanche au bord de la grande île, le vide tout autour. **Dedans** : un escalier en spirale ; en bas la machine et le coffre, en haut la lanterne et le téléporteur. Le vent siffle. Couleur forte : **le blanc** du ciel.
12. **Highcairn Refuge** (The Peak). **Dehors** : un refuge de **pierre noire** collé au roc du sommet, à moitié enseveli de neige, des drapeaux de prière déchirés. **Dedans** : une salle basse, un feu, des cordes et des piolets aux murs, des runes violettes qui brillent faiblement. Couleur forte : **le violet** des runes.

#### 6.4.1 Le coffre partagé [DÉCIDÉ] l'idée et les niveaux ; [DÉCIDÉ] Patrick (14 déc.) les noms ; [PROPOSÉ] les places et les prix

> [DÉCIDÉ] Patrick (14 déc.) : **tous les coffres sont reliés : c'est un seul coffre.** Tu mets une pièce dans le coffre de Blackwood, tu la reprends dans celui de la neige. **Le coffre a plusieurs niveaux. Chaque amélioration le fait monter d'un niveau, et ce niveau compte dans toutes les cabanes en même temps.** Comme ça, tu as toutes tes affaires, peu importe où tu vas.

- On l'ouvre dans **n'importe quelle cabane** et **dans ta grotte**. Ailleurs (en pleine nature, en ville hors de tes cabanes), non : il faut revenir à une cabane. C'est ce qui donne envie de les acheter.
- On l'améliore dans le menu du coffre, dans n'importe quelle cabane (ou la grotte pour le niveau 2).
- **Ce qui est dans le coffre ne se perd jamais**, même quand tu te fais battre (seul ce que tu portes peut se perdre, section 3.5).
- Les tissus, les pièces cousues, les armes, les objets : tout va dedans. Chaque pile de tissus identiques prend **une seule place** (jusqu'à 99 par place).

| Niveau | Nom (*anglais*) | Places | Prix | Matériaux | Quand, en jouant normalement |
|---|---|---|---|---|---|
| 1 | **Rag Stash** | 60 | Gratuit (dans ta grotte dès le départ) | — | Dès le départ |
| 2 | **Plank Chest** | 250 | 3 000 $ | 10 Blackwood Timber | Vers 3 h de jeu |
| 3 | **Iron Chest** | 800 | 12 000 $ | 5 fer, 5 Ant Chitin | Vers 10 h |
| 4 | **Vault Chest** | 2 500 | 45 000 $ | 5 Khemdeck Metal | Vers 25 h |
| 5 | **King's Hoard** | 10 000 | 150 000 $ | 5 Runestone | La fin du jeu |

Ça remplace les petits coffres séparés d'avant (40 places dans la grotte, de 40 à 150 places par bâtiment, l'entrepôt de la maison, les 6 niveaux des Dunmere Vaults) : voir la section 20.

#### 6.4.2 L'inventaire que tu portes [DÉCIDÉ] des niveaux, comme le coffre ; [DÉCIDÉ] Patrick (14 déc.) les noms ; [PROPOSÉ] les places et les prix

> [DÉCIDÉ] Patrick (14 déc.) : **l'inventaire que tu portes sur toi a aussi des niveaux qu'on améliore**, comme le coffre.

- L'inventaire, c'est la grille du sac dans le menu **I** (section 17). On l'améliore **dans le même menu que le coffre**, dans n'importe quelle cabane.
- **Le sac à dos que tu portes** (la case Dos : le Jute Backpack, +10 places ; un sac Rare ou plus, +20 places, section 13) **s'ajoute par-dessus** le niveau de ton inventaire.
- Si tu te fais battre ou arrêter, tu peux perdre ce que tu portes [DÉCIDÉ, Document maître] : c'est pour ça qu'on revient souvent ranger au coffre.

| Niveau | Nom (*anglais*) | Places | Prix | Matériaux |
|---|---|---|---|---|
| 1 | **Hip Pouch** | 20 | Gratuit (au départ) | — |
| 2 | **Rope Satchel** | 30 | 400 $ | 3 jute |
| 3 | **Leather Haversack** | 45 | 2 500 $ | 5 Bog Brute Leather |
| 4 | **Ironframe Pack** | 60 | 10 000 $ | 5 fer, 3 Gloomfur |
| 5 | **Wanderer's Burden** | 80 | 40 000 $ | 3 Frost Fur |

Exemple : au niveau 3 avec un sac Rare sur le dos, tu portes 45 + 20 = **65 places**.

### 6.5 Le téléporteur

**Chacune des 12 cabanes a un téléporteur** (6.4). [DÉCIDÉ] Comment il marche, c'est [PROPOSÉ] :

- **Le look** : une plaque de pierre ronde de 2 m, gravée de runes, au sol. Éteinte, elle est grise. Allumée, les runes brillent en bleu glacé (#5AD8FF) et une colonne de lumière légère monte quand on s'en sert.
- Tu vas d'une de tes cabanes à **n'importe quelle autre** en quelques secondes (3 secondes de fondu au blanc bleuté).
- **Pas besoin d'envoyer ton stock** : le coffre est le même dans toutes les cabanes (6.4.1). [DÉCIDÉ]
- Il **ne marche pas quand la Garde te court après** (au moins 1 étoile), **ni en plein combat** (un ennemi t'a touché dans les 10 dernières secondes).
- **Tes membres ne s'en servent pas** : ils restent là où ils travaillent. **Les membres ne te suivent pas.** [DÉCIDÉ] (Exception de mise en scène : Tobin arrive par le téléporteur dans la scène 11, et tes membres peuvent fuir par le téléporteur pendant le raid.)
- **Plus un bâtiment est loin et haut, plus il vaut cher** : il te met tout près des créatures rares de son biome.

### 6.6 Les lieux où on entre (*Places You Enter*) [DÉCIDÉ] la règle ; [PROPOSÉ] la liste et les intérieurs, sauf ce qui est marqué

> **La règle** [DÉCIDÉ] Patrick (14 déc.) : **certains lieux ont un intérieur jouable**, et ce document dit **lesquels** et **à quoi chacun ressemble**. Claude Code ne fait pas d'intérieur tout seul : **un bâtiment qui n'est pas dans cette liste n'a pas d'intérieur**.
>
> **Seulement les lieux importants, partout** [DÉCIDÉ] Patrick (14 déc.) : dans **toutes** les villes et tous les villages (Dunmere, Ironroot Hold, Hollowstep, Capstead, les villages de The Underground et des îles, le camp Khemdeck, tous les autres), **on entre seulement dans les lieux importants**, sinon c'est trop de travail. **Toutes les autres maisons sont des façades fermées.**

**Comment le joueur le sait** [PROPOSÉ] : une porte où on entre a **une lanterne allumée au-dessus** et le bouton **E** s'affiche à 2 m. Une porte de façade est **barrée de planches** ou n'a pas de poignée. Pas d'exception, pour que le joueur ne tape jamais sur une porte qui ne s'ouvre pas.

**Pour Claude Code : dehors et dedans** :
- **Dehors, c'est un seul grand monde ouvert, sans coupure.** [DÉCIDÉ] Patrick (14 déc.) : on marche d'un biome à l'autre **sans fondu et sans chargement**. Le monde se charge en avance par cases (section 18.7).
- **Les petits lieux presque vides, tu rentres direct.** [DÉCIDÉ] Patrick (14 déc.), ce qui change la règle d'avant : une petite cabane, un abri… tu passes la porte et tu es dedans, **sans écran noir**. L'intérieur est chargé avec la zone autour.
- **Le passage au noir d'une seconde, comme sur PS2, est gardé pour les gros lieux ou les lieux précis** [DÉCIDÉ] Patrick (14 déc.) : **les longs lieux, les lieux de boss et les lieux où tu restes longtemps, comme les bars** (le classement de chaque lieu est à la section 6.7 [PROPOSÉ]). Tu passes la porte ou l'ouverture : **l'écran passe au noir pendant 1 seconde**, puis l'intérieur s'affiche et le son change. En sortant : même passage au noir, tu es devant l'entrée, dos à elle.
- **Chaque intérieur est sa propre petite scène**, chargée à part. [PROPOSÉ] Pourquoi : les maisons de linge sont **beaucoup plus grandes dedans que dehors** [DÉCIDÉ], ça ne peut pas tenir dans le même espace ; une scène à part garde les **60 images par seconde** ; chaque intérieur se fait et se teste tout seul.
- **Sans attente** [PROPOSÉ] : l'intérieur se charge en avance quand tu es à **30 m de son entrée**. Le dehors autour de l'entrée reste chargé, pour ressortir tout de suite. La seconde de noir est là pour le style, pas pour attendre.
- **Les fichiers** [PROPOSÉ] : un modèle par intérieur (`interiors/<id>.glb`) et une ligne par intérieur dans `interiors.json` (section 18.3) : l'id, le lieu, les entrées (où elles mènent), les gens, les objets, la lumière.
- **La règle du chargement** (section 18.7) : jamais d'écran de chargement. **Le passage au noir d'une seconde des longs lieux, des lieux de boss et des bars, et les 3 secondes du téléporteur, sont les seules coupures du jeu.**
- **Le temps continue dehors** pendant que tu es dedans (l'heure, les ventes de tes membres, les créatures). [PROPOSÉ]
- **Les arènes de boss** : une fois passé le rideau, **tu es enfermé jusqu'à la fin du combat** ; si tu meurs, **tu reviens juste devant l'entrée de l'arène**. [DÉCIDÉ] Patrick (14 déc.) Le détail est à la section 6.7.
- **Le château a des points de passage** : si tu meurs dedans, tu reviens au dernier atteint. [DÉCIDÉ] Patrick (14 déc.) Ailleurs, tu reviens à la dernière cabane où tu es passé (section 3.5). [PROPOSÉ]

**Le look de tous les intérieurs** [PROPOSÉ] (look PS2, section 00.10) : des pièces simples en boîtes, peu de triangles, des textures peintes à la main, **une ou deux sources de lumière chaude** (feu, lanterne, chandelles) qui donnent le ton, et du **noir dans les coins**. Une couleur forte par intérieur pour qu'on le reconnaisse tout de suite. Des couleurs cuites dans les sommets, plus une lumière qui bouge pour le feu.

**Le total** [PROPOSÉ] : **103 lieux où on entre** : 5 en ville, **plus 12 autres lieux de Dunmere** (2 bars, 3 magasins, 3 maisons, 2 églises, 2 trucs le fun, section 7.4) (plus la cabane de la ville et la maison de linge de la ville, comptées plus bas ; les égouts, *the Sewers*, comptent avec l'Undercroft), ta grotte, 12 cabanes, 12 maisons de linge, **12 lieux des autres villes et villages** (Ironroot Hold, the Deep Pint, Hollowstep, the Scrap Pit, the Frostmage Spire, 3 villages de The Underground (chacun avec son petit bar et son petit marché), Capstead et 3 villages des îles), **9 autres lieux des îles flottantes** (la mine The Glowdig et 8 maisons champignons [DÉCIDÉ] Patrick (14 déc.)), **2 lieux de The Ruins** (la chapelle et la tour) [DÉCIDÉ] Patrick (14 déc.), **2 lieux de The Moor** (la vieille ferme et le moulin) [DÉCIDÉ] Patrick (14 déc.), **la 2e cabane de Blackwood** (The Woodcutter's Hut) [DÉCIDÉ] Patrick (14 déc.), **4 petits abris du Pic** (un par palier [DÉCIDÉ] ; des lieux où entrer de temps en temps pendant la montée [DÉCIDÉ] Patrick (14 déc.)), **14 lieux du Blood Quarter** (un château, lieu de boss, et plein de petites cabanes de sang [DÉCIDÉ] Patrick (14 déc.) ; The Crimson Keep et The Red Sap Press [DÉCIDÉ] ; [PROPOSÉ] une douzaine de cabanes de sang), **2 lieux des Pics Blancs** en plus des grottes (un chalet et un poste de garde [DÉCIDÉ] Patrick (14 déc.)), 12 repaires de Scroll Masters, et **4 grottes des Pics Blancs**. Ironroot Hold (avec ses 2 marchés et ses 3 maisons de quête), Hollowstep (avec ses 4 intérieurs, dont The Sleepy Toadstool) et Capstead (avec ses 4 intérieurs : le bar, le marché, le drugstore The Cloudwhiff et la salle du trône) comptent pour 1 chacun, avec leurs petits intérieurs.

#### Dunmere, la ville [DÉCIDÉ] la liste

> [DÉCIDÉ] Patrick (14 déc.) : en ville, on entre dans **l'atelier de Régent** (au château), **les marchands de tissus** (**une seule boutique**, the Hoard House [DÉCIDÉ]), **une taverne**, **un forgeron**, et **la maison de linge**. Le black market, lui, **ne se visite jamais directement : on y va toujours par une mission**. Plus la cabane de la ville (6.4), qui a les mêmes fonctions que toutes les cabanes. **Et 12 autres lieux** [DÉCIDÉ] Patrick (14 déc.) des bars, des magasins, des maisons, des églises et des trucs le fun ; [DÉCIDÉ] Patrick (14 déc.) la liste et les noms : section 7.4.

**1. The Drowned Lantern** (la taverne, Market Square) [DÉCIDÉ] une taverne
- **Pièces** : un seul étage : la grande salle (15 × 10 m) avec le bar, le foyer et des tables ; une arrière-salle pour jouer aux dés.
- **Look et lumière** : poutres noires, un grand feu, des lanternes de bateau, une vieille lanterne de noyé au-dessus du bar. Couleur forte : **l'orange du feu**.
- **Qui** : l'aubergiste, des clients qui boivent, parfois un recrutable, un crieur qui vient boire après sa tournée.
- **Ce qu'on y fait** [DÉCIDÉ] Patrick (14 déc.) : **les trois** :
  1. **Écouter les rumeurs qui mènent à des missions** : sur les créatures rares, les maisons de linge, les Scroll Masters, les jobs payants. Une rumeur entendue devient une mission dans ton journal. [PROPOSÉ] 1 à 2 nouvelles rumeurs par jour du jeu.
  2. **Recruter pour le culte** : des gens au bar qui cherchent quelque chose ; tu leur parles, et s'ils aiment ton linge, ils deviennent des intéressés (section 4).
  3. **Acheter à boire** [PROPOSÉ] : chez l'aubergiste, des boissons de la ville, pas les mêmes que celles des nains : **Low Grog** (5 $, Vie +10), **Bilge Rum** (15 $, l'écran se brouille un peu sur les bords pendant 30 s, juste pour le fun), **Harbor Cider** (10 $, endurance +10 % 2 min). Payer une tournée (40 $) rend la salle plus bavarde : une rumeur de plus ce soir-là.
  - Une fois achetée (5.8) : plus de visiteurs et de recrues. **Pas de chambre : on ne dort pas.** [DÉCIDÉ]
- **Sorties** : la porte sur la place ; une porte de cour en arrière.

**2. Dagny's Rolling Forge** (le forgeron, le Low) [DÉCIDÉ] un forgeron
- **Dehors** : une vieille forge de pierre du Low, le toit noirci, la cheminée qui crache des étincelles. **La forge sur roues de Dagny est garée dedans**, sa charrette de fer sous la hotte.
- **Pièces** : une pièce de 10 × 8 m, ouverte sur la rue par une grande porte de grange.
- **Look et lumière** : le **feu de la forge** qui pulse, l'enclume, le bac de trempe qui fume, des armes de base accrochées aux murs, des clous en tas. Couleur forte : **le rouge du métal chaud**.
- **Qui** : Dagny, l'apprentie naine.
- **Ce qu'on y fait** [DÉCIDÉ] Patrick (14 déc.) : **les deux** :
  1. **Améliorer tes armes** : acheter les armes de base et les monter d'un cran (section 12). Les armes Rares et plus restent à Ironroot.
  2. **Forger tes outils de couture** : **des aiguilles et des ciseaux**. [PROPOSÉ] par exemple **Iron Needle** (couture un peu plus facile), **Bone Needle** (pour les cuirs épais), **Tailor's Shears** (coupe plus propre), et plus tard des outils plus fins avec des matériaux de biome. Les machines à coudre restent à the Machine Stall.
  - Acheter des clous.
- **Sorties** : la porte de grange.

**3. The Hoard House** (la maison de Mother Agathe, la marchande de tissus du vieux monde, le Low) [DÉCIDÉ] les marchands de tissus et la maison de linge
- **Les marchands de tissus de Dunmere, c'est une seule boutique où on entre** [DÉCIDÉ] Patrick (14 déc.) : **celle-ci**. Pas plusieurs étals, pas de halle couverte. Les kiosques du marché restent des façades.
- C'est **le marchand de tissus de la ville** et **la première maison de linge**. Son intérieur suit **le modèle des maisons de linge** (plus bas) : un seul étage dans une vieille maison classique, trop grand, un plafond haut pour rien, d'énormes piles de linge et des bins partout.
- **Sa touche** : des **couvertures rouge délavé** sur les piles, de vieilles lampes accrochées aux piles, de la poussière dans l'air ; le **comptoir de Mother Agathe** près de la porte, avec sa **balance** pour vendre le linge commun au poids (5.7) et sa cloche.
- **Qui** : Mother Agathe, et parfois un client qui fouille.
- **Sorties** : la porte sous l'escalier de la ruelle ; **la porte d'en arrière**, ouverte la nuit seulement, en illégal (section 6.7).

**4. The Undercroft** (le black market, sous le Low) [DÉCIDÉ] seulement par une mission ; [PROPOSÉ] le reste
- **On n'y entre jamais directement : chaque visite passe par la mission *The Midnight Run*** (section 5.6).
- **Pièces** : **the Sewers** d'abord (60 m de tunnels de brique, de l'eau jusqu'aux chevilles, des rats), puis la cave voûtée de 20 × 12 m et sa salle du fond.
- **Look et lumière** : voûtes de brique noircie, lanternes, tables couvertes de draps, la pièce la plus chère sous un drap au fond (section 5.6). Couleur forte : **le pourpre** des draps.
- **Qui** : les Sharters, le coureur qui te guide, Jory Slate dans le coin.
- **Ce qu'on y fait** : acheter les pièces rares (section 5.6).
- **Sorties** : le coureur te ramène dehors par une autre grille d'égout du Low ; plus tard, la porte de la planque des Sharters.

**5. The Castle** (le château du roi, the High Street) [DÉCIDÉ] immense, et on l'explore **salle par salle** avant le combat final ; [PROPOSÉ] le plan
- **Les photos de Patrick** vont préciser tout le look : **quand elles arrivent, elles remplacent ce qui est écrit ici**. [DÉCIDÉ]
- **Salle par salle, pas un raccourci jusqu'au trône.** [DÉCIDÉ] Patrick (14 déc.) : tu traverses le château **une salle à la fois** avant d'arriver au roi. Chaque salle intérieure est sa propre scène, avec un passage au noir d'une seconde à chaque porte. Compter 1 h à 1 h 30 la première fois.
- **Pas d'énigme. On peut passer en douce.** [DÉCIDÉ] Patrick (14 déc.) : **chaque salle peut se traverser sans se faire voir** (rester dans l'ombre, attendre que la ronde passe, prendre le balcon ou la galerie du haut), ou en se battant. **Mais certaines salles t'obligent à battre un mini-boss** : là, pas moyen de passer en douce. [DÉCIDÉ] Quelles salles et quels mini-boss : [PROPOSÉ] la cour (Captain Bristol Berry), la salle des trophées (Aldric Thorne), l'atelier royal (Régent), puis la salle du trône (le roi).
  - **Si un garde te voit : c'est l'alarme, et tu te bats.** [DÉCIDÉ] Patrick (14 déc.) On ne recommence pas la salle : tous les gardes de la salle viennent sur toi.
  - **Pour Claude Code** [PROPOSÉ] : chaque garde a un **cône de vue** (30 m de jour, 15 m dans l'ombre) et une **ronde** fixe. L'alarme : une cloche qui sonne, la musique de combat, les portes de la salle se ferment jusqu'à ce que les gardes soient battus. Dans une salle de mini-boss, la porte de sortie reste fermée tant qu'il n'est pas battu.
- **Des points de passage** (*checkpoints*) [DÉCIDÉ] Patrick (14 déc.) : **si tu meurs dans le château, tu reviens au dernier point de passage atteint**, pas à une cabane. Le look [PROPOSÉ] : une **lanterne de fils bleus** accrochée au mur, qui s'allume quand tu passes devant. Où ils sont [PROPOSÉ] : marqués ✦ dans le plan ci-dessous (7 en tout). Un mini-boss battu reste battu ; les gardes reviennent à chaque essai.
- **Le plan, dans l'ordre** [PROPOSÉ] (les combats sont à la section 8.3) :
  1. **La grande porte et le pont-levis** (dehors) : la herse de fer noir, le fossé d'eau noire, une tour de chaque côté.
  2. **La cour** (dehors) ✦ à l'entrée : pavés, fontaine sèche, statues des anciens rois. Au fond, la porte du château, gardée par Captain Bristol Berry : **mini-boss obligé** (sauf si son trust est à 70 % ou plus : elle t'ouvre).
  3. **Les remparts** (dehors) : le chemin de ronde, la ville en bas, la mer au loin, du vent fort.
  4. **Le grand hall** (*the Great Hall*) ✦ : la première salle dedans, 40 × 20 m, de longues tables vides, des bannières du roi, deux escaliers. Couleur : **le noir et l'or**.
  5. **La chapelle royale** (*the Royal Chapel*) ✦ : la plus belle salle du jeu, d'immenses vitraux, des rayons de couleur sur le sol. Couleur : **le bleu et l'or**.
  6. **La salle des trophées** (*the Trophy Hall*) : les têtes empaillées des créatures très rares prises par Aldric Thorne. Couleur : **le brun et l'ambre**. **Mini-boss obligé** : Aldric Thorne. ✦ devant la porte.
  7. **Les cuisines** (*the Kitchens*) : des fours froids, des carcasses pendues, des chiens du château. Couleur : **le gris de cendre**.
  8. **Les cachots** (*the Dungeons*) : des couloirs bas, des cellules (dont celle où tu te retrouves si la Garde t'arrête, section 3.5). Un raccourci vers la bibliothèque. Couleur : **le vert malade**.
  9. **La bibliothèque et la galerie des portraits** (*the Library*, *the Portrait Gallery*) ✦ : des étagères jusqu'au plafond, les portraits de Dunmere IV et de Dunmere V avec le même Manteau. Couleur : **le bordeaux**.
  10. **L'atelier royal de Régent** (*the Royal Workshop*) [DÉCIDÉ] un lieu où on entre : les mannequins qui portent des bouts du Manteau, les tables couvertes de peaux, les fils noirs tendus entre les colonnes, les ciseaux de 2 m au mur. Couleur : **le rouge**. **Mini-boss obligé** : Régent. ✦ devant la porte.
     - **Ce qu'on y fait avant le combat final** [DÉCIDÉ] Patrick (14 déc.) : **c'est surtout là que tu reçois tes missions principales**, celles qui mènent à briser la Philmore Malediction. **Régent t'apprend juste un peu de couture, pas grand-chose.** [PROPOSÉ] Tu y entres par **la porte des fournisseurs**, une petite porte de service sur la High Street, sans traverser le château. Le combat contre lui, à la fin, passe par la grande porte de l'atelier (voir 8.3).
  11. **L'escalier de la grande tour** (*the Tower Stair*) ✦ en haut, devant la salle du trône : un escalier en spirale autour d'un vitrail haut de 30 m.
  12. **La salle du trône** (*the Throne Room*) : sous l'immense rosace. Le combat final contre le roi Merrick Dunmere V commence ici : **il est assis sur son trône quand tu entres**, à la classique. [DÉCIDÉ] Patrick (14 déc.).
  13. **Les sous-sols du château** (*the Deep Cellars* [PROPOSÉ]) : sous la salle du trône, plus bas que les cachots. **On n'y va pas à pied** : c'est là que tu tombes avec le roi quand la salle du trône s'écroule, et la phase 2 se joue ici. [DÉCIDÉ] Patrick (14 déc.) Pas l'Underground : les sous-sols du château. **C'est le cœur de la Philmore Malediction : plein de vêtements et plein de personnes mortes** [DÉCIDÉ] Patrick (14 déc.).
- **Qui** : la Garde, Bristol Berry, Aldric Thorne, Régent, le roi.
- **Sorties** : chaque salle sort sur la suivante ; on peut toujours ressortir par où on est entré, **sauf une fois passé le rideau d'un boss** (enfermé jusqu'à la fin, section 6.7).

**Pas d'intérieur pour le reste de la ville** [DÉCIDÉ] : les 60 maisons à acheter, l'échoppe au marché (*the Ragline Stall*), les kiosques, les ventes de garage, et toutes les autres maisons sont des **façades**. **Les autres lieux utiles** (the Land Office de Master Quill, the Machine Stall, the Pawnbroker, Greyhallow Chapel, the Gilded Thread, la planque des Sharters) **se font au comptoir** : tu parles à la porte ou à une fenêtre, et un menu s'ouvre. [PROPOSÉ] La scène de la signature chez Master Quill (scène 4) se joue à son comptoir.

#### Ta grotte (1)

**6. The Starting Cave** (ta grotte, au pied du Pic) [DÉCIDÉ]
- **Pièces** : l'entrée (10 × 6 m), ton coin à toi, puis la **première salle** basse avec les Ember Crystals (section 7.14), puis le tunnel vers l'Underground.
- **Look et lumière** : roche grise humide, un feu qui danse en orange, des racines noires qui pendent, de l'eau qui coule sur la roche. Les Ember Crystals brillent en rouge-orangé dans la salle du fond.
- **Meubles et objets** : le feu, la place pour ta machine à coudre, **le coffre partagé** (6.4.1), et **ton coin pour dormir** (une couverture usée sur des branches de sapin), **juste du décor : on ne peut pas dormir** [DÉCIDÉ] Patrick (14 déc.).
- **Ce qu'on y fait** : coudre, ranger, améliorer le coffre au niveau 2. Ramasser les 3 Ember Crystals pour l'Ember Coat.
- **Sorties** : l'entrée vers Glimmerhollow (direct, sans écran noir [PROPOSÉ]) ; le tunnel vers l'Underground (section 6.7).

#### Les 12 cabanes (section 6.4)

**7 à 18.** Les 12 cabanes, une par biome, sont décrites **dehors et dedans à la section 6.4** : the Dunmere Vaults, Thornhollow Cottage, Sporewick, Greyfell Tower, Stillwater Shack, Lampwick Station, Crookbough Hut, Redmourn House, Frosthold Lodge, Rustgate Depot, Skyreach Light, Highcairn Refuge. Dedans, toujours au même endroit : le téléporteur au milieu, la machine à coudre, le coffre partagé.

#### Les 12 maisons de linge (une par biome) [DÉCIDÉ] le modèle de l'intérieur

> **Dedans, toutes pareilles** [DÉCIDÉ] Patrick (14 déc.) : **un seul étage**, **l'intérieur d'une vieille maison classique**, mais qui **a l'air juste grande** : **un grand plafond haut pour aucune raison**, et des **énormes piles de linge**, avec des **bins un peu partout**. Pas de labyrinthe, pas d'étages.

**Le modèle commun** [PROPOSÉ] le détail :
- **Une seule grande pièce** d'environ **30 × 20 m**, avec un plafond à **12 m** (une maison normale en a 2,5). Personne ne se demande pourquoi : c'est comme ça.
- **Une vieille maison classique** : du **papier peint à fleurs qui décolle**, des **moulures** au plafond, un **plancher de bois** qui craque, des portes à panneaux qui ne mènent nulle part (des façades), un **lustre** trop petit pour la pièce, perdu tout en haut, des fenêtres hautes et étroites.
- **Les piles de linge** : des **montagnes de vêtements de 4 à 8 m de haut**, collées contre les murs et au milieu. On marche entre elles par de larges allées, on voit toujours la porte.
- **Les bins** : de gros bacs de bois ou de métal, **un peu partout** entre les piles, chacun avec son niveau (section 9.5) et une petite pancarte.
- **La personne** de la maison a **son coin** : un fauteuil, une table, une lampe.
- **Ce qui change d'une maison à l'autre** : seulement **la lumière**, **le linge** (celui du biome) et **le coin de la personne**. Dehors, chaque maison garde **sa forme à elle** (section 9.5).

| # | Maison | Biome, la personne | Dehors (section 9.5) | Sa touche dedans |
|---|---|---|---|---|
| 3 | The Hoard House | Dunmere, Mother Agathe | Une petite maison croche du Low | Couvertures rouge délavé, la balance du linge au poids (détail plus haut) |
| 19 | Fendle's Hollow | Blackwood, Old Fendle | Une porte minuscule dans un tronc noir | Des corbeaux perchés sur les piles, lumière verte d'un trou dans le plafond |
| 20 | The Capstool | Glimmerhollow, Nan Mossel | Le chapeau d'un champignon tombé, au bord d'un ravin | Le papier peint brille en bleu ; son fauteuil est à taille de gnome |
| 21 | Grisk's Drying Shack | The Mire, Grisk | Une cabane sur pilotis dans les joncs | Des cordes à linge tendues tout en haut, de l'eau sur le plancher, lanternes vertes |
| 22 | Harl's Mill | The Moor, Widow Harl | Un moulin en ruine dans la brume | Des ballots de laine, le rouet qui tourne dans son coin, lumière grise |
| 23 | Ulfen's Den | The Whitepeaks, Grandpa Ulfen | Une cheminée qui fume dans la neige ; on descend par l'échelle | Des fourrures en montagnes, un poêle de fonte rouge au milieu |
| 24 | The Carmine Chapel | The Blood Quarter, Sister Carmine | Une petite chapelle rouge | Du linge rouge, des chandelles par centaines sur les piles |
| 25 | Aubade's Spire | The Floating Isles, Master Aubade | Une tour à l'envers sous l'archipel | Le lustre est en bas et les piles pendent du plafond (tout est à l'envers), lumière du ciel |
| 26 | The Hermit's Hall | The Peak, the Peak Hermit | Une branche de côté d'une grotte de la montée | Du linge de tous les biomes, une lanterne sur chaque pile |
| 27 | Dunna's Cart | The Underground, Old Dunna | Un wagon de mine renversé | Des lampes de mineur, des rails qui entrent sous les piles |
| 28 | Rivet's Hangar | The Ruins, Tess Rivet | Un conteneur rouillé en haut d'un tas de ferraille | Un néon qui clignote au plafond, des robots qu'elle répare dans son coin |
| 29 | The Peddler's Wagon | The Random Forest, the Peddler | Une roulotte sans cheval, à une place différente chaque jour | Des toiles tendues entre les piles, comme un marché |

#### Les repaires des 12 Scroll Masters [DÉCIDÉ] cachés dans la nature ; [PROPOSÉ] les repaires

> [DÉCIDÉ] Patrick (14 déc.) : **chaque Scroll Master vit dans un repaire caché dans la nature de son biome**, jamais dans une ville. Il faut le trouver (aucun marqueur ; les gens donnent des indices, section 7.0).

**Chaque repaire, c'est une seule salle** [DÉCIDÉ] Patrick (14 déc.) : **la salle où tu te bats contre le Scroll Master**. Pas de donjon à traverser avant. Une **entrée cachée dehors**, **le rideau de fils noirs** juste dans l'entrée (section 6.7), un passage au noir d'une seconde, et tu es dans la salle, face à lui. La salle est **dans le style du biome** (colonne « Dedans »). Une fois passé le rideau : enfermé jusqu'à la fin [DÉCIDÉ] ; si tu meurs, tu reviens juste devant le rideau, dehors [DÉCIDÉ].

| # | Scroll Master | L'entrée cachée, dehors | Dedans, dans le style du biome |
|---|---|---|---|
| 42 | **The Mute Crier** (Dunmere) | Une grotte de mer **au bout de Blackstrand Beach**, sous la falaise, derrière des filets de pêche pourris. On y entre seulement à marée basse (la nuit). | Une grotte tapissée du sol au plafond d'**affiches du roi arrachées** et de proclamations, des cloches de crieur qui pendent, des plans de la ville roulés dans des barils. Une lanterne, des reflets de mer. |
| 43 | **The Crow Keeper** (Blackwood) | Un arbre mort au milieu d'un champ de ronces ; l'entrée est une fente dans le tronc, cachée par les ronces. | Une salle de racines sous l'arbre, des nids de corbeaux partout, des cartes qui pendent au bout de fils. Lumière verte de pourriture. |
| 44 | **The Spore Reader** (Glimmerhollow) | Une clairière qui apparaît seulement la nuit, quand les champignons s'éteignent ; une trappe ronde sous un chapeau géant. | Une cave ronde sous le champignon, les murs couverts de **pages de cartes collées**, des spores qui flottent en bleu-vert. |
| 45 | **The Rat Archivist** (The Underground) | Tout en bas, aux puits noirs : un puits de mine effondré d'où dépassent des livres. | **Une bibliothèque enterrée** : des étagères taillées dans la roche, des tubes à parchemins, des bouts de chandelles, des rats. |
| 46 | **The Stone Shepherd** (The Moor) | Un cercle de pierres levées dans le brouillard ; une pierre penche, un escalier descend dessous. | Une chambre de tertre ancien, des pierres gravées de cartes, une lumière grise qui tombe d'un trou. |
| 47 | **The Drowned Mapmaker** (The Mire) | Une barque coulée au fond des joncs ; tu plonges sous la coque. | Une poche d'air sous la coque, des cartes collées aux planches mouillées comme des algues, une lumière verte qui vient de l'eau. |
| 48 | **The Trail Fool** (The Random Forest) | On le trouve en suivant des panneaux qui mentent, jusqu'à un tronc creux couché qui n'était pas là la veille. | Une tente de bouffon cousue en vieilles cartes déchirées, des grelots qui pendent, des panneaux qui pointent partout. |
| 49 | **The Red Clerk** (The Blood Quarter) | Sous les racines d'un arbre à Red Sap, dans la forêt noire **hors des murs**, derrière un rideau de mousse rouge. | Une archive creusée dans la terre rouge, des registres en peau, des pots d'encre de Red Sap, des chandelles rouges. |
| 50 | **The Frozen Surveyor** (The Whitepeaks) | Une fissure au bord du lac gelé, qui descend dans une crevasse. | Une grotte de glace bleue, des instruments d'arpenteur pris dans les murs, des cartes figées dans la glace. |
| 51 | **The Survey Unit** (The Ruins) | Un trou d'effondrement plein d'arbres et de lianes, **au bord** de la ville morte ; l'entrée est un gros tuyau rouillé caché par les lianes. | Une vieille salle de service envahie de racines, où le robot projette des cartes en lumière sur le béton. |
| 52 | **The Lost One** (The Floating Isles) | Une toute petite île qui flotte seule, loin de l'archipel : il faut planer jusqu'à elle. Une porte ronde sous un arbre seul. | Un terrier de gnome **à l'envers**, des cartes qui pendent vers le haut, le vent qui siffle par les fentes, le ciel en dessous. |
| 53 | **The Last Guide** (The Peak) | Dans la grotte de glace du palier 3, une fente de côté derrière des cordes gelées. | Un bivouac gelé : de vieilles cordes, des piolets, des cartes gelées sur les parois, une lumière bleu pâle. |

Le Trail Fool et the Lost One ne changent plus de place : leur **repaire** est fixe, c'est **le chemin pour le trouver** qui ment ou qui flotte. [PROPOSÉ]

#### Les villes et villages hors de Dunmere : leurs lieux et leurs marchands (12)

> [DÉCIDÉ] Patrick (14 déc.) : **chaque ville et chaque village a ses propres lieux où on entre, uniques à lui.** **Il y a toujours des marchands, mais ceux de chaque biome sont à eux** : le même rôle que ceux de Dunmere, mais **pas les mêmes choses à vendre ni le même look**. « C'est similaire, mais différent en même temps. » Exemple : **le marchand des nains vend les substances spéciales des nains**.
>
> [DÉCIDÉ] **The Underground a des petits villages un peu partout, rien de trop gros.** **The Floating Isles ont plein de petits villages de gnomes, de la forêt sur les îles, et un village principal, comme un centre-ville.**
>
> La règle des lieux importants vaut partout [DÉCIDÉ] : on entre seulement dans les lieux listés ici. Le reste, ce sont des façades. **Les petits lieux presque vides, on rentre direct** ; le passage au noir d'une seconde est gardé pour les longs lieux, les lieux de boss et les lieux où tu restes longtemps comme les bars [DÉCIDÉ] Patrick (14 déc.) (section 6.7).

**Le modèle d'un marchand de village** [PROPOSÉ] : un comptoir, la personne derrière, **5 à 10 choses à vendre**, dont **1 ou 2 qu'on trouve seulement là** (une spécialité du biome). Il **achète aussi** tes vêtements, mais il paie plus cher le style qui va avec son biome (+20 %). Ses prix suivent la difficulté du biome.

**30. Ironroot Hold** (au nord du marais, les nains) [DÉCIDÉ, démo] la forge
- **Pièces** : un grand hall d'entrée (les deux rois de pierre en dedans aussi), **la forge** (foyer, enclume, bac de trempe), **le canal de lave**, les **rails de mine** avec un wagon de cristal, la salle de Thane Gorrim, et **la porte au joint qui brille** (fermée : elle mène plus profond, pour plus tard).
- **Look et lumière** : pierre taillée, **lumière orange de la lave** partout, des étincelles. Couleur forte : **l'orange lave**.
- **Qui** : Thane Gorrim, Varn le forgeron, des nains au travail.
- **Ce qu'on y fait** : les armes Rares et plus chez Varn (après l'entrée de Gorrim dans le culte), la mission de Gorrim contre les mages nains.
- **Où on entre aussi** [DÉCIDÉ] Patrick (14 déc.) : **des marchés et quelques maisons où on prend des quêtes**, en plus de The Deep Pint (31). **2 marchés et 3 maisons** [DÉCIDÉ] Patrick (14 déc.) ; [DÉCIDÉ] Patrick (14 déc.) les noms ; [PROPOSÉ] le reste :
  - **The Anvil Market**, chez **Dorrik Flintbeard** : un marché couvert sous une voûte de pierre, des étals de lingots, d'outils et de clous ; il vend aussi des **lampes de mineur** et des **pioches**.
  - **The Ember Stalls**, chez **Hilda Coalgrin** : une petite rue de comptoirs le long du canal de lave ; de la nourriture de nain (pain de pierre, saucisses fumées), des **fourrures** et des **courroies de cuir**.
  - **La maison de Grandpa Holt Ironjaw** : un vieux nain mineur, à moitié sourd. **Quête** : retrouver sa pioche porte-bonheur, perdue dans les galeries des rats de The Underground.
  - **La maison des sœurs Gilda et Marta Stonewick** : deux tisserandes naines qui se disputent toujours. **Quête** : leur faire une pièce chacune, chacune plus belle que celle de l'autre.
  - **La maison de Pip Cindertoe** : un jeune nain qui rêve de voir le ciel. **Quête** : lui rapporter une plume des îles flottantes.
- **Sorties** : la porte dans la falaise, au fond du ravin.

**31. The Deep Pint** (dans Ironroot Hold, une porte à côté du grand hall) [DÉCIDÉ] la taverne des nains, **seulement des boissons** [DÉCIDÉ] Patrick (14 déc.) ; [PROPOSÉ] le reste
- **Pièce** : une taverne-boutique creusée dans la roche, **un comptoir de pierre**, des **tonneaux énormes** dans les murs, des **pintes de 1 litre** en étain alignées. Les nains boivent debout et chantent faux.
- **Qui** : **Brunna Ashkeg**, une naine large comme une porte, tablier taché, un torchon sur l'épaule.
- **Ce qu'elle vend** : **les boissons des nains** (tableau plus bas), plus les choses d'avant : **Ironroot Iron** (80 $), **Dwarf Powder** (40 $), **Ironroot Crystal**.
- **Couleur forte** : l'ambre de la bière, sous la lumière de la lave.

**Les boissons des nains** [DÉCIDÉ] Patrick (14 déc.) : **seuls les gnomes vendent des substances.** The Deep Pint garde **juste les boissons** : **des potions qui se boivent comme de l'alcool, dans des grosses pintes**. Chacune donne **un boost pour un moment** ou **un effet bizarre à l'écran, juste pour le fun**. Les champignons magiques et les cristaux qu'on fume dans une pipe sont **déplacés chez les gnomes**, à The Sleepy Toadstool (32). [DÉCIDÉ] Patrick (14 déc.) les noms ; [PROPOSÉ] les effets et les prix.

- **Comment on la prend** [DÉCIDÉ] :
  - **Une pinte** : ton héros sort une **grosse pinte** et la cale d'un coup (2 s, il s'essuie la barbe avec sa manche).
- **Les règles** [PROPOSÉ] : **un boost de chaque sorte à la fois** (une pinte ici ; chez les gnomes, un champignon, un cristal, une potion, une herbe). Une nouvelle de la même sorte remplace l'ancienne. **Pas pendant un combat** : l'animation se fait seulement hors combat, et un coup reçu l'annule. Les effets fun n'ont aucun malus. Les boosts forts ont **un petit contrecoup** quand ils finissent.
- **Ça se garde** dans ton inventaire (6.4.2), 10 par place.

| Sorte | Nom | Boost ou fun | L'effet | Durée | Contrecoup | Prix |
|---|---|---|---|---|---|---|
| Pinte | **Stoneheart Stout** | Boost | Défense +25 % | 2 min | — | 60 $ |
| Pinte | **Forgefire Ale** | Boost | Dégâts +20 % ; ton souffle fume | 90 s | Vitesse -10 % pendant 30 s | 80 $ |
| Pinte | **Tunnel Mead** | Boost | Tu vois dans le noir (grottes, nuit, Underground) | 3 min | — | 50 $ |
| Pinte | **Wobble Porter** | Fun | L'écran **tangue** comme un bateau, la caméra penche, ton héros marche croche et rote à chaque arrêt | 60 s | — | 20 $ |
| Pinte | **Echo Lager** | Fun | **Tous les sons font un écho**, et toutes les voix deviennent graves comme celle de Thane Gorrim | 90 s | — | 20 $ |

**32. Hollowstep** (Glimmerhollow, les gnomes) [PROPOSÉ]
- **Pièces** : un village caché (on y entre par la tige creuse : passage au noir d'une seconde), plus **4 intérieurs** dans les tiges de champignons : **la maison d'Old Bram Tullow** (une pièce ronde, des étagères de restes du vieux monde), **l'atelier de Nettle** (où elle répare les machines), **le marchand, The Spore Pantry**, et **le magasin de substances illicites des gnomes, The Sleepy Toadstool** [DÉCIDÉ le magasin, Patrick 14 déc. ; PROPOSÉ le nom].
- **The Spore Pantry** : **Pip Mossel**, un petit gnome nerveux, vend des **soupes de champignons** (Vie +40, 30 $), des **lanternes de champignons qui brillent** (une lumière douce, 50 $), des **fils de cuivre et des piles** du vieux monde (pour réparer tes machines), et sa spécialité, **le Glowcap felt** (un tissu). Rien qui brûle : les gnomes ont peur du feu.
- **The Sleepy Toadstool** [DÉCIDÉ] Patrick (14 déc.) : **un magasin de substances illicites de gnomes**. **Seuls les gnomes vendent des substances** [DÉCIDÉ] Patrick (14 déc.) : ici et à **The Cloudwhiff**, le drugstore de Capstead, sur les îles (38), avec un autre stock [DÉCIDÉ] Patrick (14 déc.) ; les nains de The Deep Pint (31) vendent seulement des boissons. [DÉCIDÉ] Patrick (14 déc.) le nom. [PROPOSÉ] Il est caché **sous** le village : une trappe ronde au pied d'une tige, un escalier qui descend dans une petite cave ronde pleine de bocaux qui brillent, de la fumée mauve au plafond, et des gnomes qui dorment sur des coussins. Le vendeur : **Fizzle Doon** (le nom [DÉCIDÉ] Patrick (14 déc.)) [PROPOSÉ], un vieux gnome aux yeux cachés, toujours à moitié endormi, qui chuchote.
  - **Ce qu'il vend** [DÉCIDÉ] Patrick (14 déc.) : **seuls les gnomes vendent des substances**. **Les sortes** : **des champignons qui brillent**, **des cristaux**, **des potions magiques**, et **une herbe spéciale qu'on roule et qu'on fume**. On y trouve aussi **les champignons magiques et les cristaux à fumer dans une pipe** qui étaient chez les nains [DÉCIDÉ] Patrick (14 déc.) la pipe et l'animation, déplacés ici. Comme chez les nains, chacune donne **un boost pour un moment** ou **un effet bizarre à l'écran, juste pour le fun**. [DÉCIDÉ] Patrick (14 déc.) les noms ; [PROPOSÉ] les effets et les prix.
  - **Comment on les prend** [PROPOSÉ] : **un champignon** se mange tout rond (1 s) et tes joues brillent un instant ; **un cristal** se croque comme un bonbon (1 s), ça fait crac ; **une potion** est une petite fiole qu'on boit d'un coup (1 s), avec un hoquet ; **l'herbe** : ton héros **la roule dans une feuille**, l'allume, tire une puff, et un rond de fumée mauve sort (3 s) [DÉCIDÉ] Patrick (14 déc.) l'idée de rouler et fumer ; **un cristal à fumer** : ton héros **met le cristal dans une pipe**, l'allume, et **tire une bonne puff** ; un rond de fumée colorée sort (3 s) [DÉCIDÉ] Patrick (14 déc.) la pipe et l'animation. Les gnomes ont peur du feu : ils allument l'herbe et la pipe avec **une étincelle bleue froide**, pas une flamme [PROPOSÉ].
  - **Les règles** [PROPOSÉ] : les mêmes que chez les nains (31). **Un de chaque sorte à la fois** : un champignon (qui brille ou magique), un cristal (à croquer ou à fumer), une potion, une herbe, plus une pinte des nains : jusqu'à 5 en même temps. Pas pendant un combat. Les effets fun n'ont aucun malus ; les boosts forts ont un petit contrecoup. Ça se garde dans ton inventaire, 10 par place. Les produits venus des nains gardent leurs prix.

| Sorte | Nom | Boost ou fun | L'effet | Durée | Contrecoup | Prix |
|---|---|---|---|---|---|---|
| Champignon qui brille | **Glowpuff** | Boost | Tu brilles : une lumière douce autour de toi (15 m) dans les grottes et la nuit | 3 min | — | 25 $ |
| Champignon qui brille | **Starcap** | Boost | Coups critiques +10 % ; des petites étoiles tournent autour de ta tête | 90 s | L'écran clignote 10 s | 70 $ |
| Champignon qui brille | **Giggle Morel** | Fun | Chaque coup que tu donnes fait **un petit rire aigu** et un nuage de spores colorées | 60 s | — | 20 $ |
| Champignon qui brille | **Moonbell** | Fun | Le ciel devient **la nuit pleine d'étoiles**, même en plein jour | 60 s | — | 25 $ |
| Cristal | **Frostsugar Shard** | Boost | Résistance au froid +30 (les gnomes sont toujours gelés : c'est leur truc) | 3 min | — | 40 $ |
| Cristal | **Quickquartz** | Boost | Vitesse +15 % | 60 s | Endurance -20 % pendant 30 s | 60 $ |
| Cristal | **Hummingstone** | Fun | Tout le monde **chantonne** le même air, et les voix montent d'une octave | 45 s | — | 20 $ |
| Cristal | **Prism Drop** | Fun | Un **contour arc-en-ciel** autour de tout ce que tu vois | 60 s | — | 30 $ |
| Potion magique | **Mossmend Elixir** | Boost | Vie +5 par seconde | 60 s | — | 50 $ |
| Potion magique | **Featherfoot Brew** | Boost | Sauts +50 %, et tu ne prends pas de dégâts en tombant | 90 s | — | 60 $ |
| Potion magique | **Tinyfolk Tonic** | Fun | Ton héros **rapetisse à la taille d'un gnome**, la caméra descend avec lui | 30 s | — | 35 $ |
| Potion magique | **Hatgrow Draught** | Fun | **Un immense chapeau pointu** te pousse sur la tête et te cache les yeux, comme un gnome | 60 s | — | 20 $ |
| Herbe spéciale | **Shadeleaf** | Boost | Les ennemis te voient moins bien : ils te repèrent à moitié de la distance (utile pour passer en douce au château) | 2 min | L'écran s'assombrit 20 s | 70 $ |
| Herbe spéciale | **Mossmoke** | Boost | Vie max +10 % | 2 min | — | 55 $ |
| Herbe spéciale | **Drowsy Fern** | Fun | Tout devient **lent et flou**, la musique sonne comme sous l'eau | 20 s | — | 25 $ |
| Herbe spéciale | **Laughing Clover** | Fun | Les ennemis ont des **yeux de dessin animé** qui roulent, et ils marchent tout croche | 30 s | — | 30 $ |
| Champignon magique | **Deepcap** | Boost | Endurance qui remonte 2 fois plus vite | 2 min | — | 70 $ |
| Champignon magique | **Rainbow Gill** | Fun | Les couleurs de l'écran **tournent** lentement en arc-en-ciel, et tout ce qui bouge laisse une **traînée** | 60 s | — | 25 $ |
| Champignon magique | **Squeakcap** | Fun | Toutes les créatures et les gens parlent avec **une petite voix aiguë**, même le roi | 2 min | — | 25 $ |
| Champignon magique | **Mirrorcap** | Fun | L'écran est **à l'envers, gauche-droite** (les contrôles restent normaux) | 30 s | — | 30 $ |
| Cristal à fumer | **Ember Shard** | Boost | Tu n'as pas froid dans la neige, et feu -50 % | 3 min | — | 90 $ |
| Cristal à fumer | **Seer's Quartz** | Boost | Les coffres, les maisons de linge et les repaires à moins de 60 m **brillent** à travers les murs | 60 s | — | 120 $ |
| Cristal à fumer | **Blue Haze** | Fun | Tout devient **bleu et au ralenti** pendant 10 s, avec une grosse basse, puis tout repart d'un coup | 10 s | — | 30 $ |
| Cristal à fumer | **Pixel Dust** | Fun | L'écran devient **encore plus PS2** : gros pixels, couleurs réduites, les visages en blocs | 60 s | — | 30 $ |

- **Look et lumière** : portes rondes, escaliers en spirale autour des tiges, lanternes de petits champignons qui brillent. Plafonds bas.
- **Qui** : les gnomes, Old Bram Tullow, Nettle, Pip Mossel.
- **Ce qu'on y fait** : aider les gnomes, réparer tes machines, rendre ce que les goblins ont volé, acheter.
- **Sorties** : la tige tombée et creuse (le tunnel d'entrée).

**33. The Scrap Pit** (le camp Khemdeck, The Blood Quarter) [PROPOSÉ]
- **Pièce** : **une carcasse de vieux char** vidée, couchée sur le côté ; dedans, des étagères de pièces rouillées, des bidons, une radio qui grésille.
- **Qui** : **Old Grease Tannick**, un vieux Khemdeck sans dents, couvert d'huile.
- **Ce qu'il vend** : du **Khemdeck Metal**, des **pièces de char**, de la **graisse noire** (une teinture pour tes vêtements), de la **peinture de guerre** (un look pour ton visage). Spécialité : la **Red Sap** en bidon.
- **Quand** : seulement **après l'entrée de Rusk Khemdeck dans le culte**. Avant, la porte est barrée (c'est un camp ennemi).

**34. The Frostmage Spire** (la tour de glace des mages nains, The Whitepeaks) [DÉCIDÉ] Patrick (14 déc.) le nom
- **Pièces** : 4 étages en spirale dans la glace, puis la salle du haut, celle de Frostmage Haldis.
- **Look et lumière** : glace pure, **des runes bleues qui brillent dedans les murs**, le froid qui fait de la buée. Couleur forte : **le bleu glace**.
- **Qui** : les mages nains, Frostmage Haldis en haut.
- **Ce qu'on y fait** : combattre ou convaincre la faction (section 7.6). **Après**, un mage vend des **glaces éternelles** et des **potions de froid** (le contraire de la Forgefire Ale : tu n'as pas chaud dans le désert de feu, 80 $) au 2e étage.
- **Sorties** : la porte du bas ; un balcon en haut qui donne sur le lac gelé.

**Les petits villages de The Underground** [DÉCIDÉ] des petits villages un peu partout, rien de trop gros ; [PROPOSÉ] les 3 villages
- **Qui vit là** : **les Burrowfolk**, des gens qui vivent sous terre depuis des générations. Pâles, de grands yeux, des vêtements de cuir de taupe et de toile de champignon. Ils parlent bas. Ils ne sont pas une faction : ils commercent.
- **Le look commun** : quelques cabanes de planches et de pierre (5 à 10, des façades), des **cordes de lucioles** au-dessus des chemins, de l'eau qui goutte, **deux portes où on entre : un petit bar et un petit marché** [DÉCIDÉ] Patrick (14 déc.). Le marchand d'avant devient le petit marché ; [DÉCIDÉ] Patrick (14 déc.) les noms des bars.

**35. Candlemoss** (le haut de The Underground, autour d'un lac noir)
- **Le petit bar : The Black Lake Inn** [PROPOSÉ], chez **Old Ferrin** : une cabane sur pilotis au bord du lac noir, des bougies dans des bouteilles, une bière de mousse tiède et des histoires de choses qui nagent dans le lac.
- **Le petit marché : Wick & Tallow**, chez **Mother Hesk**. Une cabane pleine de **chandelles** qui coulent partout. Elle vend des **chandelles et de l'huile à lampe** (une lumière qui dure), du **pain de mousse** (Vie +30), de la **corde**. Spécialité : **la Molehide**, un cuir de taupe doux (un tissu).

**36. Drip End** (le milieu, sous un plafond de caverne qui goutte, monté sur des échafauds)
- **Le petit bar : The Leaky Mug** [PROPOSÉ], chez **Nell Dripley** : un comptoir sur les échafauds, des chopes posées sous les gouttes pour se remplir toutes seules (c'est la blague du bar), de l'eau de roche fermentée.
- **Le petit marché : The Bucket Shop**, chez **Dunno Fell**, un vieux mineur qui entend mal. Des seaux partout pour attraper l'eau. Il vend des **pots de vers luisants** (une petite lumière à lancer), des **filtres à eau**, des **plans de mine** (ils montrent les éboulements). Spécialité : **le Glowworm Silk** (un tissu qui brille un peu dans le noir).

**37. Grubhollow** (le fond, près des racines géantes)
- **Le petit bar : The Tangled Root** [PROPOSÉ], chez **Grub Marrow** : une salle creusée entre deux racines géantes, des tabourets de souches, un thé de racine fort qui réchauffe.
- **Le petit marché : The Root Cellar**, chez **Sallow Pell**, une fermière de racines aveugle qui reconnaît tout au toucher. Elle vend des **racines** à manger (Vie +50), du **thé de mousse brillante** (tu vois dans le noir 2 min, 60 $), du **cuir de chauve-souris**. Spécialité : **la Rootweave**, une toile tissée de racines (un tissu).

**Le lieu de plus de Blackwood** [DÉCIDÉ] Patrick (14 déc.) : **une deuxième cabane où entrer**, en plus de la cabane cachée. **The Woodcutter's Hut** [DÉCIDÉ] Patrick (14 déc.) le nom ; [PROPOSÉ] le look : une vieille cabane de bûcheron en rondins noirs au bord du ruisseau noir, une hache plantée dans une souche devant la porte, de la fumée qui sort encore de la cheminée. **Dedans** : un poêle, des piles de bûches violettes, des peaux de bêtes au mur. **Ce qu'on y trouve** [DÉCIDÉ] Patrick (14 déc.) : **la suite d'une quête**. [DÉCIDÉ] Patrick (14 déc.) : **Bram Ashfell**, le bûcheron disparu, et **son carnet qui te mène au camp des goblins**. [PROPOSÉ] le détail : elle continue **la première mission principale de Régent**, il t'envoie chercher **Bram Ashfell**, le bûcheron qui fournissait le bois du château, parti sans rien dire. Dans la cabane, Bram n'est plus là : le poêle est encore chaud, la porte est griffée, et **son carnet** sur la table dit qu'il a vu des goblins emporter « des sacs de tissu qui bougent » vers leur camp. Ça t'envoie au camp des goblins (la gang de Blackwood) pour la suite de la mission, et Bram revient vivre dans sa cabane une fois sauvé (il vend alors du bois et des manches d'outils).

**Les lieux de The Moor** [DÉCIDÉ] Patrick (14 déc.) : **une vieille ferme et un moulin**, les deux. [DÉCIDÉ] Patrick (14 déc.) les noms ; [PROPOSÉ] le look. **Ce qu'on y trouve** [DÉCIDÉ] Patrick (14 déc.) : **un marchand dans la ferme** et **un mini-boss dans le moulin**. [PROPOSÉ] qui ils sont et le reste.
- **Blightfield Farm** [DÉCIDÉ] Patrick (14 déc.) le nom ; [PROPOSÉ] le look : une vieille ferme abandonnée au bord de la route de terre, le toit de chaume à moitié tombé, une clôture mangée par la bruyère, une fourmilière qui pousse à travers la grange. **Dedans** : une cuisine froide, une table encore mise pour quatre, la grange pleine de foin noir. **Le marchand** : **Old Wenna Thatch** [DÉCIDÉ] Patrick (14 déc.) le nom ; [PROPOSÉ] le reste : une vieille fermière qui n'a jamais voulu partir. Elle vend des œufs et du pain (Vie), de la farine grise, du **miel de bruyère** (Énergie +, 80 $) et de la **gelée de fourmi** (résistance au poison 3 min, 120 $), et elle achète les morceaux de fourmis.
- **Creakwind Mill** [DÉCIDÉ] Patrick (14 déc.) le nom ; [PROPOSÉ] le look : un moulin à vent de pierre sur une butte, près du vieux pont, ses ailes déchirées qui tournent encore toutes seules dans le vent fort. **Dedans** : la grosse meule, un escalier de bois qui grince, des sacs de farine grise, et tout en haut le mécanisme des ailes. **Le mini-boss** : **The Millgrinder**, une fourmi soldat énorme [DÉCIDÉ] Patrick (14 déc.) ; [PROPOSÉ] le reste : difficulté 38 (Vie 2 600, Attaque 115, Défense 50 ; ses attaques : section 10.11), elle a fait son nid sous la meule. Il se bat dans la salle de la meule qui tourne : il te pousse vers la pierre, et des sacs de farine qui éclatent cachent la vue. Il donne une grosse mandibule (arme ou vente) et de l'argent.

**Les lieux de The Ruins** [DÉCIDÉ] Patrick (14 déc.) : **une vieille chapelle et une tour**, les deux. [DÉCIDÉ] Patrick (14 déc.) les noms ; [PROPOSÉ] le look. **Ce qu'on y trouve : un trésor** [DÉCIDÉ] Patrick (14 déc.), dans chacun. **Le trésor, c'est de l'argent** [DÉCIDÉ] Patrick (14 déc.). [PROPOSÉ] Une seule fois, dans un vieux coffre-fort : **4 000 $** dans la chapelle (derrière l'autel-ordinateur) et **6 000 $** dans la tour (tout en haut, dans la salle de contrôle), parce qu'on est tard dans le jeu (72 à 84).
- **The Static Chapel** (le nom [DÉCIDÉ] Patrick (14 déc.)) [PROPOSÉ] : une petite chapelle de béton au milieu de la ville morte, le clocher remplacé par une vieille antenne tordue. **Dedans** : des bancs alignés devant un mur de vieux écrans éteints, un autel fait d'un ordinateur géant, des vitraux en circuits imprimés qui laissent passer une lumière verte. Un grésillement de radio qui ne s'arrête jamais. Passage au noir de 1 s.
- **The Antenna Spire** (le nom [DÉCIDÉ] Patrick (14 déc.)) [PROPOSÉ] : **la tour des antennes** elle-même (le point caché des îles est derrière). **Dedans** : un escalier en métal qui tourne autour d'un vieux câble épais, des étages de machines arrêtées, et tout en haut une salle de contrôle avec une grande fenêtre sur l'île. On voit les îles flottantes de là. Passage au noir de 1 s.

**Les villages des îles flottantes** [DÉCIDÉ] plein de petits villages, de la forêt sur les îles, et un village principal ; [DÉCIDÉ] Patrick (14 déc.) les noms ; [PROPOSÉ] le détail
- **La forêt des îles** [DÉCIDÉ] : sur les grandes îles, des **forêts** d'arbres ronds et trapus et de champignons géants qui brillent, avec du gazon vert et de la mousse, comme l'image de référence `sdf-kingdom/ref_floating_isles_2026-12-14.png` [DÉCIDÉ] Patrick (14 déc.). Les petits villages sont souvent cachés dedans.
- **Les Sky Gnomes** : les gnomes aux yeux cachés (section 7.9). Ils rient tout seuls, mais ils commercent. Leurs marchands paient bien les **chapeaux**.

**38. Capstead** (le village principal, le centre-ville, sur la plus grande île) [DÉCIDÉ] un village principal ; [PROPOSÉ] le reste
- **Le plan** : **une grande place ronde** au milieu, avec **le trône de champignon du Bigcap** (l'arène de son combat, rideau de fils noirs : section 6.7, ligne 41). Autour, **trois cercles de maisons-champignons** (le look de l'image de référence : chapeau brun tacheté sur une base de pierre, section 7.9) de plus en plus hautes, reliées par des ponts de corde et des escaliers qui ne mènent nulle part. Des **marmites** qui fument sur la place. Au bord de l'île, un **quai à nuages** où pendent des paniers.
- **Où on entre** (4) [DÉCIDÉ] Patrick (14 déc.) : **comme d'habitude, un petit bar et un petit marché, plus un drugstore**. [DÉCIDÉ] Patrick (14 déc.) les noms ; [PROPOSÉ] le reste ; la salle du trône reste.
  - **Le petit bar : The Cloudpot**, chez **Mumble Fennick** (le nom [DÉCIDÉ] Patrick (14 déc.)) [PROPOSÉ] : une petite salle ronde avec des marmites énormes au fond, trois tables en chapeau de champignon, des gnomes qui chantent faux. Il sert des pintes de jus de nuage (fun) et vend des **ragoûts de champignons** (Vie au maximum, 120 $) et des **Puffballs** (tu flottes 3 s quand tu sautes, 90 $).
  - **Le petit marché : Featherfold**, chez **Old Wisp** (le nom [DÉCIDÉ] Patrick (14 déc.)) [PROPOSÉ] : quelques étals sous une tente de toile, au bord de la place. Des **plumes-nuages** et du **Windcloth** qui flottent dans la pièce. C'est **le seul endroit qui vend du Windcloth** (un tissu Épique).
  - **Le drugstore : The Cloudwhiff** [DÉCIDÉ] Patrick (14 déc.) le nom, chez **Nettle Hush** (le nom [DÉCIDÉ] Patrick (14 déc.)) [PROPOSÉ], une petite gnome qui parle tout bas. **La deuxième boutique de substances des gnomes, avec un stock différent de The Sleepy Toadstool** [DÉCIDÉ] Patrick (14 déc.). [PROPOSÉ] Le look : une maison-champignon étroite et haute, une enseigne en forme de fiole, des bocaux qui brillent dans la vitrine. **Le stock : des trucs du ciel** [DÉCIDÉ] Patrick (14 déc.) : **de la poussière d'étoile**, **des nuages en pot** et **des plumes qui font planer** (tableau plus bas).
  - **La salle du trône**, derrière le trône (après le combat contre le Bigcap) : la réserve du roi, des chapeaux partout.
**Ce que vend The Cloudwhiff** [DÉCIDÉ] Patrick (14 déc.) les trois sortes ; [DÉCIDÉ] Patrick (14 déc.) les noms ; [PROPOSÉ] les effets et les prix
- **Comment on les prend** [PROPOSÉ] :
  - **La poussière d'étoile** : ton héros la souffle en l'air dans sa main, et elle retombe sur lui en paillettes qui brillent (2 s).
  - **Un nuage en pot** : il ouvre le pot, le petit nuage sort, et il le respire d'un coup ; ses cheveux se dressent (2 s).
  - **Une plume** : il la pique dans ses cheveux ou sa tuque, et elle reste là tant que l'effet dure.
- **Les règles** [PROPOSÉ] : les mêmes que The Sleepy Toadstool (32) : un boost de chaque sorte à la fois. La poussière, le nuage et la plume sont **trois sortes nouvelles**, donc ils s'ajoutent aux autres. Les prix sont plus hauts, parce que les îles viennent tard dans le jeu.

| Sorte | Nom | Boost ou fun | L'effet | Durée | Contrecoup | Prix |
|---|---|---|---|---|---|---|
| Poussière d'étoile | **Starglint** | Boost | Coups critiques +15 % | 90 s | — | 80 $ |
| Poussière d'étoile | **Cometdust** | Boost | Vitesse +20 % | 60 s | Endurance −20 % pendant 30 s | 90 $ |
| Poussière d'étoile | **Moonsift** | Boost | Tu vois dans le noir, sans lumière | 3 min | — | 60 $ |
| Poussière d'étoile | **Wishsparkle** | Fun | Des étoiles filantes traversent l'écran, et chaque créature porte une petite couronne | 60 s | — | 30 $ |
| Nuage en pot | **Thunderjar** | Boost | Tes coups font une petite décharge (+10 dégâts de foudre) | 2 min | — | 100 $ |
| Nuage en pot | **Fogjar** | Boost | Les attaques à distance te ratent 1 fois sur 4 | 90 s | — | 90 $ |
| Nuage en pot | **Sunjar** | Boost | Vie +3 par seconde, et tu n'as pas froid | 60 s | — | 70 $ |
| Nuage en pot | **Rainjar** | Fun | Un petit nuage te suit et te pleut sur la tête | 2 min | — | 25 $ |
| Plume | **Glider Plume** | Boost | Tu planes en gardant le saut enfoncé, sans dégâts de chute | 2 min | — | 70 $ |
| Plume | **Updraft Quill** | Boost | Double saut | 60 s | — | 90 $ |
| Plume | **Ticklefeather** | Fun | Ton héros éclate de rire chaque fois qu'il prend un coup, et les ennemis aussi | 60 s | — | 25 $ |
| Plume | **Pillow Down** | Fun | Tout ce qui tombe (les ennemis battus, les objets) tombe lentement comme une plume | 90 s | — | 30 $ |

**39. Driftcap** (un petit village sur **une île qui bouge** lentement autour de l'archipel)
- **Le marchand : The Drift Stall**, chez **Tibbet Rook**. Il vend des **cordes à grappin** et des **Puffballs**. Spécialité : **la Driftmoss**, une mousse légère (un tissu). On le trouve à un endroit différent selon l'heure.

**40. Puffling Nest** (un petit village **dans la forêt** d'une grande île, dans les arbres)
- **Le marchand : The Branch Shop**, en haut d'un tronc creux, chez **Nimbly Oak**. Il vend de la **sève de bouleau** (endurance), des **œufs de Puffcap Glider** (pour rien : ils éclosent et suivent ton héros 1 jour, juste pour le fun). Spécialité : **la Birchbark Cloth** (un tissu).

**41. Glimmerstone** (un petit village **collé sous une île**, à l'envers, au milieu des cristaux qui chantent)
- **Le marchand : The Hum Shop**, chez **Quill Underby**. Il vend des **cristaux qui chantent** (à mettre chez toi, juste pour le son) et des **Crystal Shards** (pour la forge). Spécialité : **le Crystal Thread** (un fil Rare). On y arrive par une échelle de corde qui descend sous l'île.

**Les autres lieux où on entre sur les îles** [DÉCIDÉ] Patrick (14 déc.) : **la mine de cristaux et les maisons champignons**, comme dans son image de référence (`sdf-kingdom/ref_floating_isles_2026-12-14.png`).

**The Glowdig** (nom [DÉCIDÉ] Patrick (14 déc.)) : la mine de cristaux [DÉCIDÉ] Patrick (14 déc.) ; [PROPOSÉ] le reste
- **Courte** [DÉCIDÉ] Patrick (14 déc.) : quelques tunnels seulement, on y rentre direct.
- **Où** : dans la falaise de l'île juste au-dessus de Glimmerstone, l'entrée en bois avec des rails et une lanterne, comme dans l'image.
- **Dedans** : quelques tunnels en bois qui descendent un peu, des **veines de cristaux qui brillent** (violet, bleu, ambre) dans les murs, des wagonnets, des brouettes. **Des gnomes qui minent** en chantant faux ; ils ne t'attaquent pas.
- **À farmer** : des **Crystal Shards** (pour la forge) et des **cristaux qui brillent** (déco pour ta base) qui repoussent chaque jour du jeu. Tout au fond, une veine rare de **Crystal Thread**.
- **Passage** : **direct**, sans fondu [DÉCIDÉ] Patrick (14 déc.).

**Les maisons champignons, the Capcots** (nom [DÉCIDÉ] Patrick (14 déc.)) : on y entre [DÉCIDÉ] Patrick (14 déc.) ; [PROPOSÉ] le reste
- **Combien** : **8 maisons** où on entre : 2 à Capstead (en plus de ses 4 intérieurs) et 2 dans chacun des 3 petits villages. Les autres maisons restent du décor.
- **Dedans** : une seule petite pièce ronde, un lit trop petit, une marmite sur le feu, des étagères de champignons et de chapeaux. Un gnome qui vit là.
- **À quoi ça sert** : certaines ont **un gnome qui donne une quête**, une ou deux sont **une petite boutique** (champignons, plumes-nuages), et il y a toujours un petit coffre ou des champignons à ramasser.
- **Passage** : **direct**, sans fondu [DÉCIDÉ] (petit lieu, règle de la section 6.7).

#### Les grottes des Pics Blancs (4) [DÉCIDÉ] des abris contre le froid et des repaires de monstres ; [PROPOSÉ] lesquelles et le dedans

> [DÉCIDÉ] Patrick (14 déc.) : **les grottes des Pics Blancs, c'est les deux** : des **abris contre le froid** et des **repaires de monstres avec du butin**. Certaines sont l'un, d'autres l'autre, d'autres les deux.

- **Un abri** : dedans, **le froid ne fait rien** (froid 0), et ta Vie arrête de baisser. Un vieux feu à rallumer (une seconde, avec E). Pas de téléporteur, pas de coffre : ce n'est pas une cabane. On ne dort pas [DÉCIDÉ].
- **Un repaire** : une gang de créatures de la neige, et **un coffre de butin** au fond (des tissus Rares de la neige, parfois un Épique). Le coffre se remplit de nouveau après 3 jours du jeu.
- **Les deux** : un abri au début, mais **le fond est un repaire**. Tu peux te réchauffer, puis décider d'aller plus loin.
- Chaque entrée : le classement de la section 6.7 (ligne 21) : **noir 1 s** pour les bars, les longs lieux et les lieux de boss, **direct** pour les petits lieux presque vides [DÉCIDÉ] Patrick (14 déc.).

**54. Old Hearth Hollow** (abri, au pied du col, la première qu'on trouve)
- Une petite grotte basse, un **cercle de pierres noircies** pour le feu, des **marques de griffes** de vieux voyageurs sur les murs, une couverture gelée oubliée. Lumière orange quand le feu est rallumé. Sûre : aucune créature n'y entre.

**55. Frostbite Den** (repaire, dans la forêt de sapins blancs)
- Une grotte de glace bleue, des **os rongés** partout, des **Snowmaws** qui dorment en boule (4 à 6). Au fond, sous une plaque de glace, le coffre : **Frost Fur**, **Snowmaw Pelt**. Couleur forte : le bleu glace, avec des taches rouges sur la neige.

**56. Wyrmglass Cave** (les deux, près du lac gelé)
- **L'entrée est un abri** (un feu, froid 0), séparée du fond par **une cascade gelée**. Si tu casses la glace, tu entres dans **le repaire** : une grande salle aux murs comme du verre, des **Shiverlings** et un **Glacier Tortoise**. Le coffre du fond peut donner une **Wyrm Scale**. [PROPOSÉ]

**57. The Mitts' Burrow** (repaire, sous un gros rocher à mi-chemin des monts)
- Un terrier rond, tapissé de **mitaines et de tuques volées** (les Mitts volent du linge, section 7.6). Une gang de Mitts (6 à 8). Le coffre : du **linge chaud volé**, souvent de bonne qualité. Couleur forte : le rouge des tuques.

### 6.7 Les points d'entrée et les passages de zone (*Entry Points*) [DÉCIDÉ] qu'on les liste ; [PROPOSÉ] le détail

> **La règle** [DÉCIDÉ] Patrick (14 déc.) : le document liste **tous les endroits où on passe d'une zone à une autre**, et ceux où **le jeu coupe** pour charger un autre lieu. Comme pour les intérieurs, Claude Code ne les invente pas : **un passage qui n'est pas ici n'existe pas**.

**Les 2 sortes de passages** [DÉCIDÉ] Patrick (14 déc.) :
- **Continu** : **dehors, c'est un seul grand monde ouvert, sans coupure.** Aucun fondu, aucun chargement entre les biomes. Le monde se charge en avance par cases (section 18.7).
- **Direct** [DÉCIDÉ] Patrick (14 déc.) : **les petits lieux presque vides, tu rentres direct**, sans écran noir et sans coupure (« pas de cinématique pour une mini cabane où il y a rien dedans »). Tu passes la porte et tu es dedans : l'intérieur est déjà chargé avec la zone autour (comme une pièce de plus).
- **Noir 1 s** : **le passage au noir d'une seconde, comme sur PS2, est gardé pour les gros lieux ou les lieux précis** [DÉCIDÉ] Patrick (14 déc.) : **les longs lieux** (plusieurs salles, un village ou une zone à part), **les lieux de boss**, et **les lieux où tu restes longtemps, comme les bars**. **The Underground et the Floating Isles sont des zones à part** : on y entre par un passage au noir d'une seconde. [DÉCIDÉ] Le jeu change de scène.
- **Qui garde le noir, qui rentre direct** [PROPOSÉ] le classement, d'après la règle de Patrick :
  - **Noir 1 s (longs lieux)** : The Underground, the Floating Isles, the Sewers (60 m de tunnels), the Undercroft (le black market, par mission), **Hollowstep** (un village caché au complet), **Ironroot Hold** (la ville dans la falaise), les 4 grottes des Pics Blancs, l'intérieur du château de Dunmere (salle par salle), The Grey Cathedral.
  - **Noir 1 s (lieux où tu restes longtemps)** : **tous les bars** [DÉCIDÉ] (la taverne de Dunmere, The Gutter Cup, The Velvet Gallows, The Deep Pint, The Cloudpot, les bars des villages du Underground et des îles) ; [PROPOSÉ] aussi les boutiques et marchés où tu passes du temps à acheter et vendre (the Hoard House, le forgeron, l'atelier de Régent, Lucan's Pawn, The Lantern & Wick, Corvin's Dye Works, The Rat Pit, The Puppet Theatre, The Sleepy Toadstool, The Cloudwhiff, les marchés des villes et villages, la ferme de la lande avec son marchand, le chalet des Pics Blancs avec son marchand).
  - **Noir 1 s (lieux de boss)** : **le château du Blood Quarter** (The Crimson Keep) [DÉCIDÉ] Patrick (14 déc.), les 12 repaires de Scroll Masters, the Underfall, la fourmilière de The Ant Queen, the Frostmage Spire, le moulin de la lande (Creakwind Mill, le mini-boss), le cercle de pierres de The Great Crater (vers l'arène de The Hollow Moon), et chaque arène de boss qui est dans un intérieur.
  - **Direct (petits lieux presque vides)** [PROPOSÉ] : la porte d'en arrière de the Hoard House, **ta grotte**, les 12 cabanes et les 12 maisons de linge, les maisons de quête d'Ironroot Hold, la chapelle et la tour de The Ruins, la 2e cabane de Blackwood, les petites cabanes de sang du Blood Quarter, le poste de garde des Pics Blancs, **la mine The Glowdig et les maisons champignons des îles** [DÉCIDÉ], les 3 maisons de Dunmere (Widow Fenwick's House, The Cobbler's House, Ashgrove Villa), St. Rag's Chapel, les 4 petits abris du Pic et les grottes courtes de la montée du Pic.
- **Le téléporteur** garde son fondu de **3 s** (section 6.5).

#### Les passages entre les zones (20)

| # | De → à | Ce qu'on voit du côté d'où tu viens | Ce qu'on voit en arrivant | Ce qui bloque ou ouvre | Sorte |
|---|---|---|---|---|---|
| 1 | Dunmere → Glimmerhollow | Les dernières maisons, les premiers champignons qui dépassent les toits | L'orée de champignons géants tout autour de la ville | Rien, ouvert dès le départ | Continu |
| 2 | Dunmere → ta grotte (le sentier sûr) | Un sentier de terre qui longe le bord de Glimmerhollow, des poteaux à lanterne | La falaise du pied du Pic, l'ouverture basse de ta grotte, les racines noires | Rien. Aucune créature hostile sur le sentier [DÉCIDÉ] | Continu jusqu'à l'ouverture, puis **Direct** dans ta grotte [PROPOSÉ] (un petit lieu) |
| 3 | Ta grotte → la première salle (Ember Crystals) | Le fond de ta grotte, un passage bas où il faut se pencher | Une salle basse, la lueur rouge-orangé des Ember Crystals | Rien | Dans ta grotte (même intérieur) |
| 4 | La première salle → The Underground (le trou du milieu) **: la vieille mine avec des rails** [DÉCIDÉ] Patrick (14 déc.) | Un tunnel qui descend, étayé de vieux bois, de plus en plus noir, des rails rouillés au sol | **Arrivée : les galeries des rats mineurs**, en haut du biome, **près de Candlemoss** [DÉCIDÉ] Patrick (14 déc.) un village par entrée ; [PROPOSÉ] lequel : les rails, les wagons, les lanternes volées | Un **éboulis** bloque le tunnel jusqu'à ce que le garde te donne sa mission (tu dois d'abord t'occuper de la pièce du garde, puis l'éboulis est dégagé par des rats mineurs qui passent) [PROPOSÉ] | Noir 1 s (tu entres dans the Underground) |
| 5 | Glimmerhollow → The Underground (le trou de l'ouest) **: la grotte de cristaux** [DÉCIDÉ] Patrick (14 déc.) | Une fente haute et étroite dans la falaise, bordée de cristaux bleus qui brillent et qui **chantent** quand tu passes ; le sol est en cristal lisse et ça glisse un peu | **Arrivée : la grande salle des cristaux**, au milieu du biome, **près de Drip End** [DÉCIDÉ] Patrick (14 déc.) un village par entrée ; [PROPOSÉ] lequel : des colonnes de cristal géantes, une rivière souterraine qui brille | Rien, mais la difficulté (22 et plus) arrête les joueurs trop faibles | Noir 1 s |
| 6 | Glimmerhollow → The Underground (le trou de l'est) **: le tunnel des racines géantes** [DÉCIDÉ] Patrick (14 déc.) | Un trou caché derrière une cascade de champignons tombés ; dedans, un tunnel fait de **racines géantes** tordues, humide, avec des champignons pâles et des spores qui flottent | **Arrivée : le fond, près de Grubhollow** [DÉCIDÉ] Patrick (14 déc.) un village par entrée ; [PROPOSÉ] lequel. C'est le coin le plus dur (38) : un raccourci pour plus tard | Rien | Noir 1 s |
| 7 | **Ressortir de The Underground** | Une galerie qui remonte vers la lumière du jour | Un des 3 trous, dans Glimmerhollow. **On ne sort de la vallée par aucun autre trou** [DÉCIDÉ] | Rien. Les 3 trous se rejoignent en haut du biome | Noir 1 s |
| 8 | Les étages de The Underground (haut → cavernes de cristal → puits noirs) | Un puits de mine avec une **cage d'ascenseur** de rats, ou une rampe | L'étage d'en dessous, plus noir et plus dur | Rien, mais chaque étage est plus dur [DÉCIDÉ] | Dans the Underground : la cage descend dans la même zone |
| 9 | Le pied du Pic → **the Underfall** (la salle sous la chute) | La chute d'eau qui tombe dans un bassin, une **corniche mouillée** derrière le rideau d'eau | Une grande caverne ronde, un lac noir, des cristaux bleu pâle | Rien : il faut juste la trouver (aucun marqueur) [DÉCIDÉ] | Noir 1 s |
| 10 | Le chemin de sortie → Blackwood (**la barrière de Hobb Garrow**) | Un chemin de terre qui fait une courbe, une barrière de bois et de fer, Hobb Garrow et son brasero | La lisière de Blackwood, les arbres noirs | **Fermée** tant que tu n'as pas donné l'Ember Coat à Hobb Garrow [DÉCIDÉ] | Continu |
| 11 | Blackwood → The Moor → The Mire → The Random Forest | La forêt qui s'éclaircit, la lande, puis les joncs, puis les arbres sans nom | Le biome suivant | Rien, sauf la difficulté qui monte | Continu |
| 12 | The Mire → **Ironroot Hold** (le ravin) | Un ravin étroit dans les collines de roche noire, la brume, **les yeux de pierre qui brûlent** au loin | Le fond du ravin, la porte dans la falaise, les deux rois nains de pierre | Le ravin est ouvert. **La porte** s'ouvre quand tu parles aux gardes nains sans avoir d'étoiles [PROPOSÉ] | Continu jusqu'à la porte, puis Noir 1 s |
| 13 | The Random Forest → **The Blood Quarter** (les barrages) | Une muraille de bois noir et de métal, une **porte de barrage** gardée, des têtes sur des piques | La forêt noire, le sol rouge, la brume rouge | Il faut **passer le barrage** [DÉCIDÉ] : battre ses gardes Khemdeck, ou arriver avec une pièce Khemdeck volée pour qu'ils te laissent passer [PROPOSÉ] | Continu |
| 14 | The Blood Quarter → **le col** → The Whitepeaks | Un chemin qui monte entre deux falaises, la neige qui commence | Les sapins blancs, le froid à 40 dès l'entrée | Rien, mais le froid : il te faut des vêtements chauds [DÉCIDÉ] dur dès l'entrée | Continu |
| 15 | The Mire (le nord) → le pied des Whitepeaks | Des pentes de roche noire qui deviennent blanches | Le bas des Whitepeaks | Rien | Continu |
| 16 | The Whitepeaks → **The Great Crater** → **l'arène du Hollow Moon** | Un lieu fantastique : le bord du cratère, une lumière bizarre. **Tu ne descends pas vraiment** : dans le cratère, **un téléporteur : un cercle de pierres** [DÉCIDÉ] Patrick (14 déc.) ; [PROPOSÉ] des pierres noires debout, avec une lumière nacrée au milieu | **Un lieu à part, fait juste pour le boss** [DÉCIDÉ] Patrick (14 déc.) : l'arène du Hollow Moon | Rien | Le téléporteur : noir 1 s [PROPOSÉ] |
| 17 | The Whitepeaks (l'est) ou The Mire (le nord) → **The Ruins** | Des poteaux électriques tordus, du béton qui sort de la neige ou de la boue | La ville morte | Rien | Continu |
| 18 | **The Ruins → The Floating Isles** (le point caché) | Derrière la tour des antennes, **un portail magique** [DÉCIDÉ] Patrick (14 déc.), gardé par le Warden Engine. [PROPOSÉ] Le look : un grand anneau de vieille machine rouillée, couvert de lierre, avec au milieu un tourbillon de lumière bleue et des nuages qui passent dedans | La première île, au-dessus du point, le vent, les ponts de corde | **Battre le Warden Engine** [DÉCIDÉ] le gardien ; ensuite, le portail s'allume et **tu passes dedans** [DÉCIDÉ] Patrick (14 déc.). Pas de monte-charge, pas de montée à pied | Noir 1 s (the Floating Isles sont une zone à part) [DÉCIDÉ] |
| 19 | The Whitepeaks (le fond) → **Summit Road** → The Peak | Des chemins en hauteur de montagne en montagne, une montagne qui passe au-dessus du chemin, puis des îles flottantes | Le pied du Pic (palier 1), l'herbe rase et les rochers gris | Rien, mais c'est le biome le plus dur (85 et plus) | Continu |
| 20 | **Les grottes de la montée du Pic** (une par palier) | Palier 1 : une grotte à cristaux de quartz rosés. Palier 2 : un tunnel de vent avec des nids géants. Palier 3 : une grotte de glace bleue. Palier 4 : un escalier de roche noire aux runes violettes | Chaque fois : tu ressors plus haut, **dans un grand espace lumineux**, la caméra s'élargit (section 7.10) | Rien | **Direct** [PROPOSÉ] : les grottes sont courtes (1 à 2 min), donc on entre et on ressort plus haut sans écran noir |

#### Les portes et le téléporteur

| # | Où | Ce que c'est | Sorte |
|---|---|---|---|
| 21 | Les lieux où on entre (section 6.6) | Leur porte ou leur ouverture, avec une lanterne allumée au-dessus | **Direct** pour les petits lieux presque vides [DÉCIDÉ] ; Noir 1 s pour les longs lieux, les lieux de boss et les lieux où tu restes longtemps comme les bars [DÉCIDÉ] (le classement est plus haut [PROPOSÉ]) |
| 22 | Le Low → **the Sewers** | Une **grille d'égout** dans une ruelle du Low, une échelle qui descend | Ouverte. Noir 1 s (les égouts sont un intérieur à part, 60 m de tunnels) |
| 23 | The Sewers → **the Undercroft** (le black market) | Une porte de fer au bout des égouts, avec un trou en forme de pièce et un judas | **On n'y entre jamais directement** [DÉCIDÉ] : la porte s'ouvre **seulement pendant la mission *The Midnight Run***, avec la pièce trouée (*a Holed Coin*) (section 5.6). Noir 1 s |
| 24 | La porte d'en arrière de the Hoard House | Une petite porte dans la ruelle derrière chez Mother Agathe | **Ouverte la nuit seulement**, en illégal (+1 étoile si on te voit) [DÉCIDÉ]. Noir 1 s [PROPOSÉ] (elle mène dans la boutique) |
| 25 | Glimmerhollow → **Hollowstep** | **Une tige de champignon tombée et creuse**, comme un tunnel, au milieu d'un cercle de champignons morts | Rien : il faut le trouver [DÉCIDÉ] caché. Noir 1 s |
| 26 | Le château : la grande porte | Le pont-levis et la herse de fer noir | **Ouverte** : tu peux monter n'importe quand, mais à la difficulté 100 [DÉCIDÉ]. Continu jusqu'à la cour et sur les remparts, puis Noir 1 s à chaque salle du dedans, salle par salle [DÉCIDÉ] |
| 27 | **Les téléporteurs** | La plaque de pierre ronde aux runes bleues, dans chacune des 12 cabanes | Fondu de 3 s [DÉCIDÉ]. Pas avec une étoile, pas en combat (section 6.5) |

#### Les entrées des 12 repaires de Scroll Masters [DÉCIDÉ] cachés dans la nature ; [PROPOSÉ] le détail

Chaque repaire est **caché dans la nature de son biome** (section 6.6). Aucun marqueur. **On y entre par un passage au noir d'une seconde.** Le repaire est **une seule salle, celle du combat** [DÉCIDÉ] Patrick (14 déc.) : le rideau de fils noirs est tendu dans l'entrée même, et derrière, c'est l'arène (plus bas).

| # | Repaire | L'entrée cachée | Ce qui l'ouvre | Sorte | Se voit de loin ou cachée ? |
|---|---|---|---|---|---|
| R1 | The Mute Crier (Dunmere) | Une grotte de mer au bout de Blackstrand Beach, derrière des filets pourris | **Marée basse seulement** (la nuit, de 0 h à 4 h) | Noir 1 s | **Cachée** [DÉCIDÉ] |
| R2 | The Crow Keeper (Blackwood) | La fente d'un arbre mort, dans un champ de ronces | Couper les ronces (n'importe quelle arme) | Noir 1 s | **Cachée** [DÉCIDÉ] |
| R3 | The Spore Reader (Glimmerhollow) | Une trappe ronde sous un chapeau géant, dans une clairière | La clairière n'existe que **la nuit**, quand les champignons s'éteignent | Noir 1 s | **Cachée** [DÉCIDÉ] |
| R4 | The Rat Archivist (The Underground) | Un puits de mine effondré, tout en bas, d'où dépassent des livres | Descendre aux puits noirs | Noir 1 s | **Cachée** [DÉCIDÉ] |
| R5 | The Stone Shepherd (The Moor) | Un escalier sous une pierre levée qui penche, dans le brouillard | Rien ; il faut le trouver | Noir 1 s | **Cachée** [DÉCIDÉ] |
| R6 | The Drowned Mapmaker (The Mire) | Sous la coque d'une barque coulée | Plonger sous la barque | Noir 1 s | **Cachée** [DÉCIDÉ] |
| R7 | The Trail Fool (The Random Forest) | Un tronc creux couché, au bout des panneaux qui mentent | Suivre les panneaux à l'envers | Noir 1 s | **Cachée** [DÉCIDÉ] |
| R8 | The Red Clerk (The Blood Quarter) | Sous les racines d'un arbre à Red Sap, hors des murs, derrière de la mousse rouge | Rien ; il faut le trouver | Noir 1 s | **Cachée** [DÉCIDÉ] |
| R9 | The Frozen Surveyor (The Whitepeaks) | Une fissure au bord du lac gelé | Rien ; il faut le trouver | Noir 1 s | **Cachée** [DÉCIDÉ] |
| R10 | The Survey Unit (The Ruins) | Un gros tuyau rouillé caché par les lianes, dans un trou d'effondrement | Arracher les lianes | Noir 1 s | **Cachée** [DÉCIDÉ] |
| R11 | The Lost One (The Floating Isles) | Une porte ronde sous un arbre seul, sur une petite île isolée | Planer jusqu'à l'île | Noir 1 s | **Cachée** [DÉCIDÉ] |
| R12 | The Last Guide (The Peak) | Une fente de côté dans la grotte de glace du palier 3, derrière des cordes gelées | Monter jusqu'au palier 3 | Noir 1 s | **Cachée** [DÉCIDÉ] |

#### Les entrées des arènes de boss (*Boss Gates*) [PROPOSÉ]

**La porte de boss, pour tous les boss** [PROPOSÉ] : un **rideau de fils noirs** (*the Threadveil*), tendu en travers de l'entrée de l'arène, qui bouge comme s'il respirait. C'est la Philmore Malediction qui garde le boss. On le voit de loin, on comprend tout de suite. **On le traverse en marchant (1 s)**, et il se referme derrière toi.
- **Avant de traverser** : tu peux encore repartir. Le boss ne te voit pas.
- **Une fois dedans, tu es enfermé jusqu'à la fin.** [DÉCIDÉ] Patrick (14 déc.) : le rideau se referme derrière toi, et tu ne ressors pas tant que le boss n'est pas battu ou que tu n'es pas battu. Pas de téléporteur, pas de fuite.
- **Après la victoire** : le rideau tombe en poussière noire, et il ne revient plus pour un boss qu'on bat une fois.
- **Si tu meurs dans une arène, tu reviens juste devant son entrée**, devant le rideau. [DÉCIDÉ] Patrick (14 déc.) Pas à la cabane. Dans le château, c'est le dernier point de passage, qui est juste devant chaque salle de mini-boss (section 6.6).
- **Chargement** : le rideau lui-même ne coupe pas : l'arène est dans la même scène que sa zone, et le boss est déjà chargé quand tu approches. Les arènes **dans un intérieur** (le château, the Underfall, the Frostmage Spire, la fourmilière, the Underground, les repaires) ont déjà eu leur passage au noir d'une seconde à l'entrée de l'intérieur.
- **Pas de porte de boss** pour les créatures qui se promènent ou sortent à certaines heures : the Pack Mother, the Hollow Rider, the Wind Serpent, the Frost Wyrm, the Old Cap, the Toad Mother et the Thousandface. Le combat commence là où tu les croises, et tu peux fuir. Si tu meurs contre eux, tu reviens à la dernière cabane. Leur arrivée est annoncée (un hurlement, un chant, une tempête), section 7.

**Se voit de loin ou cachée** [DÉCIDÉ] Patrick (14 déc.) : **un peu des deux**. Certaines entrées d'arène **se voient de loin** (une grosse porte, des statues, une tour, un arbre énorme), d'autres **sont cachées** et il faut les trouver. Lesquelles : [PROPOSÉ] dans la colonne du tableau. Le compte : **15 se voient de loin, 16 sont cachées** (4 boss plus les 12 repaires de Scroll Masters).

| # | Boss | L'entrée de l'arène | Se voit de loin ou cachée ? | Ce qui l'ouvre | Une fois dedans | Chargement ? |
|---|---|---|---|---|---|---|
| 28 | **The Pocket King** (Blackwood) | La clôture du camp des goblins, puis le rideau devant **son tas de trucs** | **Se voit de loin** : la palissade et la fumée du camp | Entrer dans le camp (il faut battre les Pocket Guards) | Enfermé jusqu'à la fin ; si tu meurs, tu reviens devant le rideau [DÉCIDÉ] | Non |
| 29 | **The Ant Queen** (The Moor) | L'entrée de la grande fourmilière, un tunnel de terre qui descend vers la salle éclairée de champignons | **Se voit de loin** : la fourmilière géante | Rien ; la fourmilière est ouverte | Enfermé jusqu'à la fin ; si tu meurs, tu reviens devant le rideau [DÉCIDÉ] | Noir 1 s à l'entrée de la fourmilière |
| 30 | **The Elder Ring** (Glimmerhollow) | L'anneau de runes au Crystal Heart, le rideau entre deux racines géantes | **Se voit de loin** : la lueur du Crystal Heart | Rien | Enfermé jusqu'à la fin ; si tu meurs, tu reviens devant le rideau [DÉCIDÉ] | Non |
| 31 | **The Drowned Reeve** (The Mire, le gardien) | Une barque coulée au milieu de l'eau noire, le rideau tendu entre deux poteaux | **Cachée** : une barque coulée dans le brouillard | Rien | Enfermé jusqu'à la fin ; si tu meurs, tu reviens devant le rideau [DÉCIDÉ] | Non |
| 31b | **Big Stew** (The Mire) [DÉCIDÉ] | **Dehors** : la grande mare de vase au fond du marais ; le rideau tendu entre deux troncs morts au bord de la mare [PROPOSÉ] | **Cachée** : loin de la route, dans le brouillard [PROPOSÉ] | Rien | Enfermé jusqu'à la fin ; si tu meurs, tu reviens devant le rideau [DÉCIDÉ] | Non : dehors, dans la même scène que le marais |
| 32 | **Frostmage Haldis** (The Whitepeaks) | Le dernier escalier de the Frostmage Spire, le rideau au haut des marches | **Se voit de loin** : la tour de glace | Monter les 4 étages de la tour | Enfermé jusqu'à la fin ; si tu meurs, tu reviens devant le rideau [DÉCIDÉ] | Noir 1 s à l'entrée de la tour |
| 33 | **The Khemdeck Warlord** (The Blood Quarter, le gardien) | La cour de Redmourn House, le rideau sous le porche | **Se voit de loin** : la maison rouge | Être entré dans le Blood Quarter | Enfermé jusqu'à la fin ; si tu meurs, tu reviens devant le rideau [DÉCIDÉ] | Non |
| 34 | **Rusk Khemdeck** (The Blood Quarter) | Le cercle de carcasses de chars du camp Khemdeck, le rideau dans l'ouverture | **Se voit de loin** : les tours de chars et la fumée noire | Rien | Enfermé jusqu'à la fin ; si tu meurs, tu reviens devant le rideau [DÉCIDÉ] | Non |
| 35 | **The Walking Tree** (The Blood Quarter) | La clairière du plus haut arbre noir, le rideau entre les troncs | **Cachée** : la clairière existe seulement la nuit | **La nuit seulement** (il se déracine la nuit) [DÉCIDÉ] | Enfermé jusqu'à la fin ; si tu meurs, tu reviens devant le rideau [DÉCIDÉ] | Non |
| 36 | **The Mega Tree** (The Random Forest) [DÉCIDÉ] le combat en grimpant | **Ses racines** qui sortent du sol, le rideau tendu entre les deux plus grosses | **Se voit de loin** : l'arbre de 120 m | Rien ; le feu de camp est au pied | Enfermé jusqu'à la fin ; si tu meurs, tu reviens devant le rideau [DÉCIDÉ] | Non |
| 37 | **The Hollow Moon** (The Great Crater) | **Le téléporteur du cratère, un cercle de pierres** [DÉCIDÉ] Patrick (14 déc.) : il t'envoie dans une arène à part, faite juste pour ce boss ; le rideau est à l'entrée de l'arène | **Se voit de loin** : le bord du cratère | Rien | Enfermé jusqu'à la fin ; si tu meurs, tu reviens dans le cratère, à côté du cercle de pierres [DÉCIDÉ] la règle des arènes | Non |
| 38 | **Old Meg Rime** (the Underfall) | Au bout de la caverne, le **lac noir** ; le rideau au bord de l'eau | **Cachée** : derrière la chute | Entrer dans the Underfall (la corniche derrière la chute) | Enfermé jusqu'à la fin ; si tu meurs, tu reviens devant le rideau [DÉCIDÉ] | Noir 1 s à l'entrée de the Underfall |
| 39 | **The Great Borer** (The Underground, là où les 3 chemins se rejoignent [DÉCIDÉ] Patrick (14 déc.)) | La caverne où la mine, la grotte de cristaux et le tunnel de racines se rejoignent ; le rideau est dans un tunnel rond creusé par lui | **Cachée** : au bout des 3 chemins | Suivre un des 3 chemins jusqu'au bout | Enfermé jusqu'à la fin ; si tu meurs, tu reviens devant le rideau [DÉCIDÉ] | Non (déjà dans the Underground) |
| 40 | **The Warden Engine** (The Ruins) | Derrière la tour des antennes, devant le portail magique du point caché | **Se voit de loin** : la tour des antennes | Rien | Enfermé jusqu'à la fin ; si tu meurs, tu reviens devant le rideau [DÉCIDÉ] | Non |
| 41 | **Bigcap** (The Floating Isles) | **Capstead**, le village principal des gnomes, sur la plus grande île, le rideau devant son trône | **Se voit de loin** : Capstead, sur la plus grande île | Traverser l'archipel | Enfermé jusqu'à la fin ; si tu meurs, tu reviens devant le rideau [DÉCIDÉ] | Non (déjà dans the Floating Isles) |
| 42 | **The Peak Elder** (The Peak, palier 4) | La sortie de l'escalier aux runes violettes, devant l'anneau de pierres | **Se voit de loin** : le sommet du Pic | Monter les 4 paliers | Enfermé jusqu'à la fin ; si tu meurs, tu reviens devant le rideau [DÉCIDÉ] | Non |
| 43 | **Captain Bristol Berry** (le château) | La fin de la cour, devant la porte du château | **Se voit de loin** : le château | Battre les vagues de la cour. **Si son trust est à 70 % ou plus, elle t'ouvre la porte : pas de combat** [DÉCIDÉ] | Enfermé jusqu'à la fin ; si tu meurs, tu reviens devant le rideau [DÉCIDÉ] | Non (la cour est dehors) |
| 44 | **Aldric Thorne** (le château) | La porte de la salle des trophées, les têtes de bêtes aux murs | **Se voit de loin** : le château | Passer la chapelle royale | Enfermé jusqu'à la fin ; si tu meurs, tu reviens devant le rideau [DÉCIDÉ] | Noir 1 s à la porte de la salle |
| 45 | **Régent** (le château) | La porte de l'atelier royal, des mannequins cousus derrière le rideau | **Se voit de loin** : le château | Passer la bibliothèque | Enfermé jusqu'à la fin ; si tu meurs, tu reviens devant le rideau [DÉCIDÉ] | Noir 1 s à la porte de l'atelier |
| 46 | **Merrick Dunmere V** (le château) | La grande porte de la salle du trône, sous la rosace | **Se voit de loin** : le château | Monter l'escalier de la grande tour (un point de passage en haut) | Enfermé jusqu'à la fin ; si tu meurs, tu reviens devant le rideau [DÉCIDÉ] | Noir 1 s à la porte de la salle du trône ; la phase 2 se joue dans les sous-sols du château, après la chute [DÉCIDÉ] Patrick (14 déc.) |

**Les 12 Scroll Masters : le repaire est l'arène** (R1 à R12 plus haut) : **une seule salle**, celle du combat [DÉCIDÉ] Patrick (14 déc.). Même rideau de fils noirs, **plus petit**, tendu dans l'entrée cachée. Mêmes règles : enfermé jusqu'à la fin, et si tu meurs, tu reviens devant le rideau, dehors. [DÉCIDÉ] **12 entrées de plus**, ce qui fait **32 entrées de boss** en tout (avec Big Stew).

**Le total** [PROPOSÉ] : **39 passages et portes** (20 entre les zones, 7 portes et le téléporteur, 12 repaires), et **32 entrées de boss** (20 boss, Big Stew compris [DÉCIDÉ] Patrick (14 déc.), et 12 Scroll Masters).

---

## 7. La carte et les 12 biomes

### 7.0 Les règles communes des biomes

> **Rappel dark fantasy + look PS2** : tout ce qui est décrit ici doit être **sombre, usé et inquiétant**, rendu **comme un jeu PS2** (sections 00.9 et 00.10). Rien de cartoon, rien de clair et joyeux, rien de moderne et propre.

- **Chaque biome a ses créatures communes, des créatures plus rares, une créature très rare, ses tissus et ses endroits à acheter.** [DÉCIDÉ] Le contenu de chaque biome est [PROPOSÉ], sauf ce qui vient de la démo ou de Patrick.
- **Les images de référence** de chaque biome (faites avec Gemini) sont listées à la section 16.14.
- **La créature très rare apparaît peu souvent, elle est bien plus forte que le fond de son biome, et elle donne un tissu bien au-dessus.** C'est la règle des créatures à bas % de Patrick. [DÉCIDÉ]
- **La carte est grande.** [DÉCIDÉ] Patrick (14 déc.) : **marcher doit compter dans l'histoire**, et **les téléporteurs doivent sauver du vrai temps**. Les distances entre les biomes sont longues exprès. Les chiffres [PROPOSÉ] sont à la section 00.8 ; comment charger une grande carte : section 18.7.
- **La carte se découvre en avançant.** [DÉCIDÉ] Au début, ta carte ne montre que ce que tu as vu. **Pour avoir la carte complète d'un biome, tu tues son Scroll Master.** [DÉCIDÉ] Patrick (14 déc.)
  - **Un Scroll Master par biome, la ville comprise** [DÉCIDÉ] : un boss à part (ce n'est pas le chef de faction ni la créature très rare), **différent dans chaque biome**, qui a le style de son biome. Il garde toutes les cartes du biome.
  - **Tu le tues une fois, tu as toute la carte du biome.** [DÉCIDÉ] Pas de morceaux. Sans ça, la carte du biome reste dans le brouillard, sauf là où tu es passé. Plus de vieux plan caché, et Mother Agathe ne donne plus la carte de la ville (section 20).
  - **Il vit dans un repaire caché dans la nature de son biome**, jamais dans une ville [DÉCIDÉ] Patrick (14 déc.). Les 12 repaires, dehors et dedans : section 6.6. Comme les maisons de linge, il faut le chercher. Les gens (l'auberge, les crieurs, Old Moss) donnent des indices.
  - Les 12 Scroll Masters sont dans le tableau « Les 12 Scroll Masters », plus bas. Pour Claude Code : chacun (biome, difficulté, cachette) va dans `biomes.json`.
- **Dans chaque biome, la plupart des créatures sont hostiles** et t'attaquent constamment : c'est ça qui rend le biome difficile. Seulement quelques individus peuvent être assimilés, un par un. **Les gros boss sont des créatures sacrées** : tu les bats une fois, puis tu leur donnes leur pièce sacrée. **Les mini-boss**, tu les bats, c'est tout. (Section 4.5.1.) [DÉCIDÉ]
- **Chaque biome a sa faction** (sauf le marais et le Pic ; à voir pour les 3 nouveaux biomes). On la prend en battant, en rachetant ou en assimilant son chef. [DÉCIDÉ] Prendre une faction te donne son territoire et le bâtiment de son biome. [PROPOSÉ] Ça ne te donne **pas tous ses gars** : ses membres, tu les assimiles un par un (section 4.5.1). [DÉCIDÉ]

#### Les 12 Scroll Masters [DÉCIDÉ] un par biome ; [DÉCIDÉ] Patrick (14 déc.) les noms ; [PROPOSÉ] les looks, les combats et les cachettes

Sa difficulté [PROPOSÉ] : le chiffre du haut de son biome (comme sa gang la plus dure), sauf en ville (8), pour que la première carte reste à ta portée. Ses stats : tableau des boss, section 10.10 [PROPOSÉ]. Il garde toujours ses cartes sur lui : rouleaux, pages, étuis. Quand il meurt, ses cartes s'envolent et se collent à ta carte.

| Biome | Le Scroll Master | Le look | Le combat | Son repaire caché dans la nature (section 6.6) |
|---|---|---|---|---|
| Dunmere, la ville | **The Mute Crier** | Un ancien crieur du roi, la bouche cousue, couvert d'affiches arrachées et de plans de la ville roulés | Coups de cloche (t'étourdit), il **colle des affiches sur ton écran** (tu vois mal), appelle 2 gardes | Une grotte de mer au bout de Blackstrand Beach, à marée basse |
| Blackwood | **The Crow Keeper** | Un épouvantail vivant, maigre, en manteau noir ; ses corbeaux portent ses cartes dans leur bec | Essaims de corbeaux, il **disparaît dans un nuage de plumes** et réapparaît derrière toi | Dans un arbre mort au milieu d'un champ de ronces, par une fente du tronc |
| Glimmerhollow | **The Spore Reader** | Un homme-champignon dont le chapeau est fait de **pages de cartes** collées | Ses spores te montrent **de faux chemins** (illusions), des champignons qui explosent | Une trappe sous un champignon, dans une clairière qui apparaît seulement la nuit |
| The Underground | **The Rat Archivist** | Un énorme rat aveugle à lunettes, des tubes à parchemins sur le dos | Il fait **s'effondrer le plafond**, appelle des rats mineurs | Une salle de bibliothèque enterrée, tout en bas, aux puits noirs |
| The Moor | **The Stone Shepherd** | Un grand homme courbé qui pousse des **pierres levées gravées de cartes** | Il fait rouler les pierres, appelle le brouillard | Sous une pierre levée qui penche, au milieu d'un cercle dans le brouillard |
| The Mire | **The Drowned Mapmaker** | Une femme pâle sous l'eau, des cartes collées sur la peau comme des algues | Elle **t'attire dans l'eau profonde**, ses cartes coupent comme des lames | Sous une barque coulée, au fond des joncs |
| The Random Forest | **The Trail Fool** | Un bouffon en manteau de cartes déchirées, avec des grelots | Il **inverse tes directions**, les arbres changent de place autour de toi | On le trouve en suivant des panneaux qui mentent |
| The Blood Quarter | **The Red Clerk** | Un scribe Khemdeck, un registre en peau, l'encre faite de Red Sap | Il **écrit ton nom** dans son registre (malédiction : −15 % de Défense), appelle des Khemdeck | Sous les racines d'un arbre à Red Sap, hors des murs |
| The Whitepeaks | **The Frozen Surveyor** | Un vieil arpenteur pris dans un bloc de glace qui marche, ses cartes figées dedans | Il appelle la tempête, des pics de glace sortent du sol | Dans une crevasse sous le lac gelé |
| The Ruins | **The Survey Unit** | Un robot arpenteur sur trépied, qui **projette des cartes en lumière** | Rayons de mesure (lasers), petits drones | Un trou d'effondrement plein d'arbres, au bord de la ville morte, par un gros tuyau rouillé |
| The Floating Isles | **The Lost One** | Un gnome des îles, le chapeau bourré de cartes, **toujours perdu** | Il se téléporte, fait bouger les petites îles sous tes pieds | Sur une toute petite île qui flotte seule, loin de l'archipel : il faut planer jusqu'à elle |
| The Peak | **The Last Guide** | Le fantôme d'un guide de montagne, encordé, un piolet, des cartes gelées sur la poitrine | Il **coupe ta corde** sur les corniches, te fait glisser | Dans la grotte de glace du palier 3 |

#### L'ancien classement des 10 premiers biomes (remplacé par le tableau suivant)

**Remplacé** : c'est l'ordre d'avant la carte. **Les chiffres à utiliser sont dans le tableau suivant, celui des 12 biomes** [DÉCIDÉ]. Ce tableau-ci sert seulement pour les factions et la place sur la carte.

**La difficulté, sur 100, est relative** : elle sert à comparer les biomes. **Ce n'est pas un niveau requis : tous les biomes sont ouverts.** [DÉCIDÉ] Les chiffres de Patrick sont des repères, pas des chiffres exacts, alors chaque biome a un **bord** (le plus facile) et un **fond** (le plus dur) autour de son repère. [PROPOSÉ] le bord et le fond

| # | Biome (*anglais*) | Repère de Patrick | Bord | Fond | Faction | Où sur la carte [DÉCIDÉ] : le dessin de Patrick (14 déc.) |
|---|---|---|---|---|---|---|
| 1 | Dunmere, la ville | La base, la plus facile [DÉCIDÉ] | 1 (le Low) | 20 (la High Street la nuit) | La Garde du roi et les Sharters | Le sud-ouest : en pente vers la mer à l'ouest, le Gros Château en haut, vers l'est |
| 2 | Blackwood | Juste après la ville [DÉCIDÉ] | 3 | 15 | Les goblins | Juste à la sortie de la vallée de la ville, à l'est, jusqu'au sud de l'île |
| 3 | Glimmerhollow | Environ 20 [DÉCIDÉ] | 15 | 28 | Les giant mushrooms (et le village des gnomes) | Juste au sud du Pic ; il entoure la ville [DÉCIDÉ] |
| 4 | The Mire (le marais) | Environ 35 [DÉCIDÉ] | 28 | 42 | Aucune : la cachette des Sharters | À l'est du Pic, au milieu de l'île |
| 5 | The Moor (la lande) | Environ 50 [DÉCIDÉ] | 42 | 56 | Les fourmis | Le sud-est, au bord de la mer |
| 6 | The Whitepeaks (les Pics Blancs, la neige) | Environ 65 [DÉCIDÉ] | 58 | 72 | Les mages nains | Tout le nord de l'île, d'ouest en est |
| 7 | The Blood Quarter | Environ 70 [PROPOSÉ] | 64 | 78 | Le clan Khemdeck | Le nord-ouest, entouré de fortifications |
| 8 | The Floating Isles (les îles flottantes) | 85 à 90 [DÉCIDÉ] | 82 | 92 | Les Sky Gnomes | Dans le ciel ; le seul accès est le portail magique du point caché, au bout de The Ruins |
| 9 | The Peak (le Pic) | Le plus dur, environ 95 [PROPOSÉ] | 20 (le pied) | 96 (le sommet) | Aucune | Au centre de l'île ; on y monte seulement par les Pics Blancs |

La mer n'est plus un biome : c'est un décor (section 7.8). (Le Pic, lui, est maintenant à 85 à 96 : tableau suivant.) Les créatures très rares sont plus fortes que le fond de leur biome. Le château et le roi sont à **100**. Ironroot Hold et la plage restent, comme des lieux. [PROPOSÉ]

#### L'ordre des 12 biomes et leurs niveaux [DÉCIDÉ] Patrick (14 déc.)

Il suit la route de Patrick (la ville entourée de Glimmerhollow, puis Blackwood, la lande, le marais, la Random Forest, le Blood Quarter, les Pics Blancs). Ce qui change : **la lande passe avant le marais**, **le Blood Quarter passe avant les Pics Blancs**, **le Pic commence plus haut** (on y monte seulement par les Pics Blancs), et les **3 nouveaux biomes** ont leur place.

| # | Biome | Bord | Fond | Avant | Pourquoi |
|---|---|---|---|---|---|
| 1 | Dunmere, la ville | 1 | 20 | pareil | La base |
| 2 | Blackwood | 3 | 15 | pareil | Juste après la barrière du garde, au coin sud-est ; la cabane est cachée au fond |
| 3 | Glimmerhollow | 15 | 28 | pareil | Il entoure la ville ; plus dur au fond |
| 4 | **The Underground** (nouveau) | 22 | 38 | — | Ses 3 entrées sont dans Glimmerhollow |
| 5 | The Moor (la lande) | 28 | 42 | 42 à 56 | Le premier biome après Blackwood sur la route |
| 6 | The Mire (le marais) | 40 | 56 | 28 à 42 | Après la lande |
| 7 | **The Random Forest** (nouveau) | 50 | 64 | — | Sur la route du Blood Quarter. Ses autres coins prennent la difficulté du biome d'à côté |
| 8 | The Blood Quarter | 60 | 72 | 64 à 78 | Avant les Pics Blancs sur la route |
| 9 | The Whitepeaks (la neige) | 70 | 80 | 58 à 72 | Après le Blood Quarter |
| 10 | **The Ruins** (nouveau) | 72 | 84 | — | Au nord-est ; son point caché mène aux îles |
| 11 | The Floating Isles | 82 | 92 | pareil | Seulement par le point de The Ruins |
| 12 | The Peak (le Pic) | 85 | 96 | 20 à 96 | Seulement par le fond des Pics Blancs |

**Comment lire les deux chiffres** [DÉCIDÉ] Patrick (14 déc.) : la colonne **Bord** est la difficulté **de base, partout dans le biome**. La colonne **Fond** est la difficulté **des gangs les plus dures** du biome. Seuls **The Underground** (plus tu descends, plus c'est dur) et **le Pic** (4 paliers) montent vraiment d'un bout à l'autre. **Les Pics Blancs** sont à 70 dès l'entrée (section 3.2).

Le château et le roi restent à **100**. **Ces chiffres vont dans `biomes.json`.** Les fiches (7.1 à 7.14) et le tableau 7.11 les suivent. Les difficultés des créatures ont été **remises à l'échelle** de la nouvelle plage de leur biome, et les stats écrites des boss aussi, avec le même rapport que la formule 10.4 [PROPOSÉ]. Une créature très rare garde le même écart au-dessus du fond de son biome.

#### La carte en schéma [DÉCIDÉ] le dessin de Patrick (14 déc.)

Le dessin de Patrick est dans `sdf-kingdom/carte_patrick_2026-12-14.jpeg`. Le schéma le recopie en gros : c'est une **île entourée par la mer**.

```
                                  NORD
                                 LA MER
   ┌────────────────────────────────────────────────────────────────────┐
   │   ( )  LES PICS BLANCS (tout le nord) → monts → gros mont → LE PIC │
   │ THE BLOOD    ║ ▲ col                                               │
   │ QUARTER      ║   RANDOM FOREST    GROS CRATÈRE   ↑ point caché     │
   │ (fortifié)   ║   (coins sans nom)                THE RUINS         │
   │Fortif.   MÉGA ARBRE       LE PIC                                   │
   │══grotte═══════════grotte══◉══grotte═╗        THE MIRE              │
   │   (3 entrées de THE UNDERGROUND)    ║                              │
   │ GLIMMERHOLLOW, tout autour          ║ BLACKWOOD      THE MOOR      │
   │ ┌─────────────────┐  .  .  .  .     ║  (la cabane cachée au fond)  │
   │ │DUNMERE  CHÂTEAU ├═chemin═╗        ║                              │
   │ └─────────────────┘        ╚═[GARDE]╬═► la seule sortie (sud-est)  │
   │ plage, quai  pentes, rochers, arbres╝                              │
   └────────────────────────────────────────────────────────────────────┘
                 LA MER (à l'ouest, à l'est et au sud aussi)
                                   SUD
```

**Ce que montre le dessin, avec les réponses de Patrick** [DÉCIDÉ] :
- **Une île**, avec la mer tout autour.
- **Dunmere** dans le sud-ouest, au bord de la mer à l'ouest, avec le **Gros Château** à l'est de la ville.
- **Le Pic** au centre (la spirale). Une **chaîne de montagnes** traverse l'île de la côte ouest jusqu'au Pic, puis redescend vers le sud-est.
- **Glimmerhollow entoure la ville** [DÉCIDÉ] Patrick (14 déc.) : la forêt de champignons fait le tour de Dunmere du côté de la terre (la ville garde sa plage et son quai sur la mer, à l'ouest [PROPOSÉ]). **On ne peut pas sortir de Glimmerhollow** : tout autour, il y a **une grosse pente**, **trop d'arbres** ou **de gros rochers**. Il y a **3 entrées** vers les grottes d'en dessous, **The Underground** (une grotte avec des cristaux ; on ne sort pas par là). Il y a **une seule sortie** vers le monde plus vaste : **le chemin de sortie**. Il part de Dunmere **vers la droite** (l'est), fait **une courbe** dans Glimmerhollow, et sort **au coin en bas à droite** (le sud-est). [DÉCIDÉ] **Un garde le bloque** jusqu'à ce que tu fasses sa mission (section 00.7, étape 1). [DÉCIDÉ]
- **La route** : de ce chemin, tu passes par **Blackwood**, **The Moor** (au sud-est), **The Mire** (à l'est du Pic), puis **la Random Forest** jusqu'au **Blood Quarter**, puis **les Pics Blancs**.
- **The Random Forest** : c'est le nom de **tous les coins de forêt sans nom** de la carte. On peut y tomber sur **n'importe quel type d'animal ou de chose**, mais le rare reste rare : c'est **surtout des animaux communs**.
- **Le Blood Quarter**, au nord-ouest, est **entouré de fortifications** (« Fortification Château du Blood ») : pour entrer, **tu dois passer des barrages**. Le **Mega Tree** est juste au sud.
- **Les Pics Blancs** prennent tout le nord. Le **Great Crater** est au nord du Pic.
- **Le Pic se monte seulement par les Pics Blancs** [DÉCIDÉ] Patrick (14 déc.) : au fond des Pics Blancs, des chemins en hauteur vont **de montagne en montagne** (une montagne passe en partie au-dessus du chemin). Ensuite, tu traverses **des îles flottantes** jusqu'au **Pic, qui est énorme**. Il n'y a pas d'autre chemin. Ces îles ont le look des îles flottantes, mais elles sont **séparées** du biome des îles flottantes (voir 7.10, *Summit Road*).
- **The Ruins**, au nord-est, est **un nouveau biome** : des **ruines d'anciennes technologies**. **Le seul accès aux îles flottantes** est **un point au bout de The Ruins** (« Point to the Floating »). Ce point est **petit, caché et difficile à trouver**. On passe par **un portail magique** [DÉCIDÉ] Patrick (14 déc.).

**Ce qui n'est pas clair, à confirmer par Patrick** [À DÉCIDER] :

**Le défaut à construire en attendant, pour chaque point, est à la section 00.13.** La place de chaque lieu est dans le tableau de la section 00.8.

**Réglé le 14 déc.** [DÉCIDÉ] Patrick : Glimmerhollow entoure la ville ; le chemin de sortie part vers la droite, fait une courbe et sort au coin sud-est, gardé ; ta grotte est au pied du Pic, du côté de Glimmerhollow ; Thornhollow Cottage est une cabane cachée au fond de Blackwood ; le Pic est à 85 à 96 ; l'ordre des 13 biomes et leurs niveaux ; la carte est grande.

- **Le vieux tunnel** : **enlevé** [DÉCIDÉ] Patrick (14 déc.). Il n'y a plus de raccourci vers le Blood Quarter.
- **La chute d'eau du pied du Pic** [DÉCIDÉ] Patrick (14 déc.) : au pied du Pic, une chute d'eau que tu peux passer **en dessous** pour entrer dans **une salle cachée sous la montagne**. Dedans, **un boss rare** à battre pour gagner **une pièce spéciale** [DÉCIDÉ]. Lequel et quelle pièce : [PROPOSÉ], voir 7.10.
- **Le col** : il relie maintenant le Blood Quarter aux Pics Blancs, sur la route.
- **Les îles flottantes sur le chemin du Pic** : **réglé** [DÉCIDÉ] Patrick (14 déc.). Elles font un peu partie des îles flottantes (même look), mais elles sont **à part** : pas de passage entre elles et le biome principal des îles flottantes, qu'on atteint toujours seulement par le point caché de The Ruins.
- **The Great Crater** et **le Mega Tree** : **réglé** [DÉCIDÉ] Patrick (14 déc.). Le cratère cache **une créature mythique et bizarre, la seule de la carte** (7.6). **Le Mega Tree est lui-même le boss** (7.13).
- **Le char** : **enlevé du jeu** [DÉCIDÉ] Patrick (14 déc.) (section 3.8).
- **Les 3 nouveaux biomes** : **les créatures sont réglées** [DÉCIDÉ] Patrick (14 déc.) (Underground : rats mineurs et minéraux ; Ruins : robots ; Random Forest : plein de créatures et une créature à 0,01 %). Il reste leurs factions, leurs bâtiments et leurs maisons de linge.

#### La météo et la lune [PROPOSÉ]

Plusieurs créatures très rares dépendent de la météo. Le jeu tire la météo **chaque matin à 6 h** :

| Météo | Chance | Effet |
|---|---|---|
| Ciel clair | 60 % | Normal |
| Pluie | 25 % | Les créatures de Glimmerhollow sont plus nombreuses. Le Old Cap peut sortir **après** la pluie. |
| Tempête | 10 % | Éclairs et vent fort. Le Frost Wyrm et The Wind Serpent peuvent sortir. |
| Brouillard | 5 % | On voit à 30 m. Les Drowned et les Gloomhounds sont plus nombreux. |

**La lune** fait un tour complet en **8 jours du jeu**. La **pleine lune** dure 1 nuit sur 8 (The Toad Mother chante). La lune se voit dans le ciel violet de la nuit.

#### Comment lire la fiche d'une créature

Chaque créature a : son nom anglais (dans le jeu), son nom français, sa rareté (**Commune**, **Plus rare**, **Très rare**, **Chef de faction**, **Sacrée**), sa difficulté (sur 100), sa **description physique** (taille, forme, couleurs avec code hex, matières, yeux, bruit), son **comportement**, ses **attaques**, et **ce qu'elle donne** (le butin, *drop*). Les stats chiffrées viennent de la formule de la section 10.4, sauf quand une fiche donne ses propres chiffres. **Les dégâts de chaque attaque sont des nombres fixes, pas des pourcentages** [DÉCIDÉ] Patrick (14 déc.) : ils sont dans les fiches et dans les tableaux de la section 10.11, avec les attaques des créatures qui n'en avaient pas. [PROPOSÉ] les chiffres

Les codes de couleur (#RRGGBB) sont la teinte de base de la texture peinte. On les assombrit et on ajoute de la crasse et des variations à la main (section 16).

---

### 7.1 Blackwood (difficulté 3 à 15)

**En une phrase** : la forêt violette juste à la sortie de la vallée de la ville, à l'est. C'est le premier biome de la route. Le jour, c'est calme. La nuit, les bêtes sortent. [DÉCIDÉ] la forêt violette (démo), [PROPOSÉ] le reste.

**Où on entre** [DÉCIDÉ] Patrick (14 déc.) : **une deuxième cabane**, en plus de la cabane cachée (Thornhollow Cottage) et de la maison de linge. **The Woodcutter's Hut** [DÉCIDÉ], une vieille cabane de bûcheron au bord du ruisseau noir, une hache plantée dans la souche devant la porte. Ce qu'on y trouve [DÉCIDÉ] : **la suite d'une quête** ([DÉCIDÉ] le bûcheron disparu Bram Ashfell et son carnet qui mène au camp des goblins ; [PROPOSÉ] que ce soit la première mission de Régent ; détail dans la section des lieux des villes).

**Les zones** : la lisière au bout du chemin de sortie, juste après la barrière du garde ; le ruisseau noir (et The Woodcutter's Hut) ; le camp des goblins, derrière une clôture de pieux. **La gang** : le camp des goblins (jusqu'à 15). Partout ailleurs, c'est 3 à 5. **La petite cabane cachée** (Thornhollow Cottage, 6.2) est dans un coin à l'écart, loin des sentiers. [DÉCIDÉ] cachée ; [PROPOSÉ] le coin

**Le look**
- **Sol** : terre brun-violet (#2A1E2E), feuilles mortes mauves, racines noires qui sortent du sol, mousse violette (#4B3A63) sur les pierres.
- **Arbres** : troncs noirs et tordus (#1A1420), écorce à grosses plaques, feuillage violet sombre (#3B2752) en masses épaisses. Hauteur 12 à 20 m. Quelques arbres morts sans feuilles.
- **Lumière** : des **champignons lumineux** au pied des arbres (chapeaux bleu-cyan #4AF0FF, tiges pâles), des **lucioles** jaune chaud (#FFD27A) la nuit. [DÉCIDÉ] champignons lumineux et lucioles (démo).
- **Jour** : la lumière du soleil couchant passe en rayons orangés (#E8964A) entre les troncs. **Nuit** : bleu-violet profond (#1E1830), brouillard violet bas (#2C2440) à hauteur de genou.
- **Détails** : le feu d'Old Moss dans une clairière (lumière orangée), le ruisseau noir, des os de bêtes, les pieux et les tentes du camp goblin au fond.
- **Ambiance sonore** : vent dans les feuilles, craquements, hurlements de Gloomhounds la nuit, ricanements de goblins près du camp.

**Ce qu'il te faut** : rien. C'est le biome du début, fait pour les Bare Fists et la Grey Wool.

#### Gloomhound — Commune (difficulté 4 à 13) [DÉCIDÉ, démo]
- **Description** : un loup maigre à quatre pattes, **1,12 m au garrot**, plus long que haut. Fourrure épaisse **mauve très sombre (#2E2440)**, en mèches pointues. Une rangée de **piquants couleur d'os** (#D8CDB0) le long de l'échine. **Yeux cyan qui brillent** (#4AF0FF) et laissent une petite traînée quand il court. Gueule pleine de dents jaunies.
- **Comportement** : en meute de 3 à 5. Le jour, ils dorment dans les fourrés et fuient si on les approche. La nuit, ils chassent : ils tournent autour de toi avant d'attaquer un par un.
- **Attaques** : morsure (18 de dégâts), bond (26 de dégâts, 3 secondes de recharge, se voit venir : il se baisse 0,5 seconde avant).
- **Butin** : **Gloomfur** (Peu commun) : 1 à 2 par bête. Parfois un croc (décor, revente 2 $).

#### Cinder Imp — Commune (difficulté 5 à 15) [DÉCIDÉ, démo]
- **Description** : un **petit démon rouge** de 0,8 m, maigre, voûté, la peau rouge brique craquelée (#6A2420) comme du charbon qui refroidit, avec des fentes orange qui luisent (#FF6A2A). Petites cornes noires, longue queue fine, **yeux qui brillent** orange.
- **Comportement** : en meute de 4 à 6. Rapides, nerveux, ils sautillent. Ils se jettent sur toi tous en même temps, puis reculent.
- **Attaques** : griffes (14 de dégâts, rapides), un petit jet d'escarbilles (10 de dégâts, brûle 2 secondes).
- **Butin** : **Imp hide** (Peu commun) : 1 par bête.

#### Goblin Thief — Commun (difficulté 6 à 15) [DÉCIDÉ] les goblins voleurs ; [PROPOSÉ] le reste
- **Description** (démo) : un **humain rapetissé** (1,1 m), voûté, **grosse tête**, **peau verte** (#5A7A3A) tachée, **longues oreilles pointues**, **yeux qui brillent** jaune-vert. Habits faits de bouts volés : un sac sur le dos plein de choses qui dépassent (ciseaux, tissu, un téléphone cassé), un bout de tissu SDF volé noué au bras. Pieds nus.
- **Comportement** : il vole et il fuit. Il essaie de piquer un objet dans ton sac (1 tissu au hasard) puis court vers le camp. Si tu l'attrapes, il lâche tout.
- **Attaques** : coup de couteau (17 de dégâts), vol (ne fait pas de dégâts : te prend 1 tissu).
- **Butin** : le tissu qu'il a volé, 1 à 5 $, parfois de la ferraille volée (pour la Goblin Hatchet).

#### Goblin Spearman — Commun (difficulté 8 à 15) [DÉCIDÉ, démo]
- **Description** : comme le voleur, mais avec une **lance** de bois à pointe de ferraille et un bouclier fait d'un couvercle de baril.
- **Comportement** : garde le chemin du camp, en groupe de 2 ou 3. Garde ses distances.
- **Attaques** : coup de lance (25 de dégâts, longue portée), charge (36 de dégâts, il court en ligne droite : on l'esquive par une roulade de côté).
- **Butin** : ferraille, 3 à 10 $.

#### Goblin Shaman — Plus rare (difficulté 13 à 17) [DÉCIDÉ, démo]
- **Description** : plus vieux, plus voûté, la peau vert-gris, un **masque de crâne** sur le front, des colliers d'os, un bâton tordu avec un cristal volé aux nains qui brille vert.
- **Comportement** : reste derrière les autres.
- **Attaques** : **orbes lents qui te suivent** (50 de dégâts, verts) : **une roulade passe à travers**. [DÉCIDÉ, démo] Il soigne les goblins autour (15 de Vie toutes les 8 secondes).
- **Butin** : **Glowcap felt** volé (Rare) : 1 sur 3. Un Ironroot Crystal (pour les Rune knuckles).

#### Pocket Guard — Plus rare (difficulté 15 à 18) [DÉCIDÉ] « sa garde »
- **Description** : les plus gros goblins (1,3 m), armure de plaques de tôle volées, casques faits de casseroles. Haches.
- **Comportement** : ne quitte jamais le camp. 4 gardes.
- **Attaques** : coup de hache (59 de dégâts), coup de bouclier qui te repousse.
- **Butin** : ferraille, 10 à 25 $, Imp hide.

#### The Pocket King — Chef de faction (difficulté 18)
- **Description** : un goblin gras, 1,2 m, assis sur un **tas de trucs volés** (tissus, caisses des nains, vieux bidules, chaussures). Il porte une couronne faite d'une boîte de conserve, un manteau cousu de **dizaines de poches** de toutes les couleurs, toutes pleines. Un bout de miroir volé à la ceinture.
- **Comportement** : il parle avant de se battre (scène 5). En combat, il jette des objets de ses poches.
- **Attaques** : jet d'objets (54 de dégâts, 3 à la suite), coup de ventre (84 de dégâts, te repousse), il appelle 2 goblins voleurs toutes les 20 secondes.
- **Stats** : Vie 1 800, Attaque 60, Défense 25. [PROPOSÉ] (section 10.10)
- **Comment le prendre** [DÉCIDÉ] battre, racheter ou assimiler :
  - **Battre** : il tombe dans son tas de trucs.
  - **Racheter** : 2 500 $ [PROPOSÉ] (section 10.10 ; c'était 900 $, le prix de Motel BS dans la démo). Il mord la pièce pour voir si c'est du vrai, puis signe d'une croix.
  - **Assimiler** : lui vendre ou donner une pièce **Épique**. Il l'essaie, se regarde dans son miroir, et ne veut plus jamais l'enlever.
- **Ce que ça donne** : les goblins arrêtent de voler ton stock. Ils enfilent des tuques SDF trop grandes. S'il entre dans le culte (assimilé), il te donne **la Bottomless Pocket** (section 13.9). [PROPOSÉ]

#### The Pack Mother — Très rare (difficulté 25)
- **Description** : une **Gloomhound géante**, **2,4 m au garrot**. Fourrure mauve presque noire avec des mèches grises de vieillesse, les piquants du dos longs comme des épées et jaunis, une oreille déchirée, des cicatrices blanches sur le museau. Les yeux cyan brillent si fort qu'ils éclairent le sol devant elle.
- **Quand** : **certaines nuits seulement** : 1 nuit sur 6, entre minuit et 4 h, dans le fond de Blackwood. Un long hurlement sur toute la carte annonce sa sortie. [DÉCIDÉ] certaines nuits.
- **Comportement** : elle arrive avec 4 Gloomhounds. Elle tourne, puis charge.
- **Attaques** : morsure (90 de dégâts), charge (160 de dégâts), hurlement (appelle 2 Gloomhounds, une fois sous 50 % de vie).
- **Stats** : Vie 3 000, Attaque 90, Défense 35. **Elle tue un débutant en deux coups.** [PROPOSÉ] (section 10.10) (un débutant = 110 de Vie et 5 de Défense)
- **Butin** : **Pack Mother Pelt** (Rare) : 3. Un croc géant (pour la Hunting Spear améliorée, plus tard).
- **La première fois** : le Veneur la tue sous tes yeux (scène 6). Elle revient ensuite à sa fréquence normale. [PROPOSÉ]

#### Old Moss — Créature sacrée [DÉCIDÉ, démo]
- **Description** : un **géant de mousse** assis en tailleur près d'un feu dans une clairière. Corps rond et bosselé, couvert de mousse vert-gris, environ 4 m assis. Un **front comme une planche de bois** au-dessus des yeux, **yeux ambre** qui brillent doucement (#FFB040), une longue **barbe de mousse** en cône. De **petits champignons lumineux** poussent sur ses épaules. Une fois dans le culte, il porte la **Sacred Mantle** avec un **col de fourrure mauve** (#4A3A5C).
- **Comportement** : il ne se bat jamais et on ne peut pas l'attaquer. Il est assis près de son feu depuis 300 hivers.
- **Pour le faire entrer** : lui coudre la **Sacred Mantle** en Gloomfur (démo : 1 fourrure). [DÉCIDÉ, démo] Dans ce jeu : 6 Gloomfur, au niveau du joueur 2. [PROPOSÉ]
- **Son perk** : ta vie remonte plus vite (+5 de Vie par seconde hors combat). Il devient **le sage du culte**, et il connaît le secret du roi. [PROPOSÉ]
- **Sa pièce** : le Moss Mantle (section 13.9).

**Tissus de Blackwood** : Gloomfur (Peu commun), Imp hide (Peu commun), Glowcap felt que les goblins volent (Rare, rare ici), Pack Mother Pelt (Rare).
**Faction** : les goblins. Ils volent le cristal des nains et ton stock. [PROPOSÉ]
**À acheter** : Thornhollow Cottage, **une cabane cachée au fond de la forêt**, qu'on découvre en explorant (section 6.2). [DÉCIDÉ]

---

### 7.2 The Moor, la lande (difficulté 28 à 42)

**En une phrase** : la lande au sud-est de l'île, avec sa Greyfell Tower. Sur la route, elle vient juste après Blackwood. Des fourmilières grandes comme des maisons sortent de la brume. [DÉCIDÉ] la lande et la tour (démo), [PROPOSÉ] les fourmis.

**Où on entre** [DÉCIDÉ] Patrick (14 déc.) : **une vieille ferme et un moulin** (Blightfield Farm et Creakwind Mill, noms [DÉCIDÉ], section des lieux des villes), en plus de sa cabane (Greyfell Tower) et de sa maison de linge. Ce qu'on y trouve [DÉCIDÉ] : **un marchand dans la ferme, un mini-boss dans le moulin**.

**Les zones** : la route de terre qui sort de Blackwood vers l'est ; le vieux pont de pierre ; Greyfell Tower et la grande fourmilière de la reine ; la vieille ferme (Blightfield Farm) au bord de la route et le moulin (Creakwind Mill) près du pont [PROPOSÉ]. **Les gangs** [PROPOSÉ] : la fourmilière de la reine (jusqu'à 42) et les fourmis soldats autour de Greyfell Tower (38). Partout ailleurs, c'est 28 à 30.

**Le look**
- **Sol** : bruyère mauve-brun (#6B4E6E), herbe morte jaune-gris (#8C7A55), flaques, pierres levées grises (#5E5A55). Un terrain qui ondule.
- **Ciel** : gris-violet (#6E6A80), bas. **Brume pâle** (#9A9AA0) qui traîne au sol.
- **Les fourmilières** : des dômes d'argile ocre (#8A5A34), hauts de 6 à 15 m, percés de trous noirs, avec des fourmis qui entrent et sortent.
- **Greyfell Tower** : une tour ronde de pierre, à moitié écroulée, 18 m, lierre noir, des corbeaux. [DÉCIDÉ, démo]
- **Nuit** : la brume devient bleu-gris, presque rien ne brille. On entend les pas lourds d'un cheval : le Hollow Rider.
- **Ambiance sonore** : vent fort et constant, cliquetis de mandibules près des fourmilières, croassements.

**Ce qu'il te faut** : de la défense contre les Bog Brutes. [PROPOSÉ]

#### Worker Ant — Commune (difficulté 28 à 38)
- **Description** : une fourmi de **1,5 m de long**, chitine brun-roux luisante (#6A3A1E), six pattes fines, antennes qui bougent tout le temps, mandibules. Elle porte souvent un morceau de terre ou un os.
- **Comportement** : passive. Elle t'attaque seulement si tu l'attaques ou si tu t'approches à moins de 5 m d'une fourmilière. Elle appelle les soldats.
- **Attaques** : morsure (45 de dégâts).
- **Butin** : **Ant Chitin** (Peu commun) : 1.

#### Soldier Ant — Commune (difficulté 32 à 42)
- **Description** : **2,2 m de long**, tête énorme et carrée, chitine plus sombre (#3A1E10) avec des **reflets rouge sang**, mandibules longues comme des cisailles.
- **Comportement** : en groupe de 3, sortent quand une ouvrière appelle. Lentes à tourner : on peut les contourner.
- **Attaques** : cisailles (82 de dégâts), jet d'acide (57 de dégâts, à distance, baisse ta Défense de 10 % pendant 5 secondes).
- **Butin** : **Ant Chitin soldat** (Peu commun, compte comme chitine) : 1 à 2.

#### Bog Brute — Commune, mais seule (difficulté 30 à 42) [DÉCIDÉ, démo]
- **Description** : un **géant de 4 m**, **énorme et lent**, voûté, les bras qui touchent le sol. Peau épaisse brun-vert couverte de vase séchée et de lichen, ventre pâle. Petits yeux enfoncés. De la boue qui coule de ses épaules à chaque pas.
- **Comportement** : seul. Il garde Greyfell Tower (le plus gros est le gardien du coin). Très lent, mais chaque coup fait mal.
- **Attaques** : **frappe le sol** (110 de dégâts, onde de choc dans un rayon de 4 m : on saute ou on roule) [DÉCIDÉ, démo], coup de poing (86 de dégâts), il arrache une pierre et la lance (74 de dégâts).
- **Butin** : **Bog Brute Leather** (Rare) : 2. Os de Bog Brute (pour la Bog Axe), nerf de Bog Brute (pour l'Dwarven Crossbow). Dans la démo, il donnait 3 Imp hide : on remplace par son cuir. [PROPOSÉ]

#### Wingguard — Plus rare (difficulté 38 à 44)
- **Description** : une fourmi de 2 m avec **quatre ailes** transparentes aux veines dorées, chitine noire à reflets violets, un **dard** au bout de l'abdomen.
- **Comportement** : garde la reine. Vole en cercle au-dessus de la grande fourmilière, plonge sur toi.
- **Attaques** : plongée (155 de dégâts), dard (105 de dégâts + poison : 7 dégâts par seconde pendant 5 secondes).
- **Butin** : **Wingguard Stinger** (pour le Queen's Stinger), chitine.

#### The Ant Queen — Chef de faction et Sacrée (difficulté 46)
- **Description** : une fourmi de **8 m de long**, couchée au fond de la grande fourmilière, dans une salle de terre éclairée par des champignons. Abdomen énorme, pâle et luisant. Tête petite pour son corps, couronnée de **pointes de chitine** comme une tiare. Elle ne sort **jamais**.
- **Comment la prendre** [DÉCIDÉ] battre, racheter ou assimiler :
  - **Battre** : entrer dans la fourmilière et la vaincre (elle pond des ouvrières pendant le combat).
  - **Racheter** [PROPOSÉ] : lui apporter 50 morceaux de viande de bête (les fourmis mangent ce que tu chasses).
  - **Stats** (si tu te bats) : Vie 5 100, Attaque 155, Défense 65. [PROPOSÉ] (section 10.10)
  - **Assimiler (créature sacrée)** : la **battre une fois d'abord** (ça chasse la possession, section 4.5.1) [DÉCIDÉ], puis lui coudre **une pièce en chitine de ses propres soldats** et trouver **un indice que seuls les goblins connaissent** (The Pocket King sait où la reine cache sa salle : il faut avoir pris les goblins). [DÉCIDÉ dans le scénario]
- **Son perk** : les fourmis creusent pour toi : plus de tissu trouvé dans le sol (+1 tissu au hasard de ton niveau chaque matin à ta base : Thornhollow Cottage, ou ta grotte si tu ne l'as pas encore).
- **Sa pièce** : la Royal Carapace (section 13.9).

#### The Hollow Rider — Très rare (difficulté 65 la première fois) [DÉCIDÉ, démo]
- **Description** : un **squelette** dans une armure de chevalier rouillée, **capuchon noir** (#0E0C14), **cape en lambeaux** qui flotte même sans vent, **yeux cyan qui brillent** (#5AD8FF). Une **épée à deux mains** (*greatsword*). Il monte un **cheval spectral bleu**, transparent, qui brille (shader additif) et laisse une traînée de brume. C'est **le dernier chevalier des anciens rois, maudit**. [DÉCIDÉ dans le scénario]
- **Quand** : la nuit, très rarement (1 nuit sur 8), il **patrouille la lande** de la tour au pont. Greyfell Tower achetée te montre sur la carte quand il passe.
- **Comportement** : il charge à cheval, fait demi-tour, recharge. À 50 % de vie, il descend de cheval et se bat à pied.
- **Attaques** : charge à cheval (430 de dégâts), coup d'épée (320 de dégâts), cri glacé (ralentit de 30 % pendant 3 secondes).
- **Stats** : la première fois, difficulté 65 : Vie 7 000, Attaque 215, Défense 90 (section 10.10). **Chaque fois que tu le tues, il revient plus fort : +10 de difficulté** (on recalcule ses stats au rang très rare : environ +1 000 de Vie, +30 d'Attaque, +15 de Défense à chaque fois), jusqu'à la difficulté 100. [PROPOSÉ] Il est bien plus fort que tout le reste du Moor.
- **Butin** : **Wraith silk** (Mythique) : 1, à 100 % la première fois, puis 50 %. À partir de sa 3e réapparition (difficulté 85), **le Hollow Rider's Broken Blade** (pour la Hollow Rider's Blade), 25 %.
- **Il ne rejoint jamais personne** : on le tue pour sa Wraith silk. [DÉCIDÉ dans le scénario] Le Veneur le chasse aussi.

**Tissus du Moor** : Ant Chitin (Peu commun), Bog Brute Leather (Rare), Wraith silk (Mythique).
**Faction** : les fourmis.
**À acheter** : Greyfell Tower.

---

### 7.3 Glimmerhollow (difficulté 15 à 28)

**En une phrase** : une forêt de champignons géants et de cristaux **tout autour de la ville**, juste au sud du Pic. **On n'en sort pas** : une grosse pente, trop d'arbres ou de gros rochers tout autour. [DÉCIDÉ] Ses 3 trous de grotte mènent à l'Underground, et un seul chemin en sort, au coin sud-est, gardé. Ici, les champignons sont vivants, et ils n'aiment pas les visiteurs. [DÉCIDÉ, démo] le lieu ; [PROPOSÉ] les champignons vivants.

**Où on entre** [DÉCIDÉ] Patrick (14 déc.) : **rien de plus** que les 3 trous de grotte (vers The Underground), ta grotte et sa cabane (Sporewick), avec la maison de linge. **C'est une forêt pour farmer des matières sur les animaux.** Idée pour plus tard, pas décidée : ajouter **des petits personnages qui donnent des quêtes**.

**Les zones** : l'orée tout autour de la ville, où les premiers champignons dépassent les toits ; l'arche de cristal ; le **Crystal Heart**. **Les sentiers de la ville vers ta grotte et vers la barrière du garde sont sûrs** (sans créature hostile) [défaut]. **Les gangs** [PROPOSÉ] : les champignons géants autour du Crystal Heart (jusqu'à 28). Partout ailleurs, c'est 15 à 17.

**Le look** [DÉCIDÉ, démo]
- **Champignons géants** : **9 m de haut**, chapeau de **4,5 m** de large, tige pâle crème (#D8C8B8), chapeau mauve (#6A3A9A), **lamelles qui brillent** dessous (rose-violet #E07AFF).
- **Sol** : **herbe lumineuse violette** (#8A4AE0) qui brille doucement.
- **Cristaux** : octaèdres **violets** (#B07CFF) et **bleu glace** (#8FE4FF), de 1 à 6 m, qui sortent du sol en grappes.
- **Le Crystal Heart** : un **anneau de runes** au sol, un **autel**, un **cristal qui flotte** au-dessus, et un **rayon de lumière** qui monte jusqu'au ciel.
- **Pas d'îles flottantes ici** [DÉCIDÉ] : les petites îles flottantes de la démo sont retirées de Glimmerhollow. Le ciel au-dessus de la vallée est vide, sans île ni rocher flottant. On monte aux îles flottantes seulement par le point caché de The Ruins (section 7.9).
- **Brume** violette (#5A3A8A). **Le « trip »** : quand on reste longtemps dans la brume de spores, les couleurs de l'écran dérivent doucement (shader de décalage de teinte). [DÉCIDÉ, démo]
- **Ambiance sonore** : bourdonnement grave, tintement de cristal, gouttes, et un murmure de voix qui ne disent rien (les champignons qui pensent ensemble).

**Ce qu'il te faut** : de la résistance au poison des spores. [PROPOSÉ] Sans résistance, les nuages de spores te font perdre 2 à 4 de Vie par seconde (le poison de zone, section 10.5).

#### Sporeling — Commun (difficulté 15 à 24)
- **Description** : un **petit champignon** de 0,6 m qui marche sur des racines comme des pattes. Chapeau rond mauve avec des points blancs, une **bouche** pleine de petites dents sous le chapeau, pas d'yeux.
- **Comportement** : en groupe de 5 à 8. Ils sortent du sol quand tu passes.
- **Attaques** : morsure (25 de dégâts), en mourant il **éclate en nuage de spores** (poison : 5 dégâts par seconde pendant 4 secondes).
- **Butin** : **Spore Felt** (Rare) : 1 sur 2.

#### Crystal Prowler — Commun (difficulté 18 à 28)
- **Description** : une bête à quatre pattes de la taille d'un grand chat sauvage (1,4 m), le corps fait de **plaques de cristal** violet et bleu glace jointes par une peau sombre. On voit la lumière passer à travers. Pas de fourrure. Les yeux sont deux Crystal Shards blanc.
- **Comportement** : seul. Il se fond dans les grappes de cristal (on le voit mal quand il ne bouge pas), puis bondit.
- **Attaques** : griffes (45 de dégâts), éclat (41 de dégâts, à distance, il lance une écharde de cristal).
- **Butin** : Crystal Shards (pour les Rune knuckles et le Spore Staff), parfois **Glowcap felt**.

#### Great Cap — Plus rare (difficulté 23 à 30)
- **Description** : un **champignon géant vivant** de 9 m, comme ceux du décor, mais avec un **visage** creusé dans la tige (deux trous pour les yeux qui brillent rose, une fente pour la bouche) et des racines qui lui servent de pieds. **Lent mais énorme.**
- **Comportement** : immobile comme un décor tant que tu ne passes pas à moins de 10 m.
- **Attaques** : coup de chapeau (il se penche, 140 de dégâts, se voit 1 seconde avant), pluie de spores (poison dans un rayon de 8 m), racines qui sortent du sol sous toi (84 de dégâts).
- **Butin** : **Glowcap felt** (Rare) : 3. Great Cap Wood (pour le Spore Staff).

#### The Elder Ring — Chef de faction (difficulté 30)
- **Description** : **trois grands champignons** plus vieux que les autres, au Crystal Heart, leurs racines mêlées dans l'anneau de runes. Leurs chapeaux sont gris et craquelés. Ils parlent d'une seule voix lente. [PROPOSÉ] Les giant mushrooms pensent tous ensemble, par leurs racines. Lents, vieux et rancuniers. [PROPOSÉ dans le scénario]
- **Comment les prendre** :
  - **Battre** : les trois en même temps (Vie partagée : 2 800, Attaque 100, Défense 40 ; section 10.10).
  - **Racheter** [PROPOSÉ] : ils ne comprennent pas l'argent, mais le compost, oui : 100 sacs de compost du Low (1 $ le sac chez le marchand de tissus, c'est du linge pourri).
  - **Assimiler** : leur coudre une **nappe de feutre** assez grande pour couvrir l'anneau (20 Glowcap felt).

#### The Old Cap — Très rare et Sacré (difficulté 38)
- **Description** : **le plus vieux champignon du royaume**. 14 m. Son chapeau est large comme une maison, **gris argent** avec des taches de lichen, couvert de petits champignons qui poussent dessus. Sa tige est tordue comme un vieux tronc, avec un **visage de vieillard** sculpté par le temps (sourcils de mousse, longue bouche fermée). Ses lamelles brillent **blanc doux**.
- **Quand** : **il dort sous terre et sort seulement après la pluie** (le matin qui suit une journée de pluie, de 6 h à 10 h), au fond de Glimmerhollow. [DÉCIDÉ dans le scénario]
- **Attaques** (si tu te bats) : le sol tremble (235 de dégâts autour de lui), mur de spores (poison fort), il appelle 10 sporelings.
- **Stats** : Vie 4 300, Attaque 130, Défense 50. [PROPOSÉ] (section 10.10)
- **Pour le faire entrer** : lui coudre **une cape en Spore Felt** et la tremper dans **de l'eau de pluie prise au sommet du Pic** (il faut monter au palier 4 et remplir une gourde pendant une pluie). [DÉCIDÉ dans le scénario]
- **Si tu le tues** : **Elder Felt** (Épique) : 3. Il revient après la prochaine pluie, 15 jours plus tard au plus tôt. [PROPOSÉ]
- **Son perk** : résistance au poison +30 pour toi et tes membres.
- **Sa pièce** : le Chapeau des Mille Spores (section 13.9).

**Tissus de Glimmerhollow** : Glowcap felt (Rare), Spore Felt (Rare), Elder Felt (Épique).
**Faction** : les giant mushrooms en vie.
**Habitants** : **les gnomes de Hollowstep**, un petit village caché dans un cercle de champignons morts, loin des sentiers (section 8.2). Ce n'est pas une faction : on ne les prend pas, on les aide. [DÉCIDÉ] les gnomes ; [PROPOSÉ] leur place
**À acheter** : la Sporewick.

---

### 7.4 Dunmere, la ville (difficulté 1 à 20)

La ville est décrite en entier à la [section 5](#5-la-ville-de-dunmere). Ici, ses créatures. **Elle est entourée par Glimmerhollow** du côté de la terre (section 00.8). [DÉCIDÉ]

**Où on entre, à part ta base, les marchands et le black market** : **des bars, des magasins, quelques maisons, des églises et des trucs le fun** [DÉCIDÉ] Patrick (14 déc.). **Les 12 lieux de plus, leurs noms et le passage de chacun** [DÉCIDÉ] Patrick (14 déc.) ; [PROPOSÉ] ce qu'il y a dedans : qui s'ajoutent à The Drowned Lantern, Dagny's Rolling Forge, the Hoard House, l'atelier de Régent, ta base, la cabane de la ville et l'Undercroft (par mission). Le passage [DÉCIDÉ] : **direct** pour les 3 maisons et St. Rag's Chapel ; **noir 1 s** pour les 8 autres.

*Les bars* (noir 1 s, comme tous les bars [DÉCIDÉ])
1. **The Gutter Cup** (le Low) : un bar crasseux dans une cave, des tables faites de portes. **Des bagarres de bar** pour du cash (tu paries sur toi, 20 à 100 $), et des Sharters qui jasent (rumeurs du Low). Couleur forte : le vert d'une vieille lumière néon.
2. **The Velvet Gallows** (la High Street, ouvert la nuit) : un bar chic de riches, rideaux de velours rouge, un vieux gibet doré au milieu pour la déco. **On te laisse entrer seulement si ton linge a assez de style.** Les meilleurs clients pour tes pièces chères, et des rumeurs sur le château.

*Les magasins* (noir 1 s, comme les boutiques)
3. **Lucan's Pawn** (le Low) : la boutique de Lucan Pell, le prêteur sur gages. Devant : des objets usés, des armes de base, des pièces de linge d'occasion à racheter. L'arrière-boutique de la section 5.5 est derrière, la nuit.
4. **The Lantern & Wick** (Market Square) : le magasin général. Lanternes, chandelles, nourriture qui redonne de la Vie, cordes, sacs. Petit, plein jusqu'au plafond.
5. **Corvin's Dye Works** (Market Square) : la teinturerie. Des cuves de couleur qui fument, du linge qui sèche au plafond. **Tu y achètes des teintures pour changer la couleur de tes pièces**, et des patrons de broderie simples.

*Les maisons* (direct)

[PROPOSÉ] Le style de pierre des trois maisons : celui de l'image du village de montagne, `sdf-kingdom/ref_mountain_village_2026-12-14.png` (section 16.14). Murs de pierre, toits d'ardoise bleu-gris pointus, fenêtres orange chaud. La maison de la veuve garde ses planches par-dessus, parce qu'elle est dans le Low.

6. **Widow Fenwick's House** (le Low) : une petite maison de planches. La veuve te donne **une quête** : son fils a disparu dans les égouts.
7. **The Cobbler's House** (Market Square) : la maison-atelier d'un vieux cordonnier. **Une quête** qui t'apprend à réparer des semelles et des bottes, et il te vend du cuir de semelle.
8. **Ashgrove Villa** (la High Street) : une villa de riches, **une quête la nuit** : y entrer en douce pendant que les maîtres dorment, éviter le majordome, voler un manteau rare. Direct, mais des gardes dedans.

*Les églises*
9. **St. Rag's Chapel** (le Low, direct) : une petite chapelle de planches, des bancs cassés, des chandelles. Le vieux prêtre **te confesse : tu paies et tes étoiles de recherche baissent d'une**. Il se méfie du culte SDF au début, puis peut devenir un allié.
10. **The Grey Cathedral** (la High Street, noir 1 s, long lieu ; son look : la cathédrale des images de référence de la ville, section 5 [DÉCIDÉ]) : la grande église du roi, pierre grise, vitraux, orgue. Les sermons y attaquent le culte SDF de plus en plus fort au fil de l'histoire. Une crypte en dessous avec un coffre caché.

*Les trucs le fun* (noir 1 s, on y reste longtemps)
11. **The Rat Pit** (le Low, sous The Gutter Cup) : **des courses de rats** sur une piste de bois ; tu paries sur un rat, ou tu fais courir le tien si tu en attrapes un dans les égouts.
12. **The Puppet Theatre** (Market Square) : un petit théâtre de marionnettes. **Les spectacles changent avec l'histoire** : au début, des farces sur le roi ; plus tard, des marionnettes qui se moquent du culte SDF, ou qui le fêtent, selon ta réputation. Un spectacle coûte 5 $ et donne une rumeur.

#### Stray Dog — Commun (difficulté 1 à 4)
- **Description** : un chien maigre, 0,6 m, poil court gris-brun sale, côtes visibles, oreilles déchirées. Ce n'est pas un monstre : juste un chien de rue qui a faim.
- **Comportement** : en groupe de 2 ou 3 dans le Low, surtout la nuit. Il fuit si tu le frappes une fois.
- **Attaques** : morsure (6 de dégâts).
- **Butin** : rien. (Tu peux lui donner à manger : il te suit pendant 1 jour et aboie quand un Sharter s'approche de ton stock. [PROPOSÉ])

#### Sharter — Commun (difficulté 3 à 15)
- **Description** : un humain du Low, maigre et rapide. **Manteau long gris-brun** rapiécé, **capuche** et **foulard** sur le bas du visage, bottes de cuir usé. Leur marque : **une pièce trouée** pendue à un lacet autour du cou. Couteau à la ceinture. Hommes et femmes.
- **Comportement** : vole les passants, ton stock et tes vendeurs. En combat, il frappe et se sauve dans les ruelles. En groupe de 2 à 4 la nuit.
- **Attaques** : coup de couteau (18 de dégâts), poussée (te fait tomber 1 seconde), vol (te prend 5 % de ton argent porté).
- **Butin** : 5 à 30 $, une **pièce trouée** (10 %), de la ferraille, parfois un tissu volé.

#### Royal Guard — Commun (difficulté 8 à 20)
- **Description** : un humain en **armure de plaques grises** (#6E6E72) faite de métal du vieux monde, **casque à visière fermée** avec une fente qui brille bleu pâle, une cape courte grise aux armes du roi (une couronne au-dessus d'un manteau). Arme : **Shock Lance** (une hampe avec une pointe à deux dents d'où sautent des étincelles bleues). [DÉCIDÉ] armures à visière, lances électriques, drones.
- **Comportement** : patrouille par deux le jour sur la place et la High Street, par quatre la nuit. Poursuit selon les étoiles (section 3.6).
- **Attaques** : coup de lance (29 de dégâts), **choc électrique** (24 de dégâts + paralyse 1 seconde).
- **Butin** : rien de spécial (tuer un garde = 5 étoiles). Une **Drone Battery** si tu détruis un drone (pour la Shock Lance).

#### Guard Drone — Commun (difficulté selon les étoiles)
- **Description** : un petit drone gris à quatre hélices, un projecteur blanc dessous, une lumière rouge qui clignote quand il t'a vu. Bruit de bourdonnement aigu.
- **Comportement** : te suit et te montre aux gardes. Il ne frappe pas. Deux coups le détruisent.
- **Butin** : **Drone Battery**.

#### Guard Knight — Plus rare (difficulté 15 à 25)
- **Description** : 2 m, **armure lourde** complète, plaques épaisses peintes en gris avec des bords noirs, épaulières énormes, heaume à visière en forme de bec. Une grande épée et un bouclier haut comme lui.
- **Comportement** : arrive à 4 étoiles. Lent, mais il bloque les coups de face : il faut le contourner ou casser sa garde avec un coup chargé.
- **Attaques** : coup d'épée (81 de dégâts), coup de bouclier (54 de dégâts + te repousse), charge.
- **Butin** : rien. Au château, ils sont la deuxième vague.

#### Captain Bristol Berry — Très rare (difficulté 30 en ville) [DÉCIDÉ] le nom
- **Description** : une femme d'environ 45 ans, grande et carrée, cheveux gris coupés court, une **cicatrice** du sourcil à la joue gauche. Armure de la Garde, mais **plus usée** et réparée à la main, avec un **manteau de capitaine** gris foncé. Elle tient son casque sous le bras quand elle parle. Sa Shock Lance a une pointe plus longue. **Dure, mais pas méchante.** Elle te tombe dessus aux grands moments.
- **Quand** : à **5 étoiles**. [DÉCIDÉ dans le scénario]
- **Attaques** : coup de lance (145 de dégâts), choc (paralyse 1,5 seconde), elle appelle 2 chevaliers.
- **Stats en ville** : Vie 3 500, Attaque 105, Défense 40 [PROPOSÉ] (section 10.10). Au château, elle est plus forte (section 8.3).
- **Trust avec elle** [PROPOSÉ] : Berry a une barre de trust spéciale. Elle monte quand tu ne tues jamais de civils (+1 % par jour sans meurtre), quand tu rends un objet volé à un passant (+5 %), et quand tu la laisses partir pendant le raid. Si son trust est **assez haut (70 %)**, pendant le raid elle repart, et au château **elle ne se bat pas : elle t'ouvre la porte**.
- **Butin** : si tu la bats en ville, elle se retire, blessée (on ne la tue pas avant le château). Tu gagnes 500 XP et tes étoiles tombent à 0.

#### Jory Slate, the Cellar Rat — Chef de faction des Sharters (difficulté 16)
- **Description** : un petit homme sec d'environ 50 ans, **dents de devant en métal**, **lunettes rondes** aux verres fendus, un **long manteau de velours vert bouteille** élimé (volé à un riche il y a longtemps), des bagues à tous les doigts, et autour du cou des **dizaines de pièces trouées** enfilées sur une ficelle. Il sourit tout le temps. Il vit dans les égouts, assis sur un fauteuil de cuir crevé. [PROPOSÉ]
- **Comment le prendre** : battre (dans les égouts, avec 6 Sharters), racheter (2 500 $ [PROPOSÉ], section 10.10), ou assimiler (lui vendre des pièces Épiques et plus : il les veut toutes).
- **Attaques** : couteaux lancés (3 à la suite, 44 de dégâts), il disparaît dans la fumée et réapparaît derrière toi.
- **Stats** : Vie 1 700, Attaque 55, Défense 25. [PROPOSÉ] (section 10.10)

**Tissus de la ville** : achetés ou trouvés (section 5.7 et 9.2).
**Factions** : la Garde du roi (ne se prend pas : on bat le roi) et les Sharters.
**À acheter** : section 5.8.

---

### 7.5 The Mire, le marais (difficulté 40 à 56) [DÉCIDÉ] le biome

**En une phrase** : à l'est du Pic, au milieu de l'île, après la lande sur la route. De l'eau noire jusqu'aux genoux, des arbres pourris, une brume verte. **Toi, tu avances lentement dans la vase. Les bêtes, elles, nagent vite.** [DÉCIDÉ] dans le scénario

**Où on entre** [DÉCIDÉ] Patrick (14 déc.) : **nulle part de plus. Le marais s'explore seulement dehors.** Restent seulement les deux lieux que chaque biome a déjà : sa cabane (Stillwater Shack) et la maison de linge de Grisk (Grisk's Drying Shack).

**Les zones** : la berge, au bout de la route de la lande ; les îlots des Sharters ; l'étang de The Toad Mother, un grand cercle d'eau noire entouré de saules morts ; **la mare de vase de Big Stew** [DÉCIDÉ] le boss, [PROPOSÉ] la place : au fond du marais, loin de la route. **Les gangs** [PROPOSÉ] : The Drowned autour de l'étang (jusqu'à 56) et les sangsues des îlots (50). Partout ailleurs, c'est 40 à 42.

**Ironroot Hold, juste au nord** [DÉCIDÉ] Patrick (14 déc.) : la forteresse des nains est dans les collines de roche noire au nord du marais, **avant la neige**, pour qu'on y arrive sans passer par les Pics Blancs. **Cachée** [PROPOSÉ] : au fond d'un ravin étroit, dans la brume du marais ; on voit d'abord les yeux de pierre qui brûlent.
- **Ironroot Hold** (démo) : une **porte dans la falaise** au fond du ravin, un **visage de roi en pierre** sculpté au-dessus avec **des yeux qui brûlent**, **deux rois nains de pierre de 6 m** avec leurs marteaux, des braseros. Dedans : la **forge** (foyer, enclume, bac de trempe), un **canal de lave**, des **rails de mine** avec un wagon de cristal, une porte au joint qui brille. [DÉCIDÉ, démo]

**Le look**
- **Eau** : noire et opaque (#0E1410) avec un reflet vert, des lentilles d'eau vert acide (#6A8A2A) en plaques, des bulles qui remontent. L'eau monte aux genoux, parfois à la taille.
- **Arbres** : saules et cyprès **pourris**, gris-vert (#3E4A38), troncs gonflés, branches qui pendent jusqu'à l'eau, couverts de **mousse pendante** gris pâle (#8A9078).
- **Brume verte** (#4A6A3A) épaisse, à hauteur d'homme. On voit à 40 m le jour, à 20 m la nuit.
- **Lumière** : le jour, gris-vert sans soleil. La nuit, des **feux follets** vert pâle (#B8FF9A) flottent au-dessus de l'eau. Les îlots des Sharters ont des lanternes orange.
- **Détails** : des barques coulées, des pontons de planches à moitié dans l'eau, des os, des cabanes de pêcheur abandonnées, des **caisses volées** cachées sous des bâches sur les îlots.
- **Ambiance sonore** : coassements graves, bourdonnement de moustiques qui monte et descend, gargouillis, le chant de The Toad Mother les nuits de pleine lune (une note très basse qui fait trembler l'image).

**Ce qu'il te faut** : de la **résistance au poison** et des **bottes qui ne collent pas dans la vase** (Toad Boots ou mieux). [DÉCIDÉ dans le scénario] Sans ces bottes, ta Vitesse est **-40 %** dans la vase. Sans résistance, l'eau et les moustiques t'empoisonnent. [PROPOSÉ]

#### Giant Leech — Commune (difficulté 40 à 54)
- **Description** : un ver plat et gras de **1,8 m de long**, brun-noir luisant (#2A1E18) avec des rayures orange sale sur le dos, une **ventouse ronde** pleine de petites dents à un bout. Elle nage en ondulant juste sous la surface : on voit seulement une vague.
- **Comportement** : seule ou à deux, dans l'eau profonde. Elle se colle à toi.
- **Attaques** : ventouse (63 de dégâts), puis elle **reste collée** et te **draine** (8 dégâts par seconde, et elle se soigne d'autant) jusqu'à ce que tu la frappes ou que tu roules.
- **Butin** : **Leech Leather** (Rare) : 1. **Dent de sangsue** (pour la Reed Sickle). Une **perle** : 1 chance sur 50 (pour la pièce de The Toad Mother, voir plus bas).

#### Ox-Toad — Commun (difficulté 42 à 56)
- **Description** : un crapaud de la taille d'un **bœuf** (1,5 m de haut, 2,5 m de long). Peau grumeleuse **brun-vert** (#4A5A2A) couverte de verrues jaunes, ventre crème tacheté, **gorge qui se gonfle** comme un ballon quand il coasse. Yeux dorés à pupille horizontale.
- **Comportement** : en groupe de 2 ou 3, assis dans l'eau. Lent sur terre, rapide dans l'eau.
- **Attaques** : **langue** (99 de dégâts, portée 6 m, te tire vers lui), saut écrasant (125 de dégâts), coassement (te fait reculer).
- **Butin** : **Toad Skin** (Rare) : 1 à 2. **Ox-Toad Bone** (pour le Harpon) : 1 sur 3.

#### Mosquito Swarm — Commune (difficulté 40 à 56)
- **Description** : un **nuage noir** de 3 m de large, fait de centaines de moustiques gros comme le pouce, avec des reflets rouges (le sang qu'ils ont bu). Il change de forme tout le temps.
- **Comportement** : il te suit. Une arme qui frappe en zone ou le feu le disperse. Les coups simples font peu (la nuée a 50 % de résistance aux coups simples).
- **Attaques** : piqûres (24 de dégâts par seconde tant que tu es dedans) + poison.
- **Butin** : rien. La nuée est un obstacle. **Quand The Toad Mother est dans le culte, les nuées disparaissent du marais.** [DÉCIDÉ dans le scénario]

#### Eel — Commune (difficulté 46 à 56) [PROPOSÉ] déplacée de la mer
- **Description** : une Eel de **3 m**, peau **gris-vert luisante** (#3A4A40) et glissante, ventre jaune pâle, petite tête aux **mâchoires pleines de dents fines**. Elle donne de petites **décharges électriques** (des étincelles bleues sur sa peau).
- **Comportement** : dans les chenaux profonds du marais, elle sort d'un trou dans la vase quand tu passes.
- **Attaques** : morsure (86 de dégâts), décharge (68 de dégâts + paralyse 0,5 seconde).
- **Butin** : **Eel Skin** (Rare) : 1.

#### The Drowned — Plus rares (difficulté 49 à 59)
- **Description** : des **cadavres que le marais garde debout**. [DÉCIDÉ dans le scénario] Des humains gonflés, peau gris-bleu (#6A7A80), yeux blancs sans pupille, des algues et des lentilles d'eau sur les épaules, les vêtements pourris d'il y a longtemps (des pêcheurs, des voyageurs, un Royal Guard). De l'eau coule de leur bouche.
- **Comportement** : ils sortent de l'eau **sans bruit** quand tu passes, en groupe de 3 à 5, surtout la nuit et par brouillard. Ils marchent lentement mais ne s'arrêtent jamais.
- **Attaques** : agrippe (135 de dégâts, te retient 1 seconde), noyade (si deux Drowned t'agrippent en même temps, ils te tirent sous l'eau : 20 dégâts par seconde).
- **Butin** : de vieilles pièces (10 à 60 $), parfois un **vieux vêtement** à rapporter (revente au marché), Reed Cloth.

#### Le butin des Sharters (les îlots)
Le marais n'a **pas de faction**. Les Sharters y cachent leur butin sur des îlots, et **tu peux le leur voler**. [DÉCIDÉ]
- **8 îlots** dans le milieu et le fond. Chacun a une cache (une caisse sous une bâche) gardée par 2 à 4 Sharters (difficulté 45 à 54).
- Une cache contient : 200 à 800 $, 3 à 6 tissus volés (de la ville, de Rare à Épique), parfois un objet de l'Undercroft.
- Les caches se remplissent à nouveau **chaque semaine**. Voler une cache fait **monter ta réputation avec les Sharters vers le bas** : s'ils sont hostiles, ils volent plus ton stock en ville. Si tu as **pris les Sharters**, leurs caches sont à toi : tu les ramasses sans te battre. [PROPOSÉ]

#### Big Stew — Gros boss du marais (difficulté 64 [PROPOSÉ]) [DÉCIDÉ] Patrick (14 déc.)

- **L'idée** [DÉCIDÉ] Patrick (14 déc.) : **un gros tas de bouette brune dégueulasse** que tu dois battre. Le combat est **dehors** (le marais s'explore seulement dehors). **C'est un gros boss** [DÉCIDÉ] Patrick (14 déc.), **en plus** du Scroll Master du marais (The Drowned Mapmaker), **qui reste** : il y a un Scroll Master dans chaque biome, parce que c'est lui qui donne la carte [DÉCIDÉ] Patrick (14 déc.). Big Stew ne donne pas la carte.
- **Le look** [PROPOSÉ] : une montagne de boue brune de 5 m qui fait des bulles, avec des os, des bottes, des branches et des poissons morts qui flottent dedans. Deux petits yeux jaunes qui remontent à la surface. Il sent tellement mauvais que des mouches tournent autour en nuage.
- **Où** [PROPOSÉ] : une grande mare de vase au fond du marais, loin de la route. Elle bouge quand tu approches.
- **Le combat** [PROPOSÉ] : il crache des **boulettes de bouette** qui te ralentissent, il **se sépare en 3 petits tas** quand il perd la moitié de sa Vie (il faut les battre avant qu'ils se recollent), et il **se cache sous la vase** pour ressortir sous tes pieds. Résistance au poison conseillée.
- **Stats** [PROPOSÉ] (section 10.10) : difficulté 64, Vie 8 300, Attaque 225, Défense 90. Rang « boss en plus » : **le plus fort du marais**, au-dessus de The Toad Mother.
- **Le butin** [PROPOSÉ] : de l'argent, des matériaux du marais, et une **Stew Pearl**, une perle brune qui pue (rare, à vendre ou pour la couture).

#### The Toad Mother — Très rare et Sacrée (difficulté 64)
- **Description** : **un crapaud grand comme une maison**. [DÉCIDÉ dans le scénario] 7 m de haut assise. Peau **vert-bronze** (#5A6A30) couverte de **mousse, de nénuphars et de petits crapauds** qui vivent sur son dos. Sa gorge est énorme et translucide : quand elle chante, elle brille de l'intérieur, **vert pâle**. Ses yeux sont **dorés comme deux lunes**. Elle est très vieille et très calme.
- **Quand** : **les nuits de pleine lune** (1 nuit sur 8), de 22 h à 4 h, au fond du marais, sur son étang. On l'entend **chanter** de partout dans le marais. [DÉCIDÉ dans le scénario]
- **Comportement** : elle ne t'attaque pas tant que tu ne l'attaques pas. Si tu l'attaques, l'étang se remplit de crapauds-bœufs.
- **Attaques** : langue géante (385 de dégâts, te tire), elle **plonge et ressort sous toi** (475 de dégâts), chant (tout l'écran tremble, ralentit de 40 % pendant 4 secondes), elle appelle 3 crapauds-bœufs.
- **Stats** : Vie 6 900, Attaque 215, Défense 85. [PROPOSÉ] (section 10.10)
- **Si tu la tues** : **Toad Mother Hide** (Épique) : 2. Elle revient à la pleine lune suivante. [PROPOSÉ]
- **Pour la faire entrer** : lui coudre **des bottes en Toad Skin**, cousues avec **une perle trouvée dans le ventre d'une Giant Leech**. [DÉCIDÉ dans le scénario] Il faut 4 peaux de crapaud et la perle (1 chance sur 50 par sangsue). Tu lui donnes les bottes une nuit de pleine lune. Elle les enfile sur ses pattes de devant, coasse une seule fois, et le marais devient silencieux.
- **Son perk** : **les crapauds mangent les moustiques** : plus de nuées dans le marais, pour toi et tes membres. [DÉCIDÉ dans le scénario]
- **Sa pièce** : les Toad Mother's Boots (section 13.9).

**Tissus du marais** : Toad Skin (Rare), Leech Leather (Rare), Eel Skin (Rare), Reed Cloth (Rare : les joncs tressés que tu coupes toi-même, 3 par touffe, avec n'importe quelle lame), Toad Mother Hide (Épique).
**À acheter** : Stillwater Shack. Son gardien est **le chef des Drowned** (*the Drowned Reeve*) : un noyé de 2,5 m avec une chaîne d'ancre autour du cou, au milieu de l'étang des pilotis (difficulté 56, Vie 3 000, Attaque 150, Défense 75 ; section 10.10).

---

### 7.6 The Whitepeaks, les Pics Blancs, la neige (difficulté 70 à 80)

**En une phrase** : tout le nord de l'île. Tu y arrives par le col, après le Blood Quarter. **Ton héros a fui l'hiver, et il doit y retourner** pour avoir de meilleurs tissus. **Le froid fait mal** : sans résistance au froid, ta vie baisse toute seule. Au fond, des chemins en hauteur vont de montagne en montagne, puis des îles flottantes mènent au Pic (**Summit Road**, section 7.10). [DÉCIDÉ]

**Dur partout, dès l'entrée** [DÉCIDÉ] Patrick (14 déc.) : **pas de bord facile**. Les Pics Blancs sont durs **tout de suite**, pour qu'il faille **le skill** pour y arriver, et qu'un joueur ne puisse pas s'installer au début de la neige trop tôt. Dès le premier pas : le froid, les créatures à 70 et plus, et des gangs jusqu'à 80.

**Où on entre** [DÉCIDÉ] Patrick (14 déc.) : en plus des 4 grottes, de la cabane (Frosthold Lodge), de la maison de linge et de the Frostmage Spire : **un chalet** et **un poste de garde**. Noms [DÉCIDÉ] Patrick (14 déc.) ; [PROPOSÉ] le look :
- **Snowdrift Chalet** [DÉCIDÉ] : un chalet de bois sombre à moitié enterré dans la neige, près du lac gelé, de la fumée qui sort de la cheminée, des skis cassés contre le mur. **Dedans** : un grand feu, des peaux, des bottes qui sèchent. **Ce qu'on y trouve : un marchand** [DÉCIDÉ] Patrick (14 déc.). **Hulda Frostbraid** [DÉCIDÉ] Patrick (14 déc.) ; [PROPOSÉ] le reste : une vieille trappeuse naine, elle vend de la soupe chaude, des **gants et bonnets de fourrure** (résistance au froid), du bois sec, et elle achète la laine et les peaux des Pics Blancs.
- **Coldwatch Post** [DÉCIDÉ] : un poste de garde en pierre au départ des monts vers le Pic, une barrière de bois, une cloche gelée, des torches. **Dedans** : des lits de camp, un râtelier d'armes, une table avec des cartes. **Ce qu'on y trouve : des gardes à battre et du loot** [DÉCIDÉ] Patrick (14 déc.). [PROPOSÉ] 4 gardes Khemdeck emmitouflés (niveau 74 à 76) et leur coffre : de l'argent, du métal Khemdeck et une clé du col.

**Les zones** : la forêt de sapins blancs et le lac gelé ; la **tour de glace des mages nains** ; le départ des monts vers le Pic ; **4 grottes**, des abris contre le froid, des repaires de monstres avec du butin, ou les deux [DÉCIDÉ] Patrick (14 déc.) (section 6.6, 54 à 57). Le col du Blood Quarter est à l'ouest. [PROPOSÉ] **Ironroot Hold n'est plus dans la neige** : il est juste au nord du marais (section 7.5). [DÉCIDÉ] Patrick (14 déc.)

**Le look**
- **Neige** blanc bleuté (#D8E4F0), ombres bleu acier (#6A80A0). **Glace** turquoise transparente (#8FD8E8). Rochers gris-noir (#3A3E48) qui sortent de la neige.
- **Arbres** : sapins noirs (#1E2A28) chargés de neige, certains tombés.
- **Ciel** : blanc-gris le jour, tempêtes fréquentes. La nuit, **aurores** vert-violet (#7AF0B0 / #B07CFF) qui ondulent.
- **La tour des mages** : une tour de glace pure, tordue comme une stalactite à l'envers, 40 m, avec des runes bleues (#5AD8FF) qui brillent dedans.
- **Ambiance sonore** : vent qui siffle, neige qui crisse sous les pas, glace qui craque, un grelotteux qui claque des dents au loin, coups de bâton de glace dans la tour des mages.

**Le froid** [DÉCIDÉ] / [PROPOSÉ] les chiffres : chaque zone a un **froid** de 40 dès l'entrée à 50 vers la tour des mages, et 80 la nuit pendant une tempête. [PROPOSÉ] (Avant : 10 au bord. Patrick veut la neige dure partout.) Chaque seconde où ta **résistance au froid** est plus basse que le froid du coin, tu perds `(froid − résistance) × 0,25` de Vie (un nombre fixe : au froid de 40 sans résistance, **10 de Vie par seconde** ; à 80, pendant une tempête, **20**). [PROPOSÉ] Sur The Peak, c'est `× 0,35` (au froid de 40 sans résistance, 14 par seconde). Un feu de camp, Whitepeak Lodge, **une grotte-abri** (section 6.6) ou le Frost Set arrêtent la perte.

**Ce qu'il te faut** : de la **résistance au froid**. [DÉCIDÉ dans le scénario]

**Les créatures : originales et un peu random** [DÉCIDÉ] Patrick (14 déc.) : des créatures de neige, **pas de yétis**, rien de classique. Des trucs bizarres qu'on n'a jamais vus. Les nains (les mages et Haldis) restent. [PROPOSÉ] les créatures ci-dessous.

#### The Mitts — Communes (difficulté 70 à 80) [PROPOSÉ]
- **Description** : des bêtes en forme de **mitaines géantes** (1,2 m), en **laine blanc-bleu** (#E0ECF8) pleine de givre, qui marchent sur leurs **cinq doigts** comme une araignée. Pas d'yeux. Une **bouche** au milieu de la paume, avec des dents de glace.
- **Comportement** : en bande de 4 à 6, **enterrées sous la neige**. Quand tu passes, elles sautent toutes en même temps. Elles se tiennent « par la main » pour te bloquer le chemin.
- **Attaques** : **elles t'agrippent** (125 de dégâts + te retient 1 seconde, ralentit de 15 %), claque (150 de dégâts), et à deux, elles **t'applaudissent** (tu es écrasé entre elles : 250 de dégâts).
- **Butin** : **Frost Fur** (Rare) : 1.

#### Glacier Tortoise — Commune, mais seule (difficulté 72 à 80) [PROPOSÉ]
- **Description** : une tortue de **4 m** dont la carapace est **un morceau de glacier** turquoise (#8FD8E8), avec **des sapins**, des rochers et un **petit lac gelé** dessus. Quand elle dort, on la prend pour une colline. Une tête grise et ridée, très lente.
- **Comportement** : immobile comme une colline jusqu'à ce que tu marches dessus. Lente, mais **très solide**. Les armes contondantes lui font plus mal (le **Ironroot Hammer** fait de gros dégâts à sa carapace).
- **Attaques** : coup de tête (215 de dégâts), elle **tape le sol** (pics de glace en ligne, 175 de dégâts), elle **rentre dans sa carapace** (Défense ×2 pendant 3 secondes), et les **sapins de son dos tombent** autour d'elle quand elle se secoue (190 de dégâts).
- **Butin** : **Frozen Heart** (pour la Frost Mace) : 1 sur 4. **Glace éternelle** (pour le Ice Pick) : 1 à 2.

#### The Shiverling — Commun (difficulté 72 à 80) [PROPOSÉ]
- **Description** : un grand oiseau **sans plumes** de 2 m, sur deux pattes très longues et maigres, la peau **gris-bleu couverte de chair de poule**. Il **grelotte tout le temps**, si fort qu'on l'entend claquer des dents de loin. Il a l'air triste.
- **Comportement** : seul ou à deux. Il ne t'attaque pas tout de suite : il te regarde en grelottant. Si tu t'approches trop, il crie.
- **Attaques** : coup de bec (140 de dégâts), **cri** (les glaçons des rochers autour tombent : 3 × 75 de dégâts), il **grelotte si fort** que la neige autour glisse (une petite avalanche, 175 de dégâts, te pousse).
- **Butin** : **œil de grelotteux** : 1 (revente 150 $ à l'Undercroft). Parfois de la **Frost Fur** qu'il a volée pour se réchauffer.

#### Snowmaw — Commune (difficulté 74 à 80) [PROPOSÉ]
- **Description** : une bête **plate** de 3 m de large, cachée sous la neige comme un tapis. On voit seulement **un cercle de petites bosses** : ce sont ses dents.
- **Comportement** : c'est un **piège vivant**. Quand tu marches au milieu, elle se ferme d'un coup. Les petits creux ronds dans la neige trahissent sa place.
- **Attaques** : **elle se ferme** (190 de dégâts, te tient 2 secondes ; frappe pour sortir).
- **Butin** : **glace éternelle** : 1.

#### Dwarf Mage Apprentice — Plus rare (difficulté 74 à 80)
- **Description** : un nain de **1,3 m**, trapu, **barbe tressée** couverte de givre, **robe de laine bleu nuit** (#1E2A4A) avec des runes argentées brodées, des bracelets de glace aux poignets. Un **bâton** au bout duquel flotte un éclat de glace.
- **Comportement** : en groupe de 2 ou 3, garde ses distances, souvent avec une Glacier Tortoise qu'ils ont dressée.
- **Attaques** : lance de glace (250 de dégâts, à distance), **mur de glace** (bloque le chemin 5 secondes), il gèle le sol sous toi (tu glisses, sauf avec les Frost Crampon Boots).
- **Butin** : glace éternelle, 20 à 60 $, parfois une **Rune Page** (pour les patrons de givre).

#### Frostmage Haldis — Chef de faction (difficulté 80)
- **Description** : une naine âgée, **cheveux et barbe blancs** tressés jusqu'au sol, **couronne de glace** qui ne fond jamais, longue robe de laine blanche brodée d'argent. Ses yeux sont devenus **bleu glace** à force de magie. Elle **méprise Thane Gorrim**, son ancien chef, et ses forges qui « salissent la montagne ». [DÉCIDÉ] le mépris ; [PROPOSÉ] le personnage
- **Comment la prendre** :
  - **Battre** : au sommet de sa tour (Vie 6 800, Attaque 250, Défense 110 ; section 10.10). Elle fait tomber des stalactites et se cache derrière des murs de glace.
  - **Racheter** [PROPOSÉ] : 95 000 $ (section 10.10) et la promesse que les forges d'Ironroot ne monteront jamais plus haut que le lac.
  - **Assimiler** : lui coudre une **robe de Frost Fur brodée d'Wyrm Scale**. Elle refuse tant que Thane Gorrim n'est pas dans ton culte, puis accepte « pour surveiller ce vieux fou ».
- **L'histoire** [DÉCIDÉ] : **les mages nains attaquent Ironroot, et Thane Gorrim te demande de l'aide** (section 15).

#### The Frost Wyrm — Très rare (difficulté 90)
- **Description** : **un long serpent de glace qui sort des tempêtes**. [DÉCIDÉ dans le scénario] **30 m de long**, aussi gros qu'un tonneau. Corps couvert d'**écailles blanc-bleu** translucides comme de la glace, avec des reflets nacrés. Une **crête de stalactites** le long du dos. Une tête plate et longue avec deux cornes vers l'arrière et des **yeux bleu blanc** qui laissent une traînée. Il nage dans la neige comme dans l'eau : on voit la neige se soulever en ligne avant qu'il sorte.
- **Quand** : **pendant les tempêtes** seulement, au fond des Pics Blancs, entre le lac gelé et le col.
- **Comportement** : il plonge sous la neige, ressort, plonge. On le frappe quand il sort.
- **Attaques** : morsure (530 de dégâts), souffle de givre (440 de dégâts en cône + gel 1 seconde), il fouette avec la queue (470 de dégâts, te projette), il **casse la glace du lac** (tu tombes dans l'eau glacée : froid +40 pendant 10 secondes).
- **Stats** : Vie 9 500, Attaque 295, Défense 120. [PROPOSÉ] (section 10.10)
- **Butin** : **Wyrm Scale** (Légendaire) : 2 à 3. Il revient à la tempête suivante, 5 jours plus tard au plus tôt. [PROPOSÉ]
- **Il ne rejoint pas le culte** [PROPOSÉ] : c'est une bête sans esprit, née de la tempête.

#### Les alliés d'Ironroot Hold [DÉCIDÉ, démo]
Thane Gorrim, Varn le forgeron et Dagny sont décrits à la [section 8.2](#82-les-alliés). Ironroot est **la seule forge d'armes Rares et plus** (section 12.1).

**Tissus de la neige** : Frost Fur (Rare), Wyrm Scale (Légendaire).
**Faction** : les mages nains.
**À acheter** : Whitepeak Lodge, dans la forêt de sapins. Son gardien : **une Glacier Tortoise ancienne** (difficulté 77, Vie 4 100, Attaque 205, Défense 105 (section 10.10), 6 m, avec toute une forêt de sapins sur le dos).

#### The Great Crater et The Hollow Moon — Créature mythique unique (difficulté 84) [DÉCIDÉ] l'idée, le nom, le look de l'arène, la meute de gobelins-poissons et le combat en 2 étapes ; le gros boss du fond de l'eau et son monde d'eau ; le nom du gros boss, The One Eye Marine
- **L'idée** [DÉCIDÉ] Patrick (14 déc.) : dans the Great Crater vit **une créature vraiment mythique, un peu bizarre**, et **c'est la seule de son espèce sur toute la carte**. Patrick l'appelle **le boss alien un peu bizarre** [DÉCIDÉ] Patrick (14 déc.).
- **Le cratère** [DÉCIDÉ] Patrick (14 déc.) : **un lieu fantastique où tu ne descends pas vraiment**. Dans le cratère, **un téléporteur t'envoie dans un autre lieu, fait juste pour ce boss** (son arène). Le téléporteur, c'est **un cercle de pierres** [DÉCIDÉ] Patrick (14 déc.) ; [PROPOSÉ] des pierres noires debout, couvertes de givre, avec une lumière nacrée au milieu qui s'allume quand tu entres dans le cercle. [PROPOSÉ] Un cratère rond de 600 m au nord du Pic, les bords en roche noire, **la neige ne tombe pas dedans** : elle flotte et remonte lentement. On le voit de loin parce qu'une **lumière nacrée** en sort la nuit.
- **L'arène** [DÉCIDÉ] Patrick (14 déc.), son image de référence `sdf-kingdom/ref_hollow_moon_arena_2026-12-14.png` : **un grand cratère rond en gradins** de roche sombre, avec des **escaliers de pierre** qui descendent d'un palier à l'autre ; des **arches et des obélisques en ruine** ; des **grappes de cristaux qui brillent**, turquoise et violets ; des **racines mortes et tordues** qui sortent de la roche ; au centre, **un bassin d'eau noire, immobile, qui reflète le ciel** ; au-dessus, **un ciel violet de nuit plein d'étoiles** (la voie lactée) et **des blocs de roche qui flottent**. La 2e image (`sdf-kingdom/ref_hollow_moon_creatures_2026-12-14.png`) montre la même arène sans cristaux, avec juste des petites lucioles. [PROPOSÉ] : on garde les cristaux de la 1re image pour éclairer l'arène, et les lucioles en plus. Look PS2 low-poly. Le vieux lac de glace est enlevé. Enfermé jusqu'à la fin ; si tu meurs, tu reviens dans le cratère [DÉCIDÉ].
- **Les créatures de l'arène** [DÉCIDÉ] Patrick (14 déc.), son image `sdf-kingdom/ref_hollow_moon_creatures_2026-12-14.png` : des **gobelins-poissons**. Peau verte mouillée qui dégoutte, **crêtes de nageoires à pointes** sur la tête et le dos, oreilles pointues, **grands yeux jaunes qui sortent**, dents pointues, pagnes en lambeaux. Ils se tiennent penchés, à quatre pattes ou presque. Dans l'image : un avec une **lance**, deux qui tirent **un filet de corde**, un perché sur une arche, et un qui **nage dans le bassin noir**. Ils vivent seulement dans cette arène. **Tu combats tout le groupe ensemble** [DÉCIDÉ] Patrick (14 déc.), pas un géant.
- **Le combat, en 2 étapes** [DÉCIDÉ] Patrick (14 déc.) :
  1. **La meute** : dans l'arène du cratère, **tu combats tout le groupe de gobelins-poissons ensemble**.
  2. **Le gros boss** : quand la meute est battue, **tu plonges dans le bassin noir, et l'eau t'amène à un gros boss**. **Là, c'est juste un monde d'eau, de l'eau partout** [DÉCIDÉ] Patrick (14 déc.) : **pas d'arène autour**, pas de cratère, pas de fond ni de bord qu'on voit (l'image montre le cratère derrière lui : on l'ignore).
- **Le gros boss, son look** [DÉCIDÉ] Patrick (14 déc.), son image `sdf-kingdom/ref_hollow_moon_boss_2026-12-14.png` : **un poisson géant à un seul œil**, un énorme **œil rouge injecté de sang** ; une **gueule immense grande ouverte, pleine de longs crocs jaunes**, qui bave ; une **peau vert-turquoise gluante** couverte de **bernacles** et de plaies ; une **crête de piques** sur le dos et une queue de poisson ; **des lances cassées, des harpons et des chaînes plantés dans son corps qui saigne** (les chasseurs qui ont essayé avant toi). Look PS2 low-poly. **Son nom : The One Eye Marine** [DÉCIDÉ] Patrick (14 déc.).
- **Le monde d'eau** [PROPOSÉ] : de l'eau noire-violette dans toutes les directions, des étoiles qui brillent au loin comme si le ciel était sous l'eau aussi, des bulles, quelques débris de lances et de chaînes qui flottent, des rayons de lumière pâle. Rien d'autre.
- **Bouger et se battre sous l'eau** [PROPOSÉ] : tu nages dans les 3 directions (sauter = monter, roulade = descendre vite), plus lentement que sur terre (Vitesse −30 %). **Pas d'air à gérer** dans ce combat (c'est la magie du bassin). Tes armes à distance tirent plus court. Tu frappes surtout **les lances et les chaînes plantées dans son corps** : quand tu tires dessus, elles s'enfoncent et font de gros dégâts (point faible), et **son œil** prend double dégâts.
  L'ancienne idée de la lune tombée sur pattes est enlevée.
- **Les attaques du gros boss** [PROPOSÉ] : il fonce sur toi la gueule ouverte (520 de dégâts) ; il t'aspire vers sa gueule pendant 3 s, il faut nager à contre-courant (morsure 725 de dégâts si tu y arrives) ; il fouette avec sa queue (435 de dégâts) ; il secoue ses chaînes qui balaient tout autour de lui (375 de dégâts) ; son œil lance un rayon rouge qui te suit (580 de dégâts). Sous un tiers de sa Vie, l'eau devient rouge de son sang et tu vois moins loin.
- **Les noms** : le combat au complet garde le nom **The Hollow Moon** [DÉCIDÉ]. L'espèce : **the Gillgobs** (nom [DÉCIDÉ] Patrick (14 déc.)) ; la meute : **the Moonpool Shoal** (nom [PROPOSÉ]). Ils sont les seuls de leur espèce sur toute la carte [DÉCIDÉ].
- **La meute, combien et qui** [PROPOSÉ] : **6 gobelins-poissons**, chacun avec son rôle, comme dans l'image :
  - **2 lanciers** (1,5 m) : ils foncent et piquent avec leur lance d'os, et la lancent de loin.
  - **2 pêcheurs au filet** : ils travaillent en paire et lancent **un filet de corde** qui t'immobilise 2 s si tu ne roules pas à temps.
  - **1 guetteur** perché sur les arches : il saute d'une arche à l'autre et crie pour appeler les autres sur toi ; il lance des cailloux.
  - **1 nageur** dans le bassin noir, le plus gros (2 m) : il reste sous l'eau, sort d'un coup pour mordre ceux qui s'approchent du bord, et crache un jet d'eau noire qui aveugle 3 s.
- **Quand** [PROPOSÉ] : ils sont en train de pêcher dans le bassin, et te tombent dessus dès que tu descends les premières marches. **Rien ne revient** quand tu as tout battu [DÉCIDÉ].
- **Comment se passe la meute** [PROPOSÉ] : les lanciers et le guetteur t'attaquent sur les gradins, les pêcheurs essaient de te prendre au filet. Quand il en reste la moitié, ils reculent vers le bassin et le nageur sort ; les autres plongent et ressortent ailleurs. Le dernier debout devient enragé (Vitesse +30 %). Si tu vises d'abord les pêcheurs, c'est beaucoup plus facile. Quand le dernier tombe, **le bassin se met à briller** : c'est là que tu plonges.
- **Le passage dans l'eau** [PROPOSÉ] : tu plonges, **noir 1 s**, et tu arrives dans l'arène du gros boss. Si tu meurs contre le gros boss, tu reviens au bord du bassin, la meute reste battue. Quand il meurt, il coule, et tu remontes à la surface du bassin, dans l'arène.
- **Stats de la meute** [PROPOSÉ] : Vie totale 8 900 (lanciers 1 300 chacun, pêcheurs 1 200 chacun, guetteur 900, nageur 3 000), Attaque 275, Défense 115. **Le gros boss** [PROPOSÉ] : Vie 10 700, Attaque 290, Défense 120 (rang « boss en plus », section 10.10).
- **Ce que tu gagnes** : **Moon Nacre** (Légendaire) : 3. C'est le seul endroit du jeu où on en trouve. Une pièce légendaire qui la demande est à écrire avec la section 13.
- **Pourquoi ça marche** : l'arène ne ressemble à aucun autre lieu du jeu, c'est le seul boss qui commence par une meute, et le plongeon dans le bassin noir est une vraie surprise.

---

### 7.7 The Blood Quarter (difficulté 60 à 72)

**En une phrase** : **le quartier de sang du royaume, au nord-ouest de l'île, loin de tout : c'est pour ça qu'il est dur. Sol rouge, arbres noirs, brume rouge.** [DÉCIDÉ] Il est **entouré de fortifications** : pour entrer, **tu dois passer des barrages**. Tu y arrives par la Random Forest, et le col le relie ensuite aux Pics Blancs. [DÉCIDÉ]

**Où on entre** [DÉCIDÉ] Patrick (14 déc.) : **un château**, **des petites cabanes de sang**, et d'autres petits lieux du même genre. [DÉCIDÉ] Patrick (14 déc.) le reste des noms ; [PROPOSÉ] le détail :
- **The Crimson Keep** [DÉCIDÉ] Patrick (14 déc.) le nom : un château de pierre noire et de métal Khemdeck au fond du quartier, derrière la forêt noire, des bannières rouges, des chaînes. **C'est un lieu de boss** [DÉCIDÉ] Patrick (14 déc.) : on y entre par le passage au noir d'une seconde. [PROPOSÉ] qui est le boss.
- **Les petites cabanes de sang** (on rentre direct) : **dedans, un peu de tout** [DÉCIDÉ] Patrick (14 déc.) : **du loot, des ennemis, des pièges et du décor**. **Combien : plein** [DÉCIDÉ] Patrick (14 déc.) ; [PROPOSÉ] **une douzaine**, éparpillées dans la forêt noire et le long des fortifications. Chacune garde le même genre de contenu, mélangé au hasard. Trois exemples [PROPOSÉ] : **The Butcher's Hut** (des carcasses qui pendent, un boucher Khemdeck qui t'attaque, un coffre de viande et de cuir), **The Sap Tapper's Hut** (des seaux de Red Sap, un piège à mâchoires sous la paille, de la Red Sap à ramasser) et **The Hunter's Smokehouse** (des peaux qui sèchent dans la fumée rouge, deux chasseurs, un coffre caché sous le plancher).
- **Un autre lieu du même genre** : **The Red Sap Press** [DÉCIDÉ] Patrick (14 déc.) le nom, un vieux pressoir en bois où la sève rouge coule dans des cuves (on rentre direct ; un marchand de Red Sap).

**Les zones** : les barrages des fortifications, côté Random Forest ; la **forêt noire** et le camp Khemdeck ; The Crimson Keep, les cabanes de sang et The Red Sap Press ; le **plus haut arbre noir** et la clairière de The Walking Tree. **Les gangs** [PROPOSÉ] : les barrages et le camp Khemdeck (jusqu'à 72). Partout ailleurs, c'est 60 à 62.

**Le look**
- **Sol** : terre **rouge sang** (#6A1418) et poussière rouge, flaques de **Red Sap** (#9A1A1A) qui luisent.
- **Arbres** : **noirs** (#0A0808), sans feuilles ou avec des feuilles rouge sombre (#4A0A10), écorce lisse et brillante comme de l'obsidienne, branches en griffes. De la Red Sap coule des entailles. Le plus haut fait **120 m** et touche les nuages.
- **Brume rouge** (#5A1A1E), lumière rouge orangé, **jamais de ciel bleu** : même à midi, le ciel est cuivre (#8A3A20).
- **Le camp Khemdeck** : des palissades de **tôle rouillée** et de troncs noirs, des **carcasses de vieux chars** soudées en tours, des **radios qui grésillent** sur des poteaux, des projecteurs, des pompes qui tirent la sève des arbres, une fumée noire.
- **Ambiance sonore** : croassements, un battement grave comme un cœur (les arbres), radios, moteurs à deux temps des haches-scies.

**Ce qu'il te faut** : **du vol de vie, ou beaucoup de vie.** [DÉCIDÉ dans le scénario] La **brume rouge** te fait perdre **2 de Vie par seconde** (un nombre fixe, pas de résistance possible) : il faut la reprendre en frappant ou en ayant assez de vie. [PROPOSÉ]

#### Blood Crow — Commun (difficulté 60 à 69)
- **Description** : un corbeau de la taille d'un aigle (envergure 2 m), plumes **noires à reflets rouges**, bec et serres **rouge sombre**, **yeux rouges** qui brillent. Des plumes manquent : on voit la peau rouge.
- **Comportement** : volée de 5 à 8 qui tourne au-dessus de toi, puis plonge un par un. Ils suivent les saigneurs.
- **Attaques** : coup de bec (96 de dégâts + saignement : 5 dégâts par seconde pendant 4 secondes), plongée (140 de dégâts).
- **Butin** : **Blood Silk** (Épique) : 1 sur 3 (le corbeau tisse son nid avec, et le butin vient du nid). Plumes (décor).

#### Bleeder — Commun (difficulté 62 à 72)
- **Description** : **une bête sans peau qui chasse en meute**. [DÉCIDÉ dans le scénario] Quatre pattes, la taille d'un grand loup (1,2 m), **muscles rouges à vif** (#8A1A1A) avec des **tendons blancs**, des os qui dépassent aux épaules, pas d'oreilles, pas d'yeux visibles : une tête allongée faite surtout de **dents** (#E8D8B8). Ils laissent des traces de sang.
- **Comportement** : meute de 4 à 7. Ils sentent le sang : ils courent vers toi si ta vie est sous 50 %.
- **Attaques** : morsure (120 de dégâts + saignement), ils **mangent tes soins** : tant qu'un Bleeder te touche, ton vol de vie est divisé par 2.
- **Butin** : **Bleeder Teeth** (pour la Khemdeck Sawaxe), **Red Sap**.

#### Khemdeck Warrior — Plus rare (difficulté 64 à 72)
- **Description** : un humain ordinaire en **armure de plaques soudées avec des bouts de vieux chars** : un plastron fait d'une portière, des épaulières de capot, des **rivets** partout, peinture kaki qui s'écaille avec des marques de griffes rouges peintes à la main. Un **casque** de moto avec une grille de fer soudée devant. Une **radio** qui grésille à la ceinture, un réservoir de Red Sap dans le dos relié par un tuyau. Hommes et femmes. [DÉCIDÉ] semi-tech et vieux médiéval
- **Armes** : **hache-scie à chaîne** (un manche de hache avec une chaîne de tronçonneuse) ou **arbalète à moteur** (une arbalète avec un petit moteur qui la recharge tout seul). [DÉCIDÉ]
- **Comportement** : par 3 à 5 autour du camp. Ils s'appellent à la radio : si tu en attaques un, tout le camp arrive en 20 secondes.
- **Attaques** : hache-scie (255 de dégâts + saignement, très bruyante), arbalète en rafale (3 × 100 de dégâts à distance), grenade de sève (170 de dégâts en zone, brûle 3 secondes).
- **Butin** : **Khemdeck Metal** (Épique), **moteur khemdeck** (1 sur 5), **pièces khemdeck** (1 sur 3), 50 à 150 $.

#### Khemdeck Warlord — Plus rare, gardien (difficulté 69)
Le gardien de Red House. Un guerrier de 2,2 m dans une armure faite d'un **char entier** découpé, avec une **hache-scie à deux chaînes**. Vie 3 700, Attaque 185, Défense 95 (section 10.10). Il gueule ses ordres dans un porte-voix.

#### Rusk Khemdeck, the Iron Mouth — Chef de faction (difficulté 72) [DÉCIDÉ] le nom
- **Description** : un vieil homme énorme, chauve, une **mâchoire en fer** vissée à la place de la sienne (il parle à travers un **haut-parleur** fixé sur sa poitrine, et sa voix grésille). Il porte un manteau de **fourrure rouge sombre** par-dessus une armure de char peinte en noir. Il est assis sur un trône fait d'un **siège de char** au sommet de la plus haute tour du camp. Ses machines roulent à la **Red Sap des arbres noirs**. [PROPOSÉ]
- **Comment le prendre** :
  - **Battre** : Vie 6 200, Attaque 225, Défense 95 (section 10.10). Il se bat avec un **lance-sève** (flammes rouges) et appelle ses guerriers.
  - **Racheter** [PROPOSÉ] : 60 000 $, ou lui donner un **moteur de char** qui marche (on en trouve un dans une carcasse de char du camp Khemdeck).
  - **Assimiler** : lui coudre une **veste en Blood Silk doublée de Khemdeck Metal**, avec le logo SDF peint comme leurs griffes.
- **Ce que ça donne** : les Khemdeck **reforgent leurs armes pour toi** avec les nains (section 12.1). [DÉCIDÉ] tu ramènes leurs pièces et les nains les reforgent

#### The Walking Tree — Très rare (difficulté 82)
- **Description** : **un arbre noir qui se déracine la nuit.** [DÉCIDÉ dans le scénario] 25 m de haut. Le tronc est **noir et luisant** comme les autres, mais **fendu au milieu** de haut en bas, et dans la fente bat un **cœur rouge** qui brille (#FF2A2A) et éclaire la brume. Il marche sur ses **racines comme sur des dizaines de jambes**, lentement, et chaque pas fait trembler le sol. Ses branches sont des bras. De la Red Sap coule de partout. Des corbeaux de sang nichent dans sa tête.
- **Quand** : **la nuit seulement**, 1 nuit sur 5, au fond du Blood Quarter. Le jour, il est **planté comme un arbre normal** : on ne le reconnaît qu'à la fente (on peut le repérer le jour pour revenir la nuit).
- **Attaques** : coup de branche (540 de dégâts, large), racines qui sortent du sol (405 de dégâts en ligne), **pluie de sève** (brûle en zone), il **aspire** la vie des saigneurs autour pour se soigner.
- **Stats** : Vie 8 700, Attaque 270, Défense 110. [PROPOSÉ] (section 10.10)
- **Butin** : **Walking Tree Heartwood** (Légendaire) : 1. **Blackbark** : 5. **Red Sap** : 5.
- **Il ne rejoint pas le culte** [PROPOSÉ].

**Tissus du Blood Quarter** : Blood Silk (Épique), Blackbark (Épique, des arbres noirs qu'on écorce : 2 par arbre, une fois par semaine par arbre), Khemdeck Metal (Épique, à faire refondre par les nains pour pouvoir le coudre), Walking Tree Heartwood (Légendaire).
**Faction** : le clan Khemdeck.
**À acheter** : Red House, avec son **autel : tes coups volent un peu de vie**. [DÉCIDÉ dans le scénario]

---

### 7.8 La mer : seulement un décor [DÉCIDÉ] Patrick (14 déc.)

**La mer n'est plus un biome.** [DÉCIDÉ] « Je veux qu'il y ait un océan autour, mais c'est juste genre un style. » Le jeu se joue **sur terre**. Il n'y a **pas de barque**, pas de quai à acheter, pas de routes de mer, pas de chasse en mer et pas de créatures de mer.

**Pourquoi** : c'était trop compliqué, et une barque laisserait faire le tour de l'île en bateau. Ça casserait la règle du **seul chemin de sortie de Glimmerhollow**, celui du garde (sections 00.7 et 7.3). [DÉCIDÉ]

**Ce qu'on voit** [PROPOSÉ] : de la plage de Dunmere, des falaises du Moor et du haut des Pics Blancs, la mer va jusqu'à l'horizon. Eau bleu-gris (#2A6A88) près du bord, bleu noir au loin, des vagues lentes, de l'écume sur les rochers. Au loin, dans la brume, **les silhouettes de vieux navires du vieux monde** échoués sur des récifs : on les voit, on n'y va pas. La nuit, la mer brille un peu (#3AA0D0).

**Pour Claude Code** : la mer est un grand plan d'eau animé (vagues faites en bougeant les sommets, look PS2), avec du brouillard au loin. Le héros peut marcher dans l'eau jusqu'aux genoux près de la plage. Plus loin, une vague le **ramène doucement sur le sable** : pas de mort, pas de nage au large. Les autres côtes sont des falaises ou des rochers où on ne peut pas descendre.

**Ce qui est parti ailleurs** : l'**Eel** vit maintenant dans le marais (section 7.5). La **Sailcloth** vient des vieilles voiles de la plage et de chez Mother Agathe (section 9.2). Le reste est retiré (section 20).

---

### 7.9 The Floating Isles, les îles flottantes (difficulté 82 à 92)

**En une phrase** : **des îles de pierre dans les nuages, reliées par des ponts de corde.** **Le seul accès est un point au bout de The Ruins : petit, caché et difficile à trouver.** [DÉCIDÉ] Ensuite, tu y vas par ton téléporteur.

**Pas le même endroit que les îles de la route du Pic** [DÉCIDÉ] Patrick (14 déc.) : les îles que tu traverses pour monter au Pic ont le même look et font un peu partie de ce biome, mais elles sont **à part**. Tu peux pas passer de ce biome à la route du Pic, ni l'inverse, et le téléporteur des îles t'amène pas là-bas. « Deux trucs séparés, mais ensemble un peu. » De loin, depuis la route du Pic, tu vois l'archipel principal flotter dans les nuages [PROPOSÉ].

**On y monte par un portail magique.** [DÉCIDÉ] Patrick (14 déc.) : au point caché de The Ruins, derrière la tour des antennes, il y a **un portail magique**. Tu bats le Warden Engine qui le garde, le portail s'allume, tu passes dedans, un passage au noir d'une seconde, et tu es sur la première île. (On avait parlé d'un monte-charge, d'une montgolfière ou d'une monture volante : c'est le portail.) [PROPOSÉ] Ce qui reste dur : **trouver le point caché** et **battre le Warden Engine** (86). Le parcours et les combats se font ensuite **sur les îles**, d'une île à l'autre par les ponts de corde.

**Les créatures : des gnomes magiques** [DÉCIDÉ] Patrick (14 déc.) : des **îles flottantes un peu magiques**, avec des **champignons** et des **cristaux**. Ses bêtes sont des **mini gnomes à barbe**, le **gnome classique** : un grand chapeau pointu, une barbe, et **on ne voit jamais leurs yeux** (le chapeau et la barbe les cachent). **Leur look de base** [DÉCIDÉ] Patrick (14 déc.) : celui de l'image de référence `sdf-kingdom/ref_gnome_2026-12-14.png` (petit gnome de jardin trapu, bonnet rouge pointu, grosse barbe blanche, petites lunettes rondes, tunique et pantalon rouges, ceinture brune, bottes noires, rendu PS2 arrondi), avec les yeux cachés (section 8.2). Ils **mangent des champignons magiques** et ils sont **tout le temps gelés** : c'est ça qui leur donne leurs **pouvoirs magiques**. Ils sont **un peu stupides**, c'est leur personnalité, mais ils sont **durs à battre** à cause de leurs pouvoirs et parce qu'ils se battent sur des îles qui flottent.

**Pas les gnomes de Hollowstep** [PROPOSÉ] : ce sont des **cousins**. **On garde les deux looks** [DÉCIDÉ] Patrick (14 déc.) : les gnomes de Hollowstep (Glimmerhollow, section 8.2) sont sobres, travaillants, et **on voit leurs yeux ronds** ; ceux des îles ont **les yeux cachés**. Ceux des îles sont partis « en haut » il y a longtemps, pour les champignons. Le Old Bram les appelle **« les perchés »** et il a un peu honte d'eux.

**Où on entre, à part les villages des gnomes** : **la mine de cristaux et les maisons champignons, les deux** [DÉCIDÉ] Patrick (14 déc.), comme dans son image de référence. Le détail est à la section 6.6, après Glimmerstone (41).
- **The Glowdig** (nom [DÉCIDÉ] Patrick (14 déc.)) : la mine de cristaux, creusée dans la falaise d'une île. **Courte : on y rentre direct, sans fondu** [DÉCIDÉ] Patrick (14 déc.), comme les maisons champignons.
- **Les maisons champignons, the Capcots** (nom [DÉCIDÉ] Patrick (14 déc.)) : on y **rentre direct**, sans fondu, comme tous les petits lieux [DÉCIDÉ] (règle de la section 6.7).
- Le reste des îles : rien d'autre pour l'instant.

**Les zones** : la première île, au-dessus du point caché de The Ruins ; l'archipel des ponts ; **la forêt des grandes îles** [DÉCIDÉ] ; **plein de petits villages de gnomes** [DÉCIDÉ] ; et **le village principal, Capstead**, comme un centre-ville, sur la plus grande île [DÉCIDÉ] le village principal ; [DÉCIDÉ] Patrick (14 déc.) le nom. Les villages et leurs marchands : section 6.6 (38 à 41). Patrick (14 déc.)

**Le look**
- **L'image de référence** [DÉCIDÉ] Patrick (14 déc.) : `sdf-kingdom/ref_floating_isles_2026-12-14.png`. **Les îles ressemblent à ça.** Une île qui flotte dans un ciel de nuit violet plein d'étoiles, avec des nuages mauves en blocs low-poly ; du gazon vert et de la mousse dessus, de la roche dessous avec des **racines qui pendent** et des **pointes de pierre** ; des arbres ronds et trapus ; des **maisons champignons** (chapeaux bruns tachetés sur une base de pierre ronde, porte de bois en arche, cheminée, fenêtres allumées) ; des **champignons qui brillent** (turquoise, rose, mauve) et des **cristaux qui brillent** (violet, bleu, ambre) ; **l'entrée d'une mine** dans la falaise avec un gnome qui mine des cristaux ; une **roue à eau** en bois ; des escaliers de pierre, des chemins pavés, des clôtures de bois, des barils, des lanternes, un banc, une échelle ; un petit étang avec des cristaux ; des **chutes d'eau bleues qui tombent dans le vide** ; des **ponts de planches et de corde** vers les îles voisines. Des gnomes partout : un qui pousse une brouette de champignons, un qui porte une lanterne, d'autres assis sur un banc, un qui dort dans un lit dehors. Look PS2 low-poly. Les lignes plus bas suivent cette image : là où elles diffèrent, **l'image gagne**.
- **Les îles** : des **rochers à l'envers** qui flottent, avec des **pointes de pierre** dessous comme des racines, du **gazon vert et de la mousse** dessus [DÉCIDÉ] Patrick (14 déc.), l'image de référence (le gazon mauve est enlevé), des **racines qui pendent** dessous, des arbres ronds et trapus [DÉCIDÉ] l'image, des **chutes d'eau qui tombent dans le vide** et qui brillent (comme dans la démo, en plus grand). Taille de 20 m à 400 m.
- **La magie** [DÉCIDÉ] : des **champignons géants** de toutes les couleurs (rose #E07AB0, turquoise #4AD8C8, orange #F09A3A) qui poussent de travers sur les îles, certains qui **flottent tout seuls**, et des **cristaux** (violet #B07CFF, bleu #5AD8FF) qui sortent de la roche et qui **chantent** un peu quand le vent passe. Des spores qui brillent flottent dans l'air.
- **Les ponts de corde** : planches grises, cordes effilochées, ils **se balancent** au vent. Certains sont cassés.
- **Ciel** [DÉCIDÉ] Patrick (14 déc.), l'image de référence : **un ciel violet de nuit plein d'étoiles**, avec des **nuages mauves en blocs low-poly** autour des îles. [PROPOSÉ] le reste : une mer de nuages mauves sous tes pieds ; le ciel reste violet et étoilé même le jour, juste un peu plus clair ; The Ruins se voient sous les nuages quand ils s'ouvrent.
- **Le village-champignon** [DÉCIDÉ] Patrick (14 déc.), l'image de référence : des **maisons champignons**, un gros chapeau brun tacheté de blanc posé sur **une base de pierre ronde**, une **porte de bois en arche**, une **cheminée** qui fume et des **fenêtres allumées**. Autour : escaliers de pierre, chemins pavés, clôtures de bois, barils, lanternes, bancs, échelles, une **roue à eau**, des **brouettes de champignons**, l'**entrée de la mine** dans la falaise. Les gnomes ont le look de la section 8.2 (yeux cachés ici), avec des **chapeaux rouges, bleus ou verts** [DÉCIDÉ] l'image. [PROPOSÉ] en plus : des **marmites** qui fument (ils cuisinent des champignons), des dessins faits à la craie sur les roches.
- **Ambiance sonore** : vent fort, cordes qui grincent, chutes d'eau lointaines, cristaux qui chantent, et les **petits rires** des gnomes, cachés quelque part.
- **Dark fantasy quand même** : c'est beau et coloré de loin, mais de près c'est **sale et un peu inquiétant** : les gnomes rient tout seuls dans le noir, des champignons poussent sur des os, des chapeaux vides traînent partout. Look PS2 (section 00.10).

**Ce qu'il te faut** : **de la vitesse, parce que les ponts tombent derrière toi.** [DÉCIDÉ dans le scénario] Les ponts du milieu et du fond **se détachent 3 secondes après ton passage** (on voit les cordes lâcher une à une) : il faut une **Vitesse d'au moins +15 %** pour traverser les plus longs. Ils se refont après 1 minute. Si tu tombes : tu atterris dans The Ruins (dégâts de chute 30 % de ta Vie max, sauf avec un Cloud-plume Coat ou une Sail Cape). [PROPOSÉ]

#### Puffcap Glider — Commun (difficulté 82 à 88) [PROPOSÉ]
- **Description** : un gnome de **50 cm**, grand chapeau rouge délavé, barbe blanche jusqu'aux genoux, qui **plane** accroché au chapeau d'un **champignon parapluie** géant. Des **plumes-nuages** plantées dans son chapeau.
- **Comportement** : en groupe de 3 à 5, ils planent au-dessus des ponts en riant. Ils oublient parfois ce qu'ils faisaient et repartent.
- **Attaques** : **bombe de spores** lâchée d'en haut (155 de dégâts, zone ; tu vois flou 3 secondes), **piqué** avec le chapeau (180 de dégâts, te pousse : sur un pont, tu peux tomber).
- **Butin** : **plume-nuage** (Épique) : 1 (les plumes de leur chapeau).

#### Spore Huffer — Commun (difficulté 84 à 90) [PROPOSÉ]
- **Description** : un gnome **gros et rond**, assis en tailleur, une **longue pipe** d'où sortent des spores qui brillent. Robe de **Windcloth** blanche trop grande. Il sourit tout le temps.
- **Comportement** : il ne bouge presque pas. Il souffle ses spores sur toi de loin.
- **Attaques** : **nuage de couleurs** (tes contrôles sont **inversés** 3 secondes, l'écran devient rose et vert), **petits champignons** qui poussent autour de toi et **explosent** (3 × 86 de dégâts), il **se dédouble** : 3 faux gnomes qui disparaissent au premier coup.
- **Butin** : **Windcloth** (Épique) : 1 à 2 (sa robe).

#### Crystal Rider — Commun, mais seul (difficulté 84 à 92) [PROPOSÉ]
- **Description** : un gnome assis sur la tête d'un **champignon de cristal géant** (4 m) qu'il a rendu vivant avec sa magie : le champignon marche sur ses racines. Au milieu du chapeau de cristal brille un **cœur de rune**.
- **Comportement** : aux carrefours des ponts. Lent, mais **très solide** (le Ironroot Hammer lui fait de gros dégâts). Si tu fais tomber le gnome, le champignon s'arrête.
- **Attaques** : coup de racine (275 de dégâts), il **frappe le pont** (le pont casse sous toi), Crystal Shards (pluie de 6 × 58 de dégâts).
- **Butin** : **cœur de rune** : 1 sur 3. Il en faut 3 pour construire Cloud Lighthouse (à apporter à Master Quill avec l'argent). Revente 400 $ à l'Undercroft.

#### Shroom Seer — Plus rare (difficulté 86 à 92) [PROPOSÉ]
- **Description** : un gnome très vieux qui **flotte en tailleur** à 1 m du sol, la barbe pleine de petits champignons qui brillent, un chapeau si haut qu'il **se plie trois fois**. Il mange des champignons pendant le combat.
- **Comportement** : le plus fort en magie. Il apparaît derrière toi (**il se téléporte**), lance ses sorts et rit.
- **Attaques** : **spore acide** (175 de dégâts + acide : **ta Défense baisse de 20 % pendant 6 secondes**, ça se cumule 3 fois), **éclair de cristal** (330 de dégâts, en ligne), il **mange un champignon** et grossit 5 secondes (Attaque +50 %).
- **Butin** : **Acid Cap** (pour le Deathspitter) : 1 sur 4. Pépites d'or (revente 100 à 300 $).

#### Bigcap (le Bigcap), le roi des Sky Gnomes — Chef de faction (difficulté 92) [PROPOSÉ]
- **Description** : un gnome **minuscule** (40 cm) sous un **chapeau immense** de 3 m, couvert d'un vrai **jardin de champignons** qui poussent dessus. Sa barbe traîne derrière lui sur 4 m, portée par deux autres gnomes. Assis sur un **trône de champignon** au milieu du village. On ne voit jamais ses yeux, mais parfois deux lueurs sous le chapeau.
- **Comment le prendre** :
  - **Battre** : Vie 7 800, Attaque 285, Défense 125 (section 10.10). À chaque phase, **il mange un champignon différent** et change de pouvoir : il devient **géant** (4 m) ; il se **sépare en 5 gnomes** (un seul est le vrai) ; il **flotte** et fait pleuvoir des cristaux.
  - **Racheter** [PROPOSÉ] : 190 000 $ (section 10.10). Il ne comprend pas l'argent : il joue avec les pièces et dit oui.
  - **Assimiler** : lui coudre **un chapeau Légendaire en plume-nuage et Windcloth**, **encore plus haut que le sien**, qualité 110 % ou plus. Il le met, il tombe à la renverse, et il rit pendant une minute.
- **Ce que ça donne** : les ponts ne tombent plus derrière toi, et les gnomes lancent leurs sorts sur **tes ennemis**.

#### The Wind Serpent — Très rare (difficulté 99)
- **Description** : **un serpent qui tourne autour des îles pendant les tempêtes.** [DÉCIDÉ dans le scénario] **60 m de long**, fin comme un ruban, corps couvert de **plumes** blanches, bleu pâle et **dorées** qui ondulent, **quatre paires d'ailes** fines le long du corps, une tête de serpent avec une **crête de plumes** et des **yeux dorés** sans pupille. Il ne touche jamais le sol. Des éclairs le suivent.
- **Quand** : **pendant les tempêtes**, autour des îles.
- **Comportement** : il fait des cercles autour de l'île où tu es, de plus en plus serrés, puis il fonce à travers.
- **Attaques** : il traverse (715 de dégâts, en ligne), **tornade** (t'aspire et te jette : 585 de dégâts), éclair (490 de dégâts, 3 cercles au sol qui préviennent 1 seconde avant), plumes tranchantes (pluie de 10 × 130 de dégâts).
- **Stats** : Vie 10 400, Attaque 325, Défense 135. [PROPOSÉ] (section 10.10)
- **Butin** : **Wind Serpent Plume** (Légendaire) : 2. Il revient à une tempête 10 jours plus tard au plus tôt.
- **Il ne rejoint pas le culte** [PROPOSÉ].

**Tissus des îles** : plume-nuage (Épique), Windcloth (Épique), Wind Serpent Plume (Légendaire).
**Faction** : les Sky Gnomes, et leur roi, le Bigcap.
**À acheter** : Cloud Lighthouse, **le seul chemin facile vers les îles**. [DÉCIDÉ dans le scénario] Gardien : **le plus gros Crystal Rider** (difficulté 89, Vie 4 700, Attaque 235, Défense 120 (section 10.10), un champignon de cristal de 6 m).

---

### 7.10 The Peak, le Pic (difficulté 85 à 96)

**En une phrase** : **la plus haute montagne du royaume, au centre de l'île. Ta grotte est à son pied, mais on ne monte pas par là : on y monte seulement par le fond des Pics Blancs.** [DÉCIDÉ] ** La montée se fait par paliers, et chaque palier est plus dur que le précédent.** **Un bâtiment tout en haut, avec ses créatures à lui**, c'est l'idée de Patrick. [DÉCIDÉ]

**Les niveaux** [DÉCIDÉ] Patrick (14 déc.) : **85 à 96**. C'est le biome le plus dur. Les 4 paliers gardent leur look, avec ces difficultés : 85 à 87, 88 à 90, 91 à 93 et 94 à 96 [PROPOSÉ] le découpage. Le pied, du côté de ta grotte, est un décor qu'on ne monte pas : on arrive par les Pics Blancs, par Summit Road (ci-dessous).

**Summit Road** [DÉCIDÉ] Patrick (14 déc.), le nom aussi
- **Le chemin** : du fond des Pics Blancs, des **chemins en hauteur** vont **de montagne en montagne** : des corniches, des ponts de pierre, des cols. **Une montagne passe en partie au-dessus du chemin** : tu marches dessous, dans son ombre, puis tu remontes sur son dos. Ensuite, tu traverses **plein de petites îles flottantes** jusqu'au Pic. **Le Pic est énorme** : vu d'en bas, il remplit tout le ciel.
- **À part des îles flottantes** [DÉCIDÉ] : ces îles ont le look du biome des îles flottantes (pierre dans les nuages, ponts de corde), mais tu peux pas passer d'elles au biome principal, ni l'inverse, même par téléporteur. Le biome principal se rejoint toujours seulement par le point caché de The Ruins.
- **La difficulté** [PROPOSÉ] : de 80 à 85, entre le fond des Pics Blancs et le palier 1 du Pic. Les chemins de montagne ont les créatures des Pics Blancs (Mitts, Glacier Tortoises) ; les îles ont des **aigles de pierre** et du **vent** qui te pousse. Surtout du **parcours** : des sauts d'île en île, des ponts qui bougent.
- **Pour la carte** (section 18.7) : la route est longue et haute, donc le Pic et l'archipel restent visibles de loin comme des silhouettes. Un feu de camp gratuit à mi-chemin sert de point de sauvegarde [PROPOSÉ].

**Les 4 paliers** [PROPOSÉ] les difficultés

| Palier | Difficulté | Altitude | Le look | Les créatures |
|---|---|---|---|---|
| 1. Le pied (*the Foot*) | 85 à 87 | 0 à 400 m | Pentes d'herbe rase et de rochers gris, buissons, sentiers de chèvres. On y arrive par les îles de Summit Road, derrière toi. Ciel normal. | **Chèvres folles**, **Rockslide** |
| 2. Les falaises (*the Cliffs*) | 88 à 90 | 400 à 1 500 m | Falaises verticales gris-brun (#5A5048), corniches étroites, nids géants, vent fort. | **Aigles de pierre** |
| 3. Les glaciers (*the Glaciers*) | 91 à 93 | 1 500 à 3 500 m | Glace bleue en crevasses (#7AB0D0), neige dure, rochers noirs, brouillard blanc, des **morts gelés** (d'anciens grimpeurs) dans la glace. Froid 60. | **Spectres de glace** |
| 4. Le sommet (*the Summit*) | 94 à 96 | 3 500 à 5 200 m | **Au-dessus des nuages**. Roche noire nue, neige soufflée, **ciel violet sombre même le jour** (#2A1E4A) avec des étoiles, un **anneau de pierres levées** très ancien au sommet. Froid 90. | **Les gardiens du sommet**, et l'**Peak Elder** |

**Où on entre** [DÉCIDÉ] Patrick (14 déc.) : **le Pic, c'est surtout la montée**, avec **des petits lieux où entrer de temps en temps** en chemin. **un petit abri par palier, donc 4** [DÉCIDÉ] Patrick (14 déc.), avec leurs noms et leur rôle (le dernier te soigne) ; [PROPOSÉ] le détail : chacun court (moins d'une minute dedans), avec un feu de camp devant :
- **Palier 1 : The Goatherd's Shelter**, une cabane de pierre sèche où vit **Old Tamsin**, une gardienne de chèvres. Elle vend de la soupe chaude (Vie, et le froid ne fait rien 2 min), du lait de chèvre et de la **laine de chèvre**.
- **Palier 2 : Eagle Watch**, une vieille hutte de guet accrochée à la falaise. Dedans : **un coffre** (des matériaux du Pic et de l'argent) et une corde qui sert de **raccourci** vers le haut du palier, une fois ouverte.
- **Palier 3 : The Frozen Bivouac**, une tente de grimpeurs prise dans la glace. Dedans : des grimpeurs gelés et **leur carnet**, qui raconte ce qu'ils ont vu du château en haut (un bout de l'histoire du roi), plus un **équipement contre le froid** à prendre.
- **Palier 4 : The Rune Shrine**, un petit sanctuaire de pierre noire avec des runes violettes. Dedans : un autel qui **te soigne au complet**, une fois, juste avant le château.

**La montée est difficile** : à chaque palier, du **parcours** (corniches, sauts, vent) ou des **combats**. [DÉCIDÉ] l'idée ; le détail [PROPOSÉ] : le palier 2 est surtout du parcours sur les corniches, le palier 3 mélange les deux, le palier 4 est surtout des combats. Les feux de camp gratuits entre les paliers servent de points de sauvegarde.

**Ce qu'il te faut** : du gear de fin de jeu dès le palier 1. De l'agilité au palier 2 (le vent te pousse : pas d'objet de Vitesse négative). De la **résistance au froid** aux paliers 3 et 4 (même règle de froid que les Pics Blancs).

#### Mad Goat — Commune (difficulté 85 à 87)
- **Description** : une chèvre de montagne de **1 m**, poil **blanc sale et emmêlé**, **cornes énormes en spirale** (trop grosses pour elle), **yeux jaunes à pupille rectangulaire** qui roulent dans tous les sens. Elle bave.
- **Comportement** : seule ou à deux. Elle **fonce sur tout ce qui bouge**, même dans le vide. C'est drôle quand elle tombe. [PROPOSÉ]
- **Attaques** : coup de cornes (185 de dégâts, te pousse de 4 m : au bord d'une pente, tu tombes).
- **Butin** : **laine de chèvre** (compte comme **Grey Wool**, Commune) : 1. Corne (décor).

#### Rockslide — Danger (palier 1)
- Pas une créature : des **pierres qui tombent** sur certains sentiers. Une ombre au sol apparaît 1,5 seconde avant. 95 de dégâts.

#### Stone Eagle — Commun (difficulté 88 à 90)
- **Description** : un aigle de **4 m d'envergure** aux **plumes gris pierre** (#7A7468) qui ressemblent à des **éclats de roche** taillés, bec et serres de pierre noire, **yeux orange** qui brillent. Immobile sur une corniche, on le prend pour un rocher.
- **Comportement** : seul ou en couple. Il plonge sur toi, **t'attrape et te lâche** dans le vide si tu n'es pas assez lourd (Vitesse positive = tu es léger). [PROPOSÉ]
- **Attaques** : serres (205 de dégâts), il t'enlève (te monte de 10 m et te lâche : 80 de dégâts de chute).
- **Butin** : **Stone Quill** (pour les patrons du sommet), et les **nids** ont parfois des tissus d'autres biomes ramenés par les aigles.

#### Ice Wraith — Commun (difficulté 91 à 93)
- **Description** : **l'âme d'un grimpeur mort** dans la glace. Une silhouette humaine **transparente bleu pâle** (#A8D8F0), en vieux habits de montagne (anorak, corde, piolet) **faits de givre**, le visage creux, une **lanterne éteinte** à la main. Il flotte à 20 cm du sol et laisse un nuage de neige.
- **Comportement** : seul ou à trois dans le brouillard. Il traverse les murs de glace. Il **disparaît** quand tu le frappes et **réapparaît** derrière toi (1 fois sur 3).
- **Attaques** : toucher glacé (195 de dégâts + gel 1 seconde), cri (froid +30 pendant 5 secondes).
- **Butin** : **givre éternel** (compte comme glace éternelle), parfois une **vieille corde** (pour les patrons) ou un **carnet** de grimpeur (un texte d'histoire : les anciens rois et le Manteau).

#### Summit Warden — Commun, mais rare (difficulté 94 à 96)
- **Description** : un **géant de pierre noire** de **5 m**, plus vieux que les gardiens des îles, **à quatre bras**, le visage est un **masque lisse sans trait** avec une seule **rune violette** qui brille au front. Des chaînes de pierre pendent de ses poignets. Il garde l'anneau de pierres. [PROPOSÉ]
- **Comportement** : 4 gardiens autour de l'anneau. Ils se réveillent un par un.
- **Attaques** : quatre coups à la suite (4 × 140 de dégâts), il frappe le sol (onde, 280 de dégâts), rayon de la rune (310 de dégâts, à distance).
- **Butin** : **Elder Horn** ne vient pas d'eux (voir plus bas). Ils donnent **pierre de rune** : 1. Il en faut 4 pour construire le Highcairn Refuge (à apporter à Master Quill avec l'argent). Ils sont **les gardiens à battre** pour acheter le Refuge du sommet. [PROPOSÉ dans la section 6]

#### The Peak Elder — Très rare et Sacré (difficulté 100)
- **Description** : **une bête plus vieille que le royaume.** [DÉCIDÉ dans le scénario] Un **bélier géant** de **12 m de haut**, assis comme une montagne dans l'anneau de pierres. Sa **laine** est **blanc argent** (#E8E8F0), si longue et si épaisse qu'elle traîne au sol en vagues et qu'il neige dedans. Ses **quatre cornes** s'enroulent sur elles-mêmes comme des escaliers de pierre, couvertes de **runes anciennes** à moitié effacées. Ses **yeux sont blancs, doux et très vieux**. Quand il respire, un vent froid descend toute la montagne. Il a vu **coudre le Thousand-Hide Cloak**, bien avant que Dunmere IV l'achète. [PROPOSÉ]
- **Quand** : il est **toujours** au sommet, mais **endormi** sous la neige (on le prend pour un rocher). Il se **réveille** seulement quand les 4 gardiens du sommet sont battus la même nuit.
- **Comportement** : il ne veut pas se battre. Il te parle d'abord (s'il est réveillé). Il ne se bat que si tu l'attaques.
- **Attaques** (si tu te bats) : coup de cornes (825 de dégâts, te projette hors de l'anneau), il frappe le sol (avalanche qui descend la pente : 660 de dégâts et te pousse), souffle de l'hiver (froid +100 pendant 8 secondes), **les runes de ses cornes s'allument** (une par phase : quatre phases, chacune plus rapide).
- **Stats** : Vie 13 600, Attaque 330, Défense 135. [PROPOSÉ] (section 10.10)
- **Si tu le tues** : **Elder Wool** (Légendaire) : 4, **Elder Horn** (pour la Elder's Axe) : 1. Il revient 30 jours plus tard au plus tôt (« la montagne en fait un autre »). [PROPOSÉ]
- **Pour le faire entrer** : **un tissu de chaque biome, cousus ensemble** [DÉCIDÉ dans le scénario] : une pièce faite de **9 tissus** (un de chaque biome de la nature : Gloomfur, chitine, Spore Felt, Toad Skin, Frost Fur, Blood Silk, fil de cristal (l'Underground), plume-nuage, et **un tissu de la ville** acheté au marché). La ville compte comme un biome. Il la porte autour du cou comme un foulard.
- **Son perk** : **+10 % à toutes tes stats.** [DÉCIDÉ dans le scénario]
- **Sa pièce** : la Elder's Fleece (section 13.9).

#### Les grottes de la montée, et un Pic qui doit être beau [DÉCIDÉ] Patrick (14 déc.)
- **L'idée** [DÉCIDÉ] : en montant le Pic, **tu entres dans des grottes et tu en ressors**, tout le long. La montée n'est pas juste une pente dehors : tu passes **dedans la montagne**, puis tu ressors plus haut, sur une corniche, avec une vue immense. **Ça doit être beau et cool** : c'est la fin du jeu, la montée doit donner des frissons.
- **Une grotte par palier, au moins** [PROPOSÉ] :
  - **Palier 1, le pied** : une **grotte à cristaux de quartz** rosés (#E8B8C8), percée de trous où passent des rayons de soleil. Tu ressors au-dessus des nuages bas.
  - **Palier 2, les falaises** : un **tunnel de vent** qui siffle, creusé par les aigles, avec des **nids géants** dans le plafond. Tu ressors sur une corniche au milieu de la falaise, le vide sous toi.
  - **Palier 3, les glaciers** : une **grotte de glace bleue** (#5AA8E0) où la lumière passe à travers les murs. Des **grimpeurs gelés** dans la glace, des stalactites qui tombent quand tu cries ou cours. Tu ressors sur le glacier, dans la tempête.
  - **Palier 4, le sommet** : un **escalier taillé dans la roche noire**, très ancien, avec des **runes violettes** (#8A5CFF) qui s'allument une par une quand tu passes. Tu ressors **au-dessus des nuages**, sous le ciel violet étoilé, devant l'anneau de pierres.
- **Ce qui rend la montée belle** (pour Claude Code) [PROPOSÉ] :
  - **Le contraste dedans/dehors** : chaque grotte est **sombre et serrée**, puis tu ressors dans **un grand espace lumineux**. La sortie de chaque grotte est cadrée comme une image : la caméra s'élargit un peu, le vent et la musique montent.
  - **Toujours voir où tu vas** : le sommet (l'anneau de pierres) est visible presque tout le temps quand t'es dehors, comme un repère. Vers le bas, tu vois tout ce que t'as monté, et loin derrière, les Pics Blancs et l'archipel des îles flottantes.
  - **Le ciel change en montant** : ciel normal au pied, vent et nuages qui défilent aux falaises, tempête blanche aux glaciers, ciel violet étoilé au sommet. La lumière et le brouillard changent palier par palier.
  - **Le son** : l'écho dans les grottes, le vent qui siffle aux falaises, la glace qui craque aux glaciers, presque le silence au sommet.
  - **Look PS2** : peu de polygones, textures peintes à la main, brouillard pour cacher le lointain, cristaux et runes en couleur émissive simple (pas d'effets modernes coûteux).
- **Le level design** [PROPOSÉ] : chaque grotte est **courte** (1 à 2 minutes) et **sans cul-de-sac** : un chemin principal, et parfois **un petit coin caché** avec un coffre ou une créature rare. Les feux de camp gratuits (points de sauvegarde) sont **à la sortie des grottes**, là où la vue est la plus belle. Les grottes se chargent comme un morceau de la carte (section 18.7), sans écran de chargement.
- **Collisions et bugs** : les plafonds bas, les corniches et les sauts entre grotte et dehors sont testés un par un (pas de passage où tu restes coincé, pas de chute à travers le sol aux sorties).

#### La chute d'eau du pied et sa salle cachée (*the Underfall*) [DÉCIDÉ] Patrick (14 déc.)
- **Où** : **au pied du Pic, du côté de Glimmerhollow**, un peu à l'ouest de ta grotte [PROPOSÉ] le côté. Une chute d'eau tombe des falaises dans un bassin. **Tu peux passer en dessous** : une corniche mouillée derrière l'eau mène à **une salle cachée sous la montagne**. [DÉCIDÉ] Elle remplace le vieux tunnel, qui est **enlevé**. [DÉCIDÉ]
- **Ce qu'il y a dedans** : **un boss rare que tu dois battre pour gagner une pièce spéciale.** [DÉCIDÉ] Le boss et la pièce : [PROPOSÉ] ci-dessous.
- **Le look de la salle** [PROPOSÉ] : une grande caverne ronde, le bruit de la chute derrière toi, un **lac noir** immobile au milieu, des cristaux bleu pâle (#9FC8E0) au plafond qui donnent la seule lumière, des os de grosses bêtes sur la rive. Look PS2 : peu de polygones, textures peintes, brouillard bleu.
- **Pourquoi si près du départ** [PROPOSÉ] : tu peux la trouver dès le début du jeu, mais le boss est beaucoup trop fort pour toi. Tu sais qu'il est là, et tu reviens quand t'es prêt (vers le Blood Quarter). C'est le genre de coin caché qui récompense la curiosité (section 00).
- **Pas de téléporteur, pas de bâtiment.** Un feu de camp gratuit à l'entrée sert de point de sauvegarde. [PROPOSÉ]

#### Old Meg Rime — Boss rare (difficulté 60) [DÉCIDÉ] un monstre d'eau glacée sous la chute ; **le nom** [DÉCIDÉ] Patrick (14 déc.) (vient de « Meg Icy » de Patrick) ; [PROPOSÉ] le reste
- **Description** : un **monstre d'eau glacée**, une **salamandre aveugle géante** de **8 m** de long, la peau **blanche presque transparente** (#E6E2DA) où on voit des veines grises, de la **mousse** et des **cristaux bleu pâle** qui poussent sur son dos, une **gueule très large** sans yeux, des petites pattes griffues. Elle vit dans le lac noir et sort quand tu marches sur la rive.
- **Comportement** : elle sent tes pas. Elle se bat dans l'eau et sur la rive. Quand elle a moins de la moitié de sa Vie, les cristaux de son dos s'allument et elle va plus vite.
- **Attaques** : morsure (285 de dégâts), coup de queue qui balaie la rive (230 de dégâts, te fait tomber), **jet d'eau glacée** (265 de dégâts, froid +40), **elle plonge et ressort sous toi** (380 de dégâts, l'eau fait des bulles juste avant : tu peux rouler).
- **Stats** : Vie 5 200, Attaque 190, Défense 80 (rang « boss rare »). [PROPOSÉ] (section 10.10)
- **Une seule fois** : elle ne revient pas. Ce n'est **pas une créature sacrée** : tu la bats, c'est tout, comme un mini-boss, mais avec une vraie récompense.
- **Ce que tu gagnes** : **Old Meg's Hide** : 1, et le **patron du Fallveil**, sur un vieux mannequin au fond de la salle.
- **La pièce spéciale : le Fallveil**, une cape à capuche, **Épique**, cousue avec Old Meg's Hide. Blanche, presque transparente, elle brille un peu bleu dans le noir. **Stats** : Vie +60, Déf +15, Vit +6 %. **Son effet** : résistance au froid +30, et **ta roulade va 20 % plus loin**. C'est la seule façon de l'avoir.

**Tissus du Pic** : laine de chèvre (= Grey Wool, Commune), **Elder Wool** (Légendaire). Les autres paliers donnent surtout des matériaux (Stone Quill, givre éternel, pierre de rune) et les nids d'aigles des tissus d'ailleurs.
**À acheter** : **le Highcairn Refuge, la seule cabane à acheter du Pic** (les 4 petits abris en chemin ne s'achètent pas). Son téléporteur te met direct chez les créatures les plus rares du jeu.** [DÉCIDÉ] un seul par biome. Des feux de camp gratuits à chaque palier servent de points de sauvegarde. [PROPOSÉ] (Prix et gardiens : section 6.4.)

---

### 7.11 Résumé : toutes les créatures en un tableau

Un tableau pour le code (*fichier de données `creatures.json`*). Rareté : C = commune, PR = plus rare, TR = très rare, CF = chef de faction, S = sacrée (un **gros boss** : on le bat une fois, puis on le fait entrer dans le culte avec sa pièce sacrée, section 4.5.1).

| Nom anglais (jeu) | Nom français | Biome | Rareté | Difficulté | Tissu ou matériau principal |
|---|---|---|---|---|---|
| Gloomhound | Gloomhound | Blackwood | C | 4-13 | Gloomfur |
| Cinder Imp | Diablotin de braise | Blackwood | C | 5-15 | Imp hide |
| Goblin Thief | Goblin voleur | Blackwood | C | 6-15 | Tissu volé, ferraille |
| Goblin Spearman | Goblin à la lance | Blackwood | C | 8-15 | Ferraille |
| Goblin Shaman | Sorcier goblin | Blackwood | PR | 13-17 | Glowcap felt, cristal d'Ironroot |
| Pocket Guard | Garde du chef | Blackwood | PR | 15-18 | Ferraille |
| The Pocket King | Le Roi des Poches | Blackwood | CF, S | 18 | (la Poche sans fond) |
| The Pack Mother | La Mère-Meute | Blackwood | TR | 25 | Fourrure de la Mère-Meute |
| Old Moss | Old Moss | Blackwood | S (pas de combat) | — | (le Manteau de mousse) |
| Worker Ant | Fourmi ouvrière | The Moor | C | 28-38 | Chitine |
| Soldier Ant | Fourmi soldat | The Moor | C | 32-42 | Chitine de soldat |
| Bog Brute | Bog Brute | The Moor | C | 30-42 | Cuir de Bog Brute, os, nerf |
| Wingguard | Fourmi ailée | The Moor | PR | 38-44 | Dard de fourmi ailée |
| The Ant Queen | La Reine des fourmis | The Moor | CF, S | 46 | (la Carapace royale) |
| The Hollow Rider | Le Hollow Rider | The Moor | TR | 65 → 100 | Wraith silk, épée brisée |
| Sporeling | Sporeling | Glimmerhollow | C | 15-24 | Feutre de spore |
| Crystal Prowler | Rôdeur de cristal | Glimmerhollow | C | 18-28 | Éclats de cristal |
| Great Cap | Grand champignon | Glimmerhollow | PR | 23-30 | Glowcap felt, bois de champignon |
| The Elder Ring | Le cercle des anciens | Glimmerhollow | CF, S | 30 | — |
| The Old Cap | Le Vieux-Chapeau | Glimmerhollow | TR, S | 38 | Feutre ancien |
| Stray Dog | Chien errant | Ville | C | 1-4 | — |
| Sharter | Sharter | Ville | C | 3-15 | Argent, pièce trouée |
| Royal Guard | Garde du roi | Ville | C | 8-20 | — |
| Guard Drone | Drone de la Garde | Ville | C | selon étoiles | Batterie de drone |
| Guard Knight | Chevalier de la Garde | Ville | PR | 15-25 | — |
| Captain Bristol Berry | Capitaine Bristol Berry | Ville | TR | 30 | — |
| Jory Slate | Jory Slate, le Rat-de-Cave | Ville | CF | 16 | — |
| Giant Leech | Sangsue géante | Marais | C | 40-54 | Cuir de sangsue, dent, perle |
| Ox-Toad | Crapaud-bœuf | Marais | C | 42-56 | Peau de crapaud, os de crapaud-bœuf |
| Mosquito Swarm | Nuée de moustiques | Marais | C | 40-56 | — |
| The Drowned | Les noyés | Marais | PR | 49-59 | Toile de joncs, argent |
| The Drowned Reeve | Le chef des noyés | Marais | PR (gardien) | 56 | — |
| The Toad Mother | La Mère-Crapaud | Marais | TR, S | 64 | Peau de la Mère-Crapaud |
| Big Stew | Le gros tas de bouette | Marais (la mare de vase) | Gros boss [DÉCIDÉ] | 64 [PROPOSÉ] | Stew Pearl [PROPOSÉ] |
| The Mitts | Les Mitaines | Neige | C | 70-80 | Fourrure de givre |
| Glacier Tortoise | Tortue-glacier | Neige | C | 72-80 | Cœur gelé, glace éternelle |
| The Shiverling | Le Grelotteux | Neige | C | 72-80 | Œil de grelotteux |
| Snowmaw | Bouche-de-neige | Neige | C | 74-80 | Glace éternelle |
| Dwarf Mage Apprentice | Apprenti mage nain | Neige | PR | 74-80 | Glace éternelle, page de rune |
| Frostmage Haldis | La Grande Mage du givre | Neige | CF, S | 80 | — |
| The Frost Wyrm | Le Wyrm de givre | Neige | TR | 90 | Écaille de Wyrm |
| Blood Crow | Corbeau de sang | Blood Quarter | C | 60-69 | Soie de sang |
| Bleeder | Saigneur | Blood Quarter | C | 62-72 | Dents de saigneur, sève rouge |
| Khemdeck Warrior | Guerrier Khemdeck | Blood Quarter | PR | 64-72 | Métal, moteur, pièces khemdeck |
| Khemdeck Warlord | Chef de guerre Khemdeck | Blood Quarter | PR (gardien) | 69 | Métal khemdeck |
| Rusk Khemdeck | Rusk, la Bouche de fer | Blood Quarter | CF, S | 72 | — |
| The Walking Tree | L'Arbre-qui-marche | Blood Quarter | TR | 82 | Cœur de l'Arbre-qui-marche |
| The Mega Tree | Le Méga Arbre | Random Forest (au sud du Blood Quarter) | Boss unique | 66 | Ambre du Méga Arbre, écorce argentée |
| The Hollow Moon | La meute de gobelins-poissons (the Moonpool Shoal), puis **The One Eye Marine**, un poisson géant à un œil dans un monde d'eau [DÉCIDÉ] Patrick (14 déc.) | Great Crater (Pics Blancs) | Mythique unique | 84 | Nacre de lune |
| The Thousandface | Le Mille-Visages | Random Forest (0,01 %) | Mythique très rare | 70 | Masque aux mille visages, fil changeant |
| Miner Rat | Rat mineur | Underground | C | 22-30 | Cuir de rat mineur, minéraux |
| Rat Foreman | Contremaître rat | Underground | PR | 28-34 | Cuir de rat mineur, minéraux |
| Crystal Crawler | Rampeur de cristal | Underground | C | 30-36 | Fil de cristal, minéraux |
| Deep Borer | Ver des profondeurs | Underground | C | 32-38 | Minéraux |
| The Great Borer | Le Grand Foreur | Underground (fond) | Mini-boss | 40 | Minéraux Purs |
| Rusted Sentinel | Sentinelle rouillée | Ruins | C | 72-78 | Fil de cuivre |
| Scuttler | Rampeur | Ruins | C | 74-80 | Fil de cuivre |
| Harvester | Faucheuse | Ruins | PR | 78-84 | Toile maillée |
| The Warden Engine | L'Automate-Veilleur | Ruins (point caché) | Mini-boss | 86 | Cœur de lumière |
| Eel | Anguille | Marais | C | 46-56 | Peau d'anguille |
| Puffcap Glider | Gnome planeur | Îles | C | 82-88 | Plume-nuage |
| Spore Huffer | Gnome souffleur | Îles | C | 84-90 | Toile de vent |
| Crystal Rider | Gnome monté-cristal | Îles | C | 84-92 | Cœur de rune |
| Shroom Seer | Gnome illuminé | Îles | PR | 86-92 | Champignon acide |
| Bigcap | Le Gros-Bonnet | Îles | CF, S | 92 | — |
| The Wind Serpent | Le Serpent des vents | Îles | TR | 99 | Plume du Serpent des vents |
| Mad Goat | Chèvre folle | Pic 1 | C | 85-87 | Laine de chèvre |
| Stone Eagle | Aigle de pierre | Pic 2 | C | 88-90 | Plume de pierre |
| Ice Wraith | Spectre de glace | Pic 3 | C | 91-93 | Givre éternel |
| Summit Warden | Gardien du sommet | Pic 4 | C | 94-96 | Pierre de rune |
| The Peak Elder | L'Ancien du Pic | Pic 4 | TR, S | 100 | Laine de l'Ancien, corne |
| Old Meg Rime | (monstre d'eau glacée) | Pied du Pic (salle cachée) | TR, boss rare | 60 | Old Meg's Hide |
| Thane Gorrim | Thane Gorrim | Ironroot (au nord du marais) | S (pas de combat) | — | (le marteau de Gorrim) |

### 7.12 The Ruins, les ruines (nouveau, 72 à 84 [DÉCIDÉ])

**En une phrase** : au nord-est de l'île, des **ruines d'anciennes technologies**. [DÉCIDÉ] Au bout, **un point petit, caché et difficile à trouver** est **le seul accès aux îles flottantes**. [DÉCIDÉ]

**Les créatures : des robots et de la vieille technologie** [DÉCIDÉ] Patrick (14 déc.). Ça colle avec le monde : le vieux monde avait de la technologie, et ses machines sont restées là. Elles sont **possédées** comme les autres créatures [PROPOSÉ] : une lueur rouge sale dans leurs lampes.

**Les zones** [PROPOSÉ] : **la ville morte**, des rues de béton cassé envahies de lierre ; **la vieille usine**, des chaînes de montage arrêtées et des cuves ; **la tour des antennes** (on y entre : The Antenna Spire), et derrière, **le point caché** qui mène aux îles flottantes ; **une vieille chapelle** dans la ville morte (on y entre : The Static Chapel) [DÉCIDÉ] Patrick (14 déc.) (section 6.6). **Les gangs** [PROPOSÉ] : les robots de la vieille usine (jusqu'à 84) et ceux du pied de la tour (80). Partout ailleurs, c'est 72 à 74.

**Le look** [PROPOSÉ] : béton gris taché (#6E6A62), rouille (#8A4A2A), câbles qui pendent, écrans morts, lampes rouges (#C8302A) qui clignotent dans le noir. Rien de propre ni de brillant : du vieux métal sale, dans le look PS2 (textures peintes, peu de polygones). La nuit, quelques machines grésillent et font des étincelles.

**Les créatures** [PROPOSÉ] :
- **Rusted Sentinel**, commune, 72 à 78 : un robot humanoïde de 2,5 m, une seule lampe rouge comme œil, un bras en matraque et l'autre en cloueuse. Il patrouille les rues. Coup de matraque (160 de dégâts), rafale de clous à distance (3 × 62 de dégâts).
- **Scuttler**, commun, 74 à 80 : un petit drone à 6 pattes, gros comme un chien, qui arrive en groupe de 4 à 6. Il s'accroche à toi et **explose** (155 de dégâts, zone).
- **Harvester**, plus rare, 78 à 84 : une vieille machine des champs devenue folle, 4 m, des lames qui tournent devant. Elle charge en ligne droite (400 de dégâts) ; elle tourne mal, donc tu l'esquives sur le côté.
- **Le Warden Engine** (*the Warden Engine*), mini-boss, 86 : il garde le point caché. Un grand robot à quatre bras sur des chenilles, avec une cage de verre sur le dos où brûle un vieux cœur de lumière. Stats : Vie 5 500, Attaque 255, Défense 115 (section 10.10). Tu le bats pour passer, c'est tout.

**Les matériaux** [PROPOSÉ] : **fil de cuivre** (Commun), **Meshcloth** (Rare, une toile de fines mailles de métal, légère et solide) et **cœur de lumière** (1, sur le Warden Engine).

**À écrire** [À DÉCIDER] : la faction, le bâtiment à acheter et la maison de linge.

### 7.13 The Random Forest (nouveau, 50 à 64 [DÉCIDÉ])

**En une phrase** : **tous les coins de forêt sans nom** de la carte. [DÉCIDÉ] On peut y tomber sur **n'importe quel type d'animal ou de chose**, mais le rare reste rare : **c'est surtout des animaux communs**. [DÉCIDÉ] Sur la route, c'est la forêt entre le marais et le Blood Quarter.

**Où on entre** [DÉCIDÉ] Patrick (14 déc.) : **nulle part de plus. C'est seulement de la forêt à explorer.** Elle **garde** quand même les deux lieux que chaque biome a déjà [DÉCIDÉ] Patrick (14 déc.) : sa cabane (Crookbough Hut) et la roulotte du Colporteur (sa maison de linge).

**Comment ça marche dans le code** [PROPOSÉ] : chaque coin de Random Forest tire ses créatures dans **une grande liste de tout le jeu**, avec une très forte chance pour les animaux communs. Sa difficulté suit le biome le plus proche (50 à 64 sur la route du Blood Quarter).

**Le look** : elle ressemble surtout à **une forêt normale**, avec des animaux communs. [DÉCIDÉ] Mais on y met **quelques petites touches mythiques** pour la rendre plus le fun : des petits points d'eau, des buissons, etc. [DÉCIDÉ] l'idée. Des exemples [PROPOSÉ] :
- un **petit étang clair qui brille** doucement la nuit ;
- des **buissons à baies lumineuses** ;
- un **cercle de champignons pâles** ;
- une **vieille pierre couverte de mousse**, avec des symboles effacés ;
- des **lucioles**.

Ces touches restent **rares et petites** : on en croise une de temps en temps, pas à chaque arbre. [PROPOSÉ]

**Plein de créatures différentes** [DÉCIDÉ] Patrick (14 déc.) : la Random Forest a **beaucoup de sortes de créatures**, à travailler plus tard. [À DÉCIDER] la liste.

#### The Thousandface — la créature à 0,01 % (difficulté 70) [DÉCIDÉ] l'idée ; [PROPOSÉ] la créature
- **L'idée** [DÉCIDÉ] Patrick (14 déc.) : dans la Random Forest, **une chance minuscule (environ 0,01 %)** de tomber sur **une créature complètement folle**, que tu ne vois presque jamais, et qui est **incroyable**. Si tu réussis à la tuer, tu reçois **du vraiment bon équipement**.
- **La chance** [PROPOSÉ] : chaque fois qu'une créature apparaît dans la Random Forest, il y a **1 chance sur 10 000** que ce soit elle. Elle ne peut pas apparaître deux fois en même temps. Le code garde un compteur pour les tests (un mode debug pour la forcer).
- **Comment tu sais qu'elle est là** [PROPOSÉ] : **la forêt devient muette**. Les oiseaux s'envolent tous d'un coup, les autres créatures fuient, la lumière devient dorée et un son grave, comme une cloche lointaine, se répète. Tu as environ 30 secondes pour la trouver avant qu'elle te trouve.
- **Description** [PROPOSÉ] : de loin, on dirait **un grand cerf noir** de 6 m. De près, son corps est **couvert de visages d'animaux** (loup, chouette, crapaud, chèvre, rat…) qui dorment sous la peau. Quand le combat commence, **ils ouvrent tous les yeux en même temps**. À la place de la tête, **un masque blanc lisse** avec des **bois immenses** d'où pendent de longs rubans de lumière.
- **Le combat : elle change de forme** [PROPOSÉ] : à chaque tiers de sa Vie, un visage prend le dessus et **tout son corps change** :
  - **Phase 1, la bête** : elle charge comme un cerf (440 de dégâts) et frappe avec ses bois.
  - **Phase 2, l'oiseau** : elle se couvre de plumes, s'envole bas et pique (490 de dégâts), et ses cris te font tomber.
  - **Phase 3, la vraie forme** : le corps tombe comme une peau vide, et il reste **le masque qui flotte**, avec les rubans de lumière qui fouettent tout autour (3 × 220 de dégâts) et des rayons des yeux du masque (540 de dégâts).
- **Stats** : Vie 9 000, Attaque 245, Défense 100 (rang « boss en plus »). [PROPOSÉ] (section 10.10)
- **Si tu meurs ou si tu t'éloignes trop**, elle **disparaît** et tu ne sais pas quand tu vas la revoir. C'est ça qui rend la rencontre forte.
- **Ce que tu gagnes** (toujours, en entier) [PROPOSÉ] :
  - **Thousandface Mask**, case Visage, **Légendaire**, une seule pièce dans le jeu : Vie +80, Attaque +12 %, Vit +8 %. **Son effet** : toutes les 20 secondes, ton prochain coup prend un effet au hasard (gel, saignement, étourdissement ou vol de vie).
  - **Shifting Thread** (Légendaire) : 3. Sa couleur change selon l'angle. Il sert à une pièce légendaire à écrire avec la section 13.
  - Si tu la retues un jour (une autre rencontre à 0,01 %), tu gagnes 3 autres fils changeants et un **minéral d'enchantement Pur** au hasard (section 12.6), pas un deuxième masque.
- **Pour Claude Code** : le modèle est le plus beau du jeu, mais toujours dans le look PS2 (textures peintes, peu de polygones). Les visages sont dans la texture, avec des yeux qui s'ouvrent par une petite animation de texture.

#### The Mega Tree — le boss, c'est l'arbre (difficulté 66) [DÉCIDÉ] l'idée, le nom, les 120 m et le combat en grimpant des racines jusqu'au cœur d'ambre ; [PROPOSÉ] le détail
- **L'idée** [DÉCIDÉ] Patrick (14 déc.) : **le grand arbre devient lui-même le boss.**
- **L'arbre** [DÉCIDÉ] Patrick (14 déc.) pour les **120 m** ; [PROPOSÉ] le reste : juste au sud du Blood Quarter, au bout de la Random Forest. Un arbre de **120 m** de haut, le tronc large comme une maison, l'**écorce gris argent** (#8A8C88), de la **sève ambre** (#E0A030) qui brille dans les fentes, des feuilles vert foncé et or. Il est **planté** : il ne marche jamais (c'est ce qui le sépare de The Walking Tree du Blood Quarter). Il ne ressemble à l'arbre d'aucun jeu connu (section 00).
- **Le combat se fait sur l'arbre** [DÉCIDÉ] Patrick (14 déc.) : tu grimpes des racines jusqu'au cœur d'ambre. L'arène, c'est lui. Trois phases, en montant.
  - **Phase 1, les racines** : les racines sortent du sol et frappent (285 de dégâts), ou t'attrapent (tu te débats). Trois **nœuds d'ambre** brillent sur les racines : tu les casses, et l'arbre se penche, ce qui ouvre un chemin sur son tronc.
  - **Phase 2, le tronc** : tu montes le tronc par les branches et l'écorce. Les branches balaient (330 de dégâts), il **secoue** tout l'arbre (tu dois t'agripper), et il fait tomber des **cosses** qui éclatent en petites pousses qui t'attaquent.
  - **Phase 3, la couronne** : en haut, dans un creux du tronc, son **cœur d'ambre** bat. Les feuilles tombent autour, la sève coule et colle (tu ralentis). Tu frappes le cœur jusqu'à ce qu'il casse.
- **Stats** : Vie 7 100, Attaque 220, Défense 90 (rang très rare). [PROPOSÉ] (section 10.10)
- **Une seule fois** : quand tu le bats, l'arbre ne meurt pas ; il **se rendort**, ses feuilles deviennent toutes dorées, et il reste comme repère. Il ne revient pas en combat.
- **Ce que tu gagnes** : **Mega Tree Amber** (Légendaire) : 2, et **écorce argentée** : 6. Un feu de camp gratuit au pied sert de point de sauvegarde.
- **Pour Claude Code** : l'arbre est un gros modèle fixe avec des zones qui bougent (racines, branches). Tester les prises sur le tronc, les sauts entre branches et les chutes une par une, pour qu'on ne reste jamais coincé.

### 7.14 The Underground, la grotte de cristal (nouveau, 22 à 38 [DÉCIDÉ])

**En une phrase** : **une grotte avec des cristaux**, sous la chaîne de montagnes. [DÉCIDÉ] Ses **3 entrées** sont les 3 trous de grotte autour de Glimmerhollow (on y entre par les grottes [DÉCIDÉ] Patrick (14 déc.)). **Ce sont 3 entrées très différentes qui t'amènent à 3 endroits différents** [DÉCIDÉ] Patrick (14 déc.) : **chacune arrive près d'un des 3 villages** [DÉCIDÉ] Patrick (14 déc.). [PROPOSÉ] : la vieille mine avec des rails (le trou du milieu, par ta grotte) arrive près de **Candlemoss**, en haut ; la grotte de cristaux (l'ouest) près de **Drip End**, au milieu ; le tunnel des racines géantes (l'est) près de **Grubhollow**, au fond. Les 3 looks (mine, cristaux, racines) sont [DÉCIDÉ] Patrick (14 déc.). **Les 3 chemins sont tous reliés au final** [DÉCIDÉ] Patrick (14 déc.) : ils finissent par se rejoindre dans The Underground. [PROPOSÉ] Ils se rejoignent dans une grande caverne au fond, sous les 3 villages. **Le boss du Underground est là où les 3 chemins se rejoignent, et c'est un combo des trois** [DÉCIDÉ] Patrick (14 déc.) : sa salle mélange les cristaux, les rails de mine et les racines géantes, et **on ne peut pas sortir de la vallée par là**. [DÉCIDÉ]

**Les créatures : des rats mineurs, et ce qui vit en dessous** [DÉCIDÉ] Patrick (14 déc.). Des **rats mineurs** creusent la montagne, et plus bas vivent d'autres bêtes. Le biome est **grand**, et **plus tu descends, plus c'est dur**. [DÉCIDÉ] Partout, tu trouves des **minéraux** qui ont chacun **leur spécialité**, et **les meilleurs sont au fond** ; ils servent d'**enchantements** sur tes armes et tes vêtements (section 12.6). [DÉCIDÉ]

**Les étages** [PROPOSÉ] (en descendant ; ici, **la difficulté monte vraiment** [DÉCIDÉ]) : en haut (22-27), **les galeries des rats**, des tunnels étayés de bois, des rails, des lanternes volées, des tas de cailloux. Au milieu (28-33), **les grandes cavernes de cristal**, des salles immenses où les cristaux font la seule lumière. Tout en bas (34-38), **les puits noirs**, des gouffres sans fond, de l'eau qui goutte et des bêtes qu'on entend avant de les voir.

**Le look** [PROPOSÉ] : roche brun-noir (#2E2620), cristaux de toutes les couleurs selon le minéral (rouge braise, bleu glace, vert, violet), poussière dans les rayons de lanterne. Plus tu descends, plus c'est noir et moins il y a de lanternes des rats. Look PS2 : brouillard noir, cristaux en couleur émissive simple.

**Les créatures** [PROPOSÉ] :
- **Miner Rat**, commun, 22 à 30 : un rat debout, gros comme un chien, un casque de fer cabossé avec une chandelle dessus, une pioche, un sac de cailloux. Ils creusent en bande et t'attaquent en groupe : coup de pioche (50 de dégâts), ils te lancent des cailloux (27 de dégâts). Si tu fais trop de bruit, toute la galerie arrive.
- **Rat Foreman**, plus rare, 28 à 34 : un gros rat avec un fouet et un tablier de cuir. Il fait travailler les autres. Il lance des **pots de poudre noire** qui explosent (120 de dégâts, zone) et rend les rats autour plus rapides tant qu'il est debout.
- **Crystal Crawler**, commun, 30 à 36 : une bête entre l'araignée et le crabe, avec un **gros cristal à la place du dos**. Il se cache dans les murs de cristal. Pinces (68 de dégâts) ; son cristal éclate en éclats quand il meurt (57 de dégâts, zone).
- **Deep Borer**, commun, 32 à 38 : un ver aveugle de 3 m qui **sort des murs** et y retourne. Tu l'entends gratter avant qu'il sorte.
- **Le Great Borer** (*the Great Borer*), mini-boss, 40 : un ver énorme, de la taille d'un tunnel. **Il est là où les 3 chemins se rejoignent, et c'est un combo des trois** [DÉCIDÉ] Patrick (14 déc.). **Sa salle** [DÉCIDÉ] Patrick (14 déc.) l'idée : une grande caverne qui mélange les trois entrées, avec des colonnes de cristal, de vieux rails et des wagons tordus, et des racines géantes qui pendent du plafond. **Le boss lui-même** [PROPOSÉ] : des cristaux qui poussent sur son dos, des bouts de rails et de wagons pris dans sa peau, et des racines enroulées autour de lui. Sa bouche est un cercle de dents de pierre qui tourne. Il creuse autour de toi pendant le combat, ce qui change la salle. [PROPOSÉ] Ses attaques suivent les trois : **pluie de cristaux** (des éclats tombent du plafond), **charge sur les rails** (il fonce dans un tunnel de mine et ressort ailleurs), et **racines** (des racines sortent du sol et te retiennent 2 s). Stats : Vie 2 700, Attaque 120, Défense 55. Tu le bats, c'est tout.

**Les rats d'ailleurs** : les rats géants des égouts de la ville (5.x, 3 à 10) sont d'autres bêtes, des petits ennemis de décor. Jory Slate, « the Cellar Rat », est un humain : c'est juste son surnom.

**Les matériaux** [PROPOSÉ] : **cuir de Miner Rat** (Commun), **Crystal Thread** (Rare, sur les rampeurs), et **tous les minéraux d'enchantement** (section 12.6).

**À écrire** [À DÉCIDER] : la faction, le bâtiment à acheter et la maison de linge.

**La première salle et les Ember Crystals** [DÉCIDÉ] la mission du garde ; [PROPOSÉ] le détail : derrière ta grotte (le trou du milieu), une **première salle** basse, à l'écart du reste du biome. Des **Ember Crystals** poussent dans la roche : rouge-orangé (#C2471E), ils brillent doucement dans le noir et **gardent la chaleur**. Il en faut **3** pour la pièce du garde (section 8.2). C'est le seul coin facile de l'Underground : **quelques bêtes faibles (difficulté 5 à 10)** [défaut], pour qu'on puisse y aller au début du jeu. Plus loin, c'est le vrai biome (22 à 38). Plus tard, les cristaux servent aussi de matériau de couture contre le froid [PROPOSÉ].

---

## 8. Les personnages

**Trois camps s'opposent : toi et ton culte, le roi et sa Garde, et les factions et les gangs qui tiennent chacun un coin du royaume.** [DÉCIDÉ dans le scénario]

Règles de modélisation pour tous les humains (section 16.6) : proportions **normales**, hauteur de référence **1,83 m** pour un homme adulte, base **Quaternius Universal Base Characters** (CC0) avec ses animations, low poly à facettes, **visages peints** sur la texture façon PS2 (pas de normal map). [DÉCIDÉ] Les nains et les goblins sont la même base, raccourcie.

Chaque fiche donne : **qui c'est**, **le look** (de la tête aux pieds, avec les couleurs), **la silhouette** (ce qu'on reconnaît de loin), **la personnalité et la voix**, **le rôle dans le jeu**, et **où on le trouve**.

---

### 8.1 Toi, le héros [DÉCIDÉ]

- **Qui c'est** : toi, en fiction. Le nom est **choisi par le joueur**. Il en a marre de l'hiver et de sa job, et il descend vers le sud, seul. C'est **le fondateur de SDF**. **Pas de parents dans le jeu.** [DÉCIDÉ]
- **Il ne parle jamais.** [DÉCIDÉ] Il répond par des **gestes** : un haussement d'épaules, un sourire en coin, une tuque qu'il te lance. Ce sont les autres qui parlent autour de lui. Les gardes l'appellent **« the Ragstitch »**. [PROPOSÉ]
- **Le look** [PROPOSÉ] : un homme d'environ 30 ans, 1,83 m, mince mais solide. Visage **fatigué** : cernes, barbe de quelques jours brun foncé (#3A2A20), cheveux bruns en bataille qui dépassent de la tuque, **yeux gris** (#7A8088). Peau claire, un peu rougie par le froid. Ses mains ont des petites coupures (aiguilles, ciseaux).
- **Sa tenue de départ** : un **Grey Wool Hoodie** (#6E6A66) troué au coude, des **Jute Shorts** beige (#B09A70) trop grands, tenus par une corde, des **Holey Shoes** (des espadrilles du vieux monde, semelle qui bâille). Pas de tuque. Rien dans les mains. C'est volontairement misérable : « un gars en Jute Shorts » (démo).
- **La silhouette** : elle change avec le gear. C'est **le gear qu'on voit**, pas le personnage : chaque pièce portée s'affiche sur lui (section 13.0).
- **Ses gestes (animations à faire)** :

| Geste | Quand | Ce qu'il veut dire |
|---|---|---|
| Hausser les épaules | On lui pose une question | « Je sais pas » / « Pis? » |
| Sourire en coin | Une vente, une recrue, une victoire | « Ça marche » |
| Frotter le pouce contre les doigts | On lui demande pourquoi il est là | « L'argent » |
| Pointer du doigt | On lui demande où il va | La direction (la montagne, le château) |
| Ouvrir la main, paume en l'air | Une vente | « Paye » |
| Lancer une tuque | Il recrute quelqu'un | « Tiens, t'en es » |
| Poser la main sur la poitrine (sur le logo) | Une réunion, un membre jumpé | « On est ensemble » |
| Hocher la tête lentement | Il accepte un marché | « OK » |

---

### 8.2 Les alliés

#### Les cinq premiers membres [PROPOSÉ] — chacun montre une des 5 jobs [DÉCIDÉ]

Les membres portent **ce que tu leur couds**. Au départ, ils portent leurs vêtements à eux (décrits ici). Une fois membres, ils gardent un détail à eux (indiqué en gras) par-dessus le SDF.

**Tobin** — Vendeur, puis bras droit
- **Qui** : un paysan du Low. **« Toute ma vie en Grey Wool. »** Ton tout premier membre (scène 2). C'est lui qui **lit SDF Fulfilled à voix haute** aux réunions, parce que le héros ne parle pas.
- **Look** : la cinquantaine, trapu, ventre rond, visage rouge et rond, **moustache grise épaisse**, crâne dégarni avec une couronne de cheveux gris. Habits de Grey Wool (#6E6A66) usés partout, rapiécés avec d'autres gris. **Un crayon derrière l'oreille** (il compte les ventes). Mains énormes.
- **Silhouette** : petit et large, il se dandine.
- **Voix** : grave, lente, pince-sans-rire. Il parle beaucoup. Il est fier de toi comme un vieil oncle.

**Mirela** — Couturière
- **Qui** : une ancienne couturière de la High Street, **qui s'est fait voler ses designs par les riches**.
- **Look** : la quarantaine, grande et maigre, **cheveux noirs** avec une **mèche blanche** sur le devant, tirés en chignon serré traversé par **deux aiguilles à tricoter**. Lunettes rondes sur une chaînette. Une ancienne robe noire élégante de la High Street, usée aux coudes et reprisée avec soin. **Un ruban à mesurer** toujours autour du cou, **une pelote d'épingles au poignet**.
- **Silhouette** : droite, élégante, les épaules hautes.
- **Voix** : sèche, précise, critique. « Tes coutures sont croches. » Elle déteste les riches de la High Street.

**Kester** — Voleur
- **Qui** : **un ti-cul du Low, rapide et sans peur.** Il te donne **la pièce trouée** quand il entre dans le culte : l'Undercroft t'est ouvert. [DÉCIDÉ]
- **Look** : environ 15 ans (jamais de contenu déplacé : c'est un gamin débrouillard), petit et maigre, **cheveux roux** coupés n'importe comment, taches de rousseur, une **dent cassée** devant. Une casquette du vieux monde à l'envers, un manteau d'adulte trop grand aux manches roulées, des espadrilles dépareillées. **Une pièce trouée** à un lacet autour du cou.
- **Silhouette** : petit, toujours en mouvement, accroupi ou perché.
- **Voix** : rapide, moqueuse. « Touche à rien que t'as pas payé. Sauf si personne regarde. »

**Nell** — Recruteuse
- **Qui** : **une vieille dame qui connaît tout le monde au marché.**
- **Look** : 75 ans, toute petite et ronde, **cheveux blancs** sous un **foulard fleuri** noué sous le menton, joues rouges, **yeux plissés** qui rient. Plusieurs couches de châles et de gilets de couleurs passées, un **panier d'osier** au bras plein de tricots. Une canne qu'elle n'utilise jamais pour marcher, seulement pour pointer.
- **Silhouette** : petite boule de châles avec un panier.
- **Voix** : douce et bavarde, elle connaît le nom de tout le monde et tous les potins. Elle appelle le héros « mon grand ».

**Brannoc** — Chauffeur
- **Qui** : **un ancien soldat de la Garde qui a sacré son camp.** **Il a perdu son char** [DÉCIDÉ] Patrick (14 déc.) : plus personne ne conduit de char dans le jeu. **Il fait ses livraisons sur une monture**, comme tout le monde [DÉCIDÉ] Patrick (14 déc.).
- **Look** : la quarantaine, très grand (1,95 m), épaules larges, **crâne rasé**, une **barbe noire courte**, une **cicatrice de brûlure** sur le cou (un choc de Shock Lance). Il porte encore **le plastron gris de la Garde**, mais il a **gratté les armes du roi** dessus avec un couteau. Gants de cuir. Toujours de l'huile sur les mains.
- **Sa monture** [PROPOSÉ] : **une Lantern Mule**, la plus calme des 7 (section 3.8), avec un bât de jute chargé de caisses et le logo SDF peint à la main sur une planche du bât.
- **Silhouette** : grand mur, bras croisés.
- **Voix** : peu de mots, voix basse. Il connaît la Garde de l'intérieur : il sait quand Berry passe.

#### Old Moss [DÉCIDÉ, démo]
Décrit à la [section 7.1](#71-blackwood-difficulté-3-à-15). Il devient **le sage du culte**. Il connaît le secret du roi. Aux réunions, il est **assis dehors, la tête penchée dans la fenêtre, trop gros pour la porte** (scène 7).

#### Les nains d'Ironroot Hold [DÉCIDÉ, démo]

**Thane Gorrim** — le chef d'Ironroot
- **Qui** : le roi des nains d'Ironroot. Il garde la porte. **Pour le faire entrer dans le culte : le Glowcap Hood** (démo), cousu avec le feutre repris aux goblins. Son perk : **Ironroot forge tes armes Rares et plus**, dont les Rune knuckles. [DÉCIDÉ, démo] Il te forge **le Gorrim's Hammer** (section 12). On ne peut pas l'attaquer. [PROPOSÉ]
- **Look** : un nain de **1,35 m**, aussi large que haut, **barbe rousse grisonnante** tressée en **trois grosses nattes** attachées par des anneaux de fer, **sourcils énormes**, nez cassé, un œil plus fermé que l'autre. Armure de **plaques de fer noirci** gravées de runes, **casque à cornes courtes** (deux cornes de bouc), une **cape de fourrure brune**. Un **grand marteau** sur l'épaule. Une fois dans le culte : le **Glowcap Hood** violet (#6A3A9A) sur la tête, par-dessus le casque, ce qui le rend un peu ridicule, et il s'en fout.
- **Voix** : très forte, rocailleuse, il crie tout. « Halte, le grand. C'est Ironroot ici. La porte ne s'ouvre pas pour des guenilles. » (démo)

**Varn the Smith** [DÉCIDÉ, démo]
- **Qui** : le forgeron d'Ironroot. Il forge les armes Rares et plus. Il **refond le Khemdeck Metal** et **reforge les armes khemdeck**. Au Whitepeak Lodge, il forge pour toi sur place. [DÉCIDÉ dans le scénario]
- **Look** : un nain **chauve** au crâne couvert de petites brûlures, **barbe noire courte** roussie au bout, **bras énormes** nus et luisants de sueur, tablier de **cuir épais brun** (#4A2E1A) couvert de trous de brûlure, gros gants. Des **lunettes de forge** relevées sur le front. Toujours un marteau à la main.
- **Voix** : il parle peu, il grogne. Il juge le métal en le mordant.

**Dagny** — l'apprentie naine
- **Qui** : une jeune naine, l'**apprentie** de Varn. Elle a une **forge sur roues** au marché du Low et **forge les armes de base** (Communes et Peu communes). C'est elle qui te forge **ta première arme**. [PROPOSÉ]
- **Look** : 1,25 m, **cheveux blonds en deux tresses** remontées en couronne, **taches de suie** sur les joues, des **taches de rousseur**, une **barbe courte et fine** (les naines en ont), tablier de cuir trop grand pour elle, manches retroussées, une **clé à molette** à la ceinture. Sa forge sur roues : une charrette en fer avec une petite cheminée qui fume, une enclume attachée, des outils qui pendent.
- **Voix** : directe, un peu snob envers les humains. « Les nains forgent, les autres payent. C'est comme ça depuis toujours. »

#### Les gnomes de Hollowstep (*the Gnomes of Hollowstep*) [DÉCIDÉ] il y a des gnomes et leur look ; [PROPOSÉ] tout le reste

- **Le look de tous les gnomes** [DÉCIDÉ] Patrick (14 déc.) : **ils ressemblent à l'image de référence de Patrick**, `sdf-kingdom/ref_gnome_2026-12-14.png`. Un **petit gnome de jardin trapu et rond**, un **grand bonnet rouge pointu** qui tombe un peu sur le côté, une **grosse barbe blanche** bien fournie, des **petites lunettes rondes** sur un gros nez, des **oreilles pointues**, une **tunique et un pantalon rouges** avec une **ceinture brune**, et des **grosses bottes noires**. Les mains et les pieds sont gros pour le corps. Le rendu est **low-poly arrondi, look PS2**, avec des couleurs franches qui ressortent dans la nuit bleue. **C'est la base de tous les gnomes du jeu**, ceux de Hollowstep et ceux des îles. Les deux looks gardent leur différence [DÉCIDÉ] Patrick (14 déc.) : à Hollowstep, **on voit leurs yeux** derrière les petites lunettes ; chez les gnomes des îles, le bonnet et la barbe **cachent les yeux** (section 7.9). Les variantes (couleur du bonnet délavée, plumes, pipe, robe) se posent par-dessus cette base [PROPOSÉ].
- **Qui** : un petit peuple de **60 à 70 cm**, qui vit **avec les champignons géants de Glimmerhollow**, dans un village bien caché : **Hollowstep** (dans un cercle de champignons morts ; on entre par une tige tombée et creuse). Ils parlent aux champignons, ramassent les restes du vieux monde (fils, piles, bouts d'écran) et les rafistolent. **Ce ne sont pas des nains** : ils ne forgent rien, ils ont peur du feu, et ils ne vont jamais sous la montagne. Les nains les trouvent inutiles ; les gnomes trouvent les nains bruyants.
- **Hollowstep** : des maisons creusées dans les **tiges de vieux champignons morts**, avec des **portes rondes**, des échelles de bois, des escaliers en spirale autour des tiges et des lanternes faites de **petits champignons qui brillent**. Un pont de cordes relie les chapeaux.
- **Ce qu'ils font dans le jeu** :
  - **Ils sont la porte vers les champignons** : c'est le Old Bram qui te dit que l'Elder Ring ne veut pas d'argent, mais du compost (section 7.3), et quand The Old Cap va sortir.
  - **Les goblins les volent** : le tas du Pocket King (section 7.1) est plein de choses de Hollowstep. Prendre la faction goblin et leur **rendre leurs choses** fait monter leur trust.
  - **Ils entrent dans le culte** comme des passants (barre pour rejoindre, section 4), mais ils veulent des pièces **à leur taille** : le patron **« taille gnome »** (moitié du tissu, Style ×1,2 pour eux). Ils sont de **bons couturiers** (+10 % de qualité, ils ont de petits doigts) et de **mauvais chauffeurs** (ils touchent mal les pédales : -25 %, section 4.5.1).
  - **On ne peut pas les attaquer.**
- **Le look PS2** : environ **600 triangles** chacun, une **tête énorme** (un tiers de leur taille), un gros nez rond, des yeux ronds qui brillent un peu dans le noir. Des **chapeaux pointus faits de chapeaux de champignon séchés** (mauve #6A3A9A, rapiécés avec du tissu du vieux monde), des vestes de **toile de sac** brune, des **ceintures de fils électriques**, des **lunettes faites de fonds de bouteille**. Textures peintes à la main, couleurs un peu passées.

**Old Bram Tullow** — le doyen de Hollowstep
- **Look** : 70 cm, très vieux et courbé, une **barbe blanche jusqu'aux pieds**, tressée avec de la **mousse** et de **petits champignons qui brillent**. Un chapeau pointu si haut qu'il plie au milieu. Un bâton avec un **éclat de cristal** violet au bout.
- **Voix** : douce et lente, il chuchote, il rit tout seul. « Les champignons ne dorment pas, le grand. Ils écoutent. »

**Nettle** — la jeune gnome qui veut voir le monde
- **Look** : 60 cm, des **cheveux roux en pétard**, des taches de rousseur, une **salopette de jute** trop grande, une **loupe** et un tournevis à la ceinture, un sac plein de fils et de piles.
- **Ce qu'elle fait** : elle descend au **marché du Low** une fois par semaine. Elle vend des **Crystal Shards** (pour que Varn forge à 110 %, section 12.1) et elle répare tes machines à coudre (les pièces fines). C'est **la première gnome qui veut porter SDF** : elle est la porte d'entrée de Hollowstep dans le culte.
- **Voix** : rapide, curieuse, elle pose trois questions à la fois. « C'est quoi, ce logo? Ça brille dans le noir? Tu peux en faire un petit? »

#### Master Quill — le commis du Land Office [PROPOSÉ]
- **Qui** : le commis du **Land Office** (*the Land Office*, la petite boutique d'immobilier). **C'est chez lui que tous les achats se font. Il commente chaque achat. Sarcastique, neutre, il vend à qui paye.**
- **Look** : un homme maigre et sec d'environ 60 ans, **crâne chauve et luisant**, **lunettes en demi-lune** au bout du nez, **favoris gris** longs. Un **costume trois-pièces brun** élimé du vieux monde, des **manchettes de papier** aux poignets, une **plume d'oie** derrière l'oreille et des doigts tachés d'encre. Il ne quitte jamais son **énorme registre** relié de cuir.
- **Le Land Office** : une petite boutique étroite sur la place, des étagères de registres jusqu'au plafond, une seule lampe verte, une cloche sur le comptoir, un **plan de la ville et du royaume** au mur où les lots vendus sont marqués d'une épingle.
- **Voix** : lente, ironique, nasale. Il rit de toi la première fois, puis il signe.

#### Hobb Garrow, le garde de la barrière (*Hobb Garrow, the Gatewarden*) [DÉCIDÉ] le garde, sa mission, son nom et le nom de sa pièce (Ember Coat) ; [PROPOSÉ] le détail

- **Qui c'est** : un Royal Guard, planté **dehors toute la journée** à la barrière du chemin de sortie, au coin sud-est de Glimmerhollow : la seule sortie vers le monde plus vaste. **Ordre du roi : personne de Dunmere ne sort.** Il gèle sous la pluie depuis des semaines. [DÉCIDÉ]
- **Le look** : la cinquantaine, gros, une moustache grise qui pend, le nez rouge. **Du bon équipement** [DÉCIDÉ] : une cuirasse d'acier bien entretenue (#6E737A), une hallebarde, une épée au côté, le tabard gris de la Garde. Par-dessus, une cape de laine **trempée** (#3E3A36) qui ne le réchauffe plus. À ses pieds, un petit brasero que la pluie éteint sans arrêt. Derrière lui, une guérite de planches pourries et une barrière de bois peinte d'un rouge délavé.
- **La silhouette** : une masse voûtée sous la pluie, la hallebarde plantée à côté, les épaules qui tremblent.
- **La personnalité et la voix** : bougon, fatigué, pas méchant. Il claque des dents au milieu de ses phrases. Voix rauque et lente.
- **Le rôle** : il bloque le chemin de sortie jusqu'à sa mission (00.7, étape 1). **On ne peut pas le battre ni passer de force** [PROPOSÉ] : ce n'est pas un ennemi. Si tu l'attaques, il te met à terre d'un coup de manche de hallebarde et te dit de revenir avec son manteau.
- **A Piece Against the Cold** [DÉCIDÉ] l'idée ; [PROPOSÉ] le détail :
  1. Il te donne le **patron** du **Ember Coat** : un bout de papier mouillé, dessiné au charbon.
  2. Tu descends dans **la première salle de l'Underground**, derrière ta grotte, et tu prends **3 Ember Crystals** (section 7.14).
  3. Tu trouves **Old Fur** (Commun) dans les bins de Mother Agathe [PROPOSÉ] (à ajouter à ses bins, section 9.5).
  4. Tu **couds le Ember Coat** (le mini-jeu de couture, section 11) et tu le lui donnes. Sa qualité ne change rien : même à 40 %, il le prend. [PROPOSÉ]
- **Ce que ça donne** : **il te laisse passer, pour de bon**. La barrière reste levée et **le monde plus vaste s'ouvre** (00.7, étape 2). [DÉCIDÉ] Ensuite, il porte ton manteau : chaque fois que tu passes, il est là, au chaud, sous la pluie. [PROPOSÉ]
- **Où on le trouve** : à la barrière, jour et nuit.
- **Ses répliques** : section 15.5.

#### Les marchands de la ville [DÉCIDÉ] Patrick (14 déc.) les noms ; [PROPOSÉ] les looks

| Marchand | Qui c'est | Le look |
|---|---|---|
| **Gideon Thrupp**, l'échoppe de machines (*the Machine Stall*) | Un vieux réparateur de machines du vieux monde, gentil et distrait | Petit, voûté, des **loupes** sur des lunettes, une salopette bleue pleine d'huile, des tournevis dans toutes les poches. Son échoppe déborde de **machines à coudre** à pédale et électriques. |
| **Mother Agathe**, le marchand de tissus du vieux monde (*the Old-World Rag Merchant*) | Elle vit dans **une maison toute petite de dehors et énorme en dedans, pleine de linge**. Elle te laisse jouer aux **bins** comme à la roulette, et sonne une cloche quand quelqu'un trouve du rare | Une grosse femme dans **un vieux manteau de laine rapiécé** [PROPOSÉ], **bagues** à tous les doigts, cigarette éteinte au bec, une voix de crieuse. Sa maison : des piles de linge jusqu'au plafond, des bins partout, des lanternes. |
| **Lucan Pell**, le prêteur sur gages (*the Pawnbroker*) | Il achète tes pièces à bas prix et vend le gourdin de départ | Un homme pâle et mou, **cheveux gras** plaqués, une veste de velours, une **loupe d'horloger** à l'œil, il sourit sans montrer ses dents. Derrière des **barreaux**. |
| **La marchande du Low** (sans nom) | Celle qui parle au héros à l'arrivée (scène 1) | Une femme d'âge moyen, foulard, tablier taché, elle vend des légumes. « Là? Bonne chance avec les chiens. » |

---

### 8.3 Le roi, sa Garde et le château [PROPOSÉ, sauf ce qui est marqué]

#### Le roi Merrick Dunmere V — le boss final [DÉCIDÉ] les deux phases

- **Qui** : **le fils de Dunmere IV.** Il a hérité du trône et du Thousand-Hide Cloak de son père, et **c'est lui qui a lancé la Philmore Malediction**, l'idée de son père (section 15.0) [DÉCIDÉ] Patrick (14 déc.). Le Manteau le nourrit de la créativité volée du royaume : c'est ce qui le change en monstre. **S'il lève la malédiction, il redevient un homme ordinaire.** [DÉCIDÉ] Il ne reçoit personne et **parle à la ville par ses crieurs** et ses proclamations affichées. [DÉCIDÉ] plus d'écrans géants ; [PROPOSÉ] les crieurs
- **Le look** : il a l'air d'avoir 60 ans, mais **sa peau est grise et fine comme du papier**, tendue sur les os. Très grand (2 m) et très maigre. **Longs cheveux blancs** raides jusqu'à la taille, une **couronne d'argent noirci** très simple (un anneau avec des pointes). Ses **yeux sont pâles, presque blancs**, avec des cernes violets. Ses mains sont trop longues, les ongles noirs. Il porte des vêtements de roi **gris** (#5A5A60) d'une coupe ancienne, brodés d'argent terni, et une **épée longue** fine.
- **The Thousand-Hide Cloak** : sur son dos, une **cape immense** qui traîne sur 5 m derrière lui. Elle est faite de **centaines de peaux de bêtes cousues ensemble** avec un **fil noir épais**, de toutes les couleurs et de toutes les matières (fourrures, écailles, plumes, cuirs), dont des peaux qu'on reconnaît (un bout de Gloomhound mauve, une Wyrm Scale, une plume de raie). Au col, en guise de capuchon, **une tête de bête** énorme et ancienne, aux yeux fermés. **Le Manteau bouge tout seul, comme s'il respirait.** [DÉCIDÉ dans le scénario] On entend un souffle lent quand il est proche.
- **Ses proclamations** [PROPOSÉ] : de grandes affiches à son portrait, collées par la Garde sur les murs ; des **crieurs** en livrée grise lisent ses mots sur l'estrade de la place, puis dans le Low.
- **Voix** : lente, froide, fatiguée, très polie. Il ne crie jamais, jusqu'à la phase 2.

#### Captain Bristol Berry [DÉCIDÉ] le nom
Décrite à la [section 7.4](#74-dunmere-la-ville-difficulté-1-à-20). Mini-boss de la cour du château. **Si ton trust avec elle est assez haut, elle ne se bat pas : elle t'ouvre la porte.** [PROPOSÉ dans le scénario]

#### Aldric Thorne, le Veneur (*Aldric Thorne, the King's Huntsman*) [DÉCIDÉ] le nom
- **Qui** : **le chasseur du roi. Il traque les créatures très rares pour nourrir le Manteau. Il porte un bout de chaque bête qu'il a tuée.** C'est **ton rival dans tous les biomes**, puis un **mini-boss au château**, dans la salle des trophées. [PROPOSÉ dans le scénario]
- **Le look** : un homme de 40 ans, sec et nerveux, **visage en lame de couteau**, une **barbe noire taillée en pointe**, des **yeux jaunes** de chasseur. Il est **couvert de bouts de bêtes cousus ensemble** : une manche en fourrure de Gloomhound, un col en plume de raie, une épaulière en carapace de crabe, une ceinture de Bleeder Teeth, des **trophées** qui pendent (griffes, crocs, plumes). **Chaque fois qu'il tue une créature très rare, un morceau de plus apparaît sur lui** (la peau de The Pack Mother sur l'épaule après la scène 6). Un **grand arc noir**, un carquois de flèches à plumes rouges, un couteau à dépecer.
- **Dans les biomes** : il **ne se bat pas contre toi** avant le château. Il apparaît quand tu traques une créature très rare. **S'il arrive avant toi, il la tue** et repart avec sa peau. [PROPOSÉ]
- **La course** [PROPOSÉ] : chaque créature très rare a une **horloge du Veneur**. Elle démarre la première fois que tu entres dans le fond de son biome. Si tu ne l'as pas tuée ou fait entrer dans le culte **une fois** dans les **20 jours du jeu** qui suivent, le Veneur la prend : elle compte comme un **morceau** du Manteau (voir la phase 2). La Pack Mother est toujours prise par le Veneur (scène 6). La créature revient ensuite à sa fréquence normale : tu peux toujours la chasser ou la faire entrer plus tard, mais le morceau reste au roi. Elle garde un sens avec la Philmore Malediction : le Veneur nourrit le Manteau (section 15.0).
- **Au château** : difficulté 96, Vie 10 100, Attaque 315, Défense 130 (section 10.10). Il tire des **flèches** (3 à la suite, 380 de dégâts), pose des **pièges à loup** au sol, et **appelle les bêtes** qu'il a empaillées dans la salle des trophées (elles se lèvent, une par morceau qu'il porte).
- **Voix** : sèche, méprisante. « Trop lent, le cousu. Celle-là, c'est pour le roi. »

#### Régent, le Couturier du roi (*Régent, the King's Couturier*) [DÉCIDÉ] le nom
- **Qui** : **le dernier tailleur du château, le seul qui a le droit de coudre la peau des bêtes. Il recoud le Manteau chaque nuit.** C'est **le dernier mini-boss, juste avant le roi**, dans l'**atelier royal**. [PROPOSÉ dans le scénario] C'est ton **reflet** : un tailleur, comme toi, mais au service du roi.
- **Son rôle dans l'histoire** [DÉCIDÉ] Patrick (14 déc.) : **à son atelier, tu reçois surtout tes missions principales**, celles qui mènent à briser la Philmore Malediction. **Il t'apprend juste un peu de couture, pas grand-chose.**
  - **Comment ça tient avec le combat** [PROPOSÉ, à confirmer] : Régent veut briser la malédiction, mais **elle le tient** : il doit recoudre le Manteau chaque nuit. Il te guide en cachette, par la porte des fournisseurs (section 6.6, salle 10). À la fin, la malédiction le force à se battre contre toi ; quand tu le bats, il est libéré et il te laisse passer vers le roi.
- **Le look** : un homme très vieux et très maigre, **voûté presque à angle droit**, avec des **bras trop longs**. Peau jaunâtre, **yeux voilés** (il est presque aveugle et coud au toucher). **Les doigts de sa main droite ont été remplacés par des lames de ciseaux et des aiguilles** en métal. Un **dé à coudre** d'argent sur chaque doigt de la main gauche. Une **robe de soie grise** couverte d'épingles, un **ruban à mesurer** en cuir noir autour du cou comme une écharpe. Des **bobines de fil noir** pendent à sa ceinture.
- **L'atelier royal** : une grande salle avec des **mannequins** qui portent des bouts du Manteau, des **tables couvertes de peaux**, des **fils noirs tendus** partout entre les colonnes comme une toile d'araignée, de grands **ciseaux** de 2 m accrochés au mur.
- **Le combat** : difficulté 98, Vie 10 300, Attaque 320, Défense 130 (section 10.10). Il **coud les mannequins** pour qu'ils se battent pour lui, il lance des **fils** qui t'attachent (2 secondes), il coupe avec ses doigts-ciseaux (4 × 225 de dégâts), et à 30 % de vie il **coud le sol** : des fils sortent du plancher en lignes.
- **Voix** : un murmure. Il te respecte comme tailleur, et il te méprise pour avoir donné du beau à des pauvres.

#### La Garde du roi
Décrite à la [section 7.4](#74-dunmere-la-ville-difficulté-1-à-20) : gardes (armures à visière, lances électriques), drones, chevaliers. [DÉCIDÉ] l'équipement

#### Le combat du château, étape par étape [DÉCIDÉ] la série de gardes et de mini-boss, le défi à n'importe quel moment, les 2 phases ; [PROPOSÉ] le détail

**Le château est immense, sombre, beau et long à traverser** [DÉCIDÉ] : le joueur passe plusieurs zones avant d'arriver au roi. Les zones du tableau sont [PROPOSÉ] (compter environ 1 h à 1 h 30 la première fois). Les photos de référence de Patrick sont arrivées : **elles remplacent les détails du look** (section 5.2, Le château). [DÉCIDÉ]

**Tu peux monter au château n'importe quand. Plus tu y vas tôt, plus c'est presque impossible.** [DÉCIDÉ] Le château est **à la difficulté 100** : les gardes ne deviennent pas plus faciles si tu y vas tôt.

| Étape | Lieu | Ennemis | Notes |
|---|---|---|---|
| 1 | **La grande porte et le pont-levis** | 3 vagues de 6 gardes du roi (difficulté 85) + 4 drones | Une herse de fer noir, un pont-levis au-dessus d'un fossé d'eau noire, une tour de chaque côté. |
| 2 | **La cour** | 2 vagues de 3 chevaliers de la Garde (difficulté 90) | Pavés, fontaine sèche, statues des anciens rois |
| 3 | **La cour, fin** | **Captain Bristol Berry** (difficulté 95 : Vie 10 000, Attaque 310, Défense 130) | **Si son trust est à 70 % ou plus, elle ouvre la porte : pas de combat.** |
| 4 | **Les remparts** | Gardes archers (difficulté 90), du vent fort | Le chemin de ronde sur les murailles : la ville en bas, la mer au loin |
| 5 | **La chapelle royale** | 2 vagues de chevaliers (difficulté 92) | La plus belle salle du jeu : d'immenses **vitraux**, la lumière tombe en rayons de couleur sur le sol |
| 6 | **La salle des trophées** | **Aldric Thorne, le Veneur** + ses bêtes empaillées | Des têtes de bêtes aux murs, une par créature très rare qu'il a prise |
| 7 | **Les cuisines et les cachots** | Gardes de nuit (difficulté 93), chiens du château | Couloirs bas et sombres, des cellules ; un raccourci vers la bibliothèque |
| 8 | **La bibliothèque et la galerie des portraits** | Chevaliers (difficulté 95) | Les portraits de Dunmere IV et de Dunmere V : le même Manteau sur les deux |
| 9 | **L'atelier royal** | **Régent** + mannequins cousus | |
| 10 | **L'escalier de la grande tour** | Les dernières vagues de chevaliers (difficulté 96) | Un escalier en spirale autour d'un vitrail haut de 30 m |
| 11 | **La salle du trône** | **Le roi Merrick Dunmere V**, phase 1. Il est **assis sur son trône** quand tu entres [DÉCIDÉ] Patrick (14 déc.) | Sous une immense **rosace** de vitrail |
| 12 | **Les sous-sols du château** (*the Deep Cellars* [PROPOSÉ]) | **La phase 2** : la salle du trône s'écroule et vous tombez ici, toi et le roi [DÉCIDÉ] Patrick (14 déc.) | Sous le château, plus bas que les cachots. Pas l'Underground. Liés à la malédiction : **plein de vêtements et plein de personnes mortes** [DÉCIDÉ] Patrick (14 déc.) |

- **Les gardes reviennent à chaque essai, mais un mini-boss battu reste battu.** [PROPOSÉ dans le scénario] Il y a un point de sauvegarde après chaque mini-boss, et un à la chapelle royale.
- Le château est **interdit à SDF** après le Rag Edict (50 %) : y entrer en portant le logo donne 3 étoiles d'un coup. [PROPOSÉ]

**Le début** [DÉCIDÉ] Patrick (14 déc.) : quand tu entres dans la salle du trône, **le roi est assis sur son trône**, à la classique. Il se lève, et le combat commence.

**Phase 1 : le roi** [DÉCIDÉ] — il se bat en roi, avec son épée et le Manteau sur le dos.
- Difficulté 100. Vie 15 000, Attaque 345, Défense 135 [PROPOSÉ] (section 10.10). La phase 1 s'arrête à **la moitié de sa vie (7 500)** : c'est là que le Manteau se referme (ligne suivante).
- Attaques : coups d'épée rapides (3 × 310 de dégâts), **le Manteau fouette** (un pan de la cape s'étire et frappe à 6 m, 620 de dégâts), il **s'enroule dans le Manteau** et devient intouchable 3 secondes puis ressort derrière toi, les **vitraux** de la salle s'allument avec son visage et des éclairs gris en sortent (520 de dégâts).
- **Quand sa vie tombe à moitié, le Manteau se referme sur lui. Les vitraux éclatent un par un, et la bête grandit.** [DÉCIDÉ dans le scénario] **Puis la salle du trône s'écroule, et vous tombez tous les deux** dans **les sous-sols du château** (pas l'Underground). [DÉCIDÉ] Patrick (14 déc.) Une courte scène de chute, puis la phase 2 commence en bas.

**Phase 2 : la méga créature, dans les sous-sols du château** [DÉCIDÉ] — **méga créature, mega crazy épeurante.** **L'arène : le cœur de la Philmore Malediction.** [DÉCIDÉ] Patrick (14 déc.) : les sous-sols sont liés à la malédiction. **Ils sont remplis de vêtements et de plein de personnes mortes** : tout ce que le Manteau a pris au royaume finit ici. [PROPOSÉ] Le détail : des montagnes de vêtements cousus de fil noir, des corps à moitié recouverts de tissu, des fils noirs tendus du plafond jusqu'au Manteau, les débris de la salle du trône tombés par-dessus, des morceaux de vitrail qui brillent dans la poussière. **Son look vient du dessin de Patrick** (14 décembre) : un gros corps vert gonflé, une tête ronde à cornes pleine d'yeux, un sourire immense, des tentacules, plein de petits bras. [DÉCIDÉ] Tout le détail est dans la [section 19.2](#192-la-2e-forme-du-roi).
- **Son combat** (les attaques, les phases) reste à écrire [À DÉCIDER] : une proposition est dans la section 19.2. L'ancienne idée de la « Première Bête » est retirée (section 20). [DÉCIDÉ]
- **Chiffres de travail pour tester** [PROPOSÉ] : Vie **20 000 + 2 500 par morceau** (de 1 à 9 morceaux : The Pack Mother en est toujours un), Attaque 360, Défense 135 (section 10.10). Chaque morceau ajoute **une attaque** de la créature d'où il vient (le souffle du Wyrm, la langue de The Toad Mother, la charge du Hollow Rider…).
- **Quand elle tombe, il ne reste qu'un homme ordinaire, maigre et gris, à genoux sur le plancher, et un lambeau de manteau à côté de lui. Le héros le ramasse : le Shred of the Thousand-Hide Cloak** (tissu Mythique). [PROPOSÉ dans le scénario]
- **Le roi battu, le 100 % devient possible. Le château est à toi.** [DÉCIDÉ] le 100 % et le château. Master Quill : « Techniquement, le château n'a plus de propriétaire. Je vais l'écrire à ton nom. »

---

### 8.4 Les chefs de faction

**Battre, racheter ou assimiler le chef, c'est la règle de Patrick.** [DÉCIDÉ] **Prendre une faction te donne son territoire et le bâtiment de son biome.** [PROPOSÉ] **Ça ne te donne pas tous ses gars** : ses membres, tu les assimiles un par un (section 4.5.1). [DÉCIDÉ] **Pour assimiler un chef de race, tu le bats d'abord une fois, puis tu lui donnes sa pièce sacrée** (section 4.5.1). [DÉCIDÉ] Ces chefs sont des **gros boss**, donc des créatures sacrées. [DÉCIDÉ] La dernière colonne est donc leur **pièce sacrée**. Jory Slate est l'exception : un humain de la ville, pas possédé. [PROPOSÉ]

| Faction | Le chef | Où il est décrit | Difficulté | Racheter | Assimiler (la pièce à coudre) |
|---|---|---|---|---|---|
| Les goblins | The Pocket King | 7.1 | 18 | 2 500 $ | Une pièce Épique |
| Les fourmis | The Ant Queen (aussi sacrée) | 7.2 | 46 | 50 morceaux de viande | Une pièce en chitine de ses soldats + l'indice des goblins |
| Les giant mushrooms | The Elder Ring | 7.3 | 30 | 100 sacs de compost | Une nappe de 20 Glowcap felt |
| Les Sharters | Jory Slate, Jory Slate, the Cellar Rat | 7.4 | 16 | 2 500 $ | Des pièces Épiques et plus |
| Les mages nains | Frostmage Haldis | 7.6 | 80 | 95 000 $ + une promesse | Une robe de Frost Fur brodée d'Wyrm Scale (après Gorrim) |
| Le clan Khemdeck | Rusk Khemdeck, Rusk Khemdeck, the Iron Mouth | 7.7 | 72 | 60 000 $ ou un moteur de char | Une veste en Blood Silk doublée de Khemdeck Metal |
| Les Sky Gnomes | Le Bigcap | 7.9 | 92 | 190 000 $ | Un chapeau Légendaire en plume-nuage et Windcloth, plus haut que le sien, qualité 110 % ou plus |

Quand une faction est prise, **ses gars portent du SDF** à leur façon (les goblins : des tuques trop grandes ; les Khemdeck : le logo peint sur leurs plaques ; les Sky Gnomes : le logo cousu sur leur chapeau). Ils viennent à la scène finale (scène 13).

---

### 8.5 Les passants de la ville

Les passants sont **le cœur du culte** (section 4.1). Ils doivent être **variés** et **lisibles** : on doit voir de loin leur classe et s'ils portent du SDF.

| Classe | Où | Le look de base | Ce qui change quand ils entrent dans le culte |
|---|---|---|---|
| **Les pauvres du Low** | Le Low, le marché | **Pauvres mais stylés** [DÉCIDÉ] : des tenues variées faites de bouts du vieux monde, superposées et rapiécées avec soin. Couches chaudes (manteaux, foulards, mitaines), une pièce qui ressort (une veste de cuir, un foulard rouge, un vieux chapeau), chacun son look. Couleurs sombres avec une touche vive. | Une pièce SDF à la fois : d'abord une tuque, puis un hoodie |
| **La classe moyenne** | La place | Vêtements du vieux monde propres mais vieux : denim (#34507A), Corduroy brun, flanelle à carreaux rouge et noir | Une pièce SDF bien visible, qu'ils montrent fièrement |
| **Les riches** | La High Street | Vêtements neufs, coupes ajustées, couleurs vives et claires (crème, bleu ciel, bordeaux), bijoux, chapeaux | Ils résistent longtemps. À 25 %, les boutiques copient ton look (des « faux SDF » avec un logo mal fait) |
| **Les gardes** | Partout | Section 7.4 | Ils n'entrent pas dans le culte (Berry est un cas à part) |

**Variété** : chaque passant est fait d'une **base** (homme, femme, vieux, jeune, gros, mince : 8 bases de la bibliothèque Quaternius) + **une tenue** tirée selon sa classe + **une couleur de peau et de cheveux** au hasard + **un nom** tiré dans la liste (section 4.1). **Les enfants** : quelques-uns dans le Low et sur la place, ils jouent et ne sont jamais ciblés par le combat (on ne peut pas les frapper). [PROPOSÉ]

---

## 9. Les tissus

### 9.1 Les règles des tissus

- **6 niveaux de rareté** : Commun, Peu commun, Rare, Épique, Légendaire, **Mythique** (le 6e). [DÉCIDÉ]
- **Chaque endroit a ses chances de rareté, et c'est progressif : plus l'endroit est difficile, plus tu trouves du rare.** [DÉCIDÉ] Ce n'est pas la distance qui compte, c'est la difficulté de l'endroit (section 3.2). Certains endroits donnent plus de chances de rare, d'autres moins.
- Dans les biomes, chaque créature laisse son tissu, et les créatures des endroits plus difficiles laissent des tissus plus rares (tableau 7.11). Le tableau ci-dessous est la règle à suivre pour tout butin tiré au hasard dans un endroit (caches, coffres, petites créatures). [PROPOSÉ] les chiffres

| Difficulté de l'endroit | Commun | Peu commun | Rare | Épique | Légendaire | Mythique |
|---|---|---|---|---|---|---|
| 1 à 15 (la ville, Blackwood) | 60 % | 30 % | 9 % | 1 % | 0 % | 0 % |
| 15 à 30 (Glimmerhollow, le début du marais) | 35 % | 40 % | 20 % | 5 % | 0 % | 0 % |
| 30 à 50 (le marais, la lande) | 20 % | 35 % | 32 % | 12 % | 1 % | 0 % |
| 50 à 70 (la lande, la neige, le Blood Quarter) | 10 % | 25 % | 38 % | 22 % | 5 % | 0 % |
| 70 à 90 (le Blood Quarter, les Ruins, les îles) | 5 % | 15 % | 35 % | 32 % | 12 % | 1 % |
| 90 et plus (les îles, le haut du Pic, le château) | 0 % | 10 % | 30 % | 38 % | 19 % | 3 % |
- **Plus un tissu est rare, plus il donne de stats, et plus les gens entrent vite dans le culte.** [DÉCIDÉ] la vitesse d'assimilation
- **Les raretés de la démo bougent** : le Gloomfur est Épique dans la démo, il devient Peu commun ici. [DÉCIDÉ dans le scénario]
- **Deux familles de tissus** [PROPOSÉ] :
  - **Les tissus de la ville** (Grey Wool, lin, jute, denim, Corduroy, nylon, polar, flanelle, cuir, soie et cachemire du vieux monde) : on les **achète** ou on les **trouve** (bins de Mother Agathe, ventes de garage). Ils donnent **peu de stats de combat** mais **beaucoup de Style**. Ce sont les tissus de la **vente** et du **culte**.
  - **Les tissus des créatures** (tout le reste) : on les gagne surtout **en tuant des créatures** dans les biomes, et aussi dans **les bins des maisons de linge** de chaque biome (section 9.5). Ils donnent **les stats de combat**. Ce sont les tissus du **gear**. Ils se vendent aussi, plus cher.
- **Le rang de rareté** (pour les formules) : Commun 1, Peu commun 2, Rare 3, Épique 4, Légendaire 5, Mythique 6.
- **Les couleurs de rareté** (contour des icônes, texte du nom, petite lueur au sol quand un tissu tombe) [DÉCIDÉ, démo] :

| Rareté | Couleur | Code |
|---|---|---|
| Commun | Gris clair | #B4B9C0 |
| Peu commun | Vert | #4CC46A |
| Rare | Bleu | #3D8BFF |
| Épique | Violet | #A55CFF |
| Légendaire | Orange | #FF9A2E |
| Mythique | Cyan glacé | #5AD8FF |

### 9.2 Les tissus de la ville [PROPOSÉ] les raretés et les looks, sauf ce qui est marqué

| Tissu (*anglais*) | Rareté | Où | Le look (texture à peindre) | Couleur de base | Style par pièce |
|---|---|---|---|---|---|
| Grey Wool | Commun | Piles de Mother Agathe, bins, chèvres folles | Tricot épais, mailles visibles, bouloches, fibres qui dépassent | #6E6A66 | 2 |
| Lin (*Linen*) [démo] | Commun | Piles de Mother Agathe, bins | Toile fine à trame visible, plis cassés, un peu jaunie | #CDBF9C | 3 |
| Jute | Commun | Piles de Mother Agathe, bins | Toile de sac grossière, grosse trame, fils qui pendent, des lettres de vieux sac imprimées à moitié effacées | #B09A70 | 0 (les Jute Shorts donnent -5 : le monde rit de toi) |
| Old-world Denim [démo] | Peu commun | Bins, ventes de garage | Sergé bleu à diagonales, délavé aux plis, coutures orange | #34507A | 6 |
| Corduroy [démo] | Peu commun | Bins, ventes de garage | Côtes verticales régulières, reflets mats, brun ou vert bouteille | #6A4A2A | 6 |
| Nylon [démo] | Peu commun | Bins | Lisse et brillant, reflets en bandes (reflet d'environnement léger), couleurs vives passées (rouge, bleu électrique, jaune) | #2A4ABA | 7 |
| Polar (*Fleece*) [démo] | Peu commun | Bins | Doux, mat, petites boules de fibre, couleurs pastel ou marine | #3A4A6A | 6 |
| Flanelle (*Flannel*) [démo] | Rare | Bins, ventes de garage | Carreaux (rouge et noir, vert et noir), duvet sur la surface | #8A2A2A | 9 |
| Cuir (*Leather*) [démo] | Rare | Bins, prêteur sur gages | Lisse, craquelé aux plis, coutures surpiquées, brun ou noir | #3A2418 | 10 |
| Old-world Silk | Épique | Bins (rare), Undercroft | Très lisse, reflet nacré, motifs imprimés (fleurs, cachemire) | #8A1A4A | 14 |
| Cachemire (*Cashmere*) | Épique | Bins (rare), Undercroft | Tricot très fin et doux, couleurs crème, camel, gris perle | #C8B49A | 14 |

**Les pièces de style** : n'importe quel **patron** de base peut être cousu dans un tissu de la ville. Ses stats de combat sont faibles :

```
Vie  = 2 (Commun), 6 (Peu commun), 15 (Rare), 30 (Épique)
Déf  = 1 × rang_rareté   (Commun 1, Peu commun 2, Rare 3, Épique 4)
Style = Style du tissu (tableau) × qualité, +5 avec le logo SDF
```

Les 56 pièces nommées de la section 13 sont des **recettes fixes** : un patron + un tissu précis donnent toujours ces stats-là (× la qualité). Quatre d'entre elles sont en tissu de la ville (Linen Scarf, Linen Cape, Jute Shorts, Jute Backpack), plus les pièces de Grey Wool.

### 9.3 Les tissus des créatures

Chaque tissu a une **famille de stats** : le genre de stats que donnent les pièces faites avec. C'est ce qui guide les builds.

| Tissu (*anglais*) | Rareté | Biome | Vient de | Le look (texture à peindre) | Couleur de base | Famille de stats |
|---|---|---|---|---|---|---|
| Gloomfur | Peu commun | Blackwood | Gloomhound | Fourrure longue en mèches pointues, mauve très sombre, pointes plus claires | #2E2440 / pointes #4B3A63 | Vie, un peu de tout |
| Imp hide (peau de diablotin) | Peu commun | Blackwood | Cinder Imp | Cuir fin rouge brique, craquelé comme du charbon, des fentes plus claires | #6A2420 | Attaque, vitesse d'attaque |
| Ant Chitin | Peu commun | The Moor | Fourmis ouvrières et soldats | Plaques dures et luisantes brun-roux, bords plus sombres, reflet d'environnement léger | #6A3A1E | Défense (lourd : -Vitesse) |
| Pack Mother Pelt | Rare | Blackwood | La Pack Mother | Comme le Gloomfur, mais presque noire, avec des mèches grises | #1E1828 | Vie, Défense |
| Glowcap felt [démo] | Rare | Glimmerhollow (et volé par les goblins) | Grands champignons, sorciers goblins | Feutre épais violet, des **points qui brillent** (texture émissive) | #6A3A9A | Défense, vision de nuit |
| Spore Felt | Rare | Glimmerhollow | Sporelings | Feutre mauve pâle tacheté de blanc, duveteux, des spores qui flottent autour (petites particules) | #8A6AA8 | Vie, résistance au poison |
| Bog Brute Leather | Rare | The Moor | Bog Brute | Cuir très épais brun-vert, plis profonds, croûtes de vase séchée | #4A4A2A | Vie, Défense (lourd) |
| Toad Skin | Rare | Marais | Crapauds-bœufs | Peau grumeleuse brun-vert à verrues jaunes, un peu luisante | #4A5A2A | Vie, résistance au poison, marche dans la vase |
| Leech Leather | Rare | Marais | Sangsues géantes | Cuir lisse brun-noir très luisant, rayures orange sale | #2A1E18 | Vol de vie |
| Reed Cloth | Rare | Marais | Coupée dans les touffes de joncs | Joncs tressés vert-jaune serrés, motif de vannerie | #8A8A4A | Résistance au poison, légèreté |
| Eel Skin | Rare | Marais | Anguilles | Peau lisse gris-vert luisante, ventre jaune pâle | #3A4A40 | Vitesse, eau |
| Sailcloth | Rare | La ville (la plage) | Les vieilles voiles des barques pourries de la plage, Mother Agathe | Toile épaisse blanc cassé, rapiécée, taches de sel, coutures de voilier, œillets de laiton | #D8D0B8 | Vitesse, nage, plané |
| Frost Fur | Rare | Neige | Les Mitts | Fourrure blanc-bleu très épaisse, pointes givrées qui brillent un peu | #E0ECF8 | Vie, résistance au froid |
| Elder Felt | Épique | Glimmerhollow | Le Old Cap | Feutre gris argent, épais, avec de petits champignons brodés qui brillent blanc | #A8A8B0 | Vie, résistance au poison |
| Toad Mother Hide | Épique | Marais | La Toad Mother | Peau vert-bronze avec des reflets dorés, grumeleuse, très souple | #5A6A30 | Vie, Vitesse |
| Blood Silk | Épique | Blood Quarter | Nids des corbeaux de sang | Soie fine **rouge sang**, presque translucide, avec des fils plus sombres comme des veines | #8A0A1A | Attaque, critique, vol de vie |
| Blackbark | Épique | Blood Quarter | Arbres noirs | Plaques d'écorce **noires et luisantes** comme de l'obsidienne, cousues sur un fond de cuir, des fissures rouges | #0A0808 / fissures #6A1418 | Défense, Vie |
| Khemdeck Metal | Épique | Blood Quarter | Guerriers Khemdeck (refondu par les nains) | Plaques de métal kaki rivetées, peinture qui s'écaille, rouille, des bouts de lettres du vieux monde | #5A5A3A | Défense, Attaque |
| Cloud Plume | Épique | Îles flottantes | Gnomes planeurs (les plumes de leur chapeau) | Plumes blanc perle à pointes bleu ciel, très légères, elles bougent au vent | #E8E8F0 / pointes #9AC8F0 | Vitesse, chute lente |
| Windcloth | Épique | Îles flottantes | Gnomes souffleurs (leurs robes) | Toile blanche très fine et légère, qui ondule toujours un peu, bordée de fil d'or | #F0ECE0 | Vitesse, Défense |
| Wyrm Scale | Légendaire | Neige | Le Frost Wyrm | Grandes écailles translucides blanc-bleu comme de la glace, reflets nacrés, très dures | #C8E8F8 | Défense, Attaque, VA, froid |
| Elder Wool | Légendaire | Le Pic | Le Peak Elder | Laine blanc argent **très longue et épaisse**, qui brille un peu, des flocons pris dedans | #E8E8F0 | Tout (+% à toutes les stats) |
| Walking Tree Heartwood | Légendaire | Blood Quarter | Le Walking Tree | Bois noir veiné de **rouge qui pulse** lentement (texture émissive animée) | #1A0A0A / veines #FF2A2A | Vie, vol de vie |
| Wind Serpent Plume | Légendaire | Îles flottantes | Le Wind Serpent | Longues plumes blanches, bleu pâle et **dorées**, qui ondulent | #F0F0FF / or #E8C060 | Vitesse, VA |
| Wraith silk [démo] | Mythique | The Moor | Le Hollow Rider | Soie **noire** presque transparente qui **brille en cyan** sur les bords et laisse une traînée (émissive + transparence) | #0E0C14 / lueur #4EC8F0 | Tout, et l'ombre |
| Shred of the Thousand-Hide Cloak | Mythique | Château | Le roi (phase 2) | Un morceau de peaux cousues de fil noir, qui **respire** encore (léger mouvement) | #3A3030 | Le Cloak Fang |

Les tissus **Légendaires des créatures très rares** et les tissus des créatures sacrées sont décrits dans leur fiche (section 7).

### 9.4 Les matériaux (pas des tissus)

Les **armes** se forgent avec des **matériaux**, pas avec des tissus (sauf quelques-unes qui demandent un tissu en plus). [PROPOSÉ]

| Matériau (*anglais*) | Où | Sert à |
|---|---|---|
| Scrap | Ventes de garage, Sharters, goblins | Rusty Knife, Scrap Knuckles, Goblin Hatchet |
| Wood & Nails | Blackwood Timber (on coupe un arbre mort : 2 bois), clous chez Dagny (1 $) | Nail Club, agrandissements de la maison |
| Fer (*Iron*) | Acheté chez Dagny (15 $) ou Varn (12 $) | Plusieurs armes |
| Ironroot Iron | Acheté à Ironroot après Thane Gorrim (80 $) | Ironroot Hammer, Blood Blade |
| Ironroot Crystal | Sorciers goblins (volé aux nains), Ironroot | Rune knuckles |
| Blackwood Timber | Blackwood | Hunting Spear |
| Bog Brute Bone / Sinew | Bog Brute | Bog Axe, Dwarven Crossbow |
| Wingguard Stinger | Fourmis ailées | Queen's Stinger |
| Crystal Shards | Rôdeurs de cristal | (bonus de forge, voir 12.1) |
| Great Cap Wood | Grands champignons | Spore Staff |
| Leech Tooth, Pearl | Sangsues géantes | Reed Sickle ; la perle pour The Toad Mother |
| Ox-Toad Bone | Crapauds-bœufs | Harpon |
| Drone Battery | Drones de la Garde | Shock Lance |
| Everice | Tortues-glaciers, bouches-de-neige, apprentis, spectres de glace | Ice Pick |
| Frozen Heart | Tortues-glaciers | Frost Mace |
| Khemdeck Engine / Parts | Guerriers Khemdeck | Arbalète à moteur, Hache-scie, Nail Gun |
| Bleeder Teeth | Saigneurs | Khemdeck Sawaxe |
| Red Sap | Arbres noirs, saigneurs | Blood Blade ; teinture rouge |
| Dwarf Powder | Ironroot, à the Deep Pint (40 $) | Nail Gun |
| Les boissons des nains (pintes) | The Deep Pint, à Ironroot (20 à 80 $) | Se boivent pour un boost ou un effet fun (section 6.6, 31) |
| Les substances des gnomes (champignons, cristaux, potions, herbe) | The Sleepy Toadstool, à Hollowstep (20 à 120 $), et The Cloudwhiff, à Capstead (25 à 100 $, des trucs du ciel) | **Seuls les gnomes en vendent** [DÉCIDÉ] (section 6.6, 32) |
| Acid Cap | Gnomes illuminés | Deathspitter |
| Elder Horn | Le Peak Elder (tué) | Elder's Axe |
| Hollow Rider's Broken Blade | Le Hollow Rider (à partir de sa 3e réapparition) | Hollow Rider's Blade |
| Octopus Ink | Pieuvres | Teinture noire (11.6) |
| Rune Heart / Runestone | Gnomes montés-cristal, gardiens du sommet | Phare des nuages, Highcairn Refuge |
| Stone Quill | Aigles de pierre | Patrons du sommet (11.2) |
| Rune Page | Apprentis mages nains | Patrons de givre (11.2) |

---

### 9.5 Les bins et les maisons de linge [DÉCIDÉ] l'idée et les formes des maisons, [DÉCIDÉ] Patrick (14 déc.) les noms ; [PROPOSÉ] les chiffres et les cachettes

**L'idée** [DÉCIDÉ] :
- **Dans chaque biome, il y a une maison de linge** : quelqu'un qui ramasse du linge depuis toujours et ne sait plus quoi en faire. **Toute petite de dehors, énorme en dedans**, avec des **piles de vêtements partout** et des **bins** un peu partout.
- **Dedans** [DÉCIDÉ] Patrick (14 déc.) : **un seul étage**, **l'intérieur d'une vieille maison classique**, mais qui a l'air juste grande, avec **un grand plafond haut pour aucune raison**, des **énormes piles de linge** et des **bins un peu partout**. Pas de labyrinthe, pas d'étages. Le détail est à la section 6.6.
- **Un bin, c'est une roulette** : tu paies, ça tourne, tu gagnes un tissu au hasard.
- **Les bins d'un biome ont les tissus de ce biome** : dans la neige, surtout de la fourrure ; en ville, du linge du vieux monde ; etc.
- **Il y a au moins 8 niveaux de bins, et c'est très progressif** : tu restes longtemps au 1er, longtemps au 2e, longtemps au 3e, et **chaque niveau est plus dur à débloquer que le précédent**. Le but : donner envie de tryhard pour avoir le prochain.
- **Les pourcentages sont importants** : chaque niveau doit donner une vraie différence qu'on sent.

#### Les 8 niveaux de bins [PROPOSÉ]

Comment lire le tableau : chaque ligne est un bin. Les colonnes de raretés donnent la chance de sortir cette rareté **à chaque tour**. La dernière colonne additionne les chances d'avoir **Rare ou mieux** : c'est le chiffre qui montre la progression.

| Niveau | Nom (*anglais*) | Prix d'un tour | Commun | Peu commun | Rare | Épique | Légendaire | Mythique | Rare ou mieux |
|---|---|---|---|---|---|---|---|---|---|
| 1 | Rag Bin | 3 $ | 80 % | 18 % | 2 % | 0 % | 0 % | 0 % | **2 %** |
| 2 | Wool Bin | 10 $ | 62 % | 31 % | 6 % | 1 % | 0 % | 0 % | **7 %** |
| 3 | Deep Bin | 30 $ | 45 % | 40 % | 12 % | 3 % | 0 % | 0 % | **15 %** |
| 4 | Stitched Bin | 90 $ | 28 % | 45 % | 21 % | 6 % | 0 % | 0 % | **27 %** |
| 5 | Leather Bin | 250 $ | 12 % | 40 % | 34 % | 13 % | 1 % | 0 % | **48 %** |
| 6 | Black Bin | 700 $ | 0 % | 30 % | 43 % | 23 % | 4 % | 0 % | **70 %** |
| 7 | Gilded Bin | 2 000 $ | 0 % | 12 % | 42 % | 36 % | 10 % | 0 % | **88 %** |
| 8 | King's Bin | 6 000 $ | 0 % | 0 % | 35,5 % | 44 % | 20 % | 0,5 % | **100 %** |

- En mots simples : au bin 1, tu sors du Rare **1 fois sur 50**. Au bin 4, **1 fois sur 4**. Au bin 6, presque **3 fois sur 4**. Au bin 8, **jamais de Commun ni de Peu commun**, et une Mythique **1 fois sur 200**.
- La Mythique sort seulement du King's Bin, et très rarement. C'est voulu : la Mythique reste rare (section 9.1).
- Les tissus uniques des boss et des créatures sacrées (ex. : Wraith silk, Shred of the Thousand-Hide Cloak) **ne sortent jamais d'un bin** : il faut les tuer.

#### Débloquer les bins : de plus en plus dur [PROPOSÉ]

Un **tour** = un bin ouvert, n'importe lequel, dans n'importe quelle maison. Pour débloquer un niveau, il faut **les trois conditions** de la ligne.

| Niveau | Niveau du joueur | Tours au total | Autre condition | En jouant normalement |
|---|---|---|---|---|
| 1 | 1 | 0 | — | Dès le départ |
| 2 | 4 | 25 | — | Environ 1 h de jeu |
| 3 | 9 | 80 | — | Environ 3 h |
| 4 | 15 | 200 | Avoir sorti 3 tissus Rares d'un bin | Environ 7 h |
| 5 | 22 | 450 | Avoir sorti 5 tissus Épiques d'un bin | Environ 13 h |
| 6 | 30 | 900 | Avoir battu un boss de difficulté 50 ou plus | Environ 22 h |
| 7 | 38 | 1 800 | Avoir sorti 1 tissu Légendaire d'un bin | Environ 35 h |
| 8 | 46 | 3 500 | Avoir battu un boss de difficulté 85 ou plus | Environ 55 h |

L'écart entre deux niveaux **double à peu près chaque fois** (25, puis 55, 120, 250, 450, 900, 1 700 tours de plus). Le menu des bins montre toujours **le prochain niveau, barré, avec ce qu'il manque** (ex. : « 312 / 450 tours »), pour donner envie de continuer.

#### Les 12 maisons de linge, une par biome

Chaque maison a **seulement certains niveaux de bins** : les maisons des endroits faciles ont les petits bins, celles des endroits durs ont les gros. Pour jouer au bin 8, il faut aller loin. **Chaque maison est cachée** [DÉCIDÉ] Patrick (14 déc.) : un endroit random, cool, un peu caché ; la trouver est un défi (aucun marqueur). Seule Mother Agathe est facile à trouver : c'est la première. **Les formes des maisons** (colonne « La maison ») sont [DÉCIDÉ] Patrick (14 déc.) pour les 9 premières. Ça suit la règle de la section 9.1 : **plus l'endroit est difficile, meilleure est la rareté**.

| Biome | La personne (*anglais*) | La maison | Ce qu'il y a dans ses bins | Bins | Où elle se cache [PROPOSÉ] |
|---|---|---|---|---|---|
| Dunmere, la ville | **Mother Agathe** : grosse femme en vieux manteau de laine rapiécé [PROPOSÉ], bagues à tous les doigts, une cloche | Une petite maison croche du Low | Linge du vieux monde : denim, velours, nylon, polar, flanelle, cuir, soie, cachemire | 1 à 4 | Au bout d'une ruelle sans nom du Low, la porte sous un escalier |
| Blackwood | **Old Fendle** : un ermite voûté, couvert de mousse, qui parle aux corbeaux | Une porte minuscule dans un tronc noir| Fourrures et peaux de la forêt : Gloomfur, peau de diablotin, fourrure de loup | 1 à 4 | Un tronc noir et creux entouré de corbeaux, loin des sentiers |
| Glimmerhollow | **Nan Mossel** : une gnome de Hollowstep, très vieille, avec des lunettes énormes | Un chapeau de champignon géant| Feutres et soies de champignon, Spore Felt, Glowcap felt | 2 à 5 | Le chapeau d'un champignon géant tombé, au bord d'un ravin |
| The Mire, le marais | **Grisk** : un homme maigre en ciré, toujours mouillé, une lanterne verte | Une Stilt Shack| Cuirs d'eau : Toad Skin, Leech Leather, Reed Cloth | 2 à 5 | Dans les grands joncs ; la nuit, suis les lanternes vertes |
| The Moor, la lande | **Widow Harl** : une grande femme en noir, un châle troué, un rouet | Un moulin en ruine| Laines et cuirs de la lande : Ant Chitin, Bog Brute Leather, laine épaisse | 3 à 6 | Un moulin dans un creux plein de brume ; on entend le rouet avant de le voir |
| The Whitepeaks, la neige | **Grandpa Ulfen** : un colosse barbu, enroulé dans dix fourrures | Une cabane enterrée dans la neige| **Fourrures** surtout : Frost Fur, peaux épaisses, laine de montagne | 4 à 7 | Enterrée sous la neige : on voit seulement une cheminée qui fume |
| The Blood Quarter | **Sister Carmine** : une religieuse en robe rouge sombre, un voile noir | Une petite chapelle rouge| Blood Silk, Blackbark, cuirs rouges des Khemdeck | 5 à 8 | Derrière les fortifications, on y arrive par le toit d'une carcasse de char |
| The Floating Isles | **Master Aubade** : un vieil homme élégant, cape de plumes, voix chantante | Une tour flottante étroite| Cloud Plume, Windcloth, soies dorées | 6 à 8 | Une tour à l'envers sous l'archipel ; on y descend par une échelle de corde depuis un pont |
| The Peak, le Pic | **The Peak Hermit** : on ne voit jamais son visage, une capuche et une voix | Une grotte à mi-hauteur| Un peu de tout, de tous les biomes | 6 à 8 | Une branche de côté d'une grotte de la montée |
| The Underground [PROPOSÉ] | **Old Dunna** : une vieille mineuse aveugle, un casque à lanterne, elle reconnaît les tissus au toucher | Un wagon de mine renversé| Toiles de sacs de mine, cuir de Miner Rat, linge du vieux monde perdu dans les galeries | 2 à 6 | Au bout d'une galerie abandonnée, derrière un Rockslide qu'il faut contourner |
| The Ruins [PROPOSÉ] | **Tess Rivet** : une vieille femme avec un bras mécanique, qui répare les robots pour le plaisir | Un conteneur rouillé| Fil de cuivre, toile maillée, nylon et polyester du vieux monde | 5 à 8 | En haut d'un tas de ferraille dans la ville morte ; il faut grimper |
| The Random Forest [PROPOSÉ] | **The Peddler** : un petit homme sous une hotte de linge plus grande que lui | Une roulotte de bois, sans cheval| Un peu de tout, des biomes d'à côté | 4 à 7 | **Elle change de place chaque jour de jeu**, dans un coin différent de la Random Forest |

- **Le look commun des maisons** [DÉCIDÉ] : toute petite de dehors, énorme en dedans. Dedans, toujours le même modèle : **un seul étage dans une vieille maison classique, un plafond trop haut, d'énormes piles de linge, des bins partout** (section 6.6). Dehors, chaque maison garde sa forme (colonne « La maison »).
- **Pour Claude Code** : les niveaux de bins, leurs chances, leurs conditions et les maisons vont dans `bins.json` (section 18.3), pour qu'on puisse changer les chiffres sans toucher au code.

## 10. Le combat : stats et formules

Tout est [PROPOSÉ], sauf les stats elles-mêmes (Vie, Défense, Attaque, Vitesse, Vitesse d'attaque : [DÉCIDÉ]). Ces chiffres sont des **valeurs de départ** à régler en jouant.

### 10.1 Les stats du joueur

| Stat (*anglais*) | Abréviation | Base du héros | Ce qu'elle fait |
|---|---|---|---|
| Vie (*Health*) | Vie | 100 | Les points de vie. À 0, tu es battu (section 3.5). |
| Défense (*Defense*) | Déf | 0 | Réduit les dégâts reçus (formule 10.3). |
| Attaque (*Attack*) | Att | 0 (l'arme donne l'essentiel) | Les dégâts de base de tes coups. |
| Vitesse (*Speed*) | Vit | 100 % (marche 4 m/s, course 7 m/s) | Vitesse de déplacement. Les % s'additionnent. Minimum 60 %, maximum 160 %. |
| Vitesse d'attaque (*Attack Speed*) | VA | Celle de l'arme (coups par seconde) | Les % des vêtements multiplient la VA de l'arme. |
| Critique (*Crit*) | Crit | 5 % | Chance qu'un coup fasse **× 2**. Maximum 60 %. |
| Vol de vie (*Lifesteal*) | VdV | 0 % | % des dégâts que tu fais qui te reviennent en Vie. Maximum 30 %. |
| Résistance au poison (*Poison Res.*) | RPoi | 0 | Contre le poison des zones et des attaques (10.5). 0 à 100. |
| Résistance au froid (*Cold Res.*) | RFro | 0 | Contre le froid des zones (section 7.6). 0 à 100. |
| Réduction des dégâts (*Damage Reduction*) | Réd | 0 % | % retiré à chaque coup reçu, après la Défense. Maximum 50 %. |
| Style | Style | 0 | Pas une stat de combat : il aide à **vendre** et à **recruter** (section 4). |
| Endurance (*Stamina*) | End | 100 | Se dépense pour rouler, frapper, courir et sauter, puis remonte toute seule (section 10.9). Aucun vêtement n'en donne pour l'instant. [PROPOSÉ] |

**Le niveau du joueur ne donne pas de stats.** Toute ta force vient de **ce que tu portes** et de **ton arme**. [PROPOSÉ] C'est le cœur du jeu : « ce que tu couds, tu le portes ».

### 10.2 Comment on additionne

```
Vie totale   = (100 + somme des Vie des pièces × qualité) × (1 + bonus_%_vie)
Déf totale   = (somme des Déf des pièces × qualité) × (1 + bonus_%_déf)
Att totale   = (Att de l'arme × qualité_arme + somme des Att des pièces × qualité) × (1 + bonus_%_att)
VA réelle    = VA de l'arme × (1 + somme des VA % des pièces)
Vit          = 100 % + somme des Vit % des pièces (bornée 60 % à 160 %)
```

- Les **bonus en %** viennent des sets (section 14), des perks de créatures (« +10 % à toutes tes stats ») et des pièces spéciales (Elder's Hood +5 %). Ils **s'additionnent entre eux** puis multiplient le total.
- « **Toutes tes stats** » = Vie, Déf, Att, Vit (la part au-dessus de 100 %) et VA. Pas le Crit, pas le Vol de vie, pas le Style.

### 10.3 Les dégâts

```
dégâts d'un coup = Att × (multiplicateur du coup) × 100 / (100 + Déf de la cible)
                   × 2 si critique
                   × aléa (0,9 à 1,1)
                   × (1 − Réd de la cible)
```

| Coup | Multiplicateur | Notes |
|---|---|---|
| Coup normal | 100 % | Un clic. Enchaînement de 3 coups : le 3e fait 130 %. |
| Coup chargé | 250 % | Tenir le clic 1 seconde. Casse la garde des chevaliers et des golems. |
| Coup pendant une roulade (fin de roulade) | 120 % | Frapper pendant le relevé de la roulade (section 10.9.2) |
| Attaques des créatures | Indiqué dans chaque fiche (« 150 % ») | % de l'Attaque de la créature |

- **La roulade** (Q) : invincible pendant une partie de la roulade. **Les chiffres sont à la section 10.9.** Elle **passe à travers les orbes** des sorciers goblins (démo). [DÉCIDÉ, démo]
- **Exemple** : Att 50 contre Déf 50 → 50 × 100 / 150 = 33 dégâts.

### 10.4 Les créatures : comment calculer leurs stats

Pour les créatures **communes** (et les gardes), la **difficulté** donne les stats (n = la difficulté, de 1 à 100) :

```
Vie(n)  = 50 + 10 × n
Att(n)  = 4 + 1,6 × n
Déf(n)  = 2 + 1,2 × n
```

| Rareté | Vie | Att | Déf |
|---|---|---|---|
| Commune | × 1 | × 1 | × 1 |
| Plus rare | × 3 | × 1,5 | × 1,25 |
| Gardien de bâtiment, chef de faction, très rare, roi | **Chiffres écrits dans leur fiche** (section 7 et 8), calculés avec **les rangs de la section 10.10** | | |

**La difficulté d'une créature commune** = la difficulté de la zone où elle apparaît, **± 2** au hasard. **La nuit, +5** (section 3.1).

**Repères** : ces chiffres sont réglés pour qu'un joueur qui a **les stats conseillées** de la zone tue une créature commune en **5 à 10 secondes**, survive à **8 à 12 coups** d'une créature commune de la zone, et batte une créature très rare en **1 à 3 minutes**. Un débutant (Vie 110, Déf 5) meurt en **2 coups** de The Pack Mother (section 10.10).

**Les stats conseillées** : c'est ce que montre le bandeau des paliers (section 3.2). Entre deux lignes, on interpole. [PROPOSÉ]

| Difficulté de la zone | Att conseillée | Déf conseillée | Vie conseillée |
|---|---|---|---|
| 1 | 5 à 10 | 2 à 6 | 110 à 130 |
| 15 | 25 à 35 | 30 à 50 | 180 à 230 |
| 30 | 45 à 60 | 60 à 90 | 250 à 330 |
| 50 | 80 à 110 | 90 à 130 | 330 à 450 |
| 70 | 110 à 150 | 120 à 170 | 400 à 550 |
| 95 | 180 à 230 | 180 à 240 | 600 à 850 |

### 10.5 Les effets

| Effet (*anglais*) | Ce que ça fait | Durée de base |
|---|---|---|
| Poison | Perd un **nombre fixe** de Vie par seconde, écrit sur l'attaque (section 10.11). Réduit par la résistance au poison : `dégâts × (1 − RPoi / 100)` | Selon l'attaque |
| Poison de zone (spores, marais) | Une zone a un **niveau de poison** (Glimmerhollow 20 à 40, marais 30 à 50). Si ta RPoi est plus basse : tu perds `(poison − RPoi) × 0,1` de Vie par seconde à Glimmerhollow, et `× 0,15` dans le marais (un nombre fixe : au poison de 40 sans résistance, **4 de Vie par seconde** à Glimmerhollow ; au poison de 50, **7,5** dans le marais) [PROPOSÉ] | Tant que tu es dedans |
| Froid de zone | Section 7.6 : `(froid − RFro) × 0,25` de Vie par seconde dans la neige et le cratère, `× 0,35` sur The Peak (au froid de 40 sans résistance : **10** de Vie par seconde dans la neige, **14** sur The Peak) [PROPOSÉ] | Tant que tu es dedans |
| Saignement (*Bleed*) | Un **nombre fixe** de Vie par seconde, écrit sur l'attaque (section 10.11). Le vol de vie ne marche qu'à moitié pendant | 4 s |
| Brûlure (*Burn*) | Un **nombre fixe** de Vie par seconde, écrit sur l'attaque (section 10.11) | 2 à 3 s |
| Ralenti (*Slow*) | −X % de Vitesse et de VA | 3 s |
| Gel (*Freeze*) | Ne peut plus bouger ni frapper | 1 à 2 s |
| Paralysie (*Shock*) | Ne peut plus bouger ni frapper | 0,5 à 1,5 s |
| Assommé (*Stun*) | Ne peut plus bouger ni frapper | 1 s |
| Défense baissée (*Armor Break*) | −X % de Défense, se cumule (la spore acide des gnomes illuminés : 3 fois au maximum) | 5 à 6 s |
| Agrippé (*Grabbed*) | Retenu : une roulade ou un coup chargé libère | 1 à 2 s |

Les mêmes effets marchent sur les créatures (Queen's Stinger, Frost Mace, etc.). **Les boss** (très rares, chefs, roi) ne peuvent être gelés, paralysés ou assommés que **1 fois toutes les 15 secondes**.

### 10.6 Se soigner [PROPOSÉ]

- **Hors combat** (aucun coup reçu ni donné depuis 6 secondes) : la Vie remonte de **10 de Vie par seconde** (un nombre fixe). [PROPOSÉ]
- **Bandages** : se cousent en **lin** (1 lin = 3 bandages) à n'importe quelle machine. Un bandage rend **80 de Vie** en 2 secondes. Un **gros bandage** (*Thick Bandage*), cousu avec un tissu Rare ou mieux (1 tissu = 2 gros bandages), rend **250 de Vie**. [PROPOSÉ] 5 bandages au maximum sur toi, tous types ensemble. Touche **H**.
- **Le vol de vie** : section 10.1.
- **Old Moss** : son perk fait remonter ta vie plus vite (+5 de Vie par seconde de plus hors combat). Le **Moss Mantle** la fait remonter **même en combat** (+3 de Vie par seconde). [DÉCIDÉ] l'effet, [PROPOSÉ] le chiffre
- **Dans une arène de boss** : 3 soins au maximum, un toutes les 15 secondes, et la Vie ne remonte pas toute seule (section 10.10). [PROPOSÉ]
- **Dans une cabane** (ou ta grotte) : ta Vie remonte au maximum en 3 secondes. [PROPOSÉ] **On ne dort pas dans le jeu, il n'y a pas de lit.** [DÉCIDÉ] Patrick (14 déc.)

### 10.7 Pas de niveau de gear (rappel)

Section 3.3 : **pas de niveau de gear, pas de niveau requis** pour les armes et les vêtements. [DÉCIDÉ] Ta force, ce sont les stats de ce que tu portes et de ton arme, additionnées comme en 10.2.

### 10.8 La qualité dans les stats

**Toutes les stats d'une pièce sont multipliées par sa qualité** (0,8 à 1,2, section 11.4). Une pièce à 120 % est 50 % plus forte qu'une à 80 %. Ça rend la couture importante.

### 10.9 Le mouvement, la roulade et le verrouillage

**L'esprit** [DÉCIDÉ] : SDF Kingdom est un **vrai jeu de combat**, inspiré de **Dark Souls** et d'**Elden Ring**. Les mouvements du personnage comptent beaucoup, pour qu'un combat de boss soit **amusant et pas plat** : on apprend les attaques du boss, on esquive au bon moment, on frappe dans ses ouvertures.

Ce qui est [DÉCIDÉ] : la roulade avec des **images d'invincibilité**, « pas trop longues, pas trop courtes », et le **verrouillage** sur un ennemi. **Tous les chiffres de cette section sont [PROPOSÉ]** : ce sont des valeurs de départ, à régler en jouant. Ils vont tous dans `combat.json` (10.9.8) pour qu'on puisse les changer **sans toucher au code**.

**Le temps se compte en images (*frames*), à 60 images par seconde** : 1 image = 1/60 de seconde = 0,0167 s. La logique du combat tourne à **pas fixe de 60 Hz**, même si l'écran affiche plus ou moins d'images, pour que les fenêtres d'invincibilité soient les mêmes sur tous les ordinateurs.

#### 10.9.1 L'endurance (*Stamina*) [PROPOSÉ]

| Élément | Valeur |
|---|---|
| Endurance maximum | 100 |
| Elle remonte de | 35 par seconde |
| Délai avant qu'elle remonte | 0,5 s (30 images) après la dernière dépense |
| Si elle tombe à 0 (« à bout de souffle ») | Délai de 1,2 s (72 images) avant qu'elle remonte |
| Roulade | 20 (voir la roulade légère et lourde plus bas) |
| Coup normal | Poings et lames courtes 8 ; lances, fouet et armes à distance 10 ; haches et masses 14 |
| Coup chargé | 25 |
| Courir (Shift) | 12 par seconde |
| Sauter | 10 |
| Marcher | 0 |

- **Une action se lance tant que l'endurance est au-dessus de 0.** Si elle coûte plus que ce qui reste, elle se fait quand même et l'endurance tombe à 0. À 0 : pas de roulade, pas de coup, pas de course, jusqu'à ce qu'elle remonte un peu.
- **À l'écran** : une barre **verte** sous la barre de vie, seulement en combat ou si elle n'est pas pleine (section 16.9).

#### 10.9.2 Dodge roll, i-frames

Pendant une partie de la roulade, le héros est **invincible** : les coups passent à travers lui sans rien faire. On appelle ces images les **i-frames** (*invincibility frames*). [DÉCIDÉ] C'est ce qui rend les boss justes : un coup bien esquivé ne touche jamais.

**La roulade normale** (à 60 images par seconde) [PROPOSÉ] :

| Phase | Images | Durée | Ce qui se passe |
|---|---|---|---|
| Démarrage | 1 à 3 | 0,05 s | Le héros se baisse. **Pas encore invincible.** |
| Invincible | 4 à 17 (14 images) | 0,23 s | Les coups passent à travers lui. |
| Fin de la roulade | 18 à 27 | 0,17 s | Il roule encore. **Il peut se faire toucher.** |
| Relevé | 28 à 36 | 0,15 s | Il se relève. Dès l'image 28, on peut **enchaîner** un coup, une autre roulade ou un saut. |
| **Total** | **36 images** | **0,60 s** | Distance : **3,5 m** |

- **Pourquoi ces chiffres** : 14 images, c'est assez pour passer à travers un coup qu'on a bien lu, mais trop court pour rouler au hasard et passer à travers tout. Dans la démo, la roulade était invincible 0,35 s sur 0,5 s (21 images sur 30) : trop généreux pour des boss. Pour tester, rester entre **10 et 18 images** d'invincibilité.
- **La direction** : la roulade part du côté des touches W A S D (par rapport à la caméra, ou autour de la cible si on est verrouillé). Sans touche : un **pas en arrière** (0,40 s, 2 m, 8 images d'invincibilité, 15 d'endurance).
- **Rouler deux fois de suite** : possible dès l'image 28 de la première roulade, s'il reste de l'endurance.
- **La mémoire des touches** (*input buffer*) : un appui sur **Q** ou **clic gauche** pendant les **12 dernières images** (0,2 s) d'une action est gardé, et l'action se lance dès que c'est permis. Sans ça, le jeu donne l'impression de ne pas répondre.
- **La roulade passe à travers les orbes** des sorciers goblins (démo). Elle ne passe pas à travers les murs ni à travers les ennemis : on glisse sur leur côté.
- **On ne montre pas l'invincibilité** (pas de clignotement) : le joueur l'apprend en jouant. En **mode facile**, une option peut faire briller le héros d'un blanc léger pendant ses images d'invincibilité.

**Roulade légère, normale ou lourde, selon ta Vitesse** [PROPOSÉ] : les vêtements n'ont pas de poids, alors c'est la **Vitesse** (Vit, section 10.1) qui décide. Ça donne un vrai choix aux builds : un build très lent encaisse, mais esquive mal ; un build rapide esquive bien, mais casse vite.

| Ta Vitesse | Roulade | Durée totale | Invincible | Distance | Endurance |
|---|---|---|---|---|---|
| 130 % et plus | Légère | 32 images (0,53 s) | 15 images (0,25 s) | 4 m | 16 |
| 80 % à 129 % | Normale | 36 images (0,60 s) | 14 images (0,23 s) | 3,5 m | 20 |
| Moins de 80 % | Lourde | 46 images (0,77 s) | 12 images (0,20 s) | 2,5 m | 26 |

#### 10.9.3 Lock-on

[DÉCIDÉ] pouvoir se verrouiller sur un ennemi, pour viser et tourner autour plus facilement ; [PROPOSÉ] le détail.

| Élément | Règle |
|---|---|
| La touche | **Clic de la molette** : verrouille, et un 2e clic déverrouille. |
| Qui est choisi | L'ennemi le plus proche **du centre de l'écran**, à **20 m ou moins**, et visible (pas de mur entre lui et la caméra). S'il n'y en a pas, la caméra se replace derrière le héros en 0,2 s. |
| Changer de cible | **Molette vers le haut** : la cible suivante à droite. **Vers le bas** : à gauche. Ou **un coup sec de la souris** vers la gauche ou la droite. Seulement parmi les ennemis visibles à 20 m ou moins. |
| Le point visé | Chaque ennemi a un **point de verrouillage** (la poitrine). Les gros boss en ont **plusieurs** (la tête, une patte, la queue) : on passe de l'un à l'autre comme pour changer de cible. |
| Le marqueur | Un petit **rond de fil blanc** cousu, sur le point visé. |
| Quand ça casse | La cible est à plus de **30 m**, ou cachée derrière un mur **plus de 2 secondes**, ou elle meurt, ou elle entre dans le culte. Si elle meurt et qu'un autre ennemi est à **10 m ou moins**, le verrouillage passe à lui tout seul ; sinon, il se défait. |
| Sur qui on ne se verrouille pas | Les passants, tes membres, les créatures calmes (une créature sacrée qui ne se bat pas). |

**La caméra verrouillée** :
- Elle se place **derrière le héros**, à 4,5 m, et regarde **entre le héros et la cible**, pour garder les deux à l'écran. Elle suit en douceur (lissage de 0,15 s).
- **La souris ne tourne plus la caméra**, sauf le coup sec pour changer de cible.
- **Contre un gros boss** (plus de 4 m de haut) : elle recule à 7 m et monte de 1,5 m pour voir le boss en entier.
- Si la cible passe derrière le héros, la caméra tourne vite (0,3 s) pour la remettre devant.
- Dans un endroit serré, elle se rapproche au lieu de passer à travers les murs.

**Bouger quand on est verrouillé** :
- Le héros **fait toujours face à la cible**. **W** avance vers elle, **S** recule, **A** et **D** font des **pas de côté** pour tourner autour d'elle.
- Vitesse : **100 %** de la marche en avançant, **80 %** en reculant et de côté.
- **Courir (Shift)** casse le face-à-face : le héros court librement. Quand on lâche Shift, il refait face à la cible. Le verrouillage reste.
- **La roulade** part du côté des touches : on roule autour du boss.
- **Les coups** visent la cible : le héros se tourne vers elle pendant le démarrage du coup.
- **Les armes à distance** tirent sur le point visé, sans viser à la souris.

#### 10.9.4 Marcher, courir, sauter [PROPOSÉ]

| Mouvement | Valeur | Notes |
|---|---|---|
| Marche | 4 m/s × Vit | Section 10.1 |
| Course (Shift) | 7 m/s × Vit | 12 d'endurance par seconde ; s'arrête à 0 |
| Démarrer et s'arrêter | Pleine vitesse en 0,15 s ; arrêt en 0,10 s | Réactif : le héros ne glisse pas |
| Tourner (pas verrouillé) | 720° par seconde | Le héros se tourne vers la direction des touches |
| Saut (Espace) | 1,2 m de haut, 0,6 s en l'air | 10 d'endurance. **Pas d'invincibilité** pendant un saut. On peut un peu diriger en l'air (30 % du contrôle au sol). |
| Tomber de haut | Plus de 4 m : 0,3 s pour se relever | Plus de 12 m : **100 de dégâts**, plus 10 par mètre au-dessus de 12 m [PROPOSÉ] |

#### 10.9.5 Un coup lancé, c'est un engagement (*commitment*) [PROPOSÉ]

Comme dans Dark Souls, **un coup lancé ne s'annule pas n'importe quand**. C'est ce qui rend chaque décision importante : si tu frappes au mauvais moment, tu le paies.

Chaque coup a **3 phases** :
1. **Le démarrage** : le héros prépare son coup. On peut encore se tourner (ou on se tourne vers la cible si on est verrouillé). **Rien ne l'annule**, même pas une roulade.
2. **L'actif** : la zone de dégâts de l'arme est allumée. C'est là que le coup touche. **Rien ne l'annule.**
3. **La récupération** : le héros revient en garde. On peut enchaîner le **coup suivant de l'enchaînement** dès le début de la récupération. On peut **l'annuler en roulade** à partir de **la moitié** de la récupération.

**La durée d'un coup dépend de la VA** (vitesse d'attaque, section 10.1) : un coup complet dure `60 / VA` images. On le partage comme ceci : **démarrage 30 %, actif 15 %, récupération 55 %**. Exemples avec la VA de base de chaque famille :

| Famille (section 12.2) | VA de base | Coup complet | Démarrage | Actif | Récupération | Roulade possible dès l'image |
|---|---|---|---|---|---|---|
| Poings | 2,0 | 30 images (0,50 s) | 9 | 5 | 16 | 22 |
| Lames courtes | 1,6 | 38 images (0,63 s) | 11 | 6 | 21 | 28 |
| Lances | 1,1 | 55 images (0,92 s) | 16 | 8 | 31 | 40 |
| Fouet, distance | 1,0 | 60 images (1,00 s) | 18 | 9 | 33 | 44 |
| Haches et masses | 0,9 | 67 images (1,11 s) | 20 | 10 | 37 | 49 |

- **Le coup chargé** : on tient le clic **1 seconde** (60 images, section 10.3). Pendant la charge, **une roulade annule la charge**. Quand on lâche : démarrage 6 images, actif 8, récupération 40, roulade possible après 20 images de récupération.
- **Pendant un coup, le héros ne bouge presque pas** : il reste planté, sauf les lances (un pas de 0,5 m vers l'avant) et le coup chargé des lances (la charge de 4 m de la section 12.2).
- **La qualité et les vêtements** qui donnent de la VA rendent toutes les phases plus courtes en même temps.

#### 10.9.6 Quand on se fait toucher (*hit reactions*) [PROPOSÉ]

**Le héros** :
- **Un coup normal le fait broncher** : 15 images (0,25 s) où il ne peut rien faire. Après les 10 premières, il peut rouler pour en sortir.
- **Il ne bronche pas** pendant la charge et l'actif d'un coup chargé, ni pendant l'actif d'un coup de hache ou de masse (*hyper armor*) : il prend les dégâts, mais il finit son coup. Un coup de boss de 150 % ou plus le fait broncher quand même.
- **Un gros coup** (200 % ou plus, ou une attaque marquée « renverse » dans la fiche) **le renverse** : 0,8 s au sol. On peut rouler pour se relever plus vite après 0,4 s. En se relevant, il a **0,5 s d'invincibilité**, pour ne pas se faire frapper au sol sans fin.
- **Pas de coups sans fin** : un boss ne peut pas toucher le héros plus de **3 fois en 1 seconde** (sauf les zones de poison, de feu ou de froid qui durent).

**Les créatures** :
- **Les communes bronchent à chaque coup** (0,3 s). Les grosses (Bog Brute, Glacier Tortoises, gnomes montés-cristal, gardiens du sommet) bronchent seulement au coup chargé.
- **Poise** : chaque coup la remplit (coup normal 10, coup pendant une roulade 15, coup chargé 35). Quand elle est pleine (100 pour une créature très rare, 150 pour un chef de faction ou un mini-boss, 200 pour le roi), **le boss est déséquilibré** : il tombe à genoux **2 secondes**, et le prochain coup fait **× 1,5**. La barre se vide de 10 par seconde si on ne frappe pas. Ça récompense ceux qui attaquent au bon moment.

#### 10.9.7 Les attaques des boss : on doit pouvoir les lire (*telegraphs*) [PROPOSÉ]

Un boss juste, c'est un boss qu'on peut **lire**. Ces règles valent pour toutes les créatures très rares, les chefs de faction, les mini-boss du château et le roi :

- **Chaque attaque s'annonce** : une **pose claire** (il lève son arme, recule la tête, se baisse), un **son** propre à cette attaque, et souvent un **éclat de lumière** (un reflet sur l'arme, des yeux qui brillent).
- **Temps d'annonce minimum** : **0,4 s** (24 images) pour un coup normal ; **0,8 s** (48 images) pour un coup de 200 % ou plus ; **1,2 s** (72 images) pour une attaque qui touche toute la salle, avec un **signe au sol** (un cercle, une fissure, une ombre).
- **Les coups retardés sont permis** : le boss peut tenir sa pose un moment pour piéger ceux qui roulent trop tôt. Mais la pose reste visible tout le temps.
- **Une ouverture après chaque série** : après **2 à 4 coups**, le boss reste **vulnérable 1 à 2 secondes** (il souffle, son arme est coincée dans le sol). C'est là qu'on frappe. Pas d'enchaînement sans fin.
- **Rien ne frappe de derrière la caméra sans un son** clair avant.
- **Quand la vie du boss baisse**, il peut gagner des attaques nouvelles, mais il garde ces règles.
- **Dans les fiches** (sections 7 et 8), chaque boss a déjà sa liste d'attaques. En faisant les animations, on ajoute à chacune : son **temps d'annonce**, son **signe** et son **ouverture après**. Ça va dans `creatures.json`.

#### 10.9.8 Le fichier de réglages `combat.json` [PROPOSÉ]

Tous les chiffres de la section 10.9 vont dans ce fichier, pour pouvoir régler la sensation du combat sans recompiler :

```json
{
  "tick_rate_hz": 60,
  "stamina": { "max": 100, "regen_per_s": 35, "regen_delay_frames": 30, "exhausted_delay_frames": 72,
               "cost_roll": 20, "cost_backstep": 15, "cost_light_attack": { "fists": 8, "short_blades": 8, "spears": 10, "whip": 10, "ranged": 10, "heavy": 14 },
               "cost_charged_attack": 25, "cost_sprint_per_s": 12, "cost_jump": 10 },
  "roll": {
    "light":  { "min_speed_pct": 130, "total_frames": 32, "iframes_start": 4, "iframes_count": 15, "cancel_frame": 25, "distance_m": 4.0, "stamina": 16 },
    "normal": { "min_speed_pct": 80,  "total_frames": 36, "iframes_start": 4, "iframes_count": 14, "cancel_frame": 28, "distance_m": 3.5, "stamina": 20 },
    "heavy":  { "min_speed_pct": 0,   "total_frames": 46, "iframes_start": 4, "iframes_count": 12, "cancel_frame": 37, "distance_m": 2.5, "stamina": 26 },
    "backstep": { "total_frames": 24, "iframes_start": 2, "iframes_count": 8, "distance_m": 2.0 }
  },
  "input_buffer_frames": 12,
  "attack_phases_pct": { "startup": 30, "active": 15, "recovery": 55, "roll_cancel_from_recovery_pct": 50 },
  "charged_attack": { "hold_frames": 60, "startup": 6, "active": 8, "recovery": 40, "roll_cancel_after_recovery_frames": 20 },
  "lock_on": { "acquire_range_m": 20, "break_range_m": 30, "lost_sight_break_s": 2.0, "auto_switch_range_m": 10,
               "camera_distance_m": 4.5, "big_boss_camera_distance_m": 7.0, "big_boss_camera_raise_m": 1.5,
               "camera_smoothing_s": 0.15, "strafe_speed_pct": 80, "flick_threshold_px_per_s": 600 },
  "movement": { "accel_time_s": 0.15, "decel_time_s": 0.10, "turn_speed_deg_per_s": 720,
                "jump_height_m": 1.2, "jump_air_time_s": 0.6, "air_control_pct": 30 },
  "hit_reactions": { "flinch_frames": 15, "flinch_roll_cancel_frame": 10, "knockdown_s": 0.8,
                     "knockdown_roll_cancel_s": 0.4, "getup_iframes_s": 0.5, "max_boss_hits_per_s": 3 },
  "poise": { "very_rare": 100, "faction_chief": 150, "king": 200, "stagger_s": 2.0, "stagger_damage_mult": 1.5,
             "decay_per_s": 10, "add_light": 10, "add_roll_attack": 15, "add_charged": 35 },
  "telegraph_min_s": { "normal": 0.4, "heavy": 0.8, "room_wide": 1.2 }
}
```


### 10.10 L'équilibre du jeu [PROPOSÉ] ; [DÉCIDÉ] Patrick (14 déc.) le jeu est dur

> [DÉCIDÉ] Patrick (14 déc.) : **le jeu est relativement dur.** Dès le début, il faut **utiliser ses skills** (esquiver, lire les attaques, bien placer ses coups) pour battre les boss. Sinon, c'est bien trop facile. Tous les chiffres de cette section sont faits pour ça.
>
> [DÉCIDÉ] Patrick (14 déc.) : il n'avait pas d'idée de départ et veut que **tout soit proportionnel**. Les chiffres ci-dessous sont **[PROPOSÉ]** : Patrick peut les changer. Les noms et ce qui est décidé ne changent pas.

#### Les règles [PROPOSÉ]

1. **Une seule monnaie, le $**, partout, du début à la fin.
2. **Tout suit la difficulté des biomes** (de 1 à 100, section 7.0) : la force des créatures et des boss, ce que tu gagnes, les prix et l'XP montent ensemble.
3. **Ce que tu gagnes monte d'environ 6 % par point de difficulté.** En jouant normalement (combats, ventes de pièces, butin) : environ **300 $ par heure de jeu** au début, **1 700 $** à la difficulté 30, **10 000 $** à 60, **100 000 $** à 100. Une heure de jeu = 5 jours du jeu (section 3.1). Formule pour Claude Code : `gain_par_heure(d) = 300 × 1,06^d`.
4. **Les prix de chaque biome suivent ce que tu y gagnes** :
   - **une cabane** coûte environ **2 heures** de ce qu'on gagne au fond de son biome ;
   - **racheter un chef** coûte environ **3 heures** de ce qu'on gagne à sa difficulté ;
   - **les petits prix** écrits dans le doc (bouffe, boissons, substances, soins) sont des **prix de base**. Le jeu les multiplie par le **coefficient du biome** où tu achètes (tableau plus bas). Exemple : le ragoût de Capstead qui soigne tout (120 $ de base) coûte environ **10 800 $** sur les îles ;
   - **le budget des clients** (section 4) se multiplie aussi par le coefficient du biome du client : un riche des îles paie bien plus qu'un riche de la ville ;
   - **les pièces de vêtement** gardent leur prix par rareté (section 4.9). Ce qui monte avec les biomes, c'est la rareté de ce que tu couds et vends, pas le prix d'une même pièce ;
   - **les gros achats de la ville** (lots, maisons, coffre, inventaire, machines, forge) gardent leurs prix : ce sont des objectifs qu'on paie plus tard dans le jeu.
5. **Les boss sont calculés avec la formule des créatures communes** (section 10.4), à leur difficulté, puis multipliés selon leur **rang** (tableau plus bas). À la même difficulté, un rang plus haut est toujours plus fort.
6. **Un Scroll Master** est au fond de son biome (en ville : 8), avec 7 fois la Vie d'une commune : il est **toujours plus fort que les créatures normales de son biome**.
7. **Les boss en plus** (Big Stew, The One Eye Marine, The Thousandface) ont le rang le plus haut et sont **en haut de leur zone**. **Le roi est le plus dur du jeu**, et The Peak Elder vient juste en dessous.

#### Comment le jeu reste dur [PROPOSÉ] (la règle de Patrick, en chiffres)

- **Les boss frappent fort, avec des nombres fixes.** [DÉCIDÉ] Patrick (14 déc.) : pas de pourcentages. Chaque attaque a ses **Dégâts** écrits (section 10.11). Ils sont réglés sur la **Vie attendue** du joueur à cet endroit (tableau de la section 10.11) : un coup normal de boss enlève à peu près le cinquième au tiers de cette Vie, et son gros coup le tiers à la moitié.
  - **Minimum** : un coup de boss enlève toujours au moins **le quart de ses Dégâts**, même avec une Défense énorme (colonne Minimum, section 10.11). Exemple : le saut à la gorge de The Pack Mother fait 225, et jamais moins de 56.
- **Des attaques qu'on peut lire, et qui punissent le spam.**
  - Chaque attaque de boss a un **signe avant** : 0,4 s pour un coup normal, 0,8 s pour un gros, 1,2 s pour une attaque de salle (`telegraph_min_s`, section 10.9). Une roulade au bon moment évite tout.
  - **Si tu tapes 4 fois de suite sans rouler ni reculer**, le boss fait une **riposte** rapide (signe avant 0,3 s, les Dégâts de son coup de base). Il faut rouler tout de suite. Celui qui écrase le bouton se fait punir ; celui qui frappe 2 ou 3 fois puis se replace, non.
- **Être trop fort aide un peu, jamais tout.** Le niveau du joueur ne donne pas de stats (section 4.10), et il n'y a pas de niveau de gear (10.7). En plus :
  - **chaque boss a un coup maximum** : un de tes coups ne peut pas lui enlever plus que le chiffre de la colonne **Ton coup max** du tableau des boss (plus bas). Exemple : sur The Pack Mother (Vie 3 000), un coup normal enlève au plus **60**, un critique **90**, un coup chargé **150**. Ces chiffres valent environ le cinquantième de la Vie du boss : il faut donc au moins une cinquantaine de coups pour battre n'importe quel boss, même avec le meilleur gear, et il faut survivre pendant ce temps ;
  - si tu reviens battre un vieux boss avec un gros build, ses coups te font moins mal (ce sont des nombres fixes), mais jamais moins que leur minimum, et le combat reste long à cause de ton coup max.
- **Les soins sont comptés.**
  - Tu portes **5 bandages au maximum** (10.6). **Dans une arène de boss : 3 soins au maximum** pour tout le combat (bandages, soupes, tout compris), **un toutes les 15 secondes**.
  - **Dans une arène de boss, la Vie ne remonte pas toute seule** : pas de régénération hors combat, même si tu te caches 6 secondes. Le Moss Mantle marche quand même (+3 de Vie par seconde).
  - Les soins coûtent plus cher plus loin (le coefficient du biome).
- **Les deux modes** (section 3.5) ont **les mêmes boss, aussi forts** : le jeu est dur dans les deux. Le mode facile change seulement ce que tu perds quand tu meurs.
- **Les premiers boss demandent déjà d'esquiver.**
  - Contre **The Mute Crier** (8), un joueur qui débute meurt en **4 coups normaux, ou 2 gros coups**.
  - **The Pack Mother** (25) tue un débutant (Vie 110, Déf 5) en **2 coups** : sa charge fait 160, il en perd 152.
  - **The Pocket King** (18) : son gros plongeon fait 150 ; avec les stats conseillées (Vie 220, Déf 47), tu perds 102, près de la moitié de ta Vie.

#### Les rangs des boss [PROPOSÉ]

On prend la créature commune à la difficulté du boss (Vie 50 + 10 × d, Attaque 4 + 1,6 × d, Défense 2 + 1,2 × d), puis on multiplie. Vie arrondie à la centaine, Attaque et Défense à 5 près.

| Rang | Vie | Attaque | Défense | Qui |
|---|---|---|---|---|
| Commune | × 1 | × 1 | × 1 | Les créatures normales |
| Plus rare | × 3 | × 1,5 | × 1,25 | Déjà dans la section 10.4 |
| Gardien | × 5 | × 1,6 | × 1,1 | Les gardiens des cabanes et des bâtiments |
| Mini-boss | × 6 | × 1,8 | × 1,1 | The Great Borer, The Warden Engine, le moulin |
| Scroll Master | × 7 | × 1,8 | × 1,1 | Un par biome, au fond du biome |
| Chef de faction, boss rare | × 8 | × 1,9 | × 1,1 | Les chefs, Old Meg Rime |
| Très rare, sacré, gros boss, château | × 10 | × 2 | × 1,1 | The Pack Mother, The Toad Mother, The Mega Tree, les boss du château… |
| Boss en plus | × 12 | × 2,1 | × 1,15 | Big Stew, The One Eye Marine, The Thousandface |
| The Peak Elder | × 13 | × 2 | × 1,1 | Le dernier gros boss avant le château |
| Le roi | Fait à la main | | | Toujours au-dessus de tout le reste |

**Exemple** : The Pack Mother, difficulté 25. Une commune à 25 : Vie 300, Attaque 44, Défense 32. Rang très rare : Vie × 10 = **3 000**, Attaque × 2 = **90**, Défense × 1,1 = **35**.

**The Hollow Rider** : il revient **+10 de difficulté** chaque fois que tu le tues (déjà écrit). On recalcule ses stats au rang très rare à la nouvelle difficulté : environ **+1 000 de Vie, +30 d'Attaque, +15 de Défense** à chaque fois.

#### Les 12 biomes en chiffres [PROPOSÉ]

| Biome | Bord–Fond (section 7.0) | Une commune au fond (Vie / Att / Déf) | Tu gagnes, par heure de jeu, au fond | Coefficient des petits prix | Sa cabane et son prix | Niveau du joueur visé |
|---|---|---|---|---|---|---|
| Dunmere, la ville | 1–20 | 250 / 35 / 25 | 1 000 $ | × 1 | The Dunmere Vaults : 2 000 $ | 10 |
| Blackwood | 3–15 | 200 / 30 / 20 | 700 $ | × 1 | Thornhollow Cottage : 1 200 $ | 8 |
| Glimmerhollow | 15–28 | 330 / 50 / 35 | 1 500 $ | × 2 | Sporewick : 3 000 $ | 14 |
| The Underground | 22–38 | 430 / 65 / 50 | 2 500 $ | × 4 | Lampwick Station : 5 500 $ | 19 |
| The Moor | 28–42 | 470 / 70 / 50 | 3 500 $ | × 5 | Greyfell Tower : 7 000 $ | 21 |
| The Mire | 40–56 | 610 / 95 / 70 | 8 000 $ | × 10 | Stillwater Shack : 16 000 $ | 28 |
| The Random Forest | 50–64 | 690 / 105 / 80 | 12 000 $ | × 15 | Crookbough Hut : 25 000 $ | 32 |
| The Blood Quarter | 60–72 | 770 / 120 / 90 | 20 000 $ | × 30 | Redmourn House : 40 000 $ | 36 |
| The Whitepeaks | 70–80 | 850 / 130 / 100 | 30 000 $ | × 45 | Frosthold Lodge : 65 000 $ | 40 |
| The Ruins | 72–84 | 890 / 140 / 105 | 40 000 $ | × 55 | Rustgate Depot : 80 000 $ | 42 |
| The Floating Isles | 82–92 | 970 / 150 / 110 | 65 000 $ | × 90 | Skyreach Light : 130 000 $ | 46 |
| The Peak | 85–96 | 1 010 / 160 / 115 | 80 000 $ | × 110 | Highcairn Refuge : 160 000 $ | 48 |
| Le château et le roi | 100 | 1 050 / 165 / 120 | — | — | Ne s'achète pas | 50 |

Le **niveau visé** : à peu près la moitié du fond du biome. La formule de l'XP ne change pas (section 4.10) ; le niveau sert à **débloquer** (tissus, patrons, magasins), pas à frapper plus fort.

#### Tous les boss en chiffres [PROPOSÉ]

Ces chiffres remplacent ceux des fiches (sections 7 et 8), qui ont été mis à jour pareil.

| Boss | Où | Rang | Difficulté | Vie | Attaque | Défense | Ton coup max (normal / critique / chargé) |
|---|---|---|---|---|---|---|---|
| The Mute Crier | Dunmere, la ville | Scroll Master | 8 | 900 | 30 | 15 | 18 / 27 / 45 |
| The Crow Keeper | Blackwood | Scroll Master | 15 | 1 400 | 50 | 20 | 28 / 42 / 70 |
| The Spore Reader | Glimmerhollow | Scroll Master | 28 | 2 300 | 90 | 40 | 46 / 69 / 115 |
| The Rat Archivist | The Underground | Scroll Master | 38 | 3 000 | 115 | 50 | 60 / 90 / 150 |
| The Stone Shepherd | The Moor | Scroll Master | 42 | 3 300 | 130 | 60 | 66 / 99 / 165 |
| The Drowned Mapmaker | The Mire | Scroll Master | 56 | 4 300 | 170 | 75 | 86 / 130 / 215 |
| The Trail Fool | The Random Forest | Scroll Master | 64 | 4 800 | 190 | 85 | 96 / 145 / 240 |
| The Red Clerk | The Blood Quarter | Scroll Master | 72 | 5 400 | 215 | 95 | 110 / 160 / 270 |
| The Frozen Surveyor | The Whitepeaks | Scroll Master | 80 | 6 000 | 240 | 110 | 120 / 180 / 300 |
| The Survey Unit | The Ruins | Scroll Master | 84 | 6 200 | 250 | 115 | 125 / 185 / 310 |
| The Lost One | The Floating Isles | Scroll Master | 92 | 6 800 | 270 | 125 | 135 / 205 / 340 |
| The Last Guide | The Peak | Scroll Master | 96 | 7 100 | 285 | 130 | 140 / 215 / 355 |
| Jory Slate, the Cellar Rat | Dunmere, la ville | Chef de faction | 16 | 1 700 | 55 | 25 | 34 / 51 / 85 |
| The Pocket King | Blackwood | Chef de faction | 18 | 1 800 | 60 | 25 | 36 / 54 / 90 |
| The Elder Ring | Glimmerhollow | Chef de faction | 30 | 2 800 | 100 | 40 | 56 / 84 / 140 |
| Rusk Khemdeck, the Iron Mouth | The Blood Quarter | Chef de faction | 72 | 6 200 | 225 | 95 | 125 / 185 / 310 |
| Frostmage Haldis | The Whitepeaks | Chef de faction | 80 | 6 800 | 250 | 110 | 135 / 205 / 340 |
| Bigcap | The Floating Isles | Chef de faction | 92 | 7 800 | 285 | 125 | 155 / 235 / 390 |
| The Pack Mother | Blackwood | Très rare | 25 | 3 000 | 90 | 35 | 60 / 90 / 150 |
| Captain Bristol Berry (en ville) | Dunmere, la ville | Très rare | 30 | 3 500 | 105 | 40 | 70 / 105 / 175 |
| The Old Cap | Glimmerhollow | Très rare et sacré | 38 | 4 300 | 130 | 50 | 86 / 130 / 215 |
| The Ant Queen | The Moor | Chef de faction et sacrée | 46 | 5 100 | 155 | 65 | 100 / 155 / 255 |
| The Toad Mother | The Mire | Très rare et sacrée | 64 | 6 900 | 215 | 85 | 140 / 205 / 345 |
| The Hollow Rider (1re fois) | The Moor | Très rare | 65 | 7 000 | 215 | 90 | 140 / 210 / 350 |
| The Mega Tree | The Random Forest | Gros boss | 66 | 7 100 | 220 | 90 | 140 / 215 / 355 |
| Old Meg Rime | The Peak (le pied) | Boss rare | 60 | 5 200 | 190 | 80 | 105 / 155 / 260 |
| The Walking Tree | The Blood Quarter | Très rare | 82 | 8 700 | 270 | 110 | 175 / 260 / 435 |
| The Frost Wyrm | The Whitepeaks | Très rare | 90 | 9 500 | 295 | 120 | 190 / 285 / 475 |
| The Wind Serpent | The Floating Isles | Très rare | 99 | 10 400 | 325 | 135 | 210 / 310 / 520 |
| Big Stew | The Mire | Boss en plus | 64 | 8 300 | 225 | 90 | 165 / 250 / 415 |
| The Thousandface | The Random Forest | Boss en plus (0,01 %) | 70 | 9 000 | 245 | 100 | 180 / 270 / 450 |
| The Hollow Moon, toute la meute de Gillgobs | The Great Crater (Hollow Moon) | Très rare (la meute ensemble) | 84 | 8 900 au total | 275 | 115 | selon le Gillgob : de 18 / 27 / 45 (guetteur) à 60 / 90 / 150 (nageur) |
| The Great Borer | The Underground | Mini-boss | 40 | 2 700 | 120 | 55 | 54 / 81 / 135 |
| The Millgrinder (le moulin) | The Moor, Creakwind Mill | Mini-boss | 38 | 2 600 | 115 | 50 | 52 / 78 / 130 |
| The One Eye Marine | The Great Crater (au fond de l'eau) | Boss en plus | 84 | 10 700 | 290 | 120 | 215 / 320 / 535 |
| The Warden Engine | The Ruins | Mini-boss | 86 | 5 500 | 255 | 115 | 110 / 165 / 275 |
| The Drowned Reeve | The Mire | Gardien | 56 | 3 000 | 150 | 75 | 60 / 90 / 150 |
| Khemdeck Warlord | The Blood Quarter | Gardien | 69 | 3 700 | 185 | 95 | 74 / 110 / 185 |
| Glacier Tortoise ancienne | The Whitepeaks | Gardien | 77 | 4 100 | 205 | 105 | 82 / 125 / 205 |
| Le plus gros Crystal Rider | The Floating Isles | Gardien | 89 | 4 700 | 235 | 120 | 94 / 140 / 235 |
| Captain Bristol Berry (château) | Le château | Château | 95 | 10 000 | 310 | 130 | 200 / 300 / 500 |
| Aldric Thorne (château) | Le château | Château | 96 | 10 100 | 315 | 130 | 200 / 305 / 505 |
| Régent | Le château | Château | 98 | 10 300 | 320 | 130 | 205 / 310 / 515 |
| The Peak Elder | The Peak | Très rare et sacré | 100 | 13 600 | 330 | 135 | 270 / 410 / 680 |
| Le roi Dunmere V, phase 1 | Le château | Le plus dur du jeu | 100 | 15 000 (la phase 1 s'arrête à 7 500) | 345 | 135 | 300 / 450 / 750 |
| Le roi Dunmere V, phase 2 | Le château, les sous-sols | Le plus dur du jeu | 100 | 20 000 + 2 500 par morceau | 360 | 135 | 400 / 600 / 1 000 |

#### Les récompenses [PROPOSÉ]

- **L'argent d'un boss** (en plus de son butin déjà écrit dans sa fiche) : gardien et mini-boss **10 minutes** de ce qu'on gagne à sa difficulté ; Scroll Master **15 minutes** ; très rare, sacré, gros boss et boss en plus **30 minutes**. Exemples : The Mute Crier environ **120 $**, The Pack Mother environ **650 $**, Big Stew environ **6 000 $**. Les chefs ne donnent pas d'argent : tu prends leur faction.
- **L'XP d'un boss** (en plus de la section 4.10) : gardien, mini-boss et Scroll Master **15 × difficulté** ; chef, très rare, sacré et gros boss **30 × difficulté** (comme avant) ; boss en plus **40 × difficulté** ; le roi **10 000**.

#### Les petits prix par biome [PROPOSÉ]

Le prix de base (écrit dans le doc) × le coefficient du biome. Quelques exemples :

| Biome | Coefficient | Une soupe (Vie +40, 30 $ de base) | Une pinte ou une substance (20 à 120 $ de base) | Un ragoût qui soigne tout (120 $ de base) |
|---|---|---|---|---|
| Dunmere, Blackwood | × 1 | 30 $ | 20 à 120 $ | 120 $ |
| Glimmerhollow | × 2 | 60 $ | 40 à 240 $ | 240 $ |
| The Underground | × 4 | 120 $ | 80 à 480 $ | 480 $ |
| The Moor | × 5 | 150 $ | 100 à 600 $ | 600 $ |
| The Mire | × 10 | 300 $ | 200 à 1 200 $ | 1 200 $ |
| The Random Forest | × 15 | 450 $ | 300 à 1 800 $ | 1 800 $ |
| The Blood Quarter | × 30 | 900 $ | 600 à 3 600 $ | 3 600 $ |
| The Whitepeaks | × 45 | 1 350 $ | 900 à 5 400 $ | 5 400 $ |
| The Ruins | × 55 | 1 650 $ | 1 100 à 6 600 $ | 6 600 $ |
| The Floating Isles | × 90 | 2 700 $ | 1 800 à 10 800 $ | 10 800 $ |
| The Peak | × 110 | 3 300 $ | 2 200 à 13 200 $ | 13 200 $ |

Le marché noir garde sa règle (× 2 à × 4), appliquée **après** le coefficient.

#### Pour Claude Code

Tout va dans `balance.json` : `gain_par_heure`, les coefficients des biomes, les rangs des boss (multiplicateurs), le minimum des coups de boss (le quart de leurs Dégâts), le coup max de chaque boss (normal, critique, chargé : en nombres, colonne Ton coup max), les soins en arène (3 au maximum, 1 toutes les 15 s, pas de régénération) et la riposte (après 4 coups de suite, signe avant 0,3 s, les Dégâts du coup de base). Les attaques et leurs Dégâts fixes vont dans `creatures.json` (section 10.11).

### 10.11 Les attaques de toutes les créatures et de tous les boss [PROPOSÉ] ; [DÉCIDÉ] Patrick (14 déc.) des nombres fixes, pas des pourcentages

> **Patrick (14 déc.)** : chaque boss et chaque méchant a ses attaques, et **chaque attaque enlève un nombre fixe de Vie, pas un pourcentage**. Si tu as 140 de Vie et qu'un coup t'enlève 12, c'est 12, pas 12 % de ta Vie. [DÉCIDÉ]

**Les règles** [PROPOSÉ]

1. **Chaque attaque a un chiffre de Dégâts écrit à côté.** C'est ce qu'elle t'enlève **avant ta Défense**. Ta Défense le baisse avec la formule de la section 10.3 : `Vie perdue = Dégâts × 100 / (100 + ta Défense)`, puis le critique et le petit hasard (± 10 %). Exemple : la charge de The Pack Mother fait **160**. Avec 260 de Vie et 63 de Défense, tu perds **98**. Avec 20 de Défense (un débutant), tu perds **133**.
2. **Les dégâts d'une attaque ne changent jamais avec ta Vie max.** Plus tu as de Vie, plus tu peux encaisser de coups : c'est le but du gear.
3. **Le minimum d'un coup de boss** : un coup de boss enlève toujours au moins **le quart de ses Dégâts**, même avec une Défense énorme (colonne **Minimum**). Les créatures normales n'ont pas de minimum.
4. **Le poison, le saignement, la brûlure et la noyade** font un **nombre fixe de dégâts par seconde**, écrit sur l'attaque. La Défense ne les baisse pas ; la résistance au poison baisse le poison (section 10.5).
   - **Les dangers des zones et les soins aussi sont en nombres fixes** [DÉCIDÉ] Patrick (14 déc.) ; [PROPOSÉ] les chiffres : le poison des zones (section 10.5), le froid (7.6 et 10.5), la brume rouge du Blood Quarter (2 par seconde), les chutes (10.9), la régénération (10 par seconde hors combat), les bandages (80, ou 250 pour un gros) et le Moss Mantle (3 par seconde). **Le vol de vie** reste un pourcentage de **ce que tu frappes**, pas de ta Vie : il ne change pas.
5. **Les effets qui ne sont pas des dégâts** gardent leur pourcentage, parce qu'ils ne t'enlèvent pas de Vie : « ralentit de 30 % », « ta Défense baisse de 20 % », « Attaque +50 % ». [PROPOSÉ]
6. **Les chiffres sont calculés** avec l'Attaque de la créature (section 10.4, au milieu de sa difficulté ; tableau des boss, section 10.10) fois la force de l'attaque, puis arrondis (à 5 près au-dessus de 100). Dans `balance.json`, chaque attaque garde ce chiffre fixe. Si on change l'Attaque d'une créature, on recalcule ses chiffres.
7. **La riposte d'un boss** (après 4 coups de suite, section 10.10) fait les mêmes Dégâts que son coup de base, plus vite.

#### La Vie et la Défense attendues du joueur, à chaque étape [PROPOSÉ]

**Le niveau du joueur ne donne pas de Vie** (section 4.10) : la Vie vient de ta base (100) et de ton gear. Voici ce qu'un joueur a, à peu près, avec le gear normal de chaque endroit (les stats conseillées de la section 10.4). C'est sur ces chiffres que les attaques sont réglées.

| Endroit | Niveau du joueur visé | Difficulté (bord–fond) | Vie attendue au bord | Vie attendue au fond | Défense attendue au fond |
|---|---|---|---|---|---|
| Le début du jeu | 1 | 1 | 120 (100 de base + tes premiers vêtements) | — | 4 |
| Blackwood | 8 | 3–15 | 130 | 205 | 40 |
| Dunmere, la ville | 10 | 1–20 | 120 | 235 | 50 |
| Glimmerhollow | 14 | 15–28 | 205 | 280 | 70 |
| The Underground | 19 | 22–38 | 245 | 330 | 90 |
| The Moor | 21 | 28–42 | 280 | 350 | 95 |
| The Mire | 28 | 40–56 | 340 | 415 | 120 |
| The Random Forest | 32 | 50–64 | 390 | 450 | 135 |
| The Blood Quarter | 36 | 60–72 | 430 | 495 | 150 |
| The Whitepeaks | 40 | 70–80 | 475 | 575 | 170 |
| The Ruins | 42 | 72–84 | 495 | 615 | 180 |
| The Floating Isles | 46 | 82–92 | 595 | 695 | 200 |
| The Peak | 48 | 85–96 | 625 | 735 | 210 |
| Le château et le roi | 50 | 95–100 | 725 | 775 | 220 |

**Ce que ça donne** : un coup normal de boss enlève à peu près **le cinquième au tiers** de la Vie attendue, et son gros coup **le tiers à la moitié**. Trois ou quatre gros coups encaissés, et tu es mort. Si tu reviens plus tard avec un bien meilleur gear, les vieux boss te font moins mal (c'est un nombre fixe), mais jamais moins que leur minimum, et tes coups sur eux restent limités (tableau des boss, section 10.10, colonne **Ton coup max**).

#### Dunmere, la ville

| Créature (rang, difficulté) | Attaque | Ce qu'elle fait | Dégâts | Minimum |
|---|---|---|---|---|
| **Stray Dog** (Commun, 1 à 4) | Morsure | Il te saute aux mollets | 6 | — |
| **Sharter** (Commun, 3 à 15) | Coup de couteau | Un coup rapide | 18 | — |
|  | Poussée | Te fait tomber 1 s | 7 | — |
|  | Vol | Pas de dégâts : il te prend de l'argent porté et se sauve | — | — |
| **Royal Guard** (Commun, 8 à 20) | Coup de lance | Longue portée | 29 | — |
|  | Choc électrique | Te paralyse 1 s | 24 | — |
| **Guard Knight** (Plus rare, 15 à 25) | Coup d'épée | Gros coup de face | 81 | — |
|  | Coup de bouclier | Te repousse | 54 | — |
|  | Charge | En ligne droite : roule de côté | 86 | — |
| **Captain Bristol Berry (en ville)** (Très rare, 30) | Coup de lance | Trois pas en avant, puis la lance | 145 | 36 |
|  | Choc | Te paralyse 1,5 s | 84 | 21 |
|  | Lance tournante | Elle tourne sur elle-même, tout autour | 260 | 65 |
|  | Renforts | Appelle 2 chevaliers | — | — |
| **Jory Slate, the Cellar Rat** (Chef de faction, 16) | Couteaux lancés | 3 à la suite | 3 × 44 | 3 × 11 |
|  | Dans la fumée | Disparaît, réapparaît derrière toi et frappe | 82 | 20 |
|  | Coup de pied sale | Te fait tomber | 55 | 14 |
|  | Égorgeur | Son gros coup, il se penche 0,8 s avant | 140 | 35 |
| **The Mute Crier** (Scroll Master, 8) | Coup de cloche | T'étourdit 1 s | 36 | 9 |
|  | Affiches | Pas de dégâts : il colle des affiches sur ton écran 4 s | — | — |
|  | Coup de bâton | Son bâton de crieur | 30 | 8 |
|  | Grande volée | Il fait tourner sa cloche au bout de sa chaîne | 75 | 19 |
|  | Gardes | Appelle 2 gardes | — | — |

#### Blackwood

| Créature (rang, difficulté) | Attaque | Ce qu'elle fait | Dégâts | Minimum |
|---|---|---|---|---|
| **Gloomhound** (Commune, 4 à 13) | Morsure | Le coup de base | 18 | — |
|  | Bond | Il se baisse 0,5 s avant | 26 | — |
| **Cinder Imp** (Commune, 5 à 15) | Griffes | Rapides | 14 | — |
|  | Jet d'escarbilles | Plus une brûlure de 2 s | 10 + 3 par seconde, 2 s | — |
| **Goblin Thief** (Commun, 6 à 15) | Coup de couteau | Rapide | 17 | — |
|  | Vol | Pas de dégâts : te prend 1 tissu | — | — |
| **Goblin Spearman** (Commun, 8 à 15) | Coup de lance | Longue portée | 25 | — |
|  | Charge | En ligne droite : roule de côté | 36 | — |
| **Goblin Shaman** (Plus rare, 13 à 17) | Orbe vert | Lent, il te suit ; une roulade passe à travers | 50 | — |
| **Pocket Guard** (Plus rare, 15 à 18) | Coup de hache | Gros coup | 59 | — |
|  | Coup de bouclier | Te repousse | 27 | — |
| **The Pocket King** (Chef de faction, 18) | Jet d'objets | 3 à la suite | 3 × 54 | 3 × 14 |
|  | Coup de ventre | Te repousse | 84 | 21 |
|  | Le gros plongeon | Il se jette sur toi de tout son poids | 150 | 38 |
|  | Renforts | Appelle 2 goblins voleurs toutes les 20 s | — | — |
| **The Pack Mother** (Très rare, 25) | Morsure | Le coup de base | 90 | 22 |
|  | Charge | Elle recule, puis fonce | 160 | 40 |
|  | Saut à la gorge | Son gros coup | 225 | 56 |
|  | Hurlement | Appelle 2 Gloomhounds, une fois | — | — |
| **The Crow Keeper** (Scroll Master, 15) | Essaim de corbeaux | 4 corbeaux qui piquent | 4 × 20 | 4 × 5 |
|  | Coup de griffes | Ses mains de paille | 50 | 12 |
|  | Nuage de plumes | Il disparaît et frappe dans ton dos | 80 | 20 |
|  | Faux de paille | Son gros coup, en arc devant lui | 125 | 31 |

#### Glimmerhollow

| Créature (rang, difficulté) | Attaque | Ce qu'elle fait | Dégâts | Minimum |
|---|---|---|---|---|
| **Sporeling** (Commun, 15 à 24) | Morsure | Le coup de base | 25 | — |
|  | Nuage en mourant | Poison pendant 4 s | 5 par seconde, 4 s | — |
| **Crystal Prowler** (Commun, 18 à 28) | Griffes | Le coup de base | 45 | — |
|  | Éclat | Écharde de cristal à distance | 41 | — |
| **Great Cap** (Plus rare, 23 à 30) | Coup de chapeau | Il se penche 1 s avant | 140 | — |
|  | Pluie de spores | Poison dans 8 m pendant 5 s | 5 par seconde, 5 s | — |
|  | Racines | Sortent du sol sous toi | 84 | — |
| **The Elder Ring** (Chef de faction, 30) | Rayon des runes | Un des trois tire | 120 | 30 |
|  | Les trois ensemble | Ils frappent le sol en même temps | 220 | 55 |
|  | Cercle de spores | Poison dans l'anneau pendant 5 s | 6 par seconde, 5 s | — |
| **The Old Cap** (Très rare et sacré, 38) | Le sol tremble | Tout autour de lui | 235 | 59 |
|  | Coup de chapeau géant | Son gros coup | 325 | 81 |
|  | Mur de spores | Poison fort pendant 6 s | 10 par seconde, 6 s | — |
|  | Sporelings | Appelle 10 sporelings | — | — |
| **The Spore Reader** (Scroll Master, 28) | Spores de faux chemins | Pas de dégâts : illusions | — | — |
|  | Champignons qui explosent | 3 autour de toi | 3 × 63 | 3 × 16 |
|  | Coup de pages | Le coup de base | 110 | 28 |
|  | Grand éclatement | Son chapeau de cartes explose | 225 | 56 |

#### The Underground

| Créature (rang, difficulté) | Attaque | Ce qu'elle fait | Dégâts | Minimum |
|---|---|---|---|---|
| **Miner Rat** (Commun, 22 à 30) | Coup de pioche | Le coup de base | 50 | — |
|  | Cailloux | Lancés de loin | 27 | — |
| **Rat Foreman** (Plus rare, 28 à 34) | Coup de fouet | Longue portée | 80 | — |
|  | Pot de poudre noire | Explose en zone | 120 | — |
| **Crystal Crawler** (Commun, 30 à 36) | Pinces | Le coup de base | 68 | — |
|  | Éclats en mourant | En zone | 57 | — |
| **Deep Borer** (Commun, 32 à 38) | Sortie du mur | Tu l'entends gratter avant | 84 | — |
| **The Great Borer** (Mini-boss, 40) | Coup de rails | Il balaie avec les vieux rails de la mine | 180 | 45 |
|  | Éclats de cristal | En zone autour de lui | 145 | 36 |
|  | Racines | T'attrapent 1 s | 120 | 30 |
|  | Il plonge et ressort sous toi | Son gros coup ; le sol tremble avant | 300 | 75 |
| **The Rat Archivist** (Scroll Master, 38) | Coup de tube | Le coup de base | 140 | 35 |
|  | Le plafond tombe | De la poussière tombe 0,8 s avant | 230 | 58 |
|  | Grand éboulement | Son gros coup, toute une moitié de la salle | 290 | 72 |
|  | Rats mineurs | Appelle 4 rats | — | — |

#### The Moor

| Créature (rang, difficulté) | Attaque | Ce qu'elle fait | Dégâts | Minimum |
|---|---|---|---|---|
| **Worker Ant** (Commune, 28 à 38) | Morsure | Le coup de base | 45 | — |
| **Soldier Ant** (Commune, 32 à 42) | Cisailles | Le coup de base | 82 | — |
|  | Jet d'acide | À distance, baisse ta Défense 5 s | 57 | — |
| **Bog Brute** (Commune, mais seule, 30 à 42) | Frappe le sol | Onde de 4 m : saute ou roule | 110 | — |
|  | Coup de poing | Le coup de base | 86 | — |
|  | Pierre lancée | À distance | 74 | — |
| **Wingguard** (Plus rare, 38 à 44) | Plongée | Du haut | 155 | — |
|  | Dard | Plus du poison pendant 5 s | 105 + 7 par seconde, 5 s | — |
| **The Ant Queen** (Chef de faction et sacrée, 46) | Mandibules | Le coup de base | 230 | 58 |
|  | Acide royal | En zone, baisse ta Défense 6 s | 185 | 46 |
|  | L'écrasement | Elle se lève et retombe sur toi | 390 | 98 |
|  | Ouvrières | Elle pond 3 ouvrières | — | — |
| **The Millgrinder** (Mini-boss, 38) | Mandibules | Le coup de base | 160 | 40 |
|  | Poussée vers la meule | Te pousse vers la pierre qui tourne | 115 | 29 |
|  | La meule | Si tu la touches | 230 | 58 |
|  | Sacs de farine | Pas de dégâts : tu vois mal 3 s | — | — |
| **The Hollow Rider (1re fois)** (Très rare, 65) | Charge à cheval | Son gros coup | 430 | 108 |
|  | Coup d'épée | Le coup de base | 320 | 80 |
|  | Cri glacé | Pas de dégâts : te ralentit 3 s | — | — |
| **The Stone Shepherd** (Scroll Master, 42) | Coup de bâton | Le coup de base | 155 | 39 |
|  | Pierres qui roulent | En ligne : roule de côté | 235 | 59 |
|  | Pierre levée | Il en renverse une sur toi | 325 | 81 |
|  | Brouillard | Pas de dégâts : tu vois à 5 m | — | — |

#### The Mire

| Créature (rang, difficulté) | Attaque | Ce qu'elle fait | Dégâts | Minimum |
|---|---|---|---|---|
| **Giant Leech** (Commune, 40 à 54) | Ventouse | Le coup de base | 63 | — |
|  | Elle te draine | Tant qu'elle est collée | 8 par seconde | — |
| **Ox-Toad** (Commun, 42 à 56) | Langue | Portée 6 m, te tire vers lui | 99 | — |
|  | Saut écrasant | Son gros coup | 125 | — |
| **Mosquito Swarm** (Commune, 40 à 56) | Piqûres | Chaque seconde où tu es dedans | 24 | — |
| **Eel** (Commune, 46 à 56) | Morsure | Le coup de base | 86 | — |
|  | Décharge | Te paralyse 0,5 s | 68 | — |
| **The Drowned** (Plus rares, 49 à 59) | Agrippe | Te retient 1 s | 135 | — |
|  | Noyade | Si deux t'agrippent : ils te tirent sous l'eau | 20 par seconde | — |
| **The Drowned Reeve** (Gardien, 56) | Agrippe | Te retient 1 s | 150 | 38 |
|  | Chaîne d'ancre | Il la balaie tout autour | 240 | 60 |
|  | Ancre jetée | Son gros coup, à distance | 330 | 82 |
| **The Toad Mother** (Très rare et sacrée, 64) | Langue géante | Te tire vers elle | 385 | 96 |
|  | Elle plonge et ressort sous toi | Son gros coup ; des bulles avant | 475 | 119 |
|  | Chant | Pas de dégâts : te ralentit 4 s | — | — |
|  | Crapauds | Appelle 3 crapauds-bœufs | — | — |
| **Big Stew** (Boss en plus, 64) | Boulettes de bouette | Te ralentissent | 225 | 56 |
|  | Vague de bouette | Devant lui | 340 | 85 |
|  | Il s'écrase sur toi | Son gros coup ; il gonfle 0,8 s avant | 560 | 140 |
|  | Les 3 petits tas | Quand il se sépare : chacun | 180 | 45 |
| **The Drowned Mapmaker** (Scroll Master, 56) | Cartes-lames | 3 cartes qui coupent | 3 × 100 | 3 × 25 |
|  | Coup de main noyée | Le coup de base | 205 | 51 |
|  | Vers l'eau profonde | Elle te tire dans l'eau | 340 | 85 |
|  | Noyade | Dans l'eau profonde, par seconde | 21 par seconde | — |

#### The Random Forest

| Créature (rang, difficulté) | Attaque | Ce qu'elle fait | Dégâts | Minimum |
|---|---|---|---|---|
| **The Mega Tree** (Très rare, 66) | Racines | Phase 1 | 285 | 71 |
|  | Branches | Phase 2, elles balaient | 330 | 82 |
|  | Pousses | Des cosses tombent ; chaque pousse | 110 | 28 |
|  | Le cœur pulse | Phase 3, une onde de sève | 485 | 121 |
| **The Thousandface** (Boss en plus, 70) | Charge de cerf | Phase 1 | 440 | 110 |
|  | Coup de bois | Phase 1 | 295 | 74 |
|  | Piqué | Phase 2 | 490 | 122 |
|  | Rubans de lumière | Phase 3, 3 coups | 3 × 220 | 3 × 55 |
|  | Rayons des yeux | Phase 3, son gros coup | 540 | 135 |
| **The Trail Fool** (Scroll Master, 64) | Grelots | Pas de dégâts : inverse tes directions 4 s | — | — |
|  | Coup de bâton | Le coup de base | 190 | 48 |
|  | Coup de pied du fou | Te fait tomber | 285 | 71 |
|  | Il tombe des arbres | Son gros coup | 420 | 105 |

#### The Blood Quarter

| Créature (rang, difficulté) | Attaque | Ce qu'elle fait | Dégâts | Minimum |
|---|---|---|---|---|
| **Blood Crow** (Commun, 60 à 69) | Coup de bec | Plus un saignement de 4 s | 96 + 5 par seconde, 4 s | — |
|  | Plongée | Du haut | 140 | — |
| **Bleeder** (Commun, 62 à 72) | Morsure | Plus un saignement de 4 s | 120 + 5 par seconde, 4 s | — |
| **Khemdeck Warrior** (Plus rare, 64 à 72) | Hache-scie | Plus un saignement de 4 s | 255 + 5 par seconde, 4 s | — |
|  | Arbalète en rafale | 3 carreaux | 3 × 100 | — |
|  | Grenade de sève | En zone, plus une brûlure de 3 s | 170 + 7 par seconde, 3 s | — |
| **Khemdeck Warlord** (Gardien, 69) | Hache à deux chaînes | Plus un saignement de 4 s | 295 + 5 par seconde, 4 s | 74 |
|  | Coup d'épaule | Te repousse | 220 | 55 |
|  | Le grand coup de scie | Son gros coup | 445 | 111 |
| **Rusk Khemdeck, the Iron Mouth** (Chef de faction, 72) | Lance-sève | Flammes rouges, plus une brûlure de 3 s | 270 + 7 par seconde, 3 s | 68 |
|  | Poing de fer | Le coup de base | 340 | 85 |
|  | Explosion de sève | Son gros coup ; le réservoir siffle avant | 495 | 124 |
|  | Guerriers | Appelle 2 guerriers | — | — |
| **The Walking Tree** (Très rare, 82) | Coup de branche | Large | 540 | 135 |
|  | Racines | En ligne | 405 | 101 |
|  | Pluie de sève | Brûlure en zone pendant 3 s | 9 par seconde, 3 s | — |
|  | Il aspire les saigneurs | Pas de dégâts : il se soigne | — | — |
| **The Red Clerk** (Scroll Master, 72) | Plume rouge | Le coup de base | 260 | 65 |
|  | Jet d'encre | En zone | 320 | 80 |
|  | Il écrit ton nom | Pas de dégâts : ta Défense baisse 15 s | — | — |
|  | Le registre se ferme | Son gros coup | 475 | 119 |
|  | Khemdeck | Appelle 2 Khemdeck | — | — |

#### The Whitepeaks et The Great Crater

| Créature (rang, difficulté) | Attaque | Ce qu'elle fait | Dégâts | Minimum |
|---|---|---|---|---|
| **The Mitts** (Communes, 70 à 80) | Agrippe | Te retient 1 s | 125 | — |
|  | Claque | Le coup de base | 150 | — |
|  | Applaudissement | À deux, tu es écrasé entre elles | 250 | — |
| **Glacier Tortoise** (Commune, mais seule, 72 à 80) | Coup de tête | Le coup de base | 215 | — |
|  | Pics de glace | En ligne | 175 | — |
|  | Sapins qui tombent | Autour d'elle | 190 | — |
| **The Shiverling** (Commun, 72 à 80) | Coup de bec | Le coup de base | 140 | — |
|  | Cri | 3 glaçons tombent | 3 × 75 | — |
|  | Petite avalanche | Te pousse | 175 | — |
| **Snowmaw** (Commune, 74 à 80) | Elle se ferme | Te tient 2 s | 190 | — |
| **Dwarf Mage Apprentice** (Plus rare, 74 à 80) | Lance de glace | À distance | 250 | — |
|  | Mur de glace | Pas de dégâts : bloque 5 s | — | — |
| **Glacier Tortoise ancienne** (Gardien, 77) | Coup de tête | Le coup de base | 350 | 88 |
|  | Pics de glace | En ligne | 285 | 71 |
|  | La forêt tombe | Son gros coup : les sapins de son dos | 450 | 112 |
| **Frostmage Haldis** (Chef de faction, 80) | Lance de glace | Le coup de base | 325 | 81 |
|  | Stalactites | Elles tombent ; une ombre 0,8 s avant | 400 | 100 |
|  | Tempête de grêle | Son gros coup, toute la salle | 550 | 138 |
|  | Murs de glace | Pas de dégâts : elle se cache | — | — |
| **The Frost Wyrm** (Très rare, 90) | Morsure | Son gros coup de base | 530 | 132 |
|  | Souffle de givre | En cône, plus un gel de 1 s | 440 | 110 |
|  | Coup de queue | Te projette | 470 | 118 |
|  | Le lac casse | Pas de dégâts : tu tombes dans l'eau glacée | — | — |
| **The Frozen Surveyor** (Scroll Master, 80) | Coup de bloc | Le coup de base | 310 | 78 |
|  | Pics de glace | Sortent du sol | 385 | 96 |
|  | Tempête | Pas de dégâts : froid +40 | — | — |
|  | Il tombe sur toi | Son gros coup, avec son bloc de glace | 600 | 150 |
| **Gillgob lancier** (La meute de The Hollow Moon, 84) | Coup de lance | Le coup de base | 140 | 35 |
|  | Lance jetée | De loin | 165 | 41 |
| **Gillgob pêcheur** (La meute, 84) | Filet | T'immobilise 2 s si tu ne roules pas | 55 | 14 |
|  | Coup de rame | Le coup de base | 110 | 28 |
| **Gillgob guetteur** (La meute, 84) | Cailloux | Lancés des arches | 69 | 17 |
| **Gillgob nageur** (La meute, 84) | Morsure | Sort du bassin | 220 | 55 |
|  | Jet d'eau noire | T'aveugle 3 s | 69 | 17 |
| **The One Eye Marine** (Boss en plus, 84) | Il fonce, la gueule ouverte | Le coup de base | 520 | 130 |
|  | Aspiration et morsure | Son gros coup, si tu ne nages pas assez fort | 725 | 181 |
|  | Coup de queue | Le coup de base | 435 | 109 |
|  | Les chaînes | Tout autour de lui | 375 | 94 |
|  | Rayon de l'œil | Te suit | 580 | 145 |

#### The Ruins

| Créature (rang, difficulté) | Attaque | Ce qu'elle fait | Dégâts | Minimum |
|---|---|---|---|---|
| **Rusted Sentinel** (Commune, 72 à 78) | Coup de matraque | Le coup de base | 160 | — |
|  | Rafale de clous | À distance, 3 clous | 3 × 62 | — |
| **Scuttler** (Commun, 74 à 80) | Il explose | S'accroche à toi, puis zone | 155 | — |
| **Harvester** (Plus rare, 78 à 84) | Charge des lames | En ligne droite : esquive de côté | 400 | — |
| **The Warden Engine** (Mini-boss, 86) | Quatre bras | 4 coups à la suite | 4 × 180 | 4 × 45 |
|  | Rayon du cœur | À distance | 410 | 102 |
|  | Les chenilles foncent | Son gros coup | 640 | 160 |
| **The Survey Unit** (Scroll Master, 84) | Rayon de mesure | Laser, le coup de base | 350 | 88 |
|  | Petits drones | 3 drones | 3 × 100 | 3 × 25 |
|  | Le grand balayage | Son gros coup, laser tout autour | 550 | 138 |

#### The Floating Isles

| Créature (rang, difficulté) | Attaque | Ce qu'elle fait | Dégâts | Minimum |
|---|---|---|---|---|
| **Puffcap Glider** (Commun, 82 à 88) | Bombe de spores | En zone, tu vois flou 3 s | 155 | — |
|  | Piqué | Te pousse | 180 | — |
| **Spore Huffer** (Commun, 84 à 90) | Petits champignons | 3 qui explosent | 3 × 86 | — |
|  | Nuage de couleurs | Pas de dégâts : contrôles inversés 3 s | — | — |
| **Crystal Rider** (Commun, mais seul, 84 à 92) | Coup de racine | Le coup de base | 275 | — |
|  | Crystal Shards | Pluie de 6 éclats | 6 × 58 | — |
| **Shroom Seer** (Plus rare, 86 à 92) | Spore acide | Baisse ta Défense 6 s | 175 | — |
|  | Éclair de cristal | En ligne | 330 | — |
| **Le plus gros Crystal Rider** (Gardien, 89) | Coup de racine | Le coup de base | 445 | 111 |
|  | Crystal Shards | Pluie de 6 éclats | 6 × 94 | 6 × 24 |
|  | Il frappe le pont | Son gros coup | 515 | 129 |
| **Bigcap** (Chef de faction, 92) | Coup de chapeau | Le coup de base | 340 | 85 |
|  | Écrasement du géant | Phase géant, son gros coup | 625 | 156 |
|  | Les 5 gnomes | Chacun | 140 | 35 |
|  | Pluie de cristaux | Phase où il flotte, 6 cristaux | 6 × 115 | 6 × 29 |
| **The Wind Serpent** (Très rare, 99) | Il traverse | En ligne, son gros coup | 715 | 179 |
|  | Tornade | T'aspire et te jette | 585 | 146 |
|  | Éclair | 3 cercles au sol 1 s avant | 490 | 122 |
|  | Plumes tranchantes | Pluie de 10 plumes | 10 × 130 | 10 × 32 |
| **The Lost One** (Scroll Master, 92) | Coup de cartes | Le coup de base | 325 | 81 |
|  | Il se téléporte et frappe | Dans ton dos | 405 | 101 |
|  | L'île tombe | Son gros coup : la petite île sous toi | 595 | 149 |

#### The Peak

| Créature (rang, difficulté) | Attaque | Ce qu'elle fait | Dégâts | Minimum |
|---|---|---|---|---|
| **Rockslide** (Danger (palier 1), —) | Pierres qui tombent | Une ombre 1,5 s avant | 95 | — |
| **Mad Goat** (Commune, 85 à 87) | Coup de cornes | Te pousse de 4 m | 185 | — |
| **Stone Eagle** (Commun, 88 à 90) | Serres | Le coup de base | 205 | — |
|  | Il t'enlève | Te lâche de 10 m : dégâts de chute | 80 | — |
| **Ice Wraith** (Commun, 91 à 93) | Toucher glacé | Plus un gel de 1 s | 195 | — |
|  | Cri | Pas de dégâts : froid +30 | — | — |
| **Summit Warden** (Commun, mais rare, 94 à 96) | Quatre coups | À la suite | 4 × 140 | — |
|  | Il frappe le sol | Onde | 280 | — |
|  | Rayon de la rune | À distance | 310 | — |
| **Old Meg Rime** (Boss rare, 60) | Morsure | Le coup de base | 285 | 71 |
|  | Coup de queue | Te fait tomber | 230 | 58 |
|  | Jet d'eau glacée | Froid +40 | 265 | 66 |
|  | Elle plonge et ressort sous toi | Son gros coup ; des bulles avant | 380 | 95 |
| **The Peak Elder** (Très rare et sacré, 100) | Coup de cornes | Son gros coup, te projette hors de l'anneau | 825 | 206 |
|  | Avalanche | Descend la pente | 660 | 165 |
|  | Coup de sabot | Le coup de base | 430 | 108 |
|  | Souffle de l'hiver | Pas de dégâts : froid +100 | — | — |
| **The Last Guide** (Scroll Master, 96) | Coup de piolet | Le coup de base | 400 | 100 |
|  | Il coupe ta corde | Tu glisses | 515 | 129 |
|  | La corniche casse | Son gros coup | 625 | 156 |

#### Le château

| Créature (rang, difficulté) | Attaque | Ce qu'elle fait | Dégâts | Minimum |
|---|---|---|---|---|
| **Captain Bristol Berry (château)** (Château, 95) | Coup de lance | Le coup de base | 435 | 109 |
|  | Choc | Te paralyse 1,5 s | 250 | 62 |
|  | Lance tournante | Son gros coup | 775 | 194 |
| **Aldric Thorne** (Château, 96) | Flèches | 3 à la suite | 3 × 380 | 3 × 95 |
|  | Couteau de chasse | De près | 470 | 118 |
|  | Piège à loup | Te retient 1 s | 315 | 79 |
|  | Les bêtes empaillées | Elles se lèvent ; chaque coup | 250 | 62 |
| **Régent** (Château, 98) | Doigts-ciseaux | 4 coups | 4 × 225 | 4 × 56 |
|  | Fils | T'attachent 2 s | 160 | 40 |
|  | Il coud le sol | Des lignes de fils sortent du plancher | 480 | 120 |
|  | Les mannequins | Chaque coup | 255 | 64 |
|  | Le grand point | Son gros coup | 800 | 200 |
| **Le roi Dunmere V, phase 1** (Le roi, 100) | Coups d'épée | 3 à la suite | 3 × 310 | 3 × 78 |
|  | Le Manteau fouette | Frappe à 6 m | 620 | 155 |
|  | Il ressort derrière toi | Après 3 s dans le Manteau | 520 | 130 |
|  | Les vitraux | Éclairs gris | 520 | 130 |
|  | Coup à deux mains | Son gros coup | 860 | 215 |
| **Le roi Dunmere V, phase 2** (Le roi, 100) | Pattes d'araignée | 4 coups | 4 × 290 | 4 × 72 |
|  | La langue | Te tire vers la bouche | 650 | 162 |
|  | Tentacules | Te retiennent 1 s | 540 | 135 |
|  | La grande bouche | Son gros coup | 900 | 225 |
|  | Pluie de pustules | 6 qui éclatent, plus un poison de 4 s | 6 × 145 | 6 × 36 |
|  | Les morceaux | Une attaque par morceau, avec les dégâts de la créature d'où il vient | — | — |

**Les autres créatures** : les cerfs, les oiseaux et les bêtes qui fuient n'attaquent pas. Les **3 petits tas de Big Stew** et les **mannequins de Régent** sont dans les tableaux. **Les morceaux du roi** (phase 2) frappent avec l'attaque principale de la créature d'où ils viennent, avec les Dégâts de leur boss. [PROPOSÉ] Le combat complet de la phase 2 reste [À DÉCIDER].

**Pour Claude Code** : chaque attaque va dans `creatures.json` avec `name`, `damage` (le chiffre fixe), `hits` (le nombre de coups, par défaut 1), `min_damage` (boss seulement), `dot_per_s` et `dot_s` (poison, saignement, brûlure, noyade), `telegraph` (normal, heavy, room_wide) et ses effets (`slow_pct`, `armor_break_pct`, `stun_s`, `grab_s`, etc.).

---

## 11. La couture : patrons, mini-jeu et qualité

> **Les minéraux d'enchantement** [DÉCIDÉ] : tu poses toi-même les minéraux sur tes vêtements, à ton atelier (section 12.6).

> **Les souliers** [DÉCIDÉ] : les souliers que tu couds montent ta vitesse de déplacement (section 13.6). **Les bâts** des bêtes de somme se cousent aussi (section 3.8) [PROPOSÉ].

### 11.1 Le principe [DÉCIDÉ]

**Tu choisis un patron et les tissus, puis tu fais un petit mini-jeu de couture. Ta machine et tes ciseaux changent le résultat.** [DÉCIDÉ, Document maître] On coud à une **machine à coudre** placée dans ta grotte ou **dans n'importe laquelle de tes 12 cabanes** (section 6.4) [DÉCIDÉ]. **Première tâche du jeu : aller chercher ta machine à l'échoppe du Low, la mettre dans ton inventaire, puis la placer dans la grotte.** [DÉCIDÉ]

### 11.2 Les patrons [PROPOSÉ] les niveaux qui ne sont pas dans la section 4.10

Un **patron** est la forme d'une pièce. Chaque patron va dans **une case** du corps (section 13.0).

| Patron (*anglais*) | Case | Niveau du joueur | Tissus qu'il demande (pièce de style) |
|---|---|---|---|
| Tuque (*Beanie*) | Tête | 1 | 2 |
| Foulard (*Scarf*) | Visage | 1 | 1 |
| Shorts | Jambes | 1 | 2 |
| Hoodie | Torse | 2 | 4 (2 du tissu principal + 2 du 2e tissu pour la poche kangourou) |
| Mitaines (*Mittens*) | Mains | 2 | 1 |
| Cape | Dos | 2 | 3 |
| Cagoule (*Balaclava*) | Visage | 3 | 2 |
| Sac à dos (*Backpack*) | Dos | 3 | 3 |
| Pantalon (*Pants*) | Jambes | 5 | 3 |
| Bottes (*Boots*) | Pieds | 5 | 2 |
| Capuche, chapeau (*Hood, Hat*) | Tête | 8 | 2 |
| Gants (*Gloves*) | Mains | 10 | 2 |
| Manteau, veste, parka, ciré, tunique (*Coat, Jacket, Parka, Slicker, Tunic*) | Torse | 10 | 5 |
| Masque, casque (*Mask, Helmet*) | Visage / Tête | 12 | 2 |
| Leather Bag | Dos | 15 | 3 |
| Plastron, jambières, cuissardes (*Breastplate, Greaves, Waders*) | Torse / Jambes | 25 | 5 / 4 / 4 |
| Couronne, voile, gantelets (*Crown, Veil, Gauntlets*) | Tête / Visage / Mains | 40 | 3 / 2 / 3 |
| Tote SDF (*SDF Tote*) | Dos (ou à la main) | 1 | 2 |
| Robe | Torse | 40 | 6 |

- **Les patrons des pièces de créatures** (une recette nommée qui demande un tissu de créature) **se débloquent quand tu ramasses ce tissu pour la première fois**, peu importe ton niveau. [PROPOSÉ, section 4.10]
- **Les pièces sacrées** (pour faire entrer une créature) ont leur propre patron, donné par un **indice** (section 4 du scénario : « les matériaux se trouvent de différentes façons, parfois avec des indices ») : Old Moss te dit lui-même ce qu'il voudrait ; le patron de la Royal Carapace vient des goblins ; etc. [DÉCIDÉ] l'idée des indices
- **Combien de tissu pour une pièce nommée** : `tissus = tissus du patron` pour le tissu principal (les recettes de la section 13 le disent pièce par pièce).

### 11.3 Les machines et les ciseaux [DÉCIDÉ] qu'ils existent et changent le résultat ; [PROPOSÉ] les chiffres

| Machine (*anglais*) | Niveau du joueur | Prix | Rareté maximale du tissu | Qualité maximale | Temps de couture |
|---|---|---|---|---|---|
| 1. Treadle Machine | 1 | 40 $ | Peu commun | 95 % | × 1,5 |
| 2. Electric Machine | 12 | 600 $ | Rare | 105 % | × 1 |
| 3. Industrial Machine | 20 | 4 000 $ | Épique | 112 % | × 0,75 |
| 4. Master Machine | 35 | 25 000 $ | Mythique | 120 % | × 0,5 |

À l'échoppe, la vieille machine est la seule que tu peux payer au début : les autres sont là, derrière la vitre, trop chères. [DÉCIDÉ, Document maître]

| Ciseaux (*anglais*) | Niveau du joueur | Prix | Effet sur la phase 1 (la coupe) |
|---|---|---|---|
| Rusty Scissors | 1 | 5 $ | Tolérance 6 px |
| Steel Shears | 8 | 150 $ | Tolérance 10 px, +5 % au score de coupe |
| Master Shears | 20 | 2 500 $ | Tolérance 14 px, +10 % au score de coupe |

**Temps de couture de base** (en temps du jeu) : Commun 20 min, Peu commun 30 min, Rare 1 h, Épique 1 h 30, Légendaire 2 h, Mythique 3 h. Multiplié par le temps de la machine.

### 11.4 Le mini-jeu de couture [PROPOSÉ]

Trois phases courtes (**30 secondes au total**). La caméra passe au-dessus de la table, vue de haut. Musique plus calme. Chaque phase donne un score de 0 à 100.

**Cut**, environ 10 secondes
- Le tissu est étalé sur la table. Le **patron** est dessiné dessus en **pointillés blancs**.
- Le joueur **tient le clic** et **suit les pointillés** avec les ciseaux (la souris). Les ciseaux avancent tout seuls à vitesse fixe ; le joueur contrôle seulement la direction.
- Score = % du trajet resté à l'intérieur de la **tolérance** des ciseaux (6, 10 ou 14 pixels à 1080p).
- Look : on voit le tissu se couper, une ligne nette derrière les ciseaux, des petits fils qui volent.

**Stitch**, environ 12 secondes
- Le tissu avance sous l'aiguille. Une **jauge de vitesse** avec une **zone verte** qui bouge.
- Le joueur **tient la pédale** (barre Espace) pour accélérer et la lâche pour ralentir : il faut garder l'aiguille dans la zone verte.
- Aux **coins** (3 à 5, marqués d'une flèche), il faut **cliquer au bon moment** pour tourner le tissu.
- Score = % du temps passé dans le vert − 10 par coin raté.
- Look : l'aiguille monte et descend vite, une ligne de points se dessine, le son de la machine accélère et ralentit.

**Finish**, environ 8 secondes
- Le joueur choisit **avec ou sans logo SDF**. Avec logo : le logo apparaît en **Times étiré** (section 16.8), à sa place pour ce patron (tuque : sur le bord ; cagoule : sur le front ; hoodie : sur la poitrine ; shorts : sur la jambe gauche ; tote : gros SDF + un numéro). [DÉCIDÉ] les places
- Un **anneau** se resserre sur le logo : **cliquer quand il est dans le cercle parfait**. 3 essais pour 3 couches de fil.
- Sans logo : le même anneau pour l'ourlet.
- Score = moyenne des 3 essais (parfait 100, bon 70, raté 30).

**La qualité finale**

```
score  = 0,35 × coupe + 0,45 × couture + 0,20 × finition      (0 à 100)
qualité = 0,80 + 0,40 × score / 100                           (0,80 à 1,20)
qualité = min(qualité, qualité maximale de la machine)
```

- **La qualité multiplie toutes les stats** de la pièce (10.8), **sa valeur** (section 4.9) et **la chance de faire rejoindre** (section 4.2).
- **Quick Sew** : pour ne pas refaire le mini-jeu cent fois, un bouton coud sans mini-jeu, à **90 %** de qualité (ou au maximum de la machine s'il est plus bas).
- **Les couturiers** du culte cousent à une qualité fixe : **85 % + trust/5 %**, maximum 105 % (section 4.4). [PROPOSÉ]

### 11.5 Le logo SDF [DÉCIDÉ]

- Police **Times**, **étirée** (plus haute que large), en lettres capitales **S D F**. Section 16.8 pour le détail visuel.
- **Une pièce avec le logo vaut 20 % de plus** (section 4.9) et compte pour le **Set SDF** (section 14.1).
- **Après le Rag Edict** (50 %), porter le logo sur la High Street et au château fait venir la Garde (section 3.6).

### 11.6 Les teintures [PROPOSÉ]

Une pièce peut être **teinte** à la machine pour changer sa couleur, **sans changer ses stats**. Ça sert au Style et au look.

| Teinture | Vient de | Couleur |
|---|---|---|
| Noir profond (*Deep Black*) | Octopus Ink | #0A0A0E |
| Rouge sang (*Blood Red*) | Red Sap | #8A0A1A |
| Violet (*Glow Violet*) | Chapeaux de sporelings | #6A3A9A |
| Vert marais (*Bog Green*) | Lentilles d'eau du marais | #4A6A2A |
| Bleu glace (*Ice Blue*) | Glace éternelle | #8FE4FF |
| Blanc (*Bone White*) | Os broyés (n'importe quelle créature) | #E8E0D0 |
| Or (*Gold*) | Pépites d'or des Sky Gnomes, fondues | #D8B050 |

---

## 12. Les armes

### 12.1 Qui fait les armes [DÉCIDÉ] seulement les nains

- **Seuls les nains font les armes. Tu ne couds jamais une arme. Au début, tu te bats avec tes poings.** [DÉCIDÉ]
- **Dagny** (forge sur roues au marché du Low, section 8.2) forge les armes **Communes** et **Peu communes**. [PROPOSÉ]
- **Ironroot Hold** (Varn) forge les armes **Rares et plus**, **après l'entrée de Thane Gorrim** dans le culte. [PROPOSÉ]
- **Les armes khemdeck** (semi-tech) : tu ramènes leurs **pièces**, et **Varn les reforge** pour toi. Pareil pour le Deathspitter, fait avec les champignons acides des Sky Gnomes. [PROPOSÉ]
- **L'Undercroft** (black market, section 5.6) vend **parfois** des armes naines volées : 1 arme au hasard par semaine, de la rareté de ton niveau, au **double** du prix de forge. [PROPOSÉ]
- **Lucan Pell**, le prêteur sur gages, **revend** le Nail Club de Dagny (30 $) : c'est une arme faite par les nains, il ne fait que la revendre. [PROPOSÉ]
- **Tu apportes les matériaux, les nains forgent** et prennent un **prix de forge**. Plus l'arme est rare, plus il faut des matériaux de créatures rares. [PROPOSÉ dans le scénario]

**Le prix de forge** [PROPOSÉ] :

| Rareté | Prix de forge | Temps de forge (temps du jeu) |
|---|---|---|
| Commune | 20 $ | Tout de suite |
| Peu commune | 80 $ | 1 h |
| Rare | 400 $ | 3 h |
| Épique | 2 500 $ | 6 h |
| Légendaire | 15 000 $ | 12 h |
| Mythique | 40 000 $ | 24 h |

**La qualité d'une arme** : les nains forgent toujours à **100 %**. Si tu apportes **3 Crystal Shards** en plus, Varn forge à **110 %** (la qualité multiplie l'Attaque). [PROPOSÉ]

**Pas de niveau requis** [DÉCIDÉ] : tu portes une arme dès que les nains te l'ont forgée (section 3.3).

### 12.2 Les familles d'armes (comment elles se jouent) [PROPOSÉ]

Chaque arme appartient à une **famille**. La famille décide des **animations**, de la **portée** et de l'**enchaînement**.

| Famille | Portée | Enchaînement | Coup chargé | Animations à faire |
|---|---|---|---|---|
| Poings (*Fists*) | 1,2 m | Gauche, droite, crochet (3 coups) | Uppercut, repousse de 2 m | Boxe de rue, garde basse |
| Lames courtes (*Short blades*) | 1,5 m | 3 coups rapides en diagonale | Coup d'estoc qui fait saigner 2 s | Tenue inversée pour les dagues |
| Haches et masses (*Heavy*) | 2 m | 2 coups larges, lents | Coup vertical au sol, onde de 2 m | Tenue à deux mains |
| Lances (*Spears*) | 3 m | 2 estocs + 1 balayage | Charge de 4 m vers l'avant | |
| Fouet (*Whip*) | 6 m | 2 coups en arc | Attrape et tire l'ennemi | |
| Distance (*Ranged*) | 25 à 40 m | Tir au clic, viser avec la souris (le personnage se tourne vers le curseur) | Tir chargé : 200 % | Recharge visible (arbalète) |

**Le son des coups** : chaque famille a 3 sons d'impact sur la chair, 2 sur le métal, 2 sur la pierre (section 17).

### 12.3 Toutes les armes

Les stats (Att, VA, spécial, matériaux) sont celles du scénario, **[PROPOSÉ]**. Le **DPS** = Att × VA (sans les bonus des vêtements ni la Défense de la cible). Les descriptions visuelles sont **[PROPOSÉ]**. Toutes les armes sont **faites de pièces récupérées et rafistolées** : rien n'est neuf, sauf chez les nains où le métal est propre mais simple.

**Le tableau complet** (30 lignes, dont les Bare Fists) :

| # | Arme (*nom dans le jeu*) | Rareté | Att | VA | DPS | Famille | Spécial | Matériaux | Forgée par |
|---|---|---|---|---|---|---|---|---|---|
| 0 | Bare Fists | Aucune | 5 | 2,0 | 10 | Poings | Aucun | Rien | — |
| 1 | Rusty Knife | Commun | 8 | 1,6 | 12,8 | Lames courtes | Aucun | 2 ferrailles | Dagny |
| 2 | Scrap Knuckles | Commun | 9 | 1,9 | 17,1 | Poings | Aucun | 2 ferrailles | Dagny |
| 3 | Nail Club | Commun | 12 | 1,0 | 12 | Haches et masses | Aucun | 2 bois, 10 clous | Dagny |
| 4 | Goblin Hatchet | Peu commun | 17 | 1,2 | 20,4 | Haches et masses (à une main) | Aucun | 4 ferrailles volées au camp goblin | Dagny |
| 5 | Machette (*Machete*) | Peu commun | 16 | 1,4 | 22,4 | Lames courtes | Coupe les ronces de Blackwood | 2 fers, 1 Imp hide | Dagny |
| 6 | Hunting Spear | Peu commun | 18 | 1,1 | 19,8 | Lances | Longue portée | 3 Blackwood Timber, 1 fer | Dagny |
| 7 | Chitin Dagger | Peu commun | 18 | 1,7 | 30,6 | Lames courtes | +10 % de critique | 4 chitines de fourmi | Dagny |
| 8 | Bog Axe | Rare | 30 | 0,9 | 27 | Haches et masses | Repousse l'ennemi | 3 os de Bog Brute, 2 fers | Ironroot |
| 9 | Rune knuckles [démo] | Rare | 22 | 1,8 | 39,6 | Poings | +50 % aux dégâts des poings [démo] | 2 cristaux d'Ironroot, 2 Gloomfur | Ironroot |
| 10 | Chitin Mace | Rare | 32 | 0,9 | 28,8 | Haches et masses | 15 % de chance d'assommer 1 s | 6 chitines de Soldier Ant | Ironroot |
| 11 | Dwarven Crossbow | Rare | 26 | 0,7 | 18,2 | Distance | À distance | 3 fers, 2 nerfs de Bog Brute | Ironroot |
| 12 | Harpon (*Harpoon*) | Rare | 28 | 1,0 | 28 | Lances (et lancer) | Se lance et ramène l'ennemi vers toi | 3 Ox-Toad Bone, 1 corde (Mother Agathe, 10 $) | Ironroot |
| 13 | Ironroot Hammer | Rare | 38 | 0,8 | 30,4 | Haches et masses | Gros dégâts aux Glacier Tortoises et aux créatures de cristal | 4 fers d'Ironroot | Ironroot |
| 14 | Spore Staff | Rare | 24 | 1,1 | 26,4 | Lances | Lance un nuage de poison | 3 Great Cap Wood | Ironroot |
| 15 | Reed Sickle | Rare | 33 | 1,3 | 42,9 | Lames courtes | Vol de vie 5 % | 2 fers, 2 toiles de joncs, 4 dents de sangsue | Ironroot |
| 16 | Queen's Stinger | Épique | 34 | 1,7 | 57,8 | Lames courtes | Empoisonne : 3 dégâts par seconde | 1 Wingguard Stinger | Ironroot |
| 17 | Shock Lance | Épique | 40 | 1,1 | 44 | Lances | Choc qui ralentit | 2 batteries de Guard Drone, 3 fers | Ironroot |
| 18 | Ice Pick | Rare | 36 | 1,4 | 50,4 | Lames courtes | +20 % de dégâts aux créatures de la neige | 3 glaces éternelles, 2 fers | Ironroot |
| 19 | Frost Mace | Épique | 46 | 0,8 | 36,8 | Haches et masses | Gèle l'ennemi 2 s | 1 Frozen Heart | Ironroot |
| 20 | Khemdeck Motor Crossbow | Épique | 40 | 1,5 | 60 | Distance | À distance, tire en rafale | 1 moteur khemdeck | Varn (reforge) |
| 21 | Khemdeck Sawaxe | Épique | 52 | 2,2 | 114,4 | Haches et masses | Fait saigner, mais fait du bruit : tout le coin t'entend | 1 moteur khemdeck, 6 Bleeder Teeth | Varn (reforge) |
| 22 | Blood Blade | Épique | 55 | 1,3 | 71,5 | Lames courtes | Vol de vie 10 % | 3 fers d'Ironroot, 4 sèves rouges | Ironroot |
| 23 | Nail Gun | Épique | 48 | 1,0 | 48 | Distance | À distance, traverse deux ennemis | 4 pièces khemdeck, 2 poudres des nains | Varn (reforge) |
| 24 | Cloud Whip | Épique | 50 | 1,8 | 90 | Fouet | Très longue portée, plus fort sur les îles | 5 plumes-nuages | Ironroot |
| 25 | Deathspitter | Épique | 58 | 1,0 | 58 | Distance | Jet d'acide qui baisse la défense | 3 champignons acides | Varn (reforge) |
| 27 | Elder's Axe | Légendaire | 85 | 1,0 | 85 | Haches et masses | Ignore 30 % de la défense | 1 Elder Horn du Pic | Ironroot |
| 28 | Hollow Rider's Blade | Mythique | 92 | 1,3 | 119,6 | Lames courtes (longue) | Dégâts d'ombre en plus. La nuit, +25 % | 3 Wraith silk, le Hollow Rider's Broken Blade | Varn |
| 29 | Cloak Fang | Mythique | 110 | 1,4 | 154 | Lames courtes (longue) | Vol de vie 15 %. Les créatures ont peur de toi | Le Shred of the Thousand-Hide Cloak, après le roi | Varn |

**Note d'équilibrage** [PROPOSÉ] : la Khemdeck Sawaxe a un DPS très haut pour sa rareté (114). C'est voulu : elle **fait du bruit** et **attire tout le coin** (toutes les créatures à 40 m viennent), et elle demande des pièces du Blood Quarter. Si elle domine trop en jeu, baisser sa VA à 1,6.

**Les précisions des spéciaux** [PROPOSÉ] :

| Spécial | Règle exacte |
|---|---|
| Coupe les ronces | Les murs de ronces noires de Blackwood (chemins fermés vers les coins secrets) se coupent en 3 coups. Sans machette : impossible. |
| Longue portée | Portée 3 m au lieu de 1,5 m. |
| +10 % de critique | S'ajoute au Crit total. |
| Repousse | Pousse la cible de 3 m (les gros, Bog Brute, golems, boss : 1 m). |
| +50 % aux poings | Les dégâts de **toutes** les attaques des poings × 1,5 (le Att des knuckles compte comme une arme de poings). |
| Assommer | 15 % par coup, 1 s ; les boss : limite de 1 fois toutes les 15 s (10.5). |
| Ramène l'ennemi | Clic droit : lance le harpon à 12 m. Un ennemi normal est tiré jusqu'à toi ; un gros, c'est toi qui es tiré jusqu'à lui. Recharge 4 s. |
| Golems et gardiens | × 1,5 de dégâts aux Glacier Tortoises, aux gnomes montés-cristal, aux gardiens du sommet et au golem ancien. |
| Nuage de poison | Clic droit : un nuage de 3 m qui reste 4 s. Les ennemis dedans perdent **la moitié de l'Attaque de l'arme** par seconde (un nombre fixe). [PROPOSÉ] Recharge 8 s. |
| Vol de vie X % | S'ajoute au vol de vie des vêtements (maximum 30 % au total). |
| Empoisonne | 3 dégâts par seconde pendant 5 s, se cumule jusqu'à 5 fois (15 par seconde). |
| Choc qui ralentit | −30 % de Vitesse et de VA pendant 3 s. |
| +20 % aux créatures de la neige | Mitts, Glacier Tortoises, grelotteux, bouches-de-neige, apprentis, Wyrm, golem ancien, Haldis et ses mages. |
| Gèle 2 s | 20 % par coup. |
| Rafale | Tient le clic : 3 carreaux en 0,6 s, puis recharge 1,5 s. |
| Fait saigner, fait du bruit | Saignement 4 s à chaque coup. Le moteur tourne (son fort) : toutes les créatures à 40 m t'entendent et viennent. |
| Traverse deux ennemis | Le clou continue après le 1er ennemi et touche le suivant à 70 %. |
| Plus fort sur les îles | +25 % de dégâts sur les îles flottantes. Portée 6 m. |
| Baisse la défense | Comme la spore acide des gnomes : −20 % de Déf pendant 6 s, se cumule 3 fois. |
| Ignore 30 % de la défense | La Déf de la cible compte pour 70 % dans la formule. |
| Dégâts d'ombre | +20 % de l'Att en dégâts qui ignorent la Défense. La nuit, l'arme fait +25 % en tout. |
| Les créatures ont peur | Les créatures **communes** fuient au lieu d'attaquer si ta Vie et ta Déf sont **au moins le double** des stats conseillées de leur zone (section 10.4). |

### 12.4 À quoi ressemble chaque arme [PROPOSÉ]

Tailles pour un héros de **1,83 m**. Polygones : 150 à 600 triangles par arme. Texture 128 px (256 px pour les Légendaires et les Mythiques). Le métal propre des nains a un léger **reflet d'environnement** (sphère, section 16).

| # | Arme | Ce qu'on voit |
|---|---|---|
| 0 | Bare Fists | Les mains du héros, phalanges écorchées, ongles noirs. Un bandage sale autour du poing droit. |
| 1 | Rusty Knife | Lame de 18 cm, rouillée orange (#8A4A20), dents cassées sur le dos, manche entouré de **ruban électrique noir** qui se décolle. |
| 2 | Scrap Knuckles | Un **anneau de 4 trous** tordu dans un tuyau plat, gris (#6A6A6A), boulons soudés aux phalanges, du tissu de jute enroulé pour la prise. |
| 3 | Nail Club | Un **morceau de poutre** de 70 cm, bois gris (#7A6A50), plein de **gros clous** plantés de travers qui dépassent de 3 cm. |
| 4 | Goblin Hatchet | Petite hache de 45 cm, lame faite d'un **panneau de rue** martelé (on voit encore un bout de flèche jaune), manche d'os ficelé de corde. |
| 5 | Machette | Lame large de 50 cm, **noircie au feu**, tranchant brillant, poignée enroulée de **Imp hide** rouge brique (#6A2420). |
| 6 | Hunting Spear | Hampe de **Blackwood Timber** noir de 2 m, pointe de fer en feuille de 25 cm, des plumes de corbeau et des perles d'os attachées sous la pointe. |
| 7 | Chitin Dagger | Lame de 25 cm taillée dans une **plaque de chitine** brun-roux luisante (#6A3A1E), courbe, manche de corde. |
| 8 | Bog Axe | Hache à deux mains de 1 m, **lame en omoplate de Bog Brute** jaunâtre (#C8B888), cerclée de fer, manche de bois vert de vase. |
| 9 | Rune knuckles | **Deux coups-de-poing en fer nain** propres, gris acier, avec un **cristal violet** serti sur chaque phalange qui **brille** à chaque coup (émissif #9A6AFF), doublés de Gloomfur. [démo] |
| 10 | Chitin Mace | Masse de 80 cm, tête faite de **plaques de chitine de soldat** empilées en boule à pointes, manche de fer. |
| 11 | Dwarven Crossbow | Arbalète compacte de 70 cm, **fer noirci et bois clair**, corde en nerf beige, une petite manivelle sur le côté, des runes naines gravées. |
| 12 | Harpon | Hampe de 1,6 m, pointe barbelée en **Ox-Toad Bone** blanc (#E8E0D0), une **corde enroulée** à la ceinture du héros reliée au harpon. |
| 13 | Ironroot Hammer | Marteau à deux mains de 1,1 m, tête **cubique en Ironroot Iron** gris-bleu (#4A5A6A) avec des **runes gravées** qui brillent faiblement bleu, manche cerclé de cuir. |
| 14 | Spore Staff | Bâton de 1,7 m en **tige de Great Cap** violet pâle, le haut est un **petit chapeau** qui crache des spores (particules violettes en permanence). |
| 15 | Reed Sickle | Lame courbe de 40 cm, manche **tressé en joncs** vert-jaune, des **dents de sangsue** fixées le long du tranchant. |
| 16 | Queen's Stinger | Un **Wingguard Stinger** de 45 cm, noir luisant avec la pointe **jaune toxique** (#C8D838) qui goutte, monté sur une poignée de chitine. |
| 17 | Shock Lance | Hampe de métal de 2 m, la pointe est une **fourche à deux dents** reliée par des fils à une **Drone Battery** bleue scotchée sur la hampe ; des **étincelles bleues** sautent entre les dents. |
| 18 | Ice Pick | Un piolet de 60 cm, la pointe en **glace éternelle** bleu clair translucide (#8FE4FF), qui fume de froid (petite brume). |
| 19 | Frost Mace | Masse de 90 cm, la tête est un **Frozen Heart** (bloc de glace bleue avec une lueur au centre) pris dans une cage de fer ; du givre se forme sur le manche. |
| 20 | Khemdeck Motor Crossbow | Grosse arbalète de 1 m, **kaki et rouillée**, un **petit moteur** avec un tuyau d'échappement qui fume, un **chargeur** de carreaux sur le dessus, rafistolée avec du fil de fer. |
| 21 | Khemdeck Sawaxe | Une hache de 1,2 m dont la lame est une **chaîne de tronçonneuse** qui tourne, garnie de **Bleeder Teeth** ; moteur à corde sur le manche, fumée noire, **bruit énorme**. |
| 22 | Blood Blade | Épée courte de 70 cm, **Ironroot Iron** sombre, une **rigole rouge** au milieu de la lame où la **Red Sap** coule et brille (émissif #FF2A2A faible). |
| 23 | Nail Gun | Un **pistolet à clous de chantier** du vieux monde (jaune décoloré #B8A030) agrandi, canon prolongé avec un tuyau, une **bandoulière de clous** ; fumée à chaque tir. |
| 24 | Cloud Whip | Fouet de 6 m fait de **plumes-nuages** tressées blanc et bleu ciel, poignée en os ; il laisse une **traînée blanche** dans l'air. |
| 25 | Deathspitter | Une **cornemuse dégoûtante** : une poche de peau verte bourrée de champignons acides avec un **embout de cuivre**, attachée au bras ; elle crache un jet vert-jaune (#A8C838). Laide et qui sent le champignon pourri. |
| 27 | Elder's Axe | Hache à deux mains de 1,3 m, la lame est la **corne spirale** de The Peak Elder (blanc ivoire #E8E0C8), manche de bois clair, des **brins de laine argentée** noués. |
| 28 | Hollow Rider's Blade | Une **épée longue cassée** de 1 m, recollée par les nains avec du métal clair ; la lame est **noire** et une **lueur cyan** (#4EC8F0) court dans la cassure ; enroulée de **Wraith silk** qui flotte. La nuit, la lueur est plus forte. |
| 29 | Cloak Fang | Une lame de 90 cm faite d'un **croc géant** gris-jaune, la poignée est un **morceau du Thousand-Hide Cloak** (peaux cousues de fil noir) qui **bouge un peu** comme s'il respirait. Une ombre rouge sombre l'entoure. |

### 12.5 L'arme d'une créature sacrée

| Arme | Vient de | Att | VA | DPS | Spécial | Ce qu'on voit |
|---|---|---|---|---|---|---|
| Gorrim's Hammer | Thane Gorrim, quand il entre dans le culte [DÉCIDÉ] | 45 | 0,9 | 40,5 | **Fend la pierre et la glace** [PROPOSÉ dans le scénario] : ×1,5 de dégâts aux golems, aux gardiens de pierre et du sommet, et il casse en 1 coup les murs de glace et les rochers qui bloquent des passages au Pic et dans les Whitepeaks [PROPOSÉ] | Le marteau de guerre du chef nain : tête de fer noir gravée de runes **dorées**, manche entouré de cuir rouge, un **anneau de barbe** tressé pendu au bout. |

### 12.6 Les minéraux d'enchantement [DÉCIDÉ] l'idée ; [PROPOSÉ] le détail

**L'idée** [DÉCIDÉ] Patrick (14 déc.) : les **bons minéraux** que tu trouves (surtout dans l'Underground) sont **comme des enchantements** : tu les mets sur **tes armes** et **ton équipement** (tes vêtements). Chaque minéral a **sa spécialité**, et **les meilleurs sont au fond de l'Underground**. On en trouve aussi **un peu partout** ailleurs. [DÉCIDÉ]

**Comment ça marche** [PROPOSÉ] :
- **Les trous** : une pièce Commune ou Rare a **1 trou** ; une pièce Épique ou mieux en a **2**. Une arme a toujours **1 trou**, et 2 si elle est Épique ou mieux.
- **Qui les pose** : sur une **arme**, ce sont **les nains** (Varn, à Ironroot ou à ton armurerie), pour un peu d'argent. Sur un **vêtement**, **c'est toi**, à ton atelier : t'es l'artisan. Un petit mini-jeu de sertissage, comme une couture courte (section 11.4).
- **Les 3 qualités** : **Brut** (le bord de l'Underground et les veines un peu partout), **Taillé** (le milieu), **Pur** (le fond, et quelques boss). Plus c'est pur, plus l'effet est fort.
- **L'enlever** : tu peux retirer un minéral, mais il **casse** (tu le perds). Donc on réfléchit avant de le poser.
- **Le même minéral deux fois** sur une pièce, c'est non. Sur deux pièces différentes, oui, et les effets s'additionnent, avec un plafond (voir le tableau).
- **On le voit** : un minéral posé ajoute une petite pierre qui brille sur l'arme ou la pièce (section 13.0 : tout ce que tu portes se voit).

| # | Minéral | Couleur | Sur une arme | Sur un vêtement | Brut / Taillé / Pur | Plafond | Où |
|---|---|---|---|---|---|---|---|
| 1 | Ember Crystal | Rouge-orangé #C2471E | Brûlure : dégâts dans le temps | Résistance au froid | +10 / +20 / +30 | Froid +60 | Première salle, bord |
| 2 | Rimeshard | Bleu glace #8FD0F0 | Tes coups ralentissent | Résistance au chaud et au poison | 5 / 10 / 15 % | 30 % | Milieu |
| 3 | Stormstone | Violet #8A5CFF | Chance d'étourdir | Chance de renvoyer un coup | 3 / 6 / 10 % | 20 % | Milieu |
| 4 | Bloodstone | Rouge sombre #7A1018 | Vol de vie | Vie | 2 / 4 / 6 % ou +20 / +40 / +70 | 12 % / +200 | Milieu, Blood Quarter |
| 5 | Leadstone | Gris mat #5A5A60 | Fait reculer | Défense | +4 / +8 / +14 | +40 | Bord, un peu partout |
| 6 | Quickopal | Blanc à reflets #E8F0E8 | Vitesse d'attaque | Vitesse (Vit) | 3 / 6 / 10 % | Vit : suit le plafond de 160 % | Milieu |
| 7 | Shadestone | Noir bleuté #1A1E2A | Coups dans le dos plus forts | Moins de bruit : la Garde et les créatures te voient moins | 10 / 20 / 30 % | 50 % | Fond |
| 8 | Deepheart | Or pâle #E0C070 | Attaque | Toutes les stats | +3 / +5 / +8 % | +15 % | Fond seulement, et le Great Borer |

- **Pour le code** : un fichier `minerals.json` avec les 8 minéraux, leurs 3 qualités, les effets et les plafonds. Les veines de minéral sont des objets à frapper avec un outil (ta pioche ou ton arme), qui réapparaissent après 3 jours de jeu.
- **Pour l'équilibre** : les minéraux renforcent ton gear, mais ils ne remplacent pas la rareté. Une pièce Commune avec un minéral Pur reste moins bonne qu'une pièce Épique normale.

---

## 13. Les vêtements

### 13.0 Les règles et ce qu'on voit sur le héros

> **Rappel dark fantasy + look PS2** : tout ce qui est décrit ici doit être **sombre, usé et inquiétant**, rendu **comme un jeu PS2** (sections 00.9 et 00.10). Rien de cartoon, rien de clair et joyeux, rien de moderne et propre.

**Les 7 cases du corps** [DÉCIDÉ] : **Tête**, **Visage**, **Torse**, **Mains**, **Jambes**, **Pieds**, **Dos**. Plus **l'arme** (seulement les nains, section 12).

**Tout ce que tu portes se voit sur le héros** [DÉCIDÉ, Document maître : « les pièces SDF portées ont leur vraie matière »]. Donc chaque pièce a **son propre modèle 3D**, pas juste une couleur. Règles pour le modèle [PROPOSÉ] :

| Case | Où ça va sur le squelette | Ce qui se cache dessous | Triangles | Texture |
|---|---|---|---|---|
| Tête | Os de la tête | Les cheveux (on cache le haut des cheveux) | 150 à 500 | 128 px |
| Visage | Os de la tête, devant | La bouche et le nez si c'est une cagoule ou un masque | 100 à 300 | 128 px |
| Torse | Os du torse, des épaules et des bras (vêtement « skinné » sur le corps) | Le torse et les bras du corps de base | 600 à 1 500 | 256 px |
| Mains | Os des mains | Les mains | 100 à 300 | 64 à 128 px |
| Jambes | Os du bassin et des jambes | Les jambes | 400 à 900 | 256 px |
| Pieds | Os des pieds | Les pieds | 100 à 300 | 64 à 128 px |
| Dos | Os du haut du dos ; les capes ont 3 à 4 os de tissu qui bougent (section 18) | Rien | 150 à 600 | 128 px |

- **Le héros entier** (corps + 7 pièces + arme) reste sous **6 000 triangles** (section 16.6).
- **La qualité ne change pas le look.** La **rareté**, oui : à partir d'**Épique**, une pièce a un petit **détail qui brille** (fil, gemme, lueur) ; **Légendaire** : une lueur douce de la couleur du tissu ; **Mythique** : particules (section 16).
- **Le logo SDF** (Times étiré, section 16.8) : seulement si le joueur l'a choisi en couture (section 11.4). Sa place dépend du patron :

| Patron | Place du logo [DÉCIDÉ, Document maître] ou [PROPOSÉ] |
|---|---|
| Tuque | Gros SDF sur le **revers** (le bord replié) [DÉCIDÉ] |
| Cagoule | Sur le **front** [DÉCIDÉ] |
| Hoodie | Sur la **poitrine**, avec la **poche kangourou dans le 2e tissu** [DÉCIDÉ] |
| Shorts | Sur la **jambe gauche** [DÉCIDÉ] |
| Tote | **Gros SDF + un numéro** (le numéro de la pièce cousue, 001, 002…) [DÉCIDÉ] |
| Capuche, chapeau, casque, couronne | Sur le côté gauche [PROPOSÉ] |
| Foulard, masque, voile | Petit, en bas à droite [PROPOSÉ] |
| Manteau, veste, parka, ciré, tunique, plastron | Dans le dos, en grand [PROPOSÉ] |
| Gants, mitaines, gantelets | Sur le dos de la main droite [PROPOSÉ] |
| Pantalon, jambières, cuissardes | Sur la cuisse gauche [PROPOSÉ] |
| Bottes, souliers | Sur la languette [PROPOSÉ] |
| Cape, sac | Au milieu du dos, en grand [PROPOSÉ] |

**Comment lire les tableaux** : les stats et le spécial sont ceux du scénario, **[PROPOSÉ]**. Elles sont **× la qualité** (0,8 à 1,2). **Recette** = ce qu'il faut pour la coudre [PROPOSÉ]. **Le look** est [PROPOSÉ] : couleurs de base, matière, coupe, usure. Toutes les pièces sont **faites à la main par un SDF** : coutures visibles, bords pas droits, des pièces rapiécées. Jamais propre comme en magasin.

**Qui coud** : toi, à ta machine (la rareté maximale dépend de la machine, section 11.3), ou les **couturiers** du culte (section 4.4).

### 13.1 Tête (8 pièces)

| # | Pièce (*nom dans le jeu*) | Tissu, rareté | Stats | Spécial | Recette |
|---|---|---|---|---|---|
| 1 | Grey Wool Beanie | Grey Wool, Commun | Vie +5, Déf +2 | Aucun | 2 Grey Wool |
| 2 | SDF Gloomfur Beanie | Gloomfur, Peu commun | Vie +12, Déf +5 | Style +5 | 2 Gloomfur (logo obligatoire) |
| 3 | Chitin Helmet | Chitine, Peu commun | Vie +15, Déf +18, Vit −2 % | Aucun | 3 chitines |
| 4 | Glowcap Hood [démo] | Glowcap felt, Rare | Vie +20, Déf +10 | Tu vois dans le noir | 2 Glowcap felt |
| 5 | Reed Hat | Reed Cloth, Rare | Vie +18, Déf +12 | Résistance au poison +20 | 3 toiles de joncs |
| 6 | Frost Hood | Frost Fur, Rare | Vie +40, Déf +22 | Résistance au froid +30 | 3 fourrures de givre |
| 7 | Blackbark Crown | Blackbark, Épique | Vie +35, Déf +30, Att +8 | Aucun | 3 écorces noires, 1 cuir |
| 8 | Elder's Hood | Elder Wool, Légendaire | Vie +90, Déf +45, Att +10 | +5 % à toutes tes stats | 2 laines de l'Ancien |

**Le look** :

1. **Grey Wool Beanie** : tuque simple à revers, grosses mailles gris souris (#6E6A66), un **trou** au-dessus de l'oreille gauche, des bouloches. Elle colle à la tête.
2. **SDF Gloomfur Beanie** : tuque à revers épais en **fourrure mauve sombre** (#2E2440), les mèches dépassent en pointes plus claires (#4B3A63) ; le **gros SDF** cousu en fil blanc cassé sur le revers. C'est la tuque que reçoivent les fidèles (section 4.1).
3. **Chitin Helmet** : bol fait de **4 plaques de chitine** brun-roux (#6A3A1E) cousues ensemble avec de la corde, bords sombres, reflet luisant ; une **mentonnière** de cuir. Lourd : la tête du héros a l'air plus large.
4. **Glowcap Hood** : capuche pointue en **feutre violet** épais (#6A3A9A), la pointe retombe sur le côté ; elle est **couverte de petits points qui brillent** (texture émissive, comme le dessus d'un champignon lumineux). La nuit, elle éclaire un peu le visage. [démo]
5. **Reed Hat** : chapeau rond à **large bord** (50 cm) en **joncs tressés** vert-jaune (#8A8A4A), comme un chapeau de pêcheur de rizière, une ficelle sous le menton, des brins qui dépassent du bord.
6. **Frost Hood** : grosse capuche **doublée de fourrure blanc-bleu** (#E0ECF8) qui entoure tout le visage, comme une parka d'Inuit ; des **pointes givrées** qui scintillent sur le bord.
7. **Blackbark Crown** : une **couronne de plaques d'Blackbark** luisante (#0A0808) dressées en pointes irrégulières, sur un bandeau de cuir ; des **fissures rouges** (#6A1418) qui brillent faiblement. C'est une **moquerie de la couronne du roi**.
8. **Elder's Hood** : capuche **ample et longue** qui tombe sur les épaules, en **laine blanc argent très longue** (#E8E8F0), avec des **flocons** pris dedans qui brillent ; le bord encadre le visage d'une ombre. Lueur douce argentée (Légendaire).

### 13.2 Visage (6 pièces)

| # | Pièce | Tissu, rareté | Stats | Spécial | Recette |
|---|---|---|---|---|---|
| 9 | Linen Scarf | Lin, Commun | Déf +1 | Style +2 | 1 lin |
| 10 | Gloomfur Balaclava | Gloomfur, Peu commun | Vie +6, Déf +3 | La Garde te reconnaît moins : une étoile de moins | 2 Gloomfur |
| 11 | Imp-hide Balaclava [démo] | Imp hide, Peu commun | Déf +6 | −35 % de dégâts reçus (démo) → **à rééquilibrer** : [PROPOSÉ] **−15 %** de dégâts reçus (la réduction compte dans le maximum de 50 %, section 10.1) | 2 Imp hide |
| 12 | Leech Mask | Leech Leather, Rare | Vie +15 | Vol de vie 3 % | 2 cuirs de sangsue |
| 13 | Khemdeck Gas Mask | Khemdeck Metal, Épique | Déf +15 | Résistance au poison +40 | 2 métaux khemdeck (refondus par Varn), 1 cuir |
| 14 | Blood-silk Veil | Blood Silk, Épique | Att +12, Crit +5 % | Vol de vie 4 % | 2 soies de sang |

**Le look** :

9. **Linen Scarf** : un foulard beige jauni (#CDBF9C) noué derrière la tête, qui couvre le nez et la bouche **comme un bandit**, bords effilochés.
10. **Gloomfur Balaclava** : cagoule **trois trous** (yeux et bouche) en fourrure mauve sombre, les mèches font comme une **crinière** sur le dessus ; le logo SDF sur le **front**. Les yeux du héros brillent un peu dans les trous (blanc des yeux plus clair, style PS2).
11. **Imp-hide Balaclava** : cagoule **un trou** (les yeux) en **cuir rouge brique** (#6A2420) craquelé, cousue de gros points noirs ; deux **petites cornes** de diablotin cousues sur le front. [démo]
12. **Leech Mask** : un masque qui couvre la bouche et le menton, en **cuir brun-noir luisant** à rayures orange (#2A1E18), avec une **bouche ronde** de sangsue au milieu (des petites dents). Dégoûtant, voulu.
13. **Khemdeck Gas Mask** : vrai **masque à gaz** du vieux monde, **deux gros filtres** ronds sur les côtés, verres ronds sales et jaunis, caoutchouc noir réparé avec des **plaques de métal kaki** (#5A5A3A) rivetées. Le son de la respiration du héros change quand il le porte (section 17).
14. **Blood-silk Veil** : un voile **rouge sang** presque transparent (#8A0A1A) qui couvre le bas du visage et **flotte** au vent (2 os de tissu), des fils sombres comme des veines ; il laisse une **légère traînée rouge** quand on frappe.

### 13.3 Torse (10 pièces)

| # | Pièce | Tissu, rareté | Stats | Spécial | Recette |
|---|---|---|---|---|---|
| 16 | Grey Wool Hoodie | Grey Wool, Commun | Vie +10, Déf +2 | Aucun | 4 Grey Wool |
| 17 | Gloomfur Hoodie [démo] | Gloomfur, Peu commun | Vie +25, Déf +5, Att +3 | Aucun | 3 Gloomfur + 1 tissu au choix (la poche) |
| 18 | Chitin Breastplate | Chitine, Peu commun | Vie +30, Déf +15, Vit −5 % | Aucun | 5 chitines |
| 19 | Bog Coat | Bog Brute Leather, Rare | Vie +45, Déf +20, Vit −5 % | Aucun | 5 cuirs de Bog Brute |
| 20 | Toad Jacket | Toad Skin, Rare | Vie +40, Déf +12 | Résistance au poison +25 | 4 peaux de crapaud |
| 21 | Sailcloth Slicker | Sailcloth, Rare | Vie +35, Déf +10, Vit +5 % | Tu nages plus vite (+40 % de vitesse de nage) | 4 toiles de voile |
| 22 | Frost Parka | Frost Fur, Rare | Vie +80, Déf +20 | Résistance au froid +40 | 5 fourrures de givre |
| 23 | Blood-silk Tunic | Blood Silk, Épique | Vie +60, Déf +15, Att +25, VA +10 % | Aucun | 4 soies de sang |
| 24 | Cloud-plume Coat | Cloud Plume, Épique | Vie +50, Déf +20, Vit +15 % | Tu tombes moins vite (chute ×0,5) | 5 plumes-nuages |
| 25 | Elder's Hoodie | Elder Wool, Légendaire | Vie +200, Déf +60, Att +40, Vit +10 %, VA +10 % | Aucun | 4 laines de l'Ancien |

**Le look** :

16. **Grey Wool Hoodie** : la pièce de départ du héros. Hoodie **trop grand**, gris (#6E6A66), capuche baissée, **manches trop longues** qui couvrent la moitié des mains, poche kangourou **déchirée** d'un côté, des trous aux coudes, des taches de suie.
17. **Gloomfur Hoodie** : hoodie en **fourrure mauve sombre** à poils mi-longs, capuche avec des mèches pointues qui font comme des **oreilles de loup** ; **poche kangourou dans le 2e tissu** (au choix du joueur : lin, denim, nylon…) ; le **SDF** sur la poitrine. [démo] C'est la pièce iconique du jeu : **c'est celle de l'affiche**.
18. **Chitin Breastplate** : un plastron fait de **grandes plaques de chitine** brun-roux qui se chevauchent sur le ventre, attachées dans le dos par des sangles de cuir ; **épaulettes** en demi-coquille. Le héros a l'air d'un insecte.
19. **Bog Coat** : long manteau jusqu'aux genoux, **cuir très épais brun-vert** (#4A4A2A), plis lourds, **croûtes de vase** séchée, col montant ; il fait le héros plus large d'épaules.
20. **Toad Jacket** : veste courte, **peau grumeleuse brun-vert** à **verrues jaunes**, un peu luisante, fermée par des boutons d'os ; le col est fait de la **gorge** du crapaud (un repli flasque).
21. **Sailcloth Slicker** : un **ciré de marin** blanc cassé (#D8D0B8) taillé dans une vieille voile, **rapiécé** de carrés de toile plus claire, **œillets de laiton** et bouts de corde aux poignets, taches de sel. Capuche de pêcheur.
22. **Frost Parka** : grosse parka **matelassée** jusqu'à mi-cuisse, fourrure blanc-bleu **épaisse** à l'extérieur, col de fourrure énorme, des **lanières de cuir** pour la fermer. Le héros a l'air **deux fois plus gros**.
23. **Blood-silk Tunic** : tunique longue et **ajustée** jusqu'aux genoux, fendue sur les côtés, **soie rouge sang** fine avec des **fils sombres en veines** ; elle **ondule** quand on court ; ceinture de cuir noir. Détail Épique : des **gouttes** de fil rouge qui brillent sur le col.
24. **Cloud-plume Coat** : long manteau **sans manches** fait de **plumes blanc perle à pointes bleu ciel** qui se chevauchent, il **gonfle** et **flotte** derrière le héros quand il court ou tombe (3 os de tissu). Détail Épique : quelques plumes brillent bleu pâle.
25. **Elder's Hoodie** : **le** hoodie ultime : coupe hoodie SDF classique, mais en **laine argentée très longue** qui bouge comme une toison, capuche énorme, poche kangourou en **cuir de l'Ancien** gris (le 2e tissu) ; le SDF brodé en **fil d'argent** qui brille. Lueur argentée douce (Légendaire). Le pauvre qui porte la toison d'un dieu de la montagne : c'est le cœur du jeu.

### 13.4 Mains (8 pièces)

| # | Pièce | Tissu, rareté | Stats | Spécial | Recette |
|---|---|---|---|---|---|
| 26 | Wool Mittens | Grey Wool, Commun | Déf +1, VA +2 % | Aucun | 1 Grey Wool |
| 27 | Imp-hide Gloves | Imp hide, Peu commun | Att +3, VA +5 % | Aucun | 2 Imp hide |
| 28 | Chitin Gloves | Chitine, Peu commun | Déf +6, Att +4 | Aucun | 2 chitines |
| 29 | Leech Gloves | Leech Leather, Rare | Att +6 | Vol de vie 3 % | 2 cuirs de sangsue |
| 30 | Frost Gloves | Frost Fur, Rare | Déf +10 | Résistance au froid +15 ; tes coups ralentissent un peu (−10 % de Vitesse de la cible, 2 s) | 2 fourrures de givre |
| 31 | Khemdeck Gauntlets | Khemdeck Metal, Épique | Déf +14, Att +12 | Aucun | 3 métaux khemdeck (refondus par Varn) |
| 32 | Blood-silk Gloves | Blood Silk, Épique | Att +14, VA +10 %, Crit +5 % | Aucun | 2 soies de sang |
| 33 | Wyrm-scale Gloves | Wyrm Scale, Légendaire | Déf +20, Att +20, VA +12 % | Résistance au froid +20 | 2 écailles de Wyrm |

**Le look** :

26. **Wool Mittens** : mitaines **sans doigts** (les doigts sortent, sales), Grey Wool, le pouce troué.
27. **Imp-hide Gloves** : gants courts en **cuir rouge brique** craquelé, coutures noires, **des griffes** de diablotin cousues au bout des doigts.
28. **Chitin Gloves** : gants de cuir avec des **plaques de chitine** sur le dos de la main et sur les phalanges, comme des gants de moto.
29. **Leech Gloves** : gants **luisants brun-noir** à rayures orange, une **petite bouche ronde** à dents dans chaque paume (elle « boit » quand tu frappes : petit effet rouge).
30. **Frost Gloves** : gros gants de fourrure blanc-bleu, **ongles de givre** qui dépassent au bout des doigts, une **petite brume froide** autour.
31. **Khemdeck Gauntlets** : gantelets de **métal kaki riveté** jusqu'au coude, peinture qui s'écaille, un **bout de lettre** du vieux monde (« …RMY ») sur le dos de la main ; doigts articulés qui grincent.
32. **Blood-silk Gloves** : gants **longs** jusqu'au coude, **soie rouge sang** fine et serrée, comme des gants de soirée, mais tachés. Détail Épique : une **veine rouge qui brille** le long de l'avant-bras.
33. **Wyrm-scale Gloves** : gants couverts de **petites écailles translucides blanc-bleu** comme de la glace, les doigts finissent en **griffes** d'écaille ; lueur blanc-bleu douce (Légendaire).

### 13.5 Jambes (8 pièces)

| # | Pièce | Tissu, rareté | Stats | Spécial | Recette |
|---|---|---|---|---|---|
| 34 | Grey Wool Pants | Grey Wool, Commun | Vie +6, Déf +2 | Aucun | 3 Grey Wool |
| 35 | Jute Shorts | Jute, Commun | Vit +5 % | Style −5 : le monde rit de toi | 2 jute |
| 36 | Gloomfur Pants | Gloomfur, Peu commun | Vie +15, Déf +4 | Aucun | 3 Gloomfur |
| 37 | Chitin Greaves | Chitine, Peu commun | Déf +12, Vit −3 % | Aucun | 4 chitines |
| 38 | Eelskin Waders | Eel Skin, Rare | Vie +18, Déf +8, Vit +5 % | L'eau ne te ralentit pas (marcher dans l'eau peu profonde : vitesse normale) | 4 peaux d'Eel |
| 39 | Frost Pants | Frost Fur, Rare | Vie +40, Déf +12 | Résistance au froid +20 | 3 fourrures de givre |
| 40 | Blackbark Pants | Blackbark, Épique | Vie +45, Déf +30 | Aucun | 3 écorces noires, 1 cuir |
| 41 | Windcloth Pants | Windcloth, Épique | Vie +30, Déf +15, Vit +12 % | Aucun | 3 toiles de vent |

**Le look** :

34. **Grey Wool Pants** : pantalon de jogging en laine, **genoux poches**, trous aux genoux, l'ourlet effiloché qui traîne par terre.
35. **Jute Shorts** : la pièce de départ, et la blague du jeu. **Shorts en toile de sac** beige (#B09A70), trop courts, une **corde** pour ceinture, des **lettres de sac de patates** à moitié effacées sur les fesses (« …OTATOES 50 LB »), des fils qui pendent. Les passants rient (animation et son, section 17). Logo SDF sur la **jambe gauche** s'il est cousu.
36. **Gloomfur Pants** : pantalon **ample** en fourrure mauve sombre, les mèches font des **franges** sur les côtés, resserré aux chevilles par des ficelles.
37. **Chitin Greaves** : pantalon de cuir avec des **plaques de chitine** sur les cuisses et les tibias, **genouillères** en coquille.
38. **Eelskin Waders** : **cuissardes de pêcheur** qui montent jusqu'à la taille, en **Eel Skin** gris-vert **luisante**, ventre jaune pâle sur le devant, bretelles de corde.
39. **Frost Pants** : pantalon **épais** en fourrure blanc-bleu, l'intérieur des cuisses en cuir, **bandes molletières** de cuir autour des mollets.
40. **Blackbark Pants** : pantalon de cuir noir couvert de **plaques d'Blackbark luisante** sur le devant des jambes, comme une armure de bois brûlé ; fissures rouges qui brillent. Détail Épique : les fissures pulsent quand tu frappes.
41. **Windcloth Pants** : pantalon **bouffant** très léger, toile blanche fine **bordée de fil d'or**, qui **ondule tout le temps** même sans vent. Détail Épique : le fil d'or brille.

### 13.6 Pieds (6 pièces)

**Les souliers, c'est la case de la vitesse** [DÉCIDÉ] Patrick (14 déc.) : coudre de meilleurs souliers monte ta **vitesse de déplacement** (la stat Vit, section 10.1). **C'est gardé petit**, pour que marcher compte sur la grande carte : de +2 % (les Holey Shoes) à +18 % (les Cloud-plume Boots). [PROPOSÉ] Avec tout le reste de ton gear, la Vit reste bornée à 160 %.

| # | Pièce | Tissu, rareté | Stats | Spécial | Recette |
|---|---|---|---|---|---|
| 42 | Holey Shoes | Commun (on ne les coud pas : tu les as au départ) | Vit +2 % | Aucun | — |
| 43 | Gloomfur Boots | Gloomfur, Peu commun | Vie +8, Vit +4 % | Aucun | 2 Gloomfur, 1 cuir |
| 44 | Toad Boots | Toad Skin, Rare | Vie +12, Vit +5 % | Tu ne colles plus dans la vase (Mire : la vase ne ralentit plus) | 2 peaux de crapaud |
| 45 | Frost Crampon Boots | Frost Fur, Rare | Déf +8 | Tu ne glisses pas sur la glace ; résistance au froid +10 | 2 fourrures de givre, 2 fers |
| 46 | Blood-silk Boots | Blood Silk, Épique | Att +6, Vit +10 % | Aucun | 2 soies de sang, 1 cuir |
| 48 | Cloud-plume Boots | Cloud Plume, Épique | Vit +18 % | Double saut | 2 plumes-nuages, 1 cuir |

**Le look** :

42. **Holey Shoes** : vieux **souliers de sport** du vieux monde, blanc sale devenu gris, **le gros orteil sort** du soulier droit, lacets dépareillés (un rouge, un noir), semelle qui bâille.
43. **Gloomfur Boots** : bottes **montantes** en cuir doublées de Gloomfur qui **déborde** en haut en grosse collerette mauve.
44. **Toad Boots** : bottes de pluie en **Toad Skin**, larges et molles, verrues jaunes, le bout **palmé** (on voit une forme de patte).
45. **Frost Crampon Boots** : grosses bottes de fourrure blanc-bleu avec des **crampons de fer** sous la semelle (qui font « crac » dans la neige, section 17), lanières de cuir croisées.
46. **Blood-silk Boots** : bottes **fines et hautes** en cuir noir **enveloppées de soie rouge sang** en bandes, comme des bandages, talon plat.
48. **Cloud-plume Boots** : bottes légères avec **deux petites ailes de plumes** blanc et bleu sur les chevilles, qui **battent** quand tu fais le double saut.

### 13.7 Dos (8 pièces)

| # | Pièce | Tissu, rareté | Stats | Spécial | Recette |
|---|---|---|---|---|---|
| 49 | Linen Cape | Lin, Commun | Déf +2 | Style +3 | 3 lin |
| 50 | Jute Backpack | Jute, Commun | Vie +5 | +10 places dans ton sac | 3 jute |
| 51 | Gloomfur Cape | Gloomfur, Peu commun | Vie +12, Déf +4 | Aucun | 3 Gloomfur |
| 52 | Chitin Pack | Chitine, Peu commun | Déf +6 | +20 places dans ton sac | 3 chitines, 1 cuir |
| 53 | Spore Cape | Spore Felt, Rare | Vie +20 | Résistance au poison +20 | 3 feutres de spore |
| 54 | Sail Cape | Sailcloth, Rare | Vie +20, Vit +5 % | Tu planes un peu quand tu sautes (tiens la touche de saut en l'air : chute ×0,4) | 3 toiles de voile |
| 55 | Blackbark Cape | Blackbark, Épique | Vie +40, Déf +25 | Aucun | 3 écorces noires, 1 cuir |
| 56 | Wraith-silk Cape | Wraith silk, Mythique | Vie +80, Déf +40, Att +30, Vit +10 % | Invisible 3 s quand ta vie tombe sous 20 % (1 fois toutes les 60 s) | 3 Wraith silk |

**Le look** :

49. **Linen Cape** : cape courte jusqu'au milieu du dos, lin beige jauni, **nouée au cou** par une ficelle, bord du bas déchiré en franges. Avec le logo : **gros SDF** au milieu du dos.
50. **Jute Backpack** : un **sac de patates** transformé en sac à dos, bretelles de corde, des **objets qui dépassent** (une bouteille, un manche de casserole, une machine à coudre miniature en porte-clé).
51. **Gloomfur Cape** : cape mi-longue en fourrure mauve sombre, **col de fourrure** épais comme une crinière de loup, elle traîne un peu.
52. **Chitin Pack** : sac à dos **rigide** fait d'une **coquille** de chitine bombée (comme un dos de scarabée), sangles de cuir.
53. **Spore Cape** : cape en **feutre mauve pâle tacheté de blanc**, duveteuse, et **des spores** qui en tombent en continu (petites particules qui flottent derrière toi).
54. **Sail Cape** : grande cape en **Sailcloth** rapiécée avec des œillets de laiton ; quand tu planes, elle **s'ouvre en aile** (les deux coins attachés aux poignets).
55. **Blackbark Cape** : cape **rigide** comme une carapace, faite de **plaques d'Blackbark** luisante cousues sur du cuir, qui fait un **col haut** derrière la tête ; fissures rouges qui pulsent.
56. **Wraith-silk Cape** : la plus belle pièce du jeu. Cape **longue jusqu'aux chevilles**, **soie noire presque transparente** qui **brille cyan** sur les bords (#4EC8F0) et **laisse une traînée** derrière le héros ; le bas **se défait en fumée**. Quand l'invisibilité se déclenche, le héros devient une silhouette cyan transparente. Particules (Mythique).

### 13.8 Les pièces de la démo, les pièces sacrées et les pièces ajoutées

**Les pièces de la démo à garder** [DÉCIDÉ, démo] :

| Pièce | Où elle est dans ce jeu |
|---|---|
| Sacred Mantle | **La pièce sacrée d'Old Moss** (section 7.1) : on ne la porte pas, on la **donne**. Cape de **mousse et de lin** tressés avec un **col de fourrure mauve** (#4A3A5C), le SDF cousu dans le dos. Recette : 6 Gloomfur [PROPOSÉ], au niveau du joueur 2. Quand Old Moss la met, **la mousse se met à briller** (scène 1, section 15). |
| Gloomfur Hoodie | Pièce 17. |
| Imp-hide Balaclava | Pièce 11 (−35 % à rééquilibrer, voir le tableau). |
| Glowcap Hood | Pièce 4. Dans la démo, c'est aussi **la pièce sacrée de Thane Gorrim** (cousue avec le feutre repris aux goblins). [DÉCIDÉ] On coud donc **deux** Glowcap Hoods : une pour Gorrim, une pour toi si tu veux. |
| Wraith-silk Tuque | **Pièce ajoutée** (57e) [démo] : tuque à revers en **Wraith silk** noire qui **brille cyan** et laisse une **traînée**. Elle **frappe plus fort** [démo]. Stats [PROPOSÉ] : Tête, Mythique, Vie +50, Déf +25, Att +15 ; spécial : **+10 % de dégâts**. Recette : 2 Wraith silk. |

**Les pièces sacrées** (pour faire entrer les créatures) sont décrites dans la fiche de chaque créature (section 7) et dans le culte (section 4). On ne les porte pas.

**Les pièces ajoutées pour que les sets marchent** [PROPOSÉ] : le Toad Set et le Cloud-plume Set demandent **3 pièces**, mais le scénario n'en a que 2 de chaque. On ajoute :

| Pièce ajoutée | Case | Tissu, rareté | Stats | Spécial | Recette | Le look |
|---|---|---|---|---|---|---|
| Toad Cap | Tête | Toad Skin, Rare | Vie +20, Déf +8 | Résistance au poison +15 | 2 peaux de crapaud | Un capuchon fait de **la tête d'un crapaud** : les **deux gros yeux** dorés sur le dessus, la bouche large sur le front, peau à verrues. Ridicule et fier. |
| Cloud-plume Hood | Tête | Cloud Plume, Épique | Vie +25, Déf +12, Vit +6 % | Aucun | 2 plumes-nuages | Capuche de plumes blanc perle à pointes bleues, **une crête** de longues plumes qui part en arrière comme une coiffe d'oiseau. |

**Les pièces ajoutées pour les tissus qui n'avaient pas de recette** [PROPOSÉ] : 7 tissus des créatures (section 9.3) n'avaient aucune pièce à coudre. Un tissu sans usage, c'est une créature qu'on ne chasse pas. On ajoute une pièce par tissu :

| Pièce ajoutée | Case | Tissu, rareté | Stats | Spécial | Recette | Le look |
|---|---|---|---|---|---|---|
| Pack Mother Cloak | Dos | Pack Mother Pelt, Rare | Vie +30, Déf +10 | Les Gloomhounds ne t'attaquent plus, ni le jour ni la nuit | 3 fourrures de The Pack Mother | Cape **presque noire** à mèches grises, la **tête de la louve** sert de capuche repliée sur les épaules, les pattes avant nouées sur la poitrine. |
| Elder-felt Cloak | Dos | Elder Felt, Épique | Vie +45, Déf +18 | Résistance au poison +30 | 3 feutres anciens | Cape **gris argent** épaisse, couverte de **petits champignons brodés** qui brillent blanc ; le bas est découpé en forme de lamelles de champignon. |
| Toad Mother Breeches | Jambes | Toad Mother Hide, Épique | Vie +40, Déf +15, Vit +8 % | **Compte pour le Toad Set** | 2 peaux de The Toad Mother | Pantalon **vert-bronze à reflets dorés**, souple, grumeleux, resserré sous le genou ; une **ceinture de perles** du marais. |
| Heartwood Cuirass | Torse | Walking Tree Heartwood, Légendaire | Vie +150, Déf +50, Att +20 | Vol de vie 6 % | 1 Walking Tree Heartwood, 3 écorces noires | Plastron de **bois noir** sculpté en côtes, des **veines rouges qui pulsent** lentement comme un cœur qui bat (texture émissive animée). Lueur rouge sombre. |
| Wind Serpent Scarf | Visage | Wind Serpent Plume, Légendaire | Att +15, Vit +12 %, VA +12 % | Ton 1er coup après une roulade fait +50 %. **Compte pour le Cloud-plume Set** | 2 plumes du Wind Serpent | Une **très longue écharpe** (2 m) de plumes blanches, bleu pâle et **dorées**, qui couvre le bas du visage et **ondule derrière toi** comme un serpent. |

**Le total** : les 56 pièces du scénario, moins 2 pièces de mer retirées (Masque de nacre, Bottes de nacre), + 3 pièces (Wraith-silk Tuque, Toad Cap, Cloud-plume Hood) + 5 pièces pour les tissus sans recette = **62 pièces à coudre et à porter** (les numéros 15 et 47 sont vides : retirés avec la mer). Plus les **pièces de style** (section 9.2) et les **7 pièces des créatures** (13.9, dont le marteau). Tous les tissus des créatures servent maintenant à au moins une pièce, sauf le **Shred of the Thousand-Hide Cloak** (il sert au Cloak Fang, une arme).

### 13.9 Le gear des créatures assimilées [DÉCIDÉ]

**Quand une créature entre dans le culte, elle te donne son perk et une pièce unique, très bonne. Comme ça, l'assimiler vaut autant la peine que la tuer pour ses tissus.** [DÉCIDÉ] **Ces pièces ne tombent jamais quand tu te fais battre.** [PROPOSÉ dans le scénario] Les stats sont [PROPOSÉ]. On ne peut **pas** les coudre : elles sont uniques. Leur rareté : **Légendaire** (sauf mention). Les niveaux sont [PROPOSÉ] pour qu'elles arrivent au bon moment.

| Créature | Pièce (*nom dans le jeu*) | Case | Stats | Spécial | Le look |
|---|---|---|---|---|---|
| Old Moss | Moss Mantle | Dos | Vie +40, Déf +15 | Ta vie remonte toute seule, même en combat (+3 de Vie par seconde) | Cape épaisse de **vraie mousse vivante** vert-gris, avec de **petits champignons lumineux** qui poussent sur les épaules et brillent la nuit. |
| Le Pocket King | Bottomless Pocket | Dos | Vie +20 | +40 places ; les goblins te ramènent du stock volé chaque nuit (1 à 3 objets ou tissus au hasard, déposés devant ta porte) | Un **énorme sac** cousu de **dizaines de poches** de toutes les couleurs (volées partout), qui cliquette. |
| Thane Gorrim | Le Gorrim's Hammer (arme) | Arme | Att +45, VA 0,9 | Fend la pierre et la glace (section 12.5) | Section 12.5. |
| La Ant Queen | Royal Carapace | Torse | Vie +70, Déf +45 | Des fourmis sortent du sol pour t'aider en combat (2 fourmis soldats alliées pendant 20 s, toutes les 45 s) | Une **carapace de reine** brun-roux et **dorée** sur le dos et le ventre, des **ailes repliées** translucides dans le dos. |
| Le Old Cap | Le Chapeau des Mille Spores (*Thousand-Spore Hat*) | Tête | Vie +35, Déf +20 | Le poison ne te fait rien ; un nuage de spores endort les ennemis autour (rayon 4 m, 3 s, toutes les 30 s) | Un **chapeau de champignon géant** gris argent, large de 80 cm, plein de **petits champignons** qui brillent blanc ; il souffle des spores quand tu respires. |
| La Toad Mother | Toad Mother's Boots | Pieds | Vie +30, Vit +12 % | Saut géant (tiens la touche de saut : saut de 6 m) ; ni l'eau ni la vase ne te ralentissent | Bottes **vert-bronze à reflets dorés**, larges, palmées, qui font « plop » à chaque pas. |
| Le Peak Elder | Elder's Fleece | Dos | Vie +100, Déf +40, Att +20 | +10 % à toutes tes stats ; le froid ne te fait rien. **Compte pour le Elder Set** [PROPOSÉ] | Une **toison entière** blanc argent qui couvre les épaules et le dos jusqu'aux genoux, avec **les deux cornes spirales** qui dépassent au-dessus des épaules. Lueur argentée. |

---

## 14. Les sets, les combos et les builds

### 14.1 Les 8 bonus de set [DÉCIDÉ] qu'ils existent, [PROPOSÉ] le détail

**Porter plusieurs pièces du même tissu donne un bonus de set.** [DÉCIDÉ] Le bonus s'allume dès qu'on a le nombre de pièces demandé (il ne monte pas plus si on en a plus). On peut avoir **deux sets en même temps** si leurs pièces tiennent dans les 7 cases (exemple qui marche : plume-nuage avec l'Écharpe, le Manteau et les Bottes + chitine avec le Casque, les Gants, les Jambières et le Sac). Le plus souvent, c'est un set de tissu + le Set SDF.

| Set | Pièces demandées | Bonus | Les pièces qui comptent |
|---|---|---|---|
| Gloomfur Set | 4 | **+10 % de Vie**, et les Gloomhounds ne t'attaquent plus le jour | SDF Gloomfur Beanie, Gloomfur Balaclava, Gloomfur Hoodie, Gloomfur Pants, Gloomfur Boots, Gloomfur Cape (6 possibles) |
| Chitin Set | 4 | **+15 % de Défense** | Casque, Plastron, Gants, Jambières, Chitin Pack (5 possibles) |
| Toad Set | 3 | **Le poison du marais ne te fait plus rien** (poison de zone du Mire = 0) | Toad Cap, Toad Jacket, Toad Boots, Toad Mother Breeches (4 possibles) |
| Frost Set | 4 | **Le froid ne te fait plus rien** (toutes les zones de froid = 0, même le sommet du Pic) | Capuche, Parka, Gants, Pantalon, Frost Crampon Boots (5 possibles) |
| Blood-silk Set | 4 | **Vol de vie +5 %** | Voile, Tunique, Gants, Blood-silk Boots (4 : il faut tout) |
| Cloud-plume Set | 3 | **Double saut** et **+10 % de Vitesse** | Cloud-plume Hood, Cloud-plume Coat, Cloud-plume Boots, Wind Serpent Scarf (4 possibles) |
| Elder Set | 3 | **+10 % à toutes tes stats** | Elder's Hood, Elder's Hoodie, Elder's Fleece (3 : il faut tout) |
| Set SDF (*SDF Set*) | 7 | **Style +50**, et les passants entrent plus vite dans le culte (×1,3 sur les gains de %, section 4.2) | **N'importe quelles 7 pièces avec le logo SDF**, de n'importe quel tissu |

**Le Set SDF** marche **avec** un autre set : 4 pièces de Blood Silk avec le logo + 3 autres pièces avec le logo = Blood-silk Set **et** Set SDF. [PROPOSÉ]

**Dans l'inventaire** : quand une pièce fait partie d'un set, son icône a un **petit coin de la couleur du set**, et le panneau du héros montre « Frost Set 3/4 ». [PROPOSÉ]

### 14.2 Les combos entre tissus (ce qui va bien ensemble) [PROPOSÉ]

Ce ne sont pas des bonus cachés : ce sont des **mélanges qui marchent bien** parce que leurs stats se complètent. Le jeu peut les suggérer dans le **carnet de patrons** de l'écran de couture (section 16.9).

| Combo | Les tissus | Pourquoi ça marche | Pour quoi |
|---|---|---|---|
| Le chasseur de la forêt | Gloomfur + Imp hide | Le Gloomfur donne la Vie, l'Imp hide l'Attaque et la VA. Le seul combo équilibré du début. | Blackwood, le Low, le début |
| La carapace | Chitine + Bog Brute Leather + Blackbark | Toute la Défense du jeu, mais lent (−5 % à −10 % de Vitesse). | Les gardiens, les Bog Brutes, les golems |
| Le masque à poison | Crapaud + Reed Cloth + Spore Felt + Khemdeck Gas Mask | La résistance au poison monte au-dessus de 50 : le marais et Glimmerhollow ne font plus rien. | Le Mire, Glimmerhollow, les nuages de spores du Old Cap |
| Le sang chaud | Blood Silk + Leech Leather + Blood Blade | Le vol de vie se cumule (voile 4 + set 5 + Leech Gloves 3 + Lame 10 = 22 %, maximum 30 %). Tu te soignes en frappant. | Les longs combats, le Blood Quarter |
| Le froid qui mord | Frost Fur + Wyrm Scale + Ice Pick ou Frost Mace | La résistance au froid au-dessus du froid de la zone, et les armes de glace font +20 % aux créatures de la neige. | Whitepeaks, le Pic |
| Le coureur des nuages | Cloud Plume + Windcloth + Sailcloth | La Vitesse passe au-dessus de +15 % (nécessaire pour les ponts des îles, section 7.9), double saut, chute lente, plané. | Les îles flottantes |
| Le vieux dieu | Elder Wool + Wyrm Scale + Wind Serpent Plume | Les % à toutes les stats multiplient les grosses stats des pièces Légendaires. | La fin du jeu, le roi |

### 14.3 Les builds [PROPOSÉ]

**Un build** = 7 pièces + 1 arme. Les chiffres ci-dessous sont **calculés avec les formules de la section 10** à qualité 100 % (sans le bonus du perk des créatures assimilées). **DPS moyen** = Att × VA × (1 + Crit) : les dégâts par seconde contre une cible sans Défense.

**Attention** [À DÉCIDER] : ces builds ont été calculés avec l'**ancien** ordre des biomes. Leurs stats restent bonnes, mais la ligne « Pour : » est à revoir avec le nouvel ordre de difficulté (section 19.3). Pour savoir où un build tient le coup, compare sa Vie et sa Déf aux stats conseillées (section 10.4).

Les 5 builds du scénario (la Brute, le Rôdeur, le Saigneur, le Plongeur, le Prêcheur) plus 3 de plus pour couvrir le début, le froid, le marais et la fin.

**Starter** — le premier vrai build, après The Pack Mother
- Tête : SDF Gloomfur Beanie · Visage : Gloomfur Balaclava · Torse : Gloomfur Hoodie · Mains : Imp-hide Gloves · Jambes : Gloomfur Pants · Pieds : Gloomfur Boots · Dos : Gloomfur Cape
- Arme : Goblin Hatchet
- Set : **Gloomfur** (+10 % de Vie, les Gloomhounds te laissent tranquille le jour)
- Totaux : **Vie 196, Déf 21, Att 23, Vit 104 %, VA 1,26, Crit 5 %** → DPS moyen **30**
- Pour : Blackwood, le Low, le camp goblin.

**The Brute** — tout en Vie et en Défense. Lent, mais il encaisse. Bon contre les Bog Brutes et les gardiens. [DÉCIDÉ dans le scénario, l'idée]
- Tête : Blackbark Crown · Visage : Khemdeck Gas Mask · Torse : Royal Carapace (gear de The Ant Queen) · Mains : Khemdeck Gauntlets · Jambes : Blackbark Pants · Pieds : Frost Crampon Boots · Dos : Blackbark Cape
- Arme : Frost Mace (gèle 2 s)
- Totaux : **Vie 290, Déf 167, Att 66, Vit 100 %, VA 0,80, Crit 5 %, RPoi 40** → DPS moyen **55**
- Les fourmis de la Royal Carapace aident en combat. Avec la Défense à 167, un coup de 100 d'Attaque ne fait que 37.
- Pour : les gardiens de bâtiment, les golems, le combat au château.

**The Prowler** — vitesse et vitesse d'attaque. Il frappe vite et se sauve. Bon pour chasser les créatures très rares qui fuient. [DÉCIDÉ dans le scénario, l'idée]
- Tête : Cloud-plume Hood · Visage : Blood-silk Veil · Torse : Cloud-plume Coat · Mains : Blood-silk Gloves · Jambes : Windcloth Pants · Pieds : Cloud-plume Boots · Dos : Sail Cape
- Arme : Khemdeck Motor Crossbow (tire en rafale, à distance)
- Set : **plume-nuage** (double saut, +10 % de Vitesse)
- Totaux : **Vie 225, Déf 47, Att 66, Vit 160 % (le maximum : 166 % calculé), VA 1,65, Crit 15 %, VdV 4 %** → DPS moyen **125**
- Fragile (Déf 47) : il ne doit jamais se faire toucher. Il passe les ponts des îles sans problème.
- Pour : le Hollow Rider, le Wind Serpent, les îles flottantes.

**The Bleeder** — attaque, critique et vol de vie avec la Blood Silk. Fort, mais fragile. [DÉCIDÉ dans le scénario, l'idée]
- Tête : Blackbark Crown · Visage : Blood-silk Veil · Torse : Blood-silk Tunic · Mains : Blood-silk Gloves · Jambes : Blackbark Pants · Pieds : Blood-silk Boots · Dos : Blackbark Cape
- Arme : Blood Blade (vol de vie 10 %)
- Set : **Blood Silk** (vol de vie +5 %)
- Totaux : **Vie 280, Déf 100, Att 120, Vit 110 %, VA 1,56, Crit 15 %, VdV 9 % + 10 % de l'arme = 19 %** → DPS moyen **215**
- Le DPS le plus haut à ce niveau. Il se soigne de 19 % de ce qu'il fait : environ 40 Vie par seconde en frappant.
- Pour : le Blood Quarter, Rusk Khemdeck, les longs combats.

**5. ~~Le Plongeur~~** : retiré avec la mer (14 déc.). [DÉCIDÉ]

**The Preacher** — tout en Style. Faible au combat, mais il vend cher et il recrute vite. C'est celui que tu portes en ville. [DÉCIDÉ dans le scénario, l'idée]
- **7 pièces de style** (section 9.2) en **cachemire** ou en **Old-world Silk** (Épique), **toutes avec le logo SDF** : Tuque, Foulard, Hoodie (poche en soie), Gants, Pantalon, Bottes, Cape
- Arme : aucune (ou ce que tu veux : en ville, tu ne te bats presque pas)
- Set : **SDF** (Style +50, les passants entrent ×1,3 plus vite)
- Totaux : **Style 183** (7 × (14 + 5) + 50), Vie environ 170, Déf environ 28
- **Teintures** (11.6) : teindre les pièces des couleurs que les passants du quartier aiment (×1,2).
- **Attention** : après le Rag Edict, le logo SDF sur la High Street fait venir la Garde (section 3.6).

**The Frostbound** — pour monter dans les Whitepeaks
- Tête : Frost Hood · Visage : Leech Mask · Torse : Frost Parka · Mains : Frost Gloves · Jambes : Frost Pants · Pieds : Frost Crampon Boots · Dos : Elder-felt Cloak
- Arme : Ice Pick (+20 % aux créatures de la neige)
- Set : **givre** (le froid ne fait plus rien)
- Totaux : **Vie 320, Déf 90, Att 36, VA 1,40, RFro 115, RPoi 30** → DPS moyen **53** (×1,2 contre la neige)
- Pour : Whitepeaks, Haldis, The Frost Wyrm (avec de l'aide), les paliers 1 et 2 du Pic.

**The Wader** — pour le marais
- Tête : Toad Cap · Visage : Leech Mask · Torse : Toad Jacket · Mains : Leech Gloves · Jambes : Eelskin Waders · Pieds : Toad Boots · Dos : Spore Cape
- Arme : Reed Sickle (vol de vie 5 %, coupe les joncs)
- Set : **crapaud** (le poison du marais ne fait plus rien)
- Totaux : **Vie 225, Déf 28, Att 39, Vit 110 %, VA 1,30, VdV 6 % + 5 % = 11 %, RPoi 60** → DPS moyen **53**
- La vase ne colle plus, l'eau ne ralentit plus. Pour : le Mire, les îlots des Sharters, The Toad Mother.

**The Rag God** — la fin du jeu
- Tête : Elder's Hood · Visage : Wind Serpent Scarf · Torse : Elder's Hoodie · Mains : Wyrm-scale Gloves · Jambes : Windcloth Pants · Pieds : Cloud-plume Boots · Dos : Elder's Fleece
- Arme : la Elder's Axe. Une arme Mythique frappe encore plus fort, si tu as ses matériaux. (Les totaux sont à refaire sans les Jambières et le Trident du Léviathan, retirés avec la mer.)
- Set : **de l'Ancien** (+10 %) + Capuche (+5 %) + Toison (+10 %) = **+25 % à toutes les stats**
- Totaux : **Vie 712, Déf 262, Att 224, Vit 150 %, VA 2,01, RFro 120** → DPS moyen **472**
- Le froid ne fait rien. C'est le build pour **le roi**. Phase 1 (Déf 135 ; il faut lui enlever 7 500 Vie, la moitié de ses 15 000, avant la phase 2) : environ **40 secondes** de frappe pure, donc 2 à 3 minutes en vrai avec les esquives. Phase 2 (Vie 22 500 à 42 500 selon les morceaux) : 2 à 4 minutes de frappe pure, beaucoup plus en vrai. Ses coups font environ 80 à 200 contre ce build : il faut esquiver.

**Le résumé des builds** :

| Build | Vie | Déf | Att | DPS moyen | Force | Faiblesse |
|---|---|---|---|---|---|---|
| Débutant SDF | 196 | 21 | 23 | 30 | Équilibré | Rien de spécial |
| Pataugeur | 225 | 28 | 39 | 53 | Poison, vase, eau | Fragile |
| Givré | 320 | 90 | 36 | 53 | Le froid | Lent à tuer |
| Brute | 290 | 167 | 66 | 55 | Encaisse tout | Lent |
| Saigneur | 280 | 100 | 120 | 215 | Dégâts, se soigne | Peu de Défense |
| Rôdeur | 225 | 47 | 66 | 125 | Vitesse, distance | Très fragile |
| Dieu des guenilles | 712 | 262 | 224 | 472 | Tout | Il faut tout chasser |
| Prêcheur | ~170 | ~28 | — | — | Style 183 : vend et recrute | Nul au combat |

### 14.4 L'armurerie [DÉCIDÉ dans le scénario]

**Tu changes de build d'un coup à l'armurerie de ta maison.** [PROPOSÉ dans le scénario]

- **Armory** est une pièce de la maison (agrandissement, section 6.3) avec des **mannequins** en bois (des mannequins de vitrine du vieux monde, rafistolés).
- **Un mannequin = un build enregistré** (7 pièces + 1 arme + un nom choisi par le joueur). Au départ : 2 mannequins. Chaque agrandissement de l'armurerie : +2, jusqu'à 8. [PROPOSÉ]
- **Changer de build** : marcher jusqu'au mannequin, **E** : le héros et le mannequin échangent tout en une animation de 1 seconde (le héros tourne sur lui-même, les vêtements volent).
- **Le téléporteur** de chaque bâtiment a un **petit placard** qui donne accès aux mannequins de la maison : on change de build avant de partir. [PROPOSÉ]
- Une pièce qui est **sur un mannequin** ne peut pas être **vendue** ni **donnée** par erreur : le jeu te demande de confirmer.

---

## 15. L'histoire et les 13 scènes

### 15.0 Le fond de l'histoire : la Philmore Malediction [DÉCIDÉ]

- **La règle du monde** : un vêtement cousu dans le tissu d'une créature **garde la force de cette créature**. Celui qui coud ses propres vêtements devient fort. **C'est pour ça que tout le monde cousait, avant.** [DÉCIDÉ]
- **Dunmere IV**, le père du roi, était le plus riche du royaume. Il a pu se payer **la pièce la plus puissante du monde** : le **Thousand-Hide Cloak** (nom [DÉCIDÉ]). Il voyait le peuple devenir plus fort que la couronne, et **c'est lui qui a eu l'idée de la Philmore Malediction**. [DÉCIDÉ]
- **Dunmere V**, son fils, a hérité du trône et du Manteau. **C'est lui qui a réussi à lancer la Philmore Malediction** sur tout le monde, avec le Manteau. [DÉCIDÉ] Patrick (14 déc.)
- **Ce que fait la Philmore Malediction** [DÉCIDÉ] : elle **vide la créativité des gens et l'envoie dans le Manteau du roi**. La plupart sont vidés : ils ne veulent plus coudre ni chasser. Les créatifs gardent **une étincelle**, mais ils ont peur. Seul le roi garde le droit de coudre, avec son couturier Régent. Il porte la force volée de tout le royaume, et **c'est ce qui l'a changé en monstre**.
- **Pourquoi Dunmere V continue** : la malédiction le nourrit. **S'il la lève, il redevient un homme ordinaire et sa forme de monstre s'effondre.** [DÉCIDÉ]
- **Pourquoi toi, tu peux coudre** [DÉCIDÉ] : tu avais tellement de créativité que la malédiction n'a jamais tout pris. **Une nuit, tu as cousu ta première pièce dans la peau d'une créature, et la force de cette pièce a brisé la malédiction sur toi.** C'est pour ça que tes pièces libèrent les autres.
- **Pourquoi on t'attaque** : les maudits, et les créatures possédées des biomes, voient ta couture comme une menace, et la Garde du roi te traque. D'autres ne sont pas pris par la malédiction, mais **ils ont peur**, comme le garde qui a froid à la barrière : il n'a pas le droit de se faire faire une pièce. **Ce sont eux que tu convaincs en premier.** [DÉCIDÉ]
- **Ton but** : **chaque pièce que tu fais porter à quelqu'un brise une part de sa malédiction et l'amène à ton culte**, jusqu'à détrôner le roi. [DÉCIDÉ]
- **Ce qui reste ouvert** : le nom du Manteau [PROPOSÉ]. Le nouveau pitch est [DÉCIDÉ] (section 1.3).

### 15.1 La structure [DÉCIDÉ]

- **Pas de chapitres.** L'histoire suit **ta base** : la grotte, Thornhollow Cottage, la maison qui devient un temple, puis tes bâtiments partout dans le royaume. Entre ces moments, **tu vas où ton gear te le permet**. [DÉCIDÉ] la progression, [PROPOSÉ] les événements.
- **Le roi, tu peux le défier n'importe quand.** [DÉCIDÉ]
- **Pas de missions en ligne droite** (retiré, section 20). Les événements se déclenchent par **le % de la ville** (15.3), par **les bâtiments achetés**, et par **les créatures** que tu rencontres.
- **Le héros ne parle jamais.** [DÉCIDÉ] Ce qu'il fait est entre parenthèses dans les dialogues. Les autres parlent autour de lui. Les gardes l'appellent « the Ragstitch ». [PROPOSÉ]
- **Le jeu est en anglais.** [DÉCIDÉ] Les dialogues sont écrits ici en **français** pour Patrick ; on les traduira quand on fera les textes du jeu (section 18.5). Le ton à garder en anglais : **sec, sombre, drôle**, une langue de rue, jamais polie.

### 15.2 Les étapes de l'histoire

**1. Le début : la grotte**
- Tu arrives du **Nord gelé** avec environ **50 $** et **pas de job**. [DÉCIDÉ] Tu n'as nulle part où aller. [PROPOSÉ]
- Tu trouves une **grotte au pied du Pic** [DÉCIDÉ], du côté de Glimmerhollow (le défaut, section 00.13).
- **Première tâche : aller chercher ta machine à coudre à l'échoppe du Low, la mettre dans ton inventaire, puis la placer dans la grotte.** [DÉCIDÉ]
- Tu joues aux bins chez Mother Agathe, tu fouilles les ventes de garage. Tu couds tes premières pièces. **Pas de job : ton argent vient seulement de ce que tu vends.** [DÉCIDÉ]
- Tu vends tes premières pièces au marché du Low. **Tobin** devient ton premier membre. **Dagny** te forge ta première arme. [PROPOSÉ]
- Tu rencontres **Old Moss** et tu lui couds la **Sacred Mantle**. [PROPOSÉ] l'ordre
- **Le garde de la barrière** bloque la seule sortie. Tu lui couds **le Ember Coat**, avec les cristaux de l'Underground et de la fourrure. [DÉCIDÉ] la mission
- **Ça se termine** quand le garde te laisse passer. Tu chasses tes premiers **Gloomhounds** dans Blackwood, et en explorant, tu trouves **une petite cabane cachée au fond de la forêt**. [DÉCIDÉ]

**2. La Thornhollow Cottage**
- Tu achètes la cabane au Land Office, quand tu as l'argent. Master Quill rit de toi, puis il signe. **Jusque-là, ta grotte reste ta base.** [DÉCIDÉ]
- Ton **premier téléporteur** et ta **première vraie place pour coudre**. [DÉCIDÉ] (Pas de lit : on ne dort pas.)
- Les **goblins** volent ton stock la nuit. Tu les prends en battant, en rachetant ou en assimilant The Pocket King. [PROPOSÉ]
- Les **Sharters** volent un de tes vendeurs au marché. Tu remontes leur trace jusqu'aux ruelles du Low. [PROPOSÉ]
- Tu croises **le Veneur** pour la première fois : il tue The Pack Mother sous tes yeux (scène 6). [PROPOSÉ]
- Ton gear devient assez bon pour aller plus loin : Glimmerhollow (dans ta vallée), puis The Moor et la côte. [PROPOSÉ]
- **Ça se termine** quand tu bâtis **la partie religieuse**.

**3. La maison devient un temple**
- Tu agrandis la maison avec **la partie religieuse**, et **tes membres viennent y vivre**. [DÉCIDÉ]
- Tu écris **SDF Fulfilled**, un chapitre à la fois. **Chaque chapitre débloque une pratique du culte.** [DÉCIDÉ] Le héros l'écrit, et **Tobin le lit à voix haute**. [PROPOSÉ]
- **La première réunion** (scène 7). Le roi parle de toi pour la première fois, par ses crieurs. [PROPOSÉ]
- Tu ouvres **le site SDF** et son **marché noir caché**. [DÉCIDÉ]
- **Kester** entre dans le culte et te donne **une pièce trouée** : **l'Undercroft t'est ouvert**. [DÉCIDÉ]
- Tu montes à **Ironroot Hold**. Tu couds le **Glowcap Hood** pour Thane Gorrim, et Ironroot forge tes armes. [PROPOSÉ]
- Old Moss te raconte le premier morceau du secret : **le Manteau du roi boit la créativité de tout le royaume**. [PROPOSÉ]

**4. Le réseau : des bâtiments partout**
- Tu achètes des bâtiments **en ville** et **dans chaque biome** que tu nettoies. **Chaque bâtiment ajoute un téléporteur.** [DÉCIDÉ]
- Chaque biome a sa faction. Tu la prends quand tu veux, dans l'ordre que ton gear permet. [PROPOSÉ]
- **Le marais** : la cachette des Sharters. [PROPOSÉ]
- **La neige** : ton héros retourne dans le froid qu'il a fui. **Les mages nains attaquent Ironroot, et Thane Gorrim te demande de l'aide.** [DÉCIDÉ]
- **Plus loin sur la route** (section 00.8) : la Random Forest, le Blood Quarter (derrière ses barrages), les Pics Blancs, The Ruins et son point caché vers les îles flottantes, puis le Pic, qu'on monte par le fond des Pics Blancs. [PROPOSÉ]
- Chaque créature sacrée qui entre dans le culte te raconte **un morceau de l'histoire du Manteau**. **Le Veneur arrive parfois avant toi.** Chaque créature très rare qu'il tue **rend le roi plus fort**. [PROPOSÉ] (la règle exacte de la course : section 8.3, l'horloge du Veneur)
- **the Rag Edict** à 50 % (scène 9). **Le raid** à 75 % (scène 10). **Les membres que tu ne défends pas sont perdus.** [DÉCIDÉ]
- **Le sommet** : tu achètes le Highcairn Refuge du Pic, juste au-dessus de la grotte où tout a commencé (scène 11). [PROPOSÉ]
- **À 99 %, la ville bloque.** Le dernier 1 %, ce sont ceux qui ont trop peur du roi : tant qu'il est debout, ils n'entrent pas. [DÉCIDÉ] la règle, [PROPOSÉ] la raison.

**5. Le combat contre le roi** — section 8.3 (le château étape par étape) et scène 12.

**6. La fin : SDF Kingdom**
- **Le roi est battu, la ville est à 100 % dans le culte, et tout est acheté.** [DÉCIDÉ] la condition.
- Tout ton monde monte au château (scène 13). La bannière SDF monte sur la plus haute tour. **Le panneau de la ville change : SDF KINGDOM.** [DÉCIDÉ]

**7. Après la fin**
- **Tu peux continuer à jouer pour faire plus d'argent, même s'il reste moins à faire. On développera cette partie plus tard.** [DÉCIDÉ]
- Les créatures très rares continuent d'apparaître, pour ceux qui veulent le gear parfait, et le Lambeau du Manteau te laisse forger le **Cloak Fang**. [PROPOSÉ]

### 15.3 Ce qui arrive selon le % de la ville [PROPOSÉ, sauf ce qui est marqué]

**Les créatures ne comptent pas dans ce %.** [DÉCIDÉ] Le détail du % est à la section 4.

| % de la ville | Ce qui arrive | Scène |
|---|---|---|
| 5 % | On voit des tuques SDF dans le Low. Les passants commencent à demander où les acheter. | — |
| 10 % | Les goblins volent ton stock la nuit, et les Sharters s'en prennent à tes vendeurs. | — |
| 25 % | Les crieurs du roi parlent de toi sur la place. Les boutiques de la High Street copient ton look. | 7 (si la partie religieuse est bâtie avant, sinon les crieurs parlent seuls) |
| 50 % | **the Rag Edict** : SDF interdit en High Street et au château. | 9 |
| 75 % | **Le raid** de la Garde sur ta maison. | 10 |
| 99 % | **La ville bloque tant que le roi est debout.** [DÉCIDÉ] | — |
| 100 % | **Seulement après le roi. Avec toute la ville achetée, c'est la fin.** [DÉCIDÉ] | 13 |

### 15.4 Les 13 scènes clés

**Treize scènes portent l'histoire. Ce sont de courtes cinématiques avec la caméra du jeu, puis le joueur reprend le contrôle. Le héros ne dit jamais un mot : il agit.** Toutes sont [PROPOSÉ], sauf ce qui est marqué.

**Règles pour toutes les scènes** [PROPOSÉ] :
- Faites **dans le moteur du jeu**, avec les modèles du jeu (pas de vidéo). Le style PS2 : caméra qui glisse lentement, quelques coupes, **bandes noires** en haut et en bas (format 2.35:1) pendant la scène.
- **30 à 90 secondes** chacune. On peut la **passer** (touche Échap tenue 1 seconde).
- Les sous-titres en bas, en blanc avec un contour noir, le nom de celui qui parle en couleur.
- Le joueur reprend **exactement là où la scène finit**.

| # | Scène | Quand elle se déclenche | Durée |
|---|---|---|---|
| 1 | L'ouverture : la descente | Nouvelle partie | 90 s |
| 2 | La première vente | La 1re fois qu'un passant achète au marché du Low | 30 s |
| 3 | Old Moss | Tu lui donnes la Sacred Mantle | 45 s |
| 4 | La Thornhollow Cottage | Tu signes au Land Office | 40 s |
| 5 | La chute du Pocket King | Tu prends les goblins (3 versions) | 30 s |
| 6 | Le Veneur | La 1re nuit où tu traques The Pack Mother | 45 s |
| 7 | La première réunion | La 1re réunion dans la partie religieuse | 60 s |
| 8 | L'Undercroft | Kester te donne la pièce trouée et tu le suis | 45 s |
| 9 | the Rag Edict | 50 % | 40 s |
| 10 | Le raid | 75 %, pendant la réunion suivante | 30 s, puis le choix |
| 11 | Le sommet du Pic | Tu bats les gardiens du sommet | 50 s |
| 12 | Le combat contre le roi | Tu entres dans la salle du trône | 30 s + la transformation |
| 13 | SDF Kingdom | Roi battu + 100 % + tout acheté | 90 s + générique |

**1. L'ouverture : la descente**
Écran noir, du vent. Une **route enneigée** dans le Nord, un **vieux camion de convoi** plein de monde qui fuit le Froid. Le héros, assis dans la boîte, **jette sa carte d'employé** par-dessus bord. La neige devient de la pluie, puis du soleil. Du haut de la côte, au **coucher de soleil orangé**, on voit tout le royaume : Dunmere au bord de la mer, la forêt violette de Blackwood, la brume verte du marais, la brume rouge du Blood Quarter au loin derrière la montagne, des îles qui flottent dans le ciel, et le Pic, si haut qu'on n'en voit pas le bout. Sur la plus haute tour du château, **une bannière grise**. **Le nom du joueur** s'écrit en lettres étirées, comme le logo SDF.
Le camion le laisse au **marché du Low** avec un sac et ses **50 $**. [DÉCIDÉ] l'argent. La nuit tombe. Pas de chambre, pas d'ami. Il monte la vallée par le sentier du bord de Glimmerhollow et trouve **une grotte au pied du Pic** : de l'eau qui coule, un vieux foyer, une paillasse. C'est dégueulasse. Le joueur a le contrôle. **Premier objectif : aller chercher sa machine à coudre.** [DÉCIDÉ]
*Caméra* : plan large du camion de dos dans la neige ; gros plan sur la carte d'employé qui tourne dans le vent ; plan panoramique lent de gauche à droite sur le royaume (c'est le **seul moment** où on voit tous les biomes d'un coup : on peut le faire avec une **image peinte** en fond pour les biomes lointains).

**2. La première vente**
Au marché du Low, le héros tend sa première tuque en Gloomfur aux passants, **sans un mot**. **Trois personnes de suite le rejettent.** La quatrième, **Tobin**, la tourne dans ses mains : « Toute ma vie en Grey Wool. » Le héros lui **ouvre la main, paume en l'air**. Tobin vide ses poches. **Le compteur d'argent bouge pour la première fois.**
*Caméra* : par-dessus l'épaule du héros ; le compteur d'argent en bas à droite grossit et brille quand il bouge.

**3. Old Moss** [la scène existe déjà dans la démo]
La nuit dans Blackwood, à deux pas de la grotte, sous les champignons lumineux. Old Moss est assis près de son feu **depuis 300 hivers**. Le héros lui met la **Sacred Mantle** sur les épaules. **La mousse se met à briller.** Pour la première fois, **une créature porte SDF**. Avant de se rendormir, Old Moss **regarde longtemps vers le château**.
*Caméra* : contre-plongée sur Old Moss (il est énorme) ; la lueur de la mousse remplit l'écran ; dernier plan : par-dessus son épaule, le château tout petit au loin.

**4. La Thornhollow Cottage**
Au **Land Office**, Master Quill regarde l'argent, **compté en petits billets sales**. Il rit. Puis il signe. Le héros retourne à la cabane qu'il a trouvée au fond de Blackwood et entre dans Thornhollow Cottage vide. Au milieu du plancher, **une plaque de pierre gravée s'allume en bleu** : son premier téléporteur. Sur la carte, **un premier point s'allume**. Tout le reste du royaume est encore noir.
*Caméra* : gros plan sur les billets ; puis la plaque qui s'allume vue d'en haut ; puis passage à l'écran de la carte.

**5. La chute du Pocket King** (trois versions)
- **Battre** : tu entres dans le camp et The Pocket King tombe dans son **tas de trucs volés**.
- **Racheter** : il compte ton argent, **le mord** pour voir si c'est du vrai, puis il signe d'une croix.
- **Assimiler** : il essaie la pièce Épique, **se regarde dans un bout de miroir volé**, et il ne veut plus jamais l'enlever.
Les trois finissent pareil : **ses goblins enfilent des tuques SDF trop grandes pour eux**.

**6. Le Veneur**
Une nuit dans Blackwood, le héros traque enfin **The Pack Mother**. Au moment où il va frapper, **une flèche sort du noir**. La bête tombe. **Aldric Thorne, le Veneur**, sort des arbres, couvert de **bouts de bêtes cousus ensemble**. Il dépèce The Pack Mother devant le héros, roule la peau sur son épaule et repart vers la ville : « Celle-là, c'est pour le roi. »
*Règle de jeu* [PROPOSÉ] : cette scène arrive **la première fois** que le joueur combat The Pack Mother, **quoi qu'il arrive** (The Pack Mother est toujours un morceau du Manteau, section 8.3). Elle revient plus tard (section 7.1) et on peut la tuer pour sa fourrure.

**7. La première réunion**
La partie religieuse de ta maison, **à moitié finie** : des bancs dépareillés, des chandelles, **une scène en palettes**. Tes membres sont là. Old Moss est assis dehors, **la tête penchée dans la fenêtre**, trop gros pour la porte. Le héros monte sur la scène et tend le premier chapitre de **SDF Fulfilled** à Tobin, qui le lit à voix haute. Au loin, sur la place, **un crieur du roi lit sa proclamation pour la première fois** : « Il y a des gens qui cousent des mensonges dans le Low. »

**8. L'Undercroft**
Kester amène le héros dans les **égouts**, une chandelle à la main. **Une porte de fer, un judas qui s'ouvre.** Kester montre **la pièce trouée**. En bas, une cave pleine de tables, de lanternes et de Sharters qui chuchotent. Sur la table du fond, **sous un drap, une pièce Mythique**, beaucoup trop chère pour lui. Dans le coin, **Jory Slate, the Cellar Rat** regarde le héros et sourit.

**9. the Rag Edict**
À **50 %** de la ville. **Les crieurs du roi lisent la même proclamation dans toutes les rues, et la Garde colle l'affiche partout.** Le roi annonce que porter SDF est **interdit sur la High Street et au château**. Sur la place, un garde **arrache la tuque SDF** d'un passant. Le passant **en sort une autre de sa poche** et la remet sur sa tête.

**10. Le raid**
À **75 %**. En pleine réunion, **les drones entrent par les fenêtres** de la partie religieuse. **Capitaine Berry** et la Garde défoncent la porte de ta maison. **Le joueur choisit** (un menu à 3 choix, 10 secondes pour choisir, sinon « défendre ») :
1. **Défendre ses membres** : un combat contre 3 vagues de gardes (difficulté de la High Street + 10, donc 30) et Berry. Chaque membre touché 3 fois est perdu.
2. **Les faire fuir par le téléporteur** : personne n'est perdu, mais **tout le stock** de la maison est saisi.
3. **Rester debout devant Berry sans bouger** : si son **trust** est assez haut (70 % ou plus, section 8.3), **elle repart**. Sinon, c'est le combat, et tu commences avec 1 vague de plus.
**Les membres que tu ne protèges pas sont perdus.** [DÉCIDÉ] qu'on peut perdre des membres.

**11. Le sommet du Pic**
Le héros arrive en haut du Pic, **dans la tempête**. Il bat les gardiens du sommet. **La tempête s'ouvre.** En bas, tout le royaume : **chaque biome porte une bannière SDF** ([PROPOSÉ] : seulement ceux où tu as pris la faction ou acheté le bâtiment ; les autres restent gris). Tout en bas, au pied de la montagne, il voit **le petit trou noir de sa grotte**. Seul le château, sur sa colline, garde **la bannière grise du roi**.

**12. Le combat contre le roi**
**N'importe quand dans la partie.** [DÉCIDÉ] Le **grand château sombre**. Le héros traverse ses zones, les vagues de gardes, puis Berry, le Veneur et Régent (section 8.3). Dans la salle du trône, sous la grande rosace de vitrail, **le roi Merrick Dunmere V est assis sur son trône** [DÉCIDÉ] Patrick (14 déc.). **Il se lève.** **Le Thousand-Hide Cloak bouge tout seul sur ses épaules, comme s'il respirait.**
**Phase 1 : il se bat en roi.** [DÉCIDÉ] Quand sa vie tombe **à moitié**, **le Manteau se referme sur lui**. **Les vitraux éclatent un par un**, et la bête grandit. **La salle du trône s'écroule, et le héros tombe avec elle dans les sous-sols du château**, le cœur de la malédiction : **des montagnes de vêtements et plein de personnes mortes.** [DÉCIDÉ] Patrick (14 déc.) **Phase 2 : la méga créature, en bas.** [DÉCIDÉ] **Son look vient du dessin de Patrick** : une énorme bête verte gonflée, pleine d'yeux, de dents, de tentacules et de petits bras griffus. [DÉCIDÉ] Son combat reste à écrire [À DÉCIDER] (section 19.2)
Quand elle tombe, **il ne reste qu'un homme ordinaire, maigre et gris, à genoux, et un lambeau de manteau sur les pierres du sous-sol.** Le héros le ramasse et le met dans son sac.
**Après : le jeu continue.** [DÉCIDÉ] Patrick (14 déc.) Le héros ressort du château et peut explorer le monde librement (section 4.18). Pas de générique ici. **Le monde reste pareil** : rien ne change en ville ni chez les PNJ [DÉCIDÉ] Patrick (14 déc.).

**13. La scène finale : SDF Kingdom**
Quand **le roi est battu, la ville à 100 % et tout acheté**. [DÉCIDÉ] **La nuit violette.** Tout le royaume monte la côte en même temps : tes membres en SDF, Old Moss, les nains d'Ironroot avec des torches, et **selon tes choix** les goblins, les fourmis, les Sharters, les pilleurs d'épaves, les guerriers Khemdeck sur leurs machines, et le clan Euzemageule descendu de ses îles, **qui crache par terre, de joie pour une fois**. **La bannière grise descend** du mât de la plus haute tour, et **la bannière SDF monte**. **Feux d'artifice.** **Le panneau à l'entrée de la ville change : SDF KINGDOM.** [DÉCIDÉ] la grosse scène finale et le nom.
**Dernier plan** : la vieille grotte, vide, avec **une petite bannière SDF plantée devant**. Générique.
*Règle de jeu* [PROPOSÉ] : chaque groupe n'apparaît dans la foule que s'il est dans ton culte (faction prise ou créature assimilée). Les factions battues ou rachetées viennent aussi (elles travaillent pour toi).

### 15.5 Les dialogues des moments clés

**Ces répliques donnent le ton : sec, sombre, drôle.** Écrites en français pour Patrick, à traduire en anglais (section 18.5). **Le héros ne parle jamais** : ce qu'il fait est entre parenthèses. Tout est [PROPOSÉ], sauf les lignes marquées [démo].

**L'arrivée (scène 1)**
> **Une marchande du Low** : T'as pris le convoi jusqu'ici pour… quoi, au juste?
> *(Le héros frotte son pouce contre ses doigts : de l'argent.)*
> **La marchande** : Avec quelle job?
> *(Il hausse les épaules.)*
> **La marchande** : Pis tu restes où?
> *(Il pointe la montagne.)*
> **La marchande** : … Là? Bonne chance avec les chiens.

**La première vente (scène 2)**
> **Passant** : Belles guenilles. Tout le monde dans le Low porte des guenilles. [démo]
> **Passante** : Tu veux que je te suive… un gars en Jute Shorts? [démo]
> **Tobin** : Toute ma vie en Grey Wool. Combien?
> *(Le héros lui ouvre la main, paume en l'air.)*
> **Tobin** *(en vidant ses poches)* : … T'es dur en affaires pour un gars qui dit rien.

**Old Moss (scène 3)** [démo, sauf la dernière ligne]
> **Old Moss** : Hmmm. Un petit, en guenilles. Trois cents hivers que je suis assis près de ce feu. Personne m'a jamais fait quelque chose à porter.
> *(Tu lui mets la Sacred Mantle.)*
> **Old Moss** : Je porte SDF, maintenant.
> **Old Moss** *(plus tard, au feu, pas dans la démo)* : Le roi aussi porte une bête. La plus vieille de toutes. Elle a encore faim.

**Le garde de la barrière** [PROPOSÉ] les mots
> **Le garde** *(la première fois)* : Halte. Ordre du roi : personne de Dunmere passe la barrière. Personne. *(il claque des dents)* … Trois semaines qu'il pleut dans mon armure. Toi, je te connais. T'es l'artisan, celui qui coud des guenilles. … Écoute. Fais-moi une pièce. Quelque chose de chaud. Chaud pour vrai. Pis peut-être que je vais regarder ailleurs.
> **Le garde** *(il explique)* : En bas, dans les grottes, y a des cristaux rouges qui gardent la chaleur, comme de la braise. Couds-moi ça dans de la fourrure. Je suis dehors toute la journée, moi. Dans la pluie. Toute. La. Journée.
> **Le garde** *(si tu reviens les mains vides)* : Pas de manteau, pas de passage. Pis grouille, ma moustache gèle.
> **Le garde** *(si tu l'attaques)* : *(un coup de manche, tu tombes)* Pas de manteau, pas de passage. Pis pas de bêtises non plus.
> **Le garde** *(quand tu lui donnes le Ember Coat)* : … Oh. Oh, c'est chaud. *(il ferme les yeux)* … Correct. Passe. Pis si quelqu'un demande, t'as sauté la clôture.
> **Le garde** *(après, chaque fois que tu passes)* : Toujours chaud. Le roi a ses tailleurs, mais eux, ils cousent pour les beaux. Toi, tu couds pour ceux qui gèlent.

**Les visites au Land Office**
> **Master Quill** *(Thornhollow Cottage)* : Une maison. Quatre murs, trois qui tiennent, pis une pierre bleue dans le plancher. Je pose pas de questions. Toi non plus, à ce que je vois.
> **Master Quill** *(la partie religieuse)* : Une chapelle collée sur ta cuisine. Moi, je m'en fiche, tant que ça paye.
> **Master Quill** *(le Highcairn Refuge)* : Le sommet du Pic. Personne l'a jamais acheté, parce que personne est jamais revenu pour signer.
> **Master Quill** *(si tu demandes le château)* : Le château? Pas à vendre. *(Il referme le registre.)* Mais si le roi tombe, il va y avoir de la paperasse.

**Le Pocket King (scène 5)**
> **Le Pocket King** : Blackwood, c'est à moi. Les arbres, les bêtes, pis tout ce qui traîne. Toi, t'es rien qu'un trou dans la montagne.
> **Le Pocket King** *(s'il est racheté, en mordant une pièce)* : C'est du vrai. Mes goblins sont à toi. Les poches, je les garde.
> **Le Pocket King** *(s'il est assimilé)* : …Elle est chaude, ta patente. Maudit que c'est chaud.

**Thane Gorrim et Dagny**
> **Thane Gorrim** : Halte, le grand. C'est Ironroot ici. La porte ne s'ouvre pas pour des guenilles. [démo]
> **Thane Gorrim** *(quand les mages nains attaquent)* : Mes cousins ont échangé le marteau pour des bâtons de glace. Couds-moi de quoi tenir au froid, et Ironroot forge pour toi jusqu'à la fin des hivers.
> **Dagny** *(au marché du Low)* : Une arme? T'as les bras pour, j'imagine. Les nains forgent, les autres payent. C'est comme ça depuis toujours.

**Le Veneur (scène 6)**
> **Aldric Thorne** *(en dépeçant The Pack Mother)* : Trop lent, le cousu. Celle-là, c'est pour le roi.
> **Aldric Thorne** *(plus tard, si tu as eu une créature avant lui)* : Tu sais pas ce que tu fais. Chaque peau que tu prends, le Manteau la demande deux fois.

**La première réunion (scène 7)**
> **Tobin** *(qui lit SDF Fulfilled, le héros debout derrière lui)* : Le vieux monde nous a laissé ses restes. On les coud. On les porte. Pis on avance.
> **Le roi** *(lu par un crieur, sur la place)* : Il y a des gens qui cousent des mensonges dans le Low. Dunmere n'a besoin de rien de neuf.

**Les Sharters (scène 8)**
> **Le Cellar Rat** : En ville, tout ce qui traîne est aux Sharters. Ton stock traînait.
> **Kester** *(en te donnant la pièce trouée)* : Avec ça, t'entres en bas. Touche à rien que t'as pas payé. Sauf si personne regarde.

**the Rag Edict (scène 9)**
> **Le roi** *(lu par un crieur, sur la place)* : À partir de ce soir, quiconque porte la marque des Guenilles sur la High Street sera arrêté par ma Garde.
> **Un garde** *(au passant)* : Enlève ça.
> **Le passant** *(en remettant une autre tuque)* : Enlever quoi?

**Capitaine Berry**
> **Berry** *(premier avertissement)* : Le soir, le Low est à la Garde. Rentre ton stock, Ragstitch.
> **Berry** *(pendant le raid, si ton trust est haut)* : …J'ai jamais vu une salle aussi pleine pour un gars qui vend des tuques. *(Elle baisse sa lance.)* On n'était pas ici.
> **Berry** *(au château, si ton trust est haut)* : Le roi m'a jamais demandé ce que je pensais. *(Elle ouvre la porte.)* Vas-y.

**Le sommet du Pic (scène 11)**
> *(Le héros regarde la grotte, tout en bas. Il sourit.)*
> **Tobin** *(essoufflé, qui arrive par le téléporteur)* : C'est là que t'as commencé? Ça sentait le chien mouillé, je m'en souviens.

**Le roi (scène 12)**
> **Le roi Merrick Dunmere V** *(phase 1)* : Mon père a porté ce royaume sur son dos. Moi aussi. Pis tu viens me l'enlever avec des guenilles?
> *(Le héros ouvre son manteau : la doublure est cousue de toutes les créatures qui sont entrées dans le culte.)*
> **Le roi** *(quand le Manteau se referme sur lui)* : Non… pas encore… Il a faim…
> **Master Quill** *(après, le registre sous le bras)* : Techniquement, le château n'a plus de propriétaire. Je vais l'écrire à ton nom.
> **Old Moss** *(au fond de la salle)* : Hmmm. Un petit, en guenilles. Plus si petit.

**Les lignes des passants** (les « barks », répétées en jouant) [PROPOSÉ] — 3 à 6 par situation, au hasard, jamais deux fois de suite :

| Situation | Exemples |
|---|---|
| Le héros passe en Jute Shorts | « Y fait pas un peu frette pour ça? » · « Mon grand-père avait des sacs de patates comme ça. » |
| Un passant aime la pièce | « C'est-tu du vrai Gloomfur, ça? » · « Mon cousin en a une. Il est dans votre affaire, là. » |
| Un passant n'aime pas | « Non merci, j'ai déjà des guenilles. » · « Ça pue le chien. » |
| Un membre SDF croise le héros | Un geste de la tête, une main sur le cœur, ou il montre sa tuque. |
| Un garde, 1 étoile | « Hé! Toi! » · « Arrête-toi, le cousu. » |
| Un garde, 3 étoiles et plus | « Tous les postes, le Ragstitch est dans le Low! » |
| La nuit dans le Low | « Rentre chez vous, c'est l'heure des Sharters. » |

---

## 16. La direction artistique

> **À lire avec les sections 00.9 (dark fantasy) et 00.10 (les cibles PS2 et la liste de contrôle).** Toute la direction artistique du jeu tient en deux mots : **dark fantasy** et **old PS2**, partout et tout le temps. [DÉCIDÉ]

### 16.1 Le look en une phrase [DÉCIDÉ]

> **Rappel dark fantasy + look PS2** : tout ce qui est décrit ici doit être **sombre, usé et inquiétant**, rendu **comme un jeu PS2** (sections 00.9 et 00.10). Rien de cartoon, rien de clair et joyeux, rien de moderne et propre.

**« Vraiment dark fantasy avec un look old PS2. »** (Patrick, 13 décembre) Un royaume médiéval sombre, pauvre en bas, riche en haut, avec des restes du vieux monde (drones, voitures rafistolées, très peu de néons), rendu comme un jeu **PlayStation 2 de 2003 à 2006** : modèles simples à facettes, textures peintes à la main, brouillard coloré, lumières chaudes dans le noir.

**Les références d'ambiance de Patrick** [DÉCIDÉ] : des villages médiévaux au **coucher de soleil orangé**, des maisons à **colombages** avec toits de bardeaux ou de chaume, des **champs dorés** ; des villes de pierre avec **tours et flèches pointues**, la nuit, sous un **ciel violet étoilé**, les **fenêtres éclairées en jaune chaud** ; une **rivière bleue lumineuse** au pied d'un château, des **forêts violettes** ; un seigneur sombre sur un **trône à pointes**, des chevaliers en armure, des créatures avec des capes, des **squelettes en capuchon sur des chevaux spectraux bleus**.

**On copie un style, jamais un contenu** : aucun personnage, lieu, logo ou histoire d'un jeu existant. [DÉCIDÉ]

### 16.2 Les règles techniques du look PS2

> **Rappel dark fantasy + look PS2** : tout ce qui est décrit ici doit être **sombre, usé et inquiétant**, rendu **comme un jeu PS2** (sections 00.9 et 00.10). Rien de cartoon, rien de clair et joyeux, rien de moderne et propre.

Ces règles viennent de ce que la PS2 pouvait vraiment faire (sa puce graphique, le *Graphics Synthesizer*, n'avait que **4 Mo de mémoire vidéo**) et de ce que font les artistes qui recréent ce look aujourd'hui (sources en 16.13). **[DÉCIDÉ]** ce qui vient du Document maître, **[PROPOSÉ]** le reste.

| Élément | La règle | Pourquoi |
|---|---|---|
| Les modèles | **Low poly à facettes** (*flat shading*), on voit les polygones. [DÉCIDÉ] Héros : **2 500 à 6 000 triangles** avec ses vêtements. Passants : 1 000 à 3 000. Créatures : 500 (petites) à 8 000 (boss). | La PS2 affichait plus de polygones que la PS1, mais il fallait rester simple. |
| Les textures | **Peintes à la main**, **256 à 512 px** pour les grands objets et les personnages, **assombries** [DÉCIDÉ]. 64 à 128 px pour les petits objets. Peu de couleurs dans chaque texture (comme une palette de 16 ou 256 couleurs). | La PS2 utilisait des textures à palette de 4 ou 8 bits. |
| Le filtrage | **Filtrage bilinéaire** (les textures sont un peu douces, pas pixelisées comme la PS1). Perspective correcte, **pas de tremblement des sommets** (c'est la PS1, pas la PS2). | La PS2 corrigeait la perspective et avait un z-buffer. |
| Les cartes de relief | **Pas de normal maps**, pas de PBR. [DÉCIDÉ] Le relief est **peint dans la texture** (ombres et reflets peints). | La PS2 n'en avait pas. |
| L'éclairage | **Éclairage par sommet** (Gouraud) et **couleurs cuites dans les sommets** pour les ombres des décors. **8 vraies lumières** qui suivent les lanternes et les feux les plus proches. [DÉCIDÉ] | Peu de lumières dynamiques sur PS2. |
| Les ombres | **Ombres rondes** (une tache sombre floue) sous les personnages et les créatures. Pas d'ombres projetées en temps réel, sauf peut-être le héros (option). | Technique standard de l'époque. |
| Le brouillard | **Brouillard de distance coloré**, épais, de la couleur du ciel de chaque biome (16.4). Il cache le bout du monde et donne l'ambiance. | Très utilisé sur PS2. |
| Le métal et l'eau | **Reflet d'environnement** (*sphere map*) : une image floue du ciel collée sur le métal, la nacre, l'eau. | Le « chrome » de la PS2. |
| La lueur | **Bloom** léger autour des lumières, des lanternes, des champignons, des yeux qui brillent. Un **léger flou** général. | Le look « halo » de la PS2. |
| La végétation | **Cartes à transparence** (*alpha test*, pas de transparence douce) pour l'herbe, les feuilles, les cheveux, les franges des vêtements. | Pas de transparence chère. |
| Le tramage | **Tramage 15 bits** sur l'image finale [DÉCIDÉ] : un léger motif de points dans les dégradés (ciel, brouillard). | Le look 16 bits. |
| La résolution | **Résolution dynamique** (la qualité baisse un peu si l'ordi rame) [DÉCIDÉ]. Option : rendre en **640 × 448** puis agrandir, pour le vrai look. | La PS2 rendait autour de 640 × 448. |
| La distance | **Apparition des objets au loin** (*pop-in*) acceptée, cachée par le brouillard. **Personnages lointains simplifiés** [DÉCIDÉ] (2 ou 3 niveaux de détail). | Normal à l'époque. |
| Les visages | **Visages peints** dans la texture : yeux, sourcils, nez, bouche, barbe, rides, cernes, cicatrices. [DÉCIDÉ] Pas de modèle de visage détaillé ; la bouche ne bouge pas ou bouge en 2 images (ouverte/fermée). | Le style des personnages PS2. |

**Ce que le jeu ne doit PAS avoir l'air** : un jeu moderne réaliste (pas de reflets parfaits, pas d'ombres douces partout) ; un jeu PS1 (pas de pixels énormes ni de sommets qui tremblent) ; un dessin animé coloré.

### 16.3 La lumière selon l'heure [PROPOSÉ, à partir de la démo]

> **Rappel dark fantasy + look PS2** : tout ce qui est décrit ici doit être **sombre, usé et inquiétant**, rendu **comme un jeu PS2** (sections 00.9 et 00.10). Rien de cartoon, rien de clair et joyeux, rien de moderne et propre.

| Moment | Heure du jeu | Ciel | Lumière principale | Brouillard | Notes |
|---|---|---|---|---|---|
| Le matin | 6 h à 10 h | Gris-bleu pâle (#8A9AB0) | Blanc froid, faible | Gris-bleu, proche | La ville est brumeuse et triste |
| Le jour | 10 h à 19 h | Gris pollué (#9A9A90) en ville, de la couleur du biome ailleurs | Blanc-jaune | Moyen | Jamais un beau ciel bleu en ville |
| Le coucher de soleil | 19 h à 22 h | **Orangé doré** (#E8904A → #7A3A5A) [DÉCIDÉ, démo] | **Orange chaud**, basse, ombres longues | Orange-rose | Le plus beau moment du jeu |
| La nuit | 22 h à 6 h | **Violet étoilé** (#1A1430 → #3A2A5A) [DÉCIDÉ, démo] avec la lune | Bleu-violet faible + **fenêtres jaune chaud** (#FFC060) et feux | Violet sombre, proche | Les lanternes, les feux et les champignons font toute la lumière |

### 16.4 Les palettes des biomes [PROPOSÉ]

> **Rappel dark fantasy + look PS2** : tout ce qui est décrit ici doit être **sombre, usé et inquiétant**, rendu **comme un jeu PS2** (sections 00.9 et 00.10). Rien de cartoon, rien de clair et joyeux, rien de moderne et propre.

Chaque biome a **une couleur qu'on reconnaît de loin**, même dans le brouillard. Les codes sont des points de départ.

| Biome | Couleurs principales | Brouillard (jour / nuit) | Lumières spéciales | L'ambiance |
|---|---|---|---|---|
| Blackwood | Troncs noirs (#1A1418), feuilles **violettes** (#4A2A5A), mousse vert-gris (#5A6A4A) | Violet gris (#5A4A6A) / violet noir (#1E1428) | **Champignons lumineux** bleu-vert (#4AE0C0), **lucioles** jaunes | Une forêt de conte qui a mal tourné |
| The Moor | Herbe jaune morte (#9A8A50), terre brune, pierres grises | Gris-jaune (#A8A080) / gris-bleu (#2A3040) | Feux des fourmilières (orange) | Venteux, vide, des ruines |
| Glimmerhollow | Champignons géants **mauve, rose, bleu**, sol de mousse noire | Rose-mauve (#8A6A9A) / mauve noir | **Tout brille** : chapeaux, spores, cristaux (#9A6AFF, #FF6AB0) | Magnifique et empoisonné |
| Dunmere (le Low) | Bois pourri, tôle rouillée, boue (#5A4A3A), suie | Gris pollué (#7A7A70) / brun-violet | **Barils en feu**, lanternes, une seule enseigne au néon au marché | Sale, laid, pauvre [DÉCIDÉ] |
| Dunmere (la High Street) | Pierre claire (#C8C0B0), toits d'ardoise bleue, colombages | Gris clair / violet | **Vitrines éclairées jaune chaud** | Riche, propre, froid |
| The Mire | Eau **vert-brun** (#3A4A2A), joncs jaune-vert, arbres morts gris | **Vert** (#6A7A4A) / vert noir | Feux follets verts | Lourd, humide, des bulles |
| The Whitepeaks | Neige blanc-bleu (#E8F0F8), roche grise, glace (#8FE4FF) | Blanc (#D8E0E8) / bleu nuit (#1A2440) | Les runes des mages (bleu) | Le froid que le héros a fui |
| The Blood Quarter | **Sol rouge** (#6A1418), **arbres noirs** (#0A0808), ciel rouge sombre | **Rouge** (#8A2A2A) / rouge noir (#2A0808) | Feux des Khemdeck, phares de leurs machines | Le coin le plus dangereux [DÉCIDÉ : rouge avec plein d'arbres noirs] |
| La mer (décor) | Eau **bleu-gris** (#2A6A88) près de la plage, bleu noir à l'horizon | Bleu-gris | La mer brille un peu la nuit (#3AA0D0) | Belle, mais on n'y va pas |
| The Floating Isles | Herbe blanche-verte, roche dorée, nuages | Blanc doré (#F0E8D0) / bleu pâle | Soleil fort, reflets dorés | Lumineux, venteux, un vide sous les pieds |
| The Peak | Roche grise, neige, glace, puis tempête au sommet | Gris (#A0A0A8), puis **tempête blanche** | Éclairs dans la tempête | Plus tu montes, moins tu vois |

### 16.5 Les décors [DÉCIDÉ] ce qui vient du Document maître

> **Rappel dark fantasy + look PS2** : tout ce qui est décrit ici doit être **sombre, usé et inquiétant**, rendu **comme un jeu PS2** (sections 00.9 et 00.10). Rien de cartoon, rien de clair et joyeux, rien de moderne et propre.

- **Les maisons** : pièces modulaires **Quaternius** (licence libre pour les jeux), en **rangées serrées avec des ruelles**. [DÉCIDÉ] Elles sont retexturées et assombries.
- **En bas, c'est la pauvreté. Plus tu montes, plus tu te rapproches du château, et plus les maisons et les châteaux sont beaux.** [DÉCIDÉ]
- **La ville est sombre, sale et laide** [DÉCIDÉ] : asphalte craqué avec nids-de-poule (dans le Low : de la boue et des pavés cassés), murs tachés, graffitis, fenêtres placardées ou cassées, sacs de vidanges, matelas, paniers d'épicerie, pneus, char brûlé, poteaux et fils électriques avec des **souliers pendus**, lampadaires brûlés. Les restes du vieux monde sont mélangés au médiéval.
- **Le marché** : des kiosques sous des lanternes et des drones de livraison. [DÉCIDÉ]
- **Les néons : très peu.** [DÉCIDÉ] Seulement à quelques endroits (une ou deux enseignes au marché, l'Undercroft). Jamais partout : le look reste **dark fantasy médiéval**. Le château n'en a aucun.

### 16.6 Les personnages : comment les modéliser [DÉCIDÉ] ce qui vient du Document maître

> **Rappel dark fantasy + look PS2** : tout ce qui est décrit ici doit être **sombre, usé et inquiétant**, rendu **comme un jeu PS2** (sections 00.9 et 00.10). Rien de cartoon, rien de clair et joyeux, rien de moderne et propre.

- **Corps de base** : **Quaternius Universal Base Characters** (licence CC0) + **Universal Animation Library** (CC0). [DÉCIDÉ]
- **Proportions normales**, **1,83 m** pour le héros. [DÉCIDÉ] Hommes et femmes, minces, moyens ou costauds, jeunes ou vieux.
- **Peau peinte par le jeu, à la manière PS2** [DÉCIDÉ] : vêtements avec **plis et coutures**, sourcils, **cernes**, **rides** selon l'âge, barbe ou poils de barbe, **cicatrice** parfois, **crasse** chez les pauvres.
- **Low poly à facettes, textures peintes.** [DÉCIDÉ] Référence de Patrick : **un paysan en short de jute déchiré, pieds nus**.
- **Le héros** : visage peint simple et expressif (il ne parle pas, donc ses **gestes** font tout : section 8.1).
- **Chaque vêtement est un modèle à part** qui se colle au squelette (section 13.0).
- **Budget** : héros complet ≤ 6 000 triangles ; passants ≤ 3 000 ; créatures selon la taille (16.2).
- **Les créatures** : décrites une par une à la section 7 (taille, forme, couleurs, matières, yeux). Elles suivent les mêmes règles (facettes, textures peintes, yeux qui brillent souvent).

### 16.7 Peindre les textures [PROPOSÉ]

> **Rappel dark fantasy + look PS2** : tout ce qui est décrit ici doit être **sombre, usé et inquiétant**, rendu **comme un jeu PS2** (sections 00.9 et 00.10). Rien de cartoon, rien de clair et joyeux, rien de moderne et propre.

1. Partir de la **couleur de base** donnée dans le document (code hex).
2. **Assombrir** de 20 à 30 % pour tout ce qui est en ville et dans la nature ; les couleurs vives sont réservées aux **lumières** et aux **tissus rares**.
3. Peindre **les ombres et les reflets dans la texture** (le dessous des plis plus sombre, le haut plus clair), comme si la lumière venait d'en haut.
4. Ajouter **la crasse** : taches, bords plus sombres, poussière dans les creux.
5. **Peu de couleurs** : réduire chaque texture à environ 32 à 64 couleurs (un effet de palette).
6. Pour les tissus : la **trame** doit se voir (mailles du tricot, diagonales du denim, côtes du velours, poils de la fourrure peints en mèches).

### 16.8 Le logo SDF [DÉCIDÉ]

> **Rappel dark fantasy + look PS2** : tout ce qui est décrit ici doit être **sombre, usé et inquiétant**, rendu **comme un jeu PS2** (sections 00.9 et 00.10). Rien de cartoon, rien de clair et joyeux, rien de moderne et propre.

- **Police : Times** (Times New Roman ou une police libre très proche, comme *Liberation Serif* ou *TeX Gyre Termes*), **en capitales**, **S D F**.
- **Étiré en hauteur** : lettres environ **1,6 fois plus hautes que larges** (on garde la largeur, on étire la hauteur à 160 %). [PROPOSÉ] le chiffre
- **Cousu** sur les vêtements : le logo est fait de **fil** (on voit les points de couture sur les bords), blanc cassé (#E8E0D0) par défaut, ou de la teinture choisie.
- **Sur les bannières** : SDF en noir sur fond **blanc cassé**, bannière en tissu rapiécé.
- **Le nom du joueur** dans la scène 1 s'écrit dans **le même style étiré**.
- **Les places sur les vêtements** : section 13.0.

### 16.9 L'écran : HUD et menus [DÉCIDÉ] ce qui vient du Document maître

> **Rappel dark fantasy + look PS2** : tout ce qui est décrit ici doit être **sombre, usé et inquiétant**, rendu **comme un jeu PS2** (sections 00.9 et 00.10). Rien de cartoon, rien de clair et joyeux, rien de moderne et propre.

**L'écran ne doit pas être surchargé** : peu d'infos devant le joueur pendant qu'il joue. [DÉCIDÉ]

| Élément | Où | Toujours visible? |
|---|---|---|
| **La mini-carte ronde avec une boussole** | En bas à droite [DÉCIDÉ] | **Oui** [DÉCIDÉ] |
| **L'argent** | Au-dessus de la mini-carte | **Oui** [DÉCIDÉ] |
| La barre de vie | En haut à gauche | Seulement en combat ou si la vie n'est pas pleine [PROPOSÉ] |
| La barre d'endurance (verte) | Juste sous la barre de vie | Seulement en combat ou si elle n'est pas pleine [PROPOSÉ] (section 10.9.1) |
| Le marqueur de verrouillage | Un rond de fil blanc sur la cible | Seulement quand on est verrouillé [PROPOSÉ] (section 10.9.3) |
| Les étoiles de la Garde | Sous la barre de vie | Seulement s'il y en a [PROPOSÉ] |
| Le froid, le poison, la respiration | Une petite jauge à côté de la vie | Seulement dans une zone qui en a [PROPOSÉ] |
| L'heure et le jour | Autour de la mini-carte (un petit soleil ou une lune qui tourne) | Oui, discret [PROPOSÉ] |
| Le % de la ville, les barres pour rejoindre et de trust | Au-dessus de la tête d'un passant quand on le regarde ; le % de la ville dans le menu | Non : quand on en a besoin [DÉCIDÉ] |
| La barre de vie d'un boss | En bas au milieu, avec son nom en anglais | Pendant le combat |

**Le style des menus** [PROPOSÉ] : **grosses icônes simples** [DÉCIDÉ], fond de **toile de jute** sombre, bords **cousus** (points de couture blancs), texte en blanc cassé, titres en **Times étiré** comme le logo. Les icônes des pièces ont un **contour de la couleur de leur rareté** (section 9.1).

**Les écrans** [PROPOSÉ] :
- **Inventaire (I)** : à gauche le héros en 3D qui tourne, avec ses **7 cases** autour ; à droite le sac en grille ; en bas les stats totales (Vie, Déf, Att, Vit, VA, Crit, VdV, résistances, Style) et les sets actifs.
- **Carte (Tab)** : une carte **peinte** du royaume sur du vieux papier ; les biomes non visités sont **noirs** ; les téléporteurs sont des **points bleus** ; on clique un point pour s'y téléporter (si on est à un téléporteur).
- **Le menu du culte (P)** : les membres, les commandes, le site SDF et son marché noir caché (4.12).
- **L'écran de couture** : vue de haut de la table ; à gauche le **carnet de patrons** (chaque patron dessiné comme un croquis au crayon, gris s'il est bloqué) ; au centre le tissu choisi ; à droite les stats que donnera la pièce (avec la qualité de 80 à 120 % en fourchette) ; un bouton **Coudre** (mini-jeu) et **Couture rapide**. Le carnet montre aussi **les combos** (14.2) et **les sets** qu'on peut compléter.

### 16.10 Les effets visuels [PROPOSÉ]

> **Rappel dark fantasy + look PS2** : tout ce qui est décrit ici doit être **sombre, usé et inquiétant**, rendu **comme un jeu PS2** (sections 00.9 et 00.10). Rien de cartoon, rien de clair et joyeux, rien de moderne et propre.

| Effet | Comment |
|---|---|
| La rareté qui tombe au sol | Un **rayon de lumière** vertical de la couleur de la rareté (section 9.1), plus haut si plus rare ; un son qui monte |
| Pièce Épique portée | Un petit détail qui brille (fil, gemme) |
| Pièce Légendaire portée | Lueur douce de la couleur du tissu (bloom) |
| Pièce Mythique portée | Particules (fumée cyan pour Wraith silk, ombre rouge pour le Manteau) |
| Le coup critique | Un éclair blanc sur la cible, le chiffre en jaune et plus gros |
| Les chiffres de dégâts | Petits chiffres blancs qui montent et disparaissent (option à couper) |
| L'assimilation d'un passant | Des **fils blancs** qui sortent de la pièce et entourent le passant, puis sa tuque SDF apparaît |
| L'assimilation d'une créature | La pièce sacrée **brille**, puis la créature se calme et s'assoit ; une bannière SDF tombe du ciel à côté (petite cinématique de 5 s) |
| Le téléporteur | La plaque de pierre s'allume en **bleu**, une colonne de lumière, le héros se dissout en **fils** qui se défont |
| Le froid | Givre qui monte sur les bords de l'écran quand la jauge de froid baisse |
| Le poison | Bords de l'écran verts, l'image tangue un peu |
| Le saignement | Gouttes rouges sur le bord de l'écran |
| La nuit de pleine lune | La lune est énorme et blanche, tout est un peu plus clair |

### 16.11 Les animations [DÉCIDÉ] la base de la démo

> **Rappel dark fantasy + look PS2** : tout ce qui est décrit ici doit être **sombre, usé et inquiétant**, rendu **comme un jeu PS2** (sections 00.9 et 00.10). Rien de cartoon, rien de clair et joyeux, rien de moderne et propre.

La liste par type de personnage, les mélanges, les collisions et la physique sont à la section 00.12.

- **Déjà faites dans la démo** (Universal Animation Library) : repos, marche, jogging, course, épée (garde et attaque), coup reçu, roulade, gardes immobiles. [DÉCIDÉ]
- **À ajouter** [PROPOSÉ] : les attaques de chaque famille d'armes (section 12.2), le coup chargé, le saut et le double saut, le plané, la nage, la couture (assis à la machine), la vente (tendre une pièce), les **gestes du héros** (haussement d'épaules, pointer, paume ouverte, lancer une tuque : section 8.1), monter et descendre d'une monture, la barque, tomber battu, se relever dans son lit.
- **Pour le combat à la Dark Souls** (section 10.9) [PROPOSÉ] :
  - **3 roulades** (légère, normale, lourde) et le **pas en arrière** ;
  - **les pas de côté verrouillé** dans 4 directions (avant, arrière, gauche, droite), mélangés selon la direction ;
  - **broncher**, **être renversé** et **se relever** ;
  - pour chaque boss : une **pose d'annonce** bien lisible avant chaque attaque, la pose d'**ouverture** après une série, et la pose **déséquilibré** (à genoux) ;
  - **des marqueurs dans chaque animation** (*animation events*) : le début et la fin des images d'invincibilité, le début et la fin de l'actif d'un coup, le moment où on peut enchaîner. Le code lit ces marqueurs, mais les chiffres de `combat.json` gagnent toujours s'ils ne sont pas pareils.
- **Les capes et les franges** : 3 ou 4 os de tissu qui suivent le mouvement avec un peu de retard (simulation simple, section 18).

### 16.12 La caméra [DÉCIDÉ]

> **Rappel dark fantasy + look PS2** : tout ce qui est décrit ici doit être **sombre, usé et inquiétant**, rendu **comme un jeu PS2** (sections 00.9 et 00.10). Rien de cartoon, rien de clair et joyeux, rien de moderne et propre.

- **Derrière le personnage et derrière l'auto**, comme dans la démo. [DÉCIDÉ]
- On la tourne en **glissant la souris**. [DÉCIDÉ, démo]
- [PROPOSÉ] : elle se rapproche dans les endroits serrés (grotte, ruelles, égouts) et s'éloigne contre les gros boss.
- **Le verrouillage** sur une cible [DÉCIDÉ] avec le clic de la molette [PROPOSÉ] : la caméra garde le héros et la cible à l'écran. Le détail est à la section 10.9.3.

### 16.13 Les sources sur le look PS2

Ce qui est dans 16.2 vient de ces pages (lues pour ce document) :

- Polycount, *Retro 3D Art FAQ* (PS1, N64, Dreamcast…) : https://polycount.com/discussion/226167/retro-3d-art-faq-everything-you-need-to-know-to-create-ps1-n64-dreamcast-etc-3d-art
- Unity Discussions, *Making a game look like a PS2 title* : https://discussions.unity.com/t/making-a-game-look-like-a-ps2-title/917427
- Godot Forum, *Technologies to use for an early 2000s retro graphics look* : https://forum.godotengine.org/t/technologies-to-use-for-an-early-2000s-retro-graphics-look/140854
- Wikipédia (en anglais), *Graphics Synthesizer* (la puce graphique de la PS2) : https://wikipedia.com/wiki/Graphics_Synthesizer
- TechPowerUp, fiche du *Sony GS* : https://techpowerup.com/gpu-specs/sony-gs-250nm.g971

### 16.14 Les images de référence des biomes

> **Rappel dark fantasy + look PS2** : tout ce qui est décrit ici doit être **sombre, usé et inquiétant**, rendu **comme un jeu PS2** (sections 00.9 et 00.10). Rien de cartoon, rien de clair et joyeux, rien de moderne et propre.

Patrick a fait une image d'ambiance de chaque biome avec Gemini (14 décembre), à partir des prompts de `sdf-kingdom/biomes/prompts_biomes.md`. Ce sont des **images de référence** pour l'ambiance, les couleurs et les repères de chaque biome. Elles ne sont pas des plans exacts : quand une image et une fiche du document ne disent pas la même chose, **la fiche gagne**. [DÉCIDÉ] l'usage comme référence

Les images sont dans `sdf-kingdom/biomes/images_gemini/` :

| # | Biome | Image | Note |
|---|---|---|---|
| 1 | Dunmere | `01_Dunmere.png` | Les images de Patrick passent avant : `sdf-kingdom/ref_dunmere_night_1_2026-12-14.png`, `ref_dunmere_night_2_2026-12-14.png`, `ref_dunmere_castle_skyline_2026-12-14.png`, et pour le château `ref_castle_forest_2026-12-14.png` et `ref_castle_causeway_2026-12-14.png` [DÉCIDÉ] Patrick (14 déc.) (section 5). |
| 2 | Blackwood | `02_Blackwood.png` | |
| 3 | Glimmerhollow | `03_Glimmerhollow.png` | Gemini a mis des îles flottantes dans le ciel : **à ignorer**, il n'y en a pas dans ce biome (section 7.3). Le prompt 3 est corrigé pour la prochaine image. |
| 4 | The Underground | `04_The_Underground.png` | |
| 5 | The Moor | `05_The_Moor.png` | |
| 6 | The Mire | `06_The_Mire.png` | |
| 7 | The Random Forest | `07_The_Random_Forest.png` | Une forêt normale, comme voulu. Les petites touches mythiques (section 7.13) sont ajoutées au prompt 7 pour la prochaine image. |
| 8 | The Blood Quarter | `08_The_Blood_Quarter.png` | |
| 9 | The Whitepeaks | `09_The_Whitepeaks.png` | |
| 10 | The Sea | `10_The_Sea.png` | |
| 11 | The Ruins | `11_The_Ruins.png` | |
| 12 | The Floating Isles | `sdf-kingdom/ref_floating_isles_2026-12-14.png` | Patrick a donné son image de référence [DÉCIDÉ] Patrick (14 déc.) : c'est elle qui compte (section 7.9). |
| 13 | The Peak | à venir | Le prompt 13 est prêt. [À DÉCIDER] |

**Le style des maisons de pierre** : `sdf-kingdom/ref_mountain_village_2026-12-14.png`. Patrick n'a pas de biome précis pour elle (« peu importe », 14 déc.). Un **village de montagne** la nuit : des **maisons de pierre** serrées, des **toits d'ardoise bleu-gris** pointus, des fenêtres orange chaud, **un clocher** au milieu, un **ruisseau** de roches au premier plan, des montagnes boisées derrière. [PROPOSÉ] **Elle sert de style général pour les maisons de pierre du jeu**, surtout les maisons à quête de Dunmere (Widow Fenwick's House, The Cobbler's House, Ashgrove Villa, section 7.4).

---

## 17. Le son

**[PROPOSÉ]** Rien n'est décidé pour le son. Voici une base.

### 17.1 La musique

- **Le style** : dark fantasy **de bric et de broc** : instruments médiévaux (vielle à roue, flûte, luth, tambours) mélangés à des sons du vieux monde **abîmés** (guitare désaccordée, synthé usé, cassette qui ralentit). Comme si la musique aussi était rapiécée.
- **Une musique par biome**, plus calme le jour, plus tendue la nuit (même thème, autre arrangement).
- **Le thème SDF** : une petite mélodie sifflée ou fredonnée (le héros ne parle pas, mais il siffle), qui revient à chaque moment fort et qui devient un **hymne** avec chœur dans la scène 13.
- **Le combat** : la musique du biome devient plus rapide et ajoute des percussions ; contre les créatures très rares et les chefs, un thème à eux.
- **Le roi** : un orgue et des chœurs graves ; la phase 2 : le même thème, déformé, avec des **cris de bêtes** mélangés.
- **La couture** : une musique douce, le son de la machine fait partie du rythme (le mini-jeu suit le tempo).

### 17.2 Les sons à faire (la liste de départ)

| Groupe | Sons |
|---|---|
| Le héros | Pas (pierre, bois, boue, neige, eau, herbe), respiration de course, souffle de roulade, coups reçus (grognements, jamais de mots), sifflement (le thème SDF), respiration dans le masque à gaz |
| Les armes | Par famille : 3 impacts chair, 2 métal, 2 pierre (section 12.2) ; le moteur de la hache-scie (fort, il attire tout) ; l'arbalète ; le Nail Gun ; le fouet ; le choc électrique |
| La couture | Ciseaux, machine à pédale (lente), électrique, industrielle (rapide), le tampon du logo, la cloche quand une pièce est réussie |
| La ville | Foule du marché, crieurs, une enseigne au néon qui grésille, drones, chiens, les crieurs du roi qui lisent ses proclamations, la cloche de Mother Agathe quand quelqu'un trouve du rare, rires quand tu passes en Jute Shorts |
| La nature | Vent, insectes, hiboux, chiens au loin (les Gloomhounds), bulles du marais, glace qui craque, vagues, vent des îles, tempête du Pic |
| Les créatures | Chaque créature : un cri, une attaque, une mort (décrits dans leurs fiches, section 7) |
| L'interface | Clic, ouvrir et fermer le sac (bruit de tissu), l'argent qui rentre (pièces), le rayon de rareté (un son qui monte), le téléporteur (whoosh de fils), les étoiles de la Garde (sifflet) |

### 17.3 Les voix

**Le héros ne parle jamais.** [DÉCIDÉ] Les autres personnages : au début, **pas de voix enregistrées**, seulement des **sons de voix** courts (« hmm », « hé! », un rire) avec les sous-titres, comme beaucoup de jeux PS2. Des vraies voix en anglais plus tard, si le jeu devient sérieux.

---

## 18. Les notes techniques

### 18.1 Le moteur [DÉCIDÉ]

- **La démo se fait dans le navigateur.** On passera à un moteur (**Godot**) **seulement si le jeu devient sérieux**. [DÉCIDÉ]
- La démo actuelle : **three.js** (JavaScript), fichiers dans `Jeu_Video/kingdom/src/` (fichiers `00` à `09`), on lance **`node build.js`** dans `Jeu_Video/kingdom/` pour refaire le jeu ; on joue avec « sdf-kingdom » (port 8768). [DÉCIDÉ, Document maître]
- **Pour Claude Code** : garder cette organisation tant que Patrick ne dit pas de changer. Ajouter les nouveaux systèmes dans de nouveaux fichiers numérotés (`10-combat.js`, `11-sewing.js`…) et les données dans des fichiers JSON (18.3).

### 18.2 Les ressources libres

- **Quaternius** : maisons modulaires, **Universal Base Characters**, **Universal Animation Library** (licence **CC0**). [DÉCIDÉ]
- Pour le reste (créatures, armes, vêtements) : modélisés pour le jeu, ou pris dans des packs **CC0** et retouchés pour le look (16.2). **Jamais de modèles pris d'un jeu existant.** [DÉCIDÉ]

### 18.3 Les données : tout dans des fichiers JSON [PROPOSÉ]

Pour que l'équilibrage se fasse **sans toucher au code**, toutes les tables de ce document vont dans des fichiers de données. Les noms dans les fichiers sont **en anglais** (le jeu est en anglais).

| Fichier | Contenu | Vient de la section |
|---|---|---|
| `fabrics.json` | Tous les tissus : id, nom, rareté, famille de stats, couleur, texture, où on le trouve, Style | 9 |
| `materials.json` | Les matériaux des armes | 9.4 |
| `members.json` | Les races, leurs spécialités, les stats de travail et la chance de talent | 4.5.1 |
| `clothes.json` | Les 66 pièces : id, case, tissu, rareté, stats, spécial, recette, modèle, logo | 13 |
| `creature_gear.json` | Les 8 pièces des créatures | 13.9 |
| `weapons.json` | Les 30 armes + le Gorrim's Hammer : famille, Att, VA, spécial, matériaux, forgeron | 12 |
| `sets.json` | Les 8 sets : pièces qui comptent, nombre, bonus | 14.1 |
| `creatures.json` | Les 66 créatures : biome, rareté, difficulté, stats (ou formule), attaques (avec leur temps d'annonce et leur ouverture, 10.9.7), équilibre des boss, butin, réapparition | 7 (le tableau 7.11) |
| `biomes.json` | Les 12 biomes : difficulté du bord et du fond, place sur la carte (le dessin de Patrick, section 7.0), brouillard, couleurs, musique, poison, froid | 7, 16.4 |
| `buildings.json` | Les 12 cabanes : coordonnées, prix, gardien, avantage, téléporteur ; les niveaux du coffre partagé et de l'inventaire | 6.4 |
| `interiors.json` | Les lieux où on entre : l'id, le lieu, les entrées, les gens, les objets, la lumière ; les points de passage du château | 6.6, 6.7 |
| `missions.json` | Les missions comme *The Midnight Run* (le black market) | 5.6 |
| `shops.json` | Les marchands de chaque ville et village : qui, quoi, les prix, la spécialité, le bonus de style (+20 %) | 6.6 |
| `consumables.json` | Les boissons des nains (The Deep Pint), les substances des gnomes (The Sleepy Toadstool et The Cloudwhiff) et les autres choses à prendre : sorte (pinte, champignon, cristal, potion, herbe, poussière, nuage, plume), animation, effet, durée, contrecoup, effet d'écran | 6.6 |
| `patterns.json` | Les patrons : case, niveau, tissus | 11.2 |
| `machines.json` | Les machines et les ciseaux | 11.3 |
| `bins.json` | Les 8 niveaux de bins (prix, chances, conditions) et les 12 maisons de linge | 9.5 |
| `cult.json` | Les jobs, les chapitres de SDF Fulfilled, les seuils du % | 4 |
| `dialogues.json` | Toutes les répliques, en anglais, avec un id | 15.5 |
| `combat.json` | La roulade, l'endurance, le verrouillage, les phases des coups, les réactions, l'équilibre des boss | 10.9 |
| `balance.json` | Toutes les constantes des formules (base de Vie 100, Crit 5 %, régénération, maximums…) | 10 |

### 18.4 Les systèmes à coder (dans l'ordre conseillé) [PROPOSÉ]

L'ordre complet, avec le rendu, le monde et la méthode de travail, est à la section 00.6. Ici, le détail des systèmes.

1. **Le mouvement et le combat de base** (section 10.9) : la boucle à 60 Hz, la marche, la course, le saut, l'endurance, **la roulade et ses images d'invincibilité**, **le verrouillage et sa caméra**, les 3 phases des coups, les réactions aux coups. **C'est le plus important : le combat doit être amusant avant tout le reste.** Le tester contre un mannequin, des Gloomhounds et un boss provisoire qui annonce ses attaques (10.9.7).
2. **Les stats** (section 10) : additionner les pièces portées, les sets, la qualité.
3. **Les dégâts et les effets** : Défense, coups chargés, équilibre des boss, effets (10.3 à 10.5).
4. **Les créatures** : la formule par difficulté (10.4), les zones et les paliers (section 3.2 et 7), le +5 la nuit, les réapparitions.
5. **La couture** : patrons, tissus, machines, mini-jeu, qualité (section 11).
6. **Les armes** chez Dagny et Varn (section 12).
7. **Le culte** : vente, % pour rejoindre, trust, jobs (section 4).
8. **La Garde** et les étoiles (section 3.6).
9. **Les bâtiments et les téléporteurs** (section 6).
10. **Les zones** : froid, poison, eau, vase, ponts qui tombent (section 7). La place des biomes suit le dessin de Patrick (section 7.0).
11. **Le château et le roi** (section 8.3). Le look de la phase 2 est dans la section 19.2.

**À ne pas faire** : un système de quêtes linéaires (retiré), un système de dormir (retiré : on ne dort pas du tout), une barre d'éthique (retirée). Voir la section 20.

### 18.5 La langue et les textes [DÉCIDÉ] le jeu en anglais

- **Tous les textes du jeu sont en anglais.** Ce document donne les noms anglais en *italique* entre parenthèses, et la section 21 les regroupe.
- Les dialogues de la section 15.5 sont en français : **les traduire en anglais** en gardant le ton (sec, sombre, drôle, langue de rue). Exemple de ton : « Toute ma vie en Grey Wool » → *« Grey wool my whole life. »*
- Prévoir un fichier de langue (`en.json`) pour pouvoir ajouter le français plus tard.

### 18.6 La sauvegarde

- **Sauvegarde automatique** [DÉCIDÉ, Document maître], à chaque achat, chaque couture, chaque téléportation, et toutes les 2 minutes. [PROPOSÉ] les moments
- **Le mode** (facile ou dur) est choisi au début et enregistré ; on peut passer de dur à facile, jamais l'inverse. [DÉCIDÉ]

### 18.7 La grande carte : la charger par morceaux [DÉCIDÉ] une carte grande ; [PROPOSÉ] comment

**Patrick veut une carte grande** : marcher doit compter, et les téléporteurs doivent sauver du vrai temps (section 00.8). [DÉCIDÉ] Dans le navigateur, on ne peut pas tout charger d'un coup. Alors :

- **Des cases de 256 m** : le monde est coupé en cases. On charge seulement **la case où tu es et les 8 autour**. Les autres sont déchargées.
- **Au loin, des silhouettes** : chaque case a une version très simple (quelques centaines de triangles, une seule texture) qu'on montre de loin. **Le brouillard** (00.10) cache la limite : c'est le look PS2, et ça aide.
- **Les repères qu'on voit de partout** : le Pic, le Gros Château, le Mega Tree, the Great Crater et les Pics Blancs ont un modèle de loin, toujours chargé (00.11).
- **Charger sans arrêter le jeu** : charger les cases en avance, dans la direction où tu vas, en petits morceaux à chaque image, pour garder **60 images par seconde** (00.3). **Jamais d'écran de chargement en marchant.** Un court fondu est permis au téléporteur.
- **Les créatures** : seulement dans les cases chargées. Une case déchargée garde l'état de ses créatures (tuées ou pas) dans la sauvegarde.
- **Le terrain** : une carte de hauteur par case ; les bords des cases se touchent, sans trou ni marche.
- **Vérifier** : traverser toute l'île à la course sans chute d'images ni trou dans le sol, et noter le temps (environ 15 minutes, 00.8).

---

## 19. Les décisions en attente

Tout ce qui est ici est **[À DÉCIDER]**. Claude Code ne doit **pas** inventer de réponse : il code ce qui est décidé et laisse ces points ouverts, avec les valeurs de travail données ici et **le défaut à construire de la section 00.13**, facile à remplacer quand Patrick répond.

### 19.1 Le fil rouge : décidé

**Décidé** (14 déc.) : le fil rouge, c'est **la Philmore Malediction** (section 15.0). L'histoire tourne autour du **culte et de la fabrication**, elle est **plus sombre**, et le culte **finit par te dépasser**. [DÉCIDÉ]

- **Retiré** (section 20) : les pistes A, B et C, et la piste du fast fashion (l'entité, les vêtements jetables maudits, les zombies de la mode).
- **Ce qui garde un sens avec la Philmore Malediction** [PROPOSÉ] : le Veneur chasse les créatures très rares pour nourrir le Manteau, et son horloge reste (section 8.3).
- **Il reste à décider** : rien ; le nom du Thousand-Hide Cloak est [DÉCIDÉ] Patrick (14 déc.), avec tous les autres noms.

**Pour Claude Code** : coder les créatures sacrées, leur gear et leur perk (c'est décidé), **mais pas** les pouvoirs 1 à 4, ni la Ferveur, ni la pourriture.

### 19.2 La 2e forme du roi

- **Décidé** : le roi a **2 phases**. Phase 1 : le roi avec son épée et le Manteau. Phase 2 : **une méga créature, mega crazy épeurante**. [DÉCIDÉ]
- **Le look : le dessin de Patrick** (14 décembre). Patrick a confirmé que son dessin de monstre est la 2e forme du roi. [DÉCIDÉ] Gemini en a tiré une fiche de modèle (de face, de profil, de dos, de trois quarts, gros plans de la tête et des détails). La description ci-dessous suit cette fiche.
- **La silhouette** : un **corps rond et gonflé**, plus large que haut, collé à une **tête ronde**. **Au moins 12 m**. [DÉCIDÉ] Elle grandit dans la salle du trône, qui s'écroule ; vous tombez dans les sous-sols du château et le combat de la phase 2 se fait là [DÉCIDÉ] Patrick (14 déc.) (section 8.3).
- **La tête** :
  - **2 grosses cornes** courbées vers le haut, striées en anneaux, et des petites pointes autour.
  - **Une grappe d'environ 12 yeux** injectés de sang, de tailles différentes, sur le front et le dessus de la tête.
  - **Un sourire immense** d'une joue à l'autre, avec **2 rangées de dents pointues** jaunâtres.
  - **Une longue langue** rose-mauve qui pend hors de la bouche, et de la **bave** qui coule partout.
  - **Une barbe brune emmêlée** sous le menton.
- **Le corps** : une peau **vert olive**, gonflée, couverte de **veines mauves** et de **pustules** (des bosses et des trous qui suintent). Une crête de bosses le long du dos.
- **Ce qui sort du corps** :
  - Des **tentacules roses** avec des **ventouses**, longues, qui se tordent vers le haut et les côtés.
  - **Plein de petits bras maigres**, avec des **mains griffues**, qui sortent un peu partout du ventre et des flancs.
- **Le bas du corps** [DÉCIDÉ] Patrick (14 déc.) : **les pattes d'araignée** de la fiche de Gemini (`11_patte_isolee.png`) : plein de pattes segmentées, avec des griffes. (Le dessin de Patrick avait un long corps de serpent à pointes ; il a choisi les pattes.)
- **Les couleurs de travail** [PROPOSÉ], prises sur la fiche : peau vert olive #7E7F4A, veines et pustules mauves #7A3D63, tentacules et langue roses #B86A7C, cornes et griffes brun-olive #6B5B3A, dents jaunâtres #D6C48A, barbe brune #5A4030, yeux blancs veinés de rouge avec un iris vert.
- **Retiré** : l'idée de la « Première Bête » (section 20). [DÉCIDÉ]
- **Le combat** [À DÉCIDER]. Une proposition qui part du dessin [PROPOSÉ] :
  - **Les tentacules** frappent au sol en ligne, puis balaient en arc.
  - **Les petits bras** attrapent le héros s'il reste trop près, et le lancent.
  - **La langue** s'étire loin (environ 15 m) pour le tirer vers la bouche.
  - **La bave** fait des flaques qui ralentissent.
  - **Les yeux** : quand la bête est touchée, ses yeux se ferment un par un. Viser un œil ouvert fait plus de dégâts.
  - Les morceaux du Manteau ajoutent leurs attaques par-dessus (section 8.3).
- **Chiffres de travail** pour tester [PROPOSÉ] : Vie 20 000 + 2 500 par morceau (1 à 9), Attaque 360, Défense 135 (sections 8.3 et 10.10).
- **Pour Claude Code en attendant** : un **modèle provisoire** de 12 m fait avec les images de la fiche (une boule verte à cornes avec des tentacules), et 3 attaques simples (coup de tentacule en ligne, onde au sol, charge), pour pouvoir tester le combat. Le bas du corps : les pattes d'araignée [DÉCIDÉ].

**La fabrication du modèle** [PROPOSÉ]
- **Le look** : le look PS2 du jeu (section 16.2). **Textures peintes à la main, diffuse seulement, pas de normal maps.** Environ **8 000 triangles** au plus (la limite d'un boss).
- **La bave** : un **effet dans le jeu** (des gouttes qui tombent, des particules), pas sculptée dans le modèle.
- **Le chemin prévu** :
  1. Gemini fait une image propre de chaque partie (déjà fait).
  2. Un outil qui change une image en 3D fait des fichiers **.glb**.
  3. Claude Code assemble les parties, les ramène au look PS2 et les met dans le jeu.
- **Les fichiers** (dans `sdf-kingdom/`) :
  - `monstre_patrick_2026-12-14.jpeg` : le dessin au crayon de Patrick.
  - `monstre_fiche_gemini_2026-12-14.png` : la fiche de modèle de Gemini.
  - `monstre/images_gemini/` : 11 images des parties seules (la bête entière, la tête, une corne, la bouche, la langue, la barbe en 2 versions, un tentacule, un bras, une patte griffue, et un aperçu). Ce sont des images 2D, pas encore des modèles 3D.
  - `monstre/prompts_gemini_parties.md` : les textes envoyés à Gemini.

### 19.3 Les chiffres de base

- **Toutes les stats** (armes, vêtements, créatures, prix, formules) sont des **valeurs de départ**, à ajuster quand on testera le jeu. **Patrick doit dire si ça lui va comme base.** [À DÉCIDER]
- **Après le nouvel ordre des biomes** [À DÉCIDER] : les créatures et les boss ont été recalculés avec leur nouvelle difficulté (section 7). Les **tissus** du Moor et des Pics Blancs, les **builds** (14.3) et leur ligne « Pour : » sont à revoir en jouant : le Moor et les Pics Blancs sont plus durs qu'avant, et Blackwood un peu plus facile.
- **Le combat** (10.9) : la durée des images d'invincibilité (14 au départ, tester entre 10 et 18), l'endurance et le verrouillage se règlent dans `combat.json`, en jouant contre les boss.
- Les plus à surveiller : la **Khemdeck Sawaxe** (DPS très haut), l'**Imp-hide Balaclava** (−35 % dans la démo, proposé −15 %), la vitesse du **Rôdeur** (au maximum de 160 %), la durée du combat contre le roi.

### 19.4 Les autres choses ouvertes [À DÉCIDER]

- **Le culte** : il est maintenant au cœur du jeu, avec la fabrication [DÉCIDÉ] ; la jauge de loyauté est à la section 4.5.
- **La discussion sur le culte a eu lieu** (14 déc.) : la jauge de loyauté (4.5), les races et les jobs (4.5.1), l'assimilation (battre une fois puis une pièce), où sont les membres et qu'ils n'ont aucun besoin (4.3), et la limite selon la chapelle (6.3). [DÉCIDÉ] **Claude Code peut coder le culte.** L'histoire autour est décidée (section 15.0).
- **La carte qu'on découvre** (section 7.0) : quel objet donne la carte de chaque coin.
- **La liste des gros boss et des mini-boss** (section 4.5.1) : la règle est décidée, la liste est [PROPOSÉ]. La pièce de gear des nouveaux gros boss est à écrire.
- **L'histoire** (section 15.0) : [DÉCIDÉ] le 14 décembre. Le nom du Thousand-Hide Cloak est [DÉCIDÉ] Patrick (14 déc.) aussi (tous les noms validés d'un coup).
- **L'après-fin** : « on développera cette partie plus tard ». [DÉCIDÉ] qu'on y revient
- **Le pitch** (section 1.3) : **réécrit et [DÉCIDÉ] Patrick (14 déc.)**. C'est Dunmere V qui a lancé la malédiction, sur l'idée de son père [DÉCIDÉ].
- **Le château** : **immense** [DÉCIDÉ] ; les **photos de référence** sont arrivées le 14 déc. et remplacent les détails du look (section 5.2). [DÉCIDÉ]
- **L'image du village de montagne** : Patrick n'a pas de biome pour elle ; [PROPOSÉ] style général des maisons de pierre, surtout les maisons à quête de Dunmere (sections 7.4 et 16.14).
- **L'équilibre du jeu** (section 10.10) : **[DÉCIDÉ] Patrick (14 déc.) le jeu est relativement dur, il faut ses skills dès les premiers boss.** Tous les chiffres (prix, force des boss, gains, récompenses, XP) suivent une seule courbe ; ils sont [PROPOSÉ] et Patrick peut les changer. Les fiches des boss, les prix des cabanes et les rachats des chefs ont été mis à jour pareil.
- **Les fenêtres éclairées du Low** : les images de la ville en montrent partout, la règle du Low n'en veut pas (section 5). [À DÉCIDER]
- **Les noms propres** (bâtiments, lieux, personnages, créatures, objets, coffres, montures) : **tous** [DÉCIDÉ] Patrick (14 déc.), validés d'un coup ; Patrick changera plus tard ceux qui ne lui plaisent pas.
- **Les gnomes** : il y a des gnomes dans le jeu [DÉCIDÉ] ; qui ils sont, où ils vivent et leur rôle sont [PROPOSÉ] (section 8.2).
- **Les noms** : **Captain Bristol Berry**, **Aldric Thorne** (le Veneur) et **Régent, le Couturier du roi** [DÉCIDÉ] Patrick (14 déc.). **Rusk Khemdeck** est gardé. [DÉCIDÉ]

### 19.5 La carte : Patrick l'a dessinée

- **Décidé** : **le dessin de Patrick du 14 décembre** et ses réponses (section 7.0) : l'île, Glimmerhollow qui entoure la ville avec un seul chemin de sortie (gardé), la route, le Pic par les Pics Blancs, et **3 nouveaux biomes** (The Ruins, The Random Forest, The Underground). [DÉCIDÉ] Claude Code garde quand même la place de chaque biome dans `biomes.json`, pour la changer facilement.
- **Décidé le 14 déc.** : **l'ordre des biomes et leurs niveaux** (12 depuis que la mer est un décor) ; **Glimmerhollow entoure la ville** ; **le chemin de sortie** (vers la droite, en courbe, sortie au coin sud-est) et **son garde** ; **ta grotte** ; **Thornhollow Cottage** au fond de Blackwood ; **le Pic à 85 à 96** ; **une carte grande** ; **les bêtes de somme** ; **pas de char**, enlevé du jeu. [DÉCIDÉ]
- **À confirmer** [À DÉCIDER] : la faction, le bâtiment et la maison de linge des 3 nouveaux biomes (détails à la section 7.0). **Le défaut à construire en attendant est à la section 00.13.**

**Pas encore sur le dessin** (à placer plus tard ; **la place par défaut de chacun est dans le tableau de la section 00.8**) :
- **Hollowstep**, le village des gnomes (Glimmerhollow)
- **Greyfell Tower** (le Moor)
- **Les îlots des Sharters** (le marais)
- **Highcairn Refuge** et **les feux de camp** de chaque palier (le Pic)
- **Les Dunmere Vaults** (ton stockage, dans le Low)
- Pour chaque biome, **où sont ses gangs** d'ennemis

---

## 20. Ce qui est retiré du jeu

**[DÉCIDÉ]** Ces idées viennent des anciennes versions. **Elles ne sont plus dans le jeu.** Claude Code ne doit pas les coder, même s'il les voit dans de vieux fichiers.

| Retiré | Remplacé par |
|---|---|
| Les paliers de base (van, sous-sol…) et **le van** | La grotte → la petite maison → les agrandissements → les bâtiments partout (section 6) |
| **Les parents** (et leur sous-sol) | **Pas de parents dans le jeu.** [DÉCIDÉ] |
| Fixe Beach et le style « Miami » | Dunmere, dark fantasy (section 5) |
| La référence de look *The Simpsons Hit & Run* (couleurs vives, formes cartoon) | « Vraiment dark fantasy avec un look old PS2 » (section 16). On garde seulement la **mini-carte ronde avec boussole** et les **grosses icônes simples**. |
| Les rivaux Motel BS, Rust Riders, Richie Millie | Les factions des biomes et les Sharters (sections 5 et 7) |
| **Le téléphone**, son fil de likes et de reels, et les stories | Le menu du culte (touche P, section 4.12). Le site SDF s'ouvre aussi au vieil ordinateur de ton atelier. |
| **Les drops** et leur marketing (flyers, appels, stories, le jour J) | Vendre dans la rue, par tes vendeurs, à ton échoppe et sur le site. Le chapitre 8 de SDF Fulfilled devient les pièces réservées aux membres. |
| **Les écrans géants** (le roi qui parle sur les écrans) | Les crieurs du roi et ses proclamations affichées (sections 5 et 8.3) |
| **La robe à paillettes de Mère Agathe** | Un vieux manteau de laine rapiécé [PROPOSÉ] |
| Le mot « Seigneur » / « Lord » pour le roi | **Le roi Merrick Dunmere V** |
| Les noms français dans le jeu (la Gueule-sous-la-chute, le Fil Mort, les Mitaines…) | **Des noms anglais partout** [DÉCIDÉ] (lexique, section 21) |
| Les pistes A, B et C du fil rouge (la course, la Ferveur, la pourriture) | **La Philmore Malediction** (section 15.0) [DÉCIDÉ] |
| Le fast fashion comme cause de la possession (l'entité, les vêtements jetables, les zombies de la mode) | **La Philmore Malediction** (section 15.0) [DÉCIDÉ] |
| Le roi qui règne depuis 300 ans et s'effrite en poussière | **Dunmere V**, fils de **Dunmere IV** ; battu, il redevient un homme ordinaire [DÉCIDÉ] |
| Dunmere IV qui lance lui-même la Philmore Malediction | Dunmere IV en a eu l'idée ; **Dunmere V l'a lancée** (section 15.0) [DÉCIDÉ] Patrick (14 déc.) |
| Le nom « Manteau Premier » (*First Mantle*) | **the Thousand-Hide Cloak** [DÉCIDÉ] |
| Le héros protégé parce qu'il ne porte pas les haillons gris de la couronne | Sa créativité, et sa première pièce cousue dans une peau de créature [DÉCIDÉ] (section 15.0) |
| Le langage de secte « Sansé » | Le culte SDF et SDF Fulfilled (section 4) |
| Le livre « Le Grand Patron » | ***SDF Fulfilled*** [DÉCIDÉ] |
| La barre d'éthique | Retirée pour l'instant [DÉCIDÉ] |
| Les « followers » | Les **membres** du culte |
| Les missions linéaires | La progression par le gear, les bâtiments et le % (section 2) |
| Dormir pour passer les jours | **On ne dort pas du tout : pas de lit, pas de sommeil** [DÉCIDÉ] Patrick (14 déc.). Les cabanes soignent (section 10.6) |
| Ramasser des tissus dans la rue | On **achète** les tissus de la ville (et on joue aux bins) [DÉCIDÉ] |
| La rareté « chromatique » | **Mythique** [DÉCIDÉ] |
| L'atelier de la démo « Rag Hut » dans le Low | La grotte, puis la petite maison |
| Le vieux tunnel derrière une cascade gelée au palier 2 du Pic (avec la carte de mineur de Varn), vers le Blood Quarter | **Enlevé.** À la place : la chute d'eau du pied du Pic et sa salle cachée avec un boss rare (7.10) |
| La progression graduelle de la difficulté | Une **difficulté par biome** (sur 100, relative) (sections 3.2 et 7.0) [DÉCIDÉ] |
| **Les paliers dans chaque biome** (un bord facile, un milieu, un fond dur) | La même difficulté partout dans un biome, et des **gangs d'ennemis** plus dures à des endroits précis ; seuls The Underground (en descendant) et le Pic (4 paliers) montent [DÉCIDÉ] Patrick (14 déc.) |
| Les champignons et les cristaux à fumer vendus par les nains à The Deep Pint (Bouncecap et Thunder Shard enlevés, ils faisaient la même chose que Featherfoot Brew et Quickquartz) | **Seuls les gnomes vendent des substances** [DÉCIDÉ] Patrick (14 déc.) : les 8 autres sont déplacés à The Sleepy Toadstool (32), avec la pipe ; The Deep Pint garde les pintes |
| Le bâton du prêteur sur gages comme arme de départ | Les poings, puis le gourdin clouté de Dagny (section 12) |
| **Le niveau de gear** (de 1 à 100) et le **niveau requis** (« Niv ») des armes et des vêtements | Ta force = les stats de ce que tu portes, rien d'autre (section 3.3) [DÉCIDÉ] |
| Les niveaux requis pour aller dans un biome | Tous les biomes sont ouverts ; une difficulté relative sur 100 (sections 3.2 et 7.0) [DÉCIDÉ] |
| Le pitch de la 1re version | Le nouveau pitch (section 1.3) [DÉCIDÉ] Patrick (14 déc.) |
| L'idée de la « Première Bête » pour la phase 2 du roi | Le dessin de Patrick (section 19.2) [DÉCIDÉ] |
| Les petites îles flottantes de Glimmerhollow (démo) | Rien : on monte aux îles flottantes seulement par The Ruins (section 7.3) [DÉCIDÉ] |
| Les noms Hesta Brand, Corvin Hale et le Grand Tailleur, puis Odile Harrow et Sorel | **Bristol Berry**, **Aldric Thorne** et **Régent** (section 8.3) [DÉCIDÉ] Patrick (14 déc.) |
| Sauter avec Ctrl, frapper avec Espace | **Espace = sauter, clic gauche = frapper** (section 3.9) [DÉCIDÉ] |
| La pièce Mythique à 2 % à l'Undercroft | **1 %** (section 5.6) [DÉCIDÉ] |
| Le pitch « la toute première bête du royaume » cousue dans le Manteau | Le Manteau reste ; d'où il vient sera réécrit avec le pitch [DÉCIDÉ] |
| « Tout le monde porte de la laine grise » dans le Low (et la loi du roi qui l'expliquait) | Les gens du Low sont pauvres **mais stylés**, chacun son look (sections 5.2 et 8.5) [DÉCIDÉ] |
| Les fenêtres jaunes du Low la nuit | Seulement la lumière orangée des barils et des lanternes [DÉCIDÉ] |
| Les goûts de chaque passant (2 tissus, 1 couleur, 1 type de pièce aimés) et « les riches n'achètent rien sous Rare » | Une règle simple : les pauvres veulent du linge utile et chaud, les riches achètent pour le style (section 4.1) [DÉCIDÉ] |
| Les caïds du Low qui adorent la fourrure (les « pimps » de l'ancien univers) | Retirés : ils venaient de l'ancien jeu |
| Les noms des magasins de l'ancien univers (Sew & Sew Supply, Bin Palace, Lucky Pawn) et le bâton de départ | L'échoppe de machines, le marchand de tissus du vieux monde, le prêteur sur gages (section 5.7) |
| L'**usine en gros** (et l'idée de marques de vêtements concurrentes) | Les piles de linge et les bins de la maison de Mère Agathe (section 5.7) |
| Plusieurs bâtiments à acheter dans la mer (le phare du large) et le Pic (3 camps) | **Un seul bâtiment par biome** : le refuge du sommet (section 6.4). La mer n'a plus de bâtiment : c'est un décor |
| Le **Big Bin** et le **Deep Bin** seulement (2 bins) | **8 niveaux de bins** et une maison de linge dans chaque biome (section 9.5) |
| L'idée que **le roi vend ses terres en cachette** pour nourrir le Manteau | Acheter des terres, c'est normal (section 5.8) |
| La rareté qui monte **avec la distance** | La rareté qui monte **avec la difficulté** de l'endroit (section 9.1) |
| Les couleurs aimées pour les teintures | Les teintures servent au Style et au look (section 11.6) |
| **La porte bleue** du château, ses murailles de béton et de métal, ses écrans et ses néons | Un château classique, énorme, beau et sombre, avec de grands vitraux, long à traverser (sections 5.2 et 8.3) |
| Les **néons partout** (marché, High Street, couleurs du Low) | Très peu de néons, à quelques endroits ; le look reste dark fantasy médiéval (section 16.5) |
| Le vol des Sharters **1 nuit sur 3** | 1 nuit sur 10, et trois façons presque sûres de te protéger, toutes gardées (section 5.4) |
| **La mer comme biome** : la barque, le vieux quai qui part en mer, Saltgrave, le phare du large, les routes et la chasse en mer | **La mer est seulement un décor** autour de l'île ; le chemin du garde reste la seule sortie de Glimmerhollow (section 7.8) [DÉCIDÉ] Patrick (14 déc.) |
| Les créatures de la mer, les pilleurs et Ferrow, le Vieux Léviathan (son perk, le Ciré des abysses) | Rien. L'anguille passe au marais (7.5) [DÉCIDÉ] |
| Les tissus de la mer (écaille de mer, nacre, écaille du Léviathan), les pièces en nacre et en écaille, le Trident, le set du Marin et le build Plongeur | Les tissus et pièces des autres biomes (sections 9, 12, 13) |
| La maison de linge de Capitaine Wren (la mer) | Les 3 maisons des nouveaux biomes (section 9.5) |
| Le clan Euzemageule et Lady Glorvina ; les raies des nuages et les gardiens de pierre des îles | **Les gnomes des îles**, mini gnomes à barbe toujours gelés aux champignons, et leur roi le Gros-Bonnet (section 7.9) [DÉCIDÉ] |
| Les loups de givre et les golems de glace | Des créatures de neige originales : les Mitaines, la tortue-glacier, le Grelotteux, la bouche-de-neige (section 7.6) |
| Ironroot Hold dans la vallée des Pics Blancs | Ironroot Hold juste au nord du marais, caché dans un ravin (section 7.5) [DÉCIDÉ] |
| Les maisons de linge près de l'entrée de chaque biome | Des maisons cachées, à trouver (section 9.5) [DÉCIDÉ] |
| **Le vieux plan** caché dans chaque biome (coffre, mort, maison de linge) et **la carte de la ville donnée par Mère Agathe** | **Le Scroll Master** de chaque biome, la ville comprise : tu le tues une fois, tu as toute la carte du biome (section 7.0) [DÉCIDÉ] |
| **Fouiller les poubelles la nuit** | Retiré : les tissus de la ville viennent des bins et des ventes de garage (section 5.7) [DÉCIDÉ] |
| **Dormir, les lits, la paillasse** | **On ne dort pas du tout** [DÉCIDÉ] Patrick (14 déc.). Seul reste un **coin pour dormir en décor** dans ta grotte. Tu reviens à ta dernière cabane si tu te fais battre ; les cabanes soignent (6.4, 10.6) |
| **Les coffres séparés** (40 places dans la grotte, de 40 à 150 par bâtiment, l'entrepôt *Storehouse* de la maison, les 6 niveaux des Dunmere Vaults) | **Un seul coffre partagé**, le même dans toutes les cabanes, à 5 niveaux (6.4.1) [DÉCIDÉ]. The Dunmere Vaults deviennent la cabane de la ville |
| **Envoyer son stock par le téléporteur** | Inutile : le coffre est le même partout (6.5) |
| **Le coffre barré** contre les Sharters | Un cadenas sur le coffre partagé (5.5) |
| **8 bâtiments de biome** | **12 cabanes, une par biome**, ville comprise (6.4) [DÉCIDÉ] |
| **Les maisons de linge à plusieurs étages** (étages, passerelles, spirales) | **Un seul étage dans une vieille maison classique**, plafond trop haut, piles énormes (6.6) [DÉCIDÉ] |
| **Entrer au black market quand on veut** | **Toujours par la mission *The Midnight Run*** (5.6) [DÉCIDÉ] |
| **Les Scroll Masters cachés en ville** (sous les toits, dans une tour de guet, sur un parking) | **Un repaire caché dans la nature de chaque biome** (6.6) [DÉCIDÉ] |
| **Les « couloirs » qui cachent un chargement** | Dehors : monde ouvert sans coupure. Petits lieux presque vides : **direct**, sans coupure [DÉCIDÉ]. Longs lieux, lieux de boss, bars, the Underground et the Floating Isles : **passage au noir d'une seconde** (6.7) [DÉCIDÉ] |

---

## 21. Lexique français → anglais (noms dans le jeu)

**Le jeu est en anglais.** [DÉCIDÉ] Les noms anglais marqués [démo] existent déjà dans la démo ; les autres sont [PROPOSÉ]. Les noms des armes, des vêtements et des créatures sont dans leurs sections (12.3, 13, 7.11).

### 21.1 Les lieux

| Français | Anglais |
|---|---|
| Le royaume, la ville | Dunmere |
| Le bas de la ville | the Low [démo] |
| La place du marché | Market Square |
| Le haut de la ville | the High Street |
| Le château | Dunmere Castle |
| La plage, le quai | the Beach, the Dock |
| La forêt | Blackwood [démo] |
| La lande | The Moor [démo] |
| Le creux des champignons | Glimmerhollow |
| Le marais | The Mire |
| Les Pics Blancs (la neige) | The Whitepeaks |
| Le quartier rouge | The Blood Quarter |
| La mer (décor) | The Sea |
| Les îles flottantes | The Floating Isles |
| Le Pic (et ses paliers) | The Peak (the Foot, the Cliffs, the Glaciers, the Summit) |
| La forteresse des nains | Ironroot Hold [démo] |
| Le black market | the Undercroft |
| Les égouts, les ruelles du Low | the Sewers, the Low Alleys |
| Le Bureau des Terres | the Land Office |
| La tour en ruine | the Ruined Tower [démo] |
| Le village des gnomes | Hollowstep |
| Les ruines (nouveau biome) | The Ruins |
| Les coins de forêt sans nom (nouveau biome) | The Random Forest |
| La grotte de cristal (nouveau biome) | The Underground |

### 21.2 Les gens et les groupes

| Français | Anglais |
|---|---|
| Le héros (nom choisi par le joueur), surnom des gardes | (nom du joueur), « the Ragstitch » |
| Le roi | King Merrick Dunmere V |
| Le Manteau des Mille Peaux | the Thousand-Hide Cloak [DÉCIDÉ] |
| Dunmere IV, le père du roi | Dunmere the Fourth |
| La malédiction du Fil Mort | the Philmore Malediction [DÉCIDÉ] |
| La Gueule-sous-la-chute (le monstre sous la chute) | Old Meg Rime |
| Le Méga Arbre | the Mega Tree [DÉCIDÉ] |
| Le Manteau de braise (la pièce du garde) | Ember Coat [DÉCIDÉ] |
| La route des Cimes | Summit Road [DÉCIDÉ] |
| La Lune-creuse, le Gros cratère | the Hollow Moon [DÉCIDÉ], the Great Crater |
| La Garde du roi, ses chevaliers, ses drones | the Royal Guard, Guard Knights, Guard Drones |
| Capitaine Bristol Berry | Captain Bristol Berry |
| Le Veneur, Aldric Thorne | Aldric Thorne, the King's Huntsman |
| Régent, le Couturier du roi | Régent, the King's Couturier |
| Les Sharters, le Rat-de-Cave | the Sharters, the Cellar Rat |
| Les goblins, le Roi des Poches | the Goblins, the Pocket King |
| Les fourmis, la Reine | the Ants, the Ant Queen |
| Les mages nains, Haldis | the Frostmages, Frostmage Haldis |
| Le clan Khemdeck | the Khemdeck Clan |
| Les gnomes des îles, le Gros-Bonnet | the Sky Gnomes, Bigcap |
| Les nains d'Ironroot | the Ironroot Dwarves (Thane Gorrim, Varn, Dagny) |
| Les gnomes, le Vieux Bram, Nettle | the Gnomes of Hollowstep, Old Bram Tullow, Nettle |
| Les membres du culte | SDF members |
| Le livre sacré | SDF Fulfilled |

### 21.3 Les systèmes

| Français | Anglais |
|---|---|
| Le culte SDF | SDF |
| Le % pour rejoindre, la barre de trust | Join %, Trust |
| Les jobs : vendeur, couturier, voleur, recruteur, chauffeur | Seller, Tailor, Thief, Recruiter, Driver |
| La réunion | the Gathering |
| L'édit des Guenilles | the Rag Edict |
| Le raid | the Raid |
| Les étoiles de la Garde | Heat stars |
| Le téléporteur | Waystone |
| La machine à coudre, les ciseaux, le patron | Sewing Machine, Shears, Pattern |
| Le tissu, le matériau | Fabric, Material |
| La rareté : Commun, Peu commun, Rare, Épique, Légendaire, Mythique | Common, Uncommon, Rare, Epic, Legendary, Mythic |
| Vie, Défense, Attaque, Vitesse, Vitesse d'attaque, Critique, Vol de vie | Health, Defense, Attack, Speed, Attack Speed, Crit, Lifesteal |
| Résistance au poison, au froid | Poison Resistance, Cold Resistance |
| La difficulté (d'un biome, d'une zone) | Difficulty |
| Les stats conseillées | Recommended Stats |
| L'endurance | Stamina |
| La roulade, le pas en arrière, les images d'invincibilité | Dodge Roll, Backstep, i-frames |
| Le verrouillage | Lock-on |
| L'équilibre (des boss), déséquilibré | Poise, Staggered |
| La qualité | Quality |
| Le set | Set |
| L'armurerie | the Armory |
| La pièce sacrée | Sacred Piece |
| Mode facile, mode dur | Easy, Hard |
| Le niveau du joueur | Player Level |
