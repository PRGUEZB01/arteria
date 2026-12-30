"""
Deja el bar listo para la app: `python exportar.py FONDO.png BARRA.png VICTOR`, con lo que dan `tinta.py` y `victor.py`.
Escribe los dibujos en assets/bar y las medidas en src/features/bar/dibujo.json. La versión `movil` es el centro de la escena.
"""
import sys, os, json, shutil
import numpy as np
from PIL import Image, ImageFilter

raiz = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'); D = f'{raiz}/assets/bar'; os.makedirs(D, exist_ok=True)
fondo, barra, victor = sys.argv[1:4]
f = Image.open(fondo).convert('RGB'); b = Image.open(barra).convert('RGBA'); W, H = f.size
a = np.array(b)[..., 3]; arriba = int(np.where(a.max(1) > 8)[0][0]) // 10 * 10
# Del fondo solo se ve lo que no tapa la barra.
tapa = int(np.where((a > 250).all(1))[0][0]) + 12
MOVIL = (700, 2100)
f.crop((0, 0, W, tapa)).save(f'{D}/fondo.webp', quality=82, method=6); f.crop((MOVIL[0], 0, MOVIL[1], tapa)).save(f'{D}/fondo-movil.webp', quality=80, method=6)
b.crop((0, arriba, W, H)).save(f'{D}/barra.webp', quality=82, method=6); b.crop((MOVIL[0], arriba, MOVIL[1], H)).save(f'{D}/barra-movil.webp', quality=80, method=6)

# Vapor: tres volutas suaves, dibujadas como una pincelada que se ensancha al subir.
for n, (s, fase) in enumerate(((1, 0.), (-1, 1.3), (1, 2.4))):
    w, h = 120, 260; im = np.zeros((h * 2, w * 2), np.float32); yy, xx = np.mgrid[0:h * 2, 0:w * 2]
    for t in np.linspace(0, 1, 260):
        x = w + s * 2 * (8 + 26 * t) * np.sin(fase + t * 5.2); y = 2 * h * (.95 - .88 * t); r = 5 + 21 * t ** .8; q = np.exp(-(((xx - x) / r) ** 2 + ((yy - y) / (r * 1.1)) ** 2)); im = np.maximum(im, q * np.sin(np.pi * min(1, t * 1.02 + .04)) ** .8)
    al = Image.fromarray((np.clip(im, 0, 1) * 200).astype(np.uint8)).filter(ImageFilter.GaussianBlur(3)).resize((w, h), Image.LANCZOS); v = Image.new('RGBA', (w, h), (255, 246, 222, 0)); v.putalpha(al); v.save(f'{D}/vapor-{n}.webp', quality=70, method=6)

e = json.load(open(os.path.splitext(fondo)[0] + '.json')); piezas = json.load(open(f'{victor}/victor.json')); t = json.load(open(os.path.splitext(barra)[0] + '.json'))
for n in piezas: shutil.copy(f'{victor}/victor-{n}.webp', f'{D}/victor-{n}.webp')
r = lambda v: [round(q, 1) for q in v]
json.dump({'ancho': W, 'alto': H, 'horizonte': e['horizonte'], 'canto': round(t['canto']), 'movil': list(MOVIL), 'tapa': tapa, 'arriba': arriba, 'reloj': r(e['reloj']), 'vapor': [r(p) for p in e['vapor']], 'tazas': [r(p) for p in t['tazas']], 'victor': piezas}, open(f'{raiz}/src/features/bar/dibujo.json', 'w'), indent=1)
print('tapa', tapa, 'arriba', arriba, {n: os.path.getsize(f'{D}/{n}') // 1024 for n in sorted(os.listdir(D))})
