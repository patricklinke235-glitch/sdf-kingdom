# Export the Quaternius pieces the Kingdom demo uses : decimated (PS2 low-poly), no images, one GLB for the village + one per monster
import bpy, os, json
V = r"C:/Users/patri/SDF_Assets/quaternius/Medieval Village MegaKit[Standard]/glTF"
B = r"C:/Users/patri/SDF_Assets/quaternius/Bestiary - Dungeon Monsters Kit[Standard]/Exports/GLB (Godot-Unreal)"
OUT = r"C:/Users/patri/OneDrive/Documents/SDF/Jeu_Video/kingdom/assets"
LOG = {}

PIECES = {}
for w in ["Straight", "Window_Wide_Round", "Window_Thin_Round", "Window_Wide_Flat", "Door_Round"]:
    PIECES["Wall_UnevenBrick_" + w] = 1.0
for w in ["Straight", "Window_Wide_Round", "Window_Thin_Round", "Window_Wide_Flat", "WoodGrid", "Door_Round"]:
    PIECES["Wall_Plaster_" + w] = 1.0
for g in ["Window_Wide_Round1", "Window_Thin_Round1", "Window_Wide_Flat1"]:
    PIECES[g] = 0.45
PIECES["Door_1_Round"] = 0.4
PIECES["Corner_Exterior_Brick"] = 0.12
PIECES["Corner_Exterior_Wood"] = 1.0
for r in ["4x4", "4x6", "4x8", "6x4", "6x6", "6x8", "6x10", "6x12", "6x14", "8x8", "8x10", "8x12", "8x14"]:
    PIECES["Roof_RoundTiles_" + r] = 0.22
for g in ["4", "6", "8"]:
    PIECES["Roof_Front_Brick" + g] = 0.6
PIECES["Prop_Chimney"] = 0.35
PIECES["Prop_Crate"] = 0.5
PIECES["Prop_Wagon"] = 0.3


def tris(o):
    o.data.calc_loop_triangles()
    return len(o.data.loop_triangles)


def importer(path):
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=path)
    return [o for o in bpy.data.objects if o not in before]


def decimate(o, ratio):
    if ratio >= 1:
        return
    m = o.modifiers.new("dec", "DECIMATE")
    m.ratio = ratio
    m.use_collapse_triangulate = True
    bpy.context.view_layer.objects.active = o
    try:
        bpy.ops.object.modifier_move_to_index(modifier="dec", index=0)
    except Exception:
        pass
    bpy.ops.object.modifier_apply(modifier="dec")


# ---------------- village kit
bpy.ops.wm.read_factory_settings(use_empty=True)
kit = []
for name, ratio in PIECES.items():
    objs = importer(os.path.join(V, name + ".gltf"))
    meshes = [o for o in objs if o.type == "MESH"]
    for o in meshes:
        mw = o.matrix_world.copy(); o.parent = None; o.matrix_world = mw
    for o in objs:
        if o.type != "MESH":
            bpy.data.objects.remove(o)
    bpy.ops.object.select_all(action="DESELECT")
    for o in meshes:
        o.select_set(True)
    bpy.context.view_layer.objects.active = meshes[0]
    if len(meshes) > 1:
        bpy.ops.object.join()
    o = bpy.context.view_layer.objects.active
    o.data = o.data.copy()
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    before = tris(o)
    decimate(o, ratio)
    o.name = name; o.data.name = name
    LOG[name] = [before, tris(o)]
    kit.append(o)

bpy.ops.object.select_all(action="DESELECT")
for o in kit:
    o.select_set(True)
common = dict(export_format="GLB", use_selection=True, export_apply=True, export_animations=False, export_texcoords=True,
              export_normals=True, export_tangents=False, export_materials="EXPORT", export_yup=True)


def export(path, **extra):
    kw = dict(common); kw.update(extra)
    for k in ("export_image_format",):
        kw[k] = "NONE"
    try:
        bpy.ops.export_scene.gltf(filepath=path, **kw)
    except TypeError as ex:
        LOG.setdefault("export_err", []).append(str(ex))
        kw.pop("export_image_format", None)
        bpy.ops.export_scene.gltf(filepath=path, **kw)


export(os.path.join(OUT, "kit_village.glb"), export_skins=False)

# ---------------- monsters
for name, ratios in (("Imp", {"Body": 0.28, "Chains": 0.3, "Mace": 0.45, "SpikedCollar": 0.4}), ("Puglin", {"Body": 0.4, "Stick": 0.5, "Tusks": 0.6})):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    objs = importer(os.path.join(B, name + ".glb"))
    for o in list(objs):
        if o.name.startswith("Icosphere"):
            objs.remove(o); bpy.data.objects.remove(o)
    info = {}
    for o in objs:
        if o.type != "MESH":
            continue
        r = next((v for k, v in ratios.items() if k in o.name), 0.6)
        b = tris(o); decimate(o, r); info[o.name] = [b, tris(o)]
    bpy.ops.object.select_all(action="DESELECT")
    for o in objs:
        o.select_set(True)
    export(os.path.join(OUT, name.lower() + ".glb"), export_skins=True)
    LOG[name] = info

print("RESULT" + json.dumps(LOG))
