"""Prepara los marcos pintados (los que Pablo encargó a ChatGPT) para que se ajusten a un cuadro de cualquier tamaño.

Uso: python3 scripts/marcos_pintados.py CARPETA [modelo…]   (necesita Pillow, numpy y scipy)

Cada marco original es cuadrado. Aquí se corta en sus esquinas y en un tramo que encaja consigo mismo: va de `corte` a
`eje`, y vuelve reflejado, así que las uniones no se ven. Los que llevan un adorno suelto en medio de cada lado lo guardan
aparte, para ponerlo una sola vez y sin estirarlo. Las medidas están en puntos del original, contadas desde la izquierda
(`h`, los lados de arriba y abajo) o desde arriba (`v`, los de los lados).
"""
import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage

RAIZ = Path(__file__).resolve().parent.parent
SALIDA = RAIZ / 'assets/ambiente/marcos'
MEDIDAS = RAIZ / 'src/ui/marcos-pintados.json'
#: Grueso de todos los marcos en el dibujo final.
GRUESO = 120

# dentro: (izquierda, arriba, abajo) del hueco. fuera: (izquierda, arriba, abajo) de la moldura.
MODELOS = {
    'negro': dict(archivo='a_clean_centered_high_resolution_png_style_graph.png', fuera=(67, 67, 1184), dentro=(234, 235, 1020), h=(330, 627), v=(330, 627)),
    'filetes': dict(archivo='a_digital_photograph_features_an_antique_style_fra.png', fuera=(94, 112, 950), dentro=(214, 224, 832), h=(300, 511), v=(300, 528)),
    'nogal': dict(archivo='a_clean_isolated_decorative_antique_picture_frame.png', fuera=(46, 32, 1213), dentro=(221, 212, 1037), h=(338, 404), v=(388, 486), centro_h=(404, 627), centro_v=(486, 627)),
    'retablo': dict(archivo='a_clean_isolated_png_style_image_of_an_ornate_ant.png', fuera=(67, 43, 1211), dentro=(256, 225, 1022), h=(434, 452), v=(406, 418), centro_h=(452, 627), centro_v=(418, 627), cuentas=True, abajo='arriba', mete=.16),
    'estofado': dict(archivo='a_clean_isolated_ornate_picture_frame_on_a_transpa.png', fuera=(45, 32, 1221), dentro=(247, 242, 1008), h=(372, 627), v=(300, 627)),
    'recortes': dict(archivo='a_clean_isolated_high_resolution_decorative_frame.png', fuera=(42, 37, 1203), dentro=(214, 215, 1017), h=(355, 627), v=(361, 622), mete=.1),
    'traceria': dict(archivo='a_clean_isolated_decorative_picture_frame_on_a_tra.png', fuera=(41, 34, 1202), dentro=(210, 211, 1035), h=(268, 320), v=None, mete=.05),
    'marmol': dict(archivo='a_centered_ornate_rectangular_picture_frame_on_a_t.png', fuera=(31, 23, 1224), dentro=(213, 209, 1038), h=(340, 627), v=(310, 627), abajo='arriba'),
    'arabesco': dict(archivo='a_clean_isolated_decorative_picture_frame_on_a_tr.png', fuera=(34, 26, 1222), dentro=(229, 211, 1038), h=(395, 627), v=(395, 627)),
    'grutesco': dict(archivo='a_centered_ornate_decorative_picture_frame_on_a_tr.png', fuera=(25, 18, 1214), dentro=(228, 229, 995), h=(390, 627), v=(277, 906), v_entero=True, mete=.13),
}


def cargar(ruta):
    im = Image.open(ruta)
    a = np.asarray(im.convert('RGBA')).astype(np.float32) / 255
    if im.mode != 'RGBA':
        # Vino con el tablero de cuadros grises pintado: se quita lo que no tiene color.
        rgb = a[..., :3]
        solido = (rgb.max(2) - rgb.min(2) > .16) | (rgb.max(2) < .55)
        solido = ndimage.binary_opening(ndimage.binary_closing(solido, iterations=2), iterations=2)
        etiquetas, n = ndimage.label(solido)
        solido = etiquetas == 1 + np.argmax(ndimage.sum(solido, etiquetas, range(1, n + 1)))
        fondo, n = ndimage.label(~solido)
        tamano = ndimage.sum(~solido, fondo, range(1, n + 1))
        solido = ~np.isin(fondo, 1 + np.flatnonzero(tamano > 400))
        # El borde trae gris mezclado: se entra un punto y se difumina.
        a[..., 3] = np.clip(ndimage.gaussian_filter(ndimage.binary_erosion(solido, iterations=2).astype(np.float32), .8) * 1.15, 0, 1)
        # Bajo el borde, el color se toma de dentro.
        dentro = ndimage.binary_erosion(solido, iterations=3)
        cerca = ndimage.distance_transform_edt(~dentro, return_distances=False, return_indices=True)
        a[..., :3] = rgb[cerca[0], cerca[1]]
    a[..., :3] *= a[..., 3:]
    return a


def escalar(a, ancho, alto):
    """Cambia de tamaño un dibujo con el color ya multiplicado por su transparencia."""
    capas = [np.asarray(Image.fromarray(a[..., k]).resize((ancho, alto), Image.Resampling.LANCZOS)) for k in range(4)]
    return np.clip(np.stack(capas, 2), 0, 1)


def fundir(a, b, n):
    """Une dos trozos, uno a la derecha del otro, mezclando los `n` puntos que comparten."""
    t = np.linspace(0, 1, n)[None, :, None]
    return np.concatenate([a[:, :-n], a[:, -n:] * (1 - t) + b[:, :n] * t, b[:, n:]], 1)


def en_pie(a):
    return a.transpose(1, 0, 2)


def ida_y_vuelta(a):
    return np.concatenate([a, a[:, ::-1]], 1)


def liso_con_cuentas(tira, desde, hasta, grueso):
    """Moldura lisa con su fila de cuentas. El original casi no deja ver ninguna sin adornos encima."""
    ancho = 132
    # La moldura: las pocas columnas limpias que quedan entre dos adornos, con un veteado suave de pan de oro.
    media = tira[:, desde:hasta].mean(1, keepdims=True)
    salida = np.repeat(media, ancho, 1)
    azar = np.random.default_rng(7)
    veta = ndimage.gaussian_filter(azar.normal(size=(tira.shape[0], ancho)), (.9, 7), mode=('nearest', 'wrap'))
    salida[..., :3] *= np.clip(1 + .045 * veta / veta.std(), .7, 1.3)[..., None]
    salida[..., :3] = np.minimum(salida[..., :3], salida[..., 3:])
    # Las cuentas van tal como están en el original. Se busca cada cuánto se repiten y se toma un número entero de ellas.
    y0, y1 = int(tira.shape[0] - grueso * .19), tira.shape[0]
    fila = tira[y0:y1, max(0, desde - 200):hasta]
    brillo = fila[: int(grueso * .13), :, :3].mean((0, 2))
    brillo = brillo - ndimage.uniform_filter1d(brillo, 31)
    pasos = [np.corrcoef(brillo[:-p], brillo[p:])[0, 1] for p in range(8, 20)]
    paso = 8 + int(np.argmax(pasos))
    veces = max(3, round(desde * .32 / paso))
    # Empieza y acaba en el hueco entre dos cuentas, para que siga la fila de la esquina.
    fin = desde - int(np.argmin([brillo[len(brillo) - (hasta - desde) - k] for k in range(1, paso + 1)])) - 1
    trozo = tira[y0:y1, fin - paso * veces:fin]
    trozo = np.concatenate([trozo] * max(1, round(ancho / (paso * veces))), 1)
    trozo = escalar(trozo, ancho, y1 - y0)
    peso = np.clip((np.arange(y1 - y0) - 1) / 4, 0, 1)[:, None, None]
    salida[y0:y1] = salida[y0:y1] * (1 - peso) + trozo * peso
    print('   cuentas cada', paso)
    return salida


def hacer(nombre, m, carpeta):
    a = cargar(carpeta / m['archivo'])
    fi, fa, fb = m['fuera']
    di, da, db = m['dentro']
    alto = a.shape[0]
    # Lo que asoma por fuera de la moldura, para no cortar los adornos.
    vuelo = 0
    filas = np.flatnonzero((a[..., 3] > .3).sum(1) > 6)
    cols = np.flatnonzero((a[..., 3] > .3).sum(0) > 6)
    arriba0 = max(0, min(filas[0], fa)) if nombre != 'filetes' else fa
    izq0 = min(cols[0], fi)
    abajo0 = max(filas[-1] + 1, fb)
    hc, hm = m['h']
    kx, ky, kb = GRUESO / (di - fi), GRUESO / (da - fa), GRUESO / (fb - db)
    vuelo = int(np.ceil(max((fi - izq0) * kx, (fa - arriba0) * ky, (abajo0 - fb) * kb)))
    lado = GRUESO + vuelo

    def esquina(cx, cy, abajo=False):
        """De fuera hasta (cx, cy), llevada al grueso común."""
        y0, k = (fb + vuelo / kb, kb) if abajo else (fa - vuelo / ky, ky)
        ancho = round((cx - fi) * kx) + vuelo
        altura = round(abs(cy - (fb if abajo else fa)) * k) + vuelo
        x0 = fi - vuelo / kx
        ys = (y0 - (np.arange(altura) + .5) / k)[::-1] if abajo else y0 + (np.arange(altura) + .5) / k
        xs = x0 + (np.arange(ancho) + .5) / kx
        return muestra(ys, xs)

    # Se suaviza antes de reducir, para que no aparezcan dientes.
    s = max(0, .42 * (1 / kx - 1))
    suave = ndimage.gaussian_filter(a, (s, s, 0)) if s > .05 else a

    def muestra(ys, xs):
        yy, xx = np.meshgrid(ys - .5, xs - .5, indexing='ij')
        return np.stack([ndimage.map_coordinates(suave[..., k], [yy, xx], order=1, cval=0) for k in range(4)], 2)

    def tira_h(x0, x1, abajo=False):
        """Lado de arriba (o de abajo, tal como está) entre dos puntos, con la escala de su grueso."""
        n = max(4, round((x1 - x0) * kx))
        xs = x0 + (np.arange(n) + .5) * (x1 - x0) / n
        if abajo:
            return muestra((fb + vuelo / kb - (np.arange(lado) + .5) / kb)[::-1], xs)
        return muestra(fa - vuelo / ky + (np.arange(lado) + .5) / ky, xs)

    def tira_v(y0, y1):
        n = max(4, round((y1 - y0) * ky))
        return muestra(y0 + (np.arange(n) + .5) * (y1 - y0) / n, fi - vuelo / kx + (np.arange(lado) + .5) / kx)

    igual_abajo = m.get('abajo') == 'arriba'
    piezas = {}
    if m['v'] is None:
        # Los lados repiten el dibujo de arriba, tumbado.
        ec = esquina(hc, fa + (da - fa), False)
        n = ec.shape[1]
        ne = np.zeros((n, n, 4), np.float32)
        ne[:lado, :] = ec[:lado]
        brazo = en_pie(ec[:lado])
        ne[lado:, :lado] = brazo[lado:]
        tapa = min(n, round((213 - fi) * kx) + vuelo)
        ne[lado:tapa, :lado] = np.where((np.arange(lado, tapa) < tapa)[:, None, None], muestra(fa - vuelo / ky + (np.arange(lado, tapa) + .5) / ky, fi - vuelo / kx + (np.arange(lado) + .5) / kx), ne[lado:tapa, :lado])
        ei = ne
        eb = ei[::-1]
        th = ida_y_vuelta(tira_h(hc, hm))
        tb = th[::-1]
        tv = en_pie(th)
        esq_v = n
    else:
        vc, vm = m['v']
        ei = esquina(hc, vc)
        if igual_abajo:
            eb = ei[::-1]
        else:
            # La esquina de abajo es la suya; donde empieza el tramo se funde con el de arriba, para que case.
            eb = esquina(hc, fb - (vc - fa) * ky / kb, True)
            eb = eb[-ei.shape[0]:] if eb.shape[0] >= ei.shape[0] else np.pad(eb, ((ei.shape[0] - eb.shape[0], 0), (0, 0), (0, 0)), 'edge')
        esq_v = ei.shape[0]
        if m.get('cuentas'):
            th = liso_con_cuentas(tira_h(fi, 1254 - fi), round((hc - fi) * kx), round((hm - fi) * kx), GRUESO)
            tv = en_pie(liso_con_cuentas(en_pie(tira_v(fa, fb)), round((vc - fa) * ky), round((vm - fa) * ky), GRUESO))
            tb = th[::-1]
        else:
            th = ida_y_vuelta(tira_h(hc, hm))
            tb = th[::-1] if igual_abajo else ida_y_vuelta(tira_h(hc, hm, True))
            if m.get('v_entero'):
                # El candelabro tiene arriba y abajo: solo se refleja la moldura, para que case al repetirse.
                tv = tira_v(vc, vm)
                espejo = en_pie(ida_y_vuelta(en_pie(tira_v(vc, (vc + vm) / 2))))
                espejo = escalar(espejo, lado, tv.shape[0])
                x = (np.arange(lado) - vuelo) / GRUESO
                y = np.arange(tv.shape[0])
                moldura = np.clip(np.abs(x - .47) * 40 - 12.4, 0, 1)
                puntas = np.clip(1 - np.minimum(y, tv.shape[0] - 1 - y) / 9, 0, 1)
                peso = np.maximum(moldura[None], puntas[:, None])[..., None]
                tv = tv * (1 - peso) + espejo * peso
            else:
                tv = en_pie(ida_y_vuelta(en_pie(tira_v(vc, vm))))
        if not igual_abajo:
            n = 10
            t = np.linspace(1, 0, n)[:, None, None]
            fin = tv[-1:]
            eb[:n, :lado] = eb[:n, :lado] * (1 - t) + np.repeat(fin, n, 0) * t
    esq_h = ei.shape[1]
    W, H = esq_h * 2 + th.shape[1], esq_v * 2 + tv.shape[0]
    marco = np.zeros((H, W, 4), np.float32)
    marco[:esq_v, :esq_h] = ei
    marco[H - esq_v:, :esq_h] = eb
    marco[:lado, esq_h:W - esq_h] = th
    marco[H - lado:, esq_h:W - esq_h] = tb
    marco[esq_v:H - esq_v, :lado] = tv
    # El lado derecho es el izquierdo reflejado.
    marco[:, W - esq_h:] = np.maximum(marco[:, W - esq_h:] * 0, marco[:, :esq_h][:, ::-1])
    # El hueco, vacío: lo que asome por dentro lo taparía el cuadro.
    marco[lado:H - lado, lado:W - lado] *= 0
    guardar(marco, SALIDA / f'{nombre}.webp')
    datos = {'esquina': [esq_h, esq_v], 'vuelo': vuelo}
    # Cuánto se mete la moldura respecto a lo que más sobresale: desde ahí cae su sombra.
    datos['mete'] = m.get('mete', 0)
    for eje in 'hbv':
        medida = 'centro_h' if eje == 'b' else f'centro_{eje}'
        if medida not in m or (eje == 'b' and igual_abajo):
            continue
        c, mm = m[medida]
        t = en_pie(tira_v(c, mm)) if eje == 'v' else tira_h(c, mm, eje == 'b')
        t = ida_y_vuelta(t)
        # Los extremos se desvanecen sobre la moldura lisa.
        n = 14
        peso = np.ones(t.shape[1])
        peso[:n] = np.linspace(0, 1, n)
        peso[-n:] = np.linspace(1, 0, n)
        t = t * peso[None, :, None]
        guardar(t, SALIDA / f'{nombre}-{eje}.webp')
        datos[f'centro_{eje}'] = [t.shape[1], t.shape[0]]
    return datos


def guardar(a, ruta):
    alfa = a[..., 3:]
    rgb = np.where(alfa > .004, a[..., :3] / np.maximum(alfa, .004), 0)
    im = Image.fromarray((np.concatenate([np.clip(rgb, 0, 1), alfa], 2) * 255 + .5).astype('uint8'), 'RGBA')
    im.save(ruta, quality=86, alpha_quality=90, method=6)
    print(ruta.name, im.size, ruta.stat().st_size // 1024, 'KB')


if __name__ == '__main__':
    carpeta = Path(sys.argv[1])
    datos = json.loads(MEDIDAS.read_text()) if MEDIDAS.exists() else {}
    for nombre in sys.argv[2:] or MODELOS:
        datos[nombre] = hacer(nombre, MODELOS[nombre], carpeta)
    MEDIDAS.write_text(json.dumps(datos, indent=2) + '\n')
