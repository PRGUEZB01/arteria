"""
Don Víctor Quintanar, dibujado a tinta. `python victor.py CARPETA SALIDA` deja sus piezas por separado (cuerpo, brazos, cabeza,
ojos, cejas y tres bocas) y sus medidas en victor.json: así puede respirar, parpadear y hablar.
Las medidas son puntos del lienzo del bar (2800 x 2350), contados desde ORIGEN. Usa el Chromium de Playwright para pintar.
"""
import sys, json, os, math
import numpy as np

ORIGEN = (950, 560); CAJA = (900, 900)
INK = '#2b130a'
rng = np.random.default_rng(3)


def curva(pts, cerrada=False, n=14):
    """Pasa suave por los puntos. Un tercer número a 1 marca una esquina."""
    p = [np.array(q[:2], float) for q in pts]; e = [len(q) > 2 for q in pts]; m = len(p); fuera = []
    for i in range(m if cerrada else m - 1):
        a, b = p[i], p[(i + 1) % m]; a0 = p[i - 1] if (cerrada or i) else a; b1 = p[(i + 2) % m] if (cerrada or i + 2 < m) else b
        L = np.linalg.norm(b - a); ta = (b - a) if e[i] else (b - a0); tb = (b - a) if e[(i + 1) % m] else (b1 - a)
        ta = ta / max(np.linalg.norm(ta), 1e-6) * L; tb = tb / max(np.linalg.norm(tb), 1e-6) * L; t = np.linspace(0, 1, n, endpoint=False)[:, None]
        fuera.append((2 * t ** 3 - 3 * t ** 2 + 1) * a + (t ** 3 - 2 * t ** 2 + t) * ta + (-2 * t ** 3 + 3 * t ** 2) * b + (t ** 3 - t ** 2) * tb)
    q = np.concatenate(fuera); return q if cerrada else np.vstack([q, p[-1]])


def d(q, cierra=True): return 'M' + 'L'.join(f'{x:.1f} {y:.1f}' for x, y in q) + ('Z' if cierra else '')


def trazo(q, g=7., cerrada=False, punta=True, color=INK):
    """Línea de tinta: más gruesa donde cae la sombra (abajo a la derecha) y afilada en las puntas."""
    if cerrada: q = np.vstack([q, q[:2]])
    t = np.gradient(q, axis=0); t /= np.maximum(np.linalg.norm(t, axis=1), 1e-6)[:, None]; nn = np.stack([-t[:, 1], t[:, 0]], 1)
    s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(q, axis=0), axis=1))]; f = rng.uniform(0, 6, 3)
    w = g * (.80 + .22 * np.abs(t @ np.array([.7, -.7])) + .13 * np.sin(s / 47 + f[0]) + .07 * np.sin(s / 17 + f[1]))
    if punta and not cerrada: k = np.minimum(s, s[-1] - s) / max(min(s[-1] * .35, 46), 1); w = w * np.clip(k, .12, 1) ** .7
    return f'<path d="{d(np.vstack([q + nn * w[:, None] / 2, (q - nn * w[:, None] / 2)[::-1]]))}" fill="{color}"/>'


class Hoja:
    def __init__(s): s.t = []; s.n = 0
    def __iadd__(s, x): s.t.append(x); return s
    def forma(s, pts, base, sombra=None, luz=None, g=7., mueve=(-15, -11), cerrada=True, dentro='', suelta=False):
        """Relleno plano, sombra en media luna por la derecha y contorno. `dentro` se recorta con la forma."""
        q = curva(pts, True) if not suelta else pts; s.n += 1; i = f'f{id(s) % 9999}_{s.n}'
        s.t.append(f'<clipPath id="{i}"><path d="{d(q)}"/></clipPath><path d="{d(q)}" fill="{sombra or base}"/><g clip-path="url(#{i})">')
        if sombra: s.t.append(f'<path d="{d(q + np.array(mueve))}" fill="{base}"/>')
        s.t.append(dentro + '</g>' + (trazo(q, g, True) if g else '')); return q
    def linea(s, pts, g=5., color=INK): s.t.append(trazo(curva(pts), g, color=color))


def L(pts, g=5., color=INK): return trazo(curva(pts), g, color=color)
def F(pts, c, o=1.): return f'<path d="{d(curva(pts, True))}" fill="{c}" opacity="{o}"/>'
def ESP(pts): return [(900 - x, *r) for x, *r in pts][::-1]


PIEL, PIEL_S, RUBOR = '#f0b98a', '#d18e60', '#e2825a'
BLANCO, BLANCO_S = '#f8ecd0', '#cfb68c'
CAMISA, CAMISA_S = '#f4e6c6', '#cbb086'
VERDE, VERDE_S, VERDE_L = '#4d6a52', '#324a3a', '#6c8a68'
OCRE, OCRE_S = '#e0a03a', '#a96a1c'
LOZA, LOZA_S = '#fbf0d6', '#d6bd92'


def cuerpo():
    h = Hoja(); h.forma([(384, 370), (384, 470), (450, 500), (516, 470), (516, 370)], PIEL_S, '#a9683f', g=6)
    # Manga y tronco de camisa.
    h.forma([(330, 462), (262, 492), (212, 560), (176, 660), (160, 760), (186, 822), (246, 836), (300, 800), (330, 700)], CAMISA, CAMISA_S, dentro=L([(214, 640), (236, 664), (268, 672)], 4) + L([(196, 748), (226, 758), (262, 748)], 4) + L([(204, 790), (232, 794), (258, 784)], 3.5))
    h.forma(ESP([(330, 462), (262, 492), (212, 560), (176, 660), (160, 760), (186, 822), (246, 836), (300, 800), (330, 700)]), CAMISA, CAMISA_S, dentro=L([(686, 640), (664, 664), (632, 672)], 4) + L([(704, 748), (674, 758), (638, 748)], 4))
    h.forma([(352, 440), (300, 474), (276, 560), (268, 700), (262, 900, 1), (638, 900, 1), (632, 700), (624, 560), (600, 474), (548, 440), (450, 428)], CAMISA, CAMISA_S, mueve=(-22, -4), dentro=L([(450, 520), (449, 600), (450, 640)], 3.5) + L([(398, 520), (404, 566), (418, 604)], 3) + L([(500, 520), (494, 566), (482, 604)], 3))
    # Chaleco, con cuello vuelto, botones y leontina.
    rayas = ''.join(f'<path d="M{x} 430L{x - 6} 900" stroke="{VERDE_L}" stroke-width="3" opacity=".38"/>' for x in range(250, 660, 24))
    izq = [(338, 446), (296, 474), (292, 560), (272, 660), (262, 780), (256, 902, 1), (452, 902, 1), (452, 660, 1), (404, 560), (366, 474)]
    der = [(562, 446), (604, 474), (608, 560), (628, 660), (638, 780), (644, 902, 1), (446, 902, 1), (446, 660, 1), (496, 560), (534, 474)]
    h.forma(der, VERDE, VERDE_S, mueve=(-26, -4), dentro=rayas + L([(620, 700), (590, 712), (566, 708)], 4)); h.forma(izq, VERDE, VERDE_S, mueve=(-12, -8), dentro=rayas + L([(276, 706), (306, 716), (330, 710)], 4))
    h.forma([(340, 444, 1), (322, 492), (346, 560, 1), (374, 566, 1), (372, 600), (450, 676, 1), (410, 570), (368, 470, 1)], VERDE_L, VERDE, g=6)
    h.forma([(560, 444, 1), (578, 492), (554, 560, 1), (526, 566, 1), (528, 600), (450, 676, 1), (490, 570), (532, 470, 1)], VERDE_L, VERDE_S, g=6)
    for y in (706, 768, 830): h.forma([(438, y), (426, y - 12), (438, y - 24), (450, y - 12)], '#efc25c', OCRE_S, g=4.5, mueve=(-5, -4))
    h += '<path d="M428 712C400 770 350 780 316 752" fill="none" stroke="#2b130a" stroke-width="9"/><path d="M428 712C400 770 350 780 316 752" fill="none" stroke="#f0c45e" stroke-width="5" stroke-dasharray="9 3"/>'
    h.forma([(292, 742, 1), (350, 748, 1), (348, 760, 1), (291, 754, 1)], VERDE_L, VERDE, g=5)
    # Ligas de las mangas.
    for q in ([(196, 604), (226, 626), (262, 640)], [(704, 604), (674, 626), (638, 640)]): h += trazo(curva(q), 15, punta=False) + trazo(curva(q), 6, punta=False, color='#8c4a2a')
    # Cuello de pajarita y corbata de lazo.
    h.forma([(366, 410), (360, 452), (396, 492, 1), (440, 462, 1), (440, 420)], BLANCO, BLANCO_S, g=6); h.forma([(534, 410), (540, 452), (504, 492, 1), (460, 462, 1), (460, 420)], BLANCO, BLANCO_S, g=6)
    h.forma([(446, 470, 1), (410, 446), (372, 446), (362, 474), (372, 502), (410, 502)], OCRE, OCRE_S, g=6.5, dentro=L([(436, 472), (410, 468), (392, 470)], 4) + L([(436, 480), (414, 486)], 3.5))
    h.forma([(454, 470, 1), (490, 446), (528, 446), (538, 474), (528, 502), (490, 502)], OCRE, OCRE_S, g=6.5, dentro=L([(464, 472), (490, 468), (508, 470)], 4) + L([(464, 480), (486, 486)], 3.5))
    h.forma([(434, 460), (450, 454), (466, 460), (468, 486), (450, 494), (432, 486)], OCRE, OCRE_S, g=6)
    return h


def brazo_taza():
    """El que sujeta la taza: antebrazo, puño y mano."""
    h = Hoja()
    h.forma([(166, 716), (152, 776), (168, 828), (214, 850), (270, 824), (344, 764), (330, 704), (268, 712), (212, 700)], CAMISA, CAMISA_S, mueve=(-8, -15), dentro=L([(204, 742), (226, 770), (220, 800)], 4) + L([(262, 730), (276, 752), (272, 778)], 4))
    h.forma([(318, 694, 1), (352, 690, 1), (372, 762, 1), (336, 774, 1)], BLANCO, BLANCO_S, g=6.5); h += '<circle cx="348" cy="748" r="6" fill="#f0c45e" stroke="#2b130a" stroke-width="3.5"/>'
    # La taza, boca arriba, y la mano que la abraza.
    h.forma([(392, 664, 1), (396, 712), (418, 752), (462, 752), (486, 712), (490, 664, 1)], LOZA, LOZA_S, mueve=(-14, -4), dentro=f'<path d="M392 688Q441 702 490 688" stroke="{OCRE}" stroke-width="7" fill="none"/>')
    h.forma([(392, 664), (441, 650), (490, 664), (441, 680)], '#e7d2a6', '#b8996a', g=5.5, mueve=(6, 6))
    dedos = [[(356, 700), (388, 690), (424, 692), (444, 698), (446, 714), (424, 718), (384, 718)], [(356, 722), (388, 714), (428, 716), (448, 722), (449, 738), (426, 742), (384, 740)], [(360, 744), (392, 738), (424, 740), (440, 746), (440, 760), (420, 764), (388, 762)]]
    h.forma([(350, 700), (372, 682), (404, 690), (412, 730), (398, 768), (366, 770), (348, 748)], PIEL, PIEL_S, g=6.5)
    for q in dedos: h.forma(q, PIEL, PIEL_S, g=6, mueve=(-3, -7))
    h += F([(362, 706), (380, 698), (396, 708), (398, 752), (380, 762), (362, 752)], PIEL); h.forma([(352, 698), (364, 668), (384, 650), (402, 652), (402, 670), (388, 688), (378, 706)], PIEL, PIEL_S, g=6, mueve=(-6, -4))
    return h


def brazo_pano():
    """El que seca, con el paño metido en la taza. Va suelto: se mueve un poco."""
    h = Hoja()
    h.forma([(734, 716), (748, 776), (732, 828), (686, 850), (630, 822), (560, 748), (576, 690), (634, 706), (688, 700)], CAMISA, CAMISA_S, mueve=(-10, -15), dentro=L([(696, 742), (674, 770), (680, 800)], 4) + L([(638, 728), (624, 750), (630, 778)], 4))
    h.forma([(582, 682, 1), (550, 676, 1), (528, 744, 1), (562, 760, 1)], BLANCO, BLANCO_S, g=6.5)
    # Paño por detrás, que cuelga.
    h.forma([(470, 640), (520, 628), (560, 660), (566, 720), (586, 790), (578, 846), (548, 836), (526, 850), (502, 832), (478, 842), (474, 780), (486, 716)], '#fdf4de', '#d3c09a', mueve=(-12, -5), dentro=L([(512, 700), (508, 770), (502, 826)], 4.5) + L([(540, 710), (544, 780), (548, 830)], 4.5) + f'<path d="M474 806Q530 826 584 804" stroke="#b5502c" stroke-width="7" fill="none" opacity=".75"/><path d="M476 822Q530 842 582 820" stroke="#b5502c" stroke-width="3.5" fill="none" opacity=".75"/>')
    h.forma([(452, 660), (470, 626), (512, 618), (546, 640), (552, 680), (520, 700), (484, 690), (462, 682)], '#fdf4de', '#d3c09a', mueve=(-10, -8), dentro=L([(478, 640), (490, 660), (488, 684)], 4) + L([(516, 634), (520, 658), (510, 690)], 4))
    for q in ([(552, 676), (524, 662), (498, 660), (492, 674), (508, 684), (540, 696)], [(550, 700), (522, 688), (498, 686), (493, 700), (510, 710), (540, 718)], [(546, 722), (522, 712), (504, 712), (501, 725), (516, 733), (540, 738)]): h.forma(q, PIEL, PIEL_S, g=6, mueve=(-3, -6))
    h += F([(548, 682), (534, 682), (528, 722), (546, 728)], PIEL)
    return h


def cabeza():
    h = Hoja(); cx = 450
    # Pelo de detrás y orejas.
    pelo = [(330, 272), (300, 262), (276, 240), (258, 206, 1), (284, 196), (266, 172), (262, 140, 1), (288, 146), (296, 104), (324, 70), (372, 50), (420, 38), (478, 36), (530, 44), (566, 62), (596, 58, 1), (596, 86), (622, 112), (644, 132, 1), (622, 150), (622, 180), (640, 214, 1), (614, 214), (606, 246), (570, 270)]
    h.forma(pelo, BLANCO, BLANCO_S, mueve=(-14, -10), dentro=L([(306, 176), (300, 206), (310, 236)], 4) + L([(594, 176), (602, 206), (590, 236)], 4) + L([(324, 122), (318, 142), (324, 160)], 4) + L([(578, 122), (584, 142), (576, 162)], 4))
    for lado in (0, 1):
        o = [(324, 214), (298, 200), (276, 218), (278, 256), (300, 284), (326, 276)]; i1 = [(312, 226), (296, 222), (292, 244), (306, 262)]
        if lado: o, i1 = ESP(o), ESP(i1)
        h.forma(o, PIEL, PIEL_S, g=6.5, dentro=F([(300, 232), (312, 240), (306, 262), (294, 250)] if not lado else ESP([(300, 232), (312, 240), (306, 262), (294, 250)]), RUBOR, .5)); h.linea(i1, 4.5)
    # Cara: frente ancha y despejada.
    cara = [(326, 300), (316, 220), (320, 158), (350, 106), (404, 80), (450, 76), (496, 80), (550, 106), (580, 158), (584, 220), (574, 300), (540, 372), (450, 400), (360, 372)]
    mof = ''.join(f'<ellipse cx="{x}" cy="288" rx="36" ry="24" fill="{RUBOR}" opacity=".55"/>' for x in (366, 534)) + ''.join(L(q, 3.2, '#b5603a') for q in ([(346, 294), (356, 282)], [(360, 298), (372, 284)], [(376, 298), (386, 286)], [(514, 298), (524, 286)], [(530, 298), (541, 284)], [(546, 294), (555, 282)]))
    arr = L([(398, 118), (450, 110), (502, 119)], 4) + L([(412, 136), (450, 130), (488, 137)], 3.5) + ''.join(L(q, 4) for q in ([(338, 224), (326, 216)], [(338, 236), (324, 236)], [(340, 248), (328, 256)], [(562, 224), (574, 216)], [(562, 236), (576, 236)], [(560, 248), (572, 256)]))
    h.forma(cara, PIEL, PIEL_S, mueve=(-20, -6), dentro=mof + arr)
    # Mechón peinado de lado sobre la frente.
    h.forma([(336, 150), (346, 104), (386, 68), (450, 56), (518, 66), (560, 104), (566, 150), (546, 122), (506, 100), (462, 98), (410, 92), (366, 116)], BLANCO, BLANCO_S, g=6.5, mueve=(-4, -9), dentro=L([(378, 98), (430, 78), (486, 82)], 4) + L([(500, 86), (532, 100), (552, 124)], 4))
    return h


def ojos(como):
    h = Hoja()
    for x, s in ((400, 1), (500, -1)):
        if como == 'abiertos':
            h += f'<ellipse cx="{x + 4 * s}" cy="231" rx="11" ry="15.5" fill="{INK}"/><ellipse cx="{x + 4 * s - 3.5}" cy="225" rx="3.8" ry="5" fill="#fff6e0"/>'
            h += F([(x - 27, 259), (x - 14, 249), (x + 2, 245), (x + 17, 249), (x + 28, 259), (x + 14, 266), (x - 14, 266)], '#f0b98a'); h.linea([(x - 25, 256), (x - 12, 248), (x + 2, 245), (x + 15, 248), (x + 26, 256)], 5); h.linea([(x - 24, 219), (x - 8, 209), (x + 10, 209), (x + 24, 219)], 4.2)
        else:
            h.linea([(x - 22, 243), (x + 1, 226), (x + 23, 243)], 8.5); h.linea([(x - 16, 256), (x, 261), (x + 16, 256)], 3.6)
    return h


def gafas():
    """Quevedos: dos cristales redondos sujetos a la nariz, y la nariz."""
    h = Hoja()
    for x in (400, 500): h += f'<circle cx="{x}" cy="234" r="38" fill="#fff6dc" opacity=".20"/><path d="M{x - 24} 218L{x - 6} 204" stroke="#fffbea" stroke-width="6" stroke-linecap="round" opacity=".75"/><circle cx="{x}" cy="234" r="38" fill="none" stroke="{INK}" stroke-width="12"/><circle cx="{x}" cy="234" r="38" fill="none" stroke="#e6b04a" stroke-width="5.5"/>'
    h += f'<path d="M432 214Q450 196 468 214" fill="none" stroke="{INK}" stroke-width="12"/><path d="M432 214Q450 196 468 214" fill="none" stroke="#e6b04a" stroke-width="5.5"/>'
    h += '<path d="M538 240C566 262 590 290 588 340C586 400 606 430 604 470" fill="none" stroke="#2b130a" stroke-width="4"/>'
    h.forma([(437, 226), (430, 256), (412, 284), (416, 308), (436, 312), (450, 318), (466, 312), (486, 308), (489, 282), (470, 256), (463, 226)], '#eda87a', '#c9764c', g=7, mueve=(-11, -7), dentro=f'<ellipse cx="446" cy="294" rx="26" ry="16" fill="{RUBOR}" opacity=".6"/><ellipse cx="436" cy="276" rx="7" ry="10" fill="#ffe0bd" opacity=".9"/>')
    h += F([(436, 214), (464, 214), (466, 240), (434, 240)], '#eda87a') + L([(434, 246), (430, 262)], 5) + L([(466, 246), (470, 262)], 5); h.linea([(428, 304), (436, 300)], 4.5); h.linea([(464, 301), (473, 305)], 4.5)
    return h


def cejas():
    h = Hoja()
    a = [(432, 186), (424, 164), (398, 150), (366, 152), (338, 170), (330, 188), (348, 184), (358, 194), (378, 182), (394, 190), (410, 182)]
    h.forma(a, BLANCO, BLANCO_S, g=6.5, mueve=(-5, -9), dentro=L([(360, 170), (374, 162)], 3.5) + L([(388, 168), (402, 164)], 3.5))
    h.forma(ESP(a), BLANCO, BLANCO_S, g=6.5, mueve=(-5, -9), dentro=L([(540, 170), (526, 162)], 3.5) + L([(512, 168), (498, 164)], 3.5))
    return h


def boca(b):
    """Barba, boca y bigote. `b`: 0 cerrada, 1 y 2 hablando."""
    h = Hoja(); y = (0, 13, 26)[b]
    barba = [(318, 262, 1), (330, 306), (350, 326), (392, 330), (450, 336), (508, 330), (550, 326), (570, 306), (582, 262, 1), (592, 322), (582, 378 + y * .5), (552, 424 + y * .8), (522, 446 + y), (500, 440 + y), (478, 462 + y), (450, 452 + y), (424, 463 + y), (402, 440 + y), (378, 446 + y), (348, 424 + y * .8), (318, 378 + y * .5), (308, 322)]
    mech = ''.join(L(q, 3.8) for q in ([(336, 330), (334, 360), (344, 388)], [(564, 330), (567, 360), (556, 388)], [(368, 372), (374, 398 + y), (386, 418 + y)], [(532, 372), (527, 398 + y), (514, 418 + y)], [(420, 404 + y), (424, 424 + y), (432, 440 + y)], [(478, 404 + y), (476, 424 + y), (468, 440 + y)]))
    h.forma(barba, BLANCO, BLANCO_S, mueve=(-15, -9), dentro=mech)
    if b:
        h.forma([(404, 352), (450, 346), (496, 352), (486, 372 + y), (450, 384 + y), (414, 372 + y)], '#7a2418', '#54150e', g=6, mueve=(5, 7), dentro=f'<ellipse cx="450" cy="{386 + y}" rx="30" ry="16" fill="#d9694a"/><path d="M410 350L490 350L486 360Q450 366 414 360Z" fill="#fbf0d6"/>'); h.linea([(428, 396 + y), (450, 402 + y), (472, 396 + y)], 4)
    else: h.forma([(404, 356), (450, 362), (496, 356), (482, 378), (450, 388), (418, 378)], '#7a2418', '#54150e', g=5.5, mueve=(4, 5), dentro='<path d="M404 350L496 350L488 366Q450 372 412 366Z" fill="#fbf0d6"/>'); h.linea([(432, 400), (450, 405), (468, 400)], 4)
    s = -y * .16
    big = [(450, 322 + s), (424, 312 + s), (388, 322 + s), (358, 340 + s), (326, 336 + s), (308, 314 + s), (304, 332 + s), (320, 360 + s), (354, 372 + s), (396, 366 + s), (434, 352 + s), (450, 342 + s)]
    otro = ESP(big)[:-1]
    h.forma(big[:-1] + [(450, 342 + s)] + otro[1:], BLANCO, BLANCO_S, mueve=(-3, -10), dentro=''.join(L(q, 3.8) for q in ([(420, 326 + s), (388, 338 + s), (360, 350 + s)], [(480, 326 + s), (512, 338 + s), (540, 350 + s)], [(414, 344 + s), (392, 352 + s)], [(486, 344 + s), (508, 352 + s)], [(450, 322 + s), (450, 338 + s)])))
    return h


def pintar(carpeta):
    from playwright.sync_api import sync_playwright
    os.makedirs(carpeta, exist_ok=True); W, H = CAJA; todo = {'cuerpo': cuerpo(), 'brazo-taza': brazo_taza(), 'brazo-pano': brazo_pano(), 'cabeza': cabeza(), 'ojos-abiertos': ojos('abiertos'), 'ojos-cerrados': ojos('cerrados'), 'gafas': gafas(), 'cejas': cejas(), **{f'boca-{b}': boca(b) for b in range(3)}}
    with sync_playwright() as p:
        nav = p.chromium.launch(); pag = nav.new_page(viewport={'width': W, 'height': H})
        for n, h in todo.items():
            pag.set_content(f'<body style="margin:0;background:transparent"><svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}">{"".join(h.t)}</svg>'); pag.screenshot(path=f'{carpeta}/{n}.png', omit_background=True)
        nav.close()


def acabar(carpeta, salida):
    """Recorta cada pieza a su dibujo, le da grano de papel y apunta dónde va."""
    import cv2
    r = np.random.default_rng(8); W, H = CAJA; nube = lambda e: cv2.resize(r.normal(size=(H // e + 3, W // e + 3)).astype(np.float32), (W, H), interpolation=cv2.INTER_CUBIC)
    luz = 1 + nube(90) * .022 + nube(5) * .010 + r.normal(size=(H, W)) * .014; yy, xx = np.mgrid[0:H, 0:W]
    luz *= 1.02 - .16 * np.clip((yy - 420) / 480, 0, 1) ** 1.3 - .05 * np.clip((xx - 450) / 450, 0, 1); calor = np.array([.955, .985, 1.0])   # BGR: la luz del bar es cálida
    datos = {}; os.makedirs(salida, exist_ok=True)
    from PIL import Image
    for f in sorted(os.listdir(carpeta)):
        a = cv2.imread(f'{carpeta}/{f}', cv2.IMREAD_UNCHANGED).astype(np.float32); a[..., :3] = np.clip(a[..., :3] * luz[..., None] * calor, 0, 255); ys, xs = np.where(a[..., 3] > 2)
        x0, x1, y0, y1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1; n = f[:-4]; Image.fromarray(cv2.cvtColor(a[y0:y1, x0:x1].astype(np.uint8), cv2.COLOR_BGRA2RGBA)).save(f'{salida}/victor-{n}.webp', quality=88, method=6)
        datos[n] = [int(ORIGEN[0] + x0), int(ORIGEN[1] + y0), int(x1 - x0), int(y1 - y0)]
    json.dump(datos, open(f'{salida}/victor.json', 'w'))


if __name__ == '__main__': pintar(sys.argv[1]); acabar(sys.argv[1], sys.argv[2])
