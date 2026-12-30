"""
El bar de don Víctor. Aquí se levanta en volumen con Blender (libre), para que la perspectiva y las sombras sean de verdad;
`tinta.py` lo convierte después en dibujo. `python escena.py SALIDA.exr CAPA [escala] [muestras]`, con CAPA todo, fondo o barra.
Necesita `pip install bpy numpy`. La cámara no se inclina: los círculos siguen siendo círculos, y las agujas del reloj se
ponen encima con la hora de verdad.
"""
import os, sys, json, math
import numpy as np
import bpy
from mathutils import Vector
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

def V(*a): return np.array(a, float)

ANCHO, ALTO, HORIZONTE, FOCO = 2800, 2350, 880, 3105
OJO = V(0, -2.4, 1.6)
RELOJ = (0., 1.50, 2.180, .140)
rng = np.random.default_rng(7)

def px(x, y, z):
    d = y - OJO[1]; return ANCHO / 2 + FOCO * x / d, HORIZONTE - FOCO * (z - OJO[2]) / d

bpy.ops.wm.read_factory_settings(use_empty=True)
esc = bpy.context.scene; mundo = bpy.data.worlds.new('m'); esc.world = mundo
D = bpy.data; GRUPO = 'fondo'; PIEZAS = {}

# --- Materiales ---------------------------------------------------------------------------------------------------

def mat(nombre, color=(.8, .8, .8), **k):
    m = D.materials.new(nombre); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*color, 1)
    for c, v in k.items(): b.inputs[c.replace('_', ' ')].default_value = v
    return m

class Nudos:
    def __init__(s, m): s.t = m.node_tree; s.b = s.t.nodes['Principled BSDF']
    def n(s, tipo, **k):
        x = s.t.nodes.new('ShaderNode' + tipo)
        for c, v in k.items():
            if hasattr(x, c) and c not in x.inputs: setattr(x, c, v)
            else: x.inputs[c.replace('_', ' ')].default_value = v
        return x
    def une(s, a, sal, b, ent): s.t.links.new(a.outputs[sal], b.inputs[ent])
    def rampa(s, *pasos):
        r = s.n('ValToRGB'); e = r.color_ramp.elements
        while len(e) < len(pasos): e.new(.5)
        for x, (p, c) in zip(e, pasos): x.position = p; x.color = (*c, 1)
        return r

def madera(nombre, claro, oscuro, eje='x', brillo=.32, veta=1., capa=.35):
    m = mat(nombre, Roughness=brillo, Coat_Weight=capa, Coat_Roughness=.16); k = Nudos(m)
    c = k.n('TexCoord'); e = {'x': (.7, 11, 11), 'y': (11, .7, 11), 'z': (11, 11, .7)}[eje]
    mp = k.n('Mapping'); mp.inputs['Scale'].default_value = [v * veta for v in e]; k.une(c, 'Object', mp, 'Vector')
    a = k.n('TexNoise', Scale=2.6, Detail=9., Roughness=.62, Distortion=1.1); k.une(mp, 'Vector', a, 'Vector')
    f = k.n('TexNoise', Scale=26., Detail=4., Roughness=.7); k.une(mp, 'Vector', f, 'Vector')
    r = k.rampa((.30, oscuro), (.50, tuple((p + q) / 2 for p, q in zip(claro, oscuro))), (.68, claro)); k.une(a, 'Fac', r, 'Fac')
    r2 = k.rampa((.36, (.55, .5, .45)), (.56, (1, 1, 1))); k.une(f, 'Fac', r2, 'Fac')
    mx = k.n('Mix', data_type='RGBA', blend_type='MULTIPLY'); mx.inputs['Factor'].default_value = .75
    k.t.links.new(r.outputs[0], mx.inputs['A']); k.t.links.new(r2.outputs[0], mx.inputs['B']); k.t.links.new(mx.outputs['Result'], k.b.inputs['Base Color'])
    bp = k.n('Bump', Strength=.10, Distance=.002); k.une(f, 'Fac', bp, 'Height'); k.une(bp, 'Normal', k.b, 'Normal')
    return m

def metal(nombre, color, aspero=.2, gasto=.12):
    m = mat(nombre, color, Metallic=1., Roughness=aspero); k = Nudos(m); c = k.n('TexCoord')
    a = k.n('TexNoise', Scale=9., Detail=6., Roughness=.65); k.une(c, 'Object', a, 'Vector')
    r = k.n('MapRange'); r.inputs['To Min'].default_value = max(.04, aspero - gasto); r.inputs['To Max'].default_value = aspero + gasto * 1.6
    k.une(a, 'Fac', r, 'Value'); k.une(r, 'Result', k.b, 'Roughness')
    o = k.rampa((.30, tuple(v * .55 for v in color)), (.55, color)); k.une(a, 'Fac', o, 'Fac'); k.une(o, 'Color', k.b, 'Base Color')
    return m

NOGAL = madera('nogal', (.225, .090, .034), (.055, .019, .008), 'x'); NOGAL_V = madera('nogal_v', (.215, .085, .032), (.050, .017, .007), 'z')
RAIZ = madera('raiz', (.33, .145, .052), (.085, .030, .011), 'z', .26, 2.3, .6); TAPA = madera('tapa', (.27, .110, .040), (.075, .026, .010), 'x', .16, .8, .9)
LATON = metal('laton', (.80, .54, .22), .20); ORO = metal('oro', (.86, .60, .24), .30, .1); COBRE = metal('cobre', (.80, .34, .17), .17, .1)
LOZA = mat('loza', (.86, .83, .77), Roughness=.10, Coat_Weight=.6, Coat_Roughness=.05, Subsurface_Weight=.08); LOZA.node_tree.nodes['Principled BSDF'].inputs['Subsurface Radius'].default_value = (.01, .008, .006)
CAFE = mat('cafe', (.020, .008, .003), Roughness=.06)
PARED = mat('pared', (.018, .052, .040), Roughness=.62)
k = Nudos(PARED); c = k.n('TexCoord'); w = k.n('TexWave', Scale=5.2, Distortion=0.); w.bands_direction = 'X'; k.une(c, 'Object', w, 'Vector')
r = k.rampa((.46, (.014, .043, .033)), (.54, (.022, .064, .049))); k.une(w, 'Fac', r, 'Fac'); k.une(r, 'Color', k.b, 'Base Color')
ESPEJO = mat('espejo', (.30, .29, .25), Metallic=1., Roughness=.16)
k = Nudos(ESPEJO); c = k.n('TexCoord'); a = k.n('TexNoise', Scale=5., Detail=9., Roughness=.7); k.une(c, 'Object', a, 'Vector')
r = k.rampa((.34, (.05, .045, .035)), (.60, (.34, .33, .28))); k.une(a, 'Fac', r, 'Fac'); k.une(r, 'Color', k.b, 'Base Color')
def vidrio(n, c, a=.03): return mat(n, c, Roughness=a, Transmission_Weight=1., IOR=1.45)
VIDRIO = vidrio('vidrio', (.95, .97, .95)); VERDE = vidrio('verde', (.10, .34, .14)); AMBAR = vidrio('ambar', (.62, .24, .05)); AZUL = vidrio('azul', (.20, .42, .62))
NEGRO = mat('negro', (.012, .011, .012), Roughness=.35, Sheen_Weight=.4)
PAPEL = mat('papel', (.72, .60, .40), Roughness=.9); TINTA = mat('tinta', (.030, .018, .012), Roughness=.9)
def luz_(n, c, f): return mat(n, c, Emission_Color=(*c, 1), Emission_Strength=f, Roughness=.4)
OPAL = luz_('opal', (1., .66, .34), 3.)
ESFERA = mat('esfera', (.80, .74, .60), Roughness=.35)

# --- Piezas -------------------------------------------------------------------------------------------------------

def objeto(nombre, v, caras, m, suave=True, bisel=0., n=2):
    me = D.meshes.new(nombre); me.from_pydata([tuple(map(float, p)) for p in v] if len(v) < 5000 else [], [], [tuple(map(int, c)) for c in caras] if len(v) < 5000 else [])
    if len(v) >= 5000:
        me.vertices.add(len(v)); me.vertices.foreach_set('co', np.asarray(v, np.float32).ravel()); t = np.asarray(caras, np.int32)
        me.loops.add(t.size); me.loops.foreach_set('vertex_index', t.ravel()); me.polygons.add(len(t)); me.polygons.foreach_set('loop_start', np.arange(0, t.size, 3)); me.update(calc_edges=True)
    me.materials.append(m); o = D.objects.new(nombre, me); esc.collection.objects.link(o)
    if suave: me.polygons.foreach_set('use_smooth', [True] * len(me.polygons))
    if bisel: b = o.modifiers.new('b', 'BEVEL'); b.width = bisel; b.segments = n; b.limit_method = 'ANGLE'; b.harden_normals = False
    PIEZAS.setdefault(GRUPO, []).append(o); return o

def caja(x0, x1, y0, y1, z0, z1, m, bisel=.003):
    v = [(x, y, z) for x in (x0, x1) for y in (y0, y1) for z in (z0, z1)]
    return objeto('caja', v, [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)], m, False, bisel)

TORCIDO = [0., 0.]   # cuánto se inclina lo que se está haciendo, y desde qué altura
def torno(perfil, c, m, n=64, eje='z', esc_=(1, 1)):
    """Gira un perfil (radio, altura) alrededor de un eje."""
    p = np.array(perfil, float); a = np.linspace(0, 2 * np.pi, n, endpoint=False)
    x = np.outer(p[:, 0], np.cos(a)) * esc_[0]; y = np.outer(p[:, 0], np.sin(a)) * esc_[1]; z = np.repeat(p[:, 1:2], n, 1)
    v = np.stack([x, y, z] if eje == 'z' else [x, -z, y] if eje == 'y' else [z, x, y], -1).reshape(-1, 3) + V(*c); v[:, 0] += TORCIDO[0] * (v[:, 2] - TORCIDO[1]); f = []
    for i in range(len(p) - 1):
        for j in range(n): q = (j + 1) % n; f.append((i * n + j, i * n + q, (i + 1) * n + q, (i + 1) * n + j))
    return objeto('torno', v, f, m)

def redondo(pts, r=.0015):
    """Suaviza un poco las esquinas del perfil, para que cojan brillo."""
    p = np.array(pts, float); f = [p[0]]
    for a, b, c in zip(p, p[1:], p[2:]):
        u, w = a - b, c - b; lu, lw = np.linalg.norm(u), np.linalg.norm(w); q = min(r, lu / 2.2, lw / 2.2); f += [b + u / lu * q, b + (u / lu + w / lw) * q * .3, b + w / lw * q]
    return f + [p[-1]]

def tubo(pts, r, m, ciclo=False, orden=3):
    cu = D.curves.new('tubo', 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = r; cu.bevel_resolution = 4; s = cu.splines.new('NURBS'); s.points.add(len(pts) - 1)
    for q, p in zip(s.points, pts): q.co = (*map(float, p), 1)
    s.use_endpoint_u = not ciclo; s.use_cyclic_u = ciclo; s.order_u = orden; s.resolution_u = 10; cu.materials.append(m)
    o = D.objects.new('tubo', cu); esc.collection.objects.link(o); PIEZAS.setdefault(GRUPO, []).append(o); return o

def esfera(c, r, m): a = np.linspace(-np.pi / 2, np.pi / 2, 25); return torno([(max(1e-5, r * np.cos(t)), r * np.sin(t)) for t in a], c, m, 40)

LETRA = {}
def letrero(t, c, alto, m, tipo='LiberationSerif-Bold', grueso=.002, sep=1.):
    f = LETRA.setdefault(tipo, D.fonts.load(f'/usr/share/fonts/truetype/liberation/{tipo}.ttf')); cu = D.curves.new('t', 'FONT'); cu.body = t; cu.font = f; cu.size = alto
    cu.align_x = 'CENTER'; cu.align_y = 'CENTER'; cu.extrude = grueso; cu.bevel_depth = grueso * .4; cu.space_character = sep; cu.materials.append(m)
    o = D.objects.new('t', cu); o.location = c; o.rotation_euler = (math.pi / 2, 0, 0); esc.collection.objects.link(o); PIEZAS.setdefault(GRUPO, []).append(o); return o

def taza(x, y, z, r=.040, plato=True, giro=0., cafe=True, filete=True):
    if plato:
        torno(redondo([(0, .004), (.030, .004), (.034, .002), (.042, .006), (.070, .013), (.072, .015), (.070, .0165), (.040, .010), (0, .009)]), (x, y, z), LOZA)
        if filete: tubo([(x + .0705 * math.cos(a), y + .0705 * math.sin(a), z + .0158) for a in np.linspace(0, 6.283, 24, False)], .0009, ORO, True); z += .009
    h = r * 1.42
    torno(redondo([(0, .002), (r * .52, .002), (r * .56, 0), (r * .62, .003), (r * .80, h * .32), (r * .95, h * .72), (r, h), (r * .965, h + .0008), (r * .90, h * .74), (r * .74, h * .33), (r * .5, .009), (0, .008)]), (x, y, z), LOZA)
    if filete: tubo([(x + r * .99 * math.cos(a), y + r * .99 * math.sin(a), z + h) for a in np.linspace(0, 6.283, 24, False)], .0011, ORO, True)
    if cafe: torno([(r * .93, h * .84), (0, h * .84)], (x, y, z), CAFE)
    a, b = math.cos(giro), math.sin(giro)
    tubo([(x + a * r * q, y + b * r * q, z + h * t) for q, t in ((.88, .80), (1.25, .92), (1.62, .78), (1.62, .48), (1.28, .28), (.78, .30))], .0032, LOZA)

BOTELLAS = [[(0, 0), (.036, 0), (.038, .004), (.038, .17), (.030, .20), (.0135, .225), (.012, .285), (.0155, .287), (.0155, .297), (.011, .298), (0, .298)],
            [(0, 0), (.042, 0), (.044, .005), (.044, .12), (.034, .155), (.014, .18), (.013, .225), (.017, .227), (.017, .237), (0, .238)],
            [(0, 0), (.030, 0), (.032, .004), (.032, .20), (.022, .225), (.011, .24), (.011, .31), (.014, .312), (.014, .321), (0, .322)]]
def botella(x, y, z, i, m, etiqueta=True, e=1.):
    TORCIDO[:] = rng.uniform(-.07, .07), z
    p = [(r * e, h * e) for r, h in BOTELLAS[i]]; torno(redondo(p, .004), (x, y, z), m, 40); r = p[2][0]; h = p[3][1]
    if etiqueta:
        a = np.linspace(-2.45, -.69, 14); v = [(x + TORCIDO[0] * q + (r + .0006) * math.cos(t), y + (r + .0006) * math.sin(t), z + q) for q in (h * .25, h * .72) for t in a]
        objeto('etiqueta', v, [(j, j + 1, j + 15, j + 14) for j in range(13)], PAPEL)
    top = p[-1][1]; torno([(0, top - .002), (.009, top - .002), (.0095, top + .013), (0, top + .014)], (x, y, z), RAIZ, 20); TORCIDO[:] = 0., 0.

def libros(x, y, z, n, alto=.17, ancho_max=1.):
    tonos = [(.16, .030, .024), (.035, .060, .045), (.10, .055, .022), (.030, .035, .075), (.20, .13, .06)]
    for i in range(n):
        g = rng.uniform(.024, .044); h = alto * rng.uniform(.74, 1.10); m = mat('lomo', tonos[rng.integers(5)], Roughness=.5)
        caja(x, x + g, y, y + .12, z, z + h, m, .003)
        for q in (.14, .80): caja(x + .001, x + g - .001, y - .0012, y + .01, z + h * q, z + h * q + .004, ORO, 0)
        x += g + .0015
    return x

# --- La pared del fondo --------------------------------------------------------------------------------------------

caja(-2.6, 2.6, 1.60, 1.7, 0, 3.4, PARED, 0)
# Aparador: cuerpo bajo, tablero de mármol y cuerpo alto con el espejo en medio.
MARMOL = mat('marmol', (.62, .58, .50), Roughness=.14, Coat_Weight=.5); k = Nudos(MARMOL); c = k.n('TexCoord'); a = k.n('TexNoise', Scale=3.2, Detail=12., Roughness=.72, Distortion=2.2)
k.une(c, 'Object', a, 'Vector'); r = k.rampa((.42, (.62, .57, .48)), (.495, (.22, .19, .16)), (.53, (.66, .61, .52))); k.une(a, 'Fac', r, 'Fac'); k.une(r, 'Color', k.b, 'Base Color')
caja(-1.42, 1.42, 1.17, 1.6, .2, .99, NOGAL); caja(-1.46, 1.46, 1.13, 1.6, .99, 1.02, MARMOL, .006)
caja(-1.36, 1.36, 1.565, 1.6, 1.02, 2.30, NOGAL_V, 0)
caja(-.34, .34, 1.550, 1.566, 1.10, 1.905, ESPEJO, 0)
def marco_(x0, x1, z0, z1, g, y, m, f=.022):
    caja(x0 - g, x0, y - f, y + .02, z0 - g, z1 + g, m, .006); caja(x1, x1 + g, y - f, y + .02, z0 - g, z1 + g, m, .006); caja(x0, x1, y - f, y + .02, z1, z1 + g, m, .006); caja(x0, x1, y - f, y + .02, z0 - g, z0, m, .006)
marco_(-.34, .34, 1.10, 1.905, .040, 1.556, RAIZ); marco_(-.335, .335, 1.105, 1.900, .006, 1.540, ORO, .010)
FUSTE = [(.030, 0), (.032, .0), (.032, .02), (.026, .028), (.030, .04), (.022, .055), (.0245, .12), (.0225, .60), (.021, .70), (.027, .715), (.022, .73), (.030, .75), (.034, .80), (.034, .82)]
for x in (-.445, .445, -1.30, 1.30):
    caja(x - .040, x + .040, 1.505, 1.6, 1.02, 1.10, NOGAL_V, .004); torno(redondo(FUSTE, .003), (x, 1.535, 1.10), NOGAL_V, 48)
    for z in (1.128, 1.815): torno([(.0265, 0), (.0315, .003), (.0315, .008), (.0265, .011)], (x, 1.535, z), ORO, 48)
    caja(x - .042, x + .042, 1.495, 1.6, 1.92, 1.965, NOGAL_V, .004)
# Cornisa y remate central con el reloj.
for z0, z1, y, m in ((1.965, 1.985, 1.480, NOGAL), (1.985, 1.992, 1.470, ORO), (1.992, 2.018, 1.455, NOGAL)): 
    for a, b in ((-1.37, -.20), (.20, 1.37)): caja(a, b, y, 1.6, z0, z1, m, .004)
rx, ry, rz, rr = RELOJ
torno(redondo([(rr + .058, .10), (rr + .058, .030), (rr + .050, .014), (rr + .040, .010), (rr + .034, .000), (rr + .020, -.010), (rr + .010, -.008), (rr + .004, .012), (rr + .004, .02)], .004), (rx, ry - .02 + .0, rz), RAIZ, 96, 'y')
torno(redondo([(rr + .004, -.004), (rr + .010, -.012), (rr + .014, -.006), (rr + .014, .004)], .002), (rx, ry - .018, rz), LATON, 96, 'y')
torno([(rr + .006, .012), (0, .012)], (rx, ry - .02, rz), ESFERA, 96, 'y')
for h in range(12):
    a = math.radians(90 - 30 * (h + 1)); num = ['I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'][h]
    o = letrero(num, (rx + rr * .775 * math.cos(a), ry - .0335, rz + rr * .775 * math.sin(a)), rr * .235, TINTA, 'LiberationSerif-Bold', .0002, .9); o.scale = (.80, 1, 1); o.rotation_euler = (math.pi / 2, math.radians(30 * (h + 1)) + (math.pi if 3 < h + 1 < 9 else 0), 0)
for i in range(60):
    a = math.radians(6 * i); q = .012 if i % 5 == 0 else .006; u = V(math.sin(a), 0, math.cos(a)); w = V(math.cos(a), 0, -math.sin(a)) * (.0011 if i % 5 == 0 else .0005); p0 = V(rx, ry - .0330, rz) + u * (rr * .985); p1 = p0 - u * q
    objeto('raya', [p0 - w, p0 + w, p1 + w, p1 - w], [(0, 1, 2, 3)], TINTA, False)
for s in (-1, 1):   # volutas a los lados del reloj
    pts = [(s * (.205 + .13 * t + .012 * math.sin(6 * t)), 1.535, 2.030 + .135 * (1 - t) ** 1.7) for t in np.linspace(0, 1, 9)]; tubo(pts, .017, RAIZ)
    tubo([(s * (.345 + .020 * math.cos(t) * (1 - t / 9)), 1.535, 2.044 + .020 * math.sin(t) * (1 - t / 9)) for t in np.linspace(-1.5, 6.5, 22)], .0085, RAIZ); esfera((s * .345, 1.522, 2.044), .008, ORO)
    caja(min(s * .02, s * .34), max(s * .02, s * .34), 1.555, 1.6, 1.96, 2.07, NOGAL, .002)
# Baldas a los lados.
for s in (-1, 1):
    a, b = sorted((s * .490, s * 1.255))
    for z in (1.30, 1.60): caja(a, b, 1.40, 1.6, z, z + .018, NOGAL, .003); caja(a, b, 1.396, 1.402, z + .004, z + .014, ORO, 0)
# Lo que hay en ellas: loza, botellas y comedias.
for i, x in enumerate(np.arange(.545, 1.25, .115)): taza(x, 1.49, 1.318, .042, True, .5 + .3 * i, False)
for i, x in enumerate((.55, .66, .765, .87, .975, 1.08, 1.19)): botella(x, 1.50, 1.618, [0, 2, 1, 0, 2, 1, 0][i], [VERDE, AMBAR, VIDRIO, VERDE, AZUL, AMBAR, VERDE][i], True, .98)
libros(-1.24, 1.44, 1.618, 9, .19); libros(-.76, 1.44, 1.618, 7, .19)
for i, x in enumerate(np.arange(-1.21, -.98, .10)): botella(x, 1.50, 1.318, [1, 0, 2][i % 3], [AMBAR, VERDE, VERDE][i % 3], True, .80)
for i, x in enumerate(np.arange(-.87, -.50, .094)):
    for j in range(3): torno(redondo([(.012, 0), (.020, .002), (.031, .024), (.034, .040), (.0325, .0405), (.029, .024), (.015, .006), (0, .006)]), (x, 1.49, 1.318 + j * .024), LOZA, 40, esc_=(1.2, 1.2))
# Apliques de gas, que son los que alumbran.
APLIQUES = [(-.875, 1.44, 2.12), (.875, 1.44, 2.12)]
for x, y, z in APLIQUES:
    tubo([(x, 1.56, z - .06), (x, 1.50, z - .10), (x, 1.45, z - .10), (x, y, z - .062)], .006, LATON); torno([(.004, -.07), (.020, -.062), (.026, -.052), (.022, -.048)], (x, y, z), LATON, 40)
    torno([(.020, -.052), (.045, -.034), (.058, 0), (.050, .032), (.028, .052), (.024, .064), (.030, .070)], (x, y, z), OPAL, 48)
# A los lados del aparador: un cartel de comedia y un cuadro con el sombrero al lado.
def cartel(x, z, w, h, lineas):
    marco_(x - w / 2, x + w / 2, z - h / 2, z + h / 2, .028, 1.585, NOGAL_V, .024); caja(x - w / 2, x + w / 2, 1.588, 1.595, z - h / 2, z + h / 2, PAPEL, 0)
    for t, dz, al, tp in lineas: letrero(t, (x, 1.5875, z + dz), al, TINTA, tp, .0001)
R, N = 'LiberationSerif-Regular', 'LiberationSerif-Bold'
cartel(-1.62, 1.72, .30, .46, [('CORRAL DEL PRÍNCIPE', .185, .022, R), ('LA VIDA', .105, .058, N), ('ES SUEÑO', .045, .052, N), ('COMEDIA FAMOSA', -.020, .024, R), ('de don Pedro', -.070, .026, 'LiberationSerif-Italic'), ('CALDERÓN', -.112, .038, N), ('DE LA BARCA', -.155, .026, N), ('· esta tarde a las tres ·', -.200, .019, 'LiberationSerif-Italic')])
cartel(1.62, 1.72, .30, .46, [('CORRAL DE LA CRUZ', .185, .023, R), ('EL PERRO', .105, .052, N), ('DEL', .058, .030, R), ('HORTELANO', .010, .042, N), ('COMEDIA FAMOSA', -.050, .024, R), ('de LOPE', -.105, .044, N), ('DE VEGA CARPIO', -.155, .027, N), ('· esta tarde a las tres ·', -.200, .019, 'LiberationSerif-Italic')])

# --- La cafetera ---------------------------------------------------------------------------------------------------

cx, cy, cz = CAFETERA = (.415, 1.33, 1.02)
torno(redondo([(0, 0), (.115, 0), (.120, .006), (.118, .022), (.100, .034), (.094, .052), (.100, .060)], .003), (cx, cy, cz), LATON, 72)
torno(redondo([(.098, .056), (.104, .070), (.106, .20), (.106, .36), (.102, .385), (.108, .392), (.108, .404)], .003), (cx, cy, cz), COBRE, 72)
for z in (.066, .215, .388): torno(redondo([(.104, 0), (.112, .002), (.113, .010), (.112, .018), (.104, .020)], .002), (cx, cy, cz + z), LATON, 72)
torno(redondo([(.108, .404), (.098, .430), (.075, .462), (.042, .484), (.022, .490), (.020, .505), (.028, .512), (.022, .522), (.010, .530), (.014, .545), (.012, .562), (.004, .580), (0, .583)], .003), (cx, cy, cz), LATON, 72)
torno(redondo([(.034, .0), (.034, .012), (.030, .016), (.028, .012), (.0, .011)], .002), (cx, cy - .104, cz + .300), LATON, 48, 'y'); torno([(.029, .0125), (0, .0125)], (cx, cy - .104, cz + .300), ESFERA, 48, 'y')
tubo([(cx, cy - .118, cz + .300), (cx + .014, cy - .118, cz + .316)], .0012, TINTA, orden=2)
for s in (-1, 1):
    x = cx + s * .055
    tubo([(x, cy - .09, cz + .135), (x, cy - .135, cz + .135), (x, cy - .150, cz + .128), (x, cy - .152, cz + .095)], .0085, LATON); torno([(.0105, 0), (.012, .01), (.010, .02)], (x, cy - .152, cz + .082), LATON, 24)
    tubo([(x, cy - .118, cz + .135), (x, cy - .118, cz + .168)], .004, LATON, orden=2); esfera((x, cy - .118, cz + .174), .010, NEGRO)
    tubo([(cx + s * .104, cy, cz + .33), (cx + s * .150, cy - .01, cz + .335), (cx + s * .155, cy - .01, cz + .27), (cx + s * .108, cy, cz + .25)], .0065, NEGRO)
torno([(.006, 0), (.0065, .03), (.010, .034), (.010, .040), (.004, .042)], (cx + .045, cy - .02, cz + .468), LATON, 24)
VAPOR = [(cx + .045, cy - .02, cz + .515), (cx, cy, cz + .585)]
taza(cx - .055, cy - .152, cz, .030, False, 2.6); taza(cx + .19, cy - .10, cz, .036, True, .4, False)
for j in range(4): torno(redondo([(.012, 0), (.030, .002), (.062, .010), (.064, .012), (.030, .006), (0, .005)]), (cx + .33, cy - .02, cz + j * .006), LOZA)
# Al otro lado, un quinqué encendido y un molinillo.
qx, qy, qz = QUINQUE = (-.415, 1.30, 1.02)
torno(redondo([(0, 0), (.062, 0), (.064, .008), (.040, .020), (.020, .034), (.016, .070), (.024, .080), (.052, .098), (.062, .126), (.054, .152), (.026, .166), (.024, .184), (.034, .188), (.034, .194), (.020, .198)], .003), (qx, qy, qz), LATON, 64)
torno([(.034, .194), (.070, .214), (.082, .255), (.070, .296), (.040, .314), (.034, .330)], (qx, qy, qz), OPAL, 64); torno([(.022, .20), (.024, .33), (.019, .37), (.019, .455), (.0178, .455), (.0178, .37)], (qx, qy, qz), VIDRIO, 48)
mx = -.70; caja(mx - .055, mx + .055, 1.24, 1.35, 1.02, 1.13, RAIZ, .004); torno([(.045, 0), (.05, .01), (.056, .05), (.052, .052), (.03, .02), (0, .02)], (mx, 1.295, 1.13), LATON, 40)
tubo([(mx, 1.295, 1.18), (mx, 1.295, 1.215), (mx + .085, 1.27, 1.215)], .004, NEGRO, orden=2); esfera((mx + .085, 1.27, 1.232), .012, RAIZ); esfera((mx, 1.235, 1.06), .007, LATON)
libros(-1.12, 1.28, 1.02, 7, .18)
for i in range(3): taza(.92 + .13 * i, 1.33, 1.02, .034, True, .4, False)

# --- La barra ------------------------------------------------------------------------------------------------------

def barra():
    caja(-2.5, 2.5, -.262, .30, 1.080, 1.120, TAPA, .012); caja(-2.5, 2.5, -.246, -.236, 1.066, 1.081, LATON, .002)
    caja(-2.5, 2.5, -.215, .26, .20, 1.066, NOGAL, 0); caja(-2.5, 2.5, -.238, -.20, 1.012, 1.066, NOGAL, .006); caja(-2.5, 2.5, -.231, -.20, 1.000, 1.012, RAIZ, .003)
    for i in range(-4, 4):
        x = i * .70 + .35; caja(x - .040, x + .040, -.232, -.20, .30, 1.0, NOGAL_V, .005); torno(redondo([(.012, 0), (.016, .01), (.014, .05), (.017, .30), (.014, .55), (.017, .60), (.012, .61)], .003), (x, -.232, .36), RAIZ, 32)
    for i in range(-3, 4):
        x = i * .70; marco_(x - .255, x + .255, .42, .945, .012, -.215, RAIZ, .010); caja(x - .245, x + .245, -.221, -.21, .43, .935, RAIZ, .012)
    letrero('CAFÉ', (0, -.224, .800), .080, ORO, 'LiberationSerif-Bold', .003, 1.5); letrero('VETUSTA', (0, -.224, .690), .098, ORO, 'LiberationSerif-Bold', .003, 1.10)
    for s in (-1, 1): tubo([(s * .125, -.224, .800), (s * .165, -.224, .812), (s * .205, -.224, .800), (s * .170, -.224, .790)], .0035, ORO)
    tubo([(-.19, -.224, .615), (-.09, -.224, .600), (0, -.224, .612), (.09, -.224, .600), (.19, -.224, .615)], .0032, ORO)
    taza(-.262, -.02, 1.120, .048, True, 2.5); tubo([(-.30, -.082, 1.137), (-.27, -.086, 1.136), (-.225, -.078, 1.138)], .0016, LATON); torno([(0, 0), (.009, .001), (.010, .003), (0, .002)], (-.312, -.080, 1.134), LATON, 24, esc_=(1.5, 1))
    torno(redondo([(0, 0), (.026, 0), (.030, .004), (.024, .012), (.040, .030), (.048, .055), (.044, .078), (.046, .084), (.044, .087), (.040, .092), (.024, .108), (.008, .114), (.006, .120), (.011, .126), (.010, .134), (0, .138)], .003), (.262, .075, 1.120), LOZA)
    for z, r in ((.056, .0488), (.085, .0468)): tubo([(.262 + r * math.cos(a), .075 + r * math.sin(a), 1.12 + z) for a in np.linspace(0, 6.283, 28, False)], .001, ORO, True)
    for s in (-1, 1): tubo([(.262 + s * .044, .075, 1.186), (.262 + s * .066, .075, 1.192), (.262 + s * .066, .075, 1.158), (.262 + s * .042, .075, 1.150)], .0035, LOZA)
    # Más allá, lo que solo se ve en pantallas anchas.
    torno(redondo([(0, 0), (.17, 0), (.175, .004), (.178, .016), (.172, .016), (.168, .006), (0, .005)], .002), (-.86, .02, 1.12), LATON, 80)
    for a, b in ((-.94, .03), (-.80, -.05), (-.83, .10)): taza(a, b, 1.126, .036, True, 2.2 + a)
    x, y = .62, .10; torno(redondo([(0, 0), (.046, 0), (.050, .006), (.050, .17), (.044, .205), (.026, .235), (.018, .245)], .004), (x, y, 1.12), AZUL); torno(redondo([(.047, .003), (.0475, .10), (0, .10)], .002), (x, y, 1.12), VIDRIO)
    torno(redondo([(.020, .240), (.022, .246), (.022, .275), (.016, .285), (.016, .312), (0, .315)], .002), (x, y, 1.12), LATON); tubo([(x, y - .01, 1.12 + .295), (x - .045, y - .03, 1.12 + .300), (x - .060, y - .036, 1.12 + .262)], .006, LATON); tubo([(x, y, 1.12 + .310), (x + .03, y + .01, 1.12 + .325), (x + .055, y + .02, 1.12 + .285)], .005, LATON)
    m1 = mat('tapa1', (.16, .030, .024), Roughness=.5); m2 = mat('tapa2', (.030, .060, .048), Roughness=.5)
    for i, (m, g, r) in enumerate(((m1, .030, .10), (m2, .024, -.16))):
        o = caja(-.085, .085, -.060, .060, 0, g, m, .003); o.location = (.92, .02, 1.12 + (.0305 if i else 0)); o.rotation_euler = (0, 0, r); q = caja(-.081, .083, -.0605, .0605, .004, g - .004, PAPEL, 0); q.location = o.location; q.rotation_euler = o.rotation_euler
    taza(.92, .02, 1.175, .034, True, .6)
    VAPOR_TAZA.append((-.262, -.02, 1.185))
VAPOR_TAZA = []

# --- Luces, cámara y dibujo -----------------------------------------------------------------------------------------

def foco(tipo, c, a, e, color, t=.3, t2=None):
    l = D.lights.new('l', tipo); l.energy = e; l.color = color; o = D.objects.new('l', l); o.location = c; esc.collection.objects.link(o)
    if tipo == 'AREA': l.size = t; l.shape = 'RECTANGLE'; l.size_y = t2 or t
    else: l.shadow_soft_size = t
    if a is not None: o.rotation_euler = (Vector(a) - Vector(c)).to_track_quat('-Z', 'Y').to_euler()
    return o
CALIDA, SUAVE = (1., .72, .44), (1., .84, .66)
foco('AREA', (-1.15, -1.0, 2.75), (0, .5, 1.45), 34, SUAVE, .55, .55)            # la principal, de arriba y a la izquierda
foco('AREA', (1.7, -1.7, 1.9), (0, .5, 1.4), 9, (1., .80, .62), 1.2, 1.2)          # relleno
foco('AREA', (.75, 1.35, 2.45), (0, .5, 1.5), 11, CALIDA, .30, .30); foco('AREA', (-.75, 1.35, 2.45), (0, .5, 1.5), 9, CALIDA, .30, .30)   # por detrás: separan la figura
foco('AREA', (0, .35, 2.9), (0, 1.5, 1.7), 13, CALIDA, 2.4, .4)                     # baña el aparador
for x, y, z in APLIQUES: foco('POINT', (x, y - .10, z), None, 2.6, CALIDA, .05)
foco('POINT', (qx, qy - .11, qz + .26), None, 1.5, CALIDA, .05)
foco('AREA', (0, -1.9, 2.6), (0, -.2, .9), 9, SUAVE, 2.6, .5)                        # el frente de la barra
mundo.use_nodes = True; mundo.node_tree.nodes['Background'].inputs[0].default_value = (.10, .07, .05, 1); mundo.node_tree.nodes['Background'].inputs[1].default_value = 1.6

salida, capa = sys.argv[1], sys.argv[2]; escala = float(sys.argv[3]) if len(sys.argv) > 3 else 1.; muestras = int(sys.argv[4]) if len(sys.argv) > 4 else 96; recorte = list(map(float, sys.argv[5:9]))
GRUPO = 'barra'; barra()
VER = {'todo': PIEZAS.keys()}.get(capa, [capa])
for i, q in enumerate(q for os_ in PIEZAS.values() for q in os_): q.pass_index = i + 1
for i, q in enumerate(D.materials): q.pass_index = i + 1
for g, os_ in PIEZAS.items():
    for q in os_: q.visible_camera = g in VER
    if capa == 'fondo' and g != 'fondo':
        for q in os_: q.visible_shadow = g == 'barra'; q.visible_glossy = False; q.visible_diffuse = False
cam = D.cameras.new('c'); co_ = D.objects.new('c', cam); co_.location = OJO; co_.rotation_euler = (math.pi / 2, 0, 0); esc.collection.objects.link(co_); esc.camera = co_
cam.sensor_width = 36; cam.sensor_fit = 'HORIZONTAL'; cam.lens = 36 * FOCO / ANCHO; cam.shift_y = -(ALTO / 2 - HORIZONTE) / ANCHO; cam.clip_start = .05
r = esc.render; r.engine = 'CYCLES'; r.resolution_x, r.resolution_y = ANCHO, ALTO; r.resolution_percentage = int(100 * escala); r.film_transparent = capa not in ('todo', 'fondo'); r.image_settings.media_type = 'MULTI_LAYER_IMAGE'; r.image_settings.file_format = 'OPEN_EXR_MULTILAYER'; r.image_settings.color_depth = '16'; cl = esc.view_layers[0]
for q in ('z', 'normal', 'object_index', 'material_index', 'diffuse_color'): setattr(cl, 'use_pass_' + q, True)
if recorte: r.use_border = True; r.use_crop_to_border = True; r.border_min_x, r.border_max_x = recorte[0] / ANCHO, recorte[2] / ANCHO; r.border_min_y, r.border_max_y = 1 - recorte[3] / ALTO, 1 - recorte[1] / ALTO
cy = esc.cycles; cy.samples = muestras; cy.use_adaptive_sampling = True; cy.adaptive_threshold = .02; cy.use_denoising = True; cy.max_bounces = 7; cy.transparent_max_bounces = 12; cy.transmission_bounces = 7; cy.caustics_reflective = cy.caustics_refractive = False; cy.sample_clamp_indirect = 4.
esc.view_settings.view_transform = 'AgX'; esc.view_settings.look = 'AgX - Medium High Contrast'; esc.view_settings.exposure = float(os.environ.get('BAR_EXPO', 0)); r.threads_mode = 'AUTO'
if __name__ == '__main__':
    r.filepath = os.path.abspath(salida); bpy.ops.render.render(write_still=True)
    json.dump({'materiales': [q.name for q in D.materials], 'ancho': ANCHO, 'alto': ALTO, 'horizonte': HORIZONTE, 'reloj': [*px(rx, ry - .034, rz), rr * FOCO / (ry - .034 + 2.4)], 'vapor': [px(*p) for p in VAPOR], 'tazas': [px(*p) for p in VAPOR_TAZA], 'cabeza': px(0, .545, 1.625), 'cuello': px(0, .56, 1.47), 'canto': px(0, -.262, 1.12)[1]}, open(os.path.splitext(salida)[0] + '.json', 'w'))
