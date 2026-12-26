"""The two steel cabinets of the first screen, rendered with Cycles. See web/src/assets/box/SOURCES.md for the materials.

BOX_DIR=<work folder> blender -b -P cabinet.py -- res=1 spp=240 shots=open,open-w,closed tag=z- g=1.15 key=62 inner=.12
Add mask=1 for the outlines and n=12 border=440:230:940:560 shots=r01,... for the door frames. For the large stills use res=1.7 border=0:0:940:960 shots=open,open-none,closed tag=b- (outlines: tag=bm-). pack.py turns the results into the web pictures.
"""
import bpy, json, math, os, random, sys
from mathutils import Vector
from bpy_extras.object_utils import world_to_camera_view as wcv
S=os.environ["BOX_DIR"].rstrip("/")+"/"  # holds tex/ (ambientCG sets), box/mona.ttf and the pictures
arg=dict(a.split("=") for a in sys.argv[sys.argv.index("--")+1:])
RES=float(arg.get("res",.5)); SPP=int(arg.get("spp",64)); SHOTS=arg.get("shots","open")
bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene; random.seed(4)
W,H,T,GAP=.320,.104,.0075,.0016; PITCH=.114
# ---------- materials
def img(p,cs="Non-Color"):
    i=bpy.data.images.load(S+"tex/"+p,check_existing=True); i.colorspace_settings.name=cs; return i
def metal(name,tex,scale,tint,rlo,rhi,bump=.25,aniso=0,smudge=0,metallic=1,rot=0):
    m=bpy.data.materials.new(name); m.use_nodes=True; n=m.node_tree.nodes; l=m.node_tree.links
    b=next(x for x in n if x.type=="BSDF_PRINCIPLED"); b.inputs["Metallic"].default_value=metallic
    tc=n.new("ShaderNodeTexCoord"); oi=n.new("ShaderNodeObjectInfo"); mp=n.new("ShaderNodeMapping"); mp.inputs["Scale"].default_value=(scale,)*3; mp.inputs["Rotation"].default_value=(0,rot,0)
    mul=n.new("ShaderNodeVectorMath"); mul.operation="SCALE"; mul.inputs[0].default_value=(7.3,3.1,5.7); l.new(oi.outputs["Random"],mul.inputs["Scale"])
    l.new(tc.outputs["Object"],mp.inputs[0]); l.new(mul.outputs[0],mp.inputs["Location"])
    def t(p,cs="Non-Color",vec=mp.outputs[0]):
        x=n.new("ShaderNodeTexImage"); x.image=img(p,cs); x.projection="BOX"; x.projection_blend=.15; l.new(vec,x.inputs[0]); return x
    c=t(f"{tex}/{tex}_2K-JPG_Color.jpg","sRGB"); mx=n.new("ShaderNodeMix"); mx.data_type="RGBA"; mx.blend_type="MULTIPLY"; mx.inputs[0].default_value=1; l.new(c.outputs[0],mx.inputs[6]); mx.inputs[7].default_value=(*tint,1); l.new(mx.outputs[2],b.inputs["Base Color"])
    r=t(f"{tex}/{tex}_2K-JPG_Roughness.jpg"); rm=n.new("ShaderNodeMapRange"); rm.inputs[1].default_value=.15 if tex=="Metal009" else 0; rm.inputs[2].default_value=.6 if tex=="Metal009" else .3; rm.inputs[3].default_value=rlo; rm.inputs[4].default_value=rhi; l.new(r.outputs[0],rm.inputs[0]); out=rm.outputs[0]
    if smudge:
        mp2=n.new("ShaderNodeMapping"); mp2.inputs["Scale"].default_value=(9,9,9); l.new(tc.outputs["Object"],mp2.inputs[0]); l.new(mul.outputs[0],mp2.inputs["Location"])
        f=t("Fingerprints009/Fingerprints009_2K-JPG_Opacity.jpg",vec=mp2.outputs[0]); ns=n.new("ShaderNodeTexNoise"); ns.inputs["Scale"].default_value=9; l.new(tc.outputs["Object"],ns.inputs[0])
        k=n.new("ShaderNodeMapRange"); k.inputs[1].default_value=.5; k.inputs[2].default_value=.7; l.new(ns.outputs[0],k.inputs[0])
        a=n.new("ShaderNodeMath"); a.operation="MULTIPLY"; l.new(f.outputs[0],a.inputs[0]); l.new(k.outputs[0],a.inputs[1]); a2=n.new("ShaderNodeMath"); a2.operation="MULTIPLY_ADD"; l.new(a.outputs[0],a2.inputs[0]); a2.inputs[1].default_value=smudge; l.new(out,a2.inputs[2]); out=a2.outputs[0]
    l.new(out,b.inputs["Roughness"])
    d=t(f"{tex}/{tex}_2K-JPG_Displacement.jpg"); bp=n.new("ShaderNodeBump"); bp.inputs["Strength"].default_value=bump; bp.inputs["Distance"].default_value=.0004; l.new(d.outputs[0],bp.inputs["Height"]); l.new(bp.outputs[0],b.inputs["Normal"])
    if aniso: b.inputs["Anisotropic"].default_value=aniso
    return m
def plain(name,col,rough,metallic=0,noise=0,scale=900):
    m=bpy.data.materials.new(name); m.use_nodes=True; n=m.node_tree.nodes; l=m.node_tree.links; b=next(x for x in n if x.type=="BSDF_PRINCIPLED")
    b.inputs["Base Color"].default_value=(*col,1); b.inputs["Roughness"].default_value=rough; b.inputs["Metallic"].default_value=metallic
    if noise:
        tc=n.new("ShaderNodeTexCoord"); t=n.new("ShaderNodeTexNoise"); t.inputs["Scale"].default_value=scale; l.new(tc.outputs["Object"],t.inputs[0]); bp=n.new("ShaderNodeBump"); bp.inputs["Strength"].default_value=noise; bp.inputs["Distance"].default_value=.0003; l.new(t.outputs[0],bp.inputs["Height"]); l.new(bp.outputs[0],b.inputs["Normal"])
        s=n.new("ShaderNodeTexImage"); s.image=img("Metal012/Metal012_2K-JPG_Roughness.jpg"); s.projection="BOX"; mp=n.new("ShaderNodeMapping"); mp.inputs["Scale"].default_value=(3,3,3); l.new(tc.outputs["Object"],mp.inputs[0]); l.new(mp.outputs[0],s.inputs[0]); r=n.new("ShaderNodeMapRange"); r.inputs[2].default_value=.3; r.inputs[3].default_value=rough-.1; r.inputs[4].default_value=rough+.14; l.new(s.outputs[0],r.inputs[0]); l.new(r.outputs[0],b.inputs["Roughness"])
    return m
STEEL=metal("steel","Metal009",4.2,(1.42,1.40,1.38),.24,.46,.22,.45,.22)
SIDE=metal("inner","Metal012",3.5,(.62,.62,.62),.30,.55,.3)
NICKEL=metal("nickel","Metal012",6,(.86,.84,.80),.16,.34,.08)
PLATE=metal("plate","Metal009",11,(1.55,1.54,1.5),.3,.5,.12)
PAINT=plain("paint",(.030,.032,.036),.42,0,.35,1100); INK=plain("ink",(.008,.008,.009),.5); HOLE=plain("hole",(.004,.004,.004),.8)
def paper(red):
    m=bpy.data.materials.new("card"+str(red)); m.use_nodes=True; n=m.node_tree.nodes; l=m.node_tree.links; b=next(x for x in n if x.type=="BSDF_PRINCIPLED"); b.inputs["Roughness"].default_value=.75
    b.inputs["Base Color"].default_value=(.80,.040,.010,1) if red else (.86,.86,.85,1)
    tc=n.new("ShaderNodeTexCoord"); mp=n.new("ShaderNodeMapping"); mp.inputs["Scale"].default_value=(6,6,6); l.new(tc.outputs["Object"],mp.inputs[0]); t=n.new("ShaderNodeTexImage"); t.image=img("Paper001/Paper001_2K-JPG_Displacement.jpg"); t.projection="BOX"; l.new(mp.outputs[0],t.inputs[0]); bp=n.new("ShaderNodeBump"); bp.inputs["Strength"].default_value=.7; bp.inputs["Distance"].default_value=.0006; l.new(t.outputs[0],bp.inputs["Height"]); l.new(bp.outputs[0],b.inputs["Normal"]); return m
# ---------- geometry
def add(o,mat,bev=0,seg=4,parent=None):
    if mat: o.data.materials.clear(); o.data.materials.append(mat)
    if bev:
        m=o.modifiers.new("b","BEVEL"); m.width=bev; m.segments=seg; m.limit_method="ANGLE"; m.harden_normals=True
    for p in o.data.polygons: p.use_smooth=True
    if parent: o.parent=parent
    return o
def cube(size,loc,mat,bev=.0008,parent=None):
    bpy.ops.mesh.primitive_cube_add(size=1,location=loc); o=bpy.context.object; o.scale=size; bpy.ops.object.transform_apply(location=False,rotation=False,scale=True); return add(o,mat,bev,4,parent)
def cyl(r,d,loc,mat,bev=.0006,parent=None,rot=(math.pi/2,0,0),v=96):
    bpy.ops.mesh.primitive_cylinder_add(radius=r,depth=d,vertices=v,location=loc,rotation=rot); o=bpy.context.object; bpy.ops.object.transform_apply(location=False,rotation=True,scale=False); return add(o,mat,bev,4,parent)
def cut(o,c):
    m=o.modifiers.new("c","BOOLEAN"); m.object=c; m.solver="EXACT"; c.hide_render=True; bpy.context.view_layer.objects.active=o; o.select_set(True); bpy.ops.object.modifier_apply(modifier="c"); bpy.data.objects.remove(c)

# ---------- cabinet: a folded steel case with a cap and a plinth, four doors, on the floor
CAP=plain("cap",(.022,.024,.028),.34,0,.30,1300); RIM=metal("rim","Metal009",6,(1.6,1.6,1.6),.2,.36,.12,.3); BLACK=plain("black",(.012,.012,.013),.32); 
CASE=metal("case","Metal009",3.1,(1.55,1.53,1.5),.28,.5,.2,.3,.2)
ENAMEL=plain("enamel",(.74,.74,.72),.38); LED=plain("led",(.03,.008,.006),.25)
CW2,CH2,CD=.470,.336,.250; DW,DH=.205,.139; GX,GZ=.0135,.0115; BASE=.026; TOP=.018
def ypos(z): return z
class Cab: pass
def cabinet(cx,opened):
    c=Cab(); c.doors=[]; f=-CD/2                       # f: the front plane
    zc=BASE+CH2/2; xs=(-(DW+GX)/2,(DW+GX)/2); zs=(zc+(DH+GZ)/2,zc-(DH+GZ)/2)
    cube((CW2+.012,CD+.012,BASE-.004),(cx,0,(BASE-.004)/2+.0002),CAP,.0022)
    cube((CW2+.020,CD+.024,TOP),(cx,-.002,BASE+CH2+TOP/2),CAP,.0028)
    face=cube((CW2,.010,CH2),(cx,f+.005,zc),None,0); 
    for x in xs:
        for z in zs: cut(face,cube((DW+.003,.1,DH+.003),(cx+x,f,z),None,0))
    add(face,CASE,.0012)
    for sx in (-1,1): cube((.0022,CD-.010,CH2),(cx+sx*(CW2/2-.0011),.005,zc),CASE,.0006)
    cube((CW2,.002,CH2),(cx,CD/2-.001,zc),CASE,0)
    for sx in (-1,1):                                   # a stamped rib and rivets on each side sheet
        for y in (-.09,.09):
            for z in (BASE+.02,zc,BASE+CH2-.02): cyl(.0036,.0022,(cx+sx*(CW2/2+.0004),y,z),NICKEL,.0008,None,(0,math.pi/2,0),40)
        for z in (BASE+.014,zc,BASE+CH2-.014): cyl(.0032,.0018,(cx+sx*(CW2/2-.0072),f-.0004,z),NICKEL,.0007,None,(math.pi/2,0,0),40)
    for i,(x,z) in enumerate(((xs[0],zs[0]),(xs[1],zs[0]),(xs[0],zs[1]),(xs[1],zs[1]))):
        d=CD-.03; t=.0015; bx=cx+x
        for (sz,lc) in [((DW+.004,d,t),(bx,f+.01+d/2,z-DH/2-.001)),((DW+.004,d,t),(bx,f+.01+d/2,z+DH/2+.001)),((t,d,DH),(bx-DW/2-.001,f+.01+d/2,z)),((t,d,DH),(bx+DW/2+.001,f+.01+d/2,z)),((DW,t,DH),(bx,f+.01+d,z))]: cube(sz,lc,SIDE,0)
        hs=-1 if i in (0,2) else 1                      # hinge side
        e=bpy.data.objects.new("hinge",None); sc.collection.objects.link(e); hx=hs*(DW/2-.001); e.location=(bx+hx,f-.002,z); c.doors.append(e)
        def p(a,y,b): return (a-hx,y,b)
        slab=cube((DW,.007,DH),p(0,.002,0),None,0); cut(slab,cube((.104,.1,.0085),p(0,0,.043),None,0)); add(slab,STEEL,.0011,5,e)
        # a raised frame round the door, as pressed doors have
        rim=cube((DW-.010,.0032,DH-.010),p(0,-.0028,0),None,0); cut(rim,cube((DW-.019,.1,DH-.019),p(0,0,0),None,0)); add(rim,RIM,.0011,4,e)
        bez=cube((.114,.0034,.0175),p(0,-.0028,.043),None,0); cut(bez,cube((.1035,.1,.0080),p(0,0,.043),None,0)); add(bez,RIM,.0010,4,e)
        cube((.104,.001,.0085),p(0,.0046,.043),HOLE,0,e)
        ks=-hs                                          # the lock sits away from the hinge
        kx,kz=ks*.072,-.031; px=-ks*.0215; pz=-.031
        cyl(.0165,.0024,p(kx,-.0024,kz),NICKEL,.0008,e); cyl(.0138,.0100,p(kx,-.0078,kz),BLACK,.0014,e)
        g=cube((.0052,.0052,.0245),p(kx,-.0146,kz),BLACK,.0014,e); g.rotation_euler=(0,math.radians(random.uniform(-4,4)),0)
        cube((.0011,.0006,.0088),p(kx,-.01735,kz+.0065),ENAMEL,0,e)
        cyl(.0042,.0022,p(kx,-.0022,-.002),NICKEL,.0006,e,v=48); cyl(.0027,.0030,p(kx,-.0030,-.002),LED,.0009,e,v=48)
        cube((.122,.0022,.049),p(px,-.0026,pz),RIM,.0007,e); pl=cube((.114,.0016,.041),p(px,-.0036,pz),ENAMEL,.0003,e)
        c.plates=getattr(c,"plates",[])+[(e,p(px,-.0045,pz))]
        for sx in (-1,1): cyl(.0014,.0012,p(px+sx*.0586,-.0040,pz),NICKEL,.0004,e,v=24)
        cube((DW-.03,.005,DH-.026),p(0,.008,0),SIDE,.001,e)
        for zz in (-.044,.044): cyl(.0031,.022,(hs*.0012,-.0026,zz),NICKEL,.0005,e,rot=(0,0,0),v=40)
        e.rotation_euler=(0,0,math.radians(random.uniform(-.25,.25)))
        if opened and i==1: c.spot=(bx,f,z)
    return c
SEP=float(arg.get("sep",.335)); YAW=math.radians(float(arg.get("yaw",15)))
def place(side,opened):  # both cabinets stand at the same distance from the lens
    old=set(sc.collection.objects); c=cabinet(side*SEP*math.cos(YAW),opened); dy=-side*SEP*math.sin(YAW)
    for o in set(sc.collection.objects)-old:
        if not o.parent: o.location.y+=dy
    if opened: c.spot=(c.spot[0],c.spot[1]+dy,c.spot[2])
    return c
L=place(-1,True); Rr=place(1,False)
CW,CH=.150,.092
bpy.ops.mesh.primitive_grid_add(x_subdivisions=60,y_subdivisions=36,size=1); card=bpy.context.object; card.scale=(CW,CH,1); bpy.ops.object.transform_apply(scale=True)
for v in card.data.vertices: v.co.z=.0035*math.cos(v.co.x/CW*2.4)+.0010*math.sin(v.co.y/CH*2.2)
add(card,None); so=card.modifiers.new("s","SOLIDIFY"); so.thickness=.0006
bx,f,z=L.spot; card.rotation_euler=(math.radians(90-6),0,math.radians(-3)); card.location=(bx-.008,f+.042,z-DH/2+CH/2+.0012)
# the floor: worn dark concrete
fl=bpy.data.materials.new("floor"); fl.use_nodes=True; n=fl.node_tree.nodes; l=fl.node_tree.links; b=next(x for x in n if x.type=="BSDF_PRINCIPLED")
tc=n.new("ShaderNodeTexCoord")
def noise(scale,detail=8,rough=.6):
    t=n.new("ShaderNodeTexNoise"); t.inputs["Scale"].default_value=scale; t.inputs["Detail"].default_value=detail; t.inputs["Roughness"].default_value=rough; l.new(tc.outputs["Object"],t.inputs[0]); return t.outputs[0]
def ramp(src,a,bb,lo,hi):
    r=n.new("ShaderNodeMapRange"); r.inputs[1].default_value=a; r.inputs[2].default_value=bb; r.inputs[3].default_value=lo; r.inputs[4].default_value=hi; l.new(src,r.inputs[0]); return r.outputs[0]
big,mid,fine=noise(3.1),noise(17),noise(240,4,.7)
v=n.new("ShaderNodeMath"); v.operation="MULTIPLY"; l.new(ramp(big,.25,.75,.86,1.12),v.inputs[0]); l.new(ramp(mid,.25,.75,.88,1.1),v.inputs[1])
col=n.new("ShaderNodeCombineColor"); 
for k,g in enumerate((.055,.056,.060)):
    m=n.new("ShaderNodeMath"); m.operation="MULTIPLY"; m.inputs[1].default_value=g; l.new(v.outputs[0],m.inputs[0]); l.new(m.outputs[0],col.inputs[k])
l.new(col.outputs[0],b.inputs["Base Color"]); l.new(ramp(mid,.3,.7,.55,.72),b.inputs["Roughness"])
bp=n.new("ShaderNodeBump"); bp.inputs["Strength"].default_value=.5; bp.inputs["Distance"].default_value=.0012; l.new(fine,bp.inputs["Height"]); l.new(bp.outputs[0],b.inputs["Normal"])
bpy.ops.mesh.primitive_plane_add(size=12); bpy.context.object.data.materials.append(fl); FLOOR=bpy.context.object; FLOOR.visible_glossy=False  # keeps the dark floor out of the door reflections
# ---------- light: one key from upper left, a slim strip from the back right, reflections
def area(sz,loc,to,e,col=(1,1,1)):
    L=bpy.data.lights.new("a","AREA"); L.shape="RECTANGLE"; L.size,L.size_y=sz; L.energy=e; L.color=col; o=bpy.data.objects.new("a",L); sc.collection.objects.link(o); o.location=loc; o.rotation_euler=(Vector(to)-Vector(loc)).to_track_quat("-Z","Y").to_euler(); return o
def glow(sz,loc,to,roll,lo,hi,col):  # a card that only reflections see, brighter towards one side
    bpy.ops.mesh.primitive_plane_add(size=1); o=bpy.context.object; o.location=loc; o.rotation_euler=(Vector(to)-Vector(loc)).to_track_quat("Z","Y").to_euler(); o.rotation_euler.rotate_axis("Z",math.radians(roll)); o.scale=(sz[0],sz[1],1)
    m=bpy.data.materials.new("glow"); m.use_nodes=True; n=m.node_tree.nodes; l=m.node_tree.links; n.clear(); out=n.new("ShaderNodeOutputMaterial"); em=n.new("ShaderNodeEmission"); em.inputs[0].default_value=(*col,1); l.new(em.outputs[0],out.inputs[0])
    tc=n.new("ShaderNodeTexCoord"); sp=n.new("ShaderNodeSeparateXYZ"); l.new(tc.outputs["Generated"],sp.inputs[0]); r=n.new("ShaderNodeMapRange"); r.interpolation_type="SMOOTHSTEP"; r.inputs[3].default_value=lo; r.inputs[4].default_value=hi; l.new(sp.outputs[0],r.inputs[0]); l.new(r.outputs[0],em.inputs[1]); o.data.materials.append(m); o.visible_camera=False

area((.55,.75),(-.85,-2.05,1.55),(.12,0,.2),float(arg.get("key",30)),(1,.968,.925))
area((1.6,.12),(.5,.75,1.10),(0,0,.25),float(arg.get("back",9)),(.88,.93,1))
g=float(arg.get("g",1))
glow((1.5,1.5),(.55,-2.0,-.05),(0,0,.2),24,2.1*g,.25*g,(1,.985,.96))
glow((.30,1.7),(1.75,-1.5,.5),(0,0,.2),8,1.1*g,1.1*g,(.9,.95,1))
glow((.9,.9),(-1.9,-.2,.6),(-.3,0,.2),0,.9*g,.5*g,(.95,.97,1))
lamp=area((.12,.05),(bx,f+.10,z+DH/2-.004),(bx-.004,f+.02,z-.03),float(arg.get("inner",.16)),(1,.94,.86))
w=bpy.data.worlds.new("w"); sc.world=w; w.use_nodes=True; n=w.node_tree.nodes; bg=next(x for x in n if x.type=="BACKGROUND"); env=n.new("ShaderNodeTexEnvironment"); env.image=bpy.data.images.load("/Applications/Blender.app/Contents/Resources/5.3/datafiles/studiolights/world/interior.exr"); w.node_tree.links.new(env.outputs[0],bg.inputs[0])
lp=n.new("ShaderNodeLightPath"); st=n.new("ShaderNodeMath"); st.operation="SUBTRACT"; st.inputs[0].default_value=1; w.node_tree.links.new(lp.outputs["Is Camera Ray"],st.inputs[1]); mu=n.new("ShaderNodeMath"); mu.operation="MULTIPLY"; mu.inputs[1].default_value=float(arg.get("env",.05)); w.node_tree.links.new(st.outputs[0],mu.inputs[0]); w.node_tree.links.new(mu.outputs[0],bg.inputs[1])
# ---------- camera
cam=bpy.data.cameras.new("c"); co=bpy.data.objects.new("c",cam); sc.collection.objects.link(co); sc.camera=co
RX,RY=1800,960
yaw,pitch,D=math.radians(float(arg.get("yaw",15))),math.radians(float(arg.get("pitch",9))),3.4; tgt=Vector((float(arg.get("tx",.0)),-.06,float(arg.get("tz",.185))))
co.location=tgt+Vector((-math.sin(yaw)*math.cos(pitch),-math.cos(yaw)*math.cos(pitch),math.sin(pitch)))*D; co.rotation_euler=(tgt-co.location).to_track_quat("-Z","Y").to_euler()
cam.sensor_fit="HORIZONTAL"; cam.sensor_width=36; cam.lens=float(arg.get("lens",92)); cam.dof.use_dof=True; cam.dof.aperture_fstop=float(arg.get("f",4)); cam.dof.focus_distance=D-.13; cam.dof.aperture_blades=9
sc.render.engine="CYCLES"; sc.render.resolution_x,sc.render.resolution_y=RX,RY; sc.render.resolution_percentage=int(RES*100)
pr=bpy.context.preferences.addons["cycles"].preferences; pr.compute_device_type="METAL"; pr.get_devices(); [setattr(d,"use",d.type!="CPU") for d in pr.devices]; sc.cycles.device="GPU"
sc.cycles.samples=SPP; sc.cycles.use_denoising=True; sc.cycles.max_bounces=10; sc.view_settings.view_transform="AgX"; sc.view_settings.look="AgX - Medium High Contrast"; sc.view_settings.exposure=float(arg.get("exp",0)); sc.render.image_settings.file_format="PNG"
bpy.context.view_layer.update(); dg=bpy.context.evaluated_depsgraph_get()
def px(v): c=wcv(sc,co,v); return [round(c.x*RX,1),round((1-c.y)*RY,1)]
out={"plates":[]}
q=[]
for x,y in ((-.5,.5),(.5,.5),(-.5,-.5)):
    v=min(card.data.vertices,key=lambda v:(v.co.x-x*CW)**2+(v.co.y-y*CH)**2); q.append(px(card.matrix_world@v.co))
out["card"]=q
for c in (L,Rr):
    for e,(a,y,b) in c.plates: out["plates"].append([px(e.matrix_world@Vector((a+u*.114,y,b+w*.041))) for u,w in ((-.5,.5),(.5,.5),(-.5,-.5))])
    out.setdefault("slots",[]).append([[px(e.matrix_world@Vector((e2+u*.104,-.0042,.043+w*.0085))) for u,w in ((-.5,.5),(.5,.5),(-.5,-.5))] for i,e in enumerate(c.doors) for e2 in ((DW/2-.001)*(1 if i in (0,2) else -1),)])
    out.setdefault("lamps",[]).append([px(e.matrix_world@Vector(((DW/2-.001)*(1 if i in (0,2) else -1)+(.072 if i in (0,2) else -.072),-.0045,-.002))) for i,e in enumerate(c.doors)])
print("MAP",json.dumps(out))
if arg.get("mask"): sc.render.film_transparent=True; FLOOR.is_holdout=True; sc.cycles.use_denoising=False; sc.cycles.max_bounces=1; sc.render.image_settings.color_mode="RGBA"
bnd=arg.get("border")
if bnd:
    x0,y0,x1,y1=[float(t) for t in bnd.split(":")]; r=sc.render; r.use_border=True; r.use_crop_to_border=True; r.border_min_x,r.border_max_x=x0/RX,x1/RX; r.border_min_y,r.border_max_y=1-y1/RY,1-y0/RY
for s in SHOTS.split(","):
    red=not(s.endswith("-w") or s.startswith("w")); card.data.materials.clear(); card.data.materials.append(paper(red))
    card.hide_render=s=="open-none"
    k=0 if s=="closed" else 1 if s.startswith("open") else int(s[1:])/float(arg.get("n",15))
    L.doors[1].rotation_euler=(0,0,math.radians(float(arg.get("swing",112)))*k); lamp.hide_render=k==0
    sc.render.filepath=S+f"box/{arg.get('tag','')}{s}.png"; bpy.ops.render.render(write_still=True)
