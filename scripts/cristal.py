"""Dibuja el cristal mojado de las ventanas: jardín en penumbra, desenfocado, y gotas que lo refractan. Todo por cálculo."""
import numpy as np
from scipy.ndimage import gaussian_filter as gf, map_coordinates, zoom
from PIL import Image
r=np.random.default_rng(11)
W,H=560,1160
yy,xx=np.mgrid[0:H,0:W].astype(float); v=yy/H; u=xx/W
def ruido(fx,fy,o=5):
    s=np.zeros((H,W))
    for k in range(o):
        a=max(2,int(fy*2**k)+2);b=max(2,int(fx*2**k)+2)
        g=r.random((a,b)); s+=zoom(g,(H/a,W/b),order=3,mode='nearest',grid_mode=True)[:H,:W]*.55**k
    return (s-s.min())/(s.max()-s.min())
def mez(a,b,t): t=np.clip(t,0,1)[...,None]; return a*(1-t)+b*t
c=lambda h: np.array([int(h[i:i+2],16) for i in (1,3,5)],float)/255
# cielo de tormenta al anochecer
img=mez(np.broadcast_to(c('#1c2b45'),(H,W,3)),np.broadcast_to(c('#7d9bbd'),(H,W,3)),(v/.62)**1.25)
n=ruido(3,5); img=mez(img,np.broadcast_to(c('#131e33'),(H,W,3)),np.clip((n-.42)*2.1,0,1)*(1-v)*.95)
img=mez(img,np.broadcast_to(c('#b7cbe0'),(H,W,3)),np.clip((.42-n)*1.9,0,1)*np.clip(1.15-v*1.1,0,1)*.45)
# planos de árboles, de lejos a cerca
def copas(base,amp,col,seed,cipreses):
    global img
    q=np.random.default_rng(seed); x=np.arange(W); h=np.full(W,base*H)
    for _ in range(26):
        cx=q.uniform(-30,W+30);w=q.uniform(18,62)*amp;a=q.uniform(.02,.075)*H*amp
        h=np.minimum(h,base*H-a*np.sqrt(np.clip(1-((x-cx)/w)**2,0,1))-0)
    for cx,w,a in cipreses:
        d=np.abs(x-cx*W)/(w); h=np.minimum(h,base*H-a*H*np.clip(1-d**1.7,0,1)**.62)
    h=h+gf(q.normal(0,1,W),1.6)*3.2*amp
    m=gf((yy>h[None,:]).astype(float),1.2)
    img=mez(img,np.broadcast_to(c(col),(H,W,3)),m)
copas(.60,.8,'#5f7b98',1,[(.2,11,.10),(.75,10,.09)])
img=mez(img,np.broadcast_to(c('#8fa9c4'),(H,W,3)),np.exp(-((v-.63)/.045)**2)*.55)
copas(.655,1.15,'#33495f',2,[(.38,15,.17),(.88,16,.15)])
img=mez(img,np.broadcast_to(c('#6c88a6'),(H,W,3)),np.exp(-((v-.70)/.04)**2)*.4)
copas(.75,1.7,'#142030',3,[(.08,30,.36),(.70,24,.27)])
# suelo mojado: refleja el cielo
suelo=np.clip((v-.77)/.02,0,1); reflejo=ruido(5,30,4)
img=mez(img,mez(np.broadcast_to(c('#101a28'),(H,W,3)),np.broadcast_to(c('#6d8aa9'),(H,W,3)),np.clip(reflejo*1.5-.55,0,1)*np.exp(-((u-.42-(v-.8)*.5)/.26)**2)),suelo)
luz=np.zeros((H,W,3))
def farol(x,y,s,f):
    global luz
    d=np.hypot(xx-x*W,yy-y*H)
    luz+=c('#ffc06a')*(np.exp(-(d/(6*s))**2)*1.7+np.exp(-(d/(24*s)))*.75)[...,None]*f
    luz+=c('#ff9f48')*(np.exp(-((xx-x*W)/(7*s))**2)*np.clip((v-.785)/.02,0,1)*np.exp(-(v-.78)/.075)*(.35+.9*reflejo))[...,None]*f*.75
farol(.30,.665,1.25,1);farol(.57,.70,.8,.75);farol(.86,.68,1.0,.85)
img=np.clip(img+luz,0,1.4)
fondo=np.stack([gf(img[...,k],7.5) for k in range(3)],-1)      # desenfocado tras el cristal
velo=ruido(4,9,4); fondo=mez(fondo,np.broadcast_to(c('#8ea6bf'),(H,W,3)),.10+.13*velo*(v*.6+.4)) # vaho
# gotas
alt=np.zeros((H,W))
def gota(cx,cy,ra,al=1.0,f=1.0):
    x0,x1=int(max(0,cx-ra-2)),int(min(W,cx+ra+3));y0,y1=int(max(0,cy-ra*al-3)),int(min(H,cy+ra*al+4))
    if x1<=x0 or y1<=y0:return
    X=(xx[y0:y1,x0:x1]-cx)/ra;Y=(yy[y0:y1,x0:x1]-cy)/(ra*al)
    X=X*(1+.28*np.clip(-Y,0,1))                                  # más anchas por abajo
    a=np.arctan2(Y,X);f1,f2=r.uniform(0,6.3,2);rr=np.hypot(X,Y)*(1+.05*np.sin(2*a+f1)+.035*np.sin(3*a+f2))
    alt[y0:y1,x0:x1]=np.maximum(alt[y0:y1,x0:x1],f*ra*np.sqrt(np.clip(1-rr**2,0,1)))
for _ in range(2600): gota(r.uniform(0,W),r.uniform(0,H),r.uniform(.9,2.1))
for _ in range(620): gota(r.uniform(0,W),r.uniform(0,H),r.uniform(2.2,4.4),r.uniform(1,1.2))
for _ in range(150): gota(r.uniform(0,W),r.uniform(0,H),r.uniform(4.5,8.2),r.uniform(1.02,1.3))
for _ in range(26): gota(r.uniform(0,W),r.uniform(0,H),r.uniform(8.5,12),r.uniform(1.1,1.45))
for _ in range(15):                                              # regueros
    x=r.uniform(0,W);y0=r.uniform(-.1,.6)*H;l=r.uniform(.18,.5)*H;t=np.arange(0,l,2.2);dx=np.cumsum(r.normal(0,.35,len(t)));dx=gf(dx,5)*1.6
    x1,x2=int(max(0,x-14)),int(min(W,x+15));a,b=int(max(0,y0)),int(min(H,y0+l)); alt[a:b,x1+8:x2-8]*=.25
    for k,(ty,d) in enumerate(zip(t,dx)):
        if r.random()<.55: gota(x+d,y0+ty,r.uniform(1.4,2.7),r.uniform(1,1.7),.8)
    gota(x+dx[-1],y0+l,r.uniform(5.5,8.5),r.uniform(1.35,1.7))
alt=gf(alt,.55); gy,gx=np.gradient(alt); m=np.clip(alt/1.1,0,1)
gx=np.clip(gx,-2.4,2.4);gy=np.clip(gy,-2.4,2.4)
sx=np.clip(xx+gx*46,0,W-1);sy=np.clip(yy+gy*150,0,H-1)           # la gota da la vuelta a la imagen
ref=np.stack([map_coordinates(fondo[...,k],[sy,sx],order=1) for k in range(3)],-1)
pend=np.hypot(gx,gy); ref=ref*(1.12-.30*np.clip(pend-.55,0,1.3))[...,None]
brillo=np.clip((-gx*.45+gy*.95-.62)*1.5,0,1)*m; borde=np.clip((-gy-.75)*.8,0,1)*m
ref=ref*(1-.45*borde)[...,None]+c('#dfeaff')*(brillo*.42)[...,None]
sombra=gf(m,1.6); out=fondo*(1-.16*np.roll(sombra,2,0)*(1-m))[...,None]
out=out*(1-m[...,None])+ref*m[...,None]
out=np.clip(out,0,1)*(1-.30*np.clip((np.hypot((u-.5)*1.25,(v-.52)*1.05)-.35)*1.6,0,1))[...,None]
im=Image.fromarray((np.clip(out*.86,0,1)*255).astype('uint8'))
im.save('assets/ambiente/cristal.jpg',quality=80,optimize=True,progressive=True)
import os;print(im.size,os.path.getsize('assets/ambiente/cristal.jpg')//1024,'KB')
