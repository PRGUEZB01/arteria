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


def filete():
    """Moldura fina y lisa, para cartelas y placas."""
    def lado(s, d):
        t = np.clip((d - .30) / .26, -1, 1)
        h = perfil(d, [(0, .02), (.04, .24), (.56, .24), (.60, .14), (.72, .14), (.76, .34), (.90, .34), (1, .04)])
        return h + np.where(np.abs(t) < 1, .30 * np.sqrt(1 - t ** 2), 0)
    return .5, 1.25, lado, lambda x, y, h: h, None


MODELOS = {f.__name__: f for f in (rosetas, gallones, acanto, laurel, flamenco, estrias, filete)}

# ---- Luz y materiales

RAMPA = lambda v, pasos: np.dstack([np.interp(v, [p[0] for p in pasos], [int(p[1][i:i + 2], 16) / 255 for p in pasos]) for i in (1, 3, 5)])
ORO = [(0, '#120a03'), (.14, '#372107'), (.30, '#6f4a12'), (.46, '#a37423'), (.60, '#c9973d'), (.74, '#e3bb62'), (.88, '#f6dd9a'), (1, '#fff6da')]
EBANO = [(0, '#080402'), (.18, '#1c0f08'), (.42, '#3b2213'), (.62, '#623c20'), (.80, '#a2744a'), (1, '#f0d8b2')]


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
    rgb = RAMPA(v, ORO)
    if madera:
        m = gaussian_filter(madera(D), 1)[..., None]
        veta = 1 + .10 * np.clip(ruido((T, int(P * T)), (1.2, 40), 8), -2, 2)[i, j]
        rgb = rgb * m + RAMPA(np.clip((luz * .98 * veta + brillo * 1.5), 0, 1), EBANO) * (1 - m)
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
