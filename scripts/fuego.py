"""Enciende las velas: calcula la llama fotograma a fotograma, la cera que ilumina y cómo cambia la luz alrededor.

La llama es un cuerpo de hollín encendido que se mira a través: por eso el centro satura en blanco, el borde queda
naranja, junto a la mecha hay una zona más oscura y abajo asoma el azul del gas. Las ondas suben desde la mecha y crecen
hacia la punta, como el aire caliente. Todo se repite sin salto. Uso: python3 scripts/fuego.py"""
import json
import numpy as np
from scipy.ndimage import gaussian_filter, zoom
from PIL import Image

D = 'assets/ambiente/'
ANCHO, ALTO, DOBLE = 22, 50, 2            # Tamaño de la llama en pantalla y detalle del dibujo.
CUADROS, COLUMNAS, SEGUNDOS = 96, 12, 3.7
FINO = 3                                  # Se calcula tres veces más grande y se reduce.
rng = np.random.default_rng(11)
suave = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))


def onda(minimo, maximo, caida, subida):
    """Ruido en el tiempo que vuelve al principio al acabar; `subida` es lo que tarda en recorrer la llama."""
    k = np.arange(minimo, maximo + 1)
    peso = k ** -caida * rng.normal(1, .35, k.size); peso /= np.sqrt((peso ** 2).sum() / 2)
    fase = rng.uniform(0, 2 * np.pi, k.size)
    return lambda t, u=0.0: sum(p * np.sin(2 * np.pi * q * (t - subida * np.asarray(u)) + f) for p, q, f in zip(peso, k, fase))


vaiven, serpenteo, izq, der = onda(1, 4, .9, .10), onda(5, 13, .5, .13), onda(4, 15, .7, .15), onda(4, 15, .7, .15)
altura, soplo, fuerza = onda(1, 7, .8, 0), onda(1, 3, .4, 0), onda(3, 16, .7, 0)


def llama(t):
    """Color que emite la llama en el instante t (de 0 a 1)."""
    n = DOBLE * FINO
    y, x = np.mgrid[0:ALTO * n, 0:ANCHO * n]
    x = (x + .5) / n - ANCHO / 2; y = ALTO - 4 - (y + .5) / n         # La mecha asoma en y = 0.
    aire = suave(.35, 1.5, soplo(t))                                  # A ratos entra una corriente y tiembla más.
    alto = 37 + 2.4 * altura(t) - 3.2 * aire + 1.3 * fuerza(t)
    u = np.clip(y / alto, -.2, 1.25); arriba = np.clip(u, 0, 1.2)
    centro = arriba ** 1.7 * (1.15 * vaiven(t, arriba) + (.32 + .75 * aire) * serpenteo(t, arriba) * arriba)
    dx = x - centro
    cuerpo = 6.5 * np.clip(u + .075, 0, 1) ** .50 * np.clip(1 - u, 0, 1) ** .78 * 1.52
    cuerpo = cuerpo * (1 + (.05 + .07 * aire) * arriba * np.where(dx < 0, izq(t, arriba), der(t, arriba)))
    r = np.abs(dx) / np.maximum(cuerpo, .05)
    filo = np.clip((cuerpo - np.abs(dx)) / (1.0 + 1.1 * arriba), 0, 1)
    macizo = np.sqrt(np.clip(1 - r ** 2, 0, 1))
    hueca = np.clip(macizo - .90 * np.sqrt(np.clip(1 - (r / .80) ** 2, 0, 1)), 0, 1) * 1.5
    lleno = suave(.10, .46, u)
    hollin = (hueca * (1 - lleno) * .34 + macizo * lleno) * suave(-.02, .30, u) * filo ** .7
    hollin *= 1 - .74 * suave(.52, 1.04, u) ** 1.25                   # Hacia la punta se enfría.
    hollin *= 1 + .05 * fuerza(t)
    velo = np.exp(-(np.clip(np.abs(dx) - cuerpo, 0, None) / 1.5) ** 1.3) * suave(-.02, .22, u) * (1 - suave(.92, 1.10, u))
    # Hollín encendido: cuanto más grueso, más blanco se ve.
    calor = np.array([1.0, .50, .125]) + np.array([0, .20, .24]) * (suave(.12, .42, u) * (1 - suave(.45, .95, u)))[..., None]
    e = 1 - np.exp(-hollin[..., None] * 5.4 * calor)
    e = np.maximum(e, (velo * .20)[..., None] * np.array([1, .42, .08]))
    # Gas azul, en el borde de abajo.
    gas = np.clip(1.15 * r - .15, 0, 1) ** 1.6 * filo ** .5 * suave(-.075, -.02, u) * (1 - suave(.06, .27, u))
    e = e + gas[..., None] * np.array([.10, .27, .92]) * .62
    # Brasa de la mecha.
    e = e + np.exp(-((x - .55) ** 2 + (y - 5.2) ** 2) / 1.0)[..., None] * np.array([.95, .34, .06]) * .55
    return np.clip(e, 0, 1)


def a_transparente(e):
    a = e.max(2); return np.dstack([np.where(a[..., None] > 1e-3, e / np.maximum(a, 1e-3)[..., None], [1, .6, .2]), a])


def reducir(im, n):
    h, w = im.shape[0] // n, im.shape[1] // n
    return im[:h * n, :w * n].reshape(h, n, w, n, -1).mean((1, 3))


filas = CUADROS // COLUMNAS; w, h = ANCHO * DOBLE, ALTO * DOBLE
tira, luz, lado = np.zeros((filas * h, COLUMNAS * w, 4)), [], []
for i in range(CUADROS):
    # Media de tres instantes: el rastro que dejaría en una cámara.
    e = np.mean([reducir(llama((i + k) / CUADROS), FINO) for k in (-.3, 0, .3)], 0)
    f, c = divmod(i, COLUMNAS)
    tira[f * h:(f + 1) * h, c * w:(c + 1) * w] = a_transparente(e)
    brillo = e @ [.3, .6, .1]; luz.append(brillo.sum()); lado.append((brillo.sum(0) * (np.arange(w) - w / 2 + .5)).sum() / brillo.sum() / DOBLE)
Image.fromarray((np.clip(tira, 0, 1) * 255).round().astype('uint8'), 'RGBA').save(D + 'llama.webp', quality=88, alpha_quality=92, method=6)
luz = np.array(luz); luz = gaussian_filter(luz / luz.mean(), 1.2, mode='wrap')

# ---- Cera. La pone en su sitio `scripts/sala.py`, que talla el aplique: hay que ejecutarlo después.
n = 6 * 2; CW, CH = 19, 48                                            # En pantalla; dos puntos de aire a cada lado.
y, x = np.mgrid[0:CH * n, 0:CW * n]; x = (x + .5) / n - CW / 2; y = (y + .5) / n
R = 6.4
borde = 4.6 + .55 * np.cos((x + 1.2) * .75) - .9 * np.exp(-((x - 5.2) / 1.7) ** 2) + .8 * np.exp(-((x + 5.0) / 1.5) ** 2)
H = np.where((np.abs(x) < R) & (y > borde), np.sqrt(np.clip(R * R - x * x, 0, None)), 0)
def goteron(cx, y0, y1, g, sale):
    """Chorro de cera que baja y acaba en una gota gruesa."""
    t = np.clip((y - y0) / (y1 - y0), 0, 1); a = g * (.62 + .10 * np.sin(y * .9 + cx) + .50 * np.exp(-((y - y1 + g) / (g * 1.3)) ** 2))
    v = np.hypot(np.clip(np.abs(x - cx), 0, None), np.where(y > y1 - g, y - (y1 - g), np.where(y < y0, y0 - y, 0)))
    fondo = np.sqrt(np.clip(R * R - np.minimum(np.abs(x), R) ** 2, 0, None))
    return np.where(v < a, fondo * .92 + sale + np.sqrt(np.clip(a * a - v * v, 0, None)), 0)
for g in ((-4.7, 5.2, 27.5, 1.55, .3), (-6.3, 8, 17, 1.15, .0), (4.9, 4.6, 19.5, 1.45, .3), (6.5, 7, 35.5, 1.20, .0), (.9, 5.4, 12.5, 1.25, .1)): H = np.maximum(H, goteron(*g))
dentro = gaussian_filter((H > 0).astype(float), n / 6)
Hs = gaussian_filter(H, n * .16); gy, gx = np.gradient(Hs, 1 / n)
nn = np.dstack([-gx, -gy, np.full_like(H, 1.25)]); nn /= np.linalg.norm(nn, axis=2, keepdims=True)
foco = np.clip(nn @ (np.array([-.15, -.72, .68]) / np.linalg.norm([-.15, -.72, .68])), 0, 1)
hueco = np.exp(-np.clip(gaussian_filter(H, n * .55) - H, 0, None) * .55)
profundo = np.clip(y - 4.6, 0, None)
traspasa = np.exp(-profundo / 9)                                    # La llama atraviesa la cera de arriba.
frente = np.sqrt(np.clip(1 - (x / (R + 1.6)) ** 2, 0, 1))
base = np.array([.95, .71, .39]) * (.06 + .62 * frente ** 1.5 * (.45 + .55 * foco))[..., None] * hueco[..., None]
sangra = np.array([1.0, .60, .20]) * (traspasa * (.62 + 1.25 * frente) * (.70 + .30 * hueco))[..., None]
brillo = np.clip(foco, 0, 1)[..., None] ** 26 * .30
cera = 1 - np.exp(-(base * 1.35 + sangra * 1.15 + brillo) * 1.25)
# Charco de cera líquida y mecha.
charco = np.exp(-(((x) / 5.2) ** 2 + ((y - 5.3) / 1.0) ** 2) ** 2)
cera = cera * (1 - charco[..., None] * .55) + np.array([1, .80, .44]) * charco[..., None] * .55
mecha = np.abs(x - (.15 + .5 * suave(5.4, 0, y) ** 2)) < (.62 - .10 * suave(4, 0, y)); mecha = gaussian_filter((mecha & (y > .25) & (y < 5.6)).astype(float), n * .13)
cera = cera * (1 - mecha[..., None]) + np.array([.09, .045, .02]) * mecha[..., None]
a = np.maximum(dentro, mecha)
Image.fromarray((np.clip(reducir(np.dstack([np.clip(cera, 0, 1), a]), n // 3), 0, 1) * 255).round().astype('uint8'), 'RGBA').save(D + 'cera.webp', quality=96, alpha_quality=100, method=6)

# ---- Cómo cambia la luz: veinticuatro valores a lo largo de la vuelta, al ritmo de la llama
paso = CUADROS // 24
v = [[round(float(np.interp(l, [luz.min(), luz.max()], [.58, 1])), 3), round(float(s), 2)] for l, s in zip(luz[::paso], np.array(lado)[::paso])]
json.dump({'ancho': ANCHO, 'alto': ALTO, 'cuadros': CUADROS, 'columnas': COLUMNAS, 'segundos': SEGUNDOS, 'luz': v}, open('src/features/sala/fuego.json', 'w'), indent=1)
print('llama', tira.shape, 'luz', round(luz.min(), 2), round(luz.max(), 2), 'lado', round(min(lado), 2), round(max(lado), 2))
