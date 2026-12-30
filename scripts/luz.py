"""Dibuja las luces: halo del foco en la pared, haz, reflejo en el suelo, lente y velas. Son manchas suaves, así que basta un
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
# Haz del foco: nace en la lente, se abre y se deshace. Sin bordes duros, como la luz con un poco de polvo.
W,H=192,256;y,x=np.mgrid[0:H,0:W];t=(y+.5)/H;u=np.abs((x+.5)/W*2-1);ancho=.075+.80*t**.92
haz=np.exp(-(u/ancho)**2.7*1.5);nucleo=np.exp(-(u/(ancho*.42))**2)
a=(haz*(.40*(1-t)**1.25+.07)+nucleo*.16*(1-t)**1.6)*np.clip((1-t)/.22,0,1)*np.clip(t/.012,0,1)*np.clip((1-u)/.12,0,1)
k=np.clip(1-t*1.6,0,1)[...,None];guardar('luz-cono.png',c('#ffdf9f')*(1-k)+c('#fff4d8')*k,a)
# Resplandor de la lente y de las velas
radial('luz-lente.png',96,96,[(0,'#fff6de',.95),(.18,'#ffe9b8',.62),(.5,'#ffd58a',.2),(1,'#ffc766',0)])
radial('luz-vela.png',128,128,[(0,'#ffe0a0',.74),(.1,'#ffc470',.5),(.3,'#ff9c42',.24),(.62,'#f57f2a',.08),(1,'#f07020',0)])
# Sombras de la pared, el suelo y el techo
radial('sombra-pared.png',96,96,[(0,'#050b16',.22),(1.5,'#030710',.86)])
im=lambda n,p: guardar(n,np.broadcast_to(c('#060302'),(64,4,3)),np.repeat(np.interp((np.arange(64)+.5)/64,[0,.45,1],p)[:,None],4,1))
im('sombra-techo.png',[.80,.62,.42])
t=(np.arange(64)+.5)/64
# La penumbra que rodea a quien mira, la sombra al pie de cada pared y la del rincón que tapa la pared anterior.
u=np.linspace(0,1,64)
guardar('cerca-suelo.png',np.broadcast_to(c('#0a0402'),(64,4,3)),np.repeat((.66*u**1.4)[:,None],4,1))
guardar('pie-pared.png',np.broadcast_to(c('#0a0402'),(64,4,3)),np.repeat((.843*(1-u)**2.2)[:,None],4,1))
guardar('rincon.png',np.broadcast_to(c('#03070f'),(4,64,3)),np.repeat((.922*np.clip((u-.12)/.75,0,1)**1.3)[None],4,0))
guardar('sombra-cornisa.png',np.broadcast_to(c('#02060d'),(64,4,3)),np.repeat((.62*(1-t)**2.2)[:,None],4,1))
# Paso de la pared al texto de la ficha
h=np.arange(64)[:,None]/63;guardar('fundido.png',np.broadcast_to(c('#0d1a2d'),(64,4,3)),np.repeat(h*h*(3-2*h),4,1))
guardar('fundido-lado.png',np.broadcast_to(c('#0d1a2d'),(4,64,3)),np.repeat((h*h*(3-2*h)).T,4,0))
# Red de luz que deja el agua al moverse, para la sala de los impresionistas. Son rayos de verdad: cada uno se desvía según lo
# inclinada que esté el agua donde cae, y donde se juntan muchos, brilla. Se repite sin que se note.
def red(n, semilla, fuerza, rayos=1400):
    az = np.random.default_rng(semilla); v, u = np.mgrid[0:rayos, 0:rayos] / rayos; dx = np.zeros_like(u); dy = np.zeros_like(u)
    for _ in range(26):
        a, b = az.integers(-5, 6, 2); k = max(1, a * a + b * b); onda = np.cos(2 * np.pi * (a * u + b * v) + az.random() * 7) * az.normal() / k ** .62
        dx += a * onda; dy += b * onda
    q = np.histogram2d(((v + dy * fuerza) % 1).ravel(), ((u + dx * fuerza) % 1).ravel(), n, [[0, 1], [0, 1]])[0]
    q = sum(np.roll(q, (i, j), (0, 1)) * w for i, j, w in ((0, 0, .4), (1, 0, .15), (-1, 0, .15), (0, 1, .15), (0, -1, .15)))
    return q / q.mean()
agua = np.clip((red(256, 11, .017) - .75) / 3.4, 0, 1) ** .8; guardar('luz-agua.png', np.broadcast_to(c('#fffbe8'), (256, 256, 3)), agua)
