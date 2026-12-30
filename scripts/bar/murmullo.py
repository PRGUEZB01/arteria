"""
El sonido del bar, hecho entero aquí, sin ninguna grabación: `python murmullo.py CARPETA [lejos|cerca]` deja en assets/bar
- murmullo.mp3: gente charlando al otro lado de la pared, tranquila y apagada. La app lo repite sin costura.
- tazas.mp3: la loza, de cerca y suave: remover, la cucharilla en la taza, la taza y la cuchara al plato. La app elige una de vez en cuando.
En `src/features/bar/tazas.json` apunta dónde empieza cada una, y en CARPETA deja una muestra con todo mezclado, como suena en la app.
Las voces son de mentira: sílabas al azar, con las vocales y el ritmo del español, que no dicen nada.
"""
import os, sys, json, subprocess
import numpy as np
from scipy.signal import butter, sosfilt, resample_poly
from scipy.io import wavfile

raiz = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
SR = 24000; DURA = 64; N = SR * DURA; MARGEN = SR // 2     # `ambiente.web.ts` repite entre MARGEN y MARGEN + N
rng = np.random.default_rng(1901); SUBE = 3.2; CTRL = 200; PASO = SR // CTRL
# Lo que deja pasar la pared: hasta dónde se oye bien, cuánto se cuela de lo agudo y cuánto aire hay en la sala.
PARED = {'medio': (470, .13, .38), 'lejos': (330, .07, .52), 'cerca': (640, .22, .28)}
VOCAL = {'a': (760, 1350, 2560), 'e': (480, 1880, 2600), 'i': (310, 2230, 2980), 'o': (500, 960, 2480), 'u': (340, 780, 2350)}
CUANTAS = (list('aeiou'), [.29, .31, .11, .21, .08]); ANCHO = np.array([95, 120, 170]); FUERZA = np.array([1., .5, .2])


def filtro(x, a, b=None, orden=2, vuelta=False):
    """`vuelta`: para lo que se repite, sin escalón entre el final y el principio."""
    sos = butter(orden, a if b is None else [a, b], 'lowpass' if b is None else 'bandpass', fs=SR, output='sos')
    return sosfilt(sos, np.concatenate([x[-SR:], x]))[SR:] if vuelta else sosfilt(sos, x)


def suave(x, ms):
    n = max(3, int(ms * CTRL / 1000) | 1); k = np.hanning(n + 2)[1:-1]; return np.convolve(np.pad(x, n // 2, mode='edge'), k / k.sum(), 'valid')


def frase(f0, tracto):
    """Una frase dicha sin prisa: tono, formantes y fuerza en el tiempo."""
    silabas = rng.integers(4, 13); T, F, A = [], [], []; acento = rng.integers(0, 3); pregunta = rng.random() < .15
    for i in range(silabas):
        n = max(10, int(rng.uniform(.135, .25) * (1.5 if i == silabas - 1 else 1) * CTRL)); toca = (i - acento) % 3 == 0; v = rng.choice(CUANTAS[0], p=CUANTAS[1]); k = max(3, int(n * rng.uniform(.24, .38)))
        cerca = rng.choice([.08, .4, .55, .7, .92], p=[.24, .24, .22, .16, .14]); amp = cerca + (1 - cerca) * np.interp(np.arange(n), [0, k, k + 5, n - 3, n], [0, 0, 1, .85, .5]); amp *= (1.12 if toca else .88) * (1 - .35 * i / silabas)
        mez = np.interp(np.arange(n), [0, k, k + 7], [0, .35, 1])[:, None]; F.append(np.array(VOCAL[v]) * tracto * (np.array([.62, 1.05, 1]) * (1 - mez) + mez)); A.append(amp)
        tono = f0 * (1.09 - .18 * i / max(silabas - 1, 1)) * (1.09 if toca else .985)
        if i == silabas - 1: tono *= 1.18 if pregunta else .88
        T.append(np.full(n, tono))
    T = suave(np.concatenate(T), 170); A = suave(np.concatenate(A), 45); F = np.stack([suave(f, 75) for f in np.concatenate(F).T], 1); m = len(T)
    T = T * (1 + .03 * suave(rng.normal(size=m), 90) * 2); A = A * (1 + .12 * suave(rng.normal(size=m), 70) * 2) * np.minimum(1, np.minimum(np.arange(m) / 8, (m - 1 - np.arange(m)) / 14))
    t = np.arange(m * PASO) / PASO; alta = lambda q: np.interp(t, np.arange(m), q); f = alta(T); fase = 2 * np.pi * np.cumsum(f * (1 + .006 * rng.normal(size=len(f)))) / SR; y = np.zeros(len(t))
    for q in range(1, int(2400 / T.min()) + 1):
        fr = q * T; g = (sum(FUERZA[j] / (1 + ((fr - F[:, j]) / (ANCHO[j] * .62)) ** 2) for j in range(3)) + .03 + {1: .30, 2: .22, 3: .10}.get(q, 0)) * q ** -.6 / (1 + (fr / 2000) ** 6) * A; y += alta(g) * np.sin(q * fase + (q * 2.399) % 6.283)
    return y + filtro(rng.normal(size=len(t)), 500, 1800) * alta(A) * .10


def mesa(habla):
    """Dos o tres que conversan sin prisa, por turnos y con silencios."""
    cuantos = rng.integers(2, 4); gente = [(rng.uniform(94, 122), rng.uniform(.95, 1.02)) if rng.random() < .58 else (rng.uniform(162, 200), rng.uniform(1.08, 1.16)) for _ in range(cuantos)]; m = np.zeros(N); t = rng.uniform(0, 5); quien = 0
    while t < DURA - .5:
        f0, tr = gente[quien]; y = frase(f0 * rng.uniform(.94, 1.07), tr); y *= rng.uniform(.65, 1.05) / (np.sqrt(np.mean(y ** 2)) + 1e-9); np.add.at(m, (int(t * SR) + np.arange(len(y))) % N, y); t += len(y) / SR + rng.uniform(.25, .9)
        if rng.random() < .5: quien = (quien + rng.integers(1, cuantos)) % cuantos
        if rng.random() > habla: t += rng.uniform(1.5, 5)
    return m


def gente():
    """Todas las mesas, con la reverberación de una sala de madera: llega más el eco que la voz."""
    t = np.arange(int(1.3 * SR)) / SR; seco = sum(mesa(.72) * g for g in (.5, .48, .45, .43, .4, .38, .35, .33)); ir = filtro(rng.normal(size=len(t)), 1800) * np.exp(-t / .17) * .055
    for d, g in ((.013, .4), (.021, .34), (.034, .28), (.049, .22), (.067, .16)): ir[int(d * SR)] += g
    return seco * .35 + np.fft.irfft(np.fft.rfft(seco) * np.fft.rfft(ir, N), N)


def pared(m, como):
    corte, cuela, aire = PARED[como]; y = filtro(m, corte, vuelta=True) + cuela * filtro(m, 1500, vuelta=True); y = y - filtro(y, 95, orden=1, vuelta=True) * .85; y /= np.sqrt(np.mean(y ** 2))
    # El aire de la sala: un soplo grave y muy suave, que redondea y descansa. Y todo sube y baja despacio, como la conversación.
    r = np.fft.rfft(rng.normal(size=N)); f = np.fft.rfftfreq(N, 1 / SR); s = np.fft.irfft(r / np.maximum(f, 40) ** .95 / (1 + (f / 900) ** 4) * (f > 45), N); s /= np.sqrt(np.mean(s ** 2)); u = np.arange(N) / N * 2 * np.pi
    # Ni gritos ni huecos: los altibajos se quedan en la mitad.
    v = np.zeros(N); k = int(1.2 * SR); v[:k] = np.hanning(k) / np.hanning(k).sum(); fuerza = np.roll(np.fft.irfft(np.fft.rfft(y ** 2) * np.fft.rfft(v), N), -k // 2); y = y / np.maximum(fuerza, .02) ** .27; y /= np.sqrt(np.mean(y ** 2))
    return y * (1 + .14 * np.sin(3 * u + 1) + .08 * np.sin(5 * u)) + s * aire


# --- La loza. Cada pieza suena por sus modos: frecuencia (respecto a la primera), fuerza y lo que tarda en apagarse, en segundos.
TAZA = ((1, 1, .42), (1.019, .7, .36), (2.52, .50, .24), (2.58, .34, .21), (3.35, .20, .17), (4.55, .20, .13), (6.3, .06, .07))
PLATO = ((1, 1, .19), (1.72, .8, .15), (2.33, .55, .13), (3.1, .40, .10), (4.2, .22, .08), (5.6, .10, .05))
CUCHARA = ((1, .35, .11), (2.76, .5, .09), (5.4, .22, .05))
MADERA = ((1, 1, .085), (1.9, .4, .05), (3.1, .15, .03))


def toque(pieza, base, fuerza, blando=.42):
    """Un contacto. `blando`: milisegundos que dura; cuanto más, menos agudo."""
    t = np.arange(int(.75 * SR)) / SR; y = np.zeros(len(t)); tau = blando / 1000
    for r, a, d in pieza:
        f = base * r
        if f > 9000: continue
        x = 2 * f * tau; pulso = abs(np.cos(np.pi * x / 2) / (1 - x * x)) if abs(x - 1) > .02 else np.pi / 4
        y += a * rng.uniform(.55, 1.1) * (pulso + .03) * np.exp(-6.9 * t / (d * rng.uniform(.9, 1.1))) * np.sin(2 * np.pi * f * t)
    return y * fuerza * (1 - np.exp(-t / .00025))


class Escena:
    def __init__(s, seg): s.x = np.zeros((2, int(seg * SR)))
    def pon(s, t, y, d=0.):
        i = int(t * SR); y = y[:s.x.shape[1] - i]; a = (d + 1) * np.pi / 4; s.x[0, i:i + len(y)] += y * np.cos(a) * 1.41; s.x[1, i:i + len(y)] += y * np.sin(a) * 1.41
    def fin(s, pico):
        """Un poco de sala, sin aristas, y al volumen que toca."""
        t = np.arange(int(.5 * SR)) / SR; y = []
        for c in s.x: ir = filtro(rng.normal(size=len(t)), 3000) * np.exp(-t / .075) * .030; ir[int(.009 * SR)] += .10; ir[int(rng.uniform(.015, .021) * SR)] += .07; y.append(filtro(c + np.convolve(c, ir)[:len(c)], 6200, orden=1))
        y = np.stack(y); n = int(.12 * SR); y[:, -n:] *= np.linspace(1, 0, n); return y / np.abs(y).max() * pico


def tilin(cuantos):
    """La cucharilla contra la taza, un par de veces."""
    e = Escena(2.2); b, c = rng.uniform(1780, 2150), rng.uniform(1100, 1350); t = .12
    for i in range(cuantos): f = (1, .62, .45)[i] * rng.uniform(.9, 1.05); e.pon(t, toque(TAZA, b, f) + toque(CUCHARA, c, f * .45), .12); t += rng.uniform(.19, .30)
    return e.fin(.17)


def posar():
    """La taza al plato: apoya un lado, luego el otro, y se asienta sobre la madera."""
    e = Escena(2.); b, p, m = rng.uniform(1780, 2100), rng.uniform(980, 1220), rng.uniform(170, 230); t = .12
    for f, pausa in ((1, .060), (.52, .036), (.27, .024), (.13, 0)): g = f * rng.uniform(.88, 1.08); e.pon(t, toque(PLATO, p, g, .55) + toque(TAZA, b, g * .42, .55) + toque(MADERA, m, g * .75, 2.2), -.08); t += pausa * rng.uniform(.85, 1.25)
    return e.fin(.21)


def al_plato():
    """La cucharilla, que se deja en el plato y se balancea un instante."""
    e = Escena(2.); p, c = rng.uniform(1050, 1300), rng.uniform(1050, 1300); t = .12
    for f, pausa in ((1, .105), (.5, .062), (.32, .043), (.18, .03), (.09, 0)): e.pon(t, toque(CUCHARA, c, f * .8) + toque(PLATO, p, f * .6, .5), .18); t += pausa * rng.uniform(.9, 1.15)
    return e.fin(.14)


def remover():
    """Remover despacio: la cuchara roza la loza en redondo, apenas toca, y al final escurre con dos toques."""
    vueltas = rng.integers(4, 6); seg = 1.02; e = Escena(vueltas * seg + 2.4); b, c = rng.uniform(1820, 2050), rng.uniform(1100, 1300); n = int(vueltas * seg * SR); t = np.arange(n) / SR; giro = 2 * np.pi * t / seg + .3 * np.sin(2 * np.pi * t / 2.7)
    sube = np.minimum(1, np.minimum(t / .5, (t[-1] - t) / .4)); ruido = rng.normal(size=n); roce = sum(filtro(ruido, b * r * .985, b * r * 1.015, 1) * a for r, a in ((1, 1), (2.55, .45), (.62, .8))); liquido = filtro(rng.normal(size=n), 260, 950, 1)
    vaiven = .5 + .5 * np.sin(giro); onda = (roce / roce.std() * .020 * vaiven ** 2 + liquido / liquido.std() * .022 * (.6 + .4 * np.sin(giro + 1.2))) * sube; d = .32 * np.sin(giro); a = (d + 1) * np.pi / 4; k = int(.12 * SR); e.x[0, k:k + n] += onda * np.cos(a) * 1.41; e.x[1, k:k + n] += onda * np.sin(a) * 1.41
    for i in range(vueltas * 2 - 1):
        if rng.random() < .8: u = .12 + (i + .55) * seg / 2 + rng.uniform(-.05, .05); f = rng.uniform(.10, .30); e.pon(u, toque(TAZA, b * .97, f, .6) + toque(CUCHARA, c, f * .5, .6), .32 * np.sin(2 * np.pi * u / seg))
    u = vueltas * seg + .42; e.pon(u, toque(TAZA, b, .95) + toque(CUCHARA, c, .4), .1); e.pon(u + rng.uniform(.21, .27), toque(TAZA, b, .7) + toque(CUCHARA, c, .3), .1); return e.fin(.15)


def ffmpeg(x, destino, *mas):
    assert np.abs(x).max() < 1, f'{destino}: se recorta ({np.abs(x).max():.2f})'; wav = destino.rsplit('.', 1)[0] + '.tmp.wav'; wavfile.write(wav, SR, (np.clip(x.T, -1, 1) * 32767).astype(np.int16)); subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', wav, *mas, '-map_metadata', '-1', destino], check=True); os.remove(wav); print(os.path.basename(destino), os.path.getsize(destino) // 1024, 'KB')


def muestra(m, loza, seg=75):
    """Como lo mezcla `ambiente.web.ts`: el murmullo dos veces, a destiempo y una a cada lado, y la loza de vez en cuando."""
    n = seg * SR; y = np.zeros((2, n)); i = np.arange(n)
    for lado, desde, vel in ((-.6, 11.3, 1.), (.6, 40.1, .985)): q = np.interp((desde * SR + i * vel) % N, np.arange(N + 1), np.append(m, m[0])); a = (lado + 1) * np.pi / 4; y[0] += q * np.cos(a); y[1] += q * np.sin(a)
    t = 5.; orden = [0, 5, 2, 8, 4, 1, 6, 3]
    for j in orden:
        s = loza[j] * rng.uniform(.75, 1); k = int(t * SR); d = rng.uniform(-.4, .4); s = s * np.array([[min(1, 1 - d)], [min(1, 1 + d)]]); s = s[:, :max(0, n - k)]; y[:, k:k + s.shape[1]] += s; t += rng.uniform(8.5, 12)
    f = int(1.5 * SR); y[:, :f] *= np.linspace(0, 1, f); y[:, -f:] *= np.linspace(1, 0, f); return y


def main(carpeta, como='medio'):
    global rng
    os.makedirs(carpeta, exist_ok=True); g = gente(); m = pared(g, como); m = m / np.sqrt(np.mean(m ** 2)) * .050
    loza = [remover(), remover(), tilin(2), tilin(1), tilin(2), posar(), posar(), posar(), al_plato(), al_plato()]; que = ['remover'] * 2 + ['tilin'] * 3 + ['posar'] * 3 + ['al_plato'] * 2; donde, t = [], .1; hueco = np.zeros((2, int(.15 * SR))); todo = [np.zeros((2, int(.1 * SR)))]
    for s, q in zip(loza, que): donde.append({'es': q, 'desde': round(t, 3), 'dura': round(s.shape[1] / SR, 3)}); todo += [s, hueco]; t += (s.shape[1] + hueco.shape[1]) / SR
    ffmpeg(muestra(m, loza), f'{carpeta}/muestra-{como}.mp3', '-filter:a', 'volume=1.15', '-b:a', '128k')
    np.save(f'{carpeta}/{como}.npy', m)
    if '--solo-muestra' in sys.argv: return
    ffmpeg(np.concatenate([m[-MARGEN:], m, m[:MARGEN]])[None] * SUBE, f'{raiz}/assets/bar/murmullo.mp3', '-ac', '1', '-b:a', '48k'); ffmpeg(np.concatenate(todo, 1) * SUBE, f'{raiz}/assets/bar/tazas.mp3', '-b:a', '96k')
    json.dump(donde, open(f'{raiz}/src/features/bar/tazas.json', 'w'), indent=1); open(f'{raiz}/src/features/bar/tazas.json', 'a').write('\n')


if __name__ == '__main__': main(sys.argv[1], next((a for a in sys.argv[2:] if a in PARED), 'medio'))
