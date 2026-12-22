"""Concept C key frame: letters say one word, their shadow says another. blender -b -P shadow.py -- out.png font.ttf"""
import bpy, math, sys
out, font = sys.argv[-2], sys.argv[-1]
bpy.ops.wm.read_factory_settings(use_empty=True)
S=bpy.context.scene
def lin(h): 
    c=[int(h[i:i+2],16)/255 for i in (1,3,5)]; return [x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4 for x in c]+[1]
def mat(n,h):
    m=bpy.data.materials.new(n); m.use_nodes=True; nt=m.node_tree
    b=next(x for x in nt.nodes if x.type=="BSDF_PRINCIPLED"); b.inputs["Base Color"].default_value=lin(h); b.inputs["Roughness"].default_value=.95
    no=nt.nodes.new("ShaderNodeTexNoise"); no.inputs["Scale"].default_value=14; no.inputs["Detail"].default_value=9
    bu=nt.nodes.new("ShaderNodeBump"); bu.inputs["Strength"].default_value=.16; bu.inputs["Distance"].default_value=.03
    nt.links.new(no.outputs[0],bu.inputs["Height"]); nt.links.new(bu.outputs[0],b.inputs["Normal"]); return m
f=bpy.data.fonts.load(font); wall=mat("wall","#E4637F")
def text(t,size,depth):
    c=bpy.data.curves.new(t,"FONT"); c.body=t; c.font=f; c.size=size; c.extrude=depth; c.bevel_depth=.012; c.align_x="CENTER"
    c.materials.append(wall); o=bpy.data.objects.new(t,c); S.collection.objects.link(o); return o
# wall is z=0, camera looks down -z; sun low from upper left
bpy.ops.mesh.primitive_plane_add(size=60); bpy.context.object.data.materials.append(wall)
now=text("NOW",3.1,.16); now.location=(-2.1,.95,.16); now.visible_shadow=False; now.visible_diffuse=False
# caster: exists only for shadow rays. projected by sun direction onto the wall
az=math.radians(-38); el=math.radians(24); h=2.2
dx=math.cos(az)*h/math.tan(el)*.32; dy=math.sin(az)*h/math.tan(el)*.32
lat=text("LATER",3.1,.01); lat.location=(1.45-dx,-1.72-dy,h*.32); lat.data.shear=-.22
lat.visible_camera=lat.visible_diffuse=lat.visible_glossy=False
sh=text("NOW",3.1,.10); sh.name="own"; sh.location=(-2.1,.95,.10); sh.visible_camera=False; sh.visible_diffuse=False
from mathutils import Vector
def block(pts,z=3.0):
    k=z/math.tan(el); ox,oy=math.cos(az)*k,math.sin(az)*k
    me=bpy.data.meshes.new("b"); me.from_pydata([(x-ox,y-oy,z) for x,y in pts],[],[tuple(range(len(pts)))]); o=bpy.data.objects.new("b",me); S.collection.objects.link(o)
    o.visible_camera=o.visible_diffuse=o.visible_glossy=False
# daylight arrives through a tall opening, so the wall is part lit, part shade
block([(-9,6),(-6.1,6),(-5.0,-6),(-9,-6)]); block([(5.9,6),(9,6),(9,-6),(7.0,-6)])
d=Vector((math.cos(az)*math.cos(el),math.sin(az)*math.cos(el),-math.sin(el)))
sun=bpy.data.lights.new("s","SUN"); sun.energy=6.2; sun.angle=.022; sun.color=(1,.9,.74)
so=bpy.data.objects.new("s",sun); so.rotation_euler=d.to_track_quat("-Z","Y").to_euler(); S.collection.objects.link(so)
w=bpy.data.worlds.new("w"); S.world=w; w.use_nodes=True; b=w.node_tree.nodes["Background"]; b.inputs[0].default_value=(.16,.2,.95,1); b.inputs[1].default_value=.62
cam=bpy.data.cameras.new("c"); cam.type="ORTHO"; cam.ortho_scale=13.2; co=bpy.data.objects.new("c",cam); co.location=(0,0,20); S.collection.objects.link(co); S.camera=co
S.render.engine="CYCLES"; S.cycles.samples=64; S.cycles.use_denoising=True
try:
    pr=bpy.context.preferences.addons["cycles"].preferences; pr.compute_device_type="OPTIX"; pr.get_devices(); [setattr(x,"use",True) for x in pr.devices]; S.cycles.device="GPU"
except Exception as e: print("cpu",e)
S.view_settings.view_transform="Standard"
S.render.resolution_x=1440; S.render.resolution_y=900; S.render.filepath=out
bpy.ops.render.render(write_still=True)
