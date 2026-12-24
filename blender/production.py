"""TKN production assets. Build with Blender --background --factory-startup --python-exit-code 1 --python blender/production.py.
Dimensions in metres. Layout helpers take web coordinates (X, height, depth).
Each named assembly has an independent pivot for animation in Three.js.
"""
import bpy, math, struct, json
from pathlib import Path
from math import sin, cos, pi
from mathutils import Vector, Matrix

here = Path(__file__).resolve().parent
project = here.parent
if not bpy.app.background:
    raise RuntimeError("Run the generator from the project root in Blender background mode.")
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.unit_settings.system = 'METRIC'
scene.name = 'TKN | Beverage production'
def xyz(p):
    return Vector((p[0], -p[2], p[1]))

def linear(v):
    v /= 255
    return ((v+.055)/1.055)**2.4 if v>.04045 else v/12.92

palette = {}
def material(key, color, kind='paint', rough=.38):
    mat = bpy.data.materials.new(key)
    if bpy.app.version<(5,0,0):mat.use_nodes=True
    rgba = tuple(linear(b) for b in bytes.fromhex(color))+(1.,)
    mat.diffuse_color = rgba
    shader = mat.node_tree.nodes.get('Principled BSDF')
    shader.inputs['Base Color'].default_value = rgba
    shader.inputs['Roughness'].default_value = rough
    if kind=='inox':
        shader.inputs['Metallic'].default_value = .76
    if kind=='glass':
        shader.inputs['Alpha'].default_value = .16
        mat.diffuse_color = rgba[:3]+(.16,)
    if kind=='lit':
        shader.inputs['Emission Color'].default_value = rgba
        shader.inputs['Emission Strength'].default_value = 1.8
    palette[key]=(mat,kind,'#'+color)
    return key

steel = material('Satin stainless','dfe5e8','inox',.27)
cast = material('Brushed casing','9baab3','inox',.39)
bright = material('Polished collar','ffffff','inox',.19)
dark = material('Graphite','21303c')
black = material('EPDM','101924')
gray = material('Slate','506575')
ivory = material('Warm ceramic','e5e3dd')
white = material('Soft white','f6f8f9')
ash = material('Acoustic ash','dbb789')
oak = material('Walnut reveal','956645')
tile = material('Raised floor','b7b7b4')
teal = material('Product teal','038b92')
amber = material('Return amber','f8a333')
yellow = material('Robot enamel','ffc01b',rough=.23)
blue = material('Isolation blue','286cb5')
red = material('Stop','ce3128')
glazing = material('Safety glazing','b3dbe9','glass',.09)
cove = material('Cove light','fff2d6','lit')
green = material('Run lamp','37e3a0','lit')
heat = material('Heater lamp','ff9945','lit')
aqua = material('Panel indicator','75e5ff','lit')
X,Y,Z=Vector((1,0,0)),Vector((0,1,0)),Vector((0,0,1))
sides=(-1,1)
groups={}
objects=[]
def group(key,title,origin=(0,0,0)):
    global collection,root,batch
    batch=key
    collection=bpy.data.collections.new(title)
    scene.collection.children.link(collection)
    root=bpy.data.objects.new(title+' | pivot',None)
    root.empty_display_size=.16
    root.location=xyz(origin)
    collection.objects.link(root)
    groups[key]=root
    return root

def mesh(name,vs,faces,mat,center=(0,0,0),bevel=0,smooth=()):
    data=bpy.data.meshes.new(name)
    data.from_pydata([xyz(p) for p in vs],[],faces)
    data.materials.append(palette[mat][0])
    for n in smooth:data.polygons[n].use_smooth=True
    obj=bpy.data.objects.new(name,data)
    collection.objects.link(obj)
    obj.parent=root
    obj.location=xyz(center)
    if bevel:
        b=obj.modifiers.new('Edge radius','BEVEL')
        b.width=bevel
        b.segments=2
        b.limit_method='ANGLE'
        b.harden_normals=True
    if batch:objects.append((batch,obj,mat))
    return obj

def box(name,p,d,mat=steel,b=0):
    x,y,z=[v*.5 for v in d]
    vs=[(i*x,j*y,k*z) for k in sides for j in sides for i in sides]
    return mesh(name,vs,[(0,2,3,1),(4,5,7,6),(0,1,5,4),(2,6,7,3),(0,4,6,2),(1,3,7,5)],mat,p,b)

def rod(name,a,b,r,mat=steel,n=12,r2=None):
    a,b=Vector(a),Vector(b)
    d=b-a
    assert d.length>1e-6,name
    u=d.orthogonal().normalized()
    v=d.normalized().cross(u)
    vs=[p+rad*(u*cos(j*2*pi/n)+v*sin(j*2*pi/n)) for p,rad in [(-d/2,r),(d/2,r if r2 is None else r2)] for j in range(n)]
    faces=[(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)]
    faces.extend([list(reversed(range(n))),list(range(n,2*n))])
    return mesh(name,vs,faces,mat,(a+b)*.5,smooth=range(n))

def cyl(name,p,r,length,mat=steel,axis=Y,n=16):
    return rod(name,Vector(p)-axis*length/2,Vector(p)+axis*length/2,r,mat,n)

def sweep(name,points,r,mat=steel,bend=.13,n=12):
    # Tangent circular fillets and parallel-transported rings keep elbow bores round.
    pts=list(map(Vector,points))
    curve=[pts[0]]
    for a,b,c in zip(pts,pts[1:],pts[2:]):
        v,w=a-b,c-b
        L=min(bend,v.length*.45,w.length*.45)
        v.normalize(); w.normalize()
        angle=v.angle(w)
        if abs(angle-pi)<1e-5:continue
        center=b+(v+w).normalized()*(L/math.cos(angle/2))
        start=b+v*L-center
        spin=w.cross(v).normalized()
        for i in range(7):
            curve.append(center+Matrix.Rotation((pi-angle)*i/6,3,spin)@start)
    curve.append(pts[-1])
    dirs=[(b-a).normalized() for a,b in zip(curve,curve[1:])]
    u=dirs[0].orthogonal().normalized()
    vs=[]; faces=[]
    for j,p in enumerate(curve):
        d=(dirs[max(0,j-1)]+dirs[min(j,len(dirs)-1)]).normalized()
        u=(u-d*u.dot(d)).normalized()
        v=d.cross(u)
        for k in range(n):
            vs.append(p+r*(u*cos(2*pi*k/n)+v*sin(2*pi*k/n)))
            if j:
                a=(j-1)*n+k
                b=(j-1)*n+(k+1)%n
                faces.append((a,b,b+n,a+n))
    return mesh(name,vs,faces,mat,smooth=range(len(faces)))

def collar(p,axis,r,color=dark):
    cyl('Clamp seal',p,r*1.35,.033,color,axis)
    for s in sides:cyl('Sanitary ferrule',Vector(p)+s*.024*axis,r*1.52,.026,bright,axis)
    box('Clamp latch',Vector(p)+axis.orthogonal().normalized()*r*1.43,(.057,.05,.056),cast)

def valve(p,axis,r,c):
    p=Vector(p)
    cyl('Butterfly valve',p,r*1.78,.178,cast,axis)
    for s in sides:collar(p+s*.107*axis,axis,r)
    cyl('Valve stem',p+Y*.168,.035,.307,bright)
    cyl('Actuator',p+Y*.334,.087,.222,c)
    cyl('Position cap',p+Y*.458,.089,.036,dark)
    box('Valve position',p+Y*.49,(.123,.03,.048),c)

def gauge(x,y,z,needle=True):
    cyl('Gauge stem',(x,y-.141,z),.022,.248)
    cyl('Manometer rim',(x,y,z),.133,.083,dark,Z,24)
    cyl('Dial',(x,y,z+.045),.113,.013,white,Z,24)
    if needle:rod('Dial needle',(x-.017,y-.02,z+.056),(x+.055,y+.067,z+.056),.007,red,8)
    for i in range(7):
        a=i*pi/6
        cyl('Dial tick',(x+.091*cos(a),y+.091*sin(a),z+.058),.007,.009,black,Z,6)

def piping():
    group('headers','M01 | Tank branches and twin headers',(-9,0,0))
    for s,h,color in [(-1,3.52,teal),(1,3.96,amber)]:
        run=7.74+s*.263
        z=1.36+s*.257
        # Connect to the two inlet elbows crossing the wall at X=9.
        sweep('Product' if s<0 else 'CIP return',
              [(-8.28,h,-4.5),(run,h,-4.5),(run,h,z),(run,3.246,z),(9,3.246,z)],.082,steel,.19,16)
        cyl('Blind end',(-8.28,h,-4.5),.114,.068,bright,X)
        for x in [-7.75,-4.57,-.88,2.27,4.63,6.99]:
            collar((x,h,-4.5),X,.082)
            cyl('Circuit ID',(x+.176,h,-4.5),.084,.162,color,X)
        for zi in [-3.21,-1.38,.71]:
            collar((run,h,zi),Z,.082)
            cyl('Circuit ID',(run,h,zi+.129),.087,.132,color,Z)
        valve((8.45,3.246,z),X,.064,color)
        for x in [-6.42,-2.76]:
            for depth in [-2.69,1.69]:
                # Mixer project DECK .042 above 3.65, nozzle .42 higher, plus .006 pad.
                u=x+s*.47
                start=depth-.80
                t=depth-1.27
                lane=x+s*1.515 if depth>0 else u
                pts=[(u,4.118,start),(u,4.118,t),(u,h,t)]
                if lane!=u:pts.append((lane,h,t))
                pts.append((lane,h,-4.50))
                sweep('Tank branch',pts,.049,steel,.105)
                collar((u,4.118,start-.163),Z,.049,color)
                cyl('Tank line band',(u,4.118,start-.265),.052,.093,color,Z)
                if depth>0:
                    valve((lane,h,-1.08),Z,.049,color)
                    for q in [-2.04,-3.49]:collar((lane,h,q),Z,.049,color)
    for x in [-8.04,-4.43,-.59,3.03,7.29]:
        box('Pipe rack',(x,2.06,-4.871),(.081,4.12,.086),cast)
        for y in [3.398,3.838]:
            box('Pipe shoe',(x,y,-4.615),(.126,.074,.601),cast)
            cyl('Pipe band',(x,y+.122,-4.5),.108,.067,cast,X)
    # Separate utility take-offs for the jacket ports, with paired supply and return.
    for x in [-6.42,-2.76]:
        for h,dir in [(1.366,-1),(3.351,1)]:
            lane=x+1.41
            rod('Rear jacket tee',(x+1.31,h,-2.69),(lane,h,-2.69),.038)
            path=[(x+1.31,h,1.69),(lane,h,1.69),(lane,h,-4.13)]
            if dir>0:path.append((lane+.17,h,-4.13))
            sweep('Jacket rail',path+[(path[-1][0],.04,-4.13)],.038,steel,.089)
            for depth in [-2.69,1.69]:collar((lane,h,depth-.155),Z,.038,blue)
            for q in [.19,-3.4]:cyl('Utility band',(lane,h,q),.041,.149,blue,Z)
    group('pumps','M02 | Transfer pump skids',(-9,0,0))
    for i,x in enumerate([1.372,3.595,5.773]):
        z=-3.36
        box('Pump sole plate',(x,.158,z),(1.958,.193,1.206),cast,.025)
        for k in sides:
            box('Skid runner',(x,.068,z+k*.461),(1.825,.101,.112),dark)
            box('Motor foot',(x-.287,.336,z+k*.174),(.786,.17,.109),steel)
        cyl('Motor',(x-.296,.652,z),.274,.913,teal,X,24)
        for j in range(14):
            a=2*pi*j/14
            cyl('Cooling fin',(x-.286,.652+.27*cos(a),z+.27*sin(a)),.023,.78,cast,X,6)
        cyl('Coupling',(x+.21,.652,z),.152,.239,dark,X)
        cyl('Pump volute',(x+.503,.652,z),.369,.418,bright,X,24)
        cyl('Pump cap',(x+.723,.652,z),.274,.06,cast,X)
        box('Motor wiring',(x-.296,.972,z),(.288,.165,.274),dark,.019)
        for s in sides:
            px=x+(.503 if s<0 else .884)
            y=3.52 if s<0 else 3.96
            pts=[(px,.916,z)] if s<0 else [(x+.724,.652,z),(px,.652,z)]
            pts.extend([(px,y,z),(px,y,-4.50)])
            sweep('Skid riser',pts,.063,steel,.145)
            for h in [1.22,1.887,2.878]:
                collar((px,h,z),Y,.063)
            cyl('Riser band',(px,2.717,z),.065,.19,teal if s<0 else amber)
        rod('Gauge take-off',(x+.503,1.432,z),(x+.503,1.432,z+.148),.029)
        gauge(x+.503,1.647,z+.148)
        box('VFD panel',(x-.575,1.353,z-.35),(.468,.675,.279),cast,.021)
        box('VFD readout',(x-.575,1.472,z-.204),(.31,.15,.026),dark)
        box('Run',(x-.575,1.469,z-.185),(.236,.072,.014),green)
        cyl('Panel stand',(x-.575,.629,z-.35),.045,.819)

def scada():
    group('scada','S01 | SCADA control room',(-5.111,0,.658))
    box('Plinth',(0,.069,0),(6.27,.138,4.625),cast,.016)
    for i in range(8):
        for j in range(6):
            box('Access tile',((i-3.5)*.772,.143,(j-2.5)*.76),(.766,.014,.755),tile)
    box('Display wall',(0,1.76,-2.23),(6.22,3.22,.14),ivory)
    box('Acoustic partition',(3.03,1.76,0),(.14,3.22,4.4),ivory)
    box('Window sill',(-3.03,.53,0),(.14,.76,4.4),ivory)
    box('Window head',(-3.03,3.2,0),(.14,.34,4.4),oak)
    box('Insulated glass',(-3.03,1.97,0),(.043,2.126,4.38),glazing)
    for z in [-2.13,2.15]:
        box('Jamb',(-3.03,1.97,z),(.153,2.151,.109),steel)
    for y in [.91,3.02]:
        box('Window reveal',(-3.03,y,0),(.181,.065,4.399),bright,.009)
    for i in range(15):box('Oak fins',(2.922,1.76,.62+i*.108),(.072,3.22,.076),ash)
    box('SCADA nameplate',(2.875,2.2,.68),(.055,.56,2.26),white,.013)
    for s in sides:
        for i in range(4):box('Acoustic battens',(s*(2.58+.11*i),1.76,-2.13),(.075,3.2,.07),ash)
        box('Cove pelmet',(s*2.911,3.333,0),(.169,.107,4.427),ivory,.015)
        box('Linear LED',(s*2.821,3.316,0),(.026,.052,4.347),cove)
        box('Skirting',(s*2.934,.209,0),(.049,.122,4.391),cast)
    box('Cove return',(0,3.337,-2.065),(5.801,.086,.143),cove)
    box('Overview bezel',(0,2.33,-2.09),(5.06,1.341,.064),black,.014)
    # A bent slab, the edge band and the recessed service panel share a profile.
    def console(name,y,h,front,back,mat):
        vs=[];faces=[]
        for j in range(33):
            x=2.682*(j/16-1)
            curve=.252*(x/2.682)**2
            vs.extend((x,y+dy,curve+z) for dy,z in [(0,back),(h,back),(h,front),(0,front)])
            if j:
                for k in range(4):
                    a=(j-1)*4+k;b=(j-1)*4+(k+1)%4
                    faces.append((a,b,b+4,a+4))
        mesh(name,vs,faces+[(3,2,1,0),(128,129,130,131)],mat,bevel=.008)
    console('Curved operator worktop',.937,.084,-.063,-1.152,ivory)
    console('Pencil edge',.921,.023,-.066,-1.133,cast)
    console('Service enclosure',.19,.731,-.88,-1.018,tile)
    for s in sides:
        box('Service pedestal',(s*2.552,.543,-.414),(.17,.759,.956),ivory,.026)
        box('Toe kick',(s*2.552,.19,-.414),(.134,.085,.868),dark)
        yaw=-s*.1
        def desk(x,y,z):
            return (s*1.32+cos(yaw)*x+sin(yaw)*z,y,-.5-sin(yaw)*x+cos(yaw)*z)
        def aligned(name,x,y,z,w,h,d,mat,b=0,tilt=0):
            obj=box(name,desk(x,y,z),(w,h,d),mat,b)
            obj.rotation_euler=(tilt,0,yaw)
        for j in sides:
            x=.592*j
            h=1.095*([87/187,104/181,105/179,89/194][s+1+(j+1)//2])
            aligned('Monitor housing',x,1.43,-.21,1.155,h+.06,.064,black,.012,-.18)
            aligned('VESA mount',x,1.213,-.29,.079,.351,.09,cast)
            aligned('Stand',x,1.038,-.25,.382,.031,.214,dark,.013)
        aligned('Keyboard',0,1.042,.278,.805,.041,.276,dark,.016)
        for i in range(5):
            for j in range(15):
                aligned('Key',(j-7)*.049,1.068,.181+.046*i,.044,.012,.039,gray)
        aligned('Mouse',.556,1.058,.265,.12,.077,.189,black,.031)
        # Five twin-wheel casters, padded shell, adjustable arms and a curved mesh back.
        def seat(x,y,z):return desk(x,y+.15,z+1.26)
        for i in range(5):
            a=i*2*pi/5
            dx,dz=.394*cos(a),.394*sin(a)
            rod('Chair spoke',seat(0,.162,0),seat(dx,.103,dz),.026,cast,8)
            for k in sides:
                cyl('Caster',seat(dx+k*.024*sin(a),.063,dz-k*.024*cos(a)),.061,.031,dark,Vector((sin(a-yaw),0,-cos(a-yaw))),12)
        cyl('Gas spring',seat(0,.29,0),.066,.383,bright)
        cyl('Sleeve',seat(0,.383,0),.089,.208,dark)
        aligned('Seat cushion',0,.666,1.26,.773,.176,.721,dark,.082)
        for k in sides:
            rod('Back upright',seat(k*.306,.49,.287),seat(k*.355,1.43,.49),.037,black)
            rod('Arm support',seat(k*.267,.467,-.05),seat(k*.432,.812,-.05),.033,cast)
            aligned('Arm pad',k*.433,1.002,1.207,.11,.077,.47,black,.035)
        for i in range(18):
            u=i/17
            width=.31+.046*u
            depth=.31+.168*u-.053*sin(pi*u)
            y=.636+.787*u
            rod('Mesh rib',seat(-width,y,depth),seat(width,y,depth),.0225,gray,8)
        for y,w,d in [(.641,.32,.312),(1.421,.362,.485)]:
            rod('Back frame',seat(-w,y,d),seat(w,y,d),.043,black)
        aligned('Lumbar support',0,1.031,1.641,.649,.129,.092,black,.028)
    # The native file embeds the same image as the app's five screen faces.
    im=bpy.data.images.load(str(project/'TKN-SCADA-Control-Room.png'))
    im.pack()
    shader=bpy.data.materials.new('SCADA | RTD overview')
    if bpy.app.version<(5,0,0):shader.use_nodes=True
    nt=shader.node_tree
    img=nt.nodes.new('ShaderNodeTexImage');img.image=im
    em=nt.nodes.new('ShaderNodeEmission')
    nt.links.new(img.outputs['Color'],em.inputs['Color'])
    nt.links.new(em.outputs[0],nt.nodes['Material Output'].inputs[0])
    def face(x,y,z,w,rect,yaw=0,tilt=0):
        l,t,r,b=rect
        h=w*(b-t)/(r-l)
        ob=mesh('HMI | native',[(a*w/2,j*h/2,.034) for a,j in [(-1,-1),(1,-1),(1,1),(-1,1)]],[(0,1,2,3)],white,(x,y,z))
        objects.pop()
        ob.rotation_euler=(-tilt,0,yaw)
        ob.data.materials[0]=shader
        uv=ob.data.uv_layers.new()
        for i,(u,v) in enumerate([(l,b),(r,b),(r,t),(l,t)]):uv.data[i].uv=(u/1672,1-v/941)
    face(0,2.33,-2.09,5,(376,176,1438,448))
    rects=[(430,505,617,592),(634,504,815,608),(955,503,1134,608),(1158,503,1352,592)]
    for s in sides:
        yaw=-s*.1
        for j in sides:face(*desk(.592*j,1.43,-.21),1.095,rects[s+1+(j+1)//2],yaw,.18)

def filler_transfers():
    # Belt ends meet the filler deck and the wider collator belt at 960 mm.
    for key,label,a,b in [('infeed','Infeed',-8.77,-7.72),('outfeed','Outfeed',-5.5,-4.39)]:
        group(key,'P01 | '+label+' conveyor',(9+(a+b)/2,0,1.36))
        w=b-a
        box('Chain bed',(0,.829,0),(w-.04,.123,.646),cast,.012)
        for s in sides:
            z=s*.36
            box('Folded side rail',(0,.852,z),(w-.012,.205,.05),steel,.011)
            box('Wear strip',(0,1.109,s*.295),(w,.058,.032),teal,.006)
            box('Lane chain',(0,.926,s*.161),(w-.126,.056,.312),teal,.009)
            cyl('Return drum',(s*(w/2-.063),.897,0),.061,.663,bright,Z,24)
            for t in sides:
                x=t*(w/2-.161)
                box('Leg',(x,.447,z),(.068,.647,.063),cast,.008)
                cyl('Levelling stud',(x,.112,z),.024,.142,bright)
                cyl('Foot',(x,.055,z),.073,.064,black)
                box('Adjuster',(x,.961,z),(.078,.334,.052),steel)
                box('Guide clamp',(x,1.11,s*.334),(.094,.073,.074),dark,.009)
                cyl('Hex bolt',(x,.839,s*.392),.026,.023,cast,Z,6)
            box('Tie bar',(0,.359,z),(w-.317,.062,.054),cast)
        box('Lane divider',(0,1.076,0),(w,.127,.015),steel)
        box('Gearbox',(.155,.673,-.329),(.221,.222,.19),cast,.024)
        cyl('Drive motor',(-.104,.671,-.344),.114,.343,teal,X,24)
        for j in range(10):
            a=j*pi/5
            cyl('Motor rib',(-.105,.671+.111*cos(a),-.344+.111*sin(a)),.009,.288,cast,X,6)
        cyl('Motor end',(-.287,.671,-.344),.113,.049,dark,X)
        # The inlet print head covers the centre of the front rail.
        if key=='outfeed':
            box('Direction plate',(0,.848,.393),(.636,.138,.013),dark,.006)
        for s in sides:
            # End bearings on the outside of the rail, clear of the guide posts.
            x=s*(w/2-.063)
            cyl('Drum bearing',(x,.897,.394),.055,.024,cast,Z)
            cyl('Bearing cap',(x,.897,.413),.032,.017,dark,Z,8)
            cyl('Spindle',(x,.897,.425),.015,.009,bright,Z)

def date_coders():
    for key,tag,x in [('bottleCoder','Bottle',-8.24),('cartonCoder','Carton',4.15)]:
        group(key,('DC 01' if key=='bottleCoder' else 'DC 02')+' | '+tag+' date coder',(9+x,0,1.36))
        # Operator panel below the sightline to the product.
        box('Base',(0,.067,.877),(.531,.072,.419),cast,.022)
        box('Pedestal',(0,.23,.877),(.111,.337,.122),steel,.012)
        box('Sign bracket',(0,.218,.99),(.089,.085,.116),cast,.01)
        box('Direction plate',(0,.218,1.056),(.61,.157,.025),dark,.009)
        for s in sides:
            cyl('Sign fastener',(s*.278,.218,1.072),.011,.009,steel,Z,6)
        box('Ink cabinet',(0,.61,.877),(.618,.566,.359),steel,.036)
        box('Control fascia',(0,.625,1.056),(.566,.462,.043),dark,.02)
        box('Teal bezel',(0,.653,1.08),(.515,.31,.015),teal,.007)
        box('LCD',(0,.654,1.09),(.475,.276,.008),black)
        for j,m in enumerate([green,gray,gray,amber]):
            cyl('Key',(-.198+j*.075,.446,1.086),.022,.024,m,Z)
        for j in range(5):box('Vent',(.16,.409+.017*j,1.079),(.133,.009,.009),gray)
        bottle=key=='bottleCoder'
        d,h=(.277,1.316) if bottle else (.389,1.234)
        for s in (sides if bottle else [1]):
            z=s*(d+.264)
            box('Foot clamp',(0,.853,z),(.143,.083,.395),cast,.01)
            cyl('Height adjustment',(0,(h+.964)/2,z),.027,h-.716,bright)
            cyl('Post cap',(0,h+.126,z),.035,.032,dark)
            box('Slide block',(0,h,z),(.128,.137,.102),cast,.009)
            cyl('Lock screw',(.089,h,z),.033,.064,black,X)
            box('Inkjet head',(0,h,s*(d+.133)),(.132,.119,.211),dark,.016)
            box('Nozzle',(0,h,s*(d+.017)),(.083,.074,.034),steel,.005)
            box('Head trim',(0,h,s*(d+.08)),(.136,.123,.031),amber)
            box('Print trigger',(-.162,h-.032,s*(d+.075)),(.066,.072,.125),blue,.009)
            box('Detector bracket',(-.083,h-.065,s*(d+.113)),(.205,.026,.047),cast)
            # Route the far head below the motor and into its own cable gland.
            y=.64 if s>0 else .478
            u=.238*s
            sweep('Ink umbilical',[(0,h+.063,z),(.167*s,h+.205,z),(u,h+.044,z),(u,y,z),(u,y,.714)],.017,black,.092,8)
            cyl('Cable gland',(u,y,.692),.027,.046,cast,Z,8)
        cyl('Status tower',(-.205,.957,.921),.029,.156,dark)
        cyl('Ready',(-.205,1.048,.921),.042,.096,green)
        cyl('Cap',(-.205,1.102,.921),.044,.019,dark)

def packing():
    filler_transfers()
    date_coders()
    # Each static machine is local to the belt centreline.
    for i,(x,w,d,h,key,title) in enumerate([
        (-6.61,2.22,2.02,2.79,'filler','Rotary filling'),
        (-3.39,2,1.91,2.53,'collator','Collation'),
        (-.43,2,1.83,2.15,'sealer','Shrink tunnel'),
        (2.56,2.14,2,2.73,'cartoner','Case former')]):
        group(key,'P0%d | '%(i+1)+title,(9+x,0,1.36))
        box('Recessed plinth',(0,.184,0),(w-.135,.093,d-.14),dark,.018)
        box('Cabinet carcass',(0,.515,0),(w-.043,.632,d-.082),cast,.032)
        box('Drip tray',(0,.848,0),(w+.023,.068,d+.024),bright,.017)
        for s in sides:
            u=s*(w/2-.064)
            box('Brushed access panel',(s*w*.249,.491,d/2-.018),(w*.484,.646,.053),steel,.012)
            box('Inset pull',(s*.109,.528,d/2+.018),(.048,.194,.032),dark,.009)
            for j in range(7):box('Drive ventilation',(u+s*.066,.31+j*.04,-.49),(.035,.019,.54),gray)
            for y in [.267,.731]:
                cyl('Flush latch',(s*(w/2-.153),y,d/2+.019),.026,.023,bright,Z,8)
            box('Door gasket',(0,.49,s*d/2),(.025,.652,.025),dark)
            box('Window sill',(0,.924,s*(d/2-.05)),(w,.085,.104),cast,.008)
            if i!=2:
                box('Transfer window',(u,(1.72+h)/2,0),(.018,h-1.72,d-.18),glazing)
                box('Conveyor portal header',(u,1.72,0),(.069,.056,d-.13),steel)
                for k in sides:
                    box('Side splash shield',(u,1.31,k*(d/4+.257)),(.018,.74,d/2-.637),glazing)
                    box('Guard interlock',(u,1.82,k*(d/2-.147)),(.135,.163,.073),dark,.01)
            for k in sides:
                z=k*(d/2-.06)
                cyl('Rubber isolator',(u,.063,z),.099,.079,dark)
                cyl('Adjustable foot',(u,.123,z),.044,.139,bright)
                box('Guard upright',(u,(h+.859)/2,z),(.098,h-.86,.098),steel,.009)
                for y in [1.059,h-.198]:
                    box('Hinge',(u,y,z),(.152,.083,.146),cast)
                    cyl('Pivot',(u,y,z+k*.077),.023,.118,dark)
            box('Lintel',(0,h-.056,s*(d/2-.051)),(w,.112,.111),steel,.009)
            box('Crossmember',(u,h-.055,0),(.112,.11,d-.143),steel,.009)
            box('Safety glass',(0,(h+.79)/2,s*(d/2-.042)),(w-.126,h-.977,.022),glazing)
            if i in (1,3):
                box('Split sash',(0,(h+.79)/2,s*d/2),(.026,h-.954,.03),cast)
                sweep('Guard pull',[(s*.093,1.711,d/2),(s*.093,1.711,d/2+.091),(s*.093,1.338,d/2+.091),(s*.093,1.338,d/2)],.022,dark,.043,8)
            elif i==2:
                box('Tunnel bulkhead',(u,1.978,0),(.155,.304,d-.154),steel,.023)
                box('Thermal liner',(u,1.732,0),(.106,.123,1.19),dark,.012)
                for lane in sides:
                    for j in range(4):
                        box('Silicone strip curtain',(u,.5*(1.67+.967),lane*(.414+j*.054)),(.035,.703,.052),red)
                for k in sides:box('Heater housing',(u,1.424,k*.717),(.196,1.132,.302),steel,.026)
        box('Task lighting',(0,h-.127,.535),(w*.773,.042,.06),cove)
        if i in (1,3):
            cyl('Tower mount',(.72,h+.136,-.807),.036,.278,dark)
            for j,m in enumerate([green,amber,red]):cyl('Stack light',(.72,h+.303+j*.087,-.807),.058,.077,m)
            cyl('Beacon cap',(.72,h+.525,-.807),.064,.035,dark)
        if i==0:
            for k in range(3):
                z=(k-1)*.216
                sweep('Sanitary return bend',[(-.943,2.58,z),(-.943,3.145,z),(-.352,3.145,z),(-.352,3.018,z)],.035,bright,.083)
                cyl('Tri clamp',(-.943,2.921,z),.065,.04,cast)
            cyl('Rotary table guide',(0,.916,0),.831,.036,steel,Y,48)
            for s in sides:
                box('Inspection latch',(s*.907,1.739,1.008),(.065,.338,.069),dark,.012)
            cyl('Surge bowl',(0,2.862,0),.505,.327,steel,Y,40)
            for y in [2.744,3.029]:cyl('Lid flange',(0,y,0),.531,.056,bright,Y,40)
            for k in range(12):
                a=k*pi/6
                cyl('Lid nut',(.455*cos(a),3.071,.455*sin(a)),.031,.039,cast,Y,6)
            for s in sides:
                z=s*.257
                sweep('Filler feed',[(-2.39,3.246,z),(s*.201,3.246,z),(s*.201,2.998,z)],.061,steel,.128,16)
                collar((-1.681,3.246,z),X,.061,teal if s<0 else amber)
                cyl('Wall penetration',(-2.222,3.246,z),.138,.075,bright,X)
        if i==1:
            for j in range(3):
                z=(j-1)*.245
                cyl('Lane guide shaft',(-.19,2.398,z),.024,1.42,steel,X)
                box('Metering head',(-.54,2.26,z),(.195,.213,.143),cast,.017)
                cyl('Pick spindle',(-.54,2.044,z),.027,.251,bright)
            for j in range(7):
                box('Cable carrier',(.343,2.422-j*.068,-.391),(.12,.062,.124),black,.009)
            for s in sides:
                cyl('Drive guide',(0,2.293,s*.551),.048,1.892,bright,X)
                box('Slide block',(0,2.311,s*.551),(.436,.161,.193),cast,.014)
                cyl('Ram barrel',(s*.538,2.217,0),.091,.364,blue)
                cyl('Piston rod',(s*.538,1.94,0),.039,.269,bright)
                sweep('Pneumatic tube',[(s*.538,2.307,.073),(s*.538,2.307,.442),(.05,2.307,.442)],.022,dark,.087,8)
            box('Pressure bar',(0,1.792,0),(1.571,.12,.633),steel,.025)
            for j in range(5):box('Contact shoe',((j-2)*.293,1.712,0),(.184,.056,.432),black)
        if i==2:
            box('Roof inspection glass',(0,2.148,0),(1.78,.042,1.59),glazing)
            box('Extractor spine',(0,2.158,0),(2.04,.124,.464),steel,.02)
            box('Operator fascia',(0,.823,.964),(2.004,.236,.217),steel,.024)
            cyl('Emergency base',(-.724,.856,1.078),.088,.026,yellow,Z)
            cyl('Mushroom stop',(-.724,.856,1.109),.058,.062,red,Z)
            for s in sides:
                box('Rounded arch',(s*.906,1.988,0),(.229,.432,1.898),steel,.088)
                for k in sides:
                    box('Thermal jamb',(s*.906,1.369,k*.826),(.228,1.034,.244),steel,.037)
                    box('Radiant strip',(s*.772,1.371,k*.646),(.036,.779,.032),heat)
                box('Infrared rail',(0,1.803,s*.645),(1.735,.083,.056),heat)
                cyl('Warning lens',(s*.634,2.287,0),.084,.15,red)
                cyl('Beacon collar',(s*.634,2.226,0),.103,.04,cast)
                box('Exhaust cover',(s*.61,2.147,-.528),(.434,.054,.569),cast,.019)
                for k in range(6):box('Cooling vent',(s*.61,2.176,-.396-k*.061),(.361,.015,.028),dark)
            cyl('Fan shoulder',(0,2.247,0),.212,.094,cast)
            cyl('Fan motor',(0,2.36,0),.134,.201,steel)
            for j in range(12):
                a=j*pi/6
                cyl('Fin',(.137*cos(a),2.36,.137*sin(a)),.015,.175,cast,n=6)
            cyl('Film roll',(0,1.897,-.63),.151,1.367,white,X)
        if i==3:
            for x in [-.82,.82]:
                cyl('Linear slide',(x,2.51,0),.036,1.775,bright,Z)
                for k in sides:
                    box('Recirculating bearing',(x,2.514,k*.486),(.166,.151,.174),steel,.012)
                    cyl('Guide bolt',(x,2.603,k*.486),.029,.036,dark,Y,6)
            for k in sides:
                box('Case squaring shoe',(.605,1.35,k*.437),(.704,.301,.045),steel,.012)
                cyl('Tuck actuator',(.615,1.35,k*.695),.057,.409,cast,Z)
                box('Tape guard',(.331,2.23,k*.182),(.64,.463,.022),glazing)
            for s in sides:
                box('Folding guide',(0,1.756,s*.477),(1.81,.069,.061),bright)
                box('Carton rail',(0,2.482,s*.466),(1.944,.115,.113),cast,.011)
                cyl('Erector post',(s*.555,2.156,.141),.051,.637,steel)
                cyl('Folding roller',(s*.572,1.748,0),.089,.326,dark,Z)
                box('Tape yoke',(.338,2.224,s*.153),(.091,.653,.047),steel)
            box('Taping carriage',(.078,1.871,0),(1.273,.114,.217),cast,.019)
            cyl('Tape spool',(.338,2.217,0),.289,.226,amber,Z,28)
            cyl('Spindle',(.338,2.217,0),.105,.41,cast,Z)
            box('Magazine support',(-.498,1.015,-.709),(.872,.085,.391),cast)
            for k in range(9):box('Carton blank',(-.498,1.421,-.52-.042*k),(.803,.732,.04),ash)
    group('carousel','P01A | Sixteen rotary heads',(2.39,0,1.36))
    cyl('Rotating distributor',(0,2.641,0),.888,.108,bright,Y,40)
    cyl('Manifold',(0,2.389,0),.358,.454,cast,Y,32)
    for i in range(16):
        a=i*pi/8
        x,z=.774*cos(a),.774*sin(a)
        rod('Feed spoke',(x*.42,2.412,z*.42),(x,2.412,z),.037,steel)
        for y,r,l,m in [(2.353,.052,.519,steel),(2.164,.077,.266,cast),(2.032,.081,.058,teal),(1.891,.058,.226,bright),(1.713,.029,.131,steel)]:
            cyl('Filling lance',(x,y,z),r,l,m,n=10)
    group('robot','P05 | Robot foundation',(14.24,0,-.98))
    box('Anchor plate',(0,.101,0),(1.298,.152,1.298),cast,.028)
    box('Pedestal',(0,.443,0),(1.045,.56,1.045),dark,.043)
    cyl('Rotation bearing',(0,.753,0),.557,.147,yellow,Y,32)
    for j in range(8):cyl('Anchor bolt',(.449*cos(j*pi/4),.837,.449*sin(j*pi/4)),.032,.036,cast,n=6)
    shoulder=Vector((14.24,1.23,-.98))
    yaw=-.285
    group('turret','P05A | Waist',shoulder).rotation_euler.z=yaw
    cyl('Turntable',(0,-.247,0),.396,.298,yellow,Y,32)
    box('Servo base',(0,-.111,0),(.583,.399,.627),yellow,.056)
    def link(key,title,start,length,r,pitch):
        pivot=group(key,title,start)
        pivot.rotation_euler=(0,-pitch,yaw)
        rod('Forged arm',(.051,0,0),(length-.056,0,0),r,yellow,20,r*.728)
        for s in sides:
            if key=='upper':
                box('Cast shoulder cheek',(.876,0,s*.171),(1.515,.405,.095),yellow,.045)
                box('Motor cooling grille',(.241,.011,s*.272),(.33,.231,.041),black,.015)
                for j in range(5):box('Motor fin',(.241,.039*j-.067,s*.296),(.284,.016,.022),gray)
            else:
                cyl('Forearm drive collar',(.442,0,0),.186,.052,cast,X,24)
                cyl('Servo cap',(.029,0,s*.294),.093,.065,red,Z)
            box('Stiffener',(length*.461,0,s*r*.714),(length*.842,r*.822,r*.263),yellow,.024)
            box('Service inset',(length*.512,0,s*r*.861),(length*.399,.043,.011),dark)
            for j in range(8):
                a=j*pi/4
                cyl('Cover bolt',(r*.852*cos(a),r*.852*sin(a),s*(r+.104)),.018,.032,bright,Z,6)
        cyl('Axis housing',(0,0,0),r*1.372,2*r+.144,yellow,Z,28)
        cyl('Reduction gear',(0,0,0),r*1.068,2*r+.211,dark,Z,24)
        cyl('Servo hub',(0,0,0),r*.602,2*r+.224,cast,Z,24)
        sweep('Arm harness',[(.109,.067,0),(.109,r+.19,0),(length*.854,r+.19,0),(length*.854,.076,0)],.038,black,.134,8)
        for k in [.33,.666]:box('Harness restraint',(length*k,r+.089,0),(.061,.254,.114),dark,.014)
        return start+Vector((cos(pitch)*cos(yaw),sin(pitch),-cos(pitch)*sin(yaw)))*length
    elbow=link('upper','P05B | Shoulder',shoulder,1.91,.236,1.319)
    wrist=link('fore','P05C | Elbow',elbow,1.97,.179,-.44)
    cyl('Forearm gearbox',(1.38,0,0),.216,.428,yellow,X,24)
    cyl('Roll bearing',(1.603,0,0),.203,.067,dark,X)
    pivot=group('wrist','P05D | Wrist',wrist)
    pivot.rotation_euler=(0,.44,yaw)
    cyl('Wrist',(0,0,0),.241,.457,yellow,Z,24)
    cyl('Pitch gear',(0,0,0),.159,.493,dark,Z,24)
    group('vacuum','P05E | Vacuum tool',wrist)
    for y,r,h,m in [(-.218,.151,.228,dark),(-.283,.177,.072,yellow),(-.344,.18,.071,bright)]:
        cyl('Tool adapter',(0,y,0),r,h,m)
    box('Vacuum manifold',(0,-.398,0),(.763,.064,.566),cast,.014)
    for side in sides:
        cyl('Tool beam',(0,-.362,side*.176),.023,.836,bright,X)
        box('Gripper stop',(side*.376,-.423,0),(.034,.091,.559),steel)
    for s in sides:
        for k in sides:
            x,z=.28*s,.171*k
            rod('Vacuum cup',(x,-.445,z),(x,-.529,z),.04,dark,12,.092)
            cyl('Plunger',(x,-.406,z),.041,.169,bright)
            sweep('Air hose',[(0,-.328,0),(x,-.328,0),(x,-.328,z),(x,-.372,z)],.012,blue,.037,6)

def lettering(body,p,size,mat=dark,yaw=0):
    data=bpy.data.curves.new(body,'FONT')
    data.body=body;data.size=size;data.align_x='CENTER';data.align_y='CENTER'
    data.extrude=.003;data.materials.append(palette[mat][0])
    obj=bpy.data.objects.new(body,data)
    collection.objects.link(obj);obj.location=xyz(p)
    obj.rotation_euler=(pi/2,0,yaw)

def native_studio():
    # The web engine supplies its own moving stock, conveyor and room shell.
    group(None,'Studio | Process hall and line context')
    box('Epoxy floor',(0,-.099,0),(36,.195,10.6),tile)
    box('Hall panels',(0,2.61,-5.2),(36,5.22,.16),white)
    lettering('TKN BEVERAGE FACTORY',(8.52,4.16,-5.097),.636)
    lettering('AUTOMATED BEVERAGE PACKING LINE',(8.52,3.61,-5.097),.268)
    lettering('TKN Beverage Factory -',(-2.275,2.309,1.338),.167,dark,-pi/2)
    lettering('SCADA Control Room',(-2.275,2.09,1.338),.167,dark,-pi/2)
    for x in [-17.72,-9.14,-.268,4.681,12.481,17.714]:
        box('Portal column',(x,2.586,-5.05),(.15,5.17,.131),cast)
    box('Portal header',(0,5.191,-5.064),(36,.207,.36),cast)
    for x in [2.27,14.78]:
        box('Duct',(x,4.368,-4.868),(4.318,.392,.365),steel)
        for k in range(4):
            box('Diffuser',(x+1.01*(k-1.5),4.363,-4.672),(.454,.178,.03),cast)
        box('LED',(x,3.908,-4.835),(4.081,.05,.088),cove)
    for x in [.11,4.681,12.481,17.714]:
        for y in [5.06,5.265]:box('I beam flange',(x,y,-2.32),(.24,.038,5.55),cast)
        box('I beam web',(x,5.16,-2.32),(.041,.193,5.55),steel)
    for z in [.34,.63]:box('Cable tray',(7.3,4.91,z),(14.4,.083,.043),cast)
    for j in range(77):box('Tray rung',(.14+j*.188,4.913,.485),(.029,.03,.29),steel)
    for x in [1.11,6.65,13.82]:
        for h in [.43,.883]:cyl('Aisle rail',(x+1.42,h,4.966),.024,2.84,steel,X)
        for j in range(3):
            cyl('Rail post',(x+1.42*j,.45,4.966),.026,.9,steel)
            cyl('Post base',(x+1.42*j,.034,4.966),.082,.058,cast)
    box('Walkway',(8.91,.009,4.968),(17.65,.009,.06),yellow)
    for x in [4.03,7.08,10.11]:
        for j in range(6):rod('Diagonal hatch',(x-.53+j*.147,.015,2.645),(x-.196+j*.147,.015,3.109),.022,yellow,6)
    for x,z in [(7.6,-3.91),(8.81,-3.91),(10.83,2.988)]:
        for k in sides:box('Pallet stringer',(x+k*.394,.079,z),(.11,.156,.899),oak)
        box('Deck',(x,.173,z),(1.094,.055,.93),ash)
        for j in range(22):box('Flat case stock',(x,.225+j*.046,z),(.94,.043,.82),ash,.005)
        for k in sides:box('Bundle strap',(x+k*.24,.71,z),(.017,1.022,.832),oak)
    for i,(x,label) in enumerate([(2.39,'FILLING'),(5.61,'PACKING'),(8.57,'SEALING'),(11.56,'CARTONING'),(15.54,'ROBOTIC')]):
        z=-1.71 if i==4 else .48
        box('Station board',(x,3.922,z),(2.338,.579,.064),white,.016)
        box('Station frame',(x,3.922,z-.036),(2.39,.632,.053),cast)
        lettering('0%d'%(i+1),(x-.776,3.922,z+.037),.435,blue)
        lettering(label,(x+.28,4.046,z+.037),.219)
        lettering('PALLETIZER' if i==4 else 'MACHINE',(x+.28,3.811,z+.037),.219)
        for s in sides:rod('Suspension',(x+.814*s,4.2,z),(x+.814*s,4.81,z),.014,cast)
        box('Luminaire',(x,4.815,z),(2.18,.093,.308),steel)
        box('Task light',(x,4.751,z),(2.058,.039,.25),cove)
    box('Filler transfer',(2.39,.919,1.36),(2.22,.077,.647),teal)
    box('Packing belt',(8.62,.91,1.36),(8.02,.085,.957),teal)
    for j in range(16):cyl('Case roller',(12.739+j*.152,.917,1.36),.043,.958,steel,Z)
    lettering('OUTFEED  >',(4.055,.85,1.762),.082,white)
    for x in (.755,4.055):
        for k in sides:
            for j in range(7):box('Chain link',(x+(j-3)*.136,.956,1.36+k*.161),(.012,.006,.3),cast)
    from datetime import date
    stamp=date.today().isoformat()
    for x,key,label in [(.76,'DC 01','INFEED  >'),(13.15,'DC 02','CASE OUT  >')]:
        lettering(label,(x,.218,2.432),.078,white)
        lettering(key+'  /  DATE',(x,.713,2.459),.058,aqua)
        lettering(stamp,(x,.602,2.459),.074,white)
    for k in sides:
        box('Belt rail',(9.872,.817,1.36+k*.539),(10.524,.203,.088),steel)
        for j in range(8):box('Rail post',(4.816+j*1.44,.403,1.36+k*.521),(.076,.806,.076),cast)
        box('Aisle marking',(8.16,.007,1.36+k*1.748),(15.914,.009,.063),yellow)
    pet=material('Blue PET','a6d4ed','glass',.23)
    palette[pet][0].node_tree.nodes['Principled BSDF'].inputs['Alpha'].default_value=.47
    for x in [.465,1.062,1.659,2.256,2.853,3.45,4.047,4.644,5.251,6.44,7.49,8.53,9.61,10.67]:
        for j in range(1 if x<5 else 3):
            for k in sides:
                u=x+j*.257; z=1.36+k*.136
                cyl('PET',(u,1.198,z),.113,.459,pet)
                rod('Bottle shoulder',(u,1.422,z),(u,1.499,z),.11,pet,12,.055)
                cyl('Bottle neck',(u,1.516,z),.052,.051,pet)
                cyl('Neck ring',(u,1.507,z),.062,.015,white)
                if u<2.39:
                    for h in [1.008,1.04,1.378]:cyl('PET rib',(u,h,z),.117,.014,pet)
                if u>2.39:
                    cyl('Label',(u,1.166,z),.115,.127,teal)
                    cyl('Cap',(u,1.529,z),.055,.067,blue)
                if u>.76:lettering(stamp,(u,1.316,z+.115),.022)
    for x in (13.433,14.649):
        box('Case',(x,1.299,1.36),(.928,.667,.729),ash,.014)
        box('Tape',(x,1.301,1.36),(.935,.673,.115),oak)
        lettering(stamp,(x,1.234,1.728),.069)
    for x,y in [(3.21,1.677),(6.476,1.677),(8.88,.704),(12.324,.676)]:
        box('HMI housing',(x,y,2.55),(.634,.538,.137),cast,.018)
        box('HMI',(x,y+.052,2.626),(.47,.319,.027),dark)
        for j in range(3):
            box('Display panel',(x+(j-1)*.136,y+.055,2.646),(.112,.198,.01),aqua)
            cyl('HMI control',(x+(j-1)*.176,y-.171,2.645),.044,.047,[green,dark,red][j],Z)
        cyl('HMI support',(x,y-.47,2.534),.037,.523)
    for x in [13.366,17.244]:
        for z in [-1.96,.572]:box('Safety fence',(x,1.32,z),(.104,2.616,.109),yellow)
        for j in range(22):box('Mesh',(x,1.344,j*.116-1.921),(.016,2.42,.016),dark)
        for j in range(20):box('Mesh',(x,j*.124+.174,-.684),(.016,.016,2.533),dark)
    for j in range(7):box('Pallet board',(16.088,.16,-.56+(j-3)*.236),(2,.14,.17),oak)
    for j in range(8):
        x,y,z=16.088+(j%2-.5)*.96,.566+(j//4)*.67,-.56+((j//2)%2-.5)*.76
        box('Case',(x,y,z),(.928,.667,.729),ash,.009)
        box('Kraft tape',(x,y,z),(.104,.671,.733),oak)
        for k in range(11):
            box('Case barcode',(x+.227+k*.014,y-.226,z+.367),(.009 if k%3 else .004,.074,.002),dark)
    for j in range(34):
        box('Rear welded mesh',(13.41+j*.114,1.33,-1.96),(.014,2.41,.014),dark)
    for j in range(21):box('Rear wire',(15.3,.124+j*.121,-1.96),(3.88,.013,.013),dark)
    for h in [.133,2.539]:box('Rear guard rail',(15.3,h,-1.96),(3.88,.065,.054),dark)
    for x in [1.04,1.94]:
        box('Double door MCC',(x,1.315,-4.69),(.885,2.523,.737),ivory,.021)
        box('Cabinet lever',(x+.295,1.245,-4.297),(.038,.318,.043),dark)
        for j in range(8):box('Grille',(x,.307+j*.034,-4.317),(.453,.016,.012),gray)
        for j,m in enumerate([red,green,amber]):cyl('Pilot light',(x-.145+j*.131,1.794,-4.297),.029,.053,m,Z)
    tanks=bpy.data.collections.new('Vessel | 6000 L')
    with bpy.data.libraries.load(str(project/'mixer'/'MixingTank_6000L.blend')) as (src,dst):
        dst.collections=[c for c in src.collections if c.startswith(('01_','02_','03_','04_','05_','06_'))]
    for col in dst.collections:tanks.children.link(col)
    for x in [-15.42,-11.76]:
        for z in [-2.69,1.69]:
            inst=bpy.data.objects.new('6000 L vessel',None)
            inst.instance_type='COLLECTION';inst.instance_collection=tanks
            inst.location=xyz((x,.006,z));collection.objects.link(inst)
    scene.world=bpy.data.worlds.new('Soft daylight')
    scene.world.color=(.5,.55,.61)
    backdrop=box('Studio ground',(0,-.228,0),(180,.04,180),white)
    backdrop.visible_shadow=False
    def aim(o,target):
        o.rotation_euler=(xyz(target)-o.location).to_track_quat('-Z','Y').to_euler()
    for x in [-15,-6,3,12]:
        for z,power in [(3.55,916),(-3.24,654)]:
            data=bpy.data.lights.new('Diffuser','AREA')
            data.energy=power;data.shape='RECTANGLE';data.size=6;data.size_y=3
            ob=bpy.data.objects.new('Daylight panel',data)
            collection.objects.link(ob);ob.location=xyz((x,7.2,z))
            aim(ob,(x,0,0))
    def camera(name,p,target,width):
        data=bpy.data.cameras.new(name);ob=bpy.data.objects.new(name,data)
        collection.objects.link(ob);ob.location=xyz(p);aim(ob,target)
        data.type='ORTHO';data.ortho_scale=width;data.clip_end=300
        return ob
    scene.camera=camera('Production floor',(9,24,50),(0,1.51,0),39.2)
    camera('SCADA',(-5.753,5.31,9),(-5.111,1.735,.61),9.56)
    camera('Packing',(17.62,11.51,19.24),(8.62,2.22,.12),22.41)
    camera('Filler',(4.162,4.51,10),(2.409,1.562,1.44),7.386)
    camera('CartonCoder',(15.31,3.26,9),(13.18,1.017,1.54),4.42)
    camera('Piping',(-11.59,19.84,13.26),(-9,2.1,-.721),22.05)
    bpy.context.view_layer.update()
    scene.render.engine='CYCLES'
    scene.cycles.samples=8
    scene.cycles.use_denoising=True
    scene.render.resolution_x=1440;scene.render.resolution_y=810
    scene.render.resolution_percentage=100
    scene.render.image_settings.file_format='PNG'
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type=='VIEW_3D':
                view=area.spaces.active
                view.region_3d.view_location=(0,0,1.98)
                view.region_3d.view_distance=30
                view.region_3d.view_rotation=scene.camera.matrix_world.to_quaternion()
                view.region_3d.view_perspective='ORTHO'
                view.overlay.show_overlays=False
                view.shading.color_type='MATERIAL'
                view.shading.show_cavity=True

def export_web(filename='production.bin'):
    # Flatten bevels and bake transforms relative to each assembly pivot.
    # Positions are half-millimetre fixed point, normals snorm8, palette index u8.
    deps=bpy.context.evaluated_depsgraph_get()
    buckets={}
    for key,ob,mat in objects:
        kind=palette[mat][1]
        batch=buckets.setdefault((key,kind),[({},[])])
        obj=ob.evaluated_get(deps)
        data=obj.data
        data.calc_loop_triangles()
        matrix=obj.matrix_local
        normal_matrix=matrix.to_3x3()
        vertices,indices=batch[-1]
        if len(vertices)+len(data.loops)>65534:
            vertices,indices={},[]
            batch.append((vertices,indices))
        tint=list(palette).index(mat)
        normals=data.corner_normals
        points=data.vertices
        lookup=[]
        for k,loop in enumerate(data.loops):
            p=matrix@points[loop.vertex_index].co
            n=normal_matrix@normals[k].vector
            v=(round(p.x*2000),round(p.z*2000),round(-p.y*2000),round(n.x*127),round(n.z*127),round(-n.y*127),tint)
            lookup.append(vertices.setdefault(v,len(vertices)))
        for tri in data.loop_triangles:
            indices.extend(lookup[k] for k in tri.loops)
    header={'palette':[p[2] for p in palette.values()],'meshes':[]}
    payload=bytearray()
    for (key,kind),batches in buckets.items():
        for vertices,indices in batches:
            header['meshes'].append([key,kind,len(vertices),len(indices)])
            for v in vertices:payload.extend(struct.pack('<3h3bB',*v))
            payload.extend(struct.pack('<%dH'%len(indices),*indices))
    encoded=json.dumps(header,separators=(',',':')).encode()
    path=project/'src'/filename
    path.write_bytes(struct.pack('<I',len(encoded))+encoded+payload)
    print('Packed',len(objects),'components,',len(header['meshes']),'draws,',len(payload),'bytes')

if __name__=='__main__':
    piping()
    scada()
    packing()
    bpy.context.view_layer.update()
    export_web()
    native_studio()
    bpy.context.view_layer.update()
    bpy.context.preferences.filepaths.save_version=0
    bpy.data.texts.load(str(Path(__file__).resolve()),internal=True)
    bpy.ops.wm.save_as_mainfile(filepath=str(here/'TKN-Production.blend'),compress=True)
