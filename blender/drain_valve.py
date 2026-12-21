"""Parametric quarter-turn drain valve. Dimensions in metres, Y up."""
from math import pi, sin, cos
import production as p


def build(center, radius, label, bolts=8, tag='XV-101', pivot=(37,0,0), key='drainValve', state='valve'):
    x,y,z=center
    assert radius>0 and bolts>=4
    # Dimension ratios are relative to the outside radius of the drain.
    def at(a,b,c):
        return x+a*radius,y+b*radius,z+c*radius
    def drum(name,point,r,length,mat,axis=p.Y,n=48):
        return p.cyl(name,at(*point),radius*r,radius*length,mat,axis,n)
    def block(name,point,size,mat,edge=.04):
        return p.box(name,at(*point),tuple(v*radius for v in size),mat,edge*radius)
    blue='XV powder coat'
    red='Closed lamp'
    if blue not in p.palette:p.material(blue,'075bad',rough=.24)
    if red not in p.palette:p.material(red,'ee3832','lit')
    body=p.group(key,tag+' | Butterfly valve',pivot)
    body['Pipe OD (m)']=2*radius
    body['Flange studs']=bolts
    drum('Wafer body',(0,0,0),1.53,.76,blue)
    for s in (-1,1):
        drum('Seat',(0,s*.425,0),1.55,.09,p.black)
        drum('Flange',(0,s*.62,0),1.87,.3,p.steel)
        drum('Weld hub',(0,s*.885,0),1.18,.23,p.cast)
        p.rod('Weld bead',at(0,s,0),at(0,s*1.05,0),1.05*radius,p.bright,48,radius)
    for j in range(bolts):
        angle=(j+.5)*2*pi/bolts
        a,c=1.61*cos(angle),1.61*sin(angle)
        drum('Tie stud',(a,0,c),.073,2.02,p.cast,n=16)
        for s in (-1,1):
            drum('Washer',(a,s*.792,c),.172,.044,p.dark,n=24)
            drum('Hex nut',(a,s*.888,c),.139,.148,p.bright,n=6)
    drum('Stem boss',(0,0,1.76),.36,.83,blue,p.Z)
    drum('Gland',(0,0,2.18),.51,.16,p.steel,p.Z)
    drum('Coupling',(0,0,2.54),.235,.64,p.bright,p.Z,8)
    for s in (-1,1):
        block('Yoke',(s*.46,0,2.57),(.09,.69,.79),p.cast)
    block('Mounting pad',(0,0,2.94),(1.36,1.04,.16),p.steel)
    block('Rotary actuator',(0,0,3.73),(3.36,1.73,1.49),blue,.22)
    for s in (-1,1):
        block('End seal',(s*1.67,0,3.73),(.1,1.64,1.39),p.black)
        block('End cap',(s*1.84,0,3.73),(.31,1.74,1.5),p.dark,.105)
        for b in (-.58,.58):
            for c in (3.27,4.19):
                drum('Cap screw',(s*2.04,b,c),.104,.115,p.steel,p.X,6)
        for b in (-.55,.55):
            drum('Face screw',(s*1.38,b,4.49),.073,.055,p.bright,p.Z,6)
    block('Tag plate',(-.71,0,4.49),(1.55,.63,.065),p.dark)
    label(tag,*at(-.71,0,4.53),radius*.32)
    drum('Position bezel',(.77,0,4.51),.694,.18,p.black,p.Z)
    drum('Bezel trim',(.77,0,4.625),.616,.067,p.steel,p.Z)
    # Two detents share the same pivot and export as independent web meshes.
    for opened in (True,False):
        word='OPEN' if opened else 'CLOSED'
        p.group(state+('Open' if opened else 'Closed'),tag+' | '+word,pivot)
        color=p.green if opened else red
        drum(word,(.77,0,4.69),.535,.09,color,p.Z)
        block('Position pointer',(.77,0,4.75),(.14,.84,.05) if opened else (.84,.14,.05),p.black)
        block('Switch housing',(0,1.235,3.75),(2.29,.82,1.14),p.dark,.097)
        block('Status strip',(0,1.235,4.33),(2.08,.59,.055),color)
        label(word,*at(0,1.235,4.37),radius*.375,p.black)


def key_states(scene, prefixes=('valve',)):
    """Select the open and closed variants on the Blender timeline."""
    scene.frame_end=60
    for frame,opened in [(1,True),(31,False)]:
        scene.timeline_markers.new('OPEN' if opened else 'CLOSED',frame=frame)
        for prefix in prefixes:
            for suffix,visible in [('Open',opened),('Closed',not opened)]:
                for ob in p.groups[prefix+suffix].children:
                    ob.hide_render=ob.hide_viewport=not visible
                    for prop in ('hide_render','hide_viewport'):
                        ob.keyframe_insert(data_path=prop,frame=frame)
    scene.frame_set(1)
