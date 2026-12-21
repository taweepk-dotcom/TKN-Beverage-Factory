"""TKN visitor reception | run with Blender 5.2 in background mode from the project root."""
import sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
import production as p
from production import (bpy,scene,group,box,cyl,rod,mesh,material,xyz,Vector,pi,sin,cos,
                        white,dark,black,gray,sides,steel,X,Y,Z,here)

scene.name='TKN | Visitor reception'
stone=material('Honed limestone','f3ebdc')
porcelain=material('Ivory quartz','fffcf6')
grout=material('Grout','bcb5a9')
oak=material('White oak','d9a26e')
honey=material('Honey oak','c58b57')
walnut=material('Walnut','855035')
bronze=material('Champagne bronze','ce9b51',rough=.26)
sea=material('TKN petrol','026b70')
jade=material('Jade chenille','12878a')
pine=material('Deep teal','07494d')
warm=material('Concealed LED','ffe4ab','lit')
linen=material('Linen','f5dbb6')
rose=material('Terracotta','d77955')
sage=material('Pale sage','a0ccc0')
mat=material('Woven sand','d2c2aa')
cream=material('Soft opal','fff2cf','lit')
leaves=[material('Foliage '+str(i),c) for i,c in enumerate(['226441','43905a','79aa54','377849'])]
ink=material('Midnight','192f42')
skin=material('Warm complexion','d99268')
hair=material('Espresso','39252b')

def oval(name,pos,dims,m,n=16,rings=9):
    a,b,c=[v*.5 for v in dims]
    vs=[(0,-b,0)]
    for j in range(1,rings):
        t=pi*j/rings
        for i in range(n):
            q=2*pi*i/n
            vs.append((a*sin(t)*cos(q),-b*cos(t),c*sin(t)*sin(q)))
    vs.append((0,b,0))
    faces=[]
    for i in range(n):
        k=(i+1)%n
        faces.append((0,1+i,1+k))
        for j in range(rings-2):
            u=1+n*j
            faces.append((u+i,u+n+i,u+n+k,u+k))
        faces.append((len(vs)-1,u+n+k,u+n+i))
    return mesh(name,vs,faces,m,pos,smooth=range(len(faces)))

def capsule(name,y,z,w,d,h,m,r=None,x=0):
    # Tangent radii on all four corners, used for the counter and its inlays.
    r=r or d*.5
    edge=[]
    for k,(sx,sz) in enumerate([(1,1),(-1,1),(-1,-1),(1,-1)]):
        for j in range(11):
            t=(k+j/10)*pi*.5
            v=(sx*(w/2-r)+r*cos(t),sz*(d/2-r)+r*sin(t))
            if not edge or abs(v[0]-edge[-1][0])+abs(v[1]-edge[-1][1])>1e-6:edge.append(v)
    n=len(edge)
    verts=[(a,s*h/2,b) for s in sides for a,b in edge]
    faces=[tuple(range(n)),tuple(reversed(range(n,2*n)))]
    faces.extend((i,i+n,n+(i+1)%n,(i+1)%n) for i in range(n))
    return mesh(name,verts,faces,m,(x,y,z),smooth=range(2,n+2))

def letters(text,x,y,z,size,m,spacing=1.0):
    data=bpy.data.curves.new(text,'FONT')
    data.body=text;data.size=size;data.align_x='CENTER';data.align_y='CENTER'
    data.space_character=spacing;data.extrude=.006;data.resolution_u=6
    ob=bpy.data.objects.new(text,data)
    p.collection.objects.link(ob)
    shape=bpy.data.meshes.new_from_object(ob.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    bpy.data.objects.remove(ob,do_unlink=True)
    ob=bpy.data.objects.new(text,shape)
    p.collection.objects.link(ob);ob.parent=p.root
    shape.materials.append(p.palette[m][0])
    ob.location=xyz((x,y,z));ob.rotation_euler.x=pi/2
    p.objects.append((p.batch,ob,m))

def emblem(x,y,z,size,m):
    # Match the three faces of the factory mark in index.html.
    for pts in [[(20,1),(37.4,10.4),(20,20),(2.6,10.4)],
                [(2,13.3),(9.8,17.6),(9.8,26),(12.9,27.7),(12.9,19.3),(18.6,22.4),(18.6,38.5),(2,29.4)],
                [(21.4,22.4),(38,13.3),(38,20.4),(27.6,26.1),(27.6,29.3),(38,23.6),(38,29.4),(21.4,38.5)]]:
        n=len(pts)
        vs=[((a-20)*size/40,(20-b)*size/40,d) for d in [-.02,.02] for a,b in pts]
        faces=[tuple(range(n)),tuple(reversed(range(n,2*n)))]
        faces.extend((i,i+n,n+(i+1)%n,(i+1)%n) for i in range(n))
        mesh('TKN emblem',vs,faces,m,(x,y,z))

group('lobby','01 | Limestone and inlay')
box('Plinth',(0,-.06,0),(8.64,.15,7.12),grout,.024)
for i in range(-3,4):
    for k in range(-2,3):
        box('Limestone tile',(i*1.232,.023,k*1.422),(1.226,.016,1.416),stone,.003)
for s in sides:
    for d in [0,.065]:
        box('Entry inlay',(s*(1.56+d),.032,1.68),(.018,.002,3.74),bronze)
    capsule('Rug binding',.044,.69,2.28,3.56,.021,mat,.33,3.04*s)
    capsule('Carpet',.057,.69,2.18,3.46,.009,linen,.3,3.04*s)
    for j in range(5):
        box('Rug pinstripe',(s*(2.12+j*.034),.063,.69),(.011,.003,2.93),mat)

group('backdrop','02 | Oak fins and illuminated brand wall')
box('Rear wall',(0,1.772,-3.421),(8.55,3.485,.206),walnut,.032)
for s in sides:
    for j in range(16):
        box('Oak batten',(s*(2.451+j*.117),1.771,-3.257),(.078,3.46,.14),honey if j%3==0 else oak,.008)
    box('Grazing light',(s*2.34,1.76,-3.103),(.04,3.34,.036),warm)
    box('Brass reveal',(s*2.39,1.76,-3.11),(.032,3.45,.055),bronze)
box('Shadow reveal',(0,1.771,-3.231),(4.72,3.42,.205),pine,.085)
box('Light border',(0,1.79,-3.119),(4.63,3.31,.065),warm,.031)
box('Stone sign panel',(0,1.79,-3.036),(4.55,3.23,.168),porcelain,.071)
emblem(-.935,2.89,-2.917,.753,sea)
letters('TKN',.407,2.89,-2.925,.82,pine,1.05)
letters('BEVERAGE FACTORY',0,2.338,-2.925,.241,sea,1.48)
box('Wall cap',(0,3.528,-3.28),(8.595,.084,.527),oak,.022)
box('Cove strip',(0,3.477,-3.034),(8.416,.022,.041),warm)
box('Low credenza',(0,.413,-2.67),(4.71,.733,.49),oak,.035)
box('Ledge',(0,.795,-2.67),(4.8,.067,.545),porcelain,.016)
for j in range(6):
    box('Panel',((j-2.5)*.775,.429,-2.417),(.762,.61,.029),honey,.01)

group('counter','03 | Fluted welcome counter')
for y,w,d,h,m in [(.085,3.85,.954,.109,pine),(.155,3.9,.98,.034,warm),(.563,4.035,1.079,.79,oak),
                  (.971,4.073,1.102,.03,bronze),(1.003,4.04,1.084,.035,warm),(1.069,4.187,1.196,.104,porcelain)]:
    capsule('Counter',y,-.775,w,d,h,m)
for s in sides:
    for j in range(27):
        q=pi*j/26
        cyl('Oak reeding',(s*(1.478+.537*sin(q)),.559,-.775+.537*cos(q)),.024,.776,honey,Y,8)
    for j in range(5):
        cyl('Oak reeding',(s*(1.422-j*.063),.559,-.236),.023,.776,honey,Y,8)
box('Bronze surround',(0,.561,-.222),(2.339,.792,.091),bronze,.044)
box('Front panel',(0,.561,-.169),(2.287,.75,.067),sea,.033)
letters('RECEPTION',0,.563,-.123,.256,cream,1.29)
# Guest-facing tablet and staff workstation.
box('Display foot',(.737,1.137,-.942),(.37,.029,.253),dark,.012)
box('Display neck',(.737,1.273,-.89),(.058,.252,.065),gray,.01)
box('Monitor',(.737,1.469,-.888),(.899,.542,.08),ink,.031)
emblem(.737,1.461,-.834,.135,white)
box('Keyboard',(.594,1.138,-1.178),(.559,.031,.168),dark,.01)
for j in range(4):
    for i in range(13):box('Key',(.594+.041*(i-6),1.157,-1.224+.031*j),(.036,.01,.025),gray)
box('Check-in foot',(-.681,1.14,-.492),(.242,.035,.207),bronze,.012)
box('Check-in mount',(-.681,1.222,-.49),(.038,.148,.051),dark)
for y,z,w,h,d,m in [(1.314,-.497,.339,.255,.03,ink),(1.323,-.48,.31,.216,.009,sea),
                     (1.342,-.475,.193,.02,.006,white),(1.299,-.442,.106,.022,.006,cream)]:
    box('Visitor tablet',(-.681,y,z),(w,h,d),m,.003).rotation_euler.x=-.56

group('host','04 | Receptionist')
# Stylized standing concierge with a teal scarf, blazer and name badge.
for s in sides:
    cyl('Trouser leg',(s*.117,.455,-1.782),.099,.83,ink)
    oval('Shoe',(s*.117,.097,-1.72),(.232,.135,.37),black)
    rod('Sleeve',(s*.211,1.307,-1.772),(s*.323,1.072,-1.609),.091,ink,16,.078)
    rod('Sleeve',(s*.323,1.072,-1.609),(s*.297,1.169,-1.38),.078,ink,16,.062)
    oval('Hand',(s*.294,1.178,-1.324),(.127,.102,.196),skin)
box('Suit jacket',(0,1.097,-1.769),(.528,.656,.334),ink,.118)
cyl('Neck',(0,1.42,-1.762),.1,.183,skin)
cyl('Scarf',(0,1.417,-1.76),.165,.075,jade)
for s in sides:
    rod('Lapels',(s*.118,1.407,-1.613),(0,1.165,-1.589),.029,jade)
box('Badge',(-.145,1.286,-1.596),(.114,.061,.014),bronze,.005)
oval('Face',(0,1.67,-1.75),(.407,.478,.407),skin,24,14)
oval('Hair',(0,1.782,-1.823),(.451,.357,.454),hair,24,14)
oval('Bun',(.041,1.952,-1.933),(.24,.248,.255),hair)
for s in sides:
    oval('Fringe',(s*.152,1.811,-1.665),(.123,.203,.149),hair).rotation_euler.y=s*.43
    oval('Eye',(s*.079,1.67,-1.561),(.029,.046,.021),hair,10,6)
    oval('Ear',(s*.203,1.631,-1.746),(.055,.103,.057),skin,10,6)
    oval('Pearl',(s*.213,1.593,-1.725),(.036,.039,.035),white,8,5)
p.sweep('Smile',[(-.043,1.589,-1.563),(0,1.572,-1.56),(.043,1.589,-1.563)],.006,walnut,.025,6)

group('lounge','05 | Visitor lounge')
for s in sides:
    x=s*3.58
    for a in sides:
        for b in sides:cyl('Sofa foot',(x+a*.355,.147,.69+1.152*b),.045,.19,bronze)
    box('Low sofa',(x,.305,.69),(.975,.291,2.804),pine,.123)
    box('Wrap back',(x+s*.397,.669,.69),(.257,.939,2.787),sea,.125)
    for j in [-1,0,1]:
        z=.69+.815*j
        box('Seat',(x-.065*s,.51,z),(.76,.211,.806),jade,.092)
        box('Back cushion',(x+.227*s,.841,z),(.241,.606,.812),jade,.107)
    for b in sides:
        box('Armrest',(x,.572,.69+1.32*b),(1.013,.637,.209),sea,.098)
        ob=box('Throw pillow',(x+.042*s,.831,.69+1.002*b),(.221,.479,.473),linen if b==s else rose,.098)
        ob.rotation_euler=(b*.19,s*.213,b*.276)
    for j,(z,r,h) in enumerate([(.921,.413,.476),(.288,.285,.584)]):
        x1=s*(2.39+.18*j)
        cyl('Table plinth',(x1,.083,z),r*.68,.044,bronze,Y,32)
        cyl('Pedestal',(x1,h/2,z),.047,h-.077,bronze)
        cyl('Gold edge',(x1,h-.046,z),r,.041,bronze,Y,40)
        cyl('Table top',(x1,h,z),r,.06,porcelain if not j else oak,Y,40)
    for i,m in enumerate([sea,white,rose]):
        box('Journal',(s*2.39,.524+i*.031,.937),(.208,.03,.293),m,.006).rotation_euler.z=.24*i
    # Small cantilever over each planting bed, supporting three opal drops.
    box('Canopy',(s*3.34,3.445,-2.732),(1.69,.088,1.199),oak,.023)
    for j in range(3):
        u=s*(2.82+j*.472); y=[2.753,2.413,2.91][j];z=-2.339-.131*(j%2)
        cyl('Suspension',(u,(3.405+y)/2,z),.009,3.405-y,bronze)
        cyl('Socket',(u,y+.143,z),.056,.155,bronze)
        oval('Pendant',(u,y,z),(.329,.329,.329),cream,20,12)

group('garden','06 | Planting and flowers')
def palm(x,y,z,s):
    def pt(a,h,b):return (x+s*a,y+s*h,z+s*b)
    rod('Stone planter',pt(0,0,0),pt(0,.544,0),.213*s,porcelain,32,.321*s)
    cyl('Rim',pt(0,.536,0),.328*s,.032*s,bronze,Y,32)
    cyl('Potting mix',pt(0,.557,0),.296*s,.021*s,walnut,Y,24)
    for j in range(16):
        a=j*2.399
        reach=(.713-.029*j)
        up=.46+.063*j+.084*cos(j*4)
        def point(t,side):
            r=reach*(.102+.924*t)
            w=side*.125*sin(pi*t)**.76
            h=.57+up*t+.309*sin(pi*t)-abs(w)*.32
            return pt(r*cos(a)-w*sin(a),h,r*sin(a)+w*cos(a))
        rod('Stem',point(0,0),point(.21,0),.012*s,leaves[0],6)
        vs=[point(.18+.819*t/7,k) for t in range(8) for k in [-1,0,1]]
        f=[(u,u+1,u+4,u+3) for n in range(7) for u in [3*n,3*n+1]]
        mesh('Leaf',vs+vs,f+[tuple(i+len(vs) for i in v[::-1]) for v in f],leaves[j%4],smooth=range(28))
for s in sides:
    palm(s*3.406,.032,-1.904,1.051)
    palm(s*3.695,.032,2.85,.635)
palm(1.59,1.122,-.713,.231)
rod('Bud vase',(-1.429,1.122,-.71),(-1.429,1.396,-.71),.129,sea,24,.073)
for i in range(9):
    a=i*2.399
    tip=(-1.429+.168*cos(a),1.551+.105*sin(3*a),-.71+.138*sin(a))
    rod('Flower stalk',(-1.429,1.38,-.71),tip,.006,leaves[0],6)
    for j in range(5):
        t=2*pi*j/5
        oval('Petal',(tip[0]+.047*cos(t),tip[1]+.049*sin(t),tip[2]),(.071,.071,.056),white if i%3 else rose,8,5)
    oval('Centre',(tip[0],tip[1],tip[2]+.039),(.046,.046,.028),bronze,8,5)

bpy.context.view_layer.update()
p.export_web('reception.bin')
group(None,'Studio | Presentation')
scene.world=bpy.data.worlds.new('Skylight')
scene.world.color=(.64,.7,.77)
def aim(ob,pos,target):
    p.collection.objects.link(ob)
    ob.location=xyz(pos)
    ob.rotation_euler=(xyz(target)-ob.location).to_track_quat('-Z','Y').to_euler()
for pos,target,power,size,color in [
    ((-4.2,6.7,3),(0,0,0),650,5.3,(1,.87,.73)),
    ((4,5,1.3),(0,1,-1),427,4,(.87,.93,1)),
    ((0,4.32,-1.76),(0,2,-3.15),117,3.5,(1,.83,.63)),
    *[((s*3.39,2.28,-2.37),(s*3.39,1,-2.94),19,1,(1,.69,.36)) for s in sides]]:
    data=bpy.data.lights.new('Softbox','AREA')
    data.energy=power;data.size=size;data.color=color
    aim(bpy.data.objects.new('Light',data),pos,target)
box('Studio floor',(0,-.15,0),(200,.021,200),material('Backdrop','e3e9ed'))
def camera(name,pos,target,width):
    data=bpy.data.cameras.new(name)
    ob=bpy.data.objects.new(name,data)
    aim(ob,pos,target)
    data.type='ORTHO';data.ortho_scale=width
    return ob
scene.camera=camera('Reception',(1.67,5.7,12),(0,1.533,-.362),11.41)
camera('Welcome',(0,2.934,9),(0,1.706,-1.39),9.25)
scene.render.engine='CYCLES'
scene.cycles.samples=10
scene.cycles.use_denoising=True
scene.render.resolution_x=1440;scene.render.resolution_y=810
scene.render.resolution_percentage=100
scene.render.image_settings.file_format='PNG'
bpy.context.view_layer.update()
for screen in bpy.data.screens:
    for area in screen.areas:
        if area.type=='VIEW_3D':
            view=area.spaces.active
            view.region_3d.view_location=(0,0,1.32)
            view.region_3d.view_distance=11
            view.region_3d.view_rotation=scene.camera.matrix_world.to_quaternion()
            view.region_3d.view_perspective='ORTHO'
            view.overlay.show_overlays=False
            view.shading.color_type='MATERIAL';view.shading.show_cavity=True
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(here/'TKN-Reception.blend'),compress=True)
