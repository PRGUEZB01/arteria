"""Los objetos de «Postimpresionismo y simbolismo» y los tres que faltaban en «Impresionismo y luz». Salen de lo pintado en cada obra.
Uso: python3 scripts/objetos_pintores.py [nombre…] [muestras]   (lo demás, como en objetos.py)"""
import sys
from objetos import *
import objetos

azar = np.random.default_rng(7)
polar = lambda r, a, z=0.: (r * C(a), r * S(a), z)


# ---- Piezas que se repiten

def mira(g, d, en):
    """Coloca un grupo hecho hacia arriba para que mire hacia `d`."""
    g.rotation_euler = Vector((0, 0, 1)).rotation_difference(Vector(d).normalized()).to_euler(); g.location = en; return g

def petalos(n, largo, ancho, sube, mat, r0=.0, z=0., gira=0., punta=.9, hueco=.3):
    """Corona de `n` pétalos. `sube`: lo que se levantan; `hueco`: lo que se ahuecan."""
    o = []
    for i in range(n):
        a = (i + gira + .25 * azar.random()) / n * 2 * PI; l = largo * (.88 + .24 * azar.random()); t = sube * (.7 + .6 * azar.random())
        def f(u, v, a=a, l=l, t=t):
            w = ancho * S(PI * min(.995, .08 + v * punta)) ** .75 * (u - .5); r = r0 + l * v * (1 - .25 * abs(t) * v); return Vector((r * C(a) - w * S(a), r * S(a) + w * C(a), z + l * t * v ** 1.5 + hueco * (abs(u - .5) * 2) ** 2 * ancho * .35))
        o.append(superficie(f, 8, 10, mat, cerrada=False))
    return o

def florecilla(mat, centro, r=.03, n=6):
    return petalos(n, r, r * .95, .35, mat, r * .12) + petalos(n, r * .72, r * .8, .8, mat, r * .08, r * .05, .5) + [esfera(r * .24, (0, 0, r * .12), centro, (1, 1, .7))]

def hojas(raices, hacia, largo, ancho, mat):
    """Miles de hojillas en una sola malla: de dónde sale cada una y hacia dónde apunta."""
    R, D = np.array(raices, float), np.array(hacia, float); D /= np.linalg.norm(D, axis=1)[:, None]; n = len(R); l = largo * (.65 + .7 * azar.random(n))[:, None]
    lado = np.cross(D, azar.normal(size=(n, 3))); lado /= np.linalg.norm(lado, axis=1)[:, None]; w = lado * ancho / 2
    V = np.stack([R - w * .5, R + w * .5, R + D * l * .55 + w, R + D * l, R + D * l * .55 - w], 1).reshape(-1, 3); return malla(V, [tuple(range(i * 5, i * 5 + 5)) for i in range(n)], mat, False)

def hoja_ancha(en, hacia, largo, ancho, mat, cae=.5):
    a = math.atan2(hacia[1], hacia[0]); z = hacia[2]
    def f(u, v):
        w = ancho * S(PI * min(.99, .06 + .9 * v)) ** .8 * (u - .5); r = largo * v; return Vector(en) + Vector((r * C(a) - w * S(a), r * S(a) + w * C(a), z * r - cae * largo * v * v + abs(u - .5) * ancho * .3))
    return superficie(f, 8, 14, mat, cerrada=False)

def maceta(r=.15, h=.24):
    barro = material('#b3643f', .85, relieve=('ruido', 14, .25, 0)); tierra = material('#2a1a10', .95, relieve=('ruido', 40, 1., 0))
    torno([(0, 0), (r * .68, 0), (r * .70, .006), (r * .92, h * .78), (r * 1.02, h * .785), (r * 1.06, h * .99), (r * 1.03, h), (r * .95, h), (r * .92, h * .9)], barro, n=90); torno([(0, h * .9), (r * .96, h * .88)], tierra); return h * .88

def taburete(madero, h=.42, r=.175, patas=4, gira=.5):
    """Banqueta redonda de madera. Devuelve la altura del asiento."""
    torno([(0, h), (r * .93, h), (r, h - .008), (r, h - .026), (r * .93, h - .034), (0, h - .034)], madero, n=90)
    for i in range(patas):
        a = (i + gira) / patas * 2 * PI; tubo([polar(r * .66, a, h - .03), polar(r * .86, a, h * .5), polar(r * 1.04, a, .0)], lambda t: .0135 + .004 * S(t * PI), madero)
        b = (i + 1 + gira) / patas * 2 * PI
        for z in (.13,) if i % 2 else (.20,): q = r * (1.04 - .38 * z / h); tubo([polar(q, a, z), polar(q, b, z)], .008, madero)
    return h

def vino(en, k=1.):
    verde = vidrio('#2b4a2c'); corcho = material('#b58a5b', .8); papel = material('#e9dcbc', .75)
    b = grupo([torno([(0, .014), (.03, .004), (.040, 0), (.042, .006), (.042, .185), (.038, .212), (.019, .245), (.0145, .265), (.0140, .318), (.0170, .320), (.0170, .330), (.013, .332)], verde, n=72), torno([(0, .30), (.0115, .30), (.0125, .338), (0, .343)], corcho, n=32), torno([(0, .016), (.039, .016), (.0395, .15), (0, .15)], material('#1d0509', .1, capa=.5), n=48), superficie(lambda u, v: Vector((.0427 * C(-PI / 2 + (u - .5) * 1.9), .0427 * S(-PI / 2 + (u - .5) * 1.9), .075 + .065 * v)), 30, 4, papel, cerrada=False)], en); b.scale = (k,) * 3; return b


# ---- Impresionismo y luz

def cesta():
    """Almuerzo sobre la hierba: la cesta volcada, la fruta, el pan y la tela azul."""
    mimbre = material('#a9783c', .7, relieve=('mimbre', 24, 1., False)); asa = material('#8d5f2c', .7, relieve=('ruido', 70, .6, 0)); azul = tela('#5f82b4', 1, .1, 260); melocoton = material('#e59a4b', .6); ciruela = material('#3a2244', .35, capa=.3); cereza = material('#a3121c', .15, capa=1); pan = material('#c98b45', .7, relieve=('ruido', 12, .5, 0)); verde = material('#3f6a34', .5)
    superficie(lambda u, v: Vector(((u - .5) * .92 + .05, (v - .5) * .60 - .05, .012 + .035 * abs(noise.noise(Vector((u * 5, v * 4, 2)))) + .018 * S(u * 23 + v * 9) ** 2 * (.3 + v))), 110, 70, azul, cerrada=False, grosor=.004)
    def cuerpo(u, v):
        a = u * 2 * PI; k = .006 * abs(S(v * 10 * PI)) ** .5 + .003 * S(a * 36 + int(v * 10) * PI); return Vector(((.15 + .06 * v + k) * C(a), (.12 + .05 * v + k) * S(a), .24 * v))
    o = [superficie(cuerpo, 240, 110, mimbre, grosor=.007), superficie(lambda u, v: Vector((.15 * v * C(u * 2 * PI), .12 * v * S(u * 2 * PI), .003)), 40, 3, mimbre), tubo([cuerpo(i / 50, 1) for i in range(50)], .011, asa, cerrado=True), tubo([(0, -.165, .15), (0, -.185, .26), (0, -.13, .40), (0, 0, .46), (0, .13, .40), (0, .185, .26), (0, .165, .15)], .010, asa)]
    g = grupo(o, (-.16, .07, .205)); g.scale = (1.14,) * 3; g.rotation_euler = (math.radians(6), math.radians(74), math.radians(-28))
    for k, (x, y, r) in enumerate([(.07, -.02, .046), (.16, -.07, .048), (.12, .05, .044), (.25, .0, .046), (.02, -.09, .043), (.20, .09, .045)]): esfera(r, (x, y, .03 + r), melocoton, (1, 1, .93)); tubo([(x, y, .03 + r * 1.85), (x + .006, y, .03 + r * 2.1)], .003, verde)
    for x, y in ((.10, -.15), (.155, -.17), (.05, -.17), (.33, -.08)): esfera(.030, (x, y, .055), ciruela, (1.1, 1, .95))
    for i in range(9): x, y = .24 + .11 * azar.random(), -.17 + .07 * azar.random(); esfera(.0135, (x, y, .042), cereza); tubo([(x, y, .054), (x + .012, y + .01, .085), (x + .03, y + .012, .10)], .0016, verde)
    p = esfera(.085, (.39, .06, .085), pan, (1.35, .85, .68)); p.rotation_euler = (0, 0, .5)
    return dict(luz=(-.3, -.5, 1.6), color='#f6f3c4', fuerza=1.5, ambiente=.55, azul='#a9c8b0', giro=-6)

def ramo():
    """Olympia: el ramo envuelto en papel blanco, recién dejado sobre una banqueta."""
    z = taburete(madera('#6a3a22', '#3a1c10', 'Z', 8, .25, .7), .36, .20); papel = tela('#fbf8ef', 1, .25, 120); verde = material('#3c6b3a', .5, capa=.2); centro = material('#e3b53c', .6); tonos = [tela(c, 1, .35, 200) for c in ('#fffaf2', '#f3b9c0', '#fffaf2', '#d8536a', '#7f9bd6', '#f7dfe0')]
    def cono(u, v):
        a = u * 2 * PI; r = .022 + .145 * v ** .8 + .018 * v ** 3 * S(a * 7 + 1) + .008 * v * S(a * 17); return Vector((r * C(a), r * S(a), .34 * v + .035 * v ** 4 * S(a * 4)))
    o = [superficie(cono, 200, 40, papel, grosor=.0015), tubo([(0, 0, .03), (0, 0, -.07)], .016, verde), torno([(.030, .035), (.034, .045), (.030, .055)], tela('#8fb0d8', 1, .1))]
    for k in range(30):
        t = math.sqrt((k + .5) / 30); a = k * 2.4; d = Vector((t * C(a) * .9, t * S(a) * .9, 1.05 - .5 * t)); f = grupo(florecilla(tonos[k % 6], centro, .034 + .008 * azar.random())); mira(f, d, (.135 * t * C(a), .135 * t * S(a), .385 - .075 * t * t + .012 * azar.random())); o.append(f)
    for k in range(26): a = k * 2.1; t = .6 + .4 * azar.random(); o.append(hoja_ancha((.10 * t * C(a), .10 * t * S(a), .32), (C(a), S(a), .9), .10, .035, verde, .5))
    g = grupo(o); mira(g, (-.72, -.48, .42), (.16, .06, z + .020))
    return dict(luz=(-.4, -1, 1.0), color='#fff6e6', fuerza=1.3, ambiente=.6, giro=0)

def nenufar():
    """El estanque de nenúfares, en un cuenco de gres con agua."""
    gres = pintado('#3c5f63', '#8a6a4a', .30, .28, 5); agua = material('#12302e', .02, capa=1); hoja = material('#4f8a4a', .35, capa=.4, relieve=('ruido', 10, .15, 0)); clara = material('#7fae58', .35, capa=.4); rosa = tela('#f6c3d2', 1, .45, 200); blanca = tela('#fdf4ee', 1, .45, 200); polen = material('#f2c12e', .6)
    torno([(0, 0), (.15, 0), (.16, .012), (.26, .09), (.315, .17), (.335, .195), (.332, .205), (.318, .203), (.30, .175), (.20, .08), (0, .06)], gres, n=120); torno([(0, .172), (.302, .172)], agua, n=90)
    for x, y, r, a, m in ((-.14, -.10, .105, .4, hoja), (.12, -.15, .095, 2.2, clara), (.17, .06, .10, 4., hoja), (-.05, .14, .105, 1.3, clara), (-.20, .08, .07, 5.2, hoja)):
        superficie(lambda u, v: Vector((x + r * v * C(a + .14 + u * (2 * PI - .28)), y + r * v * S(a + .14 + u * (2 * PI - .28)), .1765 + .012 * v ** 6 + .0025 * S(u * 50) * v)), 90, 12, m, cerrada=False)
    for en, k, m in (((.02, -.01, .185), 1.25, rosa), ((-.17, .02, .182), .8, blanca)):
        o = petalos(9, .085, .042, .28, m, .006) + petalos(9, .078, .038, .75, m, .005, .006, .5) + petalos(8, .065, .032, 1.5, m, .004, .012) + [esfera(.014, (0, 0, .022), polen, (1, 1, .8))] + [tubo([(0, 0, .02), polar(.022, i * .6, .045)], .0022, polen) for i in range(11)]; g = grupo(o, en, (8, 0, 20)); g.scale = (k,) * 3
    return dict(luz=(-.5, -.5, 1.5), color='#f2f7dc', fuerza=1.5, ambiente=.6, azul='#b9d8d0', giro=0)


# ---- Postimpresionismo y simbolismo

def urna():
    """Edipo y la Esfinge: la urna de la columna que hay junto a los dos."""
    bronce = pintado('#9a7a3c', '#3f5c50', .36, .34, 7); marmol = material('#cfc6b8', .45, relieve=('ruido', 5, .12, 0))
    torno([(0, 0), (.19, 0), (.19, .03), (.165, .045), (.172, .062), (.150, .078), (.140, .085)], marmol, n=90); torno([(.136, .08), (.130, .34)], marmol, n=240, deforma=lambda q, a, v: Vector((q.x, q.y, 0)) * (1 - .075 * abs(S(a * 9)) ** .6) + Vector((0, 0, q.z))); torno([(.132, .335), (.150, .348), (.165, .358), (.178, .362), (.178, .385), (0, .385)], marmol, n=90)
    def gallon(q, a, v): return Vector((q.x, q.y, 0)) * (1 + (.045 * abs(S(a * 10)) if .44 < q.z < .53 else 0)) + Vector((0, 0, q.z))
    torno([(0, .385), (.075, .385), (.078, .395), (.045, .405), (.028, .425), (.036, .437), (.085, .46), (.125, .50), (.140, .54), (.143, .57), (.138, .60), (.110, .64), (.075, .665), (.066, .69), (.068, .72), (.088, .745), (.118, .755), (.120, .765), (.105, .765), (.06, .74), (0, .73)], bronce, n=200, deforma=gallon)
    for z, r in ((.555, .1455), (.585, .1440)): tubo([polar(r, a, z) for a in np.linspace(0, 2 * PI, 48)[:-1]], .004, bronce, cerrado=True)
    for s in (-1, 1): tubo([(s * .128, 0, .60), (s * .175, 0, .615), (s * .205, 0, .67), (s * .185, 0, .735), (s * .135, 0, .745), (s * .105, 0, .735)], .0095, bronce); esfera(.017, (s * .135, 0, .598), bronce); esfera(.013, (s * .112, 0, .742), bronce)
    return dict(luz=(-.8, -.7, 1.1), color='#eef0e2', fuerza=1.3, ambiente=.42, azul='#8fb0b4', giro=14)

def pino():
    """La montaña Sainte-Victoire: un pino joven, como los del valle, en su maceta de barro."""
    z = maceta(); corteza = madera('#6b4a33', '#3a2619', 'Z', 16, .8, 0); aguja = tela('#3f6b3c', 1, .25, 50); joven = tela('#7c9c4c', 1, .3, 50)
    tronco = [(0, 0, z - .02), (.015, 0, .36), (-.02, .01, .52), (.012, 0, .70), (0, 0, .92)]; tubo(tronco, lambda t: .017 - .011 * t, corteza)
    for m, n in ((aguja, 150), (joven, 46)):
        R, D = [], []
        for k in range(17):
            h = .44 + .50 * (k / 16); largo = .24 * (1 - (k / 17) ** 1.5) + .03; a = k * 2.4; fin = Vector(polar(largo, a, h + .09 - .02 * k / 17)); ini = Vector((0, 0, h - .04))
            if m is aguja: tubo([ini, ini.lerp(fin, .5) - Vector((0, 0, .012)), fin], lambda t: .0065 - .004 * t, corteza)
            for i in range(n):
                t = .35 + .67 * azar.random() if m is aguja else .8 + .25 * azar.random(); e = (fin - ini).normalized(); d = np.array(e) * .9 + azar.normal(size=3) * .75 + np.array([0, 0, .55]); R.append(ini.lerp(fin, min(t, 1.05))); D.append(d)
        for i in range(n * 2): R.append((0, 0, .80 + .17 * azar.random())); D.append(azar.normal(size=3) * .6 + np.array([0, 0, 1]))
        hojas(R, D, .078, .0042, m)
    return dict(luz=(1, -.6, 1.2), color='#ffe9c2', fuerza=1.9, ambiente=.65, azul='#b6cdec', giro=10)

def girasoles():
    """Los girasoles, en un jarro de barro de dos colores como el del cuadro."""
    amarillo = material('#e0b04a', .25, capa=.7); claro = material('#f1e3b0', .25, capa=.7); tallo = material('#5f7d33', .6); hoja = material('#587c34', .6); disco = material('#4b2a12', .95, relieve=('ruido', 90, 1., 0)); corona = material('#8a5a1c', .9, relieve=('ruido', 120, 1., 0)); tonos = [tela('#f2b21c', 1, .35, 90), tela('#e59a12', 1, .35, 90)]
    torno([(0, 0), (.085, 0), (.095, .008), (.118, .07), (.1245, .125)], claro, n=100); torno([(.1245, .125), (.128, .15), (.118, .20), (.088, .245), (.074, .262), (.080, .275), (.084, .285), (.076, .285), (.066, .262), (.07, .24)], amarillo, n=100); tubo([polar(.1262, a, .127) for a in np.linspace(0, 2 * PI, 40)[:-1]], .0022, material('#4a6fa8', .3), cerrado=True)
    for k, (x, y, h, d, r) in enumerate([(0, -.06, .47, (.05, -1, .35), 1.08), (-.17, -.03, .42, (-.7, -.8, .35), .95), (.17, -.02, .44, (.7, -.8, .3), 1.), (-.10, .02, .61, (-.35, -.7, .8), 1.), (.11, .03, .63, (.4, -.7, .75), .95), (0, .06, .73, (.05, -.55, 1), .9), (-.24, .04, .56, (-1, -.35, .5), .8), (.25, .05, .55, (1, -.4, .45), .8), (.07, -.07, .35, (.35, -1, -.15), .8)]):
        p = Vector((x, y, h)); e = Vector(d).normalized(); tubo([(x * .18, y * .3, .22), (x * .5, y * .6 + .01, .22 + (h - .22) * .6), p - e * .05, p], .0055, tallo); m = tonos[k % 2]
        o = petalos(19, .060, .023, .18, m, .040, 0, 0, .95) + petalos(17, .052, .021, .5, m, .036, .006, .5, .95) + [torno([(.0, .016), (.026, .018), (.040, .008), (.044, -.004), (.02, -.016), (0, -.018)], corona, n=40), torno([(0, .0195), (.018, .0205), (.026, .018)], disco, n=40)] + petalos(9, .045, .024, -.5, hoja, .018, -.014)
        g = mira(grupo(o), d, p); g.scale = (r,) * 3
    for en, d in (((.03, -.05, .31), (.8, -.7, .7)), ((-.05, -.05, .31), (-.9, -.6, .5)), ((-.02, -.02, .45), (-.5, -.9, .4)), ((.04, 0, .5), (.9, -.4, .3))): hoja_ancha(en, d, .15, .07, hoja, .9)
    return dict(luz=(-.9, -.8, 1.0), color='#fff0bd', fuerza=1.7, ambiente=.6, giro=0)

def cipres():
    """La noche estrellada: un ciprés oscuro, como una llama, en su maceta."""
    z = maceta(.14, .21); verde = tela('#23452f', 1, .2, 50); vivo = tela('#4b6a35', 1, .25, 50); corteza = madera('#5b3d2a', '#2e1c12', 'Z', 14, .8, 0); tubo([(0, 0, z - .02), (0, 0, .34)], .013, corteza)
    for m, n in ((verde, 15000), (vivo, 2600)):
        t = azar.random(n) ** 1.05; a = azar.random(n) * 2 * PI; lobulo = 1 + .22 * np.sin(a * 3 + t * 9) + .12 * np.sin(a * 5 - t * 14); r = .125 * np.sin(np.minimum(1, t * 1.05 + .10) * PI) ** .62 * (1 - .42 * t) * lobulo * (.72 + .30 * azar.random(n)); R = np.stack([r * np.cos(a) + .018 * np.sin(t * 7), r * np.sin(a), .25 + .86 * t], 1)
        D = np.stack([np.cos(a + .7) * .36, np.sin(a + .7) * .36, np.ones(n)], 1) + azar.normal(size=(n, 3)) * .16; hojas(R, D, .060, .010, m)
    return dict(luz=(.9, -.6, 1.1), color='#ffe7a0', fuerza=1.7, ambiente=.55, azul='#86a8ea', giro=0)

def chistera():
    """En el Moulin Rouge: una silla de madera curvada, como la de delante, y una chistera en el asiento."""
    haya = madera('#c08a35', '#8a5a1c', 'Z', 8, .25, .8); rejilla = material('#d9b56c', .7, relieve=('mimbre', 20, 1., False)); seda = material('#0c0c10', .42, capa=.12); cinta = tela('#1a1a22', 1, .0, 300)
    h = .46; tubo([polar(.195, a, h - .012) for a in np.linspace(0, 2 * PI, 48)[:-1]], .017, haya, cerrado=True); torno([(0, h - .003), (.185, h - .005)], rejilla, n=80); tubo([polar(.165, a, .235) for a in np.linspace(0, 2 * PI, 48)[:-1]], .0095, haya, cerrado=True)
    for s in (-1, 1): tubo([(s * .135, -.13, h - .02), (s * .135, -.135, .30), (s * .165, -.165, 0)], lambda t: .0155 - .004 * t, haya)
    atras = [(.19, .21, 0), (.165, .185, .22), (.16, .165, .46), (.19, .195, .66), (.185, .225, .82), (.10, .235, .925), (0, .238, .945)]; tubo(atras + [(-x, y, z) for x, y, z in atras[-2::-1]], .0145, haya); dentro = [(.085, .165, .45), (.10, .19, .62), (.095, .215, .76), (.045, .225, .835), (0, .227, .845)]; tubo(dentro + [(-x, y, z) for x, y, z in dentro[-2::-1]], .0095, haya)
    o = [torno([(0, .155), (.085, .156), (.0935, .150), (.088, .10), (.0835, .05), (.0845, .012), (.090, .004), (.135, .0), (.140, .002), (.138, .007), (.095, .010)], seda, n=110, deforma=lambda q, a, v: Vector((q.x * .92, q.y * 1.1, q.z + (.030 * max(0, (q.xy.length - .092) / .048) ** 1.6 * C(a) ** 2)))), torno([(.0855, .012), (.0865, .016), (.0858, .046), (.0845, .050)], cinta, n=90, deforma=lambda q, a, v: Vector((q.x * .92, q.y * 1.1, q.z)))]
    g = grupo(o, (.01, -.02, h + .004), (0, 0, 62)); g.scale = (1.22,) * 3
    return dict(luz=(.9, -.7, .7), color='#c9ffd9', fuerza=1.5, ambiente=.5, azul='#ffc37a', giro=28)

def velero():
    """El grito: una maqueta de los barquitos que hay parados en el fiordo."""
    d = barca(); palo = madera('#8a5a34', '#573520', 'Z', 8); lona = tela('#ead9b4', 1, .4, 200); cabo = material('#6a4a2c', .8)
    tubo([(.16, 0, .20), (.16, 0, 1.62)], lambda t: .019 - .009 * t, palo); tubo([(.13, 0, .58), (-.72, -.05, .62)], .012, palo); tubo([(.17, 0, 1.30), (-.42, -.03, 1.50)], .009, palo); tubo([(.98, 0, .55), (1.30, 0, .66)], .012, palo)
    def vela(a, b, c, e, panza): return superficie(lambda u, v: (Vector(a).lerp(Vector(b), u)).lerp(Vector(e).lerp(Vector(c), u), v) + Vector((0, -panza * S(u * PI) * S(v * PI) ** .8, .006 * S(u * 30) * S(v * PI))), 40, 40, lona, cerrada=False, grosor=.003)
    vela((.14, 0, .62), (-.70, -.05, .655), (-.40, -.03, 1.47), (.14, 0, 1.28), .11); vela((1.24, 0, .68), (.26, -.03, .60), (.19, 0, 1.52), (.17, 0, 1.54), .09)
    tubo([(.16, 0, 1.60), (1.30, 0, .66)], .003, cabo); [tubo([(.16, 0, 1.45), (.0, y, .50)], .003, cabo) for y in (-.30, .30)]
    return {**d, 'luz': (-1, -.7, .8), 'color': '#ffb27a', 'fuerza': 1.9, 'ambiente': .5, 'giro': -16}

def fieltro():
    """Los jugadores de cartas: uno de sus sombreros de fieltro en una banqueta de taberna, con dos naipes y la botella al lado."""
    z = taburete(madera('#8d5a32', '#4f2d17', 'Z', 7, .6, .1), .40, .19); lana = material('#6e4a2b', .92, relieve=('ruido', 130, .35, 0)); cinta = tela('#2a1a12', 1, .0, 260); carta = material('#f3ead2', .5); rojo = material('#b3261e', .5)
    def forma(q, a, v):
        r = q.xy.length; ala = max(0, (r - .100) / .075); copa = max(0, (q.z - .07) / .07); p = Vector((q.x * .93, q.y * 1.13, q.z)); p.z += ala ** 1.5 * (.030 * C(a) ** 2 - .012 * S(a) ** 2 + .004 * S(a * 5)) - .034 * copa * math.exp(-(p.x / .026) ** 2) * (1 if r < .085 else .4)
        p.x *= 1 - .16 * copa * max(0, -S(a)) ** 2; return p
    o = [torno([(0, .142), (.040, .143), (.066, .136), (.083, .115), (.090, .07), (.095, .025), (.100, .010), (.112, .005), (.150, .006), (.174, .010), (.178, .014)], lana, n=150, deforma=forma, grosor=.005), torno([(.0985, .013), (.0985, .018), (.0955, .044), (.0935, .047)], cinta, n=100, deforma=lambda q, a, v: Vector((q.x * .95, q.y * 1.145, q.z)))]
    g = grupo(o, (-.015, .03, z + .004), (0, 0, 64)); g.scale = (1.15,) * 3
    for k, (x, y, a) in enumerate(((.075, -.135, .5), (.03, -.150, .15))):
        c = grupo([caja((.050, .076, .0012), (0, 0, 0), carta, .0004), malla([(0, .014, .0012), (.009, 0, .0012), (0, -.014, .0012), (-.009, 0, .0012)], [(0, 1, 2, 3)], rojo, False)], (x, y, z + .002 + .0015 * k)); c.rotation_euler = (0, 0, a)
    vino((.285, -.02, 0), 1.12)
    return dict(luz=(-.35, -.7, 1.5), color='#ffc67c', fuerza=1.9, ambiente=.42, azul='#c98a58', giro=-6)

def mangos():
    """¿De dónde venimos?: la fruta que coge la figura de en medio, en un cuenco de madera de la isla."""
    palo = madera('#7c4a28', '#42230f', 'X', 6, .35, .5); rabo = material('#4a3420', .8); hoja = material('#2f6a3c', .4, capa=.4); piel = material('#e9a12c', .32, capa=.35); n, l, p = nodos(piel); co = n.new('ShaderNodeTexCoord'); r = n.new('ShaderNodeTexNoise'); r.inputs['Scale'].default_value = 5; v = rampa(n, (.36, '#6f8f34'), (.47, '#eab136'), (.58, '#e88a2a'), (.70, '#c63a24')); l.new(co.outputs['Object'], r.inputs['Vector']); l.new(r.outputs['Fac'], v.inputs['Fac']); l.new(v.outputs['Color'], p.inputs['Base Color'])
    def borde(q, a, v): return Vector((q.x * 1.45, q.y * .92, q.z + .075 * max(0, (q.z - .05) / .12) * C(a) ** 4))
    torno([(0, .035), (.12, .035), (.20, .07), (.245, .135), (.262, .175), (.256, .180), (.238, .172), (.215, .125), (.15, .072), (0, .062)], palo, n=140, deforma=borde)
    for x, y in ((-.16, -.07), (.16, -.07), (-.16, .09), (.16, .09)): tubo([(x, y, .06), (x * 1.06, y * 1.1, 0)], .017, palo)
    for k, (x, y, z, a, b) in enumerate([(-.19, -.02, .145, .4, .2), (-.06, -.07, .135, 2.6, -.1), (.08, -.07, .140, .9, .1), (.20, .0, .150, 2.2, .2), (-.08, .08, .145, 1.5, 0), (.10, .07, .150, .2, .1), (-.10, -.01, .225, 1.1, .3), (.05, -.01, .232, 2.5, -.2), (.44, -.17, .063, 2.7, 0)]):
        def f(u, v, k=k): t = v * PI; s = .064 * (1 + .05 * S(k)); q = S(t) ** .92; return Vector((s * 1.38 * C(t), s * q * C(u * 2 * PI) * (1 + .16 * C(t)) + .012 * C(t) ** 2, s * .98 * q * S(u * 2 * PI) * (1 + .16 * C(t))))
        grupo([superficie(f, 48, 36, piel), tubo([(.085, .012, 0), (.100, .014, .008)], .0042, rabo)], (x, y, z)).rotation_euler = (b, -b, a)
    for en, d in (((.44, -.12, .05), (.6, .5, .25)), ((-.14, .05, .24), (-.9, -.2, .5)), ((.02, .05, .25), (.3, .8, .7)), ((.30, .02, .17), (1, -.3, .2))): hoja_ancha(en, d, .21, .055, hoja, .45)
    return dict(luz=(-.7, -.7, 1.0), color='#ffdf9a', fuerza=1.5, ambiente=.5, azul='#7fa4d8', giro=-8)

def prado():
    """El beso: las flores del prado en el que se arrodillan, en un jarrón dorado."""
    oro = material('#dcae45', .24, 1, relieve=('ruido', 50, .25, 0)); negro = material('#15120e', .35, capa=.5); verde = material('#4f7f3a', .55); centro = material('#f4cf4a', .6); tonos = [tela(c, 1, .35, 200) for c in ('#8f6fd0', '#f0a33a', '#4f74c8', '#e8708a', '#f6e27a', '#b25bb0', '#fff3dc')]
    torno([(0, 0), (.065, 0), (.070, .008), (.072, .03), (.082, .15), (.086, .235), (.075, .275), (.052, .30), (.050, .325), (.062, .345), (.056, .345), (.044, .32)], oro, n=100)
    for k in range(3):
        for i in range(12):
            a = (i + .5 * (k % 2)) / 12 * 2 * PI; z = .065 + k * .062; r = float(np.interp(z, [.03, .15, .235], [.072, .082, .086])); m = negro if (i + k) % 3 else tonos[(i + k) % 7]; c = caja((.022, .004, .034), polar(r, a, z), m, .0015, (0, 0, a + PI / 2))
    for k in range(40):
        t = math.sqrt((k + .5) / 40); a = k * 2.4; r = .21 * t; h = .66 - .23 * t * t + .05 * azar.random(); d = (t * C(a), t * S(a), 1.1 - .6 * t); p = Vector(polar(r, a, h)); tubo([(r * .1 * C(a), r * .1 * S(a), .32), (r * .5 * C(a), r * .5 * S(a), .32 + (h - .32) * .62), p], .0028, verde); mira(grupo(florecilla(tonos[k % 7], centro, .034 + .014 * azar.random(), 5 + k % 3)), d, p)
    for k in range(46): a = k * 2.1; t = azar.random(); hoja_ancha(polar(.05 + .10 * t, a, .40 + .16 * t), (C(a), S(a), .9), .11, .022, verde, .6)
    return dict(luz=(-.4, -.8, 1.3), color='#ffe08e', fuerza=1.7, ambiente=.5, azul='#d9b25a', giro=8)

def cafe():
    """Terraza de café por la noche: uno de sus veladores, con el café servido y un vaso."""
    velador(); loza = material('#f6f4ee', .12, capa=.8); negro = material('#1c0d06', .05, capa=1); filo = material('#33508c', .25, capa=.5); plata = material('#c9ccd2', .16, 1); licor = material('#d98a1c', .03, alfa=.85, capa=1)
    o = [torno([(0, .004), (.045, .004), (.050, .0), (.056, .003), (.085, .014), (.088, .018), (.083, .018), (.05, .008), (0, .009)], loza, n=90), tubo([polar(.0865, a, .0175) for a in np.linspace(0, 2 * PI, 40)[:-1]], .0016, filo, cerrado=True), torno([(0, .012), (.024, .010), (.027, .012), (.029, .018), (.046, .045), (.052, .078), (.0535, .084), (.0505, .083), (.044, .047), (0, .026)], loza, n=90), tubo([polar(.0528, a, .0835) for a in np.linspace(0, 2 * PI, 40)[:-1]], .0015, filo, cerrado=True), torno([(0, .074), (.0495, .074)], negro, n=60), tubo([(.049, 0, .070), (.072, 0, .074), (.080, 0, .055), (.066, 0, .034), (.040, 0, .034)], .0050, loza), tubo([(-.02, -.066, .020), (.035, -.064, .020)], .0024, plata), esfera(.0105, (.046, -.064, .020), plata, (1.5, 1, .4))]
    g = grupo(o, (-.085, -.06, .62), (0, 0, -24)); g.scale = (1.28,) * 3
    grupo([torno([(0, .012), (.032, .006), (.034, 0), (.036, .004), (.043, .13), (.0415, .13), (.034, .018), (0, .018)], vidrio(), n=72), torno([(0, .019), (.0335, .019), (.0385, .082), (0, .082)], licor, n=60)], (.105, .055, .62)).scale = (1.12,) * 3
    return dict(luz=(-1, -.6, .7), color='#ffcf5e', fuerza=1.9, ambiente=.5, azul='#7f9df0', giro=14)

def silla():
    """El dormitorio: su silla de paja, pintada de amarillo."""
    palo = pintado('#dfae3a', '#9a6a24', .28, .5, 6); paja = material('#d8b55c', .85, relieve=('ruido', 90, .7, 0)); h, a, b = .44, .19, .17
    for s in (-1, 1): tubo([(s * (a + .012), -b - .012, 0), (s * a, -b, h + .022)], .019, palo, 18); tubo([(s * (a - .005), b + .03, 0), (s * (a - .02), b, h), (s * (a - .005), b + .045, .93)], .019, palo, 18); esfera(.021, (s * (a - .005), b + .046, .935), palo)
    for z in (.13, .26): tubo([(-a, -b, z), (a, -b, z)], .0105, palo); [tubo([(s * a, -b, z + .035), (s * (a - .01), b + .01, z + .035)], .0105, palo) for s in (-1, 1)]
    tubo([(-a, b + .01, .20), (a, b + .01, .20)], .0105, palo)
    for z in (.57, .70, .83): y = b + .045 * (z - h) / .49; superficie(lambda u, v: Vector(((u - .5) * 2 * (a - .018), y + .018 * S(u * PI), z + (v - .5) * (.046 + .016 * S(u * PI)))), 24, 5, palo, cerrada=False, grosor=.014)
    def asiento(u, v):
        x, y = (u - .5) * 2, (v - .5) * 2; q = max(abs(x), abs(y)); junta = min(1, abs(abs(x) - abs(y)) * 22); return Vector((x * (a + .012 - .016 * v), y * (b + .012), h + .012 + .0055 * abs(S(q * 34)) * junta - .004 * (1 - junta) - .016 * (1 - q * q) - (.022 * max(0, q - .93) / .07)))
    superficie(asiento, 150, 150, paja, cerrada=False, grosor=.026)
    return dict(luz=(-1, -.6, 1.0), color='#fdf8e0', fuerza=1.5, ambiente=.65, azul='#b9cdf0', giro=-26)

def joyero():
    """Adele Bloch-Bauer: un joyero con las teselas de su vestido y un collar de perlas."""
    z = taburete(pintado('#c0923c', '#6a4717', .25, .3, 8), .36, .21, 4); oro = material('#dcae45', .22, 1, relieve=('ruido', 40, .25, 0)); negro = material('#141210', .3, capa=.6); blanco = material('#f2ead6', .3, capa=.6); azul = material('#2d4fa0', .2, capa=.8); rojo = material('#b5382a', .25, capa=.8); seda = tela('#7c1f2c', 1, .1, 200); perla = material('#f6efe4', .16, capa=1)
    L, A, H = .27, .18, .115; o = [caja((L, .012, H), (0, s * A / 2, H / 2), oro, .003) for s in (-1, 1)] + [caja((.012, A, H), (s * L / 2, 0, H / 2), oro, .003) for s in (-1, 1)] + [caja((L, A, .012), (0, 0, .006), oro), caja((L - .01, A - .01, .05), (0, 0, .045), seda, .012)]
    teselas = [negro, blanco, oro, azul, negro, blanco, rojo, negro, oro, blanco]
    for i in range(12):
        for j in range(4):
            k = int(azar.integers(10)); o.append(caja((.0175, .005, .0215), (-L / 2 + .0225 + i * .0205, -A / 2 - .007, .017 + j * .0265), teselas[k], .0015))
    for i in range(8):
        for j in range(4): o += [caja((.005, .0175, .0215), (s * (L / 2 + .007), -A / 2 + .020 + i * .020, .017 + j * .0265), teselas[int(azar.integers(10))], .0015) for s in (-1, 1)]
    def tapa(u, v): a = (v - .5) * PI; return Vector(((u - .5) * L, A / 2 + A / 2 * S(a) - A / 2 + 0, .055 * C(a)))
    t = grupo([superficie(lambda u, v: tapa(u, v) + Vector((0, 0, .004)), 30, 24, oro, cerrada=False, grosor=.008), superficie(lambda u, v: tapa(u, v) * .97, 30, 24, seda, cerrada=False)] + [malla([(s * L / 2, (v - .5) * 0 + A / 2 * S((v - .5) * PI), .055 * C((v - .5) * PI)) for v in np.linspace(0, 1, 17)], [tuple(range(17))], oro, False) for s in (-1, 1)], (0, A / 2 + .035, H + .078)); t.rotation_euler = (math.radians(-78), 0, 0); o.append(t)
    hilo = [Vector(q) for q in [(-.09, .03, .085), (-.05, -.03, .095), (.0, .02, .09), (.05, -.02, .098), (.065, -.085, .125), (.07, -.108, .09), (.075, -.112, .03), (.10, -.135, .007), (.05, -.165, .007), (.0, -.145, .007), (.03, -.118, .007)]]; largo = [0]
    for p, q in zip(hilo, hilo[1:]): largo.append(largo[-1] + (q - p).length)
    for s in np.arange(0, largo[-1], .0135): o.append(esfera(.0068, [float(np.interp(s, largo, [q[i] for q in hilo])) for i in range(3)], perla))
    g = grupo(o, (0, .01, z)); g.scale = (1.12,) * 3
    return dict(luz=(-.3, -.9, 1.3), color='#ffe09a', fuerza=1.7, ambiente=.5, azul='#e0b866', giro=-16)

def mandolina():
    """La gitana dormida: su mandolina, apoyada en el cántaro de barro."""
    barro = material('#a8543a', .6, capa=.1, relieve=('ruido', 10, .2, 0)); tapa = madera('#d9b07a', '#b5824a', 'Z', 5, .35, .5); caoba = madera('#6e3a22', '#3b1a0e', 'Z', 6, .28, .7); negro = material('#14100e', .4); marfil = material('#efe2c6', .3, capa=.5); cuerda = material('#d8d2c2', .3, 1); laton = material('#c99d4f', .25, 1)
    torno([(0, 0), (.072, 0), (.078, .008), (.118, .09), (.142, .19), (.138, .27), (.100, .36), (.058, .42), (.044, .47), (.045, .54), (.060, .585), (.070, .60), (.064, .604), (.040, .57), (.036, .5)], barro, n=110).location = (.14, .12, 0)
    def contorno(t): return .158 * S(PI * t ** .78) ** .82  # medio ancho de la caja, de abajo (0) a donde nace el mástil (1)
    def atras(u, v): w = max(.004, contorno(.01 + .98 * v)); a = PI * u; return Vector((w * C(a), .135 * S(PI * v ** .8) ** .7 * S(a), .40 * v))
    o = [superficie(atras, 48, 44, caoba, cerrada=False), superficie(lambda u, v: Vector(((u - .5) * 2 * max(.004, contorno(.01 + .98 * v)), -.003, .40 * v)), 24, 60, tapa, cerrada=False, grosor=.005)] + [tubo([(s * max(.004, contorno(.01 + .98 * v)), -.006, .40 * v) for v in np.linspace(0, 1, 24)], .0042, negro) for s in (-1, 1)]
    boca = torno([(0, .0), (.040, .0)], negro, n=60); boca.rotation_euler = (PI / 2, 0, 0); boca.location = (0, -.0075, .235); aro = tubo([(.044 * C(a), -.008, .235 + .044 * S(a)) for a in np.linspace(0, 2 * PI, 40)[:-1]], .0036, marfil, cerrado=True)
    o += [boca, aro, caja((.040, .024, .33), (0, .004, .52), caoba, .006), caja((.036, .007, .40), (0, -.011, .485), negro, .002), caja((.062, .018, .13), (0, .018, .745), caoba, .006, (-.22, 0, 0)), caja((.074, .012, .010), (0, -.010, .115), negro, .002)] + [caja((.034, .002, .0025), (0, -.0155, z), laton, .0005) for z in np.linspace(.33, .66, 9)] + [tubo([(x * 1.5, -.018, .115), (x, -.0185, .69)], .0011, cuerda) for x in (-.012, -.004, .004, .012)]
    for s in (-1, 1): o += [tubo([(s * .03, .018 + .01, .705 + i * .035), (s * .052, .018 + .01, .705 + i * .035)], .0038, marfil) for i in range(3)]
    g = grupo(o, (-.15, -.10, .012)); g.rotation_euler = (math.radians(-13), math.radians(17), math.radians(10)); g.scale = (1.06,) * 3
    return dict(luz=(.5, -.7, 1.3), color='#e3ecff', fuerza=1.5, ambiente=.55, azul='#93a9d8', giro=0)


objetos.OBJETOS = {f.__name__: f for f in (cesta, ramo, nenufar, urna, pino, girasoles, cipres, chistera, velero, fieltro, mangos, prado, cafe, silla, joyero, mandolina)}
if __name__ == '__main__':
    pide = [x for x in sys.argv[1:] if not x.isdigit()]; n = [int(x) for x in sys.argv[1:] if x.isdigit()]
    for k in pide or objetos.OBJETOS: retratar(k, *n)
    if not pide: reteñir('sombrilla', 'sombrilla-roja', (96, 20, 18), (244, 118, 78))
