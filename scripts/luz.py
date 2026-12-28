"""Dibuja las luces de los focos: halo en la pared, cono y reflejo en el suelo. Son manchas suaves, así que basta un
dibujo pequeño que se estira: en el móvil ocupan cien veces menos memoria que pintarlas a tamaño real."""
import numpy as np
from PIL import Image
D='assets/ambiente/'
c=lambda h: np.array([int(h[i:i+2],16) for i in (1,3,5)],float)
def guardar(n,rgb,a): Image.fromarray(np.dstack([rgb,np.clip(a,0,1)*255]).round().astype('uint8'),'RGBA').save(D+n,optimize=True)
def radial(n,w,h,pasos):
    y,x=np.mgrid[0:h,0:w];r=np.hypot((x+.5)/w*2-1,(y+.5)/h*2-1);p=[q[0] for q in pasos]
    rgb=np.dstack([np.interp(r,p,[c(q[1])[k] for q in pasos]) for k in range(3)]);guardar(n,rgb,np.interp(r,p,[q[2] for q in pasos],right=0))
radial('luz-halo.png',192,192,[(0,'#ffdf9f',.8),(.45,'#c9c7b6',.6),(.7,'#5f8bc0',.32),(1,'#5f8bc0',0)])
radial('luz-suelo.png',96,96,[(0,'#ffdf9f',.3),(1,'#ffdf9f',0)])
# Cono: tres haces, uno dentro de otro
W,H,S=192,192,4;y,x=np.mgrid[0:H*S,0:W*S];t=(y+.5)/(H*S);u=np.abs((x+.5)/(W*S)*2-1);a=np.zeros_like(t)
for k in (1,.56/.66,.45/.66):
    b=np.interp(t,[0,.5,1],[.2,.09,.02])*(u<.04+(k-.04)*t);a=a+b*(1-a)
a=a.reshape(H,S,W,S).mean((1,3));guardar('luz-cono.png',np.broadcast_to(c('#ffdf9f'),(H,W,3)),a)
# Sombras de la pared, el suelo y el techo
radial('sombra-pared.png',96,96,[(0,'#050b16',.22),(1.5,'#030710',.86)])
im=lambda n,p: guardar(n,np.broadcast_to(c('#060302'),(64,4,3)),np.repeat(np.interp((np.arange(64)+.5)/64,[0,.45,1],p)[:,None],4,1))
im('sombra-suelo.png',[.7,.1,.45]);im('sombra-techo.png',[.86,.74,.6])
# Paso de la pared al texto de la ficha
h=np.arange(64)[:,None]/63;guardar('fundido.png',np.broadcast_to(c('#0d1a2d'),(64,4,3)),np.repeat(h*h*(3-2*h),4,1))
guardar('fundido-lado.png',np.broadcast_to(c('#0d1a2d'),(4,64,3)),np.repeat((h*h*(3-2*h)).T,4,0))
