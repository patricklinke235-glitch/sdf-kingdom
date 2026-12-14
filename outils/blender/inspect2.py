import bpy, json
Q="C:/Users/patri/SDF_Assets/quaternius/Universal Base Characters[Standard]/"
out={}
def bounds(o):
    import mathutils
    vs=[o.matrix_world@v.co for v in o.data.vertices]
    mn=[min(v[i] for v in vs) for i in range(3)]; mx=[max(v[i] for v in vs) for i in range(3)]
    return [round(x,3) for x in mn]+[round(x,3) for x in mx]
for sex in ("Male","Female"):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=Q+f"Base Characters/Godot - UE/Superhero_{sex}_FullBody.gltf")
    arm=[o for o in bpy.data.objects if o.type=='ARMATURE'][0]
    d={"head":[round(x,3) for x in arm.data.bones['Head'].head_local]}
    for o in bpy.data.objects:
        if o.type=='MESH': d[o.name]=bounds(o)+[sum(len(p.vertices)-2 for p in o.data.polygons)]
    # head-only verts of body
    body=[o for o in bpy.data.objects if o.type=='MESH' and o.name.startswith('Super')][0]
    gi=body.vertex_groups['Head'].index
    hv=[v.co for v in body.data.vertices if any(g.group==gi and g.weight>0.5 for g in v.groups)]
    d["headverts"]=[round(min(v[i] for v in hv),3) for i in range(3)]+[round(max(v[i] for v in hv),3) for i in range(3)]
    d["mods"]=[(m.type, getattr(m,'object',None) and m.object.name) for m in body.modifiers]
    d["matw"]=[list(r) for r in body.matrix_world]
    out[sex]=d
import glob, os
for f in sorted(glob.glob(Q+"Hairstyles/Rigged to Head Bone/glTF (Godot -Unreal)/*.gltf")):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=f)
    d={}
    for o in bpy.data.objects:
        if o.type=='ARMATURE': d["arm_bones"]=[(b.name,[round(x,3) for x in b.head_local]) for b in o.data.bones][:3]
        if o.type=='MESH': d[o.name]=bounds(o)+[sum(len(p.vertices)-2 for p in o.data.polygons), [m.name for m in o.data.materials]]
    out[os.path.basename(f)]=d
open("inspect2.json","w").write(json.dumps(out))
