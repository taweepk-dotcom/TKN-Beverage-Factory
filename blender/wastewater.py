"""TKN Beverage Factory | illustrative wastewater plant. X, elevation, Z in metres."""
import sys
from pathlib import Path
from random import Random
sys.path.insert(0, str(Path(__file__).resolve().parent))
import production as p
import drain_valve, json
from production import (bpy, scene, here, xyz, box, cyl, rod, mesh, group, sweep,
                        material, steel, cast, bright, dark, white, blue, teal,
                        green, amber, aqua, X, Y, Z, sides, pi, sin, cos, Vector)

scene.name = 'TKN Beverage Factory | Wastewater treatment'
rng = Random(45)
navy = material('Bolted steel','203759')
edge = material('Seams','435779')
gold = material('Safety yellow','ffbe24')
stone = material('Precast concrete','c5c8c4')
slab = material('Paving','d9ddda')
mud = material('Settled solids','634632')
liquor = material('Mixed liquor','948561')
foam = material('Surface foam','e0d7ba')
clear = material('Clarified water','45969f')
ice = material('Reflections','91c8c6')
feed = material('Influent','905734')
returning = material('Return','268661')
air = material('Air','2882bd')
window = material('Inspection window','96dad8','glass')

def title(body,x,y,z,size,color=white):
    p.lettering(body,(x,y,z),size,color)
    font=next(o for o in p.collection.objects if o.type=='FONT')
    font.data.resolution_u=3
    data=bpy.data.meshes.new_from_object(font.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    bpy.data.objects.remove(font,do_unlink=True)
    obj=bpy.data.objects.new('Plate '+body,data)
    p.collection.objects.link(obj)
    obj.parent=p.root
    obj.location=xyz((x,y,z))
    obj.rotation_euler.x=pi/2
    p.objects.append((p.batch,obj,color))

def rail(a,b,color=gold):
    a,b=Vector(a),Vector(b)
    for h in [.48,.96]:
        rod('Handrail',a+h*Y,b+h*Y,.035,color,8)
    count=int((b-a).length/1.32)+1
    for i in range(count+1):
        pt=a.lerp(b,i/count)
        rod('Stanchion',pt,pt+.96*Y,.036,color,8)

def deck(x,z,w,d,h):
    box('Service deck',(x,h-.09,z),(w,.18,d),cast,.035)
    for s in sides:
        u=x+s*(w/2-.14)
        rail((u,h,z-d/2),(u,h,z+d/2))
        for t in sides:
            v=z+t*(d/2-.14)
            box('Column',(u,h/2,v),(.125,h,.125),cast)
            box('Anchor plate',(u,.045,v),(.36,.09,.36),dark)
            rod('Brace',(u,.12,v),(u,h-.16,2*z-v),.043,cast)
    rail((x-w/2,h,z-d/2),(x+w/2,h,z-d/2))

def stairs(x,z,h):
    count=round(h/.18)
    end=z+.26*count
    for i in range(count):
        box('Tread',(x,h*(1-i/count)-.06,z+.26*i),(1.09,.11,.275),steel)
    for s in sides:
        u=x+s*.55
        rod('Stringer',(u,h-.12,z),(u,.03,end),.082,cast)
        rail((u,h,z),(u,0,end))

valves={}
def pipe(points,color,r=.099,valve=None):
    # A valve replaces a straight section, leaving room for both elbows.
    if valve:
        tag,segment,h=valve
        x,y,z=points[segment]
        u,v,w=points[segment+1]
        assert (x,z)==(u,w) and tag not in valves
        assert min(y,v)+.26+1.05*r < h < max(y,v)-.26-1.05*r
        gap=1.05*r*(1 if v>y else -1)
        sweep('Process line',points[:segment+1]+[(x,h-gap,z)],r,color,.26)
        sweep('Process line',[(x,h+gap,z)]+points[segment+1:],r,color,.26)
        valves[tag]=(x,h,z,r)
    else:
        sweep('Process line',points,r,color,.26)
    for i,(a,b) in enumerate(zip(points,points[1:])):
        if valve and i==segment:continue
        v=Vector(b)-Vector(a)
        if v.length>1.6:
            cyl('Flange',Vector(a)+v*.29,r*1.44,.077,steel,v.normalized())

def motor(x,y,z,axis=Z):
    pos=Vector((x,y,z))
    cyl('Motor casing',pos,.264,.69,blue,axis,24)
    for j in range(7):
        cyl('Cooling fins',pos+axis*(j-3)*.074,.287,.03,cast,axis)
    cyl('End shield',pos+.37*axis,.206,.087,dark,axis)
    box('Terminal',(x,y+.26,z),(.27,.22,.26),dark,.02)

def shell(name,x,z,r0,r1,y0,y1,color,gap=.67):
    # Leave a front sector open to show the water line and the hopper.
    verts=[]
    for j in range(65):
        a=gap+(2*pi-2*gap)*j/64
        for r,y in [(r0,y0),(r1,y1),(r1-.074,y1),(r0-.074,y0)]:
            verts.append((x+r*sin(a),y,z+r*cos(a)))
    faces=[]
    for k in range(0,256,4):
        for j in range(4):
            i=k+j
            n=k+(j+1)%4
            faces.append((i,i+4,n+4,n))
    mesh(name,verts,faces+[(0,1,2,3),(259,258,257,256)],color,smooth=range(0,256,2))

def arc(x,z,r,y,color,gap=.67):
    pts=[(x+r*sin(a),y,z+r*cos(a)) for a in [gap+(2*pi-2*gap)*j/48 for j in range(49)]]
    sweep('Circular rail',pts,.039,color,.025,8)

group('wwSite','01 | TKN water recovery yard')
box('Foundation',(0,-.18,0),(24,.36,18),stone,.08)
for i in range(6):
    for j in range(5):
        box('Paving',(-10+4*i,.002,-7.2+3.6*j),(3.986,.012,3.586),slab)
box('Plant sign',(-7.36,.63,8.39),(8.33,1.21,.22),navy,.059)
box('Stripe',(-7.36,.129,8.507),(8.08,.056,.024),teal)
title('TKN   /   BEVERAGE FACTORY',-7.36,.896,8.51,.304)
title('WASTEWATER TREATMENT',-7.36,.461,8.51,.429)

group('wwReactor','02 | Sectioned reactor and helical stair')
x,z=-.35,-4.56
cyl('Ring foundation',(x,.132,z),3.19,.264,stone,Y,64)
shell('Reactor wall',x,z,3,3,.24,7.49,navy)
shell('Roof',x,z,3.04,.71,7.47,7.96,navy)
for j in range(7):
    arc(x,z,3.014,.33+j*1.18,edge)
for j in range(17):
    a=.67+(2*pi-1.34)*j/16
    u,v=sin(a),cos(a)
    cyl('Vertical joint',(x+3*u,3.86,z+3*v),.032,7.25,edge)
    rod('Roof rib',(x+3*u,7.5,z+3*v),(x+.71*u,7.99,z+.71*v),.034,edge)
    cyl('Post',(x+3*u,7.98,z+3*v),.036,1,gold)
for h in [7.55,8,8.47]:
    arc(x,z,3,h,gold)
for y,r,h,c in [(1,2.91,1.5,mud),(3.02,2.9,2.54,liquor),(4.3,2.91,.038,foam),
                (5.16,2.9,1.69,window),(7.97,.79,.15,steel)]:
    cyl('Reactor layer',(x,y,z),r,h,c,Y,64)
cyl('Agitator shaft',(x,5.83,z),.124,5.15,steel)
motor(x,8.38,z,Y)
for h in [8.48,8.91]:arc(x,z,.757,h,gold,0)
for j in range(8):
    a=j*pi/4
    cyl('Post',(x+.757*sin(a),8.46,z+.757*cos(a)),.031,.92,gold)
for s in sides:
    cyl('Access hatch',(x+s*1.81,7.83,z-.41),.29,.14,steel)
    pipe([(x+s*1.1,4.2,z+1.26),(x+s*1.1,6.6,z+1.26),(x+s*1.1,6.6,z+2.82)],gold if s<0 else cast,.062)
def spiral(t,r,h=0):
    a=.38+2.32*t
    return (x+r*sin(a),.11+7.39*t+h,z+r*cos(a))
for i in range(42):
    box('Spiral tread',spiral(i/41,3.59),(.92,.107,.262),steel).rotation_euler.z=.38+2.32*i/41-pi/2
    if i%4==0:rod('Stanchion',spiral(i/41,4.02),spiral(i/41,4.02,.93),.036,gold)
for r,h in [(3.2,-.089),(4.02,-.089),(4.02,.46),(4.02,.93)]:
    sweep('Helix',[spiral(j/41,r,h) for j in range(42)],.045 if h>0 else .083,gold if h>0 else cast,.035,8)

group('wwClarifier','03 | Clarifier and scraper bridge')
x,z=7.29,-4.28
for i in range(8):
    a=i*pi/4
    u,v=x+2.64*sin(a),z+2.64*cos(a)
    cyl('Support',(u,1.49,v),.096,2.98,cast)
    rod('Cross brace',(u,.09,v),(x+2.64*sin(a+pi/4),2.91,z+2.64*cos(a+pi/4)),.041,cast)
shell('Settling cone',x,z,.48,2.94,.86,2.99,stone)
shell('Tank wall',x,z,2.94,2.94,2.99,5.51,stone)
shell('Launder',x,z,3.02,3.02,5.49,5.62,white)
rod('Sediment',(x,.93,z),(x,3.02,z),.39,mud,64,2.84)
cyl('Clear zone',(x,4.09,z),2.842,2.13,window,Y,64)
cyl('Surface',(x,5.16,z),2.845,.031,clear,Y,64)
for i in range(56):
    a=rng.random()*2*pi
    r=rng.uniform(.48,2.54)
    box('Glint',(x+sin(a)*r,5.181,z+cos(a)*r),(rng.uniform(.1,.47),.005,.022),ice)
cyl('Drive column',(x,4.44,z),.173,3.37,cast)
cyl('Drive',(x,5.45,z),.47,.53,steel,Y,32)
box('Bridge',(x+1.34,5.79,z),(3.57,.22,.94),steel)
for s in sides:rail((x-.45,5.91,z+s*.46),(x+3.11,5.91,z+s*.46),steel)
group('wwRake','04 | Rotary scraper',(x,3.19,z))
box('Scraper',(0,0,0),(5.43,.136,.187),dark)
for s in sides:
    rod('Tie',(0,1.23,0),(2.59*s,0,0),.038,steel)
    for j in range(6):box('Blade',(s*(.35+.38*j),-.074,0),(.076,.17,.47),cast)

def basin(x,z,w,d,h):
    box('Base',(x,.145,z),(w+.13,.29,d+.13),stone)
    for s in sides:
        box('Side',(x+s*(w/2-.115),h/2,z),(.23,h,d-.48),stone)
        box('Reveal',(x+s*(w/2-.59),h/2,z+d/2-.12),(1.18,h,.24),stone)
    box('Rear',(x,h/2,z-d/2+.12),(w,h,.24),stone)
    box('Section',(x,h/2,z+d/2-.12),(w-2.36,h-.14,.03),window)
    box('Water',(x,h-.38,z),(w-.46,.048,d-.48),liquor)
    box('Bed',(x,.301,z),(w-.46,.032,d-.48),mud)
    for i in range(int(w*d*4)):
        pos=(x+rng.uniform(-w/2+.45,w/2-.45),h-.352,z+rng.uniform(-d/2+.28,d/2-.28))
        patch=cyl('Foam',pos,rng.uniform(.039,.18),.008,foam,Y,7)
        patch.scale.y=.42
        patch.rotation_euler.z=rng.uniform(-.58,.58)

group('wwInlet','05 | Inlet screen, equalization and dosing')
basin(-8.91,3.57,4.47,4.42,2.56)
deck(-10.17,-.63,3.07,3.09,2.61)
for s in sides:
    rod('Screen frame',(-10.17+s*.69,2.66,.58),(-10.17+s*.69,4.58,-.6),.109,cast)
for i in range(16):
    box('Bar screen',(-10.17,2.7+i*.122,.55-i*.075),(1.37,.11,.14),dark)
cyl('Screen roll',(-10.17,4.56,-.6),.29,1.59,steel,X)
motor(-9.21,4.56,-.6,X)
box('Mixer bridge',(-8.91,2.64,3.57),(4.65,.16,.78),cast)
rail((-11.18,2.73,3.2),(-6.63,2.73,3.2),steel)
motor(-8.91,3.05,3.57,Y)
cyl('Mixer shaft',(-8.91,1.66,3.57),.064,2.33,steel)
for a in [0,pi/2]:box('Impeller',(-8.91,.93,3.57),(1.44,.103,.22),steel).rotation_euler.z=a
for i,c in enumerate([white,cast,blue]):
    u=-10.56+i*1.05
    cyl('Dosing drum',(u,.61,6.56),.42,1.2,c,Y,24)
    for y in [.16,1.04]:cyl('Band',(u,y,6.56),.435,.049,steel,Y,24)
    pipe([(u,1.21,6.56),(u,2.86,6.56),(u,2.86,5.3),(u,2.1,5.3)],gold,.039)

group('wwFloat','06 | Flotation and recycle pumps')
x,z=-6.39,-4.12
for s in sides:
    for t in sides:box('Leg',(x+s*1.63,1.48,z+t*1.12),(.129,2.96,.129),cast)
    box('End',(x+s*1.83,2.14,z),(.138,1.96,2.74),steel)
    box('Rim',(x,3.04,z+s*1.31),(3.79,.18,.15),steel)
    box('Plate',(x,2.1,z+s*1.31),(3.66,1.81,.059),window if s>0 else cast)
    cyl('Roller',(x+s*1.46,3.07,z),.19,2.57,cast,Z)
box('Separator bed',(x,1.16,z),(3.66,.19,2.66),cast)
box('Float blanket',(x,2.81,z),(3.5,.16,2.54),foam)
for j in range(10):cyl('Skimmer',(x-1.35+.3*j,2.94,z),.038,2.56,steel,Z)
for u in [-7.19,-5.59]:motor(u,.38,-2.11)

group('wwAir','07 | Aeration basin and blower canopy')
basin(-.74,4.55,9.52,5.01,2.81)
stairs(-5.87,2.41,2.91)
box('Walkway',(-.74,2.89,2.22),(11.45,.16,.89),cast)
rail((-6.46,2.99,1.79),(4.92,2.99,1.79))
rail((-5.27,2.99,2.64),(4.92,2.99,2.64))
for z in [4.1,6.09]:
    pipe([(-4.94,.53,z),(3.54,.53,z),(3.54,3.23,z),(4.51,3.23,z),(4.51,.73,z),(5.83,.73,z)],cast)
    for i in range(10):cyl('Diffuser',(-4.45+i*.84,.61,z),.181,.069,aqua)
for z in [4.1,6.09]:
    box('Bed',(5.87,.127,z),(1.97,.25,1.34),stone)
    cyl('Blower',(5.6,.69,z),.435,.58,steel,X,24)
    motor(6.25,.69,z,X)
for u in [4.91,6.85]:
    for v in [3.31,6.89]:box('Pillar',(u,1.06,v),(.084,2.12,.084),cast)
box('Shelter',(5.87,2.18,5.1),(2.39,.126,3.98),white,.036)
group('wwBubbles','08 | Diffuser plume')
for z in [4.1,6.09]:
    for i in range(10):
        for j in range(21):
            pos=(-4.45+i*.84+rng.uniform(-.159,.159),.69+j*.079,z+rng.uniform(-.14,.14))
            cyl('Bubble',pos,rng.uniform(.018,.049),.051,ice if j%3 else aqua,Y,5)

group('wwPress','09 | Screw press and sludge collection')
deck(9.48,2.36,4.13,3.39,2.23)
stairs(8.15,4.04,2.23)
rail((8.84,2.23,4.03),(11.4,2.23,4.03))
for u in [8.35,10.61]:box('Bearing',(u,2.91,2.34),(.28,1.37,1.16),steel,.073)
cyl('Screw press',(9.48,3.12,2.34),.48,2.89,cast,X,32)
for i in range(13):cyl('Filter band',(8.49+i*.16,3.12,2.34),.501,.046,bright,X,24)
motor(7.94,3.12,2.34,X)
rod('Hopper',(10.46,3.54,2.34),(10.46,4.49,2.34),.237,steel,4,.81)
box('Bin',(10.28,.48,5.69),(1.54,.96,1.42),cast,.047)
box('Cake',(10.28,.97,5.69),(1.39,.07,1.31),mud)
rod('Discharge',(10.83,3.24,2.34),(10.28,1.31,5.69),.187,steel)
for u in [8.73,10.13]:
    box('Controls',(u,.89,3.55),(1.02,1.78,.55),white,.042)
    box('Display',(u,1.29,3.84),(.67,.34,.047),navy)
    for j,c in enumerate([green,amber,p.red]):cyl('Control',(u-.23+j*.23,.84,3.85),.059,.065,c,Z)

group('wwPipes','10 | Process pipe rack')
for u in [-11.31,-8.75,-6.19,-3.63]:
    box('Pipe rack',(u,1.42,-7.41),(.11,2.84,.11),cast)
    box('Saddle',(u,2.82,-7.41),(.16,.11,.85),steel)
for j,c in enumerate([feed,returning]):
    u=-11.31+j*.48
    v=-7.63+j*.44
    pipe([(u,.05,-2.76),(u,3.01,-2.76),(u,3.01,v),(-1.67,3.01,v),(-1.67,3.01,-6.61)],c,.128,('XV-20'+str(j+1),0,[1.42,2.02][j]))
pipe([(-10.17,2.88,-.61),(-10.17,3.24,1.95),(-10.17,2.09,1.95)],feed)
pipe([(-7.21,1.91,1.4),(-7.21,1.91,-1.56),(-7.21,2.36,-1.56),(-7.21,2.36,-2.81)],air)
pipe([(-4.58,1.39,-4.14),(-3.13,1.39,-4.14)],cast)
pipe([(-2.58,1.04,-2.65),(-2.58,1.04,1.25),(-2.58,3.36,1.25),(-2.58,3.36,3.27),(-2.58,2.27,3.27)],air,valve=('XV-203',1,2.27))
pipe([(2.67,2.23,3.28),(2.67,3.52,3.28),(2.67,3.52,1.1),(4.12,3.52,1.1),(4.12,4.81,1.1),(4.12,4.81,-4.28),(4.64,4.81,-4.28)],returning)
pipe([(7.29,.93,-4.28),(7.29,.51,-4.28),(10.46,.51,-4.28),(10.46,4.93,-4.28),(10.46,4.93,2.34),(10.46,4.32,2.34)],feed,valve=('XV-204',2,2.95))
pipe([(9.93,4.82,-4.86),(11.27,4.82,-4.86),(11.27,.03,-4.86)],returning,valve=('XV-205',1,2.35))

for tag,(x,h,z,r) in valves.items():
    drain_valve.build((x,h,z),r,title,tag=tag,pivot=(0,0,0),key=tag,state=tag)
bpy.context.view_layer.update()
p.export_web('wastewater.bin')
(p.project/'src'/'plant-valves.json').write_text(json.dumps(valves,indent=2)+'\n',encoding='utf8')
drain_valve.key_states(scene,valves)
scene.world=bpy.data.worlds.new('Soft daylight')
scene.world.color=(.74,.82,.94)
def aim(data,pos,target=(0,2.86,0)):
    ob=bpy.data.objects.new(data.name,data)
    scene.collection.objects.link(ob)
    ob.location=xyz(pos)
    ob.rotation_euler=(xyz(target)-ob.location).to_track_quat('-Z','Y').to_euler()
    return ob
for pos,power in [((-9,19,11),5900),((12,15,-7),4800)]:
    light=bpy.data.lights.new('Softbox','AREA')
    light.energy=power
    light.size=11
    aim(light,pos)
cam=bpy.data.cameras.new('Wastewater')
cam.type='ORTHO'
cam.ortho_scale=32
scene.camera=aim(cam,(11,20,32))
for tag,(x,h,z,r) in valves.items():
    cam=bpy.data.cameras.new(tag)
    cam.type='ORTHO'
    cam.ortho_scale=10*r
    cam.clip_start=3.48
    cam.clip_end=4.64
    aim(cam,(x+1.15,h+.97,z+2.2*r+3.71),(x,h,z+2.2*r))
scene.render.film_transparent=True
scene.render.engine='CYCLES'
scene.cycles.samples=8
scene.cycles.use_denoising=True
scene.render.resolution_x=1600
scene.render.resolution_y=1050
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
bpy.ops.wm.save_as_mainfile(filepath=str(here/'TKN-Wastewater.blend'),compress=True)
