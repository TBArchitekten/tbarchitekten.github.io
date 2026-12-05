# Die 17 Bilder der Kugel für app/avatar/blanca-v3 (Ansicht ohne 3D), gerendert wie die anderen Formen.
#
#   python -I scripts/avatar-3d/kugel-bilder.py <render_v3.py> <Avatarstudio_blanco_ojos_negros.blend> <arbeitsordner> <ziel> [R]
#
# Das Fellbild des Pompón (3D, app/avatar/blanca-live/pompon.webp):
#
#   python -I scripts/avatar-3d/kugel-bilder.py pompon <render_v3.py> <…blend> <arbeitsordner> app/avatar/blanca-live
#
# Braucht Blender 4.3 als Python-Modul (pip install bpy==4.3.0 "numpy<2" pillow, mit Python 3.11) und aus Dots Paket
# «TBA_Office_Avatar_3D_Integracion» (bei Gari) das Rezept source/blender-input/v3/render_v3.py und die Szene
# source/blender-input/Avatarstudio_blanco_ojos_negros.blend. Beides ist fremder Code: vorher lesen. Die Szene wird ohne
# ihre eingebetteten Skripte geöffnet.
#
# Das Rezept bleibt, wie es ist (Licht, Kamera, Materialien, Fell aus 24 000 Fasern, Zubehör aus der Form berechnet). Für
# die Kugel kommen hinzu:
# - eine sechste Form aus der Ikosaeder-Szene: Körper eine glatte Ikosphäre mit Radius R (wie in sphere.glb, 0,95), ohne
#   Fase; die fertigen Teile des Ikosaeders (Fassung, Spange) fallen weg, alles Zubehör wird aus der Form berechnet wie
#   beim Dodekaeder; die Augen rund wie beim Ikosaeder, an seiner Stelle auf die Kugel gesetzt;
# - Betrieb ohne Fenster, Ausgabe in den Arbeitsordner;
# - Rahmung wie bei den anderen Formen: Vereinigung aller Ebenen (Alpha > 8) mittig auf 160/160, längste Seite 305,5 px,
#   jede Ebene mit derselben Abbildung auf 320 × 320, WebP Qualität 92 mit verlustfreiem Alpha.
import sys
from pathlib import Path

EBENEN = ['chalk', 'ceramic', 'stone', 'felt', 'enamel', 'eye0', 'eye1', 'eye2', 'eye3',
          'frame', 'round', 'opal', 'mono', 'beret', 'phones', 'ring', 'clip']

ERSETZEN = [
    ("""out=Path(bpy.data.filepath).parent
names=['Tetraeder','Würfel','Oktaeder','Dodekaeder','Ikosaeder']
argv=sys.argv[sys.argv.index('--')+1:]; i=int(argv[0]); mode=argv[1] if len(argv)>1 else ''; preview=mode=='preview'
s=next(x for x in bpy.data.scenes if x.name.startswith(names[i]));bpy.context.window.scene=s
body=next(o for o in s.objects if o.name.startswith('Platonischer Körper'))
rig=body.parent
bpy.context.view_layer.update()
dg=bpy.context.evaluated_depsgraph_get(); bvh=BVHTree.FromObject(body,dg)""",
     """import bmesh
names=['Tetraeder','Würfel','Oktaeder','Dodekaeder','Ikosaeder','Ikosaeder']
argv=sys.argv[sys.argv.index('--')+1:]; i=int(argv[0]); mode=argv[1] if len(argv)>1 else ''; preview=mode=='preview'
MASTER=argv[2];target=Path(argv[3]);NUR=argv[4].split(',') if len(argv)>4 and argv[4] else None
KUGEL_R=float(argv[5]) if len(argv)>5 else .95
bpy.ops.wm.open_mainfile(filepath=MASTER,load_ui=False,use_scripts=False)
s=next(x for x in bpy.data.scenes if x.name.startswith(names[i]))
if bpy.context.window:bpy.context.window.scene=s
elif len(bpy.context.window_manager.windows):bpy.context.window_manager.windows[0].scene=s
for x in list(bpy.data.scenes):
 if x!=s:bpy.data.scenes.remove(x)
body=next(o for o in s.objects if o.name.startswith('Platonischer Körper'))
rig=body.parent
if i==5:
 # Kugel: Körper ersetzen (Ikosphäre, glatt), Fassung und Spange des Ikosaeders entfernen; Augen bleiben als Lage.
 for o in list(s.objects):
  if o.name.startswith(('Brillenfassung','Nasensteg','Acetatfassung','Sonnenlinse','Emaille-Spange','Baskenmütze','Mützenstiel','Stecker','Öse','Messingring')):
   bpy.data.objects.remove(o,do_unlink=True)
 for m in list(body.modifiers):body.modifiers.remove(m)
 bm=bmesh.new();bmesh.ops.create_icosphere(bm,subdivisions=6,radius=KUGEL_R)
 me=bpy.data.meshes.new('Kugel');bm.to_mesh(me);bm.free()
 for p in me.polygons:p.use_smooth=True
 for mt in body.data.materials:me.materials.append(mt)
 body.data=me
vl=s.view_layers[0];vl.update()
dg=vl.depsgraph; bvh=BVHTree.FromObject(body,dg)"""),
    (""" if kind==0:return face(0) if i in (3,4) else face(1)""",
     """ if kind==0:return face(0) if i in (3,4,5) else face(1)"""),
    ("""target=out/'v3'/'parts';target.mkdir(parents=True,exist_ok=True)""",
     """target.mkdir(parents=True,exist_ok=True)"""),
    ("""s.cycles.use_denoising=False""",
     """s.cycles.use_denoising=False
s.cycles.device='CPU';s.render.threads_mode='FIXED';s.render.threads=2"""),
    ("""  if preview and key not in ('ceramic','felt'):continue
  body.data.materials[0]=mat""",
     """  if preview and key not in ('ceramic','felt'):continue
  if NUR and key not in NUR:continue
  body.data.materials[0]=mat"""),
    ("""  if preview and key not in ('eye0','beret','clip','ring','frame','opal'):continue
  show([key]);render(key)""",
     """  if preview and key not in ('eye0','beret','clip','ring','frame','opal'):continue
  if NUR and key not in NUR:continue
  show([key]);render(key)"""),
]


def rendern(rezept, master, ordner, r):
    text = Path(rezept).read_text(encoding='utf-8')
    for alt, neu in ERSETZEN:
        assert text.count(alt) == 1, 'Rezept nicht wie erwartet: ' + alt[:60]
        text = text.replace(alt, neu)
    sys.argv = ['blender', '--', '5', '', str(master), str(ordner), '', str(r)]
    exec(compile(text, 'render_v3.py (Kugel)', 'exec'), {'__name__': '__kugel__'})


def rahmen(ordner, ziel):
    from PIL import Image
    bilder = {k: Image.open(Path(ordner) / f'5-{k}.png').convert('RGBA') for k in EBENEN}
    u = None
    for im in bilder.values():
        b = im.getchannel('A').point(lambda v: 255 if v > 8 else 0).getbbox()
        u = b if u is None else (min(u[0], b[0]), min(u[1], b[1]), max(u[2], b[2]), max(u[3], b[3]))
    s = 305.5 / max(u[2] - u[0], u[3] - u[1])
    cx, cy = (u[0] + u[2]) / 2, (u[1] + u[3]) / 2
    a = 1 / s
    Path(ziel).mkdir(parents=True, exist_ok=True)
    for k, im in bilder.items():
        # vormultipliziert abbilden, damit an den Kanten keine hellen Säume entstehen
        pm = im.convert('RGBa').transform((320, 320), Image.AFFINE, (a, 0, cx - 160 * a, 0, a, cy - 160 * a),
                                          resample=Image.BICUBIC).convert('RGBA')
        pm.save(Path(ziel) / f'sphere-{k}.webp', 'WEBP', quality=92, method=6, alpha_quality=100, exact=False)


def pompon(rezept, master, ordner, ziel):
    # Fellbild für den Pompón in 3D (app/avatar/blanca-live/pompon.webp): dieselbe Kugel nur in «felt», 1024 px, 96 Proben;
    # ausgeschnitten um die Mitte (511,5) mit halber Breite 400 px (Fell bis 398 px, Kugel 356 px), 512 × 512, WebP 90.
    # Die halbe Bildbreite entspricht 400/356,3 × 0,95 = 1,0666 Einheiten (POMPON_HALB in runtime.mjs).
    text = Path(rezept).read_text(encoding='utf-8')
    for alt, neu in ERSETZEN + [('s.render.resolution_x=s.render.resolution_y=368', 's.render.resolution_x=s.render.resolution_y=1024'),
                                ('s.cycles.samples=68 if not preview else 42', 's.cycles.samples=96 if not preview else 42')]:
        assert text.count(alt) == 1, 'Rezept nicht wie erwartet: ' + alt[:60]
        text = text.replace(alt, neu)
    sys.argv = ['blender', '--', '5', '', str(master), str(ordner), 'felt', '0.95']
    exec(compile(text, 'render_v3.py (Pompón)', 'exec'), {'__name__': '__pompon__'})
    from PIL import Image
    im = Image.open(Path(ordner) / '5-felt.png').convert('RGBA')
    k = im.crop((111, 111, 911, 911)).convert('RGBa').resize((512, 512), Image.LANCZOS).convert('RGBA')
    k.save(Path(ziel) / 'pompon.webp', 'WEBP', quality=90, method=6, alpha_quality=100)


if __name__ == '__main__' and sys.argv[1:2] == ['pompon']:
    pompon(*sys.argv[2:6])
elif __name__ == '__main__':
    rezept, master, ordner, ziel = sys.argv[1:5]
    r = float(sys.argv[5]) if len(sys.argv) > 5 else .95
    rendern(rezept, master, ordner, r)
    rahmen(ordner, ziel)
