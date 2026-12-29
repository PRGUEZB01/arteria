"""Modela los objetos que acompañan a cada cuadro de la sala «Impresionismo y luz»: una cuna, una barca, una regadera…
Todos están hechos aquí, con geometría sencilla, y salen de lo que se ve pintado en la obra. Necesita `pip install bpy`.
Uso: python3 scripts/objetos.py [nombre…]   Deja los dibujos, con su sombra en el suelo, en assets/ambiente/objetos/."""
import math, sys
import bpy, bmesh
import numpy as np
from mathutils import Euler, Matrix, Vector, noise

SALIDA = 'assets/ambiente/objetos/'
C, S, PI = math.cos, math.sin, math.pi
rgb = lambda h: tuple((int(h[i:i + 2], 16) / 255) ** 2.2 for i in (1, 3, 5)) + (1,)


# ---- Materiales

def material(color, rugoso=.5, metal=0., alfa=1., emite=0., relieve=None, capa=0., transmite=0.):
    m = bpy.data.materials.new('m'); m.use_nodes = True; n, l = m.node_tree.nodes, m.node_tree.links; p = n['Principled BSDF']
    p.inputs['Base Color'].default_value = rgb(color); p.inputs['Roughness'].default_value = rugoso; p.inputs['Metallic'].default_value = metal
    p.inputs['Alpha'].default_value = alfa; p.inputs['Coat Weight'].default_value = capa; p.inputs['Transmission Weight'].default_value = transmite
    if emite: p.inputs['Emission Color'].default_value = rgb(color); p.inputs['Emission Strength'].default_value = emite
    if relieve:
        tipo, escala, fuerza, otro = relieve
        co = n.new('ShaderNodeTexCoord'); b = n.new('ShaderNodeBump'); b.inputs['Strength'].default_value = fuerza; b.inputs['Distance'].default_value = .01
        if tipo == 'mimbre':
            ondas = []
            for eje in 'XZ':
                w = n.new('ShaderNodeTexWave'); w.bands_direction = eje; w.inputs['Scale'].default_value = escala * (.55 if eje == 'X' else 1); l.new(co.outputs['UV' if otro else 'Object'], w.inputs['Vector']); ondas.append(w)
            suma = n.new('ShaderNodeMath'); suma.operation = 'MULTIPLY'; l.new(ondas[0].outputs['Fac'], suma.inputs[0]); l.new(ondas[1].outputs['Fac'], suma.inputs[1]); alto = suma.outputs[0]
        elif tipo == 'anillos':
            w = n.new('ShaderNodeTexWave'); w.wave_type = 'RINGS'; w.rings_direction = 'Z'; w.inputs['Scale'].default_value = escala; w.inputs['Distortion'].default_value = otro; l.new(co.outputs['Object'], w.inputs['Vector']); alto = w.outputs['Fac']
        else:
            w = n.new('ShaderNodeTexNoise'); w.inputs['Scale'].default_value = escala; w.inputs['Detail'].default_value = 6; l.new(co.outputs['Object'], w.inputs['Vector']); alto = w.outputs['Fac']
        l.new(alto, b.inputs['Height']); l.new(b.outputs['Normal'], p.inputs['Normal'])
        # El fondo de la trama, más oscuro.
        mez = n.new('ShaderNodeMix'); mez.data_type = 'RGBA'; mez.inputs[6].default_value = tuple(x * .55 for x in rgb(color)[:3]) + (1,); mez.inputs[7].default_value = rgb(color)
        l.new(alto, mez.inputs[0]); l.new(mez.outputs[2], p.inputs['Base Color'])
    return m


# ---- Piezas

def malla(vertices, caras, mat, suave=True, grosor=0., nivel=0):
    me = bpy.data.meshes.new('p'); me.from_pydata([tuple(v) for v in vertices], [], caras); me.update()
    o = bpy.data.objects.new('p', me); bpy.context.collection.objects.link(o); me.materials.append(mat)
    b = bmesh.new(); b.from_mesh(me); bmesh.ops.remove_doubles(b, verts=b.verts, dist=1e-5); bmesh.ops.recalc_face_normals(b, faces=b.faces); b.to_mesh(me); b.free()
    for f in me.polygons: f.use_smooth = suave
    if grosor: x = o.modifiers.new('g', 'SOLIDIFY'); x.thickness = grosor; x.offset = 0
    if nivel: x = o.modifiers.new('s', 'SUBSURF'); x.levels = x.render_levels = nivel
    return o

def superficie(f, nu, nv, mat, cerrada=True, **k):
    """f(u, v) → punto, con u alrededor y v a lo largo, los dos de 0 a 1."""
    mu = nu if cerrada else nu + 1
    v = [f(i / nu, j / nv) for j in range(nv + 1) for i in range(mu)]
    c = [(j * mu + i, j * mu + (i + 1) % mu, (j + 1) * mu + (i + 1) % mu, (j + 1) * mu + i) for j in range(nv) for i in range(nu if cerrada else nu)]
    return malla(v, c, mat, **k)

def torno(perfil, mat, n=72, deforma=None, **k):
    """Pieza torneada: `perfil` es una lista de (radio, altura)."""
    p = np.array(perfil, float); t = np.linspace(0, 1, len(p)); m = max(len(p) * 6, 40)
    tt = np.linspace(0, 1, m + 1); r, z = np.interp(tt, t, p[:, 0]), np.interp(tt, t, p[:, 1])
    def f(u, v):
        i = round(v * m); a = u * 2 * PI; q = Vector((r[i] * C(a), r[i] * S(a), z[i])); return deforma(q, a, v) if deforma else q
    return superficie(f, n, m, mat, **k)

def tubo(puntos, radio, mat, n=14, cerrado=False):
    c = bpy.data.curves.new('t', 'CURVE'); c.dimensions = '3D'; c.bevel_depth = 1; c.bevel_resolution = 5; c.use_fill_caps = True; c.resolution_u = 14
    s = c.splines.new('NURBS'); s.points.add(len(puntos) - 1); s.use_endpoint_u = not cerrado; s.use_cyclic_u = cerrado; s.order_u = min(4, len(puntos))
    for i, q in enumerate(puntos): s.points[i].co = (*q, 1); s.points[i].radius = radio(i / (len(puntos) - 1)) if callable(radio) else radio
    o = bpy.data.objects.new('t', c); bpy.context.collection.objects.link(o); c.materials.append(mat); return o

def esfera(r, en, mat, escala=(1, 1, 1)):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=r, location=en, segments=40, ring_count=24); o = bpy.context.object; o.scale = escala
    o.data.materials.append(mat); bpy.ops.object.shade_smooth(); return o

def grupo(objetos, en=(0, 0, 0), giro=(0, 0, 0)):
    p = bpy.data.objects.new('g', None); bpy.context.collection.objects.link(p)
    for o in objetos: o.parent = o.parent or p
    p.location = en; p.rotation_euler = Euler([math.radians(a) for a in giro]); return p


# ---- Objetos. Cada uno devuelve de dónde viene su luz, de qué color y con qué fuerza, y la luz de alrededor.

def cuna():
    mimbre = material('#c79a62', .7, relieve=('mimbre', 34, 1., False)); blanco = material('#fbf7f2', .85, relieve=('ruido', 9, .25, 0)); laton = material('#d8b063', .25, 1)
    tul = material('#ffffff', .9, alfa=.42)
    cesta = lambda u, v: Vector(((.30 + .11 * v ** .7) * C(u * 2 * PI), (.20 + .075 * v ** .7) * S(u * 2 * PI), .20 + .24 * v + .06 * v * max(0, -C(u * 2 * PI)) ** 2))
    superficie(cesta, 96, 24, mimbre, grosor=.012); superficie(lambda u, v: Vector((.31 * v * C(u * 2 * PI), .21 * v * S(u * 2 * PI), .2)), 60, 4, mimbre)
    tubo([cesta(i / 40, 1) for i in range(40)], .013, mimbre, cerrado=True)
    superficie(lambda u, v: Vector((.385 * v * C(u * 2 * PI), .255 * v * S(u * 2 * PI), .425 + .055 * (1 - v ** 3) + .008 * S(u * 2 * PI * 5 + v * 9) + .05 * v * max(0, -C(u * 2 * PI)) ** 2)), 90, 20, blanco)
    esfera(.1, (-.23, 0, .50), blanco, (.8, 1.25, .45))
    for y in (-1, 1):
        for x in (-.22, .22): tubo([(x, y * .10, .22), (x * 1.05, y * .19, .12), (x * 1.1, y * .27, .015)], .013, mimbre)
    for x in (-.24, .24): tubo([(x, .30 * t, .012 + .055 * t * t) for t in np.linspace(-1, 1, 9)], .014, mimbre)
    tubo([(-.40, .16, .2), (-.42, .16, .6), (-.40, .13, .95), (-.28, .05, 1.10), (-.18, 0, 1.06)], .009, laton)
    def velo(u, v):
        a = u * 2 * PI; w = v ** 1.5; pliegue = 1 + .10 * S(a * 11) * v + .05 * S(a * 23 + 1) * v
        x, y = -.18 + (.02 + .29 * C(a) * pliegue) * w + .01 * C(a), (.315 * S(a) * pliegue) * w + .01 * S(a)
        return Vector((x, y, 1.06 - .74 * v ** .9 - .16 * v * max(0, -C(a)) - .02 * S(a * 11) * v))
    v = superficie(velo, 220, 40, tul); return dict(luz=(-1, -.6, .9), color='#eef4ff', fuerza=1.1, ambiente=.55, alto=1.12)

def barca():
    casco = material('#4a6478', .42, capa=.3); madera = material('#9a6a3d', .55); borde = material('#d3a15f', .45)
    def f(u, v):
        x = 1.05 * (2 * u - 1); q = abs(2 * u - 1); popa = u < .5
        man = .34 * (1 - q ** (2.6 if popa else 2.0)) ** .75 + (.10 * q ** 3 if popa else .004 * q); sube = .10 * q ** 2.6 * (1.0 if popa else 2.0); a = (v - .5) * PI
        return Vector((x, man * np.sign(S(a)) * abs(S(a)) ** .75, sube * .7 + .34 * (1 - C(a) ** .75) * 1.0 + sube * .6 * (1 - C(a))))
    superficie(f, 70, 30, casco, cerrada=False, grosor=.022)
    for v in (0, 1): tubo([f(i / 26, v) + Vector((0, 0, .004)) for i in range(27)], .02, borde)
    for x, a in ((-.42, .28), (.02, .33), (.48, .25)): malla([(x + dx, y * a, .27 + dz) for dx in (-.055, .055) for y in (-1, 1) for dz in (0, .022)], [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (1, 5, 7, 3), (0, 2, 6, 4)], madera, False)
    for y in (-1, 1): tubo([(-.62, y * .10, .34), (.0, y * .22, .355), (.60, y * .20, .40)], .013, borde); esfera(.05, (.70, y * .195, .415), borde, (2.0, .9, .18))
    return dict(luz=(1.2, -.25, .30), color='#ff8b3d', fuerza=2.6, ambiente=.42, azul='#8fb0d8', alto=.55, giro=-24)

def regadera():
    zinc = material('#5f8a6c', .38, .35, capa=.35, relieve=('ruido', 14, .12, 0)); oscuro = material('#41614c', .45, .4)
    torno([(0, .0), (.215, 0), (.225, .012), (.22, .03), (.205, .20), (.195, .37), (.20, .385), (.192, .40), (.185, .40)], zinc, grosor=.006)
    # Media tapa delantera
    superficie(lambda u, v: Vector((.192 * v * C((u - .5) * PI), .192 * v * S((u - .5) * PI), .40 + .065 * (1 - v ** 2))), 40, 16, zinc, cerrada=False, grosor=.006)
    torno([(.0, .05), (.18, .05), (.0, .051)], oscuro)
    for z in (.03, .37): tubo([(.212 * C(a) * (1.02 if z < .1 else .945), .212 * S(a) * (1.02 if z < .1 else .945), z) for a in np.linspace(0, 2 * PI, 40)[:-1]], .008, oscuro, cerrado=True)
    tubo([(.19, 0, .10), (.30, 0, .15), (.42, 0, .33), (.50, 0, .47)], lambda t: .036 - .014 * t, zinc)
    rosa = torno([(.0, .075), (.062, .068), (.068, .06), (.022, 0)], zinc); rosa.location = (.495, 0, .455); rosa.rotation_euler = (0, .62, 0)
    tubo([(.10, 0, .455), (.02, 0, .60), (-.16, 0, .60), (-.235, 0, .42), (-.205, 0, .18)], .015, zinc); tubo([(.30, 0, .17), (.20, 0, .40)], .007, oscuro)
    return dict(luz=(1, -.7, 1.0), color='#fff3dc', fuerza=1.25, ambiente=.55, alto=.64, giro=-18)

def sombrilla():
    tela = material('#54805a', .85); forro = material('#8fb083', .85); madera = material('#8a5a30', .4, capa=.3); marfil = material('#efe3c8', .35, capa=.3)
    R, d, L, n = .50, .235, .98, 8
    def f(u, v):
        a = u * 2 * PI; k = abs(((u * n) % 1) - .5) * 2; r = R * v * (1 - .085 * (1 - k ** 2) * v ** 2); return Vector((r * C(a), r * S(a), -d * v ** 1.9 - .02 * (1 - k ** 2) * v ** 2))
    b = superficie(f, n * 14, 22, tela, grosor=.0035); b.data.materials.append(forro); b.modifiers['g'].material_offset = 0
    piezas = [b]
    for i in range(n):
        a = i / n * 2 * PI; piezas += [tubo([f(i / n, v) - Vector((0, 0, .006)) for v in np.linspace(.03, 1, 9)], .0035, marfil), tubo([(0, 0, -.30), (R * .46 * C(a), R * .46 * S(a), -d * .46 ** 1.9 - .012)], .003, marfil), esfera(.008, f(i / n, 1.01), marfil)]
    piezas += [tubo([f(i / (n * 6), 1) for i in range(n * 6)], .0045, forro, cerrado=True), tubo([(0, 0, .07), (0, 0, -L + .1)], .011, madera), tubo([(0, 0, -L + .12), (0, 0, -L + .02), (.035, 0, -L - .03), (.085, 0, -L - .01), (.09, 0, -L + .05)], .014, marfil), esfera(.016, (0, 0, .07), marfil, (1, 1, 1.6))]
    g = math.degrees(math.atan2(L - d, R)); grupo(piezas, (0, 0, 0), (0, g + 180 - 180, 0))
    return dict(luz=(1, -.5, 1.5), color='#fff6df', fuerza=1.7, ambiente=.95, azul='#bcd7ff', alto=.86, giro=22, suelo='auto')

def sombrero():
    paja = material('#e3c27c', .65, relieve=('anillos', 26, .7, .6)); cinta = material('#1d2433', .55); forro = material('#cfae6b', .7)
    torno([(.0, .118), (.105, .118), (.116, .113), (.12, .102), (.124, .012), (.13, .004), (.21, .0), (.215, .004), (.21, .009), (.13, .012)], paja, n=120)
    torno([(.1225, .014), (.1255, .016), (.1235, .056), (.1205, .058)], cinta, n=90)
    superficie(lambda u, v: Vector((.126 * C(-1.15 + (u - .5) * .55), .126 * S(-1.15 + (u - .5) * .55), .036 + (v - .5) * .034 * (.35 + 1.3 * abs(u - .5)))) * 1.0 + Vector((C(-1.15), S(-1.15), 0)) * .006, 20, 4, cinta, cerrada=False, grosor=.004)
    return dict(luz=(-.5, -.7, 1.3), color='#fff0c8', fuerza=1.7, ambiente=.7, alto=.16, giro=8)

def compotera():
    marmol = material('#ece8e2', .22, capa=.5, relieve=('ruido', 5, .02, 0)); hierro = material('#171a20', .4, .6); laton = material('#caa052', .25, 1); cristal = material('#e8f6ff', .04, alfa=.30, capa=1.); piel = material('#f0851c', .38, relieve=('ruido', 90, .22, 0)); hoja = material('#3f6b34', .5)
    torno([(0, .50), (.215, .50), (.225, .493), (.225, .475), (.215, .468), (0, .468)], marmol, n=90); tubo([(.226 * C(a), .226 * S(a), .484) for a in np.linspace(0, 2 * PI, 48)[:-1]], .008, laton, cerrado=True)
    torno([(.02, .468), (.05, .46), (.028, .44), (.022, .33), (.045, .29), (.022, .25), (.022, .12), (.05, .09), (.03, .07)], hierro)
    for i in range(3):
        a = i * 2 * PI / 3 + .5; tubo([(.02 * C(a), .02 * S(a), .10), (.10 * C(a), .10 * S(a), .095), (.17 * C(a), .17 * S(a), .03), (.215 * C(a), .215 * S(a), .012)], .014, hierro)
    torno([(.075, .502), (.078, .508), (.03, .522), (.014, .55), (.02, .585), (.05, .60), (.125, .635), (.158, .69), (.166, .73)], cristal, n=90, grosor=.004)
    tubo([(.166 * C(a), .166 * S(a), .73) for a in np.linspace(0, 2 * PI, 48)[:-1]], .004, material('#ffffff', .05, alfa=.75, capa=1), cerrado=True)
    r = .052; capas = [[(.082 * C(a), .082 * S(a), .672) for a in np.linspace(0, 2 * PI, 7)[:-1]] + [(0, 0, .655)], [(.056 * C(a + .5), .056 * S(a + .5), .745) for a in np.linspace(0, 2 * PI, 5)[:-1]], [(.0, .0, .812)]]
    for k, q in enumerate(sum(capas, [])): esfera(r * (.96 + .05 * S(k * 7)), q, piel, (1, 1, .9))
    for a in (.4, 2.3): superficie(lambda u, v: Vector((C(a) * (.02 + .09 * v), S(a) * (.02 + .09 * v), .862 - .05 * v * v)) + Vector((-S(a), C(a), .2 * abs(u - .5))) * ((u - .5) * .055 * S(PI * min(.98, v + .02))), 8, 14, hoja, cerrada=False)
    return dict(luz=(-.5, -1, .25), color='#ffe2a8', fuerza=1.7, ambiente=.35, alto=.88)

def farolillos():
    tapa = material('#2b1c16', .5); aro = material('#c98a4a', .6)
    def farol(R, H, color, en, giro, fuerza):
        papel = material(color, .9, emite=fuerza, relieve=None); nerv = 15
        z = lambda v: H * (v - .5); r = lambda v: .34 * R + .66 * R * max(0, 1 - abs(2 * v - 1) ** 2.4) ** .55
        c = superficie(lambda u, v: Vector((r(v) * (.95 + .075 * abs(S(v * nerv * PI)) ** .7) * C(u * 2 * PI), r(v) * (.95 + .075 * abs(S(v * nerv * PI)) ** .7) * S(u * 2 * PI), z(v))), 72, nerv * 8, papel)
        o = [c] + [tubo([(r(k / nerv) * .955 * C(a), r(k / nerv) * .955 * S(a), z(k / nerv)) for a in np.linspace(0, 2 * PI, 40)[:-1]], .003, aro, cerrado=True) for k in range(1, nerv)]
        for s in (-1, 1): o.append(torno([(0, s * H * .5), (.36 * R, s * H * .5), (.37 * R, s * (H * .5 + .012)), (.36 * R, s * (H * .5 + .026)), (0, s * (H * .5 + .026))], tapa))
        o.append(tubo([(.3 * R * C(a), 0, H * .5 + .02 + .11 * S(a)) for a in np.linspace(0, PI, 9)], .004, tapa)); grupo(o, en, giro)
    farol(.19, .33, '#f6b670', (-.13, .05, .19), (0, 0, 0), .62); farol(.145, .27, '#ee7f45', (.225, -.10, .143), (0, 0, 30), .60)
    return dict(luz=(-.3, -1, .8), color='#ffb070', fuerza=.5, ambiente=.30, azul='#6d6fb8', alto=.50)

def jarra():
    loza = material('#f6f1ea', .2, capa=.7); azul = material('#7f9fc4', .25, capa=.7); rosa = material('#d58d84', .25, capa=.7); verde = material('#8fa77a', .25, capa=.7); agua = material('#b9d3df', .05, capa=1)
    pico = lambda q, a, v: q + Vector((C(a) * .055, 0, .035)) * (max(0, C(a)) ** 6) * max(0, (v - .74) / .26) ** 1.6
    J = [(0, 0), (.085, 0), (.092, .01), (.082, .022), (.10, .05), (.142, .12), (.152, .19), (.135, .27), (.095, .345), (.078, .39), (.082, .435), (.105, .475), (.108, .48)]
    j = torno(J, loza, deforma=pico, grosor=.006); R = lambda z: float(np.interp(z, [p[1] for p in J], [p[0] for p in J]))
    asa = tubo([(-.088, 0, .43), (-.17, 0, .47), (-.235, 0, .38), (-.215, 0, .24), (-.140, 0, .17)], .0135, loza); o = [j, asa]
    for z, m, g in ((.085, azul, .006), (.27, azul, .005), (.385, rosa, .006)): o.append(tubo([((R(z) + .002) * C(a), (R(z) + .002) * S(a), z) for a in np.linspace(0, 2 * PI, 40)[:-1]], g, m, cerrado=True))
    for i in range(11):
        a = -PI / 2 + (i - 5) * .42; z = .19 + .022 * S(i * 2.1); q = R(z) - .008; o.append(esfera(.0165, (q * C(a), q * S(a), z), rosa if i % 2 else verde, (1, 1, 1) if i % 2 else (.8, .8, 1.3)))
    for x in o[5:]: x.scale = (x.scale[0], x.scale[1], x.scale[2])
    grupo(o, (-.17, .09, 0), (0, 0, -28))
    B = [(0, .02), (.10, .02), (.10, 0), (.115, 0), (.115, .018), (.17, .045), (.225, .10), (.245, .128), (.262, .134), (.258, .141), (.238, .134), (.215, .105), (.16, .055), (0, .035)]
    b = torno(B, loza, n=100); r = tubo([(.262 * C(a), .262 * S(a), .138) for a in np.linspace(0, 2 * PI, 48)[:-1]], .006, azul, cerrado=True); w = torno([(0, .10), (.208, .10), (.0, .1001)], agua)
    f = [tubo([(q * C(a), q * S(a), z) for a in np.linspace(0, 2 * PI, 48)[:-1]], .004, rosa, cerrado=True) for q, z in ((.200, .073),)]
    grupo([b, r, w] + f, (.17, -.12, 0)); return dict(luz=(-.8, -.6, 1.4), color='#fffaf0', fuerza=1.2, ambiente=.8, alto=.52)

def farola():
    hierro = material('#23302b', .38, .55, capa=.25); oro = material('#b98f45', .3, 1); vidrio = material('#ffe2a0', .5, emite=1.15)
    torno([(0, 0), (.17, 0), (.175, .03), (.15, .05), (.145, .11), (.12, .13), (.115, .25), (.09, .29), (.10, .32), (.062, .36), (.058, .46), (.075, .48), (.045, .51)], hierro, n=8, suave=False)
    torno([(.045, .50), (.036, 1.30), (.055, 1.32), (.036, 1.35), (.03, 1.50), (.058, 1.53), (.03, 1.56), (.05, 1.60), (.075, 1.63)], hierro, n=40, deforma=lambda q, a, v: q * 1.0 if v > .3 else Vector((q.x * (1 - .10 * abs(S(a * 6))), q.y * (1 - .10 * abs(S(a * 6))), q.z)))
    tubo([(-.17, 0, 1.44), (.17, 0, 1.44)], .011, hierro); [esfera(.02, (s * .175, 0, 1.44), oro) for s in (-1, 1)]
    torno([(.0, 1.645), (.078, 1.645), (.128, 1.86), (0, 1.86)], vidrio, n=6, suave=False)
    for i in range(6):
        a = i * PI / 3; tubo([(.080 * C(a), .080 * S(a), 1.635), (.105 * C(a), .105 * S(a), 1.75), (.132 * C(a), .132 * S(a), 1.865)], .0075, hierro)
    torno([(.0, 1.63), (.09, 1.63), (.09, 1.645), (0, 1.645)], hierro, n=6, suave=False); torno([(.15, 1.86), (.155, 1.875), (.10, 1.94), (.05, 1.97), (.055, 1.99), (.03, 2.02), (.012, 2.05), (.018, 2.07), (0, 2.09)], hierro, n=6, suave=False)
    return dict(luz=(-.6, -1, .9), color='#9db6e8', fuerza=.55, ambiente=.38, azul='#7f98c8', alto=2.12)

def caracola():
    arena = material('#dcbf8c', .95, relieve=('ruido', 60, .5, 0)); nacar = material('#f3d9c4', .32, capa=.5, relieve=('ruido', 7, .15, 0)); boca = material('#e59a86', .25, capa=.8); estrella = material('#d9743f', .8, relieve=('ruido', 55, .8, 0)); vieira = material('#f0c9b4', .45, capa=.3)
    superficie(lambda u, v: Vector(((.52 + .07 * S(u * 12.6 + 1) + .035 * S(u * 31.4)) * v * C(u * 2 * PI), (.30 + .05 * S(u * 18.8)) * v * S(u * 2 * PI), .035 * (1 - v ** 2) ** 1.0 + .010 * noise.noise(Vector((v * C(u * 2 * PI) * 5, v * S(u * 2 * PI) * 5, 2))) * (1 - v))), 120, 30, arena)
    vueltas = 5.2
    def f(u, v):
        t = v * vueltas * 2 * PI; k = math.exp(-.135 * (vueltas * 2 * PI - t)); r = .105 * k; a = u * 2 * PI; pico = 1 + .16 * k * max(0, S(a)) ** 5 * abs(S(t * 3.5)) ** 3
        eje = .085 * k; return Vector(((eje + r * C(a) * pico * 1.05) * C(t), (eje + r * C(a) * pico * 1.05) * S(t), -.36 * k + r * 1.35 * S(a) * pico))
    fin = vueltas * 2 * PI; fondo = Vector((.085 * C(fin - .5), .085 * S(fin - .5), -.335))
    concha = [superficie(f, 40, 420, nacar), superficie(lambda u, v: f(u, 1).lerp(fondo, v ** .8), 40, 8, boca)]
    g = grupo(concha); g.rotation_euler = (Matrix.Rotation(math.radians(-22), 3, 'Z') @ Matrix.Rotation(PI / 2, 3, 'Y') @ Matrix.Rotation(math.radians(190 - 72), 3, 'Z')).to_euler(); g.location = (-.04, .05, .062); g.scale = (.82,) * 3
    def e(u, v):
        a = u * 2 * PI; p = abs(((u * 5) % 1) - .5) * 2; r = (.055 + .115 * p ** 2.4) * v; return Vector((r * C(a), r * S(a), .036 * (1 - v ** 2.2) ** .6 * (.45 + .55 * (1 - v * .5))))
    grupo([superficie(e, 150, 18, estrella)], (.24, -.13, .022), (6, -4, 20))
    grupo([superficie(lambda u, v: Vector((v * .10 * S((u - .5) * 2.5), v * .10 * C((u - .5) * 2.5) - .05, .034 * S(PI * min(1, v * .93 + .07)) * C((u - .5) * 2.2) + .0035 * C(u * 2 * PI * 11) * v)), 132, 20, vieira, cerrada=False, grosor=.003)], (-.02, -.20, .025), (14, 4, -25))
    return dict(luz=(-1, -.55, 1.1), color='#fff2d2', fuerza=2.1, ambiente=.95, azul='#cfe4ff', alto=.40)

OBJETOS = {f.__name__: f for f in (cuna, barca, regadera, sombrilla, sombrero, compotera, farolillos, jarra, farola, caracola)}


# ---- Foto

def retratar(nombre, muestras=160):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    e = bpy.context.scene; d = OBJETOS[nombre]()
    bpy.context.view_layer.update()
    raiz = bpy.data.objects.new('raiz', None); bpy.context.collection.objects.link(raiz)
    for o in list(e.objects):
        if o is not raiz and not o.parent: o.parent = raiz
    ix, iy = d.get('inclina', (0, 0)); raiz.rotation_euler = Euler((math.radians(ix), math.radians(iy), math.radians(d.get('giro', 0)))); bpy.context.view_layer.update()
    dep = bpy.context.evaluated_depsgraph_get(); pts = []
    for o in e.objects:
        if o.type in ('MESH', 'CURVE'):
            x = o.evaluated_get(dep); m = x.to_mesh(); pts += [x.matrix_world @ v.co for v in m.vertices][::3]; x.to_mesh_clear()
    P = np.array(pts); piso = P[:, 2].min(); raiz.location.z -= piso; P[:, 2] -= piso
    # Suelo que solo recoge la sombra
    bpy.ops.mesh.primitive_plane_add(size=30); bpy.context.object.is_shadow_catcher = True
    # Se mira un poco desde arriba, como el parqué de la sala
    elev = math.radians(13); cx, cy = (P[:, 0].min() + P[:, 0].max()) / 2, (P[:, 1].min() + P[:, 1].max()) / 2
    adelante = Vector((0, C(elev), -S(elev))); arriba = Vector((0, S(elev), C(elev))); h = P[:, 1] * arriba.y + P[:, 2] * arriba.z
    alto, ancho = h.max() - h.min(), P[:, 0].max() - P[:, 0].min(); margen = .16 * max(alto, ancho * .6)
    W, H = ancho + margen * 2.6, alto + margen * 1.5; centro = Vector((cx, 0, 0)) + arriba * ((h.max() + h.min()) / 2 - margen * .1)
    cam = bpy.data.cameras.new('c'); cam.type = 'ORTHO'; cam.ortho_scale = max(W, H); co = bpy.data.objects.new('c', cam); bpy.context.collection.objects.link(co); co.location = centro - adelante * 8; co.rotation_euler = (PI / 2 - elev, 0, 0); e.camera = co
    T = max(alto, ancho)
    def lampara(direccion, color, w, tam):
        l = bpy.data.lights.new('l', 'AREA'); l.energy = w * T * T * 34; l.color = rgb(color)[:3]; l.size = tam * T; o = bpy.data.objects.new('l', l); bpy.context.collection.objects.link(o)
        o.location = Vector((cx, cy, alto * .4)) + Vector(direccion).normalized() * T * 2.2; o.rotation_euler = (Vector((cx, cy, alto * .4)) - o.location).to_track_quat('-Z', 'Y').to_euler()
    lampara(d['luz'], d['color'], d['fuerza'], .9); lampara((-d['luz'][0] * .8, -1, .8), d.get('azul', '#a9c2ea'), d['ambiente'] * .35, 2.2)
    w = bpy.data.worlds.new('w'); e.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = rgb(d.get('azul', '#a9c2ea')); w.node_tree.nodes['Background'].inputs[1].default_value = d['ambiente'] * .55
    lado = 400 / H; r = e.render; r.engine = 'CYCLES'; e.cycles.samples = muestras; e.cycles.use_denoising = True; e.cycles.transparent_max_bounces = 24; r.film_transparent = True
    r.resolution_x, r.resolution_y = round(W * lado), round(H * lado); e.view_settings.view_transform = 'Standard'; r.image_settings.color_mode = 'RGBA'; r.filepath = f'/tmp/objeto-{nombre}.png'
    bpy.ops.render.render(write_still=True)
    from PIL import Image
    im = Image.open(r.filepath); a = np.asarray(im).astype(float)
    # Los bordes de la sombra se deshacen antes de llegar al borde del dibujo.
    y, x = np.mgrid[0:a.shape[0], 0:a.shape[1]]; q = np.minimum.reduce([x, a.shape[1] - 1 - x, y, a.shape[0] - 1 - y]) / 26
    a[..., 3] *= np.clip(q, 0, 1); im = Image.fromarray(a.round().astype('uint8'), 'RGBA')
    caja = Image.fromarray(np.where(a[..., 3] > 5, 255, 0).astype('uint8')).getbbox(); im = im.crop(caja); im.save(f'{SALIDA}{nombre}.webp', quality=88, alpha_quality=90, method=6)
    pie = (H / 2 + (h.max() + h.min()) / 2 - margen * .1) * lado  # altura del punto del suelo (0, 0) en el dibujo
    print(nombre, im.size, 'pie', round((pie - caja[1]) / im.height, 3), flush=True)


if __name__ == '__main__':
    import os
    os.makedirs(SALIDA, exist_ok=True)
    pide = [x for x in sys.argv[1:] if not x.isdigit()]; n = [int(x) for x in sys.argv[1:] if x.isdigit()]
    for k in pide or OBJETOS: retratar(k, *n)
