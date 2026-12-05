# Kugel aus dem Ikosaeder (Gari, 05.12.2026: «me gustaría que hicieras la esfera»).
#
#   python3 scripts/avatar-3d/kugel.py app/avatar/blanca-live/icosahedron.glb app/avatar/blanca-live/sphere.glb 0.95
#
# Der Körper wird eine glatte Kugel mit Radius R um die Mitte des Ikosaeders. Das Zubehör rückt mit, damit es wie beim
# Ikosaeder auf der Oberfläche sitzt:
# - kleine Teile (Augen, Ring, Bommel der Mütze, Monokelkette, Muscheln der Kopfhörer) starr um den Unterschied zwischen
#   Kugel und Ikosaeder in ihrer Richtung verschoben; die Augen zusätzlich auf die Kugel ausgerichtet;
# - der Kopfbügel um einen festen Abstand (so bleibt der Bogen glatt);
# - alles andere (Brillen, Bügel, Mütze, Clip) Punkt für Punkt radial, so dass der Abstand zur Oberfläche bleibt, mit neu
#   berechneten Normalen.
# Die Entfernung zur Oberfläche des Ikosaeders in einer Richtung ist das Minimum über die Ebenen seiner Dreiecke (er ist
# konvex). Knotentransformationen werden in die Geometrie eingerechnet; die Gruppen part_* bleiben, wie sie sind.
# Nur numpy, keine weitere Bibliothek. Die Bilder der Kugel (ohne 3D) entstehen anders: scripts/avatar-3d/README.md.
import json
import struct
import sys

import numpy as np

CT = {5126: (np.float32, 4), 5125: (np.uint32, 4), 5123: (np.uint16, 2), 5121: (np.uint8, 1)}
NC = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}


def lesen(pfad):
    b = open(pfad, 'rb').read()
    n = struct.unpack('<I', b[12:16])[0]
    j = json.loads(b[20:20 + n])
    off = 20 + n
    bn = struct.unpack('<I', b[off:off + 4])[0]
    return j, b[off + 8:off + 8 + bn]


def accessor(j, bin_, i):
    a = j['accessors'][i]
    bv = j['bufferViews'][a['bufferView']]
    dt, sz = CT[a['componentType']]
    nc = NC[a['type']]
    start = bv.get('byteOffset', 0) + a.get('byteOffset', 0)
    stride = bv.get('byteStride', 0)
    if stride and stride != sz * nc:
        arr = np.zeros((a['count'], nc), dt)
        for k in range(a['count']):
            arr[k] = np.frombuffer(bin_, dt, nc, start + k * stride)
        return arr
    return np.frombuffer(bin_, dt, a['count'] * nc, start).reshape(a['count'], nc).copy()


def quat_mat(q):
    x, y, z, w = q
    return np.array([[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)],
                     [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)],
                     [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]])


def lokal(nd):
    if 'matrix' in nd:
        return np.array(nd['matrix']).reshape(4, 4).T
    m = np.eye(4)
    m[:3, :3] = quat_mat(nd.get('rotation', [0, 0, 0, 1])) @ np.diag(nd.get('scale', [1, 1, 1]))
    m[:3, 3] = nd.get('translation', [0, 0, 0])
    return m


def welt(j):
    eltern = {k: i for i, nd in enumerate(j['nodes']) for k in nd.get('children', [])}
    w = {}

    def matrix(i):
        if i not in w:
            m = lokal(j['nodes'][i])
            w[i] = matrix(eltern[i]) @ m if i in eltern else m
        return w[i]
    for i in range(len(j['nodes'])):
        matrix(i)
    return w


def schreiben(pfad, j, puffer):
    # puffer: (Accessor, Array) für alle Accessoren in ihrer Reihenfolge; die bufferViews werden neu gebaut.
    blob = bytearray()
    views = []
    for i, arr in puffer:
        a = j['accessors'][i]
        alt = j['bufferViews'][a['bufferView']]
        while len(blob) % 4:
            blob += b'\0'
        data = arr.tobytes()
        v = {'buffer': 0, 'byteOffset': len(blob), 'byteLength': len(data)}
        if 'target' in alt:
            v['target'] = alt['target']
        blob += data
        views.append(v)
        a['bufferView'] = len(views) - 1
        a.pop('byteOffset', None)
        a['count'] = int(arr.shape[0])
        if a['type'] == 'VEC3' and a['componentType'] == 5126:
            a['min'] = [float(x) for x in arr.min(0)]
            a['max'] = [float(x) for x in arr.max(0)]
        elif 'min' in a and a['type'] == 'SCALAR':
            a['min'] = [int(arr.min())]
            a['max'] = [int(arr.max())]
    while len(blob) % 4:
        blob += b'\0'
    j['bufferViews'] = views
    j['buffers'] = [{'byteLength': len(blob)}]
    js = json.dumps(j, separators=(',', ':')).encode()
    while len(js) % 4:
        js += b' '
    kopf = struct.pack('<III', 0x46546C67, 2, 12 + 8 + len(js) + 8 + len(blob))
    open(pfad, 'wb').write(kopf + struct.pack('<II', len(js), 0x4E4F534A) + js
                           + struct.pack('<II', len(blob), 0x004E4942) + bytes(blob))


def drehung(a, b):
    a = a / np.linalg.norm(a)
    b = b / np.linalg.norm(b)
    v = np.cross(a, b)
    c = float(a @ b)
    if np.linalg.norm(v) < 1e-9:
        return np.eye(3)
    vx = np.array([[0, -v[2], v[1]], [v[2], 0, -v[0]], [-v[1], v[0], 0]])
    return np.eye(3) + vx + vx @ vx * (1 / (1 + c))


def normalen(p, idx):
    n = np.zeros_like(p)
    f = np.cross(p[idx[:, 1]] - p[idx[:, 0]], p[idx[:, 2]] - p[idx[:, 0]])
    for k in range(3):
        np.add.at(n, idx[:, k], f)
    l = np.linalg.norm(n, axis=1)
    l[l == 0] = 1
    return n / l[:, None]


def main(quelle, ziel, r):
    j, b = lesen(quelle)
    w = welt(j)
    alle = {i: accessor(j, b, i) for i in range(len(j['accessors']))}
    nodes = {nd.get('name'): i for i, nd in enumerate(j['nodes'])}
    bi = nodes['body_0']
    koerper = j['meshes'][j['nodes'][bi]['mesh']]['primitives'][0]

    # Ebenen der Dreiecke des Ikosaeders (Normale n, Abstand d zur Mitte c).
    p = alle[koerper['attributes']['POSITION']].astype(float)
    p = (w[bi][:3, :3] @ p.T).T + w[bi][:3, 3]
    tri = alle[koerper['indices']].reshape(-1, 3).astype(int)
    c = (p.min(0) + p.max(0)) / 2
    n = np.cross(p[tri[:, 1]] - p[tri[:, 0]], p[tri[:, 2]] - p[tri[:, 0]])
    l = np.linalg.norm(n, axis=1)
    n = n[l > 1e-12] / l[l > 1e-12][:, None]
    d = ((p[tri[l > 1e-12, 0]] - c) * n).sum(1)

    def r_ico(richtungen):
        weite = np.full(len(richtungen), np.inf)
        ebene = np.zeros(len(richtungen), int)
        for s in range(0, len(richtungen), 256):
            nd = richtungen[s:s + 256] @ n.T
            t = np.where(nd > 1e-6, d[None, :] / np.maximum(nd, 1e-9), np.inf)
            weite[s:s + 256] = t.min(1)
            ebene[s:s + 256] = t.argmin(1)
        return weite, ebene

    def starr(name):
        return (name.startswith(('eye', 'ring_')) or name in ('beret_2', 'mono_1')
                or (name.startswith('phones_') and name != 'phones_0'))

    benutzt = {}
    for i, nd in enumerate(j['nodes']):
        if 'mesh' in nd:
            benutzt.setdefault(nd['mesh'], []).append(i)
    assert all(len(v) == 1 for v in benutzt.values()), 'geteilte Meshes'

    for i, nd in enumerate(j['nodes']):
        if 'mesh' not in nd:
            continue
        name = nd['name']
        m = w[i]
        lin = m[:3, :3]
        lin_n = np.linalg.inv(lin).T
        for prim in j['meshes'][nd['mesh']]['primitives']:
            pi = prim['attributes']['POSITION']
            ni = prim['attributes'].get('NORMAL')
            pw = (lin @ alle[pi].astype(float).T).T + m[:3, 3]
            nw = None
            if ni is not None:
                nw = (lin_n @ alle[ni].astype(float).T).T
                nw /= np.maximum(np.linalg.norm(nw, axis=1), 1e-12)[:, None]
            if name == 'body_0':
                continue
            richt = pw - c
            richt /= np.linalg.norm(richt, axis=1)[:, None]
            if starr(name):
                mitte = pw.mean(0)
                dm = (mitte - c) / np.linalg.norm(mitte - c)
                rm, em = r_ico(dm[None, :])
                rot = drehung(n[em[0]], dm) if name.startswith('eye') else np.eye(3)
                pw = (rot @ (pw - mitte).T).T + mitte + dm * (r - rm[0])
                if nw is not None:
                    nw = (rot @ nw.T).T
            elif name == 'phones_0':
                pw = pw + richt * (r - float(r_ico(np.array([[1., 0, 0]]))[0][0]))
            else:
                ri, _ = r_ico(richt)
                pw = pw + richt * (r - ri)[:, None]
                if nw is not None and 'indices' in prim:
                    nw = normalen(pw, alle[prim['indices']].reshape(-1, 3).astype(int))
            alle[pi] = pw.astype(np.float32)
            if ni is not None:
                alle[ni] = nw.astype(np.float32)
        for k in ('translation', 'rotation', 'scale', 'matrix'):
            nd.pop(k, None)

    # Körper: UV-Kugel mit 64 × 48 Feldern, Pole oben und unten, Normalen exakt.
    seg, ringe = 64, 48
    th, ph = np.meshgrid(np.linspace(0, np.pi, ringe + 1), np.linspace(0, 2 * np.pi, seg + 1), indexing='ij')
    nrm = np.stack([np.sin(th) * np.sin(ph), np.cos(th), np.sin(th) * np.cos(ph)], -1).reshape(-1, 3)
    idx = []
    for a in range(ringe):
        for s in range(seg):
            p0 = a * (seg + 1) + s
            p2 = p0 + seg + 1
            if a > 0:
                idx.append([p0, p2, p0 + 1])
            if a < ringe - 1:
                idx.append([p0 + 1, p2, p2 + 1])
    alle[koerper['attributes']['POSITION']] = (c + nrm * r).astype(np.float32)
    alle[koerper['attributes']['NORMAL']] = nrm.astype(np.float32)
    alle[koerper['indices']] = np.array(idx, dtype=np.uint16).reshape(-1)
    j['accessors'][koerper['indices']]['componentType'] = 5123
    j['asset']['generator'] = 'TBA Office · Kugel aus dem Ikosaeder (scripts/avatar-3d/kugel.py)'
    schreiben(ziel, j, [(i, alle[i]) for i in range(len(j['accessors']))])


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2], float(sys.argv[3]))
