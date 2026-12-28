"""Construye la sala: columnas, apliques de las velas, cornisa, rodapié, pedestal, parqué y techo de casetones.

Usa la misma talla y el mismo oro que `scripts/marcos.py`, y pone las velas donde están de verdad para que la madera se
encienda a su alrededor. Medidas en puntos de pantalla. Uso, desde la carpeta del proyecto: python3 scripts/sala.py"""
import numpy as np
from scipy.ndimage import gaussian_filter
from PIL import Image
from marcos import EBANO, ORO, RAMPA, bloque, flor, hoja, perfil, perla, rosca, ruido, suave, voluta

D = 'assets/ambiente/'
U = 26.0                                  # Puntos de pantalla por unidad de talla, como un marco.
NOGAL = [(0, '#0a0503'), (.16, '#200f07'), (.36, '#432412'), (.54, '#6b3f20'), (.72, '#9a6536'), (.88, '#cf9a60'), (1, '#f7ddb2')]


def lienzo(w, h, detalle):
    y, x = (np.mgrid[0:round(h * detalle), 0:round(w * detalle)] + .5) / detalle
    return x, y


def luz_de(H, paso, luces, hundido=1.0, brillo=1.0):
    """Relieve H (en unidades de talla) iluminado por varias luces lejanas: (dirección, fuerza). Devuelve luz y reflejo."""
    gy, gx = np.gradient(gaussian_filter(H, .8), paso)
    n = np.dstack([-gx, -gy, np.ones_like(H)]); n /= np.linalg.norm(n, axis=2, keepdims=True)
    hueco = sum(k * np.clip(gaussian_filter(H, s / paso, mode='nearest') - H, 0, None) for s, k in ((.012, 5.0), (.035, 3.2), (.09, 1.5)))
    ao = np.exp(-hueco * 1.5 * hundido)
    difusa, chispa = 0, 0
    for l, f in luces:
        l = np.array(l, float); l /= np.linalg.norm(l); m = l + [0, 0, 1]; m /= np.linalg.norm(m)
        difusa = difusa + f * np.clip(n @ l, 0, 1); chispa = chispa + f * np.clip(n @ m, 0, 1) ** 60
    return (.12 + .52 * difusa) * ao, chispa * .34 * brillo * ao ** 1.3, n


def guardar(nombre, rgb, a, detalle, final, calidad=88):
    """Reduce del detalle de trabajo al final y guarda con transparencia."""
    k = detalle // final; h, w = a.shape[0] // k, a.shape[1] // k
    m = np.dstack([rgb * a[..., None], a])[:h * k, :w * k].reshape(h, k, w, k, 4).mean((1, 3))
    al = m[..., 3:]; c = np.where(al > 1e-3, m[..., :3] / np.maximum(al, 1e-3), 0)
    im = Image.fromarray((np.clip(np.dstack([c, al]), 0, 1) * 255).round().astype('uint8'), 'RGBA')
    if al.min() > .996: im = im.convert('RGB')
    im.save(D + nombre, quality=calidad, alpha_quality=95, method=6); print(nombre, im.size)


ARRIBA = [((-.10, -.70, .70), .62), ((-.85, -.25, .45), .34), ((.85, -.25, .45), .34)]    # Foco y velas de los lados.

# ---- Columna: se talla entera y se corta en capitel, un trozo de fuste que se estira y basa
AIRE, R, ANCHO = 12, 32.0, 92             # Sombra a cada lado, radio del fuste y ancho del capitel.
CAPITEL, FUSTE, BASA, REFLEJO = 104, 8, 96, 34


def columna(detalle=6):
    alto = CAPITEL + 80 + BASA; W = ANCHO + AIRE * 2
    x, y = lienzo(W, alto, detalle); x = x - W / 2; ax = np.abs(x); f = alto - y   # f: altura desde el suelo.
    giro = lambda r: np.sqrt(np.clip(r * r - x * x, 0, None)) / U                 # Cuerpo redondo de radio r.
    ang = np.arcsin(np.clip(x / R, -1, 1))
    # Fuste con once acanaladuras de punta redonda.
    paso = np.pi / 11; q = rosca(ang - 0, paso) / (paso * .5)
    punta = lambda d: np.clip(1 - np.clip(1 - d / 3.2, 0, 1) ** 2, 0, 1) ** .5
    cabe = np.minimum(punta(np.clip(y - 82, 0, None)), punta(np.clip(f - 58, 0, None)))
    surco = np.sqrt(np.clip(1 - (q / np.maximum(.80 * cabe, 1e-3)) ** 2, 0, 1)) * (cabe > 0)
    H = np.where(ax < R, giro(R) - surco * .115 * np.cos(ang), 0); oro = np.zeros_like(H)
    dentro = (ax < R)
    # Collarino, capitel de acanto y ábaco.
    aro = lambda c, g, r, m: (np.abs(m - c) < g, giro(r + 0) + np.sqrt(np.clip(1 - ((m - c) / g) ** 2, 0, 1)) * g / U, r + g * .7)
    def poner(m, h, dorado):
        nonlocal H, dentro, oro
        H = np.where(m, h, H); oro = np.where(m, dorado, oro); dentro = dentro | m
    for c, g, r, m, d in ((75, 2.7, 34.5, y, 1), (69.8, 1.5, 32.6, y, 1), (56, 2.2, 34, f, 1)):
        poner((np.abs(m - c) < g) & (ax < r + 1), giro(r) + np.sqrt(np.clip(1 - ((m - c) / g) ** 2, 0, 1)) * g / U, d)
    t = np.clip((68 - y) / 50, 0, 1); rc = 32 + 9.5 * t ** 2.2                      # Campana.
    campana = (y > 16) & (y < 68.5) & (ax < rc)
    poner(campana, np.sqrt(np.clip(rc ** 2 - x * x, 0, None)) / U - .06, 1)
    o = np.zeros_like(H)
    for base, largo, ancho, xs, sube in ((68, 29, 8.2, (-28, -14.2, 0, 14.2, 28), .30), (66, 45, 8.0, (-22, -7.2, 7.2, 22), .20)):
        for cx in xs:
            esc = np.sqrt(max(.18, 1 - (cx / 36) ** 2)); inclina = cx * .0085
            h = hoja((base - y) / U, (x - cx - (base - y) * inclina) / U / (.45 + .55 * esc), largo / U, ancho / U, 4) * .42
            o = np.where(h > .02, np.maximum(h + sube * (h > .02) * suave(0, .12, h), o), o)
    for s in (-1, 1):
        o = np.maximum(o, voluta(x * s / U, y / U, 33.5 / U, 25.5 / U, 8.6 / U, np.pi * .95, 1.7, 2.1 / U, 1) * .46 + .30 * (np.hypot(x * s - 33.5, y - 25.5) < 10.4))
    m = (o > .02) & (y > 12) & (y < 69); H = np.where(m, np.maximum(H, 0) * .55 + .62 * np.sqrt(np.clip(1 - (x / 50) ** 2, 0, 1)) * .9 + o, H); oro = np.where(m, 1, oro); dentro = dentro | m
    abaco = lambda y0, y1, w, z, d: poner((y >= y0) & (y < y1) & (ax < w), np.full_like(H, z) - np.clip((ax - w + 1.4) / 1.4, 0, 1) * .10, d)
    abaco(0, 6.5, 46, 1.55, 0); abaco(6.5, 9, 44.5, 1.62, 1); abaco(9, 14, 42.5, 1.48, 0); abaco(14, 16.5, 41, 1.52, 1)
    H = np.where((y < 6.5) & (ax < 46), H - .10 * np.clip((y - 3) / 3.5, 0, 1), H)
    fl = flor(x / U, (y - 8.5) / U, 7.2 / U, 8, .3); poner(fl > .05, 1.60 + fl * .30, 1)
    # Basa ática: toro, escocia, toro y plinto.
    for y0, y1, r, dorado, forma in ((46, 53.5, 38.5, 0, 'toro'), (43.6, 46, 36.5, 1, 'toro'), (38, 43.6, 34.5, 0, 'escocia'), (35.4, 38, 38.5, 1, 'toro'), (24, 35.4, 42.5, 0, 'toro')):
        c, g = (y0 + y1) / 2, (y1 - y0) / 2; k = np.sqrt(np.clip(1 - ((f - c) / g) ** 2, 0, 1)); bulto = k if forma == 'toro' else 1.0 - k
        r2 = r - g * .6 + g * .6 * bulto
        poner((f >= y0) & (f < y1) & (ax < r2), np.sqrt(np.clip(r2 ** 2 - x * x, 0, None)) / U + bulto * g / U * .7, dorado)
    poner((f >= 21.5) & (f < 24) & (ax < 44), np.full_like(H, 1.75), 1)
    pl = (f < 21.5) & (ax < 45); poner(pl, 1.72 - .12 * np.clip((ax - 43) / 2, 0, 1) - .12 * np.clip((2 - f) / 2, 0, 1) - .06 * (np.maximum(np.abs(ax - 0) / 38, np.abs(f - 10.7) / 6.6) < 1), 0)
    luz, chispa, n = luz_de(H, 1 / detalle / U, ARRIBA, 1.0)
    borde = np.clip(1 - (ax / 50) ** 6, 0, 1)
    fuste = (ax < R) & (y > 77) & (f > 58)
    redondo = .34 + .66 * np.clip(np.cos(ang), 0, 1) ** .75; canal = 1 - surco * (.46 + .30 * np.clip(q, -1, 1) * np.sign(-x + 1e-6))
    arista = np.exp(-((np.abs(q) - .90) / .10) ** 2) * (cabe > .2) * .16
    luz = np.where(fuste, (.50 * redondo * canal + arista * redondo) * np.clip(luz / np.maximum(gaussian_filter(luz, (6 * detalle, .1)), .05), .6, 1.4), luz); chispa = np.where(fuste, chispa * .25, chispa)
    veta = gaussian_filter(np.random.default_rng(4).standard_normal(H.shape), (26 * detalle, .32 * detalle)); veta /= veta.std()
    grano = 1 + .055 * np.clip(veta, -2.2, 2.2)
    madera = RAMPA(np.clip(luz * 1.10 * grano + chispa * .75, 0, 1) * borde, NOGAL)
    dorado = RAMPA(np.clip((luz + chispa) * 1.28 * (1 + .03 * ruido(H.shape, 1.6 * detalle, 2)), 0, 1) * (.35 + .65 * borde), ORO)
    k = np.clip(gaussian_filter(oro, .7), 0, 1)[..., None]; rgb = madera * (1 - k) + dorado * k
    # Contacto con el suelo y sombra sobre la pared.
    a = gaussian_filter(dentro.astype(float), .7)
    sombra = np.exp(-np.clip(ax - np.where(y < 18, 45, np.where(f < 24, 44, R)), 0, None) / 4.6) * .52 * (ax < W / 2) * np.clip((W / 2 - ax) / 5, 0, 1)
    sombra = gaussian_filter(sombra, (7 * detalle, 0), mode='nearest')
    al = np.maximum(a, sombra * (1 - a)); rgb = rgb * (a / np.maximum(al, 1e-3))[..., None]
    c = CAPITEL * detalle; b = BASA * detalle
    guardar('columna-capitel.webp', rgb[:c], al[:c], detalle, 3)
    # El trozo que se estira es igual en toda su altura: capitel y basa llegan a la unión con el mismo dibujo.
    fila = rgb[c + 20 * detalle:c + 28 * detalle].mean(0)
    for corte, s in ((c, -1), (rgb.shape[0] - b, 1)):
        for k in range(18 * detalle):
            i = corte + s * k - (s < 0); w = 1 - k / (18 * detalle); rgb[i] = rgb[i] * (1 - w) + fila * w
    medio = rgb[c + 20 * detalle:c + (20 + FUSTE) * detalle].mean(0, keepdims=True); guardar('columna-fuste.webp', np.repeat(medio, FUSTE * detalle, 0), np.repeat(al[c + 20 * detalle:c + 21 * detalle].mean(0, keepdims=True), FUSTE * detalle, 0), detalle, 3)
    # Bajo la basa, su reflejo en el barniz del suelo y la sombra de contacto.
    e = REFLEJO * detalle; caida = np.linspace(1, 0, e)[:, None] ** 1.5
    espejo = gaussian_filter(rgb[::-1][:e], (.9 * detalle, .7 * detalle, 0)); ae = gaussian_filter(a[::-1][:e], (.9 * detalle, .7 * detalle)) * .34 * caida
    contacto = np.exp(-np.linspace(0, REFLEJO, e)[:, None] / 3.2) * .72 * np.clip((51 - ax[:e]) / 7, 0, 1)
    af = contacto + ae * (1 - contacto); bajo = espejo * (ae * (1 - contacto) / np.maximum(af, 1e-3))[..., None]
    guardar('columna-basa.webp', np.vstack([rgb[-b:], bajo]), np.vstack([al[-b:], af]), detalle, 3)
    return H[c + 20 * detalle], detalle


def luz_en_madera(fila, detalle):
    """Lo que alumbran las dos velas en el fuste: una capa que se pone encima, a la altura de las llamas."""
    alto = 330; W = ANCHO + AIRE * 2; x, y = lienzo(W, alto, detalle); x = x - W / 2; y = y - alto * .5
    H = np.repeat(fila[None], y.shape[0], 0); gx = np.gradient(H, 1 / detalle / U, axis=1)
    n = np.dstack([-gx, np.zeros_like(H), np.ones_like(H)]); n /= np.linalg.norm(n, axis=2, keepdims=True)
    suma = 0
    for s in (-1, 1):
        v = np.dstack([s * 42 - x, -y, np.full_like(H, 44) - H * U]); d = np.linalg.norm(v, axis=2)
        suma = suma + np.clip((v / d[..., None] * n).sum(2), 0, 1) / (1 + (d / 46) ** 2.5)
    veta = gaussian_filter(np.random.default_rng(4).standard_normal(H.shape), (26 * detalle, .32 * detalle)); veta /= veta.std()
    q = rosca(np.arcsin(np.clip(x / R, -1, 1)), np.pi / 11) / (np.pi / 22); canal = 1 - np.sqrt(np.clip(1 - (q / .8) ** 2, 0, 1)) * .50
    i = suma * canal * (1 + .05 * np.clip(veta, -2, 2)) * (np.abs(x) < R) * np.clip((alto * .5 - np.abs(y)) / 60, 0, 1) ** 1.2
    v = np.clip(i * 1.05, 0, 1); rgb = np.array([.93, .55, .25]) * (.75 + .5 * v[..., None]) + np.array([.10, .12, .06]) * v[..., None] ** 2
    guardar('columna-luz.webp', np.clip(rgb, 0, 1), np.clip(v * .92, 0, .9), detalle, 3)


# ---- Aplique de dos brazos con sus velas
AW, AH, PLATO, BRAZO = 132, 170, 62, 42    # Ancho, alto, altura del platillo y distancia del centro a cada vela.


def tubo(x, y, puntos, g0, g1):
    """Brazo redondo a lo largo de una curva, más fino al final."""
    p = np.array(puntos, float); t = np.linspace(0, 1, 420)[:, None]
    q = (1 - t) ** 3 * p[0] + 3 * (1 - t) ** 2 * t * p[1] + 3 * (1 - t) * t * t * p[2] + t ** 3 * p[3]
    h = np.zeros_like(x)
    for (cx, cy), k in zip(q, t[:, 0]):
        g = g0 + (g1 - g0) * k; caja = (np.abs(x - cx) < g) & (np.abs(y - cy) < g)
        h[caja] = np.maximum(h[caja], np.sqrt(np.clip(1 - ((x[caja] - cx) ** 2 + (y[caja] - cy) ** 2) / g ** 2, 0, 1)) * g / U)
    return h


def aplique(detalle=6):
    x, y = lienzo(AW, AH, detalle); x = x - AW / 2; y = y - PLATO; ax = np.abs(x)     # y = 0 en el platillo.
    H = np.zeros_like(x)
    H = np.maximum(H, tubo(ax, y, [(3, 40), (12, 62), (39, 58), (42, 12)], 3.1, 2.3) + .30 * (tubo(ax, y, [(3, 40), (12, 62), (39, 58), (42, 12)], 3.1, 2.3) > 0))
    H = np.maximum(H, voluta(ax / U, y / U, 20 / U, 41.5 / U, 8.6 / U, np.pi * .55, 1.55, 2.0 / U, -1) * .15 + .26 * (voluta(ax / U, y / U, 20 / U, 41.5 / U, 8.6 / U, np.pi * .55, 1.55, 2.0 / U, -1) > .02))
    # Hoja que abraza el codo y otra bajo el platillo.
    c, s = np.cos(-.62), np.sin(-.62); u, v = (ax - 25) * c + (y - 57.5) * s, -(ax - 25) * s + (y - 57.5) * c
    h = hoja(u / U, v / U, 21 / U, 5.6 / U, 4, .18) * .20; H = np.where(h > .01, np.maximum(H, h + .40), H)
    h = hoja((25 - y) / U, (ax - 42.6) / U, 15 / U, 4.6 / U, 3) * .16; H = np.where(h > .01, np.maximum(H, h + .36), H)
    # Escudo del centro: cartela con hoja arriba, hoja abajo y botón.
    r = np.hypot(x / 11.5, (y - 36) / 21); esc = np.sqrt(np.clip(1 - r ** 2.6, 0, 1)); H = np.where(r < 1, np.maximum(H, .34 + esc * .20), H)
    aro = np.sqrt(np.clip(1 - ((r - .80) / .13) ** 2, 0, 1)); H = np.where((r > .66) & (r < .94), np.maximum(H, .50 + aro * .09), H)
    for sentido, y0, largo in ((-1, 25, 27), (1, 47, 29)):
        h = hoja((y - y0) * sentido / U, x / U, largo / U, 8.4 / U, 4) * .30; H = np.where(h > .01, np.maximum(H, h + .44), H)
    H = np.where(np.hypot(x, y - 36) < 6.4, .62 + perla(x, y - 36, 6.4) * .20, H)
    fl = flor(x / U, (y - 36) / U, 6.0 / U, 8, .34); H = np.where(fl > .04, np.maximum(H, .62 + fl * .22), H)
    # Platillo y casquillo, torneados.
    w = ax - BRAZO; ay = y
    torno = perfil(ay, [(-1.5, 12.8), (.4, 13.3), (1.2, 12.8), (2.6, 9.4), (4.0, 5.6), (5.0, 3.6), (6.0, 3.4), (7.2, 5.0), (8.6, 5.0), (9.8, 3.2), (12, 2.6), (13.5, 0)])
    m = (ay >= -.2) & (ay < 13.4) & (np.abs(w) < torno); H = np.where(m, np.sqrt(np.clip(torno ** 2 - w * w, 0, None)) / U + .30, H)
    luz, chispa, _ = luz_de(H, 1 / detalle / U, [((-.12, -.72, .68), .80), ((-.7, -.1, .6), .22), ((.7, -.1, .6), .22)], 1.0, 1.25)
    cerca = np.exp(-(np.hypot(w, (y + 20) * .8) / 34) ** 2)                              # Más oro cuanto más cerca de la llama.
    v = np.clip((luz + chispa) * (1.22 + .55 * cerca) * (1 + .03 * ruido(H.shape, 1.6 * detalle, 6)), 0, 1)
    rgb = RAMPA(v, ORO); a = gaussian_filter((H > .012).astype(float), .8)
    # Boca del platillo, vista un poco desde arriba, con la luz de la llama dentro.
    e = np.hypot(w / 13.0, (y + .2) / 2.7); boca = np.clip((1 - e) * 9, 0, 1); dentro = np.hypot(w / 11.4, (y + .1) / 1.9)
    tono = np.where(dentro[..., None] < 1, np.array([.98, .74, .36]) * (.60 + .40 * np.clip(1 - np.abs(w) / 12, 0, 1))[..., None], np.array([1, .90, .62]))
    rgb = rgb * (1 - boca[..., None]) + tono * boca[..., None]; a = np.maximum(a, boca)
    # Sombra sobre la madera.
    desplazada = np.roll(a, (int(3.6 * detalle), 0), (0, 1)); sombra = gaussian_filter(desplazada, 1.7 * detalle) * .62 * np.clip((34 - ax) / 4, 0, 1)
    al = np.maximum(a, sombra * (1 - a)); rgb = rgb * (a / np.maximum(al, 1e-3))[..., None]
    # Las dos velas, una reflejada, apoyadas en el platillo.
    cera = Image.open(D + 'cera.webp').convert('RGBA').resize((round(19 * detalle), round(48 * detalle)), Image.LANCZOS)
    for s in (-1, 1):
        c = np.asarray(cera if s < 0 else cera.transpose(Image.FLIP_LEFT_RIGHT)).astype(float) / 255; ch, cw = c.shape[:2]
        x0 = round((AW / 2 + s * BRAZO - 9.5) * detalle); y0 = round((PLATO + .9 - 48) * detalle)
        ca = c[..., 3:]; zona = (slice(y0, y0 + ch), slice(x0, x0 + cw))
        nuevo = ca[..., 0] + al[zona] * (1 - ca[..., 0]); rgb[zona] = (c[..., :3] * ca + rgb[zona] * (al[zona] * (1 - ca[..., 0]))[..., None]) / np.maximum(nuevo, 1e-3)[..., None]; al[zona] = nuevo
    guardar('aplique.webp', rgb, al, detalle, 3, 92)


# ---- Cornisa y rodapié: van con la pared, así que se repiten cada 160 puntos como ella
def tira(nombre, alto, relieve, oro, detalle=6, periodo=160, luces=None, material=NOGAL, sube=1.0):
    x, y = lienzo(periodo * 2, alto, detalle); H = relieve(x, y); luz, chispa, _ = luz_de(H, 1 / detalle / U, luces or [((-.18, -.62, .75), 1.0), ((0, .8, .5), .20)])
    corte = slice(int(periodo * .5 * detalle), int(periodo * 1.5 * detalle))
    r = np.random.default_rng(9).standard_normal((H.shape[0], periodo * detalle)); veta = gaussian_filter(r, (.30 * detalle, 22 * detalle), mode='wrap'); veta = np.tile(veta / veta.std(), 2)
    k = np.clip(gaussian_filter(oro(x, y).astype(float), .8), 0, 1)[..., None]
    rgb = RAMPA(np.clip((luz * 1.05 * (1 + .06 * np.clip(veta, -2, 2)) + chispa * .7) * sube, 0, 1), material) * (1 - k) + RAMPA(np.clip((luz + chispa) * 1.25 * sube, 0, 1), ORO) * k
    guardar(nombre, rgb[:, corte], np.ones(H.shape)[:, corte], detalle, 3)


def cornisa(x, y):
    h = perfil(y, [(0, 1.30), (3.0, 1.30), (4.4, 1.12), (5.0, 1.12), (5.4, 1.20), (6.8, 1.20), (7.2, .95), (8.0, .62), (14.2, .62), (14.4, .70), (15.6, .70), (15.8, .46), (16.4, .46), (23.0, .16), (23.4, .24), (24.6, .24), (25.0, 0), (26, 0)])
    diente = (np.abs(rosca(x, 8)) < 2.7) & (y > 8.4) & (y < 13.8); h = np.where(diente, .94, h)
    s = 16.0; ovo = hoja((23.2 - y) / U, rosca(x, s) / U, 7.4 / U, 5.0 / U, 1) * .34; dardo = hoja((23.2 - y) / U, rosca(x - s / 2, s) / U, 6.8 / U, 1.7 / U, 1) * .24
    return h + np.where((y > 15.8) & (y < 23.2), np.maximum(ovo, dardo), 0)


def rodapie(x, y):
    h = perfil(y, [(0, .06), (.6, .30), (1.8, .36), (3.0, .30), (3.3, .44), (4.8, .46), (6.0, .40), (6.4, .56), (8.6, .60), (10.6, .74), (11.0, .70), (12.0, .70), (12.4, .78), (22.0, .78), (22.4, .72), (23.2, .72), (23.6, .88), (26.0, .96), (28, .90)])
    return h


# ---- Pedestal de las esculturas: esquinas fijas y centro que se estira
def pedestal(detalle=6):
    W, H0 = 120, 110; x, y = lienzo(W, H0, detalle); b = W / 2 - np.abs(x - W / 2); f = H0 - y
    vuelo = perfil(y, [(0, .6), (1, 0), (7, 0), (8, 1.5), (9.4, 1.5), (10, 3.5), (15, 8.5), (16.4, 9.2), (17.6, 9.2), (18.4, 11), (H0 - 25, 11), (H0 - 24, 9.4), (H0 - 22.4, 9.4), (H0 - 21.6, 8), (H0 - 16, 3.4), (H0 - 14.6, 2.6), (H0 - 14, 1.6), (H0, 1.6)])
    z = perfil(vuelo, [(0, 1.5), (11, .55)]); dentro = b > vuelo
    h = np.where(dentro, z - .12 * np.clip((1.6 - (b - vuelo)) / 1.6, 0, 1), 0)
    marco = np.maximum(np.clip((b - 11), 0, None), 0); d = np.minimum(b - 18, np.minimum(y - 26, f - 32))        # Panel rehundido del frente.
    h = np.where((d > 0) & dentro, h - perfil(d, [(0, 0), (.8, .10), (1.6, .02), (3.4, .02), (4.4, .12), (6, .14)]), h)
    oro = dentro & (((y > 7.6) & (y < 9.8)) | ((y > 15.8) & (y < 18.0)) | ((f > 22) & (f < 24.4)) | ((d > .1) & (d < 1.9)))
    luz, chispa, _ = luz_de(h, 1 / detalle / U, [((-.12, -.60, .78), .95), ((-.7, -.1, .6), .16), ((.7, -.1, .6), .16)], .8)
    veta = gaussian_filter(np.random.default_rng(12).standard_normal(h.shape), (.32 * detalle, 26 * detalle)); veta /= veta.std()
    k = np.clip(gaussian_filter(oro.astype(float), .8), 0, 1)[..., None]
    rgb = RAMPA(np.clip(luz * .86 * (1 + .05 * np.clip(veta, -2, 2)) + chispa * .4, 0, 1), NOGAL) * (1 - k) + RAMPA(np.clip((luz + chispa) * 1.25, 0, 1), ORO) * k
    a = gaussian_filter(dentro.astype(float), .7); guardar('pedestal.webp', rgb, a, detalle, 3)


# ---- Parqué en espiga y techo de casetones: planos que luego se tumban en perspectiva
def parque(detalle=4, final=2):
    W, A = 720, 256; n, periodo = 5, 144; w = periodo / (np.sqrt(2) * n)
    x, y = lienzo(W, A, detalle); a, b = (x + y) / np.sqrt(2) / w, (y - x) / np.sqrt(2) / w
    i, j = np.floor(a), np.floor(b); k = np.mod(i - j, 2 * n); tumbada = k < n
    largo = np.where(tumbada, k + (a - i), 2 * n - 1 - k + (b - j)); ancho = np.where(tumbada, b - j, a - i)      # Dónde cae cada punto dentro de su tabla.
    ci = np.where(tumbada, i - k + n / 2, i + .5); cj = np.where(tumbada, j + .5, j - (2 * n - 1 - k) + n / 2)
    px, py = (ci - cj) * w / np.sqrt(2), (ci + cj) * w / np.sqrt(2); clave = np.round(np.mod(px, W) * 7.0) * 911 + np.round(py * 7.0) * 37
    azar = lambda s: np.mod(np.sin(clave * .0137 + s * 12.9898) * 43758.5453, 1)
    tono = .84 + .32 * azar(1)
    # Veta: ruido alargado en el sentido de cada tabla.
    g = np.random.default_rng(21); r1 = gaussian_filter(g.standard_normal((512, 2048)), (1.5, 60), mode='wrap'); r2 = gaussian_filter(g.standard_normal((512, 2048)), (5, 160), mode='wrap'); r1 /= r1.std(); r2 /= r2.std()
    u, v = np.mod(largo * w * 7 + azar(2) * 2048, 2048).astype(int), np.mod(ancho * w * 7 + azar(3) * 512, 512).astype(int)
    veta = 1 + .085 * np.clip(r1[v, u], -2.5, 2.5) + .10 * np.clip(r2[v, u], -2, 2)
    canto = np.minimum(np.minimum(ancho, 1 - ancho), np.minimum(largo, n - largo)) * w
    junta = suave(.10, .75, canto); bisel = np.where(tumbada, .5 - ancho, ancho - .5)
    luz = (.40 + .055 * (azar(4) - .5) + np.where(tumbada, .035, -.025)) * tono * veta * (.30 + .70 * junta) + .05 * np.exp(-((canto - 1.0) / .45) ** 2) * (bisel > 0)
    rgb = RAMPA(np.clip(luz * 1.12, 0, 1), NOGAL); guardar('suelo.webp', rgb, np.ones(luz.shape), detalle, final, 82)


def casetones(detalle=4, final=2):
    W, A, P, Q = 720, 132, 120, 66; x, y = lienzo(W, A, detalle); u, v = rosca(x - P / 2, P), rosca(y - Q / 2, Q)
    d = np.minimum(P / 2 - np.abs(u), Q / 2 - np.abs(v)); h = perfil(d, [(0, .9), (7.5, .9), (8.5, .98), (10, .98), (10.8, .62), (13, .40), (13.6, .46), (15, .46), (15.6, .30), (19, .20)])
    fl = flor(u / U, v / U, 13 / U, 8, .28); h = h + fl * .35; oro = ((d > 8.2) & (d < 10.3)) | ((d > 13.3) & (d < 15.2)) | (fl > .05)
    luz, chispa, _ = luz_de(h, 1 / detalle / U, [((-.1, .62, .74), 1.0)]); k = np.clip(gaussian_filter(oro.astype(float), .8), 0, 1)[..., None]
    veta = gaussian_filter(np.random.default_rng(30).standard_normal(h.shape), (.4 * detalle, 24 * detalle), mode='wrap'); veta /= veta.std()
    rgb = RAMPA(np.clip(luz * .92 * (1 + .10 * np.clip(veta, -2, 2)) + chispa * .4, 0, 1), NOGAL) * (1 - k) + RAMPA(np.clip((luz + chispa) * 1.1, 0, 1), ORO) * k
    guardar('techo.webp', rgb, np.ones(h.shape), detalle, final, 82)


if __name__ == '__main__':
    fila, detalle = columna(); luz_en_madera(fila, detalle); aplique(); pedestal()
    tira('cornisa.webp', 26, cornisa, lambda x, y: ((y > 5.1) & (y < 7.1)) | ((y > 14.2) & (y < 24.9)), sube=.84)
    tira('rodapie.webp', 28, rodapie, lambda x, y: (y > 3.1) & (y < 6.1), sube=.72)
    parque(); casetones()
