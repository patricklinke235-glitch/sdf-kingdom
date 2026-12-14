import bpy, json, os, mathutils
D=r"C:/Users/patri/SDF_Assets/quaternius/Medieval Village MegaKit[Standard]/glTF"
names=["Wall_Plaster_Straight","Wall_Plaster_Window_Wide_Round","Wall_UnevenBrick_Straight","Wall_UnevenBrick_Door_Round","Wall_Plaster_WoodGrid","Corner_Exterior_Wood","Corner_Exterior_Brick","Floor_WoodDark","Floor_Brick","Roof_RoundTiles_4x6","Roof_RoundTiles_6x8","Roof_Front_Brick4","Roof_Front_Brick6","Overhang_Plaster_Long","Prop_Chimney","Prop_Wagon","Window_Wide_Round1","Door_1_Round","Roof_Tower_RoundTiles","Stairs_Exterior_Straight","Prop_Crate","HoleCover_Straight","Wall_Plaster_Door_Round","Floor_UnevenBrick"]
bpy.ops.wm.read_factory_settings(use_empty=True)
out={}
for n in names:
    before=set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=os.path.join(D,n+".gltf"))
    new=[o for o in bpy.data.objects if o not in before]
    bpy.context.view_layer.update()
    mn=mathutils.Vector((1e9,1e9,1e9)); mx=-mn
    for o in new:
        if o.type!='MESH': continue
        for c in o.bound_box:
            w=o.matrix_world@mathutils.Vector(c); mn=mathutils.Vector(map(min,mn,w)); mx=mathutils.Vector(map(max,mx,w))
    out[n]={"min":[round(v,2) for v in mn],"max":[round(v,2) for v in mx],"objs":len(new),"mats":sorted({s.material.name for o in new if o.type=='MESH' for s in o.material_slots if s.material})}
    for o in new: bpy.data.objects.remove(o)
print("RESULT"+json.dumps(out))
