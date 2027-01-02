"""Construye la sala: columnas, apliques de las velas, cornisa, rodapié, parqué, techo de casetones y el letrero de pie.

Usa la misma talla y el mismo oro que `scripts/marcos.py`, y pone las velas donde están de verdad para que la madera se
encienda a su alrededor. Medidas en puntos de pantalla. Uso, desde la carpeta del proyecto: python3 scripts/sala.py"""
import numpy as np
from scipy.interpolate import PchipInterpolator
from scipy.ndimage import gaussian_filter
from scipy.spatial import cKDTree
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


class Bronce:
    """Piezas de metal con volumen de verdad: guarda, en cada punto, la más cercana y hacia dónde mira su superficie."""
    def __init__(self, x, y):
        self.x, self.y = x, y; self.z = np.full(x.shape, -99.0); self.n = np.zeros(x.shape + (3,)); self.n[..., 2] = 1

    def pon(self, donde, z, nx, ny, nz):
        m = donde & (z > self.z); self.z[m] = z[m]; q = np.sqrt(nx ** 2 + ny ** 2 + nz ** 2) + 1e-9
        for k, v in enumerate((nx, ny, nz)): self.n[..., k][m] = (v / q)[m]

    def torno(self, cx, nodos, z0=0.0, gajos=0, hondo=0.0, tramo=(0, 0)):
        """Pieza torneada de eje vertical. Con `gajos`, lleva estrías en ese tramo."""
        ys, rs = np.array(nodos, float).T; f = PchipInterpolator(ys, rs); y = np.clip(self.y, ys[0], ys[-1]); r = np.maximum(f(y), 0); dr = f.derivative()(y)
        dx = self.x - cx; m = (self.y >= ys[0]) & (self.y <= ys[-1]) & (np.abs(dx) < r); z = np.sqrt(np.clip(r * r - dx * dx, 0, None)); t = np.arcsin(np.clip(dx / np.maximum(r, 1e-6), -1, 1)); giro = 0
        if gajos: giro = hondo * np.sin(gajos * t) * suave(tramo[0], tramo[0] + 3, self.y) * (1 - suave(tramo[1] - 3, tramo[1], self.y))
        self.pon(m, z + z0, np.sin(t) + giro * np.cos(t), -np.clip(dr, -4, 4), np.cos(t) - giro * np.sin(t))

    def tubo(self, puntos, radios, z0=0.0, sube=0.0):
        """Tubo que sigue una curva y se afina. `sube`: cuánto se separa de la pared hasta el final."""
        q = np.asarray(puntos); d, i = cKDTree(q).query(np.stack([self.x.ravel(), self.y.ravel()], 1), distance_upper_bound=radios.max() + 1); d, i = d.reshape(self.x.shape), i.reshape(self.x.shape)
        ok = np.isfinite(d); i = np.where(ok, i, 0); r = radios[i]; m = ok & (d < r); z = np.sqrt(np.clip(r * r - np.where(ok, d, 0) ** 2, 0, None))
        self.pon(m, z + z0 + sube * i / len(q), self.x - q[i, 0], self.y - q[i, 1], z)


def bezier(p, n=2400):
    t = np.linspace(0, 1, n)[:, None]; p = np.array(p, float); return (1 - t) ** 3 * p[0] + 3 * (1 - t) ** 2 * t * p[1] + 3 * (1 - t) * t * t * p[2] + t ** 3 * p[3]


def pulir(n, llamas=None, x=None, y=None, fuerza=1.0):
    """Oro pulido: lo que se ve en él es la sala reflejada. `n`: normales con la y hacia abajo. Devuelve color de pantalla."""
    R = np.dstack([2 * n[..., 2] * n[..., 0], -2 * n[..., 2] * n[..., 1], 2 * n[..., 2] ** 2 - 1]); alto = R[..., 1]
    foco = np.array([-.16, .80, .58]); foco /= np.linalg.norm(foco); c = R @ foco
    sala = .10 + .52 * suave(-.05, .95, alto) + .16 * suave(.1, 1, -alto); sala = sala * (1 - .50 * np.exp(-((alto + .06) / .18) ** 2))
    luz = sala + 1.55 * np.exp((c - 1) / .055) + .42 * np.exp((c - 1) / .30) + .16 * suave(.2, 1, R[..., 2])
    color = np.array([1.0, .555, .115]) * (luz * fuerza * 1.2)[..., None] + np.array([.55, .50, .36]) * (np.exp((c - 1) / .035) * fuerza)[..., None]
    for lx, ly in llamas or ():
        d = np.dstack([lx - x, -(ly - y), np.full_like(x, 9.0)]); lejos = np.linalg.norm(d, axis=2); c = (R * d).sum(2) / lejos
        color = color + np.array([1.0, .47, .10]) * ((.95 * np.exp((c - 1) / .10) + .30 * np.clip(c, 0, 1)) * np.exp(-lejos / 46))[..., None]
    borde = (1 - np.clip(n[..., 2], 0, 1)) ** 4; color = color + borde[..., None] * np.array([.10, .085, .06])
    color = color / (1 + .30 * color); return np.clip(color, 0, 1) ** (1 / 2.05)


def tallar_aplique(b, ax, y, brazos=True):
    # Rosetón que lo sujeta a la columna.
    for r0, r1, h in ((0, 14.6, 1.0), (11.2, 13.6, 2.6), (0, 9.6, 2.2)):
        d = np.hypot(ax, y - 55); medio, w = (r0 + r1) / 2, (r1 - r0) / 2
        if r0: q = np.clip(1 - ((d - medio) / w) ** 2, 0, 1); b.pon(np.abs(d - medio) < w, h + w * np.sqrt(q), ax / d * (d - medio), (y - 55) / d * (d - medio), w * np.sqrt(q))
        else: k = suave(.72, 1, d / r1) * 1.2; b.pon(d < r1, np.full_like(ax, h), ax / np.maximum(d, 1e-6) * k, (y - 55) / np.maximum(d, 1e-6) * k, np.ones_like(ax))
    a = np.arctan2(y - 55, ax); paso = np.pi / 15; q = (np.round(a / paso)) * paso; px, py = 12.4 * np.cos(q), 55 + 12.4 * np.sin(q); d = np.hypot(ax - px, y - py); z = np.sqrt(np.clip(1.25 ** 2 - d * d, 0, None)); b.pon(d < 1.25, z + 4.2, ax - px, y - py, z)
    # Brazos: bajan, se abren y suben hasta el platillo; la voluta nace de ellos sin que se note la unión.
    if brazos: brazo = np.concatenate([bezier([(4, 60), (12, 79), (31, 82), (38.5, 61)]), bezier([(38.5, 61), (42.6, 49), (43.2, 34), (BRAZO, 15)])[1:]]); u = np.linspace(0, 1, len(brazo))
    if brazos: t = np.linspace(0, 1, 5000); ang = np.pi * .70 - t * 1.72 * 2 * np.pi; rad = 14.6 * (1 - t) ** 1.55 + .6; rizo = np.stack([21.8 + rad * np.cos(ang), 60.2 + rad * np.sin(ang)], 1)
    if brazos: b.tubo(rizo, 2.3 - 1.25 * t, 5, 1.0); d = np.hypot(ax - 21.8, y - 60.2); z = np.sqrt(np.clip(2.3 ** 2 - d * d, 0, None)); b.pon(d < 2.3, z + 6.6, ax - 21.8, y - 60.2, z)
    if brazos: zarcillo = bezier([(35.5, 68), (42, 74), (50, 71), (49.5, 64.5)]); b.tubo(zarcillo, np.linspace(1.9, .75, 2400), 7); d = np.hypot(ax - 49.3, y - 63.4); z = np.sqrt(np.clip(1.75 ** 2 - d * d, 0, None)); b.pon(d < 1.75, z + 8, ax - 49.3, y - 63.4, z)
    if brazos: b.tubo(brazo, 3.0 - .95 * suave(0, .9, u), 6, 6)
    # Nudos del brazo y balaustre del centro.
    if brazos: b.torno(BRAZO + .75, [(26.4, 1.9), (27.4, 3.0), (28.4, 3.5), (29.4, 3.0), (30.4, 1.9)], 12)
    b.torno(0, [(-1, 0), (.2, 1.5), (2, 2.3), (3.8, 1.5), (5, 1.0), (6.6, 1.5), (10, 4.0), (14.5, 5.7), (19, 4.9), (22, 2.9), (23, 2.7), (24, 4.3), (25.2, 4.9), (26.4, 4.3), (27.4, 2.8), (30, 2.9), (35, 6.6), (40, 8.7), (44, 8.2), (47, 6.0),
                (48.4, 5.6), (49.4, 7.6), (50.8, 8.5), (52.2, 8.0), (54, 7.4), (57, 7.6), (60, 7.2), (62, 7.8), (63.4, 8.4), (64.8, 7.4), (66, 5.6), (68, 6.3), (72, 6.6), (80, 4.6), (87, 2.5), (89, 2.2), (90, 3.3), (91.2, 3.8), (92.4, 3.2), (93.4, 1.7),
                (94.4, 1.6), (96.6, 3.0), (98.8, 3.1), (101, 1.8), (103.4, .5), (104.4, 0)], 9, 0)
    for tramo, k, h in (((7, 22), 9, .42), ((29, 47), 11, .50), ((67, 88), 9, .55)):                       # Gallones y estrías.
        m = (y > tramo[0]) & (y < tramo[1]) & (b.z > 9) & (ax < 9.2); r = np.maximum(np.hypot(ax, b.z - 9), 1e-3); t2 = np.arctan2(ax, b.z - 9); g = h * np.sin(2 * k * t2) * suave(tramo[0], tramo[0] + 4, y) * (1 - suave(tramo[1] - 4, tramo[1], y)) * m
        b.n[..., 0] += g * np.cos(t2); b.n[..., 2] -= g * np.sin(t2) * .6
    # Portavelas y platillo, torneados.
    if brazos: b.torno(BRAZO, [(2.6, 9.8), (3.6, 6.4), (4.6, 3.6), (5.4, 3.0), (6.2, 4.4), (7.2, 5.0), (8.2, 4.4), (9.0, 3.0), (10.2, 3.2), (12.2, 4.3), (14.4, 4.0), (16.4, 2.6), (17.4, 2.2), (18.0, 3.0), (18.8, 3.3), (19.6, 2.9), (20.4, 1.9)], 13)
    if brazos: b.torno(BRAZO, [(-1.0, 12.9), (-.3, 14.0), (.5, 14.1), (1.2, 13.2), (2.2, 11.0), (3.0, 8.8)], 13)
    return b


def aplique(detalle=8, uno=False):
    """Aplique de bronce dorado: un balaustre torneado, dos brazos en curva con su voluta y los platillos de las velas.
    `uno`: solo con el brazo de la izquierda, para la columna que separa una sala con velas de otra sin ellas."""
    x, y = lienzo(AW, AH, detalle); x = x - AW / 2; y = y - PLATO; ax = np.abs(x); b = Bronce(ax, y)      # y = 0 en el platillo; se talla media pieza.
    b = tallar_aplique(b, ax, y)
    if uno: solo = tallar_aplique(Bronce(ax, y), ax, y, False); m = x > 0; b.z[m] = solo.z[m]; b.n[m] = solo.n[m]
    lados = (-1,) if uno else (-1, 1); queda = (x < 0) if uno else np.ones(x.shape)
    n = b.n / np.linalg.norm(b.n, axis=2, keepdims=True); n[..., 0] *= np.where(x < 0, -1, 1); z = b.z; hay = z > -50
    rgb = pulir(n, [(s * BRAZO, -26) for s in lados], x, y)
    # Unas piezas se hacen sombra a otras.
    base = np.where(hay, z, 0); tapa = sum(k * np.clip(gaussian_filter(base, s * detalle) - base, 0, None) for s, k in ((.7, .20), (2.0, .10), (4.5, .035))); lado = np.clip(gaussian_filter(np.roll(base, int(2.4 * detalle), 0), 1.2 * detalle) - base - 1.5, 0, None) * .045
    rgb = rgb * np.exp(-(tapa + lado) * .62)[..., None]; a = gaussian_filter(hay.astype(float), .9)
    lleno = np.stack([gaussian_filter(rgb[..., k] * hay, 2.5) for k in range(3)], -1) / np.maximum(gaussian_filter(hay.astype(float), 2.5), 1e-3)[..., None]; rgb = np.where(hay[..., None], rgb, lleno)
    # Boca del platillo, vista un poco desde arriba, con la luz de la llama dentro.
    w = ax - BRAZO; e = np.hypot(w / 13.9, (y + .7) / 2.6); boca = np.clip((1 - e) * 12, 0, 1) * queda; d = np.hypot(w / 12.2, (y + .55) / 1.75)
    dentro = np.array([1.0, .80, .43]) * (.55 + .42 * np.exp(-(w / 7.5) ** 2) + .10 * suave(.4, 1, d) * (y > -.55))[..., None]; filo = np.array([1.0, .93, .70]) * (.80 + .20 * (y < -.7))[..., None]
    tono = np.where(d[..., None] < 1, dentro, filo); rgb = rgb * (1 - boca[..., None]) + tono * boca[..., None]; a = np.maximum(a, boca)
    # Sombra sobre la madera: una pegada al metal y otra más ancha.
    cae = lambda dy, s: gaussian_filter(np.roll(a, int(dy * detalle), 0), s * detalle); sombra = np.clip(cae(2.2, 1.1) * .50 + cae(6.0, 3.6) * .46, 0, .82) * np.clip((33 - ax) / 6, 0, 1)
    # Se desvanece antes de que acabe la imagen: si no, se ve el corte sobre la columna.
    fila = np.arange(a.shape[0])[:, None] / detalle; sombra = sombra * np.clip((a.shape[0] / detalle - 1 - fila) / 11, 0, 1) * np.clip((fila - 1) / 8, 0, 1)
    al = np.maximum(a, sombra * (1 - a)); rgb = rgb * (a / np.maximum(al, 1e-3))[..., None]
    # Las dos velas, una reflejada, apoyadas en el platillo.
    cera = Image.open(D + 'cera.webp').convert('RGBA').resize((round(19 * detalle), round(48 * detalle)), Image.LANCZOS)
    for s in lados:
        c = np.asarray(cera if s < 0 else cera.transpose(Image.FLIP_LEFT_RIGHT)).astype(float) / 255; ch, cw = c.shape[:2]
        x0 = round((AW / 2 + s * BRAZO - 9.5) * detalle); y0 = round((PLATO + .5 - 48) * detalle)
        ca = c[..., 3:]; zona = (slice(y0, y0 + ch), slice(x0, x0 + cw))
        nuevo = ca[..., 0] + al[zona] * (1 - ca[..., 0]); rgb[zona] = (c[..., :3] * ca + rgb[zona] * (al[zona] * (1 - ca[..., 0]))[..., None]) / np.maximum(nuevo, 1e-3)[..., None]; al[zona] = nuevo
    guardar('aplique-uno.webp' if uno else 'aplique.webp', rgb, al, detalle, 4, 92)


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


# ---- Letrero de pie, de latón: base redonda en el suelo, poste y panel inclinado hacia atrás. El nombre de la sala lo pone la app.
# El panel mira hacia la izquierda, a la obra: está girado `giro` grados sobre el poste y echado `caida` grados hacia atrás. La app
# coloca el nombre con las mismas cuentas (`src/ui/letrero.tsx`), que son las de `perspective() rotateY() rotateX()`.
LETRERO = dict(ancho=196, alto=318, eje=74, suelo=294, panel=(126, 91), centro=62, giro=-24, caida=24, ojo=400)


def letrero(detalle=6):
    L = LETRERO; x, y = lienzo(L['ancho'], L['alto'], detalle); x = x - L['eje']; suelo, (pw, ph), ojo = L['suelo'], L['panel'], L['ojo']
    (cg, sg), (cc, sc) = [(np.cos(np.radians(a)), np.sin(np.radians(a))) for a in (L['giro'], L['caida'])]
    ejes = np.array([[cg, sg * sc, sg * cc], [0, cc, -sc], [-sg, cg * sc, cg * cc]])      # A lo ancho, a lo alto y hacia fuera.
    poner = lambda u, v, w=0: (lambda p: p[:2] * ojo / (ojo - p[2]))(ejes @ [u, v, w])
    # El centro del panel, de modo que el poste lo agarre por la mitad de su canto de abajo.
    mx, my = -poner(0, ph / 2)[0], L['centro']; yb = my + poner(0, ph / 2)[1]
    capas = []                                              # De atrás adelante: color y cuánto tapa.
    borde = lambda d: np.clip(d * detalle / 1.6 + .5, 0, 1)
    # Metal redondo: el foco le da por la izquierda, y por la derecha recoge las velas. `nx`, `ny`: hacia dónde mira cada punto.
    brunido = lambda nx, ny: .20 + .74 * np.exp(-((nx + .40 - .25 * ny) / .24) ** 2) + .26 * np.exp(-((nx - .70) / .16) ** 2) + .16 * np.exp(-((nx + .05) / .30) ** 2) - .30 * ny
    # Sombras en el parqué: una pegada a la base y otra ancha, que cae hacia el lado contrario al foco.
    rx, ry, grueso = 43.0, 10.4, 3.6
    q = lambda dx, dy, a, b: np.hypot((x - dx) / a, (y - suelo - dy) / b)
    som = .72 * (1 - suave(.80, 1.16, q(1.5, 4.6, rx + 2, ry + 2))) + .40 * (1 - suave(.2, 1.0, q(20, 5, 78, 15)))
    # El poste y el panel, alargados sobre el suelo.
    t = np.clip((x - 20) / 88, 0, 1); som = np.maximum(som, .30 * np.exp(-((y - suelo - 3 - 5 * t) / (1.6 + 2.6 * t)) ** 2) * suave(.05, .3, t) * (1 - suave(.7, 1, t)))
    capas.append((np.zeros(x.shape + (3,)) + [.035, .016, .006], np.clip(som, 0, .8)))
    # Reflejo de la base en la madera encerada.
    r = q(0, grueso + 2.2, rx - 1, ry); capas.append((np.zeros(x.shape + (3,)) + [.62, .40, .15], .20 * (1 - suave(.72, 1.05, r)) * np.clip((y - suelo - 4) / 5, 0, 1)))
    # Base: el canto y la cara de arriba, torneada, con el brillo en abanico que deja el torno.
    dentro = np.sqrt(np.clip(1 - (x / rx) ** 2, 0, 1)) * ry; canto = np.minimum(np.minimum(rx - np.abs(x), y - suelo + .5), suelo + dentro + grueso - y)
    fi = np.arcsin(np.clip(x / rx, -1, 1)); capas.append((RAMPA(np.clip(brunido(np.sin(fi), .1) * .80, 0, 1), ORO), borde(canto)))
    rr = q(0, 0, rx, ry); an = np.arctan2((y - suelo) / ry, x / rx); vuelta = lambda a: np.angle(np.exp(1j * (an - a)))
    abanico = sum(f * np.exp(-(vuelta(a) / s) ** 2) for a, s, f in ((-2.35, .40, .34), (.80, .34, .26), (2.45, .22, .14), (-.70, .22, .10)))
    surco = gaussian_filter(np.random.default_rng(3).standard_normal(900), 1.1); surco = np.interp(rr * 600, np.arange(900), surco / surco.std())
    tono = .50 + abanico * suave(.04, .5, rr) + .020 * surco - .12 * np.exp(-((rr - .955) / .018) ** 2) + .30 * suave(.965, .985, rr) * (y > suelo - 4)
    tono = tono - .30 * np.exp(-((y - suelo - .06 * x) / 1.7) ** 2) * suave(2, 9, x) * (1 - suave(24, 40, x)) - .26 * np.exp(-(np.hypot(x - 1.5, (y - suelo) * 3.4) / 10) ** 2)
    capas.append((RAMPA(np.clip(tono, 0, 1), ORO), borde((1 - rr) * ry * 1.6)))
    # Poste torneado: casquillo arriba, donde agarra el panel, y una media caña abajo, donde entra en la base.
    b = Bronce(x, y); b.torno(0, [(yb - 12, 2.1), (yb + 1, 2.1), (yb + 3, 2.5), (yb + 11, 3.3), (yb + 12.5, 3.7), (yb + 14, 3.3), (yb + 15, 2.75), (yb + 30, 2.75), (suelo - 24, 2.85), (suelo - 11, 2.95), (suelo - 9.6, 3.9), (suelo - 8.4, 4.3), (suelo - 7.2, 3.8), (suelo - 6, 3.7), (suelo - 3.2, 5.0), (suelo - 1.2, 7.6), (suelo + .6, 9.2), (suelo + 1.2, 9.3)])
    n = b.n / np.linalg.norm(b.n, axis=2, keepdims=True); hay = b.z > -50; pie = suelo + 1.2 * np.sqrt(np.clip(1 - (x / 9.3) ** 2, 0, 1)) - .6
    luz = (1 - .55 * np.exp(-np.clip(y - yb, 0, None) / 7)) * (1 - .30 * np.exp(-np.clip(suelo - y, 0, None) / 5)); a = gaussian_filter((hay & (y < pie)).astype(float), .9)
    capas.append((RAMPA(np.clip(brunido(n[..., 0], n[..., 1]) * luz, 0, 1), ORO), a))
    # Panel: de cada punto del dibujo, qué punto del panel le toca. El canto asoma por abajo y por la derecha, que es el lado más cercano.
    def hoja_de(fondo):
        X, Y = x - mx, y - my; c = ejes @ [0, 0, fondo]
        a, b, e = ojo * ejes[0, 0] + X * ejes[2, 0], ojo * ejes[0, 1] + X * ejes[2, 1], X * (ojo - c[2]) - ojo * c[0]
        f, g, h = ojo * ejes[1, 0] + Y * ejes[2, 0], ojo * ejes[1, 1] + Y * ejes[2, 1], Y * (ojo - c[2]) - ojo * c[1]
        det = a * g - b * f; u, w = (e * g - b * h) / det, (a * h - e * f) / det
        ax, ay = np.abs(u) - pw / 2 + 3.2, np.abs(w) - ph / 2 + 3.2
        return u, w, 3.2 - np.hypot(np.maximum(ax, 0), np.maximum(ay, 0)) - np.minimum(np.maximum(ax, ay), 0)
    for f in np.linspace(-4.2, -.3, 9):
        u, w, d = hoja_de(f); lado = suave(-2.5, 1, np.abs(u) - pw / 2 - (np.abs(w) - ph / 2)); tono = .24 + .30 * lado + .10 * (f > -.9) - .06 * (f < -3.4)
        capas.append((RAMPA(np.clip(tono, 0, 1), ORO), borde(d)))
    u, cy, d = hoja_de(0); v = .5 - cy / ph
    H = perfil(d, [(0, .04), (.8, .20), (2.0, .27), (3.6, .27), (4.2, .22), (4.9, .13), (200, .13)]); H = H - .055 * np.exp(-((d - 7.6) / .55) ** 2)
    luz, ch, _ = luz_de(H, 1 / detalle / U, [((-.62, -.60, .60), .78), ((.80, -.10, .45), .26)], .9)
    raya = gaussian_filter(np.random.default_rng(11).standard_normal(x.shape), (.5, 24 * detalle)); raya /= raya.std(); mancha = ruido(x.shape, 30, 5)
    brillo = np.exp(-((u + cy * 1.2 + 26) / 20) ** 2) + .55 * np.exp(-((u + cy * 1.2 - 4) / 5) ** 2) + .30 * np.exp(-((u + cy * 1.2 - 46) / 9) ** 2)
    campo = suave(4.9, 6, d); tono = (luz * 1.50 + ch * 1.1) * (1 - campo) + (.66 + .020 * raya + .03 * mancha + .13 * brillo + .07 * (v - .5) - .05 * np.exp(-(d - 5) / 4) + (luz - np.median(luz[campo > .9])) * .8) * campo
    capas.append((RAMPA(np.clip(tono, 0, 1), ORO), borde(d)))
    rgb, al = np.zeros(x.shape + (3,)), np.zeros(x.shape)
    for c, a in capas:
        nuevo = a + al * (1 - a); rgb = (c * a[..., None] + rgb * (al * (1 - a))[..., None]) / np.maximum(nuevo, 1e-4)[..., None]; al = nuevo
    orilla = np.minimum(np.minimum(x + L['eje'], L['ancho'] - L['eje'] - x), L['alto'] - y); al = al * np.clip(orilla / 5, 0, 1)
    guardar('letrero.webp', rgb, al, detalle, 3, 90)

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


def casetones(detalle=6, final=3):
    """Techo de nogal con casetones hondos: molduras finas, fondo lacado en el azul de la pared y rosetón dorado."""
    W, A, P, Q = 720, 144, 90, 72; x, y = lienzo(W, A, detalle); u, v = rosca(x - P / 2, P), rosca(y - Q / 2, Q); d = np.minimum(P / 2 - np.abs(u), Q / 2 - np.abs(v))
    h = perfil(d, [(0, 9), (4.6, 9), (5.2, 9.5), (6.4, 9.5), (7.0, 8.8), (8.4, 8.2), (10.4, 6.2), (12.0, 5.2), (12.6, 5.5), (13.6, 5.5), (14.2, 4.6), (15.6, 3.6), (17.0, 3.2), (17.6, 1.2), (19, 1.0)])
    r, t = np.hypot(u, v), np.arctan2(v, u)
    # Rosetón de dos vueltas de pétalos, y un botón en cada cruce de vigas.
    def corona(R, k, giro, alto): borde = R * (.80 + .20 * np.abs(np.cos((t + giro) * k / 2)) ** .8); q = np.clip(1 - (r / borde) ** 3, 0, 1); return np.sqrt(q) * alto * (.55 + .45 * np.abs(np.cos((t + giro) * k / 2)) ** .7) * (r < borde)
    flor2 = np.maximum(np.maximum(corona(12.6, 10, 0, 2.4), corona(8.0, 10, np.pi / 10, 3.7)), np.sqrt(np.clip(3.1 ** 2 - r * r, 0, None)) * 1.0 + 3.0 * (r < 3.1)); h = h + flor2
    cu, cv = rosca(x, P), rosca(y, Q); rc = np.hypot(cu, cv); boton = np.sqrt(np.clip(1 - (rc / 3.4) ** 2, 0, 1)) * 2.6; h = h + boton
    h = gaussian_filter(h, .22 * detalle, mode='wrap'); gx, gy = np.gradient(h, 1 / detalle, axis=1), np.gradient(h, 1 / detalle, axis=0); n = np.dstack([-gx, -gy, np.ones_like(h)]); n /= np.linalg.norm(n, axis=2, keepdims=True)
    # La luz llega de la pared del fondo, que es el borde de abajo del dibujo.
    luces = (((-.10, .74, .66), .74), ((.45, .35, .8), .16), ((0, -.6, .7), .10)); difusa = sum(k * np.clip(n @ (np.array(l) / np.linalg.norm(l)), 0, 1) for l, k in luces)
    ao = np.exp(-sum(k * np.clip(gaussian_filter(h, s * detalle, mode='wrap') - h, 0, None) for s, k in ((1.0, .26), (3.0, .16), (8.0, .07))))
    azar = np.random.default_rng(30).standard_normal(h.shape); a1 = gaussian_filter(azar, (.5 * detalle, 34 * detalle), mode='wrap'); a2 = gaussian_filter(azar, (34 * detalle, .5 * detalle), mode='wrap'); veta = np.where(P / 2 - np.abs(u) < Q / 2 - np.abs(v), a2 / a2.std(), a1 / a1.std())
    madera = RAMPA(np.clip((.07 + .60 * difusa) * ao * (1 + .055 * np.clip(veta, -2, 2)), 0, 1), NOGAL)
    laca = np.array([.052, .118, .225]) * ((.45 + 1.0 * difusa) * ao * (1.10 - .30 * suave(6, 34, r)))[..., None]
    m = n.copy(); m[..., 1] *= -1; metal = pulir(m, fuerza=.80) * (ao ** .7)[..., None]
    capa = lambda c: np.clip(gaussian_filter(c.astype(float), .10 * detalle, mode='wrap'), 0, 1)[..., None]
    k = capa(d > 17.4); rgb = madera * (1 - k) + laca * k
    k = capa(((d > 5.0) & (d < 6.7)) | ((d > 12.3) & (d < 13.9)) | (flor2 > .15) | (boton > .15)); rgb = rgb * (1 - k) + metal * k
    guardar('techo.webp', rgb, np.ones(h.shape), detalle, final, 86)


if __name__ == '__main__':
    fila, detalle = columna(); luz_en_madera(fila, detalle); aplique(); aplique(uno=True)
    tira('cornisa.webp', 26, cornisa, lambda x, y: ((y > 5.1) & (y < 7.1)) | ((y > 14.2) & (y < 24.9)), sube=.84)
    tira('rodapie.webp', 28, rodapie, lambda x, y: (y > 3.1) & (y < 6.1), sube=.72)
    parque(); casetones(); letrero()
