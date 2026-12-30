"""
Convierte la escena en dibujo: colores planos con aguada y línea de tinta limpia. Lo recto queda recto. También talla el rótulo de la barra.
`python tinta.py ESCENA.exr SALIDA.png [escala]`. Necesita `pip install numpy opencv-python-headless OpenEXR`.
"""
import sys, json, os
import numpy as np, cv2, OpenEXR
from PIL import Image, ImageDraw, ImageFont

ruta, salida = sys.argv[1:3]
partes = {k: c.pixels for p in OpenEXR.File(ruta).parts for k, c in p.channels.items()}
P = lambda n: next(v for k, v in partes.items() if n in k)
datos = json.load(open(os.path.splitext(ruta)[0] + '.json'))
rgb = P('Combined')[..., :3].astype(np.float32); alfa = P('Combined')[..., 3].astype(np.float32) if P('Combined').shape[-1] > 3 else np.ones(rgb.shape[:2], np.float32)
z = P('Depth.Z').astype(np.float32); z = np.where(z > 50, 50, z)
nor = np.stack([P('Normal.' + e) for e in 'XYZ'], -1).astype(np.float32); ob = np.rint(P('Object Index')).astype(int); ma = np.rint(P('Material Index')).astype(int); dif = P('Diffuse Color')[..., :3].astype(np.float32)
H, W = z.shape; E = W / datos['ancho']                       # E: puntos por punto del lienzo entero
rng = np.random.default_rng(4)

def nube(escala, semilla, octavas=3):
    r = np.random.default_rng(semilla); s = np.zeros((H, W), np.float32)
    for o in range(octavas):
        e = escala * E / 2 ** o; g = r.normal(size=(int(H / e) + 4, int(W / e) + 4)).astype(np.float32); s += cv2.resize(g, (W, H), interpolation=cv2.INTER_CUBIC) / 2 ** o
    return s / 1.3
def borroso(a, r): return cv2.GaussianBlur(a, (0, 0), max(r * E, .01))
def C(h): return np.array([int(h[i:i + 2], 16) for i in (0, 2, 4)], np.float32) / 255

# Tres tonos por material: sombra, base y luz.
TONOS = {'nogal': ('4a2412', '86481f', 'b06a2f'), 'nogal_v': ('452110', '7d421d', 'a7632c'), 'raiz': ('5c2c13', '9c5723', 'cb8640'), 'tapa': ('6a3516', 'ab6328', 'd99750'),
 'laton': ('7a4a12', 'd29a35', 'ffe28f'), 'oro': ('b07a24', 'eec05a', 'fff0b0'), 'cobre': ('742c12', 'c4622a', 'ffc07a'), 'loza': ('c2a274', 'f0dfb8', 'fff8e2'), 'cafe': ('2a1208', '3a1a0c', '6b3a1c'),
 'pared': ('8c3a19', 'c4602c', 'e58a45'), 'espejo': ('37453c', '586a58', '8fa184'), 'vidrio': ('8a8a62', 'cfcf9f', 'fdf7d2'), 'verde': ('2c3a18', '586b2a', 'b9c069'), 'ambar': ('5a2408', 'a1521a', 'eeaa4e'), 'azul': ('2d4650', '577a80', 'b7d0c0'),
 'negro': ('1f1310', '34231d', '6a5142'), 'papel': ('c39f62', 'ead3a0', 'fbecc4'), 'tinta': ('2b150c', '3a1c10', '4a2817'), 'esfera': ('d3b988', 'f5e6c0', 'fff6dc'), 'opal': ('ffd27a', 'fff0bd', 'fffbe6'), 'marmol': ('a98f66', 'd8c49a', 'f4e7c6'),
 'lomo': ('4a1d12', '8a3a20', 'b9643a'), 'tapa1': ('5a1d12', '9c3a22', 'cc6b40'), 'tapa2': ('2f3d2a', '55694a', '8b9c6d')}
LOMOS = [('5a1f13', '9a3b22', 'c96a42'), ('2f3d2a', '566a47', '8b9c6d'), ('6a4413', 'b07a2c', 'dcab58'), ('29384a', '4c6478', '86a0a6'), ('5e4a2c', 'a08655', 'd3bd86')]

lum = (rgb @ np.array([.3, .59, .11], np.float32)); tono = lum / (lum + .16)
tono = cv2.bilateralFilter(tono, 0, .10, 5 * E); tono = tono + nube(26, 11) * .020
llano = cv2.bilateralFilter(borroso(tono, 9), 0, .12, 16 * E) + nube(70, 12) * .010
veta = np.log(np.maximum(dif @ np.array([.3, .59, .11], np.float32), 1e-3)); veta = np.clip(veta - borroso(veta, 14), -.6, .6)
color = np.zeros((H, W, 3), np.float32); METALES = ('laton', 'oro', 'cobre', 'negro', 'vidrio', 'verde', 'ambar', 'azul', 'espejo')
LLANOS = ('nogal', 'nogal_v', 'raiz', 'tapa', 'pared', 'espejo', 'marmol')     # superficies grandes: aguada suave, sin manchas
def escalon(t, a, s): return np.clip((t - a) / s + .5, 0, 1)
for i in np.unique(ma):
    if not i: continue
    n = datos['materiales'][i - 1]; base = n.split('.')[0]; q = ma == i; t = (llano if base in LLANOS else tono)[q]
    a, b, c = map(C, LOMOS[i * 7 % 5] if base == 'lomo' else TONOS.get(base, TONOS['papel'])); lo, hi = np.percentile(t, [4, 96]); hi = max(hi, lo + .08)
    u = .62 * (t - lo) / (hi - lo) + .38 * np.clip((t - .12) / .62, 0, 1)
    s = .055 if base in METALES else .085                                # los metales y el vidrio, con brillos de borde duro
    if base in LLANOS: s = .42
    k = escalon(u, .36, s)[:, None]; l = escalon(u, .80 if base in METALES else .84, s)[:, None]; suave = np.clip(u, 0, 1)[:, None]
    v = a + (b - a) * (.78 * k + .22 * suave); v = v + (c - v) * l * (.92 if base in METALES else .62)
    if base in ('nogal', 'nogal_v', 'raiz', 'tapa'): v = v * (1 + np.where(np.abs(veta[q]) > .10, veta[q], veta[q] * .3) * .42)[:, None]
    color[q] = v
color[(ma == 0)] = C('8c3a19')

# Aguada: manchas, sombras que se oscurecen hacia los rincones y grano de papel.
hond = np.clip((borroso(z, 40) - z) * -1, 0, .5); color *= (1 - .55 * hond)[..., None]
color *= (1 + nube(210, 1) * .055 + nube(60, 2) * .030)[..., None]

# Línea.
def salto(a, f):
    r = np.zeros((H, W), np.float32)
    for dy, dx in ((0, 1), (1, 0), (1, 1), (1, -1)):
        b = np.roll(a, (-dy, -dx), (0, 1)); r = np.maximum(r, f(a, b))
    return r
CALLADOS = [i + 1 for i, n in enumerate(datos['materiales']) if n.split('.')[0] in ('tinta',)]
fino = np.isin(ma, CALLADOS); oro = np.isin(ma, [i + 1 for i, n in enumerate(datos['materiales']) if n.split('.')[0] == 'oro'])
corte = salto(z, lambda a, b: np.abs(a - b) / np.minimum(a, b)); otro = salto(ob.astype(np.float32), lambda a, b: (a != b).astype(np.float32)); giro = salto(nor, lambda a, b: 1 - (a * b).sum(-1))
nada = cv2.dilate(fino.astype(np.uint8), np.ones((3, 3))) > 0; poco = cv2.dilate(oro.astype(np.uint8), np.ones((3, 3))) > 0
fuerte = (corte > .013) & ~nada; media = (otro > 0) & ~nada & ~poco; leve = (giro > .16) & ~nada
pulso = nube(70, 5) * .5; cerca = np.clip(3.3 / np.maximum(z, 1.6), .7, 1.5)
def trazo(m, g):
    d = cv2.distanceTransform((~m).astype(np.uint8), cv2.DIST_L2, 5) / E; w = g * cerca * (1 + .10 * pulso)
    # El borde sale a escalones de la escena: se suaviza y se vuelve a cortar limpio.
    return np.clip((cv2.GaussianBlur(np.clip((w - d) * E + .5, 0, 1), (0, 0), 1.5 * E) - .5) * 1.9 + .5, 0, 1)
linea = np.maximum.reduce([trazo(fuerte, 2.8), trazo(media, 2.0) * .92, trazo(leve, 1.5) * .72])
rgb_l = C('2b130a'); halo = borroso(linea, 7) * .20; color *= (1 - halo)[..., None]
color = color * (1 - linea[..., None] * .95) + rgb_l * linea[..., None] * .95

# El rótulo, grabado en la madera: un rebaje oscuro y plano, con la sombra del borde de arriba y un hilo de luz en el de abajo.
def tallar(texto, centro, alto_, abre):
    f = ImageFont.truetype(os.environ.get('LETRA_ROTULO', '/usr/share/fonts/truetype/google-fonts/ofl/cardo/Cardo-Bold.ttf'), int(alto_ * E * 1.47 * 3)); im = Image.new('L', (W * 3, int(alto_ * E * 2) * 3)); dr = ImageDraw.Draw(im)
    anchos = [f.getlength(t) + abre * E * 3 for t in texto]; x = (W * 3 - sum(anchos) + abre * E * 3) / 2
    for t, a in zip(texto, anchos): dr.text((x, im.height * .8), t, font=f, fill=255, anchor='ls'); x += a
    m = np.array(im.resize((W, im.height // 3), Image.LANCZOS), np.float32) / 255; h = m.shape[0]; y0 = int(centro[1] * E + alto_ * E * .5 - h * .8); z_ = color[y0:y0 + h]
    corre = lambda a, y, x: np.roll(a, (round(y * E), round(x * E)), (0, 1)); sombra = m * borroso(corre(1 - m, 4, 3), 1.6); luz = np.clip(borroso(corre(m, 2.2, 1.6), .7) - m, 0, 1)
    fondo_ = z_ * .36 * (1 - .62 * sombra[..., None]); z_ = z_ + (C('dfa15a') - z_) * (.50 * luz)[..., None]; color[y0:y0 + h] = z_ * (1 - m[..., None]) + fondo_ * m[..., None]
if 'barra' in salida or 'todo' in salida:
    tallar('CAFÉ', datos['cafe'], datos['cafe'][2] * .90, 30); tallar('VETUSTA', datos['vetusta'], datos['vetusta'][2] * .86, 12)

# Luz de los quinqués y viñeta.
if 'todo' in salida or 'fondo' in salida:
    op = borroso(np.isin(ma, [i + 1 for i, n in enumerate(datos['materiales']) if n == 'opal']).astype(np.float32), 95); op = op / max(op.max(), 1e-6)
    color = color + (1 - color) * (op[..., None] ** .8 * np.array([1., .62, .20], np.float32) * .55)
yy, xx = np.mgrid[0:H, 0:W].astype(np.float32); d = np.hypot((xx / W - .5) / .62, (yy / E - 900) / 1700); v = np.clip((d - .52) / .75, 0, 1) ** 1.4; color = color * (1 - .62 * v)[..., None] + C('2a0f08') * (.35 * v)[..., None]
color *= (1 + (rng.normal(size=(H, W)).astype(np.float32) * .016 + nube(5, 9, 1) * .010))[..., None]

color = np.clip(color, 0, 1); alfa = np.maximum(alfa, linea * (cv2.dilate((alfa > .5).astype(np.uint8), np.ones((3, 3))) > 0))
sal = np.dstack([color[..., ::-1], alfa]); sal = (np.clip(sal, 0, 1) * 255 + .5).astype(np.uint8)
if alfa.min() > .999: sal = sal[..., :3]
cv2.imwrite(salida, sal)
