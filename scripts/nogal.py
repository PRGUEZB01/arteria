"""Textura de nogal barnizado que se repite sin juntas, para las columnas y el altavoz en 3D.

Uso: python3 scripts/nogal.py   (necesita Pillow y numpy)
Es un dibujo calculado, no una foto: vetas, poros y manchas a partir de ruido.
"""
from pathlib import Path

import numpy as np
from PIL import Image

W, H = 512, 1024
azar = np.random.default_rng(7)
fy, fx = np.meshgrid(np.fft.fftfreq(H) * H, np.fft.fftfreq(W) * W, indexing='ij')


def ruido(ax, ay, pico=1.0):
    """Ruido que casa por los cuatro lados. `ax` y `ay`: cuántas manchas caben de lado a lado."""
    f = np.fft.fft2(azar.standard_normal((H, W))) * np.exp(-((fx / ax) ** 2 + (fy / ay) ** 2) * pico)
    r = np.fft.ifft2(f).real
    return (r - r.mean()) / r.std()


x = np.linspace(0, 1, W, endpoint=False)[None, :]
onda = ruido(2, 2) * 0.05 + ruido(5, 3) * 0.018
veta = np.sin(2 * np.pi * (x * 9 + onda * 9)) * 0.5 + 0.5
fina = np.sin(2 * np.pi * (x * 41 + onda * 30 + ruido(6, 4) * 0.12)) * 0.5 + 0.5
poro = np.clip(ruido(210, 9) - 1.25, 0, 2)
hebra = ruido(150, 5)
tono = 0.48 + (veta**1.6 - 0.4) * 0.17 + (fina - 0.5) * 0.10 + ruido(3, 2) * 0.045 + hebra * 0.045 - poro * 0.2
tono = np.clip(tono, 0, 1)[..., None]
oscuro, medio, claro = (np.array(c, float) for c in ((40, 22, 12), (96, 60, 35), (150, 102, 63)))
c = np.where(tono < 0.5, oscuro + (medio - oscuro) * tono * 2, medio + (claro - medio) * (tono - 0.5) * 2)
raiz = Path(__file__).resolve().parent.parent
Image.fromarray(c.clip(0, 255).astype('uint8')).save(raiz / 'assets/ambiente/nogal.webp', quality=82, method=6)
print((raiz / 'assets/ambiente/nogal.webp').stat().st_size // 1024, 'KB')
