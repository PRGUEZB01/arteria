"""Talla los marcos dorados: esculpe cada moldura en relieve y la ilumina con el foco de la sala, desde arriba.

Cada dibujo es un marco pequeño: cuatro esquinas y, entre ellas, un trozo de moldura que se repite hasta dar la vuelta a
la obra (ver `src/ui/molduras.ts`, donde se apunta lo que mide cada esquina). Uso, desde la carpeta del proyecto: python3 scripts/marcos.py [modelo…]
Las medidas van en gruesos de marco: 0 es el borde de fuera y 1 el que toca la obra."""
import sys
import numpy as np
from scipy.ndimage import distance_transform_edt, gaussian_filter
from PIL import Image

FINAL, CALIDAD = 108, 3          # Puntos de grueso en el dibujo y cuánto más grande se esculpe.
T = FINAL * CALIDAD
SALIDA = 'assets/ambiente/marcos/'
rosca = lambda s, p: (s + p / 2) % p - p / 2      # Distancia al centro del motivo más cercano.
suave = lambda a, b, x: np.clip((x - a) / (b - a), 0, 1) ** 2 * (3 - 2 * np.clip((x - a) / (b - a), 0, 1))
perfil = lambda d, puntos: np.interp(d, [p[0] for p in puntos], [p[1] for p in puntos])


def bloque(x, y, a, b, redondo=4.0):
    """Almohadilla abombada de lados rectos."""
    r = (np.abs(x / a) ** redondo + np.abs(y / b) ** redondo) ** (1 / redondo)
    return np.sqrt(np.clip(1 - r ** 2.6, 0, 1))


def perla(x, y, r):
    return np.sqrt(np.clip(1 - (x * x + y * y) / r ** 2, 0, 1))


def hoja(x, y, largo, ancho, lobulos=4, curva=0.0, punta=1.0):
    """Hoja de acanto que nace en (0,0) y crece hacia +x, con nervio, lóbulos y la punta vuelta hacia fuera."""
    u = np.clip(x / largo, 0, 1)
    v = y - curva * u ** 2 * largo
    borde = ancho * np.clip(np.sin(np.pi * np.clip(u, 0, 1) ** 0.72), 0, 1) ** 0.8 + 1e-4
    fase = (u * lobulos - np.abs(v) / ancho * 0.55) % 1
    borde = borde * (0.80 + 0.20 * np.sqrt(np.clip(1 - (2 * fase - 1) ** 2, 0, 1)))
    dentro = np.clip(1 - np.abs(v) / borde, 0, 1)
    alto = np.sqrt(1 - (1 - dentro) ** 2)
    surco = 0.62 + 0.38 * np.sqrt(np.clip(1 - (2 * fase - 1) ** 2, 0, 1))
    nervio = 1 - 0.42 * np.exp(-(v / (ancho * 0.10)) ** 2)
    return alto * surco * nervio * (0.62 + 0.38 * punta * suave(0.35, 0.95, u)) * ((x > 0) & (x < largo))


def flor(x, y, r, petalos=8, boton=0.27):
    """Roseta de pétalos redondos con botón en el centro."""
    d, a = np.hypot(x, y) / r, np.arctan2(y, x)
    onda = np.abs(np.cos(a * petalos / 2))
    borde = 0.74 + 0.26 * onda ** 0.7
    alto = np.sqrt(np.clip(1 - (d / borde) ** 5, 0, 1)) * (0.35 + 0.65 * onda ** 0.6) * suave(0.10, 0.62, d + 0.1)
    return np.maximum(alto * 0.8, perla(x, y, r * boton) * 1.0)


def voluta(x, y, cx, cy, r, giro, vueltas=1.6, grueso=0.055, sentido=1):
    """Tallo que se enrosca alrededor de (cx, cy), más fino hacia dentro."""
    t = np.linspace(0, 1, 260)
    ang = giro + sentido * t * vueltas * 2 * np.pi
    rad = r * (1 - t) ** 0.8 + 0.02
    alto = np.zeros_like(x)
    caja = (np.abs(x - cx) < r + grueso * 1.5) & (np.abs(y - cy) < r + grueso * 1.5)
    px, py = x[caja], y[caja]
    if not px.size:
        return alto
    h = np.zeros_like(px)
    for a, q, k in zip(ang, rad, t):
        g = grueso * (1 - 0.45 * k)
        h = np.maximum(h, np.sqrt(np.clip(1 - ((px - cx - q * np.cos(a)) ** 2 + (py - cy - q * np.sin(a)) ** 2) / g ** 2, 0, 1)))
    alto[caja] = np.maximum(h, perla(px - cx, py - cy, grueso * 1.25) * 1.15)
    return alto


def ruido(forma, sigma, semilla):
    r = gaussian_filter(np.random.default_rng(semilla).standard_normal(forma), sigma, mode='wrap')
    return r / r.std()


# ---- Modelos. Cada uno da el relieve de un lado (s, a lo largo; d, hacia la obra) y el de la esquina (x, y).

def rosetas():
    """Renacimiento: banda ancha de rombos y flores entre filetes, con bloques en el canto."""
    P, L = .82, 1.435

    def lado(s, d):
        h = perfil(d, [(0, .02), (.02, .26), (.05, .30), (.245, .30), (.262, .45), (.292, .45), (.31, .22), (.375, .16), (.395, .37), (.425, .37),
                       (.44, .23), (.80, .23), (.815, .38), (.85, .38), (.865, .20), (.885, .20), (.90, .32), (.94, .32), (1, .02)])
        b = bloque(rosca(s - L - P / 8, P / 4), d - .147, .088, .085, 3.6) * .24
        b = np.where((s < .24), 0, b)
        c = d - .62
        r = flor(rosca(s - L, P), c, .165, 4, .30) * .20
        x = np.abs(rosca(s - L - P / 2, P)); q = x + np.abs(c)
        rombo = np.maximum(np.clip(1 - np.abs(q - .160) / .024, 0, 1) ** .6 * .13, np.clip(1 - q / .118, 0, 1) ** .75 * .20)
        aspa = np.clip(1 - np.abs(np.abs(rosca(s - L - P / 4, P / 2)) - 0) / .013, 0, 1) ** .5 * .07 * (np.abs(c) < .16)
        return h + b + np.maximum.reduce([r, rombo, aspa])

    def esquina(x, y, h):
        c = np.maximum(np.abs(x - .147), np.abs(y - .147)) < .1
        h = np.where(c, .30 + bloque(x - .147, y - .147, .088, .088, 3.6) * .26, h)
        cuadro = np.maximum(np.abs(x - .62), np.abs(y - .62))
        h = np.where(cuadro < .19, .23 + flor(x - .62, y - .62, .175, 8, .26) * .24, h)
        return h
    return P, L, lado, esquina, None


def gallones():
    """Siglo XIX: grandes bloques redondeados en el canto y una media caña honda y lisa."""
    P, L = .43, 1.285

    def lado(s, d):
        t = np.clip((d - .43) / .36, 0, 1)
        cana = .20 + .44 * (1 - np.sqrt(np.clip(1 - (1 - t) ** 2, 0, 1)))
        h = perfil(d, [(0, .02), (.025, .30), (.36, .30), (.372, .60), (.392, .66), (.42, .66), (.43, .64)])
        h = np.where(d < .43, h, cana)
        h = np.where(d > .79, perfil(d, [(.79, .20), (.80, .33), (.815, .36), (.85, .36), (.862, .28), (.875, .28), (.888, .37), (.93, .37), (1, .02)]), h)
        x, c = rosca(s - L - P / 2, P), d - .195
        b = bloque(x, c, .192, .158, 3.4)
        b = b * (1 - .10 * np.exp(-((np.abs(x) - .118) / .016) ** 2) * suave(.0, .5, b))
        return h + np.where(s < .37, 0, b) * .36

    def esquina(x, y, h):
        c = np.maximum(np.abs(x - .195), np.abs(y - .195)) < .175
        return np.where(c, .30 + bloque(x - .195, y - .195, .160, .160, 3.2) * .40, h)
    return P, L, lado, esquina, None


def acanto():
    """Barroco: hojas de acanto y roleos calados sobre fondo picado, con cartelas en las esquinas."""
    P, L = 1.62, 1.78

    def lado(s, d):
        t = np.clip((d - .40) / .33, -1, 1)
        h = perfil(d, [(0, .02), (.02, .22), (.055, .34), (.085, .22), (.10, .18), (.70, .16), (.735, .20), (.75, .34), (.785, .34), (.80, .22), (.885, .22), (.90, .33), (.935, .33), (1, .02)])
        h = h + np.where((d > .09) & (d < .72), .20 * np.sqrt(1 - t ** 2), 0)
        x = rosca(s - L - P / 2, P); c = d - .40; ax = np.abs(x)
        o = [hoja(-c + .27, x, .56, .135, 3) * .30, hoja(c + .02, ax - .02, .30, .10, 2, .5) * .22]
        o.append(voluta(ax, c, .40, .06, .175, np.pi * 1.06, 1.45, .050, 1) * .26)
        o.append(hoja(ax - .10, c + .19, .36, .085, 3, .10) * .24)
        o.append(hoja(ax - .52, c - .12, .30, .080, 3, -.55) * .24)
        o.append(hoja(ax - .50, c + .02, .31, .10, 3, -.45) * .26)
        punto = perla(rosca(s - L, .045), rosca(d, .045), .016) * .035
        cinta = hoja(.875 - d, rosca(s - L - P / 36, P / 18), .085, .052, 1) * .12
        fondo = np.where((d > .12) & (d < .68), punto, 0)
        return h + np.maximum.reduce([fondo] + o) + cinta

    def esquina(x, y, h):
        # Diagonal hacia fuera y hacia la obra; simétrica respecto al inglete.
        p, q = (x + y) / np.sqrt(2), (y - x) / np.sqrt(2)
        cerca = suave(1.60, 1.25, np.maximum(x, y))
        base = np.minimum(h, .36) * cerca + h * (1 - cerca)
        d = np.minimum(x, y)
        base = np.where((d > .09) & (d < .72), base, h)
        a, b = np.maximum(x, y), d
        o = [hoja(1.02 - p, q, .90, .235, 4) * .50, perla(p - 1.02, q, .075) * .42]
        o.append(hoja(a - .42, b - .30, .80, .165, 5, -.10) * .40)
        o.append(hoja(a - .50, b - .52, .62, .115, 4, .12) * .34)
        o.append(voluta(a, b, 1.33, .46, .165, np.pi * .95, 1.4, .050, -1) * .30)
        o.append(hoja(a - 1.16, b - .20, .34, .085, 3, .15) * .26)
        return np.maximum(base, base + np.maximum.reduce(o))
    return P, L, lado, esquina, None


def laurel():
    """Neoclásico: contario de perlas y guirnalda de laurel atada con cintas; dado con roseta en la esquina."""
    P, L = 1.60, 1.80

    def lado(s, d):
        t = np.clip((d - .44) / .215, -1, 1)
        h = perfil(d, [(0, .02), (.02, .28), (.045, .30), (.055, .22), (.165, .22), (.175, .34), (.20, .34), (.212, .16), (.675, .16), (.69, .30), (.71, .32)])
        cana = .14 + .18 * np.clip((d - .86) / -.15, 0, 1) ** 2
        h = np.where(d > .71, cana, h)
        h = np.where(d > .86, perfil(d, [(.86, .14), (.872, .33), (.93, .33), (1, .02)]), h)
        bulto = np.where(np.abs(t) < 1, .24 * np.sqrt(1 - t ** 2), 0)
        c = d - .44; hojas = np.zeros_like(s)
        # Tres filas de hojas de laurel montadas unas sobre otras, todas hacia el mismo lado. Las de delante tapan a las de detrás.
        for fila, abre, desfase, sube in ((-.075, -.095, 0, .0), (.075, .095, 0, .0), (0, 0, .10, .035)):
            x = (s - L - desfase) % .20
            for atras in (.20, 0):
                u = np.clip((x + atras) / .33, 0, 1)
                w = .074 * np.clip(np.sin(np.pi * u ** .80), 0, 1) ** .85 + 1e-4
                v = c - fila - abre * u ** 1.3
                m = np.sqrt(np.clip(1 - (v / w) ** 2, 0, 1)) * (u < 1)
                alto = sube + .03 + .105 * m ** .8 * (.35 + .65 * suave(0, .75, u)) - .034 * np.exp(-(v / .009) ** 2) * (u < .93)
                hojas = np.where(m > .02, alto, hojas)
        x = rosca(s - L - P / 2, P)
        cinta = np.exp(-(np.abs(np.abs(x) - np.abs(c) * .50) / .036) ** 4) * (np.abs(t) < .98)
        hojas = np.where(cinta > .3, .165 + .03 * cinta - .02 * (rosca(c + x, .03) > 0), hojas)
        per = perla(rosca(s - L - .05, .10), d - .11, .044) * .16
        return h + bulto + np.where(np.abs(t) < 1, hojas, 0) + np.where(s < .16, 0, per)

    def esquina(x, y, h):
        d = np.minimum(x, y); m = np.maximum(np.abs(x - .44), np.abs(y - .44))
        dado = perfil(m, [(0, .30), (.185, .30), (.20, .40), (.235, .40), (.25, .16)]) + flor(x - .44, y - .44, .175, 8, .25) * .26
        h = np.where(m < .25, dado, h)
        return h + perla(x - .11, y - .11, .046) * .17
    return P, L, lado, esquina, None


def flamenco():
    """Flandes y Holanda: ébano con molduras rizadas y un filo dorado junto a la obra."""
    P, L = .48, 1.2

    def lado(s, d):
        t = np.clip((d - .395) / .205, -1, 1)
        h = perfil(d, [(0, .02), (.02, .26), (.045, .30), (.06, .30), (.075, .22), (.155, .22), (.17, .32), (.185, .34), (.20, .26), (.59, .26), (.605, .20), (.615, .20), (.70, .20), (.712, .30), (.735, .30),
                       (.75, .16), (.80, .16), (.815, .33), (.835, .35), (.85, .24), (.90, .24), (.912, .34), (.94, .34), (1, .02)])
        h = h + np.where(np.abs(t) < 1, .30 * np.sqrt(1 - t ** 2) ** 1.1, 0)
        riza = .5 + .5 * np.cos(2 * np.pi * (s - L) / .04)
        h = h + np.where((d > .078) & (d < .152), riza * .075, 0) + np.where((d > .622) & (d < .695), riza * .075, 0)
        return h + perla(rosca(s - L - .03, .06), d - .875, .026) * .09

    def esquina(x, y, h):
        return h
    return P, L, lado, esquina, lambda d: ((d > .742) | ((d > .158) & (d < .198))).astype(float)


def estrias():
    """Salón del siglo XIX: media caña acanalada, junco de cinta en el canto y hojas sobre el inglete."""
    P, L = .48, 1.44

    def lado(s, d):
        h = perfil(d, [(0, .02), (.015, .34), (.035, .40), (.05, .40), (.06, .34), (.225, .34), (.24, .50), (.265, .52), (.285, .50)])
        t = np.clip((d - .285) / .405, 0, 1)
        cana = .13 + .37 * (1 - np.sqrt(np.clip(1 - (1 - t) ** 2, 0, 1)))
        x = rosca(s - L - .08, .16) / .08
        surco = np.sqrt(np.clip(1 - (x / .86) ** 2, 0, 1)) * suave(0, .10, t) * suave(1, .86, t)
        h = np.where(d > .285, cana + .07 - .125 * surco, h)
        h = np.where(d > .69, perfil(d, [(.69, .20), (.70, .34), (.72, .36), (.735, .22), (.835, .22), (.85, .22), (.865, .36), (.93, .36), (1, .02)]), h)
        junco = np.where((d > .06) & (d < .225), np.sqrt(np.clip(1 - ((d - .1425) / .082) ** 2, 0, 1)), 0)
        cinta = np.sqrt(np.clip(1 - (rosca(s - L + (d - .1425) * .9, .12) / .055) ** 2, 0, 1))
        h = h + junco * (.10 + .09 * cinta)
        return h + perla(rosca(s - L - .04, .08), d - .785, .036) * .13

    def esquina(x, y, h):
        p, q = (x + y) / np.sqrt(2), (y - x) / np.sqrt(2)
        a, b = np.maximum(x, y), np.minimum(x, y)
        o = [hoja(p - .30, q, .80, .250, 4) * .42, hoja(1.0 - p, q, .30, .10, 2) * .0]
        o.append(hoja(a - .36, b - .34, .82, .150, 4, .16) * .36)
        o.append(hoja(a - .42, b - .57, .56, .095, 3, .06) * .30)
        m = np.maximum.reduce(o)
        return np.where(m > .02, np.maximum(h, .26 + m), h)
    return P, L, lado, esquina, None


def abanico(x, y, r, nervios=7, abierto=1.25, punta=.30, hueco=.12):
    """Venera o palmeta: lóbulos que salen de (0,0) y se abren hacia +x. `punta` afila los lóbulos y `hueco` los separa del centro."""
    d, a = np.hypot(x, y), np.arctan2(y, x)
    paso = 2 * abierto / nervios
    n = np.clip(np.round(a / paso - (nervios % 2 == 0) * .5), -(nervios // 2), nervios // 2)
    v = np.abs(a - n * paso) / (paso / 2)
    largo = r * (1 - .20 * (np.abs(n) / (nervios / 2)) ** 1.6)
    u = d / largo
    ancho = np.where(u < 1 - punta, .90, .90 * np.sqrt(np.clip(1 - ((u - 1 + punta) / punta) ** 2, 0, 1)) + 1e-4)
    m = np.sqrt(np.clip(1 - (v / ancho) ** 2, 0, 1)) * (u < 1) * (np.abs(a) < abierto + .02) * suave(hueco * .6, hueco * 1.6, u)
    return m * (.45 + .55 * suave(.15, .85, u))


def gotico():
    """Flandes y España en el siglo XV: soga en el canto y arquillos calados, dorados sobre fondo azul."""
    A = .36; P, L = 2 * A, .78 + 2 * A

    def lado(s, d):
        h = perfil(d, [(0, .02), (.02, .26), (.06, .28), (.075, .20), (.215, .20), (.23, .40), (.265, .40), (.28, .10), (.72, .10), (.735, .30), (.775, .32), (.79, .20), (.90, .20), (.912, .34), (.945, .34), (1, .02)])
        soga = np.sqrt(np.clip(1 - ((d - .145) / .074) ** 2, 0, 1))
        h = h + soga * (.10 + .13 * np.sqrt(np.clip(1 - (rosca(s - L + (d - .145) * .85, .12) / .056) ** 2, 0, 1)))
        x, y = rosca(s - L - A / 2, A), .735 - d
        filo = lambda q, t: np.sqrt(np.clip(1 - (q / t) ** 2, 0, 1))
        pie = .135; ax = np.abs(x)
        arco = filo(np.hypot(ax + A / 2, y - pie) - A, .030) * (y >= pie)
        o = [filo(ax - A / 2, .034) * (y > 0), arco, filo(np.hypot(ax - .062, y - pie - .015) - .066, .020) * (y < .22), filo(np.hypot(x, y - pie - .125) - .062, .020)]
        o.append(perla(ax - A / 2, y - .385, .046) * 1.1)
        o.append(filo(y - .035, .030))
        calado = np.maximum.reduce(o) * .17 * ((d > .27) & (d < .735))
        return h + np.where(s < .765, 0, calado) + perla(rosca(s - L - .03, .06), d - .845, .026) * .12

    def esquina(x, y, h):
        cx, cy = x - .50, y - .50; m = np.maximum(np.abs(cx), np.abs(cy))
        d = np.hypot(cx, cy); filo = lambda q, t: np.sqrt(np.clip(1 - (q / t) ** 2, 0, 1))
        lob = np.minimum(np.hypot(np.abs(cx) - .098, cy), np.hypot(cx, np.abs(cy) - .098))
        dado = .10 + np.maximum.reduce([filo(m - .236, .026) * .24, filo(lob - .098, .024) * (d > .11) * .20, flor(cx, cy, .085, 8, .30) * .20,
                                        perla(np.abs(cx) - .172, np.abs(cy) - .172, .034) * .16])
        return np.where(m < .262, dado, h)
    return P, L, lado, esquina, (lambda D, H: 1 - ((D > .275) & (D < .73) & (H < .155)).astype(float), 'AZUL')


def cueros():
    """Manierismo: cintas recortadas y enrolladas, como de cuero, con óvalos y puntas de diamante. Nogal con toques de oro."""
    P, L = 1.32, 1.72

    def motivo(x, c, a, b, r):
        q = (np.abs(x / a) ** r + np.abs(c / b) ** r) ** (1 / r)
        return np.sqrt(np.clip(1 - ((q - 1.0) / .17) ** 2, 0, 1))

    def lado(s, d):
        t = np.clip((d - .42) / .30, -1, 1)
        h = perfil(d, [(0, .02), (.02, .24), (.045, .30), (.08, .30), (.095, .18), (.74, .18), (.755, .32), (.79, .34), (.805, .22), (.895, .22), (.908, .34), (.945, .34), (1, .02)])
        h = h + np.where(np.abs(t) < 1, .10 * np.sqrt(1 - t ** 2), 0)
        x, c = rosca(s - L - P / 2, P), d - .42; ax = np.abs(x)
        o = [motivo(x, c, .275, .205, 2.0) * .26, bloque(x, c, .205, .135, 2.0) * .30]
        o.append(motivo(ax - .66, c, .175, .175, 5.0) * .24)
        r = np.maximum(np.abs(rosca(s - L, P)), np.abs(c)); o.append(np.clip(1 - r / .125, 0, 1) ** .8 * .30)
        for lado_c in (1, -1):
            o.append(voluta(ax, c * lado_c, .405, .150, .090, np.pi * 1.05, 1.15, .040, 1) * .28)
        o.append(bloque(ax - .405, c, .075, .036, 3) * .24)
        return h + np.maximum.reduce(o) + perla(rosca(s - L - .055, .11), d - .85, .036) * .12

    def esquina(x, y, h):
        a, b = x - .42, y - .42; m = np.maximum(np.abs(a), np.abs(b))
        r = np.hypot(a, b)
        dado = .26 + np.maximum.reduce([motivo(a, b, .245, .245, 3.4) * .26, np.clip(1 - np.abs(a) / .15 - np.abs(b) / .15 + .0, 0, 1) ** .7 * .34,
                                        perla(np.abs(a) - .165, np.abs(b) - .165, .036) * .20])
        h = np.where((m < .30) & (r < .40), dado, h)
        u, v = np.maximum(x, y), np.minimum(x, y)
        for k in (1, -1):
            m = voluta(u, (v - .42) * k, .800, .135, .115, np.pi * 1.05, 1.2, .044, 1) * (u > .66)
            h = np.where(m > .02, np.maximum(h, .24 + m * .28), h)
        return h
    return P, L, lado, esquina, (lambda D, H: np.clip(np.maximum((H - .345) / .05, (D > .745) * 1.0), 0, 1) * ((D > .09) | (D < 0)) + ((D > .03) & (D < .088)), 'NOGAL')


def placas():
    """Siglo de Oro español: calle negra y lisa, con cantoneras y placas de hojarasca dorada."""
    P, L = 1.90, 1.66

    def lado(s, d):
        t = np.clip((d - .40) / .29, -1, 1)
        h = perfil(d, [(0, .02), (.02, .24), (.035, .32), (.085, .32), (.10, .20), (.70, .20), (.715, .32), (.745, .34), (.76, .20), (.90, .20), (.912, .34), (.945, .34), (1, .02)])
        h = h + np.where(np.abs(t) < 1, .15 * np.sqrt(1 - t ** 2), 0)
        x, c = rosca(s - L - P / 2, P), d - .40; ax = np.abs(x)
        o = [hoja(ax - .10, c, .46, .150, 4) * .34, hoja(ax - .02, np.abs(c) - .05, .34, .110, 3, .42) * .32, bloque(x, c, .115, .155, 2.2) * .40, perla(x, c, .055) * .50]
        m = np.maximum.reduce(o)
        h = np.where(m > .02, h + .03 + m, h)
        return h + hoja(.895 - d, rosca(s - L - .0475, .095), .125, .052, 1) * .17

    def esquina(x, y, h):
        p, q = (x + y) / np.sqrt(2), (y - x) / np.sqrt(2)
        a, b = np.maximum(x, y), np.minimum(x, y)
        o = [hoja(p - .16, q, .84, .260, 4) * .46, hoja(a - .40, b - .34, .92, .155, 5, .04) * .40, hoja(a - .46, b - .52, .60, .100, 4, .07) * .34, hoja(a - .46, b - .22, .52, .090, 4, -.05) * .32]
        o.append(perla(p - .62, q, .070) * .56)
        m = np.maximum.reduce(o) * (np.minimum(x, y) > .09) * (np.minimum(x, y) < .705)
        return np.where(m > .02, np.maximum(h, .30 + m), h)
    return P, L, lado, esquina, (lambda D, H: np.clip(np.maximum((H - .375) / .03, (D > .705) * 1.0), 0, 1) * (D > .09) + ((D > .025) & (D < .092)), 'NEGRO')


def rocalla():
    """Rococó: veneras en las esquinas, ces enlazadas y flores sobre un fondo de celosía."""
    P, L = 1.76, 1.94

    def lado(s, d):
        h = perfil(d, [(0, .02), (.02, .20), (.04, .24), (.06, .20), (.09, .16), (.70, .13), (.735, .18), (.75, .34), (.785, .36), (.80, .22), (.885, .20), (.90, .33), (.94, .33), (1, .02)])
        t = np.clip((d - .40) / .33, -1, 1); h = h + np.where(np.abs(t) < 1, .12 * np.sqrt(1 - t ** 2), 0)
        # Celosía: rombos con un punto en cada cruce.
        k = .11; u, v = rosca(s - L + d, k), rosca(s - L - d, k)
        red = np.maximum(np.clip(1 - np.abs(u) / .017, 0, 1), np.clip(1 - np.abs(v) / .017, 0, 1)) * .055
        h = h + np.where((d > .14) & (d < .68), red, 0)
        x, c = rosca(s - L - P / 2, P), d - .40; ax = np.abs(x)
        # Dos ces espalda con espalda a cada lado de la flor, con hojas que las prolongan.
        o = [flor(x, c + .02, .155, 5, .30) * .40, voluta(ax, c, .335, -.075, .165, np.pi * .55, 1.05, .052, 1) * .32, voluta(ax, c, .620, .125, .150, -np.pi * .45, 1.05, .048, 1) * .30]
        o.append(hoja(ax - .13, c - .13, .34, .085, 3, .25) * .30)
        o.append(hoja(ax - .46, c + .16, .44, .090, 4, .30) * .30)
        o.append(hoja(-c + .06, x, .30, .110, 3) * .30)
        # El canto ondula como en los marcos Luis XV.
        onda = .085 + .035 * np.cos(2 * np.pi * (s - L) / P)
        o.append(np.sqrt(np.clip(1 - ((d - onda) / .055) ** 2, 0, 1)) * .26)
        return h + np.maximum.reduce(o)

    def esquina(x, y, h):
        p, q = (x + y) / np.sqrt(2), (y - x) / np.sqrt(2)
        a, b = np.maximum(x, y), np.minimum(x, y); c = b - .40
        limpio = suave(1.52, 1.20, a) * ((b > .13) & (b < .70))
        h = h * (1 - limpio) + np.minimum(h, .24) * limpio
        o = [abanico(1.00 - p, q, .92, 9, 1.18, .20, .16) * .56, perla(p - .98, q, .085) * .50, flor(p - .98, q, .15, 6, .3) * .40]
        o.append(voluta(a, b, .98, .215, .190, np.pi * .05, 1.15, .058, -1) * .40)
        o.append(voluta(a, b, 1.30, .505, .165, np.pi * .95, 1.10, .052, -1) * .36)
        o.append(hoja(a - .66, b - .60, .70, .110, 5, -.10) * .36)
        o.append(hoja(a - 1.12, b - .20, .56, .100, 4, .20) * .34)
        m = np.maximum.reduce(o) * (b > .02) * (b < .745)
        return np.where(m > .02, np.maximum(h, .16 + m), h)
    return P, L, lado, esquina, None


def palmetas():
    """Romanticismo: gran media caña lisa, como las de los salones de 1820, con una palmeta en cada esquina."""
    P, L = .48, 1.80

    def lado(s, d):
        h = perfil(d, [(0, .02), (.015, .40), (.04, .46), (.055, .40), (.185, .40), (.20, .56), (.225, .58), (.245, .40)])
        t = np.clip((d - .245) / .455, 0, 1)
        cana = .22 + .17 * (1 - suave(0, 1.25, t) / suave(0, 1.25, 1))
        h = np.where(d > .245, cana, h)
        h = np.where(d > .70, perfil(d, [(.70, .12), (.712, .30), (.735, .32), (.75, .18), (.85, .18), (.865, .34), (.935, .34), (1, .02)]), h)
        ova = bloque(rosca(s - L - .06, .12), d - .12, .050, .058, 2.4) * .15
        return h + ova + perla(rosca(s - L - .04, .08), d - .80, .036) * .14

    def esquina(x, y, h):
        p, q = (x + y) / np.sqrt(2), (y - x) / np.sqrt(2)
        a, b = np.maximum(x, y), np.minimum(x, y)
        o = [abanico(1.00 - p, q, .70, 9, 1.40, .42, .20) * .46, perla(p - 1.00, q, .078) * .42]
        o.append(voluta(a, b, .985, .515, .130, np.pi * 1.0, 1.35, .044, -1) * .34)
        o.append(hoja(a - 1.03, b - .47, .54, .080, 4, -.08) * .30)
        o.append(voluta(a, b, 1.22, .345, .095, np.pi * .4, 1.2, .034, 1) * .28)
        m = np.maximum.reduce(o) * (b > .235) * (b < .70)
        return np.where(m > .02, np.maximum(h, h * .55 + .16 + m), h)
    return P, L, lado, esquina, None


def canas():
    """Impresionismo: marco liso pintado de blanco, de cañas, como los que usaban Degas y Pissarro, con un filo dorado."""
    P, L = .40, 1.30

    def lado(s, d):
        h = perfil(d, [(0, .02), (.03, .34), (.07, .40), (.10, .30), (.74, .24), (.76, .10), (.79, .10), (.81, .30), (.87, .34), (.92, .24), (1, .04)])
        t = (d - .11) / .63
        return h + np.where((t > 0) & (t < 1), .115 * np.abs(np.sin(np.pi * 6 * t)) ** .62, 0)
    return P, L, lado, lambda x, y, h: h, (lambda D, H: suave(.765, .785, D), 'MARFIL')


def liso():
    """Hacia 1900: una tabla ancha y casi lisa, dorada sobre la madera, con tres cuadritos en cada esquina, como en la Viena de Klimt."""
    P, L = .40, 1.25

    def lado(s, d):
        h = perfil(d, [(0, .02), (.03, .30), (.09, .34), (.12, .20), (.17, .17), (.70, .135), (.73, .24), (.80, .26), (.83, .13), (.90, .11), (.93, .19), (.97, .19), (1, .04)])
        for c in (.225, .645):
            h = h - .035 * np.exp(-((d - c) / .008) ** 2)
        # La veta de la madera se nota bajo el oro
        return h + np.where((d > .24) & (d < .63), .0022 * np.sin(d * 150) + .0018 * np.sin(d * 97 + 1), 0)

    def esquina(x, y, h):
        for i in range(3):
            c = .315 + .125 * i
            dentro = np.maximum(np.abs(x - c), np.abs(y - c)) < .048
            h = np.where(dentro, .16 + .085 * bloque(x - c, y - c, .048, .048, 9), h)
        return h
    return P, L, lado, esquina, None


def filete():
    """Moldura fina y lisa, para cartelas y placas."""
    def lado(s, d):
        t = np.clip((d - .30) / .26, -1, 1)
        h = perfil(d, [(0, .02), (.04, .24), (.56, .24), (.60, .14), (.72, .14), (.76, .34), (.90, .34), (1, .04)])
        return h + np.where(np.abs(t) < 1, .30 * np.sqrt(1 - t ** 2), 0)
    return .5, 1.25, lado, lambda x, y, h: h, None


MODELOS = {f.__name__: f for f in (rosetas, gallones, acanto, laurel, flamenco, estrias, gotico, cueros, placas, rocalla, palmetas, canas, liso, filete)}

# ---- Luz y materiales

RAMPA = lambda v, pasos: np.dstack([np.interp(v, [p[0] for p in pasos], [int(p[1][i:i + 2], 16) / 255 for p in pasos]) for i in (1, 3, 5)])
ORO = [(0, '#120a03'), (.14, '#372107'), (.30, '#6f4a12'), (.46, '#a37423'), (.60, '#c9973d'), (.74, '#e3bb62'), (.88, '#f6dd9a'), (1, '#fff6da')]
EBANO = [(0, '#080402'), (.18, '#1c0f08'), (.42, '#3b2213'), (.62, '#623c20'), (.80, '#a2744a'), (1, '#f0d8b2')]
FONDOS = {'EBANO': EBANO,
          'NEGRO': [(0, '#040303'), (.20, '#0d0a09'), (.45, '#1d1715'), (.64, '#3a302b'), (.82, '#83746a'), (1, '#efe4d8')],
          'NOGAL': [(0, '#0d0603'), (.18, '#2a150a'), (.42, '#57321a'), (.62, '#85542e'), (.80, '#bd8a57'), (1, '#f6dfb9')],
          'MARFIL': [(0, '#2e271d'), (.16, '#6a5f4e'), (.34, '#b0a48d'), (.52, '#dcd2be'), (.72, '#f1e9d8'), (1, '#fffdf4')],
          'AZUL': [(0, '#050a18'), (.18, '#0c1a3c'), (.42, '#18336b'), (.62, '#2a549a'), (.80, '#6d95cc'), (1, '#e6f0ff')]}


def iluminar(H, pixel):
    """Luz de la talla, de 0 a 1. H y `pixel` (tamaño de un punto) van en gruesos de marco."""
    gy, gx = np.gradient(gaussian_filter(H, .8), pixel)
    fuerza = 1.05
    n = np.dstack([-gx * fuerza, -gy * fuerza, np.ones_like(H)]); n /= np.linalg.norm(n, axis=2, keepdims=True)
    l = np.array([-.30, -.66, .69]); l /= np.linalg.norm(l)
    # Recovecos: lo hundido respecto a lo que tiene alrededor recibe menos luz.
    hueco = sum(k * np.clip(gaussian_filter(H, s / pixel) - H, 0, None) for s, k in ((.012, 5.5), (.035, 3.4), (.09, 1.7)))
    ao = np.exp(-hueco * 1.5)
    # Sombra arrojada.
    sombra = np.zeros_like(H)
    for paso in range(1, 26):
        k = paso * .008; dx, dy = int(round(l[0] / l[2] * k / pixel)), int(round(l[1] / l[2] * k / pixel))
        sombra = np.maximum(sombra, np.clip((np.roll(H, (-dy, -dx), (0, 1)) - H - k) / .03, 0, 1))
    sombra = gaussian_filter(sombra, .008 / pixel)
    difusa = np.clip(n @ l, 0, 1)
    r = 2 * n[..., 2:3] * n - np.array([0, 0, 1])          # Hacia dónde mira el reflejo.
    ventana = np.exp(-(((r[..., 0] + .30) / .62) ** 2 + ((r[..., 1] + .66) / .34) ** 2))
    chispa = np.clip((n * ((l + [0, 0, 1]) / np.linalg.norm(l + [0, 0, 1]))).sum(2), 0, 1) ** 70
    suelo = np.clip(r[..., 1], 0, 1) ** 1.6 * .15          # Las velas y la madera, desde abajo.
    luz = (.13 + .50 * difusa * (1 - .62 * sombra) + suelo) * ao
    return luz, (ventana * .30 + chispa * .34) * (1 - .8 * sombra) * ao ** 1.3


def tallar(nombre):
    P, L, lado, esquina, madera = MODELOS[nombre]()
    N = int(round((2 * L + P) * FINAL)) * CALIDAD; pixel = (2 * L + P) / N
    y, x = (np.mgrid[0:N, 0:N] + .5) * pixel; total = 2 * L + P
    H, D, S = np.full((N, N), -.05), np.full((N, N), 9.0), np.zeros((N, N))
    # Los cuatro lados, siguiendo el marco en el sentido de las agujas del reloj, cortados a inglete.
    for s, d in ((x, y), (y, total - x), (total - x, total - y), (total - y, x)):
        aqui = (d <= D) & (d <= 1); D = np.where(aqui, d, D); S = np.where(aqui, s, S)
    dentro = D <= 1; H = np.where(dentro, lado(S, D), H)
    for cx, cy in ((x, y), (total - x, y), (total - x, total - y), (x, total - y)):
        zona = (cx < L) & (cy < L) & dentro
        inglete = np.abs(cx - cy) < .006
        H = np.where(zona, esquina(cx, cy, np.where(inglete, H - .02, H)), H)
    luz, brillo = iluminar(gaussian_filter(H, .004 / pixel), pixel)
    # Pan de oro: vetas y desgaste, que se repiten con la moldura.
    n1, n2 = ruido((T, int(P * T)), 9, 3), ruido((T, int(P * T)), 2.2, 5)
    i, j = np.clip((D * T).astype(int), 0, T - 1), ((S - L) * T).astype(int) % n1.shape[1]
    grano = 1 + .030 * n1[i, j] + .022 * n2[i, j]
    v = np.clip((luz * grano + brillo) * 1.27, 0, 1)
    if nombre == 'palmetas':
        # La media caña lisa de abajo mira a la luz: se rebaja para que no parezca una franja blanca.
        v = np.where((D > .24) & (D < .72) & (v > .54), .54 + (v - .54) * .36, v)
    rgb = RAMPA(v, ORO)
    if madera:
        # Dónde hay oro: según la distancia al borde o, en los modelos de dos colores, también según lo que sobresale la talla.
        donde, fondo = madera if isinstance(madera, tuple) else (lambda D, H: madera(D), 'EBANO')
        m = gaussian_filter(np.clip(donde(D, H), 0, 1), 1)[..., None]
        veta = 1 + (.04 if fondo in ('AZUL', 'NEGRO', 'MARFIL') else .10) * np.clip(ruido((T, int(P * T)), (1.2, 40), 8), -2, 2)[i, j]
        rgb = rgb * m + RAMPA(np.clip((luz * .98 * veta + brillo * 1.5), 0, 1), FONDOS[fondo]) * (1 - m)
    rgb[~dentro] = 0
    im = Image.fromarray((np.clip(rgb, 0, 1) * 255).round().astype('uint8')).resize((N // CALIDAD,) * 2, Image.LANCZOS)
    im.save(f'{SALIDA}{nombre}.webp', quality=90, method=6)
    print(nombre, im.size, 'esquina', round(L * FINAL), 'grueso', FINAL)
    return im


if __name__ == '__main__':
    import os
    os.makedirs(SALIDA, exist_ok=True)
    for m in sys.argv[1:] or MODELOS:
        tallar(m)
