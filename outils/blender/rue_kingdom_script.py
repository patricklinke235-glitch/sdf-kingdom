import bpy, os, math, random, json, sys
from mathutils import Vector, Matrix
random.seed(11)
V = r"C:/Users/patri/SDF_Assets/quaternius/Medieval Village MegaKit[Standard]/glTF"
B = r"C:/Users/patri/SDF_Assets/quaternius/Bestiary - Dungeon Monsters Kit[Standard]/Exports/GLB (Godot-Unreal)"
OUT = sys.argv[sys.argv.index("--") + 1] if "--" in sys.argv else r"C:/tmp/street.png"
SAVE = sys.argv[sys.argv.index("--") + 2] if "--" in sys.argv and len(sys.argv) > sys.argv.index("--") + 2 else None
FLIP = 0.0  # set to pi if walls face the wrong way
LOG = []

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
lib = bpy.data.collections.new("lib"); sc.collection.children.link(lib)
LIB = {}

def load(name, path=None):
    if name in LIB: return LIB[name]
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=path or os.path.join(V, name + ".gltf"))
    new = [o for o in bpy.data.objects if o not in before]
    for o in new:
        for c in list(o.users_collection): c.objects.unlink(o)
        lib.objects.link(o)
    LIB[name] = [o for o in new if o.parent is None]
    return LIB[name]

def inst(name, x, y, z=0.0, rot=0.0, s=1.0, path=None):
    made = []
    def cp(o, parent, M):
        n = o.copy(); sc.collection.objects.link(n)
        if parent is None:
            n.parent = None; n.matrix_world = M @ o.matrix_world
        else:
            n.parent = parent
        made.append(n)
        for ch in o.children: cp(ch, n, M)
    M = Matrix.Translation((x, y, z)) @ Matrix.Rotation(rot, 4, 'Z') @ Matrix.Scale(s, 4)
    MAP = {}
    src = []
    def walk(o):
        src.append(o); [walk(c) for c in o.children]
    for r in load(name, path): walk(r)
    for r in load(name, path): cp(r, None, M)
    for a, b in zip(src, made): MAP[a] = b
    for b in made:
        for md in getattr(b, 'modifiers', []):
            if md.type == 'ARMATURE' and md.object in MAP: md.object = MAP[md.object]
    return made

# ---------------- houses
GROUND_W = ["Wall_UnevenBrick_Window_Wide_Round", "Wall_UnevenBrick_Window_Thin_Round", "Wall_UnevenBrick_Straight", "Wall_UnevenBrick_Window_Wide_Flat"]
UPPER_W = ["Wall_Plaster_Window_Wide_Round", "Wall_Plaster_Window_Thin_Round", "Wall_Plaster_WoodGrid", "Wall_Plaster_Window_Wide_Flat", "Wall_Plaster_Straight"]
GLASS = {"Wide_Round": "Window_Wide_Round1", "Thin_Round": "Window_Thin_Round1", "Wide_Flat": "Window_Wide_Flat1", "Thin_Flat": "Window_Thin_Flat1"}

def glass_for(w):
    for k, g in GLASS.items():
        if "Window_" + k in w: return g
    return None

LANTERNS = []
def house(cx, cy, rot, floors=2, big=False, door=True):
    W, L = (6, 8) if big else (4, 6)
    M = Matrix.Translation((cx, cy, 0)) @ Matrix.Rotation(rot, 4, 'Z')
    def put(name, lx, ly, lz, lr):
        p = M @ Vector((lx, ly, lz)); return inst(name, p.x, p.y, p.z, rot + lr)
    for f in range(floors):
        z = f * 3; ground = f == 0
        sides = []
        for i in range(W // 2): sides.append((-W / 2 + 1 + 2 * i, -L / 2, 0.0, True, i))
        for i in range(W // 2): sides.append((-W / 2 + 1 + 2 * i, L / 2, math.pi, False, i))
        for j in range(L // 2): sides.append((-W / 2, -L / 2 + 1 + 2 * j, -math.pi / 2, False, j))
        for j in range(L // 2): sides.append((W / 2, -L / 2 + 1 + 2 * j, math.pi / 2, False, j))
        for (lx, ly, lr, front, i) in sides:
            if ground and front and door and i == (W // 2) // 2:
                w = "Wall_UnevenBrick_Door_Round"; put(w, lx, ly, z, lr + FLIP)
                d = M @ Vector((lx, ly - 0.0, z)); put("Door_1_Round", lx - 0.53, ly, z, lr + FLIP)
                LANTERNS.append(M @ Vector((lx + 0.95, ly - 0.55, z + 2.55)))
                continue
            w = random.choice(GROUND_W if ground else UPPER_W)
            put(w, lx, ly, z, lr + FLIP)
            g = glass_for(w)
            if g: put(g, lx, ly, z, lr + FLIP)
        cor = "Corner_Exterior_Brick" if ground else "Corner_Exterior_Wood"
        for (sx, sy, cr) in ((-1, -1, 0), (1, -1, math.pi / 2), (1, 1, math.pi), (-1, 1, -math.pi / 2)):
            put(cor, sx * W / 2, sy * L / 2, z, cr)
    top = floors * 3
    put("Roof_RoundTiles_6x8" if big else "Roof_RoundTiles_4x6", 0, 0, top, 0)
    g = "Roof_Front_Brick6" if big else "Roof_Front_Brick4"
    put(g, 0, -L / 2, top, FLIP); put(g, 0, L / 2, top, math.pi + FLIP)
    put("Prop_Chimney", W / 2 - 1.0, L / 4, top - 0.4, 0)

# street along +Y, 8 m wide; fronts face the street
y = -6.0
for k in range(6):
    big = (k % 3 == 1); W = 6 if big else 4; L = 8 if big else 6
    house(-4.2 - L / 2, y + W / 2, math.pi / 2, floors=random.choice([2, 2, 3]), big=big)
    y += W + random.uniform(0.6, 1.6)
y = -4.5
for k in range(6):
    big = (k % 3 == 2); W = 6 if big else 4; L = 8 if big else 6
    house(4.2 + L / 2, y + W / 2, -math.pi / 2, floors=random.choice([2, 3, 2]), big=big)
    y += W + random.uniform(0.6, 1.6)

# the lord's tower at the end of the street (stacked brick walls + tower roof)
def tower(cx, cy, floors):
    for f in range(floors):
        z = f * 3
        for (lx, ly, lr) in ((-1, -2, 0), (1, -2, 0), (-1, 2, math.pi), (1, 2, math.pi), (-2, -1, -math.pi / 2), (-2, 1, -math.pi / 2), (2, -1, math.pi / 2), (2, 1, math.pi / 2)):
            w = "Wall_UnevenBrick_Window_Thin_Round" if (f % 2 == 1 and lx == -1) else "Wall_UnevenBrick_Straight"
            inst(w, cx + lx, cy + ly, z, lr + FLIP)
            if "Window" in w: inst("Window_Thin_Round1", cx + lx, cy + ly, z, lr + FLIP)
        for (sx, sy, cr) in ((-1, -1, 0), (1, -1, math.pi / 2), (1, 1, math.pi), (-1, 1, -math.pi / 2)):
            inst("Corner_Exterior_Brick", cx + sx * 2, cy + sy * 2, z, cr)
    inst("Roof_Tower_RoundTiles", cx, cy, floors * 3, 0)
tower(0, 52, 7); tower(-11, 60, 9); tower(10, 64, 6)

# cobbles
for ix in range(-2, 2):
    for iy in range(-6, 26):
        inst("Floor_UnevenBrick", ix * 2 + 1, iy * 2, 0.0, random.choice([0, math.pi / 2]))
# props
inst("Prop_Wagon", -3.0, 9.0, 0, 0.4); inst("Prop_Crate", 3.2, 3.0, 0, 0.3); inst("Prop_Crate", 3.4, 4.2, 0, 1.1)

# ground plane (dark grass/dirt) far beyond the street
bpy.ops.mesh.primitive_plane_add(size=400, location=(0, 40, -0.02))
gp = bpy.context.active_object; gm = bpy.data.materials.new("Ground"); gm.use_nodes = True
gm.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (0.03, 0.035, 0.03, 1)
gm.node_tree.nodes["Principled BSDF"].inputs["Roughness"].default_value = 0.95
gp.data.materials.append(gm)

# ---------------- monsters
TX = r"C:/Users/patri/SDF_Assets/quaternius/Bestiary - Dungeon Monsters Kit[Standard]/Textures"
def texme(objs, nm):
    def img(f, non_color=False):
        im = bpy.data.images.load(os.path.join(TX, f), check_existing=True)
        if non_color: im.colorspace_settings.name = 'Non-Color'
        return im
    for o in objs:
        if o.type != 'MESH': continue
        for sl in o.material_slots:
            m = sl.material
            if not m: continue
            m.use_nodes = True; nt = m.node_tree; bs = nt.nodes.get('Principled BSDF') or nt.nodes.new('ShaderNodeBsdfPrincipled')
            t = nt.nodes.new('ShaderNodeTexImage'); t.image = img(f'T_{nm}_BaseColor_1.png'); nt.links.new(t.outputs['Color'], bs.inputs['Base Color'])
            te = nt.nodes.new('ShaderNodeTexImage'); te.image = img(f'T_{nm}_Emissive.png'); nt.links.new(te.outputs['Color'], bs.inputs['Emission Color']); bs.inputs['Emission Strength'].default_value = 8.0
            tn = nt.nodes.new('ShaderNodeTexImage'); tn.image = img(f'T_{nm}_Normal.png', True); nm_ = nt.nodes.new('ShaderNodeNormalMap'); nt.links.new(tn.outputs['Color'], nm_.inputs['Color']); nt.links.new(nm_.outputs['Normal'], bs.inputs['Normal'])
            bs.inputs['Roughness'].default_value = 0.7
POSE = {'Imp.glb': 'Attack', 'Puglin.glb': 'Idle'}
def monster(fname, x, y, h, rot):
    path = os.path.join(B, fname)
    objs = inst(fname, 0, 0, 0, 0, 1.0, path)
    for o in [o for o in objs if o.name.startswith('Icosphere')]: objs.remove(o); bpy.data.objects.remove(o)
    acts = [a.name for a in bpy.data.actions]
    arm = next((o for o in objs if o.type == 'ARMATURE'), None)
    want = next((a for a in acts if POSE.get(fname, 'Idle').lower() in a.lower()), None) or next((a for a in acts if 'idle' in a.lower()), None)
    if arm and want:
        arm.animation_data_create(); act = bpy.data.actions[want]; arm.animation_data.action = act
        try:
            if hasattr(arm.animation_data, 'action_slot') and act.slots: arm.animation_data.action_slot = act.slots[0]
        except Exception as ex: LOG.append(str(ex))
    if arm and not want:
        bpy.context.view_layer.update()
        up = (arm.matrix_world.inverted().to_3x3() @ Vector((0, 0, 1))).normalized()
        hor = lambda b: abs((b.tail - b.head).normalized().dot(up)) < 0.45 and (b.tail - b.head).length > 0.02
        firsts = [pb for pb in arm.pose.bones if hor(pb.bone) and not (pb.parent and hor(pb.parent.bone)) and abs((pb.bone.tail_local - pb.bone.head_local).normalized().dot(up)) < 0.45 and abs(pb.bone.head_local.dot(up)) > 0.0]
        sideish = [pb for pb in arm.pose.bones if 'upperarm' in pb.name.lower() or ('upper' in pb.name.lower() and 'arm' in pb.name.lower())]
        done = []
        for pb in sideish:
            d = (pb.bone.tail_local - pb.bone.head_local).normalized(); k = d.cross(up)
            if k.length < 0.3: continue
            R = Matrix.Rotation(math.radians(-72), 4, k.normalized()); hp = pb.bone.head_local
            pb.matrix = Matrix.Translation(hp) @ R @ Matrix.Translation(-hp) @ pb.matrix; done.append(pb.name); bpy.context.view_layer.update()
        LOG.append({'posed': done})
    LOG.append({'actions': acts[:40], 'used': want})
    bpy.context.view_layer.update()
    zs = [ (o.matrix_world @ Vector(c)).z for o in objs if o.type == 'MESH' for c in o.bound_box ]
    hh = max(zs) - min(zs) if zs else 1.0
    roots = [o for o in objs if o.parent is None]
    for r in roots:
        r.matrix_world = Matrix.Translation((x, y, 0)) @ Matrix.Rotation(rot, 4, 'Z') @ Matrix.Scale(h / hh, 4) @ r.matrix_world
    LOG.append({"monster": fname, "rawH": round(hh, 2), "mats": sorted({sl.material.name for o in objs if o.type=='MESH' for sl in o.material_slots if sl.material})})
    texme(objs, fname.split('.')[0])
    return objs
monster("Imp.glb", -1.3, 3.2, 1.45, 0.45)
monster("Puglin.glb", 1.7, 5.6, 2.3, -0.35)

bpy.context.view_layer.layer_collection.children["lib"].exclude = True

# ---------------- materials : night windows glow warm
for m in bpy.data.materials:
    if m.name.startswith("MI_WindowGlass") and m.use_nodes:
        bs = m.node_tree.nodes.get("Principled BSDF")
        if bs:
            bs.inputs["Emission Color"].default_value = (1.0, 0.42, 0.1, 1)
            bs.inputs["Emission Strength"].default_value = 2.2

# ---------------- lights
for p in LANTERNS:
    bpy.ops.object.light_add(type='POINT', location=p)
    l = bpy.context.active_object; l.data.energy = random.uniform(80, 130); l.data.color = (1.0, 0.5, 0.18); l.data.shadow_soft_size = 0.15; l.data.use_shadow = p.y < 14
    bpy.ops.mesh.primitive_uv_sphere_add(radius=0.07, location=p)
    s = bpy.context.active_object; em = bpy.data.materials.get("LanternGlow") or bpy.data.materials.new("LanternGlow"); em.use_nodes = True
    em.node_tree.nodes["Principled BSDF"].inputs["Emission Color"].default_value = (1, 0.6, 0.25, 1)
    em.node_tree.nodes["Principled BSDF"].inputs["Emission Strength"].default_value = 25
    s.data.materials.append(em)
# a cold blue magic light between the monsters
bpy.ops.object.light_add(type='POINT', location=(0.2, 4.2, 1.0)); bl = bpy.context.active_object
bl.data.energy = 260; bl.data.color = (0.3, 0.6, 1.0); bl.data.shadow_soft_size = 0.4
# moon
bpy.ops.object.light_add(type='SUN', rotation=(math.radians(58), 0, math.radians(200)))
moon = bpy.context.active_object; moon.rotation_euler = (math.radians(62), 0, math.radians(-125)); moon.data.energy = 1.5; moon.data.color = (0.62, 0.58, 1.0); moon.data.angle = math.radians(1.5)

bpy.ops.mesh.primitive_uv_sphere_add(radius=9, location=(-70, 230, 95)); md = bpy.context.active_object
mm = bpy.data.materials.new('MoonDisc'); mm.use_nodes = True; mm.node_tree.nodes['Principled BSDF'].inputs['Emission Color'].default_value = (0.85, 0.82, 1.0, 1); mm.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value = 12; md.data.materials.append(mm)
# ---------------- world : violet night, stars, nebula, volumetric fog
w = bpy.data.worlds.new("Night"); sc.world = w; w.use_nodes = True
nt = w.node_tree; N = nt.nodes; Lk = nt.links; N.clear()
out = N.new("ShaderNodeOutputWorld"); bg = N.new("ShaderNodeBackground")
tc = N.new("ShaderNodeTexCoord"); sep = N.new("ShaderNodeSeparateXYZ"); Lk.new(tc.outputs["Generated"], sep.inputs[0])
ramp = N.new("ShaderNodeValToRGB"); Lk.new(sep.outputs["Z"], ramp.inputs[0])
e = ramp.color_ramp.elements
e[0].position = 0.0; e[0].color = (0.62, 0.28, 0.72, 1)
e[1].position = 0.6; e[1].color = (0.03, 0.015, 0.08, 1)
mid = e.new(0.12); mid.color = (0.30, 0.12, 0.50, 1)
noise = N.new("ShaderNodeTexNoise"); noise.inputs["Scale"].default_value = 2.2; noise.inputs["Detail"].default_value = 8
Lk.new(tc.outputs["Generated"], noise.inputs["Vector"])
neb = N.new("ShaderNodeValToRGB"); Lk.new(noise.outputs["Fac"], neb.inputs[0])
neb.color_ramp.elements[0].position = 0.5; neb.color_ramp.elements[0].color = (0, 0, 0, 1)
neb.color_ramp.elements[1].position = 0.8; neb.color_ramp.elements[1].color = (0.35, 0.16, 0.6, 1)
vor = N.new("ShaderNodeTexVoronoi"); vor.inputs["Scale"].default_value = 260
Lk.new(tc.outputs["Generated"], vor.inputs["Vector"])
st = N.new("ShaderNodeMapRange"); Lk.new(vor.outputs["Distance"], st.inputs["Value"])
st.inputs["From Min"].default_value = 0.06; st.inputs["From Max"].default_value = 0.0; st.inputs["To Min"].default_value = 0; st.inputs["To Max"].default_value = 6
add1 = N.new("ShaderNodeMix"); add1.data_type = 'RGBA'; add1.blend_type = 'ADD'; add1.inputs["Factor"].default_value = 1
Lk.new(ramp.outputs["Color"], add1.inputs[6]); Lk.new(neb.outputs["Color"], add1.inputs[7])
add2 = N.new("ShaderNodeMix"); add2.data_type = 'RGBA'; add2.blend_type = 'ADD'; add2.inputs["Factor"].default_value = 1
Lk.new(add1.outputs[2], add2.inputs[6]); Lk.new(st.outputs["Result"], add2.inputs[7])
Lk.new(add2.outputs[2], bg.inputs["Color"]); bg.inputs["Strength"].default_value = 1.0
Lk.new(bg.outputs["Background"], out.inputs["Surface"])
vol = N.new("ShaderNodeVolumePrincipled"); vol.inputs["Density"].default_value = 0.0055
vol.inputs["Color"].default_value = (0.55, 0.45, 0.85, 1); vol.inputs["Anisotropy"].default_value = 0.35
N.remove(vol)
for el in ramp.color_ramp.elements: el.color = (0.045, 0.02, 0.1, 1)
bpy.ops.mesh.primitive_cube_add(size=1, location=(0, 45, 16)); fc = bpy.context.active_object; fc.scale = (150, 180, 34); fc.name = 'FogVolume'
fm = bpy.data.materials.new('Fog'); fm.use_nodes = True; fn = fm.node_tree.nodes; fn.clear(); fo = fn.new('ShaderNodeOutputMaterial'); pv = fn.new('ShaderNodeVolumePrincipled')
pv.inputs['Density'].default_value = 0.010; pv.inputs['Color'].default_value = (0.46, 0.38, 0.8, 1); pv.inputs['Anisotropy'].default_value = 0.4
fm.node_tree.links.new(pv.outputs['Volume'], fo.inputs['Volume']); fc.data.materials.append(fm)

# ---------------- camera
cam_d = bpy.data.cameras.new("Cam"); cam_d.lens = 26; cam = bpy.data.objects.new("Cam", cam_d); sc.collection.objects.link(cam); sc.camera = cam
cam.location = (0.6, -11.5, 2.0)
d = Vector((0, 40, 9.5)) - cam.location; cam.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()

# ---------------- render
eng = None
for e_ in ("BLENDER_EEVEE_NEXT", "BLENDER_EEVEE"):
    try: sc.render.engine = e_; eng = e_; break
    except Exception: pass
sc.render.resolution_x = 1280; sc.render.resolution_y = 720; sc.render.resolution_percentage = 100
ee = sc.eevee
for k, v in (("taa_render_samples", 40), ("volumetric_end", 110.0), ("shadow_pool_size", '1024'), ("volumetric_tile_size", '4'), ("use_raytracing", True), ("volumetric_samples", 64), ("use_shadows", True)):
    try: setattr(ee, k, v)
    except Exception as ex: LOG.append(f"eevee {k}: {ex}")
try:
    sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Medium High Contrast'
except Exception as ex: LOG.append(f"cm: {ex}")
sc.view_settings.exposure = 0.55
# bloom via compositor glare (API differs across versions, try both)
try:
    if hasattr(sc, "compositing_node_group"):
        ng = bpy.data.node_groups.new("Comp", "CompositorNodeTree"); sc.compositing_node_group = ng
        ng.interface.new_socket("Image", in_out='OUTPUT', socket_type='NodeSocketColor')
        rl = ng.nodes.new("CompositorNodeRLayers"); gl = ng.nodes.new("CompositorNodeGlare"); go = ng.nodes.new("NodeGroupOutput")
        try: gl.inputs["Type"].default_value = 'Bloom'
        except Exception:
            try: gl.glare_type = 'BLOOM'
            except Exception as ex: LOG.append(f"glare type: {ex}")
        for nm, val in (("Threshold", 1.0), ("Strength", 0.7), ("Size", 0.7)):
            try: gl.inputs[nm].default_value = val
            except Exception: pass
        ng.links.new(rl.outputs["Image"], gl.inputs["Image"]); ng.links.new(gl.outputs["Image"], go.inputs[0])
    else:
        sc.use_nodes = True; t = sc.node_tree; rl = t.nodes["Render Layers"]; comp = t.nodes["Composite"]
        gl = t.nodes.new("CompositorNodeGlare"); gl.glare_type = 'BLOOM'; gl.threshold = 1.0
        t.links.new(rl.outputs["Image"], gl.inputs["Image"]); t.links.new(gl.outputs["Image"], comp.inputs["Image"])
except Exception as ex: LOG.append(f"comp: {ex}")

sc.render.filepath = OUT; sc.render.image_settings.file_format = 'PNG'
if SAVE: bpy.ops.wm.save_as_mainfile(filepath=SAVE)
sc.frame_set(12)
import time; t0 = time.time()
bpy.ops.render.render(write_still=True)
LOG.append({"engine": eng, "secs": round(time.time() - t0, 1), "objects": len(bpy.data.objects)})
if len(sys.argv) > sys.argv.index('--') + 3:
    OUT2 = sys.argv[sys.argv.index('--') + 3]
    for el in ramp.color_ramp.elements: el.color = (0.55, 0.2, 0.1, 1)
    neb.color_ramp.elements[1].color = (0.6, 0.25, 0.3, 1); st.inputs['To Max'].default_value = 0.0
    pv.inputs['Color'].default_value = (1.0, 0.78, 0.6, 1); pv.inputs['Density'].default_value = 0.004
    moon.rotation_euler = (math.radians(78), 0, math.radians(172)); moon.data.color = (1.0, 0.6, 0.32); moon.data.energy = 3.2
    md.location = (25, 260, 22); mm.node_tree.nodes['Principled BSDF'].inputs['Emission Color'].default_value = (1.0, 0.7, 0.35, 1); mm.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value = 30
    bl.data.energy = 0
    for m in bpy.data.materials:
        if m.name.startswith('MI_WindowGlass') and m.use_nodes and m.node_tree.nodes.get('Principled BSDF'): m.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value = 0.9
    for o in bpy.data.objects:
        if o.type == 'LIGHT' and o.data.type == 'POINT': o.data.energy *= 0.4
    sc.view_settings.exposure = -0.35
    sc.render.filepath = OUT2; t0 = time.time(); bpy.ops.render.render(write_still=True); LOG.append({'dusk_secs': round(time.time() - t0, 1)})
print("RESULT" + json.dumps(LOG))
