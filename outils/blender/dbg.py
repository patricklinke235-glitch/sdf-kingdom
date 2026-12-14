import bpy, os, math, json, sys
from mathutils import Vector
exec(open("street.py").read().split("# ---------------- houses")[0].replace("bpy.ops.wm.read_factory_settings(use_empty=True)","bpy.ops.wm.read_factory_settings(use_empty=True)"))
src=open("street.py").read()
# monsters only
exec(src.split("# ---------------- monsters")[1].split("bpy.context.view_layer.layer_collection")[0])
bpy.context.view_layer.layer_collection.children["lib"].exclude = True
info=[]
for o in bpy.data.objects:
    if o.users_collection and o.users_collection[0].name!="lib":
        info.append([o.name,o.type,[round(v,2) for v in o.dimensions], o.parent.name if o.parent else None])
# world part
exec(src.split("# ---------------- world : violet night, stars, nebula, volumetric fog")[1].split("# ---------------- camera")[0])
N=bpy.data.worlds["Night"].node_tree
for l in list(N.links):
    if l.to_socket.name=="Volume": N.links.remove(l)
bpy.ops.object.light_add(type='SUN', rotation=(math.radians(50),0,math.radians(30))); bpy.context.active_object.data.energy=3
cam_d=bpy.data.cameras.new("C"); cam_d.lens=30; cam=bpy.data.objects.new("C",cam_d); sc.collection.objects.link(cam); sc.camera=cam
cam.location=(0.5,4.5,1.6); d=Vector((0.2,9,1.4))-cam.location; cam.rotation_euler=d.to_track_quat('-Z','Y').to_euler()
sc.render.engine='BLENDER_EEVEE'; sc.render.resolution_x=640; sc.render.resolution_y=360; sc.eevee.taa_render_samples=8
sc.render.filepath=r"C:/Users/patri/AppData/Local/Temp/claude/s/753975315239/scratchpad/blend/dbg_mon.png"; bpy.ops.render.render(write_still=True)
cam.location=(0,0,1.6); cam.rotation_euler=(math.radians(80),0,0)
sc.render.filepath=r"C:/Users/patri/AppData/Local/Temp/claude/s/753975315239/scratchpad/blend/dbg_sky.png"; bpy.ops.render.render(write_still=True)
print("RESULT"+json.dumps(info[:30]))
