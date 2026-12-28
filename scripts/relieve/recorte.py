"""Quita el fondo a la foto de la Bacanal de Bernini (obra-042) para ponerla sobre su pedestal. No cambia el color del mármol
y la foto original sigue intacta. Necesita numpy, scipy, opencv-python-headless y pillow: python3 scripts/relieve/recorte.py"""
import cv2,numpy as np,os
from scipy.ndimage import gaussian_filter as G,binary_erosion,distance_transform_edt as edt,label
from PIL import Image
AQUI=os.path.dirname(os.path.abspath(__file__));im=cv2.imread(AQUI+'/../../assets/obras/obra-042.jpg');H,W=im.shape[:2];f=im[...,::-1].astype(np.float32);y,x=np.mgrid[0:H,0:W].astype(np.float32)
seguro=((x<230)|(x>1290)|(y<180))&(y<1690)
A=lambda x,y:np.stack([np.ones_like(x),x/W,y/H,(x/W)**2,(y/H)**2,x*y/W/H,(x/W)**3,(y/H)**3],-1)
c=np.linalg.lstsq(A(x[seguro][::9],y[seguro][::9]),f[seguro][::9],rcond=None)[0];bg=A(x,y)@c
s=cv2.GaussianBlur(f,(0,0),.9);calido=(s[...,0]-s[...,2])-(bg[...,0]-bg[...,2]);oscuro=(bg-s).max(-1)
a=np.maximum(np.clip((calido-9)/10,0,1),np.clip((oscuro-30)/14,0,1))
# Donde apoya en la mesa, que tiene su mismo color, el contorno va a mano.
base=np.array([(296,1640),(302,1695),(315,1715),(330,1730),(355,1760),(372,1781),(387,1787),(430,1791),(480,1795),(530,1796),(555,1798),(580,1804),(620,1808),(670,1809),(720,1809),(780,1807),(830,1804),(880,1800),(930,1793),(980,1785),(1030,1777),(1040,1774),(1052,1759),(1070,1734),(1085,1709),(1140,1640)])
p=np.zeros((H*4,W*4),np.uint8);cv2.fillPoly(p,[base*4],255);p=cv2.GaussianBlur(cv2.resize(p,(W,H),interpolation=cv2.INTER_AREA),(0,0),.7).astype(np.float32)/255
a=np.where(y>1705,p,a)
# Fuera motas sueltas y agujeritos dentro del mármol.
n,_=label(a>.5);t=np.bincount(n.ravel());t[0]=0;a*=cv2.dilate((n==t.argmax()).astype(np.uint8),np.ones((5,5)))
h,_=label(a<.5);t=np.bincount(h.ravel());gris=np.bincount(h.ravel(),(np.abs(s-bg).max(-1)<9).ravel())/np.maximum(t,1);chico=((t<260)&((gris<.45)|(t<14)))[h]&(a<.5);a=np.where(cv2.dilate(chico.astype(np.uint8),np.ones((3,3)))>0,np.maximum(a,chico),a)
# En el borde, el color es el del mármol de al lado: sin restos de gris.
dentro=binary_erosion(a>.97,iterations=2);d,(iy,ix)=edt(~dentro,return_indices=True);col=np.where((d>0)[...,None],cv2.GaussianBlur(f,(0,0),1.2)[iy,ix],f)
k=np.clip(1-a,0,1)[...,None];col=np.where(dentro[...,None],f,f*(1-np.clip(k*3,0,1))+col*np.clip(k*3,0,1));col=np.where((a<.02)[...,None],cv2.GaussianBlur(f,(0,0),1.2)[iy,ix],col)
yy,xx=np.where(a>.5);x0,x1,y0,y1=xx.min()-6,xx.max()+7,yy.min()-6,yy.max()+3
sal=np.dstack([np.clip(col,0,255),a*255]).astype(np.uint8)[y0:y1,x0:x1];print('recorte',x0,x1,y0,y1,sal.shape,'mayor hueco',sorted(t)[-6:])
# Lo transparente guarda el color del mármol cercano: si no, al reducir la imagen sale un filo claro en el borde.
g=Image.fromarray(sal[...,:3]);al=sal[...,3]
rgb=sal[...,:3].astype(np.float32);cerca=edt(al<8);lejos=cv2.GaussianBlur(rgb,(0,0),18);w_=np.clip((cerca-10)/20,0,1)[...,None];rgb=rgb*(1-w_)+lejos*w_
alto=1400;ancho=round(sal.shape[1]*alto/sal.shape[0]);A=al.astype(np.float32)/255
red=lambda m:cv2.resize(m,(ancho,alto),interpolation=cv2.INTER_AREA)
fin=np.dstack([np.clip(red(rgb),0,255),red(A)*255]).round().astype(np.uint8)
Image.fromarray(fin).save(AQUI+'/../../assets/modelos/obra-042.webp',quality=86,alpha_quality=92,method=6,exact=True);print(fin.shape)
