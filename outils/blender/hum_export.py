# SDF Kingdom : Quaternius base characters -> PS2-weight rigs + bake maps (position / normal / AO in UV space) + trimmed animations
import bpy, json, os, sys
import numpy as np
Q="C:/Users/patri/SDF_Assets/quaternius/"
UBC=Q+"Universal Base Characters[Standard]/"
HAIR=UBC+"Hairstyles/Rigged to Head Bone/glTF (Godot -Unreal)/"
OUT="C:/Users/patri/AppData/Local/Temp/claude/s/753975315239/scratchpad/hum/out/"
os.makedirs(OUT,exist_ok=True)
RES=512
HEAD={'M':(0,0.017,1.6),'F':(0,0.011,1.55)}
HAIRS={'M':['Hair_Buzzed','Hair_SimpleParted','Hair_Beard'],'F':['Hair_Buns','Hair_Long','Hair_BuzzedFemale']}
EXTRA={'M':['Hair_Long'],'F':[]}   # borrowed from the other body, moved by the head offset
info={}

def sel(o):
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active=o

def decimate(o,ratio):
    sel(o); m=o.modifiers.new('dec','DECIMATE'); m.ratio=ratio; m.use_collapse_triangulate=True
    while o.modifiers[0].name!='dec': bpy.ops.object.modifier_move_up(modifier='dec')
    bpy.ops.object.modifier_apply(modifier='dec')

def tris(o): return sum(len(p.vertices)-2 for p in o.data.polygons)

def make_static(o):
    # rigid on the head : drop the armature, keep the rest-pose shape in model space
    sel(o)
    for m in list(o.modifiers):
        if m.type=='ARMATURE': o.modifiers.remove(m)
    mw=o.matrix_world.copy(); o.parent=None; o.matrix_world=mw
    bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
    for vg in list(o.vertex_groups): o.vertex_groups.remove(vg)

def bake_maps(body,tag):
    sc=bpy.context.scene; sc.render.engine='CYCLES'; sc.cycles.device='CPU'; sc.cycles.samples=48
    sc.render.bake.margin=6; sc.render.bake.use_clear=True
    mat=bpy.data.materials.new('bakeM'); mat.use_nodes=True; nt=mat.node_tree; N=nt.nodes; L=nt.links
    for n in list(N): N.remove(n)
    out=N.new('ShaderNodeOutputMaterial'); em=N.new('ShaderNodeEmission'); geo=N.new('ShaderNodeNewGeometry')
    sep=N.new('ShaderNodeSeparateXYZ'); comb=N.new('ShaderNodeCombineColor')
    def mad(src,a,b):  # src*a+b
        m=N.new('ShaderNodeMath'); m.operation='MULTIPLY_ADD'; L.new(src,m.inputs[0]); m.inputs[1].default_value=a; m.inputs[2].default_value=b; return m.outputs[0]
    L.new(sep.outputs[0] if False else em.outputs[0],out.inputs[0])
    img=bpy.data.images.new('bake',RES,RES,float_buffer=True,alpha=False)
    tex=N.new('ShaderNodeTexImage'); tex.image=img; tex.image.colorspace_settings.name='Non-Color'; N.active=tex
    body.data.materials.clear(); body.data.materials.append(mat)
    res={}
    def grab():
        a=np.empty(RES*RES*4,dtype=np.float32); img.pixels.foreach_get(a); a=a.reshape(RES,RES,4)[::-1,:,:3]
        return np.clip(np.round(a*255),0,255).astype(np.uint8)
    sel(body)
    # 1. position (three.js axes : x side, y up, z forward ; x [-1,1], y [0,2], z [-.5,.5])
    for l in list(comb.inputs[0].links): L.remove(l)
    L.new(geo.outputs['Position'],sep.inputs[0])
    L.new(mad(sep.outputs[0],.5,.5),comb.inputs[0]); L.new(mad(sep.outputs[2],.5,0),comb.inputs[1]); L.new(mad(sep.outputs[1],-1,.5),comb.inputs[2])
    L.new(comb.outputs[0],em.inputs[0])
    bpy.ops.object.bake(type='EMIT'); res['pos']=grab()
    # 2. object normal, same axes, *.5+.5
    sep2=N.new('ShaderNodeSeparateXYZ'); comb2=N.new('ShaderNodeCombineColor'); L.new(geo.outputs['Normal'],sep2.inputs[0])
    L.new(mad(sep2.outputs[0],.5,.5),comb2.inputs[0]); L.new(mad(sep2.outputs[2],.5,.5),comb2.inputs[1]); L.new(mad(sep2.outputs[1],-.5,.5),comb2.inputs[2])
    L.new(comb2.outputs[0],em.inputs[0])
    bpy.ops.object.bake(type='EMIT'); res['nrm']=grab()
    # 3. ambient occlusion (the painted shading of a PS2 skin)
    sc.cycles.samples=96
    bpy.ops.object.bake(type='AO'); res['ao']=grab()
    stack=np.concatenate([res['pos'],res['nrm'],res['ao']],axis=0)
    stack.tofile(OUT+f"maps_{tag}.raw")
    # coverage mask (texels the body actually uses)
    return int((res['ao'][:,:,0]>0).sum())

for sex,tag,fn in (('Male','m','Superhero_Male_FullBody'),('Female','f','Superhero_Female_FullBody')):
    S='M' if tag=='m' else 'F'
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=UBC+f"Base Characters/Godot - UE/{fn}.gltf")
    arm=[o for o in bpy.data.objects if o.type=='ARMATURE'][0]; arm.name='Armature'; arm.data.pose_position='REST'
    body=[o for o in bpy.data.objects if o.type=='MESH' and o.name.lower().startswith('superhero')][0]; body.name='body'
    eyes=bpy.data.objects['Eyes']
    for o in list(bpy.data.objects):
        if o.type=='MESH' and (o.name.startswith('Icosphere') or o.name.startswith('Eyebrows')): bpy.data.objects.remove(o,do_unlink=True)
    t0=tris(body); decimate(body,.30); d={'body':[t0,tris(body)]}
    # eye centres (painted sockets are placed around them)
    ev=[eyes.matrix_world@v.co for v in eyes.data.vertices]
    for side,sg in (('l',1),('r',-1)):
        vs=[v for v in ev if v.x*sg>0]; c=[sum(v[i] for v in vs)/len(vs) for i in range(3)]
        d['eye_'+side]=[round(c[0],4),round(c[2],4),round(-c[1],4)]
    decimate(eyes,.45); make_static(eyes); eyes.name='eyes'
    hb=[v.co for v in body.data.vertices if any(g.group==body.vertex_groups['Head'].index and g.weight>.5 for g in v.groups)]
    d['head_min']=[round(min(v[0] for v in hb),3),round(min(v[2] for v in hb),3),round(min(-v[1] for v in hb),3)]
    d['head_max']=[round(max(v[0] for v in hb),3),round(max(v[2] for v in hb),3),round(max(-v[1] for v in hb),3)]
    # hairstyles : static meshes in model space
    hairs=[]
    for h in HAIRS[S]+EXTRA[S]:
        before=set(bpy.data.objects)
        bpy.ops.import_scene.gltf(filepath=HAIR+h+'.gltf')
        new=[o for o in bpy.data.objects if o not in before]
        hm=[o for o in new if o.type=='MESH' and o.name.startswith(h)][0]
        make_static(hm)
        if h in EXTRA[S]:
            o2='F' if S=='M' else 'M'; dz=HEAD[S][2]-HEAD[o2][2]; dy=HEAD[S][1]-HEAD[o2][1]
            hm.location=(0,dy,dz); sel(hm); bpy.ops.object.transform_apply(location=True)
        t=tris(hm)
        if t>900: decimate(hm,max(.3,900/t))
        hm.name='hair_'+h.replace('Hair_','').replace('Female','').lower(); hairs.append((hm.name,t,tris(hm),hm.data.materials[0].name if hm.data.materials else ''))
        for o in new:
            if o!=hm: bpy.data.objects.remove(o,do_unlink=True)
    d['hairs']=hairs
    d['bones']={b.name:[round(b.head_local[0],4),round(b.head_local[2],4),round(-b.head_local[1],4)] for b in arm.data.bones if '0' not in b.name or b.name in('spine_01','spine_02','spine_03','neck_01')}
    for o in bpy.data.objects:
        if o.name.startswith('hair_'): o.hide_render=True
    d['coverage']=bake_maps(body,tag)
    for o in bpy.data.objects: o.hide_render=False
    # export : armature + skinned body + static eyes / hairs ; no images, no animation
    for o in bpy.data.objects:
        if o.type=='MESH':
            for m in o.data.materials:
                if m: m.name=m.name.split('.')[0]
    body.data.materials.clear(); mb=bpy.data.materials.get('MI_Body') or bpy.data.materials.new('MI_Body'); body.data.materials.append(mb)
    bpy.ops.object.select_all(action='SELECT')
    bpy.ops.export_scene.gltf(filepath=OUT+f"hum_{tag}.glb",export_format='GLB',use_selection=True,export_image_format='NONE',export_animations=False,export_apply=False,export_yup=True,export_texcoords=True,export_normals=True,export_skins=True,export_morph=False)
    info[tag]=d

# ---- animations : keep the clips the game uses, drop the mannequin mesh
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=Q+"Universal Animation Library[Standard]/Unreal-Godot/UAL1_Standard.glb")
KEEP=['Idle_Loop','Walk_Loop','Jog_Fwd_Loop','Sprint_Loop','Sword_Attack','Sword_Idle','Roll','Hit_Chest','Death01','Idle_Talking_Loop','Idle_Torch_Loop','Interact','Punch_Jab','Sitting_Idle_Loop']
for o in list(bpy.data.objects):
    if o.type=='MESH': bpy.data.objects.remove(o,do_unlink=True)
arm=[o for o in bpy.data.objects if o.type=='ARMATURE'][0]
for a in list(bpy.data.actions):
    if a.name not in KEEP: bpy.data.actions.remove(a)
    else: a.use_fake_user=True
info['actions']=[a.name for a in bpy.data.actions]
sel(arm)
bpy.ops.export_scene.gltf(filepath=OUT+"hum_anim.glb",export_format='GLB',use_selection=True,export_animations=True,export_animation_mode='ACTIONS',export_frame_step=2,export_optimize_animation_size=True,export_skins=True,export_yup=True)
open(OUT+"info.json","w").write(json.dumps(info,indent=1))
print("HUM_DONE")
