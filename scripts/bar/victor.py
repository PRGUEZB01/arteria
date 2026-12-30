"""
Don Víctor Quintanar, dibujado a tinta. `python victor.py CARPETA SALIDA` deja sus piezas por separado (cuerpo, brazos con su manga, cabeza,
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
    # Tronco de camisa. Las mangas van enteras, de hombro a puño, con su brazo.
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
    # Cuello de pajarita y corbata de lazo.
    h.forma([(366, 410), (360, 452), (396, 492, 1), (440, 462, 1), (440, 420)], BLANCO, BLANCO_S, g=6); h.forma([(534, 410), (540, 452), (504, 492, 1), (460, 462, 1), (460, 420)], BLANCO, BLANCO_S, g=6)
    h.forma([(446, 470, 1), (410, 446), (372, 446), (362, 474), (372, 502), (410, 502)], OCRE, OCRE_S, g=6.5, dentro=L([(436, 472), (410, 468), (392, 470)], 4) + L([(436, 480), (414, 486)], 3.5))
    h.forma([(454, 470, 1), (490, 446), (528, 446), (538, 474), (528, 502), (490, 502)], OCRE, OCRE_S, g=6.5, dentro=L([(464, 472), (490, 468), (508, 470)], 4) + L([(464, 480), (486, 486)], 3.5))
    h.forma([(434, 460), (450, 454), (466, 460), (468, 486), (450, 494), (432, 486)], OCRE, OCRE_S, g=6)
    return h


MANGA = [(318, 456, 1), (290, 468), (256, 496), (222, 552), (194, 628), (176, 706), (170, 772), (184, 822), (222, 842), (268, 830), (312, 802), (352, 776, 1), (330, 708, 1), (296, 718), (272, 712), (274, 672), (284, 612), (290, 556), (296, 508)]


def manga(h, lado):
    """Una sola pieza, de hombro a puño: el codo se dobla sin cortes y las arrugas nacen de la curva."""
    e = (lambda q: q) if lado == 'izq' else ESP
    arr = [([(272, 712), (250, 722), (226, 716)], 4.5), ([(270, 700), (244, 700), (222, 688)], 3.5), ([(196, 790), (222, 800), (250, 794)], 4), ([(206, 812), (236, 820), (262, 812)], 3.2), ([(292, 730), (300, 752), (298, 776)], 3.5), ([(300, 484), (280, 512), (268, 546)], 3.5), ([(262, 508), (246, 534), (238, 560)], 3)]
    h.forma(e(MANGA), CAMISA, CAMISA_S, mueve=(-9, -13) if lado == 'izq' else (-13, -11), dentro=''.join(L(e(q), g) for q, g in arr))
    # Liga: una cinta que rodea el brazo, metida en la manga.
    a, b = curva(e([(213, 576), (242, 598), (286, 606)])), curva(e([(209, 592), (240, 615), (284, 623)])); cinta = np.vstack([a, b[::-1]])
    h += f'<path d="{d(cinta)}" fill="#8c4a2a"/>' + trazo(a, 4.5, punta=False) + trazo(b, 4.5, punta=False)
    h.forma(e([(326, 704, 1), (354, 696, 1), (378, 772, 1), (350, 784, 1)]), BLANCO, BLANCO_S, g=6, mueve=(-7, -6)); x, y = e([(359, 762)])[0]
    h += f'<circle cx="{x}" cy="{y}" r="5.5" fill="#f0c45e" stroke="{INK}" stroke-width="3.2"/>'


def mano(h, pts, rayas, nudos, luz):
    """Una mano pintada de una vez: un contorno y, dentro, las líneas que separan los dedos."""
    h.forma(pts, PIEL, PIEL_S, g=6.5, mueve=(-7, -9), dentro=luz + ''.join(L(q, 4.6) for q in rayas) + ''.join(L(q, 3, '#b5693f') for q in nudos))


TAZA = [(362, 672, 1), (365, 714), (378, 752), (400, 786, 1), (450, 786, 1), (472, 752), (485, 714), (488, 672, 1), (457, 685), (425, 689), (393, 685)]


def taza_dentro():
    """La boca de la taza. Va detrás del paño, que entra en ella."""
    h = Hoja(); h.forma([(362, 672), (380, 660), (425, 655), (470, 660), (488, 672), (470, 684), (425, 689), (380, 684)], '#d9bf8f', '#a98a5c', g=6, mueve=(5, 7)); return h


def brazo_pano():
    """El que seca. Primero el paño y encima la mano que lo sujeta. Gira un poco desde el hombro."""
    h = Hoja()
    pano_ = [(414, 690), (412, 662), (430, 630), (464, 612), (502, 614), (536, 636), (560, 676), (574, 730), (580, 790), (588, 846), (566, 838), (548, 852), (528, 838), (508, 848), (506, 800), (510, 756), (490, 722), (456, 706)]
    h.forma(pano_, '#fdf4de', '#d6c39d', g=6.5, mueve=(-11, -7), dentro=L([(432, 690), (444, 656), (474, 634)], 4) + L([(462, 700), (470, 668), (490, 648)], 4) + L([(534, 786), (534, 812), (530, 832)], 4) + L([(556, 782), (560, 810), (562, 832)], 4) + '<path d="M500 812Q546 824 592 810" stroke="#b5502c" stroke-width="6.5" fill="none" opacity=".72"/><path d="M500 825Q546 838 592 824" stroke="#b5502c" stroke-width="3" fill="none" opacity=".72"/>')
    manga(h, 'der')
    mano(h, [(556, 782, 1), (530, 790), (506, 787), (494, 777), (497, 766), (486, 758), (481, 746), (488, 736), (477, 727), (475, 714), (485, 704), (477, 694), (481, 681), (497, 676), (514, 679), (504, 666), (490, 654), (488, 641), (501, 634), (519, 643), (537, 662), (554, 684), (570, 700, 1)],
         [[(486, 704), (510, 704), (532, 700)], [(489, 736), (513, 736), (536, 731)], [(498, 766), (518, 765), (537, 760)], [(514, 679), (529, 684), (541, 693)]], [[(537, 711), (542, 719)], [(541, 741), (545, 749)]],
         '<path d="M494 686Q518 684 534 693" stroke="#fbd3a6" stroke-width="6" fill="none" stroke-linecap="round" opacity=".8"/><path d="M499 646Q508 648 516 657" stroke="#fbd3a6" stroke-width="5" fill="none" stroke-linecap="round" opacity=".8"/>')
    # El puño, otra vez por encima: la muñeca entra en él.
    q = ESP([(326, 704, 1), (354, 696, 1), (378, 772, 1), (350, 784, 1)]); h.forma(q, BLANCO, BLANCO_S, g=6, mueve=(-7, -6)); h += f'<circle cx="541" cy="762" r="5.5" fill="#f0c45e" stroke="{INK}" stroke-width="3.2"/>'
    return h


def brazo_taza():
    """El que sujeta la taza, con la mano abrazándola por delante."""
    h = Hoja(); manga(h, 'izq')
    h.forma(TAZA, LOZA, LOZA_S, g=6.5, mueve=(-13, -5), dentro=f'<path d="M363 696Q425 726 487 696" stroke="{OCRE}" stroke-width="7" fill="none"/><path d="M364 708Q425 738 486 708" stroke="{OCRE}" stroke-width="2.6" fill="none"/>')
    mano(h, [(350, 698, 1), (350, 682), (356, 662), (368, 644), (384, 638), (394, 648), (390, 664), (380, 680), (378, 692), (400, 692), (432, 694), (452, 699), (459, 710), (452, 720), (462, 729), (464, 741), (454, 750), (458, 759), (454, 770), (442, 775), (441, 784), (431, 794), (404, 797), (378, 794), (366, 786, 1)],
         [[(450, 720), (426, 720), (398, 717)], [(452, 750), (426, 750), (398, 746)], [(440, 775), (420, 775), (396, 771)], [(378, 692), (368, 698), (362, 708)]], [[(392, 700), (387, 707)], [(391, 730), (386, 737)], [(390, 757), (386, 763)]],
         '<path d="M388 704Q416 700 444 707" stroke="#fbd3a6" stroke-width="6" fill="none" stroke-linecap="round" opacity=".8"/><path d="M372 660Q374 652 382 648" stroke="#fbd3a6" stroke-width="5" fill="none" stroke-linecap="round" opacity=".8"/>')
    q = [(326, 704, 1), (354, 696, 1), (378, 772, 1), (350, 784, 1)]; h.forma(q, BLANCO, BLANCO_S, g=6, mueve=(-7, -6)); h += f'<circle cx="359" cy="762" r="5.5" fill="#f0c45e" stroke="{INK}" stroke-width="3.2"/>'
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
    os.makedirs(carpeta, exist_ok=True); W, H = CAJA; todo = {'cuerpo': cuerpo(), 'taza-dentro': taza_dentro(), 'brazo-pano': brazo_pano(), 'brazo-taza': brazo_taza(), 'cabeza': cabeza(), 'ojos-abiertos': ojos('abiertos'), 'ojos-cerrados': ojos('cerrados'), 'gafas': gafas(), 'cejas': cejas(), **{f'boca-{b}': boca(b) for b in range(3)}}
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
