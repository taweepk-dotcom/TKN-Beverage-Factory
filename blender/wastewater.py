"""TKN Beverage Factory | illustrative wastewater plant. X, elevation, Z in metres."""
import sys
from pathlib import Path
from random import Random
sys.path.insert(0, str(Path(__file__).resolve().parent))
import production as p
import drain_valve, json
import treatment_detail as detail
from production import (bpy, scene, here, xyz, box, cyl, rod, mesh, group, sweep,
                        material, steel, cast, bright, dark, white, blue, teal,
                        green, amber, aqua, X, Y, Z, sides, pi, sin, cos, Vector)

scene.name = 'TKN Beverage Factory | Wastewater treatment'
rng = Random(45)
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

# The supplied view uses a square slab seen from the (+X,+Z) diagonal.
# All equipment is laid out about its centre, then registered to the fixed inlet.
offset=-2.55
angle=pi/4
tau=2*pi
navy=material('Blue vitreous liner','203353','inox',.37)
edge=material('Lapped seams','2e405f','inox')
gold=material('Galvanized yellow rails','edb735','inox',.32)
stone=material('Formed concrete','b6b4ad',rough=.81)
slab=material('Concrete coping','d3cfc8',rough=.69)
mud=material('Granules','574131',rough=.9)
liquor=material('Aerobic liquor','908065',rough=.18)
feed=material('Copper brown','85573e','inox')
returning=material('Recovered water','367849','inox')
air=material('Compressed air','28639b','inox')
smoke=material('Amber section','966e46','glass')
window=material('Water section','6eacb2','glass')
silver=material('Aluminium frames','bac0c4','inox')
graphite=material('Cast iron','414954','inox')
decksteel=material('Grating','6d7980','inox')
charcoal=material('Panel gaps','303a40')
cream=material('Baffle','d7c782')
foam=material('Aerated scum','e1d4b4')
offwhite=material('Painted housing','e5e2db')
def grain(mat,scale,strength,distance):
    tree=p.palette[mat][0].node_tree
    noise=tree.nodes.new('ShaderNodeTexNoise')
    coords=tree.nodes.new('ShaderNodeTexCoord')
    noise.inputs['Scale'].default_value=scale
    noise.inputs['Detail'].default_value=4
    bump=tree.nodes.new('ShaderNodeBump')
    bump.inputs['Strength'].default_value=strength
    bump.inputs['Distance'].default_value=distance
    tree.links.new(coords.outputs['Object'],noise.inputs['Vector'])
    tree.links.new(noise.outputs['Fac'],bump.inputs['Height'])
    shader=tree.nodes.get('Principled BSDF')
    tree.links.new(bump.outputs['Normal'],shader.inputs['Normal'])
    # The web material retains the base tint. Cycles also resolves aggregate,
    # suspended solids and the fine ripples at the surface.
    tones=tree.nodes.new('ShaderNodeMixRGB')
    rgb=shader.inputs['Base Color'].default_value[:3]
    low,high=(.22,1.85) if mat in [liquor,detail.pool,mud,foam,detail.bronze] else (.58,1.32)
    for i,k in enumerate((low,high),1):tones.inputs[i].default_value=(*(c*k for c in rgb),1)
    tree.links.new(noise.outputs['Fac'],tones.inputs[0])
    tree.links.new(tones.outputs[0],shader.inputs['Base Color'])
for m in [slab,stone,mud,foam,detail.bronze]:
    grain(m,19,.46,.037)
for m in [liquor,detail.pool,detail.brackish]:
    grain(m,5,.53,.051)
for m in [navy,gold,silver,steel,cast,feed,returning,air]:
    p.palette[m][0].node_tree.nodes.get('Principled BSDF').inputs['Metallic'].default_value=.53

def rail(a,b,color=gold):
    a,b=Vector(a),Vector(b)
    for h in [.32,.63]:rod('Rail',a+h*Y,b+h*Y,.016,color,10)
    count=int((b-a).length/.94)+1
    for i in range(count+1):
        pt=a.lerp(b,i/count)
        rod('Stanchion',pt,pt+.634*Y,.018,color,10)

def grate(x,y,z,w,d):
    box('Open grid',(x,y-.056,z),(w,.098,d),decksteel,.01)
    for j in range(int(d/.065)):
        box('Tread bar',(x,y,z-d/2+.033+j*.065),(w,.015,.018),cast)
    for s in sides:
        box('Edge beam',(x+s*w/2,y-.066,z),(.045,.156,d),silver)
        box('End beam',(x,y-.066,z+s*d/2),(w,.156,.045),silver)

def deck(x,z,w,d,h,entrance=False):
    grate(x,h,z,w,d)
    for s in sides:
        u=x+s*(w/2-.07)
        rail((u,h,z-d/2),(u,h,z+d/2))
        box('Kickboard',(u,h+.055,z),(.036,.113,d),gold)
        for t in sides:
            v=z+t*(d/2-.07)
            box('Leg',(u,h/2,v),(.091,h,.091),cast)
            box('Foot',(u,.035,v),(.242,.058,.242),graphite)
            if not entrance or s<0:rod('Brace',(u,.12,v),(u,h-.16,2*z-v),.031,cast)
        if not entrance or s<0:rail((x-w/2,h,z+s*d/2),(x+w/2,h,z+s*d/2))

def stairs(x,z,h):
    n=round(h/.19)
    for i in range(n):
        box('Step',(x,h*(1-i/n)-.036,z+.229*i),(.728,.07,.23),silver,.008)
    for s in sides:
        u=x+s*.36
        rod('Stringer',(u,h-.115,z),(u,.035,z+n*.229),.061,cast,6)
        rail((u,h,z),(u,0,z+n*.229))

def drive(x,y,z,axis=Z,r=.167,c=air):
    pt=Vector((x,y,z))
    cyl('Motor body',pt,r,2.85*r,c,axis,28)
    v=axis.orthogonal().normalized()
    for i in range(19):
        a=i*tau/19
        cyl('Cooling fin',pt+r*(cos(a)*v+sin(a)*axis.cross(v)),.009,2.42*r,c,axis,6)
    for s in sides:
        cyl('End bell',pt+s*axis*1.423*r,r*1.03,.27*r,c,axis,32)
        cyl('Bearing boss',pt+s*axis*1.61*r,r*.64,.18*r,cast,axis,24)
    box('Terminal',pt+(Y if axis!=Y else X)*r,(r,r,r),graphite,.021)

def arrow(a,b,c):
    u,v=Vector(a),Vector(b)
    d=(v-u).normalized()
    rod('Flow direction',u,v-d*.14,.028,c,8)
    rod('Arrow head',v-d*.14,v,.086,c,12,.001)

def polar(x,z,r,a,y):
    return (x+r*sin(a),y,z+r*cos(a))
def arc(x,z,r,y,color,gap=0,thick=.016):
    for j in range(64):
        a=angle+gap+(tau-2*gap)*j/64
        rod('Ring',polar(x,z,r,a,y),polar(x,z,r,a+(tau-2*gap)/64,y),thick,color,8)
def course(x,z,r1,r2,y1,y2,c,g1,g2):
    # Independent opening angles taper the two lower corners of the section.
    vs=[];fs=[]
    for i in range(81):
        for r,h,g in [(r1,y1,g1),(r2,y2,g2),(r2-.066,y2,g2),(r1-.066,y1,g1)]:
            vs.append(polar(x,z,r,angle+g+(tau-2*g)*i/80,h))
        if i:
            k=(i-1)*4
            for j in range(4):
                u=k+j;v=k+(j+1)%4
                fs.append((u,u+4,v+4,v))
    mesh('Section shell',vs,fs+[(0,1,2,3),(323,322,321,320)],c,smooth=range(0,len(fs),2))
    if g2 or g1:
        for s in sides:
            rod('Cut rim',polar(x,z,r1-.03,angle+s*g1,y1),polar(x,z,r2-.03,angle+s*g2,y2),.019,cast,8)

group('wwSite','01 | Concrete equipment plinth')
box('Foundation',(0,-.216,0),(18,.432,18),stone,.018)
box('Slab',(0,-.018,0),(17.99,.055,17.99),slab,.012)
group('wwReactor','02 | Bolted reactor and helical stair')
x,z=-4.74,-5.64
gap=.581
cyl('Footing',(x,.105,z),2.226,.21,stone,Y,96)
course(x,z,2.11,2.11,.2,1.42,navy,0,0)
course(x,z,2.11,2.11,1.42,2.0,navy,.149,gap)
course(x,z,2.11,2.11,2,4.91,navy,gap,gap)
course(x,z,2.135,.519,4.91,5.205,navy,gap,gap)
for j,h in enumerate([.24,1.08,2.07,3.05,4.02,4.91]):
    arc(x,z,2.115,h,edge,gap if j>1 else 0,.014)
for i in range(15):
    a=angle+gap+(tau-2*gap)*i/14
    rod('Lap',polar(x,z,2.111,a,.24),polar(x,z,2.111,a,4.91),.013,edge)
    rod('Rib',polar(x,z,2.124,a,4.93),polar(x,z,.518,a,5.22),.017,edge)
    rod('Upright',polar(x,z,2.106,a,4.91),polar(x,z,2.106,a,5.56),.016,gold)
    for k in range(34):cyl('Panel bolt',polar(x,z,2.13,a,.287+k*.139),.012,.021,silver,Vector((sin(a),0,cos(a))),6)
for h in [4.949,5.245,5.56]:arc(x,z,2.11,h,gold,gap)
for h in [5.33,5.66,5.92]:arc(x,z,.516,h,gold)
for i in range(6):
    a=i*pi/3
    rod('Cage',polar(x,z,.516,a,5.21),polar(x,z,.516,a,5.92),.015,gold)
cyl('Drive table',(x,5.22,z),.535,.097,cast,Y,48)
drive(x,5.733,z,Y,.109,silver)
for a in [angle-.81,angle+1.94]:
    pt=polar(x,z,1.23,a,5.122)
    cyl('Manway',pt,.169,.166,cast,Y,32)
    cyl('Lid',Vector(pt)+Y*.095,.19,.036,bright,Y,32)
for j in range(16):
    a=tau*j/16
    cyl('Shell lug',polar(x,z,2.14,a,.315),.049,.148,cast)
    box('Hold down',polar(x,z,2.14,a,.243),(.163,.06,.148),graphite)
for s in sides:
    a=angle+s*.514
    u,_,v=polar(x,z,1.34,a,1.24)
    pipe([(u,1.71,v),(u,4.076,v),(u-.425,4.076,v),(u-.425,3.774,v)],gold if s<0 else silver,.048)
    cyl('Gauge',polar(x,z,1.34,a,4.045),.076,.066,cast,Z)
for y,r,h,c in [(.99,2.029,1.52,mud),(2.405,2.024,1.322,smoke),(3.47,2.032,.786,detail.haze),(3.85,2.028,.033,cream)]:
    cyl('Process stratum',(x,y,z),r,h,c,Y,80)
detail.ripple(x,1.758,z,4.03,4.03,mud,True)
detail.ripple(x,3.071,z,4.029,4.029,detail.bronze,True)
def spiral(t,r,h=0):
    return polar(x,z,r,angle+.162+2.31*t,.137+4.793*t+h)
for j in range(31):
    t=j/30
    box('Grated tread',spiral(t,2.413),(.552,.075,.201),cast,.005).rotation_euler.z=angle+.162+2.31*t-pi/2
    if j%3==0:
        for r in [2.164,2.693]:rod('Post',spiral(t,r),spiral(t,r,.62),.015,gold)
for r in [2.164,2.693]:
    for h in [-.078,.318,.622]:
        sweep('Stair stringer' if h<0 else 'Helical handrail',[spiral(j/30,r,h) for j in range(31)],.067 if h<0 else .017,cast if h<0 else gold,.018,8)
box('Landing',spiral(1,2.21),(.71,.089,.58),silver)
group('wwClarifier','03 | Clarifier and radial scraper')
x,z=1.86,-6.44
for a in [0,pi/2,pi,3*pi/2]:
    for b in [a-.36,a+.36]:
        u,_,v=polar(x,z,1.755,b,0)
        box('Stanchion',(u,.985,v),(.083,1.97,.083),cast)
        box('Foot pad',(u,.037,v),(.244,.057,.244),cast)
        rod('Diagonal',(u,.146,v),polar(x,z,1.755,2*a-b,1.832),.022,cast)
course(x,z,.304,2.02,.727,1.948,stone,0,.515)
course(x,z,2.02,2.02,1.948,3.835,stone,.515,.564)
course(x,z,2.06,2.06,3.835,3.924,slab,.564,.564)
rod('Sludge',(x,.755,z),(x,1.82,z),.249,mud,72,1.806)
rod('Lower zone',(x,1.82,z),(x,1.96,z),1.806,window,72,1.937)
cyl('Settling zone',(x,2.772,z),1.94,1.627,window,Y,80)
detail.ripple(x,3.582,z,3.852,3.852,detail.pool,True)
for j in range(102):
    a=j*tau/102
    box('Weir tooth',polar(x,z,1.885,a,3.622),(.078,.092,.031),cast).rotation_euler.z=a
cyl('Drive column',(x,2.91,z),.074,2.2,cast)
cyl('Feedwell',(x,3.368,z),.294,.594,cast,Y,36)
cyl('Drive',(x,3.79,z),.348,.306,silver,Y,36)
grate(x,4.035,z-.836,.493,2.49)
for s in sides:rail((x+.24*s,4.035,z+.407),(x+.24*s,4.035,z-2.08),silver)
group('wwRake','04 | Rotary scraper',(x+offset,1.986,z))
box('Rake',(0,0,0),(3.53,.075,.119),graphite)
for s in sides:
    rod('Tie',(0,1.14,0),(1.74*s,0,0),.021,silver)
    for j in range(6):box('Blade',(s*(.21+.263*j),-.065,0),(.047,.128,.289),cast)

def aeration_basin(x,z,w,d,h):
    box('Slab',(x,.116,z),(w+.097,.232,d+.097),stone,.022)
    # Solid far walls. Leave a corner window, sloping inward at its foot.
    x0,x1=x-w/2,x+w/2
    z0,z1=z-d/2,z+d/2
    box('Back wall',(x-.101,h/2,z0+.102),(w-.202,h,.205),stone,.006)
    box('Left wall',(x0+.103,h/2,z),( .206,h,d-.408),stone,.006)
    for side in [False,True]:
        start=(z0 if side else x0)
        end=(z1 if side else x1)
        limit=start+(2.81 if side else 2.26)
        def point(u,y,t):return (x1-t,y,u) if side else (u,y,z1-t)
        a=(start+limit)/2
        dims=(.202,h,limit-start) if side else (limit-start,h,.202)
        box('Reveal',point(a,h/2,.101),dims,stone,.009)
        pts=[(limit,.22),(limit+.52,.22),(limit,1.065)]
        mesh('Shoulder',[point(u,y,t) for t in [0,.201] for u,y in pts],
             [(0,1,2),(5,4,3),(0,3,4,1),(1,4,5,2),(2,5,3,0)],stone)
    for s in sides:
        box('Casting joint',(x0+.107,h*.51,z+s*.264*d),(.218,.012,.012),cast)
    box('Substrate',(x,.243,z),(w-.4,.024,d-.4),mud)
    box('Water section',(x+.093,(h+.023)/2,z+.093),(w-.243,h-.452,d-.243),smoke)
    # Keep foam and liquid on one moving surface, separate from the walls.
    group('wwWaves','07b | Aeration surface and foam')
    detail.ripple(x+.093,h-.205,z+.093,w-.238,d-.238,liquor,foam=True)

group('wwInlet','05 | Screen, balance tank and chemical totes')
detail.balance_tank(-4.88,5.82,3.14,3.58,2.2,stone,slab)
deck(-7.59,6.25,1.79,3.81,1.81)
for s in sides:
    rod('Cross brace',(-7.59+s*.825,.15,8.085),(-7.59-s*.825,1.665,8.085),.025,cast)
    box('Toe plate',(-7.59,1.871,6.25+s*1.9),(1.79,.105,.035),gold)
for i in range(20):
    box('Grating rib',(-8.414+i*.087,1.813,6.25),(.012,.015,3.75),silver)
detail.headworks_screen(-7.59,1.81,6.51,drive)

# The vertical shaft drives a horizontal propeller facing the open corner.
mx,mz=-4.43,6.45
axis=(X+Z).normalized()
hub=Vector((mx,.837,mz))+axis*.226
grate(mx,2.337,5.82,.492,3.666)
for s in sides:
    rail((mx+s*.24,2.337,3.991),(mx+s*.24,2.337,7.648),silver)
    box('Bridge saddle',(mx,2.221,5.82+s*1.703),(.578,.045,.213),graphite)
    for j in range(3):
        cyl('Bridge bolt',(mx+s*.199,2.357,5.82+(j-1)*1.716),.024,.036,steel,Y,6)
drive(mx,2.688,mz,Y,.117)
for h,r,l,c in [(2.367,.163,.065,cast),(2.445,.115,.108,air),(2.505,.149,.049,steel),
                (1.562,.032,1.476,silver),(.931,.066,.189,cast)]:
    cyl('Mixer spindle',(mx,h,mz),r,l,c,Y,32)
cyl('Angle gearbox',hub-axis*.257,.129,.308,cast,axis,32)
cyl('Output flange',hub-axis*.142,.154,.048,steel,axis,28)

# Forklift pallet, caged IBC, solution drums and wall mounted metering pumps.
px=-2.283
for v in [4.226,5.62,7.014]:
    box('Pallet runner',(px,.092,v),(1.067,.162,.092),cast,.008)
for s in sides:
    box('Pallet rail',(px+s*.523,.134,5.62),(.051,.084,2.877),steel)
box('Spill tray',(px,.164,5.62),(1.077,.04,2.886),graphite,.007)
start=len(p.objects)
detail.tote(0,0)
for _,ob,_ in p.objects[start:]:
    ob.scale*=.76
    ob.location=ob.location*.76+xyz((px,.184,6.49))
box('IBC plate',(px+.451,.797,6.49),(.019,.219,.289),offwhite,.01)
for s in sides:
    cyl('IBC fastener',(px+.467,.804,6.49+s*.077),.017,.017,graphite,X)
box('Outlet guard',(px+.019,.422,6.974),(.262,.179,.071),steel,.015)
cyl('Outlet tap',(px,.426,7.029),.055,.104,dark,Z)
box('Tap lever',(px,.505,7.02),(.175,.025,.039),p.red)
for j,c in enumerate([cast,blue]):
    v=5.443-j*.763
    cyl('Chemical drum',(px,.587,v),.282,.796,c,Y,44)
    for h in [.203,.454,.736,.97]:
        cyl('Rolled rib',(px,h,v),.294,.029,c,Y,44)
    cyl('Lid rim',(px,.99,v),.292,.034,graphite,Y,44)
    cyl('Drum lid',(px,1.013,v),.27,.017,c,Y,44)
    cyl('Bung',(px+.153,1.032,v),.035,.026,steel)
    box('Batch label',(px+.281,.584,v),(.013,.153,.188),white)
    for i in range(3):
        box('Label rule',(px+.29,.622-.029*i,v),(.008,.009,.105),detail.rib)
    u=-2.918
    q=5.956-j*.603
    y=1.345+j*.073
    box('Dosing bracket',(-3.102,y-.104,q),(.427,.04,.26),steel)
    drive(u-.107,y+.045,q,Y,.082,air)
    cyl('Metering head',(u+.036,y,q),.087,.173,graphite,X,24)
    cyl('Metering dial',(u+.126,y,q),.056,.027,steel,X,24)
    cyl('Adjustment',(u+.146,y,q),.027,.047,dark,X,12)
    sweep('Drum suction',[(px-.084,1.01,v),(px-.084,1.166,v),(u,1.166,v),
                          (u,1.166,q),(u,y,q)],.019,gold,.069)
    sweep('Dosing lance',[(u,y,q),(u,2.366,q),(-4.066,2.366,q),(-4.066,1.728,q)],.022,air if not j else gold,.091)
    for h in [y+.114,y+.301,2.119]:
        cyl('Tube fitting',(u,h,q),.04,.071,steel,Y,8)
    cyl('Isolator',(u,y+.221,q),.051,.116,graphite,Y,8)
    box('Lever',(u+.082,y+.225,q),(.206,.022,.041),blue)
    box('Wall stay',(-3.12,y+.298,q),(.396,.036,.044),cast)
    cyl('Suction adapter',(px-.084,1.047,v),.046,.079,cast,Y,8)
group('wwImpeller','05b | Wet well propeller',hub+offset*X)
detail.propeller(axis)

group('wwFloat','06 | Dissolved air separator and pumps')
x,z=-6.046,-1.188
for s in sides:
    for t in sides:
        box('Tube frame',(x+s*1.61,1.154,z+t*.77),(.074,2.308,.074),cast)
        box('Pad',(x+s*1.61,.043,z+t*.77),(.213,.059,.213),cast)
    box('End',(x+s*1.61,1.894,z),(.089,.96,1.573),silver)
    box('Flotation rim',(x,2.351,z+s*.775),(3.32,.114,.113),silver)
    box('Section',(x,1.874,z+s*.778),(3.169,.88,.032),window if s>0 else cast)
    box('Lower rim',(x,1.397,z+s*.776),(3.31,.094,.095),steel)
detail.hopper(x,z,3.23,1.553,.491,1.426,cast)
box('Water',(x,1.793,z),(3.127,.751,1.53),smoke)
detail.ripple(x,2.167,z,3.135,1.45,foam)
detail.plume([(x-1.38+i*.219,z+.631,1.436,2.165) for i in range(13)],27)
for j in range(165):
    cyl('Sludge froth',(x+rng.uniform(-1.12,1.12),rng.uniform(2.176,2.24),z+rng.uniform(-.652,.652)),rng.uniform(.03,.122),.036,foam if j%3 else liquor,Y,9)
for s in sides:
    v=z+s*.53
    box('Pump bed',(-3.936,.088,v),(.891,.142,.419),cast)
    drive(-3.89,.342,v,X,.148)
    cyl('Pump',(-4.202,.348,v),.191,.17,cast,X,24)
    pipe([(x,.565,z),(x,.318,z),(x,.318,v),(-4.159,.318,v)],silver,.059)
cyl('Air receiver',(-3.436,.353,-2.367),.258,1.26,steel,Z,36)
for s in sides:
    box('Foot',(-3.436,.09,-2.367+s*.43),(.26,.16,.082),dark)
    box('Compressor',(-3.436,.742,-2.367+s*.276),(.351,.339,.316),graphite,.044)
pipe([(-3.946,.342,-1.722),(-3.946,1.154,-1.722),(-4.657,1.154,-1.722)],gold,.035)
pipe([(-3.89,.342,-.658),(-3.89,1.318,-.658),(-4.548,1.318,-.658)],cast,.045)
pipe([(-3.436,.369,-1.773),(-3.436,.369,-1.718),(-3.758,.369,-1.718)],silver,.042)

group('wwAir','07 | Aeration tank')
aeration_basin(4,2.87,4.02,8.18,2.165)
group('wwBlowers','07c | Walkways and twin blowers')
grate(3.967,2.246,-.965,4.106,.603)
for v in [-1.244,-.687]:rail((1.94,2.246,v),(6.01,2.246,v))
grate(1.777,2.246,2.423,.59,7.333)
rail((1.479,2.246,-.687),(1.479,2.246,6.09))
stairs(1.61,6.086,2.243)
for i,v in enumerate([.353,.775]):
    u=3.872+i*1.27
    pipe([(u,.38,6.389),(u,.38,v),(u,2.455,v),(6.308,2.455,v),(6.308,.534,v)]+([] if i else [(6.961,.534,v)]),cast,.075)
    for j in range(9):
        b=6.18-j*.61
        cyl('Diffuser',(u,.428,b),.139,.064,steel,Y,24)
        cyl('Aeration disk',(u,.469,b),.12,.029,detail.mist,Y,24)
    if i:
        pipe([(6.308,.534,.775),(6.308,.534,1.566),(6.961,.534,1.566)],cast,.075)
        v=1.566
    box('Base',(7.247,.096,v),(1.53,.144,.82),stone)
    cyl('Blower',(6.918,.494,v),.313,.432,graphite,X,32)
    drive(7.519,.486,v,X,.206,graphite)
    box('Bed',(7.233,.201,v),(1.343,.091,.532),cast)
    detail.coupling(6.514,.534,v,.075,X)
for u in [6.545,8.011]:
    for v in [-.141,2.092]:box('Shelter post',(u,.831,v),(.053,1.66,.053),cast)
box('Canopy',(7.265,1.672,.977),(1.781,.064,2.56),slab,.012)
for j in range(12):box('Fold',(7.265,1.709,-.234+j*.22),(1.78,.016,.018),silver)
pipe([(2.948,1.452,6.892),(2.948,1.452,7.437),(2.948,.217,7.437),(2.948,.217,8.004),(2.948,.019,8.004)],feed,.086)
p.valve((2.948,.217,7.718),Z,.072,p.red)
group('wwBubbles','08 | Diffuser plumes')
detail.plume([(u,6.18-j*.61,.513,1.904) for u in [3.872,5.142] for j in range(9)],99)

group('wwPress','09 | Screw press and cake cart')
deck(6.566,-6.847,3.291,3.518,1.723,True)
stairs(5.399,-5.091,1.725)
rail((5.87,1.723,-5.088),(8.161,1.723,-5.088))
x,z=6.472,-6.769
for v in [z-1.08,z+1.08]:
    box('Bearing',(x,2.288,v),(.871,1.069,.201),cast,.047)
    cyl('End flange',(x,2.461,v),.406,.245,silver,Z,36)
    for j in range(8):
        a=j*pi/4
        cyl('Fastener',(x+.336*sin(a),2.461+.336*cos(a),v+.132),.031,.064,dark,Z,6)
cyl('Basket',(x,2.461,z),.366,2.116,window,Z,48)
for i in range(6):
    cyl('Hoop',(x,2.461,z-1+i*.4),.377,.061,silver,Z,40)
for i in range(8):
    a=i*pi/4
    cyl('Tie bar',(x+.372*sin(a),2.461+.372*cos(a),z),.024,2.218,steel,Z,8)
drive(x,2.461,z+1.326,Z,.157)
detail.hopper(x,z-.916,.762,.765,2.753,3.42,cast)
detail.hopper(x,-4.592,.914,.836,.159,.732,cast)
box('Cake',(x,.627,-4.592),(.757,.061,.685),mud)
for s in sides:
    for t in sides:cyl('Caster',(x+s*.141,.091,-4.592+t*.135),.087,.053,dark,X)
    rod('Chute edge',(x+s*.164,2.216,-5.712),(x+s*.164,.975,-4.636),.04,silver)
mesh('Chute',[(x+s*.164,y,v) for y,v in [(2.216,-5.712),(.975,-4.636)] for s in sides],[(0,2,3,1)],cast)
for v in [-6.325,-7.559]:
    box('Cabinet',(7.895,.757,v),(.463,1.412,.88),offwhite,.031)
    box('Base',(7.895,.082,v),(.47,.127,.9),dark)
    box('Display',(8.136,1.057,v),(.029,.228,.356),dark)
    for j,c in enumerate([green,amber,p.red]):cyl('Lamp',(8.142,.76,v-.216+j*.22),.041,.045,c,X,18)

group('wwPipes','10 | Distribution headers and CIP tie-in')
west=-11.31-offset
inlet=(west,2.445,-2.76)
cyl('CIP receiving tee',inlet,.168,.53,steel,Y,32)
rod('CIP inlet socket',inlet,(west,2.445,-2.55),.134,feed,24)
detail.coupling(west,2.445,-2.57,.134,Z)
# The road drain approaches from -Z. Keep the supply rack below it.
for j,c in enumerate([feed,returning]):
    u=west+j*.39
    v=-4.008-j*.43
    pipe([(u,.05,-2.76),(u,2.445,-2.76)],c,.088,('XV-20'+str(j+1),0,[1.42,1.77][j]))
    pipe([(u,2.445,-2.76),(u,2.445,-2.264),(u,1.957,-2.264)],c,.081)
    screen_port=6.927-j*.837
    pipe([(-5.919,1.957,v),(u,1.957,v),(u,1.957,screen_port),(-7.754,1.957,screen_port),(-7.754,2.361,screen_port)],c,.079)
    for zz in [-1.826,.977,3.77]:detail.coupling(u,1.957,zz,.079,Z)
for v in [-3.19,-1.02,1.106,3.215,4.91]:
    box('Pipe rack',(west+.185,.923,v),(.068,1.836,.077),cast)
    box('Crosshead',(west+.185,1.817,v),(.785,.099,.081),steel)
    box('Foot',(west+.185,.044,v),(.307,.07,.273),cast)
for v in [-1.42,.65,3.012]:arrow((west+.37,2.229,v+.259),(west+.37,2.229,v-.268),returning)
for j,c in enumerate([feed,returning]):
    v=6.927-j*.837
    pipe([(-7.754,2.361,v),(-5.793,2.361,v),(-5.793,1.653,v)],c,.079)
    detail.coupling(-7.014,2.361,v,.079,X)
    cyl('Downcomer ferrule',(-5.793,2.035,v),.096,.063,c)
pipe([(-5.389,1.745,4.124),(-5.389,2.57,4.124),(-5.389,2.57,-.196),(-5.389,2.103,-.196),(-5.389,2.103,-.539)],air,.072)
detail.coupling(-5.389,2.103,-.351,.072,Z)
pipe([(-4.535,1.025,-1.24),(-3.989,1.025,-1.24),(-3.989,1.025,-3.736)],cast,.077)
pipe([(-6.814,4.226,-5.64),(-7.459,4.226,-5.64),(-7.459,.283,-5.64),(-7.459,.283,-1.588),(-6.054,.283,-1.588),(-6.054,.599,-1.588)],cast,.082)
for i,c in enumerate([feed,air]):
    v=4.449+i*.578
    pipe([(-3.418,1.54,v),(.399,1.54,v),(.399,2.555,v),(2.675,2.555,v),(2.675,1.721,v)],c,.072,('XV-203',1,2.045) if i else None)
    detail.coupling(-3.229,1.54,v,.072,X)
    arrow((-1.388,1.855,v),(-.912,1.855,v),c)
pipe([(2.779,1.767,5.997),(2.779,2.477,5.997),(2.779,2.477,-1.891),
      (2.779,.451,-1.891),(.072,.451,-1.891),(.072,2.967,-1.891),(.072,2.967,-5.614)],returning,.079)
for v in [.019,2.782,5.035]:detail.coupling(2.779,2.477,v,.079,Z)
pipe([(1.86,.771,-6.44),(1.86,.279,-6.44),(4.544,.279,-6.44),(4.544,3.247,-6.44),(6.472,3.247,-6.44),(6.472,2.731,-6.44)],feed,.078,('XV-204',2,1.54))
pipe([(1.86,3.386,-4.494),(1.86,3.386,-4.026),(1.86,.298,-4.026),(4.544,.298,-4.026),(4.544,.298,-6.44)],feed,.077)
pipe([(3.749,3.125,-6.991),(4.328,3.125,-6.991),(4.328,.036,-6.991)],returning,.072,('XV-205',1,1.444))
arrow((4.878,3.491,-6.44),(5.343,3.491,-6.44),feed)
arrow((.072,2.384,-1.62),(.072,1.905,-1.62),returning)
# Fixed guards around the motor cooling fans.
fans=[(-3.619,.342,-1.718,.142),(-3.619,.342,-.658,.142),
      (7.891,.486,.353,.196),(7.891,.486,1.566,.196)]
group('wwGuards','11 | Motor guards')
for u,h,v,r in fans:
    cyl('Rear grille',(u-.032,h,v),r,.024,graphite,X,32)
    for i in range(32):
        def rim(a):return (u+.036,h+r*cos(a),v+r*sin(a))
        rod('Fan guard',rim(i*tau/32),rim((i+1)*tau/32),.009,cast,6)
        if i%8==0:
            rod('Grille bar',(u+.036,h,v),rim(i*tau/32),.005,cast,6)
            rod('Guard leg',rim(i*tau/32),Vector(rim(i*tau/32))-.073*X,.009,cast,6)

# Static meshes use the site offset. The rotating batches below use local pivots.
for key,ob,mat in p.objects:
    if key not in ('wwRake','wwImpeller'):ob.location+=xyz((offset,0,0))
polished=material('Machined stainless','d9e3e8','inox',.19)
motions={}
def motion(key,axis,speed,travel=False,phase=0):
    root=p.groups[key]
    x,y,z=root.location
    origin=[round(v,6) for v in (x,z,-y)]
    motions[key]=dict(origin=origin,axis=list(axis),speed=speed,travel=travel,phase=phase)
    time=f'((frame-1)*{scene.render.fps_base/scene.render.fps!r})'
    if travel:
        for i,d in enumerate(xyz(axis)):
            if d:
                root.driver_add('location',i).driver.expression=f'{root.location[i]}+{d}*(({phase}+{speed}*{time})%1)'
    else:
        root.rotation_mode='AXIS_ANGLE'
        root.rotation_axis_angle=(0,*xyz(axis))
        root.driver_add('rotation_axis_angle',0).driver.expression=f'{speed}*{time}'

motion('wwRake',Y,.23)
motion('wwImpeller',axis,1.6)
for i in range(4):
    key='wwScreen'+str(i)
    group(key,'12 | Screen rake '+str(i),(-7.59+offset,1.893,7.408))
    cyl('Lifting bar',(0,0,0),.031,.884,polished,X,8)
    for j in range(11):
        box('Rake tooth',((j-5)*.078,0,.029),(.028,.034,.065),steel,.004)
    motion(key,Vector((0,1.265,-.412)),.135,True,i/4)

for i,s in enumerate(sides):
    key='wwRoller'+str(i)
    group(key,'13 | Dissolved air roller '+str(i),(-6.046+s*1.286+offset,2.281,-1.188))
    cyl('Roller',(0,0,0),.102,1.712,graphite,Z,32)
    for j in range(21):cyl('Comb',(0,0,-.71+.07*j),.122,.021,polished,Z,28)
    for j in range(4):
        a=j*pi/2
        cyl('Skimmer rail',(.121*cos(a),.121*sin(a),0),.018,1.464,steel,Z,8)
        cyl('Hub bolt',(.071*cos(a),.071*sin(a),.862),.014,.024,bright,Z,6)
    motion(key,Z,-1.34)

group('wwAgitator','14 | Reactor agitator',(-4.74+offset,3.28,-5.64))
cyl('Central shaft',(0,0,0),.099,4.69,steel)
cyl('Drive hub',(0,-.91,0),.183,.32,polished,Y,32)
for j in range(3):
    a=tau*j/3
    arm=Vector((cos(a),0,sin(a)))
    rod('Agitator arm',-.91*Y,arm*.91-.91*Y,.043,polished)
    blade=box('Pitched blade',arm*.796-.91*Y,(.493,.223,.077),polished,.016)
    blade.rotation_euler=(.44,0,-a)
motion('wwAgitator',Y,.69)

for i,(u,h,v,r) in enumerate(fans):
    key='wwFan'+str(i)
    group(key,'15 | Motor cooling fan '+str(i),(u+offset,h,v))
    cyl('Fan hub',(0,0,0),r*.27,.053,polished,X,24)
    for j in range(6):
        a=tau*j/6
        blade=box('Fan vane',(0,.54*r*cos(a),.54*r*sin(a)),(.018,.674*r,.243*r),polished,.005)
        blade.rotation_euler.x=a
    motion(key,X,5.3+i*.32)

group('wwAuger','16 | Dewatering screw',(6.472+offset,2.461,-6.769))
cyl('Sludge auger',(0,0,0),.174,2.22,graphite,Z,36)
# Continuous flight with a decreasing pitch toward the cake chute.
verts=[];faces=[]
for j in range(193):
    t=j/192
    a=tau*(4*t+1.4*t*t)
    for r,b in [(.17,-.021),(.34,-.021),(.34,.021),(.17,.021)]:
        verts.append((r*sin(a),r*cos(a),1.008*(2*t-1)+b))
    if j:
        for k in range(4):
            m=(j-1)*4+k
            n=(j-1)*4+(k+1)%4
            faces.append((m,n,n+4,m+4))
mesh('Screw flight',verts,faces+[(3,2,1,0),(768,769,770,771)],polished,smooth=range(len(faces)))
motion('wwAuger',Z,1.08)
(p.project/'src'/'plant-motion.json').write_text(json.dumps(motions,indent=2)+'\n',encoding='utf8')
valves={tag:(round(u+offset,4),h,v,r) for tag,(u,h,v,r) in valves.items()}

for tag,(x,h,z,r) in valves.items():
    drain_valve.build((x,h,z),r,title,tag=tag,pivot=(0,0,0),key=tag,state=tag)
bpy.context.view_layer.update()
p.export_web('wastewater.bin')
(p.project/'src'/'plant-valves.json').write_text(json.dumps(valves,indent=2)+'\n',encoding='utf8')
drain_valve.key_states(scene,valves)
scene.world=bpy.data.worlds.new('Soft daylight')
scene.world.color=(.74,.82,.94)
nodes=scene.world.node_tree.nodes
links=scene.world.node_tree.links
mix=nodes.new('ShaderNodeMixRGB')
mix.inputs[1].default_value=(.31,.334,.371,1)
mix.inputs[2].default_value=(6,6,6,1)
links.new(nodes.new('ShaderNodeLightPath').outputs['Is Camera Ray'],mix.inputs[0])
links.new(mix.outputs[0],nodes.get('Background').inputs['Color'])
def aim(data,pos,target=(offset,1.883,0)):
    ob=bpy.data.objects.new(data.name,data)
    scene.collection.objects.link(ob)
    ob.location=xyz(pos)
    ob.rotation_euler=(xyz(target)-ob.location).to_track_quat('-Z','Y').to_euler()
    return ob
for pos,power in [((-9,16,8),4100),((10,12,-8),3000),((6,7,12),1670)]:
    light=bpy.data.lights.new('Softbox','AREA')
    light.energy=power
    light.size=5.3
    aim(light,pos)
cam=bpy.data.cameras.new('Wastewater')
cam.type='ORTHO'
cam.ortho_scale=27.62
scene.camera=aim(cam,(offset+20,13.89,20))
cam=bpy.data.cameras.new('InletMixer')
cam.type='ORTHO'
cam.ortho_scale=10.4
aim(cam,(offset+6.9,8.46,18.25),(offset-5.1,1.64,6.25))
for tag,(x,h,z,r) in valves.items():
    cam=bpy.data.cameras.new(tag)
    cam.type='ORTHO'
    cam.ortho_scale=10*r
    cam.clip_start=3.48
    cam.clip_end=4.64
    aim(cam,(x+1.15,h+.97,z+2.2*r+3.71),(x,h,z+2.2*r))
# Standalone white studio floor, omitted from the factory assembly.
bpy.ops.mesh.primitive_plane_add(size=180,location=(0,0,-.433))
floor=bpy.context.object
floor.name='Studio sweep'
# A matte studio sweep with short contact shadows and a white horizon.
studio=material('White studio','ffffff')
floor.data.materials.append(p.palette[studio][0])
tree=floor.data.materials[0].node_tree
ao=tree.nodes.new('ShaderNodeAmbientOcclusion')
ao.inputs['Distance'].default_value=1.24
ao.samples=8
emission=tree.nodes.new('ShaderNodeEmission')
emission.inputs['Strength'].default_value=7.25
falloff=tree.nodes.new('ShaderNodeMath')
falloff.operation='POWER'
falloff.inputs[1].default_value=5
tree.links.new(ao.outputs['AO'],falloff.inputs[0])
tree.links.new(falloff.outputs[0],emission.inputs['Color'])
switch=tree.nodes.new('ShaderNodeMixShader')
tree.links.new(tree.nodes.new('ShaderNodeLightPath').outputs['Is Camera Ray'],switch.inputs[0])
tree.links.new(tree.nodes.get('Principled BSDF').outputs[0],switch.inputs[1])
tree.links.new(emission.outputs[0],switch.inputs[2])
tree.links.new(switch.outputs[0],tree.nodes.get('Material Output').inputs['Surface'])
scene.render.film_transparent=False
scene.render.engine='CYCLES'
scene.cycles.samples=12
scene.cycles.use_denoising=True
scene.render.resolution_x=2688
scene.render.resolution_y=1512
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
