"""
La tabla de madera que cuelga del foco del inicio y lleva al bar: `python tabla.py` la escribe en assets/ambiente/tabla-bar.webp.
Es de nogal, con el canto matado y el nombre grabado. Las medidas son las del dibujo de `Lampara` (src/ui/foco.tsx), a cuatro puntos por unidad.
"""
import os, sys
import numpy as np, cv2
from PIL import Image, ImageDraw, ImageFont

raiz = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'); K = 8
CAJA = (100, 76)                      # ancho y alto del dibujo; empieza a la altura de los tornillos del foco (y = 24)
TABLA = (10, 32, 90, 64); TORNILLO = (15.2, 3); ANILLA = 27
W, H = CAJA[0] * K, CAJA[1] * K; yy, xx = np.mgrid[0:H, 0:W].astype(np.float32); u, v = xx / K, yy / K
borr = lambda a, r: cv2.GaussianBlur(a.astype(np.float32), (0, 0), r * K); rng = np.random.default_rng(5)
paso = lambda a, b, x: np.clip((x - a) / (b - a), 0, 1) ** 2 * (3 - 2 * np.clip((x - a) / (b - a), 0, 1))

def caja(x0, y0, x1, y1, r):
    """Distancia al borde de un rectángulo con las esquinas apenas redondeadas."""
    qx = np.abs(u - (x0 + x1) / 2) - (x1 - x0) / 2 + r; qy = np.abs(v - (y0 + y1) / 2) - (y1 - y0) / 2 + r
    return np.hypot(np.maximum(qx, 0), np.maximum(qy, 0)) + np.minimum(np.maximum(qx, qy), 0) - r

# Nogal de veta recta, a lo largo.
def fibra(ex, ey, s): r = np.random.default_rng(s); g = r.normal(size=(int(H / ey) + 4, int(W / ex) + 4)).astype(np.float32); return cv2.resize(g, (W, H), interpolation=cv2.INTER_CUBIC)
veta = fibra(900, 26, 1) * .5 + fibra(420, 9, 2) * .32 + fibra(160, 3, 3) * .20; poro = np.clip(fibra(70, 2, 4) - .9, 0, 1)
t = np.clip(.5 + veta * .30, 0, 1)[..., None]; color = np.array([58, 29, 14], np.float32) * (1 - t) + np.array([139, 79, 38], np.float32) * t; color *= (1 - .45 * poro)[..., None]
d = caja(*TABLA, 1.1); dentro = np.clip(.5 - d * K, 0, 1)
# Canto matado: la luz viene del foco, de arriba.
alt = -np.clip(d, -2.2, 0); gy, gx = np.gradient(alt * K); luz = 1.22 + gy * .55 - np.abs(gx) * .12; color = color * np.clip(luz * (1.16 - .30 * (v - TABLA[1]) / (TABLA[3] - TABLA[1])), .22, 1.9)[..., None]
color += (paso(.16, 0, np.abs(d + 2.25)) * paso(40, 33, v))[..., None] * np.array([70, 50, 30]); color *= (1 - .35 * paso(.22, 0, np.abs(d + 2.25)) * paso(50, 62, v))[..., None]
# Filete grabado y nombre.
def rebaje(m):
    global color
    corre = lambda a, y, x: np.roll(a, (round(y * K), round(x * K)), (0, 1)); s = m * borr(corre(1 - m, .75, .15), .30); l = np.clip(borr(corre(m, .42, .10), .12) - m, 0, 1)
    color = color * (1 - m[..., None]) + color * .30 * (1 - .7 * s[..., None]) * m[..., None]; color = color + (np.array([224, 164, 98]) - color) * (.55 * l)[..., None]
f = caja(TABLA[0] + 4.2, TABLA[1] + 4.2, TABLA[2] - 4.2, TABLA[3] - 4.2, .8); rebaje(np.clip((.26 - np.abs(f)) * K + .5, 0, 1))
im = Image.new('L', (W * 2, H * 2)); dr = ImageDraw.Draw(im); letra = ImageFont.truetype(os.environ.get('LETRA_ROTULO', '/usr/share/fonts/truetype/google-fonts/ofl/cardo/Cardo-Bold.ttf'), int(23.5 * K * 2)); T = 'BAR'; abre = 3.0 * K * 2
an = [letra.getlength(c) + abre for c in T]; x = W - (sum(an) - abre) / 2
for c, a in zip(T, an): dr.text((x, 56.0 * K * 2), c, font=letra, fill=255, anchor='ls'); x += a
rebaje(np.array(im.resize((W, H), Image.LANCZOS), np.float32) / 255)
alfa = dentro.copy(); sal = color * dentro[..., None]

def pon(c, a):
    global sal, alfa
    a = np.clip(a, 0, 1); sal = c * a[..., None] + sal * (1 - a[..., None]); alfa = a + alfa * (1 - a)
def laton(n): return np.array([70, 46, 14], np.float32) + np.clip(n, 0, 1)[..., None] * np.array([176, 140, 78], np.float32)
# Cadenas de latón, del tornillo del foco a la anilla de la tabla.
cx = CAJA[0] / 2
for s in (-1, 1):
    a = np.array([cx + s * TORNILLO[0], TORNILLO[1]]); b = np.array([cx + s * ANILLA, TABLA[1] + 1.4]); L = np.hypot(*(b - a)); e = (b - a) / L; n = int(round(L / 2.55)); o = np.array([-e[1], e[0]])
    for i in range(n):
        c = a + e * (i + .5) * L / n; p = (u - c[0]) * e[0] + (v - c[1]) * e[1]; q = (u - c[0]) * o[0] + (v - c[1]) * o[1]
        r = np.abs(np.hypot(np.maximum(np.abs(p) - .85, 0), q) - .95) - .34 if i % 2 == 0 else np.hypot(np.maximum(np.abs(p) - 1.35, 0), q) - .42
        pon(laton(.75 - q * .55 - .3 * (r + .2)), .5 - r * K)
    c = (cx + s * ANILLA, TABLA[1] + 3.0); r = np.hypot(u - c[0], v - c[1]); pon(laton(.5 - (u - c[0]) * .25 - (v - c[1]) * .35), .5 - (r - 1.55) * K); pon(np.zeros(3, np.float32) + 18, (.5 - (r - .62) * K) * .8)
# Sombra en la pared.
som = np.clip(borr(np.roll(alfa, (int(4.2 * K), 0), (0, 1)), 2.3) * .55, 0, 1); tot = alfa + som * (1 - alfa); rgb = sal / np.maximum(tot, 1e-4)[..., None]
im = Image.fromarray(np.dstack([np.clip(rgb, 0, 255), tot * 255]).astype(np.uint8), 'RGBA').resize((CAJA[0] * 4, CAJA[1] * 4), Image.LANCZOS); im.save(f'{raiz}/assets/ambiente/tabla-bar.webp', quality=90, method=6); print(im.size)
