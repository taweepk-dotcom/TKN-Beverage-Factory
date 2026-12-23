"""Equipment details for the wastewater skid. X, elevation, Z in metres."""
from math import pi,sin,cos,sqrt
from random import Random
import production as p
from production import (box,cyl,rod,mesh,sweep,steel,cast,bright,white,dark,blue,
                        X,Y,Z,sides,material)
rng=Random(117)
frost=material('Microfoam','ece7d7',rough=.27)
mist=material('Air plume','a6edfa','lit')
bronze=material('Biomass','846847')
rib=material('Galvanized edge','6d8291','inox')
cream=material('Light cream','e2d49e')
coal=material('Screen mesh','243844')
haze=material('Water volume','779e99','glass')
slate=material('Control cabinet','dadfdc')

def ripple(x,h,z,w,d,color,round_pool=False,foam=False):
    # Sample both the water surface and the foam paths on the same wave field.
    def point(u,v,dy=0):
        return (x+u,h+dy+.009*sin(11*u+5*v+sin(7*v))+.007*cos(18*v-7*u)+rng.uniform(-.008,.008),z+v)
    nx,nz=int(w*16),int(d*16)
    verts=[point(w*(i/nx-.5),d*(j/nz-.5)) for i in range(nx+1) for j in range(nz+1)]
    faces=[]
    for i in range(nx):
        for j in range(nz):
            k=i*(nz+1)+j
            if round_pool and ((i+.5)/nx-.5)**2+((j+.5)/nz-.5)**2>.246:continue
            faces.append((k,k+1,k+nz+2,k+nz+1))
    mesh('Ripple field',verts,faces,color,smooth=range(len(faces)))
    if not foam:return
    # Broken veins along the boundaries between adjacent diffuser plumes.
    vs,fs=[],[]
    for turn in range(2):
        a,b=(d,w) if turn else (w,d)
        for j in range(1,round(b/.86)):
            q=b*(j/round(b/.86)-.5)
            phase=rng.uniform(0,6.28)
            for i in range(int(a*17)):
                u=-a/2+i/17
                v=q+.143*sin(4*u+phase)+.061*cos(10*u+phase)+rng.uniform(-.047,.047)
                radius=.011+.044*(.5+.5*cos(u*5-phase))**2
                k=len(vs)
                for s in sides:
                    t=v+s*radius
                    vs.append(point(t,u,.014) if turn else point(u,t,.014))
                if i and rng.random()>.09:
                    face=(k-2,k,k+1,k-1)
                    fs.append(face if turn else face[::-1])
    mesh('Foam eddies',vs,fs,frost)

def plume(rows,count=40):
    vs,fs=[],[]
    for x,z,low,high in rows:
        for _ in range(count):
            t=rng.random()
            r=rng.uniform(.003,.01)
            u=x+rng.gauss(0,.024+.054*t)
            v=z+rng.gauss(0,.026+.047*t)
            y=low+t*(high-low)
            k=len(vs)
            vs.extend([(u+r,y,v),(u,y,v+r),(u-r,y,v),(u,y,v-r),(u,y+r*1.45,v),(u,y-r*1.45,v)])
            for i in range(4):
                j=(i+1)%4
                fs.extend([(k+i,k+4,k+j),(k+i,k+j,k+5)])
    mesh('Entrained air',vs,fs,mist)

def hopper(x,z,w,d,y0,y1,finish):
    vs=[(x+s*w*r,y,z+t*d*r) for y,r in [(y0,.18),(y1,.5)]
        for s,t in [(-1,-1),(-1,1),(1,1),(1,-1)]]
    fs=[(i,(i+1)%4,(i+1)%4+4,i+4) for i in range(4)]
    mesh('Tapered chute',vs,fs,finish)
    for i in range(4):rod('Lip',vs[4+i],vs[4+(i+1)%4],.033,bright,8)

def tote(x,z):
    box('IBC pallet',(x,.116,z),(1.24,.211,1.13),dark,.035)
    box('Chemical IBC',(x,.78,z),(1.11,1.13,1.04),white,.092)
    for s in sides:
        for i in range(7):
            box('Cage',(x+.186*(i-3),.785,z+s*.539),(.024,1.12,.024),cast)
            box('Cage',(x+s*.571,.785,z+.175*(i-3)),(.024,1.12,.024),cast)
        for j in range(6):
            box('Cage',(x,.245+.219*j,z+s*.54),(1.16,.023,.026),cast)
            box('Cage',(x+s*.57,.245+.219*j,z),(.023,.023,1.09),cast)
    cyl('Filler cap',(x,1.375,z),.133,.075,p.red,Y,24)
    cyl('Spigot',(x,.318,z+.608),.065,.19,cast,Z)

def coupling(x,y,z,r,axis):
    loc=p.Vector((x,y,z))
    cyl('Gasket',loc,r*1.51,.027,dark,axis,32)
    for s in sides:cyl('Raised face',loc+axis*s*.039,r*1.58,.048,steel,axis,32)
    for i in range(8):
        a=i*pi/4
        u=axis.orthogonal().normalized()
        v=axis.cross(u)
        cyl('Stud',loc+1.31*r*(sin(a)*u+cos(a)*v),.017,.169,rib,axis,6)

pool=material('Settling water','407e88',rough=.17)


def plate(name,outline,axis,thickness,finish,bevel=0):
    """Extrude a planar profile with a closed back and outward normals."""
    pts=list(map(p.Vector,outline))
    if (pts[1]-pts[0]).cross(pts[2]-pts[0]).dot(axis)<0:
        pts.reverse()
    n=len(pts)
    faces=[tuple(reversed(range(n))),tuple(range(n,2*n))]
    faces.extend((j,(j+1)%n,(j+1)%n+n,j+n) for j in range(n))
    return mesh(name,[v+axis*s*thickness/2 for s in sides for v in pts],faces,finish,bevel=bevel)


def headworks_screen(x,h,z,drive):
    """Twin inclined faces, perforated belt, chain drive and discharge chute."""
    def at(u,y,v):
        return p.Vector((x+u,h+y,z+v))
    width=.91
    for s in sides:
        u=s*width/2
        profile=[(-.86,.04),(.85,.04),(.384,1.51),(.254,1.78),(-.253,1.78)]
        plate('Screen cheek',[at(u,y,v) for v,y in profile],X,.068,cast,.012)
        box('Skid flange',at(u,.04,0),(.145,.074,1.8),steel,.009)
        for v in [-.78,.78]:
            cyl('Anchor',at(u,.09,v),.032,.043,dark,Y,6)
        for v,y,r in [(.249,1.39,.171),(.479,.578,.093),(.419,.237,.072),(-.236,.87,.047)]:
            for dx,rad,mat in [(.044,r,steel),(.081,.78*r,rib),(.112,.54*r,bright)]:
                cyl('Sprocket hub',at(u+s*dx,y,v),rad,.047,mat,X,24)
            cyl('Shaft nut',at(u+s*.148,y,v),r*.32,.042,coal,X,6)
        for v in [-.66,-.51,-.36]:
            rod('Service slots',at(u+s*.035,.197,v),at(u+s*.035,.398,v+.064),.012,coal,8)
        rod('Chute edge',at(u,1.316,-.473),at(u,.11,-.94),.036,steel)
    cyl('Drive shaft',at(0,1.39,.249),.129,1.164,rib,X,32)
    drive(x-.684,h+1.39,z+.249,X,.133)
    for y0,y1,v0,v1,name in [(1.31,.09,-.464,-.931,'Screen discharge'),
                              (1.337,1.777,.439,.255,'Drive cover')]:
        plate(name,[at(u,y,v) for u in [-.44,.44] for y,v in
                    ([(y0,v0),(y1,v1)] if u<0 else [(y1,v1),(y0,v0)])],Z,.061,steel,.008)
    box('Service hood',at(0,1.738,0),(.94,.093,.527),silver_lid,.018)
    for u in [-.325,.325]:cyl('Hood stud',at(u,1.814,.031),.023,.06,rib,Y,6)
    # The screen filaments follow the same inclined plane as the rake bars.
    def belt(u,t,depth=0):
        return at(u,.083+1.265*t,.84-.412*t+depth)
    plate('Belt backing',[belt(u,t) for u,t in [(-.44,0),(.44,0),(.44,1),(-.44,1)]],Z,.052,coal)
    for j in range(28):
        u=-.405+.03*j
        rod('Wedge wire',belt(u,0,.035),belt(u,1,.035),.006,rib,6)
    for j in range(29):
        rod('Cross wire',belt(-.416,j/28,.039),belt(.416,j/28,.039),.005,rib,6)
    for j in range(5):
        rod('Rake blade',belt(-.442,j/4,.058),belt(.442,j/4,.058),.031,cast,6)
    for s in sides:rod('Belt guide',belt(s*.438,0,.043),belt(s*.438,1,.043),.039,steel,6)
    for scale,depth,c in [(1,0,coal),(.8,.009,p.yellow)]:
        mesh('Warning triangle',[at(u*scale,1.547+dy*scale,.396-.419*dy+depth)
             for u,dy in [(-.123,-.079),(.123,-.079),(0,.132)]],[(0,1,2)],c)
    rod('Warning',at(0,1.545,.412),at(0,1.609,.385),.011,coal,8)
    cyl('Warning dot',at(0,1.514,.424),.012,.015,coal,Z)


def balance_tank(x,z,w,d,h,concrete,coping):
    """Form the two sloped reveals and the transparent corner of the wet well."""
    x0,x1=x-w/2,x+w/2
    z0,z1=z-d/2,z+d/2
    t=.183
    box('Footing',(x,.097,z),(w+.174,.194,d+.174),concrete,.018)
    box('Sill',(x,.263,z),(w,.157,d),coping,.009)
    for along_x in (True,False):
        length=w if along_x else d
        normal=Z if along_x else X
        def point(u,y,v):
            return (x0+u,y,z1-v) if along_x else (x1-v,y,z0+u)
        def size(l,height,depth):
            return (l,height,depth) if along_x else (depth,height,l)
        # One wall owns each corner. Coplanar end faces create black seams.
        start=0 if along_x else t
        box('Wet well back',point((length+start)/2,.17+h/2,(d if along_x else w)-t/2),
            size(length-start,h-.34,t),concrete,.005)
        span=length-(1.42 if along_x else 1.65)
        box('Cut wall',point((span+t)/2,.17+h/2,t/2),size(span-t,h-.34,t),concrete,.006)
        plate('Sloped haunch',[point(u,y,t/2) for u,y in
              [(span,.34),(span+.48,.34),(span,1.122)]],normal,t,concrete,.004)
        for y in (.669,1.475):
            box('Formwork seam',point((span+t)/2,y,0),size(span-t,.008,.003),seam)
        for u in [.432,span-.29]:
            for y in [.557,1.186,1.912]:
                cyl('Tie pocket',point(u,y,0),.014,.005,seam,normal,10)
    level=h-.32
    w0,d0=w-t-.03,d-t-.03
    cx,cz=x+(t-.03)/2,z+(t-.03)/2
    box('Bed',(cx,.347,cz),(w0,.018,d0),silt)
    box('Wet well section',(cx,(level+.335)/2,cz),(w0,level-.365,d0),olive)
    ripple(cx,level,cz,w0,d0,brackish)
    # Short, broken reflections in the stirred surface.
    rand=Random(761)
    vs,fs=[],[]
    for i in range(193):
        u=rand.uniform(-w0/2+.122,w0/2-.122)
        v=rand.uniform(-d0/2+.122,d0/2-.122)
        a=rand.uniform(0,pi)
        r=rand.uniform(.023,.115)
        k=len(vs)
        for q in [-1,0,1]:
            for s in sides:
                b=.005*s+q*q*.015
                vs.append((cx+q*r*cos(a)-b*sin(a),level+.015,cz+q*r*sin(a)+b*cos(a)))
        fs.extend([(k,k+1,k+3,k+2),(k+2,k+3,k+5,k+4)])
    mesh('Water highlights',vs,fs,glint)


def propeller(axis):
    """Four pitched vanes around the submersible gearbox, local to the hub."""
    cyl('Propeller boss',(0,0,0),.096,.245,steel,axis,28)
    cyl('Retaining nut',axis*.134,.061,.046,rib,axis,6)
    for j in range(4):
        a=pi/4+j*pi/2
        radial=Y*cos(a)+axis.cross(Y)*sin(a)
        tangent=axis.cross(radial)
        outline=[(.058,-.031),(.326,-.096),(.451,-.076),(.503,-.017),
                 (.49,.086),(.409,.128),(.24,.09),(.058,.039)]
        plate('Pitched vane',[radial*r+(tangent+.49*axis)*b for r,b in outline],
              axis,.035,silver_lid,.009)


silver_lid=material('Satin cover','e0e5e6','inox',.32)
seam=material('Formwork','99988f')
silt=material('Settled solids','686047')
olive=material('Wet well liquid','8e854f','glass')
brackish=material('Stirred water','69664b',rough=.19)
glint=material('Surface flecks','c8c6aa')
p.palette[olive][0].node_tree.nodes.get('Principled BSDF').inputs['Alpha'].default_value=.33
