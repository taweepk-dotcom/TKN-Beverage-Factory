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

def plate(text,x,y,z,w):
    box(text,(x,y,z),(w,.32,.045),dark,.015)
    label(text,x,y,z+.025,.176)

def sensor(code,x,y,z):
    cyl('Transmitter',(x,y,z),.154,.17,amber,Z,24)
    cyl('Dial',(x,y,z+.09),.131,.02,white,Z,24)
    label(code,x,y,z+.104,.139,dark)

p.group('cipTanks','02 | Solution tanks')
for i,(name,color) in enumerate(zip(['FRESH WATER','CAUSTIC','ACID','SANITIZER'],[water,orange,red,teal])):
    x=-3+2*i
    for dx in sides:
        for dz in sides:
            cyl('Foot',(x+.43*dx,.57,-3+.43*dz),.068,.78,cast)
    cyl(name,(x,2.16,-3),.777,2.56,steel,Y,48)
    for y in [.89,3.42]:
        cyl('Rolled edge',(x,y,-3),.796,.062,bright,Y,48)
    cyl('Code',(x,2.92,-3),.785,.251,color,Y,48)
    cyl('Manway',(x,3.49,-3),.316,.124,cast,Y,36)
    plate(name,x,2.92,-2.201,1.42)
    sensor('LT',x+.45,1.56,-2.31)
    sweep('Outlet',[(x,.9,-3),(x,.49,-3),(x,.49,-1.45)],.063,water)
    valve((x,.49,-1.88),Z,.064,color)
    cyl('Recovery drop',(x,3.89,-3),.066,.77,recovery)
    collar((x,3.73,-3),Y,.066)
    if i:
        sweep('Metering branch',[(x,.68,-3),(x,.68,-1.24),(x,.68+i*.105,-1.24),
                                  (-1.7,.68+i*.105,-1.24),(-1.7,.68+i*.105,-.45)],.037,dosing,.059)

p.group('cipSupply','03 | Feed and temperature control')
def pump(x,z,color,title):
    box('Motor bed',(x,.26,z-.18),(.92,.16,1.02),dark,.03)
    cyl('Motor',(x,.52,z-.35),.192,.52,color,Z,24)
    for j in range(6):
        cyl('Cooling fin',(x,.52,z-.58+j*.074),.222,.036,cast,Z,24)
    cyl('Volute',(x,.52,z),.294,.29,steel,Z,32)
    cyl('Cover',(x,.52,z+.154),.219,.065,color,Z,32)
    cyl('Hub',(x,.52,z+.193),.096,.066,bright,Z)
    plate(title,x,.42,z+.36,1.22)

sweep('Feed header',[(3,.49,-1.45),(-3.36,.49,-1.45),(-3.36,.49,2.42),
                     (-.39,.49,2.42),(-.39,4.02,2.42),(1.42,4.02,2.42),
                     (1.42,4.02,.14),(1.42,2.32,.14)],.075,water,.22)
pump(-2.75,2.42,water,'SUPPLY')
box('Plate heater',(-1.55,.79,2.42),(.84,1.2,.85),dark,.025)
for j in range(12):
    box('Plate',(-1.95+j*.072,.79,2.42),(.046,1.16,.91),steel,.012)
plate('HEATER',-1.55,.93,2.897,.94)
sweep('Steam',[(-1.56,.37,4),(-1.56,.37,3.18),(-1.56,.69,3.18),(-1.56,.69,2.81)],.054,orange)
label('STEAM',-2.01,.44,3.93,.145,dark)
for i,code in enumerate(['TT','FT','PT']):
    y=1.18+.62*i
    collar((-.39,y-.21,2.42),Y,.075)
    sensor(code,-.39,y,2.53)
valve((-.39,3,2.42),Y,.077,blue)
box('Dosing cabinet',(-1.97,.754,-.32),(1.31,1.14,.85),steel,.059)
for j,c in enumerate([orange,red,teal]):
    x=-2.38+j*.41
    cyl('Metering pump',(x,1.57,-.32),.136,.49,cast)
    cyl('Pump head',(x,1.38,-.32),.153,.18,c)
plate('DOSING',-1.97,.94,.115,1.11)
sweep('Injection',[(-2.59,.8,-.32),(-3.36,.8,-.32),(-3.36,.49,-.32)],.055,dosing)
gauge(-3.36,.78,1.26)

p.group('cipProcess','04 | Process vessel and spray ball')
cx,cz=1.42,.14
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
plate('PROCESS',cx,.88,1.394,1.5)
sensor('LT',2.52,1.31,.78)
for j in range(12):
    a,b=[pi*(k/12-.5) for k in [j,j+1]]
    rod('Spray ball',(cx,2.32+.211*sin(a),cz),(cx,2.32+.211*sin(b),cz),
        .211*cos(a),bright,24,.211*cos(b))
for j in range(12):
    a=j*pi/6
    def jet(t):
        return (cx+t*cos(a),2.32-(.68 if j%2 else 1.18)*t*t,cz+t*sin(a))
    for k in range(2,11):
        rod('Spray',jet(k*.1),jet(k*.1+.066),.016,aqua,6)

p.group('cipReturn','05 | Recovery and drain')
sweep('Return',[(cx,.81,cz),(cx,.53,cz),(cx,.53,2.98),(3.83,.53,2.98),
                (3.83,4.27,2.98),(3.83,4.27,-3),(-3,4.27,-3)],.071,recovery,.18)
box('Strainer',(cx,.58,2.06),(.51,.57,.55),cast,.046)
for i in range(6):
    box('Screen',(cx-.18+i*.072,.58,2.341),(.037,.39,.02),dark)
plate('FILTER',cx,.92,2.37,.86)
pump(2.49,2.98,recovery,'RETURN')
sensor('CT',3.83,1.89,3.07)
valve((3.83,1.08,2.98),Y,.07,teal)
sweep('Drain',[(3.83,.53,2.98),(3.83,.53,3.96),(3.83,.21,3.96)],.061,p.gray)
valve((3.83,.53,3.51),Z,.06,amber)
box('Sump',(3.73,.19,3.97),(.52,.036,.46),dark)
label('DRAIN',3.38,.38,4.13,.139,dark)
for x,y,z,axis,c in [(-3.36,.49,1,Z,water),(.47,4.02,2.42,X,water),
                      (3.83,2.81,2.98,Y,recovery),(0,4.27,-3,-X,recovery)]:
    start=p.Vector((x,y,z))
    rod('Direction',start,start+.27*axis,.151,c,20,.022)

p.group('cipPanel','06 | PLC and field signals')
box('Post',(-3.13,1,0.48),(.18,1.65,.18),cast)
box('PLC',(-3.13,1.84,0.48),(1.44,1.61,.31),steel,.065)
box('HMI',(-3.13,1.97,0.64),(1.29,1.13,.034),dark,.025)
label('CIP  /  PLC',-3.13,2.39,0.663,.153,aqua)
for j,title in enumerate(['TT   Temperature','CT   Conductivity','FT   Flow','LT   Level','PT   Pressure']):
    y=2.21-j*.162
    label(title,-3.2,y,0.663,.106)
    cyl('Status',(-2.63,y,0.668),.038,.018,green,Z)
for j,c in enumerate([green,amber,red]):
    cyl('Pushbutton',(-3.48+j*.35,1.23,0.66),.081,.077,c,Z)
for j in range(15):
    box('Signal',(-3.13,.204,.48+j*.217),(.025,.016,.13),orange)
for j in range(32):
    box('Signal',(-3.13+j*.217,.204,3.73),(.13,.016,.025),orange)

bpy.context.view_layer.update()
p.export_web('cip.bin')
scene.world=bpy.data.worlds.new('Studio')
scene.world.color=(.64,.74,.84)
def aim(data,pos):
    ob=bpy.data.objects.new(data.name,data)
    scene.collection.objects.link(ob)
    ob.location=xyz(pos)
    ob.rotation_euler=(xyz((0,1.53,0))-ob.location).to_track_quat('-Z','Y').to_euler()
    return ob
for pos,power in [((-5,9,6),1300),((6,7,-3),1050)]:
    light=bpy.data.lights.new('Softbox','AREA')
    light.energy=power
    light.size=6
    aim(light,pos)
cam=bpy.data.cameras.new('CIP')
cam.type='ORTHO'
cam.ortho_scale=13.2
scene.camera=aim(cam,(-2.4,14.2,17))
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
