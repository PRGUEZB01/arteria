"""Afina el relieve con las sombras de la foto: busca la superficie que, con esa luz, se vería así."""
import numpy as np,cv2,jax,jax.numpy as jnp,time
from foto import FOTO
from scipy.ndimage import gaussian_filter as G,binary_erosion
b=np.load('base.npz');z0=b['z'];M=b['M'];H,W=M.shape
im=cv2.cvtColor(cv2.resize(cv2.imread(FOTO),(W,H),interpolation=cv2.INTER_AREA),cv2.COLOR_BGR2RGB).astype(np.float32)/255
lin=np.where(im<=.04045,im/12.92,((im+.055)/1.055)**2.4);I=lin@np.array([.2126,.7152,.0722],np.float32)
# Las vetas grises del mármol no son sombras: se rellenan con lo de alrededor.
f=cv2.morphologyEx(I,cv2.MORPH_CLOSE,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(17,17)));veta=((f-I)>.09)&(np.mgrid[0:H,0:W][0]>440)&(np.mgrid[0:H,0:W][0]<800)
yy,xx=np.mgrid[0:H,0:W];liso=veta&~((xx>385)&(xx<470))&(xx>195)&(xx<715);I=np.where(liso,f,I);I=I/np.percentile(I[M],98)
z0=np.where(M,z0,np.nan)
# fuera de la silueta se prolonga, para que las derivadas del borde no se disparen
k=np.isfinite(z0).astype(np.float32);base=np.nan_to_num(z0);rell=G(base,6)/np.maximum(G(k,6),1e-3);base=np.where(M,base,rell).astype(np.float32);base=np.where(M,G(base,1.2),base).astype(np.float32)
Mi=binary_erosion(M,iterations=3).astype(np.float32)
def normales(z):
    zx=(jnp.roll(z,-1,1)-jnp.roll(z,1,1))/2;zy=(jnp.roll(z,-1,0)-jnp.roll(z,1,0))/2;n=1/jnp.sqrt(1+zx**2+zy**2);return -zx*n,-zy*n,n
def armonicos(z):
    a,b_,c=normales(z);return jnp.stack([jnp.ones_like(a),a,b_,c,a*b_,a*c,b_*c,a*a-b_*b_,3*c*c-1],-1)
def ajustar_luz(z):
    Y=np.asarray(armonicos(jnp.asarray(G(np.asarray(z),1.5)))).reshape(-1,9);w=Mi.reshape(-1)>0;A=Y[w][::7];t=I.reshape(-1)[w][::7];p=np.ones(len(t))
    for _ in range(12):
        c=np.linalg.solve((A*p[:,None]).T@A+np.eye(9)*20,(A*p[:,None]).T@t);p=1/np.maximum(np.abs(A@c-t),.03)
    return c.astype(np.float32)
def subir(d,h,w):return jax.image.resize(d,(h,w),'linear')
niveles=[(H//e,W//e) for e in (12,6,3,1)]
bl=jnp.asarray(base);Mj=jnp.asarray(Mi)
# Solo cuenta lo que cambia de cerca: la luz general no es igual en la cabeza que en la peana.
nuc=np.exp(-np.arange(-60,61)**2/(2*22.**2));nuc=jnp.asarray((nuc/nuc.sum()).astype(np.float32))
def borroso(a):
    a=jax.vmap(lambda r:jnp.convolve(r,nuc,'same'))(a);return jax.vmap(lambda r:jnp.convolve(r,nuc,'same'))(a.T).T
pm=borroso(Mj)+1e-3
def cerca(a):
    l=jnp.log(jnp.clip(a,.02,None));return l-borroso(l*Mj)/pm
Ij=cerca(jnp.asarray(I.astype(np.float32)))
freno=jnp.asarray([5.,3.,1.4,.5])                       # Cuánto se deja cambiar cada tamaño de detalle.
PEND=.30
@jax.jit
def coste(ds,c):
    z=bl+sum(subir(d*f,H,W) for d,f in zip(ds,freno));S=cerca(armonicos(z)@c);r=jnp.clip(Ij-S,-.9,.9)*Mj;dz=z-bl;gx=jnp.roll(dz,-1,1)-dz;gy=jnp.roll(dz,-1,0)-dz
    dato=jnp.sum(jnp.sqrt(r*r+.0009));lap=jnp.roll(z-bl,1,0)+jnp.roll(z-bl,-1,0)+jnp.roll(z-bl,1,1)+jnp.roll(z-bl,-1,1)-4*(z-bl)
    return dato+PEND*jnp.sum((gx*gx+gy*gy)*Mj)+.03*jnp.sum(jnp.sqrt(lap*lap+.01)*Mj)+sum(p*jnp.sum(d*d)*(H*W/d.size) for d,p in zip(ds,(.02,.012,.006,.003)))
g=jax.jit(jax.value_and_grad(coste));ds=[jnp.zeros(n) for n in niveles];m=[d*0 for d in ds];v=[d*0 for d in ds];t0=time.time();c=ajustar_luz(base)
for it in range(1,421):
    if it in (150,):c=ajustar_luz(np.asarray(bl+sum(subir(d*f,H,W) for d,f in zip(ds,freno))))
    e,gr=g(ds,jnp.asarray(c));lr=.045*(.25 if it>330 else .6 if it>240 else 1)
    for i in range(len(ds)):
        m[i]=.9*m[i]+.1*gr[i];v[i]=.99*v[i]+.01*gr[i]**2;ds[i]=ds[i]-lr*(m[i]/(1-.9**it))/(jnp.sqrt(v[i]/(1-.99**it))+1e-8)
    if it%60==0:print(it,float(e),round(time.time()-t0,1),'s')
z=np.asarray(bl+sum(subir(d*f,H,W) for d,f in zip(ds,freno)));print('luz',np.round(c,2),'cambio',np.percentile((z-base)[M],[1,25,50,75,99]).round(1))
S=np.clip(np.asarray(armonicos(jnp.asarray(z)))@c,0,None);np.savez('fino.npz',z=z.astype(np.float32),M=M,I=I.astype(np.float32),S=S.astype(np.float32),base=base)
nx,ny,nz=[np.asarray(q) for q in normales(jnp.asarray(z))];nn=np.dstack([nx,-ny,nz])*.5+.5;nn[~M]=1
vis=np.hstack([np.repeat((np.clip(I,0,1)**(1/2.2))[...,None],3,2),np.repeat((np.clip(S,0,1)**(1/2.2)*M)[...,None],3,2),nn]);cv2.imwrite('fino.png',cv2.cvtColor((np.clip(vis,0,1)*255).astype(np.uint8),cv2.COLOR_RGB2BGR))
