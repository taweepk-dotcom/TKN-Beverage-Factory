"""Render all equipment cameras or only those named after -- on the command line."""
import sys
from pathlib import Path
import bpy

scene = bpy.context.scene
folder = Path(__file__).resolve().parent
visibility={c:c.hide_render for c in scene.collection.children}
base_scale = scene.render.resolution_percentage
base_samples = scene.cycles.samples
names = sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else ('SCADA', 'Packing', 'Piping', 'Filler', 'CartonCoder')
for name in names:
    scene.render.resolution_percentage = base_scale
    scene.cycles.samples = base_samples
    if name in ('ValveOpen','ValveClosed'):
        scene.frame_set(1 if name=='ValveOpen' else 31)
    for c,hidden in visibility.items():
        c.hide_render=hidden
    if name.startswith('XV-'):
        for c in visibility:
            c.hide_render=not c.name.startswith(('10 | Process pipe rack',name[:6]+' |'))
        scene.frame_set(31 if name.endswith('-Closed') else 1)
        scene.render.resolution_percentage=65
        scene.cycles.samples=4
    # Nameplates may share a name with the camera data.
    key=name.removesuffix('-Closed')
    scene.camera=next(o for o in scene.objects if o.type=='CAMERA' and o.data.name==key)
    scene.render.filepath = str(folder/(name+'.png'))
    bpy.ops.render.render(write_still=True)
