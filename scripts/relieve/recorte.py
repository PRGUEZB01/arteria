"""Quita el fondo a la foto de una escultura para ponerla sobre el pedestal. No cambia el color de la escultura y la foto
original sigue intacta. Cada foto tiene su propia forma de separar el fondo; lo demás es común.

Necesita numpy, scipy, opencv-python-headless y pillow. Uso: python3 scripts/relieve/recorte.py obra-041"""
import os
import sys
import cv2
import numpy as np
from PIL import Image
from scipy.ndimage import binary_erosion, distance_transform_edt as edt, label

AQUI = os.path.dirname(os.path.abspath(__file__)) + '/../../assets/'
ALTO = 1400


def poligono(puntos, forma):
    """Contorno a mano, con el borde suave."""
    H, W = forma; p = np.zeros((H * 4, W * 4), np.uint8); cv2.fillPoly(p, [np.array(puntos) * 4], 255)
    return cv2.GaussianBlur(cv2.resize(p, (W, H), interpolation=cv2.INTER_AREA), (0, 0), .7).astype(np.float32) / 255


def limpiar(a, es_hueco):
    """Quita motas sueltas y tapa los agujeritos que no son huecos de verdad."""
    n, _ = label(a > .5); t = np.bincount(n.ravel()); t[0] = 0; a = a * cv2.dilate((n == t.argmax()).astype(np.uint8), np.ones((5, 5)))
    h, _ = label(a < .5); t = np.bincount(h.ravel()); tapar = es_hueco(h, t)[h] & (a < .5)
    return np.where(cv2.dilate(tapar.astype(np.uint8), np.ones((3, 3))) > 0, np.maximum(a, tapar), a)


def bacanal(f):
    """Fondo gris liso y mármol cálido: se separan por el color."""
    H, W = f.shape[:2]; y, x = np.mgrid[0:H, 0:W].astype(np.float32)
    seguro = ((x < 230) | (x > 1290) | (y < 180)) & (y < 1690)
    A = lambda x, y: np.stack([np.ones_like(x), x / W, y / H, (x / W) ** 2, (y / H) ** 2, x * y / W / H, (x / W) ** 3, (y / H) ** 3], -1)
    bg = A(x, y) @ np.linalg.lstsq(A(x[seguro][::9], y[seguro][::9]), f[seguro][::9], rcond=None)[0]
    s = cv2.GaussianBlur(f, (0, 0), .9); calido = (s[..., 0] - s[..., 2]) - (bg[..., 0] - bg[..., 2]); oscuro = (bg - s).max(-1)
    a = np.maximum(np.clip((calido - 9) / 10, 0, 1), np.clip((oscuro - 30) / 14, 0, 1))
    # Donde apoya en la mesa, que tiene su mismo color, el contorno va a mano.
    base = [(296, 1640), (302, 1695), (315, 1715), (330, 1730), (355, 1760), (372, 1781), (387, 1787), (430, 1791), (480, 1795), (530, 1796), (555, 1798), (580, 1804), (620, 1808), (670, 1809),
            (720, 1809), (780, 1807), (830, 1804), (880, 1800), (930, 1793), (980, 1785), (1030, 1777), (1040, 1774), (1052, 1759), (1070, 1734), (1085, 1709), (1140, 1640)]
    a = np.where(y > 1705, poligono(base, (H, W)), a)
    gris = np.abs(s - bg).max(-1) < 9
    return limpiar(a, lambda h, t: (t < 260) & ((np.bincount(h.ravel(), gris.ravel()) / np.maximum(t, 1) < .45) | (t < 14)))


def madonna(f):
    """Mármol blanco en una hornacina negra: se separan por la luz. Del zócalo de la iglesia queda solo el canto de arriba."""
    H, W = f.shape[:2]; s = cv2.GaussianBlur(f, (0, 0), .8); luz = s @ np.array([.3, .59, .11], np.float32)
    # Hasta dónde puede llegar la escultura, a mano y con holgura: deja fuera las molduras de la hornacina.
    zona = [(753, 112), (803, 121), (843, 147), (874, 196), (889, 250), (892, 300), (889, 350), (878, 420), (905, 490), (990, 540), (1080, 650), (1195, 740), (1200, 900), (1225, 1100), (1215, 1360), (1195, 1450), (1200, 1650), (1150, 1660), (1135, 1720), (1135, 1840),
            (430, 1840), (415, 1780), (400, 1720), (375, 1640), (335, 1500), (335, 1430), (370, 1250), (370, 1010), (385, 850), (440, 600), (520, 500), (612, 450), (626, 350), (627, 245), (657, 182), (690, 134)]
    cabe = poligono(zona, (H, W)) > .5
    m = np.where(cabe, cv2.GC_PR_BGD, cv2.GC_BGD).astype(np.uint8); m[cabe & (luz > 62)] = cv2.GC_PR_FGD; m[cabe & (luz > 105)] = cv2.GC_FGD; m[cabe & (luz < 26)] = cv2.GC_PR_BGD
    p, q = np.zeros((1, 65)), np.zeros((1, 65)); cv2.grabCut(f[..., ::-1].astype(np.uint8).copy(), m, None, p, q, 6, cv2.GC_INIT_WITH_MASK)
    dentro = ((m == 1) | (m == 3)).astype(np.float32); a = np.clip((cv2.GaussianBlur(dentro, (0, 0), 1.5) - .42) / .34, 0, 1)
    # Peana: el canto del zócalo, redondo como el de verdad, cortado en curva porque se verá desde arriba.
    x = np.arange(W); borde = 1800 + 34 * np.sqrt(np.clip(1 - ((x - 781) / 330) ** 2, 0, 1)); y = np.arange(H)[:, None]
    a = a * np.clip(borde[None, :] - y + .5, 0, 1)
    return limpiar(a, lambda h, t: t < 40000)


def guardar(obra, f, a):
    # En el borde, el color es el de la escultura de al lado: sin restos del fondo.
    dentro = binary_erosion(a > .97, iterations=2); d, (iy, ix) = edt(~dentro, return_indices=True); vecino = cv2.GaussianBlur(f, (0, 0), 1.2)[iy, ix]
    k = np.clip((1 - a) * 3, 0, 1)[..., None]; c = np.where(dentro[..., None], f, f * (1 - k) + vecino * k); c = np.where((a < .02)[..., None], vecino, c)
    yy, xx = np.where(a > .5); caja = np.s_[yy.min() - 6:yy.max() + 3, xx.min() - 6:xx.max() + 7]; c, a = np.clip(c, 0, 255)[caja].astype(np.uint8).astype(np.float32), a[caja]
    # Lo transparente guarda el color cercano: si no, al reducir la imagen sale un filo claro en el contorno.
    w = np.clip((edt((a * 255).astype(np.uint8) < 8) - 10) / 20, 0, 1)[..., None]; c = c * (1 - w) + cv2.GaussianBlur(c, (0, 0), 18) * w
    ancho = round(a.shape[1] * ALTO / a.shape[0]); red = lambda m: cv2.resize(m, (ancho, ALTO), interpolation=cv2.INTER_AREA)
    fin = np.dstack([np.clip(red(c), 0, 255), red((a * 255).astype(np.uint8).astype(np.float32) / 255) * 255]).round().astype(np.uint8)
    Image.fromarray(fin).save(AQUI + f'modelos/{obra}.webp', quality=86, alpha_quality=92, method=6, exact=True); print(obra, fin.shape[1], 'x', fin.shape[0], 'caja', xx.min(), xx.max(), yy.min(), yy.max())


if __name__ == '__main__':
    for obra in sys.argv[1:]:
        f = cv2.imread(AQUI + f'obras/{obra}.jpg')[..., ::-1].astype(np.float32)
        guardar(obra, f, {'obra-041': madonna, 'obra-042': bacanal}[obra](f))
