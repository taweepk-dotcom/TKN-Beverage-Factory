"""CIP effluent line and east road bridge, in the factory's L1 coordinates."""
import sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
import production as p
import drain_valve
from production import (bpy,scene,here,xyz,group,box,rod,cyl,sweep,collar,material,
                        dark,cast,steel,bright,amber,white,black,green,X,Y,Z,sides,pi)

scene.name='TKN Beverage Factory | CIP drain to wastewater'
navy=material('Rack enamel','1a3952')
stripe=material('Safety yellow','ffbe16')
line=material('Effluent copper','bf612c')
concrete=material('Concrete','abb8c1')
teal=material('Drive','008585')
road=material('Asphalt','414b59')
origin=(-18.67,.21,3.86)
outlet=(44.69,1.76,8.24)
height=5.51
crossing=2.72
west,east=29.67,43.06
mid=(east+west)/2

def arrow(x,z):
    rod('Flow to treatment',(x-.19,height,z),(x+.19,height,z),.225,white,24,.136)

def flange(x,z):
    collar((x,height,z),X,.14)
    for s in sides:
        for t in sides:
            cyl('Stud',(x,height+s*.123,z+t*.123),.024,.167,cast,X,8)

def label(text,x,y,z,size,color=white):
    p.lettering(text,(x,y,z),size,color)
    font=next(o for o in p.collection.objects if o.type=='FONT')
    font.data.resolution_u=4
    data=bpy.data.meshes.new_from_object(font.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    bpy.data.objects.remove(font,do_unlink=True)
    ob=bpy.data.objects.new(text,data)
    p.collection.objects.link(ob)
    ob.parent=p.root
    ob.location=xyz((x,y,z))
    ob.rotation_euler.x=pi/2
    p.objects.append((p.batch,ob,color))

# Split the long run into local frames for the half-millimetre web mesh format.
group('drainPump','01 | Sump lift pump',(-19,0,0))
sweep('Sump suction',[origin,(-18.67,.091,3.86),(-18.67,.091,4.78),(-18.67,.52,4.78)],.061,cast,.072)
box('Pump bed',(-18.97,.103,4.78),(1.04,.18,.66),navy,.038)
cyl('Volute',(-18.67,.491,4.78),.303,.255,steel,X,32)
cyl('Drive',(-19.111,.49,4.78),.21,.604,teal,X,24)
for j in range(7):cyl('Cooling fin',(-19.34+j*.069,.49,4.78),.235,.029,cast,X)
cyl('Cover',(-18.52,.491,4.78),.227,.064,teal,X)
cyl('Discharge',(-18.67,.78,4.78),.126,.48,line)
collar((-18.67,.99,4.78),Y,.135)
group('drainWest','02 | Mixing riser and suspended main',(-9,0,0))
sweep('Discharge riser',[(-18.67,1,4.78),(-18.67,height,4.78),(0,height,4.78)],.134,line,.47,24)
for h in [1.39,2.74,4.82]:collar((-18.67,h,4.78),Y,.14)
cyl('Valve body',(-18.67,1.69,4.78),.194,.245,steel)
cyl('Stem',(-18.67,1.69,5.01),.048,.26,cast,Z)
cyl('Isolation wheel',(-18.67,1.69,5.159),.15,.055,stripe,Z)
for j in range(2):
    cyl('Riser clips',(-18.67,2.31+j*1.98,4.78),.164,.081,navy)
    box('Bracket',(-18.67,2.31+j*1.98,5.01),(.11,.084,.44),navy)

def overhead(xs):
    for x in xs:
        box('Suspension beam',(x,5.301,4.78),(.139,.117,.696),navy)
        for s in sides:
            cyl('Hanger',(x,5.665,4.78+s*.253),.029,.79,cast)
            box('Anchor',(x,6.021,4.78+s*.253),(.244,.048,.142),navy)
        cyl('Saddle',(x,height,4.78),.159,.175,steel,X)
        flange(x+.68,4.78)
        arrow(x+1.49,4.78)
overhead([-17,-11,-5])
group('drainEast','03 | Packing header and wall sleeve',(14,0,0))
sweep('East header',[(0,height,4.78),(25.62,height,4.78),(25.62,height,crossing),(28,height,crossing)],.134,line,.54,24)
overhead([1,7,13,19,23])
cyl('Wall sleeve',(27.12,height,crossing),.262,.315,navy,X,32)
flange(27.52,crossing)

group('drainSpan','04 | East road crossing and inlet tie-in',(37,0,0))
# Offset the downcomer from the existing plant rack post at (44.69,3.59).
valve_y=3.44
pipe_r=.134
assert 2.55+1.05*pipe_r < valve_y < 4.48-1.05*pipe_r
sweep('Bridge main',[(28,height,crossing),(44.28,height,crossing),
                     (44.28,valve_y+1.05*pipe_r,crossing)],pipe_r,line,.44,24)
sweep('Inlet main',[(44.28,valve_y-1.05*pipe_r,crossing),
                     (44.28,1.76,crossing),(44.28,1.76,5.04),
                     (44.69,1.76,5.04),outlet],pipe_r,line,.44,24)
for x in [29,33.24,39.56,43.68]:flange(x,crossing)
for x in [30.45,34.53,38.41,42.18]:arrow(x,crossing)
for h in [2.36,4.66]:collar((44.28,h,crossing),Y,.14)
for z in [5.91,7.88]:collar((44.69,1.76,z),Z,.14)
# The receiving tee and flange belong to the treatment skid.
for x,z in [(44.28,4.13),(44.69,6.98)]:
    box('Inlet support',(x,.443,z),(.115,2.25,.115),navy)
    box('Pipe shoe',(x,1.57,z),(.499,.12,.24),steel)
    box('Foot',(x,-.62,z),(.44,.12,.44),concrete)

group('rack','05 | Clear-span steel truss',(37,0,0))
for x,ground in [(west,-.658),(east,-.855)]:
    for s in sides:
        z=crossing+.71*s
        box('Pier',(x,ground+.251,z),(.713,.502,.704),concrete,.042)
        box('Base plate',(x,ground+.54,z),(.591,.081,.59),navy)
        for i in sides:
            for j in sides:cyl('Anchor bolt',(x+i*.233,ground+.605,z+j*.23),.039,.12,cast,Y,6)
        box('Column',(x,(ground+5.59)/2,z),(.289,5.59-ground,.289),navy,.018)
        for j in range(5):
            box('Guard stripe',(x,ground+.72+.281*j,z),(.301,.147,.301),stripe)
        rod('Knee brace',(x,3.87,z),(x+(1.2 if x==west else -1.2),5.019,z),.082,navy,8)
    for j in range(2):
        for s in sides:
            rod('Portal bracing',(x,.99+j*1.93,crossing+s*.69),(x,2.92+j*1.93,crossing-s*.69),.053,cast,8)
    box('Cap beam',(x,5.026,crossing),(.43,.26,1.88),navy,.016)
span=east-west
for s in sides:
    z=crossing+s*.71
    for y in [5.064,6.29]:
        box('Chord',(mid,y,z),(span+.39,.174,.174),navy,.014)
    for i in range(12):
        u=west+span*i/12
        a,b=(5.07,6.28) if i%2==0 else (6.28,5.07)
        rod('Diagonal',(u,a,z),(u+span/12,b,z),.067,cast,8)
        cyl('Gusset',(u,a,z),.13,.23,navy,Z,8)
        cyl('Fastener',(u,a,z+s*.127),.055,.033,bright,Z,6)
    box('High visibility trim',(mid,4.965,z),(span,.066,.187),stripe)
    for i in range(4):
        x=west+span*i/3
        box('Beacon base',(x,6.413,z),(.21,.092,.21),dark)
        cyl('Amber marker',(x,6.566,z),.079,.219,p.heat)
for j in range(7):
    x=west+span*j/6
    box('Cross member',(x,5.201,crossing),(.164,.123,1.55),cast)
    box('Support shoe',(x,5.307,crossing),(.204,.124,.46),navy)
    cyl('Band',(x,height,crossing),.159,.141,bright,X)
    box('Top tie',(x,6.29,crossing),(.124,.112,1.52),navy)
box('Route board',(mid,5.68,crossing+.846),(5.43,.895,.104),navy,.044)
box('Board stripe',(mid,5.298,crossing+.91),(5.203,.054,.022),stripe)
label('CIP   /   WASTEWATER',mid-.288,5.706,crossing+.902,.372)
box('Arrow',(mid+2.049,5.716,crossing+.91),(.49,.078,.035),white)
rod('Tip',(mid+2.22,5.716,crossing+.91),(mid+2.507,5.716,crossing+.91),.16,white,4,.001)

drain_valve.build((44.28,valve_y,crossing),pipe_r,label,bolts=8)
for key,ob,mat in p.objects:
    ob.location-=p.groups[key].location
bpy.context.view_layer.update()
p.export_web('drain.bin')
drain_valve.key_states(scene)

# The mixer assembly already contains the skid at -13.5 m. Translate its
# roots together so the spray header and drain meet in one editable scene.
with bpy.data.libraries.load(str(here/'TKN-Mixer-CIP.blend'),link=False) as (src,dst):
    dst.scenes=[name for name in src.scenes if 'Mixer CIP distribution' in name]
mixing=dst.scenes[0]
bay=bpy.data.collections.new('Mixing | CIP and T01-T04')
scene.collection.children.link(bay)
for col in mixing.collection.children:
    bay.children.link(col)
for ob in mixing.collection.objects:
    if ob.instance_type=='COLLECTION':bay.objects.link(ob)
for ob in bay.all_objects:
    if not ob.parent:ob.location+=xyz((-9,0,-.1))
bpy.data.scenes.remove(mixing)

for file,offset in [('TKN-Wastewater',(56,-.685,11))]:
    with bpy.data.libraries.load(str(here/(file+'.blend')),link=False) as (src,dst):
        dst.collections=[n for n in src.collections if ' | ' in n]
    parent=bpy.data.collections.new(file)
    scene.collection.children.link(parent)
    # Keep the screen's driven translation relative to its local foundation.
    site=bpy.data.objects.new('Treatment foundation origin',None)
    parent.objects.link(site)
    site.location=xyz(offset)
    for collection in dst.collections:
        parent.children.link(collection)
        for ob in collection.objects:
            if not ob.parent:ob.parent=site
group('context','06 | Road context')
box('Production slab',(0,-.31,1),(54,.62,27),concrete)
box('Landscaping',(55,-.982,2),(25,.24,24),material('Lawn','8aaa72'))
box('Verge',(36,-.977,1),(18,.237,27),concrete)
box('Road',(35.84,-.894,1),(10.28,.178,27),road)
for x in [29.79,41.58]:box('Sidewalk',(x,-.759,1),(1.82 if x<31 else 1.2,.202,27),concrete)
for x in [31.04,35.74,35.94,40.64]:box('Line',(x,-.797,1),(.079,.013,27),white)
for x in [33.44,38.24]:
    for j in range(8):box('Lane marking',(x,-.795,-11+j*3.4),(.098,.014,1.71),white)
scene.world=bpy.data.worlds.new('Daylight')
scene.world.color=(.79,.87,.98)
def aim(data,pos,target):
    ob=bpy.data.objects.new(data.name,data)
    scene.collection.objects.link(ob)
    ob.location=xyz(pos)
    ob.rotation_euler=(xyz(target)-ob.location).to_track_quat('-Z','Y').to_euler()
    return ob
for x in [-14,13,36,56]:
    light=bpy.data.lights.new('Area','AREA')
    light.energy=4800
    light.size=14
    aim(light,(x-5,16,11),(x,2,3))
for name,pos,target,width in [('PipeRack',(26,13,24),(37,3,3),25),('DrainRoute',(24,49,67),(20,2,5),101),
                              ('TreatmentInlet',(36,6,7),(44.69,1.76,8.24),7.8),
                              ('SkidConnections',(-23,16,19),(-18.36,2.45,-.1),20)]:
    cam=bpy.data.cameras.new(name)
    cam.type='ORTHO'
    cam.ortho_scale=width
    view=aim(cam,pos,target)
    if name=='PipeRack':scene.camera=view
for name in ('ValveOpen','ValveClosed'):
    cam=bpy.data.cameras.new(name)
    cam.type='ORTHO'
    cam.ortho_scale=1.54
    cam.clip_start=3.16
    cam.clip_end=5.35
    aim(cam,(45.82,valve_y+1.42,crossing+4.03),(44.28,valve_y,crossing+.29))
    scene.timeline_markers['OPEN' if name=='ValveOpen' else 'CLOSED'].camera=scene.objects[name]
scene.camera=scene.objects['ValveOpen']
scene.render.engine='CYCLES'
scene.cycles.samples=6
scene.cycles.use_denoising=True
scene.render.resolution_x=1440
scene.render.resolution_y=900
scene.render.resolution_percentage=100
scene.render.film_transparent=True
bpy.context.view_layer.update()
for screen in bpy.data.screens:
    for area in screen.areas:
        if area.type=='VIEW_3D':
            view=area.spaces.active
            view.region_3d.view_perspective='CAMERA'
            view.shading.color_type='MATERIAL'
            view.overlay.show_overlays=False
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(here/'TKN-Drain.blend'),compress=True)
