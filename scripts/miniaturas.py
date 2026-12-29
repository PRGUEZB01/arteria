"""Crea las versiones reducidas de cada imagen.

Uso: python3 scripts/miniaturas.py [obra-061 obra-062…]   (necesita Pillow: pip install pillow)
Sin nada detrás las hace todas; con nombres, solo esas.
Solo reduce el tamaño: no recorta ni retoca nada.

- assets/miniaturas: galería, listas y lo que se ve mientras llega la foto.
- assets/salas: salas y fichas en el móvil. Cuanto más ajustada, menos tarda en pasar de obra.
- assets/medianas: lo mismo en pantallas grandes.
- assets/obras y assets/retratos: la foto grande, solo para ampliar.
"""
import json
import sys
from pathlib import Path

from PIL import Image

raiz = Path(__file__).resolve().parent.parent
TAMANOS = {'miniaturas': ((560, 840), 80), 'salas': ((760, 1040), 82), 'medianas': ((1100, 1500), 82)}
for registro in json.loads((raiz / 'content' / 'imagenes.json').read_text(encoding='utf8')):
    if sys.argv[1:] and registro['id'] not in sys.argv[1:]:
        continue
    original = Image.open(raiz / registro['archivo']).convert('RGB')
    for carpeta, (medida, calidad) in TAMANOS.items():
        destino = raiz / 'assets' / carpeta
        destino.mkdir(exist_ok=True)
        foto = original.copy()
        foto.thumbnail(medida, Image.Resampling.LANCZOS)
        foto.save(destino / f"{registro['id']}.jpg", quality=calidad, optimize=True, progressive=True)
