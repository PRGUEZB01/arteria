"""
La taza del que se toma un café en el bar, a tinta como don Víctor, con su platillo aparte, para poder levantarla, y su terrón: `python cafe.py CARPETA` los deja en assets/bar.
La taza va vacía: el café lo pinta la app, del color que se pida, y baja a cada sorbo.
Las medidas que usa `cafe.tsx` son las de este lienzo (400 x 260).
"""
import os, sys
import numpy as np, cv2
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from victor import Hoja, L, F, trazo, curva, d, INK, LOZA, LOZA_S, OCRE, OCRE_S

raiz = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'); W, H, K = 400, 260, 2
elipse = lambda x, y, rx, ry, n=48: np.array([(x + rx * np.cos(t), y + ry * np.sin(t)) for t in np.linspace(0, 2 * np.pi, n, endpoint=False)])
arco = lambda x, y, rx, ry, a, b, n=40: np.array([(x + rx * np.cos(t), y + ry * np.sin(t)) for t in np.radians(np.linspace(a, b, n))])


def filete(q, g, c=OCRE): return f'<path d="{d(q, False)}" stroke="{c}" stroke-width="{g}" fill="none" stroke-linecap="round"/>'


def platillo():
    h = Hoja(); h += f'<ellipse cx="206" cy="228" rx="172" ry="25" fill="#2a0f08" opacity=".30"/>'
    # Platillo: canto, plato y el hundido donde descansa la taza.
    h.forma(elipse(200, 207, 172, 38), '#d9c194', '#a98a5c', g=6.5, suelta=True, mueve=(-9, -8))
    h.forma(elipse(200, 199, 170, 36), LOZA, LOZA_S, g=5, suelta=True, mueve=(-10, -5), dentro=filete(elipse(200, 199, 156, 31.5), 4.5) + filete(elipse(200, 199, 148, 29), 2) + '<ellipse cx="208" cy="203" rx="92" ry="19" fill="#b8996a" opacity=".55"/>')
    return h


def taza():
    h = Hoja()
    # Asa.
    h.forma([(294, 88), (326, 80), (350, 96), (352, 124), (334, 148), (296, 162), (262, 172), (268, 150), (310, 138), (328, 122), (326, 106), (310, 102), (293, 108)], LOZA, LOZA_S, g=6.5, mueve=(-7, -6))
    # Cuerpo: del borde al pie, de una pieza.
    izq = [(96, 62), (100, 98), (114, 134), (136, 166), (152, 186), (156, 198)]; cuerpo = np.vstack([curva(izq), curva([(156, 198), (178, 205), (200, 207), (222, 205), (244, 198)]), curva([(400 - x, y) for x, y in izq][::-1])])
    boca = arco(200, 62, 104, 27, 0, 180); cuerpo = np.vstack([cuerpo, boca[1:-1]])
    dentro = filete(arco(200, 76, 101, 27, 4, 176), 6.5) + filete(arco(200, 87, 99, 27, 4, 176), 2.4) + '<path d="M122 104Q128 140 150 170" stroke="#fffaf0" stroke-width="9" fill="none" stroke-linecap="round" opacity=".85"/>' + filete(arco(200, 186, 50, 12, 20, 160), 3, LOZA_S)
    h.forma(cuerpo, LOZA, LOZA_S, g=6.5, suelta=True, mueve=(-20, -6), dentro=dentro)
    # Boca: el grueso del borde y el interior.
    h.forma(elipse(200, 62, 104, 27), '#fffaf0', LOZA_S, g=6, suelta=True, mueve=(-4, -3)); h.forma(elipse(200, 64, 93, 21.5), '#dcc494', '#b4966a', g=4.5, suelta=True, mueve=(12, 9))
    return h


def terron():
    h = Hoja(); a = np.array([(20, 26), (48, 18), (74, 28), (46, 38)], float); alto = np.array([0, 25])
    h += f'<ellipse cx="50" cy="60" rx="32" ry="8" fill="#2a0f08" opacity=".28"/>'
    for cara, c in ((a, '#fffdf4'), (np.array([a[0], a[3], a[3] + alto, a[0] + alto]), '#efe0bd'), (np.array([a[3], a[2], a[2] + alto, a[3] + alto]), '#d2ba8a')): h += f'<path d="{d(cara)}" fill="{c}" stroke="{INK}" stroke-width="4.6" stroke-linejoin="round"/>'
    for x, y in ((34, 27), (46, 24), (56, 29), (44, 32), (30, 42), (38, 52), (58, 46), (66, 40)): h += f'<circle cx="{x}" cy="{y}" r="1.5" fill="#b99a62" opacity=".7"/>'
    return h


def main(carpeta):
    from playwright.sync_api import sync_playwright
    os.makedirs(carpeta, exist_ok=True); r = np.random.default_rng(8)
    with sync_playwright() as p:
        nav = p.chromium.launch()
        for n, h, w, a in (('cafe-platillo', platillo(), W, H), ('cafe-taza', taza(), W, H), ('cafe-terron', terron(), 96, 72)):
            pag = nav.new_page(viewport={'width': w, 'height': a}, device_scale_factor=K); pag.set_content(f'<body style="margin:0;background:transparent"><svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{a}" viewBox="0 0 {w} {a}">{"".join(h.t)}</svg>'); pag.screenshot(path=f'{carpeta}/{n}.png', omit_background=True); pag.close()
            i = cv2.imread(f'{carpeta}/{n}.png', cv2.IMREAD_UNCHANGED).astype(np.float32); b, c = i.shape[:2]; nube = lambda e: cv2.resize(r.normal(size=(b // e + 3, c // e + 3)).astype(np.float32), (c, b), interpolation=cv2.INTER_CUBIC)
            luz = 1 + nube(120) * .022 + nube(8) * .010 + r.normal(size=(b, c)) * .012; i[..., :3] = np.clip(i[..., :3] * luz[..., None] * np.array([.955, .985, 1.0]), 0, 255)
            Image.fromarray(cv2.cvtColor(i.astype(np.uint8), cv2.COLOR_BGRA2RGBA)).save(f'{raiz}/assets/bar/{n}.webp', quality=88, method=6)
        nav.close()


if __name__ == '__main__': main(sys.argv[1])
