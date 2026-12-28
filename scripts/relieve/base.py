"""Volumen base del busto, en puntos de la foto a 900 de ancho. z crece hacia quien mira."""
import numpy as np,cv2
from scipy.ndimage import gaussian_filter as G
M=np.load('mascara.npy').astype(np.float32);W,H=900,1105
M=(cv2.resize(M,(W,H),interpolation=cv2.INTER_AREA)>.5);y,x=np.mgrid[0:H,0:W].astype(np.float32)
s=lambda a,b,t:np.clip((t-a)/(b-a),0,1)**2*(3-2*np.clip((t-a)/(b-a),0,1))
def elipsoide(cx,cy,rx,ry,rz,cz,p=2.0):
    r=np.abs((x-cx)/rx)**p+np.abs((y-cy)/ry)**p;return np.where(r<1,cz+rz*np.sqrt(np.clip(1-r,0,1)),-999)
def suave_max(a,b,k):
    h=np.clip(.5+.5*(a-b)/k,0,1);return b*(1-h)+a*h+k*h*(1-h)
def bulto(cx,cy,sx,sy,a,ang=0):
    c,q=np.cos(ang),np.sin(ang);u=(x-cx)*c+(y-cy)*q;v=-(x-cx)*q+(y-cy)*c;return a*np.exp(-(u/sx)**2-(v/sy)**2)
# bordes de la silueta por fila
filas=np.where(M.any(1))[0];xl=np.full(H,np.nan);xr=np.full(H,np.nan)
for f in filas:
    c=np.where(M[f])[0];xl[f],xr[f]=c[0],c[-1]+1
i=np.arange(H);ok=~np.isnan(xl);xl,xr=np.interp(i,i[ok],xl[ok]),np.interp(i,i[ok],xr[ok])
def loncha(prof,p,cx=None,suaviza=0,cz=0):
    """Cuerpo cuya sección en cada fila es un óvalo del ancho de la silueta y del fondo `prof`."""
    a,b=(xl,xr) if not suaviza else (G(xl,suaviza),G(xr,suaviza));m,w=(a+b)/2,(b-a)/2
    t=np.abs((x-m[:,None])/np.maximum(w,1)[:,None]);return cz+prof[:,None]*np.clip(1-np.clip(t,0,1)**p,0,1)**(1/2.0)
# Cabeza
craneo=elipsoide(452,232,101,131,112,12,2.15)
mandibula=elipsoide(456,322,86,98,98,26,2.3)
cabeza=suave_max(craneo,mandibula,18)
cara=np.zeros((H,W))
cara+=bulto(456,196,62,13,7)                                     # arco de las cejas
cara+=bulto(414,226,23,13,-15)+bulto(497,227,22,13,-15)          # cuencas
cara+=bulto(415,227,14,8,7.5)+bulto(496,228,13.5,8,7.5)          # párpados
cara+=bulto(400,258,20,17,6)+bulto(512,259,18,17,6)              # pómulos
cara+=bulto(405,290,16,20,-7)+bulto(512,291,15,20,-7)            # mejillas hundidas
cara+=bulto(377,205,14,40,-6)+bulto(532,205,13,40,-6)            # sienes
t=np.clip((y-203)/(274-203),0,1);cx=455.5+4*t;alto=(8+17*t)*s(194,212,y)*(1-s(276,290,y));ancho=9+8*t
cara+=alto*np.exp(-(np.abs(x-cx)/ancho)**2.3)                    # nariz
cara+=bulto(441,272,9,9,7)+bulto(476,272,9,9,7)                  # aletas
cara+=bulto(459,300,44,14,6)+bulto(424,314,26,10,7,.45)+bulto(496,312,26,10,7,-.45)   # bigote
cara+=bulto(461,311,26,5,-4)                                     # boca
cara+=bulto(461,328,26,14,5)
cara+=bulto(458,362,54,44,17)                                    # barba
orejas=np.maximum(bulto(341,250,14,40,1),bulto(553,243,13,36,1))
cab=np.where(cabeza>-900,cabeza+cara,-999)
# Pelo de los lados y orejas, más atrás que la cara
lado=np.where((y>105)&(y<395),loncha(np.interp(i,[95,130,200,300,395],[26,84,84,78,58]),2.5),-999)+6*orejas
cab=suave_max(cab,lado,26)
cab=np.where(y<422,cab,-999)
# Cuello de la capa y torso
prof=np.interp(i,[300,360,400,430,470,520,580,640,700,760,825],[50,66,78,92,112,132,146,152,150,142,132])
torso=np.where((y>318)&(y<828),loncha(G(prof,6),2.5,suaviza=5),-999)
eje=450-3*(y-640)/200
torso+=np.where(torso>-900,-16*np.exp(-((x-eje)/np.interp(y,[430,480,600,820],[4,8,18,34]))**4)*s(440,500,y),0)     # abertura de la capa
torso+=np.where(torso>-900,(bulto(158,610,38,95,-15,.35)+bulto(766,610,38,95,-15,-.35)),0)                         # mangas, por debajo de la capa
z=np.where(cab>torso+0,cab,torso);z=np.where((y>395)&(y<422)&(cab>-900),np.maximum(cab,torso),z)
# Peana, casi cuadrada
pp=np.interp(i,[815,834,836,864,866,880,950,968,992,994,1040],[62,62,84,84,78,80,70,88,96,112,112])
peana=np.where(y>=822,loncha(pp,7,cz=4),-999);z=np.where(y>=824,peana,z)
z=np.where(M,z,0);z=np.maximum(z,0)
np.savez('base.npz',z=z.astype(np.float32),M=M,xl=xl,xr=xr);print(z.max(),z[270,459],z[640,440],z[226,415])
