import bpy, json, sys
Q="C:/Users/patri/SDF_Assets/quaternius/"
out={}
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=Q+"Universal Base Characters[Standard]/Base Characters/Godot - UE/Superhero_Male_FullBody.gltf")
objs=[]
for o in bpy.data.objects:
    d={"n":o.name,"t":o.type,"p":o.parent.name if o.parent else None}
    if o.type=='MESH':
        d["tris"]=sum(len(p.vertices)-2 for p in o.data.polygons); d["mats"]=[m.name for m in o.data.materials]; d["uv"]=[u.name for u in o.data.uv_layers]
        d["dim"]=[round(x,3) for x in o.dimensions]
    if o.type=='ARMATURE':
        d["bones"]=[(b.name,b.parent.name if b.parent else None,[round(x,3) for x in b.head_local]) for b in o.data.bones]
    objs.append(d)
out["male"]=objs
for m in bpy.data.materials:
    if m.node_tree:
        out.setdefault("mat",{})[m.name]=[ (n.type, n.image.name if getattr(n,'image',None) else '') for n in m.node_tree.nodes if n.type in('TEX_IMAGE','BSDF_PRINCIPLED')]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=Q+"Universal Animation Library[Standard]/Unreal-Godot/UAL1_Standard.glb")
out["anims"]=[(a.name, round(a.frame_range[1]-a.frame_range[0],1)) for a in bpy.data.actions]
arm=[o for o in bpy.data.objects if o.type=='ARMATURE']
out["ual_bones"]=[b.name for b in arm[0].data.bones] if arm else []
out["ual_objs"]=[(o.name,o.type) for o in bpy.data.objects]
open("C:/Users/patri/AppData/Local/Temp/claude/s/753975315239/scratchpad/hum/inspect.json","w").write(json.dumps(out))
