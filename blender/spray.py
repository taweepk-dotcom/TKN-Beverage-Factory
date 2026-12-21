"""T01–T04 CIP distribution, in the Mixing equipment coordinate system."""
import sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
import production as p
from production import (bpy, scene, here, xyz, group, box, rod, cyl, sweep, valve,
                        material, collar, steel, cast, bright, white, X, Y, Z, pi, cos, sin)

scene.name='TKN Beverage Factory | Mixer CIP distribution'
water=material('CIP supply','1078e9')
spray=material('Wash jets','31beff','lit')
centers=[(x,z) for x in (-6.42,-2.76) for z in (-2.69,1.69)]
deck=.006
header=5.16
row=-.52
group('sprayHeader','Supply | Post-heater takeoff')
# Tee off the horizontal segment in cip.py, before the process tank elbow.
sweep('Supply main',[(-12.82,4.02,2.42),(-12.82,header,2.42),
                     (-12.82,header,row),(-2.76,header,row)],.071,water,.21,20)
cyl('Takeoff tee',(-12.82,4.02,2.42),.098,.247,steel,X)
collar((-12.82,4.41,2.42),Y,.071)
valve((-12.82,header,1.31),Z,.071,water)
for x in [-11.93,-9.59,-8.12,-5.44,-3.36]:
    collar((x,header,row),X,.071)
for x in [-10.82,-7.46,-4.79]:
    rod('Flow direction',(x,header,row),(x+.24,header,row),.142,white,20,.071)
for x in [-10.14,-6.42,-2.76]:
    box('Hanger bar',(x,header-.124,row),(.411,.069,.46),cast)
    for s in [-1,1]:
        cyl('Suspension rod',(x,5.55,row+s*.196),.021,.997,steel)
        box('Roof anchor',(x,6.014,row+s*.196),(.166,.043,.113),cast)

for i,(x,z) in enumerate(centers,1):
    group('sprayT0'+str(i),f'T0{i} | Supply valve and twin drops')
    branch=z+.18
    # The row distributor is above the motor cowl. Both drops stop exactly
    # at the open ends of the lances in MixingTank_6000L.py.
    rod('Mixer branch',(x,header,row),(x,header,branch),.056,water,20)
    valve((x,header,(row+branch)/2),Z,.056,water)
    cyl('Splitter',(x,header,branch),.079,.187,steel,X)
    sweep('Twin supply',[(x-.52,4.14+deck,branch),(x-.52,header,branch),
                         (x+.52,header,branch),(x+.52,4.14+deck,branch)],.033,water,.13,16)
    for side in [-1,1]:
        for y in [4.146,4.88]:collar((x+side*.52,y,branch),Y,.033)

# One reusable spray pattern. The lower ring and equatorial holes are
# clocked to the actual drilled ports on the two stainless balls.
group('washJets','Wash | Illustrative spray pattern')
for side in [-1,1]:
    for j in range(8):
        a=2*pi*(j+.27)/8
        for slope in [0,-.58]:
            def point(t):
                return (side*.52+t*cos(a),3.38+slope*t-.55*max(0,t-.104)**2,.18-t*sin(a))
            start=.104 if slope==0 else .090
            for k in range(11):
                t=start+.054*k
                u,y,v=point(t+.036)
                if u*u+v*v>.873**2 or y<2.99:break
                rod('Jet',point(t),point(t+.036),.007,spray,6)
bpy.context.view_layer.update()
p.export_web('spray.bin')

# Embed the actual CIP and mixer geometry in the editable assembly. The four
# mixer copies share mesh data, while their transforms remain independent.
with bpy.data.libraries.load(str(here/'TKN-CIP.blend'),link=False) as (src,dst):
    dst.collections=[name for name in src.collections if ' | ' in name]
for col in dst.collections:
    scene.collection.children.link(col)
    for ob in col.objects:
        if not ob.parent:ob.location+=xyz((-13.5,0,0))
with bpy.data.libraries.load(str(here.parent/'mixer'/'MixingTank_6000L.blend'),link=False) as (src,dst):
    dst.scenes=[name for name in src.scenes if '6000 L mixer' in name]
source=dst.scenes[0]
sprays=p.collection
for i,(x,z) in enumerate(centers,1):
    location=xyz((x,deck,z))
    for part in source.collection.children:
        if part.name.startswith('07_'):continue
        col=bpy.data.collections.new(f'T0{i} | '+part.name)
        scene.collection.children.link(col)
        col.hide_render=col.hide_viewport=part.name.startswith(('01_','02_'))
        for ob in part.objects:
            if ob.type!='MESH':continue
            obj=ob.copy()
            obj.parent=None
            # Both source parents are identity empties. Keep local transforms
            # because the appended scene has no evaluated dependency graph.
            obj.location+=location
            col.objects.link(obj)
    # Match the transparent inspection shell in the interactive view.
    group('shell'+str(i),f'T0{i} | Cutaway envelope')
    cyl('Transparent vessel',(x,2.406,z),.9,2.5,p.glazing,Y,64)
    rod('Cone',(x,.686,z),(x,1.156,z),.062,p.glazing,64,.9)
    instance=bpy.data.objects.new(f'T0{i} | Spray',None)
    scene.collection.objects.link(instance)
    instance.instance_type='COLLECTION'
    instance.instance_collection=sprays
    instance.location=location
scene.collection.children.unlink(sprays)
bpy.data.scenes.remove(source)
scene.world=bpy.data.worlds.new('Studio')
scene.world.color=(.66,.79,.93)
def aim(data,pos,target):
    ob=bpy.data.objects.new(data.name,data)
    scene.collection.objects.link(ob)
    ob.location=xyz(pos)
    ob.rotation_euler=(xyz(target)-ob.location).to_track_quat('-Z','Y').to_euler()
    return ob
for x in [-13,-5]:
    lamp=bpy.data.lights.new('Softbox','AREA')
    lamp.energy=1450
    lamp.size=6
    aim(lamp,(x+1,9,5),(x,2,0))
for name,pos,target,width in [('SpraySupply',(-2,11,20),(-9.36,2.4,0),20),
                              ('SprayBalls',(-2.49,3.46,7),(-2.76,3.47,1.69),2.31)]:
    cam=bpy.data.cameras.new(name)
    cam.type='ORTHO'
    cam.ortho_scale=width
    # Exclude the second row behind T04 from the detail camera.
    if name=='SprayBalls':cam.clip_end=6.5
    ob=aim(cam,pos,target)
    if name=='SpraySupply':scene.camera=ob
scene.render.engine='CYCLES'
scene.cycles.samples=7
scene.cycles.use_denoising=True
scene.render.resolution_x=1440
scene.render.resolution_y=910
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
bpy.ops.wm.save_as_mainfile(filepath=str(here/'TKN-Mixer-CIP.blend'),compress=True)
