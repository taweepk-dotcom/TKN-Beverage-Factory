"""Render all equipment cameras or only those named after -- on the command line."""
import sys
from pathlib import Path
import bpy

scene = bpy.context.scene
folder = Path(__file__).resolve().parent
names = sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else ('SCADA', 'Packing', 'Piping', 'Filler', 'CartonCoder')
for name in names:
    scene.camera = scene.objects[name]
    scene.render.filepath = str(folder/(name+'.png'))
    bpy.ops.render.render(write_still=True)
