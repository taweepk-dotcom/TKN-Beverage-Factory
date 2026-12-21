"""Offline build helper. Run with Blender in the project root.
The self-contained modelling script also works independently of this helper.
"""
import bpy, bmesh, struct, sys
from pathlib import Path
from mathutils import Vector

here = Path(__file__).resolve().parent
sys.path.insert(0,str(here))
import MixingTank_6000L as tank

def export_web(path):
    # Share the same indexed geometry across all four tanks. The browser uses
    # the original meshes before micro-bevels, without the offline studio.
    buckets = {}
    for obj in tank.scene.objects:
        if obj.type!='MESH' or obj.users_collection[0]==tank.collections[7]:
            continue
        skin = obj.users_collection[0] in (tank.collections[1],tank.collections[2])
        group = 'rotor' if obj.parent==tank.rotor else ('skin' if skin else 'frame')
        if obj.users_collection[0]==tank.collections[8]:
            group='spray_'+obj.name[4]
        elif max(obj.dimensions)<.052 or obj.name.startswith('Grip_Rib'):
            group += '_detail'
        vertices,indices = buckets.setdefault(group,({},[]))
        data = obj.data
        data.calc_loop_triangles()
        matrix = obj.matrix_world
        rotation = matrix.to_3x3()
        material = list(tank.mats.values()).index(data.materials[0])
        for tri in data.loop_triangles:
            for i,loop in zip(tri.vertices,tri.loops):
                v = data.vertices[i]
                p = matrix @ v.co
                normal = rotation @ data.corner_normals[loop].vector
                vertex = (round(p.x*5000),round(p.z*5000),round(-p.y*5000),
                          round(normal.x*127),round(normal.z*127),round(-normal.y*127),material)
                indices.append(vertices.setdefault(vertex,len(vertices)))
    with path.open('wb') as f:
        for name,(vs,ids) in sorted(buckets.items()):
            print('Batch',name,len(vs),len(ids)//3)
            f.write(struct.pack('<16sII',name.encode(),len(vs),len(ids)))
            for v in vs:
                f.write(struct.pack('<3h3bB',*v))
            f.write(struct.pack('<%dI'%len(ids),*ids))

def check():
    assert all(o.parent in (tank.root,tank.rotor) for o in tank.scene.objects
               if o.type=='MESH' and o.users_collection[0]!=tank.collections[7])
    errors=[]
    for o in tank.scene.objects:
        if o.type!='MESH' or o.users_collection[0]==tank.collections[7]:
            continue
        bm = bmesh.new()
        bm.from_mesh(o.data)
        bad=[e for e in bm.edges if not e.is_manifold]
        if bad:
            errors.append((o.name,len(bad),str(bad[0].verts[0].co),len(bad[0].link_faces)))
        bm.free()
    assert not errors,errors[:10]
    plates = [o for o in tank.scene.objects if 'BasePlate' in o.name]
    assert len(plates)==4 and all(abs(min((o.matrix_world@v.co).z for v in o.data.vertices))<1e-6 for o in plates)

if __name__=='__main__':
    tank.build()
    check()
    scene = tank.scene
    bpy.context.preferences.filepaths.save_version = 0
    bpy.data.texts.load(str(here/'MixingTank_6000L.py'),internal=True)
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type=='VIEW_3D':
                view=area.spaces.active.region_3d
                view.view_location=(0,0,tank.TOTAL/2)
                view.view_distance=8
                view.view_rotation=scene.camera.matrix_world.to_quaternion()
                area.spaces.active.overlay.show_extras=False
    bpy.ops.wm.save_as_mainfile(filepath=str(here/'MixingTank_6000L.blend'),compress=True)
    export_web(here.parent/'src'/'mixer.bin')
    if '--renders' in sys.argv:
        scene.cycles.samples=16
        for mode in ('Exterior','Agitator'):
            scene.render.filepath=str(here/(mode+'.png'))
            bpy.ops.render.render(write_still=True)
            for i in (1,2,4,5,6):
                tank.collections[i].hide_render=True
