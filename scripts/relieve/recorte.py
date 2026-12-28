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


def cenir(f, puntos, holgura=5):
    """Lleva un contorno marcado a mano al borde de verdad: a lo largo de él, busca el camino con más cambio de color."""
    p = np.array(puntos + puntos[:1], float); tramos = [np.linspace(a, b, max(2, int(np.hypot(*(b - a)) / 2)), endpoint=False) for a, b in zip(p[:-1], p[1:])]; c = np.concatenate(tramos)
    t = np.roll(c, -2, 0) - np.roll(c, 2, 0); t /= np.maximum(np.hypot(*t.T), 1e-6)[:, None]; n = np.stack([t[:, 1], -t[:, 0]], 1)
    lab = cv2.GaussianBlur(cv2.cvtColor((f / 255).astype(np.float32), cv2.COLOR_RGB2LAB), (0, 0), 1.0); gx, gy = np.gradient(lab, axis=1), np.gradient(lab, axis=0)
    d = np.arange(-holgura, holgura + .01, .5); q = c[:, None] + n[:, None] * d[None, :, None]; m = lambda g: np.dstack([cv2.remap(g[..., k], q[..., 0].astype(np.float32), q[..., 1].astype(np.float32), cv2.INTER_LINEAR) for k in range(3)])
    fuerza = np.linalg.norm(m(gx) * n[:, None, :1] + m(gy) * n[:, None, 1:], axis=2); fuerza = np.minimum(fuerza / (cv2.blur(fuerza.max(1)[:, None], (1, 25)) + .6), 1.2)
    coste = -fuerza + (d / holgura) ** 2 * .18; salto = np.abs(d[:, None] - d[None, :]) * .16; total = coste[0]; previo = []
    for fila in coste[1:]:
        s = total[None, :] + salto; k = s.argmin(1); previo.append(k); total = s[np.arange(len(d)), k] + fila
    k = total.argmin(); camino = [k]
    for r in previo[::-1]: k = r[k]; camino.append(k)
    e = cv2.blur(d[np.array(camino[::-1])][:, None], (1, 5))[:, 0]; return c + n * e[:, None]


def psique(f):
    """Mármol blanco sobre pared blanca: ni el color ni la luz los separan. El contorno va marcado a mano y se ciñe al borde."""
    fuera = [(377, 1150), (377, 1114), (381, 1095), (391, 1075), (402, 1060), (406, 1050), (410, 1033), (429, 1010), (447, 993), (452, 981), (472, 973), (500, 945), (533, 918), (556, 909), (583, 906), (600, 891),
             (614, 866), (625, 843), (648, 800), (679, 750), (692, 725), (700, 700), (714, 675), (734, 649), (732, 629), (731, 600), (731, 560), (733, 545), (741, 531), (752, 517), (757, 508), (745, 489), (731, 469),
             (718, 445), (702, 425), (691, 400), (685, 369), (675, 335), (664, 304), (650, 265), (639, 240), (627, 210), (616, 181), (604, 142), (597, 112), (591, 77), (589, 48), (593, 44), (598, 58), (606, 83), (618, 127),
             (627, 165), (641, 204), (658, 238), (675, 265), (700, 312), (720, 350), (741, 396), (764, 448), (778, 480), (793, 467), (810, 460), (825, 442), (845, 431), (860, 417), (870, 408), (887, 406), (902, 400),
             (903, 385), (912, 373), (923, 365), (925, 348), (935, 338), (950, 330), (941, 315), (939, 300), (943, 277), (952, 263), (968, 262), (979, 273), (975, 246), (979, 223), (987, 212), (998, 206), (1002, 192),
             (1012, 179), (1022, 176), (1027, 187), (1035, 154), (1045, 123), (1052, 100), (1060, 85), (1073, 76), (1081, 77), (1093, 50), (1100, 31), (1110, 28), (1115, 35), (1122, 21), (1129, 17), (1139, 27), (1142, 46),
             (1133, 81), (1118, 127), (1100, 185), (1106, 192), (1104, 210), (1091, 246), (1081, 277), (1070, 315), (1058, 354), (1050, 385), (1037, 410), (1018, 437), (1050, 474), (1072, 499), (1081, 518), (1081, 542),
             (1072, 599), (1062, 636), (1075, 653), (1100, 699), (1116, 728), (1118, 749), (1114, 780), (1106, 807), (1094, 828), (1122, 825), (1152, 828), (1175, 829), (1206, 834), (1237, 843), (1264, 848), (1285, 838),
             (1295, 836), (1312, 841), (1322, 855), (1339, 868), (1362, 878), (1381, 891), (1402, 903), (1433, 922), (1450, 940), (1453, 955), (1447, 972), (1422, 991), (1400, 998), (1427, 995), (1456, 999), (1498, 1009),
             (1516, 1012), (1535, 1027), (1534, 1036), (1527, 1047), (1508, 1054), (1474, 1055), (1486, 1073), (1504, 1090), (1505, 1125), (1503, 1148), (1494, 1167), (1495, 1190), (1480, 1195), (1479, 1219), (1447, 1224),
             (1422, 1221), (1416, 1227), (1360, 1246), (1297, 1262), (1229, 1274), (1219, 1275), (1166, 1272), (1135, 1276), (1047, 1283), (960, 1287), (904, 1286), (847, 1277), (797, 1271), (722, 1261), (654, 1246),
             (597, 1230), (510, 1208), (435, 1187), (397, 1155)]
    huecos = [[(462, 1048), (462, 1037), (479, 1018), (500, 1000), (529, 987), (564, 977), (591, 964), (625, 956), (650, 939), (668, 920), (691, 887), (725, 850), (748, 822), (756, 781), (768, 798), (770, 825), (775, 845),
               (796, 856), (777, 867), (756, 863), (745, 855), (731, 860), (725, 872), (726, 906), (723, 945), (727, 968), (727, 981), (706, 987), (668, 1002), (637, 1018), (606, 1027), (552, 1037), (506, 1041)],
              [(768, 912), (787, 918), (820, 929), (795, 941), (768, 962), (768, 929)], [(886, 890), (905, 890), (909, 900), (910, 908), (900, 922), (884, 928), (886, 905)],
              [(993, 475), (1006, 500), (1029, 536), (1028, 554), (1020, 569), (1002, 558), (971, 542), (970, 527), (975, 500), (987, 481)],
              [(933, 672), (952, 650), (975, 635), (989, 629), (997, 637), (979, 660), (972, 687), (968, 700), (962, 702), (950, 689)], [(1039, 703), (1052, 715), (1063, 726), (1063, 751), (1050, 740), (1041, 722)]]
    forma = f.shape[:2]; traza = lambda q, h: poligono_fino(cenir(f, q, h), forma); a = traza(fuera, 5)
    for h in huecos: a = a * (1 - traza(h, 3))
    # Un punto hacia dentro, para no llevarse nada de pared.
    return np.clip((cv2.GaussianBlur(a, (0, 0), 1.1) - .55) / .4, 0, 1)


def poligono_fino(p, forma):
    H, W = forma; m = np.zeros((H * 4, W * 4), np.uint8); cv2.fillPoly(m, [np.round((p + .5) * 4).astype(np.int32)], 255); return cv2.resize(m, (W, H), interpolation=cv2.INTER_AREA).astype(np.float32) / 255


def guardar(obra, f, a):
    # En el borde, el color es el de la escultura de al lado: sin restos del fondo.
    dentro = binary_erosion(a > .97, iterations=2); d, (iy, ix) = edt(~dentro, return_indices=True); vecino = cv2.GaussianBlur(f, (0, 0), 1.2)[iy, ix]
    k = np.clip((1 - a) * 3, 0, 1)[..., None]; c = np.where(dentro[..., None], f, f * (1 - k) + vecino * k); c = np.where((a < .02)[..., None], vecino, c)
    yy, xx = np.where(a > .5); caja = np.s_[yy.min() - 6:yy.max() + 3, xx.min() - 6:xx.max() + 7]; c, a = np.clip(c, 0, 255)[caja].astype(np.uint8).astype(np.float32), a[caja]
    # Lo transparente guarda el color cercano: si no, al reducir la imagen sale un filo claro en el contorno.
    w = np.clip((edt((a * 255).astype(np.uint8) < 8) - 10) / 20, 0, 1)[..., None]; c = c * (1 - w) + cv2.GaussianBlur(c, (0, 0), 18) * w
    alto = min(ALTO, a.shape[0]); ancho = round(a.shape[1] * alto / a.shape[0]); red = lambda m: cv2.resize(m, (ancho, alto), interpolation=cv2.INTER_AREA)
    fin = np.dstack([np.clip(red(c), 0, 255), red((a * 255).astype(np.uint8).astype(np.float32) / 255) * 255]).round().astype(np.uint8)
    Image.fromarray(fin).save(AQUI + f'modelos/{obra}.webp', quality=86, alpha_quality=92, method=6, exact=True); print(obra, fin.shape[1], 'x', fin.shape[0], 'caja', xx.min(), xx.max(), yy.min(), yy.max())


if __name__ == '__main__':
    for obra in sys.argv[1:]:
        f = cv2.imread(AQUI + f'obras/{obra}.jpg')[..., ::-1].astype(np.float32)
        guardar(obra, f, {'obra-031': psique, 'obra-041': madonna, 'obra-042': bacanal}[obra](f))
