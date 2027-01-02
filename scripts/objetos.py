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


def nodos(m): return m.node_tree.nodes, m.node_tree.links, m.node_tree.nodes['Principled BSDF']

def rampa(n, *pasos):
    r = n.new('ShaderNodeValToRGB'); e = r.color_ramp.elements
    while len(e) < len(pasos): e.new(.5)
    for x, (t, h) in zip(e, pasos): x.position = t; x.color = rgb(h)
    return r

def madera(clara, oscura, eje='Z', escala=7., rugoso=.42, barniz=.35):
    """Vetas estiradas a lo largo de la pieza."""
    m = material(clara, rugoso, capa=barniz); n, l, p = nodos(m); co = n.new('ShaderNodeTexCoord'); mp = n.new('ShaderNodeMapping'); q = [escala] * 3; q['XYZ'.index(eje)] = escala * .09; mp.inputs['Scale'].default_value = q
    r1 = n.new('ShaderNodeTexNoise'); r1.inputs['Scale'].default_value = 3; r1.inputs['Detail'].default_value = 9; r1.inputs['Distortion'].default_value = 1.6
    r = rampa(n, (.30, oscura), (.50, clara), (.72, oscura)); l.new(co.outputs['Object'], mp.inputs['Vector']); l.new(mp.outputs['Vector'], r1.inputs['Vector']); l.new(r1.outputs['Fac'], r.inputs['Fac']); l.new(r.outputs['Color'], p.inputs['Base Color'])
    b = n.new('ShaderNodeBump'); b.inputs['Strength'].default_value = .12; b.inputs['Distance'].default_value = .004; l.new(r1.outputs['Fac'], b.inputs['Height']); l.new(b.outputs['Normal'], p.inputs['Normal']); return m

def pintado(color, debajo, gasto=.42, rugoso=.4, escala=5.):
    """Metal o madera con la pintura gastada: por los cantos y a manchas asoma lo de debajo."""
    m = material(color, rugoso, capa=.15); n, l, p = nodos(m); co = n.new('ShaderNodeTexCoord'); r1 = n.new('ShaderNodeTexNoise'); r1.inputs['Scale'].default_value = escala; r1.inputs['Detail'].default_value = 12; r1.inputs['Roughness'].default_value = .68; l.new(co.outputs['Object'], r1.inputs['Vector'])
    g = n.new('ShaderNodeNewGeometry'); s = n.new('ShaderNodeMath'); s.operation = 'MULTIPLY_ADD'; l.new(g.outputs['Pointiness'], s.inputs[0]); s.inputs[1].default_value = 1.5; s.inputs[2].default_value = -.75; t = n.new('ShaderNodeMath'); t.operation = 'ADD'; l.new(s.outputs[0], t.inputs[0]); l.new(r1.outputs['Fac'], t.inputs[1])
    f = rampa(n, (1 - gasto, '#000000'), (1 - gasto + .035, '#ffffff')); l.new(t.outputs[0], f.inputs['Fac'])
    v = rampa(n, (.25, '#%02x%02x%02x' % tuple(int(int(color[i:i + 2], 16) * .72) for i in (1, 3, 5))), (.65, color)); r2 = n.new('ShaderNodeTexNoise'); r2.inputs['Scale'].default_value = escala * .45; r2.inputs['Detail'].default_value = 5; l.new(co.outputs['Object'], r2.inputs['Vector']); l.new(r2.outputs['Fac'], v.inputs['Fac'])
    z = n.new('ShaderNodeMix'); z.data_type = 'RGBA'; l.new(f.outputs['Color'], z.inputs[0]); l.new(v.outputs['Color'], z.inputs[6]); z.inputs[7].default_value = rgb(debajo); l.new(z.outputs[2], p.inputs['Base Color'])
    u = n.new('ShaderNodeMapRange'); u.inputs['To Min'].default_value = rugoso; u.inputs['To Max'].default_value = min(1, rugoso + .3); l.new(r2.outputs['Fac'], u.inputs['Value']); l.new(u.outputs[0], p.inputs['Roughness'])
    b = n.new('ShaderNodeBump'); b.invert = True; b.inputs['Strength'].default_value = .35; b.inputs['Distance'].default_value = .003; l.new(f.outputs['Color'], b.inputs['Height']); l.new(b.outputs['Normal'], p.inputs['Normal']); return m

def tela(color, cubre=1., transluz=.35, trama=260.):
    """Tela que deja pasar la luz. `cubre`: 1 es un lienzo; .4, un tul."""
    m = bpy.data.materials.new('t'); m.use_nodes = True; n, l = m.node_tree.nodes, m.node_tree.links; n.remove(n['Principled BSDF']); sal = n['Material Output']
    d, t, v, a, x = (n.new('ShaderNode' + k) for k in ('BsdfDiffuse', 'BsdfTranslucent', 'BsdfTransparent', 'MixShader', 'MixShader')); d.inputs[0].default_value = t.inputs[0].default_value = rgb(color); a.inputs[0].default_value = transluz
    co = n.new('ShaderNodeTexCoord'); r = n.new('ShaderNodeTexNoise'); r.inputs['Scale'].default_value = trama; b = n.new('ShaderNodeBump'); b.inputs['Strength'].default_value = .12; b.inputs['Distance'].default_value = .002; l.new(co.outputs['Object'], r.inputs['Vector']); l.new(r.outputs['Fac'], b.inputs['Height']); l.new(b.outputs['Normal'], d.inputs['Normal'])
    l.new(d.outputs[0], a.inputs[1]); l.new(t.outputs[0], a.inputs[2]); l.new(v.outputs[0], x.inputs[1]); l.new(a.outputs[0], x.inputs[2])
    if cubre < 1:  # de canto, un tul tapa mucho más que de frente
        w = n.new('ShaderNodeLayerWeight'); w.inputs[0].default_value = .5; k = n.new('ShaderNodeMapRange'); k.inputs['To Min'].default_value = cubre; k.inputs['To Max'].default_value = min(1, cubre + .5); l.new(w.outputs['Facing'], k.inputs['Value']); l.new(k.outputs[0], x.inputs[0])
    else: x.inputs[0].default_value = 1
    l.new(x.outputs[0], sal.inputs[0]); return m

def vidrio(color='#f4fbff', rugoso=.0):
    m = material(color, rugoso, transmite=1.); m.node_tree.nodes['Principled BSDF'].inputs['IOR'].default_value = 1.45; return m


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


def caja(a, en, mat, canto=.004, giro=(0, 0, 0)):
    """Listón o tabla de medidas `a`, con los cantos matados."""
    bpy.ops.mesh.primitive_cube_add(size=1, location=en, rotation=giro); o = bpy.context.object; o.scale = a; bpy.ops.object.transform_apply(location=False, rotation=False)
    x = o.modifiers.new('b', 'BEVEL'); x.width = canto; x.segments = 3; o.data.materials.append(mat); return o

def cae(o, choca, fijos, cuadros=70, rigidez=8., dobla=.05, peso=.12, aire=1.):
    """Deja caer una tela con su peso sobre las piezas de `choca`, sujeta por los vértices `fijos`."""
    e = bpy.context.scene; g = o.vertex_groups.new(name='f'); g.add([int(i) for i in fijos], 1, 'REPLACE'); m = o.modifiers.new('c', 'CLOTH'); q = m.settings
    q.quality = 10; q.mass = peso; q.air_damping = aire; q.vertex_group_mass = 'f'; q.tension_stiffness = q.compression_stiffness = rigidez; q.shear_stiffness = rigidez * .4; q.bending_stiffness = dobla; m.collision_settings.distance_min = .004; m.collision_settings.collision_quality = 4
    for x in choca: x.modifiers.new('k', 'COLLISION'); x.collision.thickness_outer = .006; x.collision.cloth_friction = 12
    m.point_cache.frame_end = cuadros
    for i in range(1, cuadros + 1): e.frame_set(i)
    me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); o.modifiers.clear(); o.data = me
    for f in me.polygons: f.use_smooth = True
    x = o.modifiers.new('s', 'SUBSURF'); x.levels = x.render_levels = 1; return o


# ---- Objetos. Cada uno devuelve de dónde viene su luz, de qué color y con qué fuerza, y la luz de alrededor.

def cuna():
    """Moisés de mimbre con el velo colgado de un brazo de latón. El velo se deja caer de verdad sobre la cesta y acaba a media altura."""
    mimbre = material('#b98a54', .62, relieve=('mimbre', 30, 1., False)); lino = tela('#fffaf2', 1, .25); laton = material('#c99b4e', .28, 1); pata = madera('#a8753f', '#7c5128'); tul = tela('#ffffff', .30, .5); orla = tela('#ffffff', .82, .4)
    B = lambda u, v, k=0: Vector(((.31 + .10 * v ** .7 + k) * C(u * 2 * PI), (.20 + .07 * v ** .7 + k) * S(u * 2 * PI), .24 + .24 * v + .10 * v * max(0, -C(u * 2 * PI)) ** 2))
    N = 104  # varas de la trama, trenzadas por encima y por debajo
    def trama(u, v): return B(u, v, .0075 * S(u * N * PI) * (1 if int(v * 27) % 2 else -1) * abs(S(v * 27 * PI)) ** .5)
    cesto = superficie(trama, N * 5, 162, mimbre, grosor=.007); tope = superficie(lambda u, v: B(u, v, .004), 72, 12, mimbre); tope.hide_render = True
    superficie(lambda u, v: Vector((.31 * v * C(u * 2 * PI), .20 * v * S(u * 2 * PI), .24)), 60, 4, mimbre)
    for k, h in ((0, 0), (PI, .0)): tubo([B(i / 90, 1) + Vector((0, 0, .008 * S(i / 90 * 2 * PI * 30 + k))) + Vector((C(i / 90 * 2 * PI), S(i / 90 * 2 * PI), 0)) * (.008 * C(i / 90 * 2 * PI * 30 + k)) for i in range(90)], .0095, mimbre, cerrado=True)
    colcha = superficie(lambda u, v: Vector((.392 * v * C(u * 2 * PI), .258 * v * S(u * 2 * PI), .455 + .065 * (1 - v ** 3) + .10 * v * max(0, -C(u * 2 * PI)) ** 2 + .012 * noise.noise(Vector((v * C(u * 2 * PI) * 5, v * S(u * 2 * PI) * 5, 1))) - .010 * abs(S(v * C(u * 2 * PI) * 16)) ** 6)), 110, 40, lino)
    almohada = superficie(lambda u, v: Vector((-.235 + .10 * np.sign(C(u * 2 * PI)) * abs(C(u * 2 * PI)) ** .6 * S(v * PI) ** .7, .155 * np.sign(S(u * 2 * PI)) * abs(S(u * 2 * PI)) ** .6 * S(v * PI) ** .7, .575 - .045 * C(v * PI) + .008 * noise.noise(Vector((u * 9, v * 5, 0))))), 60, 24, lino)
    for x in (-.21, .21):
        for y in (-1, 1): tubo([(x, y * .15, .25), (x * 1.05, y * .03, .08), (x * 1.10, -y * .21, -.13)], .0135, pata)
        esfera(.018, (x * 1.05, 0, .065), laton)
    caja((.45, .017, .017), (0, 0, .065), pata)
    # Brazo del velo, sujeto a la cabecera
    tubo([(-.33, .02, .235), (-.40, .02, .27), (-.445, .02, .40), (-.45, .02, .65), (-.44, .02, .92), (-.37, .015, 1.10), (-.24, 0, 1.13), (-.17, 0, 1.09), (-.19, 0, 1.055)], .0085, laton); esfera(.016, (-.19, 0, 1.055), laton)
    nu, nv = 150, 56; pico = Vector((-.19, 0, 1.05))
    def velo(u, v):
        a = (u - .5) * 2 * PI * .93 + PI; w = v ** 1.15; pl = 1 + .10 * S(u * 2 * PI * 15) * min(1, v * 3) * (1 - .55 * v) + .03 * S(u * 2 * PI * 37 + 2) * v
        return pico + Vector((.10 * w, 0, 0)) + Vector(((.012 + .43 * w) * C(a) * pl, (.012 + .37 * w) * S(a) * pl, -.60 * v ** 1.05))
    t = superficie(velo, nu, nv, tul, cerrada=False); fijos = [i for i, q in enumerate(t.data.vertices) if q.co.z > pico.z - .022]
    t = cae(t, [tope, colcha, almohada], fijos, 90, rigidez=6, dobla=.012, peso=.08); t.data.materials.append(orla); bajo = len(t.data.polygons) - nu * 3
    for i, f in enumerate(t.data.polygons): f.material_index = int(i >= bajo)
    lazo = tela('#f3ece0', 1, .3); torno([(.020, -.052), (.023, -.046), (.023, -.034), (.020, -.028)], lazo, n=40).location = pico
    return dict(luz=(-1, -.7, .9), color='#f3f6ff', fuerza=1.0, ambiente=.5, giro=-10)

def barca():
    """Maqueta de una barca de remos, de tablas solapadas, sobre su peana con una chapa de latón."""
    casco = pintado('#3f6072', '#a77a4c', .30, .45, 4); dentro = madera('#b98350', '#8a5a30', 'X', 6); borde = madera('#c6935a', '#94622f', 'X', 8); peana = madera('#5a3520', '#321b0f', 'X', 5, .3, .6); laton = material('#d2a558', .22, 1)
    def f(u, v, k=0):
        x = 1.02 * (2 * u - 1); q = abs(2 * u - 1); popa = u < .5; m = .33 * (1 - q ** (3.2 if popa else 2.1)) ** .72 + (.13 * q ** 3 if popa else .004 * q)
        a = abs(v - .5) * 2; paso = a * 6; solapa = .013 * (1 - (paso % 1)); y = np.sign(v - .5) * m * S(a * PI / 2) ** .78; z = .09 * q ** 2.6 * (1.0 if popa else 2.2) + .33 * (1 - C(a * PI / 2) ** .8)
        n = Vector((0, np.sign(v - .5) * S(a * PI / 2), -C(a * PI / 2) * .8)); return Vector((x, y, z)) + n * (solapa * (1 - q ** 6) - k)
    sube = Vector((0, 0, .17)); o = [superficie(f, 90, 96, casco, cerrada=False), superficie(lambda u, v: f(u, v, .024), 90, 96, dentro, cerrada=False)]
    for v in (0, 1): o += [tubo([f(i / 30, v, .012) + Vector((0, 0, .006)) for i in range(31)], .017, borde), tubo([f(i / 30, v, -.004) + Vector((0, 0, -.045)) for i in range(31)], .008, borde)]
    for i in range(13):  # cuadernas
        u = .10 + i * .066; o.append(tubo([f(u, v, .032) for v in np.linspace(.03, .97, 17)], .0075, borde))
    for x, a in ((-.45, .285), (.03, .315), (.50, .23)): o.append(caja((.13, a * 2, .02), (x, 0, .285), dentro))
    o.append(tubo([(1.0, 0, .30), (1.03, 0, .20), (.93, 0, .02), (.6, 0, -.012), (-.6, 0, -.012), (-.97, 0, .02)], .014, borde))
    for y in (-1, 1):
        r = [Vector((-.55, y * .05, .325)), Vector((.72, y * .16, .345))]; o += [tubo([r[0], r[0].lerp(r[1], .5), r[1]], .0115, borde), superficie(lambda u, v: r[1].lerp(r[1] + (r[1] - r[0]) * .22, v) + Vector((0, (u - .5) * (.03 + .075 * v ** .6), .004)), 8, 12, borde, cerrada=False, grosor=.010), tubo([(.05, y * .325, .33), (.05, y * .325, .40)], .008, laton)]
    grupo(o, sube); caja((1.45, .36, .05), (0, 0, .03), peana, .012); caja((1.35, .28, .02), (0, 0, .062), peana, .006)
    for x in (-.45, .45): malla([(x + dx, y, z) for dx in (-.025, .025) for y, z in [(-.13, .065), (.13, .065), (.24, .30), (.17, .235), (0, .175), (-.17, .235), (-.24, .30)]], [(0, 1, 2, 3, 4, 5, 6), (13, 12, 11, 10, 9, 8, 7)] + [(i, (i + 1) % 7, (i + 1) % 7 + 7, i + 7) for i in range(7)], peana, False)
    caja((.30, .004, .034), (0, -.182, .032), laton, .002)
    return dict(luz=(1.2, -.6, .45), color='#ff9a55', fuerza=2.0, ambiente=.42, azul='#8fb0d8', giro=-24)

def regadera():
    """De zinc pintado de verde y ya gastada, con la roseta de latón y las costuras a la vista."""
    zinc = pintado('#3f6b4d', '#9aa09a', .40, .42, 6); laton = material('#b88a42', .34, 1, relieve=('ruido', 26, .15, 0)); oscuro = material('#1c241f', .8)
    torno([(.0, .012), (.20, .012), (.212, .002), (.222, .004), (.222, .026), (.212, .032), (.208, .10), (.2095, .104), (.2095, .112), (.206, .116), (.196, .30), (.1975, .304), (.1975, .312), (.194, .316), (.190, .39), (.198, .394), (.198, .406), (.186, .408), (.182, .39), (.20, .05), (0, .045)], zinc, n=110)
    torno([(.0, .15), (.196, .15)], material('#27404a', .03, capa=1)); caja((.012, .004, .36), (0, -.2045, .20), zinc, .001, (.055, 0, 0))
    superficie(lambda u, v: Vector((.190 * v * C((u - .5) * PI), .190 * v * S((u - .5) * PI), .402 + .055 * (1 - v ** 2.2))), 48, 16, zinc, cerrada=False, grosor=.005); tubo([(0, y, .402 + .055 * (1 - abs(y / .19) ** 2.2)) for y in np.linspace(-.19, .19, 15)], .006, zinc)
    tubo([(.19, 0, .085), (.27, 0, .115), (.38, 0, .265), (.475, 0, .455)], lambda t: .038 - .017 * t, zinc, 20); torno([(.052, -.004), (.056, 0), (.044, .02), (.038, .03)], zinc).location = (.21, 0, .09); bpy.context.collection.objects[-1].rotation_euler = (0, 1.25, 0)
    R = [torno([(.021, -.02), (.024, 0), (.052, .055), (.058, .058), (.058, .064), (.050, .072), (.0, .080)], laton)]
    for r, k in ((.0, 1), (.016, 6), (.030, 11), (.043, 16)):
        for i in range(k): R.append(esfera(.0028, (r * C(i / k * 2 * PI), r * S(i / k * 2 * PI), .0805 - 3.1 * r * r), oscuro))
    g = grupo(R, (.472, 0, .448)); g.rotation_euler = (0, .62, 0)
    asa = [(.085, 0, .45), (.05, 0, .55), (-.05, 0, .605), (-.17, 0, .57), (-.235, 0, .44), (-.24, 0, .30), (-.20, 0, .20)]; tubo(asa, .0125, zinc); tubo([(.262, 0, .125), (.24, 0, .26), (.196, 0, .385)], .0065, zinc)
    for x, z in ((-.207, .235), (-.206, .18), (.09, .438)): esfera(.009, (x, -.012, z), zinc, (1, 1, .7)); esfera(.009, (x, .012, z), zinc, (1, 1, .7))
    return dict(luz=(1, -.8, 1.0), color='#fff0d6', fuerza=1.35, ambiente=.5, giro=-22)

def sombrilla():
    """Abierta y apoyada en el suelo sobre dos varillas y el puño. La tela deja pasar el sol."""
    seda = tela('#4c7d52', 1, .5, 400); vuelo = tela('#7dab78', .85, .5); palo = madera('#8d5c30', '#5b3618', 'Z', 10); marfil = material('#efe2c6', .28, capa=.5); laton = material('#cfa257', .25, 1); R, d, L, n = .50, .225, .98, 8
    def f(u, v):
        a = u * 2 * PI; k = abs(((u * n) % 1) - .5) * 2; r = R * v * (1 - .075 * (1 - k ** 2) * v ** 2); return Vector((r * C(a), r * S(a), -d * v ** 1.9 - .026 * (1 - k ** 2) * v ** 1.6 + .0015 * S(u * 2 * PI * 64) * v ** 6))
    def volante(u, v):
        q = f(u, 1); a = u * 2 * PI; return q + Vector((C(a), S(a), 0)) * (.012 * v + .010 * v * S(a * 56)) + Vector((0, 0, -.045 * v + .005 * v * S(a * 23)))
    piezas = [superficie(f, n * 18, 26, seda), superficie(volante, 900, 6, vuelo)]
    for i in range(n):
        a = i / n * 2 * PI; piezas += [tubo([f(i / n, v) - Vector((0, 0, .006)) for v in np.linspace(.03, 1, 9)], .003, laton), tubo([(0, 0, -.30), (R * .46 * C(a), R * .46 * S(a), -d * .46 ** 1.9 - .012)], .0026, laton), esfera(.0085, f(i / n, 1.015), marfil)]
    piezas += [tubo([(0, 0, .06), (0, 0, -L + .1)], .0095, palo), torno([(.011, -.33), (.017, -.325), (.017, -.29), (.011, -.285)], laton), torno([(.0, .085), (.006, .08), (.010, .05), (.018, .02), (.012, .0)], marfil), torno([(.0095, -L + .17), (.014, -L + .165), (.014, -L + .13), (.0095, -L + .125)], laton), tubo([(0, 0, -L + .13), (0, 0, -L + .03), (.03, 0, -L - .025), (.08, 0, -L - .015), (.092, 0, -L + .045)], .0125, marfil)]
    g = math.degrees(math.atan2(L - d, R)); grupo(piezas, (0, 0, 0), (0, g, 0))
    return dict(luz=(1, -.3, 1.6), color='#fff3d6', fuerza=1.8, ambiente=.7, azul='#bcd7ff', giro=13, sombra=.78)

def sombrero():
    """El canotier, colgado en un perchero de madera curvada como los de los cafés, con un bastón al lado."""
    haya = madera('#8a4f28', '#4d2712', 'Z', 9, .28, .7); laton = material('#d0a354', .24, 1); paja = material('#dcb56a', .6, relieve=('anillos', 30, .8, .5)); cinta = tela('#1b2540', 1, .05, 300); cana = madera('#c08a4c', '#8a5a2a', 'Z', 14, .3, .5)
    torno([(.0, .14), (.030, .14), (.030, .16), (.019, .19), (.0165, .40), (.024, .42), (.024, .44), (.0165, .46), (.015, .98), (.024, 1.0), (.024, 1.02), (.014, 1.05), (.022, 1.09), (.018, 1.125), (0, 1.14)], haya, n=40)
    for i in range(4):
        a = i * PI / 2 + .5; q = lambda r, z: (r * C(a), r * S(a), z); tubo([q(.016, .36), q(.05, .40), q(.10, .33), q(.13, .20), q(.19, .07), q(.265, .014), q(.30, .022)], .0125, haya)
    tubo([(.135 * C(a), .135 * S(a), .185) for a in np.linspace(0, 2 * PI, 40)[:-1]], .0095, haya, cerrado=True)
    for i in range(4):
        a = i * PI / 2 - .75; q = lambda r, z: (r * C(a), r * S(a), z); tubo([q(.012, .80), q(.05, .77), q(.115, .82), q(.13, .92), q(.165, .99), q(.215, .985), q(.225, 1.02)], .0105, haya); esfera(.0165, q(.225, 1.028), haya); tubo([q(.012, .90), q(.06, .86), q(.10, .87), q(.112, .905)], .008, haya); esfera(.012, q(.112, .91), haya)
    h = [torno([(.0, .110), (.098, .110), (.110, .106), (.115, .096), (.119, .012), (.124, .005), (.200, .001), (.204, .004), (.202, .008), (.128, .012), (.114, .012), (.110, .09), (0, .102)], paja, n=140), torno([(.1185, .013), (.1215, .015), (.1195, .056), (.1165, .058)], cinta, n=100)]
    g0 = -PI / 2 + .9
    for s, l in ((-1, .036), (1, .036)): h.append(superficie(lambda u, v: Vector((.125 * C(g0 + s * v * .30), .125 * S(g0 + s * v * .30), .035)) + Vector((0, 0, (u - .5) * .034 * (.35 + .9 * v))) + Vector((C(g0), S(g0), 0)) * .012 * S(v * PI), 8, 14, cinta, cerrada=False))
    h.append(esfera(.010, (.128 * C(g0), .128 * S(g0), .035), cinta, (1, 1, 1.5)))
    x = grupo(h); a = -.75; x.location = (.175 * C(a), .175 * S(a), .985); x.scale = (1.12,) * 3; x.rotation_euler = (Matrix.Rotation(a + PI / 2, 3, 'Z') @ Matrix.Rotation(math.radians(52), 3, 'X')).to_euler()
    b = 2.9; tubo([(.20 * C(b) - .06, .20 * S(b), .90), (.20 * C(b) - .055, .20 * S(b), .955), (.20 * C(b), .20 * S(b), .985), (.20 * C(b) + .045, .20 * S(b), .945), (.20 * C(b) + .042, .20 * S(b), .85), (.20 * C(b) + .035, .20 * S(b), .12)], .0085, cana); esfera(.0105, (.20 * C(b) + .035, .20 * S(b), .11), laton, (1, 1, 2))
    return dict(luz=(-.6, -.8, 1.3), color='#ffeec4', fuerza=1.6, ambiente=.6)

def velador():
    """Mesa de café: tablero de mármol con su aro de latón y pie de hierro. El tablero queda a .62."""
    marmol = material('#ece7df', .16, capa=.6); n, l, p = nodos(marmol); co = n.new('ShaderNodeTexCoord'); r = n.new('ShaderNodeTexNoise'); r.inputs['Scale'].default_value = 5; r.inputs['Detail'].default_value = 10; r.inputs['Distortion'].default_value = 2.2; v = rampa(n, (.44, '#efeae2'), (.497, '#8d8a88'), (.53, '#f1ece5')); l.new(co.outputs['Object'], r.inputs['Vector']); l.new(r.outputs['Fac'], v.inputs['Fac']); l.new(v.outputs['Color'], p.inputs['Base Color'])
    hierro = pintado('#15181d', '#5b4a3a', .28, .42, 8); laton = material('#c99d4f', .24, 1)
    torno([(0, .62), (.262, .62), (.270, .614), (.270, .598), (.262, .592), (0, .592)], marmol, n=100); torno([(.271, .588), (.275, .592), (.275, .612), (.271, .616)], laton, n=100)
    torno([(.0, .592), (.10, .59), (.10, .58), (.03, .565), (.022, .50), (.040, .46), (.024, .42), (.020, .26), (.034, .22), (.055, .19), (.03, .15), (.04, .12), (0, .10)], hierro, n=48)
    for i in range(3):
        a = i * 2 * PI / 3 + .35; q = lambda r, z: (r * C(a), r * S(a), z); tubo([q(.02, .16), q(.08, .20), q(.13, .14), q(.17, .06), q(.225, .035), q(.25, .02)], .0145, hierro); esfera(.021, q(.25, .02), hierro, (1.2, 1.2, .9)); tubo([q(.03, .44), q(.075, .49), q(.12, .56), q(.16, .585)], .008, hierro)

def compotera():
    """Velador de mármol con las mandarinas en su frutero de cristal y una botella de champán, como en la barra del cuadro."""
    cristal = vidrio(); piel = material('#ee7d16', .34, relieve=('ruido', 120, .3, 0)); hoja = material('#33602c', .42, capa=.3); verde = vidrio('#2f5a35'); oro = material('#d9ab4c', .33, 1, relieve=('ruido', 60, .55, 0)); etiqueta = material('#f0e3c4', .7)
    velador()
    F = [torno([(.0, .0), (.070, .0), (.073, .006), (.03, .018), (.012, .04), (.018, .065), (.011, .085), (.022, .10), (.09, .125), (.128, .165), (.140, .215), (.146, .232), (.142, .234), (.135, .215), (.122, .170), (.085, .134), (.0, .112)], cristal, n=96, deforma=lambda q, a, v: Vector((q.x, q.y, q.z + .006 * max(0, (q.z - .2) / .03) * abs(S(a * 10)))))]
    m = .046
    for k, q in enumerate([(.068 * C(a), .068 * S(a), .182) for a in np.linspace(0, 2 * PI, 7)[:-1]] + [(0, 0, .165)] + [(.050 * C(a + .5), .050 * S(a + .5), .248) for a in np.linspace(0, 2 * PI, 5)[:-1]] + [(0, .0, .312)]):
        F.append(esfera(m * (.95 + .06 * S(k * 7)), q, piel, (1, 1, .88))); F.append(esfera(.0045, (q[0] + .012 * S(k * 3), q[1] - .012, q[2] + m * .86), hoja))
    for a in (.4, 2.5, 4.6): F.append(superficie(lambda u, v: Vector((C(a) * (.005 + .085 * v), S(a) * (.005 + .085 * v), .355 - .055 * v * v + .012 * S(v * PI))) + Vector((-S(a), C(a), .35 * abs(u - .5))) * ((u - .5) * .046 * S(PI * min(.985, v + .02)) ** .8), 10, 18, hoja, cerrada=False))
    grupo(F, (-.075, -.03, .62))
    B = [torno([(.0, .012), (.03, .004), (.044, .0), (.047, .006), (.047, .165), (.044, .19), (.027, .235), (.0165, .27), (.0150, .315), (.0175, .318), (.0175, .33), (.0145, .332)], verde, n=72), torno([(.0245, .245), (.0195, .27), (.0175, .315), (.0205, .319), (.0205, .332), (.0185, .345), (.0195, .366), (.012, .374), (0, .375)], oro, n=60), superficie(lambda u, v: Vector((.0478 * C(-PI / 2 + (u - .5) * 2.0), .0478 * S(-PI / 2 + (u - .5) * 2.0), .055 + .075 * v)), 30, 6, etiqueta, cerrada=False), superficie(lambda u, v: Vector((.0482 * C(-PI / 2 + (u - .5) * 1.7), .0482 * S(-PI / 2 + (u - .5) * 1.7), .082 + .008 * v)), 30, 2, oro, cerrada=False)]
    b = grupo(B, (.135, .02, .62), (0, 0, 14)); b.scale = (1.12,) * 3
    return dict(luz=(-.6, -1, .55), color='#ffdf9f', fuerza=1.9, ambiente=.42)

def farolillos():
    """Un tiesto de lirios con una caña de la que cuelga un farolillo, y otro encendido en el suelo."""
    tapa = material('#2b1c16', .5); aro = material('#b87838', .6); barro = pintado('#a9583a', '#d3a184', .36, .8, 7); tierra = material('#2a1a12', .95, relieve=('ruido', 60, 1, 0)); tallo = material('#4c7a40', .5); hoja = material('#3d6b38', .45, capa=.2); petalo = material('#fff4ea', .6, emite=.16); centro = material('#d7922f', .6); cana = madera('#b9a05c', '#8a7038', 'Z', 12)
    def farol(R, H, color, brillo, en, giro=(0, 0, 0)):
        papel = material(color, .9, emite=1); n, l, p = nodos(papel); co = n.new('ShaderNodeTexCoord'); sp = n.new('ShaderNodeSeparateXYZ'); l.new(co.outputs['Object'], sp.inputs[0]); mr = n.new('ShaderNodeMapRange'); mr.inputs['From Min'].default_value = -H / 2; mr.inputs['From Max'].default_value = H / 2; l.new(sp.outputs[2], mr.inputs['Value'])
        w = n.new('ShaderNodeLayerWeight'); w.inputs[0].default_value = .35; e = n.new('ShaderNodeMath'); e.operation = 'MULTIPLY_ADD'; l.new(w.outputs['Facing'], e.inputs[0]); e.inputs[1].default_value = -.75 * brillo; e.inputs[2].default_value = brillo; g = rampa(n, (0, color), (.38, '#ffd79a'), (.8, color)); l.new(mr.outputs[0], g.inputs['Fac']); l.new(g.outputs['Color'], p.inputs['Emission Color']); l.new(e.outputs[0], p.inputs['Emission Strength'])
        nerv = 17; r = lambda v: .36 * R + .64 * R * max(0, 1 - abs(2 * v - 1) ** 2.6) ** .52
        k = lambda u, v: r(v) * (.955 + .055 * abs(S(v * nerv * PI)) ** .6 + .006 * noise.noise(Vector((C(u * 2 * PI) * 3, S(u * 2 * PI) * 3, v * 9)))); o = [superficie(lambda u, v: Vector((k(u, v) * C(u * 2 * PI), k(u, v) * S(u * 2 * PI), H * (v - .5))), 90, nerv * 8, papel)]
        o += [tubo([(r(i / nerv) * .958 * C(a), r(i / nerv) * .958 * S(a), H * (i / nerv - .5)) for a in np.linspace(0, 2 * PI, 40)[:-1]], .0016, aro, cerrado=True) for i in range(1, nerv)]
        for s in (-1, 1): o.append(torno([(.28 * R, s * H * .5), (.38 * R, s * H * .5), (.385 * R, s * (H * .5 + .012)), (.37 * R, s * (H * .5 + .022)), (.28 * R, s * (H * .5 + .022))], tapa))
        o.append(tubo([(.34 * R * C(a), 0, H * .5 + .018 + .09 * S(a)) for a in np.linspace(0, PI, 9)], .0028, tapa)); return grupo(o, en, giro)
    T = Vector((-.12, .06, 0)); torno([(0, .0), (.105, .0), (.112, .006), (.150, .20), (.166, .20), (.170, .206), (.170, .242), (.164, .248), (.150, .246), (.146, .215), (0, .215)], barro, n=80).location = T; torno([(0, .226), (.08, .230), (.150, .218)], tierra).location = T
    def lirio(base, alto, va, mira):
        cab = base + Vector(va); medio = base.lerp(cab, .5) + Vector((va[0] * -.12, va[1] * -.12, .02)); tubo([base, medio, cab], .0062, tallo); d = Vector(mira).normalized(); R = d.to_track_quat('Z', 'Y').to_matrix(); o = []
        for i in range(6):
            a = i * PI / 3; an = .030 if i % 2 else .040
            def h(u, v): rr = .010 + .085 * v ** 1.35 + .035 * v ** 5; z = .125 * v - .052 * v ** 4.5; s = (u - .5) * 2; q = an * S(PI * min(.99, .10 + .88 * v)) ** .75; return R @ Vector((rr * C(a) - s * q * S(a), rr * S(a) + s * q * C(a), z + .014 * s * s * (1 - v) + .003 * S(v * 20) * s)) + cab
            superficie(h, 10, 22, petalo, cerrada=False)
            fin = R @ Vector((.030 * C(a + .5), .030 * S(a + .5), .105)) + cab; tubo([cab, cab.lerp(fin, .5) + d * .012, fin], .0012, tallo); esfera(.0045, fin, centro, (1, 2, 1))
        torno([(.012, .02), (.006, 0), (0, -.012)], tallo, n=16).matrix_world = Matrix.Translation(cab) @ R.to_4x4()
    pie = T + Vector((0, 0, .22)); lirio(pie + Vector((-.03, .01, 0)), 0, (-.15, -.03, .50), (-.7, -.75, .28)); lirio(pie + Vector((.03, -.02, 0)), 0, (.035, -.06, .40), (.35, -1, .22)); lirio(pie + Vector((.0, .04, 0)), 0, (-.035, .03, .66), (-.15, -.8, .6))
    for i in range(16):
        a = i * 2.4; z0 = .22 + (i % 6) * .055; L = .20 + .05 * S(i * 3); w = .014
        superficie(lambda u, v: T + Vector((C(a) * (.02 + L * v), S(a) * (.02 + L * v), z0 + .13 * v - .20 * v * v)) + Vector((-S(a), C(a), .5 * abs(u - .5))) * ((u - .5) * 2 * w * S(PI * min(.985, .12 + .86 * v)) ** .7), 6, 18, hoja, cerrada=False)
    c = [T + Vector(q) for q in ((.07, .03, .20), (.09, .03, .55), (.13, .02, .86), (.24, .0, .985), (.345, -.02, .955))]; tubo(c, lambda t: .0085 - .004 * t, cana); punta = c[-1]; tubo([punta, punta - Vector((0, 0, .085))], .0016, tapa); farol(.115, .20, '#f0884c', 1.0, punta - Vector((0, 0, .27)), (0, 3, 20)); farol(.150, .27, '#f2a052', .9, (.215, -.17, .157), (0, 0, 0))
    bpy.ops.object.light_add(type='POINT', location=(.03, -.36, .30)); q = bpy.context.object.data; q.energy = 1.6; q.color = rgb('#ffb060')[:3]; q.shadow_soft_size = .12
    return dict(luz=(-.3, -1, .8), color='#ffb98a', fuerza=.55, ambiente=.42, azul='#7d7fd0')

def jarra():
    """Lavabo de madera con la jarra, la palangana llena y una toalla colgada."""
    loza = material('#f4efe6', .14, capa=.9); azul = material('#5f83b3', .2, capa=.9); rosa = material('#cf7f78', .2, capa=.9); verde = material('#7d9b69', .2, capa=.9); agua = material('#9fc2cf', .03, capa=1); pino = madera('#b07c48', '#7f5128', 'X', 6, .45, .2); pata = madera('#a87343', '#784a24', 'Z', 8, .45, .2); hilo = tela('#fbf7ee', 1, .15, 300); raya = tela('#7f9cc0', 1, .15, 300)
    caja((.80, .44, .028), (0, 0, .585), pino, .008); caja((.74, .018, .075), (0, -.19, .535), pino); caja((.74, .018, .075), (0, .19, .535), pino); caja((.018, .36, .075), (-.355, 0, .535), pino); caja((.018, .36, .075), (.355, 0, .535), pino); caja((.80, .016, .10), (0, .212, .645), pino, .01); caja((.70, .34, .016), (0, 0, .165), pino)
    esfera(.013, (0, -.206, .535), material('#c99d4f', .25, 1))
    for x in (-.345, .345):
        for y in (-.18, .18): torno([(0, 0), (.013, 0), (.018, .02), (.014, .05), (.022, .12), (.022, .20), (.015, .23), (.024, .36), (.016, .42), (.024, .46), (.024, .58), (0, .58)], pata, n=28).location = (x, y, 0)
    pico = lambda q, a, v: q + Vector((C(a) * .060, 0, .036)) * (max(0, C(a)) ** 6) * max(0, (q.z - .385) / .093) ** 1.6
    J = [(0, .004), (.080, 0), (.092, .006), (.086, .020), (.098, .045), (.138, .11), (.150, .18), (.136, .26), (.096, .335), (.076, .385), (.080, .43), (.100, .47), (.105, .478), (.098, .476), (.074, .43), (.070, .385), (.09, .33)]
    j = torno(J, loza, n=110, deforma=pico); R = lambda z: float(np.interp(z, [p[1] for p in J[2:12]], [p[0] for p in J[2:12]])); o = [j, tubo([(-.080, 0, .435), (-.125, 0, .485), (-.20, 0, .455), (-.225, 0, .36), (-.20, 0, .25), (-.136, 0, .165)], lambda t: .0135 - .003 * abs(2 * t - 1), loza)]
    for z, m, g in ((.075, azul, .0035), (.083, azul, .0015), (.300, azul, .003), (.385, rosa, .003)): o.append(tubo([((R(z) + .0008) * C(a), (R(z) + .0008) * S(a), z) for a in np.linspace(0, 2 * PI, 40)[:-1]], g, m, cerrado=True))
    def flor(a, z, k):
        q = lambda da, dz: Vector(((R(z + dz) + .0015) * C(a + da), (R(z + dz) + .0015) * S(a + da), z + dz)); w = R(z)
        for i in range(6): t = i * PI / 3; o.append(esfera(.0125 * k, q(.017 * k * C(t) / w, .017 * k * S(t)), rosa, (.9, .9, .9))); o[-1].scale = (.55, .55, .8)
        o.append(esfera(.009 * k, q(0, 0), material('#e7c46a', .3, capa=.8))); [o.append(esfera(.012 * k, q(s * .042 * k / w, -.018 * k), verde, (.9, .9, .45))) for s in (-1, 1)]
    for a, z, k in ((-PI / 2 + .42, .19, 1.25), (-PI / 2 - .10, .235, .8), (-PI / 2 + .95, .235, .8), (-PI / 2 - .55, .165, .9)): flor(a, z, k)
    x = grupo(o, (-.20, .05, .60), (0, 0, -26)); x.scale = (.90,) * 3
    P = [(0, .010), (.095, .010), (.098, 0), (.112, 0), (.114, .014), (.170, .042), (.222, .098), (.242, .128), (.262, .136), (.258, .142), (.236, .136), (.212, .102), (.160, .050), (0, .030)]
    b = [torno(P, loza, n=120, deforma=lambda q, a, v: q + Vector((0, 0, .004 * S(a * 12) * max(0, (q.z - .12) / .02)))), torno([(0, .098), (.207, .098)], agua, n=90), tubo([(.260 * C(a), .260 * S(a), .1405 + .004 * S(a * 12)) for a in np.linspace(0, 2 * PI, 97)[:-1]], .003, azul, cerrado=True), tubo([(.196 * C(a), .196 * S(a), .072) for a in np.linspace(0, 2 * PI, 48)[:-1]], .0025, rosa, cerrado=True)]
    x = grupo(b, (.155, -.02, .60)); x.scale = (.82,) * 3
    tubo([(.40, -.15, .50), (.445, -.15, .50), (.445, .15, .50), (.40, .15, .50)], .008, material('#c99d4f', .25, 1))
    def toalla(u, v):
        s = v * .62; ab = .30; y = (u - .5) * .235 * (1 + .05 * S(v * 3)); o_ = .010 * S(u * 21) * min(1, abs(s - ab) * 7) + .006 * S(u * 9 + 1)
        return Vector((.462 + o_, y, .50 - (ab - s))) if s < ab - .016 else Vector((.445 - (s - ab) / .016 * .017, y, .510)) if s < ab + .016 else Vector((.428 - o_ * .4, y, .50 - (s - ab)))
    t = superficie(toalla, 60, 90, hilo, cerrada=False, grosor=.004); t.data.materials.append(raya)
    for i, f in enumerate(t.data.polygons):
        k = i // 60; f.material_index = int(k in (5, 6, 9, 10, 11, 14, 15))
    return dict(luz=(-.8, -.8, 1.3), color='#fff8ea', fuerza=1.15, ambiente=.7, giro=16)

def farola():
    """Farol de calle, de hierro y cristal, encendido y apoyado en el suelo."""
    hierro = pintado('#1d2a27', '#6d5138', .30, .42, 7); laton = material('#b58a3f', .3, 1, relieve=('ruido', 20, .15, 0)); cristal = material('#ffd999', .12, alfa=.60, capa=1, emite=.62); llama = material('#ffd98a', .5, emite=9.); nucleo = material('#fff6dc', .5, emite=14.)
    lados = 4; r = lambda z: float(np.interp(z, [.10, .52], [.105, .185])); q = lambda i, z, k=0: Vector(((r(z) + k) * C(i * PI / 2 + PI / 4), (r(z) + k) * S(i * PI / 2 + PI / 4), z))
    for i in range(4):
        tubo([q(i, .085), q(i, .30), q(i, .535)], .0085, hierro); a, b = q(i, .10), q(i + 1, .10); c, d = q(i, .52), q(i + 1, .52); malla([a, b, d, c], [(0, 1, 2, 3)], cristal, False)
        for z in (.10, .52): tubo([q(i, z), q(i + 1, z)], .0095, hierro)
        tubo([q(i, .40), q(i + 1, .40)], .0045, hierro); m = lambda z: (q(i, z) + q(i + 1, z)) / 2; tubo([m(.40), m(.52)], .0045, hierro)
        n = q(i, .10); esfera(.017, (n.x * 1.02, n.y * 1.02, .018), hierro); tubo([(n.x, n.y, .10), (n.x * 1.25, n.y * 1.25, .06), (n.x * 1.02, n.y * 1.02, .02)], .008, hierro)
        k = q(i, .535, .012); torno([(0, .03), (.008, .024), (.012, .012), (.007, .002), (.010, 0)], laton, n=20).location = k
    G = PI / 4; piramide = lambda perfil, mat: torno(perfil, mat, n=4, suave=False, deforma=lambda p, a, v: Matrix.Rotation(G, 3, 'Z') @ p)
    piramide([(0, .085), (.125, .085), (.13, .095), (.125, .105), (0, .105)], hierro); piramide([(.205, .525), (.212, .532), (.208, .545), (.13, .615), (.075, .640), (.075, .655), (0, .655)], hierro)
    torno([(.058, .650), (.058, .700), (.082, .708), (.086, .716), (.05, .745), (.018, .760), (.014, .775), (.022, .785), (0, .80)], hierro, n=48)
    for i in range(8): caja((.010, .004, .026), (.0585 * C(i * PI / 4), .0585 * S(i * PI / 4), .677), material('#070908', .9), .001, (0, 0, i * PI / 4 + PI / 2))
    tubo([(.055 * C(a), 0, .835 + .055 * S(a)) for a in np.linspace(0, 2 * PI, 24)[:-1]], .006, laton, cerrado=True)
    torno([(.06, .105), (.062, .118), (.035, .125), (.022, .16), (.042, .19), (.044, .225), (.026, .245), (.018, .255), (.014, .262)], laton); torno([(0, .262), (.013, .268), (.021, .295), (.016, .335), (.006, .375), (0, .395)], llama, n=32); torno([(0, .268), (.007, .275), (.010, .295), (.006, .33), (0, .35)], nucleo, n=24)
    torno([(.034, .235), (.038, .26), (.046, .30), (.034, .36), (.030, .45)], material('#fff3d6', .05, alfa=.18, capa=1), n=48)
    bpy.ops.object.light_add(type='POINT', location=(0, 0, .32)); l = bpy.context.object.data; l.energy = 16; l.color = rgb('#ffc46a')[:3]; l.shadow_soft_size = .02
    return dict(luz=(-.6, -1, .9), color='#a9bdf0', fuerza=.9, ambiente=.5, azul='#8ba2d8', giro=22, sombra=.57)

def caracola():
    """Capazo de esparto con una toalla, y en el suelo una caracola y una estrella de mar."""
    esparto = material('#c79f5f', .8, relieve=('mimbre', 26, 1., False)); asa = material('#b0874a', .8, relieve=('ruido', 70, .6, 0)); nacar = material('#f1dcc6', .28, capa=.6, relieve=('ruido', 9, .2, 0)); boca = material('#e58f78', .2, capa=.9); estrella = material('#cc6a38', .8, relieve=('ruido', 75, 1., 0)); hilo = tela('#fdfaf2', 1, .2, 300); raya = tela('#4f82a8', 1, .2, 300)
    g = lambda u, v: (.185 + .085 * v ** .8, .135 + .055 * v ** .8)
    def capazo(u, v):
        a = u * 2 * PI; rx, ry = g(u, v); k = .0065 * abs(S(v * 11 * PI)) ** .5 + .0035 * S(a * 40 + int(v * 11) * PI) + .008 * noise.noise(Vector((C(a) * 1.5, S(a) * 1.5, v * 2))); return Vector(((rx + k) * C(a), (ry + k) * S(a), .008 + .29 * v + .022 * v * C(2 * a) + .006 * S(a * 3) * v))
    superficie(capazo, 260, 132, esparto, grosor=.007); superficie(lambda u, v: Vector((.19 * v * C(u * 2 * PI), .14 * v * S(u * 2 * PI), .01)), 40, 3, esparto); tubo([capazo(i / 60, 1) for i in range(60)], .0105, asa, cerrado=True)
    for s in (-1, 1): y = s * .150; tubo([(-.115, y * 1.05, .20), (-.115, y * 1.15, .29), (-.10, y * 1.10, .42), (0, y * .95 - .01, .485), (.10, y * 1.10, .42), (.115, y * 1.15, .29), (.115, y * 1.05, .20)], .0098, asa); [esfera(.015, (x, y * 1.13, .225), asa, (1, .8, 1.2)) for x in (-.115, .115)]
    # La toalla, metida de cualquier manera y con una punta por fuera
    def toalla(u, v):
        x = -.175 + .20 * u; s = v * .50; o = .014 * S(u * 13 + v * 4) + .010 * S(u * 29 + 2)
        if s < .24: return Vector((x + .02 * S(s * 20), .10 - s * .92, .315 + .055 * S(s / .24 * PI) + o * 1.2 + .02 * noise.noise(Vector((u * 4, s * 14, 3)))))
        k = s - .24; return Vector((x * (1 + .10 * k / .3) + .035, -.121 - .105 * min(1, k / .05) ** .7 + o * .5 - .01 * min(1, k * 9), .315 + .012 * S(min(1, k / .05) * PI) - max(0, k - .03) * .95 + o * .2))
    t = superficie(toalla, 80, 110, hilo, cerrada=False, grosor=.005); t.data.materials.append(raya)
    for i, f in enumerate(t.data.polygons): f.material_index = int((i // 80) in (88, 89, 90, 91, 95, 96, 100))
    vueltas = 5.2
    def f(u, v):
        t = v * vueltas * 2 * PI; k = math.exp(-.135 * (vueltas * 2 * PI - t)); r = .105 * k; a = u * 2 * PI; pico = 1 + .20 * k * max(0, S(a)) ** 5 * abs(S(t * 3.5)) ** 3 + .012 * S(a * 22) * k; eje = .085 * k; return Vector(((eje + r * C(a) * pico * 1.05) * C(t), (eje + r * C(a) * pico * 1.05) * S(t), -.36 * k + r * 1.35 * S(a) * pico))
    fin = vueltas * 2 * PI; fondo = Vector((.085 * C(fin - .5), .085 * S(fin - .5), -.335)); k = grupo([superficie(f, 66, 420, nacar), superficie(lambda u, v: f(u, 1).lerp(fondo, v ** .8), 66, 8, boca)])
    k.rotation_euler = (Matrix.Rotation(math.radians(-22), 3, 'Z') @ Matrix.Rotation(PI / 2, 3, 'Y') @ Matrix.Rotation(math.radians(118), 3, 'Z')).to_euler(); k.location = (.335, -.235, .050); k.scale = (.60,) * 3
    def e(u, v):
        a = u * 2 * PI; p = abs(((u * 5) % 1) - .5) * 2; r = (.030 + .068 * p ** 2.6) * v; return Vector((r * C(a), r * S(a), .024 * (1 - v ** 2.4) ** .55 * (.4 + .6 * (1 - v * .6)) + .002 * abs(S(v * 26)) * (1 - v)))
    grupo([superficie(e, 200, 26, estrella)], (-.02, -.36, .002), (3, 3, 24))
    return dict(luz=(-1, -.7, 1.1), color='#ffeec8', fuerza=1.9, ambiente=.8, azul='#cfe4ff', giro=-8)

OBJETOS = {f.__name__: f for f in (cuna, barca, regadera, sombrilla, sombrero, compotera, farolillos, jarra, farola, caracola)}


def reteñir(origen, destino, oscuro=(112, 118, 150), claro=(255, 249, 236)):
    """La sombrilla de Paseo a orillas del mar es la misma, con la tela blanca, y la de La Grande Jatte, roja: se cambia el verde y se dejan sus luces y sus sombras."""
    from PIL import Image
    a = np.asarray(Image.open(f'{SALIDA}{origen}.webp').convert('RGBA')).astype(float); r, g, b = a[..., 0], a[..., 1], a[..., 2]
    verde = (np.clip((g - np.maximum(r, b) - 5) / 9, 0, 1) * np.clip((a[..., 3] - 60) / 60, 0, 1))[..., None]; v = np.clip((g / 175) ** .62, 0, 1)[..., None]
    a[..., :3] = a[..., :3] * (1 - verde) + (np.array(oscuro) * (1 - v) + np.array(claro) * v) * verde
    Image.fromarray(a.round().clip(0, 255).astype('uint8'), 'RGBA').save(f'{SALIDA}{destino}.webp', quality=88, alpha_quality=90, method=6)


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
        if o.type in ('MESH', 'CURVE') and not o.hide_render:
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
    w = bpy.data.worlds.new('w'); e.world = w; w.use_nodes = True; n, l = w.node_tree.nodes, w.node_tree.links; co = n.new('ShaderNodeTexCoord'); sp = n.new('ShaderNodeSeparateXYZ'); mr = n.new('ShaderNodeMapRange'); mr.inputs['From Min'].default_value = -1
    # Lo que se refleja: el parqué por abajo, la pared en medio y el techo claro por arriba
    ra = rampa(n, (.0, '#3a2414'), (.47, '#5a3d26'), (.53, d.get('azul', '#a9c2ea')), (1, '#ffffff')); l.new(co.outputs['Generated'], sp.inputs[0]); l.new(sp.outputs[2], mr.inputs['Value']); l.new(mr.outputs[0], ra.inputs['Fac']); l.new(ra.outputs['Color'], n['Background'].inputs[0]); n['Background'].inputs[1].default_value = d['ambiente'] * .62
    lado = min(620 / H, 860 / W); r = e.render; r.engine = 'CYCLES'; e.cycles.samples = muestras; e.cycles.use_denoising = True; e.cycles.transparent_max_bounces = 40; e.cycles.max_bounces = 14; e.cycles.film_transparent_glass = True; r.film_transparent = True
    r.resolution_x, r.resolution_y = round(W * lado), round(H * lado); e.view_settings.view_transform = 'Standard'; r.image_settings.color_mode = 'RGBA'; r.filepath = f'/tmp/objeto-{nombre}.png'
    bpy.ops.render.render(write_still=True)
    from PIL import Image
    im = Image.open(r.filepath); a = np.asarray(im).astype(float)
    # Los bordes de la sombra se deshacen antes de llegar al borde del dibujo.
    y, x = np.mgrid[0:a.shape[0], 0:a.shape[1]]; q = np.minimum.reduce([x, a.shape[1] - 1 - x, y, a.shape[0] - 1 - y]) / 70
    # Lo que da luz apenas hace sombra a su alrededor.
    solo = (a[..., :3].max(2) < 14) & (a[..., 3] < 235); a[..., 3] = np.where(solo, a[..., 3] * d.get('sombra', 1), a[..., 3])
    a[..., 3] *= np.clip(q, 0, 1); im = Image.fromarray(a.round().astype('uint8'), 'RGBA')
    caja = Image.fromarray(np.where(a[..., 3] > 5, 255, 0).astype('uint8')).getbbox(); im = im.crop(caja); im.save(f'{SALIDA}{nombre}.webp', quality=88, alpha_quality=90, method=6)
    pie = (H / 2 + (h.max() + h.min()) / 2 - margen * .1) * lado  # altura del punto del suelo (0, 0) en el dibujo
    print(nombre, im.size, 'pie', round((pie - caja[1]) / im.height, 3), flush=True)


if __name__ == '__main__':
    import os
    os.makedirs(SALIDA, exist_ok=True)
    pide = [x for x in sys.argv[1:] if not x.isdigit()]; n = [int(x) for x in sys.argv[1:] if x.isdigit()]
    for k in pide or OBJETOS: retratar(k, *n)
