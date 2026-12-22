"""Concept B key frame: a real overhand knot as three twisted strands. blender -b -P rope.py -- out.png"""
import bpy, math, sys
from mathutils import Vector
out = sys.argv[-1]
bpy.ops.wm.read_factory_settings(use_empty=True)
S = bpy.context.scene
def lin(h): 
    c=[int(h[i:i+2],16)/255 for i in (1,3,5)]; return [x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4 for x in c]+[1]
def mat(n,h,r=.8):
    m=bpy.data.materials.new(n); m.use_nodes=True
    b=next(x for x in m.node_tree.nodes if x.type=="BSDF_PRINCIPLED"); b.inputs["Base Color"].default_value=lin(h); b.inputs["Roughness"].default_value=r; return m
# overhand knot: Shastri long-trefoil polynomial, ends eased out to the frame edges
def P(t):
    x=t**3-3*t; y=t**4-4*t*t; z=(t**5-10*t)
    return Vector((x*.95, y*.62+1.0, z*.085))
ctrl=[P(-2.02+4.04*i/90) for i in range(91)]
a,b=ctrl[0],ctrl[-1]
da=(ctrl[0]-ctrl[1]).normalized(); db=(ctrl[-1]-ctrl[-2]).normalized()
def ext(p,d,sx,n=60):
    r=[];q=p.copy();v=d.copy()
    for i in range(n):
        v=(v+Vector((sx*.16,-.035 if q.y>-.2 else .02,-v.z*.2))).normalized(); q=q+v*.2; r.append(q.copy())
    return r
pts=list(reversed(ext(a,da,-1)))+ctrl+ext(b,db,1)
# resample evenly
d=[0]
for i in range(1,len(pts)): d.append(d[-1]+(pts[i]-pts[i-1]).length)
N=2600; R=[];j=0
for i in range(N):
    s=d[-1]*i/(N-1)
    while j<len(d)-2 and d[j+1]<s: j+=1
    f=(s-d[j])/max(1e-6,d[j+1]-d[j]); R.append(pts[j].lerp(pts[j+1],f))
for _ in range(60): R=[R[0]]+[(R[i-1]+R[i]*2+R[i+1])/4 for i in range(1,N-1)]+[R[-1]]
T=[(R[min(i+1,N-1)]-R[max(i-1,0)]).normalized() for i in range(N)]
n=T[0].orthogonal().normalized(); F=[]
for i in range(N):
    n=(n-T[i]*n.dot(T[i])).normalized(); F.append((n.copy(),T[i].cross(n)))
ds=d[-1]/N; rad=.42
cols=[mat("r0","#FF4B1F"),mat("r1","#FF4B1F"),mat("r2","#F7EBD9")]
for k in range(3):
    # each strand is itself 7 twisted yarns
    for y in range(7):
        cu=bpy.data.curves.new(f"s{k}{y}","CURVE"); cu.dimensions="3D"; cu.bevel_depth=.072; cu.bevel_resolution=2
        sp=cu.splines.new("POLY"); sp.points.add(N-1)
        for i in range(N):
            s=i*ds; th=s*1.9+k*2*math.pi/3; nn,bb=F[i]
            c=R[i]+(nn*math.cos(th)+bb*math.sin(th))*rad*.52
            ph=-s*3.4+y*2*math.pi/7
            u=(nn*math.cos(th)+bb*math.sin(th)); w=T[i].cross(u)
            q=c+(u*math.cos(ph)+w*math.sin(ph))*rad*.34
            sp.points[i].co=(*q,1)
        o=bpy.data.objects.new(cu.name,cu); cu.materials.append(cols[k]); S.collection.objects.link(o)
bpy.ops.mesh.primitive_plane_add(size=80,location=(0,0,-1.62)); bpy.context.object.data.materials.append(mat("bg","#1D3F94",.95)); bpy.context.object.is_shadow_catcher=True; S.render.film_transparent=True
sun=bpy.data.lights.new("sun","SUN"); sun.energy=4.2; sun.angle=.03; so=bpy.data.objects.new("sun",sun); so.rotation_euler=(math.radians(38),math.radians(-34),0); S.collection.objects.link(so)
w=bpy.data.worlds.new("w"); S.world=w; w.use_nodes=True; w.node_tree.nodes["Background"].inputs[0].default_value=(.75,.82,1,1); w.node_tree.nodes["Background"].inputs[1].default_value=.55
cam=bpy.data.cameras.new("c"); cam.type="ORTHO"; cam.ortho_scale=12.2; co=bpy.data.objects.new("c",cam); co.location=(-.3,1.75,20); S.collection.objects.link(co); S.camera=co
S.render.engine="CYCLES"; S.cycles.samples=64; S.cycles.use_denoising=True
try:
    pr=bpy.context.preferences.addons["cycles"].preferences; pr.compute_device_type="OPTIX"; pr.get_devices(); [setattr(x,"use",True) for x in pr.devices]; S.cycles.device="GPU"
except Exception as e: print("cpu",e)
S.view_settings.view_transform="Standard"
S.render.resolution_x=1440; S.render.resolution_y=900; S.render.filepath=out
bpy.ops.render.render(write_still=True)
