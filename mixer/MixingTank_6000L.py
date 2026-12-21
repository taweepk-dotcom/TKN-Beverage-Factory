"""TKN 6000 L mixer. Run in Blender's Text Editor or with blender -b -P.
The nominal working volume allows headspace. Dimensions are in metres.
The default creates a new scene, preserving existing scenes in the file.
"""
import bpy
import bmesh
from math import pi, sin, cos, sqrt, radians
from mathutils import Vector, Quaternion, Euler

# ----- Configuration ------------------------------------------------------
CLEAR_SCENE = False     # True replaces objects in the active scene.
HIDE_SKINS = False      # Hide both opaque layers for an agitator inspection.
DIAMETER, CYL_HEIGHT = 1.80, 2.50
APEX, CONE_RISE, THROAT = .68, .47, .062
WALL, GAP, JACKET = .006, .050, .004
JACKET_START, JACKET_RECESS = .45, .115
LID, COLLAR, HATCH_D, HATCH_H, HATCH_OFFSET = .008, .007, .50, .116, .555
SHAFT, CLEARANCE, BLADE, GUSSET = .043, .028, .009, .009
PITCH, TURBINE_RADIUS, CHORD = 45, .525, .143
TIERS = (.32, .71)     # Fractions of the straight cylindrical height.
BASE, FOOT, LEG, SADDLE = .020, .32, .078, .012
LEG_SPREAD, LEG_HEIGHT = LEG+SADDLE, .37
FLANGE, GASKET, BOLT, WASHER = .019, .003, .009, .003
PORT, PIPE_WALL, PORT_X, PORT_Y = .049, .004, .47, .385
SPRAY_X, SPRAY_Y, SPRAY_Z = .52, -.18, 3.38
SPRAY_TUBE, SPRAY_TOP = .033, 4.14
THERMAL, JACKET_PIPE_END = .038, 1.31
DRIVE_R, MOTOR_H, GEAR_H, SEAL_H = .162, .46, .26, .19
LADDER_ANGLE, LADDER_W, LADDER_GAP = -2.80, .46, .202
RAIL, RUNG, SPACING, RAIL_HEIGHT = .023, .016, .28, .88
SMALL_BEVEL, EDGE, HEAVY_BEVEL = .0015, .0025, .005
SEGMENTS, TUBE_SEGMENTS = 128, 32
CAMERA_MM, IMAGE_W, IMAGE_H, SAMPLES = 50, 1100, 1400, 48
FLOOR_SIZE = 500
KEY_POWER, FILL_POWER, RIM_POWER = 1050, 675, 1400
GROUPS = ('01_Tank_Body','02_Heating_Cooling_Jacket','03_Agitator_System',
          '04_Support_Structure','05_Piping_Flanges_Valves','06_Ladder_Safety',
          '07_Studio_Lighting_Camera','08_CIP_Spray_Balls')

R = DIAMETER / 2
J = R + GAP + JACKET
KNEE = APEX + CONE_RISE
TOP = KNEE + CYL_HEIGHT    # 3.65 m from floor, including clearance and cone.
DECK = TOP + .042
SLOPE = CONE_RISE / (R - THROAT)
NORMAL = sqrt(1 + SLOPE**2)
MOTOR_Z = DECK + SEAL_H + GEAR_H + .136
COWL_TOP = MOTOR_Z + MOTOR_H + .065
TOTAL = COWL_TOP + .004  # Vent ribs project 4 mm above the cowl.
Z = Vector((0,0,1))
TAU = 2*pi
collections, mats = {}, {}
rotating = False

def setup():
    global scene, root, rotor
    if CLEAR_SCENE:
        scene = bpy.context.scene
        for obj in list(scene.objects):
            bpy.data.objects.remove(obj, do_unlink=True)
    else:
        scene = bpy.data.scenes.new('TKN | 6000 L mixer')
        bpy.context.window.scene = scene
    scene.unit_settings.system = 'METRIC'
    scene.unit_settings.length_unit = 'METERS'
    scene.unit_settings.scale_length = 1
    for i, name in enumerate(GROUPS, 1):
        col = bpy.data.collections.new(name)
        scene.collection.children.link(col)
        col.color_tag = 'COLOR_%02d' % i
        collections[i] = col
    root = bpy.data.objects.new('MixingTank_6000L_Root', None)
    scene.collection.objects.link(root)
    root.empty_display_size = .28
    root['Nominal litres'] = 6000
    rotor = bpy.data.objects.new('Agitator_Rotor', None)
    rotor.empty_display_size = .09
    assign_to_collection(rotor, 3)
    for key, grain, rough, tone in [
        ('SUS304', (3,3,390), .28, (.76,.77,.79)),
        ('Machined', (360,360,4), .25, (.67,.70,.74)),
        ('Cast', (55,55,55), .41, (.22,.29,.36)),
        ('Drive', (65,65,65), .37, (.04,.27,.32)),
        ('Gasket', None, .62, (.018,.027,.035)),
        ('Floor', None, .79, (.115,.132,.155))]:
        mat = bpy.data.materials.new(key)
        mats[key] = mat
        if bpy.app.version < (5,0,0):
            mat.use_nodes = True
        mat.diffuse_color = (*tone,1)
        tree = mat.node_tree
        shader = tree.nodes.get('Principled BSDF')
        shader.inputs['Base Color'].default_value = (*tone,1)
        shader.inputs['Metallic'].default_value = float(bool(grain))
        shader.inputs['Roughness'].default_value = rough
        if not grain:
            continue
        def node(kind,x,y):
            n = tree.nodes.new('ShaderNode'+kind)
            n.location = (x,y)
            return n
        link = tree.links.new
        uv = node('TexCoord',-1100,0)
        mapping = node('Mapping',-880,0)
        mapping.inputs['Scale'].default_value = grain
        noise = node('TexNoise',-645,0)
        noise.inputs['Scale'].default_value = 2.5
        noise.inputs['Detail'].default_value = 2
        remap = node('MapRange',-400,110)
        remap.inputs['To Min'].default_value = rough-.08
        remap.inputs['To Max'].default_value = rough+.08
        bump = node('Bump',-400,-230)
        bump.inputs['Strength'].default_value = .04
        bump.inputs['Distance'].default_value = .00035
        link(uv.outputs['Object'],mapping.inputs[0])
        link(mapping.outputs[0],noise.inputs['Vector'])
        link(noise.outputs['Fac'],remap.inputs[0])
        link(remap.outputs[0],shader.inputs['Roughness'])
        link(noise.outputs['Fac'],bump.inputs['Height'])
        link(bump.outputs[0],shader.inputs['Normal'])
        if 'Anisotropic IOR Level' in shader.inputs:
            shader.inputs['Anisotropic IOR Level'].default_value = .16

def assign_to_collection(o, group):
    collections[group].objects.link(o)
    if group != 7:
        o.parent = rotor if rotating else root
    return o

def add_bevel_and_smooth(o, width):
    if not width:
        return
    mod = o.modifiers.new('Machined edges','BEVEL')
    mod.affect, mod.limit_method = 'EDGES','ANGLE'
    mod.angle_limit = radians(28)
    mod.width, mod.segments = width, 3
    mod.use_clamp_overlap = True
    mod.harden_normals = True

def mesh(name, group, vertices, faces, material='SUS304', edge=EDGE, smooth=()):
    data = bpy.data.meshes.new(name)
    data.from_pydata(vertices,[],faces)
    data.update()
    for i in smooth:
        data.polygons[i].use_smooth = True
    o = assign_to_collection(bpy.data.objects.new(name,data),group)
    data.materials.append(mats[material])
    add_bevel_and_smooth(o,edge)
    return o

def place(obj,p,rotation=None):
    obj.location = p
    if rotation is not None:
        obj.rotation_mode = 'QUATERNION'
        obj.rotation_quaternion = rotation
    return obj

def prism(name,group,xy,height,p,material='SUS304',edge=EDGE,rotation=None):
    n = len(xy)
    vs = [(x,y,z) for z in (-height/2,height/2) for x,y in xy]
    fs = [tuple(reversed(range(n))),tuple(range(n,2*n))]
    fs += [(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)]
    return place(mesh(name,group,vs,fs,material,edge),p,rotation)

def box(name,group,p,size,material='SUS304',edge=EDGE,rotation=None):
    a,b,h = size
    return prism(name,group,[(a*x/2,b*y/2) for x,y in
        ((-1,-1),(1,-1),(1,1),(-1,1))],h,p,material,edge,rotation)

def lathe(name,group,section,material='SUS304',edge=EDGE,n=SEGMENTS,arc=TAU):
    # Closed radial cross-section (outer wall goes up, bore comes down).
    count = n if arc==TAU else n+1
    vs = [(r*cos(arc*i/n),r*sin(arc*i/n),z) for r,z in section for i in range(count)]
    fs, smooth = [], []
    for j,(_,z) in enumerate(section):
        k = (j+1)%len(section)
        for i in range(n):
            m = (i+1)%count
            if z!=section[k][1] and n>8:
                smooth.append(len(fs))
            fs.append((j*count+i,j*count+m,k*count+m,k*count+i))
    if arc!=TAU:
        cap = [i*count for i in range(len(section))]
        fs.extend([cap,[i+n for i in reversed(cap)]])
    return mesh(name,group,vs,fs,material,edge,smooth)

def cylinder(name,group,p,r,h,material='Machined',axis=Z,bore=0,n=TUBE_SEGMENTS,edge=SMALL_BEVEL):
    if bore:
        obj = lathe(name,group,[(r,-h/2),(r,h/2),(bore,h/2),(bore,-h/2)],material,edge,n)
    else:
        xy = [(r*cos(i*TAU/n),r*sin(i*TAU/n)) for i in range(n)]
        obj = prism(name,group,xy,h,(0,0,0),material,edge)
        if n>8:
            for f in list(obj.data.polygons)[2:]:
                f.use_smooth = True
    return place(obj,p,Z.rotation_difference(Vector(axis).normalized()))

def pipe(name,group,a,b,r,material='Machined',bore=0):
    a,b = Vector(a),Vector(b)
    return cylinder(name,group,(a+b)/2,r,(b-a).length,material,b-a,bore)

def elbow(name,group,points,r,material='Machined',bore=0):
    # Continuous tube following a planar centreline, including the end rims.
    pts = [Vector(p) for p in points]
    normal = (pts[1]-pts[0]).cross(pts[-1]-pts[0]).normalized()
    n = max(12,TUBE_SEGMENTS//2)
    vs,fs = [],[]
    for radius in ([r,bore] if bore else [r]):
        for i,p in enumerate(pts):
            tangent = (pts[min(i+1,len(pts)-1)]-pts[max(i-1,0)]).normalized()
            u = tangent.cross(normal)
            vs.extend(p+radius*(normal*cos(j*TAU/n)+u*sin(j*TAU/n)) for j in range(n))
    for i in range(len(pts)-1):
        for j in range(n):
            a,b = n*i+j,n*i+(j+1)%n
            fs.append((a,b,b+n,a+n))
    offset = len(pts)*n
    if bore:
        fs += [tuple(offset+i for i in reversed(f)) for f in fs]
    smooth = range(len(fs))
    for k in (0,offset-n):
        if bore:
            for j in range(n):
                a,b = k+j,k+(j+1)%n
                f = (a,b,b+offset,a+offset)
                fs.append(f if k else tuple(reversed(f)))
        else:
            fs.append(tuple(range(k,k+n)) if k else tuple(reversed(range(n))))
    return mesh(name,group,vs,fs,material,SMALL_BEVEL,smooth)

def drill(obj,p,r,h,axis=Z):
    # Apply the bore before the object's final bevel.
    tool = cylinder('Bore tool',1,p,r,h,axis=axis,n=64,edge=0)
    mod = obj.modifiers.new('Open connection','BOOLEAN')
    mod.operation,mod.solver,mod.object = 'DIFFERENCE','EXACT',tool
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.modifier_move_to_index(modifier=mod.name,index=0)
    bpy.ops.object.modifier_apply(modifier=mod.name)
    bpy.data.objects.remove(tool,do_unlink=True)
    # Merge coincident vertices where the cutter crosses a radial seam.
    bm = bmesh.new()
    bm.from_mesh(obj.data)
    bmesh.ops.remove_doubles(bm,verts=list(bm.verts),dist=.000005)
    bm.to_mesh(obj.data)
    bm.free()
    obj.data.update()

def radial(a,r,z):
    return Vector((r*cos(a),r*sin(a),z))

def fastener(name,group,p,axis,r=BOLT,nut=True):
    v = Vector(axis).normalized()
    p = Vector(p)
    cylinder(name+'_Washer',group,p+v*(WASHER/2),r*1.95,WASHER,'Machined',v,r*.95,16,.00065)
    cylinder(name+('_Nut' if nut else '_Head'),group,p+v*(WASHER+.61*r),r*1.63,1.22*r,'Cast',v,0,6)
    if nut:
        cylinder(name+'_Stud',group,p+v*(WASHER+1.57*r),r,.70*r,'Machined',v,0,12,.0007)

def create_bolted_flange(name,group,p,axis,r,bore,count=8):
    p,d = Vector(p),Vector(axis).normalized()
    rot = Z.rotation_difference(d)
    f = FLANGE+GASKET/2
    bolt = min(BOLT,(r-bore)*.15)
    cylinder(name+'_Gasket',group,p,r-.004,GASKET,'Gasket',d,bore,64,.0005)
    for side in (-1,1):
        cylinder(name+'_Disc',group,p+d*(side*(FLANGE+GASKET)/2),r,FLANGE,
                 'Machined',d,bore,64)
        for i in range(count):
            q = p+(rot @ radial((i+.5)*TAU/count,r-bolt*2.65,0))
            fastener(name+'_Bolt_%02d'%i,group,q+d*(side*f),d*side,bolt,side>0)

def build_tank_body():
    # Constant normal offset for the cone, radial offset for the cylinder.
    inner = R-WALL
    def cone(r):
        return APEX+(r-THROAT)*SLOPE
    lathe('Tank_Shell',1,[(THROAT,APEX),(R,KNEE),(R,TOP),(inner,TOP),
        (inner,cone(inner)+WALL*NORMAL),(THROAT,APEX+WALL*NORMAL)],edge=SMALL_BEVEL)
    create_bolted_flange('Flange_Head',1,(0,0,TOP+.0205),Z,R+.044,inner,32)
    cover = cylinder('Tank_Reinforced_Lid',1,(0,0,DECK+LID/2-.001),R+.009,LID,
                     'SUS304',Z,SHAFT+.008,SEGMENTS)
    hr = HATCH_D/2
    h = DECK+LID-.001
    drill(cover,(0,-HATCH_OFFSET,h),hr-COLLAR,.10)
    for side in [-1,1]:
        drill(cover,(side*PORT_X,PORT_Y,h),PORT-PIPE_WALL,.10)
        drill(cover,(side*SPRAY_X,SPRAY_Y,h),SPRAY_TUBE,.10)
    cylinder('Manhole_Collar',1,(0,-HATCH_OFFSET,h+HATCH_H/2),hr,HATCH_H,
             'SUS304',Z,hr-COLLAR,96)
    z = h+HATCH_H+FLANGE+GASKET/2
    create_bolted_flange('Flange_Manhole',1,(0,-HATCH_OFFSET,z),Z,hr+.048,hr-COLLAR,12)
    cap = z+FLANGE+GASKET/2
    cylinder('Manhole_Hinged_Cover',1,(0,-HATCH_OFFSET,cap+LID/2),hr+.011,LID,n=96)
    for s in (-1,1):
        box('Hinge_Lug',1,(s*.064,-HATCH_OFFSET+hr+.04,z),(.042,.078,.115),'Cast')
        pipe('Hatch_Handle_Post',1,(s*.09,-HATCH_OFFSET,cap+LID),(s*.09,-HATCH_OFFSET,cap+.079),.012)
        for k in (-1,1):
            a = k*.55+(pi if s<0 else 0)
            p = radial(a,hr+.052,z)+Vector((0,-HATCH_OFFSET,0))
            cylinder('Hatch_Swing_Bolt',1,p,.009,.125)
            box('Hatch_Clamp',1,p+Z*.045,(.104,.021,.014),'Cast',EDGE,Quaternion(Z,a))
    pipe('Hatch_Lifting_Handle',1,(-.101,-HATCH_OFFSET,cap+.079),(.101,-HATCH_OFFSET,cap+.079),.013)
    pipe('Hinge_Pin',1,(-.107,-HATCH_OFFSET+hr+.04,z+.04),(.107,-HATCH_OFFSET+hr+.04,z+.04),.015)

    # Jacket seals bridge the annular gap without filling the fluid cavity.
    lo,hi = JACKET_START,TOP-JACKET_RECESS
    def outer(r,g):
        return cone(r)-g*NORMAL
    jacket = lathe('Jacket_Wrap',2,[(lo,outer(lo,GAP+JACKET)),(J,outer(J,GAP+JACKET)),
        (J,hi),(J-JACKET,hi),(J-JACKET,outer(J-JACKET,GAP)),(lo,outer(lo,GAP))],edge=.0015)
    lathe('Jacket_Lower_Seal',2,[(lo-.012,cone(lo-.012)-GAP*NORMAL),
        (lo,outer(lo,GAP)),(lo,cone(lo)),(lo-.012,cone(lo-.012))],edge=.0015)
    cylinder('Jacket_Upper_Seal',2,(0,0,hi-.006),J-JACKET,.012,'SUS304',Z,R,SEGMENTS)
    for z in (KNEE+.21,hi-.19):
        drill(jacket,(J,0,z),THERMAL-PIPE_WALL,.055,(1,0,0))

def build_agitator():
    global rotating
    pad = DECK+LID-.001
    cylinder('Reinforced_Pad',3,(0,0,pad+.019),.23,.038,bore=SHAFT+.01,n=64)
    create_bolted_flange('Flange_Agitator',3,(0,0,pad+.0585),Z,.194,SHAFT+.008,12)
    cylinder('Mechanical_Seal',3,(0,0,pad+.079+SEAL_H/2),.122,SEAL_H,'Cast',Z,SHAFT+.001)
    for dz in (.099,.219):
        cylinder('Seal_Collar',3,(0,0,pad+dz),.14,.023,bore=.122)
    gear = pad+.079+SEAL_H
    box('Reduction_Gearbox',3,(0,0,gear+GEAR_H/2),(.413,.39,GEAR_H),'Cast',HEAVY_BEVEL)
    for z in (.022,GEAR_H-.022):
        box('Reducer_Foot',3,(0,0,gear+z),(.448,.418,.026),'Machined')
    cylinder('Motor_Spigot',3,(0,0,(gear+GEAR_H+MOTOR_Z)/2),.187,MOTOR_Z-gear-GEAR_H)
    cylinder('Motor_Body',3,(0,0,MOTOR_Z+MOTOR_H/2),DRIVE_R,MOTOR_H,'Drive',n=64)
    for i in range(28):
        a = TAU*i/28
        box('Motor_Cooling_Fin',3,radial(a,DRIVE_R+.012,MOTOR_Z+MOTOR_H/2),
            (.024,.008,MOTOR_H-.042),'Drive',SMALL_BEVEL,Quaternion(Z,a))
    box('Terminal_Box',3,(.225,0,MOTOR_Z+.22),(.105,.169,.154),'Cast',HEAVY_BEVEL)
    box('Terminal_Lid',3,(.286,0,MOTOR_Z+.22),(.018,.177,.162),'Machined')
    cylinder('Fan_Cowl',3,(0,0,COWL_TOP-.0325),DRIVE_R+.024,.065,'Cast',n=64,edge=HEAVY_BEVEL)
    for i in range(-4,5):
        box('Fan_Vent',3,(i*.031,0,COWL_TOP+.002),(.013,.245-abs(i)*.027,.004),'Gasket',.001)

    rotating = True
    shaft_low = APEX+.105
    cylinder('Agitator_Shaft',3,(0,0,(shaft_low+gear)/2),SHAFT,gear-shaft_low)
    for tier,fraction in enumerate(TIERS,1):
        z = KNEE+CYL_HEIGHT*fraction
        label = 'Impeller_PBT_Tier%d'%tier
        cylinder(label+'_Hub',3,(0,0,z),.113,.147,bore=SHAFT)
        for s in (-1,1):
            cylinder(label+'_Collar',3,(0,0,z+s*.085),.132,.023,'Cast',Z,SHAFT)
            for i in range(6):
                fastener(label+'_Lock',3,radial(TAU*i/6,.083,z+s*.0965),Z*s,.008,s>0)
        for i in range(4):
            a = i*pi/2+(tier-1)*pi/4
            q = Quaternion(Z,a) @ Quaternion((1,0,0),radians(PITCH))
            box(label+'_Blade_%02d'%i,3,radial(a,(TURBINE_RADIUS+.11)/2,z),
                (TURBINE_RADIUS-.11,CHORD,BLADE),'Machined',SMALL_BEVEL,q)
    # The nearest edge follows the inside cone with 28 mm normal clearance.
    limit = R-WALL-CLEARANCE
    def lower(r):
        return APEX+(r-THROAT)*SLOPE+(WALL+CLEARANCE)*NORMAL
    cylinder('Anchor_Hub',3,(0,0,shaft_low+.045),.092,.09,'Cast',Z,SHAFT)
    for i in range(2):
        path = [(.076,shaft_low+.01),(.238,lower(.238)),(limit,lower(limit)),
                (limit,KNEE+.55),(limit-.086,KNEE+.55),(limit-.086,lower(limit-.086)+.104),
                (.076,shaft_low+.087)]
        prism('Anchor_Sweep',3,path,BLADE,(0,0,0),'Machined',SMALL_BEVEL,
              Quaternion(Z,i*pi) @ Quaternion((1,0,0),pi/2))
    rotating = False

def build_support():
    for i,name in enumerate(('BR','BL','FL','FR')):
        a = (i+.5)*pi/2
        stem = 'Leg_'+name
        p = radial(a,J+LEG_SPREAD,0)
        rot = Quaternion(Z,a)
        extent,corner = FOOT/2,.035
        xy = [(extent,-extent+corner),(extent,extent-corner)]
        xy = [(x*cos(t)-y*sin(t),x*sin(t)+y*cos(t)) for t in (0,pi/2,pi,3*pi/2) for x,y in xy]
        prism(stem+'_BasePlate',4,xy,BASE,p+Z*BASE/2,edge=HEAVY_BEVEL,rotation=rot)
        for sx in (-1,1):
            for sy in (-1,1):
                fastener(stem+'_Floor',4,p+rot@Vector((sx*.11,sy*.11,BASE)),Z,.012)
        end = KNEE+LEG_HEIGHT
        pipe(stem+'_Tube',4,p+Z*BASE,p+Z*end,LEG,bore=LEG-.006)
        cylinder(stem+'_Cap',4,p+Z*(end+.004),LEG,.008)
        saddle = lathe(stem+'_Curved_Saddle',4,[(J+SADDLE,KNEE+.02),(J+SADDLE,end+.033),
            (J,end+.033),(J,KNEE+.02)],n=24,arc=.35)
        saddle.rotation_euler.z = a-.175
        for sign in (-1,1):
            prism(stem+'_Gusset',4,[(0,0),(.098,.28),(0,.28)],GUSSET,
                  rot@Vector((J+.003,sign*.067,KNEE-.04)),'SUS304',SMALL_BEVEL,
                  rot@Quaternion((1,0,0),pi/2))

def build_piping():
    def tube(name,a,b,r):
        pipe(name,5,a,b,r,bore=r-PIPE_WALL)
    for side,name in [(-1,'Inlet'),(1,'CIP_Return')]:
        x = side*PORT_X
        z = DECK+.30
        tube(name,(x,PORT_Y,DECK+LID-.001),(x,PORT_Y,z),PORT)
        create_bolted_flange('Flange_'+name,5,(x,PORT_Y,DECK+.169),Z,.113,PORT)
        elbow(name+'_Bend',5,[(x,PORT_Y+.12*(1-cos(t*pi/32)),z+.12*sin(t*pi/32))
              for t in range(17)],PORT,bore=PORT-PIPE_WALL)
        tube(name+'_Tie_In',(x,PORT_Y+.12,z+.12),(x,.80,z+.12),PORT)
    for z,name in [(KNEE+.21,'Supply'),(TOP-JACKET_RECESS-.19,'Return')]:
        tube('Jacket_'+name,(J,0,z),(JACKET_PIPE_END,0,z),THERMAL)
        create_bolted_flange('Flange_Jacket_'+name,5,(J+.182,0,z),(1,0,0),.094,THERMAL)
    cylinder('Discharge_Seat',5,(0,0,APEX-.041),.079,.082,bore=THROAT)
    create_bolted_flange('Flange_Flush_Valve',5,(0,0,APEX-.1025),Z,.136,THROAT)
    z = APEX-.224
    valve = cylinder('Flush_Valve_Body',5,(0,0,z),.094,.202,'Cast',Z,THROAT)
    axis = Vector((.82,-.48,-.32)).normalized()
    p = Vector((0,0,z))
    drill(valve,p+axis*.082,.046,.109,axis)
    tube('Angled_Discharge',p+axis*.091,p+axis*.53,.05)
    create_bolted_flange('Flange_Discharge',5,p+axis*.386,axis,.109,.05)
    cylinder('Valve_Stem',5,(0,0,z-.14),.026,.14)
    cylinder('Pneumatic_Cylinder',5,(0,0,z-.28),.084,.186,'Drive')
    for side in (-1,1):
        cylinder('Actuator_End',5,(0,0,z-.28+side*.093),.095,.021)

def build_spray_balls():
    # A stationary pair, forward of the gearbox and clear of the central hatch.
    # Revolve a hollow shell with a neck, then bore opposing pairs of jets.
    def profile(r):
        return [(r*cos(a),r*sin(a)) for a in
                [-1.53 + 2.79*j/28 for j in range(29)]]
    for side,tag in [(-1,'CIP_L_'),(1,'CIP_R_')]:
        x,y=side*SPRAY_X,SPRAY_Y
        center=Vector((x,y,SPRAY_Z))
        shell=place(lathe(tag+'Spray_Ball',8,profile(.104)+profile(.098)[::-1],
                          'Machined',0,48),center)
        for slope,count in [(0,4),(.58,8)]:
            for j in range(count):
                a=TAU*(j+.27)/8
                axis=Vector((cos(a),sin(a),slope)).normalized()
                drill(shell,center,.0105,.27,axis)
        pipe(tag+'Lance',8,center+Z*.095,(x,y,SPRAY_TOP),SPRAY_TUBE,bore=.027)
        for h in [SPRAY_Z+.128,DECK+.042,SPRAY_TOP-.062]:
            cylinder(tag+'Ferrule',8,(x,y,h),.048,.035,bore=SPRAY_TUBE)
        cylinder(tag+'Clamp',8,(x,y,DECK+.061),.066,.027,'Drive',bore=SPRAY_TUBE)
        cylinder(tag+'Supply_Band',8,(x,y,SPRAY_TOP-.148),.034,.075,'Drive',bore=SPRAY_TUBE)

def build_ladder():
    a = LADDER_ANGLE
    u,v = radial(a,1,0),radial(a+pi/2,1,0)
    def rail(s,z):
        return u*(J+LADDER_GAP)+v*(s*LADDER_W/2)+Z*z
    high = DECK+RAIL_HEIGHT
    for s in (-1,1):
        pipe('Ladder_Stringer',6,rail(s,.126),rail(s,high-.154),RAIL)
        for z in (KNEE+.132,TOP-.264):
            start = rail(s,z)-u*(J+LADDER_GAP-sqrt(J**2-(LADDER_W/2)**2))
            axis = Vector((start.x,start.y,0)).normalized()
            cylinder('Ladder_Bracket',6,start+axis*.009,.068,.018,'Cast',axis)
            for j in (-1,1):
                fastener('Bracket',6,start+axis*.018+Z*(j*.043),axis,.007)
            pipe('Ladder_Standoff',6,start,rail(s,z),.021)
        elbow('Handrail_Crook',6,[rail(s,high-.154)-u*.154*(1-cos(i*pi/32))+
              Z*(.154*sin(i*pi/32)) for i in range(17)],RAIL)
        point = rail(s,high)-u*.154
        end = radial(a+s*.25,R+.013,high)
        pipe('Top_Grip',6,point,end,RAIL)
        pipe('Rail_Post',6,end-Z*(high-DECK),end,RAIL)
        # Leave the front of the manhole clear.
        sweep = .64 if s>0 else 1.43
        for height in (high,DECK+RAIL_HEIGHT*.68):
            elbow('Safety_Rail',6,[radial(a+s*(.25+sweep*i/32),R+.013,height)
                  for i in range(33)],RAIL)
        for i in (1,2):
            angle = a+s*(.25+sweep*i/2)
            pipe('Guard_Post',6,radial(angle,R+.013,DECK),radial(angle,R+.013,high),RAIL)
    for i in range(int((DECK-.14)/SPACING)+1):
        z = .14+i*SPACING
        pipe('Anti_Slip_Rung',6,rail(-1,z),rail(1,z),RUNG,'Cast')
        for k in range(-4,5):
            cylinder('Grip_Rib',6,rail(0,z)+v*(k*.042),RUNG+.002,.009,'Machined',v,RUNG,16,.0006)

def setup_studio_lighting():
    scene.render.engine = 'CYCLES'
    scene.cycles.device = 'CPU'
    scene.cycles.samples = SAMPLES
    scene.cycles.use_denoising = True
    scene.render.resolution_x,scene.render.resolution_y = IMAGE_W,IMAGE_H
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = 'PNG'
    try:
        scene.view_settings.view_transform = 'AgX'
    except (ValueError,TypeError):
        scene.view_settings.view_transform = 'Standard'
    world = bpy.data.worlds.new('Neutral studio')
    scene.world = world
    if bpy.app.version < (5,0,0):
        world.use_nodes = True
    world.node_tree.nodes['Background'].inputs[0].default_value = (.22,.235,.26,1)
    world.node_tree.nodes['Background'].inputs[1].default_value = .40
    w = FLOOR_SIZE/2
    mesh('Studio_Floor',7,[(-w,-w,0),(w,-w,0),(w,w,0),(-w,w,0)],[(0,1,2,3)],'Floor',0)
    target = assign_to_collection(bpy.data.objects.new('Camera_Target',None),7)
    target.location = (0,0,TOTAL/2)
    target.empty_display_size = .10
    def aim(obj):
        track = obj.constraints.new('TRACK_TO')
        track.target,track.track_axis,track.up_axis = target,'TRACK_NEGATIVE_Z','UP_Y'
    for name,pos,power,size,color in [
        ('Warm_Key',(-3.6,-4.2,6.35),KEY_POWER,(3.0,5.0),(1,.91,.8)),
        ('Cool_Fill',(4.3,-2.8,4.3),FILL_POWER,(2.3,4.8),(.77,.88,1)),
        ('Strip_Rim',(2.7,3.8,5.5),RIM_POWER,(1.0,5.6),(.86,.93,1))]:
        lamp = bpy.data.lights.new(name,'AREA')
        lamp.shape,lamp.energy,lamp.color = 'RECTANGLE',power,color
        lamp.size,lamp.size_y = size
        aim(place(assign_to_collection(bpy.data.objects.new(name,lamp),7),pos))
    cam = bpy.data.cameras.new('Studio_50mm')
    cam.lens = CAMERA_MM
    scene.camera = assign_to_collection(bpy.data.objects.new('Camera',cam),7)
    scene.camera.location = Vector(target.location)+Vector((.4,-1,.46)).normalized()*(TOTAL*1.95*CAMERA_MM/50)
    aim(scene.camera)

def build():
    setup()
    build_tank_body()
    build_agitator()
    build_support()
    build_piping()
    build_spray_balls()
    build_ladder()
    setup_studio_lighting()
    for i in (1,2):
        collections[i].hide_viewport = collections[i].hide_render = HIDE_SKINS
    bpy.context.view_layer.update()
    print('TKN mixer built:',len(scene.objects),'objects, overall height',round(TOTAL,3),'m')

if __name__ == '__main__':
    build()
