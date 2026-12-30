"""
El sonido del bar, hecho entero aquí, sin ninguna grabación: `python murmullo.py CARPETA` deja en assets/bar
- murmullo.mp3: gente charlando bajito, algo de risa y alguna taza de vez en cuando. Se repite sin que se note dónde.
- taza.mp3: la taza al dejarla en el platillo.
Las voces son de mentira: sílabas al azar, con las vocales y el ritmo del español, que no dicen nada.
"""
import os, sys, subprocess
import numpy as np
from scipy.signal import butter, sosfilt, sosfiltfilt, fftconvolve
from scipy.io import wavfile

raiz = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
SR = 32000; DURA = 72; N = SR * DURA; MARGEN = SR // 2     # `ambiente.web.ts` repite entre MARGEN y MARGEN + N
rng = np.random.default_rng(1885); CTRL = 200; PASO = SR // CTRL
VOCAL = {'a': (760, 1350, 2560, 3500), 'e': (480, 1880, 2600, 3550), 'i': (310, 2230, 2980, 3600), 'o': (500, 960, 2480, 3300), 'u': (340, 780, 2350, 3250)}
CUANTAS = (list('aeiou'), [.29, .31, .11, .21, .08]); ANCHO = np.array([85, 110, 160, 230]); FUERZA = np.array([1., .62, .30, .14])


def banda(x, a, b=None, orden=2, circular=True):
    sos = butter(orden, a if b is None else [a, b], 'lowpass' if b is None else 'bandpass', fs=SR, output='sos')
    return sosfilt(sos, np.concatenate([x[-SR // 4:], x]))[SR // 4:] if circular else sosfilt(sos, x)


def suave(x, ms):
    n = max(3, int(ms * CTRL / 1000) | 1); k = np.hanning(n + 2)[1:-1]; return np.convolve(np.pad(x, n // 2, mode='edge'), k / k.sum(), 'valid')


def frase(f0, tracto, animo, risa=False):
    """Una frase: tono, formantes y fuerza en el tiempo, y los ruidos de las consonantes. Devuelve la onda."""
    silabas = rng.integers(3, 6) if risa else rng.integers(4, 17); T, F, A, S, R = [], [], [], [], []; v = 'a'
    acento = rng.integers(0, 3); pregunta = rng.random() < .24
    for i in range(silabas):
        dur = (rng.uniform(.15, .19) if risa else rng.uniform(.105, .20) * (1.45 if i == silabas - 1 else 1)); n = max(8, int(dur * CTRL)); toca = (i - acento) % 3 == 0
        v = rng.choice(['a', 'e']) if risa else rng.choice(CUANTAS[0], p=CUANTAS[1]); c = 'j' if risa else rng.choice(list('ptkbdgsmnlr-'), p=[.07, .09, .09, .07, .11, .04, .13, .06, .10, .09, .08, .07])
        k = max(3, int(n * rng.uniform(.26, .40))); b = np.array(VOCAL[v]) * tracto
        sube = np.interp(np.arange(n), [0, k, k + 3, n - 2, n], [0, 0, 1, .8, .3])
        cerca = {'p': 0, 't': 0, 'k': 0, 's': .02, 'j': .03, 'b': .35, 'd': .38, 'g': .35, 'm': .5, 'n': .5, 'l': .62, 'r': .55, '-': .9}[c]
        amp = cerca + (1 - cerca) * sube; amp[-2:] *= .55 if rng.random() < .3 else .85
        amp *= (1.18 if toca else .84) * (np.exp(-i * .28) if risa else 1 - .30 * i / silabas)
        lugar = np.array({'p': (.6, .75), 'b': (.6, .75), 'm': (.45, .8), 't': (.6, 1.25), 'd': (.6, 1.25), 's': (.6, 1.25), 'n': (.45, 1.2), 'l': (.6, 1.1), 'r': (.65, 1.1), 'k': (.55, 1.35), 'g': (.55, 1.35)}.get(c, (1, 1)) + (1, 1)); mez = np.interp(np.arange(n), [0, k, k + 6], [0, .35, 1])[:, None]
        F.append(b * (lugar * (1 - mez) + mez)); A.append(amp)
        p = i / max(silabas - 1, 1); tono = f0 * (1.13 - .24 * p) * (1 + (.18 * animo if toca else -.03))
        if i == silabas - 1: tono *= 1.32 if pregunta else .86
        if risa: tono = f0 * (1.55 - .13 * i)
        T.append(np.full(n, tono)); s = np.zeros(n); h = np.zeros(n)
        if c == 's': s[:k] = np.hanning(k + 2)[1:-1] * .9
        if c in 'ptk': s[max(0, k - 2):k] = {'p': .25, 't': .75, 'k': .3}[c]; h[max(0, k - 2):k + 2] = .5
        if c == 'j': h[:k + 1] = .45
        S.append(s); R.append(h)
    T = suave(np.concatenate(T), 110); A = suave(np.concatenate(A), 26); F = np.stack([suave(f, 55) for f in np.concatenate(F).T], 1); S = suave(np.concatenate(S), 16); R = suave(np.concatenate(R), 16); m = len(T)
    T = T * (1 + .012 * suave(rng.normal(size=m), 60) * 3 + .010 * np.sin(np.arange(m) / CTRL * 2 * np.pi * rng.uniform(4.6, 5.8) + rng.uniform(0, 6))); A = A * (1 + .10 * suave(rng.normal(size=m), 50) * 2); A[:3] *= np.linspace(0, 1, 3); A[-6:] *= np.linspace(1, 0, 6)
    t = np.arange(m * PASO) / PASO; ct = np.arange(m); alta = lambda q: np.interp(t, ct, q); f = alta(T); fase = 2 * np.pi * np.cumsum(f * (1 + .004 * rng.normal(size=len(f)))) / SR; y = np.zeros(len(t))
    # Suma de armónicos: cada uno con la fuerza que le dan la garganta y la forma de la boca en ese momento.
    for q in range(1, int(4600 / T.min()) + 1):
        fr = q * T; g = sum(FUERZA[j] / (1 + ((fr - F[:, j]) / (ANCHO[j] * .62)) ** 2) for j in range(4)) + .02 + {1: .36, 2: .22, 3: .08}.get(q, 0); g = g * q ** -.55 / (1 + (fr / 3500) ** 8) * A; y += alta(g) * np.sin(q * fase + (q * 2.399) % 6.283)
    aire = rng.normal(size=len(t)); soplo = banda(aire, 700 * tracto, 2600 * tracto, circular=False); y += soplo * alta(R * .5 + A * .035); y += banda(rng.normal(size=len(t)), 3800, 7800, circular=False) * alta(S) * .30
    return y


def tertulia(nivel, corte, donde, habla, sala):
    """Una mesa: dos o tres que se van contestando, y se pisan un poco."""
    global izq, der, humedo
    cuantos = rng.integers(2, 4); gente = [(rng.uniform(98, 135), rng.uniform(.95, 1.03)) if rng.random() < .55 else (rng.uniform(175, 228), rng.uniform(1.10, 1.19)) for _ in range(cuantos)]
    mesa = np.zeros(N); t = rng.uniform(0, 4); quien = 0
    while t < DURA - .5:
        f0, tr = gente[quien]; y = frase(f0 * rng.uniform(.90, 1.12), tr, rng.uniform(.6, 1.5)); y *= rng.uniform(.7, 1.1) / (np.sqrt(np.mean(y ** 2)) + 1e-9); i = (int(t * SR) + np.arange(len(y))) % N; np.add.at(mesa, i, y); t += len(y) / SR
        if rng.random() < .62: quien = (quien + rng.integers(1, cuantos)) % cuantos; t += rng.uniform(-.25, .7)
        else: t += rng.uniform(.18, .6)
        if rng.random() > habla: t += rng.uniform(1.2, 4.5)
    mesa = banda(mesa, corte) * nivel; a = (donde + 1) * np.pi / 4; izq += mesa * np.cos(a) * (1 - sala); der += mesa * np.sin(a) * (1 - sala); humedo += np.stack([mesa * np.cos(a * .7 + .24), mesa * np.sin(a * .7 + .24)]) * sala


def golpe(tono, dura, fuerza, n=None):
    """Loza: parciales que no casan entre sí y se apagan, los agudos antes, y el roce del primer instante."""
    n = n or int(.7 * SR); t = np.arange(n) / SR; y = np.zeros(n)
    for r, a, d in ((1, 1, 1), (1.47, .7, .82), (2.09, .8, .60), (2.56, .45, .5), (3.18, .4, .36), (3.95, .22, .28), (4.7, .14, .2)):
        fr = tono * r * rng.uniform(.985, 1.015)
        if fr < 13500: y += a * rng.uniform(.6, 1.1) * np.sin(2 * np.pi * fr * t + rng.uniform(0, 6)) * np.exp(-t / (dura * d))
    y += banda(rng.normal(size=n), 1800, 6500, circular=False) * np.exp(-t / .0035) * 1.6; y += .5 * np.sin(2 * np.pi * tono * .23 * t) * np.exp(-t / .012); return y * fuerza * np.minimum(1, t / .0006)


def en(x, seg, y): np.add.at(x, (int(seg * SR) + np.arange(len(y))) % N, y)


def posar(tono, fuerza):
    """La taza al platillo: toca, rebota y se asienta."""
    y = np.zeros(int(.9 * SR)); t = 0
    for i, f in enumerate((1, .5, .30, .13)): g = golpe(tono * (1 if i % 2 == 0 else 1.19), .085 if i < 1 else .05, fuerza * f * rng.uniform(.8, 1.1)); j = int(t * SR); y[j:j + len(g)] += g[:len(y) - j]; t += (.052, .034, .023, 0)[i] * rng.uniform(.8, 1.25)
    return y


def murmullo():
    global izq, der, humedo
    izq, der, humedo = np.zeros(N), np.zeros(N), np.zeros((2, N))
    for _ in range(9): tertulia(rng.uniform(.32, .52), rng.uniform(1200, 2100), rng.uniform(-1, 1), .75, .66)      # al fondo
    for d in (-.75, .6, -.1): tertulia(rng.uniform(.50, .66), rng.uniform(2600, 3400), d, .55, .46)                # más cerca
    for seg, f0, tr, d in ((17.4, 118, 1, -.5), (18.0, 205, 1.15, -.3), (49.6, 190, 1.13, .7)):                     # alguna risa
        y = banda(frase(f0, tr, 1, True), 2400, circular=False); y *= .42 / np.sqrt(np.mean(y ** 2)); a = (d + 1) * np.pi / 4; z = np.zeros(N); en(z, seg, y); izq += z * np.cos(a) * .5; der += z * np.sin(a) * .5; humedo += z * .5
    # Tazas, cada una en su sitio y a su manera: posadas, removidas con la cucharilla o apiladas.
    for seg, que, d, f in ((5.2, 'posa', -.6, .9), (13.1, 'gira', .5, .5), (24.8, 'posa', .75, .6), (31.5, 'pila', -.2, .7), (40.3, 'posa', .15, .8), (46.0, 'gira', -.7, .45), (57.7, 'posa', -.4, 1.), (65.9, 'pila', .6, .5)):
        z = np.zeros(N); tono = rng.uniform(2350, 3100); a = (d + 1) * np.pi / 4
        if que == 'posa': en(z, seg, posar(tono, 1))
        if que == 'pila': en(z, seg, posar(tono * .93, .8)); en(z, seg + rng.uniform(.42, .6), posar(tono * 1.06, 1))
        if que == 'gira':
            t = seg
            for i in range(rng.integers(6, 10)): en(z, t, golpe(tono * rng.uniform(1.12, 1.24), .045, rng.uniform(.35, .7))); t += rng.uniform(.17, .25)
        z = banda(z, 7000) * f * .62; izq += z * np.cos(a) * .45; der += z * np.sin(a) * .45; humedo += np.stack([z * np.cos(a), z * np.sin(a)]) * .55
    # La sala: maderas y poca reverberación. Se hace en círculo, para que el final entre en el principio.
    t = np.arange(int(.9 * SR)) / SR; sala = []
    for _ in range(2):
        ir = banda(rng.normal(size=len(t)), 3200, circular=False) * np.exp(-t / .115) * .050
        for d, g in ((.011, .5), (.017, .42), (.026, .36), (.037, .28), (.049, .2)): ir[int(d * rng.uniform(.9, 1.15) * SR)] += g
        sala.append(ir)
    eco = np.stack([np.fft.irfft(np.fft.rfft(humedo[c]) * np.fft.rfft(sala[c], N), N) for c in range(2)]); fondo = banda(rng.normal(size=N), 60, 420, 1); fondo = np.stack([fondo, np.roll(fondo, 9001)]) * .035
    m = np.stack([izq, der]) + eco * 1.25 + fondo; m = np.stack([sosfiltfilt(butter(1, 110, 'highpass', fs=SR, output='sos'), np.concatenate([c[-SR:], c, c[:SR]]))[SR:-SR] for c in m]); return m


def guardar(m, nombre, carpeta, kbps, lufs):
    wav = f'{carpeta}/{nombre}.wav'; m = m / np.abs(m).max() * .7; wavfile.write(wav, SR, (m.T * 32767).astype(np.int16))
    def mide():
        e = subprocess.run(['ffmpeg', '-hide_banner', '-i', wav, '-af', 'ebur128', '-f', 'null', '-'], capture_output=True, text=True).stderr; return float(e.split('Integrated loudness:')[1].split('I:')[1].split('LUFS')[0])
    if lufs: g = 10 ** ((lufs - mide()) / 20); m = m * g; assert np.abs(m).max() < 1, np.abs(m).max(); wavfile.write(wav, SR, (m.T * 32767).astype(np.int16))
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', wav, '-b:a', f'{kbps}k', '-map_metadata', '-1', f'{raiz}/assets/bar/{nombre}.mp3'], check=True); print(nombre, os.path.getsize(f'{raiz}/assets/bar/{nombre}.mp3') // 1024, 'KB', lufs and round(mide(), 1), 'pico', round(np.abs(m).max(), 2))


if __name__ == '__main__':
    c = sys.argv[1]; os.makedirs(c, exist_ok=True); m = murmullo(); guardar(np.concatenate([m[:, -MARGEN:], m, m[:, :MARGEN]], 1), 'murmullo', c, 64, -27)
    y = posar(2620, 1); y = np.stack([y, np.roll(y, 14) * .94]); guardar(np.concatenate([np.zeros((2, 600)), y], 1), 'taza', c, 64, None)
