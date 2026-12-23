"""Blender 5.2 | Cleaning skid for the west mixing bay, in metres."""
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
import production as p
from production import (bpy, scene, here, xyz, box, cyl, rod, valve, gauge, collar,
                        material, sweep, steel, cast, bright, dark, white, blue,
                        teal, red, green, amber, aqua, X, Y, Z, sides, pi, sin, cos)

scene.name = 'TKN Beverage Factory | CIP'
recovery = material('Recovery', '15974b')
dosing = material('Dosing', '8933bf')
orange = material('Caustic', 'ed671a')
water = material('Supply', '1078e9')
base = material('Deck', 'bbcbd4')
p.group('cip', '01 | Containment deck')
box('Skid', (0,.085,0), (8.1,.14,8.7), dark,.06)
box('Deck', (0,.16,0), (8,.04,8.6), base,.02)
for s in sides:
    box('Edge', (3.96*s,.21,0), (.07,.09,8.57),steel)
    box('Edge', (0,.21,4.26*s), (7.92,.09,.07),steel)

def label(text,x,y,z,size,ink=white):
    p.lettering(text,(x,y,z),size,ink)
    ob=next(o for o in p.collection.objects if o.type=='FONT')
    ob.data.resolution_u=3
    ob.data.extrude=.001
    ob.data.bevel_depth=0
    data=bpy.data.meshes.new_from_object(ob.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    bpy.data.objects.remove(ob,do_unlink=True)
    ob=bpy.data.objects.new(text,data)
    p.collection.objects.link(ob)
    ob.parent=p.root
    ob.location=xyz((x,y,z))
    ob.rotation_euler.x=pi/2
    p.objects.append((p.batch,ob,ink))

def marker(text,x,y,z,w):
    box(text,(x,y,z),(w,.205,.036),dark,.012)
    label(text,x,y,z+.02,min(.115,1.41*w/len(text)))

def probe(code,x,y,z):
    cyl('Probe neck',(x,y,z+.075),.03,.175,steel,Z)
    cyl('Transmitter',(x,y,z+.178),.106,.098,blue,Z,24)
    cyl('Instrument face',(x,y,z+.231),.086,.012,white,Z,24)
    label(code,x,y,z+.24,.091,dark)

def dome(x,y,z,r):
    for j in range(8):
        a,b=[i*pi/16 for i in (j,j+1)]
        rod('Pressed head',(x,y+.21*r*sin(a),z),(x,y+.21*r*sin(b),z),
            r*cos(a),steel,64,max(.001,r*cos(b)))

def foot(x,z,h):
    cyl('Support',(x,(h+.18)/2,z),.052,h-.18,steel)
    cyl('Foot pad',(x,.207,z),.098,.054,cast,Y,24)

def frame(x,z,w,d):
    for s in sides:
        box('Runner',(x+s*w/2,.31,z),(.073,.09,d+.07),cast,.008)
        box('Cross rail',(x,.31,z+s*d/2),(w,.09,.073),cast,.008)
        for t in sides:foot(x+s*w/2,z+t*d/2,.32)

def pump(x,z,h):
    box('Mount',(x,.381,z-.25),(.56,.06,.88),steel,.02)
    cyl('Motor',(x,h,z-.48),.18,.56,dark,Z,32)
    for i in range(20):
        a=i*pi/10
        cyl('Motor fin',(x+.18*cos(a),h+.18*sin(a),z-.47),.015,.46,cast,Z,8)
    cyl('Coupling',(x,h,z-.19),.126,.18,bright,Z)
    cyl('Volute',(x,h,z),.25,.26,cast,Z,40)
    cyl('Cover',(x,h,z+.14),.211,.044,steel,Z,40)
    cyl('Hub',(x,h,z+.184),.108,.057,bright,Z)
    for j in range(8):
        a=j*pi/4
        cyl('Bolt',(x+.17*sin(a),h+.17*cos(a),z+.176),.018,.03,dark,Z,6)

p.group('cipTanks','02 | Water, chemicals and instrumented buffer')
glaze=material('Sight shell','c0e0ea','glass')
fluids=[steel,material('Alkaline solution','ceae76'),material('Acid solution','d7cf75'),
        material('Sanitizing solution','76b9cc'),steel]
xs=[-3.11,-1.49,-.02,1.45,2.93]
for i,(x,name) in enumerate(zip(xs,['FRESH WATER','CAUSTIC','ACID','SANITIZER','BUFFER'])):
    z=-3
    r=.755 if i==0 else .61
    top=3.27 if i==0 else 2.99
    for s in sides:
        for t in sides:foot(x+s*r*.63,z+t*r*.63,.773)
    if 0<i<4:
        level=[0,2.37,2.51,2.28][i]
        cyl('Sight shell',(x,(top+.76)/2,z),r,top-.76,glaze,Y,64)
        cyl(name+' liquid',(x,(level+.76)/2,z),r-.017,level-.76,fluids[i],Y,64)
    else:cyl(name,(x,(top+.76)/2,z),r,top-.76,steel,Y,64)
    for h in [.76,top]:cyl('Sanitary rim',(x,h,z),r+.009,.055,bright,Y,64)
    dome(x,top,z,r)
    h=top+.21*r
    cyl('Hatch',(x+.17,h,z+.135),.19,.104,cast,Y,40)
    cyl('Hatch cover',(x+.17,h+.058,z+.135),.2,.03,bright,Y,40)
    sweep('Latch',[(x+.02,h+.07,z+.135),(x+.02,h+.127,z+.135),
                   (x+.32,h+.127,z+.135),(x+.32,h+.07,z+.135)],.014,dark,.027)
    marker(name,x,top-.32,z+r+.018,1.09 if i==0 else .91)
    sweep('Tank outlet',[(x,.98,z+r-.05),(x,.98,-1.81),(x,.67,-1.81)],.049,steel,.095)
    valve((x,.98,-2.055),Z,.046,blue)
    if i==4:
        for k,code in enumerate(["TT","LT","CT"]):probe(code,x+.27,2.15-k*.42,z+.53)
        for side in sides:cyl("Sensor port",(x+side*.26,h,z-.22),.046,.21,cast)
    sweep('Recovery inlet',[(x,3.74,-4),(x,3.74,z-.16),(x,h-.025,z-.16)],.048,steel,.097)
    collar((x,3.74,-3.62),Z,.048)
    if i:valve((x,3.74,-3.32),Z,.041,blue)
    if 0<i<4:
        sweep('Chemical line',[(x,.76,z),(x,.43,z),(x,.43,-1.33+i*.14),
              (-2.62+i*.37,.43,-1.33+i*.14),(-2.62+i*.37,.43,-.48),
              (-2.62+i*.37,1.78,-.48),(-2.62+i*.37,1.78,-.19),
              (-2.62+i*.37,1.59,-.19)],.027,steel,.065)
        cyl('Chemical band',(x,.43,-1.53),.031,.133,dosing,Z)

p.group('cipSupply','03 | Routing, supply pump and plate heater')
sweep('Suction manifold',[(2.93,.67,-1.81),(-3.64,.67,-1.81),(-3.64,.67,2.42),
                          (-1.94,.67,2.42)],.061,steel,.17,24)
valve((-3.64,.67,1.17),Z,.061,blue)
frame(-2.17,2.26,2.83,1.69)
pump(-2.89,2.42,.67)
marker('SUPPLY',-2.89,.53,2.72,.75)
for j in range(22):
    box('Heat transfer plate',(-1.99+.042*j,1.018,2.42),(.031,1.25,.75),steel if j%2 else cast,.013)
for x in [-2.045,-1.045]:
    box('Heater frame',(x,1.013,2.42),(.08,1.34,.82),dark,.017)
    for s in sides:
        for h in [.517,1.49]:cyl('Tension bolt',(x,h,2.42+s*.32),.039,.167,bright,X,6)
marker('HEATER',-1.542,1.06,2.815,.81)
sweep('Steam service',[(-1.56,.31,4.05),(-1.56,.31,3.18),(-1.56,.72,3.18),(-1.56,.72,2.76)],.046,steel)
valve((-1.56,.31,3.59),Z,.05,orange)
gauge(-2.52,.926,2.42)
# Keep the mixer takeoff at the original bay coordinates.
sweep('Heated supply',[(-1.045,1.32,2.42),(-.65,1.32,2.42),(-.65,4.02,2.42),
                       (.68,4.02,2.42)],.075,steel,.15,24)
sweep('Process supply',[(.68,4.02,2.42),(1.26,4.02,2.42),(1.26,4.02,.15),
                        (2.46,4.02,.15),(2.46,2.38,.15)],.075,steel,.16,24)
collar((.68,4.02,2.42),X,.075)
for i,code in enumerate(['TT','FT','PT']):
    y=1.86+.57*i
    collar((-.65,y-.17,2.42),Y,.075)
    probe(code,-.65,y,2.48)
valve((.02,4.02,2.42),X,.061,blue)
cyl('Supply band',(.99,4.02,2.42),.078,.18,water,X)
# Duplex metering unit
frame(-1.88,.06,1.73,1.19)
box('Chemical mixer',(-1.88,1.25,-.19),(1.35,.69,.51),steel,.03)
for s in sides:
    x=-1.88+s*.39
    box('Pedestal',(x,.644,-.19),(.113,.62,.16),cast)
    cyl('Dosing drive',(x,1.26,.21),.153,.44,dark,Y,24)
    cyl('Gearhead',(x,1.5,.21),.163,.08,steel,Y,24)
    cyl('Metering head',(x,.638,.32),.185,.344,cast,Z,24)
    cyl('Diaphragm',(x,.638,.511),.142,.067,bright,Z,24)
    cyl('Suction',(x,.955,.21),.046,.437,steel)
    cyl('Inlet',(x,1.26,.111),.058,.22,bright,Z)
marker('DOSING',-1.88,1.33,.082,.45)
sweep('Injection header',[(-1.49,.638,.32),(-3.64,.638,.32),(-3.64,.67,.32)],.041,steel,.01)
valve((-2.97,.638,.32),X,.042,blue)
p.group('cipProcess','04 | Process vessel and spray ball')
cx,cz=2.46,.15
for y in [.81,3.42]:
    cyl('End cap',(cx,y,cz),1.224,.14,steel,Y,64)
    cyl('Seam',(cx,y,cz),1.24,.034,bright,Y,64)
for s in sides:
    for t in sides:
        cyl('Process leg',(cx+s*.73,.48,cz+t*.73),.09,.61,cast)
# Open the front sector. Both surfaces of the section remain visible in WebGL.
for r,reverse in [(1.22,False),(1.193,True)]:
    verts=[]
    for j in range(57):
        a=.99+(2*pi-1.98)*j/56
        verts.extend([(cx+r*sin(a),h,cz+r*cos(a)) for h in [.86,3.38]])
    faces=[(j,j+2,j+3,j+1) for j in range(0,112,2)]
    p.mesh('Cutaway',verts,[f[::-1] if reverse else f for f in faces],steel,smooth=range(56))
for s in sides:
    cyl('Section edge',(cx+s*1.011,2.12,cz+.662),.034,2.53,dark)
marker('PROCESS',cx,.88,1.394,1.09)
dome(cx,3.48,cz,1.224)
probe('LT',3.52,1.31,.75)
for j in range(12):
    a,b=[pi*(k/12-.5) for k in [j,j+1]]
    rod('Spray ball',(cx,2.38+.211*sin(a),cz),(cx,2.38+.211*sin(b),cz),
        .211*cos(a),bright,24,.211*cos(b))
for j in range(12):
    a=j*pi/6
    def jet(t):
        return (cx+t*cos(a),2.38-(.68 if j%2 else 1.18)*t*t,cz+t*sin(a))
    for k in range(2,11):
        rod('Spray',jet(k*.1),jet(k*.1+.066),.016,aqua,6)

p.group('cipReturn','05 | Recovery, filtration and wastewater outlet')
sweep('Recovery',[(cx,.81,cz),(cx,.67,cz),(cx,.67,1.64),(.51,.67,1.64),
                  (.51,.67,2.98),(3.83,.67,2.98),(3.83,3.74,2.98),
                  (3.83,3.74,-4),(-3.11,3.74,-4)],.063,steel,.13,24)
# Side recirculation and second top entry on the process vessel.
sweep('Recirculation',[(3.59,1.13,.16),(3.695,1.13,.16),(3.695,3.86,.16),
                       (2.87,3.86,.16),(2.87,3.39,.16)],.046,steel,.09,20)
valve((3.37,3.86,.16),X,.047,blue)
frame(2.53,2.73,.829,1.266)
pump(2.53,2.98,.67)
marker('RETURN',2.53,.58,3.26,.72)
cyl('Strainer lid',(1.08,.78,2.98),.19,.074,cast,Y,32)
cyl('Filter basket',(1.08,.522,2.98),.146,.45,dark,Y,32)
for j in range(20):
    a=j*pi/10
    cyl('Wire',(1.08+.147*cos(a),.522,2.98+.147*sin(a)),.009,.45,steel,Y,6)
for k in range(10):cyl('Mesh',(1.08,.305+.047*k,2.98),.152,.008,bright,Y,24)
cyl('Purge',(1.08,.246,2.98),.049,.125,cast)
marker('FILTER',1.08,.977,2.98,.6)
cyl('Flow meter',(1.73,.67,2.98),.107,.31,steel,X)
for x in [1.56,1.9,2.15]:collar((x,.67,2.98),X,.063)
probe('FT',1.73,.67,3.04)
gauge(1.73,.977,2.98)
probe('CT',3.83,1.89,3.034)
valve((3.29,.67,2.98),X,.064,blue)
for y in [1.14,2.51]:cyl('Recovery band',(3.83,y,2.98),.067,.16,recovery)
sweep('Drain',[(3.83,.67,2.98),(3.83,.67,3.96),(3.83,.21,3.96)],.061,p.gray,.12,24)
valve((3.83,.67,3.51),Z,.06,blue)
box('Sump',(3.73,.19,3.97),(.52,.036,.46),dark)
label('DRAIN',3.38,.38,4.13,.139,dark)
for x in [-2.1,.7,2.28]:
    cyl('Return collar',(x,3.74,-4),.068,.15,recovery,X)
    rod('Recovery arrow',(x,3.74,-4),(x-.16,3.74,-4),.107,recovery,20,.063)

p.group('cipPanel','06 | PLC and operator interface')
x=-.25
box('Plinth',(x,.264,3.71),(1.22,.168,.563),dark,.018)
box('PLC enclosure',(x,1.337,3.71),(1.25,2.01,.557),cast,.036)
box('Door seal',(x,1.34,3.997),(1.216,1.968,.025),dark)
box('Door',(x,1.34,4.02),(1.184,1.936,.035),steel,.018)
box('HMI bezel',(x,1.837,4.063),(.94,.661,.074),dark,.021)
box('LCD',(x,1.837,4.104),(.841,.57,.014),p.ivory)
box('Title bar',(x,2.055,4.114),(.842,.137,.011),blue)
label('CIP   /   PLC',x,2.054,4.124,.096)
for i,code in enumerate(['TT  TEMPERATURE','CT  CONDUCTIVITY','FT  FLOW','LT  LEVEL','PT  PRESSURE']):
    y=1.936-.081*i
    label(code,x-.064,y,4.118,.06,dark)
    cyl('Pilot lamp',(x+.32,y,4.122),.022,.01,green,Z)
for dx,c in [(-.31,green),(0,red),(.31,amber)]:
    cyl('Bezel',(x+dx,1.262,4.061),.128 if not dx else .064,.047,amber if not dx else dark,Z,32)
    cyl('Pushbutton',(x+dx,1.262,4.125),.089 if not dx else .044,.092,c,Z,32)
for i in range(7):box('Vent',(x-.349,.563+.039*i,4.041),(.322,.017,.01),dark)
bpy.context.view_layer.update()
p.export_web('cip.bin')
scene.world=bpy.data.worlds.new('Studio')
scene.world.color=(.64,.74,.84)
scene.world.use_nodes=True
nodes=scene.world.node_tree.nodes
links=scene.world.node_tree.links
bg=nodes.get('Background')
mix=nodes.new('ShaderNodeMixRGB')
mix.inputs[1].default_value=(.15,.18,.23,1)
mix.inputs[2].default_value=(1.45,1.66,1.9,1)
links.new(nodes.new('ShaderNodeLightPath').outputs['Is Camera Ray'],mix.inputs[0])
links.new(mix.outputs[0],bg.inputs['Color'])
def aim(data,pos):
    ob=bpy.data.objects.new(data.name,data)
    scene.collection.objects.link(ob)
    ob.location=xyz(pos)
    ob.rotation_euler=(xyz((0,1.72,0))-ob.location).to_track_quat('-Z','Y').to_euler()
    return ob
for pos,power in [((-5,9,6),1300),((6,7,-3),1050)]:
    light=bpy.data.lights.new('Softbox','AREA')
    light.energy=power
    light.size=6
    aim(light,pos)
cam=bpy.data.cameras.new('CIP')
cam.type='ORTHO'
cam.ortho_scale=12.7
scene.camera=aim(cam,(-6,12,18))
scene.render.engine='CYCLES'
scene.cycles.samples=8
scene.cycles.use_denoising=True
scene.render.resolution_x=1400
scene.render.resolution_y=1200
scene.render.resolution_percentage=100
bpy.context.view_layer.update()
for screen in bpy.data.screens:
    for area in screen.areas:
        if area.type=='VIEW_3D':
            v=area.spaces.active
            v.region_3d.view_perspective='CAMERA'
            v.shading.color_type='MATERIAL'
            v.overlay.show_overlays=False
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(here/'TKN-CIP.blend'),compress=True)
