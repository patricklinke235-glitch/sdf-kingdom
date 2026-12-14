import bpy, json, glob, os
Q="C:/Users/patri/SDF_Assets/quaternius/Universal Base Characters[Standard]/"
out={}
def bounds(o):
    vs=[o.matrix_world@v.co for v in o.data.vertices]
    return [round(min(v[i] for v in vs),3) for i in range(3)]+[round(max(v[i] for v in vs),3) for i in range(3)]
D=Q+"Hairstyles/Rigged to Head Bone/glTF (Godot -Unreal)/"
for fn in sorted(os.listdir(D)):
    if not fn.endswith('.gltf'): continue
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=D+fn)
    d={}
    for o in bpy.data.objects:
        if o.type=='ARMATURE': d["bones"]=[(b.name,[round(x,3) for x in b.head_local]) for b in o.data.bones if b.name in('Head','neck_01','root')]
        if o.type=='MESH': d[o.name]=bounds(o)+[sum(len(p.vertices)-2 for p in o.data.polygons), [m.name for m in o.data.materials], o.parent.name if o.parent else None, [vg.name for vg in o.vertex_groups][:4]]
    out[fn]=d
open("inspect3.json","w").write(json.dumps(out))
