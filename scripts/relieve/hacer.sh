#!/bin/bash
# Rehace el 3D del busto de Barberini (obra-043) a partir de su foto. Tarda unos 4 minutos y no toca la foto.
# Necesita: pip install numpy scipy opencv-python-headless pillow trimesh pyfqmr jax
set -e
aqui="$(cd "$(dirname "$0")" && pwd)"
export PYTHONDONTWRITEBYTECODE=1
trabajo="$(mktemp -d)"
cd "$trabajo"
python3 "$aqui/mascara.py"          # separa la escultura del fondo
python3 "$aqui/base.py"             # volumen general, hecho a mano
python3 "$aqui/sombras.py"          # detalle fino, sacado de las sombras de la foto
python3 "$aqui/malla.py" 28000 6000 # triángulos del frente y de la espalda
python3 "$aqui/glb.py" "${1:-$aqui/../../assets/modelos/obra-043.glb}"
rm -r "$trabajo"
