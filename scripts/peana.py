"""Pedestal con volumen para las esculturas: calcula la madera de sus caras y de la tapa, ya con la luz de la sala puesta.

La forma la levanta `src/features/escultura/peana.ts` con las medidas de `peana.json`, que se escribe aquí. Misma madera y
mismo oro que las columnas y los marcos. Uso, desde la carpeta del proyecto: python3 scripts/peana.py"""
import json
import numpy as np
from scipy.ndimage import gaussian_filter, gaussian_filter1d
from PIL import Image
from marcos import ORO, RAMPA, perfil, suave
from sala import NOGAL

W, H, D, C = 300, 160, 172, 34            # Ancho, alto, fondo y lo que se come cada chaflán, en puntos.
DET = 4
norma = lambda v: np.array(v, float) / np.linalg.norm(v)

# ---- Perfil: a cada altura, cuánto se mete la madera respecto a la cornisa
NODOS = [(0, 1.2), (.5, .35), (1.4, 0), (6.4, 0), (7.4, .5), (8, 2.2), (9.6, 2.2), (10.2, 4), (11.4, 6.4), (13.2, 8.6), (15.4, 10), (17, 10.4), (17.6, 9.2), (19.4, 9.2), (20, 12.6),
         (H - 28, 12.6), (H - 27.4, 10.6), (H - 25.4, 10.6), (H - 24.8, 9.6), (H - 23, 9), (H - 21, 7.6), (H - 19, 5), (H - 17.6, 3), (H - 17, 1.4), (H - 16, 1), (H, 1)]
DORADO = [(8, 9.7), (17.5, 19.6), (H - 27.5, H - 25.3)]
fino = np.linspace(0, H, 8001); vf = perfil(fino, NODOS); arco = np.concatenate([[0], np.cumsum(np.hypot(np.diff(fino), np.diff(vf)))]); LARGO = arco[-1]
filas = round(LARGO * DET); s = (np.arange(filas) + .5) / DET; ys = np.interp(s, arco, fino); vs = np.interp(s, arco, vf)


def cara(ancho, gira):
    """Una cara vista de frente y estirada a lo largo del perfil. `gira`: hacia dónde mira, en grados."""
    n = round(ancho * DET); x = (np.arange(n) + .5) / DET; b = np.minimum(x, ancho - x)[None, :] - np.maximum(0, vs[:, None] * .41 * (gira != 90))
    y = np.repeat(ys[:, None], n, 1); f = H - y
    # Panel rehundido con filete de oro, en el cuerpo.
    d = np.minimum(b - 9, np.minimum(y - 28, f - 36)); p = np.where(d > 0, -perfil(d, [(0, 0), (.9, -1.0), (1.9, -.1), (3.2, .2), (4.4, 1.9), (6, 2.3)]), 0.0)
    oro = (d > .1) & (d < 2.1)
    for a, z in DORADO: oro |= (y > a) & (y < z)
    p = p + np.where((y > 1.4) & (y < 6.4), 0, 0); p = gaussian_filter(p, .7)
    pu = np.gradient(p, 1 / DET, axis=1); ps = np.gradient(p, 1 / DET, axis=0)
    dy, dv = gaussian_filter1d(np.gradient(ys, s), 1.6), gaussian_filter1d(np.gradient(vs, s), 1.6); q = np.hypot(dy, dv)
    sube, sale = (-dv / q)[:, None], (dy / q)[:, None]                          # Normal del perfil: hacia arriba y hacia fuera.
    nx, ny, nz = -pu, sube + ps * sale, sale - ps * sube; m = np.sqrt(nx ** 2 + ny ** 2 + nz ** 2); N = np.dstack([nx, ny, nz]) / m[..., None]
    # Foco del techo con sombra bajo la cornisa, velas a los lados y la penumbra azul de la sala.
    g = np.radians(gira); lado = lambda l: np.array([l[0] * np.cos(g) - l[2] * np.sin(g), l[1], l[0] * np.sin(g) + l[2] * np.cos(g)])
    luz = np.zeros(p.shape); chispa = np.zeros(p.shape)
    for l, k, sombra in (((0, .80, .60), 1.25, True), ((-.80, .34, .50), .34, False), ((.80, .34, .50), .34, False), ((0, .1, 1), .20, False)):
        l = lado(norma(l)); ve = 1.0
        if sombra and l[2] > .05:
            tapa = []
            for abre in np.linspace(.7, 1.45, 9):
                pend = l[1] / l[2] * abre; h = -vs + ys / pend                  # Un punto está a la sombra si algo de encima sobresale más que su rayo.
                antes = np.maximum.accumulate(h); tapa.append(np.clip(1 - (antes - h) / .8, 0, 1))
            ve = np.mean(tapa, 0)[:, None]
        mitad = l + norma([0, .28, .96]); mitad /= np.linalg.norm(mitad)
        luz += k * np.clip(N @ l, 0, 1) * ve; chispa += k * np.clip(N @ mitad, 0, 1) ** 46 * ve
    hondo = np.clip(vs - gaussian_filter1d(vs, 2.2 * DET), 0, None) * .34 + np.clip(vs - gaussian_filter1d(vs, 7 * DET), 0, None) * .11
    ao = np.exp(-hondo)[:, None] * np.exp(-np.clip(gaussian_filter(p, 1.4 * DET) - p, 0, None) * .75)
    ao = ao * (.62 + .38 * suave(0, 26, f)) * (1 - .16 * np.exp(-b / 3.0))
    # Veta: vertical en el cuerpo y tumbada en las molduras.
    azar = np.random.default_rng(12 + int(gira)); r = azar.standard_normal(p.shape); v1 = gaussian_filter(r, (34 * DET, .42 * DET)); v2 = gaussian_filter(azar.standard_normal(p.shape), (60 * DET, 2.6 * DET))
    t1 = gaussian_filter(r, (.32 * DET, 40 * DET)); v1, v2, t1 = [a / a.std() for a in (v1, v2, t1)]
    liso = (y > 20) & (y < H - 28); veta = np.where(liso, .09 * np.clip(v1, -2.4, 2.4) + .10 * np.clip(v2, -2, 2), .08 * np.clip(t1, -2.4, 2.4))
    k = np.clip(gaussian_filter(oro.astype(float), .8), 0, 1)[..., None]
    madera = RAMPA(np.clip((.06 + .39 * luz) * ao * (1 + .8 * veta) + chispa * .10 * ao, 0, 1), NOGAL)
    metal = RAMPA(np.clip((.12 + .46 * luz + chispa * .55) * ao ** .8, 0, 1), ORO)
    return madera * (1 - k) + metal * k


def dentro_de(x, z, m=0.0):
    """Distancia al borde de la planta, con sus chaflanes. Positiva dentro."""
    ax, az = np.abs(x), np.abs(z); return np.minimum(np.minimum(W / 2 - m - ax, D / 2 - m - az), (W / 2 + D / 2 - C - m * np.sqrt(2) - ax - az) / np.sqrt(2))


def tapa():
    n, m = W * DET, D * DET; z, x = (np.mgrid[0:m, 0:n] + .5) / DET; x, z = x - W / 2, z - D / 2; b = dentro_de(x, z)
    azar = np.random.default_rng(44)
    # Mármol verde oscuro pulido, con vetas claras, dentro de un borde de nogal y un filete de oro.
    onda = lambda s_, k: gaussian_filter(azar.standard_normal(x.shape), s_ * DET) * s_ * DET * 3.545 * k
    ax, az = x + onda(16, 14) + onda(5, 4), z + onda(16, 14) + onda(5, 4)
    hilo = lambda a, p, f, g: np.exp(-(np.abs(np.mod((ax * np.cos(a) + az * np.sin(a)) / p + f, 1) - .5) * p / g) ** 1.3)
    fuerza = np.clip(.55 + onda(12, .6), 0, 1.2)
    v = (hilo(.55, 47, .2, .55) * .8 + hilo(-.9, 63, .4, .42) * .6 + hilo(1.35, 38, .7, .30) * .5) * fuerza + hilo(.3, 90, .1, 5) * .16
    nube = np.clip(.5 + onda(9, .32) + onda(2.4, .16), 0, 1)[..., None]
    piedra = np.array([.035, .070, .062]) * (1 - nube) + np.array([.085, .150, .128]) * nube
    piedra = piedra + np.clip(v, 0, 1)[..., None] * (np.array([.62, .66, .56]) - piedra) * .62
    r = azar.standard_normal(x.shape); veta = gaussian_filter(r, (.36 * DET, 38 * DET)); veta /= veta.std(); atraves = gaussian_filter(r, (38 * DET, .36 * DET)); atraves /= atraves.std()
    lado = W / 2 - np.abs(x) < D / 2 - np.abs(z); madera = RAMPA(np.clip(.50 * (1 + .10 * np.clip(np.where(lado, atraves, veta), -2.4, 2.4)), 0, 1), NOGAL)
    oro = RAMPA(np.clip(.66 + .30 * np.sin((b - 13) / 2.6 * np.pi), 0, 1), ORO)
    k1 = suave(12.6, 13.0, b)[..., None]; k2 = suave(15.6, 16.0, b)[..., None]
    c = madera * (1 - k1) + oro * (k1 - k2) + piedra * k2
    c = c * (1 - .55 * np.exp(-((b - 12.7) / .5) ** 2) - .45 * np.exp(-((b - 16.1) / .6) ** 2))[..., None]
    return c + (np.exp(-((b - .7) / .7) ** 2) * .22)[..., None] * np.array([1, .78, .5])


def reducir(c, k=2):
    h, w = c.shape[0] // k, c.shape[1] // k; return c[:h * k, :w * k].reshape(h, k, w, k, 3).mean((1, 3))


if __name__ == '__main__':
    chaflan = C * np.sqrt(2); piezas = [('frente', W - 2 * C, 0), ('chaflan', chaflan, 45), ('lado', D - 2 * C, 90)]
    hojas, u, donde = [], 0, {}
    for nombre, ancho, gira in piezas:
        c = cara(ancho, gira); borde = np.repeat(c[:, -1:], 4, 1); hojas += [np.repeat(c[:, :1], 4, 1), c, borde]; donde[nombre] = [u + 4, u + 4 + c.shape[1]]; u += c.shape[1] + 8
    hoja = np.concatenate(hojas, 1); sal = lambda c, n, q: Image.fromarray((np.clip(c, 0, 1) * 255).round().astype('uint8')).save(n, quality=q, method=6)
    sal(hoja, 'assets/modelos/peana.webp', 88); t = tapa(); sal(t, 'assets/modelos/peana-tapa.webp', 88)
    corte = [0, .5, 1.4, 6.4, 7.4, 8, 9.6, 10.2, 11.4, 13.2, 15.4, 17, 17.6, 19.4, 20] + [H - q for q in (28, 27.4, 25.4, 24.8, 23, 21, 19, 17.6, 17, 16, 0)]
    json.dump({'ancho': W, 'alto': H, 'fondo': D, 'chaflan': C, 'caras': {k: [round(v / hoja.shape[1], 5) for v in d] for k, d in donde.items()},
               'perfil': [[round(q, 2), round(float(np.interp(q, fino, vf)), 2), round(float(np.interp(q, fino, arco)) / LARGO, 5)] for q in corte]}, open('src/features/escultura/peana.json', 'w'))
    print(hoja.shape, t.shape, donde)
